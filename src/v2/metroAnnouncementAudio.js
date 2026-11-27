/**
 * Hidden background Hyderabad Metro station announcement controller.
 * - Never renders visible <audio controls> or timestamps.
 * - Triggers ONLY on explicit dataset switches into 'metro' (never on page load/refresh).
 * - Uses eager gesture unlock + dual-engine Web Audio API (AudioBuffer) & hidden HTMLAudioElement
 *   to bypass iframe, Safari, WebView, and async voice-command autoplay restrictions.
 */

export function shouldTriggerMetroAnnouncement(prevPreset, nextPreset, { isRefresh = false } = {}) {
  if (isRefresh) return false;
  return String(prevPreset || '') !== 'metro' && String(nextPreset || '') === 'metro';
}

export function createMetroAnnouncementController({
  primarySrc = '/assets/hyderabad-metro-announcement.mp3',
  fallbackSrc = '/assets/hyderabad-metro-announcement.mp3',
  onStateChange
} = {}) {
  let audioCtx = null;
  let decodedBuffer = null;
  let decodingPromise = null;
  let activeBufferSource = null;
  let htmlAudio = null;
  let htmlAudioUnlocked = false;
  let webAudioUnlocked = false;
  let pendingGestureCleanup = null;
  let warmListenersAttached = false;
  let state = 'idle'; // 'idle' | 'playing' | 'pending_gesture'

  const notify = (nextState) => {
    state = nextState;
    if (typeof onStateChange === 'function') {
      try {
        onStateChange(nextState);
      } catch {}
    }
  };

  function getAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          audioCtx = new Ctx();
        } catch {
          audioCtx = null;
        }
      }
    }
    return audioCtx;
  }

  function ensureHtmlAudio() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!htmlAudio) {
      const el = new Audio(primarySrc || fallbackSrc);
      el.preload = 'auto';
      el.loop = false;
      el.volume = 1.0;
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.onended = () => {
        if (state === 'playing') notify('idle');
      };
      el.onerror = () => {
        if (fallbackSrc && el.src && !el.src.endsWith(fallbackSrc) && fallbackSrc !== primarySrc) {
          el.src = fallbackSrc;
          try {
            el.load();
          } catch {}
        }
      };
      htmlAudio = el;
    }
    return htmlAudio;
  }

  function preloadAudioBuffer() {
    if (decodedBuffer) return Promise.resolve(decodedBuffer);
    if (decodingPromise) return decodingPromise;
    if (typeof fetch !== 'function') return Promise.resolve(null);

    const ctx = getAudioContext();
    if (!ctx) return Promise.resolve(null);

    const sources = [primarySrc, fallbackSrc].filter(Boolean);
    const uniqueSources = [...new Set(sources)];

    decodingPromise = (async () => {
      for (const src of uniqueSources) {
        try {
          const response = await fetch(src, { cache: 'force-cache' });
          if (!response.ok) continue;
          const arrayBuffer = await response.arrayBuffer();
          const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
          decodedBuffer = buffer;
          return buffer;
        } catch {
          // Try next fallback source silently
        }
      }
      return null;
    })().finally(() => {
      decodingPromise = null;
    });

    return decodingPromise;
  }

  function unlockAudioEngines() {
    const ctx = getAudioContext();
    if (ctx && !webAudioUnlocked) {
      try {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        // Play a 1-sample silent pulse to permanently unlock iOS/Safari/WebView Web Audio
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const srcNode = ctx.createBufferSource();
        srcNode.buffer = silentBuf;
        srcNode.connect(ctx.destination);
        srcNode.start(0);
        webAudioUnlocked = true;
      } catch {}
    }

    // Start decoding the MP3 in the background as soon as the user interacts once
    void preloadAudioBuffer();

    const el = ensureHtmlAudio();
    if (el && !htmlAudioUnlocked && state !== 'playing') {
      try {
        const prevMuted = el.muted;
        el.muted = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (state !== 'playing') {
              el.pause();
              el.currentTime = 0;
            }
            el.muted = prevMuted;
            htmlAudioUnlocked = true;
          }).catch(() => {
            el.muted = prevMuted;
          });
        } else {
          el.pause();
          el.currentTime = 0;
          el.muted = prevMuted;
          htmlAudioUnlocked = true;
        }
      } catch {}
    }
  }

  function clearPendingGesture() {
    if (pendingGestureCleanup) {
      pendingGestureCleanup();
      pendingGestureCleanup = null;
    }
  }

  function stop() {
    clearPendingGesture();
    if (activeBufferSource) {
      try {
        activeBufferSource.onended = null;
        activeBufferSource.stop(0);
        activeBufferSource.disconnect();
      } catch {}
      activeBufferSource = null;
    }
    if (htmlAudio) {
      try {
        htmlAudio.pause();
        htmlAudio.currentTime = 0;
      } catch {}
    }
    notify('idle');
  }

  function playViaWebAudio(ctx, buffer) {
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 1.0;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (activeBufferSource === source) {
          activeBufferSource = null;
          notify('idle');
        }
      };
      activeBufferSource = source;
      source.start(0);
      notify('playing');
      return true;
    } catch {
      return false;
    }
  }

  function armOneShotGestureRetry() {
    if (typeof window === 'undefined') return;
    clearPendingGesture();
    notify('pending_gesture');

    const events = ['pointerdown', 'touchstart', 'keydown', 'click'];
    const retry = () => {
      clearPendingGesture();
      unlockAudioEngines();
      play({ allowGestureFallback: false });
    };
    events.forEach(evt => window.addEventListener(evt, retry, { capture: true, once: true, passive: true }));
    pendingGestureCleanup = () => {
      events.forEach(evt => window.removeEventListener(evt, retry, { capture: true }));
    };
  }

  function play({ allowGestureFallback = true } = {}) {
    stop();

    // 1. Prefer Web Audio API when AudioContext is active & MP3 is already decoded (works even across async voice callbacks)
    const ctx = getAudioContext();
    if (ctx && decodedBuffer) {
      if (ctx.state === 'suspended') {
        // Call resume synchronously while user gesture token is still live
        ctx.resume().catch(() => {});
      }
      if (ctx.state === 'running' || webAudioUnlocked) {
        if (playViaWebAudio(ctx, decodedBuffer)) {
          return true;
        }
      }
    }

    // Kick off buffer preload for subsequent switches
    void preloadAudioBuffer();

    // 2. Synchronous HTMLAudioElement playback inside the dataset-switch gesture
    const el = ensureHtmlAudio();
    if (!el) return false;

    try {
      el.muted = false;
      el.volume = 1.0;
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        notify('playing');
        playPromise.then(() => {
          htmlAudioUnlocked = true;
          notify('playing');
        }).catch(() => {
          // 3. Fallback: try resuming Web Audio buffer or muted-then-unmuted unblock before arming next-gesture trigger
          if (ctx && decodedBuffer) {
            ctx.resume().then(() => {
              if (!playViaWebAudio(ctx, decodedBuffer) && allowGestureFallback) {
                armOneShotGestureRetry();
              }
            }).catch(() => {
              if (allowGestureFallback) armOneShotGestureRetry();
              else notify('idle');
            });
            return;
          }

          if (allowGestureFallback) {
            armOneShotGestureRetry();
          } else {
            notify('idle');
          }
        });
        return true;
      }
      notify('playing');
      return true;
    } catch {
      if (allowGestureFallback) {
        armOneShotGestureRetry();
      } else {
        notify('idle');
      }
      return false;
    }
  }

  function attachWarmUnlock() {
    if (typeof window === 'undefined' || warmListenersAttached) return;
    warmListenersAttached = true;
    // Pre-create hidden HTMLAudioElement so metadata/buffer starts warming immediately (never auto-plays on load)
    ensureHtmlAudio();

    const events = ['pointerdown', 'mousedown', 'touchstart', 'click', 'keydown', 'change'];
    const handleFirstInteraction = () => {
      unlockAudioEngines();
      if (webAudioUnlocked && htmlAudioUnlocked) {
        events.forEach(evt => window.removeEventListener(evt, handleFirstInteraction, { capture: true }));
        warmListenersAttached = false;
      }
    };
    events.forEach(evt => window.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true }));
    attachWarmUnlock._cleanup = () => {
      events.forEach(evt => window.removeEventListener(evt, handleFirstInteraction, { capture: true }));
      warmListenersAttached = false;
    };
  }

  function destroy() {
    stop();
    if (attachWarmUnlock._cleanup) {
      attachWarmUnlock._cleanup();
      attachWarmUnlock._cleanup = null;
    }
    if (audioCtx) {
      try {
        void audioCtx.close();
      } catch {}
      audioCtx = null;
    }
    htmlAudio = null;
    decodedBuffer = null;
  }

  return {
    attachWarmUnlock,
    play,
    stop,
    destroy,
    getState: () => state
  };
}
