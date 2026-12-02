import time
import logging
import pandas as pd
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

from app.config import (
    BRONZE_PARQUET,
    SILVER_PARQUET,
    GOLD_PARQUET,
    BRONZE_DELTA_LOG,
    SILVER_DELTA_LOG,
    GOLD_DELTA_LOG,
    SAMPLE_DOCUMENTS,
    EMBEDDING_DIMENSION
)
from app.pipeline.bronze import ingest_bronze
from app.pipeline.silver import process_silver
from app.pipeline.gold import generate_gold
from app.pipeline.merge import merge_upsert
from app.pipeline.delta_log import read_delta_history
from app.pipeline.embeddings import get_embedding_engine_name

logger = logging.getLogger("Lakehouse.Service")

class LakehouseService:
    def __init__(self):
        self.last_run_timestamp: Optional[str] = None
        self.last_run_timings: Dict[str, float] = {
            "bronze_ms": 0.0,
            "silver_ms": 0.0,
            "gold_ms": 0.0,
            "total_ms": 0.0
        }
        # Pre-seed if fresh instance
        self.ensure_initialized()

    def ensure_initialized(self):
        """Initializes lakehouse with pre-seeded sample documents if any layer parquet is missing."""
        if not (BRONZE_PARQUET.exists() and SILVER_PARQUET.exists() and GOLD_PARQUET.exists()):
            logger.info("Initializing Lakehouse with pre-seeded EV charging station logs...")
            self.run_pipeline(documents=SAMPLE_DOCUMENTS)

    def reset_lakehouse(self) -> Dict[str, Any]:
        """Resets all layers to the clean pre-seeded 3 EV charging station sample records."""
        for p in [BRONZE_PARQUET, SILVER_PARQUET, GOLD_PARQUET]:
            if p.exists():
                try:
                    p.unlink()
                except Exception:
                    pass
        # Clear log files
        for log_dir in [BRONZE_DELTA_LOG, SILVER_DELTA_LOG, GOLD_DELTA_LOG]:
            if log_dir.exists():
                for f in log_dir.glob("*.json"):
                    try:
                        f.unlink()
                    except Exception:
                        pass
        return self.run_pipeline(documents=SAMPLE_DOCUMENTS)

    def run_pipeline(self, documents: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
        """
        Executes the full Medallion Architecture pipeline:
        Raw Ingestion -> Bronze Enriched Parquet
        -> Silver Cleaned & Token Chunks
        -> Gold Embeddings with Schema Validation & Delta Merge
        """
        start_overall = time.time()
        docs_to_ingest = documents if documents is not None else SAMPLE_DOCUMENTS

        # 1. Bronze Stage
        t0 = time.time()
        bronze_df = ingest_bronze(docs_to_ingest)
        bronze_ms = round((time.time() - t0) * 1000, 2)

        # 2. Silver Stage
        t1 = time.time()
        silver_df = process_silver(bronze_df)
        silver_ms = round((time.time() - t1) * 1000, 2)

        # 3. Gold Stage (Embedding + Vector Table generation)
        t2 = time.time()
        incoming_gold_df = generate_gold(silver_df)

        # 4. Delta Lake MERGE / UPSERT into target Gold table
        existing_gold = pd.read_parquet(GOLD_PARQUET) if GOLD_PARQUET.exists() else pd.DataFrame()
        # Merge handles upsert and writing to Parquet & Delta log
        final_gold_df, inserted, updated = merge_upsert(existing_gold, incoming_gold_df)
        gold_ms = round((time.time() - t2) * 1000, 2)

        total_ms = round((time.time() - start_overall) * 1000, 2)

        self.last_run_timestamp = datetime.now(timezone.utc).isoformat()
        self.last_run_timings = {
            "bronze_ms": bronze_ms,
            "silver_ms": silver_ms,
            "gold_ms": gold_ms,
            "total_ms": total_ms
        }

        return {
            "status": "success",
            "message": f"Pipeline completed in {total_ms}ms",
            "timings": self.last_run_timings,
            "counts": {
                "bronze_records": len(bronze_df),
                "silver_chunks": len(silver_df),
                "gold_vectors": len(final_gold_df),
                "gold_inserted": inserted,
                "gold_updated": updated
            }
        }

    def get_bronze_records(self) -> List[Dict[str, Any]]:
        """Returns records from the Bronze layer."""
        if not BRONZE_PARQUET.exists():
            return []
        df = pd.read_parquet(BRONZE_PARQUET)
        return df.to_dict(orient="records")

    def get_silver_records(self) -> List[Dict[str, Any]]:
        """Returns chunk records from the Silver layer."""
        if not SILVER_PARQUET.exists():
            return []
        df = pd.read_parquet(SILVER_PARQUET)
        return df.to_dict(orient="records")

    def get_gold_records(self, truncate_embedding: bool = True) -> List[Dict[str, Any]]:
        """
        Returns records from the Gold layer. Truncates the 384-d vector
        for efficient frontend transmission while indicating true dimension.
        """
        if not GOLD_PARQUET.exists():
            return []
        df = pd.read_parquet(GOLD_PARQUET)
        records = df.to_dict(orient="records")

        if truncate_embedding:
            for rec in records:
                vec = rec.get("embedding_vector", [])
                if hasattr(vec, "tolist"):
                    vec = vec.tolist()
                elif not isinstance(vec, list):
                    vec = list(vec)

                if len(vec) > 5:
                    rec["embedding_preview"] = [round(float(v), 4) for v in vec[:5]] + ["..."]
                    rec["full_dimension"] = len(vec)
                    # Don't serialize all 384 floats in the large table view
                    del rec["embedding_vector"]
                else:
                    rec["embedding_preview"] = [float(v) for v in vec]
                    rec["full_dimension"] = len(vec)
                    if "embedding_vector" in rec:
                        del rec["embedding_vector"]

        return records

    def get_delta_log(self, layer: str) -> List[Dict[str, Any]]:
        """Reads commit log entries for bronze, silver, or gold."""
        layer = layer.lower().strip()
        if layer == "bronze":
            return read_delta_history(BRONZE_DELTA_LOG)
        elif layer == "silver":
            return read_delta_history(SILVER_DELTA_LOG)
        elif layer == "gold":
            return read_delta_history(GOLD_DELTA_LOG)
        else:
            raise ValueError(f"Invalid layer '{layer}'. Must be 'bronze', 'silver', or 'gold'.")

    def get_stats(self) -> Dict[str, Any]:
        """Calculates aggregate stats across the lakehouse."""
        bronze_count = len(pd.read_parquet(BRONZE_PARQUET)) if BRONZE_PARQUET.exists() else 0
        silver_count = 0
        avg_chunk_length = 0.0

        if SILVER_PARQUET.exists():
            silver_df = pd.read_parquet(SILVER_PARQUET)
            silver_count = len(silver_df)
            if silver_count > 0 and "chunk_length" in silver_df.columns:
                avg_chunk_length = round(float(silver_df["chunk_length"].mean()), 1)

        gold_count = len(pd.read_parquet(GOLD_PARQUET)) if GOLD_PARQUET.exists() else 0

        return {
            "total_documents": bronze_count,
            "total_chunks": silver_count,
            "total_embeddings": gold_count,
            "avg_chunk_length_words": avg_chunk_length,
            "embedding_dimension": EMBEDDING_DIMENSION,
            "last_run_timestamp": self.last_run_timestamp,
            "last_run_timings": self.last_run_timings,
            "embedding_engine": get_embedding_engine_name()
        }

# Global singleton service instance
lakehouse_service = LakehouseService()
