import os
import uuid
import logging
import pandas as pd
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any

from app.config import BRONZE_PARQUET, BRONZE_DELTA_LOG
from app.pipeline.delta_log import write_delta_commit

logger = logging.getLogger("Lakehouse.Bronze")

# ------------------------------------------------------------------
# PRODUCTION EQUIVALENT (Databricks / PySpark / Delta Lake):
#
# from pyspark.sql.functions import current_timestamp, input_file_name, expr
#
# bronze_df = (
#     spark.readStream.format("cloudFiles")
#          .option("cloudFiles.format", "json")
#          .option("cloudFiles.schemaLocation", "/checkpoints/bronze_schema")
#          .load(raw_landing_path)
#          .withColumn("_ingested_at", current_timestamp())
#          .withColumn("_file_source", input_file_name())
# )
# bronze_df.writeStream.format("delta") \
#     .outputMode("append") \
#     .option("checkpointLocation", "/checkpoints/bronze_delta") \
#     .toTable("default.bronze_unstructured_docs")
#
# LOCAL SIMULATION (Pandas, for this capstone project environment):
# ------------------------------------------------------------------
def ingest_bronze(raw_records: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Ingests raw unstructured text/log records into the Bronze Lakehouse table.
    Enriches with metadata columns (_ingested_at timestamp, _file_source) and
    persists as Parquet alongside an atomic Delta transaction log commit.
    """
    if not raw_records:
        logger.warning("[BRONZE] Ingest called with empty record list.")
        if BRONZE_PARQUET.exists():
            return pd.read_parquet(BRONZE_PARQUET)
        return pd.DataFrame(columns=["document_id", "raw_content", "_ingested_at", "_file_source"])

    now_iso = datetime.now(timezone.utc).isoformat()
    processed_records = []

    for idx, rec in enumerate(raw_records):
        doc_id = rec.get("document_id") or f"DOC_{uuid.uuid4().hex[:6].upper()}"
        content = rec.get("raw_content", "").strip()
        source = rec.get("file_source") or "uploaded_batch.log"

        processed_records.append({
            "document_id": doc_id,
            "raw_content": content,
            "_ingested_at": now_iso,
            "_file_source": source
        })

    incoming_df = pd.DataFrame(processed_records)

    # Append to existing bronze parquet if it exists, or create new
    if BRONZE_PARQUET.exists():
        existing_df = pd.read_parquet(BRONZE_PARQUET)
        # Deduplicate by document_id or append
        existing_ids = set(existing_df["document_id"])
        # If document already exists, we update; otherwise append
        new_records = incoming_df[~incoming_df["document_id"].isin(existing_ids)]
        updated_records = incoming_df[incoming_df["document_id"].isin(existing_ids)]

        updated_existing = existing_df[~existing_df["document_id"].isin(incoming_df["document_id"])]
        final_df = pd.concat([updated_existing, incoming_df], ignore_index=True)
        records_added = len(new_records)
        records_updated = len(updated_records)
    else:
        final_df = incoming_df
        records_added = len(incoming_df)
        records_updated = 0

    # Write Parquet storage
    final_df.to_parquet(BRONZE_PARQUET, index=False, engine="pyarrow")

    # Write simulated Delta Transaction Log
    write_delta_commit(
        delta_log_dir=BRONZE_DELTA_LOG,
        operation="WRITE_APPEND",
        records_added=records_added,
        records_updated=records_updated,
        records_total=len(final_df),
        file_path=str(BRONZE_PARQUET),
        details={"source_batches": len(raw_records)}
    )

    logger.info(f"[BRONZE] Ingested {len(incoming_df)} records (Total bronze: {len(final_df)})")
    print(f"[BRONZE] Ingested {len(incoming_df)} records")
    return final_df
