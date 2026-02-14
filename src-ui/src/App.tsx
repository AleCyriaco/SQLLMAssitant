import React, { useCallback, useEffect, useState } from 'react';
import { Database, Zap, Settings, Sun, Moon } from 'lucide-react';
import Sidebar from './components/layout/Sidebar';
import GraphCanvas from './components/layout/GraphCanvas';
import DetailsPanel from './components/layout/DetailsPanel';
import ConnectionManager from './components/connection/ConnectionManager';
import { useConnectionStore } from './stores/connectionStore';
import { useMetadataStore } from './stores/metadataStore';
import { useGraphStore } from './stores/graphStore';
import { useThemeStore } from './stores/themeStore';
import { mockTables, mockJoinCandidates } from './mock/mockData';
import { scanSchema } from './services/metadataService';
import { healthCheck } from './services/sidecarApi';
import { cn } from './lib/utils';

const App: React.FC = () => {
  const [mockMode, setMockMode] = useState(true);
  const [connDialogOpen, setConnDialogOpen] = useState(false);
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);

  const { setSidecarStatus, isSidecarRunning, loadConnections } = useConnectionStore();
  const { setTables, startScan, stopScan, setScanProgress, selectedSchema, isScanning } =
    useMetadataStore();
  const { setJoinCandidates } = useGraphStore();
  const { theme, toggleTheme } = useThemeStore();

  // Apply theme class to document root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // ---- On mount ----
  useEffect(() => {
    loadConnections();

    if (mockMode) {
      setTables(mockTables);
      setJoinCandidates(mockJoinCandidates);
    } else {
      // Try sidecar health check
      healthCheck()
        .then(() => setSidecarStatus(true))
        .catch(() => setSidecarStatus(false));
    }
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // When mock mode toggles
  useEffect(() => {
    if (mockMode) {
      setTables(mockTables);
      setJoinCandidates(mockJoinCandidates);
    } else {
      setTables([]);
      setJoinCandidates([]);
      healthCheck()
        .then(() => setSidecarStatus(true))
        .catch(() => setSidecarStatus(false));
    }
  }, [mockMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Scan handler ----
  const handleScan = useCallback(async () => {
    if (isScanning) return;
    startScan();
    try {
      const tables = await scanSchema(selectedSchema, setScanProgress, {
        useMock: mockMode,
      });
      setTables(tables);
      if (mockMode) {
        setJoinCandidates(mockJoinCandidates);
      }
    } catch (err) {
      setScanProgress(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      stopScan();
    }
  }, [isScanning, mockMode, selectedSchema, startScan, stopScan, setScanProgress, setTables, setJoinCandidates]);

  return (
    <div className="flex h-screen w-screen flex-col bg-surface-0 text-primary overflow-hidden">
      {/* ---- Top Bar ---- */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border bg-surface-1 px-4">
        {/* Left: title */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center rounded-md bg-accent/15 p-1.5">
            <Database className="h-4 w-4 text-accent" />
          </div>
          <h1 className="text-sm font-bold tracking-tight text-primary">
            SQL LM Assistant
          </h1>
        </div>

        {/* Right: controls */}
        <div className="flex items-center gap-3">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="rounded-md p-1.5 text-secondary hover:bg-surface-2 hover:text-primary transition-colors"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Mock mode toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <span className="text-xs text-muted">Mock</span>
            <button
              onClick={() => setMockMode((v) => !v)}
              className={cn(
                'relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200',
                mockMode ? 'bg-accent' : 'bg-surface-3',
              )}
            >
              <span
                className={cn(
                  'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200',
                  mockMode ? 'translate-x-[18px]' : 'translate-x-[3px]',
                )}
              />
            </button>
          </label>

          {/* Sidecar status */}
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isSidecarRunning ? 'bg-safe' : 'bg-surface-3',
              )}
            />
            <span className="text-[10px] text-muted">
              {isSidecarRunning ? 'Sidecar' : 'Offline'}
            </span>
          </div>

          {/* Connection button */}
          <button
            onClick={() => setConnDialogOpen(true)}
            className="rounded-md p-1.5 text-secondary hover:bg-surface-2 hover:text-primary transition-colors"
            title="Manage connections"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* ---- Main Content ---- */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          onOpenConnections={() => setConnDialogOpen(true)}
          onScanSchema={handleScan}
        />
        <GraphCanvas />
        <DetailsPanel
          collapsed={detailsCollapsed}
          onToggle={() => setDetailsCollapsed((v) => !v)}
        />
      </div>

      {/* ---- Dialogs ---- */}
      <ConnectionManager
        open={connDialogOpen}
        onClose={() => setConnDialogOpen(false)}
      />
    </div>
  );
};

export default App;
