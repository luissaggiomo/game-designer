import { defineConfig } from "vitest/config";

// Test di tutti i pacchetti, lanciati dalla cartella del gioco con `pnpm test`.
// La schermata TV ha una configurazione propria (Svelte, finto browser): packages/client-tv/vite.config.ts.
export default defineConfig({
  test: {
    projects: [
      { test: { name: "motore-server", include: ["packages/*/test/**/*.test.ts"], exclude: ["packages/client-tv/**", "**/node_modules/**"] } },
      "packages/client-tv",
    ],
  },
});
