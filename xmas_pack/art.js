// Four sets of drawn frames, sample pictures and ornaments, the card face and the printed wrapper. All artwork is original.
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ZH = '"Chiron GoRound TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', HAND = 'Iansui,"Chiron GoRound TC","PingFang TC",sans-serif', EN = '"Darumadrop One",' + ZH;
export const INK = '#46281a';
export const WRAPS = { red: '#c93a2c', green: '#2f7a55', gold: '#d6962b', blue: '#2f6c8c', rose: '#dc7a7a' };
/* four drawing styles share one set of names; only the folder changes */
export const STYLES = { riso: '復古印刷' };
let style = 'riso';
export const getStyle = () => style;
export function setStyle(s) { style = Object.hasOwn(STYLES, s) ? s : 'riso'; document.body.dataset.style = style; }
export const pic = (f, s = style) => f;
// box: where the photo shows through, on a 300 x 420 card. x, y, w: the words under it.
export const FRAMES = {
  wreath: { zh: '松枝花圈', box: [57, 67, 186, 186], ink: INK, base: '#fbeed3', x: 30, y: 344, w: 240, gap: 25 },
  globe: { zh: '水晶球', box: [44, 44, 212, 212], ink: '#fdf3df', base: '#3f6480', x: 30, y: 346, w: 240, gap: 25 },
  gilt: { zh: '彩燈拱窗', box: [62, 48, 176, 256], ink: '#fdf3df', base: '#4f7f5b', x: 30, y: 358, w: 240, gap: 25 },
  knit: { zh: '花邊縫線', box: [50, 52, 200, 214], ink: INK, base: '#d1483a', x: 42, y: 334, w: 216, gap: 24 },
  letter: { zh: '聖誕郵票', box: [56, 58, 188, 214], ink: INK, base: '#e3bf8c', x: 30, y: 338, w: 240, gap: 25 },
  window: { zh: '窗邊小貓', box: [62, 56, 176, 208], ink: '#3a2015', base: '#7fa9b8', x: 30, y: 332, w: 240, gap: 25 }
};
export const ARTS = { forest: { zh: '森林小鹿' }, cabin: { zh: '雪夜小屋' }, cocoa: { zh: '熱可可' }, gifts: { zh: '禮物貓' }, bauble: { zh: '星星吊飾' }, tinytree: { zh: '聖誕樹' } };
/* who the pack is for: every picture has a wish for each */
export const MOODS = {
  friend: { zh: '朋友', head: '有一包聖誕，寄給你', sub: 'A little pack of Christmas, just for you',
    note: '聖誕快樂！\n謝謝你這一年都在。\n願你新的一年吃得好、睡得飽，想見的人都見得到。\nMerry Christmas, my friend.',
    send: '聖誕快樂！\n我包了一包祝福給你，手指滑過上緣就能撕開，裡面藏了一張閃卡。',
    words: { cabin: ['願你回家有燈', '再忙的日子，也有人等你。'], cocoa: ['願你三餐溫熱', '天冷記得吃飽，餓了就找我。'], tinytree: ['願你願望成真', '今年沒輪到的，明年先排你。'], bauble: ['願你一直發亮', '你不用很厲害，也已經很好。'], gifts: ['願你常有驚喜', '好事慢慢拆，一件一件來。'], forest: ['願你走得自在', '慢一點沒關係，我陪你。'] } },
  lover: { zh: '情人', head: '有一包喜歡，寄給你', sub: 'A little pack of love, just for you',
    note: '聖誕快樂，親愛的。\n今年最好的事，是身邊有你。\n明年的聖誕，也想跟你一起拆卡片。\nMerry Christmas, my love.',
    send: '聖誕快樂，親愛的。\n我包了一包喜歡給你，手指滑過上緣就能撕開，裡面藏了一張閃卡。',
    words: { cabin: ['願我們常回家', '有你在的地方，我都想早點到。'], cocoa: ['願你手心暖暖', '冷的時候，手放我口袋。'], tinytree: ['願年年一起過', '今年的願望是你，明年也是。'], bauble: ['願你天天被愛', '你一笑，我整天都好。'], gifts: ['願你每天開心', '最想送你的，是我的時間。'], forest: ['願我們慢慢走', '路很長，牽著就不急。'] } }
};
const FIRST = { forest: ['初雪的森林', '慢慢走，今天不趕路。'], cabin: ['有人留燈的家', '再晚回來，都有一盞燈等你。'], cocoa: ['熱可可時間', '把手暖起來，再聊今年的事。'], gifts: ['拆禮物的早晨', '最想收到的，是你也在。'], bauble: ['閃閃發亮的你', '這一年辛苦了，你一直很亮。'], tinytree: ['我們的聖誕樹', '願望不用大，有人一起許就好。'] };
const SETS = [FIRST, ...Object.values(MOODS).map(m => m.words)], NOTES = ['聖誕快樂！\n願你的冬天有熱可可、有好朋友，還有一張剛剛好抽到的閃卡。\nMerry Christmas, and a very lucky new year.', ...Object.values(MOODS).map(m => m.note)];
/** Swap in the wishes for this mood (and picture), but only where the words are still ours, never what someone typed. */
export function wish(c, mood, art = c.art) { const w = MOODS[mood].words[art]; for (const [i, k] of [[0, 'name'], [1, 'line']]) if (SETS.some(s => Object.values(s).some(v => v[i] === c[k]))) c[k] = w[i]; return c; }
export const wishNote = (n, mood) => NOTES.includes(n) ? MOODS[mood].note : n;
for (const [k, a] of Object.entries(ARTS)) Object.defineProperty(a, 'src', { get: () => pic(`p_${k}.webp`) });
for (const [k, f] of Object.entries(FRAMES)) Object.defineProperty(f, 'src', { get: () => pic(`f_${k}.webp`) });
export const STICKERS = { bow: '蝴蝶結', holly: '冬青', seal: '愛心印章', flake: '雪花', star: '星星', bell: '鈴鐺', cone: '薑餅人' };
export const stickerSrc = k => pic(`s_${k}.webp`);
const mctx = document.createElement('canvas').getContext('2d');
const seg = self.Intl?.Segmenter ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null;
export const chars = s => seg ? [...seg.segment(s)].map(x => x.segment) : Array.from(s);
const width = (s, size, wt, fam) => { mctx.font = `${wt} ${size}px ${fam}`; return mctx.measureText(s).width; };
/** Largest size at which the text fits on one line, cut with an ellipsis if even the smallest does not. */
export function fit(s, max, size, min, wt, fam) {
  while (size > min && width(s, size, wt, fam) > max) size--;
  if (width(s, size, wt, fam) > max) { const c = chars(s); while (c.length && width(c.join('') + '…', size, wt, fam) > max) c.pop(); s = c.join('') + '…'; }
  return [s, size];
}
export function wrap(s, max, size, wt, fam, lines) {
  const out = []; let cur = '';
  // break Latin words at spaces and CJK anywhere
  for (const tk of s.match(/[\u0021-\u024f]+|\s+|[^\u0000-\u024f]/gu) || []) for (const t of width(tk, size, wt, fam) > max ? chars(tk) : [tk]) {
    if (cur && !/^[，。！？、；：」）…~～!?.,]$/.test(t) && width(cur + t, size, wt, fam) > max) { out.push(cur.trim()); cur = t.trim(); } else cur += t;
  }
  if (cur.trim()) out.push(cur.trim());
  if (out.length > lines) { const rest = out.slice(lines - 1).join(' '); out.length = lines - 1; out.push(fit(rest, max, size, size, wt, fam)[0]); }
  return out;
}
let uid = 0;
/** Where a w x h photo sits in the frame's opening for zoom z and pan 0..1. */
export function place([bx, by, bw, bh], w, h, z, px, py) { const k = Math.max(bw / w, bh / h) * z, W = w * k, H = h * k; return [bx + (bw - W) * px, by + (bh - H) * py, W, H]; }
export function cardSVG(c, sel = -1) {
  const id = 'c' + (++uid), F = FRAMES[c.frame], [bx, by, bw, bh] = F.box;
  const [ix, iy, iw, ih] = c.photo ? place(F.box, c.w, c.h, c.pz, c.px, c.py) : place(F.box, 560, 600, 1, .5, .5);
  const [nm, ns] = fit(c.name, F.w, 27, 16, 900, ZH), ln = wrap(c.line, F.w, 16, 400, HAND, 2);
  return `<svg class="face" viewBox="0 0 300 420" role="img" aria-label="${esc(c.name || '卡片')}"><defs><clipPath id="${id}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath></defs>
<rect x="1.5" y="1.5" width="297" height="417" rx="15" fill="${F.base}"/><g clip-path="url(#${id})"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="#eadcc4"/><image class="ph" href="${c.photo || ARTS[c.art].src}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="none"/></g>
<image href="${F.src}" width="300" height="420" pointer-events="none"/>
<text x="${F.x}" y="${F.y}" font-family='${ZH}' font-weight="900" font-size="${ns}" fill="${F.ink}">${esc(nm)}</text>
${ln.map((t, k) => `<text x="${F.x}" y="${F.y + F.gap + 1 + k * 20}" font-family='${HAND}' font-size="16" fill="${F.ink}">${esc(t)}</text>`).join('')}
${c.stickers.map((s, k) => `<g class="stk" data-k="${k}" transform="translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.s})"><image href="${stickerSrc(s.k)}" x="-36" y="-36" width="72" height="72"/>${k === sel ? `<circle r="38" fill="none" stroke="#fff" stroke-width="${3.4 / s.s}"/><circle r="38" fill="none" stroke="${INK}" stroke-width="${1.6 / s.s}" stroke-dasharray="5 4"/>` : ''}<circle r="28" fill="transparent"/></g>`).join('')}</svg>`;
}
export const backHTML = () => `<img class="face" src="${pic('back.webp')}" alt="">`;

