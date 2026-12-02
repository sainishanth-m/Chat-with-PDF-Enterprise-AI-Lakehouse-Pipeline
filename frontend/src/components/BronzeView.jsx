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

export default function BronzeView({ records = [], onRefresh, loading }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLogModal, setShowLogModal] = useState(false);

  const filtered = records.filter(
    (r) =>
      (r.document_id && r.document_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r.raw_content && r.raw_content.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (r._file_source && r._file_source.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
              <Tag intent={Intent.WARNING} minimal>Bronze Layer</Tag>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', margin: 0, fontFamily: 'var(--font-mono)' }}>
                default.bronze_unstructured_docs
              </h2>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
              Append-only raw ingestion Parquet table enriched with provenance metadata (<code>_ingested_at</code>, <code>_file_source</code>).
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
            placeholder="Filter by Document ID, source, or content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '340px' }}
          />
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Showing <strong>{filtered.length}</strong> of <strong>{records.length}</strong> raw records
          </span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '20px' }}>
            <Callout intent={Intent.NONE} icon="info-sign">
              {loading ? 'Loading Bronze records...' : 'No Bronze records match your filter.'}
            </Callout>
          </div>
        ) : (
          <HTMLTable interactive striped style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '130px' }}>Document ID</th>
                <th>Raw Content</th>
                <th style={{ width: '190px' }}>File Source</th>
                <th style={{ width: '190px' }}>_ingested_at (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, idx) => (
                <tr key={row.document_id || idx}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 600, color: '#2563EB' }}>
                    {row.document_id}
                  </td>
                  <td style={{ maxWidth: '460px', wordBreak: 'break-word', fontSize: '0.83rem', color: '#1E293B' }}>
                    {row.raw_content}
                  </td>
                  <td>
                    <Tag minimal>{row._file_source || 'unknown'}</Tag>
                  </td>
                  <td style={{ fontSize: '0.76rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                    {row._ingested_at ? new Date(row._ingested_at).toLocaleString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </HTMLTable>
        )}
      </Card>

      <DeltaLogModal layer="bronze" isOpen={showLogModal} onClose={() => setShowLogModal(false)} />
    </div>
  );
}
