import logging
import pandas as pd
from typing import Tuple

from app.config import GOLD_PARQUET, GOLD_DELTA_LOG
from app.pipeline.delta_log import write_delta_commit

logger = logging.getLogger("Lakehouse.Merge")

# ------------------------------------------------------------------
# PRODUCTION EQUIVALENT (Databricks Delta Lake SQL / Python API):
#
# -- Delta Lake SQL MERGE INTO Syntax:
# MERGE INTO default.gold_vector_index AS target
# USING incoming_gold_updates AS source
# ON target.chunk_id = source.chunk_id
# WHEN MATCHED THEN
#   UPDATE SET
#     target.chunk_text = source.chunk_text,
#     target.embedding_vector = source.embedding_vector,
#     target.embedding_dimension = source.embedding_dimension,
#     target._created_at = source._created_at
# WHEN NOT MATCHED THEN
#   INSERT (
#     chunk_id,
#     document_id,
#     chunk_text,
#     embedding_vector,
#     embedding_dimension,
#     _created_at
#   )
#   VALUES (
#     source.chunk_id,
#     source.document_id,
#     source.chunk_text,
#     source.embedding_vector,
#     source.embedding_dimension,
#     source._created_at
#   );
#
# -- Or in PySpark DeltaTable API:
# from delta.tables import DeltaTable
# delta_table = DeltaTable.forName(spark, "default.gold_vector_index")
# delta_table.alias("target") \
#     .merge(incoming_df.alias("source"), "target.chunk_id = source.chunk_id") \
#     .whenMatchedUpdateAll() \
#     .whenNotMatchedInsertAll() \
#     .execute()
#
# LOCAL SIMULATION (Pandas, for this capstone project environment):
# ------------------------------------------------------------------
def merge_upsert(
    existing_df: pd.DataFrame,
    incoming_df: pd.DataFrame
) -> Tuple[pd.DataFrame, int, int]:
    """
    Simulates Delta Lake MERGE INTO operation over the Gold vector table:
    - Updates records where chunk_id matches.
    - Inserts records where chunk_id does not exist in target.
    Persists resulting Parquet and writes an atomic MERGE commit to _delta_log.
    """
    if incoming_df.empty:
        return existing_df, 0, 0

    if existing_df.empty:
        # Pure insert
        final_df = incoming_df.copy()
        inserted_count = len(incoming_df)
        updated_count = 0
    else:
        existing_ids = set(existing_df["chunk_id"])
        incoming_ids = set(incoming_df["chunk_id"])

        matched_ids = existing_ids.intersection(incoming_ids)
        not_matched_incoming_ids = incoming_ids - existing_ids

        # Unmatched existing rows (kept as is)
        unmatched_existing = existing_df[~existing_df["chunk_id"].isin(matched_ids)]

        # Updated existing + newly inserted
        final_df = pd.concat([unmatched_existing, incoming_df], ignore_index=True)
        inserted_count = len(not_matched_incoming_ids)
        updated_count = len(matched_ids)

    # Persist updated Gold Parquet
    final_df.to_parquet(GOLD_PARQUET, index=False, engine="pyarrow")

    # Record MERGE in Delta Transaction Log
    write_delta_commit(
        delta_log_dir=GOLD_DELTA_LOG,
        operation="DELTA_MERGE_UPSERT",
        records_added=inserted_count,
        records_updated=updated_count,
        records_total=len(final_df),
        file_path=str(GOLD_PARQUET),
        details={
            "join_key": "chunk_id",
            "matched_updates": updated_count,
            "unmatched_inserts": inserted_count
        }
    )

    logger.info(
        f"[MERGE] Upserted {len(incoming_df)} records into gold_table "
        f"({inserted_count} inserted, {updated_count} updated)"
    )
    print(
        f"[MERGE] Upserted {len(incoming_df)} records into gold_table "
        f"({inserted_count} inserted, {updated_count} updated)"
    )

    return final_df, inserted_count, updated_count
