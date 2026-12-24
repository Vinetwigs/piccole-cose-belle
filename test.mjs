// node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { mazzo, umori, frasi, segreti, inizi, coseBelle } from './js/parole.js';
import { costellazione } from './js/costellazioni.js';
import { unisci } from './js/unisci.js';

const sw = readFileSync('sw.js', 'utf8');
const lista = sw.match(/const FILE = \[([^\]]+)\]/)[1].match(/'[^']+'/g).map(s => s.slice(1, -1)).sort();

test('ogni file dell’app è nella lista offline del service worker, e viceversa', () => {
  const veri = ['js', 'font', 'icone'].flatMap(d => readdirSync(d).filter(f => !f.endsWith('.txt')).map(f => `${d}/${f}`));
  assert.deepEqual(lista, ['./', 'style.css', 'manifest.webmanifest', ...veri].sort());
});

test('VERSIONE in sw.js corrisponde ai file di adesso', () => {
  const h = createHash('sha256');
  for (const f of lista) h.update(readFileSync(f === './' ? 'index.html' : f));
  const riga = `const VERSIONE = 'cielo-${h.digest('hex').slice(0, 8)}';`;
  assert.ok(sw.includes(riga), `L'app è cambiata. In sw.js metti questa riga al posto di quella attuale:\n\n${riga}\n`);
});

test('riportare una copia aggiunge soltanto', () => {
  const testo = x => x.t, qui = [{ id: '10', t: 'a' }, { id: '11', t: 'b' }];
  assert.deepEqual(unisci(qui, [{ id: '20', t: 'c' }], testo), [{ id: '20', t: 'c' }], 'nuovo');
  assert.deepEqual(unisci(qui, qui, testo), [], 'identico');
  const altra = [{ id: '10', t: 'a di prima' }], aggiunti = unisci(qui, altra, testo);
  assert.deepEqual(aggiunti, [{ id: '12', t: 'a di prima' }], 'in conflitto: primo id libero');
  assert.deepEqual(unisci([...qui, ...aggiunti], altra, testo), [], 'ripetuto: nessun doppione');
});

test('ogni umore ha la sua costellazione, il suo cielo e almeno 25 frasi; nessuna frase si ripete in tutta l’app', () => {
  const tempi = readFileSync('js/cielo.js', 'utf8').match(/const tempi = \{([\s\S]*?)\n\};/)[1], tutte = [...frasi, ...segreti, ...inizi, ...coseBelle];
  for (const [chiave, { frasi }] of Object.entries(umori)) {
    assert.ok(costellazione(chiave) && tempi.includes(`  ${chiave}: {`), chiave);
    assert.ok(frasi.length >= 25, `${chiave}: ${frasi.length}`);
    tutte.push(...frasi);
  }
  assert.deepEqual(tutte.filter((f, i) => tutte.indexOf(f) !== i), []);
});

test('sulla collina ognuno fa la sua parte, e con il movimento ridotto nessuno si muove', async () => {
  globalThis.Path2D ??= class {};
  const { astra, galileo, vivi, disturba, cambiaAnimo } = await import('./js/conigli.js');
  const passa = (s, fermo, guarda = () => {}) => { for (let i = 0; i < s * 60; i++) { vivi(1 / 60, fermo); guarda(); } };
  const nascosto = () => galileo.y < 3 && galileo.x < 10, dove = () => [astra.x, astra.y, astra.su, astra.verso, galileo.x, galileo.y, galileo.su, galileo.verso];

  passa(19); assert.ok(nascosto(), 'all’inizio Galileo è dietro la casetta');
  passa(11); assert.ok(galileo.x > 14, 'dopo un po’ di tranquillità spunta');
  disturba(); passa(6); assert.ok(nascosto(), 'a un tocco torna dietro');

  let giri = 0, min = 0, max = 0;
  cambiaAnimo('gioia', false); passa(20, false, () => { giri += !!galileo.salto?.giro; assert.ok(!astra.salto?.giro); min = Math.min(min, astra.x); max = Math.max(max, astra.x); });
  assert.ok(giri > 100 && max - min > 60, 'gioia: Galileo fa il binky, Astra corre in giro');
  cambiaAnimo('solitudine', true); passa(12); assert.ok(Math.abs(astra.x - galileo.x) < 12 && astra.y > 3 && galileo.y > 3, 'solitudine: vicini, davanti alla finestra');
  cambiaAnimo('rabbia', false); passa(12); assert.ok(nascosto() && astra.x - galileo.x < 18, 'rabbia: lui dietro la casetta, lei accanto');

  for (const n of [null, 'gioia', 'rabbia', 'solitudine']) { cambiaAnimo(n, true); vivi(0, true); const prima = dove(); passa(60, true); assert.deepEqual(dove(), prima, `${n}: fermi`); }
});

test('al soffione vengono circa una volta su dieci', async () => {
  globalThis.Path2D ??= class {};
  const { invita } = await import('./js/conigli.js');
  let volte = 0;
  for (let i = 0; i < 20000; i++) volte += invita();
  assert.ok(volte > 1700 && volte < 2300, `${volte} su 20000`);
});

test('il mazzo mostra tutte le frasi prima di ripeterne una, e mai due volte di fila', () => {
  const carte = ['a', 'b', 'c', 'd'], pesca = mazzo(carte);
  let prima;
  for (let giro = 0; giro < 300; giro++) {
    const viste = carte.map(() => { const x = pesca(); assert.notEqual(x, prima); return prima = x; });
    assert.deepEqual(viste.sort(), carte);
  }
});
