import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Bot, User, BookOpen, ChevronDown, ChevronUp, Upload, Sparkles } from 'lucide-react';
import { sendChatMessage } from '../services/api';

export default function SplitScreenPDFChat({ pdfUrl, pdfFileName, onClose, onUploadNewPdf }) {
  const [messages, setMessages] = useState([
    {
      role: 'model',
      isWelcome: true,
      content: "Hello! I'm ready to answer questions about your PDF. What would you like to know?",
      author: "sainishanth",
      sources: []
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [openSources, setOpenSources] = useState({});
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend = inputMessage) => {
    const text = textToSend.trim();
    if (!text || loading) return;

    const userMessage = { role: 'user', content: text };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInputMessage('');
    setLoading(true);

    try {
      const history = updatedMessages
        .filter(m => m.role === 'user' || m.role === 'model')
        .map(m => ({ role: m.role, content: m.content }));

      const res = await sendChatMessage(text, history, '', pdfFileName);

      const botMessage = {
        role: 'model',
        content: res.answer,
        sources: res.sources || [],
        model_used: res.model_used,
        latency_ms: res.latency_ms
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          content: `Error generating response: ${err.message}`,
          sources: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleSources = (index) => {
    setOpenSources(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  return (
    <div
      style={{
        display: 'flex',
        width: '100vw',
        height: '100vh',
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100
      }}
    >
      {/* ========================================================
          LEFT HALF: PDF VIEWER (Matches Photo 2)
          ======================================================== */}
      <div
        style={{
          width: '50%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #CBD5E1',
          backgroundColor: '#374151'
        }}
      >
        {/* Navy Blue Header (Photo 2) */}
        <div
          style={{
            height: '48px',
            backgroundColor: '#1E3A8A',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 20px',
            fontSize: '1.05rem',
            fontWeight: 700,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}
        >
          <span>PDF Viewer</span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Quick Upload another PDF button */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.txt,.log,.json"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0] && onUploadNewPdf) {
                  onUploadNewPdf(e.target.files[0]);
                }
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '4px',
                padding: '4px 10px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Upload another PDF document"
            >
              <Upload size={12} />
              Change PDF
            </button>

            {/* Circular Close Button (Photo 2) */}
            <button
              onClick={onClose}
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.25)',
                border: 'none',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'background-color 0.15s ease'
              }}
              title="Close split screen and return to dashboard"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Embedded Interactive PDF Viewer */}
        <div style={{ flex: 1, width: '100%', height: 'calc(100% - 48px)', backgroundColor: '#525659' }}>
          {pdfUrl ? (
            <iframe
              src={`${pdfUrl}#toolbar=1&navpanes=0`}
              title="PDF Viewer"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#525659',
                display: 'block'
              }}
            />
          ) : (
            <div style={{ padding: '40px', textAlign: 'center', color: '#CBD5E1' }}>
              <p>No PDF loaded. Please upload a PDF or select the sample document.</p>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          RIGHT HALF: CHAT (Matches Photo 2)
          ======================================================== */}
      <div
        style={{
          width: '50%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#FFFFFF'
        }}
      >
        {/* Navy Blue Header (Photo 2) */}
        <div
          style={{
            height: '48px',
            backgroundColor: '#1E3A8A',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            padding: '0 20px',
            fontSize: '1.05rem',
            fontWeight: 700,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}
        >
          <span>Chat</span>
        </div>

        {/* Messages Thread */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            backgroundColor: '#FFFFFF'
          }}
        >
          {messages.map((msg, index) => {
            const isUser = msg.role === 'user';

            // Welcome Message Card (Photo 2 style)
            if (msg.isWelcome) {
              return (
                <div
                  key={index}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '16px 20px',
                    maxWidth: '460px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                >
                  <p style={{ fontSize: '0.9rem', color: '#1E293B', marginBottom: '14px', lineHeight: 1.5 }}>
                    {msg.content}
                  </p>
                  <p style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    Built by <span style={{ color: '#2563EB', fontWeight: 600 }}>{msg.author || 'sainishanth'}</span>
                  </p>
                </div>
              );
            }

            // Regular Conversation Bubbles
            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start',
                  width: '100%'
                }}
              >
                {/* Role label */}
                <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginBottom: '3px' }}>
                  {isUser ? 'You' : 'Assistant (Grounded in PDF)'}
                </div>

                {/* Bubble */}
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '12px 18px',
                    borderRadius: isUser ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                    backgroundColor: isUser ? '#2563EB' : '#F8FAFC',
                    color: isUser ? '#FFFFFF' : '#1E293B',
                    border: isUser ? 'none' : '1px solid #E2E8F0',
                    fontSize: '0.875rem',
                    lineHeight: '1.5',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  {msg.content}

                  {/* Grounded Sources Accordion */}
                  {!isUser && msg.sources && msg.sources.length > 0 && (
                    <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #E2E8F0' }}>
                      <button
                        onClick={() => toggleSources(index)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: '#2563EB',
                          padding: 0
                        }}
                      >
                        <BookOpen size={12} />
                        <span>{openSources[index] ? 'Hide' : 'View'} Grounded Sources ({msg.sources.length} chunks used)</span>
                        {openSources[index] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      {openSources[index] && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                          {msg.sources.map((src, sIdx) => (
                            <div
                              key={sIdx}
                              style={{
                                backgroundColor: '#F1F5F9',
                                border: '1px solid #CBD5E1',
                                borderRadius: '4px',
                                padding: '6px 10px',
                                fontSize: '0.75rem',
                                color: '#334155'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                <span style={{ fontWeight: 600, color: '#B45309' }}>
                                  [{src.document_id}] &bull; <code>{src.chunk_id}</code>
                                </span>
                                <span style={{ fontWeight: 600, color: '#16A34A' }}>
                                  {Math.round(src.similarity_score * 100)}% Match
                                </span>
                              </div>
                              <div style={{ fontStyle: 'italic', color: '#475569' }}>
                                &ldquo;{src.chunk_text}&rdquo;
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Thinking loading indicator */}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '0.825rem' }}>
              <span className="spin">⚙</span>
              <span>Thinking &amp; analyzing PDF content...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Input Area (Matches Photo 2) */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF'
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}
          >
            <input
              type="text"
              placeholder="Ask a question about the PDF..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={loading}
              style={{
                flex: 1,
                padding: '11px 20px',
                fontSize: '0.875rem',
                border: '1px solid #D1D5DB',
                borderRadius: '9999px',
                outline: 'none',
                backgroundColor: '#FFFFFF',
                color: '#1E293B',
                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)'
              }}
            />

            <button
              type="submit"
              disabled={loading || !inputMessage.trim()}
              style={{
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9999px',
                padding: '11px 28px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: loading || !inputMessage.trim() ? 'not-allowed' : 'pointer',
                opacity: loading || !inputMessage.trim() ? 0.6 : 1,
                boxShadow: '0 2px 4px rgba(37, 99, 235, 0.25)',
                transition: 'all 0.15s ease'
              }}
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
