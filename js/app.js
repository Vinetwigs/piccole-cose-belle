import * as cielo from './cielo.js';
import { frasi, segreti, mazzo } from './parole.js';
import { costellazione } from './costellazioni.js';
import { scrivi } from './comune.js';
import * as pensieri from './pensieri.js';
import * as creativo from './disegno.js';
import * as cose from './soffione.js';
import * as sento from './umore.js';
import * as custodia from './custodia.js';
import './frequenze.js';

const $ = id => document.getElementById(id);
const nomi = { casa: 'Piccole cose belle', pensieri: 'I miei pensieri', creativo: 'Il mio spazio creativo', frequenze: 'Frequenze', cose: 'Piccole cose belle', sento: 'Come mi sento', custodia: 'Copia di sicurezza' };
const moduli = { pensieri, creativo, cose, sento, custodia };
const casa = $('casa'), luna = $('luna'), frase = $('frase'), torna = $('torna');

for (const a of casa.querySelectorAll('nav a')) a.insertAdjacentHTML('afterbegin', costellazione(a.dataset.figura));

// --- frasi del cielo e segreti della luna ---
const pescaFrase = mazzo(frasi), pescaSegreto = mazzo(segreti);
let prossima;
function nuovaFrase() {
  clearTimeout(prossima);
  frase.ariaLive = 'off'; frase.classList.remove('segreta');
  scrivi(frase, pescaFrase());
  prossima = setTimeout(nuovaFrase, 45000);
}
luna.onclick = () => {
  clearTimeout(prossima);
  frase.ariaLive = 'polite'; frase.classList.add('segreta');
  scrivi(frase, pescaSegreto());
  cielo.battito();
  prossima = setTimeout(nuovaFrase, 14000);
};

// --- passaggi: si vola verso la costellazione toccata ---
const centro = el => {
  let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
  for (let n = el; n && n !== casa; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x, y };
};
let qui;
function rotta() {
  let [, nome = 'casa', resto] = location.hash.split('/');
  if (!(nome in nomi)) nome = 'casa';
  const prima = qui; qui = nome;

  if (nome !== prima) {
    clearTimeout(prossima);
    moduli[prima]?.esce();
    const stella = casa.querySelector(`nav a[href="#/${nome}"]`);
    const da = stella && centro(stella);
    if (da) casa.style.transformOrigin = `${da.x}px ${da.y}px`;
    cielo.vai(nome, da);
    document.querySelectorAll('.stanza').forEach(s => s.classList.toggle('attiva', s.id === nome));
    document.title = nome === 'casa' ? nomi.casa : `${nomi[nome]} · Piccole cose belle`;
    if (nome === 'casa') nuovaFrase();
  }
  moduli[nome]?.entra(resto);

  torna.hidden = nome === 'casa';
  torna.href = resto ? `#/${nome}` : '#/';
  torna.textContent = !resto ? 'Il cielo' : nome === 'pensieri' ? 'Le pagine' : 'Il foglio';
  // Chi usa tastiera o lettore di schermo si ritrova all'inizio della stanza, o sulla stella da cui era partito.
  if (prima && nome !== prima) (nome === 'casa' ? casa.querySelector(`nav a[href="#/${prima}"]`) : $(nome).querySelector('h2'))?.focus({ preventScroll: true });
}

function posa() {
  cielo.misura();
  const { x, y } = centro(luna);
  cielo.posaLuna(x, y, luna.offsetWidth / 2);
}
let attesa;
addEventListener('resize', () => {
  // La tastiera del telefono restringe la finestra: non è un motivo per ridipingere il cielo.
  if (document.activeElement?.matches('textarea') && innerWidth === larga) return;
  clearTimeout(attesa); attesa = setTimeout(() => { larga = innerWidth; posa(); }, 160);
});
let larga = innerWidth;

posa();
rotta();
addEventListener('hashchange', rotta);
cielo.accendi();
document.documentElement.classList.add('pronto');

navigator.serviceWorker?.register('sw.js').catch(e => console.warn('Offline non disponibile:', e));