/* ---------- printed wrapper, 1040 x 1520. Returns the print and a gloss map (foil shiny, paper matt) ---------- */
export const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = src; });
export const TEAR = .128; // tear line, share of the height from the top
const rings = {};
export async function printPack(p) {
  const W = 1040, H = 1520, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cv = mk(), gm = mk(), g = cv.getContext('2d'), m = gm.getContext('2d'), base = WRAPS[p.wrap], gold = '#fff3da';
  const text = p.title + p.to + p.from + '張照片卡內含閃撕開給0123456789';
  await Promise.race([Promise.all([document.fonts.load('900 90px "Chiron GoRound TC"', text), document.fonts.load('40px "Darumadrop One"', 'Merry')]), new Promise(r => setTimeout(r, 3500))]).catch(() => { });
  const st = style; rings[st] ??= loadImg(pic('ring.webp', st)).catch(() => { rings[st] = null; return null; });
  const [ring, cover] = await Promise.all([rings[st], loadImg(p.cover.photo || ARTS[p.cover.art].src).catch(() => null)]);
  g.fillStyle = base; g.fillRect(0, 0, W, H); m.fillStyle = 'rgb(0,118,205)'; m.fillRect(0, 0, W, H);
  // blind-stamped snowflakes
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,243,218,.3)'; g.lineWidth = 4;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) { g.save(); g.translate(x * 120 + (y % 2) * 60 - 20, y * 100 + 20); for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -15); g.moveTo(-5, -14); g.lineTo(0, -9); g.lineTo(5, -14); g.stroke(); } g.restore(); }
  for (const y of [0, H - 92]) for (let x = 0; x < W; x += 20) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, 6, 92); g.fillStyle = 'rgba(20,0,0,.26)'; g.fillRect(x + 10, y, 7, 92); }
  g.fillStyle = g.strokeStyle = gold; g.font = `900 42px ${ZH}`; g.fillText('撕開', 70, 161); g.font = `44px ${EN}`; g.fillText('tear here', 170, 161);
  g.lineWidth = 6; for (let x = 400; x < 960; x += 48) { g.beginPath(); g.moveTo(x, 133); g.lineTo(x + 14, 146); g.lineTo(x, 159); g.stroke(); }
  const [t, ts] = fit(p.title, 890, 146, 60, 900, ZH); g.font = `900 ${ts}px ${ZH}`; g.fillText(t, 70, 352); m.fillStyle = 'rgb(0,170,60)'; m.font = g.font; m.fillText(t, 70, 352); g.font = `62px ${EN}`; g.fillText('Merry little pack', 76, 432); m.font = g.font; m.fillText('Merry little pack', 78, 430);
  const cx = 520, cy = 910, r = 352; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = '#d9cfbf'; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (cover) { const z = Math.max(2 * r / cover.width, 2 * r / cover.height), w = cover.width * z, h = cover.height * z; g.drawImage(cover, cx - w / 2, cy - h / 2, w, h); } g.restore(); m.fillStyle = 'rgb(0,225,0)'; m.beginPath(); m.arc(cx, cy, r, 0, 7); m.fill();
  if (ring) { g.drawImage(ring, 20, 430, 1000, 1000); const k = mk(), q = k.getContext('2d'); q.drawImage(ring, 20, 430, 1000, 1000); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgb(0,200,0)'; q.fillRect(0, 0, W, H); m.drawImage(k, 0, 0); }
  else { g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
  // gift tag, only as much as the sender filled in
  const rows = [['To', p.to], ['From', p.from]].filter(q => q[1]);
  if (rows.length) {
    const h = 40 + rows.length * 62, y = 1402 - h, tag = c => { c.beginPath(); c.moveTo(34, 0); c.lineTo(430, 0); c.lineTo(430, h); c.lineTo(34, h); c.lineTo(0, h - 34); c.lineTo(0, 34); c.closePath(); };
    g.save(); m.save(); for (const c of [g, m]) { c.translate(50, y); c.rotate(-.04); } g.shadowColor = 'rgba(20,0,0,.5)'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.fillStyle = '#f6eedd'; tag(g); g.fill(); g.shadowColor = 'transparent'; m.fillStyle = 'rgb(0,230,0)'; tag(m); m.fill();
    g.strokeStyle = '#b98a3a'; g.lineWidth = 2; g.strokeRect(46, 12, 372, h - 24); g.fillStyle = base; g.beginPath(); g.arc(24, h / 2, 9, 0, 7); g.fill();
    rows.forEach(([a, b], i) => { g.fillStyle = '#8f6a2c'; g.font = `36px ${EN}`; g.fillText(a, 62, 66 + i * 62); const [s, z] = fit(b, 254, 42, 20, 900, ZH); g.fillStyle = INK; g.font = `900 ${z}px ${ZH}`; g.fillText(s, 154, 67 + i * 62); }); g.restore(); m.restore();
  }
  for (const c of [g, m]) { c.fillStyle = c === g ? gold : 'rgb(0,170,60)'; c.textAlign = rows.length ? 'right' : 'left'; c.font = `900 34px ${ZH}`; c.fillText(`${p.cards.length} 張照片卡`, rows.length ? 966 : 78, 1356); c.fillText('內含 1 張閃卡', rows.length ? 966 : 78, 1402); }
  return { print: cv, gloss: gm, base };
}
