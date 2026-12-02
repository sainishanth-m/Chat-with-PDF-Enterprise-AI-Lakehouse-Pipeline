import React, { useState } from 'react';
import {
  Button,
  Callout,
  Card,
  Elevation,
  HTMLTable,
  InputGroup,
  Intent,
  Tag,
} from '@blueprintjs/core';
import DeltaLogModal from './DeltaLogModal';

export default function GoldView({ records = [], onRefresh, loading, stats }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLogModal, setShowLogModal] = useState(false);

  const filtered = records.filter(
    (r) =>
      (r.chunk_id && r.chunk_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.document_id && r.document_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.chunk_text && r.chunk_text.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Gold KPI Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '14px',
        }}
      >
        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Embedded Vectors</div>
          <div className="kpi-value">{records.length}</div>
          <div className="kpi-meta">Parquet columnar index</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Vector Dimension</div>
          <div className="kpi-value">{stats?.embedding_dimension || 384}</div>
          <div className="kpi-meta">Strict schema: Array&lt;Float32&gt;</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Gold Stage Latency</div>
          <div className="kpi-value">
            {stats?.last_run_timings?.gold_ms ? `${stats.last_run_timings.gold_ms} ms` : 'Snappy'}
          </div>
          <div className="kpi-meta">Embedding &amp; Delta MERGE INTO</div>
        </Card>

        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div className="kpi-label">Vector Index Status</div>
          <div style={{ margin: '6px 0' }}>
            <Tag intent={Intent.SUCCESS} large>ONLINE (RAG Ready)</Tag>
          </div>
          <div className="kpi-meta">Unit-normalized L2 cosine metric</div>
        </Card>
      </div>

      {/* Gold Table */}
      <Card elevation={Elevation.ZERO} className="enterprise-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <Tag intent={Intent.PRIMARY} minimal>Gold Layer</Tag>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', margin: 0, fontFamily: 'var(--font-mono)' }}>
                default.gold_vector_index
              </h2>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
              Production-ready vector index table storing dense embedding arrays with enforced 384-dimension schema.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Button icon="history" text="View _delta_log" onClick={() => setShowLogModal(true)} />
            <Button icon="refresh" text="Refresh" loading={loading} onClick={onRefresh} />
          </div>
        </div>

        <div
          style={{
            padding: '12px 20px',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            backgroundColor: '#F8FAFC',
          }}
        >
          <InputGroup
            leftIcon="search"
            placeholder="Filter by Chunk ID, Document ID, or text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '340px' }}
          />
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Showing <strong>{filtered.length}</strong> of <strong>{records.length}</strong> vector records
          </span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '20px' }}>
            <Callout intent={Intent.NONE} icon="info-sign">
              {loading ? 'Loading Gold vector records...' : 'No Gold vector records match your filter.'}
            </Callout>
          </div>
        ) : (
          <HTMLTable interactive striped style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '175px' }}>Chunk ID</th>
                <th style={{ width: '120px' }}>Parent Doc</th>
                <th>Chunk Text</th>
                <th style={{ width: '230px' }}>Embedding Vector Preview</th>
                <th style={{ width: '100px' }}>Dimension</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, idx) => (
                <tr key={row.chunk_id || idx}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: '#0F172A' }}>
                    {row.chunk_id}
                  </td>
                  <td>
                    <Tag minimal>{row.document_id}</Tag>
                  </td>
                  <td style={{ maxWidth: '360px', wordBreak: 'break-word', fontSize: '0.83rem', color: '#1E293B' }}>
                    {row.chunk_text}
                  </td>
                  <td>
                    <code style={{ fontSize: '0.72rem', color: '#B45309' }}>
                      [{row.embedding_preview ? row.embedding_preview.join(', ') : '384 floats'}]
                    </code>
                  </td>
                  <td>
                    <Tag minimal intent={Intent.SUCCESS}>
                      {row.embedding_dimension || 384}d
                    </Tag>
                  </td>
                </tr>
              ))}
            </tbody>
          </HTMLTable>
        )}
      </Card>

      <DeltaLogModal layer="gold" isOpen={showLogModal} onClose={() => setShowLogModal(false)} />
    </div>
  );
}
