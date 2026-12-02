import os
import shutil
from pathlib import Path
from dotenv import load_dotenv

# Base Paths
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

# On Vercel serverless, the project directory is read-only; use /tmp for writable Parquet & _delta_log
if os.getenv("VERCEL"):
    DATA_DIR = Path("/tmp/lakehouse_data")
    _seed_dir = BASE_DIR / "data"
    if not DATA_DIR.exists() and _seed_dir.exists():
        shutil.copytree(_seed_dir, DATA_DIR, dirs_exist_ok=True)
else:
    DATA_DIR = BASE_DIR / "data"

BRONZE_DIR = DATA_DIR / "bronze"
SILVER_DIR = DATA_DIR / "silver"
GOLD_DIR = DATA_DIR / "gold"

# Delta Log Directories
BRONZE_DELTA_LOG = BRONZE_DIR / "_delta_log"
SILVER_DELTA_LOG = SILVER_DIR / "_delta_log"
GOLD_DELTA_LOG = GOLD_DIR / "_delta_log"

# Parquet file paths
BRONZE_PARQUET = BRONZE_DIR / "bronze_records.parquet"
SILVER_PARQUET = SILVER_DIR / "silver_chunks.parquet"
GOLD_PARQUET = GOLD_DIR / "gold_vectors.parquet"

# Ensure all directories exist
for path in [
    BRONZE_DIR, SILVER_DIR, GOLD_DIR,
    BRONZE_DELTA_LOG, SILVER_DELTA_LOG, GOLD_DELTA_LOG
]:
    path.mkdir(parents=True, exist_ok=True)

# Chunking Configuration
CHUNK_SIZE_WORDS = 40
CHUNK_OVERLAP_WORDS = 10

# Embedding Configuration
EMBEDDING_DIMENSION = 384
EMBEDDING_MODEL_NAME = "all-MiniLM-L6-v2"

# Pre-seeded EV Charging Hub Log Sample Documents
SAMPLE_DOCUMENTS = [
    {
        "document_id": "DOC_101",
        "raw_content": "Jio-bp EV station server initialized successfully. All systems operational in Navi Mumbai block A.",
        "file_source": "station_init_logs.json"
    },
    {
        "document_id": "DOC_102",
        "raw_content": "Error: Charger unit #4 failed during session. Code: ERR_OVERHEAT_89. Maintenance team alerted.",
        "file_source": "telemetry_alerts.log"
    },
    {
        "document_id": "DOC_103",
        "raw_content": "Daily report: High traffic logged at EV charging hub between 14:00 and 18:00. Average session duration 45 mins.",
        "file_source": "daily_utilization.txt"
    }
]
