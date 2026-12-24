import { ARTS, FRAMES, WRAPS, STICKERS, stickerSrc, cardSVG, backHTML, MOODS, wish, wishNote, STYLES, setStyle, getStyle, pic, printPack, esc, chars, loadImg, place } from './art.js';
import { makePack3D, makePackFlat } from './pack3d.js';
import { makeFoil } from './foil.js';
import { sfx } from './sound.js';
import { packLink, readLink } from './link.js';
import { sendPack, getPack, deletePack, reportPack, sent, shortURL, shortId, already } from './cloud.js';
import { cardPicture, sheetPicture } from './picture.js';
const DEFAULT = { v: 1, mood: 'friend', title: '聖誕小卡包', to: '', from: '', wrap: 'red', style: 'riso', cover: { art: 'tinytree' }, note: MOODS.friend.note, cards: [['cabin', 'globe'], ['cocoa', 'knit'], ['tinytree', 'wreath'], ['bauble', 'gilt'], ['gifts', 'letter'], ['forest', 'window']].map(([art, frame]) => ({ art, frame, stickers: [] })) };

const $ = s => document.querySelector(s), pick = o => { const k = Object.keys(o); return k[Math.random() * k.length | 0]; };
const reduced = matchMedia('(prefers-reduced-motion:reduce)'), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const MAX = { title: 10, to: 16, from: 16, note: 300, name: 12, line: 30, cards: 10, stickers: 12 };
const bi = (zh, en) => `${zh}<span lang="en">${en}</span>`;

/* ---------- data: anything that enters (page JSON, saved draft, pasted draft) goes through clean() ---------- */
const text = (v, n, multi) => { let s = typeof v === 'string' ? v : ''; s = (s.toWellFormed ? s.toWellFormed() : s).replace(multi ? /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ''); return chars(s.slice(0, n * 12)).slice(0, n).join(''); };
const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
const one = (v, o, d) => typeof v === 'string' && Object.hasOwn(o, v) ? v : d;
const OLD = { cat: ['cabin', '屋頂貓'], ginger: ['gifts', '薑餅隊長'], cocoa: ['cocoa', '熱可可時間'], snowman: ['forest', '胖胖雪人'], deer: ['bauble', '值班麋鹿'], tree: ['tinytree', '小小聖誕樹'] }; // pictures of the first version
const FK = Object.keys(FRAMES), AK = Object.keys(ARTS);
const photo = v => typeof v === 'string' && v.length < 3e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v) ? v : null;
function cleanCard(c, i = 0, mood = 'friend') {
  c = c && typeof c === 'object' ? c : {}; const was = c.color ? one(c.art, OLD, '') : ''; if (was) c = { ...c, art: OLD[was][0], ...(c.name === OLD[was][1] ? { name: undefined, line: undefined } : {}) };
  const art = one(c.art, ARTS, AK[i % 6]), ph = photo(c.photo), A = MOODS[mood].words[art];
  const o = { art, name: text(c.name ?? A[0], MAX.name), line: text(c.line ?? A[1], MAX.line), frame: one(c.frame, FRAMES, FK[i % 6]), stickers: (Array.isArray(c.stickers) ? c.stickers : []).filter(s => s && Object.hasOwn(STICKERS, s.k)).slice(0, MAX.stickers).map(s => ({ k: s.k, x: num(s.x, 10, 290, 240), y: num(s.y, 10, 410, 290), r: num(s.r, -180, 180, 0), s: num(s.s, .5, 2.4, 1) })) };
  if (ph) Object.assign(o, { photo: ph, w: num(c.w, 1, 9999, 1), h: num(c.h, 1, 9999, 1), pz: num(c.pz, 1, 4, 1), px: num(c.px, 0, 1, .5), py: num(c.py, 0, 1, .5) });
  return wish(o, mood);
}
function clean(p) {
  if (!p || typeof p !== 'object') throw new Error('bad pack'); const mood = one(p.mood, MOODS, 'friend');
  const cards = (Array.isArray(p.cards) ? p.cards : []).slice(0, MAX.cards).map((c, i) => cleanCard(c, i, mood)), cv = p.cover || {}, ph = photo(cv.photo);
  return { v: 1, mood, title: text(p.title, MAX.title) || DEFAULT.title, to: text(p.to, MAX.to), from: text(p.from, MAX.from), note: wishNote(text(p.note, MAX.note, true), mood), wrap: one(p.wrap, WRAPS, 'red'), style: one(p.style, STYLES, 'riso'), pin: p.pin === true, cover: ph ? { art: one(cv.art, ARTS, 'tinytree'), photo: ph } : { art: one(cv.art, ARTS, 'tinytree') }, cards: cards.length ? cards : [cleanCard({}, 0, mood)] };
}
const clone = p => ({ ...p, cover: { ...p.cover }, cards: p.cards.map(c => ({ ...c, stickers: c.stickers.map(s => ({ ...s })) })) });
let badLink = false; const load = () => { badLink = false; const h = location.hash; if (h.length > 3 && !h.startsWith('#s=')) try { return clean(readLink(h)); } catch { badLink = true; } return clean(DEFAULT); }; let sealed = load(), remote = '';

/* drafts live in this browser only */
const store = (() => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('xmas-pack', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
  const run = async (mode, f) => { try { const db = await open(); return await new Promise((ok, no) => { const tx = db.transaction('kv', mode), q = f(tx.objectStore('kv')); tx.oncomplete = () => { ok(q.result); db.close(); }; tx.onerror = tx.onabort = () => { no(tx.error); db.close(); }; }); } catch { return undefined; } };
  return { get: () => run('readonly', s => s.get('draft')), set: v => run('readwrite', s => s.put(v, 'draft')), del: () => run('readwrite', s => s.delete('draft')) };
})();
const sess = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { } } };

