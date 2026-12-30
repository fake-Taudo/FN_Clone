// Bewohner des Homescreens: Ranka als Forscher mit Tropenhelm und Karte, zwei Affen mit Spieltafeln, Feuerwerk an Kleinteilen.
// Gezeichnet in feinen Einheiten (5 je Szenen-Einheit), Kontur wie bei den Turm-Affen.
import { bild, ei, fleck, heller, kurve, m, oval, strich, v } from "./mal";

const K = "#33180A", W = 9, FELL = "#8F4A22", FELL2 = "#A65A2C", HAUT = "#D88A42", HAUT2 = "#E29A50";
const fell = (d: string, innen = "", f = `${FELL2},${FELL}@.6,#6E3416`) => m(d, f, { k: W, kontur: K, innen, licht: [heller(FELL2, 0.14), -3, 9] });
const haut = (d: string, innen = "") => m(d, `${HAUT2},${HAUT}@.6,#B96F30`, { k: W, kontur: K, innen, licht: [heller(HAUT2, 0.2), -2, 7] });
/** Gliedmaß als dicke Linie mit Kontur. */
const glied = (d: string, w: number, f: string) => strich(d, w + W * 2, K) + strich(d, w, f);
const fuss = (x: number, y: number, k = 1, dreh = 0) => v(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, haut("M-52 22C-60-12-34-40 0-38C38-36 62-14 60 12C58 30 40 34 18 34H-28C-42 34-50 32-52 22Z", strich("M34-14Q46 0 42 16M14-20Q26-6 22 12", 6, "#8E5020")));

