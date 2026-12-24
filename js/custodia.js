// La copia di sicurezza: una pagina .html che si legge anche senza l'app, e che l'app sa riportare indietro.
import { tutti, mettiTutti, ricorda, ricordo } from './dati.js';
import { benvenuto } from './parole.js';
import { avviso, nonSalva, scaricaFile } from './comune.js';
import { unisci } from './unisci.js';

const FORMATO = 'piccole-cose-belle-1', PNG = 'data:image/png;base64,';
const $ = id => document.getElementById(id);
const prepara = $('copia-prepara'), pronta = $('copia-pronta'), condividi = $('copia-condividi'), scegli = $('copia-file');
const giorno = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'long', year: 'numeric' });
const quanti = (p, d) => [p && `${p} ${p === 1 ? 'pensiero' : 'pensieri'}`, d && `${d} ${d === 1 ? 'disegno' : 'disegni'}`].filter(Boolean).join(' e ');
const STILE = '<style>body{max-width:40em;margin:auto;padding:2em 1.2em;background:#0d1036;color:#f4f1ff;font:1.1em/1.6 Georgia,serif}time,figcaption{color:#c9bff5;font-style:italic}article{margin:0 0 3em}article div{white-space:pre-wrap;overflow-wrap:anywhere}figure{margin:0 0 3em}img{max-width:100%;background:#141641;border-radius:6px}</style>';
let copia;

const inUrl = blob => new Promise((si, no) => {
  const r = new FileReader();
  r.onload = () => si(r.result); r.onerror = () => no(r.error);
  r.readAsDataURL(blob);
});

async function crea() {
  const pensieri = (await tutti('pensieri')).sort((a, b) => a.creato - b.creato);
  // Il foglio non ancora salvato entra come un disegno di adesso.
  const disegni = (await tutti('disegni')).filter(d => d.id !== 'bozza' || d.daCustodire)
    .map(d => d.id === 'bozza' ? { ...d, id: String(Date.now()) } : d);

  const doc = document.implementation.createHTMLDocument('Piccole cose belle');
  // Solo textContent: quello che è stato scritto non diventa mai HTML.
  const metti = (dove, tag, testo = '', dati = {}) => {
    const e = doc.createElement(tag);
    e.textContent = testo; Object.assign(e.dataset, dati); dove.append(e);
    return e;
  };
  doc.documentElement.lang = 'it'; doc.documentElement.dataset.formato = FORMATO;
  doc.head.insertAdjacentHTML('afterbegin', '<meta charset="utf-8"><meta name="viewport" content="width=device-width">');
  metti(doc.body, 'h1', 'Piccole cose belle');
  for (const p of pensieri) {
    const a = metti(doc.body, 'article', '', { id: p.id, creato: p.creato });
    metti(a, 'time', giorno.format(p.creato)); metti(a, 'div', p.testo);
  }
  for (const d of disegni) {
    const f = metti(doc.body, 'figure', '', { id: d.id });
    metti(f, 'img').setAttribute('src', await inUrl(d.blob)); metti(f, 'figcaption', giorno.format(+d.id));
  }
  // In fondo apposta: se manca, il file è arrivato a metà.
  metti(doc.body, 'footer', `Copia del ${giorno.format(Date.now())}`);
  const nome = `piccole-cose-belle-${new Date().toLocaleDateString('sv')}.html`;
  return { file: new File(['<!DOCTYPE html>\n', doc.documentElement.outerHTML.replace('</head>', STILE + '</head>')], nome, { type: 'text/html' }), conto: quanti(pensieri.length, disegni.length) };
}

// Il file arriva da fuori: si controlla tutto prima di toccare qualunque cosa.
async function leggiCopia(file) {
  const doc = new DOMParser().parseFromString(await file.text(), 'text/html');
  const esigi = vero => { if (!vero) throw new Error('copia non valida'); };
  esigi(doc.documentElement.dataset.formato === FORMATO && doc.querySelector('footer'));
  const id = e => { esigi(/^\d{1,15}$/.test(e.dataset.id)); return e.dataset.id; };
  const pensieri = [...doc.querySelectorAll('article')].map(a => {
    const creato = +a.dataset.creato, testo = a.querySelector('div').textContent;
    esigi(a.dataset.creato && !isNaN(new Date(creato)) && testo.trim());
    return { id: id(a), testo, creato };
  });
  const disegni = [];
  for (const f of doc.querySelectorAll('figure')) {
    const url = f.querySelector('img').getAttribute('src');
    esigi(url.startsWith(PNG));
    const blob = new Blob([Uint8Array.from(atob(url.slice(PNG.length)), x => x.charCodeAt(0))], { type: 'image/png' });
    (await createImageBitmap(blob)).close();
    disegni.push({ id: id(f), blob, url });
  }
  return { pensieri, disegni };
}

async function riporta(file) {
  let arrivo;
  try { arrivo = await leggiCopia(file); } catch { return avviso('Questo file non è una copia, oppure è rovinato. Non ho cambiato nulla.'); }
  try {
    const qui = await tutti('pensieri');
    const quadri = await Promise.all((await tutti('disegni')).map(async d => ({ id: d.id, url: await inUrl(d.blob) })));
    // Su un telefono nuovo la pagina di benvenuto c'è già: una basta.
    const accolta = qui.some(p => p.testo === benvenuto);
    const pensieri = unisci(qui, arrivo.pensieri.filter(p => !accolta || p.testo !== benvenuto), p => p.testo);
    const disegni = unisci(quadri, arrivo.disegni, d => d.url).map(({ id, blob }) => ({ id, blob }));
    await mettiTutti({ pensieri, disegni });
    avviso(pensieri.length + disegni.length ? `Di nuovo al loro posto: ${quanti(pensieri.length, disegni.length)}.` : 'Era già tutto qui.');
  } catch { nonSalva(); }
}

function ultima() {
  const quando = ricordo('copia');
  $('copia-ultima').textContent = quando ? `L’ultima copia è del ${giorno.format(quando)}.` : '';
}
function fatta() { ricorda('copia', Date.now()); ultima(); }

prepara.onclick = async () => {
  prepara.disabled = true;
  try {
    copia = await crea();
    const mega = copia.file.size / 1e6;
    $('copia-conto').textContent = `${copia.conto || 'Ancora nessun contenuto'}, ${mega < .1 ? 'meno di 0,1' : mega.toLocaleString('it', { maximumFractionDigits: 1 })} MB.`;
    condividi.hidden = !navigator.canShare?.({ files: [copia.file] });
    pronta.hidden = false;
  } catch { avviso('Non riesco a preparare la copia.'); }
  prepara.disabled = false;
};
condividi.onclick = async () => {
  try { await navigator.share({ files: [copia.file] }); fatta(); }
  catch (e) { if (e.name !== 'AbortError') avviso('Non riesco a condividerla. Prova a salvarla sul dispositivo.'); }
};
$('copia-salva').onclick = () => { scaricaFile(copia.file, copia.file.name); fatta(); };
scegli.onchange = async () => {
  const [file] = scegli.files;
  if (!file) return;
  scegli.disabled = true;
  await riporta(file);
  scegli.value = ''; scegli.disabled = false;
};

// A ogni ingresso si riparte: una copia preparata prima potrebbe non avere le ultime pagine.
export function entra() { copia = null; pronta.hidden = true; ultima(); }
export function esce() {}
