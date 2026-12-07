// The Last Light — sound, synthesized with WebAudio. No audio files, no network:
// a click blip, a pickup chime, an unlock clunk, oil pouring, the lamp catching,
// a gull's scold, and a low wash of waves that starts on the first interaction.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let waves = null;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.07, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain = 0.05, freq = 800, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t0);
  }

  function startWaves() {
    const ac = ensure();
    if (!ac || waves || muted) return;
    try {
      const len = ac.sampleRate * 4;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      const g = ac.createGain();
      g.gain.value = 0.035;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ac.createGain();
      lfoGain.gain.value = 0.018;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(f).connect(g).connect(ac.destination);
      src.start();
      lfo.start();
      waves = { src, lfo };
    } catch {
      // Headless or no audio: the game plays silently.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (waves) {
        try {
          waves.src.disconnect();
          waves.lfo.disconnect();
        } catch { /* already stopped */ }
        waves = null;
      }
      return muted;
    },
    unlock() {
      ensure();
      startWaves();
    },
    click() {
      tone(660, 0.07, 'sine', 0.05);
    },
    pickup() {
      tone(523, 0.14, 'sine', 0.07);
      tone(784, 0.2, 'sine', 0.07, 0.12);
    },
    unlockSound() {
      tone(140, 0.16, 'square', 0.06);
      noise(0.12, 0.06, 500, 0.05);
      tone(220, 0.12, 'square', 0.05, 0.14);
    },
    pour() {
      noise(0.7, 0.05, 1200);
      tone(300, 0.5, 'sine', 0.03, 0.1, 180);
    },
    light() {
      tone(196, 0.5, 'sawtooth', 0.04, 0, 392);
      tone(523, 0.3, 'sine', 0.07, 0.35);
      tone(659, 0.3, 'sine', 0.07, 0.5);
      tone(784, 0.55, 'sine', 0.08, 0.65);
    },
    gull() {
      tone(1400, 0.12, 'square', 0.04, 0, 900);
      tone(1500, 0.1, 'square', 0.035, 0.14, 1000);
    },
    talk() {
      tone(440, 0.08, 'sine', 0.04);
      tone(494, 0.08, 'sine', 0.04, 0.09);
    },
  };
}
