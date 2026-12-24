// Every sound is synthesised here, so there is nothing to download.
let ctx = null, out = null, noise = null, rip = null, off = false;
try { off = localStorage.getItem('mute') === '1'; } catch { }
function boot() {
  if (off) return false;
  if (!ctx) {
    const A = self.AudioContext || self.webkitAudioContext; if (!A) return false;
    try { ctx = new A(); } catch { return false; }
    out = ctx.createDynamicsCompressor(); const v = ctx.createGain(); v.gain.value = .8; out.connect(v).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); let g = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < .004) g = .4 + Math.random() * .6; g *= .9992; d[i] = (Math.random() * 2 - 1) * (.35 + g); }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
  return true;
}
// phones only allow sound after a finished touch, so keep asking until it is granted
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (!ctx || ctx.state !== 'running') boot(); }, { capture: true, passive: true });
const src = (type, f0, f1, q, vol, dur, at = 0) => { if (!boot()) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02); };
const bell = (f, vol, dur, at = 0) => { if (!boot()) return; const t = ctx.currentTime + at; for (const [m, a, d] of [[1, 1, 1], [2.76, .38, .5], [5.4, .16, .25]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur * d); o.connect(g).connect(out); o.start(t); o.stop(t + dur * d + .02); } };
const thud = (f, vol, dur) => { if (!boot()) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02); };
export const sfx = {
  /** Foil crackle that follows the finger: louder and brighter the faster it tears. */
  tear(speed) {
    if (!boot()) return; const t = ctx.currentTime;
    if (!rip) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = .7; h.type = 'highpass'; h.frequency.value = 900; g.gain.value = 0; s.connect(f).connect(h).connect(g).connect(out); s.start(); rip = { f, g }; }
    const k = Math.min(1, speed * 16); rip.f.frequency.setTargetAtTime(2200 + 3800 * k, t, .02); rip.g.gain.cancelScheduledValues(t); rip.g.gain.setTargetAtTime(.12 + .5 * k, t, .008); rip.g.gain.setTargetAtTime(0, t + .06, .035);
  },
  open() { src('highpass', 1800, 5200, .5, .4, .28); src('bandpass', 380, 1500, .8, .5, .6, .1); [1568, 2093, 2637].forEach((f, i) => bell(f, .07, .9, .42 + i * .07)); },
  swipe() { src('bandpass', 2600, 700, .9, .34, .2); },
  flip() { src('highpass', 3000, 5200, .7, .16, .07, .12); thud(210, .13, .09); },
  foil() { [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => bell(f, .13, 1.7, .12 + i * .075)); for (let i = 0; i < 9; i++) bell(3200 + Math.random() * 2600, .03, .5, .5 + Math.random() * .8); },
  spread() { for (let i = 0; i < 6; i++) src('bandpass', 2400 + i * 160, 1000, 1, .2, .11, i * .065); },
  tap() { thud(420, .1, .05); }, stick() { thud(170, .26, .1); src('highpass', 2600, 3600, .7, .1, .05); },
  seal() { thud(92, .6, .24); src('lowpass', 900, 200, .7, .3, .22); [1319, 1760, 2637].forEach((f, i) => bell(f, .09, 1.3, .22 + i * .1)); },
  get muted() { return off; }, set muted(v) { off = v; try { localStorage.setItem('mute', v ? '1' : '0'); } catch { } if (v) ctx?.suspend(); else { boot(); setTimeout(() => sfx.tap(), 60); } }
};
