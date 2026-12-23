// Rome and the Temple at Jerusalem (Round 444): three days on which Romans stood at the Temple of the Jews' God, and
// what came of them.
// - 63 BC: Pompey takes the Temple after a siege of three months. Hyrcanus' party had opened the city to him, and
//   Aristobulus' men held the Temple hill; the Romans raised their mounds and brought up the rams from Tyre on the
//   seventh days, when the defenders would not fight unless attacked; Faustus Sulla, the dictator's son, was first over
//   the wall, and the priests were cut down at the altar still offering the sacrifice (Josephus, Antiquities 14.58–70;
//   Jewish War 1.141–151; Dio 37.16). Pompey went into the sanctuary, where no one but the high priest may go, and not a
//   few of his men with him; he saw the golden table, the lampstand and the cups, the heaps of spices and two thousand
//   talents of the god's money, and touched nothing. The next day he had the Temple cleansed and the sacrifices begun
//   again, and gave Hyrcanus back the high priesthood (Antiquities 14.71–73). In the innermost shrine there was no image
//   of any god: the seat was empty and the mysteries void (Tacitus, Histories 5.9). Cicero said it was not the Jews'
//   religion that held him back, but his sense of what a suspicious city would say (For Flaccus 67). The world's line
//   about it (data/foreignNews.ts pompey_temple) is not told to a man who was there. When Pompey dies, the Jews sing of
//   the proud sinner who broke the walls with his rams, whose people trampled the altar in their sandals, lying slain in
//   Egypt with no one to bury him (Psalms of Solomon 2.1–2, 2.26–27).
// - AD 40: Gaius orders his statue, as Jupiter, set up in the Temple, and it is made at Sidon (Philo, Embassy to Gaius
//   222). At Tiberias the Jews lie on the ground before the legate of Syria, Publius Petronius, and bare their throats,
//   and leave their fields unsown at seed time, for forty days (Josephus, Antiquities 18.261–272; the Jewish War 2.200
//   says fifty). King Agrippa's brother Aristobulus and the first men of the country beg him to write to Caesar; he
//   does, the people go home to sow, and that day it rains (Antiquities 18.273–288). Philo has him use the time the
//   statue took to make as a pretext for delay (Embassy 246–253). Gaius ordered him to kill himself; storms held the
//   ship with the order at sea for three months, and the news of Gaius' death reached him twenty-seven days before it
//   (Antiquities 18.302–309; Jewish War 2.203).
// - AD 130: Hadrian founds a colony at Jerusalem, a ruin since Titus, names it Aelia Capitolina, and raises a temple of
//   Jupiter where the Temple stood. While he is near, in Egypt and in Syria, the Jews keep quiet, only making the arms
//   they must supply so badly that the Romans will refuse them and leave them in their hands; when he has gone they rise,
//   fighting from strongholds and tunnels. Julius Severus, brought from Britain, starves them out, razing fifty forts and
//   985 villages, and Hadrian writes to the Senate without the emperors' usual "I and the legions are in health" (Dio
//   69.12–14). Their leader's name meant "star" (Eusebius, Church History 4.6.2).
// Each comes once in a game, in its year, to a player who is there: with the army in the East in 63 BC, on a post in
// Syria in AD 40, in Syria or in Caesar's company in AD 130. Anyone else hears a line (in 63 BC the world's news). What
// the house did there echoes, in the doer's words or by his name to his heir.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { reigningPrinceps } from './court';
import { knowExterus } from './exteri';
import { beatDue } from './histwars';
import { withCaesar } from './colloquia';
import { comesIn } from './comitatus';
import { addOpinion, age, log, player, shortName } from './util';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { RECORD_BY_ID } from '../data/limesRecord';
import { gateEvents } from './timeline';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number): string => `${Math.round(p * 100)}%`;

export interface TempleDay {
  id: string;
  year: number;
  /** the month it happens (0 January … 11 December) */
  month: number;
  /** the Caesar (`hist` key) who must reign, if any */
  caesar?: string;
  /** the youngest who can be there, where it is not HIER.minAge (Round 451) */
  minAge?: number;
  /** the line everyone else hears; none when the world's news tells it */
  away?: string;
}

