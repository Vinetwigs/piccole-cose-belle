import { leggi, tutti, metti, togli, primoAvvio, ricorda, ricordo } from './dati.js';
import { avviso, nonSalva, scaricaFile } from './comune.js';

const CARTA = '#141641';
const colori = [['#f4f1ff', 'bianco lunare'], ['#c9bff5', 'lavanda'], ['#9b82ea', 'viola'], ['#5f7bee', 'indaco'], ['#8fd6ee', 'acqua'], ['#a9dcbc', 'salvia'], ['#f8cf9e', 'lume'], ['#f3a6c6', 'rosa']];
const MAX_ANNULLA = 40;

const $ = id => document.getElementById(id);
const tela = $('tela'), c = tela.getContext('2d'), posto = $('posto-tela'), raccolta = $('raccolta');
const misura = $('misura'), punta = $('punta'), gomma = $('gomma'), annulla = $('annulla'), altro = $('altro-colore');

// Il foglio è fatto di `base` (tratti ormai fissati, o un disegno riaperto) più gli ultimi tratti, annullabili.
let base = document.createElement('canvas'), basePiena = false, tratti = [], tratto = null;
let origine = null, daCustodire = false, attesaBozza = 0, pronto;
let colore = ricordo('colore', colori[0][0]), gommaAttiva = false;

function segmento(x, s, i) {
  const [a, b, d] = [s.p[Math.max(0, i - 2)], s.p[Math.max(0, i - 1)], s.p[i]];
  x.globalCompositeOperation = s.gomma ? 'destination-out' : 'source-over';
  x.strokeStyle = x.fillStyle = s.colore; x.lineCap = x.lineJoin = 'round';
  x.lineWidth = Math.max(.6, s.grande * d[2]);
  if (!i) { x.beginPath(); x.arc(d[0], d[1], x.lineWidth / 2, 0, 7); return x.fill(); }
  x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  x.quadraticCurveTo(b[0], b[1], (b[0] + d[0]) / 2, (b[1] + d[1]) / 2);
  x.stroke();
}
function stendi(x, s) {
  if (s.svuota) return x.clearRect(0, 0, tela.width, tela.height);
  s.p.forEach((_, i) => segmento(x, s, i));
}
function ridisegna() {
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, tela.width, tela.height);
  c.drawImage(base, 0, 0);
  tratti.forEach(s => stendi(c, s));
  annulla.disabled = !tratti.length;
}
function pieno() {
  const i = tratti.findLastIndex(s => s.svuota);
  return i < 0 ? basePiena || tratti.length > 0 : i < tratti.length - 1;
}
function aggiungi(s) {
  tratti.push(s);
  if (tratti.length > MAX_ANNULLA) {
    const vecchio = tratti.shift();
    stendi(base.getContext('2d'), vecchio);
    basePiena = !vecchio.svuota;
  }
  cambiato();
}
function cambiato() {
  annulla.disabled = !tratti.length;
  daCustodire = true;
  clearTimeout(attesaBozza);
  attesaBozza = setTimeout(salvaBozza, 700);
}

function preparaFoglio(w, h, immagine) {
  tela.width = base.width = w; tela.height = base.height = h;
  tela.style.aspectRatio = `${w} / ${h}`;
  tratti = []; basePiena = !!immagine;
  if (immagine) base.getContext('2d').drawImage(immagine, 0, 0);
  ridisegna(); adatta();
}
function foglioBianco() {
  const d = Math.min(devicePixelRatio || 1, 2);
  origine = null; daCustodire = false;
  preparaFoglio(Math.round(Math.max(240, posto.clientWidth) * d), Math.round(Math.max(240, posto.clientHeight) * d));
}
// Il foglio mantiene le sue proporzioni anche se lo schermo ruota: il disegno non si perde e non si deforma.
function adatta() {
  const k = Math.min(posto.clientWidth / tela.width, posto.clientHeight / tela.height);
  if (k > 0) { tela.style.width = `${tela.width * k}px`; tela.style.height = `${tela.height * k}px`; }
}
new ResizeObserver(adatta).observe(posto);

const inBlob = () => new Promise((si, no) => tela.toBlob(b => b ? si(b) : no(new Error('toBlob')), 'image/png'));

async function salvaBozza() {
  if (!attesaBozza) return;
  clearTimeout(attesaBozza); attesaBozza = 0;
  try {
    if (pieno()) await metti('disegni', { id: 'bozza', blob: await inBlob(), origine, daCustodire });
    else await togli('disegni', 'bozza');
  } catch { nonSalva(); }
}
async function custodisci() {
  if (!pieno()) return false;
  const id = origine ??= String(Date.now());
  daCustodire = false; // prima di attendere: un tratto fatto nel frattempo deve contare
  try { await metti('disegni', { id, blob: await inBlob() }); } catch (e) { daCustodire = true; throw e; }
  clearTimeout(attesaBozza); attesaBozza = 1;
  await salvaBozza();
  return true;
}
async function riapri({ id, blob, origine: o, daCustodire: d }) {
  const img = await createImageBitmap(blob);
  preparaFoglio(img.width, img.height, img);
  origine = id === 'bozza' ? o : id; daCustodire = !!d;
}

