// Astra e Galileo. Sono una sorpresa: nessun testo, etichetta o menu deve annunciarli.
const TAU = Math.PI * 2;
const caso = (a, b) => a + Math.random() * (b - a);

// --- come sono fatti, dalla loro foto: di profilo, verso destra; il corpo è lungo 1 e l'origine sta tra le zampe ---
const pelo = {
  astra: { su: '#f7f4ff', giu: '#aba1d3', ombra: 'rgba(122,110,176,.5)' },
  galileo: { su: '#b5a7ae', giu: '#65596d', ombra: 'rgba(48,38,62,.4)' },
};
const NERO = '#211e36';
const corpo = new Path2D('M-.38-.05C-.56-.17-.53-.6-.17-.63C.03-.64.14-.55.3-.5C.42-.4.41-.16.28-.06C.12-.01-.22 0-.38-.05Z');
const dorso = new Path2D('M-.47-.3C-.46-.5-.34-.62-.17-.63C.0-.64.1-.58.2-.54');
// Astra: posteriore nero, sella sulla schiena, fianco bianco nel mezzo, schizzi verso la zampa davanti.
const macchie = new Path2D('M-.6-.7L-.37-.7C-.33-.62-.4-.58-.36-.5C-.34-.45-.4-.42-.37-.36C-.35-.3-.38-.27-.33-.22C-.29-.2-.27-.15-.31-.1C-.33-.05-.4-.04-.42 0L-.6 0ZM-.29-.7L.04-.7C.06-.62.0-.6.0-.54C-.01-.48-.06-.52-.08-.46C-.1-.41-.15-.43-.17-.48C-.2-.52-.23-.46-.26-.5C-.28-.55-.25-.6-.29-.7ZM.1-.58L.19-.56C.21-.5.2-.46.16-.43C.12-.45.1-.5.1-.58ZM.05-.27C.07-.32.11-.27.14-.29C.18-.32.22-.28.2-.23C.18-.19.21-.15.17-.13C.13-.12.14-.18.11-.19C.07-.2.03-.22.05-.27ZM.25-.2C.28-.23.32-.2.3-.16C.28-.13.24-.15.25-.2ZM-.06-.2C-.04-.24.0-.22-.01-.18C-.02-.15-.07-.15-.06-.2ZM-.2-.13C-.17-.18-.12-.15-.13-.11C-.15-.07-.21-.08-.2-.13Z');
const macchieMuso = new Path2D('M-.08-.27L.05-.27C.09-.22.06-.18.11-.16C.16-.17.22-.15.24-.1C.25-.05.22-.03.21.01C.19.04.16.03.16-.01C.14-.04.1-.02.07-.05C.03-.07-.02-.06-.05-.1ZM.13-.22C.15-.24.18-.22.17-.2C.15-.18.12-.2.13-.22ZM.28-.05C.31-.08.38-.06.37.01C.37.05.33.05.31.04C.28.05.25.02.26-.01Z');
// Galileo: la criniera è fatta di ciocche lunghe che ricadono, irregolari ma sempre uguali; più corte davanti al muso.
const criniera = [1, .84, .62].map((k, giro) => {
  const n = 25, dove = (a, r) => `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r * 1.04 + (r > .2 * k ? r * .1 : 0)).toFixed(3)}`;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i + giro * .4) / n * TAU, corto = 1 - .34 * Math.max(0, Math.cos(a)) - .16 * Math.max(0, -Math.sin(a)), r = (.3 + (i * 5 % 7) * .011) * k * corto;
    d += `${i ? 'L' : 'M'}${dove(a, r * .82)}Q${dove(a + .08, r)} ${dove(a + .26, r * 1.1)}Q${dove(a + .24, r * .92)} ${dove(a + TAU / n, r * .82)}`;
  }
  return new Path2D(d + 'Z');
});