export const TEMPLE_DAYS: TempleDay[] = [
  // Josephus, Antiquities 14.58–73; Tacitus, Histories 5.9; Cicero, For Flaccus 67. A month before the world's line:
  // the Temple fell in the third month of the siege, on the day of the fast, in the autumn of 63 BC (Antiquities 14.66).
  // The 63 BC start's recruit of sixteen marches with Pompey's army in Syria (data/scenarios.ts catiline `levy`): Rome
  // took its recruits from seventeen, and in need boys still in the toga of boyhood (Livy 22.57.9).
  { id: 'hier_pompeius', year: -63, month: 8, minAge: 16 },
  // Josephus, Antiquities 18.261–309; Philo, Embassy to Gaius 188–253
  { id: 'hier_petronius', year: 40, month: 9, caesar: 'caligula',
    away: 'Caesar has ordered a statue of himself as Jupiter set up in the Temple at Jerusalem. The Jews of Galilee have lain on the ground before the legate of Syria for forty days rather than see it, and left their fields unsown at seed time.' },
  // Dio 69.12.1
  { id: 'hier_aelia', year: 130, month: 5, caesar: 'hadrian',
    away: 'Hadrian has founded a Roman colony at Jerusalem, a ruin since Titus burned it, and named it Aelia Capitolina, after his own family and Jupiter of the Capitol. A temple of Jupiter is to stand where the Jews\' Temple stood.' },
];

/** The odds and effects (the hints read these). */
export const HIER = {
  minAge: 17,
  // the Temple, 63 BC
  inPompey: 4, inLearn: 1, inRegard: -8,
  outRegard: 8, outDig: 1,
  coinDc: 10, coinPompey: 6, coinDig: 1, coinFail: -2,
  // the statue, AD 40
  writeDig: 2, writeCaesar: -4, writeMore: -8, writeRisk: 0.4,
  obeyCaesar: 5, obeyStress: 3,
  slowDc: 11, slowDig: 1, slowStress: -2, slowFail: -6,
  // Aelia Capitolina, AD 130
  praiseCaesar: 5,
  warnDig: 2, warnCaesar: -5, warnMore: -7, warnRisk: 0.35,
  armsDc: 13, armsDig: 2, armsCaesar: 3,
} as const;

/** Lucullus' war has ended in Pompey's victory by the Lycus, or never broke out (data/histwars.ts 'lucullus'). */
const LYCUS = { war: 'lucullus', chapter: 'lycus' };
const dayOf = (id: string): TempleDay => TEMPLE_DAYS.find((d) => d.id === id)!;
/** Pompey, seated young at the earlier starts and in his prime at the later (data/contemporaries.ts). */
const POMPEY = ['pompey', 'pompey_m'];
const livingPompey = (s: GameState) => Object.values(s.people).find((x) => !!x.hist && POMPEY.includes(x.hist) && x.alive);

/** The day can happen this year: Judaea stands and Pompey has won the East (63 BC), or its Caesar reigns. */
export function holds(s: GameState, d: TempleDay): boolean {
  if (d.id === 'hier_pompeius') {
    const def = POWER_DEFS.judaea;
    return !!def && powerExists(def, s.year) && !s.foreign?.judaea?.gone && !!livingPompey(s) && beatDue(s, LYCUS) === 'due';
  }
  return !d.caesar || reigningPrinceps(s)?.hist === d.caesar;
}

/** Serving in one of these provinces: on a governor's staff, on a post, in the ranks, or (with `command`) at the head
 *  of its army. */
function servesIn(s: GameState, provs: readonly string[], opt: { command?: boolean; ranks?: boolean } = {}): boolean {
  const p = s.player;
  const at = [p.staffPost?.province, p.post?.province];
  if (opt.command) at.push(p.command?.province);
  if (opt.ranks) at.push(p.soldier?.province);
  return at.some((x) => !!x && provs.includes(x));
}

