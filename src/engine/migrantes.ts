// The wandering peoples (R475). Whole peoples on the move with their wagons (data/migrationes.ts): the map draws each
// road as far as Rome has heard of it (ui/mapWander.tsx, from roadsNow below), and in the years when history has them
// asking for land, three kinds of scene come to the man who is there:
//  - a governor (or a man on a governor's staff) in the province they come to hears their envoys ask for land or a
//    road (the Cimbri, 109 BC; the Helvetii, 58 BC; the Usipetes and Tencteri, 55 BC; the Tervingi, AD 376);
//  - a senator in his seat hears envoys before the House (the Cimbri, 109 BC; the Dardani against the Bastarnae,
//    175 BC), and what he said comes back in one line when its war's day comes;
//  - a governor in the path of a people takes in, or turns away, the allies who flee ahead of it (the Aedui before
//    Ariovistus, 60 BC).
// Dated history does not change: the great wars' chapters (engine/histwars.ts) keep their dates, the roads keep theirs,
// and the player's answer moves only his standing, his province, his command and the people's regard for him. State
// lives in flags and sflags under 'mig:'.
import type { GameState, Person } from './types';
import { EVENTS, fitting, openingText, type EventDef, type Opening } from './events';
import { MIGRATIONES, MIG_BY_ID, MIG_MID, type MigLeg, type Wandering } from '../data/migrationes';
import { POWER_DEFS, powerExists } from '../data/powers';
import { knownToRome } from '../data/firstContact';
import { foreignOf } from './foreignState';
import { provState } from './provstate';
import { noteJourney } from './iterVitae';
import { reigningPrinceps } from './court';
import { factionName, imperialNames } from './factionNames';
import { clamp, rand } from './rng';
import { addOpinion, addYears, fmtMoney, log, player, sgn, shortName, yearsBetween } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

// ————— the roads, as Rome knows them (pure) —————

const at = (y: number, m: number): number => y * 12 + m;
const nowAt = (s: GameState): number => at(s.year, s.month);
/** How the chapter that tells a leg went in this game ('won', 'lost'), if it has been fought. */
const chapterResult = (s: GameState, l: MigLeg): string | undefined => (l.after ? s.sflags[`hwc_${l.after.war}_${l.after.chapter}`] : undefined);

/** Where a leg stands in this state: shown; skipped (it follows only from the other outcome of its chapter); not yet
 *  come (its date, the day Rome heard of it, Rome's first dealings with the people, or its chapter while the war burns);
 *  or the end of the road (its war ended without its chapter). A leg whose chapter has been fought keeps to its year
 *  all the same, so a past year of the map (ui/map.tsx asOf, which keeps later chapters) shows no leg before its time. */
export type LegState = 'show' | 'skip' | 'wait' | 'end';
export function legState(s: GameState, w: Wandering, l: MigLeg): LegState {
  if (l.heard && nowAt(s) < at(l.heard.year, l.heard.month ?? MIG_MID)) return 'wait';
  if (l.after) {
    const began = s.sflags[`hw_${l.after.war}`];
    if (began !== undefined && began !== 'missed') {
      const res = chapterResult(s, l);
      if (res === undefined) return s.world.wars.some((x) => x.hist === l.after!.war) ? 'wait' : 'end';
      if (s.year < l.year) return 'wait';
      return l.only && res !== l.only ? 'skip' : 'show';
    }
  }
  if (nowAt(s) < at(l.year, l.month ?? MIG_MID)) return 'wait';
  if (w.power && !knownToRome(s, w.power)) return 'wait';
  return 'show';
}

/** A leg's sentence as its chapter went in this game. Pure. */
export function legText(s: GameState, l: MigLeg): string {
  const res = chapterResult(s, l);
  return (res === 'won' ? l.won : res === 'lost' ? l.lost : undefined) ?? l.text;
}

export interface RoadLeg { leg: MigLeg; text: string }
export interface RoadNow { w: Wandering; legs: RoadLeg[] }

/** The legs of a wandering Rome knows of now, in order, up to the first that has not come. Pure. */
export function roadSoFar(s: GameState, w: Wandering): RoadLeg[] {
  const out: RoadLeg[] = [];
  for (const l of w.legs) {
    const st = legState(s, w, l);
    if (st === 'wait' || st === 'end') break;
    if (st === 'show') out.push({ leg: l, text: legText(s, l) });
  }
  return out;
}

/** The roads the map draws in this state's year: every wandering with a leg Rome knows of, from its first year to the
 *  end of the year after its last. Pure. */
export function roadsNow(s: GameState): RoadNow[] {
  const out: RoadNow[] = [];
  for (const w of MIGRATIONES) {
    if (s.year < w.from || s.year > addYears(w.to, 1)) continue;
    const legs = roadSoFar(s, w);
    if (legs.length) out.push({ w, legs });
  }
  return out;
}

/** "c. 71 BC" for a reckoned year, "58 BC" or "AD 376" for a given one. */
export const legYear = (l: MigLeg): string => `${l.about ? 'c. ' : ''}${l.year < 0 ? `${-l.year} BC` : `AD ${l.year}`}`;

// ————— numbers (the hints read the same) —————

