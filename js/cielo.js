// Un'unica tela dietro a tutta l'app: le stanze non cambiano pagina, spostano lo sguardo nello stesso cielo.
import * as conigli from './conigli.js';
const tela = document.getElementById('cielo');
const c = tela.getContext('2d', { alpha: false });
export const fermo = matchMedia('(prefers-reduced-motion: reduce)');

const TAU = Math.PI * 2;
let W = 0, H = 0, D = 1, t = 0;

// --- caso ripetibile e rumore: il cielo è lo stesso a ogni apertura ---
function dado(seme) {
  return () => {
    seme = seme + 0x6D2B79F5 | 0;
    let x = Math.imul(seme ^ seme >>> 15, 1 | seme);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
const perm = (() => {
  const d = dado(12), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(d() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return Uint8Array.from([...p, ...p]);
})();
function rumore(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const n = (a, b) => perm[perm[a & 255] + (b & 255)] / 255;
  const s = n(xi, yi), e = n(xi + 1, yi), q = n(xi, yi + 1), r = n(xi + 1, yi + 1);
  return s + (e - s) * u + (q - s) * v + (s - e - q + r) * u * v;
}
function nuvola(x, y, ottave = 5) {
  let s = 0, a = .5;
  for (; ottave--; a *= .5) { s += a * rumore(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; }
  return s;
}
const sfuma = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const foglio = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

function alone(colore, lato = 64) {
  const f = foglio(lato, lato), x = f.getContext('2d'), m = lato / 2;
  const g = x.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, `rgba(${colore},1)`);
  g.addColorStop(.18, `rgba(${colore},.55)`);
  g.addColorStop(.5, `rgba(${colore},.12)`);
  g.addColorStop(1, `rgba(${colore},0)`);
  x.fillStyle = g; x.fillRect(0, 0, lato, lato);
  return f;
}
const luci = ['244,241,255', '201,191,245', '160,176,255'].map(x => alone(x));
const chiarore = alone('170,160,240', 256);
const lume = alone('255,226,190', 64);

// --- luna ---
const luna = (() => {
  const L = 440, R = L / 2, f = foglio(L, L), x = f.getContext('2d'), img = x.createImageData(L, L), d = dado(5);
  const crateri = Array.from({ length: 60 }, () => {
    const a = d() * TAU, q = Math.sqrt(d()) * .94;
    return [Math.cos(a) * q, Math.sin(a) * q, .012 + d() ** 5 * .12];
  });
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const u = (i - R + .5) / R, v = (j - R + .5) / R, q = u * u + v * v;
    if (q > 1) continue;
    const z = Math.sqrt(1 - q), su = u / (.55 + z * .6), sv = v / (.55 + z * .6);
    const mari = sfuma(.46, .66, nuvola(su * 1.5 + 4.3, sv * 1.5 + 9.1, 5));
    let k = 1 - mari * .3 + (nuvola(su * 9 + 40, sv * 9, 4) - .47) * .22;
    for (const [cx, cy, r] of crateri) {
      const dx = (u - cx) / (.35 + z * .65), dy = v - cy;
      if (Math.abs(dx) > r * 1.6 || Math.abs(dy) > r * 1.6) continue;
      const w = Math.hypot(dx, dy) / r;
      if (w < 1.5) k += (w < .8 ? -.035 : .06 * (1 - Math.abs(w - 1) / .5)) * (dx + dy < 0 && w < .8 ? 1.6 : 1);
    }
    const sole = Math.max(0, u * -.5 + v * -.36 + z * .79);
    k *= .1 + .86 * Math.pow(sole, .62);
    const p = (j * L + i) * 4;
    img.data[p] = 252 * k - mari * 10; img.data[p + 1] = 244 * k - mari * 14; img.data[p + 2] = 250 * k + (1 - k) * 40;
    img.data[p + 3] = 255 * Math.min(1, (1 - Math.sqrt(q)) * R * .8);
  }
  x.putImageData(img, 0, 0);
  return f;
})();

// --- fondo dipinto una volta sola: sfumatura, via lattea, polvere di stelle ---
let fondo, stelle = [], polvere = [], cadenti = [], colline = [], casetta;

function dipingiFondo() {
  fondo = foglio(W * D, H * D);
  const x = fondo.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H * D);
  [[0, '#060818'], [.35, '#0d1036'], [.65, '#1d1c56'], [.85, '#3a3080'], [1, '#6a58a8']].forEach(([p, col]) => g.addColorStop(p, col));
  x.fillStyle = g; x.fillRect(0, 0, W * D, H * D);

  const nh = 340, nw = Math.min(620, Math.round(nh * W / H)), n = foglio(nw, nh), nx = n.getContext('2d');
  const img = nx.createImageData(nw, nh), asp = nw / nh;
  const banda = (px, py) => {
    const s = (px - asp * .5) * .8 + (py - .4) * .6 + (nuvola(px * 2, py * 2, 3) - .45) * .35;
    return Math.exp(-s * s / .03);
  };
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) {
    // Il rumore piega se stesso: le nubi si sfilacciano invece di restare a macchie.
    const qx = i / nh, qy = j / nh, px = qx + (nuvola(qx * 3 + 11, qy * 3, 4) - .47) * .34, py = qy + (nuvola(qx * 3, qy * 3 + 23, 4) - .47) * .34, b = banda(px, py);
    const a = nuvola(px * 4 + 3, py * 4 + 8), scuro = sfuma(.45, .7, nuvola(px * 7 + 60, py * 7 + 20)) * b;
    const m = nuvola(px * 2.2 + 90, py * 2.2 + 70, 4);
    const forza = b * (.25 + a * .95) * (1 - scuro * .75) + sfuma(.5, .8, m) * .28;
    const p = (j * nw + i) * 4;
    img.data[p] = 92 + 92 * a + 40 * m; img.data[p + 1] = 84 + 66 * a; img.data[p + 2] = 190 + 60 * a;
    img.data[p + 3] = 150 * forza * (1 - sfuma(.6, .95, py));
  }
  nx.putImageData(img, 0, 0);
  x.imageSmoothingQuality = 'high';
  x.globalCompositeOperation = 'screen';
  x.drawImage(n, 0, 0, W * D, H * D);
  x.globalCompositeOperation = 'source-over';

  const d = dado(77), quante = Math.min(9000, W * H / 95);
  for (let i = 0; i < quante; i++) {
    const px = d() * W, py = d() * H * .9, b = banda(px / H, py / H);
    if (d() > .2 + b * 1.2) continue;
    const l = (.35 + d() * .75) * D;
    x.fillStyle = `rgba(${d() < .3 ? '196,190,255' : '238,236,255'},${(.12 + d() ** 3 * .75) * (1 - py / H * .6)})`;
    x.fillRect(px * D, py * D, l, l);
  }
  // Grana finissima: evita le bande nelle sfumature scure.
  const r = foglio(160, 160), rx = r.getContext('2d'), ri = rx.createImageData(160, 160);
  for (let i = 0; i < ri.data.length; i += 4) { ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = d() * 255; ri.data[i + 3] = 9; }
  rx.putImageData(ri, 0, 0);
  x.fillStyle = x.createPattern(r, 'repeat'); x.fillRect(0, 0, W * D, H * D);
}

