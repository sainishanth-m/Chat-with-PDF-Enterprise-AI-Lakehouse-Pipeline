import React, { useEffect, useState } from 'react';
import { BarChart3, Database, Layers, Cpu, Clock, History, CheckCircle2, Server } from 'lucide-react';
import { fetchDeltaLog } from '../services/api';

export default function StatsView({ stats, onRefresh }) {
  const [allCommits, setAllCommits] = useState([]);
  const [loadingCommits, setLoadingCommits] = useState(false);

  useEffect(() => {
    loadAllCommits();
  }, []);

  const loadAllCommits = async () => {
    setLoadingCommits(true);
    try {
      const [bronzeData, silverData, goldData] = await Promise.all([
        fetchDeltaLog('bronze').catch(() => ({ commits: [] })),
        fetchDeltaLog('silver').catch(() => ({ commits: [] })),
        fetchDeltaLog('gold').catch(() => ({ commits: [] })),
      ]);

      const merged = [
        ...(bronzeData.commits || []).map(c => ({ ...c, layer: 'Bronze' })),
        ...(silverData.commits || []).map(c => ({ ...c, layer: 'Silver' })),
        ...(goldData.commits || []).map(c => ({ ...c, layer: 'Gold' })),
      ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      setAllCommits(merged);
    } catch (err) {
      console.error('Failed to load transaction audit:', err);
    } finally {
      setLoadingCommits(false);
    }
  };

  const bronzeCount = stats?.total_documents || 0;
  const silverCount = stats?.total_chunks || 0;
  const goldCount = stats?.total_embeddings || 0;
  const maxLayerCount = Math.max(bronzeCount, silverCount, goldCount, 1);

  return (
    <div>
      {/* 4 Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <span>Bronze Raw Documents</span>
            <Database size={16} color="#B45309" />
          </div>
          <div className="stat-value">{bronzeCount}</div>
          <div className="stat-sub">Ingested log records</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Silver Text Chunks</span>
            <Layers size={16} color="#475569" />
          </div>
          <div className="stat-value">{silverCount}</div>
          <div className="stat-sub">Avg length: {stats?.avg_chunk_length_words || 0} words</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Gold Vector Embeddings</span>
            <Cpu size={16} color="#D97706" />
          </div>
          <div className="stat-value">{goldCount}</div>
          <div className="stat-sub">Dimension: {stats?.embedding_dimension || 384}d floats</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Pipeline Engine</span>
            <Server size={16} color="#2563EB" />
          </div>
          <div className="stat-value" style={{ fontSize: '1.1rem', marginTop: '10px' }}>
            Delta Lake Sim
          </div>
          <div className="stat-sub">{stats?.embedding_engine || 'Semantic Engine'}</div>
        </div>
      </div>

      {/* Layer Distribution Bar Chart & Latency Card */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px', marginBottom: '20px' }}>
        {/* Visual Bar Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <BarChart3 size={18} color="#2563EB" />
              Medallion Layer Record Volumes
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Comparative Storage Entity Counts
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '10px 0' }}>
            {/* Bronze Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: '#B45309' }}>Bronze (Raw Documents)</span>
                <span><strong>{bronzeCount}</strong> records</span>
              </div>
              <div style={{ width: '100%', height: '14px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(10, (bronzeCount / maxLayerCount) * 100)}%`,
                    height: '100%',
                    backgroundColor: '#B45309',
                    borderRadius: '4px'
                  }}
                />
              </div>
            </div>

            {/* Silver Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: '#475569' }}>Silver (Exploded Chunks)</span>
                <span><strong>{silverCount}</strong> chunks</span>
              </div>
              <div style={{ width: '100%', height: '14px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(10, (silverCount / maxLayerCount) * 100)}%`,
                    height: '100%',
                    backgroundColor: '#64748B',
                    borderRadius: '4px'
                  }}
                />
              </div>
            </div>

            {/* Gold Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                <span style={{ fontWeight: 600, color: '#D97706' }}>Gold (384-d Vectors)</span>
                <span><strong>{goldCount}</strong> vectors</span>
              </div>
              <div style={{ width: '100%', height: '14px', backgroundColor: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(10, (goldCount / maxLayerCount) * 100)}%`,
                    height: '100%',
                    backgroundColor: '#D97706',
                    borderRadius: '4px'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stage Latency Breakdown */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Clock size={18} color="#2563EB" />
              Stage Processing Latencies
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Last Pipeline Run
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.825rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Bronze Ingest &amp; Schema:</span>
              <strong>{stats?.last_run_timings?.bronze_ms || 0} ms</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Silver Token Chunking:</span>
              <strong>{stats?.last_run_timings?.silver_ms || 0} ms</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #E2E8F0' }}>
              <span style={{ color: '#64748B' }}>Gold Embedding &amp; Merge:</span>
              <strong>{stats?.last_run_timings?.gold_ms || 0} ms</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontWeight: 700, color: '#2563EB' }}>
              <span>Total Pipeline End-to-End:</span>
              <span>{stats?.last_run_timings?.total_ms || 0} ms</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '6px' }}>
              Last executed at: {stats?.last_run_timestamp ? new Date(stats.last_run_timestamp).toLocaleString() : 'N/A'}
            </div>
          </div>
        </div>
      </div>

      {/* Delta Lake Transaction Log Audit Trail */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <History size={18} color="#2563EB" />
              Simulated Delta Lake Transaction Log Audit Trail
            </h3>
            <p className="card-desc">
              Demonstrates Delta Lake ACID log history across Bronze, Silver, and Gold tables (_delta_log/*.json).
            </p>
          </div>
          <button className="btn btn-secondary" onClick={loadAllCommits} disabled={loadingCommits}>
            Refresh Audit
          </button>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '90px' }}>Layer</th>
                <th style={{ width: '100px' }}>Commit Ver</th>
                <th style={{ width: '180px' }}>Operation</th>
                <th style={{ width: '130px' }}>Records Added</th>
                <th style={{ width: '130px' }}>Records Updated</th>
                <th>Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {allCommits.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: '#94A3B8' }}>
                    {loadingCommits ? 'Loading audit logs...' : 'No transaction logs found.'}
                  </td>
                </tr>
              ) : (
                allCommits.slice(0, 10).map((c, i) => (
                  <tr key={i}>
                    <td>
                      <span className={`badge badge-${c.layer.toLowerCase()}`} style={{ fontSize: '0.7rem' }}>
                        {c.layer}
                      </span>
                    </td>
                    <td>
                      <code>v{c.commit_version}</code>
                    </td>
                    <td>
                      <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>
                        {c.operation}
                      </span>
                    </td>
                    <td>+{c.metrics?.num_records_added || 0}</td>
                    <td>{c.metrics?.num_records_updated || 0}</td>
                    <td style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      {new Date(c.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