export const MIG = {
  // they ask for land: refer them on, promise on your own authority, play for time, turn them away
  referHouse: 2, referYou: -3, referGovOp: 3,
  promiseHouse: -6, promiseGovOp: -8, promiseYou: 12, promiseDc: 12, promiseFailDig: -6, promiseFailInf: -6,
  delayLoyalty: 5, delayGovOp: 5, delayUnrest: -4, delayYou: -8,
  fightDc: 11, winDig: 6, winLoyalty: 4, winYou: -10, loseDig: -5, loseLoyalty: -6, loseProsp: -4, loseYou: -6,
  staffDc: 10, staffWinDig: 4, staffWinYou: -10, staffLoseHealth: -8, staffLoseDig: -3, staffLoseYou: -6,
  // before the House
  landOpt: -4, landYou: 8, noPop: 2, noOpt: 3, noYou: -6,
  warnDig: 2, warnOpt: 2, warnYou: -6, leaveMod: 2, leaveYou: 4,
  // allies fleeing ahead of them
  takeCost: 3000, takeYou: 8, takeUnrest: 3, raid: 0.25, raidProsp: -4,
  armCost: 1500, armLoyalty: 4, armUnrest: -3, sendYou: -5,
} as const;

// ————— small helpers —————

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const hintOf = (...parts: string[]): string => cap(parts.filter(Boolean).join('; '));
/** One scene's opening, chosen when it is queued: never the one shown last time when another fits. */
function rollOpen(s: GameState, key: string, list: Opening[], c: Ctx): number {
  const fits = fitting(list, s, c);
  const last = s.flags[`mig:open:${key}`];
  const pool = fits.length > 1 ? fits.filter((i) => i !== last) : fits;
  const v = pool.length ? pool[Math.floor(rand(s) * pool.length)] : 0;
  s.flags[`mig:open:${key}`] = v;
  return v;
}
const alive = (s: GameState): boolean => { const pc = player(s); return !!pc?.alive && !pc.exiled; };
/** Caesar, under the emperors, while another man reigns: the authority a governor answers to. */
const caesarOf = (s: GameState): Person | undefined => (s.era === 'principate' ? reigningPrinceps(s) : undefined);
const authority = (s: GameState): string => (caesarOf(s) || imperialNames(s) ? 'Caesar' : 'the Senate'); // Caesar's business in a war for his throne too
/** The fathers' anger or approval: Caesar's opinion under the emperors, else standing with the Optimates. */
function house(s: GameState, d: number): string {
  const pr = caesarOf(s);
  if (pr) { addOpinion(pr, d, 'the envoys of a wandering people'); return `Caesar's opinion ${sgn(d)}`; }
  return fx.standing(s, 'optimates', d);
}
const houseHint = (s: GameState, d: number): string => (caesarOf(s) ? `Caesar's opinion ${sgn(d)}` : `standing with the ${factionName(s, 'optimates')} ${sgn(d)}`);
const peopleOf = (id: string): string => POWER_DEFS[id]?.people ?? id;
const poss = (people: string): string => (people.endsWith('s') ? `${people}'` : `${people}'s`);
/** "the legions' loyalty +5", the change that really happened; at its limit, that it can move no further that way. */
const moved = (name: string, real: number, d: number): string => (real === 0 && d !== 0 ? `${name} can ${d < 0 ? 'fall no lower' : 'rise no higher'}` : `${name} ${sgn(real)}`);
const stands = (s: GameState, id: string | undefined): id is string => !!id && !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
/** A people's regard for you moves, while it stands; the text gives the change that really happened. */
function regard(s: GameState, id: string | undefined, d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return moved(`${poss(peopleOf(id))} regard for you`, Math.round(f.you - before), d);
}
const regardHint = (s: GameState, id: string | undefined, d: number): string => (stands(s, id) ? `${poss(peopleOf(id))} regard for you ${sgn(d)}` : '');
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const before = cmd.loyalty;
  cmd.loyalty = clamp(before + d, 0, 100);
  return moved('the legions\' loyalty', Math.round(cmd.loyalty - before), d);
}
function province(s: GameState, prov: string, k: 'prosperity' | 'unrest', d: number): string {
  const ps = provState(s, prov);
  const before = ps[k];
  ps[k] = clamp(before + d, 0, 100);
  return moved(`the province's ${k}`, Math.round(ps[k] - before), d);
}
/** The governor whose staff you are on. */
const governor = (s: GameState): Person | undefined => {
  const id = s.player.staffPost?.governorId;
  const p = id ? s.people[id] : undefined;
  return p?.alive ? p : undefined;
};
function govOp(s: GameState, d: number): string {
  const g = governor(s);
  if (!g) return '';
  addOpinion(g, d, 'the envoys of a wandering people');
  return `${shortName(g)}'s opinion of you ${sgn(d)}`;
}
const govOpHint = (s: GameState, d: number): string => { const g = governor(s); return g ? `${shortName(g)}'s opinion of you ${sgn(d)}` : ''; };
/** A fight in your command, on the province's map and in your life's record (as engine/military.ts keeps them). */
function battle(s: GameState, prov: string, won: boolean, enemy: string): void {
  const ps = provState(s, prov);
  (ps.battles ??= []).push({ year: s.year, won, enemy, at: 0.5 });
  if (ps.battles.length > 12) ps.battles.shift();
  if (won) s.stats.battlesWon++;
}
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return !!pc?.alive && !pc.exiled && !!pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost;
};
/** Who spoke, from sflags "choice|personId": you, or a man of your house. */
function speaker(s: GameState, key: string): { choice: string; who: string } | undefined {
  const [choice, id] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  if (id === s.playerId) return { choice, who: 'you' };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house` } : undefined;
}
const AGO = ['This year', 'Last year', 'Two years ago', 'Three years ago', 'Four years ago', 'Five years ago', 'Six years ago', 'Seven years ago'];
const ago = (from: number, s: GameState): string => AGO[yearsBetween(from, s.year)] ?? `${yearsBetween(from, s.year)} years ago`;

// ————— 1. they ask for land —————

interface Ask {
  id: string;
  /** the wandering (data/migrationes.ts) */
  wid: string;
  year: number;
  /** the first and last month the envoys may come in */
  months: [number, number];
  /** the provinces they come to */
  provs: string[];
  /** the moment is told another way in this game: no scene */
  told?: (s: GameState) => boolean;
  title: string;
  /** who they are and what they ask */
  body: string;
  /** what the governor has to answer with */
  close: (s: GameState) => string;
  /** "Promise them land" */
  promise: string;
  /** "You promise them land" */
  promised: string;
  /** what the legate tells them in the governor's name: "land will be found for them" */
  staffPromised: string;
  /** the governor's way of playing for time, and how it went */
  delay: string;
  delayed: string;
  /** the governor's refusal */
  fight: string;
}

const ASKS: Ask[] = [
  {
    // to the consul Silanus' camp, and from there to the Senate (Florus 1.38.1–4; Livy, Periochae 65); a war that broke
    // out this year has just told their asking in its opening (data/histwars.ts cimbri intro), so then there is no scene
    id: 'cimbri', wid: 'cimbri', year: -109, months: [1, 3], provs: ['gallia_transalpina'],
    told: (s) => s.sflags.hw_cimbri === String(s.year),
    title: 'The Cimbri Ask for Land',
    body: 'They are the Cimbri, a whole people out of the far north who have wandered for years with their wagons, their women and their herds, and whom Rome has been fighting since they came down into Noricum. They do not want war with Rome, their spokesman says through the interpreter. They want land to settle on, any land; give it, and their swords are Rome\'s, to use as Rome wishes.',
    close: () => 'You have no power to give away the land of the Roman people. You do have legions.',
    promise: 'Promise them land', promised: 'You promise them land', staffPromised: 'land will be found for them',
    delay: 'Play for time: tell them to come back in a month, and raise levies meanwhile.',
    delayed: 'You tell them you will think on it and answer them in a month. Meanwhile you raise levies in the Province and fortify the crossings, and when they come back the answer is no. They understand why they were made to wait.',
    fight: 'Turn them away now, and drive them off if they will not go.',
  },
  {
    // the envoys Nammeius and Verucloetius; the answer put off to the Ides of April, and the wall from the lake to the
    // Jura (Caesar, Gallic War 1.7–8). Once the Gallic war has broken out, its opening and its first chapter tell this
    // moment (data/histwars.ts gaul, helvetii), so then there is no scene
    id: 'helvetii', wid: 'helvetii', year: -58, months: [2, 3], provs: ['gallia_transalpina'],
    told: (s) => s.sflags.hw_gaul !== undefined && s.sflags.hw_gaul !== 'missed',
    title: 'The Helvetii at the Rhône',
    body: 'They are the Helvetii. They have burned their own twelve towns and four hundred villages, so that no one will think of turning back, and the whole people is gathered on the far bank of the Rhône by Genava: men, women and children, cattle and carts. They mean to go west, to new land near the Ocean, and the easiest road runs through the Province. They ask your leave to take it, and swear to do no harm on the way.',
    close: () => 'You have no power to open the Province to a whole people under arms, and a single legion to hold the river.',
    promise: 'Give them leave to cross the Province', promised: 'You give them leave to cross the Province', staffPromised: 'they may cross the Province',
    delay: 'Tell them to come back on the Ides of April, and wall the river meanwhile.',
    delayed: 'You tell them you will think on it and answer them on the Ides of April. Meanwhile your men dig a wall and a ditch along the Rhône from the lake to the Jura, and when the envoys come back the answer is no. They understand why they were made to wait.',
    fight: 'Refuse them now, and hold the river if they try it.',
  },
  {
    // "they yield to the Suebi alone, to whom not even the immortal gods are equal"; no land in Gaul to give without
    // wrong to someone (Caesar, Gallic War 4.7–8)
    id: 'usipetes', wid: 'usipetes', year: -55, months: [3, 4], provs: ['gallia_transalpina'],
    title: 'Envoys from Across the Rhine',
    body: 'They are the Usipetes and the Tencteri, two German peoples driven from their own land by the Suebi, who have wandered for three years and crossed the Rhine this winter. They did not come to make war on Rome, their envoys say, but they will not run from one: they yield to no one but the Suebi, to whom not even the immortal gods are equal. Let Rome give them land, or leave them what their swords have taken, and they will be good friends to it.',
    close: () => 'There is no land in Gaul that is not someone\'s already, and the Gauls are watching to see what Rome will say.',
    promise: 'Promise them land', promised: 'You promise them land', staffPromised: 'land will be found for them',
    delay: 'Play for time: tell them to come back in a few days, and bring up the legions meanwhile.',
    delayed: 'You tell them you will think on it and answer them in a few days. Meanwhile you bring up the legions and the Gallic horse, and when they come back the answer is no. They understand why they were made to wait.',
    fight: 'Tell them there is no land for them in Gaul, and drive them back if they will not go.',
  },
  {
    // Alavivus and Fritigern ask Valens to take them in (Ammianus 31.4.1–8)
    id: 'tervingi', wid: 'tervingi', year: 376, months: [6, 8], provs: ['moesia'],
    title: 'The Goths at the Danube',
    body: 'They are the Tervingi, Goths, and the whole people is crowded on the north bank of the Danube: the Huns have fallen on them out of the east, and the land behind them is burning. Their chiefs Alavivus and Fritigern ask to be taken into the empire, to farm whatever land is given them and to serve in its armies. There are more of them than anyone can count.',
    close: (s) => (imperialNames(s) ? 'Only Caesar can take a people into the empire. The river is yours to hold until he answers.' : 'Only the Senate can take a people into the empire. The river is yours to hold until it answers.'),
    promise: 'Promise them land', promised: 'You promise them land', staffPromised: 'land will be found for them',
    delay: 'Play for time: tell them the answer will come, and man the river meanwhile.',
    delayed: 'You tell them the answer will come, and meanwhile you call in the frontier troops and man every fort on the river. They watch the boats being drawn up on your bank, and understand why they were made to wait.',
    fight: 'Turn them away now, and hold the river against them.',
  },
];
const ASK_BY_ID: Record<string, Ask> = Object.fromEntries(ASKS.map((a) => [a.id, a]));
const askOf = (c: Ctx): Ask => ASK_BY_ID[String(c.ask)] ?? ASKS[0];
const powerOfAsk = (c: Ctx): string | undefined => MIG_BY_ID[askOf(c).wid]?.power;
const peopleOfAsk = (c: Ctx): string => MIG_BY_ID[askOf(c).wid]?.people ?? 'the wanderers';
const staff = (c: Ctx): boolean => c.seat === 'staff';
const prov = (c: Ctx): string => String(c.prov ?? '');

/** Where the player stands to hear them: governing the province (unless another man commands the great war against
 *  them there, to whom they go), or on a governor's staff in it. */
export function askSeat(s: GameState, id: string): { seat: 'gov' | 'staff'; prov: string } | undefined {
  const ask = ASK_BY_ID[id];
  if (!ask || !alive(s)) return undefined;
  const w = MIG_BY_ID[ask.wid];
  const burning = w?.war ? s.world.wars.find((x) => x.hist === w.war) : undefined;
  const cmd = s.player.command;
  if (cmd && ask.provs.includes(cmd.province)) {
    if (burning && burning.province === cmd.province && cmd.war !== burning.id) return undefined;
    return { seat: 'gov', prov: cmd.province };
  }
  const sp = s.player.staffPost;
  if (sp && ask.provs.includes(sp.province)) return { seat: 'staff', prov: sp.province };
  return undefined;
}
const stillThere = (s: GameState, c: Ctx): boolean => {
  const at0 = askSeat(s, String(c.ask));
  return !!at0 && at0.seat === c.seat && at0.prov === c.prov;
};

const OPEN_ASK: Opening[] = [
  { ok: (_s, c) => !staff(c), text: () => 'The lictors bring the envoys in at the hour of business, and the men waiting at your tribunal step back to let them pass.' },
  { ok: (_s, c) => !staff(c), text: () => 'The envoys have waited three days at the gate of your camp, leaning on their spears, and they have not stopped watching it.' },
  { ok: (_s, c) => !staff(c), text: () => 'Your scouts saw the smoke of their fires two days before anyone saw them. Now their envoys stand before your tribunal, with an interpreter who learned his Latin from traders.' },
  { ok: (_s, c) => !staff(c), text: () => 'The envoys come in the rain, bareheaded, their cloaks dark with it, and will not sit.' },
  { ok: (_s, c) => staff(c), text: () => 'The governor sends for you before dawn: there are envoys in the camp, and he wants you to see them.' },
  { ok: (_s, c) => staff(c), text: () => 'You are at the horse lines when the governor\'s orderly finds you. Envoys have come in under a green branch, and the governor wants you at his tribunal.' },
  { ok: (_s, c) => staff(c), text: () => 'The governor keeps you back when his council breaks up. The envoys are still waiting outside, by the standards.' },
];
const closeOf = (s: GameState, c: Ctx): string => (staff(c)
  ? `The governor has heard them out. His answer is that ${authority(s)} must decide, and you are to carry it to their camp; how you carry it, he says, is your affair.`
  : askOf(c).close(s));

const promiseOdds = (s: GameState): number => fx.checkChance(s, 'oratory', MIG.promiseDc);
const fightOdds = (s: GameState, c: Ctx): number => fx.checkChance(s, 'martial', staff(c) ? MIG.staffDc : MIG.fightDc);
const chose = (s: GameState, c: Ctx, what: string): void => { s.sflags[`mig:ask:${askOf(c).id}`] = what; };

const askEvents: Record<string, EventDef> = {
  mig_ask: {
    id: 'mig_ask', image: '🌾',
    title: (_s, c) => askOf(c).title,
    valid: (s, c) => stillThere(s, c),
    text: (s, c) => `${openingText(OPEN_ASK, s, c)}\n\n${askOf(c).body}\n\n${closeOf(s, c)}`,
    options: [
      {
        label: 'Tell them the Senate must decide, and send their envoys on.',
        labelFn: (s, c) => (staff(c) ? `Carry the answer as it was given: ${authority(s)} must decide.` : `Tell them ${authority(s)} must decide, and send their plea on.`),
        hint: (s, c) => (staff(c) ? hintOf(govOpHint(s, MIG.referGovOp), regardHint(s, powerOfAsk(c), MIG.referYou)) : hintOf(houseHint(s, MIG.referHouse), regardHint(s, powerOfAsk(c), MIG.referYou))),
        effect: (s, c) => {
          chose(s, c, 'refer');
          const people = peopleOfAsk(c);
          if (staff(c)) {
            noteJourney(s, prov(c), 'embassy', `to the camp of ${people}`);
            return fx.join(`You ride out to their camp with the governor's answer, that ${authority(s)} must decide, and give it as it was given. Their chiefs hear it in silence, standing among their wagons`, govOp(s, MIG.referGovOp), regard(s, powerOfAsk(c), MIG.referYou));
          }
          const head = caesarOf(s)
            ? `The answer is Caesar's to give, you tell them, and their plea goes to him by the fastest courier. ${cap(people)} wait where they are, and watch your camp.`
            : `The answer is the Senate's to give, you tell them, and their envoys go south to Rome under escort. ${cap(people)} wait where they are, and watch your camp.`;
          return fx.join(head, house(s, MIG.referHouse), regard(s, powerOfAsk(c), MIG.referYou));
        },
      },
      {
        label: 'Promise them land on your own authority.',
        labelFn: (_s, c) => (staff(c) ? `${askOf(c).promise} in the governor's name.` : `${askOf(c).promise} on your own authority.`),
        hint: (s, c) => hintOf(staff(c) ? govOpHint(s, MIG.promiseGovOp) : houseHint(s, MIG.promiseHouse), regardHint(s, powerOfAsk(c), MIG.promiseYou),
          `then an Oratory check (${pct(promiseOdds(s))}) when you are called to account: if it fails, dignitas ${sgn(MIG.promiseFailDig)} and influence ${sgn(MIG.promiseFailInf)}`),
        effect: (s, c) => {
          chose(s, c, 'promise');
          const a = askOf(c);
          const held = rand(s) < promiseOdds(s);
          const head = staff(c)
            ? fx.join(`You tell their chiefs, in the governor's name, that ${a.staffPromised}. He said nothing of the kind, but he cannot unsay it now without looking a fool, and he will not forgive you for that`, govOp(s, MIG.promiseGovOp), regard(s, powerOfAsk(c), MIG.promiseYou))
            : fx.join(`${a.promised} in the name of the Roman people, and their chiefs swear friendship over the blood of a horse. ${caesarOf(s) ? 'In Caesar\'s council they hear that a governor has been promising what only Caesar can give.' : 'In Rome the fathers hear that a governor has been giving away what is not his to give.'}`, house(s, MIG.promiseHouse), regard(s, powerOfAsk(c), MIG.promiseYou));
          if (held) return fx.join(head, 'When you are called to account, your defence is good enough that the matter is dropped.');
          return fx.join(head, 'When you are called to account, your defence falls flat', fx.dignitas(s, MIG.promiseFailDig), fx.influence(s, MIG.promiseFailInf));
        },
      },
      {
        label: 'Play for time, and gather troops meanwhile.',
        labelFn: (_s, c) => (staff(c) ? 'Spin out the talks while the governor raises levies.' : askOf(c).delay),
        hint: (s, c) => hintOf(staff(c) ? govOpHint(s, MIG.delayGovOp) : `the legions' loyalty ${sgn(MIG.delayLoyalty)}`, `the province's unrest ${sgn(MIG.delayUnrest)}`, regardHint(s, powerOfAsk(c), MIG.delayYou)),
        effect: (s, c) => {
          chose(s, c, 'delay');
          if (staff(c)) return fx.join('You spin out the talks for a month, asking about their numbers, their gods and their grandfathers, while the governor raises levies behind you. By the time they understand, the crossings are held.', govOp(s, MIG.delayGovOp), province(s, prov(c), 'unrest', MIG.delayUnrest), regard(s, powerOfAsk(c), MIG.delayYou));
          return fx.join(askOf(c).delayed, loyalty(s, MIG.delayLoyalty), province(s, prov(c), 'unrest', MIG.delayUnrest), regard(s, powerOfAsk(c), MIG.delayYou));
        },
      },
      {
        label: 'Turn them away now, and fight if they will not go.',
        labelFn: (_s, c) => (staff(c) ? 'Ride out with the auxiliary horse and drive their scouts back.' : askOf(c).fight),
        hint: (s, c) => (staff(c)
          ? `Martial check (${pct(fightOdds(s, c))}): you catch them (${fx.join(`dignitas ${sgn(MIG.staffWinDig)}`, regardHint(s, powerOfAsk(c), MIG.staffWinYou))}), or you ride into an ambush (${fx.join(`health ${sgn(MIG.staffLoseHealth)}`, `dignitas ${sgn(MIG.staffLoseDig)}`, regardHint(s, powerOfAsk(c), MIG.staffLoseYou))})`
          : `Martial check (${pct(fightOdds(s, c))}): they draw back (${fx.join(`dignitas ${sgn(MIG.winDig)}`, `the legions' loyalty ${sgn(MIG.winLoyalty)}`, regardHint(s, powerOfAsk(c), MIG.winYou))}), or your line is turned (${fx.join(`dignitas ${sgn(MIG.loseDig)}`, `the legions' loyalty ${sgn(MIG.loseLoyalty)}`, `the province's prosperity ${sgn(MIG.loseProsp)}`, regardHint(s, powerOfAsk(c), MIG.loseYou))})`),
        effect: (s, c) => {
          chose(s, c, 'fight');
          const won = rand(s) < fightOdds(s, c);
          const p = powerOfAsk(c);
          if (staff(c)) {
            return won
              ? fx.join('You ride out with the auxiliary horse and catch their scouts at a ford. The few who get away carry the answer back to their camp more plainly than words could.', fx.dignitas(s, MIG.staffWinDig), regard(s, p, MIG.staffWinYou))
              : fx.join('You ride out with the auxiliary horse, and their scouts lead you into an ambush in the reeds. You come back with a spear-cut and fewer men than you took.', fx.health(s, MIG.staffLoseHealth), fx.dignitas(s, MIG.staffLoseDig), regard(s, p, MIG.staffLoseYou));
          }
          battle(s, prov(c), won, peopleOfAsk(c));
          return won
            ? fx.join('You tell them no, and when their young men try the crossing anyway your legions are waiting. They leave their dead on the bank and draw back to their wagons.', fx.dignitas(s, MIG.winDig), loyalty(s, MIG.winLoyalty), regard(s, p, MIG.winYou))
            : fx.join('You tell them no, and lead your legions out to drive them off. There are more of them than your scouts said: your line is turned, and you bring your men back with their war cries behind you.', fx.dignitas(s, MIG.loseDig), loyalty(s, MIG.loseLoyalty), province(s, prov(c), 'prosperity', MIG.loseProsp), regard(s, p, MIG.loseYou));
        },
      },
    ],
  },
};

