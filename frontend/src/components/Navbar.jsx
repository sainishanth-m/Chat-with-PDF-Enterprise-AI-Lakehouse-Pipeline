import React from 'react';
import { Database, RefreshCw, Layers } from 'lucide-react';

export default function Navbar({ onReset, isResetting, stats }) {
  return (
    <header className="navbar">
      <div className="nav-title-group">
        <h1>
          <Database size={22} color="#2563EB" />
          Enterprise AI Lakehouse Pipeline
        </h1>
        <p>
          Medallion Architecture for Unstructured Data &amp; RAG &bull; Bronze &rarr; Silver &rarr; Gold
        </p>
      </div>

      <div className="nav-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#64748B' }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A' }}></span>
          <span>Engine: <strong>{stats?.embedding_dimension || 384}d Vectors</strong></span>
        </div>

        <button 
          className="btn btn-secondary" 
          onClick={onReset} 
          disabled={isResetting}
          title="Reset to default 3 EV charging station sample records"
          style={{ fontSize: '0.78rem' }}
        >
          <RefreshCw size={14} className={isResetting ? 'spin' : ''} />
          {isResetting ? 'Resetting...' : 'Reset Default Data'}
        </button>
      </div>
    </header>
  );
}
