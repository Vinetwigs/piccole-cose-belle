// Fa affiorare un testo parola per parola, dopo aver lasciato svanire il precedente.
const turni = new WeakMap();
export function scrivi(el, testo) {
  clearTimeout(turni.get(el));
  const mostra = () => {
    el.classList.remove('svanisce');
    // Le faccine restano attaccate all'ultima parola, invece di finire da sole a capo.
    el.replaceChildren(...testo.split(/ (?![:;<])/).flatMap((parola, i) => {
      const s = document.createElement('span');
      s.className = 'parola'; s.textContent = parola; s.style.setProperty('--i', i);
      return [s, ' '];
    }));
  };
  if (!el.textContent.trim()) return mostra();
  el.classList.add('svanisce');
  turni.set(el, setTimeout(mostra, 650));
}

const el = document.getElementById('avviso');
let attesa;
export function avviso(testo, azione, fai) {
  clearTimeout(attesa);
  el.replaceChildren(testo);
  if (azione) {
    const b = document.createElement('button');
    b.className = 'tasto'; b.textContent = azione;
    b.onclick = () => { el.classList.remove('visibile'); fai(); };
    el.append(b);
  }
  el.classList.add('visibile');
  attesa = setTimeout(() => el.classList.remove('visibile'), azione ? 9000 : 4000);
}
export function scaricaFile(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export const nonSalva = () => avviso('Non riesco a salvare su questo dispositivo. Forse lo spazio è finito, o la finestra è in incognito.');