// ————— 2. envoys before the House —————

interface Day {
  id: string;
  year: number;
  /** the month the House hears them, and the last it may wait to for a senator briefly out of Rome */
  month: number;
  until: number;
  /** the moment is told another way in this game: only the line */
  told?: (s: GameState) => boolean;
  title: string;
  body: string;
  /** the line a man not in the House hears */
  away: string;
  /** the power whose regard the speeches move */
  power: string;
  pro: string;
  con: string;
}

const DAYS: Day[] = [
  {
    // "what land could the Roman people give, about to fight among themselves over agrarian laws?" (Florus 1.38.3);
    // the Senate refused them (Livy, Periochae 65)
    id: 'cimbri', year: -109, month: 4, until: 9, power: 'germans',
    told: (s) => s.sflags.hw_cimbri === String(s.year),
    title: 'The Cimbri Before the House',
    body: 'They are envoys of the Cimbri, the wandering people Rome has been fighting since they came down into Noricum, sent on to Rome from the governor\'s camp in Gaul. Through an interpreter they make their offer: give the Cimbri land to settle on, any land, and the Roman people may have their hands and their weapons for whatever it pleases.\n\nThe consul asks the House for its view. Land is a sore subject in Rome: the Gracchi are dead, but the quarrel over who shall farm the public land is not.',
    away: 'The Senate has refused land to the envoys of the Cimbri, who offered their swords to Rome in return for somewhere to settle. They have gone back to their people with nothing.',
    pro: 'Speak for giving them land on the frontier, to guard it for Rome.',
    con: 'Say that Rome has no land to give to strangers.',
  },
  {
    // the Dardani's complaint, and the envoys the Senate sent to see (Livy 41.19.4–6)
    id: 'dardani', year: -175, month: 3, until: 9, power: 'macedon',
    title: 'The Dardani Before the House',
    body: 'They are envoys of the Dardani, from the mountains north of Macedonia. A host of Bastarnae has come down over the Danube and settled on their land, they say: thirty thousand huge men, bold in war, called in years ago by old King Philip, and King Perseus, his son, stands behind them now. They ask Rome for help.\n\nThe consul asks the House what answer to give.',
    away: 'Envoys of the Dardani have complained to the Senate that a host of Bastarnae from across the Danube has taken their land, and that King Perseus of Macedon stands behind them. The House has sent envoys to see for themselves.',
    pro: 'Speak for the Dardani: send envoys to see, and warn Perseus.',
    con: 'Say that barbarians fighting barbarians beyond the mountains are no business of Rome\'s.',
  },
];
const DAY_BY_ID: Record<string, Day> = Object.fromEntries(DAYS.map((d) => [d.id, d]));
const dayOf = (c: Ctx): Day => DAY_BY_ID[String(c.day)] ?? DAYS[0];
const isCimbri = (c: Ctx): boolean => dayOf(c).id === 'cimbri';

