/**
 * La schermata TV si disegna senza errori in ogni fase di partite vere (con i bot), da 6 e da 8
 * giocatori, e mostra ciò che deve: la fase, le rivelazioni, la classifica.
 */
import { flushSync, mount, unmount } from "svelte";
import { describe, expect, it } from "vitest";
import Attesa from "../src/componenti/Attesa.svelte";
import Tabellone from "../src/Tabellone.svelte";
import { registraPartita, type Fotogramma } from "./partita-registrata.js";

function disegna(f: Fotogramma): string {
  const target = document.createElement("div");
  document.body.appendChild(target);
  const s = f.memoria.stato!;
  const componente =
    s.info.stato === "ATTESA" || !s.vista
      ? mount(Attesa, { target, props: { stato: s, indirizzo: "http://192.168.1.20:3000", comando: () => {} } })
      : mount(Tabellone, { target, props: { memoria: f.memoria, ora: f.ora } });
  flushSync();
  const testo = target.textContent ?? "";
  unmount(componente);
  target.remove();
  return testo;
}

describe.each([
  { seme: 4, bot: 5 },
  { seme: 21, bot: 7 },
])("partita registrata (seme $seme, $bot bot + 1 persona)", ({ seme, bot }) => {
  const fotogrammi = registraPartita(seme, bot);

  it("copre la sala d'attesa, i quattro trimestri, il finale e la fine", () => {
    const etichette = fotogrammi.map((f) => f.etichetta).join(" | ");
    for (const atteso of ["In attesa dei giocatori", "Trimestre 1", "Trimestre 4", "Rinnovo dei contratti", "Punteggi", "Fine della partita", "inizio scena"]) {
      expect(etichette).toContain(atteso);
    }
  });

  it("ogni fotogramma si disegna senza errori e senza valori mancanti", () => {
    for (const f of fotogrammi) {
      const testo = disegna(f);
      expect(testo, f.etichetta).not.toMatch(/undefined|NaN|\[object Object\]|null/);
      if (f.memoria.stato?.vista) expect(testo, f.etichetta).toContain(f.memoria.stato.info.descrizioneFase);
    }
  });

  it("mostra codice e giocatori in attesa, proposte rivelate, classifica con i ruoli", () => {
    const attesa = disegna(fotogrammi[0]!);
    expect(attesa).toContain("K7QX");
    expect(attesa).toContain("Luis");
    const proposte = fotogrammi.find((f) => f.etichetta.includes("inizio scena") && f.memoria.scena?.tipo === "PROPOSTE")!;
    expect(disegna(proposte)).toContain("All'ordine del giorno");
    const punteggi = fotogrammi.find((f) => f.memoria.stato?.vista?.fase.nome === "PUNTEGGIO" && !f.etichetta.includes("scena"))!;
    const testo = disegna(punteggi);
    expect(testo).toContain("Classifica");
    expect(testo).toMatch(/SPIA|onesto/);
  });
});
