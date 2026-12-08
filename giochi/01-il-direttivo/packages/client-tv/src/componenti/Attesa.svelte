<!-- Sala d'attesa: codice, QR, chi è al tavolo, comandi per aggiungere bot e cominciare (GDD §7.1). -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { StatoDispositivo } from "@il-direttivo/server/stanza";
  import { testo } from "../lib/logica";

  let { stato, indirizzo, comando }: { stato: StatoDispositivo; indirizzo: string; comando: ((tipo: string, valore?: boolean) => void) | null } = $props();
  const i = $derived(stato.info);
  const n = $derived(i.partecipanti.length);
</script>

<div class="attesa">
  <header>
    <h1 class="oro">{testi.titolo}</h1>
    <div class="tenue secondario">{testi.sottotitolo}</div>
  </header>
  <div class="centro">
    <div class="pannello ingresso">
      <img class="qr" src="/qr/{i.codice}" alt="QR" />
      <div>
        <div class="secondario tenue">{testi.attesa.codice}</div>
        <div class="codice oro">{i.codice}</div>
        <div class="secondario tenue">{testi.attesa.inquadra}</div>
        <div class="secondario indirizzo">{indirizzo}/p/{i.codice}</div>
      </div>
    </div>
    <div class="pannello tavolo">
      <h2>{testo(testi.attesa.giocatori, { n, max: config.giocatori.massimo })}</h2>
      {#if n === 0}
        <p class="tenue secondario">{testi.attesa.nessuno}</p>
      {:else}
        <ul>
          {#each i.partecipanti as p (p.id)}
            <li class:scollegato={!p.connesso}>{p.bot ? "🤖" : "📱"} {p.nome}{p.id === i.capo ? " ⭐" : ""}</li>
          {/each}
        </ul>
      {/if}
      <p class="secondario" class:tenue={n < config.giocatori.minimo}>
        {n < config.giocatori.minimo ? testo(testi.attesa.minimo, { min: config.giocatori.minimo }) : "✔ " + testi.attesa.pronti}
      </p>
      {#if comando}
        <div class="bottoni">
          <button onclick={() => comando("AGGIUNGI_BOT")}>{testi.comandi.aggiungiBot}</button>
          <button onclick={() => comando("TOGLI_BOT")}>{testi.comandi.togliBot}</button>
          <label class="secondario"><input type="checkbox" checked={i.opzioni.botSpie} onchange={(e) => comando("BOT_SPIE", e.currentTarget.checked)} /> {testi.comandi.botSpie}</label>
          <button class="primario" disabled={n < config.giocatori.minimo} onclick={() => comando("AVVIA")}>{testi.comandi.avvia}</button>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .attesa { height: 100%; padding: 5vh 5vw; display: flex; flex-direction: column; gap: 4vh; }
  h1 { font-size: var(--t-titolo); }
  .centro { display: grid; grid-template-columns: auto 1fr; gap: 4vh; align-items: start; }
  .ingresso { display: flex; flex-direction: column; gap: 2vh; align-items: center; text-align: center; }
  .qr { width: 34vh; height: 34vh; background: #fff; padding: 1vh; border-radius: 1vh; }
  .codice { font-size: 14vh; font-weight: 800; letter-spacing: 2vh; font-family: var(--serif); line-height: 1.1; }
  .indirizzo { font-family: monospace; }
  h2 { font-size: var(--t-grande); margin-bottom: 2vh; }
  ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1vh 3vh; }
  li { font-size: var(--t-principale); }
  .scollegato { opacity: 0.5; }
  .bottoni { display: flex; flex-wrap: wrap; gap: 1.5vh; align-items: center; margin-top: 2vh; }
  input { width: 2.5vh; height: 2.5vh; }
  button:disabled { opacity: 0.4; cursor: default; }
</style>