const OPEN_CURIA: Opening[] = [
  { text: () => 'The House meets in the Curia Hostilia, and the consul has strangers to bring in.' },
  { text: () => 'There are strangers in the vestibule of the Curia when the senators arrive, and the crowd in the Comitium has come to stare at them.' },
  { text: () => 'The doors of the Curia stand open, as the custom is, and the envoys wait in the doorway until the consul calls them in.' },
];

const curiaEvents: Record<string, EventDef> = {
  mig_curia: {
    id: 'mig_curia', image: '🏛',
    title: (_s, c) => dayOf(c).title,
    valid: (s) => alive(s) && !!player(s).senator,
    text: (s, c) => `${openingText(OPEN_CURIA, s, c)}\n\n${dayOf(c).body}`,
    options: [
      {
        label: 'Speak for them.',
        labelFn: (_s, c) => dayOf(c).pro,
        hint: (s, c) => (isCimbri(c)
          ? hintOf(`standing with the ${factionName(s, 'optimates')} ${sgn(MIG.landOpt)}`, regardHint(s, 'germans', MIG.landYou))
          : hintOf(`dignitas ${sgn(MIG.warnDig)}`, `standing with the ${factionName(s, 'optimates')} ${sgn(MIG.warnOpt)}`, regardHint(s, 'macedon', MIG.warnYou))),
        effect: (s, c) => {
          if (isCimbri(c)) {
            s.sflags['mig:said:cimbri'] = `land|${s.playerId}`;
            return fx.join('You remind the House that Rome has settled conquered peoples on its frontiers before and made soldiers of them. The fathers hear you out and vote the envoys away all the same: Rome has no land to give. In the vestibule the interpreter tells the envoys who spoke for them.', fx.standing(s, 'optimates', MIG.landOpt), regard(s, 'germans', MIG.landYou));
          }
          s.sflags['mig:said:dardani'] = `warn|${s.playerId}`;
          return fx.join('Rome cannot let a king of Macedon bring barbarians over the Danube to do his fighting for him, you tell the House. It sends envoys to see for themselves, and lets Perseus\' friends in Rome know that it has heard.', fx.dignitas(s, MIG.warnDig), fx.standing(s, 'optimates', MIG.warnOpt), regard(s, 'macedon', MIG.warnYou));
        },
      },
      {
        label: 'Speak against them.',
        labelFn: (_s, c) => dayOf(c).con,
        hint: (s, c) => (isCimbri(c)
          ? hintOf(`popularity ${sgn(MIG.noPop)}`, `standing with the ${factionName(s, 'optimates')} ${sgn(MIG.noOpt)}`, regardHint(s, 'germans', MIG.noYou))
          : hintOf(`standing with the ${factionName(s, 'moderates')} ${sgn(MIG.leaveMod)}`, regardHint(s, 'macedon', MIG.leaveYou))),
        effect: (s, c) => {
          if (isCimbri(c)) {
            s.sflags['mig:said:cimbri'] = `no|${s.playerId}`;
            return fx.join('What land should Rome give strangers, you ask, when Romans are ready to fight each other over the public land? The House roars its agreement, and the envoys go back to their people with nothing.', fx.popularity(s, MIG.noPop), fx.standing(s, 'optimates', MIG.noOpt), regard(s, 'germans', MIG.noYou));
          }
          s.sflags['mig:said:dardani'] = `leave|${s.playerId}`;
          return fx.join('Rome has no army north of Macedonia and wants none, you say; let the Dardani and the Bastarnae settle it between them. The House sends envoys to look into it all the same, without heat.', fx.standing(s, 'moderates', MIG.leaveMod), regard(s, 'macedon', MIG.leaveYou));
        },
      },
      {
        label: 'Vote with the House, and say nothing.',
        hint: () => 'Nothing changes',
        effect: (_s, c) => (isCimbri(c) ? 'The House refuses the Cimbri land, and their envoys go back to their people with nothing.' : 'The House sends envoys to see for themselves how matters stand between the Dardani and the Bastarnae.'),
      },
    ],
  },
};

