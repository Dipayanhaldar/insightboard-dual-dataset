import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveIngestionStatus,
  deriveSystemHealthStatus,
  formatLatencyMs
} from './systemTelemetry.js';

test('deriveIngestionStatus reports active ingesting state while busy', () => {
  const res = deriveIngestionStatus({
    busy: true,
    totalCount: 1000,
    filteredCount: 1000,
    fieldCount: 16,
    datasetLabel: 'Blackcoffer — Global Insight'
  });
  assert.equal(res.state, 'ingesting');
  assert.equal(res.label, 'Ingesting');
  assert.equal(res.tone, 'ochre');
  assert.equal(res.indeterminate, true);
  assert.equal(res.pulse, true);
});

test('deriveIngestionStatus reports coral sync alert on ingestion error', () => {
  const res = deriveIngestionStatus({
    busy: false,
    ingestionError: 'Import failed: invalid JSON',
    filteredCount: 16,
    totalCount: 16,
    fieldCount: 18
  });
  assert.equal(res.state, 'error');
  assert.equal(res.label, 'Sync alert');
  assert.equal(res.tone, 'coral');
  assert.equal(res.pulse, false);
});

test('deriveIngestionStatus reports synced green stream and proportional progress', () => {
  const res = deriveIngestionStatus({
    busy: false,
    isOnline: true,
    filteredCount: 25,
    totalCount: 100,
    fieldCount: 12,
    lastRefreshedAt: new Date('2026-11-27T15:30:00Z')
  });
  assert.equal(res.state, 'synced');
  assert.equal(res.label, 'Live stream');
  assert.equal(res.tone, 'green');
  assert.equal(res.progressPct, 25);
  assert.equal(res.indeterminate, false);
  assert.match(res.detail, /25 \/ 100 rows/);
});

test('deriveIngestionStatus reports cached offline status when browser is offline', () => {
  const res = deriveIngestionStatus({
    busy: false,
    isOnline: false,
    filteredCount: 57,
    totalCount: 57,
    fieldCount: 8
  });
  assert.equal(res.state, 'offline');
  assert.equal(res.label, 'Cached');
  assert.equal(res.tone, 'ochre');
});

test('deriveSystemHealthStatus distinguishes full operational, API live local engine, offline, and unreachable', () => {
  const checking = deriveSystemHealthStatus({ checking: true, hasCheckedOnce: false, isOnline: true });
  assert.equal(checking.state, 'checking');
  assert.equal(checking.tone, 'sage');

  const healthy = deriveSystemHealthStatus({
    hasCheckedOnce: true,
    isOnline: true,
    apiReachable: true,
    status: 'ok',
    databaseReady: true,
    latencyMs: 14.4
  });
  assert.equal(healthy.state, 'healthy');
  assert.equal(healthy.label, 'Operational');
  assert.equal(healthy.tone, 'green');
  assert.equal(healthy.detail, 'API + Cloud DB ready');
  assert.equal(healthy.latencyLabel, '14ms');

  const localApi = deriveSystemHealthStatus({
    hasCheckedOnce: true,
    isOnline: true,
    apiReachable: true,
    status: 'degraded',
    databaseReady: false,
    latencyMs: 9.2
  });
  assert.equal(localApi.state, 'local');
  assert.equal(localApi.label, 'API Live');
  assert.equal(localApi.tone, 'sage');
  assert.equal(localApi.detail, 'API ready · Local engine');
  assert.equal(localApi.latencyLabel, '9ms');

  const unreachable = deriveSystemHealthStatus({
    hasCheckedOnce: true,
    isOnline: true,
    apiReachable: false
  });
  assert.equal(unreachable.state, 'unreachable');
  assert.equal(unreachable.label, 'Degraded');
  assert.equal(unreachable.tone, 'coral');

  const offline = deriveSystemHealthStatus({ isOnline: false, apiReachable: false });
  assert.equal(offline.state, 'offline');
  assert.equal(offline.tone, 'ochre');
});

test('formatLatencyMs formats valid timings cleanly and rejects invalid inputs', () => {
  assert.equal(formatLatencyMs(0.3), '1ms');
  assert.equal(formatLatencyMs(42.6), '43ms');
  assert.equal(formatLatencyMs(null), '—');
  assert.equal(formatLatencyMs(-5), '—');
});
