import { leggi, tutti, metti, togli, ricorda, ricordo } from './dati.js';
import { inizi, mazzo } from './parole.js';
import { avviso, nonSalva } from './comune.js';

const quaderno = document.querySelector('.quaderno'), indice = document.getElementById('indice');
const area = document.getElementById('scrittura'), data = document.getElementById('data-pagina');
const stato = document.getElementById('stato-pagina'), elimina = document.getElementById('elimina-pensiero');
const inizio = mazzo(inizi);
const giorno = new Intl.DateTimeFormat('it', { day: 'numeric', month: 'long', year: 'numeric' });

let pagina = null, attesa = 0, dentro = false;

const conserva = p => p.testo.trim() ? metti('pensieri', { ...p }) : togli('pensieri', p.id);
// Se l'app è stata chiusa a metà di una parola, la copia lasciata in `sospeso` torna nel quaderno.
const sospeso = ricordo('sospeso');
const recupero = sospeso ? conserva(sospeso).then(() => ricorda('sospeso', null), nonSalva) : null;

async function mostraIndice() {
  const lista = (await tutti('pensieri')).sort((a, b) => b.creato - a.creato);
  indice.replaceChildren(...lista.map(p => {
    const li = document.createElement('li'), a = document.createElement('a'), q = document.createElement('time'), s = document.createElement('span');
    a.href = `#/pensieri/${p.id}`;
    if (p.id === pagina?.id) a.setAttribute('aria-current', 'page');
    q.textContent = giorno.format(p.creato); q.dateTime = new Date(p.creato).toISOString();
    s.textContent = p.testo.trim().split('\n')[0].slice(0, 120);
    a.append(q, s); li.append(a);
    return li;
  }));
  document.getElementById('indice-vuoto').hidden = lista.length > 0;
}

async function salva() {
  if (!attesa) return;
  clearTimeout(attesa); attesa = 0;
  const p = pagina;
  p.testo = area.value;
  try {
    await conserva(p);
    if (!attesa) ricorda('sospeso', null);
  } catch {
    clearTimeout(attesa); attesa = setTimeout(salva, 5000);
    stato.textContent = 'Non salvato';
    return nonSalva();
  }
  if (p !== pagina || !dentro) return;
  stato.textContent = p.testo.trim() ? 'Salvato' : '';
  elimina.hidden = !p.testo.trim();
  // Una pagina nuova prende il suo indirizzo appena esiste.
  if (location.hash !== `#/pensieri/${p.id}` && p.testo.trim()) history.replaceState(null, '', `#/pensieri/${p.id}`);
  mostraIndice();
}

area.addEventListener('input', () => {
  stato.textContent = '';
  clearTimeout(attesa);
  attesa = setTimeout(salva, 500);
});
function congeda() {
  if (!attesa) return;
  // IndexedDB potrebbe non fare in tempo prima della chiusura; localStorage scrive subito.
  ricorda('sospeso', { ...pagina, testo: area.value });
  salva();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) congeda(); });
addEventListener('pagehide', congeda);

document.getElementById('salva-pensiero').onclick = async () => {
  await salva();
  if (attesa) return; // salvataggio fallito: si resta sulla pagina
  if (area.value.trim()) avviso('La pagina è al sicuro nel quaderno.');
  location.hash = '#/pensieri';
};

elimina.onclick = async () => {
  clearTimeout(attesa); attesa = 0;
  const p = { ...pagina, testo: area.value };
  try { await togli('pensieri', p.id); } catch { return nonSalva(); }
  pagina = null;
  if (location.hash === '#/pensieri') entra(); else location.hash = '#/pensieri';
  avviso('Pagina eliminata.', 'Annulla', async () => {
    try { await metti('pensieri', p); } catch { return nonSalva(); }
    if (dentro) mostraIndice();
  });
};

export async function entra(id) {
  await recupero;
  await salva();
  dentro = true;
  // Se il salvataggio non riesce il testo resta sul foglio, invece di essere sostituito.
  if (attesa) return void (quaderno.dataset.vista = 'pagina');
  quaderno.dataset.vista = id ? 'pagina' : 'indice';
  let p;
  try { p = id && id !== 'nuovo' && await leggi('pensieri', id); } catch { nonSalva(); }
  if (id && id !== 'nuovo' && !p) return void location.replace('#/pensieri');
  const ora = Date.now();
  pagina = p || { id: String(ora), testo: '', creato: ora };
  area.value = pagina.testo; area.scrollTop = 0;
  area.placeholder = inizio();
  data.textContent = giorno.format(pagina.creato);
  stato.textContent = '';
  elimina.hidden = !p;
  mostraIndice().catch(() => {});
}
export function esce() { dentro = false; salva(); }