let tm = 0; function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(tm); tm = setTimeout(() => t.className = '', 4200); }
const view = v => { document.body.dataset.view = v; $('#finish').hidden = v !== 'finish'; $('#maker').hidden = v !== 'maker'; scrollTo(0, 0); };
const say = (h, s, t) => { $('#head').textContent = h; $('#sub').textContent = s; $('#tip').textContent = t; };
const buttons = (host, list) => { host.replaceChildren(...list.map(([zh, en, cls, fn, id]) => { const b = document.createElement('button'); b.className = 'b ' + cls; b.type = 'button'; if (id) b.id = id; b.innerHTML = bi(zh, en); b.onclick = fn; return b; })); };

/* ---------- the packet ---------- */
const slot = $('#slot'), deckEl = $('#deck'), flat = makePackFlat($('#flat')), foil = makeFoil();
let box = flat, pack = sealed, trying = false, run = 0, tear = 0, dir = 0, ripping = false, printed = null;
const slotRect = () => { const r = slot.getBoundingClientRect(); return { left: r.left, top: r.top, width: Math.min(r.width, 640), height: Math.min(r.height, 740), ...(r.width > 640 ? { left: r.left + (r.width - 640) / 2 } : {}), ...(r.height > 740 ? { top: r.top + (r.height - 740) / 2 } : {}) }; };
async function sealedView(p, isTry = false) {
  const me = ++run; if (p !== pack || isTry) setStyle(p.style); pack = p; trying = isTry; tear = 0; dir = 0; ripping = false; foil.stop(); deckEl.className = ''; deckEl.replaceChildren(); view('sealed');
  const M = MOODS[p.mood]; say(p.to ? `${p.to}，${M.head.replace('，', '')}` : M.head, p.from ? M.sub.replace(', just for you', ` from ${p.from}`) : M.sub, '從包裝上緣滑過去，把它撕開。每次撕開，都會隨機藏一張閃卡。');
  buttons($('#do'), [['幫我撕開', 'Rip it', 'go', autoRip, 'rip'], isTry ? ['回去編輯', 'Back to editing', '', () => openMaker(true), 'back'] : ['我也要做一包', 'Make yours', '', () => openMaker(), 'make']]);
  printed = await printPack(p).catch(() => null); if (me !== run || !printed) return;
  await box.wrap(printed); if (me !== run || document.body.dataset.view !== 'sealed') return; box.show(slotRect);
}
function setTear(v, d) { if (v > tear) sfx.tear(v - tear); tear = clamp(v, 0, 1); box.tear(tear, d || 1); }
async function finishRip() {
  if (ripping === 'open') return; ripping = 'open'; const me = run;
  while (tear < 1) { if (reduced.matches) setTear(1, dir); else { setTear(tear + .06, dir); await new Promise(requestAnimationFrame); } if (me !== run) return; }
  $('#do').replaceChildren(); buildDeck(); const used = box; sfx.open();
  await used.open(deckEl.getBoundingClientRect()); if (me !== run) return;
  deckEl.className = 'on'; document.body.dataset.view = 'cards'; requestAnimationFrame(() => used.hide()); showCard(0);
}
async function autoRip() {
  if (ripping) return; ripping = true; dir = dir || 1; const me = run;
  while (tear < .92 && !reduced.matches) { setTear(tear + .022, dir); await new Promise(requestAnimationFrame); if (me !== run) return; }
  finishRip();
}
let drag = null;
slot.addEventListener('pointerdown', e => {
  if (e.button || drag || document.body.dataset.view !== 'sealed' || ripping) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, p: tear, t: e.timeStamp }; try { slot.setPointerCapture(e.pointerId); } catch { }
});
slot.addEventListener('pointermove', e => {
  const r = slotRect(), nx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), ny = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
  if (document.body.dataset.view === 'sealed' && !drag) box.look(nx, ny);
  if (!drag || e.pointerId !== drag.id || ripping) return;
  const dx = e.clientX - drag.x, w = Math.min(r.width * .94, r.height * .94 * .684); if (!dir) { if (Math.abs(dx) < 6) return; dir = dx > 0 ? 1 : -1; }
  const v = drag.p + dx * dir / (w * .86); if (v > tear) setTear(v, dir); if (tear >= .96) { drag = null; finishRip(); }
});
const drop = e => { if (!drag || e.pointerId !== drag.id) return; const v = tear - drag.p, dt = e.timeStamp - drag.t; drag = null; if (ripping) return; if (tear > .55 || (v > .22 && dt < 320)) finishRip(); else if (tear > 0) $('#tip').textContent = '開了一角，再滑一次就好。'; else if (dt < 400) $('#tip').textContent = '不是用點的，手指從左滑到右試試看。'; };
slot.addEventListener('pointerup', drop); slot.addEventListener('pointercancel', drop);