// --- mano ---
function punto(e) {
  const r = tela.getBoundingClientRect();
  const forza = e.pointerType === 'pen' ? .25 + e.pressure * 1.25 : 1;
  return [(e.clientX - r.left) * tela.width / r.width, (e.clientY - r.top) * tela.height / r.height, forza];
}
tela.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  // La penna ha la precedenza sul palmo appoggiato.
  if (tratto) { if (e.pointerType !== 'pen' || tratto.tipo === 'pen') return; tratto = null; ridisegna(); }
  try { tela.setPointerCapture(e.pointerId); } catch { /* il puntatore può essere già sollevato */ }
  const scala = tela.width / tela.getBoundingClientRect().width;
  tratto = { id: e.pointerId, tipo: e.pointerType, colore, gomma: gommaAttiva, grande: misura.value * scala, p: [punto(e)] };
  segmento(c, tratto, 0);
});
tela.addEventListener('pointermove', e => {
  if (e.pointerId !== tratto?.id) return;
  const eventi = e.getCoalescedEvents?.() ?? [];
  for (const q of eventi.length ? eventi : [e]) { tratto.p.push(punto(q)); segmento(c, tratto, tratto.p.length - 1); }
});
const alza = e => {
  if (e.pointerId !== tratto?.id) return;
  const { p, colore, gomma, grande } = tratto;
  p.push(p.at(-1)); segmento(c, tratto, p.length - 1); // chiude l'ultima mezza curva
  tratto = null;
  aggiungi({ p, colore, gomma, grande });
};
tela.addEventListener('pointerup', alza);
tela.addEventListener('pointercancel', alza);

// --- strumenti ---
function aggiornaStrumenti() {
  $('colori').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !gommaAttiva && b.value === colore));
  altro.parentElement.classList.toggle('scelto', !gommaAttiva && !colori.some(([x]) => x === colore));
  altro.parentElement.style.setProperty('--colore', altro.value);
  gomma.setAttribute('aria-pressed', gommaAttiva);
  punta.style.setProperty('--misura', `${Math.min(34, misura.value)}px`);
  punta.style.setProperty('--colore', gommaAttiva ? 'transparent' : colore);
}
function scegli(x) { colore = x; gommaAttiva = false; ricorda('colore', x); aggiornaStrumenti(); }
$('colori').prepend(...colori.map(([valore, nome]) => {
  const b = document.createElement('button');
  b.type = 'button'; b.value = valore; b.className = 'colore'; b.title = nome; b.setAttribute('aria-label', nome);
  b.style.setProperty('--colore', valore);
  b.onclick = () => scegli(valore);
  return b;
}));
if (!colori.some(([x]) => x === colore)) altro.value = colore;
altro.oninput = () => scegli(altro.value);
altro.onclick = () => scegli(altro.value);
misura.value = ricordo('tratto', 5);
misura.oninput = () => { ricorda('tratto', +misura.value); aggiornaStrumenti(); };
gomma.onclick = () => { gommaAttiva = !gommaAttiva; aggiornaStrumenti(); };
function indietro() { if (tratti.pop()) { ridisegna(); cambiato(); } }
annulla.onclick = indietro;
$('svuota').onclick = () => { if (pieno()) { aggiungi({ svuota: true }); ridisegna(); } };
$('salva-disegno').onclick = async () => {
  try { avviso(await custodisci() ? 'Il disegno è nella raccolta.' : 'Il foglio è ancora vuoto.'); } catch { nonSalva(); }
};
$('nuovo-foglio').onclick = async () => {
  // Niente domande: quello che c'era finisce da solo nella raccolta.
  try { if (daCustodire && await custodisci()) avviso('Il disegno di prima è nella raccolta.'); } catch { return nonSalva(); }
  foglioBianco();
  attesaBozza = 1; salvaBozza();
};
document.addEventListener('keydown', e => {
  if (inTela && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); indietro(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) salvaBozza(); });

