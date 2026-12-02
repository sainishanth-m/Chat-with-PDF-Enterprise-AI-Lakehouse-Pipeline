import React, { useState } from 'react';
import {
  Button,
  Callout,
  Card,
  Elevation,
  HTMLSelect,
  InputGroup,
  Intent,
  ProgressBar,
  Tag,
} from '@blueprintjs/core';
import { searchVectors } from '../services/api';

const SAMPLE_QUERIES = [
  'Charger unit #4 overheat error code',
  'High traffic peak hours and session duration',
  'Navi Mumbai station server operational status',
  'Maintenance team alerted for repairs',
];

export default function SearchRAGView() {
  const [query, setQuery] = useState('');
  const [topK, setTopK] = useState(3);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [latency, setLatency] = useState(null);
  const [error, setError] = useState(null);

  const handleSearch = async (queryString = query) => {
    const q = queryString.trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    try {
      const res = await searchVectors(q, topK);
      setResults(res.results || []);
      setLatency(res.latency_ms);
    } catch (err) {
      setError(err.message || 'Search failed');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Card elevation={Elevation.ZERO} className="enterprise-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <Tag intent={Intent.PRIMARY} minimal>RAG Retrieval</Tag>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
                Semantic Vector Search &amp; Context Retrieval
              </h2>
            </div>
            <p style={{ fontSize: '0.83rem', color: '#64748B', margin: 0 }}>
              Embeds natural language queries into 384-dimensional vector space and executes cosine similarity search over <code>default.gold_vector_index</code>.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Top-K:</span>
            <HTMLSelect
              value={topK}
              onChange={(e) => setTopK(Number(e.target.value))}
              options={[
                { label: 'Top 1', value: 1 },
                { label: 'Top 3', value: 3 },
                { label: 'Top 5', value: 5 },
                { label: 'Top 10', value: 10 },
              ]}
            />
          </div>
        </div>

        {/* Quick Test Prompts */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', marginBottom: '6px' }}>
            Quick Test Queries:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {SAMPLE_QUERIES.map((sq) => (
              <Button
                key={sq}
                small
                minimal
                icon="lightbulb"
                text={sq}
                onClick={() => {
                  setQuery(sq);
                  handleSearch(sq);
                }}
                style={{ border: '1px solid #E2E8F0', borderRadius: '14px', fontSize: '0.76rem' }}
              />
            ))}
          </div>
        </div>

        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          style={{ display: 'flex', gap: '8px' }}
        >
          <InputGroup
            large
            fill
            leftIcon="search"
            placeholder="Enter semantic query (e.g., Charger overheat failure)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button
            large
            type="submit"
            intent={Intent.PRIMARY}
            icon="arrow-right"
            text="Search Vectors"
            loading={loading}
            disabled={!query.trim() || loading}
          />
        </form>
      </Card>

      {error && (
        <Callout intent={Intent.DANGER} title="Vector Search Error">
          {error}
        </Callout>
      )}

      {/* Results */}
      {results.length > 0 && (
        <Card elevation={Elevation.ZERO} className="enterprise-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontWeight: 600, fontSize: '0.92rem', color: '#0F172A' }}>
              Top {results.length} Matching Gold Chunks
            </span>
            {latency != null && (
              <Tag minimal intent={Intent.SUCCESS} style={{ fontFamily: 'var(--font-mono)' }}>
                {latency} ms
              </Tag>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {results.map((item, idx) => {
              const pct = Math.round((item.similarity_score || 0) * 100);
              return (
                <Card
                  key={`${item.chunk_id}-${idx}`}
                  elevation={Elevation.ZERO}
                  style={{
                    padding: '14px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '6px',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Tag minimal intent={Intent.PRIMARY}>#{idx + 1}</Tag>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.82rem', color: '#2563EB' }}>
                        {item.document_id}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: '#64748B' }}>
                        ({item.chunk_id})
                      </span>
                    </div>
                    <Tag intent={pct >= 50 ? Intent.SUCCESS : Intent.PRIMARY} minimal>
                      {pct}% similarity
                    </Tag>
                  </div>

                  <ProgressBar
                    value={Math.min(Math.max(item.similarity_score || 0, 0), 1)}
                    stripes={false}
                    animate={false}
                    intent={Intent.PRIMARY}
                    style={{ marginBottom: '8px', height: '4px' }}
                  />

                  <div style={{ fontSize: '0.85rem', color: '#1E293B', lineHeight: 1.5 }}>
                    {item.chunk_text}
                  </div>
                </Card>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
