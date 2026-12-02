import os
import time
import logging
from typing import List, Dict, Any, Optional

from app.pipeline.search import search_vectors
from app.models import ChatMessage, ChatSource, ChatResponse
from app.config import GEMINI_API_KEY as CONFIG_GEMINI_KEY

logger = logging.getLogger("Lakehouse.RAG")

SYSTEM_INSTRUCTION = """You are an Enterprise AI Lakehouse Assistant for an unstructured document retrieval and RAG system.
Your job is to answer the user's questions about uploaded documents (such as PDFs, operational logs, reports, and receipts) accurately and helpfully using the provided CONTEXT.

Guidelines:
1. When the user asks for an explanation, summary, or overview of the PDF/document (e.g., "explain what you see in the pdf", "summarize this", "what is this document about"):
   - Provide a well-structured, clear summary covering the main sections, operational metrics, incidents, statistics, traffic patterns, and planned upgrades found in the CONTEXT.
   - Use bold section headers or bullet points to make it easy to read.
2. Ground your factual claims directly in the provided CONTEXT. Cite the document ID (e.g., [DOC_6903CF]) where appropriate.
3. Focus on the actual substantive content of the document (operations, telemetry, data, tables, events) rather than disclaimers or footer notes.
4. If a specific question cannot be answered by the context, state that the uploaded documents do not contain that specific detail.
5. Be concise, direct, and professional.
"""

