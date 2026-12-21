// The edges of the world (Round 445): four days on which a Roman stood where Rome's knowledge of the world ran out,
// and what came of them.
// - 21 BC: Caesar winters on Samos. Envoys of the Kandake, the one-eyed queen of the Aethiopians of Meroë, come to him
//   there. Her army had taken Syene, Elephantine and Philae, carried off the people and thrown down Caesar's statues;
//   Petronius, the prefect of Egypt, drove it back, took Premnis, sacked Napata, the royal seat of her son, and left a
//   garrison of four hundred men on the rock of Premnis; when she came against it he marched to its relief, and she sent
//   to ask for peace. He told her envoys to go to Caesar. They said they did not know who Caesar was, or where to find
//   him, so he gave them an escort; at Samos they were granted everything they asked, and the tribute was remitted
//   (Strabo 17.1.54; Res Gestae 26; Dio 54.5.4–6). Caesar was about to go on to Syria. Their god of war at home was
//   the lion-headed Apedemak, of the temples at Naqa and Musawwarat (their own inscriptions). The world's line about
//   it (data/foreignNews.ts kandake_samos, December 21 BC) is not told again to a man who sat in the council.
// - AD 84: after the battle at the Graupian mountain, Agricola leads the army into the land of the Boresti, takes their
//   hostages, and orders the prefect of the fleet to sail round Britain: the first Roman fleet to round the coast of
//   the farthest sea proves Britain an island, finds and subdues the Orcades, and sights Thule, for its orders went no
//   farther and winter was near; the sea there is sluggish and heavy to the oars, and hardly raised by the winds
//   (Tacitus, Agricola 10, 38). In the far north the summer night is so short and bright that you can hardly tell the
//   evening twilight from the dawn (Agricola 12). The year of the battle is AD 83 or 84; the game takes 84. A cohort of
//   Usipi raised in Germany had sailed round Britain the summer before in three stolen galleys, until the Suebi and the
//   Frisii took them for pirates and sold them, and some, passing from buyer to buyer, reached the Roman bank of the
//   Rhine and told the tale (Agricola 28). Domitian had Agricola come into Rome by night, gave him a brief kiss and not
//   a word, and let him go among the crowd of courtiers (Agricola 40).
// - AD 116: Trajan sails down the Tigris to the Ocean, in danger from a storm, the river's swiftness and the tide;
//   Athambelus, ruler of the island in the Tigris, stays loyal and pays his tribute. Seeing a ship sail for India,
//   Trajan says he would surely have crossed to the Indians too, if he were still young; he counts Alexander lucky,
//   and writes to the Senate that he has gone farther than Alexander (Dio 68.28.2–68.29.1). The cities behind him rise
//   while he is at the Ocean (Dio 68.29.4). He dies at Selinus in Cilicia in AD 117 (Dio 68.33.3), and Hadrian gives up
//   the lands beyond the Euphrates (Historia Augusta, Hadrian 5.3; Eutropius 8.6.2). The House hears his letter in its
//   own day (engine/curiaGentium.ts cg_parthicus).
// - AD 298: Diocletian, having starved Alexandria into surrender after eight months (Eutropius 9.23), comes to the
//   southern frontier. Roman land ran seven days' journey above Elephantine; seeing that it paid little tribute, was a
//   narrow strip between the river and the rocks, and cost a great garrison, he gave it up, settled the Nobatae of the
//   oases on the river above Elephantine to hold back the Blemmyes, paid both peoples a yearly sum of gold to leave
//   Roman land alone, and built a strong fort on the island of Philae with temples and altars shared by the Romans and
//   the barbarians, and priests of both, thinking that sharing holy things would make them friends; both worshipped
//   Isis and Osiris (Procopius, Wars 1.19.27–37). Procopius says the gold was still paid in his day, and the raids went
//   on all the same.
// Each comes once in a game, in its year, to a player who is there: in Caesar's company at Samos, serving in Britain,
// with Trajan's army or in his company in the East, in Egypt or in Diocletian's company. Anyone else hears a line (at
// Samos the world's news; Trajan's letter is read in the House). What the house did there goes into its chronicle and
// onto the map's Your-house line, and echoes, in the doer's words or by his name to his heir.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { PROVINCES } from '../data/world';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { foreignOf } from './foreignState';
import { provinceActive } from './provstate';
import { reigningPrinceps } from './court';
import { beatDue } from './histwars';
import { withCaesar } from './colloquia';
import { caesarName } from './convivaCaesar';
import { addOpinion, age, log, player, shortName, yearLabel } from './util';
import { chance, clamp } from './rng';
import * as fx from './effects';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;

