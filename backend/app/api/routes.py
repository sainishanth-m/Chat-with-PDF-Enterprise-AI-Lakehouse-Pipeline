import json
import logging
from typing import Optional, List
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, status
from fastapi.responses import JSONResponse

from app.models import (
    UploadDocumentRequest,
    BatchUploadRequest,
    PipelineRunRequest,
    SearchRequest,
    SearchResponse,
    LakehouseStats,
    ChatRequest,
    ChatResponse
)
from app.services.lakehouse_service import lakehouse_service
from app.services.rag_service import generate_rag_answer
from app.pipeline.search import search_vectors
from app.config import SAMPLE_DOCUMENTS

logger = logging.getLogger("Lakehouse.API")
router = APIRouter(prefix="/api", tags=["Lakehouse"])

@router.post("/upload")
async def upload_document(
    file: Optional[UploadFile] = File(None),
    raw_content: Optional[str] = Form(None),
    document_id: Optional[str] = Form(None),
    file_source: Optional[str] = Form(None)
):
    """
    Accepts raw text or log documents either via file upload (.txt, .log, .json)
    or direct pasted text form input. Validates input and ingests into the Bronze layer.
    """
    content = ""
    source = file_source or "manual_entry.log"

    # Case 1: Uploaded file
    if file is not None:
        filename = file.filename or "unknown.txt"
        allowed_extensions = (".txt", ".log", ".json", ".csv", ".md", ".pdf")
        if not filename.lower().endswith(allowed_extensions):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported file format '{filename}'. Please upload .pdf, .txt, .log, or .json files."
            )
        try:
            raw_bytes = await file.read()
            if filename.lower().endswith(".pdf"):
                pages_text = []
                try:
                    import fitz  # PyMuPDF
                    doc = fitz.open(stream=raw_bytes, filetype="pdf")
                    for page_num in range(len(doc)):
                        page_text = doc[page_num].get_text()
                        if page_text.strip():
                            pages_text.append(page_text.strip())
                except ImportError:
                    import io
                    from pypdf import PdfReader
                    reader = PdfReader(io.BytesIO(raw_bytes))
                    for page in reader.pages:
                        page_text = page.extract_text() or ""
                        if page_text.strip():
                            pages_text.append(page_text.strip())
                content = "\n\n".join(pages_text)
                if not content.strip():
                    raise ValueError("PDF file appears to be empty or contains only non-extractable raster images.")
            else:
                content = raw_bytes.decode("utf-8", errors="replace")
            source = filename
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to read file content: {str(e)}"
            )

    # Case 2: Pasted text
    elif raw_content is not None and raw_content.strip():
        content = raw_content.strip()
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Document content cannot be empty. Please provide either a file or text content."
        )

    if not content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provided content is empty or contains only whitespace."
        )

    # Prepare document record
    doc_payload = [{
        "document_id": document_id.strip() if document_id and document_id.strip() else None,
        "raw_content": content,
        "file_source": source
    }]

    # Ingest and trigger pipeline update
    run_result = lakehouse_service.run_pipeline(documents=doc_payload)
    return {
        "status": "success",
        "message": f"Successfully ingested and processed document from '{source}'",
        "pipeline_result": run_result
    }

@router.post("/upload-json")
async def upload_json_batch(payload: BatchUploadRequest):
    """Batch ingestion endpoint for multiple unstructured documents in JSON format."""
    if not payload.documents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document list cannot be empty."
        )
    
    docs = [doc.model_dump() for doc in payload.documents]
    run_result = lakehouse_service.run_pipeline(documents=docs)
    return {
        "status": "success",
        "ingested_count": len(docs),
        "pipeline_result": run_result
    }

@router.post("/pipeline/run")
def run_pipeline_endpoint(payload: Optional[PipelineRunRequest] = None):
    """
    Executes the full Bronze -> Silver -> Gold pipeline.
    Optionally re-ingests pre-seeded samples or user-provided documents.
    """
    try:
        docs = None
        if payload and payload.documents:
            docs = [d.model_dump() for d in payload.documents]
        elif payload and payload.include_samples:
            docs = SAMPLE_DOCUMENTS

        result = lakehouse_service.run_pipeline(documents=docs)
        return result
    except Exception as e:
        logger.error(f"Pipeline run error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Pipeline execution failed: {str(e)}"
        )

@router.post("/pipeline/reset")
def reset_pipeline_endpoint():
    """Resets the entire lakehouse to default 3 pre-seeded EV charging station logs."""
    try:
        result = lakehouse_service.reset_lakehouse()
        return {
            "status": "success",
            "message": "Lakehouse successfully reset to initial 3 pre-seeded records",
            "pipeline_result": result
        }
    except Exception as e:
        logger.error(f"Reset error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/bronze")
def get_bronze():
    """Returns raw unstructured documents enriched with ingestion metadata from the Bronze Parquet table."""
    records = lakehouse_service.get_bronze_records()
    return {
        "layer": "bronze",
        "table_name": "bronze_unstructured_docs",
        "count": len(records),
        "records": records
    }

@router.get("/silver")
def get_silver():
    """Returns cleaned and exploded text chunks from the Silver Parquet table."""
    records = lakehouse_service.get_silver_records()
    return {
        "layer": "silver",
        "table_name": "silver_chunked_docs",
        "count": len(records),
        "records": records
    }

@router.get("/gold")
def get_gold():
    """Returns vector-ready records with truncated embeddings preview from the Gold Parquet table."""
    records = lakehouse_service.get_gold_records(truncate_embedding=True)
    return {
        "layer": "gold",
        "table_name": "gold_vector_index",
        "count": len(records),
        "records": records
    }

@router.post("/search")
def search_endpoint(request: SearchRequest):
    """
    RAG / Semantic Vector Search Demo.
    Generates embedding for query and performs cosine similarity search over Gold layer.
    """
    if not request.query or not request.query.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Search query cannot be empty."
        )

    res = search_vectors(query=request.query, top_k=request.top_k or 3)
    return res

@router.get("/stats")
def get_stats_endpoint():
    """Returns lakehouse summary statistics and stage timing metrics."""
    return lakehouse_service.get_stats()

@router.get("/delta-log/{layer}")
def get_delta_log_endpoint(layer: str):
    """Returns the simulated Delta Lake transaction log commits for a specified layer."""
    try:
        commits = lakehouse_service.get_delta_log(layer)
        return {
            "layer": layer.lower(),
            "commit_count": len(commits),
            "commits": commits
        }
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

@router.post("/chat")
def chat_endpoint(request: ChatRequest):
    """
    Full Conversational RAG Chatbot: 'Chat with PDF / Unstructured Documents'.
    1. Retrieves top-k matching chunks from Gold Layer.
    2. Builds grounded prompt with strict context constraint.
    3. Calls Google Gemini (gemini-1.5-flash / gemini-2.0-flash) via google-generativeai.
    4. Returns grounded natural language answer, source chunks, and latency.
    """
    if not request.message or not request.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Chat message cannot be empty."
        )

    res = generate_rag_answer(
        message=request.message,
        chat_history=request.chat_history,
        api_key_override=request.api_key,
        top_k=6,
        file_name=request.file_name,
        document_id=request.document_id
    )
    return res