def generate_rag_answer(
    message: str,
    chat_history: Optional[List[ChatMessage]] = None,
    api_key_override: Optional[str] = None,
    top_k: int = 6,
    file_name: Optional[str] = None,
    document_id: Optional[str] = None
) -> Dict[str, Any]:
    """
    Executes the conversational RAG pipeline:
    1. Retrieves top-k matching chunks from the Gold Lakehouse layer via cosine similarity or broad summary retrieval.
    2. Builds the grounded prompt with context and conversation history.
    3. Calls Google's Gemini API via google-generativeai SDK.
    4. Handles missing keys or network errors gracefully with informative fallbacks.
    """
    start_time = time.time()
    
    # 1. Vector Retrieval Stage over Gold Layer (with optional file scoping & broad query handling)
    search_res = search_vectors(
        query=message,
        top_k=top_k,
        document_id=document_id,
        file_name=file_name
    )
    raw_results = search_res.get("results", [])

    sources: List[Dict[str, Any]] = []
    context_blocks = []

    for item in raw_results:
        sources.append({
            "chunk_id": item["chunk_id"],
            "document_id": item["document_id"],
            "chunk_text": item["chunk_text"],
            "similarity_score": item["similarity_score"]
        })
        context_blocks.append(
            f"--- Document: {item['document_id']} (Chunk: {item['chunk_id']}, Score: {round(item['similarity_score']*100)}%) ---\n"
            f"{item['chunk_text']}"
        )

    context_str = "\n\n".join(context_blocks) if context_blocks else "No relevant documents found in the Gold table."

    # 2. Determine Gemini API Key
    api_key = (api_key_override or os.getenv("GEMINI_API_KEY", "") or CONFIG_GEMINI_KEY).strip()

    # 3. If API key is available, attempt Gemini generation
    if api_key:
        try:
            # Build conversational turns
            messages_payload = []
            if chat_history:
                for turn in chat_history[-4:]:
                    role = "user" if turn.role.lower() in ("user", "human") else "model"
                    messages_payload.append({"role": role, "parts": [{"text": turn.content}]})

            user_prompt = (
                f"CONTEXT FROM ENTERPRISE LAKEHOUSE (Gold Layer):\n"
                f"{context_str}\n\n"
                f"USER QUESTION: {message}"
            )
            messages_payload.append({"role": "user", "parts": [{"text": user_prompt}]})

            model_candidates = [
                "models/gemini-2.5-flash",
                "gemini-2.5-flash",
                "models/gemini-flash-latest",
                "models/gemini-2.5-pro",
                "models/gemini-1.5-flash",
                "gemini-1.5-flash"
            ]
            response_text = None
            used_candidate = None

            try:
                import google.generativeai as genai
                genai.configure(api_key=api_key)
                sdk_payload = [{"role": m["role"], "parts": [p["text"] for p in m["parts"]]} for m in messages_payload]
                for candidate in model_candidates:
                    try:
                        model = genai.GenerativeModel(
                            model_name=candidate,
                            system_instruction=SYSTEM_INSTRUCTION
                        )
                        response = model.generate_content(sdk_payload)
                        response_text = response.text
                        used_candidate = candidate
                        break
                    except Exception as cand_err:
                        logger.debug(f"Candidate {candidate} failed: {cand_err}")
                        continue
            except ImportError:
                import json
                import urllib.request
                for candidate in ["gemini-2.5-flash", "gemini-1.5-flash"]:
                    try:
                        url = f"https://generativelanguage.googleapis.com/v1beta/models/{candidate}:generateContent?key={api_key}"
                        body = json.dumps({
                            "system_instruction": {"parts": [{"text": SYSTEM_INSTRUCTION}]},
                            "contents": messages_payload,
                        }).encode("utf-8")
                        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
                        with urllib.request.urlopen(req, timeout=25) as resp:
                            data = json.loads(resp.read().decode("utf-8"))
                            response_text = data["candidates"][0]["content"]["parts"][0]["text"]
                            used_candidate = candidate
                            break
                    except Exception as rest_err:
                        logger.debug(f"REST candidate {candidate} failed: {rest_err}")
                        continue

            if response_text is not None:
                duration_ms = round((time.time() - start_time) * 1000, 2)
                return {
                    "answer": response_text,
                    "sources": sources,
                    "model_used": f"Google Gemini ({used_candidate})",
                    "latency_ms": duration_ms
                }
            else:
                raise RuntimeError("All Gemini model candidates exhausted.")

        except Exception as e:
            logger.error(f"Gemini API generation failed: {e}")
            # Graceful fallback message with retrieved context
            fallback_answer = (
                f"Retrieval succeeded from the Gold Lakehouse layer, but generation with Google Gemini failed ({str(e)}).\n\n"
                f"**Extracted Relevant Context from Lakehouse:**\n"
            )
            for s in sources[:3]:
                fallback_answer += f"- **[{s['document_id']}]**: {s['chunk_text']} *(Score: {round(s['similarity_score']*100)}%)*\n"

            duration_ms = round((time.time() - start_time) * 1000, 2)
            return {
                "answer": fallback_answer,
                "sources": sources,
                "model_used": "Retrieval Fallback (API Error)",
                "latency_ms": duration_ms
            }

    # 4. Fallback when no GEMINI_API_KEY is configured
    duration_ms = round((time.time() - start_time) * 1000, 2)
    if not sources or sources[0]["similarity_score"] < 0.05:
        fallback_answer = (
            "I don't have enough information in the uploaded Lakehouse documents to answer this question.\n\n"
            "*Note: No matching chunks found in the Gold vector index.*"
        )
    else:
        top_match = sources[0]
        fallback_answer = (
            f"**Retrieved Answer from Gold Lakehouse Table:**\n\n"
            f"Based on **[{top_match['document_id']}]**: \"{top_match['chunk_text']}\"\n\n"
        )
        if len(sources) > 1 and sources[1]["similarity_score"] > 0.1:
            fallback_answer += f"Additionally, **[{sources[1]['document_id']}]** indicates: \"{sources[1]['chunk_text']}\"\n\n"

        fallback_answer += (
            "\n*(Note: To enable live conversational synthesis with Google Gemini, set `GEMINI_API_KEY` in `backend/.env` "
            "or enter it in the Chat with PDF settings!)*"
        )

    return {
        "answer": fallback_answer,
        "sources": sources,
        "model_used": "Gold Vector Retrieval Engine (RAG Grounded)",
        "latency_ms": duration_ms
    }
