<!-- Le proposte del trimestre: solo titolo e costo (GDD §8.2). "quante" = quante mostrarne (rivelazione una alla volta). -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { VistaTV } from "@il-direttivo/engine";

  type Proposta = VistaTV["ordineDelGiorno"][number];
  let { proposte, quante = null, compatte = false }: { proposte: Proposta[]; quante?: number | null; compatte?: boolean } = $props();
  const visibili = $derived(quante === null ? proposte : proposte.slice(0, quante));
</script>

<div class="proposte" class:compatte>
  {#each visibili as p, i (p.id)}
    <div class="carta pannello" class:nuova={quante !== null && i === visibili.length - 1}>
      <div class="titolo">{p.titolo}</div>
      <div class="costo oro">{p.costo} {config.cassa.unita}</div>
      {#if p.approvata}<div class="approvata">✔ {testi.proposte.approvata}</div>{/if}
    </div>
  {/each}
</div>

<style>
  .proposte { display: flex; flex-direction: column; gap: 1.6vh; }
  .carta { display: flex; align-items: center; gap: 3vh; }
  .titolo { flex: 1; font-family: var(--serif); font-size: var(--t-grande); }
  .costo { font-size: var(--t-grande); font-weight: 700; white-space: nowrap; }
  .approvata { color: var(--positivo); font-size: var(--t-secondario); font-weight: 700; white-space: nowrap; }
  .compatte .titolo, .compatte .costo { font-size: var(--t-principale); }
  .compatte .carta { padding: 1.2vh 2vh; }
  .nuova { animation: entra 0.6s ease-out; border-color: var(--oro); }
  @keyframes entra { from { opacity: 0; transform: translateY(2vh); } to { opacity: 1; transform: none; } }
</style>
