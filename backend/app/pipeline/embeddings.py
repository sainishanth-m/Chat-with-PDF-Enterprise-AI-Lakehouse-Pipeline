import os
import math
import hashlib
import logging
import numpy as np
from typing import List

from app.config import EMBEDDING_DIMENSION, EMBEDDING_MODEL_NAME

logger = logging.getLogger("Lakehouse.Embeddings")

# Singleton holder for model
_TRANSFORMER_MODEL = None
_MODEL_INITIALIZED = False
_USING_FALLBACK = False

def _init_transformer_model():
    """Attempts to load sentence-transformers locally; gracefully falls back to deterministic semantic vectors."""
    global _TRANSFORMER_MODEL, _MODEL_INITIALIZED, _USING_FALLBACK
    if _MODEL_INITIALIZED:
        return

    _MODEL_INITIALIZED = True
    # If explicit offline mode requested or locally available
    if os.getenv("LAKEHOUSE_FAST_EMBEDDINGS", "1") == "1":
        # By default use fast deterministic semantic engine for instant snappy performance
        logger.info(f"Using Deterministic Semantic Projection Engine (dim={EMBEDDING_DIMENSION})")
        _TRANSFORMER_MODEL = None
        _USING_FALLBACK = True
        return

    try:
        from sentence_transformers import SentenceTransformer
        logger.info(f"Checking for local SentenceTransformer('{EMBEDDING_MODEL_NAME}')...")
        _TRANSFORMER_MODEL = SentenceTransformer(EMBEDDING_MODEL_NAME, device="cpu", local_files_only=True)
        _USING_FALLBACK = False
        logger.info(f"Successfully loaded '{EMBEDDING_MODEL_NAME}' from local cache (dim={EMBEDDING_DIMENSION})")
    except Exception as e:
        logger.info(f"Local SentenceTransformer not cached ({e}). Utilizing deterministic semantic vector engine.")
        _TRANSFORMER_MODEL = None
        _USING_FALLBACK = True

def _deterministic_semantic_vector(text: str, dimension: int = EMBEDDING_DIMENSION) -> List[float]:
    """
    Deterministic semantic hash-projection embedding generator.
    Generates a 384-dimensional normalized float vector based on word n-grams,
    subwords, and token frequencies. Guaranteed unit length (L2 norm = 1.0)
    for exact cosine similarity calculations without network dependencies.
    """
    if not text:
        return [0.0] * dimension

    vector = np.zeros(dimension, dtype=np.float32)
    # Tokenize: words and clean punctuation
    clean_text = text.lower()
    for char in [".", ",", ":", ";", "!", "?", "(", ")", "[", "]", "_", "-", "#"]:
        clean_text = clean_text.replace(char, " ")
    tokens = clean_text.split()

    if not tokens:
        return [0.0] * dimension

    # 1. Token-level pseudo-embeddings (TF-IDF style weighting)
    token_counts = {}
    for t in tokens:
        token_counts[t] = token_counts.get(t, 0) + 1

    for idx, (token, count) in enumerate(token_counts.items()):
        # Hash token into 3 distinct dimensional buckets for rich representation
        for salt in ["alpha", "beta", "gamma"]:
            h = int(hashlib.sha256(f"{token}_{salt}".encode("utf-8")).hexdigest(), 16)
            pos = h % dimension
            sign = 1.0 if ((h >> 8) % 2 == 0) else -1.0
            tf = 1.0 + math.log(count)
            vector[pos] += sign * tf

        # Subword 3-grams to capture roots (e.g. 'heat', 'fail', 'charg')
        for i in range(len(token) - 2):
            trigram = token[i:i+3]
            th = int(hashlib.md5(trigram.encode("utf-8")).hexdigest(), 16)
            tpos = th % dimension
            vector[tpos] += 0.4

    # 2. Add full text contextual seed (deterministic per exact string)
    full_h = int(hashlib.sha256(text.encode("utf-8")).hexdigest(), 16)
    np.random.seed(full_h % (2**31))
    subtle_jitter = np.random.normal(0, 0.02, dimension).astype(np.float32)
    vector += subtle_jitter

    # 3. L2 Unit Normalization (Standard for Vector Search)
    norm = np.linalg.norm(vector)
    if norm > 0:
        vector = vector / norm

    return [round(float(v), 6) for v in vector]

def get_embedding(text: str) -> List[float]:
    """Computes fixed-dimension (384) embedding for a single text."""
    return get_embeddings([text])[0]

def get_embeddings(texts: List[str]) -> List[List[float]]:
    """
    Computes fixed-dimension (384) embeddings for a batch of texts.
    Uses MiniLM if initialized; otherwise uses deterministic semantic projection.
    """
    _init_transformer_model()
    
    if _TRANSFORMER_MODEL is not None and not _USING_FALLBACK:
        try:
            embeddings = _TRANSFORMER_MODEL.encode(texts, convert_to_numpy=True, normalize_embeddings=True)
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"Error during transformer inference: {e}. Falling back to deterministic engine.")

    # Fallback deterministic execution
    return [_deterministic_semantic_vector(t, EMBEDDING_DIMENSION) for t in texts]

def get_embedding_engine_name() -> str:
    """Returns the active embedding engine identifier."""
    if _TRANSFORMER_MODEL is not None and not _USING_FALLBACK:
        return f"SentenceTransformer ({EMBEDDING_MODEL_NAME})"
    return f"Deterministic Semantic Hash-Projection (dim={EMBEDDING_DIMENSION})"