/** The player is there: alive, free, not Caesar himself, of age, and where the day happens. In 63 BC a man in the
 *  eastern armies, on a staff, a post or in the ranks, marched south with Pompey (a governor of his own is elsewhere);
 *  in AD 40 the legate's officers and the men on posts in Syria sit in his council; in AD 130 anyone serving in Syria,
 *  its governor too, or travelling in Hadrian's company, sees the furrow drawn. */
export function there(s: GameState, d: TempleDay): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId || age(s, pc) < (d.minAge ?? HIER.minAge)) return false;
  // Round 490: or one of Pompey's friends on his road through Syria (engine/comitatus.ts comesIn, data/itinera.ts it_pompeius2)
  if (d.id === 'hier_pompeius') return servesIn(s, ['syria', 'cilicia', 'asia'], { ranks: true }) || comesIn(s, 'syria');
  if (d.id === 'hier_petronius') return servesIn(s, ['syria']);
  return servesIn(s, ['syria'], { command: true, ranks: true }) || withCaesar(s, ['syria']);
}
const stillOn = (id: string) => (s: GameState): boolean => holds(s, dayOf(id)) && there(s, dayOf(id));

/** The Jews' regard for you, while Judaea stands: "the Jews' regard for you +8 (0 → 8)". */
function regard(s: GameState, d: number): string {
  const def = POWER_DEFS.judaea;
  if (!def || !powerExists(def, s.year) || s.foreign?.judaea?.gone) return '';
  const f = foreignOf(s, 'judaea');
  const before = Math.round(f.you ?? 0);
  f.you = clamp(before + d, -100, 100);
  return `The Jews' regard for you ${sg(f.you - before)} (${before < 0 ? `−${-before}` : before} → ${f.you < 0 ? `−${-f.you}` : f.you})`;
}
function pompey(s: GameState, d: number): string {
  const p = livingPompey(s);
  if (!p) return '';
  addOpinion(p, d, 'what you did in the Temple at Jerusalem');
  return `Pompey's opinion of you ${sg(d)}`;
}
/** Caesar's opinion of you, by his name: "Hadrian's opinion of you +5". */
const CAESAR_NAME: Record<string, string> = { caligula: 'Caesar', hadrian: 'Hadrian' };
const caesarLabel = (s: GameState): string => {
  const n = CAESAR_NAME[reigningPrinceps(s)?.hist ?? ''] ?? 'Caesar';
  return n === 'Caesar' ? 'Caesar\'s opinion of you' : `${n}'s opinion of you`;
};
function caesar(s: GameState, d: number): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  addOpinion(pr, d, 'what you counselled about the Temple at Jerusalem');
  return `${caesarLabel(s)} ${sg(d)}`;
}
/** Crossing Caesar: a sure loss of his favour, and a chance of a worse one. */
function risky(s: GameState, d: number, p: number, more: number, worseWhy: string): string {
  const pr = reigningPrinceps(s);
  if (!pr) return '';
  const worse = chance(s, p);
  addOpinion(pr, worse ? d + more : d, 'what you counselled about the Temple at Jerusalem');
  return worse ? `${caesarLabel(s)} ${sg(d + more)}: ${worseWhy}` : `${caesarLabel(s)} ${sg(d)}`;
}