/** The lines that bring a speech back when its war's day comes. */
interface Echo { id: string; said: string; from: number; to: number; due: (s: GameState) => boolean; line: (s: GameState, choice: string, who: string) => string }
const shownAt = (s: GameState, wid: string, place: string): boolean => roadSoFar(s, MIG_BY_ID[wid]).some((r) => r.leg.place === place);
const ECHOES: Echo[] = [
  // the news of Arausio (Livy, Periochae 67), or its chapter as the game fought it
  { id: 'cimbri', said: 'mig:said:cimbri', from: at(-105, 0), to: at(-100, 11), due: (s) => shownAt(s, 'cimbri', 'Arausio'),
    line: (s, choice, who) => {
      const held = s.sflags.hwc_cimbri_arausio === 'won';
      const head = held ? 'The two armies held together at Arausio, and the Cimbri have turned away.' : 'News of Arausio has reached Rome: two Roman armies destroyed on the Rhône by the Cimbri.';
      const when = `${ago(-109, s)}, when their envoys asked the House for land, ${who}`;
      if (choice === 'land') return `${head} ${when} spoke for giving it; ${held ? 'men say now that the legions have given them a better answer' : 'men remember that this month'}.`;
      return `${head} ${when} spoke against giving it; ${held ? 'today the House is glad of it' : 'they have been given Roman dead instead, and men remember who spoke'}.`;
    } },
  // Eumenes of Pergamum accuses Perseus before the Senate (Livy 42.11–13; data/foreignNews.ts delphi_rocks)
  { id: 'dardani', said: 'mig:said:dardani', from: at(-172, 0), to: at(-171, 11), due: (s) => s.flags.fn_delphi_rocks !== undefined,
    line: (s, choice, who) => `King Eumenes of Pergamum has come to Rome to accuse King Perseus before the Senate. ${ago(-175, s)}, when the Dardani complained of the Bastarnae, ${who} ${choice === 'warn' ? 'warned the House that Perseus stood behind them; men remember it now' : 'called it no business of Rome\'s; men remember that too'}.` },
];