/** Forscher mit Tropenhelm, 190 × 200 Szenen-Einheiten; Nullpunkt der Szene links oben bei (850, 444). */
export function forscher(zu = false): string {
  const glas = (x: number, y: number, rx: number, ry: number, px: number, py: number) => v(`rotate(-24 ${x} ${y})`, m(ei(x, y, rx, ry, 0), zu ? `${HAUT},#C67A38` : "#FFFFFF,#EDF0F8", { innen: zu ? strich(`M${x - 40} ${y + 4}Q${x} ${y + 26} ${x + 40} ${y + 4}`, 9, K) : `<path d="M${x - rx} ${y - ry}H${x + rx}V${y - ry * 0.42}Q${x} ${y - ry * 0.1} ${x - rx} ${y - ry * 0.3}Z" fill="${HAUT}"/>` }) + (zu ? "" : v(`rotate(24 ${px} ${py})`, oval(px, py, 17, 21, "#5A1D10") + oval(px + 6, py - 8, 6, 7, "#FFFFFF"))) + strich(ei(x, y, rx, ry, 0), 22, "#17120F") + strich(`M${x - rx * 0.66} ${y - ry * 0.5}Q${x - rx * 0.2} ${y - ry * 0.9} ${x + rx * 0.3} ${y - ry * 0.8}`, 7, "#6A6F80"));
  return bild("0 0 950 1030", fleck(520, 940, 300, 56, "#5E5443", 0.6)
    // Schwanz und Rucksack
    + glied("M330 775C250 800 150 800 105 762C84 738 88 706 112 694", 46, "#8A451F") + strich("M320 760C250 784 168 784 124 752", 8, "#B9692F", 0.7)
    + m(kurve("290,440 318,420 360,440 372,560 380,700 420,800 380,800 330,772 296,740 286,610 252,600 244,540 250,484"), "#EDE7E4,#CFC5C6@.6,#A99DA3", { k: W, kontur: K, innen: strich("M286 610Q320 612 340 590M300 470Q330 480 344 520", 7, "#8F838B") })
    // Beine und Rumpf
    + glied("M440 800C424 836 424 860 440 892", 40, HAUT) + glied("M560 790C566 820 572 840 588 862", 38, "#C67A38") + fuss(604, 884, 1.12, 10) + fuss(476, 912, 1.2, 8)
    + fell(kurve("330,470 420,440 620,440 720,500 736,620 730,740 690,820 600,850 480,846 400,800 350,700 322,580"), oval(560, 740, 110, 120, HAUT) + `<path d="M330 640Q500 780 720 640V860H330Z" fill="#5E2B10" opacity=".25"/>`)
    // Gesicht unter dem Helm
    + m(kurve("420,520 560,470 720,500 770,580 740,680 640,720 520,712 440,650"), `${HAUT2},${HAUT}@.5,#BE7434`, { innen: strich("M560 690Q610 706 660 680", 9, "#7A3A18") + oval(612, 652, 9, 7, "#7A3A18") + oval(640, 646, 9, 7, "#7A3A18") })
    + strich("M600 590Q630 566 664 576", 20, "#17120F") + glas(728, 570, 74, 58, 742, 588) + glas(540, 590, 86, 66, 556, 602)
    // Karte mit Weg und Kreuz
    + m("M452 772L520 742L610 748L742 676L776 792L640 862L548 856L478 880Z", "#F8E9BE,#EBD49A@.5,#D3B473", { r: "sr", k: W, kontur: K, innen: strich("M520 742L548 856M610 748L640 862", 5, "#B99A5A", 0.8) + `<path d="M490 826Q540 780 580 806T680 782" fill="none" stroke="#5E8F2A" stroke-width="9" stroke-dasharray="20 13"/>` + strich("M694 744L724 774M722 740L698 778", 10, "#D8442E") + oval(560, 790, 16, 10, "#7FC4DE") })
    // Arme mit Fellmanschette
    + glied("M352 520C330 590 344 660 392 724C410 748 432 774 462 800", 62, HAUT) + strich("M352 520C330 590 344 650 372 696", 62, FELL) + strich("M336 540C322 590 330 640 352 680", 10, "#B9692F", 0.8) + haut(kurve("446,770 484,752 512,770 512,800 494,826 462,836 436,816 430,790"), strich("M486 782L510 786M480 804L502 808", 6, "#8E5020"))
    + haut(kurve("716,664 752,654 780,680 780,730 762,770 728,772 704,748 700,700"), strich("M704 716L728 716M706 738L728 740", 6, "#8E5020")) + oval(716, 668, 26, 22, "#6E3416")
    // Helm
    + m(kurve("230,286 262,236 330,196 420,110 560,68 690,104 780,200 840,266 886,350 880,430 830,490 740,524 600,530 470,500 340,436 250,356"), "#8E866A,#857D62@.5,#6A634C", { k: W + 1, kontur: "#241B12", licht: ["#ABA285", 0, 12], schatten: ["#544E3B", 8, -14], innen:
        m(kurve("330,196 420,110 560,68 690,104 780,200 802,296 740,370 620,398 480,380 380,320 326,256", true, 0.14), "#9A9276,#8A8267@.55,#736C54") + `<path d="M322 250Q400 356 560 384Q720 396 808 284L800 340Q730 420 590 420Q420 408 330 300Z" fill="#4E4836"/>`
        + strich("M560 78Q500 180 498 330M566 78Q640 200 652 372M556 78Q420 140 388 280M572 78Q720 150 756 316", 6, "#5E5844", 0.9) + fleck(480, 180, 130, 90, "#C9C0A2", 0.6) })
    + oval(566, 84, 34, 18, "#6A634C") + oval(566, 79, 28, 12, "#A39B7E")
    // Taschenlampe im Hutband
    + v("translate(362 318) rotate(42)", m("M-96-28H-52V28H-96C-108 16-108-16-96-28Z", "#F2EEFA,#C4BEDA@.6,#8E86AE", { k: 7, kontur: K }) + m("M-52-24H58V24H-52Z", "#5A5488,#3E3A6A@.5,#2B2850", { k: 7, kontur: K, innen: strich("M-30-26V26M-10-26V26M10-26V26", 5, "#25224A") + strich("M-48-13H54", 6, "#8A84BE") }) + m("M56-28H88C98-14 98 14 88 28H56Z", "#EFEBFA,#BDB6D6", { k: 7, kontur: K })));
}

