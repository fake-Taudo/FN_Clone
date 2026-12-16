import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@sim": fileURLToPath(new URL("./packages/sim/src", import.meta.url)),
      "@data": fileURLToPath(new URL("./data", import.meta.url)),
    },
  },
  // Simulationstests laufen parallel auf allen Kernen; 5 s Standardlimit reichen dann nicht immer.
  test: { include: ["tests/**/*.test.ts"], environment: "node", testTimeout: 30_000 },
});