// ————— 3. allies fleeing ahead of them —————

interface Refuge { id: string; year: number; months: [number, number]; provs: string[]; power: string; title: string; body: string }
const REFUGES: Refuge[] = [
  {
    // Diviciacus before the Senate and the decree of 61 BC (Caesar, Gallic War 1.31, 1.35.4); "brothers and kinsmen of
    // the Roman people" (1.33.2); in March 60 BC the Aedui had lately lost a battle and the Helvetii were raiding the
    // Province (Cicero, Letters to Atticus 1.19.2)
    id: 'aedui', year: -60, months: [0, 4], provs: ['gallia_transalpina'], power: 'gauls',
    title: 'The Aedui at the Border',
    body: 'They are Aedui, whom the Senate has called brothers and kinsmen of the Roman people for sixty years: families driven from their farms with their carts and their cattle, and with them a noble of their council. The Sequani called the Germans of Ariovistus over the Rhine to fight the Aedui, he says; the Germans won, and now they take hostages and land as they please, and the Aedui have nowhere left to turn but Rome.\n\nThe Province is yours to open or to close.',
  },
];
const REFUGE_BY_ID: Record<string, Refuge> = Object.fromEntries(REFUGES.map((r) => [r.id, r]));
const refugeOf = (c: Ctx): Refuge => REFUGE_BY_ID[String(c.refuge)] ?? REFUGES[0];
const OPEN_REFUGE: Opening[] = [
  { text: () => 'Word comes from the posts on the border: a column of carts on the road from the north, women and children walking beside them, and men with no weapons.' },
  { text: () => 'The first of them reach your camp at dusk, carrying what they could carry.' },
  { text: () => 'A Gallic noble in a fine cloak, mud to the knees, asks to be heard at your tribunal before the morning\'s business.' },
];

