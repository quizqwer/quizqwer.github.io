// Short links: a pack with photos is kept for 30 days in Cloudflare KV, then removed by itself. Only this phone holds the key that deletes it early.
import { FRAMES } from './art.js';
import { cropPhoto } from './picture.js';
const API = globalThis.XMAS_API || 'https://xmas-pack.snowcard-box.workers.dev', KEY = 'xmas-sent', seen = new Map(); let last = null;
const call = async (path, o = {}) => { const r = await fetch(API + path, { ...o, signal: AbortSignal.timeout(25000) }); if (!r.ok) throw Object.assign(new Error('cloud'), { status: r.status }); return r.json(); };
export const sent = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l.filter(x => x && /^\w{12}$/.test(x.id) && Date.now() - x.t < 30 * 864e5) : []; } catch { return []; } };
const note = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { } };
export const shortURL = id => location.href.split('#')[0].split('?')[0] + '#s=' + id;
export const shortId = h => /^#s=([A-Za-z0-9]{12})(?![A-Za-z0-9])/.exec(h)?.[1] || '';
export const already = p => last && last.src === JSON.stringify(p) ? last.id : '';
export async function sendPack(p) {
  const cards = []; for (const c of p.cards) { const o = { art: c.art, frame: c.frame, name: c.name, line: c.line, stickers: c.stickers }; if (c.photo) { const s = await cropPhoto(c, 24000, [560, 480, 400, 320], [.8, .7, .6, .5]), B = FRAMES[c.frame].box; Object.assign(o, { photo: `data:${s.type};base64,${s.data}`, w: B[2], h: B[3] }); } cards.push(o); }
  const body = { mood: p.mood, title: p.title, to: p.to, from: p.from, note: p.note, wrap: p.wrap, cover: { art: p.cover.art }, cards };
  const { id, key } = await call('/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  seen.set(id, body); last = { src: JSON.stringify(p), id }; note([{ id, key, t: Date.now(), to: p.to }, ...sent()].slice(0, 60)); return id;
}
export const getPack = async id => seen.get(id) || call('/' + id);
export async function deletePack(id) { const x = sent().find(s => s.id === id); if (!x) return; await call('/' + id, { method: 'DELETE', headers: { 'x-key': x.key } }); forget(id); note(sent().filter(s => s.id !== id)); }
export async function reportPack(id) { await call('/' + id + '/report', { method: 'POST' }); forget(id); }
function forget(id) { seen.delete(id); if (last?.id === id) last = null; }