// --- raccolta ---
let indirizzi = [];
const giorno = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'long' });
async function mostraRaccolta() {
  const lista = (await tutti('disegni')).filter(d => d.id !== 'bozza').sort((a, b) => b.id - a.id);
  indirizzi.forEach(URL.revokeObjectURL);
  indirizzi = lista.map(d => URL.createObjectURL(d.blob));
  $('raccolta-vuota').hidden = lista.length > 0;
  $('disegni').replaceChildren(...lista.map((d, i) => {
    const quando = giorno.format(+d.id), li = document.createElement('li');
    const apri = document.createElement('button'), img = new Image(), riga = document.createElement('div'), nota = document.createElement('span');
    apri.className = 'quadro'; apri.setAttribute('aria-label', `Riapri il disegno del ${quando}`);
    img.src = indirizzi[i]; img.alt = ''; apri.append(img);
    apri.onclick = async () => {
      try { if (daCustodire) await custodisci(); await riapri(d); } catch { return nonSalva(); }
      attesaBozza = 1; salvaBozza();
      location.hash = '#/creativo';
    };
    nota.textContent = quando;
    const tasto = (testo, fai) => { const b = document.createElement('button'); b.className = 'tasto'; b.textContent = testo; b.onclick = fai; return b; };
    riga.append(nota, tasto('Scarica', () => scarica(d)), tasto('Elimina', () => elimina(d)));
    li.append(apri, riga);
    return li;
  }));
}
async function elimina(d) {
  try {
    await togli('disegni', d.id);
    if (origine === d.id) {
      if (daCustodire) origine = null; else foglioBianco();
      attesaBozza = 1; await salvaBozza();
    }
    await mostraRaccolta();
  } catch { return nonSalva(); }
  avviso('Disegno eliminato.', 'Annulla', async () => {
    try { await metti('disegni', d); await mostraRaccolta(); } catch { nonSalva(); }
  });
}
async function scarica(d) {
  const img = await createImageBitmap(d.blob), f = document.createElement('canvas');
  f.width = img.width; f.height = img.height;
  const x = f.getContext('2d'); x.fillStyle = CARTA; x.fillRect(0, 0, f.width, f.height); x.drawImage(img, 0, 0);
  f.toBlob(b => scaricaFile(b, `disegno-${new Date(+d.id).toISOString().slice(0, 10)}.png`));
}

// Il primo disegno, già appeso: una barca sotto la luna.
async function primoDisegno() {
  const f = document.createElement('canvas'), x = f.getContext('2d'), w = f.width = 900, h = f.height = 1180;
  const linea = (colore, grande, n, fn) => {
    const s = { colore, grande, p: Array.from({ length: n + 1 }, (_, i) => { const [a, b] = fn(i / n); return [a + Math.sin(i * 1.7) * 1.4, b + Math.cos(i * 2.3) * 1.4, .8 + .3 * Math.sin(i * .6)]; }) };
    s.p.forEach((_, i) => segmento(x, s, i));
  };
  for (let i = 0; i < 17; i++) linea('#f4f1ff', 9, 40, k => [620 + Math.cos(k * 6.4) * (6 + i * 6), 270 + Math.sin(k * 6.4) * (6 + i * 6)]);
  linea('#c9bff5', 4, 60, k => [620 + Math.cos(k * 6.3 - .5) * 150, 270 + Math.sin(k * 6.3 - .5) * 150]);
  for (let i = 0; i < 9; i++) {
    const y = 800 + i * 40, col = ['#5f7bee', '#9b82ea', '#c9bff5'][i % 3];
    linea(col, 5 + i * .6, 70, k => [60 + k * 780, y + Math.sin(k * (15 - i) + i * 1.4) * (8 + i * 1.6)]);
  }
  for (let i = 0; i < 11; i++) linea('#f4f1ff', 4, 8, k => [620 - 60 + Math.sin(i * 2.1) * 26 + k * (120 - i * 4), 806 + i * 31]);
  linea('#f8cf9e', 10, 26, k => [240 + k * 220, 740 + Math.sin(k * Math.PI) * 62]);
  linea('#f8cf9e', 10, 12, k => [236 + k * 228, 740]);
  linea('#f4f1ff', 7, 14, k => [345, 738 - k * 240]);
  linea('#c9bff5', 7, 16, k => [352 + Math.sin(k * Math.PI * .5) * 96, 502 + k * 208]);
  linea('#c9bff5', 7, 10, k => [448 - k * 96, 712]);
  linea('#c9bff5', 5, 16, k => [337 - Math.sin(k * Math.PI * .5) * 66, 540 + k * 170]);
  linea('#c9bff5', 5, 8, k => [272 + k * 66, 712]);
  for (const [a, b, r] of [[150, 160, 13], [300, 300, 8], [420, 130, 9], [120, 420, 8], [790, 520, 11], [240, 90, 6], [520, 440, 6], [800, 110, 8], [470, 300, 5]]) {
    linea('#f4f1ff', 4, 4, k => [a - r + k * 2 * r, b]); linea('#f4f1ff', 4, 4, k => [a, b - r + k * 2 * r]);
  }
  const blob = await new Promise(si => f.toBlob(si));
  await metti('disegni', { id: String(Date.now()), blob });
}

async function avvia() {
  // Se una copia è già stata riportata, la barca c'è già.
  if (await primoAvvio && !(await tutti('disegni')).length) await primoDisegno().catch(() => {});
  foglioBianco();
  aggiornaStrumenti();
  const bozza = await leggi('disegni', 'bozza').catch(() => null);
  if (bozza) await riapri(bozza).catch(() => {});
}

let inTela = false;
export async function entra(vista) {
  const nellaRaccolta = vista === 'raccolta';
  inTela = !nellaRaccolta;
  $('studio').hidden = nellaRaccolta; raccolta.hidden = !nellaRaccolta;
  await (pronto ??= avvia());
  if (nellaRaccolta) return mostraRaccolta().catch(nonSalva);
  if (!pieno() && !tratti.length) foglioBianco(); // un foglio vuoto prende la misura dello schermo di adesso
  adatta();
}
export function esce() { inTela = false; salvaBozza(); }
