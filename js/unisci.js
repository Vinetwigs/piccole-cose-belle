// Decide cosa aggiungere quando si riporta una copia: non cancella e non sovrascrive mai.
// Stesso id e stesso contenuto: c'è già. Stesso id ma contenuto diverso: restano entrambi, il secondo al primo id libero.
export function unisci(presenti, arrivati, contenuto) {
  const qui = new Map(presenti.map(x => [x.id, contenuto(x)]));
  return arrivati.flatMap(x => {
    const c = contenuto(x);
    let { id } = x;
    for (; qui.has(id); id = String(+id + 1)) if (qui.get(id) === c) return [];
    qui.set(id, c);
    return [{ ...x, id }];
  });
}
