import test from 'node:test';
import assert from 'node:assert/strict';
import {
  shouldTriggerMetroAnnouncement,
  createMetroAnnouncementController
} from './metroAnnouncementAudio.js';

test('shouldTriggerMetroAnnouncement triggers ONLY when switching from another dataset into metro', () => {
  assert.equal(shouldTriggerMetroAnnouncement('mall', 'metro'), true);
  assert.equal(shouldTriggerMetroAnnouncement('blackcoffer', 'metro'), true);
  assert.equal(shouldTriggerMetroAnnouncement('custom', 'metro'), true);
});

test('shouldTriggerMetroAnnouncement never triggers on page refresh, already-active metro, or switching away', () => {
  assert.equal(shouldTriggerMetroAnnouncement('mall', 'metro', { isRefresh: true }), false);
  assert.equal(shouldTriggerMetroAnnouncement('', 'metro', { isRefresh: true }), false);
  assert.equal(shouldTriggerMetroAnnouncement('metro', 'metro'), false);
  assert.equal(shouldTriggerMetroAnnouncement('metro', 'mall'), false);
  assert.equal(shouldTriggerMetroAnnouncement('metro', 'blackcoffer'), false);
  assert.equal(shouldTriggerMetroAnnouncement('mall', 'blackcoffer'), false);
});

test('createMetroAnnouncementController starts idle and stays safe in headless Node environments', () => {
  const states = [];
  const ctrl = createMetroAnnouncementController({
    primarySrc: '/assets/hyderabad-metro-announcement.mp3',
    onStateChange: (s) => states.push(s)
  });
  assert.equal(ctrl.getState(), 'idle');
  ctrl.attachWarmUnlock();
  assert.equal(ctrl.getState(), 'idle');
  ctrl.stop();
  assert.equal(ctrl.getState(), 'idle');
  ctrl.destroy();
  assert.ok(states.every(s => s === 'idle'));
});
