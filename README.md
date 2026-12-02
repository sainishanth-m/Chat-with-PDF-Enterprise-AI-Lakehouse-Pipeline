<div align="center">

# Enterprise AI Lakehouse

**Ingest raw data. Refine through Medallion layers. Retrieve with verified citations.**

A full-stack Medallion Architecture (Bronze &rarr; Silver &rarr; Gold) data lakehouse and Retrieval-Augmented Generation (RAG) workspace that turns unstructured logs, telemetry, JSON, and PDFs into 384-dimensional vector indices and grounded, cited answers—ready for Vercel deployment.

[![Python 3.13](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111)](https://react.dev/)
[![Palantir Blueprint](https://img.shields.io/badge/UI-Palantir%20Blueprint-2563EB)](https://blueprintjs.com/)

[What It Does](#what-enterprise-ai-lakehouse-does) · [How It Works](#how-it-works) · [Quickstart](#quickstart) · [Deploy on Vercel](#deploy-on-vercel) · [API](#api)

</div>

![Enterprise AI Lakehouse Overview Dashboard](docs/screenshots/overview-dashboard.jpg)

## What Enterprise AI Lakehouse does

Enterprise AI Lakehouse simulates an **Azure Databricks + Delta Lake Medallion Architecture (Bronze &rarr; Silver &rarr; Gold)** locally or serverlessly for unstructured text refinement, vector indexing, and conversational RAG. Raw documents and PDFs are ingested with provenance metadata, cleaned and split with a sliding-window chunker, embedded into 384-dimensional unit-normalized vectors, upserted with ACID `MERGE INTO` semantics, and queried through semantic vector search or a Gemini-powered RAG Assistant.

- **Medallion Data Catalog** — OpenMetadata-inspired data catalog & layer inspectors for `default.bronze_unstructured_docs`, `default.silver_chunked_docs`, and `default.gold_vector_index`
- **Columnar Parquet + `_delta_log` Audit Trail** — Stores each layer as Apache Parquet with JSON transaction commit logs (`WRITE_APPEND`, `DELTA_MERGE_UPSERT`)
- **Sliding-Window Chunking** — Splits unstructured documents into 40-word windows with 10-word overlap (`<document_id>_CHK_<index>`) to preserve boundary context
- **384-d Vector Search & Grounded RAG** — Cosine similarity retrieval over Gold embeddings paired with a Dify-inspired conversational RAG Assistant and chunk-level provenance panel
- **Vercel Ready** — Lightweight serverless FastAPI (`api/index.py`) + Vite/React build (`frontend/dist`) configured via `vercel.json`

## Product preview

![Enterprise AI Lakehouse RAG Assistant](docs/screenshots/rag-assistant.png)

## How it works

```mermaid
flowchart LR
    A[PDF, TXT, LOG, JSON] --> B[Bronze Layer: Raw Ingestion & Provenance]
    B --> C[Silver Layer: Clean, Deduplicate & 40-Word Chunking]
    C --> D[Gold Layer: 384-d Embeddings & Delta MERGE INTO]
    D --> E[Cosine Similarity Vector Search]
    E --> F[Gemini RAG Assistant + Source Provenance]
```

## Stack

- **Frontend:** React 19, Vite, Palantir Blueprint (`@blueprintjs/core`, `@blueprintjs/icons`), Lucide React
- **Backend API:** FastAPI, Uvicorn (`backend/app/main.py`, `api/index.py`)
- **Lakehouse & Storage:** Pandas, PyArrow (Apache Parquet), simulated `_delta_log` JSON commits, PyMuPDF (`fitz`)
- **Retrieval & Embeddings:** NumPy, Scikit-Learn, 384-dimensional L2-normalized vectors (`all-MiniLM-L6-v2` / deterministic semantic hash-projection)
- **Generation:** Google Gemini (`google-generativeai` — `gemini-2.5-flash` with fallback chain)
- **Hosting:** Vercel (`vercel.json` + `api/index.py` + `frontend/dist`)

## Quickstart

### Requirements

- Python 3.10+ (tested on 3.13)
- Node.js 18+ and npm
- A Google AI Studio API key (`GEMINI_API_KEY`)

### 1. Clone and configure environment

```bash
git clone <your-github-repo-url>
cd "Enterprise AI Lakehouse"
```

Create `backend/.env` with your Gemini API key:

```env
GEMINI_API_KEY=your_google_gemini_api_key
```

### 2. Install dependencies

```bash
pip install -r backend/requirements.txt
npm --prefix frontend install
```

### 3. Run the application

In terminal one (FastAPI backend):

```bash
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

In terminal two (Vite frontend):

```bash
npm --prefix frontend run dev
```

Open [http://localhost:5173](http://localhost:5173). Interactive API docs are available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

## Deploy on Vercel

Import the repository into Vercel, add `GEMINI_API_KEY` in **Project Settings &rarr; Environment Variables**, and deploy. `vercel.json` automatically builds `frontend/dist` and routes `/api/*` to the FastAPI serverless entrypoint (`api/index.py`), using `/tmp/lakehouse_data` for writable Parquet and `_delta_log` storage.

## API

- `GET /` — API health check
- `GET /api/stats` — Pipeline metrics: document/chunk/embedding counts, avg chunk length, stage latencies
- `POST /api/upload` — Ingests `.pdf`, `.txt`, `.log`, `.json`, `.csv`, `.md` files or pasted text into Bronze &rarr; Silver &rarr; Gold
- `POST /api/upload-json` — Batch JSON document ingestion
- `POST /api/pipeline/run` — Executes full Bronze &rarr; Silver &rarr; Gold orchestration
- `POST /api/pipeline/reset` — Resets lakehouse to the 3 pre-seeded EV charging station logs
- `GET /api/bronze` — Returns Bronze raw records with `_ingested_at` and `_file_source`
- `GET /api/silver` — Returns Silver cleaned and exploded chunk records
- `GET /api/gold` — Returns Gold vector records with 384-d embedding previews
- `POST /api/search` — Cosine similarity vector search over Gold embeddings
- `POST /api/chat` — Conversational RAG endpoint grounded in Gold chunks with source citations
- `GET /api/delta-log/{layer}` — Returns `_delta_log/*.json` commit history for `bronze`, `silver`, or `gold`

## Repository layout

```text
api/                     Vercel Python serverless entrypoint (api/index.py)
backend/                 FastAPI app, Medallion pipeline modules, services, Parquet & _delta_log data
frontend/                React 19 + Vite + Palantir Blueprint enterprise dashboard & RAG Assistant
docs/screenshots/        Dashboard and RAG Assistant preview images
requirements.txt         Lightweight Python dependencies for Vercel serverless deployment
vercel.json              Vercel build and /api/* rewrite configuration
```
