import React from 'react';
import { Briefcase, Award, Mic, Bell, ChevronDown, Folder, Database, Layers, X } from 'lucide-react';

export default function TopBarNeo({ onReset, onOpenSplitScreen, showSplitScreen }) {
  const [showBanner, setShowBanner] = React.useState(true);

  return (
    <div style={{ width: '100%', position: 'sticky', top: 0, zIndex: 100 }}>
      {/* Dark App / Platform Header (Matches Photo 1) */}
      <header
        style={{
          backgroundColor: '#161922',
          color: '#E2E8F0',
          padding: '10px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #232733',
          fontSize: '0.85rem'
        }}
      >
        {/* Left Side: Brand / Logo + Navigation Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#2563EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                color: '#FFFFFF',
                fontSize: '0.9rem'
              }}
            >
              N
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                neo<span style={{ color: '#E11D48', backgroundColor: '#FFE4E6', padding: '1px 4px', borderRadius: '3px', marginLeft: '2px', fontSize: '0.75rem' }}>PAI</span>
              </span>
              <span style={{ fontSize: '0.68rem', color: '#94A3B8' }}>AI Lakehouse Pipeline</span>
            </div>
          </div>

          {/* Quick Nav Badges */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: '18px', color: '#CBD5E1' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#94A3B8' }}>
              <Folder size={14} />
              <span>COLLEGE &amp; LEARNING...</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#FFFFFF', fontWeight: 500 }}>
              <Briefcase size={14} color="#60A5FA" />
              <span>Drives</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#CBD5E1' }}>
              <Award size={14} />
              <span>Placed</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', color: '#CBD5E1' }}>
              <Mic size={14} />
              <span>Mock Interview</span>
            </div>
          </nav>
        </div>

        {/* Right Side: Notification Bell & Sai Nishanth Mattapalli Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={onOpenSplitScreen}
            style={{
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 14px',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>{showSplitScreen ? 'Back to Dashboard' : 'Open PDF Split Screen'}</span>
          </button>

          <div style={{ position: 'relative', cursor: 'pointer', color: '#94A3B8' }}>
            <Bell size={18} />
            <span
              style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#EF4444'
              }}
            />
          </div>

          {/* User Profile matching Photo 1: Sai Nishanth Mattapalli */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px',
              borderRadius: '20px',
              backgroundColor: '#1E2330',
              cursor: 'pointer'
            }}
          >
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                backgroundColor: '#8B5CF6',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700
              }}
            >
              SN
            </div>
            <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#F1F5F9' }}>
              Sai Nishanth Mattapalli
            </span>
            <ChevronDown size={14} color="#94A3B8" />
          </div>
        </div>
      </header>

      {/* Sub-Banner (Matches Photo 1: neoPAT Unified Marquee) */}
      {showBanner && (
        <div
          style={{
            backgroundColor: '#FAF5FF',
            borderBottom: '1px solid #E9D5FF',
            padding: '7px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.78rem',
            color: '#3B0764'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <strong style={{ color: '#0F172A', display: 'flex', alignItems: 'center', gap: '3px' }}>
              neo<span style={{ color: '#E11D48', backgroundColor: '#FFE4E6', padding: '0 3px', borderRadius: '2px', fontSize: '0.68rem' }}>PAT</span>
            </strong>
            <span style={{ fontWeight: 600, color: '#1E293B' }}>Your Coding Journey, Unified.</span>
            <span style={{ color: '#475569' }}>
              Connect your <strong>LeetCode</strong> and <strong>HackerRank</strong> accounts to NeoPAT ERP and keep your coding progress, contests and achievements in sync.
            </span>
          </div>

          <button
            onClick={() => setShowBanner(false)}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: '#64748B',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