export interface EdgeDay {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** the last month it may still come, while the great war's beat it follows has not been fought */
  until?: number;
  /** the Caesars (`hist` keys) one of whom must reign; without them, whoever reigns (at Samos the civil wars may have
   *  put another house on the throne, and the envoys come to him) */
  caesar?: string[];
  /** the line everyone else hears; none when the world's news or the House tells it */
  away?: string;
  /** a dated line of data/foreignNews.ts the day tells: a man who was there does not hear it again */
  news?: string;
}

export const EDGE_DAYS: EdgeDay[] = [
  // Strabo 17.1.54; the world's line kandake_samos comes in December
  { id: 'edge_samos', year: -21, month: 10, news: 'kandake_samos' },
  // Tacitus, Agricola 10, 38
  { id: 'edge_thule', year: 84, month: 7, caesar: ['domitian'],
    away: 'Agricola\'s fleet has sailed round the north of Britain, the first Roman ships ever to do it: Britain is an island, as the Greeks said. The fleet found more islands, the Orcades, and made their chiefs submit, and saw far off to the north the coast of Thule, the last land in the world.' },
  // Dio 68.28.2–29.1; the House hears his letter in October (engine/curiaGentium.ts cg_parthicus)
  { id: 'edge_oceanus', year: 116, month: 6, until: 9, caesar: ['trajan_f'] },
  // Procopius, Wars 1.19.27–37; the Diocletian of the earlier starts is 'diocletian_r' (data/interludes.ts)
  { id: 'edge_philae', year: 298, month: 5, caesar: ['diocletian', 'diocletian_r'],
    away: 'Diocletian has given up the Roman land above the First Cataract. The frontier is at Elephantine now; the Nobatae have been settled on the river beyond it to hold back the Blemmyes, both peoples are to be paid a yearly sum of gold to leave Egypt alone, and on the island of Philae Romans and barbarians are to share the temples of Isis.' },
];

/** The odds and effects (the hints read these). */
export const EDGE = {
  minAge: 17,
  // Samos, 21 BC
  saGrantCaesar: 4, saGrantRegard: 8,
  saHoldDig: 2, saHoldCaesar: -2, saHoldRegard: -6,
  saAskLearn: 1, saAskRegard: 4,
  // the fleet, AD 84
  thSailLearn: 2, thSailDig: 2, thSailStress: 3,
  thHostMartial: 1, thHostDig: 1, thHostRegard: -5,
  thAskLearn: 1, thAskRegard: 4,
  // the Ocean, AD 116
  ocAlexCaesar: 5,
  ocWarnDig: 2, ocWarnCaesar: -3, ocWarnMore: -5, ocWarnRisk: 0.35,
  ocShipLearn: 2, ocShipStress: -2,
  // Philae, AD 298
  phPayCaesar: 4,
  phNoDig: 2, phNoCaesar: -4, phNoMore: -4, phNoRisk: 0.35,
  phShareCaesar: 2, phShareLearn: 1,
} as const;

const dayOf = (id: string): EdgeDay => EDGE_DAYS.find((d) => d.id === id)!;
/** Trajan's war in the East has reached Ctesiphon, or never broke out (data/histwars.ts 'parthia2'). */
const CTESIPHON = { war: 'parthia2', chapter: 'ctesiphon' };
const standing = (s: GameState, id: string): boolean => {
  const def = POWER_DEFS[id];
  return !!def && powerExists(def, s.year) && !s.foreign?.[id]?.gone;
};