/** What the house did, kept as "choice|personId" so an echo is told to the man who did it, or in his name to his house. */
const did = (s: GameState, key: string, choice: string): void => { s.sflags[key] = `${choice}|${s.playerId}`; };
function doer(s: GameState, key: string): { choice: string; who: string } | undefined {
  const [choice, id] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  if (id === s.playerId) return { choice, who: 'You' };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house` } : undefined;
}

const H = HIER;
const EV: Record<string, EventDef> = {
  hier_pompeius: {
    id: 'hier_pompeius', image: '🕯', title: () => 'Before the Curtain', valid: stillOn('hier_pompeius'),
    text: (s) => (s.flags.hgx_siege ? 'It is quiet on the Temple hill. The dead are being carried out by the north gate, twelve thousand of them, the Jews say.' : 'The Temple at Jerusalem has fallen. Hyrcanus\' party opened the city to Pompey in the spring, but his brother Aristobulus\' men held the Temple on its hill behind a ditch and a wall, and it has taken three months to break them. The army learned to build only on the seventh day, when the defenders will not fight unless they are attacked, and so the mounds rose and the rams came up from Tyre unopposed. Faustus Sulla, the dictator\'s son, was first over the wall. The priests did not stop the sacrifice when the soldiers came in, and they were cut down at the altar with the cups in their hands.\n\nNow it is quiet.') + ' Pompey stands before the curtain of the innermost shrine, where no one goes but the high priest, and he only once a year. The priests who are left are on their knees on the pavement.',
    options: [
      { label: 'Go in at Pompey\'s side.',
        hint: () => `Pompey's opinion of you +${H.inPompey}; Learning +${H.inLearn}; the Jews' regard for you ${sg(H.inRegard)}`,
        effect: (s) => {
          did(s, 'hierPompey', 'in');
          return fx.join('In the hall before it stand a table of gold and a golden lampstand, the cups for the drink offerings and heaps of spices, and in the treasury, the priests say, two thousand talents of the god\'s money. Then the curtain is drawn back, and you follow him into a small dark room of bare stone with nothing in it at all: no statue, no altar, no god. Pompey stands there a long time, and touches nothing. The priests outside see who came out behind him',
            pompey(s, H.inPompey), fx.improve(s, 'learning', H.inLearn), regard(s, H.inRegard));
        } },
      { label: 'Stay outside the curtain with the priests.',
        hint: () => `The Jews' regard for you +${H.outRegard}; Dignitas +${H.outDig}`,
        effect: (s) => {
          did(s, 'hierPompey', 'out');
          knowExterus(s, 'judaea', 'Hyrcanus II', 'met', { note: 'thanked you for standing with the priests when Pompey went into the Temple' });
          return fx.join('You stay where you are among the kneeling priests while Pompey and his officers go in, and the priests see it. He comes out with a strange look on his face and nothing in his hands. The next day he has the Temple cleansed and the sacrifices begun again, and gives the high priesthood back to Hyrcanus, who sends to thank the Roman who stood with the priests',
            regard(s, H.outRegard), fx.dignitas(s, H.outDig));
        } },
      { label: 'Warn him that Rome will count every coin he takes.',
        hint: (s) => `Intrigue check (${pct(fx.checkChance(s, 'intrigue', H.coinDc))}): Pompey's opinion of you +${H.coinPompey} and Dignitas +${H.coinDig}; or Pompey's opinion of you ${sg(H.coinFail)}`,
        effect: (s) => {
          did(s, 'hierPompey', 'coin');
          return fx.roll(s, fx.checkChance(s, 'intrigue', H.coinDc))
            ? fx.join('Rome is a suspicious city with a sharp tongue, you tell him quietly, and every enemy he has in the Forum will say the god\'s gold paid for his triumph. Pompey looks at you, and nods. He goes in, and comes out with empty hands, and the two thousand talents stay where they are. In Rome men will say afterwards that it was not reverence for the Jews\' god that held him back, but good sense', pompey(s, H.coinPompey), fx.dignitas(s, H.coinDig))
            : fx.join('He does not need telling, he says shortly, and goes in. He touches nothing, but he remembers who thought he might', pompey(s, H.coinFail));
        } },
    ],
  },
  hier_petronius: {
    id: 'hier_petronius', image: '🗿', title: () => 'The Statue for the Temple', valid: stillOn('hier_petronius'),
    text: () => 'Caesar has ordered a statue of himself as Jupiter set up in the Temple at Jerusalem, and the legate of Syria, Publius Petronius, has brought his legions down into Galilee to see it done while the statue is made at Sidon. At Tiberias the Jews came out to meet him in tens of thousands, men, women and children, without arms. Would they make war on Caesar, he asked. No, they said, but they would die first; and they lay down on the ground and bared their throats.\n\nThat was forty days ago. It is seed time, and the fields are not sown: no harvest next year, no tribute, and brigands in the hills. King Agrippa\'s brother Aristobulus and the first men of the country have begged the legate to write to Caesar, and Petronius has called his council to his tent to hear what they think.',
    options: [
      { label: 'Counsel him to write to Caesar for them.',
        hint: () => `Dignitas +${H.writeDig}; Caesar's opinion of you ${sg(H.writeCaesar)}, or ${sg(H.writeCaesar + H.writeMore)} at a ${pct(H.writeRisk)} chance`,
        effect: (s) => {
          did(s, 'hierStatue', 'write');
          return fx.join('Petronius has been thinking the same, and says so: better that one man risk Caesar\'s anger than that all these should die. He writes to Caesar that the harvest is in danger, and the tribute with it, and asks him to wait; the people he sends home to sow. They go calling on God to keep him, and that afternoon it rains, and they say it is God\'s answer',
            fx.dignitas(s, H.writeDig), risky(s, H.writeCaesar, H.writeRisk, H.writeMore, 'his freedmen read him the names of the legate\'s council'));
        } },
      { label: 'Counsel him to obey Caesar.',
        hint: () => `Caesar's opinion of you +${H.obeyCaesar}; Stress +${H.obeyStress}`,
        effect: (s) => {
          did(s, 'hierStatue', 'obey');
          return fx.join('Caesar\'s orders are Caesar\'s orders, you say, and the legions have broken harder men than these. Petronius hears you out, thanks you, and writes to Caesar all the same: he will not kill a nation for a statue. The people go home to sow, and that afternoon it rains. Caesar hears in time who was for his orders',
            caesar(s, H.obeyCaesar), fx.stress(s, H.obeyStress));
        } },
      { label: 'Ride to Sidon and tell the sculptors to take their time.',
        hint: (s) => `Intrigue check (${pct(fx.checkChance(s, 'intrigue', H.slowDc))}): Dignitas +${H.slowDig} and Stress ${sg(H.slowStress)}; or Caesar's opinion of you ${sg(H.slowFail)}`,
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'intrigue', H.slowDc))) {
            did(s, 'hierStatue', 'slow');
            return fx.join('A statue of Caesar must be perfect, you tell the sculptors at Sidon, and perfection takes time; they understand you very well. Petronius writes to Caesar that the work is not finished and the harvest must come in first, and the people go home to sow, and month follows month over the folds of a cloak',
              fx.dignitas(s, H.slowDig), fx.stress(s, H.slowStress));
          }
          did(s, 'hierStatue', 'caught');
          return fx.join('One of the sculptors, who wants the commission finished and paid for, writes to a freedman in Caesar\'s household about the officer who told him to go slowly. Petronius writes to Caesar all the same, and the people go home to sow',
            caesar(s, H.slowFail));
        } },
    ],
  },
  hier_aelia: {
    id: 'hier_aelia', image: '🐂', title: () => 'The Furrow at Jerusalem', valid: stillOn('hier_aelia'),
    text: () => 'Jerusalem has been a ruin since Titus burned it sixty years ago, the camp of the Tenth Legion pitched among its broken stones. Hadrian means to build it again as a Roman colony and call it Aelia Capitolina, after his own family and Jupiter of the Capitol, and on the hill where the Jews\' Temple stood there is to be a temple of Jupiter. The surveyors have staked out the line of the walls, and this morning a bull and a cow are yoked to the plough to cut the furrow round it, the cow on the inside, as at the founding of every colony.\n\nThe Jews of the countryside watch from the slopes and say nothing. Their smiths have been ordered to make arms for the legion, and the first carts have come in.',
    options: [
      { label: 'Praise the new city to Caesar.',
        hint: () => `Hadrian's opinion of you +${H.praiseCaesar}`,
        effect: (s) => {
          did(s, 'hierAelia', 'praise');
          return fx.join('Veterans where the rebels lived, you say, baths and a theatre and Jupiter on the hill: the East will see what Rome builds where it has had to destroy. Hadrian, who drew some of the plans himself, is pleased, and shows you where the forum will be', caesar(s, H.praiseCaesar));
        } },
      { label: 'Tell him that a temple of Jupiter on that hill means war.',
        hint: () => `Dignitas +${H.warnDig}; Hadrian's opinion of you ${sg(H.warnCaesar)}, or ${sg(H.warnCaesar + H.warnMore)} at a ${pct(H.warnRisk)} chance`,
        effect: (s) => {
          did(s, 'hierAelia', 'warn');
          return fx.join('Hadrian hears you out with the face he keeps for architects who criticise his domes. The Jews have been quiet for sixty years, he says, and Rome does not ask its subjects where to put its gods',
            fx.dignitas(s, H.warnDig), risky(s, H.warnCaesar, H.warnRisk, H.warnMore, 'he does not forget it'));
        } },
      { label: 'Look over the arms the smiths have sent.',
        hint: (s) => `Stewardship check (${pct(fx.checkChance(s, 'stewardship', H.armsDc))}): Dignitas +${H.armsDig} and Hadrian's opinion of you +${H.armsCaesar}; or nothing comes of it`,
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'stewardship', H.armsDc))) {
            did(s, 'hierAelia', 'arms');
            return fx.join('The faults are too neat to be careless: a blade tempered wrong here, a rivet left loose there, always where the armourer will see it and refuse the piece. You have the refused arms broken up in the smiths\' sight instead of sent back to them, and report to Caesar that someone in Judaea wants weapons the legions will not take',
              fx.dignitas(s, H.armsDig), caesar(s, H.armsCaesar));
          }
          did(s, 'hierAelia', 'missed');
          return 'Half the blades are bad work, soft iron and loose rivets, and you send them back to the smiths to be made again, and think no more of it.';
        } },
    ],
  },
};

