/** A short three-note chime. Browsers only allow sound after a tap, so callers use this from a click. */
let ctx: AudioContext | null = null;

export function unlockSound() {
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctor();
    void ctx.resume();
  } catch {
    /* no audio available */
  }
}

export function chime() {
  try {
    unlockSound();
    if (!ctx) return;
    const c = ctx;
    [0, 0.2, 0.4, 0.9, 1.1, 1.3].forEach((t, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = [784, 988, 1175][i % 3];
      g.gain.setValueAtTime(0.0001, c.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.28, c.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.22);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.25);
    });
  } catch {
    /* the screen and the vibration still show it */
  }
  try {
    navigator.vibrate?.([250, 120, 250, 120, 400]);
  } catch {
    /* not supported */
  }
}
