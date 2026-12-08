import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

// Schermata TV: servita dal server di gioco all'indirizzo /tv/.
// Obiettivo di compilazione abbassato per i browser datati di smart TV e chiavette (D-004, Architettura §4.1).
export default defineConfig({
  base: "/tv/",
  plugins: [svelte({ configFile: fileURLToPath(new URL("./svelte.config.js", import.meta.url)) })],
  build: { target: "es2017", outDir: "dist", emptyOutDir: true },
  test: {
    name: "client-tv",
    environment: "happy-dom",
    include: ["test/**/*.test.ts"],
  },
  resolve: process.env.VITEST ? { conditions: ["browser"] } : {},
});
