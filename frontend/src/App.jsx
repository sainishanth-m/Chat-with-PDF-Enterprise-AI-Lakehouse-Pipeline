import React, { useEffect, useState } from 'react';
import {
  Alignment,
  Button,
  Callout,
  Divider,
  Intent,
  Menu,
  MenuDivider,
  MenuItem,
  Navbar,
  NavbarDivider,
  NavbarGroup,
  NavbarHeading,
  Tag,
} from '@blueprintjs/core';

import OverviewCatalogView from './components/OverviewCatalogView';
import IngestionView from './components/IngestionView';
import BronzeView from './components/BronzeView';
import SilverView from './components/SilverView';
import GoldView from './components/GoldView';
import SearchRAGView from './components/SearchRAGView';
import ChatPDFView from './components/ChatPDFView';
import ArchitectureView from './components/ArchitectureView';
import DeltaLogModal from './components/DeltaLogModal';

import {
  fetchBronze,
  fetchGold,
  fetchSilver,
  fetchStats,
  resetPipeline,
  runPipeline,
} from './services/api';

export default function App() {
  const [activeNav, setActiveNav] = useState('overview');
  const [stats, setStats] = useState(null);
  const [bronzeRecords, setBronzeRecords] = useState([]);
  const [silverRecords, setSilverRecords] = useState([]);
  const [goldRecords, setGoldRecords] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [deltaLogLayer, setDeltaLogLayer] = useState(null);

  const loadAllData = async () => {
    setLoadingData(true);
    setApiError(null);
    try {
      const [statsData, bronzeData, silverData, goldData] = await Promise.all([
        fetchStats(),
        fetchBronze(),
        fetchSilver(),
        fetchGold(),
      ]);
      setStats(statsData);
      setBronzeRecords(bronzeData.records || []);
      setSilverRecords(silverData.records || []);
      setGoldRecords(goldData.records || []);
    } catch (err) {
      setApiError(err.message || 'Unable to reach FastAPI Lakehouse backend.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const handleRunPipeline = async () => {
    setIsProcessing(true);
    setApiError(null);
    try {
      await runPipeline();
      await loadAllData();
    } catch (err) {
      setApiError(err.message || 'Pipeline run failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResetPipeline = async () => {
    if (!window.confirm('Reset the Lakehouse back to the 3 pre-seeded EV charging station logs?')) {
      return;
    }
    setIsProcessing(true);
    setApiError(null);
    try {
      await resetPipeline();
      await loadAllData();
    } catch (err) {
      setApiError(err.message || 'Pipeline reset failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: 'home', section: 'catalog' },
    { id: 'ingestion', label: 'Data Ingestion', icon: 'cloud-upload', section: 'catalog' },
    { id: 'bronze', label: 'Bronze Layer', icon: 'database', count: bronzeRecords.length, section: 'medallion' },
    { id: 'silver', label: 'Silver Layer', icon: 'layers', count: silverRecords.length, section: 'medallion' },
    { id: 'gold', label: 'Gold Layer', icon: 'cube', count: goldRecords.length, section: 'medallion' },
    { id: 'search', label: 'Vector Search', icon: 'search', section: 'ai' },
    { id: 'rag', label: 'RAG Assistant', icon: 'chat', section: 'ai' },
    { id: 'architecture', label: 'Pipeline Architecture', icon: 'diagram-tree', section: 'ai' },
  ];

  const renderActiveView = () => {
    switch (activeNav) {
      case 'overview':
        return (
          <OverviewCatalogView
            stats={stats}
            bronzeRecords={bronzeRecords}
            silverRecords={silverRecords}
            goldRecords={goldRecords}
            onNavigate={setActiveNav}
            onRunPipeline={handleRunPipeline}
            onResetPipeline={handleResetPipeline}
            onOpenDeltaLog={(layer) => setDeltaLogLayer(layer)}
            isProcessing={isProcessing}
          />
        );
      case 'ingestion':
        return (
          <IngestionView
            onPipelineFinished={loadAllData}
            isProcessing={isProcessing}
            setIsProcessing={setIsProcessing}
          />
        );
      case 'bronze':
        return (
          <BronzeView
            records={bronzeRecords}
            onRefresh={loadAllData}
            loading={loadingData}
          />
        );
      case 'silver':
        return (
          <SilverView
            records={silverRecords}
            onRefresh={loadAllData}
            loading={loadingData}
          />
        );
      case 'gold':
        return (
          <GoldView
            records={goldRecords}
            onRefresh={loadAllData}
            loading={loadingData}
            stats={stats}
          />
        );
      case 'search':
        return <SearchRAGView />;
      case 'rag':
        return <ChatPDFView onDocumentUploaded={loadAllData} />;
      case 'architecture':
        return <ArchitectureView />;
      default:
        return null;
    }
  };

  return (
    <div className="enterprise-shell">
      {/* Top Enterprise Navbar */}
      <Navbar className="enterprise-navbar">
        <NavbarGroup align={Alignment.LEFT}>
          <NavbarHeading style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
            <span
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '6px',
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem',
              }}
            >
              AI
            </span>
            <span style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0F172A' }}>
              Enterprise AI Lakehouse
            </span>
          </NavbarHeading>
          <NavbarDivider />
          <Tag minimal intent={apiError ? Intent.DANGER : Intent.SUCCESS}>
            {apiError ? 'Backend Offline' : 'Lakehouse Online'}
          </Tag>
        </NavbarGroup>

        <NavbarGroup align={Alignment.RIGHT} style={{ gap: '8px' }}>
          <Button
            minimal
            small
            icon="refresh"
            text="Refresh"
            loading={loadingData}
            onClick={loadAllData}
          />
          <Button
            minimal
            small
            icon="history"
            text="Delta Logs"
            onClick={() => setDeltaLogLayer('gold')}
          />
          <Button
            small
            intent={Intent.PRIMARY}
            icon="play"
            text={isProcessing ? 'Running...' : 'Run Pipeline'}
            loading={isProcessing}
            onClick={handleRunPipeline}
          />
        </NavbarGroup>
      </Navbar>

      {/* Main Workspace: Sidebar + Content */}
      <div className="enterprise-body">
        <aside className="enterprise-sidebar">
          <div>
            <Menu>
              <MenuDivider title="WORKSPACE" />
              {navItems
                .filter((i) => i.section === 'catalog')
                .map((item) => (
                  <MenuItem
                    key={item.id}
                    icon={item.icon}
                    text={item.label}
                    active={activeNav === item.id}
                    onClick={() => setActiveNav(item.id)}
                  />
                ))}

              <MenuDivider title="MEDALLION LAYERS" />
              {navItems
                .filter((i) => i.section === 'medallion')
                .map((item) => (
                  <MenuItem
                    key={item.id}
                    icon={item.icon}
                    text={item.label}
                    active={activeNav === item.id}
                    labelElement={
                      <Tag minimal round>
                        {item.count}
                      </Tag>
                    }
                    onClick={() => setActiveNav(item.id)}
                  />
                ))}

              <MenuDivider title="AI & ARCHITECTURE" />
              {navItems
                .filter((i) => i.section === 'ai')
                .map((item) => (
                  <MenuItem
                    key={item.id}
                    icon={item.icon}
                    text={item.label}
                    active={activeNav === item.id}
                    onClick={() => setActiveNav(item.id)}
                  />
                ))}
            </Menu>
          </div>

          <div style={{ paddingTop: '12px' }}>
            <Divider />
            <div style={{ padding: '10px 6px 0', fontSize: '0.75rem', color: '#64748B' }}>
              <div style={{ fontWeight: 600, color: '#334155', marginBottom: '2px' }}>
                Vector Index: 384-d
              </div>
              <div>Parquet + _delta_log</div>
            </div>
          </div>
        </aside>

        <main className="enterprise-main">
          {apiError && (
            <Callout
              intent={Intent.DANGER}
              title="Backend Connection Issue"
              style={{ marginBottom: '16px' }}
            >
              {apiError}
            </Callout>
          )}
          {renderActiveView()}
        </main>
      </div>

      {/* Delta Lake _delta_log Inspector Modal */}
      <DeltaLogModal
        layer={deltaLogLayer}
        isOpen={Boolean(deltaLogLayer)}
        onClose={() => setDeltaLogLayer(null)}
      />
    </div>
  );
}
