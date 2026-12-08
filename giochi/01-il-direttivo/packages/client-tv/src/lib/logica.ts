/**
 * Logica pura della schermata TV: niente grafica, niente rete. Provata in test/logica.test.ts.
 */
import type { Evento, VistaTV } from "@il-direttivo/engine";
import type { StatoDispositivo } from "@il-direttivo/server/stanza";

type PropostaPubblica = VistaTV["ordineDelGiorno"][number];

export type TipoScena = "PROPOSTE" | "VOTI" | "DOMANDA" | "NOMINE";

/** Che cosa la TV sta rivelando, ricavato dagli eventi arrivati con l'ingresso nella fase (D-081). */
export interface Scena {
  tipo: TipoScena;
  eventi: Evento[];
}

/** Tutto ciò che la TV ricorda tra un aggiornamento e l'altro. */
export interface Memoria {
  stato: StatoDispositivo | null;
  /** Differenza tra l'orologio del server e quello della TV (ms): ora server = Date.now() + differenza. */
  differenza: number;
  /** Eventi pubblici della fase in corso (servono ai Risultati). */
  eventiFase: Evento[];
  /** Segreti annunciati nel trimestre in corso: a quale reparto servono (D-061). */
  annunci: string[];
  /** Ultime notizie, la più recente per prima. */
  cronaca: string[];
  scena: Scena | null;
  /** Ultimo avviso del ballottaggio a tre (D-058). */
  avvisoBallottaggio: string | null;
}

export const memoriaVuota = (): Memoria => ({ stato: null, differenza: 0, eventiFase: [], annunci: [], cronaca: [], scena: null, avvisoBallottaggio: null });

const chiaveFase = (s: StatoDispositivo | null) => (s?.vista ? `${s.vista.trimestre}|${JSON.stringify(s.vista.fase)}` : "attesa");

export function tipoScena(eventi: Evento[]): TipoScena | null {
  for (const e of eventi) {
    if (e.tipo === "RIVELAZIONE_NOMINE") return "NOMINE";
    if (e.tipo === "ESITO_DOMANDA") return "DOMANDA";
    if (e.tipo === "VOTO_PACCHETTO_CHIUSO" || e.tipo === "SECONDO_VOTO_CHIUSO") return "VOTI";
    if (e.tipo === "ORDINE_DEL_GIORNO") return "PROPOSTE";
  }
  return null;
}

/** Aggiorna la memoria con un nuovo messaggio "stato" del server, ricevuto all'ora locale "adesso". */
export function aggiorna(m: Memoria, s: StatoDispositivo, adesso: number, limiteCronaca = 30): Memoria {
  const nuovaFase = chiaveFase(s) !== chiaveFase(m.stato);
  const nuovoTrimestre = s.vista?.trimestre !== m.stato?.vista?.trimestre;
  const pubblici = s.eventi.filter((e) => !e.riservatoA);
  const annunci = nuovoTrimestre ? [] : [...m.annunci];
  let avvisoBallottaggio = s.vista?.fase.nome === "BALLOTTAGGIO" ? m.avvisoBallottaggio : null;
  for (const e of pubblici) {
    if (e.tipo === "SEGRETO_ANNUNCIATO") annunci.push(e.causa);
    if (e.tipo === "AVVISO_BALLOTTAGGIO") avvisoBallottaggio = e.causa;
  }
  const tipo = tipoScena(pubblici);
  const scenaInCorso = s.info.timer.scenaFino !== null || s.info.timer.scenaRimanenteMs !== null;
  return {
    stato: s,
    differenza: s.info.timer.ora - adesso,
    eventiFase: nuovaFase ? pubblici : [...m.eventiFase, ...pubblici],
    annunci,
    cronaca: [...pubblici.map((e) => e.causa).filter((c) => c.length > 0).reverse(), ...m.cronaca].slice(0, limiteCronaca),
    // La scena nasce con gli eventi che la provocano e resta finché il server la dichiara in corso.
    scena: tipo && nuovaFase ? { tipo, eventi: pubblici } : scenaInCorso ? m.scena : null,
    avvisoBallottaggio,
  };
}