function uovo(c, x, y, a, b, g = 0) { c.beginPath(); c.ellipse(x, y, a, b, g, 0, TAU); c.fill(); }
// Il bordo tratteggiato sfrangia la macchia come fa il pelo.
function chiazza(c, forma) { c.fillStyle = c.strokeStyle = NERO; c.fill(forma); c.lineWidth = .02; c.lineCap = 'butt'; c.setLineDash([.005, .009, .008, .013]); c.stroke(forma); c.setLineDash([]); c.lineCap = 'round'; }

// slancio: 0 seduto, 1 in volo · testa: positivo verso terra · orecchie: quanto si sollevano · mastica: 0–1 · spia: solo orecchie, senza ciocche
export function coniglio(c, chi, x, y, s, { verso = 1, inclina = 0, slancio = 0, testa = 0, piatto = 1, orecchie = 0, mastica = 0, spia = false } = {}) {
  const p = pelo[chi], leone = chi === 'galileo';
  const g = c.createLinearGradient(0, -.65, 0, 0); g.addColorStop(0, p.su); g.addColorStop(1, p.giu);
  c.save();
  c.translate(x, y); c.scale(s * verso, s * piatto); c.translate(0, -.3); c.rotate(inclina); c.scale(1 + slancio * .1, 1 - slancio * .08); c.translate(0, .3);
  c.lineCap = c.lineJoin = 'round';

  // coda e zampe: in volo si allungano
  c.fillStyle = p.su; uovo(c, -.49, -.24, .075, .08);
  if (!leone) { c.fillStyle = NERO; uovo(c, -.485, -.27, .06, .05, -.5); }
  c.strokeStyle = p.giu; c.lineWidth = .1;
  c.beginPath(); c.moveTo(-.24 - slancio * .08, -.12); c.lineTo(-.22 - slancio * .34, -.05 - slancio * .02); c.lineTo(-.06 - slancio * .62, -.045 + slancio * .03); c.stroke();
  c.lineWidth = .085; c.beginPath(); c.moveTo(.2, -.16); c.lineTo(.27 + slancio * .2, -.045 - slancio * .07); c.stroke();
  c.fillStyle = g; c.fill(corpo);
  if (!leone) { c.save(); c.clip(corpo); chiazza(c, macchie); c.restore(); }
  c.strokeStyle = p.ombra; c.lineWidth = .02;
  c.beginPath(); c.arc(-.2, -.22, .2, -1.75, .75); c.stroke();
  c.strokeStyle = leone ? 'rgba(236,222,226,.5)' : 'rgba(255,253,255,.5)'; c.lineWidth = .018; c.stroke(dorso);
  c.strokeStyle = leone ? '#94868f' : '#f1edff'; c.lineWidth = .075; c.beginPath(); c.moveTo(.27 + slancio * .12, -.12); c.lineTo(.34 + slancio * .2, -.04 - slancio * .08); c.stroke();

  // testa, che si piega dal collo
  c.translate(.27, -.52); c.rotate(testa);
  // Orecchie corte, scure dentro e con l'orlo chiaro.
  const orecchio = (dx, a, vicino) => {
    c.save(); c.translate(dx, -.15); c.rotate(a);
    c.beginPath(); c.moveTo(-.032, .02); c.bezierCurveTo(-.078, -.1, -.062, -.27, .004, -.3); c.bezierCurveTo(.06, -.27, .07, -.1, .036, .02); c.closePath();
    c.fillStyle = vicino ? '#85767f' : '#6d606e'; c.fill();
    c.strokeStyle = vicino ? '#dccfd2' : '#a698a2'; c.lineWidth = .014; c.stroke();
    c.restore();
  };
  if (leone) {
    orecchio(.14, .42 - orecchie * .3, false);
    c.save(); c.translate(.05, .0);
    if (!spia) ['#74677a', '#988a94', '#bfb1b6'].forEach((col, i) => { c.fillStyle = col; c.fill(criniera[i]); });
    c.restore();
  }
  const h = c.createLinearGradient(0, -.25, 0, .14); h.addColorStop(0, leone ? '#a89aa2' : '#fff'); h.addColorStop(1, leone ? '#9a8c96' : '#c3bae2');
  const muso = () => { c.beginPath(); c.ellipse(.13, -.05, .19, .165, .22, 0, TAU); c.moveTo(.34, .01); c.ellipse(.25, .01 + mastica * .008, .095, .085 + mastica * .009, .2, 0, TAU); };
  muso(); c.fillStyle = h; c.fill();
  if (leone) {
    c.save(); muso(); c.clip(); c.fillStyle = 'rgba(74,60,76,.62)'; uovo(c, .3, -.03, .1, .07, .55); c.fillStyle = 'rgba(74,60,76,.3)'; uovo(c, .23, -.13, .12, .05, .6); c.restore();
    orecchio(.04, -.2 + orecchie * .3, true);
    // il ciuffo sulla fronte
    c.fillStyle = '#b8aab0'; c.beginPath(); c.moveTo(-.08, -.08); c.quadraticCurveTo(-.06, -.22, .0, -.23); c.quadraticCurveTo(.02, -.2, .05, -.26); c.quadraticCurveTo(.08, -.21, .13, -.24); c.quadraticCurveTo(.13, -.18, .19, -.17); c.quadraticCurveTo(.09, -.13, .02, -.05); c.closePath(); c.fill();
    c.fillStyle = '#d3c6c8'; uovo(c, .19, -.072, .05, .054);
  } else {
    c.save(); muso(); c.clip(); chiazza(c, macchieMuso); c.restore();
    // L'orecchio basso parte dalla nuca e scende oltre la guancia; correndo si solleva.
    c.save(); c.translate(.03, -.17); c.rotate(.1 + orecchie * 1.25);
    c.fillStyle = '#2b2745'; c.beginPath(); c.moveTo(.05, -.02); c.bezierCurveTo(.02, -.07, -.04, -.06, -.05, 0); c.bezierCurveTo(-.12, .12, -.13, .4, -.01, .41); c.bezierCurveTo(.1, .4, .1, .14, .05, -.02); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(180,168,226,.45)'; c.lineWidth = .016; c.beginPath(); c.moveTo(-.06, .04); c.bezierCurveTo(-.1, .16, -.1, .3, -.05, .37); c.stroke();
    c.restore();
  }
  c.fillStyle = '#0d0b1e'; uovo(c, .195, -.075, .032, .036);
  c.fillStyle = '#fff'; uovo(c, .206, -.09, .011, .011);
  if (!leone) { c.strokeStyle = 'rgba(214,206,250,.55)'; c.lineWidth = .01; c.beginPath(); c.arc(.195, -.075, .04, 2.6, 5.6); c.stroke(); }
  c.fillStyle = leone ? '#5a4657' : '#b98aa6'; uovo(c, .335, -.015, .02, .016);
  if (s > 30) {
    c.strokeStyle = 'rgba(244,241,255,.4)'; c.lineWidth = .006; c.beginPath();
    for (const a of [-.2, .08, .36]) { c.moveTo(.29, .02); c.quadraticCurveTo(.29 + Math.cos(a) * .12, .01 + Math.sin(a) * .1, .29 + Math.cos(a + .15) * .2, .02 + Math.sin(a + .15) * .2); }
    c.stroke();
  }
  c.restore();
}

