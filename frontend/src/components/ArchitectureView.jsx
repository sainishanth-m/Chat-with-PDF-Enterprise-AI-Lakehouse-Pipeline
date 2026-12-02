import React, { useState } from 'react';
import { ArrowRight, Code, Cpu, Database, FileSpreadsheet, Search, CheckCircle, Terminal } from 'lucide-react';

export default function ArchitectureView() {
  const [selectedStageCode, setSelectedStageCode] = useState('bronze');

  const stageSnippets = {
    bronze: {
      title: 'Bronze Layer: Raw Ingestion & Schema On-Read',
      spark: `# Production Databricks / PySpark Ingestion with Auto Loader
bronze_df = (
    spark.readStream.format("cloudFiles")
         .option("cloudFiles.format", "json")
         .load("/mnt/raw_landing/ev_logs")
         .withColumn("_ingested_at", current_timestamp())
         .withColumn("_file_source", input_file_name())
)
bronze_df.writeStream.format("delta") \\
    .outputMode("append") \\
    .option("checkpointLocation", "/checkpoints/bronze") \\
    .toTable("default.bronze_unstructured_docs")`,
      simulation: `# Local Simulation (Pandas + Parquet + Simulated _delta_log)
def ingest_bronze(raw_records: List[Dict]) -> pd.DataFrame:
    # Appends raw records with _ingested_at & _file_source metadata
    df = pd.DataFrame(raw_records)
    df.to_parquet("/data/bronze/bronze_records.parquet")
    write_delta_commit(operation="WRITE_APPEND", ...)
    return df`
    },
    silver: {
      title: 'Silver Layer: Cleaning, Deduplication & Overlapping Chunking',
      spark: `# Production Databricks / PySpark Token-Window UDF
@udf(returnType=ArrayType(StringType()))
def chunk_words_udf(text, chunk_size=40, overlap=10):
    words = text.split(" ")
    step = chunk_size - overlap
    return [" ".join(words[i:i + chunk_size]) for i in range(0, len(words), step)]

silver_df = (
    spark.read.table("bronze_unstructured_docs")
        .dropDuplicates(["document_id", "raw_content"])
        .withColumn("chunks", chunk_words_udf(col("raw_content")))
        .select("document_id", explode("chunks").alias("chunk_text"))
)
silver_df.write.format("delta").saveAsTable("silver_chunked_docs")`,
      simulation: `# Local Simulation (Pandas Explode + Sliding Window)
def process_silver(bronze_df, chunk_size=40, overlap=10) -> pd.DataFrame:
    # Filters empty strings, splits into sliding 40-word chunks with 10-word overlap
    # Explodes chunks into unique chunk_id rows: DOC_101_CHK_001, etc.
    silver_df.to_parquet("/data/silver/silver_chunks.parquet")
    return silver_df`
    },
    gold: {
      title: 'Gold Layer: Vector Embeddings & Production Table Schema',
      spark: `# Production Databricks Vector Search / Pandas UDF
@pandas_udf(ArrayType(FloatType()))
def compute_embeddings_udf(texts: pd.Series) -> pd.Series:
    model = SentenceTransformer("all-MiniLM-L6-v2")
    return pd.Series(model.encode(texts.tolist(), normalize_embeddings=True).tolist())

gold_df = silver_df.withColumn("embedding_vector", compute_embeddings_udf("chunk_text")) \\
                   .withColumn("embedding_dimension", lit(384))
gold_df.write.format("delta").saveAsTable("gold_vector_index")`,
      simulation: `# Local Simulation (MiniLM or 384-d Deterministic Projection)
def generate_gold(silver_df) -> pd.DataFrame:
    # Strictly validates 384-dimensional vector schema and L2 normalization
    gold_df.to_parquet("/data/gold/gold_vectors.parquet")
    return gold_df`
    },
    merge: {
      title: 'Delta Lake MERGE INTO (Upsert Simulation)',
      spark: `-- Delta Lake SQL MERGE INTO Syntax
MERGE INTO default.gold_vector_index AS target
USING incoming_updates AS source
ON target.chunk_id = source.chunk_id
WHEN MATCHED THEN
  UPDATE SET target.chunk_text = source.chunk_text, target.embedding_vector = source.embedding_vector
WHEN NOT MATCHED THEN
  INSERT (chunk_id, document_id, chunk_text, embedding_vector, embedding_dimension, _created_at)
  VALUES (source.chunk_id, source.document_id, source.chunk_text, source.embedding_vector, 384, now());`,
      simulation: `# Local Simulation (Pandas Index Matching + _delta_log audit)
def merge_upsert(existing_df, incoming_df):
    matched = existing_df[existing_df["chunk_id"].isin(incoming_df["chunk_id"])]
    final_df = pd.concat([unmatched_existing, incoming_df], ignore_index=True)
    write_delta_commit(operation="DELTA_MERGE_UPSERT", matched=len(matched), ...)
    return final_df`
    }
  };

  return (
    <div>
      {/* Horizontal Medallion Pipeline Diagram */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Database size={18} color="#2563EB" />
              Medallion Lakehouse Architecture Flow
            </h2>
            <p className="card-desc">
              Multi-hop data refinement lifecycle from raw unstructured telemetry to vector-indexed Gold tables.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <span className="badge badge-blue">PySpark Style</span>
            <span className="badge badge-silver">Delta Lake Parquet</span>
            <span className="badge badge-success">384-d Vectors</span>
          </div>
        </div>

        <div className="arch-diagram">
          {/* Raw Ingestion */}
          <div className="arch-box">
            <span className="badge badge-silver" style={{ marginBottom: '8px' }}>Input Source</span>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Raw Logs &amp; Docs</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
              JSON, Syslog, TXT files from EV charging network
            </p>
          </div>

          <div className="arch-arrow"><ArrowRight size={20} /></div>

          {/* Bronze Box */}
          <div className="arch-box bronze">
            <span className="badge badge-bronze" style={{ marginBottom: '8px' }}>Raw Storage</span>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Bronze Layer</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
              Raw ingestion + metadata (<code>_ingested_at</code>, <code>_file_source</code>)
            </p>
            <div style={{ fontSize: '0.7rem', color: '#B45309', marginTop: '6px', fontWeight: 500 }}>
              Parquet + _delta_log
            </div>
          </div>

          <div className="arch-arrow"><ArrowRight size={20} /></div>

          {/* Silver Box */}
          <div className="arch-box silver">
            <span className="badge badge-silver" style={{ marginBottom: '8px' }}>Cleaned &amp; Chunked</span>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Silver Layer</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
              Null filtering, deduplication, 40-word sliding window (overlap=10)
            </p>
            <div style={{ fontSize: '0.7rem', color: '#475569', marginTop: '6px', fontWeight: 500 }}>
              Exploded Chunks Table
            </div>
          </div>

          <div className="arch-arrow"><ArrowRight size={20} /></div>

          {/* Gold Box */}
          <div className="arch-box gold">
            <span className="badge badge-gold" style={{ marginBottom: '8px' }}>Vector-Ready</span>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Gold Layer</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
              Dense embeddings (384 dims), Schema validation, Delta MERGE INTO
            </p>
            <div style={{ fontSize: '0.7rem', color: '#D97706', marginTop: '6px', fontWeight: 500 }}>
              ACID Upsert Log
            </div>
          </div>

          <div className="arch-arrow"><ArrowRight size={20} /></div>

          {/* Vector Search Box */}
          <div className="arch-box search">
            <span className="badge badge-blue" style={{ marginBottom: '8px' }}>GenAI / RAG</span>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Vector Search</h3>
            <p style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
              Cosine similarity ranking over Gold table for retrieval-augmented generation
            </p>
            <div style={{ fontSize: '0.7rem', color: '#2563EB', marginTop: '6px', fontWeight: 500 }}>
              Top-K Context Delivery
            </div>
          </div>
        </div>
      </div>

      {/* Project Overview & Highlights */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '10px' }}>
            <FileSpreadsheet size={16} color="#2563EB" />
            Project Objectives &amp; Engineering Motivation
          </h3>
          <ul style={{ fontSize: '0.85rem', color: '#475569', paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <li>
              <strong>Unstructured Data Bottleneck:</strong> Modern enterprises store petabytes of unstructured text, alerts, and system logs that cannot be queried directly with traditional SQL.
            </li>
            <li>
              <strong>Medallion Data Lakehouse:</strong> Simulates Databricks multi-layer pipeline ensuring raw provenance (Bronze), refined chunk context (Silver), and vector-search ready tables (Gold).
            </li>
            <li>
              <strong>ACID Commit Simulation:</strong> Replicates Delta Lake's <code>_delta_log</code> metadata commits to track record inserts, updates, and schema validation.
            </li>
            <li>
              <strong>High-Efficiency Parquet Storage:</strong> Employs Apache Parquet columnar storage with Snappy compression rather than raw CSVs for distributed performance fidelity.
            </li>
          </ul>
        </div>

        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '10px' }}>
            <Cpu size={16} color="#2563EB" />
            Technology Stack &amp; Implementation Details
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.825rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Distributed Engine Simulation:</span>
              <strong>Pandas PySpark-Style Staged Pipelines</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Storage Format &amp; ACID Log:</span>
              <strong>Apache Parquet + JSON _delta_log Commits</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Embedding Architecture:</span>
              <strong>384-dim Dense Vectors (all-MiniLM-L6-v2)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Backend API Framework:</span>
              <strong>FastAPI + Uvicorn Async Server</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span style={{ color: '#64748B' }}>Frontend UI:</span>
              <strong>React 19 + Palantir Blueprint Design System</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Production PySpark Equivalent vs Local Simulation Inspector */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Code size={18} color="#2563EB" />
              Code Parity: Production PySpark / Delta SQL vs. Local Simulation
            </h3>
            <p className="card-desc">
              Every stage function in the pipeline includes commented production Databricks equivalents directly above the simulated code.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {['bronze', 'silver', 'gold', 'merge'].map((stage) => (
              <button
                key={stage}
                onClick={() => setSelectedStageCode(stage)}
                className={`btn ${selectedStageCode === stage ? 'btn-primary' : 'btn-secondary'}`}
                style={{ textTransform: 'capitalize', fontSize: '0.78rem', padding: '6px 12px' }}
              >
                {stage}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h4 style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px', color: '#1E293B' }}>
            {stageSnippets[selectedStageCode].title}
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', marginBottom: '4px' }}>
                PRODUCTION EQUIVALENT (Databricks / PySpark / Delta SQL):
              </div>
              <pre className="code-block" style={{ height: '240px' }}>
                {stageSnippets[selectedStageCode].spark}
              </pre>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#16A34A', marginBottom: '4px' }}>
                LOCAL SIMULATION (Pandas / Parquet / Fast Embeddings):
              </div>
              <pre className="code-block" style={{ height: '240px' }}>
                {stageSnippets[selectedStageCode].simulation}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