const refugeEvents: Record<string, EventDef> = {
  mig_refugium: {
    id: 'mig_refugium', image: '🚪',
    title: (_s, c) => refugeOf(c).title,
    valid: (s, c) => alive(s) && s.player.command?.province === c.prov,
    text: (s, c) => `${openingText(OPEN_REFUGE, s, c)}\n\n${refugeOf(c).body}`,
    options: [
      {
        label: 'Take them in: land on the public pasture, and grain until the harvest.',
        hint: (s, c) => hintOf(`−${fmtMoney(MIG.takeCost)} denarii`, regardHint(s, refugeOf(c).power, MIG.takeYou), `the province's unrest ${sgn(MIG.takeUnrest)}`,
          `then a ${pct(MIG.raid)} chance raiders follow them across the border: the province's prosperity ${sgn(MIG.raidProsp)}`),
        effect: (s, c) => {
          const raided = rand(s) < MIG.raid;
          const head = fx.join('You give them leave to settle on the public pasture, and grain until the harvest. The noble kisses your hand and rides north to tell his council what the friendship of the Roman people is worth', fx.money(s, -MIG.takeCost), regard(s, refugeOf(c).power, MIG.takeYou), province(s, prov(c), 'unrest', MIG.takeUnrest));
          return raided ? fx.join(head, 'A month later German horsemen follow them across the border, burn a village and are gone before your cavalry comes up', province(s, prov(c), 'prosperity', MIG.raidProsp)) : head;
        },
      },
      {
        label: 'Arm the border: raise levies and garrison the passes.',
        hint: () => hintOf(`−${fmtMoney(MIG.armCost)} denarii`, `the legions' loyalty ${sgn(MIG.armLoyalty)}`, `the province's unrest ${sgn(MIG.armUnrest)}`),
        effect: (s, c) => fx.join('You send the families on with your sympathy, and spend the money on levies and on garrisons for the passes into the Province. If the Germans come south, they will find the gates shut', fx.money(s, -MIG.armCost), loyalty(s, MIG.armLoyalty), province(s, prov(c), 'unrest', MIG.armUnrest)),
      },
      {
        label: 'Send them on to Rome, to plead before the Senate.',
        hint: (s, c) => hintOf(regardHint(s, refugeOf(c).power, MIG.sendYou)),
        effect: (s, c) => fx.join('You give the noble a letter to the Senate and an escort to the Alps, and he goes south to plead for his people in Rome. The families wait at the border', regard(s, refugeOf(c).power, MIG.sendYou)),
      },
    ],
  },
};

