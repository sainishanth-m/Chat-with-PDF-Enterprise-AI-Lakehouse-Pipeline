import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any, Optional

logger = logging.getLogger("Lakehouse.DeltaLog")

def get_next_commit_version(delta_log_dir: Path) -> int:
    """
    Simulates Delta Lake transaction log version resolution by scanning
    _delta_log/*.json files and determining the next contiguous version.
    """
    delta_log_dir.mkdir(parents=True, exist_ok=True)
    existing_commits = sorted(list(delta_log_dir.glob("*.json")))
    if not existing_commits:
        return 0
    
    last_file = existing_commits[-1].stem
    try:
        return int(last_file) + 1
    except ValueError:
        return len(existing_commits)

def write_delta_commit(
    delta_log_dir: Path,
    operation: str,
    records_added: int,
    records_updated: int,
    records_total: int,
    file_path: str,
    details: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Appends a new atomic commit JSON to the _delta_log directory,
    mirroring the 20-digit zero-padded naming convention of Delta Lake
    (e.g., 00000000000000000000.json).
    """
    version = get_next_commit_version(delta_log_dir)
    filename = f"{version:020d}.json"
    commit_file = delta_log_dir / filename

    commit_data = {
        "commit_version": version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "engine": "DeltaLake_Simulated_v1.0",
        "operation": operation,
        "metrics": {
            "num_records_added": records_added,
            "num_records_updated": records_updated,
            "total_records": records_total
        },
        "target_file": str(file_path),
        "details": details or {}
    }

    with open(commit_file, "w", encoding="utf-8") as f:
        json.dump(commit_data, f, indent=2)

    logger.info(f"[DELTA_LOG] Wrote commit {filename} for operation {operation}")
    return commit_data

def read_delta_history(delta_log_dir: Path) -> List[Dict[str, Any]]:
    """
    Reads all commit JSON files in chronological order to simulate
    `DESCRIBE HISTORY <delta_table>` in Databricks.
    """
    if not delta_log_dir.exists():
        return []
    
    commits = []
    commit_files = sorted(list(delta_log_dir.glob("*.json")))
    for commit_file in commit_files:
        try:
            with open(commit_file, "r", encoding="utf-8") as f:
                commits.append(json.load(f))
        except Exception as e:
            logger.warning(f"Failed to read commit log {commit_file}: {e}")
            
    return commits
