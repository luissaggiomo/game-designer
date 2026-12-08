/**
 * Momenti di scena (D-081): quanto dura ciò che la TV rivela all'ingresso in una fase.
 * Nel frattempo il timer della fase non parte e i bot aspettano.
 */
import type { Evento } from "@il-direttivo/engine";

export interface ConfigScena {
  secondiPerProposta: number;
  secondiVotiRivelati: number;
  secondiPerNome: number;
}

export function secondiDiScena(eventi: Evento[], c: ConfigScena): number {
  let totale = 0;
  for (const e of eventi) {
    if (e.riservatoA) continue; // solo ciò che si vede in TV
    if (e.tipo === "ORDINE_DEL_GIORNO") totale += e.proposte.length * c.secondiPerProposta;
    else if (e.tipo === "VOTO_PACCHETTO_CHIUSO" || e.tipo === "SECONDO_VOTO_CHIUSO" || e.tipo === "ESITO_DOMANDA") totale += c.secondiVotiRivelati;
    else if (e.tipo === "RIVELAZIONE_NOMINE") totale += e.nomine.length * c.secondiPerNome;
  }
  return totale;
}
