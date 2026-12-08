/**
 * Logica pura della TV: timer, rivelazioni una alla volta, pagine, memoria tra un aggiornamento e l'altro.
 */
import { describe, expect, it } from "vitest";
import type { StatoDispositivo } from "@il-direttivo/server/stanza";
import { aggiorna, formatoTempo, memoriaVuota, msScena, pagina, proporzioni, quantiRivelati, secondiRimasti, testo, tipoScena } from "../src/lib/logica.js";

const base = (timer: Partial<StatoDispositivo["info"]["timer"]> = {}, vista: unknown = null, eventi: StatoDispositivo["eventi"] = []): StatoDispositivo =>
  ({
    info: {
      codice: "ABCD",
      stato: vista ? "IN_CORSO" : "ATTESA",
      descrizioneFase: "",
      partecipanti: [],
      sonoCapo: false,
      opzioni: { botSpie: true },
      inAttesaDi: null,
      tenutiAdAgire: null,
      timer: { scadenza: null, rimanenteMs: null, inPausa: false, ora: 1000, scenaFino: null, scenaRimanenteMs: null, ...timer },
    },
    vista,
    eventi,
  }) as StatoDispositivo;

const vista = (trimestre: number, fase: string) => ({ tipo: "TV", trimestre, fase: { nome: fase }, giocatori: [] });

describe("timer", () => {
  it("secondi rimasti, in pausa e senza timer", () => {
    expect(secondiRimasti(base({ scadenza: 61_000 }), 1000)).toBe(60);
    expect(secondiRimasti(base({ scadenza: 61_000 }), 60_500)).toBe(1);
    expect(secondiRimasti(base({ scadenza: 61_000 }), 99_000)).toBe(0);
    expect(secondiRimasti(base({ inPausa: true, rimanenteMs: 4200 }), 0)).toBe(5);
    expect(secondiRimasti(base(), 0)).toBeNull();
    expect(formatoTempo(65)).toBe("1:05");
    expect(formatoTempo(0)).toBe("0:00");
  });

  it("scena: millisecondi rimasti, anche in pausa", () => {
    expect(msScena(base({ scenaFino: 5000 }), 2000)).toBe(3000);
    expect(msScena(base({ scenaFino: 5000 }), 9000)).toBe(0);
    expect(msScena(base({ inPausa: true, scenaRimanenteMs: 1234 }), 0)).toBe(1234);
  });
});

describe("rivelazioni e pagine", () => {
  it("uno alla volta: il primo subito, poi uno a intervallo, a fine scena tutti", () => {
    // 3 elementi da 3 s: la scena dura 9 s.
    expect(quantiRivelati(3, 3000, 9000)).toBe(1);
    expect(quantiRivelati(3, 3000, 6001)).toBe(1);
    expect(quantiRivelati(3, 3000, 6000)).toBe(2);
    expect(quantiRivelati(3, 3000, 2999)).toBe(3);
    expect(quantiRivelati(3, 3000, 0)).toBe(3);
    expect(quantiRivelati(0, 3000, 100)).toBe(0);
  });

  it("pagine a turno", () => {
    const elenco = [1, 2, 3, 4, 5, 6, 7];
    expect(pagina(elenco, 3, 0, 1000)).toEqual({ voci: [1, 2, 3], numero: 1, totale: 3 });
    expect(pagina(elenco, 3, 2500, 1000)).toEqual({ voci: [7], numero: 3, totale: 3 });
    expect(pagina(elenco, 3, 3000, 1000).numero).toBe(1);
    expect(pagina([], 3, 0, 1000)).toEqual({ voci: [], numero: 1, totale: 1 });
  });

  it("barre del mercato e testi con valori", () => {
    expect(proporzioni([10, 5, 0])).toEqual([1, 0.5, 0]);
    expect(proporzioni([-2, 2])).toEqual([0, 1]);
    expect(testo("Al tavolo ({n} su {max})", { n: 3, max: 8 })).toBe("Al tavolo (3 su 8)");
    expect(testo("{assente}")).toBe("{assente}");
  });
});

describe("memoria della TV", () => {
  it("raccoglie gli eventi della fase, azzera al cambio di fase e gli annunci al cambio di trimestre", () => {
    let m = memoriaVuota();
    m = aggiorna(m, base({}, vista(1, "RAPPORTO"), [{ tipo: "SEGRETO_ANNUNCIATO", segretoId: "s1", utile: "VENDITE", causa: "Vendite cerca dati" }]), 0);
    expect(m.annunci).toEqual(["Vendite cerca dati"]);
    m = aggiorna(m, base({}, vista(1, "RAPPORTO"), [{ tipo: "VOTO_REGISTRATO", da: "u1", causa: "Anna ha votato" }]), 0);
    expect(m.eventiFase).toHaveLength(2);
    expect(m.cronaca[0]).toBe("Anna ha votato");
    m = aggiorna(m, base({}, vista(1, "DISCUSSIONE")), 0);
    expect(m.eventiFase).toHaveLength(0);
    expect(m.annunci).toHaveLength(1);
    m = aggiorna(m, base({}, vista(2, "RAPPORTO")), 0);
    expect(m.annunci).toHaveLength(0);
  });

  it("non conserva eventi riservati e calcola la differenza di orologio", () => {
    const m = aggiorna(memoriaVuota(), base({ ora: 5000 }, vista(1, "RAPPORTO"), [{ tipo: "SEGRETO_RICEVUTO", copiaId: "c", causa: "segreto", riservatoA: ["u1"] }]), 2000);
    expect(m.eventiFase).toHaveLength(0);
    expect(m.cronaca).toHaveLength(0);
    expect(m.differenza).toBe(3000);
  });

  it("la scena nasce con gli eventi che la provocano e resta finché il server la dichiara in corso", () => {
    const voti = { tipo: "VOTO_PACCHETTO_CHIUSO" as const, voti: {}, causa: "chiuso" };
    expect(tipoScena([voti])).toBe("VOTI");
    let m = aggiorna(memoriaVuota(), base({}, vista(1, "VOTO_PACCHETTO")), 0);
    m = aggiorna(m, base({ scenaFino: 9000 }, vista(1, "SECONDO_VOTO"), [voti]), 0);
    expect(m.scena?.tipo).toBe("VOTI");
    m = aggiorna(m, base({ scenaFino: 9000 }, vista(1, "SECONDO_VOTO")), 0);
    expect(m.scena?.tipo).toBe("VOTI");
    m = aggiorna(m, base({}, vista(1, "SECONDO_VOTO")), 0);
    expect(m.scena).toBeNull();
  });
});
