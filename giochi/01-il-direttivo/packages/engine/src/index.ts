// Punto d'ingresso del motore di gioco.
export { creaCasuale, type Casuale } from "./rng.js";
export { caricaConfigurazione, controllaConfigurazione, type Configurazione } from "./config.js";
export {
  caricaAmbiente,
  controllaContenuti,
  type Ambiente,
  type ModelloProposta,
  type Schema,
  type Frasi,
  type ModelloSegreto,
  type ModelloObiettivo,
  type ModelloTraguardo,
} from "./contenuti.js";
export { MISURE } from "./misure.js";
export { valutaObiettivo, modello as modelloObiettivo, type EsitoTraguardo, type StatoTraguardo } from "./obiettivi.js";
export type * from "./tipi.js";
export type { Azione, AzioneGiocatore, AzioneSistema, Esito, Evento } from "./azioni.js";
export { creaPartita, type NuovoGiocatore, type EsitoCreazione, type OpzioniPartita } from "./partita.js";
export { inAttesaDi, tenutiAdAgire } from "./attese.js";
export { applica } from "./motore.js";
export { faseSuccessiva, descriviFase } from "./fasi.js";
export { chiavePacchetto, pacchettiValidi, costoPacchetto } from "./votazioni.js";
export { preparaCarte, valutaAssegnazione } from "./proposte.js";
export { passaggiMinimi, possessori } from "./segreti.js";
export {
  vista,
  vistaTV,
  vistaGiocatore,
  eventiPer,
  type Destinatario,
  type VistaTV,
  type VistaGiocatore,
  type ObiettivoVisibile,
  type ObiettivoRivelato,
} from "./viste.js";
