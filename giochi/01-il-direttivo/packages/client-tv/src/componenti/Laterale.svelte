<!-- Colonna destra: corsa di mercato, cassa, il direttivo, avviso fisso sulla spia (GDD §17.1, D-061). -->
<script lang="ts">
  import testi from "@il-direttivo/content/testi-tv.json";
  import config from "@il-direttivo/content/config.json";
  import type { StatoDispositivo } from "@il-direttivo/server/stanza";
  import { proporzioni } from "../lib/logica";

  let { stato }: { stato: StatoDispositivo } = $props();
  const v = $derived(stato.vista!);
  const corsa = $derived([{ nome: testi.mercato.azienda, quota: v.azienda.quota, nostra: true }, ...v.concorrenti.map((c) => ({ nome: c.nome, quota: c.quota, nostra: false }))]);
  const barre = $derived(proporzioni(corsa.map((c) => c.quota)));
  const attesi = $derived(stato.info.inAttesaDi);
  const tenuti = $derived(stato.info.tenutiAdAgire);
  // ✔ = ha agito · … = deve ancora agire · niente = non tocca a lui (es. candidato al ballottaggio).
  const segno = (id: string) => (!attesi || !tenuti || !tenuti.includes(id) ? "" : attesi.includes(id) ? testi.giocatori.daFare : testi.giocatori.fatto);
  const avviso = $derived(v.giocatori.length >= config.giocatori.massimo ? testi.avvisoSpia.piu : testi.avvisoSpia.una);
  const connesso = (id: string) => stato.info.partecipanti.find((p) => p.id === id)?.connesso !== false;
  const bot = (id: string) => stato.info.partecipanti.find((p) => p.id === id)?.bot === true;
</script>

<div class="laterale">
  <section class="pannello">
    <h3 class="oro">{testi.mercato.titolo}</h3>
    {#each corsa as c, i (c.nome)}
      <div class="riga" class:nostra={c.nostra}>
        <div class="etichetta"><span>{c.nome}</span><b>{c.quota}</b></div>
        <div class="barra"><div style:width="{Math.max(2, (barre[i] ?? 0) * 100)}%"></div></div>
      </div>
    {/each}
    <div class="cassa">{testi.mercato.cassa}: <b class="oro">{v.azienda.cassa} {config.cassa.unita}</b></div>
  </section>

  <section class="pannello direttivo">
    <h3 class="oro">{testi.giocatori.titolo}</h3>
    <ul>
      {#each v.giocatori as g (g.id)}
        <li class:licenziato={g.stato !== "ATTIVO"} class:scollegato={!connesso(g.id)}>
          <span class="segno">{segno(g.id)}</span>
          <span class="nome">{bot(g.id) ? "🤖 " : ""}{g.nome}</span>
          {#if g.stato !== "ATTIVO"}<span class="stato">{testi.giocatori.licenziato}</span>{/if}
          {#if !connesso(g.id)}<span class="stato">📵 {testi.giocatori.scollegato}</span>{/if}
          {#if g.pauseCaffe > 0}<span class="stato">☕ {g.pauseCaffe}</span>{/if}
        </li>
      {/each}
    </ul>
  </section>

  <div class="avviso">{avviso}</div>
</div>

<style>
  .laterale { display: flex; flex-direction: column; gap: 2vh; height: 100%; }
  h3 { font-size: var(--t-secondario); text-transform: uppercase; letter-spacing: 0.3vh; margin-bottom: 1vh; }
  .riga { margin: 1vh 0; }
  .etichetta { display: flex; justify-content: space-between; font-size: var(--t-secondario); }
  .etichetta b { font-size: var(--t-principale); }
  .nostra .etichetta { color: var(--oro); font-weight: 700; }
  .barra { height: 1.6vh; background: var(--fondo); border-radius: 0.8vh; overflow: hidden; margin-top: 0.4vh; }
  .barra div { height: 100%; background: var(--tenue); transition: width 1s ease; }
  .nostra .barra div { background: var(--oro); }
  .cassa { font-size: var(--t-secondario); margin-top: 1.4vh; }
  .direttivo { flex: 1; overflow: hidden; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 0.6vh 2vh; }
  li { font-size: var(--t-secondario); display: flex; flex-wrap: wrap; column-gap: 1vh; align-items: baseline; min-width: 0; }
  .segno { width: 2.4vh; color: var(--oro); }
  .nome { font-weight: 600; }
  .stato { font-size: var(--t-minimo); color: var(--tenue); width: 100%; padding-left: 3.4vh; }
  .licenziato .nome { text-decoration: line-through; color: var(--tenue); }
  .scollegato .nome { opacity: 0.6; }
  .avviso { font-size: var(--t-minimo); color: var(--attenzione); text-align: center; }
</style>