/* ---------- the cards ---------- */
let order = [], shiny = 0, cur = 0, els = [], busy = 0;
function buildDeck() {
  const n = pack.cards.length; shiny = Math.random() * n | 0; order = pack.cards.map((_, i) => i).filter(i => i !== shiny); order.push(shiny); cur = 0;
  els = order.map((k, i) => { const d = document.createElement('div'); d.className = 'tc down'; d.innerHTML = `<div class="in"><div class="sd">${cardSVG(pack.cards[k])}</div><div class="sd bk">${backHTML()}</div></div>`; d.style.zIndex = n - i; if (k === shiny) { const f = d.querySelector('.sd'); f.append(foil.el); f.insertAdjacentHTML('beforeend', `<span class="flag">閃卡 <span lang="en">Foil</span></span>`); } return d; });
  deckEl.replaceChildren(...els); poseDeck();
}
function poseDeck() { els.forEach((d, i) => { const k = i - cur; d.style.transform = k < 0 ? `translate(${d.dataset.to || -140}%,-6%) rotate(${(d.dataset.to || -140) / 9}deg)` : `translate(${Math.min(k, 3) * 1.1}%,${Math.min(k, 3) * 1.1}%)`; d.style.opacity = k < 0 ? 0 : 1; d.style.visibility = k > 3 ? 'hidden' : ''; d.style.pointerEvents = k ? 'none' : ''; d.toggleAttribute('inert', !!k); }); }
function showCard(i) {
  cur = i; poseDeck(); const n = order.length, k = order[i], c = pack.cards[k], hit = k === shiny;
  els.forEach((d, j) => d.classList.toggle('down', j > i));
  if (hit) { foil.start(); sfx.foil(); } else { foil.stop(); sfx.flip(); }
  say(hit ? '閃卡！是這張' : `第 ${i + 1} 張`, hit ? 'You pulled the foil' : `Card ${i + 1} of ${n}`, hit ? `「${c.name || '這張卡'}」今天特別亮。轉動看看，光會跟著走。` : i ? '滑走看下一張，閃卡還藏在裡面。' : '把卡片滑開，看下一張。');
  buttons($('#do'), [['上一張', 'Back', '', () => go(-1), 'prev'], i < n - 1 ? ['下一張', 'Next', 'go', () => go(1), 'next'] : ['攤開全部', 'See them all', 'go', () => go(1), 'next']]); $('#prev').disabled = !i;
}
function go(d, to = -140) {
  if (document.body.dataset.view !== 'cards' || performance.now() < busy) return; const j = cur + d; if (j < 0) return; busy = performance.now() + (reduced.matches ? 0 : 160);
  if (d > 0) els[cur].dataset.to = to; sfx.swipe(); if (j >= order.length) return finish(); const had = $('#do').contains(document.activeElement) ? document.activeElement.id : ''; showCard(j); if (had) ($('#' + had)?.disabled ? $('#next') : $('#' + had))?.focus();
}
let cd = null;
deckEl.addEventListener('pointerdown', e => { if (e.button || cd || document.body.dataset.view !== 'cards') return; cd = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, el: els[cur] }; cd.el.classList.add('drag'); try { deckEl.setPointerCapture(e.pointerId); } catch { } });
deckEl.addEventListener('pointermove', e => {
  if (document.body.dataset.view !== 'cards') return; const r = deckEl.getBoundingClientRect(), nx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), ny = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); foil.tilt(nx, -ny);
  if (cd && e.pointerId === cd.id) { const dx = e.clientX - cd.x, dy = e.clientY - cd.y; cd.el.style.transform = `translate(${dx}px,${dy * .35}px) rotate(${dx / 22}deg) rotateY(${clamp(dx / 14, -14, 14)}deg)`; }
  else if (e.pointerType === 'mouse' && !reduced.matches) els[cur].style.transform = `rotateY(${nx * 11}deg) rotateX(${-ny * 9}deg)`;
});
const cdrop = e => { if (!cd || e.pointerId !== cd.id) return; const dx = e.clientX - cd.x, v = dx / Math.max(1, e.timeStamp - cd.t); cd.el.classList.remove('drag'); cd = null; const w = deckEl.clientWidth; if (e.type === 'pointerup' && (Math.abs(dx) > w * .28 || (Math.abs(v) > .55 && Math.abs(dx) > 24))) { busy = 0; go(1, dx > 0 ? 140 : -140); } else poseDeck(); };
deckEl.addEventListener('pointerup', cdrop); deckEl.addEventListener('pointercancel', cdrop); deckEl.addEventListener('pointerleave', () => { if (!cd && els.length && document.body.dataset.view === 'cards') poseDeck(); });
addEventListener('keydown', e => { if (document.body.dataset.view !== 'cards' || e.altKey || e.ctrlKey || e.metaKey || $('#dlg').open) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });

function finish() {
  const f = $('#finish'); view('finish'); sfx.spread();
  f.innerHTML = `<div><div class="letter"><h2>${pack.to ? '給' + esc(pack.to) : '給打開的你'}</h2><p></p>${pack.from ? `<p class="who"><span lang="en">From</span>${esc(pack.from)}</p>` : ''}</div><div class="acts"></div></div><div class="spread">${pack.cards.map((c, i) => `<button type="button" data-i="${i}" aria-label="放大 ${esc(c.name || '第 ' + (i + 1) + ' 張')}">${cardSVG(c)}${i === shiny ? '<span class="flag">閃卡</span>' : ''}</button>`).join('')}</div>`;
  f.querySelector('.letter p').textContent = pack.note || '聖誕快樂！';
  buttons(f.querySelector('.acts'), [['再撕一包', 'Rip again', 'go', () => sealedView(pack, trying), 'again'], trying ? ['回去編輯', 'Back to editing', '', () => openMaker(true), 'back'] : ['我也要做一包', 'Make yours', '', () => openMaker(), 'make'], ...(trying ? [] : [['分享', 'Share', '', () => share(pack), 'share2']])]);
  if (remote && !trying && pack === sealed) { const b = document.createElement('button'); b.type = 'button'; b.id = 'report'; b.className = 'quiet'; b.textContent = '檢舉這包'; b.onclick = report; f.querySelector('.acts').after(b); }
  f.querySelector(`[data-i="${shiny}"]`).insertBefore(foil.el, f.querySelector(`[data-i="${shiny}"] .flag`)); foil.start();
  f.querySelector('.spread').onclick = e => { const b = e.target.closest('button'); if (b) zoom(+b.dataset.i); };
  f.querySelector('.acts .go').focus({ preventScroll: true });
}
function zoom(i) {
  const d = $('#dlg'), hit = i === shiny; d.innerHTML = `<div class="big">${cardSVG(pack.cards[i])}</div><div class="row"></div>`;
  if (hit) { d.querySelector('.big').append(foil.el); d.querySelector('.big').onpointermove = e => { const r = e.currentTarget.getBoundingClientRect(); foil.tilt((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); }; foil.start(); }
  buttons(d.querySelector('.row'), [['關閉', 'Close', '', () => d.close(), 'shut']]);
  d.onclose = () => { d.onclose = null; if (hit) { const b = $(`#finish [data-i="${i}"]`); if (b) { b.insertBefore(foil.el, b.querySelector('.flag')); foil.start(); } } d.replaceChildren(); }; d.showModal();
}
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) $('#dlg').close(); });