// ————— the echoes —————

interface Echo {
  id: string;
  /** the first year and month it can come */
  year: number; month: number;
  /** the last year it can come, while `when` waits (a death that history dates only by the year); else its own year */
  until?: number;
  /** the deed it remembers (sflags), told to the doer or his house */
  key: string;
  /** told to everyone, with the doer's part only for his house */
  all?: boolean;
  when: (s: GameState) => boolean;
  line: (s: GameState, d?: { choice: string; who: string }) => string;
  /** the war of the record (data/limesRecord.ts) whose day this tells: a man who commands in its province hears that
   *  day in the record's words as his own war (engine/military.ts), so the echo is not told to him as well (R514) */
  record?: string;
}
const diedSince = (s: GameState, keys: string[], year: number): boolean =>
  Object.values(s.people).some((p) => !!p.hist && keys.includes(p.hist) && !p.alive && (p.deathYear ?? -9999) >= year);
const PSALM = 'In Jerusalem they are singing a new psalm, of the proud sinner who broke down the walls with his rams, whose people went up to the altar and trampled it in their sandals, and who lies slain in Egypt, his body tossed on the waves, with no one to bury him.';

const ECHOES: Echo[] = [
  // Psalms of Solomon 2.1–2, 2.26–27; Pompey dies in 48 BC (data/contemporaries.ts)
  { id: 'hierEchoPompey', year: -48, month: 0, until: -45, key: 'hierPompey', when: (s) => diedSince(s, POMPEY, -48),
    line: (_s, d) => `Word has come that Pompey is dead. ${PSALM} ${d!.choice === 'in' ? `${d!.who} went into the sanctuary behind him.`
      : d!.choice === 'out' ? `${d!.who} stayed outside the curtain with the priests, and they remember it.`
      : `${d!.who} told him in the Temple to touch nothing, for Rome's sake. The psalm says it was not enough.`}` },
  // Josephus, Antiquities 18.302–309; Jewish War 2.203
  { id: 'hierEchoGaius', year: 41, month: 0, until: 43, key: 'hierStatue', when: (s) => diedSince(s, ['caligula'], 41),
    line: (_s, d) => `Gaius is dead. His letter ordering Petronius to kill himself for his delay came twenty-seven days after the news of his death: storms had held the ship at sea for three months. ${
      d!.choice === 'write' ? `${d!.who} counselled the legate to write to him.`
      : d!.choice === 'obey' ? `${d!.who} counselled the legate to obey.`
      : d!.choice === 'slow' ? `${d!.who} kept the sculptors at Sidon at their work while the letters went to and fro.`
      : `${d!.who} told the sculptors at Sidon to go slowly, and Caesar heard of it; it no longer matters.`}` },
  // Dio 69.12.2–3; Eusebius, Church History 4.6.2
  { id: 'hierEchoRising', year: 132, month: 6, key: 'hierAelia', all: true, record: 'barkokhba132', when: (s) => !!s.flags.hierAeliaFounded,
    line: (_s, d) => `Judaea has risen. While Caesar was near, in Egypt and in Syria, the Jews kept quiet, only making the arms they were ordered to supply so badly that the legions refused them and left them in their hands; now they have come out of strongholds and tunnels all over the country, led by a man named Simon, whose followers call him the Son of the Star.${!d ? ''
      : d.choice === 'praise' ? ` ${d.who} praised the new city to Hadrian on the day its furrow was drawn.`
      : d.choice === 'warn' ? ` ${d.who} told Hadrian on the day its furrow was drawn that the temple on the hill meant war.`
      : d.choice === 'arms' ? ` ${d.who} had the refused blades broken up at Jerusalem; elsewhere nobody did.`
      : ` ${d.who} sent refused blades back to the smiths at Jerusalem to be made again, and ${d.who === 'You' ? 'know' : 'knows'} now why they were made badly.`}` },
  // Dio 69.13–14
  { id: 'hierEchoSeverus', year: 135, month: 10, key: 'hierAelia', all: true, record: 'barkokhba132', when: (s) => !!s.flags.hierAeliaFounded,
    line: (s) => `The war in Judaea is over. Julius Severus, brought from Britain, would not meet the rebels in the field, but cut them off and starved them out one stronghold at a time: fifty of their forts and nine hundred and eighty-five villages have been razed, five hundred and eighty thousand men killed in the raids and battles, and no one has counted those who died of hunger, sickness and fire. The land is almost a desert.${reigningPrinceps(s)?.hist === 'hadrian' ? ' So many Romans died too that Hadrian, writing to the Senate, has left out the opening the emperors use: "I and the legions are in health."' : ''}` },
];

/** Each month: a Temple day due this month comes to a player who is there as a scene, or is told in a line; and an
 *  echo comes when it is due. */
export function hierosolymaMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const d of TEMPLE_DAYS) {
    if (d.year !== s.year || s.month < d.month || s.flags[d.id] !== undefined) continue;
    s.flags[d.id] = s.year;
    if (!holds(s, d)) continue;
    if (d.id === 'hier_aelia') s.flags.hierAeliaFounded = s.year;
    if (there(s, d)) {
      s.pending.push({ eventId: d.id, ctx: {} });
      // the world's line (data/foreignNews.ts pompey_temple) is not told to a man who stood at the curtain
      if (d.id === 'hier_pompeius') s.flags.fn_pompey_temple = s.year;
    } else if (d.away && player(s).alive) log(s, d.away, 'world');
  }
  for (const e of ECHOES) {
    if (s.flags[e.id] !== undefined || s.year * 12 + s.month < e.year * 12 + e.month) continue;
    if (s.year > (e.until ?? e.year)) { s.flags[e.id] = s.year; continue; }
    if (!e.when(s)) { if (e.until === undefined) s.flags[e.id] = s.year; continue; }
    s.flags[e.id] = s.year;
    if (e.record && s.player.command && s.player.command.province === RECORD_BY_ID[e.record]?.province) continue;
    const d = doer(s, e.key);
    if (!player(s).alive || (!e.all && !d)) continue;
    log(s, e.line(s, d), 'world');
  }
}

Object.assign(EVENTS, EV);

// R526 (engine/timeline.ts): Pompey before the curtain is a proconsul of the Republic in the East, not a First Citizen
gateEvents(EVENTS, ['hier_pompeius'], { republic: true });
