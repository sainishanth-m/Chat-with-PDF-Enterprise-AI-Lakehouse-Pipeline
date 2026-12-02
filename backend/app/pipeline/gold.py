import time
import logging
import pandas as pd
import numpy as np
from datetime import datetime, timezone
from typing import List, Dict, Any

from app.config import (
    GOLD_PARQUET,
    GOLD_DELTA_LOG,
    EMBEDDING_DIMENSION
)
from app.pipeline.embeddings import get_embeddings, get_embedding_engine_name
from app.pipeline.delta_log import write_delta_commit

logger = logging.getLogger("Lakehouse.Gold")

# ------------------------------------------------------------------
# PRODUCTION EQUIVALENT (Databricks / PySpark / Delta Lake / Vector Search):
#
# from pyspark.sql.functions import pandas_udf, current_timestamp, col, lit
# from pyspark.sql.types import ArrayType, FloatType
# import pandas as pd
# from sentence_transformers import SentenceTransformer
#
# # Production Databricks Vector Search or Pandas UDF distributed inference
# @pandas_udf(ArrayType(FloatType()))
# def compute_embeddings_udf(texts: pd.Series) -> pd.Series:
#     model = SentenceTransformer("all-MiniLM-L6-v2")
#     embeddings = model.encode(texts.tolist(), normalize_embeddings=True)
#     return pd.Series(embeddings.tolist())
#
# silver_table = spark.read.table("default.silver_chunked_docs")
#
# gold_df = (
#     silver_table
#         .withColumn("embedding_vector", compute_embeddings_udf(col("chunk_text")))
#         .withColumn("embedding_dimension", lit(384))
#         .withColumn("_created_at", current_timestamp())
#         .select(
#             "chunk_id",
#             "document_id",
#             "chunk_text",
#             "embedding_vector",
#             "embedding_dimension",
#             "_created_at"
#         )
# )
#
# # Or in modern Databricks Lakehouse:
# # ALTER TABLE default.gold_vector_index SET TBLPROPERTIES (delta.enableChangeDataFeed = true);
# # spark.vector_search.create_index(source_table="default.gold_vector_index", ...)
#
# gold_df.write.format("delta") \
#     .mode("overwrite") \
#     .saveAsTable("default.gold_vector_index")
#
# LOCAL SIMULATION (Pandas, for this capstone project environment):
# ------------------------------------------------------------------
def generate_gold(silver_df: pd.DataFrame) -> pd.DataFrame:
    """
    Transforms Silver chunks into vector-ready Gold records by generating dense embeddings.
    Enforces a strict vector table schema (chunk_id, document_id, chunk_text,
    embedding_vector, embedding_dimension, _created_at).
    Persists to Parquet and commits to the Gold Delta transaction log.
    """
    start_time = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()

    if silver_df.empty:
        logger.warning("[GOLD] Silver DataFrame is empty. Returning empty Gold table.")
        empty_df = pd.DataFrame(columns=[
            "chunk_id",
            "document_id",
            "chunk_text",
            "embedding_vector",
            "embedding_dimension",
            "_created_at"
        ])
        return empty_df

    texts = silver_df["chunk_text"].tolist()
    logger.info(f"[GOLD] Starting embedding generation for {len(texts)} chunks...")

    # Generate embeddings
    raw_embeddings = get_embeddings(texts)
    duration = time.time() - start_time

    # Explicit Schema Enforcement & Validation
    validated_records = []
    for idx, row in silver_df.reset_index(drop=True).iterrows():
        vec = raw_embeddings[idx]
        
        # Verify vector dimension strictly
        if len(vec) != EMBEDDING_DIMENSION:
            raise ValueError(
                f"Embedding dimension mismatch: expected {EMBEDDING_DIMENSION}, got {len(vec)}"
            )

        # Enforce float type for all vector components
        float_vec = [float(val) for val in vec]

        validated_records.append({
            "chunk_id": str(row["chunk_id"]),
            "document_id": str(row["document_id"]),
            "chunk_text": str(row["chunk_text"]),
            "embedding_vector": float_vec,
            "embedding_dimension": int(EMBEDDING_DIMENSION),
            "_created_at": now_iso
        })

    gold_df = pd.DataFrame(validated_records)

    # Save to Parquet
    gold_df.to_parquet(GOLD_PARQUET, index=False, engine="pyarrow")

    # Commit to Delta Transaction Log
    write_delta_commit(
        delta_log_dir=GOLD_DELTA_LOG,
        operation="GENERATE_GOLD_VECTORS",
        records_added=len(gold_df),
        records_updated=0,
        records_total=len(gold_df),
        file_path=str(GOLD_PARQUET),
        details={
            "embedding_engine": get_embedding_engine_name(),
            "embedding_dimension": EMBEDDING_DIMENSION,
            "processing_latency_seconds": round(duration, 4)
        }
    )

    log_msg = f"[GOLD] Embedded {len(gold_df)} chunks in {duration:.2f}s, dimension={EMBEDDING_DIMENSION}"
    logger.info(log_msg)
    print(log_msg)

    return gold_df
