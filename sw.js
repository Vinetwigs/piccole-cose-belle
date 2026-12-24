// Questo codice deve cambiare a ogni modifica dell'app: è ciò che fa arrivare la versione nuova a chi l'ha già installata.
// `node --test` si accorge se è rimasto indietro e scrive la riga giusta da incollare qui.
const VERSIONE = 'cielo-e1766c37';
const FILE = [
  './', 'style.css', 'manifest.webmanifest',
  'js/app.js', 'js/cielo.js', 'js/comune.js', 'js/conigli.js', 'js/costellazioni.js', 'js/custodia.js', 'js/dati.js', 'js/disegno.js', 'js/frequenze.js', 'js/parole.js', 'js/pensieri.js', 'js/soffione.js', 'js/umore.js', 'js/unisci.js',
  'font/alegreya.woff2', 'font/fell.woff2', 'font/fell-corsivo.woff2',
  'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-maschera-512.png',
];

self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))),
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('cielo-') && n !== VERSIONE).map(n => caches.delete(n)))).then(() => self.clients.claim()),
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const cerca = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSIONE).then(c => c.match(cerca, { ignoreVary: true })).then(r => r ?? fetch(e.request)));
});
