// Suoni generati sul momento con Web Audio: nessun file, funzionano anche offline.
import { pittori } from './cielo.js';
import { ricorda, ricordo } from './dati.js';

const suoni = { mare: 'Mare di notte', pioggia: 'Pioggia sui vetri', carillon: 'Carillon lontano', respiro: 'Respiro della luna' };
const $ = id => document.getElementById(id);
const volume = $('volume'), suona = $('suona'), scorciatoia = $('suono-attivo');

let ax, bus, uscita, analisi, eco, rumore, attuale, sospendi;
let scelto = ricordo('suono', 'mare'), acceso = false;
if (!suoni[scelto]) scelto = 'mare';

const caso = (a, b) => a + Math.random() * (b - a);
const livello = () => (volume.value / 100) ** 1.6 * 1.3;

function prepara() {
  ax = new (window.AudioContext || window.webkitAudioContext)();
  // Su iPhone, altrimenti, l'interruttore laterale del silenzioso spegne anche questi suoni.
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  bus = ax.createGain(); analisi = ax.createAnalyser(); uscita = ax.createGain();
  const freno = ax.createDynamicsCompressor();
  analisi.fftSize = 1024; analisi.smoothingTimeConstant = .86;
  uscita.gain.value = livello();
  bus.connect(analisi).connect(uscita).connect(freno).connect(ax.destination);

  // Rumore rosa, stereo.
  const sr = ax.sampleRate;
  rumore = ax.createBuffer(2, sr * 9, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = rumore.getChannelData(ch); let a = 0, b = 0, e = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; e = .57 * e + w * 1.0526913;
      d[i] = (a + b + e + w * .1848) * .12;
    }
  }
  // Una stanza grande e lontana.
  const coda = ax.createBuffer(2, sr * 4.5, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = coda.getChannelData(ch); let z = 0;
    for (let i = 0; i < d.length; i++) { const k = i / d.length; z += ((Math.random() * 2 - 1) - z) * (.7 - k * .55); d[i] = z * (1 - k) ** 3.2; }
  }
  eco = ax.createConvolver(); eco.buffer = coda; eco.connect(bus);
}

const guadagno = (v, verso) => { const g = ax.createGain(); g.gain.value = v; g.connect(verso); return g; };
const filtro = (tipo, f, verso, q = .5) => { const n = ax.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; n.connect(verso); return n; };
const lato = (p, verso) => { if (!ax.createStereoPanner) return verso; const n = ax.createStereoPanner(); n.pan.value = p; n.connect(verso); return n; };

const soffio = (velocita, verso, vive) => { const n = ax.createBufferSource(); n.buffer = rumore; n.loop = true; n.playbackRate.value = velocita; n.connect(verso); n.start(0, caso(0, 8)); vive.push(n); };

