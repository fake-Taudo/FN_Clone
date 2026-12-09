// Alle 28 Pflanzen. kind = Verhaltensklasse in der Spiellogik, p = Parameter.
// layer: main (normal), pad (Plattform, z. B. Seerose), shield (Kürbisschild), ground (Bodenpflanze, wird nicht gefressen).
// s3/s5 = Spezialeffekt bei Upgrade-Stufe 3 bzw. 5.
const PLANTS = {
  strahlblume: {
    name: 'Strahlblume', cost: 50, cd: 7.5, hp: 300, kind: 'producer', p: { interval: 14, first: 6, value: 25 },
    s3: 'Erster Tropfen schon nach 2 s', s5: 'Jeder 4. Tropfen zählt doppelt',
    text: 'Lächelt so lange in die Sonne, bis die Sonne zurücklächelt. Zahlt sich schon nach zwei Tropfen aus – die beste Geldanlage im ganzen Beet.',
    tip: 'Pflanz früh zwei Spalten Strahlblumen ganz links. Wer früh spart, kauft später die dicken Brocken.',
    role: 'Sonne', color: '#FFD60A',
  },
  kernspucker: {
    name: 'Kernspucker', cost: 100, cd: 7.5, hp: 300, kind: 'shooter', p: { interval: 1.4, dmg: 10, proj: 'kern', n: 1 },
    s3: 'Jeder 5. Schuss ist ein Krit (×3)', s5: 'Kerne durchbohren einen Gegner',
    text: 'Hat als Kind beim Kirschkern-Weitspucken jeden Rekord gebrochen. Heute spuckt er beruflich.',
    tip: 'Ein Glühpilz in der Nähe macht ihn 20 % schneller.',
    role: 'Angriff', color: '#4CB944',
  },
  doppelspucker: {
    name: 'Doppelspucker', cost: 175, cd: 7.5, hp: 300, kind: 'shooter', p: { interval: 1.6, dmg: 10, proj: 'kern', n: 2 },
    s3: 'Jede 3. Salve hat einen dritten Kern', s5: 'Kerne bremsen kurz (−20 %, 1 s)',
    text: 'Zwei Münder, eine Meinung: Matsch muss weg. Gestritten wird nur darüber, wer zuerst spucken darf.',
    tip: 'Spart Platz: gleiche Wirkung pro Sonne wie der Kernspucker, aber auf einem Feld. Mit Glühpilz ein Kraftpaket.',
    role: 'Angriff', color: '#2FA84F',
  },
  eisbeere: {
    name: 'Eisbeere', cost: 150, cd: 7.5, hp: 300, kind: 'shooter', p: { interval: 1.6, dmg: 8, proj: 'eis', n: 1, slow: 0.5, slowDur: 3, freezeWin: 1.8, freezeDur: 1.5 },
    s3: 'Einfrieren dauert 2,5 s', s5: 'Eissplitter: 4 Schaden an Gegnern daneben',
    text: 'Bleibt in jeder Situation cool. Auch wenn es brennt. Vor allem, wenn es brennt.',
    tip: 'Mit der Kaktuskanone werden eingefrorene Gegner zu Nadelkissen. Gegen Lava-Matschlinge wirkt sie doppelt.',
    role: 'Bremse', color: '#1E90FF',
  },
  knollenwall: {
    name: 'Knollenwall', cost: 50, cd: 20, hp: 1200, kind: 'wall', p: {},
    s3: 'Heilt sich langsam (3 Leben/s)', s5: 'Dornenrinde: Fresser nehmen 8 Schaden/s',
    text: 'Steht einfach da. Das ist sein ganzer Plan. Und er funktioniert erstaunlich gut.',
    tip: 'Ein Heilkraut daneben macht aus dem Wall eine Burg.',
    role: 'Abwehr', color: '#C98B4B',
  },
  knallknolle: {
    name: 'Knallknolle', cost: 25, cd: 25, hp: 300, kind: 'mine', p: { arm: 12, dmg: 300, radius: 1 },
    s3: 'Schon nach 8 s scharf', s5: 'Explosionsradius 1,5 Felder',
    text: 'Verschläft gern die ersten Minuten. Wer sie danach weckt, bereut es – sehr kurz und sehr laut.',
    tip: 'Leg sie früh weit vorne hin, dann ist sie scharf, wenn der erste Brocken kommt. Stoppt auch Maulwürfe.',
    role: 'Falle', color: '#A86B3C',
  },
  kirschknaller: {
    name: 'Kirschknaller', cost: 150, cd: 30, hp: 300, kind: 'bomb', p: { delay: 0.8, dmg: 400 },
    s3: 'Brennt 3 s nach (10 Schaden/s)', s5: 'Abklingzeit −30 %',
    text: 'Die zwei sind ein Herz und ein Knall. Wortwörtlich.',
    tip: 'Hebe ihn für Gedränge auf: im 3×3-Bereich trifft er alles, auch Flieger.',
    role: 'Sofort', color: '#FF3B30',
  },
  dornenteppich: {
    name: 'Dornenteppich', cost: 100, cd: 10, hp: 300, kind: 'trap', layer: 'ground', p: { dps: 25, dur: 12 },
    s3: 'Hält 50 % länger', s5: 'Bremst Gegner darauf (−30 %)',
    text: 'Der unhöflichste Fußabtreter der Welt. Bitte nicht die Schuhe abstreifen.',
    tip: 'Mit Klebemoos davor bleiben Matschlinge viel länger drauf stehen. Eisbahn-Mobile platzen darauf.',
    role: 'Falle', color: '#8C6E3F',
  },
  schnappdistel: {
    name: 'Schnappdistel', cost: 125, cd: 25, hp: 300, kind: 'chomper', p: { range: 1.4, chew: 20, giantDmg: 500, giantChew: 8 },
    s3: 'Kaut nur noch 14 s', s5: 'Schnappt bis 2,4 Felder weit',
    text: 'Isst gern, isst viel, isst alles. Danach braucht sie ein sehr langes Verdauungsnickerchen.',
    tip: 'Erwischt auch abgetauchte Taucher. Stell einen Knollenwall davor, damit sie in Ruhe kauen kann.',
    role: 'Sofort', color: '#AF52DE',
  },
  katapult: {
    name: 'Katapultkürbis', cost: 125, cd: 8, hp: 300, kind: 'lobber', p: { interval: 1.8, dmg: 18, splash: 8, splashR: 1 },
    s3: 'Splash trifft auch Nachbarreihen', s5: 'Jeder 4. Wurf betäubt 1 s',
    text: 'Hat Physik studiert und wirft seitdem nur noch in perfekten Parabeln.',
    tip: 'Trifft über Türen, Schilde und die Dachkante hinweg – und auch abgetauchte Taucher.',
    role: 'Angriff', color: '#FF9500',
  },
  magnetblume: {
    name: 'Magnetblume', cost: 100, cd: 12, hp: 300, kind: 'magnet', p: { range: 2.7, recharge: 10 },
    s3: 'Lädt doppelt so schnell', s5: 'Zieht zwei Gegenstände auf einmal',
    text: 'Sammelt Eimer, Türen und Schilde. Ihr Zimmer sieht entsprechend aus.',
    tip: 'Macht aus Eimer- und Türen-Matschlingen ganz normale Matschlinge.',
    role: 'Spezial', color: '#FF3B30',
  },
  rankenwuerger: {
    name: 'Rankenwürger', cost: 125, cd: 12, hp: 300, kind: 'binder', p: { range: 3, dur: 4, interval: 6.5 },
    s3: 'Fesselt 5,5 s', s5: 'Ranken machen 10 Schaden/s',
    text: 'Umarmt Matschlinge. Leider sehr lange und sehr fest.',
    tip: 'Gefesselte Gegner essen nicht – perfekt, um einer bedrängten Pflanze Luft zu verschaffen.',
    role: 'Kontrolle', color: '#2E8B3A',
  },
  sporling: {
    name: 'Sporling', cost: 25, cd: 5, hp: 150, kind: 'shooter', p: { interval: 1.6, dmg: 6, proj: 'spore', n: 1, range: 3 },
    s3: 'Reichweite 4 Felder', s5: 'Sporen vergiften (4 Schaden/s, 3 s)',
    text: 'Klein, billig und überall. Wie Konfetti, nur mit Meinung.',
    tip: 'Billig genug für die Nacht: eine Wand aus Sporlingen hält viel aus, trifft aber keine Flieger.',
    role: 'Angriff', color: '#AF52DE',
  },
  seerose: {
    name: 'Seerose', cost: 25, cd: 5, hp: 150, kind: 'pad', layer: 'pad', p: {}, water: true,
    s3: 'Doppelt so viel Leben', s5: 'Heilt die Pflanze obendrauf (3 Leben/s)',
    text: 'Ein Floß mit Blütenhut. Ohne sie wird im Teich nichts gepflanzt – und darauf ist sie sehr stolz.',
    tip: 'Erst die Seerose, dann die Pflanze obendrauf.',
    role: 'Plattform', color: '#00C7BE',
  },
  wirbelwind: {
    name: 'Wirbelwind', cost: 100, cd: 20, hp: 300, kind: 'blower', p: { push: 2, recharge: 25, trigger: 4 },
    s3: 'Pustet 3 Felder weit', s5: 'Lädt 35 % schneller',
    text: 'Pustet einmal richtig kräftig. Dann muss er sich erst mal hinsetzen.',
    tip: 'Holt jeden Ballon-Matschling vom Himmel und schafft dir in Notlagen ein paar Sekunden.',
    role: 'Kontrolle', color: '#00C7BE',
  },
  feuerpfeffer: {
    name: 'Feuerpfeffer', cost: 125, cd: 30, hp: 300, kind: 'rowfire', p: { delay: 0.7, dmg: 400 },
    s3: 'Hinterlässt 4 s Glut (20 Schaden/s)', s5: 'Trifft Nachbarreihen mit 50 %',
    text: 'Schärfestufe: Ja. Hinterlässt nur Asche und verkohlte Hüte.',
    tip: 'Mumien nehmen doppelten Feuerschaden. Taut Eisfelder und eingefrorene Pflanzen auf.',
    role: 'Sofort', color: '#FF3B30',
  },
  kuerbisschild: {
    name: 'Kürbisschild', cost: 125, cd: 15, hp: 800, kind: 'shield', layer: 'shield', p: {},
    s3: '+300 Leben', s5: 'Stachelpanzer: Fresser nehmen 10 Schaden/s',
    text: 'Ein gemütlicher Mantel für deine Lieblingspflanze. Riecht nach Herbst.',
    tip: 'Über einen Kernspucker gestülpt, spuckt der einfach weiter. Heilkraut flickt auch den Kürbis.',
    role: 'Abwehr', color: '#FF9500',
  },
  kaktus: {
    name: 'Kaktuskanone', cost: 150, cd: 8, hp: 300, kind: 'shooter', p: { interval: 1.6, dmg: 12, proj: 'stachel', n: 1, pierce: 3, falloff: 0.2 },
    s3: 'Durchbohrt 5 Gegner', s5: 'Kein Schadensverlust beim Durchbohren',
    text: 'Ihre Stacheln haben ein Ziel. Und danach noch eins. Und noch eins.',
    tip: 'Glänzt bei langen Schlangen und eingefrorenen Gegnern. Trifft auch Flieger.',
    role: 'Angriff', color: '#2FA84F',
  },
  summblume: {
    name: 'Summblume', cost: 175, cd: 10, hp: 300, kind: 'bees', p: { interval: 2, dmg: 8, n: 1 },
    s3: 'Zwei Bienen pro Flug', s5: 'Stiche bremsen (−30 %, 2 s)',
    text: 'Ihre Bienen finden jeden. Auch dich, wenn du ihr die Blüten klaust.',
    tip: 'Bienen fliegen in jede Reihe, über Dachkanten und Türen hinweg. Ideal gegen Zauberer und Flieger.',
    role: 'Angriff', color: '#FFD60A',
  },
  gewitter: {
    name: 'Gewitterdistel', cost: 200, cd: 15, hp: 300, kind: 'lightning', p: { interval: 7, dmg: 35, chain: 3, chainDmg: 18, chainR: 2.2, metal: 1.5 },
    s3: 'Springt auf 4 Gegner über', s5: 'Blitze betäuben 0,8 s',
    text: 'Hat das Wetter persönlich im Griff. Vor allem das schlechte.',
    tip: 'Gegen Eimer und Türen macht der Blitz 50 % mehr Schaden. Trifft im ganzen Garten.',
    role: 'Angriff', color: '#AF52DE',
  },
  spiegelblume: {
    name: 'Spiegelblume', cost: 100, cd: 15, hp: 300, kind: 'mirror', p: { hits: 6, pause: 8, reach: 1 },
    s3: 'Hält 10 Treffer aus', s5: 'Zurückgeworfenes trifft doppelt',
    text: 'Schaut sich den ganzen Tag selbst an. Wirft auch gern Dinge zurück.',
    tip: 'Schützt ihr Feld und die Nachbarfelder der Reihe vor Schleuder-Bällen, Zaubern und Boss-Kugeln.',
    role: 'Schutz', color: '#1E90FF',
  },
  klebemoos: {
    name: 'Klebemoos', cost: 75, cd: 12, hp: 300, kind: 'sticky', layer: 'ground', p: { len: 3, slow: 0.4, life: 45 },
    s3: 'Macht 4 Felder klebrig', s5: 'Hält doppelt so lange',
    text: 'Weich, grün und klebriger als Honig auf einem Lolli.',
    tip: 'Hält Maulwürfe auf und lässt Eisbahn-Mobile schleudern. Unschlagbar vor einem Dornenteppich.',
    role: 'Bremse', color: '#7ED957',
  },
  gluehpilz: {
    name: 'Glühpilz', cost: 100, cd: 12, hp: 300, kind: 'glow', p: { buff: 0.2, r: 1 },
    s3: 'Bonus +30 % Feuerrate', s5: 'Leuchtet 5×5 Felder',
    text: 'Macht nachts das Licht an und allen anderen Beine. Sein Leuchten motiviert ungemein.',
    tip: 'Mitten zwischen Doppelspucker gesetzt, schießen alle 20 % schneller. Mehrere Glühpilze stapeln nicht.',
    role: 'Stärkung', color: '#00C7BE',
  },
  heilkraut: {
    name: 'Heilkraut', cost: 100, cd: 15, hp: 150, kind: 'healer', p: { hps: 5, r: 1 },
    s3: 'Heilt 8 Leben/s', s5: 'Heilt 5×5 Felder',
    text: 'Pustet, pflastert, tröstet. Selbst leider ein ziemliches Sensibelchen.',
    tip: 'Hinter einen Knollenwall gesetzt, hält die Front ewig.',
    role: 'Stärkung', color: '#7ED957',
  },
  bumerang: {
    name: 'Bumerangrübe', cost: 125, cd: 8, hp: 300, kind: 'boomer', p: { interval: 2, dmg: 10, maxHits: 3 },
    s3: 'Trifft 5 Gegner pro Weg', s5: 'Wirft zwei Bumerangs',
    text: 'Wirft nie daneben. Nur manchmal zweimal.',
    tip: 'Auf dem Rückweg trifft der Bumerang Türen-Matschlinge von hinten. Fliegt über die Dachkante.',
    role: 'Angriff', color: '#FF9500',
  },
  traenenzwiebel: {
    name: 'Tränenzwiebel', cost: 100, cd: 20, hp: 300, kind: 'gas', p: { delay: 0.5, dur: 5, cloud: 3, r: 1 },
    s3: 'Heulen dauert 7 s', s5: 'Wolke über 5×3 Felder',
    text: 'Erzählt Matschlingen traurige Geschichten. Die Wirkung ist verheerend.',
    tip: 'Heulende Matschlinge laufen rückwärts und essen nichts – Zeit für deine Schützen.',
    role: 'Kontrolle', color: '#E8C8FF',
  },
  sonnenspeicher: {
    name: 'Sonnenspeicher', cost: 75, cd: 15, hp: 150, kind: 'bank', p: { interval: 30, value: 100 },
    s3: 'Gibt 125 Sonne ab', s5: 'Lädt in 22 s',
    text: 'Spart jeden Sonnenstrahl wie ein Sparschwein. Bitte nicht schlachten lassen.',
    tip: 'Eine Investition: lohnt sich erst nach 30 Sekunden. Gut geschützt ganz hinten platzieren.',
    role: 'Sonne', color: '#FFD60A',
  },
  sanduhr: {
    name: 'Sanduhr', cost: 250, cd: 60, hp: 300, kind: 'timestop', p: { delay: 0.4, dur: 3 },
    s3: 'Hält 4 s an', s5: 'Abklingzeit −25 %',
    text: 'Hält die Zeit an. Aber nur kurz – sonst wird ihr schwindelig.',
    tip: 'Der Notfallknopf: alle Gegner stehen still, deine Pflanzen arbeiten weiter.',
    role: 'Sofort', color: '#FFD60A',
  },
};
const PLANT_IDS = Object.keys(PLANTS);
for (const id of PLANT_IDS) { PLANTS[id].id = id; if (!PLANTS[id].layer) PLANTS[id].layer = 'main'; }