/** The day can happen: a Caesar reigns (not the player), its own where it names one, and what it needs stands: the
 *  Aethiopians' kingdom at Samos, Britain and the Caledonians in AD 84; in AD 116 it waits for Ctesiphon to fall, and
 *  is lost if the war ends without it. */
export function holds(s: GameState, d: EdgeDay): 'yes' | 'wait' | 'no' {
  const pr = reigningPrinceps(s);
  if (!pr || (d.caesar && !d.caesar.includes(pr.hist ?? ''))) return 'no';
  if (d.id === 'edge_samos') return standing(s, 'kush') ? 'yes' : 'no';
  if (d.id === 'edge_thule') return PROVINCES.britannia && provinceActive(s, PROVINCES.britannia) && standing(s, 'caledonians') ? 'yes' : 'no';
  if (d.id === 'edge_oceanus') {
    const b = beatDue(s, CTESIPHON);
    return b === 'due' ? 'yes' : b === 'wait' ? 'wait' : 'no';
  }
  return 'yes';
}

/** Serving in one of these provinces: on a governor's staff, on a post, in the ranks, or (with `command`) at the head
 *  of its army. */
function servesIn(s: GameState, provs: readonly string[], opt: { command?: boolean } = {}): boolean {
  const p = s.player;
  const at = [p.staffPost?.province, p.post?.province, p.soldier?.province];
  if (opt.command) at.push(p.command?.province);
  return at.some((x) => !!x && provs.includes(x));
}

/** The player is there: alive, free, not Caesar himself, of age, and where the day happens. At Samos a man in Caesar's
 *  company (engine/colloquia.ts withCaesar: his favour, and a senator at his side or a man posted in Asia); in AD 84 an
 *  officer or soldier in Britain under Agricola (its governor in your place has his own war); in AD 116 a man in
 *  Trajan's army, its commanders too, or in his company; in AD 298 a man serving in Egypt or in Diocletian's company. */
export function there(s: GameState, d: EdgeDay): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId || age(s, pc) < EDGE.minAge) return false;
  if (d.id === 'edge_samos') return withCaesar(s, ['asia']);
  if (d.id === 'edge_thule') return servesIn(s, ['britannia']);
  if (d.id === 'edge_oceanus') return servesIn(s, ['syria'], { command: true }) || withCaesar(s, ['syria']);
  return servesIn(s, ['aegyptus'], { command: true }) || withCaesar(s, ['aegyptus']);
}
const stillOn = (id: string) => (s: GameState): boolean => holds(s, dayOf(id)) === 'yes' && there(s, dayOf(id));

/** A people's regard for you, while it stands: "the Aethiopians' regard for you +8 (0 → 8)". */
function regard(s: GameState, id: string, d: number): string {
  if (!standing(s, id)) return '';
  const f = foreignOf(s, id);
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  return `${POWER_DEFS[id].people}' regard for you ${sg(f.you - before)} (${num(before)} → ${num(f.you)})`;
}
/** Caesar by his name: "Augustus", "Trajan", "Diocletian" (engine/convivaCaesar.ts caesarName, with the Diocletian of
 *  the 303 start, whom the dinner table never needed). */
const CAESAR_NAME: Record<string, string> = { diocletian: 'Diocletian' };
const caesarCalled = (s: GameState): string => {
  const pr = reigningPrinceps(s);
  return CAESAR_NAME[pr?.hist ?? ''] ?? caesarName(s, pr);
};
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
/** "Trajan's opinion of you", "Augustus' opinion of you". */
const caesarLabel = (s: GameState): string => `${poss(caesarCalled(s))} opinion of you`;
function caesar(s: GameState, d: number): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d, 'what you said at the edge of the world');
  return `${caesarLabel(s)} ${sg(d)}`;
}
/** Crossing Caesar: a sure loss of his favour, and a chance of a worse one. */
function risky(s: GameState, d: number, p: number, more: number, worseWhy: string): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  const worse = chance(s, p);
  addOpinion(pr, worse ? d + more : d, 'what you said at the edge of the world');
  return worse ? `${caesarLabel(s)} ${sg(d + more)}: ${worseWhy}` : `${caesarLabel(s)} ${sg(d)}`;
}