/* ---------- the maker ---------- */
let looked = false, D = null, tab = 'pack', sel = -1, past = [], lastKey = '', saveT = 0, sealing = false;
const mk = $('#maker');
async function openMaker(keep) {
  run++; ripping = false; box.hide(); foil.stop();
  if (!keep || !D) { const me = run; document.body.dataset.view = 'wait'; let d = await store.get().catch(() => null); if (me !== run) return; try { D = d ? clean(d) : clean({ ...DEFAULT, mood: sealed.mood }); } catch { D = clean(DEFAULT); } past = []; tab = 'pack'; sel = -1; if (!d || looked || !D.pin) D.style = getStyle(); looked = false; if (d) setTimeout(() => toast('接著上次的草稿繼續。'), 50); }
  sess.set('view', 'maker'); view('maker');
  mk.innerHTML = `<div class="top"><h1>做一包送朋友</h1><button class="b" id="undo" type="button">${bi('復原', 'Undo')}</button><button class="b" id="leave" type="button">${bi('離開', 'Close')}</button></div><div class="view"></div><div class="form"></div><div class="bar"><p>編輯時照片只留在你的手機，做成網址才會上傳。</p><button class="b" id="try" type="button">${bi('試撕', 'Try it')}</button><button class="b go" id="seal" type="button">${bi('送給朋友', 'Send')}</button></div>`;
  $('#undo').onclick = undo; $('#leave').onclick = () => { flush(); sess.set('view', null); sealedView(sealed); }; $('#try').onclick = () => { flush(); sealedView(clean(D), true); }; $('#seal').onclick = seal; draw();
}
const flush = () => { clearTimeout(saveT); saveT = 0; if (D) store.set(D); };
function keep(key) { // one undo step per field or gesture
  if (key && key === lastKey) return; lastKey = key || ''; past.push({ D: clone(D), tab }); if (past.length > 60) past.shift(); $('#undo').disabled = false;
}
const changed = () => { clearTimeout(saveT); saveT = setTimeout(flush, 500); };
function undo() { const p = past.pop(); if (!p) return; D = p.D; tab = p.tab === 'pack' || p.tab < D.cards.length ? p.tab : 'pack'; sel = -1; lastKey = ''; changed(); draw(); }
const opts = (label, key, val, items) => `<fieldset class="pick"><legend>${label}</legend><div class="opts">${items.map(([v, html, cls, name]) => `<button type="button" class="${cls || ''}" data-set="${key}" data-v="${v}" aria-pressed="${v === val}"${name ? ` aria-label="${name}" title="${name}"` : ''}${cls === 'sw' ? ` style="background:${html}"` : ''}>${cls === 'sw' ? '' : html}</button>`).join('')}</div></fieldset>`;
const NAMES = { red: '紅', green: '綠', mustard: '芥末黃', gold: '金', blue: '藍', rose: '玫瑰' };
const sentHTML = () => { const l = sent(); return l.length ? `<h2>送出去的網址</h2><p class="tiny">刪掉後，朋友就打不開了。</p><ul class="sent">${l.map(x => `<li><span>${x.to ? '給 ' + esc(text(x.to, 16)) : '沒寫名字'}<small>${new Date(x.t + 30 * 864e5).toLocaleDateString('zh-TW', { month: 'numeric', day: 'numeric' })} 自動刪除</small></span><button type="button" data-kill="${x.id}">刪除</button></li>`).join('')}</ul>` : ''; };
const sw = o => Object.entries(o).map(([k, c]) => [k, c, 'sw', NAMES[k]]);
const field = (id, zh, en, max, area) => { const v = tab === 'pack' ? D[id] : D.cards[tab][id]; return `<label class="f"><span>${zh} ${en ? `<small lang="en">${en}</small>` : ''}<small class="cnt">${chars(v).length}/${max}</small></span>${area ? `<textarea id="f-${id}" data-f="${id}">${esc(v)}</textarea>` : `<input type="text" id="f-${id}" data-f="${id}" value="${esc(v)}" autocomplete="off">`}</label>`; };
const artOpts = (key, val) => opts('或先用這些圖', key, val, Object.entries(ARTS).map(([k, a]) => [k, `<img src="${a.src}" alt="">`, 'art', a.zh]));
const upBtn = (id, has) => `<div class="tools"><label class="b go up">${bi(has ? '換一張照片' : '放照片', 'Photo')}<input type="file" id="${id}" accept="image/*"${id === 'ph' ? ' multiple' : ''}></label>${has ? '<button type="button" data-do="nophoto">拿掉照片</button>' : ''}</div>`;
function draw() {
  setStyle(D.style);
  if (tab !== 'pack') tab = clamp(tab, 0, D.cards.length - 1);
  const n = D.cards.length, c = D.cards[tab], sc = mk.querySelector('.tabs')?.scrollLeft || 0, form = mk.querySelector('.form');
  const tabs = `<nav class="tabs" aria-label="選擇要編輯的卡片"><button type="button" class="w" data-tab="pack" aria-current="${tab === 'pack'}">包裝</button>${D.cards.map((x, i) => `<button type="button" data-tab="${i}" aria-current="${tab === i}" aria-label="第 ${i + 1} 張 ${esc(x.name)}">${cardSVG(x)}</button>`).join('')}<button type="button" class="w" data-do="add"${n >= MAX.cards ? ' disabled' : ''}>＋ 加卡片</button></nav>`;
  form.innerHTML = tabs + (tab === 'pack' ? `${opts('送給誰', 'mood', D.mood, Object.entries(MOODS).map(([k, m]) => [k, m.zh, 'mood']))}<p class="tiny">範例卡和信會換成對應的祝福，你自己寫過的字不會動。</p><h2>寫給誰，誰寄的</h2><div class="two">${field('to', '給', 'To', MAX.to)}${field('from', '署名', 'From', MAX.from)}</div>${field('note', '祝福語', 'Message', MAX.note, 1)}<h2>包裝紙</h2>${field('title', '包裝名稱', 'Title', MAX.title)}${opts('包裝顏色', 'wrap', D.wrap, sw(WRAPS))}${artOpts('cover', D.cover.photo ? '' : D.cover.art)}<h2>一次放好幾張</h2><p style="margin-bottom:10px">選好幾張照片，會從第一張卡開始依序放進相框。</p><div class="tools"><label class="b go up">選照片<input type="file" id="many" accept="image/*" multiple></label></div>
<h2>重新開始</h2><div class="tools"><button type="button" data-do="reset">換回範例</button></div>${sentHTML()}`
    : `${opts('相框', 'frame', c.frame, FK.map(k => [k, `<img src="${FRAMES[k].src}" alt="">`, 'fr', FRAMES[k].zh]))}<h2>照片</h2>${upBtn('ph', !!c.photo)}<p class="tiny">照片會自動縮小。做成網址時才會上傳，30 天後自動刪除。</p>${c.photo ? `<label class="f"><span>縮放 <small>拖曳預覽裡的照片可以移動位置</small></span><input type="range" id="pz" min="1" max="4" step=".01" value="${c.pz}"></label>` : artOpts('art', c.art)}<h2>文字</h2>${field('name', '主題', 'Theme', MAX.name)}${field('line', '一句話', 'One line', MAX.line)}${opts('小裝飾，點一下就放上去', 'stk', '', Object.entries(STICKERS).map(([k, t]) => [k, `<img src="${stickerSrc(k)}" alt="">`, 'st', t]))}
<h2>這張卡</h2><div class="tools"><button type="button" data-do="pic">存成圖片</button><button type="button" data-do="left"${tab ? '' : ' disabled'}>往前移</button><button type="button" data-do="right"${tab < n - 1 ? '' : ' disabled'}>往後移</button><button type="button" data-do="drop"${n > 1 ? '' : ' disabled'}>刪除這張</button></div>`);
  mk.querySelector('.tabs').scrollLeft = sc; const at = mk.querySelector('.tabs [aria-current=true]'), tb = mk.querySelector('.tabs'); if (at.offsetLeft < tb.scrollLeft || at.offsetLeft + at.offsetWidth > tb.scrollLeft + tb.clientWidth) tb.scrollLeft = at.offsetLeft - 60;
  $('#undo').disabled = !past.length; preview();
}
let pv = 0, thumbT = 0;
async function preview() {
  const v = mk.querySelector('.view');
  if (tab === 'pack') { const me = ++pv, k = await printPack(D).catch(() => null); if (me !== pv || !k || tab !== 'pack') return; k.print.setAttribute('role', 'img'); k.print.setAttribute('aria-label', '包裝預覽'); v.replaceChildren(k.print); return; }
  pv++; const c = D.cards[tab]; v.innerHTML = `<div class="hold${c.photo ? ' pan' : ''}">${cardSVG(c, sel)}${c.photo ? '' : `<button type="button" class="hole" data-do="photo" style="left:${(FRAMES[c.frame].box[0] + FRAMES[c.frame].box[2] / 2) / 3}%;top:${(FRAMES[c.frame].box[1] + FRAMES[c.frame].box[3] / 2) / 4.2}%">放照片</button>`}</div>${c.stickers[sel] ? `<div class="tools" style="margin:0"><button type="button" data-do="small" aria-label="裝飾縮小">小</button><button type="button" data-do="large" aria-label="裝飾放大">大</button><button type="button" data-do="turn" aria-label="裝飾旋轉">轉</button><button type="button" data-do="peel">拿掉</button></div>` : `<p>${c.stickers.length ? '裝飾可以拖，點一下能縮放、旋轉或拿掉。' : c.photo ? '拖曳照片調整位置。' : ''}</p>`}`;
}
const thumb = () => { clearTimeout(thumbT); thumbT = setTimeout(() => { if (tab === 'pack' || !D) return; const b = mk.querySelector(`.tabs [data-tab="${tab}"]`); if (b) b.innerHTML = cardSVG(D.cards[tab]); }, 200); };
mk.addEventListener('input', e => {
  const el = e.target; if (el.id === 'pz') { keep('pz' + tab); D.cards[tab].pz = num(+el.value, 1, 4, 1); changed(); preview(); thumb(); return; }
  const f = el.dataset.f; if (!f) return; const o = tab === 'pack' ? D : D.cards[tab]; keep(f + tab);
  if (!e.isComposing) { const v = text(el.value, MAX[f], f === 'note'); if (v !== el.value) { const p = el.selectionStart; el.value = v; try { el.setSelectionRange(p, p); } catch { } } }
  o[f] = text(el.value, MAX[f], f === 'note'); el.closest('.f').querySelector('.cnt').textContent = `${chars(o[f]).length}/${MAX[f]}`; changed(); if (f !== 'note') { preview(); thumb(); }
});
mk.addEventListener('compositionend', e => { if (e.target.dataset.f) e.target.dispatchEvent(new InputEvent('input', { bubbles: true })); });
mk.addEventListener('focusout', () => { lastKey = ''; });
mk.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const { tab: t, set, v, do: act, kill } = b.dataset, c = D.cards[tab];
  if (kill) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '確定刪除？'; return; } b.disabled = true; deletePack(kill).then(() => { toast('刪掉了，那個網址打不開了。'); if (tab === 'pack') draw(); }, () => { b.disabled = false; toast('沒有刪成功，請檢查網路再試一次。'); }); return; }
  if (t) { tab = t === 'pack' ? t : +t; sel = -1; lastKey = ''; draw(); return; }
  if (set) {
    if (set === 'stk') { if (c.stickers.length >= MAX.stickers) return toast(`一張卡最多放 ${MAX.stickers} 個裝飾。`); keep(); const n = c.stickers.length; c.stickers.push({ k: v, x: 82 + (n * 47) % 150, y: 268 - (n * 31) % 90, r: (n * 13) % 30 - 12, s: 1.1 }); sel = n; sfx.stick(); changed(); preview(); thumb(); return; }
    keep(); if (set === 'wrap') D.wrap = v; else if (set === 'mood') { D.mood = v; D.cards.forEach(x => wish(x, v)); D.note = wishNote(D.note, v); } else if (set === 'style') { D.style = v; D.pin = true; } else if (set === 'cover') D.cover = { art: v }; else if (set === 'art') { wish(c, D.mood, v); c.art = v; } else c[set] = v; changed(); draw(); mk.querySelector(`[data-set="${set}"][data-v="${v}"]`)?.focus({ preventScroll: true }); return;
  }
  const S = c?.stickers?.[sel];
  const A = {
    add() { keep(); const i = D.cards.length; D.cards.push(cleanCard({}, i, D.mood)); tab = i; sel = -1; },
    photo() { $('#ph').click(); },
    drop() { keep(); D.cards.splice(tab, 1); tab = Math.min(tab, D.cards.length - 1); sel = -1; toast('刪掉了，按「復原」可以救回來。'); },
    left() { keep(); D.cards.splice(tab - 1, 0, D.cards.splice(tab, 1)[0]); tab--; }, right() { keep(); D.cards.splice(tab + 1, 0, D.cards.splice(tab, 1)[0]); tab++; },
    nophoto() { keep(); if (tab === 'pack') D.cover = { art: D.cover.art }; else for (const k of ['photo', 'w', 'h', 'pz', 'px', 'py']) delete c[k]; },
    reset() { keep(); D = clean({ ...DEFAULT, mood: D.mood }); toast('換回示範卡包了，按「復原」可以救回來。'); },
    pic() { }, small() { keep('ss' + sel); S.s = clamp(S.s / 1.15, .5, 2.4); }, large() { keep('ss' + sel); S.s = clamp(S.s * 1.15, .5, 2.4); }, turn() { keep('sr' + sel); S.r = (S.r + 15 + 180) % 360 - 180; }, peel() { keep(); c.stickers.splice(sel, 1); sel = -1; }
  };
  if (!Object.hasOwn(A, act || '')) return; if (act === 'pic') { savePic(() => cardPicture(c), 'christmas-card'); return; } if (act === 'photo') { A[act](); return; } A[act](); changed();
  if (['small', 'large', 'turn', 'peel'].includes(act)) { preview().then(() => mk.querySelector(`[data-do="${act}"]`)?.focus({ preventScroll: true })); thumb(); } else draw();
});
mk.addEventListener('change', e => { const t = e.target; if (t.type === 'file') { const l = [...t.files]; t.value = ''; addPhotos(l, t.id === 'cv', t.id === 'many'); } });
mk.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
mk.addEventListener('drop', e => { if (e.dataTransfer.files.length) { e.preventDefault(); addPhotos([...e.dataTransfer.files], tab === 'pack'); } });
async function readPhoto(file) {
  if (file.size > 40e6) throw new Error('big'); const url = URL.createObjectURL(file);
  try { const im = await loadImg(url), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k)); if (!im.naturalWidth) throw new Error('empty'); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); const photo = c.toDataURL('image/jpeg', .82); if (photo.length < 100) throw new Error('empty'); return { photo, w, h }; } finally { URL.revokeObjectURL(url); }
}
let reading = false;
async function addPhotos(files, cover, many) {
  if (!files.length || reading) return; reading = true; const at0 = many ? 0 : tab, target = D; let bad = 0, over = 0, i = at0, first = true; if (files.length > 1) toast('照片處理中…');
  for (const f of files) {
    let p; try { p = await readPhoto(f); } catch { bad++; continue; }
    if (D !== target) break; // undone or replaced meanwhile
    if (first) { keep(); first = false; if (many) { tab = 0; sel = -1; } }
    if (cover) { D.cover = { art: D.cover.art, photo: p.photo }; break; }
    if (i >= MAX.cards) { over++; continue; } if (i >= D.cards.length) D.cards.push(cleanCard({}, i, D.mood));
    const c = D.cards[i]; Object.assign(c, p, { pz: 1, px: .5, py: .5 }); i++;
  }
  reading = false; if (bad) toast(`有 ${bad} 個檔案讀不出來，請用 JPG 或 PNG 照片。`); else if (over) toast(`一包最多 ${MAX.cards} 張，多的 ${over} 張沒放進來。`); else if (files.length > 1) toast('照片放好了。'); if (!first) { changed(); if (document.body.dataset.view === 'maker') draw(); }
}
/* drag stickers and photos on the preview */
const inBox = (c, x, y) => { const [a, b, w, h] = FRAMES[c.frame].box; return x > a && x < a + w && y > b && y < b + h; };
let md = null; const toCard = e => { const r = mk.querySelector('.view .face').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 300, (e.clientY - r.top) / r.height * 420]; };
mk.addEventListener('pointerdown', e => {
  if (e.button || md || tab === 'pack' || !e.target.closest('.view .face')) return; const g = e.target.closest('.stk'), c = D.cards[tab], [x, y] = toCard(e); e.preventDefault();
  if (g) { sel = +g.dataset.k; const s = c.stickers[sel]; md = { id: e.pointerId, s, ox: s.x - x, oy: s.y - y, x, y }; } else { const was = sel; sel = -1; if (c.photo && inBox(c, x, y)) md = { id: e.pointerId, c, x, y, px: c.px, py: c.py }; if (was < 0) return; } preview();
});
addEventListener('pointermove', e => {
  if (!md || e.pointerId !== md.id || !mk.querySelector('.view .face')) return; const [x, y] = toCard(e); if (!md.moved && Math.hypot(x - md.x, y - md.y) < 3) return; if (!md.moved) { md.moved = 1; keep(); }
  if (md.s) { md.s.x = clamp(x + md.ox, 10, 290); md.s.y = clamp(y + md.oy, 10, 410); } else { const B = FRAMES[md.c.frame].box, [, , w, h] = place(B, md.c.w, md.c.h, md.c.pz, 0, 0); if (w - B[2] > .5) md.c.px = clamp(md.px - (x - md.x) / (w - B[2]), 0, 1); if (h - B[3] > .5) md.c.py = clamp(md.py - (y - md.y) / (h - B[3]), 0, 1); } preview();
});
const mdrop = e => { if (md && e.pointerId === md.id) { if (md.moved) { changed(); thumb(); } md = null; } }; addEventListener('pointerup', mdrop); addEventListener('pointercancel', mdrop);
mk.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); undo(); } });