// Welche Pflanze treffen was? (für Almanach und Bot)
const PLANT_TRAITS = {
  hitsFlying: { kernspucker: 1, doppelspucker: 1, eisbeere: 1, kaktus: 1, summblume: 1, bumerang: 1, gewitter: 1, wirbelwind: 1, kirschknaller: 1 },
  hitsSubmerged: { katapult: 1, schnappdistel: 1 },
  overRoof: { katapult: 1, bumerang: 1, summblume: 1, gewitter: 1 },
  attackers: ['kernspucker', 'doppelspucker', 'eisbeere', 'sporling', 'katapult', 'kaktus', 'summblume', 'gewitter', 'bumerang'],
  instants: ['kirschknaller', 'feuerpfeffer', 'sanduhr', 'traenenzwiebel'],
};

// Freischaltplan: Level-ID -> Pflanze (Belohnung). Kernspucker hat man von Anfang an.
const PLANT_REWARDS = {
  '1-1': 'strahlblume', '1-2': 'kirschknaller', '1-3': 'knollenwall', '1-4': 'knallknolle', '1-6': 'eisbeere', '1-7': 'doppelspucker',
  '1-10': 'sporling', '2-1': 'gluehpilz', '2-3': 'schnappdistel', '2-6': 'dornenteppich', '2-10': 'seerose',
  '3-1': 'rankenwuerger', '3-3': 'klebemoos', '3-6': 'katapult', '3-10': 'bumerang',
  '4-1': 'magnetblume', '4-3': 'kuerbisschild', '4-6': 'summblume', '4-10': 'wirbelwind',
  '5-1': 'feuerpfeffer', '5-3': 'heilkraut', '5-6': 'spiegelblume', '5-10': 'kaktus',
  '6-1': 'traenenzwiebel', '6-4': 'sonnenspeicher', '6-10': 'gewitter', '7-3': 'sanduhr',
};
const START_PLANTS = ['kernspucker'];
