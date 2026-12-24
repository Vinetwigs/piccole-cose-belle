// Tutto resta qui: IndexedDB per pensieri e disegni, localStorage per le preferenze.
import { benvenuto } from './parole.js';

let nuovo = false;

const db = new Promise((si, no) => {
  const r = indexedDB.open('piccole-cose-belle', 1);
  r.onupgradeneeded = () => {
    nuovo = true;
    const ora = Date.now();
    r.result.createObjectStore('pensieri', { keyPath: 'id' }).add({ id: String(ora), testo: benvenuto, creato: ora });
    r.result.createObjectStore('disegni', { keyPath: 'id' });
  };
  r.onsuccess = () => si(r.result);
  r.onerror = () => no(r.error);
});

async function op(deposito, modo, fai) {
  const d = await db;
  return new Promise((si, no) => {
    const tx = d.transaction(deposito, modo);
    const r = fai(tx.objectStore(deposito));
    tx.oncomplete = () => si(r.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}

export const primoAvvio = db.then(() => nuovo, () => false);
export const leggi = (deposito, id) => op(deposito, 'readonly', s => s.get(id));
export const tutti = deposito => op(deposito, 'readonly', s => s.getAll());
export const togli = (deposito, id) => op(deposito, 'readwrite', s => s.delete(id));

let chiesto = false;
// Chiede al browser di non eliminare i dati quando manca spazio.
function proteggi() {
  if (!chiesto) { chiesto = true; navigator.storage?.persist?.().catch(() => {}); }
}
export async function metti(deposito, cosa) {
  await op(deposito, 'readwrite', s => s.put(cosa));
  proteggi();
}
// Aggiunge a più depositi in un'unica transazione: o entra tutto, o non cambia niente.
export async function mettiTutti(cose) {
  const d = await db;
  await new Promise((si, no) => {
    const tx = d.transaction(Object.keys(cose), 'readwrite');
    tx.oncomplete = si;
    tx.onerror = tx.onabort = () => no(tx.error);
    try { for (const n in cose) for (const x of cose[n]) tx.objectStore(n).add(x); } catch (e) { tx.abort(); no(e); }
  });
  proteggi();
}

export function ricorda(chiave, valore) {
  try { localStorage.setItem(chiave, JSON.stringify(valore)); } catch { /* preferenza non essenziale */ }
}
export function ricordo(chiave, altrimenti) {
  try { return JSON.parse(localStorage.getItem(chiave)) ?? altrimenti; } catch { return altrimenti; }
}
