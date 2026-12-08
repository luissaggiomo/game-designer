<!-- Pannello centrale: cosa mostra la TV in ogni fase (GDD §7.2, §17.1). -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { Memoria } from "../lib/logica";
  import { costoPacchetto, descriviPacchetto, nomeDi, pagina, testo } from "../lib/logica";
  import Presenze from "./Presenze.svelte";
  import Proposte from "./Proposte.svelte";

  let { memoria, ora }: { memoria: Memoria; ora: number } = $props();
  const s = $derived(memoria.stato!);
  const v = $derived(s.vista!);
  const fase = $derived(v.fase.nome);
  const msPagina = config.tv.secondiPerPagina * 1000;
  const unita = config.cassa.unita;
  const tutti = $derived(v.giocatori.filter((g) => g.stato === "ATTIVO").map((g) => g.id));
  const fattiObiettivo = $derived(tutti.filter((id) => !(s.info.inAttesaDi ?? []).includes(id)));

  // Risultati: prima quanti hanno giocato per l'azienda (D-061), poi il resto, a pagine.
  const TIPI_RISULTATI = new Set(["EFFETTO_PROPOSTA", "MOSSA_CONCORRENTE", "SEGRETO_ARRIVATO", "SEGRETO_USATO", "FUGA_DI_NOTIZIE", "RISULTATI_RINVIATI", "CORSA_DI_MERCATO"]);
  const esitoMosse = $derived(memoria.eventiFase.find((e) => e.tipo === "ESITO_MOSSE_PRIVATE"));
  const risultati = $derived(pagina(memoria.eventiFase.filter((e) => TIPI_RISULTATI.has(e.tipo)).map((e) => e.causa), config.tv.righePerPagina, ora, msPagina));
  const annunci = $derived(pagina(memoria.annunci, 2, ora, msPagina));

  const classifica = $derived(
    Object.entries(v.punteggi ?? {})
      .map(([id, p]) => ({ id, totale: p?.totale ?? 0 }))
      .sort((a, b) => b.totale - a.totale),
  );
  const righeClassifica = $derived(pagina(classifica, 4, ora, msPagina));
  const messaggi = $derived(pagina(v.letturaMessaggi ?? [], config.tv.messaggiPerPagina, ora, msPagina));

  const ruolo = (id: string) => {
    const f = v.giocatori.find((g) => g.id === id)?.fazione;
    return f ? (f.tipo === "SPIA" ? testi.punteggio.spia : testi.punteggio.onesto) : "";
  };
  const carattere = (id: string) => {
    const c = s.info.carattereBot?.[id];
    return c ? testi.punteggio.carattere[c] : "";
  };
</script>