// Ogni suono riceve l'uscita diretta, quella verso l'eco e una lista dove registrare le sorgenti da fermare.
const ricette = {
  mare(out, coda, vive) {
    const onda = (hz, quanto, dove, fase) => { const o = ax.createOscillator(), g = guadagno(quanto, dove); o.frequency.value = hz; o.connect(g); o.start(ax.currentTime + fase); vive.push(o); };
    for (const [hz, pan, fase] of [[.071, -.45, 0], [.053, .5, 3], [.094, 0, 7]]) {
      const g = guadagno(.3, lato(pan, out)), f = filtro('lowpass', 520, g);
      soffio(.55, f, vive); onda(hz, .24, g.gain, fase); onda(hz, 330, f.frequency, fase);
      const s = guadagno(.018, lato(pan * -1, out)), a = filtro('highpass', 2400, s);
      soffio(.9, a, vive); onda(hz, .017, s.gain, fase + 1.2);
    }
  },
  pioggia(out, coda, vive) {
    soffio(1, filtro('highpass', 1300, filtro('lowpass', 6800, guadagno(.3, out))), vive);
    soffio(.4, filtro('lowpass', 240, guadagno(.5, out)), vive);
    const riverbero = guadagno(.5, coda);
    let quando = ax.currentTime + 1;
    return fino => {
      for (; quando < fino; quando += caso(.03, .26)) {
        const o = ax.createOscillator(), dove = lato(caso(-.9, .9), out), g = guadagno(0, dove), f = caso(900, 3000), forte = caso(.004, .035);
        g.connect(riverbero);
        o.frequency.setValueAtTime(f * 1.25, quando); o.frequency.exponentialRampToValueAtTime(f, quando + .03);
        g.gain.setValueAtTime(0, quando); g.gain.linearRampToValueAtTime(forte, quando + .003); g.gain.exponentialRampToValueAtTime(.0001, quando + caso(.04, .1));
        o.connect(g); o.start(quando); o.stop(quando + .12);
      }
    };
  },
  carillon(out, coda) {
    const scala = [440, 493.88, 554.37, 659.26, 739.99, 880, 987.77, 1108.73, 1318.51];
    const riverbero = guadagno(1.5, coda);
    let quando = ax.currentTime + .6, passo = 4;
    const nota = (f, t0, forte) => {
      for (const [m, v, dura] of [[1, 1, 3.6], [3.01, .16, 1.1], [5.2, .05, .4]]) {
        const o = ax.createOscillator(), g = guadagno(0, out); g.connect(riverbero);
        o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(forte * v, t0 + .006); g.gain.exponentialRampToValueAtTime(.0001, t0 + dura);
        o.connect(g); o.start(t0); o.stop(t0 + dura + .1);
      }
    };
    return fino => {
      for (; quando < fino; quando += Math.random() < .2 ? caso(2.4, 4.2) : [.55, 1.1, 1.65][Math.floor(caso(0, 3))]) {
        passo = Math.min(8, Math.max(0, passo + Math.round(caso(-2.4, 2.4))));
        nota(scala[passo], quando, caso(.05, .1));
        if (Math.random() < .28) nota(scala[Math.max(0, passo - 3)] / 2, quando + .02, .07);
      }
    };
  },
  respiro(out, coda) {
    const accordi = [[110, 164.81, 246.94, 277.18], [92.5, 138.59, 220, 329.63], [73.42, 146.83, 220, 277.18], [82.41, 164.81, 207.65, 246.94]];
    const morbido = filtro('lowpass', 900, out); morbido.connect(guadagno(.9, coda));
    let quando = ax.currentTime + .1, n = 0;
    return fino => {
      for (; quando < fino; quando += 11) accordi[n++ % 4].forEach((f, i) => {
        const g = guadagno(0, lato((i - 1.5) * .35, morbido)), t0 = quando + i * .7;
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.075, t0 + 5); g.gain.linearRampToValueAtTime(0, t0 + 15);
        for (const scarto of [-5, 4]) {
          const o = ax.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = scarto;
          o.connect(g); o.start(t0); o.stop(t0 + 15.1);
        }
      });
    };
  },
};

function comincia() {
  const uscite = [guadagno(0, bus), guadagno(0, eco)], vive = [], programma = ricette[scelto](...uscite, vive);
  for (const { gain } of uscite) { gain.setValueAtTime(0, ax.currentTime); gain.linearRampToValueAtTime(1, ax.currentTime + 2.5); }
  // Le note vengono scritte in anticipo: il ritmo non dipende dai timer del browser.
  programma?.(ax.currentTime + 2.5);
  const giro = programma && setInterval(() => programma(ax.currentTime + 2.5), 700);
  return () => {
    clearInterval(giro);
    for (const { gain } of uscite) {
      const v = gain.value, ora = ax.currentTime;
      gain.cancelScheduledValues(ora); gain.setValueAtTime(v, ora); gain.setTargetAtTime(0, ora, .45);
    }
    setTimeout(() => { vive.forEach(n => n.stop()); uscite.forEach(n => n.disconnect()); }, 2600);
  };
}

export async function accendi() {
  if (acceso) return;
  acceso = true; aggiorna();
  if (!ax) prepara();
  clearTimeout(sospendi);
  await ax.resume();
  if (acceso && !attuale) attuale = comincia();
}
export function spegni() {
  acceso = false; aggiorna();
  attuale?.(); attuale = null;
  clearTimeout(sospendi);
  sospendi = setTimeout(() => ax?.suspend(), 5000);
}
function aggiorna() {
  suona.setAttribute('aria-label', acceso ? 'Metti in pausa' : 'Ascolta');
  suona.classList.toggle('acceso', acceso);
  scorciatoia.hidden = !acceso;
  $('suoni').querySelectorAll('input').forEach(i => { i.checked = i.value === scelto; });
}

