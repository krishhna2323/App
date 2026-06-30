// Simple Web-Audio beep
let ctx = null;
export function playBeep(times = 2) {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playOne = (start) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.25, start + 0.02);
      g.gain.linearRampToValueAtTime(0, start + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(start); o.stop(start + 0.25);
    };
    const now = ctx.currentTime;
    for (let i = 0; i < times; i++) playOne(now + i * 0.3);
  } catch (e) {
    console.warn("beep failed", e);
  }
}