<div class="fase">
  <p class="invito">{testi.fasi[fase]}</p>

  {#if fase === "SCELTA_OBIETTIVI"}
    <Presenze stato={s} fatti={fattiObiettivo} titolo={testi.mossa.hannoScelto} />
  {:else if fase === "RAPPORTO"}
    <Proposte proposte={v.ordineDelGiorno} compatte />
    {#if memoria.annunci.length > 0}
      <div class="annunci pannello">
        {#each annunci.voci as a, i (i)}<div>🔎 {a}</div>{/each}
        {#if annunci.totale > 1}<div class="pagine">{annunci.numero}/{annunci.totale}</div>{/if}
      </div>
    {/if}
  {:else if fase === "DISCUSSIONE"}
    <Proposte proposte={v.ordineDelGiorno} compatte />
    {#if v.votoTrimestre}
      <div class="secondario tenue sopra">{testo(testi.proposte.pacchetti, { min: v.investimentoMinimo })}</div>
      <ul class="pacchetti">
        {#each v.votoTrimestre.pacchetti as pac (pac.join("+"))}
          <li>{descriviPacchetto(pac, v.ordineDelGiorno, unita)}</li>
        {/each}
      </ul>
    {/if}
  {:else if fase === "VOTO_PACCHETTO"}
    <Proposte proposte={v.ordineDelGiorno} compatte />
    <Presenze stato={s} fatti={v.votoTrimestre?.hannoVotato ?? []} titolo={testi.voto.hannoVotato} />
  {:else if fase === "SECONDO_VOTO" && v.votoTrimestre?.principale}
    <div class="pannello evidenza">
      <div class="secondario tenue">{testi.voto.principale}</div>
      <div class="grande">{descriviPacchetto(v.votoTrimestre.principale, v.ordineDelGiorno, unita)}</div>
      <div class="secondario">{testo(testi.voto.alternativa, { n: v.votoTrimestre.proposteAlternativa ?? 0 })}</div>
    </div>
    <Presenze stato={s} fatti={v.votoTrimestre.hannoVotato} titolo={testi.voto.hannoVotato} />
  {:else if fase === "MOSSA_PRIVATA"}
    {#if v.votoTrimestre?.approvato}
      <div class="secondario">✔ {testo(testi.voto.approvato, { pacchetto: descriviPacchetto(v.votoTrimestre.approvato, v.ordineDelGiorno, unita) })}</div>
    {/if}
    <Presenze stato={s} fatti={v.hannoSceltoLaMossa} titolo={testi.mossa.hannoScelto} />
  {:else if fase === "RISOLUZIONE"}
    {#if esitoMosse && esitoMosse.tipo === "ESITO_MOSSE_PRIVATE"}
      <div class="pannello evidenza"><div class="numero oro">{esitoMosse.perAzienda} su {esitoMosse.partecipanti}</div><div>{esitoMosse.causa}</div></div>
    {/if}
    <div class="elenco">
      {#each risultati.voci as r, i (i)}<div>▸ {r}</div>{/each}
      {#if risultati.totale > 1}<div class="pagine">{risultati.numero}/{risultati.totale}</div>{/if}
    </div>
  {:else if fase === "DOMANDA"}
    <Presenze stato={s} fatti={v.finale.hannoRisposto} titolo={testi.finale.hannoRisposto} />
  {:else if fase === "NOMINA"}
    <Presenze stato={s} fatti={v.finale.hannoVotato} titolo={testi.finale.hannoVotato} />
  {:else if fase === "BALLOTTAGGIO" && v.finale.ballottaggio}
    <div class="pannello evidenza">
      <div class="secondario tenue">{testi.finale.candidati}</div>
      <div class="candidati">{#each v.finale.ballottaggio.candidati as c (c)}<span>{nomeDi(s, c)}</span>{/each}</div>
      {#if memoria.avvisoBallottaggio}<div class="avviso">⚠ {memoria.avvisoBallottaggio}</div>{/if}
    </div>
    <Presenze stato={s} fatti={v.finale.hannoVotato} titolo={testi.finale.hannoVotato} tra={v.finale.ballottaggio.votanti} />
  {:else if fase === "PUNTEGGIO" || fase === "FINE"}
    <div class="secondario tenue">{testi.punteggio.classifica}</div>
    <ol class="classifica">
      {#each righeClassifica.voci as r (r.id)}
        <li>
          <span class="nome"><span class="posto oro">{classifica.findIndex((x) => x.id === r.id) + 1}.</span> {nomeDi(s, r.id)}</span>
          <span class="punti oro">{r.totale}</span>
          <span class="dettagli secondario">
            {#if ruolo(r.id)}<b class:spia={ruolo(r.id) === testi.punteggio.spia}>{ruolo(r.id)}</b>{/if}
            {#if carattere(r.id)} · {carattere(r.id)}{/if}
            {#if v.obiettivi?.[r.id]} · {testi.punteggio.obiettivo}: {v.obiettivi[r.id]?.nome}{/if}
          </span>
        </li>
      {/each}
    </ol>
    {#if righeClassifica.totale > 1}<div class="pagine">{righeClassifica.numero}/{righeClassifica.totale}</div>{/if}
  {:else if fase === "LETTURA_MESSAGGI"}
    {#if (v.letturaMessaggi ?? []).length === 0}
      <div class="tenue">{testi.messaggi.nessuno}</div>
    {:else}
      <div class="messaggi">
        {#each messaggi.voci as m (m.id)}
          <div class="messaggio pannello secondario">
            <b>T{m.trimestre} · {nomeDi(s, m.da)} → {nomeDi(s, m.a)}</b>{#if m.anonimo} <i class="tenue">({testi.messaggi.anonimo})</i>{/if}
            {#if m.testo}<div>«{m.testo}»</div>{/if}
            {#if m.segreto}<div>📄 {testi.messaggi.segreto}: {m.segreto.titolo}{#if m.segreto.falso} <b class="spia">({testi.messaggi.falso})</b>{/if}</div>{/if}
          </div>
        {/each}
      </div>
      {#if messaggi.totale > 1}<div class="pagine">{messaggi.numero}/{messaggi.totale}</div>{/if}
    {/if}
  {/if}
</div>

<style>
  .fase { display: flex; flex-direction: column; gap: 2.2vh; height: 100%; }
  .invito { margin: 0; font-family: var(--serif); font-size: var(--t-grande); color: var(--oro); }
  .sopra { margin-bottom: -1vh; }
  .pacchetti { margin: 0; padding-left: 3vh; font-size: var(--t-secondario); }
  .pacchetti li { margin: 0.4vh 0; }
  .evidenza { display: flex; flex-direction: column; gap: 1vh; }
  .grande { font-family: var(--serif); font-size: var(--t-grande); }
  .numero { font-size: var(--t-numero); font-weight: 800; line-height: 1; font-family: var(--serif); }
  .elenco, .annunci { display: flex; flex-direction: column; gap: 1.2vh; }
  .annunci { font-size: var(--t-secondario); }
  .pagine { align-self: flex-end; font-size: var(--t-minimo); color: var(--tenue); }
  .candidati { display: flex; gap: 4vh; font-family: var(--serif); font-size: var(--t-titolo); }
  .avviso { color: var(--attenzione); font-size: var(--t-secondario); }
  .classifica { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 1.4vh; }
  .posto { display: inline-block; min-width: 5vh; }
  .classifica li { display: grid; grid-template-columns: 1fr auto; column-gap: 3vh; }
  .classifica .nome { font-family: var(--serif); font-size: var(--t-grande); }
  .classifica .punti { font-size: var(--t-grande); font-weight: 800; text-align: right; }
  .classifica .dettagli { grid-column: 1 / -1; color: var(--tenue); padding-left: 5vh; }
  .spia { color: var(--negativo); }
  .messaggi { display: flex; flex-direction: column; gap: 1.2vh; }
  .messaggio { padding: 1.2vh 2vh; }
</style>
