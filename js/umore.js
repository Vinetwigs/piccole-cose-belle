import { umore } from './cielo.js';
import { umori, mazzo } from './parole.js';
import { costellazione } from './costellazioni.js';
import { scrivi } from './comune.js';

// Lo stato d'animo non viene salvato da nessuna parte: cambia il cielo, e basta.
const $ = id => document.getElementById(id);
const stanza = $('sento'), figure = $('umori'), figura = $('umore-figura'), testo = $('umore-testo'), quiete = $('cielo-quieto');
let ultimo;

function mostra(nome) {
  stanza.classList.toggle('scelto', !!nome);
  figure.inert = !!nome; $('umore-risposta').inert = !nome;
}

figure.append(...Object.entries(umori).map(([chiave, { nome, frasi }]) => {
  const pesca = mazzo(frasi);
  const li = document.createElement('li'), b = document.createElement('button');
  b.innerHTML = costellazione(chiave) + `<span>${nome}</span>`;
  b.onclick = () => {
    ultimo = b;
    umore(chiave);
    figura.innerHTML = costellazione(chiave);
    testo.textContent = ''; scrivi(testo, pesca());
    quiete.hidden = false;
    mostra(chiave);
    $('umore-altro').focus({ preventScroll: true });
  };
  li.append(b);
  return li;
}));
$('umore-altro').onclick = () => { mostra(null); ultimo?.focus({ preventScroll: true }); };
quiete.onclick = () => { umore(null); quiete.hidden = true; figure.querySelector('button').focus({ preventScroll: true }); };
mostra(null);

export function entra() { mostra(null); }
export function esce() {}
