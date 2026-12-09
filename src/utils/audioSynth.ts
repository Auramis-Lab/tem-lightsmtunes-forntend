// Lightweight Web Audio API studio preview synthesizer for SFX, Music Beds, and fallback Voice playback.

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export interface SynthPlaybackHandle {
  stop: () => void;
}

export function playStudioAudioPreview(
  subKind: 'voice' | 'sfx' | 'music',
  durationSec = 4,
  audioDataUrl?: string,
  onProgress?: (ratio: number) => void,
  onEnded?: () => void
): SynthPlaybackHandle {
  let stopped = false;
  let rafId = 0;

  if (audioDataUrl) {
    const audio = new Audio(audioDataUrl);
    const update = () => {
      if (stopped) return;
      if (audio.duration && Number.isFinite(audio.duration)) {
        onProgress?.(Math.min(1, audio.currentTime / audio.duration));
      }
      if (!audio.paused && !audio.ended) {
        rafId = requestAnimationFrame(update);
      }
    };
    audio.onended = () => {
      if (!stopped) {
        onProgress?.(1);
        onEnded?.();
      }
    };
    audio.play().then(() => {
      rafId = requestAnimationFrame(update);
    }).catch(() => {
      onEnded?.();
    });

    return {
      stop: () => {
        stopped = true;
        cancelAnimationFrame(rafId);
        audio.pause();
        audio.currentTime = 0;
      },
    };
  }

  const ctx = getAudioContext();
  const startTime = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.18, startTime);
  masterGain.connect(ctx.destination);

  const nodes: AudioNode[] = [masterGain];

  if (subKind === 'music') {
    // Warm analog 118 BPM chord pulse + subtle kick/rim groove
    const notes = [146.83, 220.0, 261.63, 329.63]; // Dmin9 chord
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.14 / notes.length, startTime + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.05);
      nodes.push(osc, gain);
    });

    // Subtle 118 BPM pulse beats
    const beatLen = 60 / 118;
    for (let t = 0; t < durationSec; t += beatLen) {
      const kick = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(115, startTime + t);
      kick.frequency.exponentialRampToValueAtTime(42, startTime + t + 0.12);
      kickGain.gain.setValueAtTime(0.28, startTime + t);
      kickGain.gain.exponentialRampToValueAtTime(0.001, startTime + t + 0.16);
      kick.connect(kickGain);
      kickGain.connect(masterGain);
      kick.start(startTime + t);
      kick.stop(startTime + t + 0.18);
      nodes.push(kick, kickGain);
    }
  } else if (subKind === 'sfx') {
    // Filtered rain-splash + footsteps foley burst using noise buffer
    const bufferSize = Math.floor(ctx.sampleRate * durationSec);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, startTime);
    filter.frequency.exponentialRampToValueAtTime(2400, startTime + durationSec * 0.45);
    filter.frequency.exponentialRampToValueAtTime(520, startTime + durationSec);
    filter.Q.setValueAtTime(1.4, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.01, startTime);
    env.gain.linearRampToValueAtTime(0.35, startTime + 0.3);
    env.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    noise.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    noise.start(startTime);
    noise.stop(startTime + durationSec);
    nodes.push(noise, filter, env);
  } else {
    // Soft studio voice cue tone (cadence harmonic swell)
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(240, startTime);
    osc.frequency.linearRampToValueAtTime(290, startTime + durationSec * 0.5);
    osc.frequency.linearRampToValueAtTime(220, startTime + durationSec);
    osc2.frequency.setValueAtTime(480, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(0.12, startTime + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(masterGain);
    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + durationSec);
    osc2.stop(startTime + durationSec);
    nodes.push(osc, osc2, gain);
  }

  const startedAt = performance.now();
  const tick = () => {
    if (stopped) return;
    const elapsed = (performance.now() - startedAt) / 1000;
    const ratio = Math.min(1, elapsed / durationSec);
    onProgress?.(ratio);
    if (ratio < 1) {
      rafId = requestAnimationFrame(tick);
    } else {
      onEnded?.();
    }
  };
  rafId = requestAnimationFrame(tick);

  return {
    stop: () => {
      stopped = true;
      cancelAnimationFrame(rafId);
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        masterGain.disconnect();
      } catch {
        // Ignore already disconnected audio nodes
      }
    },
  };
}
