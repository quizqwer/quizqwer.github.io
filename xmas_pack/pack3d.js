// The foil packet: two pillowed sheets, a strip that curls away as it is torn, and the cards inside.
import { TEAR, pic, loadImg } from './art.js';
const LIB = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const W = 2.6, H = 3.8, X = W / 2, Y = H / 2, CUT = Y - H * TEAR;
const ease = t => 1 - (1 - t) ** 3, inout = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const jag = x => .016 * Math.sin(x * 23) + .011 * Math.sin(x * 57 + 1) + .007 * Math.sin(x * 131);
const pillow = (x, y) => .3 * (1 - Math.abs(x / X) ** 2.6) * (1 - Math.abs(y / Y) ** 5);
const wave = (x, y) => .02 * Math.sin(x * 7 + y * 3) * Math.sin(y * 5 - x * 2) * (1 - Math.abs(x / X) ** 4) + .035 * Math.abs(y / Y) ** 7 * Math.sin(x * 11 + (y > 0 ? 1 : 3));
const bulge = (x, y) => pillow(x, y) + wave(x, y);
const still = matchMedia('(prefers-reduced-motion:reduce)');

export async function makePack3D(canvas) {
  const T = await import(LIB);
  const r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.08;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 60), D = 13; cam.position.z = D;

  // studio: soft boxes for the foil to reflect
  const env = new T.Scene(); env.background = new T.Color('#6f6a68');
  const box = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  box('#ffffff', 5, -5, 4, 5, 3, 7); box('#fff0d8', 4, 5, 3, 5, 1.4, 8); box('#cfe8ff', 2.2, 0, -6, 4, 9, 2); box('#ffffff', 3.4, 0, 8, 1, 8, 3); box('#ffffff', 1.5, 0, 1, 9, 1, 5); box('#2a1512', 1, 2, -1, 9, 2, 6);
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(env, .02).texture; pm.dispose();
  const sun = new T.DirectionalLight('#fff4e2', 1.5); sun.position.set(-3, 5, 7); scene.add(sun);

  const root = new T.Group(), sway = new T.Group(); root.add(sway); scene.add(root);
  const foil = new T.MeshPhysicalMaterial({ metalness: 1, roughness: 1, envMapIntensity: 1.1, iridescence: .3, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 420], side: 2 });
  const plain = new T.MeshStandardMaterial({ metalness: .85, roughness: .36, side: 2 });
  const grid = (nx, ny, fn) => { const p = [], uv = [], ix = []; for (let j = 0; j <= ny; j++)for (let i = 0; i <= nx; i++) { const [x, y, z] = fn(i / nx, j / ny); p.push(x, y, z); uv.push(x / W + .5, y / H + .5); } for (let j = 0; j < ny; j++)for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const sheet = (s, z0) => (u, v) => { const x = lerp(-X, X, u), y = lerp(-Y, CUT + jag(x), v); return [x, y, z0 + s * pillow(x, y) + wave(x, y)]; };
  const body = new T.Group();
  const front = new T.Mesh(grid(80, 90, sheet(1, .012)), foil), back = new T.Mesh(grid(40, 40, sheet(-.7, -.02)), plain);
  const hem = new T.Mesh(grid(120, 1, (u, v) => { const x = lerp(-X, X, u), y = CUT + jag(x); return [x, y + v * (.035 + .02 * Math.sin(x * 97) + .012 * Math.sin(x * 211)), bulge(x, y) + .002]; }), new T.MeshStandardMaterial({ color: '#fdf2dc', roughness: 1, side: 2 }));
  body.add(front, back, hem); sway.add(body);
  const NX = 90, NY = 10, stripFlat = grid(NX, NY, (u, v) => { const x = lerp(-X, X, u), y = lerp(CUT + jag(x), Y, v); return [x, y, .016 + bulge(x, y)]; });
  const strip = new T.Mesh(stripFlat.clone(), foil), rest = stripFlat.attributes.position.array; sway.add(strip);

  const CW = 2.12, CH = CW * 1.4, cards = new T.Group(); sway.add(cards);
  const rr = new T.Shape(), k = .113, a = -CW / 2, b = -CH / 2; rr.moveTo(a + k, b); rr.lineTo(-a - k, b); rr.quadraticCurveTo(-a, b, -a, b + k); rr.lineTo(-a, -b - k); rr.quadraticCurveTo(-a, -b, -a - k, -b); rr.lineTo(a + k, -b); rr.quadraticCurveTo(a, -b, a, -b - k); rr.lineTo(a, b + k); rr.quadraticCurveTo(a, b, a + k, b);
  const cg = new T.ShapeGeometry(rr, 6); { const p = cg.attributes.position, u = cg.attributes.uv; for (let i = 0; i < p.count; i++)u.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5); }
  const tex = c => { const t = c instanceof HTMLCanvasElement ? new T.CanvasTexture(c) : new T.Texture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const cm = new T.MeshBasicMaterial({ map: tex(await loadImg(pic('back.webp'))), toneMapped: false }), em = new T.MeshBasicMaterial({ color: '#5e0a12', toneMapped: false });
  for (let i = 0; i < 4; i++) { const m = new T.Mesh(cg, i === 3 ? cm : em); m.position.set((3 - i) * .012, -(3 - i) * .012, -.03 + i * .012); cards.add(m); }

  // paper scraps
  const N = 46, bits = new T.InstancedMesh(new T.PlaneGeometry(.09, .12), new T.MeshBasicMaterial({ side: 2, toneMapped: false }), N), bit = []; const dummy = new T.Object3D(), pal = ['#f6eedd', '#e3b45f', '#a3101d', '#1f5a42', '#c9962f'];
  for (let i = 0; i < N; i++) { bits.setColorAt(i, new T.Color(pal[i % 5])); bit.push([(Math.random() - .5) * W, (Math.random() - .5) * 3.4, 2.4 + Math.random() * 3, Math.random() * 2, Math.random() * 6, Math.random() * 9]); } bits.visible = false; bits.frustumCulled = false; root.add(bits);

  let p = 0, dir = 1, mode = 'idle', t0 = 0, done = null, target = null, raf = 0, on = false, slot = null, unit = 1, vh = 1, px = 0, py = 0, sx = 0, sy = 0, dirty = true;
  function bend() {
    const pos = strip.geometry.attributes.position, out = pos.array, R = .34, edge = lerp(-X, X, p) * dir;
    for (let i = 0; i < out.length; i += 3) {
      const x = rest[i] * dir, y = rest[i + 1], z = rest[i + 2], s = Math.max(0, edge * dir - x);
      if (!p || !s) { out[i] = rest[i]; out[i + 1] = y; out[i + 2] = z; continue; }
      const th = Math.min(s / R, 2.5), over = Math.max(0, s - 2.5 * R);
      const nx = edge * dir - R * Math.sin(th) - over * Math.cos(2.5), nz = R * (1 - Math.cos(th)) + over * Math.sin(2.5);
      out[i] = nx * dir; out[i + 1] = y + .22 * Math.min(s, 1.4) ** 1.4; out[i + 2] = z + nz;
    }
    pos.needsUpdate = true; strip.geometry.computeVertexNormals();
  }
  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || !slot) return;
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); vh = 2 * D * Math.tan(cam.fov * Math.PI / 360); unit = vh / h;
    const s = slot(); root.scale.setScalar(Math.min(s.height * .94 / H, s.width * .94 / W) * unit); root.position.set((s.left + s.width / 2 - w / 2) * unit, (h / 2 - s.top - s.height / 2) * unit, 0); dirty = true;
  }
  function step(ms) {
    const t = ms / 1000;
    if (mode === 'idle') {
      sx += (px - sx) * .08; sy += (py - sy) * .08; const q = still.matches ? 0 : 1;
      sway.rotation.set(-.05 + sy * .16 + q * Math.sin(t * .9) * .02, .16 + sx * .34 + q * Math.sin(t * .7) * .09, -.025); sway.position.y = q * Math.sin(t * 1.1) * .025;
    } else if (mode === 'out') {
      const e = t - t0, k = ease(span(e, 0, .75)), rise = inout(span(e, .18, .8)), fall = span(e, .5, 1.25) ** 2, go = inout(span(e, .7, 1.4));
      strip.position.set(dir * k * 2.2, k * 1.6 - k * k * .5, k * 1.6); strip.rotation.set(k * 1.2, 0, -dir * k * 1.5); strip.visible = e < .74;
      body.position.y = -fall * 6; body.rotation.z = -fall * .25;
      const g = 1 - go; sway.rotation.set(-.05 * g, .16 * g, -.025 * g); sway.position.y = 0;
      if (target) { const s = target.width * unit / CW / root.scale.x; cards.scale.setScalar(lerp(1, s, go)); cards.position.set(((target.left + target.width / 2 - canvas.clientWidth / 2) * unit - root.position.x) / root.scale.x * go, lerp(rise * 1.25, ((canvas.clientHeight / 2 - target.top - target.height / 2) * unit - root.position.y) / root.scale.x, go), 0); }
      bits.visible = e < 1.4; bit.forEach(([x, vx, vy, vz, a, w], i) => { dummy.position.set(x + vx * e, CUT + vy * e - 5.2 * e * e, .3 + vz * e); dummy.rotation.set(a + w * e, a * 2 + w * e * .7, a); dummy.scale.setScalar(Math.max(0, 1 - e / 1.4) ** .5); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); }); bits.instanceMatrix.needsUpdate = true;
      if (e >= 1.42) { mode = 'gone'; const f = done; done = null; r.render(scene, cam); f?.(); return; }
    }
    if (dirty || mode !== 'gone') r.render(scene, cam); dirty = false;
  }
  const loop = ms => { raf = 0; if (!on) return; step(ms); if (mode !== 'gone') raf = requestAnimationFrame(loop); };
  addEventListener('resize', () => on && layout());
  return {
    kind: '3d',
    async wrap({ print, gloss, base }) {
      foil.map?.dispose(); foil.roughnessMap?.dispose(); foil.map = tex(print); const g = new T.CanvasTexture(gloss); g.anisotropy = 4; foil.roughnessMap = foil.metalnessMap = g; foil.needsUpdate = true; plain.color.set(base).multiplyScalar(.8);
    },
    show(getSlot) { slot = getSlot; p = 0; dir = 1; mode = 'idle'; for (const o of [strip, body, cards]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); } cards.position.set(0, -.13, 0); strip.visible = true; bits.visible = false; bend(); on = true; layout(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); },
    tear(v, d) { p = v; dir = d; bend(); },
    look(x, y) { px = x; py = y; },
    open(rect) { target = rect; return new Promise(ok => { done = ok; mode = 'out'; t0 = performance.now() / 1000; if (still.matches) { mode = 'gone'; done = null; ok(); } }); },
    hide() { on = false; mode = 'gone'; r.clear(); }, layout
  };
}

/** Flat paper version: shown while the 3D library loads, and for good where WebGL is missing. */
export function makePackFlat(host) {
  let cv = null; const strip = document.createElement('canvas'), body = document.createElement('canvas'); host.append(body, strip); strip.className = 'fs'; body.className = 'fb';
  const paint = () => { if (!cv) return; const h = Math.round(cv.height * TEAR); strip.width = body.width = cv.width; strip.height = h; body.height = cv.height - h; strip.getContext('2d').drawImage(cv, 0, 0); body.getContext('2d').drawImage(cv, 0, -h); };
  const pose = (p, d) => { strip.style.transformOrigin = d > 0 ? '100% 100%' : '0 100%'; strip.style.transform = `rotate(${d * p * 24}deg) translateY(${-p * 8}%)`; };
  return { kind: 'flat', async wrap(x) { cv = x.print; paint(); }, show() { host.className = 'flat'; pose(0, 1); }, tear: pose, look() { }, open() { host.className = 'flat open'; return new Promise(r => setTimeout(r, still.matches ? 0 : 620)); }, hide() { host.className = 'flat gone'; }, layout() { } };
}
