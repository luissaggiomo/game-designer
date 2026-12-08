<!-- Il tabellone durante la partita: testata con fase e timer, pannello centrale, colonna laterale, ultime notizie. -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { Memoria } from "./lib/logica";
  import { formatoTempo, msScena, secondiRimasti } from "./lib/logica";
  import Fase from "./componenti/Fase.svelte";
  import Laterale from "./componenti/Laterale.svelte";
  import Scena from "./componenti/Scena.svelte";

  let { memoria, ora }: { memoria: Memoria; ora: number } = $props();
  const s = $derived(memoria.stato!);
  const resto = $derived(secondiRimasti(s, ora));
  const scenaMs = $derived(msScena(s, ora));
  const urgente = $derived(resto !== null && resto <= config.tv.secondiAvvisoTimer && !s.info.timer.inPausa);
</script>

<div class="tabellone">
  <header>
    <div class="marchio">
      <h1 class="oro">{testi.titolo}</h1>
      <div class="tenue secondario">{testi.sottotitolo}</div>
    </div>
    <h2 class="fase">{s.info.descrizioneFase}</h2>
    <div class="timer" class:urgente>
      {#if s.info.timer.inPausa}
        <span class="pausa">⏸ {testi.timer.pausa}</span>
      {:else if scenaMs > 0}
        <span class="secondario">👀 {testi.timer.guardaQui}</span>
      {:else if resto !== null}
        {urgente ? "⚠" : "⏱"} {formatoTempo(resto)}
      {:else}
        <span class="secondario tenue">{testi.timer.soloAvanti}</span>
      {/if}
    </div>
  </header>

  <main>
    <section class="centro">
      {#if scenaMs > 0 && memoria.scena}
        <Scena {memoria} scena={memoria.scena} msRimasti={scenaMs} />
      {:else}
        <Fase {memoria} {ora} />
      {/if}
    </section>
    <aside><Laterale stato={s} /></aside>
  </main>

  <footer>
    <span class="oro">{testi.cronaca}:</span>
    {memoria.cronaca[0] ?? ""}
  </footer>
</div>

<style>
  .tabellone { height: 100%; padding: 4vh 5vw; display: grid; grid-template-rows: auto 1fr auto; gap: 2.5vh; }
  header { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 4vh; border-bottom: 0.3vh solid var(--oro-scuro); padding-bottom: 1.5vh; }
  .marchio h1 { font-size: var(--t-grande); line-height: 1; }
  .fase { font-size: var(--t-principale); text-align: center; }
  .timer { font-size: var(--t-numero); font-weight: 800; font-family: var(--serif); min-width: 28vh; text-align: right; line-height: 1; }
  .timer.urgente { color: var(--attenzione); }
  .pausa { color: var(--attenzione); font-size: var(--t-grande); }
  main { display: grid; grid-template-columns: 1.7fr 1fr; gap: 4vh; min-height: 0; }
  .centro { min-height: 0; overflow: hidden; }
  aside { min-height: 0; }
  footer { font-size: var(--t-secondario); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border-top: 0.2vh solid var(--pannello-chiaro); padding-top: 1vh; }
</style>