/* ---------- giving it away: words ride in the address, photos go through cloud.js for 30 days ---------- */
async function savePic(make, name) {
  toast('圖片製作中…'); let f; try { f = new File([await make()], name + '.png', { type: 'image/png' }); } catch { return toast('圖片沒有做成功，請再試一次。'); }
  const link = () => { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); toast('圖片存好了。'); };
  if (!matchMedia('(pointer:coarse)').matches || !navigator.canShare?.({ files: [f] })) return link();
  const d = $('#dlg'); document.body.append($('#toast')); if (d.open) d.close(); const u = URL.createObjectURL(f); // a fresh tap: phones only open the share sheet right after one
  d.innerHTML = `<div class="note"><img class="shot" src="${u}" alt="做好的圖片"><p class="tiny" style="margin:10px 0">長按圖片，或按下面的按鈕就能存。</p><div class="row"></div></div>`;
  buttons(d.querySelector('.row'), [['儲存或傳送', '', 'go', () => navigator.share({ files: [f] }).catch(e => { if (e?.name !== 'AbortError') link(); }), 'psave'], ['關閉', '', '', () => d.close(), 'shut']]);
  d.onclose = () => { d.onclose = null; URL.revokeObjectURL(u); d.replaceChildren(); }; $('#toast').className = ''; d.showModal();
}
async function seal() { if (sealing) return; sealing = true; flush(); try { await share(clean(D)); } finally { sealing = false; } }
const note = (h, body) => { const d = $('#dlg'); document.body.append($('#toast')); d.onclose = null; d.innerHTML = `<div class="note"><h2>${h}</h2>${body}<div class="row"></div></div>`; return d; };
const openNote = d => { const was = d.open; if (!was) d.showModal(); d.append($('#toast')); d.querySelector('.go')?.focus({ preventScroll: true }); if (!was) d.addEventListener('close', () => document.body.append($('#toast')), { once: true }); };
async function share(p) {
  if (!p?.cards) p = pack; if (remote && p === sealed) return give(p, shortURL(remote)); const old = already(p); if (old) return give(p, shortURL(old));
  let url = ''; try { url = packLink(p); } catch { return toast('網址沒有做成功，請再試一次。'); } const n = p.cards.filter(c => c.photo).length; if (!n && url.length <= 300) return give(p, url);
  const d = note('做成網址', `<p>${n ? `這包有 ${n} 張照片，` : ''}要先把卡片內容傳到網路上，朋友才打得開。</p><ul class="facts"><li>拿到網址的人都看得到，不用登入。</li><li>30 天後自動刪除，你也可以隨時刪掉。</li><li>放別人的照片，記得先問過他。</li></ul>`);
  buttons(d.querySelector('.row'), [['好，做成網址', '', 'go', async () => {
    const b = $('#mkurl'); b.disabled = true; b.textContent = '製作中…';
    try { const id = await sendPack(p); if (d.open && $('#mkurl') === b) give(p, shortURL(id)); else toast('網址做好了，再按一次分享就能拿到。'); }
    catch (e) { b.disabled = false; b.textContent = '再試一次'; toast(e.status === 429 ? '你剛剛做了很多包，請過一小時再試。' : e.status === 503 ? '今天的名額用完了，明天早上八點後再試，或先存成圖片。' : '沒有傳成功，請檢查網路再試一次。'); }
  }, 'mkurl'], ['不上傳，存成圖片', '', '', () => savePic(() => sheetPicture(p), 'christmas-pack'), 'sheet'], ['關閉', '', '', () => d.close(), 'shut']]); openNote(d);
}
function give(p, url) {
  const touch = navigator.share && matchMedia('(pointer:coarse)').matches, id = shortId(new URL(url).hash);
  const d = note('送給朋友', `<label class="f"><span>訊息</span><textarea id="s-msg" rows="4"></textarea></label><p class="url" id="s-url"></p>`); $('#s-url').textContent = url;
  d.querySelector('.note').insertAdjacentHTML('beforeend', `<p class="tiny" style="margin:14px 0 0">不用登入，朋友點開網址就能撕。${id ? '30 天後會自動刪除。' : ''}</p>`);
  $('#s-msg').value = `${p.to ? p.to + '，' : ''}${MOODS[p.mood].send}${p.from ? '\n' + p.from : ''}`;
  const copy = async all => { const s = all ? $('#s-msg').value.trim() + '\n' + url : url; try { await navigator.clipboard.writeText(s); toast(all ? '訊息和網址都複製好了，貼給朋友吧。' : '網址複製好了。'); } catch { const t = $('#s-msg'); t.value = s; t.select(); toast('瀏覽器不給自動複製。文字已選好，請手動複製。'); } };
  buttons(d.querySelector('.row'), [...(touch ? [['直接傳送', '', 'go', () => navigator.share({ text: $('#s-msg').value.trim() + '\n' + url }).catch(() => { }), 'sys']] : []), ['複製訊息和網址', '', touch ? '' : 'go', () => copy(true), 'cpall'], ['只複製網址', '', '', () => copy(false), 'cplink'], ['全部存成圖片', '', '', () => savePic(() => sheetPicture(p), 'christmas-pack'), 'sheet'], ['先看朋友會看到的', '', '', () => { d.close(); location.hash = new URL(url).hash; }, 'peek'], ['關閉', '', '', () => d.close(), 'shut']]);
  openNote(d); sfx.seal();
}
function report() {
  const id = remote, d = note('檢舉這包', '<p>裡面有不舒服的內容，或用了你的照片，都可以檢舉。送出後這個網址會馬上打不開，也沒辦法復原。</p>');
  buttons(d.querySelector('.row'), [['檢舉並下架', '', 'go', async () => { const b = $('#rp'); b.disabled = true; try { await reportPack(id); d.close(); location.hash = ''; toast('已經下架了，謝謝你告訴我們。'); } catch { b.disabled = false; toast('沒有送出去，請檢查網路再試一次。'); } }, 'rp'], ['取消', '', '', () => d.close(), 'shut']]); openNote(d);
}

