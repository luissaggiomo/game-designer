/**
 * Anteprime della schermata TV (solo sviluppo): registra una partita con i bot e salva i
 * fotogrammi in dist/anteprime.json. Poi: http://localhost:3000/tv/?anteprima=N
 * Comando (dalla cartella del gioco): corepack pnpm anteprime -- [seme] [bot]
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { registraPartita } from "../test/partita-registrata.js";

const [seme = "4", bot = "5"] = process.argv.slice(2).filter((a) => a !== "--");
const fotogrammi = registraPartita(Number(seme), Number(bot));
writeFileSync(fileURLToPath(new URL("../dist/anteprime.json", import.meta.url)), JSON.stringify(fotogrammi));
fotogrammi.forEach((f, i) => console.log(`${i}\t${f.etichetta}`));