/** What the house did, kept as "choice|personId" so an echo is told to the man who did it, or in his name to his
 *  house, and the map's Your-house line names it. */
const KEY: Record<string, string> = { edge_samos: 'edgeSamos', edge_thule: 'edgeThule', edge_oceanus: 'edgeOcean', edge_philae: 'edgePhilae' };
function did(s: GameState, id: string, choice: string, chronicle: string): void {
  s.sflags[KEY[id]] = `${choice}|${s.playerId}|${s.year}`;
  const pc = player(s);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} ${chronicle}.`);
}
function doer(s: GameState, key: string): { choice: string; who: string; year: number } | undefined {
  const [choice, id, y] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  const year = Number(y);
  if (id === s.playerId) return { choice, who: 'You', year };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house`, year } : undefined;
}

/** The world's dated line the day tells, marked as heard by a man who was there, with what it does to the court's
 *  attitude done all the same (engine/foreign.ts worldNews). */
function heard(s: GameState, newsId: string): void {
  const n = FOREIGN_NEWS.find((x) => x.id === newsId);
  if (!n || s.flags[`fn_${n.id}`] !== undefined || !standing(s, n.power)) return;
  s.flags[`fn_${n.id}`] = s.year;
  const f = foreignOf(s, n.power);
  if (n.attitude) f.attitude = clamp(Math.round(f.attitude + n.attitude), -100, 100);
}

