// Tiny original sounds, synthesised with WebAudio — no audio files, no network.
// Each effect is a short envelope over one or two oscillators. The context only
// starts after a user gesture, so a silent first load stays silent.
export function createAudio() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  function blip(freq, dur, type, gain, when = 0) {
    const ctx = ensure();
    if (!ctx || !enabled) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggle() { enabled = !enabled; return enabled; },
    get on() { return enabled; },
    playPlant() { blip(320, 0.12, 'triangle', 0.12); blip(480, 0.1, 'triangle', 0.08, 0.05); },
    playWater() { blip(900, 0.09, 'sine', 0.07); blip(700, 0.09, 'sine', 0.06, 0.07); blip(500, 0.12, 'sine', 0.06, 0.14); },
    playHarvest() { blip(523, 0.1, 'triangle', 0.12); blip(659, 0.1, 'triangle', 0.12, 0.08); blip(784, 0.16, 'triangle', 0.12, 0.16); },
    playCoin() { blip(1046, 0.08, 'sine', 0.09); blip(1318, 0.14, 'sine', 0.09, 0.07); },
    playSleep() { blip(392, 0.18, 'sine', 0.08); blip(330, 0.22, 'sine', 0.08, 0.14); blip(262, 0.3, 'sine', 0.07, 0.28); },
    playError() { blip(180, 0.14, 'square', 0.05); },
  };
}
