import React, { useEffect, useState } from 'react';
import { X, FileText, CheckCircle2, History, AlertCircle } from 'lucide-react';
import { fetchDeltaLog } from '../services/api';

export default function DeltaLogModal({ layer, isOpen, onClose }) {
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCommit, setSelectedCommit] = useState(null);

  useEffect(() => {
    if (isOpen && layer) {
      loadLogs();
    }
  }, [isOpen, layer]);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDeltaLog(layer);
      setCommits(data.commits || []);
      if (data.commits && data.commits.length > 0) {
        setSelectedCommit(data.commits[data.commits.length - 1]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <History size={18} color="#2563EB" />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>
              Simulated Delta Transaction Log &bull; <span style={{ textTransform: 'capitalize' }}>{layer}</span> Table
            </h3>
          </div>
          <button 
            onClick={onClose} 
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', gap: '16px', minHeight: '360px' }}>
          {/* Commits List */}
          <div style={{ width: '40%', borderRight: '1px solid #E2E8F0', paddingRight: '14px', overflowY: 'auto' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>
              Commit History (_delta_log/*.json)
            </div>

            {loading ? (
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>Loading commits...</p>
            ) : error ? (
              <div style={{ fontSize: '0.8rem', color: '#DC2626' }}>{error}</div>
            ) : commits.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>No commits found yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {commits.map((c, i) => (
                  <div
                    key={i}
                    onClick={() => setSelectedCommit(c)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '4px',
                      border: '1px solid',
                      borderColor: selectedCommit?.commit_version === c.commit_version ? '#2563EB' : '#E2E8F0',
                      backgroundColor: selectedCommit?.commit_version === c.commit_version ? '#EFF6FF' : '#FFFFFF',
                      cursor: 'pointer',
                      fontSize: '0.78rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                      <span>Version #{c.commit_version}</span>
                      <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>{c.operation}</span>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '3px' }}>
                      {new Date(c.timestamp).toLocaleTimeString()}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '2px' }}>
                      Added: {c.metrics?.num_records_added} &bull; Updated: {c.metrics?.num_records_updated}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Commit Inspector */}
          <div style={{ width: '60%', overflowY: 'auto' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>
              Commit Details JSON
            </div>
            {selectedCommit ? (
              <pre className="code-block" style={{ fontSize: '0.75rem', maxHeight: '340px' }}>
                {JSON.stringify(selectedCommit, null, 2)}
              </pre>
            ) : (
              <p style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Select a commit on the left to inspect metadata.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
