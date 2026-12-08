<!--
  Schermata TV (Architettura §3.3). Si collega al server, crea (o ritrova) la stanza e mostra
  la sala d'attesa o il tabellone. Solo visualizzazione; i comandi (D-080) ci sono se questa
  pagina ha creato la stanza.
  Anteprima (solo sviluppo): /tv/?anteprima=N mostra lo stato N di anteprime.json, senza server.
-->
<script lang="ts">
  import { io } from "socket.io-client";
  import testi from "@il-direttivo/content/testi-tv.json";
  import type { StatoDispositivo } from "@il-direttivo/server/stanza";
  import { aggiorna, memoriaVuota, type Memoria } from "./lib/logica";
  import Attesa from "./componenti/Attesa.svelte";
  import Comandi from "./componenti/Comandi.svelte";
  import Tabellone from "./Tabellone.svelte";

  const CHIAVE = "direttivo-tv";
  const parametri = new URLSearchParams(location.search);
  const anteprima = parametri.get("anteprima");

  let memoria: Memoria = $state(memoriaVuota());
  let adesso = $state(Date.now());
  let collegato = $state(false);
  let indirizzo = $state("");
  const ora = $derived(adesso + memoria.differenza);

  const leggi = (): { codice?: string; token?: string } | null => {
    try {
      return JSON.parse(localStorage.getItem(CHIAVE) ?? "null");
    } catch {
      return null;
    }
  };
  const salva = (codice: string, token?: string) => {
    try {
      localStorage.setItem(CHIAVE, JSON.stringify({ codice, token }));
    } catch {
      /* il browser non salva: pazienza, si crea una stanza nuova al prossimo avvio */
    }
  };

  let comando: ((tipo: string, valore?: boolean) => void) | null = $state(null);
  // Collegata più sotto, quando c'è il collegamento al server.
  let azzeraStanza: (() => void) | null = null;
  const nuovaStanza = () => azzeraStanza?.();

  $effect(() => {
    // In anteprima il tempo è fermo, così il fotogramma resta quello scelto.
    if (anteprima !== null) return;
    const giro = setInterval(() => (adesso = Date.now()), 250);
    return () => clearInterval(giro);
  });

  if (anteprima !== null) {
    // Sviluppo: stati registrati da una partita con i bot (scripts/anteprime.ts).
    fetch("anteprime.json")
      .then((r) => r.json())
      .then((elenco: { memoria: Memoria; ora: number }[]) => {
        const scelto = elenco[Number(anteprima)] ?? elenco[0]!;
        memoria = scelto.memoria;
        memoria.differenza = scelto.ora - adesso;
        collegato = true;
        indirizzo = "http://192.168.1.20:3000";
      });
  } else {
    fetch("/info")
      .then((r) => r.json())
      .then((d: { indirizzo: string }) => (indirizzo = d.indirizzo))
      .catch(() => {});

    const socket = io({ transports: ["websocket", "polling"] });
    const crea = () =>
      socket.emit("tv:crea", {}, (r: { ok: boolean; codice: string; token: string }) => {
        if (r.ok) salva(r.codice, r.token);
      });
    socket.on("connect", () => {
      collegato = true;
      const vecchia = leggi();
      if (vecchia?.codice) socket.emit("tv:entra", vecchia, (r: { ok: boolean }) => (r.ok ? undefined : crea()));
      else crea();
    });
    socket.on("disconnect", () => (collegato = false));
    socket.on("stato", (s: StatoDispositivo) => {
      memoria = aggiorna(memoria, s, Date.now());
      comando = s.info.sonoCapo
        ? (tipo, valore) =>
            socket.emit("comando", { tipo, valore }, (r: { ok: boolean; errore?: string }) => {
              if (!r.ok && r.errore) alert(r.errore);
            })
        : null;
    });
    azzeraStanza = () => {
      try {
        localStorage.removeItem(CHIAVE);
      } catch {
        /* niente */
      }
      memoria = memoriaVuota();
      crea();
    };
  }
</script>

{#if !collegato}
  <div class="messaggio">{memoria.stato ? testi.collegamentoPerso : testi.collegamento}</div>
{:else if !memoria.stato}
  <div class="messaggio">{testi.collegamento}</div>
{:else if memoria.stato.info.stato === "ATTESA" || !memoria.stato.vista}
  <Attesa stato={memoria.stato} {indirizzo} {comando} />
{:else}
  <Tabellone {memoria} {ora} />
  {#if comando}
    <Comandi inPausa={memoria.stato.info.timer.inPausa} finita={memoria.stato.vista.fase.nome === "FINE"} {comando} {nuovaStanza} />
  {/if}
{/if}

<style>
  .messaggio { height: 100%; display: flex; align-items: center; justify-content: center; font-family: var(--serif); color: var(--oro); }
</style>
