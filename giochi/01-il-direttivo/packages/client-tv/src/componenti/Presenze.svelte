<!-- Chi ha già agito (✔) e chi no (…), tra i membri del direttivo: mai cosa ha scelto (D-019). -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import type { StatoDispositivo } from "@il-direttivo/server/stanza";

  let { stato, fatti, titolo, tra = null }: { stato: StatoDispositivo; fatti: string[]; titolo: string; tra?: string[] | null } = $props();
  const membri = $derived((stato.vista?.giocatori ?? []).filter((g) => g.stato === "ATTIVO" && (tra === null || tra.includes(g.id))));
</script>

<div class="presenze">
  <div class="secondario tenue">{titolo}: {membri.filter((g) => fatti.includes(g.id)).length} su {membri.length}</div>
  <ul>
    {#each membri as g (g.id)}
      <li class:fatto={fatti.includes(g.id)}>
        <span class="segno">{fatti.includes(g.id) ? testi.giocatori.fatto : testi.giocatori.daFare}</span>
        {g.nome}
      </li>
    {/each}
  </ul>
</div>

<style>
  ul { list-style: none; padding: 0; margin: 1vh 0 0; display: flex; flex-wrap: wrap; gap: 1vh 3vh; }
  li { font-size: var(--t-secondario); color: var(--tenue); }
  li.fatto { color: var(--testo); font-weight: 600; }
  .segno { display: inline-block; width: 3vh; color: var(--oro); }
</style>
