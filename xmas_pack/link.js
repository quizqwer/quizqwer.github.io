// A pack without photos as an address: only what differs from the samples. The part after # never reaches a server.
import { MOODS } from './art.js';
const ORDER = [['cabin', 'globe'], ['cocoa', 'knit'], ['tinytree', 'wreath'], ['bauble', 'gilt'], ['gifts', 'letter'], ['forest', 'window']];
const url64 = s => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), std = s => s.replace(/-/g, '+').replace(/_/g, '/');
const enc = s => { let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return url64(btoa(b)); };
const dec = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(std(s)), c => c.charCodeAt(0)));
export function packLink(p) {
  const o = {}, W = MOODS[p.mood]; if (p.mood !== 'friend') o.m = p.mood; if (p.title !== '聖誕小卡包') o.i = p.title; if (p.to) o.t = p.to; if (p.from) o.f = p.from; if (p.note !== W.note) o.n = p.note; if (p.wrap !== 'red') o.w = p.wrap; if (p.cover.art !== 'tinytree') o.c = p.cover.art;
  const cards = []; let same = p.cards.length === ORDER.length;
  for (const [i, c] of p.cards.entries()) {
    const w = W.words[c.art], e = [c.art, c.frame, c.name === w[0] ? 0 : c.name, c.line === w[1] ? 0 : c.line, c.stickers.map(s => [s.k, Math.round(s.x), Math.round(s.y), Math.round(s.r), +s.s.toFixed(2)])];
    if (e[0] !== ORDER[i]?.[0] || e[1] !== ORDER[i]?.[1] || e[2] !== 0 || e[3] !== 0 || e[4].length) same = false; cards.push(e);
  }
  if (!same) o.k = cards;
  return location.href.split('#')[0].split('?')[0] + '#p=' + enc(JSON.stringify(o));
}
export function readLink(h) {
  const m = /^#p=([\w-]+)/.exec(h); if (!m) throw new Error('link'); const o = JSON.parse(dec(m[1]));
  const src = o.k || ORDER.map(([a, f]) => [a, f, 0, 0, []]);
  return { mood: o.m, title: o.i ?? '聖誕小卡包', to: o.t, from: o.f, note: o.n ?? (Object.hasOwn(MOODS, o.m || '') ? MOODS[o.m] : MOODS.friend).note, wrap: o.w, cover: { art: o.c }, cards: src.map(e => {
    const c = { art: e[0], frame: e[1], stickers: (e[4] || []).map(([k, x, y, r, s]) => ({ k, x, y, r, s })) }; if (e[2] !== 0) c.name = e[2]; if (e[3] !== 0) c.line = e[3]; return c;
  }) };
}