function costruisci() {
  const d = dado(31), lungo = Math.hypot(W, H);
  // Le stelle vive ruotano lentissime attorno a un polo, come quelle vere.
  stelle = Array.from({ length: Math.round(110 + lungo / 14) }, () => ({
    r: Math.sqrt(d()) * lungo * .95, a: d() * TAU, z: .25 + d() * .75, l: .5 + d() ** 5 * 2.1, f: d() * TAU, v: .4 + d() * 1.3, c: Math.floor(d() * 3),
  }));
  polvere = Array.from({ length: Math.round(34 + W / 40) }, () => ({ x: d() * W, y: d() * H, z: .3 + d() * .7, f: d() * TAU, c: Math.floor(d() * 3) }));

  colline = [[.845, .05, 2.1, '#2b2766', '#1c1a4c'], [.9, .045, 3.3, '#191846', '#100f33'], [.955, .035, 2.4, '#0c0c2a', '#070718']].map(([base, amp, freq, su, giu], i) => {
    const alt = u => H * (base - (nuvola(u * freq * Math.max(.6, W / 900) + i * 40, i * 9, 3) - .45) * amp * 2.4);
    const p = new Path2D(); p.moveTo(-60, H * 1.4);
    for (let u = -.08; u <= 1.081; u += .01) p.lineTo(u * W, alt(u));
    p.lineTo(W + 60, H * 1.4); p.closePath();
    if (i) for (let n = 0; n < (W / 46) * (i === 1 ? 1.5 : 1); n++) {
      const u = d(); if (rumore(u * 7 + i * 20, 3) < .5) continue;
      const x = u * W, y = alt(u) + 3, h = (i === 1 ? 9 : 19) * (.6 + d() * .9), l = h * .2;
      p.moveTo(x, y - h); p.lineTo(x + l, y); p.lineTo(x - l, y); p.closePath();
    }
    return { p, su, giu, y: H * (base - amp), alt };
  });
  casetta = { x: W * .77, y: colline[1].alt(.77) + 2 };
}

