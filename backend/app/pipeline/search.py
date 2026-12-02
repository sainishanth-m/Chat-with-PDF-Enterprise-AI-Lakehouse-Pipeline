import time
import re
import logging
from typing import List, Dict, Any, Optional
import numpy as np
import pandas as pd

from app.config import GOLD_PARQUET, BRONZE_PARQUET
from app.pipeline.embeddings import get_embedding

logger = logging.getLogger("Lakehouse.Search")

DISCLAIMER_PHRASES = [
    "sample document generated for demonstration purposes",
    "all figures are fictional",
    "chat with pdf feature"
]

def is_broad_or_summary_query(query: str) -> bool:
    """Detects whether a user is asking for a general document summary or overview."""
    q = query.lower().strip()
    broad_triggers = [
        "explain", "summary", "summarize", "overview", "what is this", "what's this",
        "what do you see", "what you see", "what u see", "tell me about", "describe",
        "what is in", "what's in", "about the pdf", "about this pdf", "contents",
        "what does the pdf say", "what does the document say", "give me a summary",
        "breakdown", "report summary", "whole document", "everything in"
    ]
    if any(trigger in q for trigger in broad_triggers):
        return True

    meta_words = {
        "pdf", "document", "documents", "file", "explain", "see", "what", "is",
        "in", "the", "u", "you", "tell", "me", "about", "show", "can", "to",
        "this", "please", "read", "it", "a", "an", "of", "and", "hello", "hi"
    }
    tokens = [w for w in re.findall(r"\b\w+\b", q) if w not in meta_words]
    return len(tokens) <= 1

def _find_target_doc_ids(
    gold_df: pd.DataFrame,
    document_id: Optional[str] = None,
    file_name: Optional[str] = None
) -> List[str]:
    """Finds matching document IDs in the lakehouse for the given file or active document."""
    if document_id and document_id in gold_df["document_id"].values:
        return [document_id]

    if file_name and BRONZE_PARQUET.exists():
        try:
            bronze_df = pd.read_parquet(BRONZE_PARQUET)
            clean_fn = file_name.strip().lower()
            matched = bronze_df[bronze_df["_file_source"].astype(str).str.lower().str.contains(clean_fn, na=False, regex=False)]
            if not matched.empty:
                return matched["document_id"].tolist()
        except Exception as e:
            logger.warning(f"Error querying bronze for file_name '{file_name}': {e}")

    # Fallback to the most recent document ID present in Gold table
    unique_docs = gold_df["document_id"].unique().tolist()
    return unique_docs[-1:] if unique_docs else []

