<!-- Comandi della partita sulla TV (D-080): spariscono se il mouse resta fermo, ricompaiono muovendolo. -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";

  let { inPausa, finita, comando, nuovaStanza }: { inPausa: boolean; finita: boolean; comando: (tipo: string) => void; nuovaStanza: () => void } = $props();
  let visibili = $state(true);
  let attesa: ReturnType<typeof setTimeout> | undefined;
  const mostra = () => {
    visibili = true;
    clearTimeout(attesa);
    attesa = setTimeout(() => (visibili = false), config.tv.secondiNascondiComandi * 1000);
  };
  $effect(() => {
    mostra();
    return () => clearTimeout(attesa);
  });
</script>

<svelte:window onmousemove={mostra} onkeydown={mostra} />

<div class="comandi" class:nascosti={!visibili}>
  {#if !finita}
    {#if inPausa}
      <button class="primario" onclick={() => comando("RIPRENDI")}>{testi.comandi.riprendi}</button>
    {:else}
      <button onclick={() => comando("PAUSA")}>{testi.comandi.pausa}</button>
    {/if}
    <button onclick={() => comando("AVANTI")}>{testi.comandi.avanti}</button>
  {/if}
  <button onclick={nuovaStanza}>{testi.comandi.nuovaStanza}</button>
</div>

<style>
  .comandi { position: fixed; right: 2vw; bottom: 2vh; display: flex; gap: 1vh; transition: opacity 0.4s; }
  .nascosti { opacity: 0; pointer-events: none; }
</style>