// --- sguardo: ogni stanza è un modo diverso di guardare lo stesso cielo ---
const casaLuna = { x: 0, y: 0, r: 0 };
const sguardi = {
  casa: () => ({ zoom: 0, terra: 1, velo: 0, lx: casaLuna.x, ly: casaLuna.y, lr: casaLuna.r, la: 1 }),
  pensieri: () => ({ zoom: 1, terra: 0, velo: .38, lx: W * .86, ly: H * .02, lr: Math.min(W, H) * .17, la: .9 }),
  creativo: () => ({ zoom: 1, terra: 0, velo: .5, lx: W * .5, ly: -H * .12, lr: Math.min(W, H) * .2, la: .6 }),
  frequenze: () => ({ zoom: .8, terra: 0, velo: .12, lx: W * .5, ly: H * .285, lr: Math.min(W * .135, H * .1), la: 1 }),
  cose: () => ({ zoom: .5, terra: .75, velo: .16, lx: W * .91, ly: H * .13, lr: Math.min(W, H) * .062, la: .9 }),
  custodia: () => ({ zoom: .3, terra: 1, velo: .2, lx: W * .5, ly: H * .012, lr: Math.min(W * .1, H * .055), la: .85 }),
  sento: () => ({ zoom: 1.15, terra: tempo.valle ?? .12, velo: .2, ...(tempo.vicina
    ? { lx: W * .5, ly: H * .36, lr: Math.min(W * .34, H * .2), la: .42 }
    : { lx: W * .5, ly: H * .012, lr: Math.min(W * .1, H * .055), la: .85 }) }),
};
let stanza = 'casa', origine = { x: 0, y: 0 };
const cam = {}, presenze = {};
export const pittori = {};

export function vai(nome, da) {
  if (da) origine = da;
  stanza = nome;
}
export function posaLuna(x, y, r) { Object.assign(casaLuna, { x, y, r }); }