$('suoni').append(...Object.entries(suoni).map(([valore, nome]) => {
  const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span');
  i.type = 'radio'; i.name = 'suono'; i.value = valore; s.textContent = nome;
  i.onchange = () => {
    scelto = valore; ricorda('suono', valore);
    if (attuale) { attuale(); attuale = comincia(); }
  };
  l.append(i, s);
  return l;
}));
volume.value = ricordo('volume', 55);
volume.oninput = () => { ricorda('volume', +volume.value); uscita?.gain.setTargetAtTime(livello(), ax.currentTime, .08); };
suona.onclick = () => acceso ? spegni() : accendi();
scorciatoia.onclick = spegni;
aggiorna();

// --- il mare che ascolta ---
const N = 30, BANDE = 40, storia = Array.from({ length: N * 3 }, () => new Float32Array(BANDE));
let dati, orologio = 0;
pittori.frequenze = (c, W, H, t, dt, a) => {
  orologio += dt;
  if (orologio > .033) {
    orologio = 0;
    const r = storia.pop(); storia.unshift(r);
    if (attuale) {
      dati ??= new Uint8Array(analisi.frequencyBinCount);
      analisi.getByteFrequencyData(dati);
      for (let i = 0; i < BANDE; i++) r[i] = (dati[2 + Math.floor((i / BANDE) ** 1.8 * 150)] / 255) ** 1.7;
    } else for (let i = 0; i < BANDE; i++) r[i] = storia[1][i] * .93;
  }
  const y0 = H * .46, largo = Math.min(W * .5, 430);
  const g = c.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, '#2b2869'); g.addColorStop(.3, '#171745'); g.addColorStop(1, '#090a22');
  const riga = c.createLinearGradient(W / 2 - Math.max(W * .5, largo), 0, W / 2 + Math.max(W * .5, largo), 0);
  [[0, .1], [.3, .32], [.44, .75], [.5, 1], [.56, .75], [.7, .32], [1, .1]].forEach(([p, f]) => riga.addColorStop(p, `rgba(${201 + 43 * f | 0},${191 + 50 * f | 0},${245 + 10 * f | 0},${f})`));
  c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, y0 + (1 - a) * H * .3, W, H);
  c.fillStyle = g; c.strokeStyle = riga; c.lineJoin = 'round';
  const passo = Math.max(4, W / 190);
  for (let i = 0; i < N; i++) {
    const k = i / (N - 1), y = y0 + (H - y0) * (.004 + k ** 1.75 * 1.02) + (1 - a) * H * .3, s = storia[i * 2 + 1], alto = (12 + k * 100) * (H / 850);
    const cresta = new Path2D();
    for (let x = -10; x <= W + 10; x += passo) {
      const u = (x - W / 2) / largo, b = Math.min(BANDE - 1.001, Math.abs(u) * BANDE * .92 + Math.sin(i * 1.9) * 1.5 + 2), j = Math.max(0, Math.floor(b)), f = Math.max(0, b - j);
      const suono = (s[j] * (1 - f) + s[Math.min(BANDE - 1, j + 1)] * f) * Math.exp(-u * u * 1.6);
      const quieto = Math.sin(x * .012 / (.4 + k) + t * .5 + i * i * 2.4) * (1 + k * 5) + Math.sin(x * .031 / (.4 + k) - t * .8 + i * i * 1.7) * (.5 + k * 2);
      cresta.lineTo(x, y - suono * alto * (.8 + .2 * Math.sin(x * .05 + i + t)) - quieto * Math.min(1, H / 850));
    }
    const acqua = new Path2D(cresta); acqua.lineTo(W + 10, H + 10); acqua.lineTo(-10, H + 10);
    c.globalAlpha = a * .82; c.fill(acqua);
    c.globalAlpha = a * (.28 + (1 - k) * .5); c.lineWidth = .7 + k * .9; c.stroke(cresta);
  }
};
