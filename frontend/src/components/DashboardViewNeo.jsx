import React, { useRef, useState } from 'react';
import { 
  Globe, 
  Settings, 
  Building2, 
  Upload, 
  FileText, 
  Sparkles, 
  Layers, 
  Database, 
  Cpu, 
  BarChart3, 
  Info,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

import ArchitectureView from './ArchitectureView';
import IngestionView from './IngestionView';
import BronzeView from './BronzeView';
import SilverView from './SilverView';
import GoldView from './GoldView';
import SearchRAGView from './SearchRAGView';
import StatsView from './StatsView';

export default function DashboardViewNeo({
  onPdfUploaded,
  onOpenSplitScreen,
  bronzeRecords,
  silverRecords,
  goldRecords,
  stats,
  loadAllData,
  isProcessing,
  setIsProcessing
}) {
  const [activeSubTab, setActiveSubTab] = useState('skills_eval');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onPdfUploaded(file);
    }
  };

  const skillCards = [
    {
      title: "Computer Vision (ML Skills) Programming & Coding (Python, C++, clean/optimized coding)",
      rating: "4.0+ — Very good knowledge / strong understanding"
    },
    {
      title: "Computer Vision (ML Skills) ML Fundamentals (Supervised/Unsupervised Learning, preprocessing, evaluation metrics)",
      rating: "4.0+ — Very good knowledge / strong understanding"
    },
    {
      title: "Computer Vision (ML Skills) Computer Vision ( CV fundamentals, image processing, visual data workflows)",
      rating: "4.0+ — Very good knowledge / strong understanding"
    },
    {
      title: "Computer Vision (ML Skills) Analytical & Problem Solving (Algorithmic thinking, debugging, data pipeline troubleshooting, logical problem solving)",
      rating: "4.0+ — Very good knowledge / strong understanding"
    },
    {
      title: "Computer Vision (ML Skills) . ML/DL Frameworks & Cloud (PyTorch, TensorFlow, AWS; competitive programming/math/logic background)",
      rating: "4.0+ — Very good knowledge / strong understanding"
    }
  ];

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 28px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '290px 1fr', gap: '24px', alignItems: 'start' }}>
        
        {/* ========================================================
            LEFT COLUMN: SIDEBAR CARD (Matches Photo 1)
            ======================================================== */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <div style={{ padding: '24px 20px' }}>
            {/* Top row: APPLIED badge + Tech Logo */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <span
                style={{
                  backgroundColor: '#FFF4EB',
                  color: '#E07A25',
                  border: '1px solid #FCD9B8',
                  padding: '3px 12px',
                  borderRadius: '6px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em'
                }}
              >
                APPLIED
              </span>

              {/* Voxela blue icon */}
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#EFF6FF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#2563EB',
                  fontWeight: 800,
                  fontSize: '1rem'
                }}
              >
                v
              </div>
            </div>

            {/* Title & Subtitle */}
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', marginBottom: '4px' }}>
              Voxela
            </h2>
            <p style={{ fontSize: '0.85rem', color: '#64748B', marginBottom: '18px' }}>
              Voxela
            </p>

            {/* Primary Action Button: Upload PDF / Document */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.txt,.log,.json"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100%',
                backgroundColor: '#FFFFFF',
                color: '#2563EB',
                border: '1.5px solid #BFDBFE',
                borderRadius: '8px',
                padding: '10px 16px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                marginBottom: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#EFF6FF')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
            >
              <Upload size={16} />
              Upload PDF (Split Screen)
            </button>

            {/* Secondary Action: Demo Sample PDF Split Screen */}
            <button
              onClick={onOpenSplitScreen}
              style={{
                width: '100%',
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '9px 16px',
                fontSize: '0.825rem',
                fontWeight: 600,
                cursor: 'pointer',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <FileText size={15} />
              Open PDF Viewer &amp; Chat
            </button>

            {/* Attributes List (Location, Drive Type, Category) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '10px', borderTop: '1px solid #F1F5F9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Globe size={16} color="#94A3B8" />
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.04em' }}>
                    LOCATION
                  </div>
                  <div style={{ fontSize: '0.825rem', fontWeight: 600, color: '#334155' }}>
                    Remote/India
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Settings size={16} color="#94A3B8" />
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.04em' }}>
                    DRIVE TYPE
                  </div>
                  <div style={{ fontSize: '0.825rem', fontWeight: 600, color: '#334155' }}>
                    Internship
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Building2 size={16} color="#94A3B8" />
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94A3B8', letterSpacing: '0.04em' }}>
                    DRIVE CATEGORY
                  </div>
                  <div style={{ fontSize: '0.825rem', fontWeight: 600, color: '#334155' }}>
                    IT
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Card Footer */}
          <div
            style={{
              backgroundColor: '#1E293B',
              color: '#FFFFFF',
              padding: '12px 18px',
              fontSize: '0.78rem',
              fontWeight: 500,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <span style={{ color: '#94A3B8' }}>Apply Before</span>
            <span style={{ fontWeight: 600 }}>1 Sept 2026 09:00 AM</span>
          </div>
        </div>

        {/* ========================================================
            RIGHT COLUMN: MAIN CONTENT (Matches Photo 1)
            ======================================================== */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
            padding: '24px',
            minHeight: '620px'
          }}
        >
          {/* Top Tabs inside Right Panel */}
          <div
            style={{
              display: 'flex',
              gap: '6px',
              borderBottom: '1px solid #E2E8F0',
              paddingBottom: '12px',
              marginBottom: '20px',
              overflowX: 'auto'
            }}
          >
            {[
              { id: 'skills_eval', label: 'Evaluation & Skills (Photo 1 View)', icon: Sparkles },
              { id: 'architecture', label: 'Architecture Flow', icon: Info },
              { id: 'ingest', label: 'Data Ingestion', icon: Upload },
              { id: 'bronze', label: `Bronze (${bronzeRecords.length})`, icon: Database },
              { id: 'silver', label: `Silver (${silverRecords.length})`, icon: Layers },
              { id: 'gold', label: `Gold (${goldRecords.length})`, icon: Cpu },
              { id: 'stats', label: 'Pipeline Stats', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id)}
                  style={{
                    backgroundColor: isActive ? '#EFF6FF' : 'transparent',
                    color: isActive ? '#2563EB' : '#64748B',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 14px',
                    fontSize: '0.8rem',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SubTab 1: Skills Evaluation View (Matches Photo 1 exactly!) */}
          {activeSubTab === 'skills_eval' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}>
                  Candidate Competency Evaluation &bull; Computer Vision &amp; Data Pipeline
                </h3>
                <span className="badge badge-success" style={{ fontSize: '0.72rem' }}>Verified Profile</span>
              </div>

              {skillCards.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E293B', lineHeight: 1.4 }}>
                    {item.title}
                  </div>

                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      padding: '12px 18px',
                      fontSize: '0.85rem',
                      color: '#475569',
                      fontWeight: 500
                    }}
                  >
                    {item.rating}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SubTab 2: Architecture Flow */}
          {activeSubTab === 'architecture' && <ArchitectureView />}

          {/* SubTab 3: Ingestion */}
          {activeSubTab === 'ingest' && (
            <IngestionView
              onPipelineFinished={loadAllData}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />
          )}

          {/* SubTab 4: Bronze */}
          {activeSubTab === 'bronze' && (
            <BronzeView records={bronzeRecords} onRefresh={loadAllData} loading={false} />
          )}

          {/* SubTab 5: Silver */}
          {activeSubTab === 'silver' && (
            <SilverView records={silverRecords} onRefresh={loadAllData} loading={false} />
          )}

          {/* SubTab 6: Gold */}
          {activeSubTab === 'gold' && (
            <GoldView records={goldRecords} onRefresh={loadAllData} loading={false} stats={stats} />
          )}

          {/* SubTab 7: Stats */}
          {activeSubTab === 'stats' && (
            <StatsView stats={stats} onRefresh={loadAllData} />
          )}
        </div>
      </div>
    </div>
  );
}