const E = EDGE;
const EV: Record<string, EventDef> = {
  edge_samos: {
    id: 'edge_samos', image: '🤝', title: () => 'The Envoys from Meroë', valid: stillOn('edge_samos'),
    text: (s) => { const C = caesarCalled(s); return `${C} is wintering on Samos, and his house above the harbour is full of embassies. Today soldiers from Egypt brought in the strangest of them: envoys of the Kandake, the one-eyed queen of the Aethiopians who live beyond the cataracts of the Nile. Four years ago her army came down the river, took Syene and Elephantine, carried off the people and threw down ${poss(C)} statues. Petronius, the prefect of Egypt, drove it back, sacked her son's royal city of Napata and left four hundred men on the rock of Premnis; when she came against them with thousands he marched to their relief, and she sent to ask for peace. He told her envoys to go to ${C}. They said they did not know who ${C} was, or where he might be found, so he gave them an escort, and they have come down the river and over the sea to find him.\n\nThey ask for peace, and that the tribute Petronius laid on their country be remitted. ${C}, who means to go on to Syria in the spring, turns to his companions and asks what they think.`; },
    options: [
      { label: 'Counsel him to grant them everything.',
        hint: (s) => `${caesarLabel(s)} +${E.saGrantCaesar}; the Aethiopians' regard for you +${E.saGrantRegard}`,
        effect: (s) => {
          const C = caesarCalled(s);
          did(s, 'edge_samos', 'grant', `sat in ${poss(C)} council at Samos when the envoys of the Kandake of Meroë came, and counselled peace`);
          return fx.join(`A frontier at the First Cataract that keeps itself, you say, is worth more than a tribute that has to be fetched with an army every year. ${C} nods as if you had said what he was already thinking, and grants the envoys everything they ask, the tribute too. They go home the way they came, with gifts for their queen, and the Nile above Egypt will be quiet`,
            caesar(s, E.saGrantCaesar), regard(s, 'kush', E.saGrantRegard));
        } },
      { label: 'Counsel him to hold them to the tribute.',
        hint: (s) => `Dignitas +${E.saHoldDig}; ${caesarLabel(s)} ${sg(E.saHoldCaesar)}; the Aethiopians' regard for you ${sg(E.saHoldRegard)}`,
        effect: (s) => {
          const C = caesarCalled(s);
          did(s, 'edge_samos', 'hold', `sat in ${poss(C)} council at Samos when the envoys of the Kandake of Meroë came, and counselled holding them to their tribute`);
          return fx.join(`They burned Syene and threw down ${poss(C)} statues, you say; let them pay for it, as Petronius said they would. The old senators at the table murmur their approval. ${C} hears you out, and grants the envoys everything they ask all the same, the tribute too. The envoys know which of the Romans spoke against them`,
            fx.dignitas(s, E.saHoldDig), caesar(s, E.saHoldCaesar), regard(s, 'kush', E.saHoldRegard));
        } },
      { label: 'Ask the envoys about their country.',
        hint: () => `Learning +${E.saAskLearn}; the Aethiopians' regard for you +${E.saAskRegard}`,
        effect: (s) => {
          const C = caesarCalled(s);
          did(s, 'edge_samos', 'ask', `sat in ${poss(C)} council at Samos when the envoys of the Kandake of Meroë came, and learned of their country`);
          return fx.join(`Through two interpreters, one from their tongue into Egyptian and one from Egyptian into Greek, they tell you of Meroë on its island between the rivers, of gold and ebony and elephants, of a queen who leads her own armies, and of the temples of their war god, who has the head of a lion. They have never met a Roman who wanted to know. ${C} grants them everything they ask, the tribute too, and they go home with gifts for their queen`,
            fx.improve(s, 'learning', E.saAskLearn), regard(s, 'kush', E.saAskRegard));
        } },
    ],
  },
  edge_thule: {
    id: 'edge_thule', image: '⛵', title: () => 'The Fleet Sails North', valid: stillOn('edge_thule'),
    text: () => 'The battle at the Graupian mountain is won, and the Caledonians have scattered into the hills, burning their own houses behind them. It is late in the summer. Agricola is leading the army slowly south into the land of the Boresti to take hostages before the winter, but first he has ordered the prefect of the fleet to sail round the north of Britain, where no Roman fleet has ever been: to learn whether it is an island, as the Greek geographers say, and to let the peoples of the coast see Roman ships and be afraid.\n\nThe ships are taking on water and grain in the harbour. The prefect needs officers who can keep a log and a steady head, and he asks whether you will come.',
    options: [
      { label: 'Sail with the fleet.',
        hint: () => `Learning +${E.thSailLearn}; Dignitas +${E.thSailDig}; Stress +${E.thSailStress}`,
        effect: (s) => {
          did(s, 'edge_thule', 'sail', 'sailed round the north of Britain with Agricola\'s fleet, and saw Thule');
          return fx.join('For weeks the ships work north along a coast of cliffs and long sea lochs, past islands no Roman has named. Beyond the northern cape there are more islands, the Orcades, and their chiefs come down to the shore to submit. Then, far off over the water to the north, a grey line that the pilots say is Thule, the last land in the world; the orders go no farther, and winter is coming. The sea up there is sluggish and heavy to the oars, as if even the wind could hardly move it. You come home down the eastern coast with a log no geographer has, and Britain is an island',
            fx.improve(s, 'learning', E.thSailLearn), fx.dignitas(s, E.thSailDig), fx.stress(s, E.thSailStress));
        } },
      { label: 'March with the army to take the Boresti\'s hostages.',
        hint: () => `Martial +${E.thHostMartial}; Dignitas +${E.thHostDig}; the Caledonians' regard for you ${sg(E.thHostRegard)}`,
        effect: (s) => {
          did(s, 'edge_thule', 'march', 'marched with Agricola\'s army into the land of the Boresti after the battle at the Graupian mountain');
          return fx.join('The Boresti do not fight. Their chiefs bring in their sons, boys and young men, and you count them off and rope them for the march south. The army goes slowly, so that the new peoples will be frightened by the very slowness of it, and the hills on either side are silent',
            fx.improve(s, 'martial', E.thHostMartial), fx.dignitas(s, E.thHostDig), regard(s, 'caledonians', E.thHostRegard));
        } },
      { label: 'Question the prisoners about the islands.',
        hint: () => `Learning +${E.thAskLearn}; the Caledonians' regard for you +${E.thAskRegard}`,
        effect: (s) => {
          did(s, 'edge_thule', 'ask', 'questioned the prisoners after the battle at the Graupian mountain about the islands of the north');
          return fx.join('The prisoners are surprised to be asked anything but where their people have hidden the cattle. They tell you of islands beyond islands where their kin fish and keep sheep, and an old man who has been to the farthest of them says that at midsummer the night there is no more than a dusk between the evening and the dawn. When the fleet comes home it has found the islands he named',
            fx.improve(s, 'learning', E.thAskLearn), regard(s, 'caledonians', E.thAskRegard));
        } },
    ],
  },
  edge_oceanus: {
    id: 'edge_oceanus', image: '🌊', title: () => 'The Shore of the Ocean', valid: stillOn('edge_oceanus'),
    text: () => 'Ctesiphon has fallen, and Trajan has gone on down the Tigris, past the marshes, to the place where the river meets the Ocean. The tide here runs in and out like the breathing of some great animal; it caught the boats at the river\'s mouth in a storm, and for a while it seemed that Caesar himself might be lost. Athambelus, who rules the island city of Charax among the channels, has come out to submit, and pays his tribute without a word.\n\nNow Trajan stands on the beach in the evening and watches a merchant ship hoist sail for India and grow small in the haze. He is past sixty. "If I were still young," he says, to no one in particular, "I should certainly have crossed to the Indians too."',
    options: [
      { label: 'Tell him he has gone farther than Alexander.',
        hint: () => `Trajan's opinion of you +${E.ocAlexCaesar}`,
        effect: (s) => {
          did(s, 'edge_oceanus', 'alexander', 'stood with Trajan on the shore of the Ocean, and told him he had gone farther than Alexander');
          return fx.join('He likes that. He has been counting Alexander a lucky man all evening, and that night he writes to the Senate that he has advanced farther than Alexander did',
            caesar(s, E.ocAlexCaesar));
        } },
      { label: 'Tell him the cities behind him will not stay quiet.',
        hint: () => `Dignitas +${E.ocWarnDig}; Trajan's opinion of you ${sg(E.ocWarnCaesar)}, or ${sg(E.ocWarnCaesar + E.ocWarnMore)} at a ${pct(E.ocWarnRisk)} chance`,
        effect: (s) => {
          did(s, 'edge_oceanus', 'warn', 'stood with Trajan on the shore of the Ocean, and warned him of the cities behind him');
          return fx.join('He hears you out without turning round. Everything from the Euphrates to this beach is his now, he says; then, more quietly, that he knows. He does not look at you again that evening',
            fx.dignitas(s, E.ocWarnDig), risky(s, E.ocWarnCaesar, E.ocWarnRisk, E.ocWarnMore, 'he remembers who spoiled his evening by the Ocean'));
        } },
      { label: 'Ask the shipmasters of Charax about the road to India.',
        hint: () => `Learning +${E.ocShipLearn}; Stress ${sg(E.ocShipStress)}`,
        effect: (s) => {
          did(s, 'edge_oceanus', 'ships', 'stood with Trajan on the shore of the Ocean, and learned the road to India from the shipmasters of Charax');
          return fx.join('The shipmasters on the quay have sailed to India and back more times than they can count: down the gulf to the open sea, then before the summer wind across to the mouths of the Indus, and home again on the winter wind, with pepper, cotton and pearls. One of them draws the coast for you in the wet sand with his stick, and the tide comes in and takes it',
            fx.improve(s, 'learning', E.ocShipLearn), fx.stress(s, E.ocShipStress));
        } },
    ],
  },
  edge_philae: {
    id: 'edge_philae', image: '🏛', title: () => 'The Island of Isis', valid: stillOn('edge_philae'),
    text: () => 'Alexandria has fallen after a siege of eight months, and Caesar has come up the Nile to see the southern frontier for himself. Above the First Cataract the Roman land runs on for seven days\' journey into the country of the Aethiopians: a ribbon of fields between the river and the rocks, which pays little in tribute and costs a great garrison. The Nobatae from the oases of the western desert raid it, and the Blemmyes come down from the eastern hills whenever they please.\n\nOn the terrace of the temple of Isis at Philae, among the priests and the officers, Diocletian lays out his plan: give the strip up and draw the frontier at Elephantine; settle the Nobatae on the river above it, with land and cities of their own, to hold back the Blemmyes; and pay both peoples a yearly sum of gold to leave Roman land alone. He asks what his officers think.',
    options: [
      { label: 'Counsel him to give up the strip and pay the gold.',
        hint: () => `Diocletian's opinion of you +${E.phPayCaesar}`,
        effect: (s) => {
          did(s, 'edge_philae', 'pay', 'stood with Diocletian at Philae when he drew the frontier of Egypt at Elephantine, and counselled it');
          return fx.join('Gold is cheaper than a legion that eats the tribute it guards, you say, and the Nobatae will fight the Blemmyes for nothing once the river is theirs. Diocletian does it: the forts above Elephantine are given up, the Nobatae come down to the river, and the gold will go south every year. Whether the barbarians will keep their side of the bargain nobody on the terrace says',
            caesar(s, E.phPayCaesar));
        } },
      { label: 'Say that Rome does not pay barbarians for peace.',
        hint: () => `Dignitas +${E.phNoDig}; Diocletian's opinion of you ${sg(E.phNoCaesar)}, or ${sg(E.phNoCaesar + E.phNoMore)} at a ${pct(E.phNoRisk)} chance`,
        effect: (s) => {
          did(s, 'edge_philae', 'refuse', 'stood with Diocletian at Philae when he drew the frontier of Egypt at Elephantine, and spoke against paying the barbarians');
          return fx.join('Diocletian looks at you the way he looks at a column of figures that does not add up. Rome, he says, pays what things cost, and this costs less. The forts are given up all the same, and the gold will go south every year',
            fx.dignitas(s, E.phNoDig), risky(s, E.phNoCaesar, E.phNoRisk, E.phNoMore, 'he does not keep men who will not count'));
        } },
      { label: 'Propose that both peoples worship here with the Romans.',
        hint: () => `Diocletian's opinion of you +${E.phShareCaesar}; Learning +${E.phShareLearn}`,
        effect: (s) => {
          did(s, 'edge_philae', 'share', 'stood with Diocletian at Philae, and proposed the temples there that Romans and barbarians share');
          return fx.join('The Blemmyes and the Nobatae worship Isis and Osiris as the Egyptians do, you point out; give them a share in the island\'s temples, with priests of their own, and they will have a reason to keep the peace that gold cannot buy. Diocletian likes it. A strong fort is to be built on the island, with temples and altars for the Romans and the barbarians in common, and priests of both peoples to serve them',
            caesar(s, E.phShareCaesar), fx.improve(s, 'learning', E.phShareLearn));
        } },
    ],
  },
};

