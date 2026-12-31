import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { vorspannbild } from "./src/kunst/flieger";
import { namenbild } from "./src/kunst/namen";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const pkg = JSON.parse(readFileSync(r("../../package.json"), "utf8")) as { version: string };

const texte = JSON.parse(readFileSync(r("../../data/texts.de.json"), "utf8")) as { ui: { start: { laedt: string; namen: { von: string; name: string; mit: string } } } };

export default defineConfig({
  // Namens-Vorspann, Himmel, Doppeldecker und „Lädt…“ stehen fertig in der Seite, bevor das Programm geladen ist
  plugins: [{ name: "vorspann", transformIndexHtml: (html: string) => html.replace("<!--namen-->", () => namenbild(texte.ui.start.namen)).replace("<!--vorspann-->", () => vorspannbild(texte.ui.start.laedt)) }],
  root: r("."),
  base: "./",
  publicDir: r("./public"),
  resolve: { alias: { "@sim": r("../sim/src"), "@data": r("../../data") } },
  server: { fs: { allow: [r("../..")] }, host: true, port: 5173 },
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  worker: { format: "es" },
  build: {
    outDir: r("./dist"),
    emptyOutDir: true,
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
