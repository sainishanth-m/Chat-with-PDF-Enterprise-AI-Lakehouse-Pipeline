import React, { useEffect, useState } from 'react';
import {
  Button,
  Callout,
  Card,
  Elevation,
  HTMLTable,
  Icon,
  Intent,
  ProgressBar,
  Tag,
} from '@blueprintjs/core';
import { fetchDeltaLog } from '../services/api';

export default function OverviewCatalogView({
  stats,
  bronzeRecords = [],
  silverRecords = [],
  goldRecords = [],
  onNavigate,
  onRunPipeline,
  onResetPipeline,
  onOpenDeltaLog,
  isProcessing,
}) {
  const [execHistory, setExecHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const bronzeCount = stats?.total_documents ?? bronzeRecords.length;
  const silverCount = stats?.total_chunks ?? silverRecords.length;
  const goldCount = stats?.total_embeddings ?? goldRecords.length;
  const avgChunkWords = stats?.avg_chunk_length_words ?? 0;
  const vectorDim = stats?.embedding_dimension ?? 384;
  const timings = stats?.last_run_timings || {};
  const lastTotalMs = timings.total_ms;
  const maxLayerCount = Math.max(bronzeCount, silverCount, goldCount, 1);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const [b, s, g] = await Promise.all([
          fetchDeltaLog('bronze').catch(() => ({ commits: [] })),
          fetchDeltaLog('silver').catch(() => ({ commits: [] })),
          fetchDeltaLog('gold').catch(() => ({ commits: [] })),
        ]);
        if (!active) return;
        const merged = [
          ...(b.commits || []).map((c) => ({ ...c, layer: 'Bronze' })),
          ...(s.commits || []).map((c) => ({ ...c, layer: 'Silver' })),
          ...(g.commits || []).map((c) => ({ ...c, layer: 'Gold' })),
        ].sort((a, b2) => new Date(b2.timestamp || 0) - new Date(a.timestamp || 0));
        setExecHistory(merged.slice(0, 10));
      } finally {
        if (active) setLoadingHistory(false);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, [bronzeCount, silverCount, goldCount]);

  const catalogTables = [
    {
      id: 'bronze',
      fqn: 'default.bronze_unstructured_docs',
      layer: 'Bronze',
      intent: Intent.WARNING,
      storage: 'backend/data/bronze/bronze_records.parquet',
      rows: bronzeCount,
      status: bronzeCount > 0 ? 'Active' : 'Empty',
      description: 'Append-only raw unstructured documents & telemetry with provenance (_ingested_at, _file_source).',
      schema: ['document_id', 'raw_content', '_ingested_at', '_file_source'],
    },
    {
      id: 'silver',
      fqn: 'default.silver_chunked_docs',
      layer: 'Silver',
      intent: Intent.NONE,
      storage: 'backend/data/silver/silver_chunks.parquet',
      rows: silverCount,
      status: silverCount > 0 ? 'Active' : 'Empty',
      description: 'Cleaned, deduplicated, and sliding-window chunked records (40-word window, 10-word overlap).',
      schema: ['chunk_id', 'document_id', 'chunk_text', 'chunk_length', '_ingested_at'],
    },
    {
      id: 'gold',
      fqn: 'default.gold_vector_index',
      layer: 'Gold',
      intent: Intent.PRIMARY,
      storage: 'backend/data/gold/gold_vectors.parquet',
      rows: goldCount,
      status: goldCount > 0 ? 'RAG Ready' : 'Empty',
      description: `Production vector index with ${vectorDim}-d L2-normalized embeddings and ACID MERGE INTO semantics.`,
      schema: ['chunk_id', 'document_id', 'chunk_text', 'embedding_vector', 'embedding_dimension', '_created_at'],
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Quick Actions */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
              Lakehouse Data Catalog &amp; Overview
            </h2>
            <Tag minimal intent={Intent.PRIMARY}>
              Medallion Architecture
            </Tag>
          </div>
          <p style={{ fontSize: '0.85rem', color: '#64748B', margin: 0 }}>
            Inspect Bronze, Silver, and Gold Delta/Parquet assets, monitor pipeline execution, and launch semantic RAG queries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button icon="upload" text="Ingest Data" onClick={() => onNavigate('ingestion')} />
          <Button
            icon="play"
            intent={Intent.PRIMARY}
            text={isProcessing ? 'Running Pipeline...' : 'Run Medallion Pipeline'}
            loading={isProcessing}
            onClick={onRunPipeline}
          />
          <Button icon="chat" text="Open RAG Assistant" onClick={() => onNavigate('rag')} />
          <Button
            icon="reset"
            minimal
            intent={Intent.DANGER}
            text="Reset"
            disabled={isProcessing}
            onClick={onResetPipeline}
          />
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
        }}
      >
        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Total Documents Ingested</div>
          <div className="kpi-value">{bronzeCount}</div>
          <div className="kpi-meta">Bronze • raw_unstructured_docs</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Total Processed Chunks</div>
          <div className="kpi-value">{silverCount}</div>
          <div className="kpi-meta">Silver • avg {avgChunkWords} words/chunk</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Embeddings Generated</div>
          <div className="kpi-value" style={{ color: '#2563EB' }}>{goldCount}</div>
          <div className="kpi-meta">Gold • {vectorDim}-dim dense vectors</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Pipeline Execution Status</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '6px 0 6px' }}>
            <Tag intent={isProcessing ? Intent.WARNING : Intent.SUCCESS} large>
              {isProcessing ? 'RUNNING' : 'IDLE / READY'}
            </Tag>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 600, color: '#0F172A' }}>
              {lastTotalMs != null ? `${lastTotalMs} ms` : '—'}
            </span>
          </div>
          <div className="kpi-meta">{stats?.embedding_engine || 'Parquet + _delta_log'}</div>
        </Card>
      </div>

      {/* OpenMetadata-inspired Data Assets Catalog Table (Bronze, Silver, Gold Status) */}
      <Card elevation={Elevation.ZERO} className="enterprise-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon icon="th-list" color="#2563EB" />
            <span style={{ fontWeight: 600, fontSize: '0.92rem', color: '#0F172A' }}>
              Medallion Layer Status &amp; Registered Tables
            </span>
            <Tag minimal round>{catalogTables.length}</Tag>
          </div>
          <Button small minimal icon="diagram-tree" text="View Architecture" onClick={() => onNavigate('architecture')} />
        </div>

        <HTMLTable interactive striped style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Table Asset</th>
              <th>Layer</th>
              <th>Status</th>
              <th>Records</th>
              <th>Schema Columns</th>
              <th>Storage &amp; Description</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {catalogTables.map((tbl) => (
              <tr key={tbl.id}>
                <td style={{ verticalAlign: 'middle' }}>
                  <div style={{ fontWeight: 600, color: '#0F172A', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
                    {tbl.fqn}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                    {tbl.storage}
                  </div>
                </td>
                <td style={{ verticalAlign: 'middle' }}>
                  <Tag intent={tbl.intent} minimal>{tbl.layer}</Tag>
                </td>
                <td style={{ verticalAlign: 'middle' }}>
                  <Tag intent={tbl.rows > 0 ? Intent.SUCCESS : Intent.WARNING} minimal>
                    {tbl.status}
                  </Tag>
                </td>
                <td style={{ verticalAlign: 'middle', fontWeight: 600, color: '#1E293B' }}>
                  {tbl.rows}
                </td>
                <td style={{ verticalAlign: 'middle', maxWidth: '220px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {tbl.schema.map((col) => (
                      <Tag key={col} minimal style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {col}
                      </Tag>
                    ))}
                  </div>
                </td>
                <td style={{ verticalAlign: 'middle', fontSize: '0.8rem', color: '#475569', maxWidth: '280px' }}>
                  {tbl.description}
                </td>
                <td style={{ verticalAlign: 'middle', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'inline-flex', gap: '6px' }}>
                    <Button small icon="eye-open" text="Inspect" onClick={() => onNavigate(tbl.id)} />
                    <Button small minimal icon="history" text="Delta Log" onClick={() => onOpenDeltaLog(tbl.id)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </HTMLTable>
      </Card>

      {/* Data Processing Statistics + Recent Ingestion Activity */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '16px',
        }}
      >
        {/* Data Processing Statistics */}
        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Icon icon="chart" color="#2563EB" />
              <span style={{ fontWeight: 600, fontSize: '0.92rem', color: '#0F172A' }}>
                Data Processing Statistics
              </span>
            </div>
            <Tag minimal>{vectorDim}-d Vector Schema</Tag>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Bronze Raw Documents</span>
                <strong>{bronzeCount}</strong>
              </div>
              <ProgressBar value={bronzeCount / maxLayerCount} stripes={false} animate={false} intent={Intent.WARNING} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Silver Exploded Chunks</span>
                <strong>{silverCount}</strong>
              </div>
              <ProgressBar value={silverCount / maxLayerCount} stripes={false} animate={false} intent={Intent.NONE} />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span>Gold Vector Embeddings</span>
                <strong>{goldCount}</strong>
              </div>
              <ProgressBar value={goldCount / maxLayerCount} stripes={false} animate={false} intent={Intent.PRIMARY} />
            </div>

            <div
              style={{
                marginTop: '6px',
                paddingTop: '10px',
                borderTop: '1px solid #F1F5F9',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                fontSize: '0.78rem',
              }}
            >
              <div>
                <div style={{ color: '#64748B' }}>Bronze Stage</div>
                <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{timings.bronze_ms ?? 0} ms</div>
              </div>
              <div>
                <div style={{ color: '#64748B' }}>Silver Stage</div>
                <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{timings.silver_ms ?? 0} ms</div>
              </div>
              <div>
                <div style={{ color: '#64748B' }}>Gold Stage</div>
                <div style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{timings.gold_ms ?? 0} ms</div>
              </div>
            </div>
          </div>
        </Card>

        {/* Pipeline Execution History (Delta Log Audit) */}
        <Card elevation={Elevation.ZERO} className="enterprise-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Icon icon="history" color="#2563EB" />
              <span style={{ fontWeight: 600, fontSize: '0.92rem', color: '#0F172A' }}>
                Pipeline Execution History
              </span>
            </div>
            <Tag minimal round>{execHistory.length} commits</Tag>
          </div>

          {loadingHistory ? (
            <div style={{ padding: '16px', fontSize: '0.84rem', color: '#64748B' }}>
              Loading _delta_log commits...
            </div>
          ) : execHistory.length === 0 ? (
            <div style={{ padding: '16px', fontSize: '0.84rem', color: '#64748B' }}>
              No Delta Lake commits recorded yet.
            </div>
          ) : (
            <HTMLTable striped compact style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Operation</th>
                  <th>Records</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {execHistory.slice(0, 6).map((c, idx) => (
                  <tr key={`${c.layer}-${c.version}-${idx}`}>
                    <td>
                      <Tag
                        minimal
                        intent={
                          c.layer === 'Bronze'
                            ? Intent.WARNING
                            : c.layer === 'Gold'
                            ? Intent.PRIMARY
                            : Intent.NONE
                        }
                      >
                        {c.layer}
                      </Tag>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                      {c.operation || 'WRITE'}
                    </td>
                    <td style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                      {c.num_records ?? c.records_written ?? '—'}
                    </td>
                    <td style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                      {c.timestamp ? String(c.timestamp).slice(0, 19).replace('T', ' ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </HTMLTable>
          )}
        </Card>
      </div>

      {/* Recent Ingestion Activity */}
      <Card elevation={Elevation.ZERO} className="enterprise-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Icon icon="document" color="#64748B" />
            <span style={{ fontWeight: 600, fontSize: '0.92rem', color: '#0F172A' }}>
              Recent Ingestion Activity ({bronzeRecords.length})
            </span>
          </div>
          <Button small minimal icon="search" text="Semantic Search" onClick={() => onNavigate('search')} />
        </div>

        {bronzeRecords.length === 0 ? (
          <div style={{ padding: '20px' }}>
            <Callout intent={Intent.WARNING} title="No documents in Bronze layer">
              Upload a document or click <strong>Run Medallion Pipeline</strong> to load the pre-seeded EV charging logs.
            </Callout>
          </div>
        ) : (
          <HTMLTable striped style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>Document ID</th>
                <th>Source File</th>
                <th>Ingested At</th>
                <th>Content Preview</th>
              </tr>
            </thead>
            <tbody>
              {bronzeRecords.slice(0, 6).map((doc) => (
                <tr key={doc.document_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 600, color: '#2563EB' }}>
                    {doc.document_id}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: '#334155' }}>{doc._file_source}</td>
                  <td style={{ fontSize: '0.78rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                    {doc._ingested_at ? String(doc._ingested_at).slice(0, 19).replace('T', ' ') : '—'}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: '#475569', maxWidth: '480px' }}>
                    {String(doc.raw_content || '').slice(0, 140)}
                    {String(doc.raw_content || '').length > 140 ? '…' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </HTMLTable>
        )}
      </Card>
    </div>
  );
}