interface Auge { x: number; y: number; rx: number; ry: number; px: number; py: number }
const augen = (l: Auge[], zu: boolean) => l.map((a) => (zu ? m(ei(a.x, a.y, a.rx, a.ry, 0), "#C67A38", { k: 7, kontur: K }) + strich(`M${a.x - a.rx * 0.8} ${a.y + 8}Q${a.x} ${a.y + a.ry * 0.7} ${a.x + a.rx * 0.8} ${a.y + 8}`, 8, K) : m(ei(a.x, a.y, a.rx, a.ry, 0), "#FFFFFF,#FFFFFF@.6,#E2E6F4", { k: 7, kontur: K }) + oval(a.px, a.py, 13, 21, "#2A0F06") + oval(a.px + 5, a.py - 8, 5, 6, "#FFFFFF"))).join("");
const braue = (x: number, y: number, dreh: number, b = 34) => v(`translate(${x} ${y}) rotate(${dreh})`, `<path d="M${-b}-17L${b}-20L${b - 4} 19L${-b + 4} 20Z" fill="#3E1B0B"/>`);
const tafel = (d: string, x: number, y: number) => m(d, "#8FB4DA,#5F88B8@.5,#3E6494", { r: "sr", k: W, kontur: "#1C2A44", licht: ["#C7DDF2", 4, 6] }) + `<path d="M${x} ${y - 14}L${x + 16} ${y}L${x} ${y + 14}L${x + 4} ${y}Z" fill="#17223A"/>`;

