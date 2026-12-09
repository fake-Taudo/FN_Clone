// Die Matschlinge: 19 Typen + Helfer (Tänzer, Wichtel, Bläschen) + 7 Bosse.
// speed in Feldern/s, eat = Fressschaden/s, cost = Bedrohungspunkte für die Wellenplanung.
// hat/shield: abnehmbare Teile mit eigenen Lebenspunkten. blocks = welche Schussarten das Schild abfängt.
const ENEMIES = {
  matschling: {
    name: 'Matschling', hp: 100, speed: 0.2, eat: 20, cost: 1, color: '#9D6BD8',
    text: 'Ein ganz normaler Matschling. Riecht nach nassem Waldboden und schlechten Ideen.',
    tip: 'Ein Kernspucker pro Reihe reicht anfangs völlig.',
  },
  huetchen: {
    name: 'Hütchen-Matschling', hp: 100, speed: 0.2, eat: 20, cost: 2, hat: { kind: 'cone', hp: 110 }, color: '#9D6BD8',
    text: 'Hat das Hütchen auf einer Baustelle gefunden und hält sich seitdem für unverwundbar.',
    tip: 'Doppelt so zäh wie ein normaler Matschling. Fliegt das Hütchen, ist er ganz normal.',
  },
  eimer: {
    name: 'Eimer-Matschling', hp: 100, speed: 0.2, eat: 20, cost: 4, hat: { kind: 'bucket', hp: 400, metal: true }, color: '#9D6BD8',
    text: 'Trägt einen Eimer. Nicht aus Mode, sondern weil er nicht mehr abgeht.',
    tip: 'Die Magnetblume zieht ihm den Eimer vom Kopf. Gewitterdisteln machen gegen Metall mehr Schaden.',
  },
  laeufer: {
    name: 'Läufer', hp: 100, speed: 0.42, eat: 20, cost: 2, pole: true, color: '#9D6BD8',
    text: 'Trainiert täglich Stabhochsprung. Nach dem ersten Sprung ist die Puste allerdings weg.',
    tip: 'Springt über die erste Pflanze. Ein billiger Sporling als „Sprungbrett“ ganz vorne lohnt sich.',
  },
  zeitung: {
    name: 'Zeitungs-Matschling', hp: 100, speed: 0.2, eat: 20, cost: 2, shield: { kind: 'paper', hp: 110, blocks: { straight: 1, arc: 1, homing: 1 } }, angry: true, color: '#9D6BD8',
    text: 'Löst gerade das Kreuzworträtsel. Wer ihm die Zeitung zerfetzt, erlebt sein blaues Matsch-Wunder.',
    tip: 'Ohne Zeitung wird er wütend und doppelt so schnell. Besiege ihn, bevor er nah dran ist.',
  },
  tuer: {
    name: 'Türen-Matschling', hp: 100, speed: 0.2, eat: 20, cost: 3, shield: { kind: 'door', hp: 160, metal: true, blocks: { straight: 1 } }, color: '#9D6BD8',
    text: 'Hat eine Fliegengittertür dabei, falls er unterwegs mal klingeln möchte.',
    tip: 'Die Tür fängt Geradeaus-Schüsse ab. Katapultkürbis, Bienen und Magnetblume kümmern sich nicht darum.',
  },
  disco: {
    name: 'Disco-Matschling', hp: 200, speed: 0.17, eat: 20, cost: 5, dancer: true, color: '#AF52DE',
    text: 'Kann nicht allein tanzen. Ruft deshalb gleich vier Freunde dazu.',
    tip: 'Erledige ihn zuerst, sonst kommen immer neue Tänzer.',
  },
  ballon: {
    name: 'Ballon-Matschling', hp: 70, speed: 0.32, eat: 20, cost: 2, flying: true, color: '#9D6BD8',
    text: 'Schwebt über alles hinweg – vor allem über seine Probleme.',
    tip: 'Fliegt über Pflanzen. Spucker, Kaktus, Bienen und Bumerang treffen ihn, der Wirbelwind holt ihn runter.',
  },
  maulwurf: {
    name: 'Maulwurf-Matschling', hp: 120, speed: 0.2, eat: 20, cost: 3, digger: true, color: '#9D6BD8',
    text: 'Gräbt sich durch, buddelt sich ein und taucht genau da auf, wo man ihn am wenigsten mag.',
    tip: 'Ein Erdhügel warnt, wo er auftaucht. Klebemoos und Knallknolle halten ihn unter der Erde auf.',
  },
  eisbahn: {
    name: 'Eisbahn-Mobil', hp: 600, speed: 0.22, eat: 0, cost: 6, vehicle: true, color: '#1E90FF',
    text: 'Macht den Rasen spiegelglatt. Der Rasen hatte nicht darum gebeten.',
    tip: 'Überrollt Pflanzen. Ein Dornenteppich lässt die Reifen platzen, Klebemoos bringt es ins Schleudern.',
  },
  schleuder: {
    name: 'Schleuder-Matschling', hp: 250, speed: 0.2, eat: 20, cost: 4, ranged: true, color: '#9D6BD8',
    text: 'Bewirft deine Pflanzen aus sicherer Entfernung. Mutig ist anders.',
    tip: 'Eine Spiegelblume wirft die Bälle zurück. Die rote Markierung zeigt, wo es gleich einschlägt.',
  },
  heiler: {
    name: 'Heiler-Matschling', hp: 150, speed: 0.2, eat: 20, cost: 4, healer: true, color: '#9D6BD8',
    text: 'Klebt Pflaster auf alles, was matscht. Sehr fürsorglich. Sehr nervig.',
    tip: 'Heilt alle in seinem grünen Kreis. Gezielt zuerst erledigen – Bienen und Blitze helfen.',
  },
  taucher: {
    name: 'Taucher-Matschling', hp: 150, speed: 0.2, eat: 20, cost: 2.5, diver: true, color: '#9D6BD8',
    text: 'Hält die Luft drei Wochen lang an. Behauptet er jedenfalls.',
    tip: 'Abgetaucht treffen ihn nur Katapultkürbis und Schnappdistel. Zum Essen muss er auftauchen.',
  },
  gigant: {
    name: 'Gigant', hp: 3000, speed: 0.12, eat: 0, cost: 14, giant: true, color: '#7B4FC0',
    text: 'Groß, stark und mit einem Mini-Matschling auf dem Rücken, den er sehr gern wirft.',
    tip: 'Zerschmettert Pflanzen mit einem Schlag. Bremsen, fesseln und mit allem draufhalten, was du hast.',
  },
  schleimblase: {
    name: 'Schleimblase', hp: 150, speed: 0.2, eat: 20, cost: 2.5, splitter: true, color: '#00C7BE',
    text: 'Wer sie platzen lässt, hat danach zwei Probleme. Nur kleinere.',
    tip: 'Teilt sich beim Platzen in zwei Bläschen. Durchbohrende Stacheln und Splash sind ideal.',
  },
  mumie: {
    name: 'Mumien-Matschling', hp: 450, speed: 0.17, eat: 20, cost: 4.5, fireMul: 2, color: '#E9DDBF',
    text: 'Seit 3000 Jahren verbunden und immer noch nicht gesund. Hasst Feuer.',
    tip: 'Feuer macht doppelten Schaden – ein Feuerpfeffer räumt eine ganze Mumien-Reihe ab.',
  },
  sandsturm: {
    name: 'Sandsturm-Matschling', hp: 200, speed: 0.2, eat: 20, cost: 3.5, sand: true, color: '#E0A84A',
    text: 'Hat immer Sand dabei. In den Taschen, im Turban und bald auch in deinen Augen.',
    tip: 'Seine Böen schwächen Geradeaus-Schüsse in seiner Reihe. Katapultkürbis und Bumerangrübe kümmert das nicht.',
  },
  lava: {
    name: 'Lava-Matschling', hp: 400, speed: 0.2, eat: 25, cost: 4.5, fireImmune: true, iceMul: 2, lavaPuddle: true, color: '#FF5A1F',
    text: 'Heiß, heißer, Lava-Matschling. Schmilzt bei Eis einfach dahin.',
    tip: 'Feuer macht ihm nichts, Eisbeeren dafür doppelt. Hinterlässt eine Lavapfütze.',
  },
  zauberer: {
    name: 'Zauberer-Matschling', hp: 150, speed: 0.2, eat: 20, cost: 4, wizard: true, color: '#1E90FF',
    text: 'Hat genau einen Zauber gelernt: Frosch. Den kann er aber richtig gut.',
    tip: 'Verwandelt Pflanzen kurz in Frösche. Spiegelblume wirft den Zauber zurück, Bienen jagen ihn.',
  },
  // Helfer (nicht im Wellenplan, entstehen durch andere)
  taenzer: { name: 'Backup-Tänzer', hp: 100, speed: 0.17, eat: 20, cost: 1, minion: true, color: '#FF6FB5', text: 'Tanzt, was der Disco-Matschling sagt.' },
  wichtel: { name: 'Wichtel', hp: 60, speed: 0.3, eat: 20, cost: 1, minion: true, small: true, color: '#9D6BD8', text: 'Fliegt gern. Unfreiwillig.' },
  blaeschen: { name: 'Bläschen', hp: 60, speed: 0.26, eat: 15, cost: 1, minion: true, small: true, color: '#00C7BE', text: 'Halb so groß, doppelt so frech.' },
  fahne: { name: 'Fahnen-Matschling', hp: 100, speed: 0.22, eat: 20, cost: 1, minion: true, flag: true, color: '#9D6BD8', text: 'Trägt die Fahne vor jeder riesigen Welle.' },
};
const ENEMY_IDS = Object.keys(ENEMIES).filter(id => !ENEMIES[id].minion);
for (const id in ENEMIES) ENEMIES[id].id = id;

