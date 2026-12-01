// Tiny synthesised sounds: no audio files, just WebAudio oscillators, so the game loads
// nothing over the network. Created on the first user gesture; every call is safe before that.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return null;
        context = new Ctor();
      } catch {
        return null;
      }
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, at, dur, type, vol) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + at);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(520, 0, 0.12, 'sine', 0.12);
      tone(780, 0.06, 0.14, 'sine', 0.08);
    },
    water() {
      tone(880, 0, 0.08, 'sine', 0.06);
      tone(660, 0.07, 0.08, 'sine', 0.06);
      tone(520, 0.14, 0.12, 'sine', 0.06);
    },
    harvest() {
      tone(523, 0, 0.1, 'triangle', 0.14);
      tone(659, 0.08, 0.1, 'triangle', 0.14);
      tone(784, 0.16, 0.16, 'triangle', 0.14);
    },
    coin() {
      tone(988, 0, 0.1, 'sine', 0.12);
      tone(1319, 0.07, 0.18, 'sine', 0.1);
    },
    day() {
      tone(392, 0, 0.14, 'sine', 0.1);
      tone(523, 0.12, 0.2, 'sine', 0.1);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.22, 'triangle', 0.14));
    },
    lose() {
      [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.24, 'sine', 0.1));
    },
  };
}
