import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Database, RefreshCw } from 'lucide-react';
import {
  deriveIngestionStatus,
  deriveSystemHealthStatus
} from './systemTelemetry.js';
import { playButtonClick } from './uiSound.js';

const HEALTH_POLL_INTERVAL_MS = 30000;

export default function SidebarStatusPanel({
  busy = false,
  ingestionError = '',
  datasetLabel = 'Active Dataset',
  filteredCount = 0,
  totalCount = 0,
  fieldCount = 0,
  lastRefreshedAt = null,
  onOpenHealthTab
}) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );
  const [healthProbe, setHealthProbe] = useState({
    checking: true,
    hasCheckedOnce: false,
    apiReachable: false,
    status: '',
    databaseReady: false,
    latencyMs: null
  });
  const mountedRef = useRef(true);

  const probeHealth = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setHealthProbe(prev => ({
        ...prev,
        checking: false,
        hasCheckedOnce: true,
        apiReachable: false,
        latencyMs: null
      }));
      return;
    }

    setHealthProbe(prev => ({ ...prev, checking: true }));
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null;

    try {
      const response = await fetch('/api/health', {
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      });
      if (timeoutId) clearTimeout(timeoutId);
      const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const latencyMs = Math.max(1, finishedAt - startedAt);

      if (!response.ok) {
        if (!mountedRef.current) return;
        setHealthProbe({
          checking: false,
          hasCheckedOnce: true,
          apiReachable: false,
          status: `http_${response.status}`,
          databaseReady: false,
          latencyMs
        });
        return;
      }

      const payload = await response.json().catch(() => ({}));
      if (!mountedRef.current) return;
      setHealthProbe({
        checking: false,
        hasCheckedOnce: true,
        apiReachable: true,
        status: String(payload?.status || 'ok'),
        databaseReady: Boolean(payload?.database),
        latencyMs
      });
    } catch {
      if (timeoutId) clearTimeout(timeoutId);
      if (!mountedRef.current) return;
      setHealthProbe({
        checking: false,
        hasCheckedOnce: true,
        apiReachable: false,
        status: 'unreachable',
        databaseReady: false,
        latencyMs: null
      });
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void probeHealth();
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void probeHealth();
    }, HEALTH_POLL_INTERVAL_MS);

    const handleOnline = () => {
      setIsOnline(true);
      void probeHealth();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      mountedRef.current = false;
      clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [probeHealth]);

  const ingestion = useMemo(
    () =>
      deriveIngestionStatus({
        busy,
        ingestionError,
        isOnline,
        filteredCount,
        totalCount,
        fieldCount,
        datasetLabel,
        lastRefreshedAt
      }),
    [busy, ingestionError, isOnline, filteredCount, totalCount, fieldCount, datasetLabel, lastRefreshedAt]
  );

  const health = useMemo(
    () =>
      deriveSystemHealthStatus({
        checking: healthProbe.checking,
        hasCheckedOnce: healthProbe.hasCheckedOnce,
        isOnline,
        apiReachable: healthProbe.apiReachable,
        status: healthProbe.status,
        databaseReady: healthProbe.databaseReady,
        latencyMs: healthProbe.latencyMs
      }),
    [healthProbe, isOnline]
  );

  function handleManualRefresh() {
    playButtonClick();
    void probeHealth();
  }

  return (
    <section
      className="obs-sidebar-telemetry"
      aria-label="Real-time data ingestion and system health"
      data-testid="sidebar-status-panel"
    >
      <div className="obs-telemetry-head">
        <span className="obs-telemetry-kicker">LIVE TELEMETRY</span>
        <button
          type="button"
          className={`obs-telemetry-refresh ${healthProbe.checking ? 'is-spinning' : ''}`}
          onClick={handleManualRefresh}
          aria-label="Refresh system health check"
          title="Re-check system health"
          disabled={healthProbe.checking}
        >
          <RefreshCw size={11} aria-hidden="true" />
        </button>
      </div>

      {/* Indicator 1: Real-Time Data Ingestion */}
      <div
        className="obs-telemetry-item"
        data-testid="ingestion-status-indicator"
        data-status={ingestion.state}
      >
        <div className="obs-telemetry-row">
          <div className="obs-telemetry-label">
            <span
              className={`obs-telemetry-dot tone-${ingestion.tone} ${ingestion.pulse ? 'is-pulsing' : ''}`}
              aria-hidden="true"
            />
            <Database size={12} className="obs-telemetry-icon" aria-hidden="true" />
            <span>Data ingestion</span>
          </div>
          <span className={`obs-telemetry-state tone-${ingestion.tone}`}>
            {ingestion.label}
          </span>
        </div>

        <div
          className="obs-telemetry-meter"
          role="progressbar"
          aria-label="Active dataset record coverage"
          aria-valuenow={ingestion.indeterminate ? undefined : ingestion.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span
            className={`obs-telemetry-meter-fill tone-${ingestion.tone} ${ingestion.indeterminate ? 'is-indeterminate' : ''}`}
            style={ingestion.indeterminate ? undefined : { width: `${ingestion.progressPct}%` }}
          />
        </div>

        <div className="obs-telemetry-sub" title={`${datasetLabel} — ${ingestion.detail}`}>
          <span className="obs-telemetry-truncate">{datasetLabel}</span>
          <span className="obs-telemetry-mono">{filteredCount.toLocaleString()}/{totalCount.toLocaleString()}</span>
        </div>
      </div>

      <div className="obs-telemetry-divider" aria-hidden="true" />

      {/* Indicator 2: System Health */}
      <button
        type="button"
        className="obs-telemetry-item obs-telemetry-item-btn"
        onClick={() => {
          if (typeof onOpenHealthTab === 'function') {
            onOpenHealthTab();
          }
        }}
        data-testid="system-health-indicator"
        data-status={health.state}
        aria-label={`System health: ${health.label}. ${health.detail}. Open usage and quotas.`}
      >
        <div className="obs-telemetry-row">
          <div className="obs-telemetry-label">
            <span
              className={`obs-telemetry-dot tone-${health.tone} ${health.pulse ? 'is-pulsing' : ''}`}
              aria-hidden="true"
            />
            <Activity size={12} className="obs-telemetry-icon" aria-hidden="true" />
            <span>System health</span>
          </div>
          <span className={`obs-telemetry-state tone-${health.tone}`}>
            {health.label}
          </span>
        </div>
        <div className="obs-telemetry-sub">
          <span className="obs-telemetry-truncate">{health.detail}</span>
          <span className="obs-telemetry-mono">{health.latencyLabel}</span>
        </div>
      </button>
    </section>
  );
}
