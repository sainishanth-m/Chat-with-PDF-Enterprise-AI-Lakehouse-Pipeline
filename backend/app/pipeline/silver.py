import os
import re
import logging
import pandas as pd
from typing import List, Dict, Any

from app.config import (
    SILVER_PARQUET,
    SILVER_DELTA_LOG,
    CHUNK_SIZE_WORDS,
    CHUNK_OVERLAP_WORDS
)
from app.pipeline.delta_log import write_delta_commit

logger = logging.getLogger("Lakehouse.Silver")

def _chunk_text_words(text: str, chunk_size: int = 40, overlap: int = 10) -> List[str]:
    """
    Sliding window chunking algorithm using word boundaries and configurable overlap.
    Preserves context across chunk seams for downstream RAG embeddings.
    """
    if not text or not isinstance(text, str):
        return []
    
    # Normalize whitespaces
    clean_text = re.sub(r"\s+", " ", text).strip()
    words = clean_text.split(" ")
    if not words or words == [""]:
        return []

    # If the text is shorter than chunk size, return single chunk
    if len(words) <= chunk_size:
        return [" ".join(words)]

    chunks = []
    step = max(1, chunk_size - overlap)
    for start_idx in range(0, len(words), step):
        end_idx = min(start_idx + chunk_size, len(words))
        chunk = " ".join(words[start_idx:end_idx])
        chunks.append(chunk)
        if end_idx >= len(words):
            break

    return chunks

# ------------------------------------------------------------------
# PRODUCTION EQUIVALENT (Databricks / PySpark / Delta Lake):
#
# from pyspark.sql.functions import udf, explode, col, trim, length
# from pyspark.sql.types import ArrayType, StringType
#
# @udf(returnType=ArrayType(StringType()))
# def chunk_words_udf(text, chunk_size=40, overlap=10):
#     # Token/word-based overlapping window logic in Spark distributed workers
#     words = text.split(" ")
#     step = chunk_size - overlap
#     return [" ".join(words[i:i + chunk_size]) for i in range(0, len(words), step)]
#
# bronze_table = spark.read.table("default.bronze_unstructured_docs")
#
# silver_df = (
#     bronze_table
#         .filter(col("raw_content").isNotNull() & (length(trim(col("raw_content"))) > 0))
#         .dropDuplicates(["document_id", "raw_content"])
#         .withColumn("chunks", chunk_words_udf(col("raw_content")))
#         .select(
#             col("document_id"),
#             col("_ingested_at"),
#             explode(col("chunks")).alias("chunk_text")
#         )
#         .withColumn("chunk_id", expr("concat(document_id, '_CHK_', monotonically_increasing_id())"))
#         .withColumn("chunk_length", length(col("chunk_text")))
# )
#
# silver_df.write.format("delta") \
#     .mode("overwrite") \
#     .saveAsTable("default.silver_chunked_docs")
#
# LOCAL SIMULATION (Pandas, for this capstone project environment):
# ------------------------------------------------------------------
def process_silver(
    bronze_df: pd.DataFrame,
    chunk_size: int = CHUNK_SIZE_WORDS,
    overlap: int = CHUNK_OVERLAP_WORDS
) -> pd.DataFrame:
    """
    Cleans raw text (drops nulls/empty, removes duplicates), chunks text with word-based
    overlapping sliding windows, and explodes into individual chunk records.
    Persists to Parquet in the Silver layer and writes a Delta transaction commit.
    """
    if bronze_df.empty:
        logger.warning("[SILVER] Bronze DataFrame is empty. Nothing to process.")
        empty_df = pd.DataFrame(columns=[
            "chunk_id", "document_id", "chunk_text", "chunk_length", "_ingested_at"
        ])
        return empty_df

    # 1. Cleaning & Deduplication (simulating Spark filter + dropDuplicates)
    cleaned_df = bronze_df.dropna(subset=["raw_content"]).copy()
    cleaned_df["raw_content"] = cleaned_df["raw_content"].astype(str).str.strip()
    cleaned_df = cleaned_df[cleaned_df["raw_content"].str.len() > 0]
    cleaned_df = cleaned_df.drop_duplicates(subset=["document_id", "raw_content"])

    silver_rows = []
    for _, row in cleaned_df.iterrows():
        doc_id = row["document_id"]
        ingested_at = row.get("_ingested_at", "")
        raw_text = row["raw_content"]

        chunks = _chunk_text_words(raw_text, chunk_size=chunk_size, overlap=overlap)
        for idx, chunk in enumerate(chunks):
            chunk_id = f"{doc_id}_CHK_{idx + 1:03d}"
            silver_rows.append({
                "chunk_id": chunk_id,
                "document_id": doc_id,
                "chunk_text": chunk,
                "chunk_length": len(chunk.split()),
                "_ingested_at": ingested_at
            })

    silver_df = pd.DataFrame(silver_rows)
    if silver_df.empty:
        silver_df = pd.DataFrame(columns=[
            "chunk_id", "document_id", "chunk_text", "chunk_length", "_ingested_at"
        ])

    # Save to Parquet
    silver_df.to_parquet(SILVER_PARQUET, index=False, engine="pyarrow")

    # Record commit in Delta Transaction Log
    write_delta_commit(
        delta_log_dir=SILVER_DELTA_LOG,
        operation="PROCESS_SILVER_CHUNKING",
        records_added=len(silver_df),
        records_updated=0,
        records_total=len(silver_df),
        file_path=str(SILVER_PARQUET),
        details={
            "chunk_size_words": chunk_size,
            "chunk_overlap_words": overlap,
            "source_documents_processed": len(cleaned_df)
        }
    )

    logger.info(f"[SILVER] Generated {len(silver_df)} chunks from {len(cleaned_df)} documents")
    print(f"[SILVER] Generated {len(silver_df)} chunks")
    return silver_df