const BOSSES = {
  matschkoenig: {
    name: 'Matschkönig', world: 1, hp: 6000, color: '#9D6BD8',
    text: 'Herrscher über alle Pfützen. Seine Krone ist aus einem Kronkorken gebastelt, sag es ihm aber nicht.',
    tip: 'Wechselt die Reihe – sein Schatten zeigt vorher, wohin. Halte jede Reihe stark.',
  },
  hexe: {
    name: 'Nachtschatten-Hexe', world: 2, hp: 6500, color: '#5B3FA8',
    text: 'Mag keine Sonne, keine Blumen und keine guten Nachrichten.',
    tip: 'Verdunkelt Reihen – Glühpilze machen sie wieder hell. Ihre Gräber spucken Matschlinge aus.',
  },
  krake: {
    name: 'Teichkrake', world: 3, hp: 7500, aggro: 0.9, color: '#FF6FB5',
    text: 'Acht Arme, null Manieren. Taucht immer dann auf, wenn man gerade gemütlich gießt.',
    tip: 'Schatten auf dem Rasen warnen vor Tentakeln. Taucht sie ab, treffen nur Würfe.',
  },
  titan: {
    name: 'Schrott-Titan', world: 4, hp: 7500, aggro: 0.6, color: '#8E9AAF',
    text: 'Aus drei Rasenmähern, einem Toaster und viel schlechter Laune zusammengeschraubt.',
    tip: 'Rote Linie = gleich kommt die Schulterkanone. Unterbrich seine Reparatur mit viel Schaden.',
  },
  frostkaiser: {
    name: 'Frostkaiser', world: 5, hp: 9000, aggro: 0.75, color: '#9FE3FF',
    text: 'Friert alles ein, was er nicht mag. Er mag sehr wenig.',
    tip: 'Eingefrorene Pflanzen tauen mit dem Feuerpfeffer sofort auf.',
  },
  pharao: {
    name: 'Pharao Matschamun', world: 6, hp: 10000, color: '#FFD60A',
    text: 'Herrscher der Wüstenoase. Hat seine Pyramide aus Sandkuchen gebaut.',
    tip: 'Hinter dem Sarkophag-Schild treffen nur Würfe, Bienen und Blitze. Feuer ist seine Schwäche.',
  },
  glutzahn: {
    name: 'Lavafürst Glutzahn', world: 7, hp: 10000, aggro: 0.6, color: '#FF3B30',
    text: 'Der heißeste Matschling der Welt. Seine Lieblingsfarbe ist Glut, sein Lieblingswort AUA.',
    tip: 'Feuer prallt an ihm ab, Eis tut ihm doppelt weh. Die Kreise zeigen, wo seine Feuerbälle landen.',
  },
};
const BOSS_IDS = Object.keys(BOSSES);
for (const id in BOSSES) BOSSES[id].id = id;