def search_vectors(
    query: str,
    top_k: int = 5,
    document_id: Optional[str] = None,
    file_name: Optional[str] = None
) -> Dict[str, Any]:
    """
    Performs cosine similarity vector search over the Gold vector table.
    Includes:
    - Broad query detection to return full sequential chunks for document overviews.
    - Query sanitization to remove meta-words ('pdf', 'document') that skew retrieval.
    - Boilerplate / disclaimer de-prioritization.
    - Deduplication across duplicate documents to maximize information diversity.
    - Optional scoping by document_id or file_name.
    """
    start_time = time.time()
    
    if not query or not query.strip():
        return {"query": query, "top_k": top_k, "results": [], "latency_ms": 0.0}

    if not GOLD_PARQUET.exists():
        logger.warning("[SEARCH] Gold table parquet file does not exist yet.")
        return {"query": query, "top_k": top_k, "results": [], "latency_ms": 0.0}

    gold_df = pd.read_parquet(GOLD_PARQUET)
    if gold_df.empty:
        return {"query": query, "top_k": top_k, "results": [], "latency_ms": 0.0}

    # Case A: Broad / Summary Query ("explain what you see in the pdf", "summarize", etc.)
    if is_broad_or_summary_query(query):
        target_doc_ids = _find_target_doc_ids(gold_df, document_id, file_name)
        subset_df = gold_df[gold_df["document_id"].isin(target_doc_ids)] if target_doc_ids else gold_df
        
        # Take distinct chunks sequentially
        results = []
        seen_texts = set()
        
        # Sort by chunk_id to preserve document flow
        subset_sorted = subset_df.sort_values(by="chunk_id")
        
        for rank, (_, row) in enumerate(subset_sorted.iterrows(), start=1):
            text = str(row["chunk_text"]).strip()
            norm_key = " ".join(text.lower().split()[:12])
            if norm_key in seen_texts:
                continue
            seen_texts.add(norm_key)

            # Suppress pure disclaimer chunks in broad overview
            if any(phrase in text.lower() for phrase in DISCLAIMER_PHRASES) and len(text.split()) < 45:
                continue

            results.append({
                "chunk_id": str(row["chunk_id"]),
                "document_id": str(row["document_id"]),
                "chunk_text": text,
                "similarity_score": round(max(0.70, 0.98 - (rank * 0.015)), 4),
                "rank": len(results) + 1
            })
            if len(results) >= max(top_k, 12):
                break

        duration_ms = round((time.time() - start_time) * 1000, 2)
        logger.info(f"[SEARCH] Broad query '{query[:30]}...' returned {len(results)} sequential chunks in {duration_ms}ms")
        return {
            "query": query,
            "top_k": len(results),
            "results": results,
            "latency_ms": duration_ms,
            "query_type": "summary_overview"
        }

    # Case B: Specific Information Query (Vector Similarity Retrieval)
    # 1. Clean query by stripping meta filler words that distort semantic matching
    meta_stopwords = {
        "pdf", "document", "documents", "file", "please", "can", "you",
        "tell", "me", "what", "is", "in", "the", "see", "explain", "about",
        "show", "find", "check"
    }
    clean_tokens = [w for w in re.findall(r"\b\w+\b", query.lower()) if w not in meta_stopwords]
    search_text = " ".join(clean_tokens) if clean_tokens else query.strip()

    # 2. Embed sanitized query
    query_vector = np.array(get_embedding(search_text), dtype=np.float32)
    q_norm = np.linalg.norm(query_vector)
    if q_norm > 0:
        query_vector = query_vector / q_norm

    # 3. Extract matrix of stored gold vectors
    matrix = np.vstack(gold_df["embedding_vector"].values).astype(np.float32)
    matrix_norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    matrix_norms[matrix_norms == 0] = 1.0
    normalized_matrix = matrix / matrix_norms

    # 4. Compute Cosine Similarities
    similarities = np.dot(normalized_matrix, query_vector)

    # 5. Optional boost for target document if specified
    if document_id or file_name:
        target_ids = set(_find_target_doc_ids(gold_df, document_id, file_name))
        for i, doc_id in enumerate(gold_df["document_id"]):
            if doc_id in target_ids:
                similarities[i] += 0.15

    # 6. Penalize boilerplate disclaimer chunks
    for i, chunk_txt in enumerate(gold_df["chunk_text"]):
        c_low = str(chunk_txt).lower()
        if any(phrase in c_low for phrase in DISCLAIMER_PHRASES):
            similarities[i] -= 0.35

    # 7. Rank and deduplicate
    top_indices = np.argsort(similarities)[::-1]

    results = []
    seen_texts = set()
    for idx in top_indices:
        score = float(similarities[idx])
        clamped_score = max(0.0, min(1.0, score))
        row = gold_df.iloc[idx]
        text = str(row["chunk_text"]).strip()

        # Deduplication check across duplicate uploads
        norm_key = " ".join(text.lower().split()[:12])
        if norm_key in seen_texts:
            continue
        seen_texts.add(norm_key)

        results.append({
            "chunk_id": str(row["chunk_id"]),
            "document_id": str(row["document_id"]),
            "chunk_text": text,
            "similarity_score": round(clamped_score, 4),
            "rank": len(results) + 1
        })

        if len(results) >= top_k:
            break

    duration_ms = round((time.time() - start_time) * 1000, 2)
    logger.info(f"[SEARCH] Query '{query[:30]}...' matched {len(results)} distinct chunks in {duration_ms}ms")
    return {
        "query": query,
        "top_k": top_k,
        "results": results,
        "latency_ms": duration_ms,
        "query_type": "vector_similarity"
    }