// --- umori: come cambia il tempo, lassù ---
const quiete = { dim: 1, tr: 90, tg: 80, tb: 190, ta: 0, vx: 3, vy: -5, vel: 1, cad: .018, scia: 0, nebbia: 0, pioggia: 0, vortice: 0, respiro: 1, lampi: 0, festa: 0, lontano: 0 };
const tempi = {
  serenita: { tr: 120, tg: 150, tb: 255, ta: .16, vel: .5, respiro: 1.7 },
  malinconia: { tr: 60, tg: 90, tb: 190, ta: .22, vx: -7, vy: 105, pioggia: 1, dim: .8 },
  stanchezza: { dim: .28, tr: 14, tg: 12, tb: 50, ta: .42, vel: .25, cad: 0, respiro: .6 },
  tenerezza: { tr: 226, tg: 140, tb: 205, ta: .24, vy: -17, respiro: 1.5 },
  agitazione: { tr: 110, tg: 80, tb: 210, ta: .18, vortice: 1 },
  meraviglia: { dim: 1.25, cad: 1.1, tr: 130, tg: 120, tb: 255, ta: .1 },
  nostalgia: { scia: .62, tr: 150, tg: 120, tb: 200, ta: .14, cad: 0, vel: .5 },
  gioia: { festa: 1, vy: -34, vel: 1.2, dim: 1.15, tr: 214, tg: 150, tb: 214, ta: .16, valle: .8, respiro: 1.4 },
  rabbia: { lampi: 1, dim: .6, tr: 96, tg: 44, tb: 120, ta: .2, vx: 26, vy: 4, cad: 0, valle: .8, respiro: .6 },
  tristezza: { vicina: true, dim: .5, tr: 30, tg: 40, tb: 110, ta: .24, vel: .4, cad: 0, respiro: 1.8 },
  solitudine: { lontano: 1, dim: .62, tr: 40, tg: 44, tb: 120, ta: .16, vel: .4, cad: 0, valle: .8, respiro: .7 },
  nonso: { nebbia: 1, dim: .6, tr: 150, tg: 145, tb: 210, ta: .1, cad: 0 },
};
let tempo = quiete, dallUmore = 0;
const aria = { ...quiete };
export function umore(nome) { tempo = { ...quiete, ...tempi[nome] }; dallUmore = t; conigli.cambiaAnimo(nome, cam.terra > .5); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, conigli.disturba);

let palpito = 0;
export function battito() {
  palpito = 1;
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * TAU, v = 14 + Math.random() * 46;
    scintille.push({ x: cam.lx + Math.cos(a) * cam.lr, y: cam.ly + Math.sin(a) * cam.lr, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: 1, d: .14 + Math.random() * .2, c: i % 3 });
  }
}
const scintille = [];

// --- il giro ---
function luce(img, x, y, r, a) { c.globalAlpha = Math.min(1, a); c.drawImage(img, x - r, y - r, r * 2, r * 2); }

