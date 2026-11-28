// All of Gobble Dash's sounds, synthesized with the Web Audio API — no audio
// files, no network. Each sound is a few oscillators and a noise burst shaped
// by gain envelopes. The context is created on the first user gesture, as
// browsers require, and every call is safe before that (a no-op).

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  /** Resume the context from a user gesture (Space, click). */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone({ type = 'sine', from = 440, to = null, at = 0, length = 0.15, volume = 0.3 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  function noise({ at = 0, length = 0.12, volume = 0.3, low = 400 }) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + at;
    const size = Math.max(1, Math.floor(ctx.sampleRate * length));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** The turkey's gobble: three quick descending clucks. */
    gobble() {
      tone({ type: 'square', from: 620, to: 320, length: 0.09, volume: 0.16 });
      tone({ type: 'square', from: 540, to: 280, at: 0.1, length: 0.09, volume: 0.16 });
      tone({ type: 'square', from: 700, to: 300, at: 0.2, length: 0.14, volume: 0.18 });
    },
    /** A jump whoosh: airy rising noise. */
    jump() {
      noise({ length: 0.16, volume: 0.12, low: 1400 });
      tone({ type: 'sine', from: 280, to: 520, length: 0.14, volume: 0.08 });
    },
    /** A heavy thud when the turkey stumbles. */
    thud() {
      tone({ type: 'sine', from: 140, to: 55, length: 0.22, volume: 0.5 });
      noise({ length: 0.14, volume: 0.28, low: 300 });
    },
    /** Corn pickup: a bright two-note jingle. */
    jingle() {
      tone({ type: 'triangle', from: 880, length: 0.08, volume: 0.2 });
      tone({ type: 'triangle', from: 1318, at: 0.07, length: 0.12, volume: 0.2 });
    },
    /** Golden corn shield: a shimmering arpeggio. */
    shield() {
      [660, 880, 1108, 1318].forEach((freq, i) => {
        tone({ type: 'triangle', from: freq, at: i * 0.06, length: 0.14, volume: 0.18 });
      });
    },
    /** The farmer closing in: two low warning stomps. */
    stomp() {
      tone({ type: 'sine', from: 110, to: 70, length: 0.16, volume: 0.35 });
      tone({ type: 'sine', from: 110, to: 70, at: 0.18, length: 0.16, volume: 0.35 });
    },
    /** Escaped: a little rising fanfare. */
    fanfare() {
      [523, 659, 784, 1046].forEach((freq, i) => {
        tone({ type: 'triangle', from: freq, at: i * 0.11, length: 0.22, volume: 0.22 });
      });
      tone({ type: 'square', from: 1046, at: 0.46, length: 0.3, volume: 0.1 });
    },
    /** Caught: a short descending sad phrase. */
    caught() {
      [392, 370, 349, 311].forEach((freq, i) => {
        tone({ type: 'sawtooth', from: freq, at: i * 0.16, length: 0.18, volume: 0.12 });
      });
    },
    /** A stage change: a quick rising chirp. */
    stageUp() {
      tone({ type: 'triangle', from: 440, to: 880, length: 0.2, volume: 0.16 });
    },
  };
}
