<!-- Momenti di scena (D-081): la TV rivela, la fase successiva aspetta. -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { Evento } from "@il-direttivo/engine";
  import type { Memoria, Scena } from "../lib/logica";
  import { descriviPacchetto, nomeDi, quantiRivelati, testo } from "../lib/logica";
  import Proposte from "./Proposte.svelte";

  let { memoria, scena, msRimasti }: { memoria: Memoria; scena: Scena; msRimasti: number } = $props();
  const s = $derived(memoria.stato!);
  const v = $derived(s.vista!);
  const unita = config.cassa.unita;
  const trova = <T extends Evento["tipo"]>(tipo: T) => scena.eventi.find((e): e is Extract<Evento, { tipo: T }> => e.tipo === tipo);

  const ordine = $derived(trova("ORDINE_DEL_GIORNO"));
  const primoVoto = $derived(trova("VOTO_PACCHETTO_CHIUSO"));
  const secondoVoto = $derived(trova("SECONDO_VOTO_CHIUSO"));
  const domanda = $derived(trova("ESITO_DOMANDA"));
  const nomine = $derived(trova("RIVELAZIONE_NOMINE"));

  // Le proposte dell'evento hanno id, titolo e costo: per la grafica basta questo.
  const proposteOrdine = $derived((ordine?.proposte ?? []).map((p) => ({ ...p, categoria: "" })));
  const proposteRivelate = $derived(quantiRivelati(proposteOrdine.length, config.server.scena.secondiPerProposta * 1000, msRimasti));
  const nomineRivelate = $derived(nomine ? quantiRivelati(nomine.nomine.length, config.server.scena.secondiPerNome * 1000, msRimasti) : 0);
  const conteggio = $derived.by(() => {
    const c = new Map<string, number>();
    for (const n of nomine?.nomine.slice(0, nomineRivelate) ?? []) c.set(n.bersaglio, (c.get(n.bersaglio) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  });
  // Esito del giro di nomi (licenziamento, ballottaggio…): solo a rivelazione finita.
  const ESITI = new Set(["LICENZIAMENTO", "BALLOTTAGGIO", "NESSUN_LICENZIAMENTO", "AVVISO_BALLOTTAGGIO"]);
  const esitiNomi = $derived(scena.eventi.filter((e) => ESITI.has(e.tipo)).map((e) => e.causa));

  // Primo voto raggruppato per pacchetto: più leggibile da lontano, anche con 8 giocatori.
  const gruppiPrimoVoto = $derived.by(() => {
    const gruppi = new Map<string, { chiave: string; etichetta: string; nomi: string[] }>();
    for (const [id, voto] of Object.entries(primoVoto?.voti ?? {})) {
      const chiave = voto === undefined ? "" : voto === "TEMPO_SCADUTO" ? "TEMPO_SCADUTO" : voto.join("+");
      const g = gruppi.get(chiave) ?? { chiave, etichetta: votoPrimo(voto), nomi: [] };
      g.nomi.push(nomeDi(s, id));
      gruppi.set(chiave, g);
    }
    // Prima i più votati, il tempo scaduto in fondo.
    return [...gruppi.values()].sort((a, b) => (a.chiave === "TEMPO_SCADUTO" ? 1 : b.chiave === "TEMPO_SCADUTO" ? -1 : b.nomi.length - a.nomi.length));
  });
  const votoPrimo = (x: string[] | "TEMPO_SCADUTO" | undefined) => (x === undefined ? "" : x === "TEMPO_SCADUTO" ? testi.voto.tempoScaduto : descriviPacchetto(x, v.ordineDelGiorno, unita));
  const votoSecondo = (x: string | undefined) => (x === "SI" ? testi.voto.si : x === "NO" ? testi.voto.no : x === "TEMPO_SCADUTO" ? testi.voto.tempoScaduto : "");
</script>

<div class="scena">
  {#if scena.tipo === "PROPOSTE"}
    <h2 class="oro">{testi.proposte.titolo}</h2>
    <Proposte proposte={proposteOrdine} quante={proposteRivelate} />
  {:else if scena.tipo === "VOTI" && primoVoto}
    <h2 class="oro">{testi.voto.rivelati}</h2>
    <div class="gruppi">
      {#each gruppiPrimoVoto as g (g.chiave)}
        <div class="gruppo">
          <div class:tenue={g.chiave === "TEMPO_SCADUTO"}>{g.etichetta}</div>
          <div class="chi">{g.nomi.join(", ")}</div>
        </div>
      {/each}
    </div>
    <div class="esito">{primoVoto.causa}</div>
  {:else if scena.tipo === "VOTI" && secondoVoto}
    <h2 class="oro">{testi.voto.rivelati}</h2>
    <table>
      <tbody>
        {#each Object.entries(secondoVoto.voti) as [id, voto] (id)}
          <tr><td class="nome">{nomeDi(s, id)}</td><td class:si={voto === "SI"} class:no={voto !== "SI"}>{votoSecondo(voto)}</td></tr>
        {/each}
      </tbody>
    </table>
    <div class="esito">{secondoVoto.causa}</div>
  {:else if scena.tipo === "DOMANDA" && domanda}
    <h2 class="oro">{testi.finale.risposte}</h2>
    <div class="colonne">
      <div><div class="si">{testi.finale.si}</div>{#each domanda.si as id (id)}<div>{nomeDi(s, id)}</div>{/each}</div>
      <div><div class="no">{testi.finale.no}</div>{#each domanda.no as id (id)}<div>{nomeDi(s, id)}</div>{/each}</div>
    </div>
    <div class="esito">{domanda.causa}</div>
  {:else if scena.tipo === "NOMINE" && nomine}
    <h2 class="oro">{testi.finale.rivelazioneNomi}</h2>
    <div class="nomine" class:due-colonne={nomine.nomine.length > 5}>
      {#each nomine.nomine.slice(0, nomineRivelate) as n, i (i)}
        <div class:nuova={i === nomineRivelate - 1}>{nomeDi(s, n.da)} → <b>{nomeDi(s, n.bersaglio)}</b></div>
      {/each}
    </div>
    <div class="conteggio secondario">
      {#each conteggio as [id, voti] (id)}<span>{nomeDi(s, id)}: <b class="oro">{voti}</b></span>{/each}
    </div>
    {#if nomineRivelate === nomine.nomine.length}
      {#each esitiNomi as e, i (i)}<div class="esito">{e}</div>{/each}
    {/if}
  {/if}
  {#if scena.tipo === "VOTI" && !primoVoto && !secondoVoto}
    <div>{testo(testi.voto.rivelati)}</div>
  {/if}
</div>

<style>
  .scena { display: flex; flex-direction: column; gap: 2vh; }
  h2 { font-size: var(--t-titolo); }
  table { border-collapse: collapse; font-size: var(--t-secondario); }
  td { padding: 0.6vh 3vh 0.6vh 0; vertical-align: top; }
  .nome { font-family: var(--serif); font-weight: 700; white-space: nowrap; }
  .gruppi { display: flex; flex-direction: column; gap: 1.6vh; }
  .gruppo { font-size: var(--t-secondario); }
  .chi { font-family: var(--serif); font-weight: 700; font-size: var(--t-principale); color: var(--oro); }
  .esito { font-size: var(--t-principale); font-family: var(--serif); color: var(--oro); }
  .si { color: var(--positivo); font-weight: 700; }
  .no { color: var(--negativo); font-weight: 700; }
  .colonne { display: grid; grid-template-columns: 1fr 1fr; gap: 4vh; }
  .nomine { display: flex; flex-direction: column; gap: 1vh; font-size: var(--t-grande); font-family: var(--serif); }
  .due-colonne { display: grid; grid-template-columns: 1fr 1fr; column-gap: 4vh; }
  .nuova { animation: entra 0.6s ease-out; }
  .conteggio { display: flex; gap: 3vh; flex-wrap: wrap; }
  @keyframes entra { from { opacity: 0; transform: translateX(-2vh); } to { opacity: 1; transform: none; } }
</style>