function disegna(dt) {
  const k = fermo.matches ? 1 : 1 - Math.exp(-dt * 2.3), meta = sguardi[stanza]();
  for (const n in meta) cam[n] = n in cam ? cam[n] + (meta[n] - cam[n]) * k : meta[n];
  for (const n in quiete) aria[n] += (tempo[n] - aria[n]) * (fermo.matches ? 1 : 1 - Math.exp(-dt * .9));
  for (const n in pittori) presenze[n] = (presenze[n] ?? 0) + ((n === stanza ? 1 : 0) - (presenze[n] ?? 0)) * k;
  const vento = aria.vortice * Math.max(.06, 1 - (t - dallUmore) / 38);
  palpito *= Math.exp(-dt * .55);

  c.setTransform(D, 0, 0, D, 0, 0);
  c.globalAlpha = 1;
  const zf = 1 + cam.zoom * .16;
  c.drawImage(fondo, origine.x * (1 - zf), origine.y * (1 - zf), W * zf, H * zf);
  if (aria.dim < 1) { c.fillStyle = `rgba(6,8,24,${(1 - aria.dim) * .62})`; c.fillRect(0, 0, W, H); }

  // stelle
  const px = W * .5, py = H * .3, rot = t * .0035;
  c.globalCompositeOperation = 'lighter';
  const scia = aria.scia * Math.min(1, (t - dallUmore) / 14);
  for (const s of stelle) {
    const a = s.a + rot, z = 1 + cam.zoom * s.z * .85 - aria.lontano * s.z * .55;
    const x = origine.x + (px + Math.cos(a) * s.r - origine.x) * z, y = origine.y + (py + Math.sin(a) * s.r - origine.y) * z;
    const orizzonte = 1 - sfuma(.55, .95, y / H) * .75;
    if (scia > .01) {
      c.globalAlpha = .5 * s.z * orizzonte; c.strokeStyle = ['#f4f1ff', '#c9bff5', '#a0b0ff'][s.c]; c.lineWidth = .5 + s.l * .4;
      c.beginPath(); c.arc(origine.x + (px - origine.x) * z, origine.y + (py - origine.y) * z, s.r * z, a - scia, a); c.stroke();
    }
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    const b = (.55 + .45 * Math.sin(t * s.v + s.f)) * aria.dim * orizzonte;
    luce(luci[s.c], x, y, s.l * 3.4 * (1 + cam.zoom * s.z * .25) * (1 - aria.lontano * .45), .25 + b * .75);
    if (s.l > 1.5) {
      const q = s.l * 6 * (.7 + b * .4);
      c.globalAlpha = b * .5; c.fillStyle = '#e9e4ff';
      c.fillRect(x - q, y - .3, q * 2, .6); c.fillRect(x - .3, y - q, .6, q * 2);
    }
  }

  // stelle cadenti
  if (!fermo.matches && Math.random() < aria.cad * dt) {
    const v = 420 + Math.random() * 380, a = Math.PI * (.12 + Math.random() * .2), verso = Math.random() < .5 ? 1 : -1;
    cadenti.push({ x: W * Math.random(), y: H * Math.random() * .4, vx: Math.cos(a) * v * verso, vy: Math.sin(a) * v, vita: 1 });
  }
  cadenti = cadenti.filter(s => (s.vita -= dt * .8) > 0);
  for (const s of cadenti) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    const g = c.createLinearGradient(s.x, s.y, s.x - s.vx * .22, s.y - s.vy * .22);
    g.addColorStop(0, `rgba(244,241,255,${Math.sin(s.vita * Math.PI)})`); g.addColorStop(1, 'rgba(160,176,255,0)');
    c.globalAlpha = 1; c.strokeStyle = g; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .22, s.y - s.vy * .22); c.stroke();
  }

  // luna
  const { lx, ly, lr } = cam, respiro = 1 + Math.sin(t * .45) * .05 * aria.respiro + palpito * .5;
  luce(chiarore, lx, ly, lr * 4.6 * respiro, (.3 + palpito * .3) * cam.la * (.5 + aria.respiro * .5) * Math.min(1, aria.dim + .15));
  luce(chiarore, lx, ly, lr * 2 * respiro, (.5 + palpito * .4) * cam.la * Math.min(1, aria.dim + .15));
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = Math.min(1, cam.la * (.45 + aria.dim * .55));
  c.drawImage(luna, lx - lr, ly - lr, lr * 2, lr * 2);

  // colore dell'umore, che sale dall'orizzonte
  if (aria.ta > .005) {
    const g = c.createLinearGradient(0, H, 0, 0), col = `${aria.tr | 0},${aria.tg | 0},${aria.tb | 0}`;
    g.addColorStop(0, `rgba(${col},${aria.ta * 1.7})`); g.addColorStop(.6, `rgba(${col},${aria.ta * .7})`); g.addColorStop(1, `rgba(${col},${aria.ta * .35})`);
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  // temporale lontano: bagliori lenti e senza rumore, mai lampi secchi
  if (aria.lampi > .01) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const giro = t * (.13 + i * .037) + i * .4, forza = Math.max(0, Math.sin(giro * TAU)) ** 10;
      luce(chiarore, W * (.1 + .8 * rumore(Math.floor(giro) * 7.3, i * 5.1)), H * .9, Math.max(W * .5, H * .3), forza * aria.lampi * .95);
    }
    c.globalCompositeOperation = 'source-over';
  }

  // terra, con una finestra accesa
  conigli.vivi(dt, fermo.matches);
  if (cam.terra > .01) colline.forEach((l, i) => {
    const giu = (1 - cam.terra) * H * (.16 + i * .05);
    c.save(); c.translate(0, giu); c.globalAlpha = 1;
    const g = c.createLinearGradient(0, l.y, 0, H); g.addColorStop(0, l.su); g.addColorStop(1, l.giu);
    c.fillStyle = g; c.fill(l.p);
    if (i === 1) {
      // Nel prato del soffione i due sono in primo piano, quindi non qui.
      const { x, y } = casetta, suolo = v => l.alt(v / W) + 2, a = 1 - (presenze.cose ?? 0);
      conigli.collina(c, false, casetta, suolo, t, a);
      c.fillStyle = '#0b0b27'; c.fillRect(x - 9, y - 10, 18, 12);
      c.beginPath(); c.moveTo(x - 12, y - 9); c.lineTo(x, y - 18); c.lineTo(x + 12, y - 9); c.fill();
      c.fillRect(x + 4, y - 19, 3, 7);
      const tremolio = .85 + Math.sin(t * 1.7) * .06 + Math.sin(t * 4.1) * .04;
      c.fillStyle = `rgba(255,232,200,${tremolio})`; c.fillRect(x - 3.5, y - 7, 5, 5);
      c.globalCompositeOperation = 'lighter'; luce(lume, x - 1, y - 4.5, 26 + aria.lontano * 44, tremolio * (.5 + aria.lontano * .4));
      c.globalCompositeOperation = 'source-over'; conigli.collina(c, true, casetta, suolo, t, a);
    }
    c.restore();
  });

  if (cam.velo > .01) { c.globalAlpha = cam.velo; c.fillStyle = '#080a20'; c.fillRect(0, 0, W, H); }

  for (const n in pittori) if (presenze[n] > .01) { c.save(); pittori[n](c, W, H, t, fermo.matches ? 0 : dt, presenze[n]); c.restore(); }

  // nebbia
  if (aria.nebbia > .01) for (let i = 0; i < 7; i++) {
    const x = W * ((i * .37 + t * .006 * (1 + i % 3)) % 1.6 - .3), y = H * (.25 + (i * .29) % .7);
    c.globalAlpha = .16 * aria.nebbia; c.drawImage(chiarore, x - W * .55, y - H * .16, W * 1.1, H * .32);
  }

  // particelle
  c.globalCompositeOperation = 'lighter';
  const avvolgi = (v, m) => ((v % m) + m) % m;
  for (const p of polvere) {
    const s = aria.vel * p.z * dt * (fermo.matches ? 0 : 1);
    p.x += (aria.vx + Math.sin(t * .3 + p.f) * 5) * s; p.y += (aria.vy + Math.cos(t * .23 + p.f * 2) * 4) * s;
    if (vento > .01) {
      const dx = p.x - W / 2, dy = p.y - H * .45, q = Math.hypot(dx, dy) + 60;
      p.x += -dy / q * 190 * vento * p.z * dt; p.y += dx / q * 190 * vento * p.z * dt;
    }
    p.x = avvolgi(p.x + 30, W + 60) - 30; p.y = avvolgi(p.y + 30, H + 60) - 30;
    const a = (.3 + .3 * Math.sin(t * .8 + p.f)) * aria.dim;
    if (aria.pioggia > .02) {
      c.globalAlpha = aria.pioggia * .5 * p.z; c.strokeStyle = '#b9c0ff'; c.lineWidth = .9;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 1.6 * p.z, p.y - 24 * p.z); c.stroke();
    }
    luce(luci[p.c], p.x, p.y, 2 + p.z * 4.5, a);
    if (aria.festa > .02) luce(lume, p.x, p.y, 5 + p.z * 11, aria.festa * (.45 + .3 * Math.sin(t * 1.1 + p.f)));
  }
  for (let i = scintille.length; i--;) {
    const s = scintille[i]; s.vita -= s.d * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - dt * .3; s.vy *= 1 - dt * .3;
    if (s.vita <= 0 || fermo.matches) { scintille.splice(i, 1); continue; }
    luce(luci[s.c], s.x, s.y, 5, s.vita);
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

// --- misura ---
export function misura() {
  W = innerWidth; H = tela.clientHeight; D = Math.min(devicePixelRatio || 1, 2);
  tela.width = W * D; tela.height = H * D;
  if (!origine.x) origine = { x: W / 2, y: H / 2 };
  dipingiFondo(); costruisci();
}

export function accendi() {
  let prima = performance.now();
  requestAnimationFrame(function giro(ora) {
    const dt = Math.min(Math.max(0, ora - prima) / 1000, .05); prima = ora;
    if (!fermo.matches) t += dt;
    disegna(dt);
    requestAnimationFrame(giro);
  });
}
