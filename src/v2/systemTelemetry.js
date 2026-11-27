/**
 * Pure telemetry state derivation for InsightBoard's sidebar status indicators.
 * Keeps ingestion and system health status logic deterministic and unit-testable.
 */

export function formatSyncClock(value) {
  if (!value) return 'Just now';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';
  try {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Live';
  }
}

export function formatLatencyMs(latencyMs) {
  if (typeof latencyMs !== 'number' || !Number.isFinite(latencyMs) || latencyMs < 0) {
    return '—';
  }
  const rounded = Math.max(1, Math.round(latencyMs));
  return `${rounded}ms`;
}

/**
 * Derives the real-time data ingestion indicator state from active dataset props.
 */
export function deriveIngestionStatus({
  busy = false,
  ingestionError = '',
  isOnline = true,
  filteredCount = 0,
  totalCount = 0,
  fieldCount = 0,
  datasetLabel = 'Workspace Dataset',
  lastRefreshedAt = null
} = {}) {
  const safeTotal = Math.max(0, Number(totalCount) || 0);
  const safeFiltered = Math.max(0, Number(filteredCount) || 0);
  const safeFields = Math.max(0, Number(fieldCount) || 0);
  const ratio = safeTotal > 0 ? Math.min(100, Math.max(4, Math.round((safeFiltered / safeTotal) * 100))) : 0;

  if (busy) {
    return {
      state: 'ingesting',
      label: 'Ingesting',
      tone: 'ochre',
      pulse: true,
      progressPct: 100,
      indeterminate: true,
      detail: `Syncing ${datasetLabel}…`,
      meta: `${safeTotal.toLocaleString()} rows · ${safeFields} fields`
    };
  }

  if (ingestionError) {
    return {
      state: 'error',
      label: 'Sync alert',
      tone: 'coral',
      pulse: false,
      progressPct: ratio,
      indeterminate: false,
      detail: String(ingestionError).slice(0, 48),
      meta: `${safeFiltered.toLocaleString()} / ${safeTotal.toLocaleString()} cached`
    };
  }

  if (!isOnline) {
    return {
      state: 'offline',
      label: 'Cached',
      tone: 'ochre',
      pulse: false,
      progressPct: ratio,
      indeterminate: false,
      detail: `${safeFiltered.toLocaleString()} / ${safeTotal.toLocaleString()} local rows`,
      meta: `${safeFields} fields · Offline ready`
    };
  }

  return {
    state: 'synced',
    label: 'Live stream',
    tone: 'green',
    pulse: true,
    progressPct: ratio,
    indeterminate: false,
    detail: `${safeFiltered.toLocaleString()} / ${safeTotal.toLocaleString()} rows · ${safeFields} cols`,
    meta: `Synced ${formatSyncClock(lastRefreshedAt)}`
  };
}

/**
 * Derives the system health indicator state from real /api/health probe results
 * and browser connectivity status.
 */
export function deriveSystemHealthStatus({
  checking = false,
  hasCheckedOnce = false,
  isOnline = true,
  apiReachable = false,
  status = '',
  databaseReady = false,
  latencyMs = null
} = {}) {
  if (!isOnline) {
    return {
      state: 'offline',
      label: 'Offline',
      tone: 'ochre',
      pulse: false,
      detail: 'PWA local shell active',
      latencyLabel: 'Offline'
    };
  }

  if (checking && !hasCheckedOnce) {
    return {
      state: 'checking',
      label: 'Checking',
      tone: 'sage',
      pulse: true,
      detail: 'Probing API telemetry…',
      latencyLabel: '…'
    };
  }

  if (!apiReachable) {
    return {
      state: 'unreachable',
      label: 'Degraded',
      tone: 'coral',
      pulse: false,
      detail: 'API probe unreachable',
      latencyLabel: 'Timeout'
    };
  }

  const latencyLabel = formatLatencyMs(latencyMs);

  if (status === 'ok' && databaseReady) {
    return {
      state: 'healthy',
      label: 'Operational',
      tone: 'green',
      pulse: true,
      detail: 'API + Cloud DB ready',
      latencyLabel
    };
  }

  return {
    state: 'local',
    label: 'API Live',
    tone: 'sage',
    pulse: true,
    detail: 'API ready · Local engine',
    latencyLabel
  };
}
