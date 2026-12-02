import React, { useState } from 'react';
import { X, Database, Info, Upload, Layers, Cpu, BarChart3, RefreshCw } from 'lucide-react';
import ArchitectureView from './ArchitectureView';
import IngestionView from './IngestionView';
import BronzeView from './BronzeView';
import SilverView from './SilverView';
import GoldView from './GoldView';
import StatsView from './StatsView';

export default function PipelineDrawerModal({
  isOpen,
  onClose,
  bronzeRecords,
  silverRecords,
  goldRecords,
  stats,
  loadAllData,
  onReset
}) {
  const [activeTab, setActiveTab] = useState('arch');

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '1280px',
          height: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: '#1E293B',
            color: '#FFFFFF',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Database size={20} color="#60A5FA" />
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                Enterprise AI Lakehouse &bull; Medallion Architecture Inspection
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94A3B8', margin: 0 }}>
                Simulated Azure Databricks + Delta Lake Parquet Storage (Bronze &rarr; Silver &rarr; Gold)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#CBD5E1',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Tabs Bar */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            padding: '10px 24px',
            backgroundColor: '#F8FAFC',
            borderBottom: '1px solid #E2E8F0',
            overflowX: 'auto'
          }}
        >
          {[
            { id: 'arch', label: 'Architecture & PySpark Code', icon: Info },
            { id: 'ingest', label: 'Pipeline Runner & Stepper', icon: Upload },
            { id: 'bronze', label: `Bronze Layer (${bronzeRecords.length})`, icon: Database },
            { id: 'silver', label: `Silver Layer (${silverRecords.length})`, icon: Layers },
            { id: 'gold', label: `Gold Layer (${goldRecords.length})`, icon: Cpu },
            { id: 'stats', label: 'Pipeline Stats & Audit', icon: BarChart3 },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: isActive ? '#2563EB' : 'transparent',
                  color: isActive ? '#FFFFFF' : '#475569',
                  fontSize: '0.8rem',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap'
                }}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', backgroundColor: '#F1F5F9' }}>
          {activeTab === 'arch' && <ArchitectureView />}
          {activeTab === 'ingest' && (
            <IngestionView
              onPipelineFinished={loadAllData}
              isProcessing={false}
              setIsProcessing={() => {}}
            />
          )}
          {activeTab === 'bronze' && (
            <BronzeView records={bronzeRecords} onRefresh={loadAllData} loading={false} />
          )}
          {activeTab === 'silver' && (
            <SilverView records={silverRecords} onRefresh={loadAllData} loading={false} />
          )}
          {activeTab === 'gold' && (
            <GoldView records={goldRecords} onRefresh={loadAllData} loading={false} stats={stats} />
          )}
          {activeTab === 'stats' && <StatsView stats={stats} onRefresh={loadAllData} />}
        </div>
      </div>
    </div>
  );
}