// --- come si muovono: a saltelli verso una meta { x, y, guarda } ---
// Restituisce true quando è arrivato. `passo` è la lunghezza di un salto, nella stessa unità di x.
function muovi(a, meta, dt, passo, corsa) {
  if (a.salto) {
    const s = a.salto, k = s.k = Math.min(1, s.k + dt / s.dura);
    a.x = s.x + s.dx * k; a.y = s.y + s.dy * k; a.su = Math.sin(Math.PI * k) * s.alto;
    if (k < 1) return false;
    a.salto = null; a.su = 0; a.attesa = corsa ? 0 : caso(.08, .3);
  }
  if ((a.attesa -= dt) > 0) return false;
  const dx = meta.x - a.x, dy = meta.y - a.y, q = Math.hypot(dx, dy);
  if (q < passo * .04) { a.verso = meta.guarda; return true; }
  const parte = Math.min(1, passo / q);
  if (Math.abs(dx) > passo * .04) a.verso = Math.sign(dx);
  a.salto = { k: 0, dura: corsa ? .27 : .36, alto: passo * (corsa ? .42 : .36) * (.4 + .6 * parte), x: a.x, y: a.y, dx: dx * parte, dy: dy * parte };
  return false;
}
// Il binky: un salto alto sul posto, con una giravolta intera.
const binky = (a, alto) => { a.salto = { k: 0, dura: .85, alto, x: a.x, y: a.y, dx: 0, dy: 0, giro: true }; };