/** Secondi rimasti del timer della fase (null = nessun timer). In pausa: il tempo congelato. */
export function secondiRimasti(s: StatoDispositivo, oraServer: number): number | null {
  const t = s.info.timer;
  if (t.inPausa) return t.rimanenteMs === null ? null : Math.ceil(t.rimanenteMs / 1000);
  if (t.scadenza === null) return null;
  return Math.max(0, Math.ceil((t.scadenza - oraServer) / 1000));
}

/** Millisecondi rimasti del momento di scena (0 = nessuna scena). */
export function msScena(s: StatoDispositivo, oraServer: number): number {
  const t = s.info.timer;
  if (t.inPausa) return t.scenaRimanenteMs ?? 0;
  return t.scenaFino === null ? 0 : Math.max(0, t.scenaFino - oraServer);
}

/**
 * Quanti elementi sono già stati rivelati in una rivelazione "uno alla volta" (proposte, nomi):
 * il primo compare subito, poi uno ogni "msPerElemento"; a scena finita, tutti.
 */
export function quantiRivelati(totale: number, msPerElemento: number, msRimasti: number): number {
  if (msRimasti <= 0 || msPerElemento <= 0) return totale;
  const passati = totale * msPerElemento - msRimasti;
  return Math.min(totale, Math.max(1, Math.floor(passati / msPerElemento) + 1));
}

export function formatoTempo(secondi: number): string {
  return `${Math.floor(secondi / 60)}:${String(secondi % 60).padStart(2, "0")}`;
}

/** Sostituisce {chiave} con i valori dati. */
export function testo(modello: string, valori: Record<string, string | number> = {}): string {
  return modello.replace(/\{(\w+)\}/g, (_, k: string) => String(valori[k] ?? `{${k}}`));
}

/** Un pacchetto in parole: "Titolo A + Titolo B · 80 K". */
export function descriviPacchetto(ids: string[], proposte: PropostaPubblica[], unita = "K"): string {
  const scelte = ids.map((id) => proposte.find((p) => p.id === id)).filter((p): p is PropostaPubblica => p !== undefined);
  const costo = scelte.reduce((t, p) => t + p.costo, 0);
  return `${scelte.map((p) => p.titolo).join(" + ")} · ${costo} ${unita}`;
}

/** Il costo di un pacchetto. */
export function costoPacchetto(ids: string[], proposte: PropostaPubblica[]): number {
  return ids.reduce((t, id) => t + (proposte.find((p) => p.id === id)?.costo ?? 0), 0);
}

/** Nome di un giocatore dall'id. */
export function nomeDi(s: StatoDispositivo, id: string): string {
  return s.info.partecipanti.find((p) => p.id === id)?.nome ?? s.vista?.giocatori.find((g) => g.id === id)?.nome ?? id;
}

/** Quote del mercato per la barra: la più alta occupa tutta la barra. */
export function proporzioni(valori: number[]): number[] {
  const minimo = Math.min(0, ...valori);
  const massimo = Math.max(1, ...valori.map((v) => v - minimo));
  return valori.map((v) => (v - minimo) / massimo);
}

/**
 * Elenchi lunghi in TV: si mostrano "perPagina" elementi alla volta, a turno ogni "msPerPagina"
 * (STANDARD-GRAFICO §1: poche righe per volta).
 */
export function pagina<T>(elenco: T[], perPagina: number, ora: number, msPerPagina: number): { voci: T[]; numero: number; totale: number } {
  const totale = Math.max(1, Math.ceil(elenco.length / perPagina));
  const numero = Math.floor(ora / msPerPagina) % totale;
  return { voci: elenco.slice(numero * perPagina, numero * perPagina + perPagina), numero: numero + 1, totale };
}
