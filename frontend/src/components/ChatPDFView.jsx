import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Callout,
  Card,
  Elevation,
  Icon,
  Intent,
  ProgressBar,
  Spinner,
  Tag,
  TextArea,
} from '@blueprintjs/core';
import { sendChatMessage, uploadDocument } from '../services/api';

const STARTER_PROMPTS = [
  'Why did charger unit #4 fail?',
  'Summarize EV charging hub utilization and peak hours.',
  'Which station block is operational in Navi Mumbai?',
];

export default function ChatPDFView({ onDocumentUploaded }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'model',
      content:
        'Hello! I am the Enterprise AI Lakehouse RAG Assistant. Ask questions about your ingested EV charging logs or uploaded documents — I will retrieve matching Gold-layer chunks and cite every source.',
      sources: [],
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [selectedMessageId, setSelectedMessageId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState(null);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Active sources shown in the right-hand Source Provenance Panel
  const activeProvenanceMessage =
    messages.find((m) => m.id === selectedMessageId && m.sources?.length > 0) ||
    [...messages].reverse().find((m) => m.role === 'model' && m.sources?.length > 0) ||
    null;

  const handleSendMessage = async (textOverride = null) => {
    const text = (textOverride ?? inputMessage).trim();
    if (!text || loading) return;

    setErrorMsg(null);
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (textOverride === null) setInputMessage('');
    setLoading(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'model'))
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await sendChatMessage(text, history);
      const botId = `bot-${Date.now()}`;
      const botMsg = {
        id: botId,
        role: 'model',
        content: res.answer,
        sources: res.sources || [],
        model_used: res.model_used,
        latency_ms: res.latency_ms,
      };

      setMessages((prev) => [...prev, botMsg]);
      if (botMsg.sources.length > 0) {
        setSelectedMessageId(botId);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to get response from /api/chat.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadNotice(null);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('file_source', file.name);
      await uploadDocument(formData);
      setUploadNotice(`Ingested "${file.name}" into Bronze → Silver → Gold.`);
      if (onDocumentUploaded) await onDocumentUploaded();
    } catch (err) {
      setErrorMsg(err.message || `Failed to upload ${file.name}.`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleClearChat = () => {
    setMessages([messages[0]]);
    setSelectedMessageId(null);
    setErrorMsg(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
              Conversational RAG Assistant
            </h2>
            <Tag minimal intent={Intent.PRIMARY}>
              Gold Vector Grounded
            </Tag>
          </div>
          <p style={{ fontSize: '0.84rem', color: '#64748B', margin: '2px 0 0' }}>
            Multi-turn Q&amp;A over the Gold vector index via <code>/api/chat</code> with chunk-level provenance.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.log,.json,.csv,.md"
            style={{ display: 'none' }}
            onChange={handleFileUpload}
          />
          <Button
            icon="upload"
            text={uploading ? 'Ingesting...' : 'Upload Document'}
            loading={uploading}
            onClick={() => fileInputRef.current?.click()}
          />
          <Button
            minimal
            icon="trash"
            text="Clear Chat"
            onClick={handleClearChat}
            disabled={messages.length <= 1 || loading}
          />
        </div>
      </div>

      {uploadNotice && (
        <Callout intent={Intent.SUCCESS} icon="tick-circle">
          {uploadNotice}
        </Callout>
      )}

      {errorMsg && (
        <Callout intent={Intent.DANGER} icon="error" title="RAG Request Error">
          {errorMsg}
        </Callout>
      )}

      {/* Dify-inspired Two-Column Workspace: Chat Thread (Left) + Provenance Panel (Right) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.6fr) minmax(300px, 1fr)',
          gap: '16px',
          alignItems: 'stretch',
        }}
      >
        {/* Left: Chat Conversation Card */}
        <Card
          elevation={Elevation.ZERO}
          className="enterprise-card"
          style={{
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            height: '620px',
            overflow: 'hidden',
          }}
        >
          {/* Messages Scroll Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              backgroundColor: '#F8FAFC',
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isSelected = selectedMessageId === msg.id;

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      color: '#64748B',
                      marginBottom: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Icon icon={isUser ? 'user' : 'predictive-analysis'} size={12} />
                    <span>{isUser ? 'You' : 'Lakehouse Assistant'}</span>
                    {msg.model_used && (
                      <Tag minimal style={{ fontSize: '0.68rem' }}>
                        {msg.model_used}
                      </Tag>
                    )}
                    {msg.latency_ms != null && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                        {msg.latency_ms} ms
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      maxWidth: '88%',
                      padding: '12px 15px',
                      borderRadius: '8px',
                      backgroundColor: isUser ? '#2563EB' : '#FFFFFF',
                      color: isUser ? '#FFFFFF' : '#1E293B',
                      border: isUser ? '1px solid #2563EB' : isSelected ? '1px solid #2563EB' : '1px solid #E2E8F0',
                      boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
                      fontSize: '0.88rem',
                      lineHeight: 1.55,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {msg.content}

                    {/* Inline Citation Pills */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div
                        style={{
                          marginTop: '10px',
                          paddingTop: '8px',
                          borderTop: '1px solid #F1F5F9',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748B' }}>
                          Citations:
                        </span>
                        {msg.sources.map((src) => (
                          <Tag
                            key={src.chunk_id}
                            interactive
                            minimal
                            intent={isSelected ? Intent.PRIMARY : Intent.NONE}
                            onClick={() => setSelectedMessageId(msg.id)}
                            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
                          >
                            {src.document_id} • {Math.round((src.similarity_score || 0) * 100)}%
                          </Tag>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748B', fontSize: '0.84rem' }}>
                <Spinner size={16} />
                <span>Retrieving Gold vectors and synthesizing grounded answer...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Starter Prompts + Input Composer */}
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid #E2E8F0',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {messages.length <= 2 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {STARTER_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    small
                    minimal
                    icon="lightbulb"
                    text={prompt}
                    onClick={() => handleSendMessage(prompt)}
                    style={{
                      border: '1px solid #E2E8F0',
                      borderRadius: '14px',
                      fontSize: '0.76rem',
                      color: '#475569',
                    }}
                  />
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
              <TextArea
                fill
                rows={2}
                placeholder="Ask a question about your ingested documents (Enter to send, Shift+Enter for newline)..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                style={{ resize: 'none', fontSize: '0.88rem' }}
              />
              <Button
                intent={Intent.PRIMARY}
                icon="send-message"
                text="Send"
                loading={loading}
                disabled={!inputMessage.trim() || loading}
                onClick={() => handleSendMessage()}
                style={{ height: '38px' }}
              />
            </div>
          </div>
        </Card>

        {/* Right: Dify-style Source Provenance Panel */}
        <Card
          elevation={Elevation.ZERO}
          className="enterprise-card"
          style={{
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            height: '620px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Icon icon="document-open" color="#2563EB" />
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: '#0F172A' }}>
                Source Provenance
              </span>
            </div>
            <Tag minimal round>
              {activeProvenanceMessage ? activeProvenanceMessage.sources.length : 0} chunks
            </Tag>
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              backgroundColor: '#F8FAFC',
            }}
          >
            {!activeProvenanceMessage ? (
              <Callout intent={Intent.NONE} icon="info-sign" title="No citations selected">
                Ask a question to inspect retrieved Gold-layer chunks, document IDs, and cosine similarity scores.
              </Callout>
            ) : (
              activeProvenanceMessage.sources.map((src, idx) => {
                const pct = Math.round((src.similarity_score || 0) * 100);
                return (
                  <Card
                    key={`${src.chunk_id}-${idx}`}
                    elevation={Elevation.ZERO}
                    style={{
                      padding: '12px',
                      border: '1px solid #E2E8F0',
                      borderRadius: '6px',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '6px',
                        gap: '6px',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: '#2563EB',
                        }}
                      >
                        {src.document_id}
                      </span>
                      <Tag
                        minimal
                        intent={pct >= 50 ? Intent.SUCCESS : Intent.PRIMARY}
                        style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}
                      >
                        {pct}% match
                      </Tag>
                    </div>

                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        color: '#64748B',
                        marginBottom: '6px',
                      }}
                    >
                      Chunk: {src.chunk_id}
                    </div>

                    <ProgressBar
                      value={Math.min(Math.max(src.similarity_score || 0, 0), 1)}
                      stripes={false}
                      animate={false}
                      intent={Intent.PRIMARY}
                      style={{ marginBottom: '8px', height: '4px' }}
                    />

                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: '#334155',
                        lineHeight: 1.45,
                        backgroundColor: '#F8FAFC',
                        padding: '8px 10px',
                        borderRadius: '4px',
                        border: '1px solid #F1F5F9',
                      }}
                    >
                      {src.chunk_text}
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