/* ---------- sound switch ---------- */
const ICON = { on: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>', off: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m17 9.5 5 5m0-5-5 5"/>' };
const snd = $('#snd'), drawSnd = () => { snd.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${sfx.muted ? ICON.off : ICON.on}</svg>`; snd.title = sfx.muted ? '打開音效' : '關掉音效'; snd.setAttribute('aria-label', snd.title); };
snd.onclick = () => { sfx.muted = !sfx.muted; drawSnd(); }; drawSnd(); $('#share').onclick = () => share(pack);
/* ---------- start ---------- */
const warm = () => { for (const o of [FRAMES, ARTS]) for (const k in o) new Image().src = o[k].src; new Image().src = pic('back.webp'); }; setStyle(sealed.style); warm();
makePack3D($('#gl')).then(async b => { // swap in once ready, unless a tear is already under way
  while (ripping || drag || tear > 0) { await wait(300); } const live = document.body.dataset.view === 'sealed' && !!printed; if (printed) await b.wrap(printed); if (document.body.dataset.view === 'sealed' && (ripping || drag || tear > 0)) { box = b; return; } box = b; if (live && document.body.dataset.view === 'sealed') { b.show(slotRect); requestAnimationFrame(() => flat.hide()); }
}).catch(() => { $('#gl').remove(); });
async function arrive() {
  D = null; sealed = load(); remote = ''; if ($('#dlg').open) $('#dlg').close(); if (!location.hash.startsWith('#s=')) { sealedView(sealed); if (badLink) toast('這個網址不完整，先給你看範例。請朋友再傳一次。'); return; }
  const me = ++run, id = shortId(location.hash); box.hide(); foil.stop(); deckEl.className = ''; deckEl.replaceChildren(); view('wait'); say('有一包正在送來', 'Your pack is on its way', '等一下就好。'); $('#do').replaceChildren(); let msg = '';
  try { if (!id) throw Object.assign(new Error('id'), { status: 404 }); const p = clean(await getPack(id)); if (me !== run) return; sealed = p; remote = id; } catch (e) { if (me !== run) return; msg = e.status === 404 ? '這包已經過期或刪除了，先給你看範例。剛做好的話，等一分鐘再開。' : '沒有拿到這包卡片，先給你看範例。請檢查網路後重新整理。'; }
  sealedView(sealed); if (msg) toast(msg);
}
addEventListener('hashchange', () => { sess.set('view', null); arrive(); });
if (!location.hash && sess.get('view') === 'maker') openMaker(); else arrive();
