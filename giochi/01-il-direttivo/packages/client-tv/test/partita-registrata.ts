/**
 * Registra ciò che la TV vede in una partita vera del server (stanza + bot + orologio finto):
 * serve ai test della schermata e alle anteprime da fotografare (scripts/anteprime.ts).
 */
import { caricaAmbiente } from "@il-direttivo/engine";
import { caricaConfigServer } from "@il-direttivo/server/config";
import { Stanza, type Chi } from "@il-direttivo/server/stanza";
import { OrologioFinto } from "../../server/test/aiuti.js";
import { aggiorna, memoriaVuota, msScena, type Memoria } from "../src/lib/logica.js";

export interface Fotogramma {
  etichetta: string;
  memoria: Memoria;
  /** Ora del server in cui guardare il fotogramma (per timer e rivelazioni). */
  ora: number;
}

const TV: Chi = { tipo: "TV", comandi: true };

export function registraPartita(seme: number, bot = 5, umani: string[] = ["Luis"]): Fotogramma[] {
  const ambiente = caricaAmbiente();
  const config = caricaConfigServer();
  const orologio = new OrologioFinto();
  const istantanee: { memoria: Memoria; ora: number }[] = [];
  let memoria = memoriaVuota();
  let stanza!: Stanza;
  stanza = new Stanza({
    codice: "K7QX",
    ambiente,
    config,
    orologio,
    seme,
    suCambiamento: (eventi) => {
      memoria = aggiorna(memoria, stanza.statoPer(TV, eventi), orologio.ora());
      istantanee.push({ memoria: structuredClone(memoria), ora: orologio.ora() });
    },
  });
  for (const nome of umani) stanza.entraTelefono(nome);
  for (let i = 0; i < bot; i++) stanza.comando(TV, { tipo: "AGGIUNGI_BOT" });
  stanza.comando(TV, { tipo: "AVVIA" });
  let attesaAvanti = 0;
  for (let passi = 0; passi < 20_000 && stanza.fase !== "FINE"; passi++) {
    orologio.avanza(1000);
    // Punteggio e Lettura dei messaggi aspettano «Avanti»: lo si preme dopo un po'.
    if (stanza.fase === "PUNTEGGIO" || stanza.fase === "LETTURA_MESSAGGI") {
      if (++attesaAvanti > 15) {
        stanza.comando(TV, { tipo: "AVANTI" });
        attesaAvanti = 0;
      }
    }
  }
  if (stanza.fase !== "FINE") throw new Error("La partita registrata non è arrivata alla fine");

  // Fotogrammi: la sala d'attesa, poi per ogni fase l'inizio (con la scena, se c'è) e l'ultimo stato.
  const chiave = (m: Memoria) => (m.stato?.vista ? `${m.stato.vista.trimestre}|${JSON.stringify(m.stato.vista.fase)}` : "attesa");
  const fotogrammi: Fotogramma[] = [];
  istantanee.forEach((x, i) => {
    const s = x.memoria.stato!;
    const prima = istantanee[i - 1];
    const dopo = istantanee[i + 1];
    const nome = s.info.descrizioneFase;
    if (!prima || chiave(prima.memoria) !== chiave(x.memoria)) {
      const scena = msScena(s, x.ora);
      if (scena > 0) {
        fotogrammi.push({ etichetta: `${nome} — inizio scena`, memoria: x.memoria, ora: x.ora + 500 });
        fotogrammi.push({ etichetta: `${nome} — fine scena`, memoria: x.memoria, ora: x.ora + scena - 300 });
      }
    }
    if (!dopo || chiave(dopo.memoria) !== chiave(x.memoria)) {
      fotogrammi.push({ etichetta: nome, memoria: x.memoria, ora: x.ora + Math.max(0, msScena(s, x.ora)) + 1000 });
    }
  });
  return fotogrammi;
}
