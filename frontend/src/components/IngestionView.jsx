import React, { useState } from 'react';
import { UploadCloud, Play, FileText, CheckCircle2, Clock, AlertCircle, RefreshCw, PlusCircle } from 'lucide-react';
import { runPipeline, uploadDocument, resetPipeline } from '../services/api';

export default function IngestionView({ onPipelineFinished, isProcessing, setIsProcessing }) {
  const [inputText, setInputText] = useState('');
  const [docId, setDocId] = useState('');
  const [fileSource, setFileSource] = useState('manual_entry.log');
  const [fileUpload, setFileUpload] = useState(null);

  // Stepper state: 'idle', 'running', 'done'
  const [stepperState, setStepperState] = useState({
    bronze: 'idle',
    silver: 'idle',
    gold: 'idle'
  });
  const [stageTimings, setStageTimings] = useState(null);
  const [bannerMessage, setBannerMessage] = useState(null);
  const [bannerType, setBannerType] = useState('info');

  const presetSamples = [
    {
      id: "DOC_101",
      source: "station_init_logs.json",
      text: "Jio-bp EV station server initialized successfully. All systems operational in Navi Mumbai block A."
    },
    {
      id: "DOC_102",
      source: "telemetry_alerts.log",
      text: "Error: Charger unit #4 failed during session. Code: ERR_OVERHEAT_89. Maintenance team alerted."
    },
    {
      id: "DOC_103",
      source: "daily_utilization.txt",
      text: "Daily report: High traffic logged at EV charging hub between 14:00 and 18:00. Average session duration 45 mins."
    },
    {
      id: "DOC_104",
      source: "firmware_updates.log",
      text: "Firmware v2.4.1 deployed to DC Fast Charger grid. Power efficiency optimized by 12% under 350kW continuous load."
    }
  ];

  const handleSelectSample = (sample) => {
    setDocId(sample.id);
    setInputText(sample.text);
    setFileSource(sample.source);
    setFileUpload(null);
  };

  const handleRunFullPipeline = async () => {
    setIsProcessing(true);
    setBannerMessage(null);
    setStageTimings(null);

    // Visual step sequence
    setStepperState({ bronze: 'running', silver: 'idle', gold: 'idle' });

    try {
      // Step 1: Bronze simulated delay for visible UI stepper
      await new Promise(r => setTimeout(r, 250));
      setStepperState({ bronze: 'done', silver: 'running', gold: 'idle' });

      // Step 2: Silver simulated delay
      await new Promise(r => setTimeout(r, 250));
      setStepperState({ bronze: 'done', silver: 'done', gold: 'running' });

      // Trigger backend API
      const result = await runPipeline();

      setStepperState({ bronze: 'done', silver: 'done', gold: 'done' });
      setStageTimings(result.timings);
      setBannerType('success');
      setBannerMessage(`Pipeline completed successfully in ${result.timings?.total_ms || 150}ms! ${result.counts?.gold_vectors} vectors generated & upserted.`);
      
      if (onPipelineFinished) onPipelineFinished();
    } catch (err) {
      setStepperState({ bronze: 'idle', silver: 'idle', gold: 'idle' });
      setBannerType('error');
      setBannerMessage(`Pipeline run failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleIngestSingleDoc = async (e) => {
    e.preventDefault();
    if (!fileUpload && !inputText.trim()) {
      setBannerType('error');
      setBannerMessage('Please enter document content or select a file to ingest.');
      return;
    }

    setIsProcessing(true);
    setBannerMessage(null);
    setStepperState({ bronze: 'running', silver: 'idle', gold: 'idle' });

    try {
      const formData = new FormData();
      if (fileUpload) {
        formData.append('file', fileUpload);
      } else {
        formData.append('raw_content', inputText.trim());
        if (docId.trim()) formData.append('document_id', docId.trim());
        formData.append('file_source', fileSource.trim() || 'manual_entry.log');
      }

      await new Promise(r => setTimeout(r, 200));
      setStepperState({ bronze: 'done', silver: 'running', gold: 'idle' });
      await new Promise(r => setTimeout(r, 200));
      setStepperState({ bronze: 'done', silver: 'done', gold: 'running' });

      const res = await uploadDocument(formData);

      setStepperState({ bronze: 'done', silver: 'done', gold: 'done' });
      setStageTimings(res.pipeline_result?.timings);
      setBannerType('success');
      setBannerMessage(`Document ingested and processed! Silver chunks created and Gold vectors merged.`);

      // Reset form
      setInputText('');
      setDocId('');
      setFileUpload(null);

      if (onPipelineFinished) onPipelineFinished();
    } catch (err) {
      setStepperState({ bronze: 'idle', silver: 'idle', gold: 'idle' });
      setBannerType('error');
      setBannerMessage(`Upload failed: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      {/* Banner Notifications */}
      {bannerMessage && (
        <div className={`banner banner-${bannerType}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {bannerType === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{bannerMessage}</span>
          </div>
          <button 
            onClick={() => setBannerMessage(null)}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            &times;
          </button>
        </div>
      )}

      {/* Pipeline Trigger & Progress Stepper */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Play size={18} color="#2563EB" />
              Lakehouse Pipeline Execution Engine
            </h2>
            <p className="card-desc">
              Trigger continuous end-to-end Medallion orchestration (Bronze &rarr; Silver &rarr; Gold &rarr; Delta Upsert).
            </p>
          </div>
          <button 
            className="btn btn-primary"
            onClick={handleRunFullPipeline}
            disabled={isProcessing}
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}
          >
            <Play size={15} />
            {isProcessing ? 'Processing Pipeline...' : 'Run Full Pipeline'}
          </button>
        </div>

        {/* Step-by-Step Visible Progress Indicator */}
        <div className="stepper-container">
          {/* Step 1: Bronze */}
          <div className="step-item">
            <div className={`step-circle ${stepperState.bronze}`}>
              {stepperState.bronze === 'done' ? '✓' : '1'}
            </div>
            <div>
              <div className="step-label">Bronze Ingestion</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {stageTimings ? `${stageTimings.bronze_ms} ms` : 'Raw metadata enrichment'}
              </div>
            </div>
          </div>

          <div style={{ flex: 1, height: '2px', backgroundColor: stepperState.silver !== 'idle' ? '#2563EB' : '#E2E8F0', margin: '0 16px' }} />

          {/* Step 2: Silver */}
          <div className="step-item">
            <div className={`step-circle ${stepperState.silver}`}>
              {stepperState.silver === 'done' ? '✓' : '2'}
            </div>
            <div>
              <div className="step-label">Silver Token Chunking</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {stageTimings ? `${stageTimings.silver_ms} ms` : '40-word sliding window'}
              </div>
            </div>
          </div>

          <div style={{ flex: 1, height: '2px', backgroundColor: stepperState.gold !== 'idle' ? '#2563EB' : '#E2E8F0', margin: '0 16px' }} />

          {/* Step 3: Gold */}
          <div className="step-item">
            <div className={`step-circle ${stepperState.gold}`}>
              {stepperState.gold === 'done' ? '✓' : '3'}
            </div>
            <div>
              <div className="step-label">Gold Vector Generation</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                {stageTimings ? `${stageTimings.gold_ms} ms` : '384-d & Delta MERGE'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Document Ingestion Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <UploadCloud size={18} color="#2563EB" />
              Ingest New Unstructured Document or Log
            </h3>
            <p className="card-desc">
              Paste custom text or upload a .txt / .log / .json file into the Bronze landing zone.
            </p>
          </div>
        </div>

        {/* Quick Pre-seeded Sample Chips */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', marginBottom: '8px' }}>
            Quick-Fill Sample EV Telemetry Logs:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {presetSamples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                onClick={() => handleSelectSample(sample)}
              >
                <PlusCircle size={12} color="#2563EB" />
                {sample.id} ({sample.source})
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleIngestSingleDoc}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                Document ID (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., DOC_205 (Auto-generated if empty)"
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', fontSize: '0.825rem', border: '1px solid #CBD5E1', borderRadius: '4px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
                Source Filename
              </label>
              <input
                type="text"
                placeholder="e.g., gateway_telemetry.log"
                value={fileSource}
                onChange={(e) => setFileSource(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', fontSize: '0.825rem', border: '1px solid #CBD5E1', borderRadius: '4px' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>
              Raw Document / Log Content
            </label>
            <textarea
              rows={4}
              placeholder="Paste raw log lines, telemetry status, customer complaint notes, or machine diagnostics here..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '0.825rem',
                border: '1px solid #CBD5E1',
                borderRadius: '4px',
                fontFamily: 'inherit',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="file"
                id="file-upload-input"
                accept=".txt,.log,.json,.csv,.md"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setFileUpload(e.target.files[0]);
                    setFileSource(e.target.files[0].name);
                  }
                }}
                style={{ fontSize: '0.8rem', color: '#64748B' }}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={isProcessing}
              style={{ padding: '8px 18px' }}
            >
              <UploadCloud size={15} />
              {isProcessing ? 'Ingesting...' : 'Ingest to Bronze Layer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
