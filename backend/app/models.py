from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime

# Input upload schemas
class UploadDocumentRequest(BaseModel):
    document_id: Optional[str] = None
    raw_content: str = Field(..., min_length=1, description="Raw unstructured text or log content")
    file_source: Optional[str] = "manual_entry.txt"

class BatchUploadRequest(BaseModel):
    documents: List[UploadDocumentRequest]

# Pipeline trigger request
class PipelineRunRequest(BaseModel):
    include_samples: Optional[bool] = False
    documents: Optional[List[UploadDocumentRequest]] = None

# Search Request & Response
class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, description="Natural language search query")
    top_k: Optional[int] = Field(default=3, ge=1, le=20)

class SearchResultItem(BaseModel):
    chunk_id: str
    document_id: str
    chunk_text: str
    similarity_score: float
    rank: int

class SearchResponse(BaseModel):
    query: str
    top_k: int
    results: List[SearchResultItem]
    latency_ms: float

# Chat with PDF / RAG Schemas
class ChatMessage(BaseModel):
    role: str # "user" or "model" / "assistant"
    content: str

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="User's natural language question")
    chat_history: Optional[List[ChatMessage]] = Field(default_factory=list, description="Prior conversation turns for memory")
    api_key: Optional[str] = Field(default=None, description="Optional Gemini API key override")
    file_name: Optional[str] = Field(default=None, description="Optional active file/document name being viewed")
    document_id: Optional[str] = Field(default=None, description="Optional document ID filter")

class ChatSource(BaseModel):
    chunk_id: str
    document_id: str
    chunk_text: str
    similarity_score: float

class ChatResponse(BaseModel):
    answer: str
    sources: List[ChatSource]
    model_used: str
    latency_ms: float

# Stats Models
class StageTiming(BaseModel):
    bronze_ms: float
    silver_ms: float
    gold_ms: float
    total_ms: float

class LakehouseStats(BaseModel):
    total_documents: int
    total_chunks: int
    total_embeddings: int
    avg_chunk_length_words: float
    embedding_dimension: int
    last_run_timestamp: Optional[str] = None
    last_run_timings: Optional[StageTiming] = None
    embedding_engine: str

# Delta log entry representation
class DeltaCommitRecord(BaseModel):
    version: int
    timestamp: str
    operation: str
    records_added: int
    records_updated: int
    records_total: int
    file_path: str
    details: Optional[Dict[str, Any]] = None
