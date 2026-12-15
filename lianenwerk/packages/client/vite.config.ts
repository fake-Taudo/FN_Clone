import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: r("."),
  base: "./",
  publicDir: r("./public"),
  resolve: { alias: { "@sim": r("../sim/src"), "@data": r("../../data") } },
  server: { fs: { allow: [r("../..")] }, host: true, port: 5173 },
  worker: { format: "es" },
  build: {
    outDir: r("./dist"),
    emptyOutDir: true,
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