// ————— the echoes —————

interface Echo {
  id: string;
  /** the first year and month it can come */
  year: number; month: number;
  /** the last year it can come, while `when` waits (a death history dates only by the year); else its own year */
  until?: number;
  /** the deed it remembers (sflags), told to the doer or his house */
  key: string;
  /** told to everyone, with the doer's part only for his house */
  all?: boolean;
  when: (s: GameState) => boolean;
  line: (s: GameState, d?: { choice: string; who: string }) => string;
}
const diedSince = (s: GameState, keys: string[], year: number): boolean =>
  Object.values(s.people).some((p) => !!p.hist && keys.includes(p.hist) && !p.alive && (p.deathYear ?? -9999) >= year);

const ECHOES: Echo[] = [
  // Tacitus, Agricola 28
  { id: 'edgeEchoUsipi', year: 85, month: 3, key: 'edgeThule', all: true, when: (s) => s.flags.edge_thule_held !== undefined,
    line: (_s, d) => `A strange tale has come from the Rhine. A cohort of Usipi, raised in Germany and sent to Britain, killed their centurion and the soldiers drilling them, seized three galleys and sailed round Britain on their own, eating the weakest among them when the food ran out, until the Suebi and then the Frisii took them for pirates and sold them as slaves. Some of them, passing from buyer to buyer, have come to the Roman bank of the river and told the story.${!d ? ''
      : d.choice === 'sail' ? ` ${d.who} sailed the same sea with Agricola's fleet a summer after them.`
      : ` ${d.who} served under Agricola in Caledonia the summer after.`}` },
  // Tacitus, Agricola 39–40
  { id: 'edgeEchoAgricola', year: 85, month: 8, key: 'edgeThule', when: (s) => reigningPrinceps(s)?.hist === 'domitian',
    line: (_s, d) => `Agricola is home from Britain. The Senate voted him the triumphal ornaments and a statue crowned with laurel, but Caesar had him come into Rome by night, gave him a quick kiss and not a word, and let him go among the crowd of courtiers. ${d!.who} served under him in Caledonia.` },
  // Dio 68.33.3; Historia Augusta, Hadrian 5.3; Eutropius 8.6.2
  { id: 'edgeEchoEuphrates', year: 117, month: 9, until: 118, key: 'edgeOcean',
    when: (s) => diedSince(s, ['trajan_f'], 117) && reigningPrinceps(s)?.hist === 'hadrian',
    line: (_s, d) => `Trajan is dead, at Selinus on the coast of Cilicia, and Hadrian has given up everything beyond the Euphrates. ${d!.choice === 'alexander' ? `${d!.who} told him on the shore of the Ocean that he had gone farther than Alexander.`
      : d!.choice === 'warn' ? `${d!.who} warned him on the shore of the Ocean that the cities behind him would not stay quiet.`
      : `${d!.who} stood with him on the shore of the Ocean, when he said he would have crossed to India if he were young.`}` },
];

/** For the map's Your-house line (ui/map.tsx houseLine): the edges of the world the house has stood at, by its own
 *  people: "at Samos when the Kandake's envoys came to Caesar, 21 BC", "round the north of Britain in sight of Thule,
 *  AD 84". */
export function edgeSummary(s: GameState): string[] {
  const out: string[] = [];
  const at = (key: string, text: (c: string) => string): void => {
    const d = doer(s, key);
    if (d) out.push(`${text(d.choice)}, ${yearLabel(d.year)}`);
  };
  at('edgeSamos', () => 'at Samos when the Kandake\'s envoys came to Caesar');
  at('edgeThule', (c) => (c === 'sail' ? 'round the north of Britain in sight of Thule' : 'in Caledonia with Agricola'));
  at('edgeOcean', () => 'with Trajan on the shore of the Ocean');
  at('edgePhilae', () => 'with Diocletian at Philae');
  return out.length ? [`your house stood at the edges of the world: ${out.join('; ')}`] : [];
}

/** Each month: a day due this month comes to a player who is there as a scene, or is told in a line (a day that
 *  follows a war's beat waits for it until its `until` month); and an echo comes when it is due. */
export function extremaMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of EDGE_DAYS) {
    if (d.year !== s.year || s.month < d.month || s.flags[d.id] !== undefined) continue;
    const h = holds(s, d);
    if (h === 'wait' && s.month < (d.until ?? d.month)) continue;
    s.flags[d.id] = s.year;
    if (h !== 'yes') continue;
    s.flags[`${d.id}_held`] = s.year;
    if (there(s, d)) {
      s.pending.push({ eventId: d.id, ctx: {} });
      if (d.news) heard(s, d.news);
    } else if (d.away && player(s).alive) log(s, d.away, 'world');
  }
  for (const e of ECHOES) {
    if (s.flags[e.id] !== undefined || s.year * 12 + s.month < e.year * 12 + e.month) continue;
    if (s.year > (e.until ?? e.year)) { s.flags[e.id] = s.year; continue; }
    if (!e.when(s)) { if (e.until === undefined) s.flags[e.id] = s.year; continue; }
    s.flags[e.id] = s.year;
    const d = doer(s, e.key);
    if (!player(s).alive || (!e.all && !d)) continue;
    log(s, e.line(s, d), 'world');
  }
}

Object.assign(EVENTS, EV);