/** Zwei Affen mit Spieltafeln, 230 × 254 Szenen-Einheiten ab (1380, 390). Zeichnung im selben Raster wie die Vorlage (4,06 je Einheit). */
export function tafelaffen(zu = false): string {
  return bild("0 0 933 1030", fleck(250, 840, 210, 50, "#4A4A3A", 0.6) + fleck(600, 930, 230, 50, "#4A4A3A", 0.6)
    // ---- linker Affe ----
    + glied("M330 760C380 800 400 850 370 860", 34, "#7C3C1A") + glied("M190 690C176 750 180 780 196 806", 40, "#C67A38") + glied("M272 700C282 750 286 780 292 812", 40, "#C67A38") + fuss(216, 824, 0.92, 4) + fuss(312, 836, 0.92, 4)
    + fell(kurve("170,590 330,590 372,650 366,740 320,790 220,790 160,740 148,650"), oval(250, 740, 60, 60, HAUT))
    + m(kurve("150,600 200,570 330,572 384,608 372,650 318,664 210,664 158,642"), "#E8412A,#C9271B@.6,#971610", { k: W, kontur: K, innen: strich("M210 604Q250 640 300 604", 8, "#8A140E") })
    + glied("M150 636C120 676 118 706 146 742", 44, HAUT) + glied("M372 640C400 690 392 730 330 756", 46, HAUT)
    + tafel("M156 648L314 664L292 776L184 752Z", 248, 716) + haut(kurve("130,716 168,706 190,728 186,762 156,770 130,752"), strich("M168 724L188 730M164 742L184 748", 6, "#8E5020")) + haut(kurve("296,712 334,700 356,724 344,762 308,776 286,752"), strich("M288 730L308 730M288 746L306 750", 6, "#8E5020"))
    + haut(ei(86, 506, 34, 40, 0), oval(88, 510, 17, 22, "#A8602A")) 
    + fell("M250 268C340 262 420 340 420 440C420 540 370 606 256 608C140 608 88 540 88 440C88 340 160 270 250 268Z")
    + fell("M170 290C190 230 222 200 236 144C262 196 316 236 330 296C290 270 210 268 170 290Z") + `<path d="M170 296C210 264 290 262 332 300L300 330H200Z" fill="${FELL2}"/>`
    + m(kurve("114,430 170,404 232,452 262,472 296,440 350,398 402,420 408,500 370,566 300,592 256,598 200,592 140,560 112,500"), `${HAUT2},${HAUT}@.6,#BE7434`)
    + augen([{ x: 170, y: 512, rx: 48, ry: 45, px: 190, py: 534 }, { x: 332, y: 498, rx: 52, ry: 46, px: 310, py: 528 }], zu) + braue(168, 440, 12) + braue(288, 426, -14, 30)
    + strich("M242 566h.1M268 564h.1", 12, "#7A3A18") + strich("M226 588Q258 576 290 584", 8, "#7A3A18")
    // ---- rechter Affe ----
    + glied("M716 868C790 890 850 846 852 786C852 750 820 742 808 770", 40, "#8A451F") + strich("M724 856C784 872 834 838 838 788", 7, "#B9692F", 0.7)
    + glied("M536 790C528 830 530 850 542 876", 42, "#C67A38") + fuss(530, 892, 1.02, 0)
    + fell(kurve("500,620 600,600 690,640 740,740 746,840 690,884 590,890 520,850 484,760 480,680"), oval(590, 720, 64, 90, HAUT))
    + m(kurve("500,622 540,618 560,680 580,740 640,800 660,880 600,900 560,890 548,820 520,780 492,740"), "#5E8AC6,#3F67A6@.5,#294B80", { k: W, kontur: "#17223A", innen: strich("M516 630Q530 700 556 760", 7, "#8FB4E0", 0.8) }) + m(ei(592, 752, 30, 46, -14), "#FFFFFF,#D9DDE8")
    + glied("M600 850C606 880 610 890 620 900", 44, "#3F67A6") + fuss(618, 914, 1.06, 6)
    + glied("M690 660C734 720 744 780 706 850", 58, FELL2) + strich("M704 676C736 728 742 772 716 826", 9, "#C67A38", 0.6) + haut(kurve("646,816 700,806 740,840 732,884 690,900 650,880 634,846"), strich("M648 850L672 858M654 870L676 876", 6, "#8E5020"))
    + glied("M500 660C450 690 420 706 420 742", 46, HAUT)
    + tafel("M414 712L544 686L572 794L468 792Z", 486, 748) + haut(kurve("400,712 436,704 462,740 458,790 424,800 398,768"), strich("M438 748L460 752M436 768L456 774", 6, "#8E5020")) + haut(kurve("532,782 566,780 580,806 560,824 530,814"))
    + haut(ei(750, 552, 46, 50, 0), oval(748, 556, 23, 27, "#A8602A"))
    + fell("M592 292C700 286 772 364 772 458C772 560 716 628 594 630C480 630 422 560 422 462C422 366 492 294 592 292Z")
    + fell("M560 304C566 262 590 250 600 212C616 226 624 214 636 188C644 208 660 206 676 196C670 220 690 232 706 234C690 256 706 280 700 318C660 288 606 286 560 304Z") + `<path d="M560 312C606 284 664 288 702 326L676 350H580Z" fill="${FELL2}"/>`
    + m(kurve("438,440 480,410 524,456 548,470 590,434 650,416 706,456 712,540 670,604 600,622 530,624 470,600 436,540"), `${HAUT2},${HAUT}@.6,#BE7434`)
    + augen([{ x: 474, y: 516, rx: 44, ry: 56, px: 484, py: 526 }, { x: 612, y: 530, rx: 56, ry: 58, px: 596, py: 538 }], zu) + braue(476, 424, 6, 32) + braue(596, 426, -4, 40)
    + strich("M530 584h.1M556 584h.1", 12, "#7A3A18") + strich("M506 604Q540 616 572 602", 8, "#7A3A18"));
}
/** Gelbes Ausrufezeichen über Haus oder Hütte. */
export const ausruf = (): string => bild("0 0 48 120", m("M10 6C18 1 32 1 38 6C44 12 41 30 36 72C34 82 14 82 12 72C7 30 4 12 10 6Z", "#FFF07A,#FFDD3E@.5,#F5B921", { r: "sr", k: 4, kontur: "#A8690E", licht: ["#FFFBC4", 3, 3] }) + m(ei(24, 101, 15, 14, 0), "#FFF07A,#F5B921", { k: 4, kontur: "#A8690E", licht: ["#FFFBC4", 2, 3] }));