function posa(a) {
  if (!a.salto) return { verso: a.verso };
  const { k, giro } = a.salto, v = Math.sin(Math.PI * k);
  if (giro) return { verso: a.verso * Math.cos(TAU * k * k * (3 - 2 * k)), inclina: Math.sin(TAU * k) * -.55, slancio: v, orecchie: v };
  return { verso: a.verso, inclina: (k - .5) * .75, slancio: v, orecchie: v * .8 };
}

// --- sulla collina: le misure sono in pixel, a partire dalla casetta; y oltre 3 è davanti ai muri ---
const LUNGO = 13, CASA = 14;
export const astra = { x: -34, y: 8, su: 0, verso: 1, attesa: 4 }, galileo = { x: 6, y: 0, su: 0, verso: 1, attesa: 0, voglia: 1 };
const TRANQUILLO = 20;
let animo, calma = 0, giretto = { x: -34, y: 8, guarda: 1 }, prossimo = 2;

export const disturba = () => { calma = 0; };
// Se la collina non è ancora in vista, i due si preparano fuori scena: così li si vede arrivare.
export function cambiaAnimo(nome, inVista) {
  animo = nome; calma = 0; prossimo = 2;
  if (inVista) return;
  const da = { rabbia: [[-72, 10], [-46, 6]], gioia: [[-50, 9], [22, 5]], solitudine: [[-34, 9], [24, 5]] }[nome];
  if (da) [astra, galileo].forEach((a, i) => Object.assign(a, { x: da[i][0], y: da[i][1], su: 0, salto: null, verso: 1, attesa: 1.3 + i * .2 }));
}

export function vivi(dt, fermo) {
  const vicini = animo === 'solitudine', paura = animo === 'rabbia', festa = animo === 'gioia';
  if (!fermo) calma += dt;
  const ma = vicini ? { x: -5, y: 11, guarda: 1 } : paura ? { x: 21, y: 2, guarda: -1 } : giretto;
  const mg = vicini ? { x: 5, y: 11, guarda: -1 } : festa ? { x: 24, y: 4, guarda: -1 } : !paura && calma > TRANQUILLO ? { x: 22, y: 2, guarda: 1 } : { x: 6, y: 0, guarda: 1 };
  if (fermo) {
    Object.assign(astra, { su: 0, salto: null, verso: ma.guarda }, ma);
    Object.assign(galileo, { su: 0, salto: null, verso: mg.guarda }, mg);
    return;
  }
  if (muovi(astra, ma, dt, LUNGO * .85, festa || paura) && ma === giretto && (festa || (prossimo -= dt) < 0)) {
    // Felice corre da una parte all'altra; altrimenti ogni tanto le viene voglia di spostarsi.
    giretto = { x: festa ? (astra.x < -15 ? caso(20, 52) : caso(-80, -40)) : caso(-78, 44), y: caso(6, 13), guarda: Math.random() < .5 ? 1 : -1 };
    prossimo = caso(3, 8);
  }
  // Tra il retro e il davanti si passa girando intorno al muro, non attraverso.
  const attraversa = galileo.y < 3 !== mg.y < 3 && Math.abs(galileo.x) < CASA;
  if (muovi(galileo, attraversa ? { x: CASA + 3, y: 2, guarda: 1 } : mg, dt, LUNGO * .8, paura || calma < 2) && festa && (galileo.voglia -= dt) < 0) { binky(galileo, LUNGO * 1.25); galileo.voglia = caso(1.2, 2.8); }
}

