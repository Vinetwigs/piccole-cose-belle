import { pittori, fermo } from './cielo.js';
import { coseBelle, mazzo } from './parole.js';
import { scrivi } from './comune.js';
import { invita, prato, spavento } from './conigli.js';

const pesca = mazzo(coseBelle), testo = document.getElementById('cosa'), bottone = document.getElementById('soffia');
const N = 120, ORO = Math.PI * (3 - Math.sqrt(5));

// Un seme: posizione sulla sfera, quanto è cresciuto, e — se è partito — dove sta volando.
const semi = Array.from({ length: N }, (_, i) => {
  const y = 1 - (i + .5) / N * 1.86, r = Math.sqrt(1 - y * y);
  return { x: Math.cos(i * ORO) * r, y, z: Math.sin(i * ORO) * r, cresce: 1, volo: null, attesa: 0 };
});

const pappo = (() => {
  const f = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }), c = f.getContext('2d');
  c.translate(48, 78); c.strokeStyle = 'rgba(236,231,255,.8)'; c.lineWidth = 1.3; c.lineCap = 'round';
  for (let i = -7; i <= 7; i++) {
    const a = i / 7 * 1.12, l = 58 - Math.abs(i) * 1.6;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.sin(a) * l * .45, -Math.cos(a) * l * .62, Math.sin(a) * l, -Math.cos(a) * l); c.stroke();
  }
  return f;
})();

let capo = { x: 0, y: 0, r: 1 }, folata = 0, morso = 0;

function soffia() {
  scrivi(testo, pesca());
  folata = fermo.matches ? 0 : 1; spavento();
  const pronti = semi.filter(s => !s.volo && s.cresce > .9);
  for (let i = 0; i < 9 && pronti.length; i++) {
    const [s] = pronti.splice(Math.floor(Math.random() * pronti.length), 1);
    s.volo = { x: capo.x + s.x * capo.r, y: capo.y - s.y * capo.r, vx: 26 + Math.random() * 60, vy: -34 - Math.random() * 46, g: Math.atan2(s.x, s.y), f: Math.random() * 7, vita: 1, d: .085 + Math.random() * .05 };
  }
  // Quasi spoglio? Ricresce subito: non finisce mai.
  if (pronti.length < 24) semi.forEach(s => { s.attesa = Math.min(s.attesa, 2 + Math.random() * 3); });
}
bottone.onclick = soffia;

function seme(c, x, y, angolo, lungo, a) {
  c.save(); c.translate(x, y); c.rotate(angolo); c.globalAlpha = a;
  c.strokeStyle = 'rgba(214,206,250,.55)'; c.lineWidth = .7;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -lungo * .55); c.stroke();
  c.fillStyle = '#8b7fc4'; c.fillRect(-.8, -1, 1.6, 5);
  const l = lungo * .62; c.drawImage(pappo, -l / 2, -lungo * .55 - l * .81, l, l);
  c.restore();
}

pittori.cose = (c, W, H, t, dt, a) => {
  folata *= Math.exp(-dt * .9);
  const r = Math.min(W * .27, H * .17, 170), piede = { x: W * .5 - r * .25, y: H + 20 };
  const ondeggia = Math.sin(t * .55) * r * .07 + Math.sin(t * .21) * r * .06 + folata * r * .22 + Math.sin(t * 19) * morso * r * .012;
  const giu = (1 - a) * H * .28;
  capo = { x: W * .5 + ondeggia, y: H * .665 + giu, r };

  c.globalAlpha = a; c.lineCap = 'round';
  const g = c.createLinearGradient(0, capo.y, 0, H); g.addColorStop(0, '#9a8fd0'); g.addColorStop(1, '#1d1b4a');
  c.strokeStyle = g; c.lineWidth = Math.max(2, r * .026);
  c.beginPath(); c.moveTo(piede.x, piede.y + giu); c.quadraticCurveTo(W * .5 - r * .3, H * .84 + giu, capo.x, capo.y); c.stroke();

  c.globalCompositeOperation = 'lighter';
  const l = c.createRadialGradient(capo.x, capo.y, 0, capo.x, capo.y, r * 2.1);
  l.addColorStop(0, 'rgba(190,178,255,.26)'); l.addColorStop(1, 'rgba(150,140,240,0)');
  c.fillStyle = l; c.fillRect(capo.x - r * 2.1, capo.y - r * 2.1, r * 4.2, r * 4.2);
  c.globalCompositeOperation = 'source-over';

  const gira = t * .03, cg = Math.cos(gira), sg = Math.sin(gira), piega = ondeggia / r * .5;
  for (const s of semi) {
    if (s.volo) {
      const v = s.volo;
      v.vita = fermo.matches ? 0 : v.vita - v.d * dt;
      v.x += (v.vx + Math.sin(t * .9 + v.f) * 22) * dt; v.y += (v.vy + Math.cos(t * .7 + v.f) * 12) * dt;
      v.g += (.35 + Math.sin(t + v.f) * .25 - v.g) * Math.min(1, dt * .8);
      if (v.vita <= 0) { s.volo = null; s.cresce = 0; s.attesa = 6 + Math.random() * 16; continue; }
      seme(c, v.x, v.y, v.g, r * .52, a * Math.min(1, v.vita * 2.2));
      continue;
    }
    if (s.cresce < 1) {
      if (fermo.matches) s.cresce = 1;
      else if ((s.attesa -= dt) > 0) continue;
      else s.cresce = Math.min(1, s.cresce + dt * .22);
    }
    const x = s.x * cg + s.z * sg, z = s.z * cg - s.x * sg, lungo = Math.hypot(x, s.y);
    const nucleo = r * .09, k = s.cresce;
    seme(c, capo.x + x * nucleo, capo.y - s.y * nucleo, Math.atan2(x, s.y) + piega * .3, r * (.1 + .9 * lungo) * k, a * k * (.4 + .6 * (z * .5 + .5)));
  }
  c.globalAlpha = a; c.fillStyle = '#6f63ad'; c.beginPath(); c.arc(capo.x, capo.y, r * .085, 0, 7); c.fill();

  // innerHeight e non H: nel browser la barra degli indirizzi copre il fondo della tela.
  const s = r * .72, terra = Math.min(H, innerHeight) + (1 - a) * s, bocca = terra - s * .5;
  let u = 0, stelo = piede.x;
  while (u < 1 && (1 - u) ** 2 * (piede.y + giu) + 2 * u * (1 - u) * (H * .84 + giu) + u * u * capo.y > bocca) { u += .01; stelo = (1 - u) ** 2 * piede.x + 2 * u * (1 - u) * (W * .5 - r * .3) + u * u * capo.x; }
  morso = prato(c, W, terra, s, stelo, t, dt, fermo.matches, folata);
};

let entrata = false;
export function entra() {
  invita();
  if (!entrata) { entrata = true; scrivi(testo, 'Soffia! Qualcosa arriva~'); }
}
export function esce() {}
