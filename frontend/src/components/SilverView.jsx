import React, { useState } from 'react';
import {
  Button,
  Callout,
  Card,
  Elevation,
  HTMLTable,
  InputGroup,
  Intent,
  ProgressBar,
  Tag,
} from '@blueprintjs/core';
import DeltaLogModal from './DeltaLogModal';

export default function SilverView({ records = [], onRefresh, loading }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLogModal, setShowLogModal] = useState(false);

  const filtered = records.filter(
    (r) =>
      (r.chunk_id && r.chunk_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.document_id && r.document_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.chunk_text && r.chunk_text.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const chunksPerDoc = records.reduce((acc, row) => {
    acc[row.document_id] = (acc[row.document_id] || 0) + 1;
    return acc;
  }, {});
  const maxChunks = Math.max(...Object.values(chunksPerDoc), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Chunk Explode Distribution */}
      <Card elevation={Elevation.ZERO} className="enterprise-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#0F172A' }}>
            Chunk Distribution by Document
          </span>
          <Tag minimal>40-word window • 10-word overlap</Tag>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
          {Object.entries(chunksPerDoc).map(([docId, count]) => (
            <div
              key={docId}
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '6px',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '6px' }}>
                <strong style={{ fontFamily: 'var(--font-mono)', color: '#1E293B' }}>{docId}</strong>
                <Tag minimal>{count} chunks</Tag>
              </div>
              <ProgressBar value={count / maxChunks} stripes={false} animate={false} intent={Intent.PRIMARY} />
            </div>
          ))}
        </div>
      </Card>

      {/* Silver Table */}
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
              <Tag minimal>Silver Layer</Tag>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', margin: 0, fontFamily: 'var(--font-mono)' }}>
                default.silver_chunked_docs
              </h2>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
              Cleaned, deduplicated, and sliding-window chunked text exploded into discrete RAG context records.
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
            Showing <strong>{filtered.length}</strong> of <strong>{records.length}</strong> chunks
          </span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '20px' }}>
            <Callout intent={Intent.NONE} icon="info-sign">
              {loading ? 'Loading Silver chunks...' : 'No Silver chunks match your filter.'}
            </Callout>
          </div>
        ) : (
          <HTMLTable interactive striped style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '180px' }}>Chunk ID</th>
                <th style={{ width: '130px' }}>Parent Doc</th>
                <th>Chunk Text Content</th>
                <th style={{ width: '110px' }}>Words</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, idx) => (
                <tr key={row.chunk_id || idx}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: '#0F172A' }}>
                    {row.chunk_id}
                  </td>
                  <td>
                    <Tag minimal intent={Intent.WARNING}>{row.document_id}</Tag>
                  </td>
                  <td style={{ maxWidth: '480px', wordBreak: 'break-word', fontSize: '0.83rem', color: '#1E293B' }}>
                    {row.chunk_text}
                  </td>
                  <td>
                    <Tag minimal intent={Intent.PRIMARY}>
                      {row.chunk_length || String(row.chunk_text || '').split(' ').length} words
                    </Tag>
                  </td>
                </tr>
              ))}
            </tbody>
          </HTMLTable>
        )}
      </Card>

      <DeltaLogModal layer="silver" isOpen={showLogModal} onClose={() => setShowLogModal(false)} />
    </div>
  );
}
