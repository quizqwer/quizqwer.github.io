// Pictures made on the phone itself: one card, the whole pack, and the small photos for a short link.
import { ARTS, FRAMES, STICKERS, MOODS, ZH, HAND, EN, INK, stickerSrc, fit, wrap, place, loadImg, pic } from './art.js';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blob = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
export async function cropPhoto(c, max, sizes, quals) {
  const im = await loadImg(c.photo), [bx, by, bw, bh] = FRAMES[c.frame].box, [x, y, w, h] = place(FRAMES[c.frame].box, c.w, c.h, c.pz, c.px, c.py); let best = null;
  for (const W of sizes) {
    const cv = canvas(W, Math.round(W * bh / bw)), g = cv.getContext('2d'), k = W / bw; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, (x - bx) * k, (y - by) * k, w * k, h * k);
    for (const q of quals) { let s = cv.toDataURL('image/webp', q), type = 'image/webp'; if (!s.startsWith('data:image/webp')) { s = cv.toDataURL('image/jpeg', q); type = 'image/jpeg'; } best = { type, data: s.slice(s.indexOf(',') + 1) }; if (best.data.length <= max * 4 / 3) return best; }
  }
  return best;
}
async function drawCard(g, c, x, y, w) {
  const k = w / 300, F = FRAMES[c.frame], [bx, by, bw, bh] = F.box, [ph, fr, ...st] = await Promise.all([loadImg(c.photo || ARTS[c.art].src), loadImg(F.src), ...c.stickers.map(s => loadImg(stickerSrc(s.k)))]);
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.roundRect(1.5, 1.5, 297, 417, 15); g.fillStyle = F.base; g.fill(); g.clip();
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.fillStyle = '#eadcc4'; g.fillRect(bx, by, bw, bh); g.drawImage(ph, ...(c.photo ? place(F.box, c.w, c.h, c.pz, c.px, c.py) : place(F.box, 560, 600, 1, .5, .5))); g.restore();
  g.drawImage(fr, 0, 0, 300, 420); g.fillStyle = F.ink; const [nm, ns] = fit(c.name, F.w, 27, 16, 900, ZH); g.font = `900 ${ns}px ${ZH}`; g.fillText(nm, F.x, F.y); g.font = `400 16px ${HAND}`; wrap(c.line, F.w, 16, 400, HAND, 2).forEach((t, i) => g.fillText(t, F.x, F.y + F.gap + 1 + i * 20));
  c.stickers.forEach((s, i) => { g.save(); g.translate(s.x, s.y); g.rotate(s.r * Math.PI / 180); g.scale(s.s, s.s); g.drawImage(st[i], -36, -36, 72, 72); g.restore(); }); g.restore();
}
const fonts = t => Promise.race([Promise.all([document.fonts.load('900 40px "Chiron GoRound TC"', t), document.fonts.load('16px Iansui', t), document.fonts.load('30px "Darumadrop One"', 'Merry')]), new Promise(r => setTimeout(r, 5000))]).catch(() => { });
export async function cardPicture(c) { await fonts(c.name + c.line); const cv = canvas(900, 1260); await drawCard(cv.getContext('2d'), c, 0, 0, 900); return blob(cv); }
/** All cards on one 1080 x 1920 page, the size of a story. */
export async function sheetPicture(p) {
  const M = MOODS[p.mood], head = p.to ? `給${p.to}` : M.head, foot = p.from ? `From ${p.from}` : 'Merry Christmas'; await fonts(head + foot + p.cards.map(c => c.name + c.line).join(''));
  const cv = canvas(1080, 1920), g = cv.getContext('2d'), bg = await loadImg(pic('bg.webp')), s = 1920 / bg.height; g.drawImage(bg, (1080 - bg.width * s) / 2, 0, bg.width * s, 1920);
  const n = p.cards.length, top = 210, H = 1590; let best = null; for (const cols of [1, 2, 3]) { const rows = Math.ceil(n / cols), w = Math.min((1080 - 120 - (cols - 1) * 32) / cols, ((H - (rows - 1) * 32) / rows) / 1.4); if (!best || w > best.w) best = { cols, rows, w }; }
  const { cols, rows, w } = best, h = w * 1.4, x0 = (1080 - cols * w - (cols - 1) * 32) / 2, y0 = top + (H - rows * h - (rows - 1) * 32) / 2;
  g.fillStyle = INK; const [t, z] = fit(head, 960, 76, 34, 900, ZH); g.font = `900 ${z}px ${ZH}`; g.fillText(t, x0, 150);
  for (const [i, c] of p.cards.entries()) { const x = x0 + (i % cols) * (w + 32), y = y0 + (i / cols | 0) * (h + 32); g.save(); g.shadowColor = 'rgba(40,20,10,.3)'; g.shadowBlur = 22; g.shadowOffsetY = 8; g.fillStyle = FRAMES[c.frame].base; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, w * .05); g.fill(); g.restore(); await drawCard(g, c, x, y, w); }
  g.fillStyle = INK; g.font = `40px ${EN}`; const [f, fz] = fit(foot, 960, 40, 24, 400, EN); g.font = `400 ${fz}px ${EN}`; g.fillText(f, x0, 1868); return blob(cv);
}