export function collina(c, davanti, casetta, suolo, t, a) {
  if (a < .02) return;
  c.globalAlpha = a;
  for (const [chi, b] of [['galileo', galileo], ['astra', astra]]) {
    if (b.y >= 3 !== davanti) continue;
    const quieto = !b.salto, trema = animo === 'rabbia' && chi === 'galileo' && quieto ? Math.sin(t * 38) * .35 : 0;
    coniglio(c, chi, casetta.x + b.x + trema, suolo(casetta.x + b.x) + b.y - b.su, LUNGO, { ...posa(b), piatto: animo === 'solitudine' && quieto ? .86 + Math.sin(t * 1.3) * .02 : 1 });
  }
  c.globalAlpha = 1;
}

// --- nel prato del soffione: qui le misure sono in lunghezze di coniglio ---
const golosa = {}, spione = {}, FUGA = 1.15;
let ospiti = false;
// A ogni visita si tira a sorte: vengono una volta su dieci.
export function invita(vengono = Math.random() < .1) {
  Object.assign(golosa, { x: -99, y: 0, su: 0, verso: 1, salto: null, attesa: 0, qui: false, ora: caso(3, 5) });
  Object.assign(spione, { alzato: 0, attesa: 3, fuga: 0 });
  return ospiti = vengono;
}
export function spavento() {
  if (spione.alzato < .5) { spione.attesa = Math.max(spione.attesa, 1.5); return; }
  Object.assign(spione, { fuga: FUGA, alzato: 0, attesa: caso(11, 18) });
}

// `terra` è il bordo basso dello schermo, `stelo` dove passa il gambo all'altezza della bocca. Restituisce quanto sta mordendo.
export function prato(c, W, terra, s, stelo, t, dt, fermo, folata) {
  if (!ospiti) return 0;
  const lontano = -stelo / s - 1, bocca = -.63;
  let morso = 0;
  if (fermo) Object.assign(golosa, { x: bocca, su: 0, salto: null, verso: 1, qui: true });
  else {
    if (!golosa.qui && !golosa.salto) golosa.x = Math.max(golosa.x, lontano);
    if (muovi(golosa, { x: golosa.qui ? bocca : lontano, y: 0, guarda: 1 }, dt, .85) && (golosa.ora -= dt) < 0) { golosa.qui = !golosa.qui; golosa.ora = golosa.qui ? caso(9, 15) : caso(16, 32); }
    if (golosa.qui && !golosa.salto && golosa.x > bocca - .05) morso = Math.max(0, Math.sin(t * 1.3) + .55) * (1 - folata) / 1.55;
  }
  if (golosa.x > lontano + .02) coniglio(c, 'astra', stelo + golosa.x * s, terra + s * .03 - golosa.su * s, s, { testa: golosa.salto ? 0 : .1 + morso * .06 - folata * .3, mastica: morso * (Math.sin(t * 19) * .5 + .5), ...posa(golosa) });

  // Di lui spuntano solo le punte delle orecchie. A un soffio salta fuori, si fa vedere un attimo, e via.
  const x = W * .5 + Math.min(W * .33, s * 2.6), nascosto = s * 1.02;
  if (spione.fuga > 0 && !fermo) {
    const k = 1 - (spione.fuga -= dt) / FUGA, v = Math.abs(Math.sin(k * Math.PI * 3));
    if (k < 1) coniglio(c, 'galileo', x + s * 3.4 * k * k, terra + nascosto * (1 - Math.sin(Math.PI * k) ** .5) - v * s * .22, s, { slancio: v, inclina: Math.cos(k * Math.PI * 3) * -.22, orecchie: v * .6 });
    return morso;
  }
  if (fermo) spione.alzato = 1;
  else if ((spione.attesa -= dt) < 0) spione.alzato += (1 - spione.alzato) * (1 - Math.exp(-dt * 1.4));
  if (spione.alzato > .01) coniglio(c, 'galileo', x, terra + nascosto - s * .24 * spione.alzato, s, { verso: -1, spia: true, orecchie: Math.max(0, Math.sin(t * .8)) ** 30 * Math.sin(t * 22) * .5 });
  return morso;
}
