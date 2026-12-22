// Rendert die App-Symbole (Touch-Icon und Manifest) aus einer eigenen Zeichnung: Herzbaum vor einem Zahnrad.
//   node tools/ui/app-icons.mjs
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launch, ROOT } from "./lib.mjs";

const L = "#2B2D42";
const zaehne = Array.from({ length: 12 }, (_, i) => `<rect x="238" y="58" width="36" height="46" rx="9" transform="rotate(${i * 30} 256 250)"/>`).join("");
// Alles Wichtige liegt in der mittleren Fläche (80 %), damit runde Masken nichts abschneiden
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs><radialGradient id="g" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#3FB56A"/><stop offset="1" stop-color="#14563A"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<path d="M0 408c90-34 170-44 256-44s166 10 256 44v104H0z" fill="#1E6B42"/>
<g fill="#F2B632" stroke="${L}" stroke-width="13" stroke-linejoin="round">${zaehne}<circle cx="256" cy="250" r="158"/></g><circle cx="256" cy="250" r="128" fill="#FFE28A" stroke="${L}" stroke-width="11"/>
<path d="M214 286c2 60-12 100-58 126 34 6 62 0 84-14 6 14 26 14 32 0 22 14 50 20 84 14-46-26-60-66-58-126z" fill="#8A5A36" stroke="${L}" stroke-width="14" stroke-linejoin="round"/>
<path d="M256 90c40-6 78 14 88 46 40 4 62 38 52 72 8 40-24 74-66 70-20 24-54 30-74 14-20 16-54 10-74-14-42 4-74-30-66-70-10-34 12-68 52-72 10-32 48-52 88-46z" fill="#3FC46A" stroke="${L}" stroke-width="15" stroke-linejoin="round"/>
<path d="M170 178c4-22 22-34 42-34M226 122c12-8 26-10 40-8" fill="none" stroke="#A9F0B8" stroke-width="14" stroke-linecap="round"/>
<path d="M256 262c-38-24-58-44-58-68 0-18 14-31 31-31 12 0 21 6 27 16 6-10 15-16 27-16 17 0 31 13 31 31 0 24-20 44-58 68z" fill="#FF4F81" stroke="${L}" stroke-width="13" stroke-linejoin="round"/><path d="M220 186c2-6 6-9 12-10" fill="none" stroke="#FFC2D3" stroke-width="10" stroke-linecap="round"/>
</svg>`;
const out = join(ROOT, "packages/client/public/icons");
mkdirSync(out, { recursive: true });
const b = await launch();
for (const n of [180, 192, 512]) {
  const page = await b.newPage({ viewport: { width: n, height: n }, deviceScaleFactor: 1 });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);
  await page.screenshot({ path: join(out, `app-${n}.png`) });
  await page.close();
}
await b.close();
console.log("App-Symbole in packages/client/public/icons");