Object.assign(EVENTS, askEvents, curiaEvents, refugeEvents);

// ————— each month —————

/** Echoes due: one line each, once. */
function echoes(s: GameState): void {
  for (const e of ECHOES) {
    const key = `mig:echo:${e.id}`;
    if (s.flags[key] !== undefined || s.sflags[e.said] === undefined) continue;
    const now = nowAt(s);
    if (now < e.from || now > e.to || !e.due(s)) continue;
    s.flags[key] = s.year;
    const sp = speaker(s, e.said);
    if (sp && alive(s)) log(s, e.line(s, sp.choice, sp.who), 'politics');
  }
}

/** A day of the House in its months: a scene for a senator in his seat (a crowded month waits, to the last), the line
 *  for anyone else; a senator out of Rome for a while, not on a post, is waited for. True if a scene was queued. */
function houseDays(s: GameState): boolean {
  const now = nowAt(s);
  for (const d of DAYS) {
    const key = `mig:day:${d.id}`;
    if (s.flags[key] !== undefined || now < at(d.year, d.month) || now > at(d.year, d.until)) continue;
    if (d.told?.(s)) { s.flags[key] = s.year; continue; }
    const last = now >= at(d.year, d.until);
    if (inHouse(s)) {
      if (s.pending.length > 2 && !last) continue;
      s.flags[key] = s.year;
      const c: Ctx = { day: d.id };
      c.o = rollOpen(s, 'curia', OPEN_CURIA, c);
      s.pending.push({ eventId: 'mig_curia', ctx: c });
      return true;
    }
    const pc = player(s);
    if (pc?.alive && pc.senator && !pc.exiled && !s.player.command && !s.player.staffPost && !s.player.post && !last) continue;
    s.flags[key] = s.year;
    log(s, d.away, 'world');
  }
  return false;
}

/** Envoys at the governor's camp in their months, once each. True if a scene was queued. */
function asks(s: GameState): boolean {
  for (const a of ASKS) {
    const key = `mig:ask:${a.id}`;
    if (s.sflags[key] !== undefined || s.year !== a.year || s.month < a.months[0] || s.month > a.months[1]) continue;
    if (a.told?.(s)) { s.sflags[key] = 'told'; continue; }
    const seat = askSeat(s, a.id);
    if (!seat || (s.pending.length && s.month < a.months[1])) continue; // a governor sent out later may still hear them
    const c: Ctx = { ask: a.id, seat: seat.seat, prov: seat.prov };
    c.o = rollOpen(s, seat.seat === 'staff' ? 'askStaff' : 'ask', OPEN_ASK, c);
    s.sflags[key] = 'asked';
    s.pending.push({ eventId: 'mig_ask', ctx: c });
    return true;
  }
  return false;
}

/** Allies fleeing ahead of a people, at a governor's border in their months, once each. */
function refuges(s: GameState): void {
  for (const r of REFUGES) {
    const key = `mig:refuge:${r.id}`;
    if (s.sflags[key] !== undefined || s.year !== r.year || s.month < r.months[0] || s.month > r.months[1]) continue;
    const cmd = s.player.command;
    if (!alive(s) || !cmd || !r.provs.includes(cmd.province)) continue;
    if (s.pending.length && s.month < r.months[1]) continue;
    const c: Ctx = { refuge: r.id, prov: cmd.province };
    c.o = rollOpen(s, 'refuge', OPEN_REFUGE, c);
    s.sflags[key] = 'come';
    s.pending.push({ eventId: 'mig_refugium', ctx: c });
    return;
  }
}

/** Each month: the echoes of what was said, the House's days, the envoys at a governor's camp, and the allies at his
 *  border; one scene a month at most. */
export function migrantesMonthly(s: GameState): void {
  if (s.gameOver) return;
  echoes(s);
  if (houseDays(s) || asks(s)) return;
  refuges(s);
}

/** For tests: the scenes' dated occasions. */
export const MIG_ASKS = ASKS.map((a) => ({ id: a.id, wid: a.wid, year: a.year, months: a.months, provs: a.provs }));
export const MIG_DAYS = DAYS.map((d) => ({ id: d.id, year: d.year, month: d.month, until: d.until }));
export const MIG_REFUGES = REFUGES.map((r) => ({ id: r.id, year: r.year, months: r.months, provs: r.provs }));
