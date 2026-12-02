import React, { useRef, useState } from 'react';
import { FileText, Mail, Database, Sparkles, Upload } from 'lucide-react';

// Crisp SVGs matching user screenshot
const LinkedinIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.39 9.74v-8.37H5.07v8.37h2.78z" />
  </svg>
);

const GithubIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

export default function LandingViewPDF({ onPdfSelected, onOpenPipelineModal }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onPdfSelected(file);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onPdfSelected(file);
    }
  };

  const handleSampleClick = () => {
    // Open sample document directly into split screen
    onPdfSelected(null, '/sample_document.pdf', 'sample_document.pdf');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '30px 20px',
        position: 'relative',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* Top Right: Toggle Lakehouse Pipeline Architecture button */}
      <div style={{ position: 'absolute', top: '24px', right: '32px' }}>
        <button
          onClick={onOpenPipelineModal}
          style={{
            backgroundColor: '#F8FAFC',
            color: '#334155',
            border: '1px solid #CBD5E1',
            borderRadius: '8px',
            padding: '8px 16px',
            fontSize: '0.825rem',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#EFF6FF';
            e.currentTarget.style.borderColor = '#93C5FD';
            e.currentTarget.style.color = '#1D4ED8';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#F8FAFC';
            e.currentTarget.style.borderColor = '#CBD5E1';
            e.currentTarget.style.color = '#334155';
          }}
        >
          <Database size={15} color="#2563EB" />
          <span>Medallion Pipeline View (Bronze / Silver / Gold)</span>
        </button>
      </div>

      {/* Main Container */}
      <div
        style={{
          maxWidth: '680px',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        {/* Title (Matches user screenshot: Chat with the PDF! 📄) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '14px' }}>
          <h1
            style={{
              fontSize: '2.5rem',
              fontWeight: 800,
              color: '#1E3A8A',
              letterSpacing: '-0.03em',
              margin: 0
            }}
          >
            Chat with the <span style={{ color: '#2563EB' }}>PDF!</span>
          </h1>

          {/* Lavender Document Icon with lines (Matches user screenshot) */}
          <div
            style={{
              width: '38px',
              height: '46px',
              backgroundColor: '#EDE9FE',
              borderRadius: '6px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '4px',
              border: '1px solid #DDD6FE',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}
          >
            <div style={{ width: '22px', height: '2.5px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
            <div style={{ width: '22px', height: '2.5px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
            <div style={{ width: '16px', height: '2.5px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
          </div>
        </div>

        {/* Subtitle (Matches user screenshot) */}
        <p
          style={{
            fontSize: '1.05rem',
            color: '#64748B',
            marginBottom: '36px',
            fontWeight: 400
          }}
        >
          Deep-dive research in seconds — just upload and ask anything.
        </p>

        {/* Drag and Drop Box (Matches user screenshot) */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          style={{
            width: '100%',
            maxWidth: '580px',
            backgroundColor: isDragging ? '#F0F9FF' : '#FFFFFF',
            border: isDragging ? '2px dashed #2563EB' : '2px dashed #60A5FA',
            borderRadius: '20px',
            padding: '52px 30px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            transition: 'all 0.2s ease',
            boxShadow: isDragging ? '0 10px 25px -5px rgba(37,99,235,0.15)' : 'none'
          }}
        >
          {/* Lavender document icon */}
          <div
            style={{
              width: '54px',
              height: '66px',
              backgroundColor: '#EDE9FE',
              borderRadius: '8px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '5px',
              border: '1.5px solid #DDD6FE',
              marginBottom: '6px'
            }}
          >
            <div style={{ width: '30px', height: '3px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
            <div style={{ width: '30px', height: '3px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
            <div style={{ width: '30px', height: '3px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
            <div style={{ width: '20px', height: '3px', backgroundColor: '#A78BFA', borderRadius: '2px' }} />
          </div>

          {/* Drag & drop prompt */}
          <div style={{ fontSize: '1.05rem', fontWeight: 500, color: '#334155' }}>
            Drag and drop your PDF here
          </div>

          <div style={{ fontSize: '0.875rem', color: '#94A3B8' }}>or</div>

          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            accept=".pdf,.txt,.log,.json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* Choose File Button (Matches user screenshot: Blue rounded pill) */}
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '9999px',
              padding: '10px 32px',
              fontSize: '0.9rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
              transition: 'background-color 0.15s ease'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1D4ED8')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#2563EB')}
          >
            Choose File
          </button>
        </div>

        {/* Quick sample PDF test button */}
        <div style={{ marginTop: '16px' }}>
          <button
            onClick={handleSampleClick}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#2563EB',
              fontSize: '0.825rem',
              fontWeight: 500,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            Or try with Sample Document (Instant Demo)
          </button>
        </div>

        {/* Footer (Matches user screenshot) */}
        <div style={{ marginTop: '36px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div style={{ fontSize: '0.9rem', color: '#475569' }}>
            Built by <span style={{ color: '#2563EB', fontWeight: 600 }}>Sainishanth</span>
          </div>

          {/* Social Icons row (LinkedIn, GitHub, Mail - Matches user screenshot) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              style={{
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'color 0.15s ease'
              }}
              title="LinkedIn"
              onMouseEnter={(e) => (e.currentTarget.style.color = '#0A66C2')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
            >
              <LinkedinIcon />
            </a>

            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              style={{
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'color 0.15s ease'
              }}
              title="GitHub"
              onMouseEnter={(e) => (e.currentTarget.style.color = '#000000')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
            >
              <GithubIcon />
            </a>

            <a
              href="mailto:contact@sainishanth.dev"
              style={{
                color: '#64748B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'color 0.15s ease'
              }}
              title="Email"
              onMouseEnter={(e) => (e.currentTarget.style.color = '#DC2626')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
            >
              <Mail size={20} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
