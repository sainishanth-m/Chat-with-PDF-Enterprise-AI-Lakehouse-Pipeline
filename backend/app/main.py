import logging
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as api_router

# Configure logging to mimic distributed pipeline logs
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] [%(name)s] %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

logger = logging.getLogger("Lakehouse.Main")

app = FastAPI(
    title="Enterprise AI Lakehouse Pipeline API",
    description="Simulated Azure Databricks + Delta Lake Medallion Architecture (Bronze -> Silver -> Gold) for Generative AI & RAG",
    version="1.0.0"
)

# Enable CORS for local React dashboard
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Lakehouse API routes
app.include_router(api_router)

@app.get("/")
def health_check():
    return {
        "project": "Enterprise AI Lakehouse Pipeline",
        "role": "Local Simulation (Azure Databricks + Delta Lake Medallion Architecture)",
        "status": "online",
        "docs_url": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
