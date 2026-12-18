// The crossing. A Roman going out to a province, or coming home from one, met the sea and the road, and either could
// kill him. The sea was shut from the third day before the Ides of November to the sixth day before the Ides of March,
// doubtful for two months either side, and safe only in high summer (Vegetius, Epitome of Military Science 4.39); at
// Isis' festival in March her priests launched a ship to open it (Apuleius, Metamorphoses 11.5, 11.16-17). Men sat at
// Brundisium for days waiting for a wind: Cicero waited twelve days there for his legate on the way to his province
// (Letters to Atticus 5.8), and wrote to Terentia from there on his way into exile (Letters to Friends 14.4). Caesar
// sailed from Brundisium on 4 January 48 BC, in the closed season, and caught Pompey's fleet unready (Caesar, Civil War
// 3.6). Paul's ship sailed after the autumn fast against his advice, because the centurion trusted the captain and the
// owner; it ran fourteen days before a gale, threw over its cargo, its tackle and at last its grain, and broke up off
// Malta, every soul coming ashore on planks and wreckage (Acts 27). In a storm men vowed offerings to the god; a man
// saved from the sea hung his wet clothes and a votive tablet on the wall of Neptune's temple (Horace, Odes 1.5), and
// the painters of storm-tablets lived off the temples of Isis (Juvenal 12.27-28). A vow, once the god had done his
// part, bound the man who made it and passed to his heir (Ulpian, Digest 50.12.2). From Constantine on a Christian
// called on Christ and the saints, not on Neptune, and paid his vow to the poor of the church.
//
// The road was no safer. The stage-inns (cauponae) were dirty, their landlords cheats and their beds alive (Horace's
// journey to Brundisium, Satires 1.5; an innkeeper's bill carved at Aesernia charges for wine, bread, relish and the
// mule's hay, CIL IX 2689); the praetor's edict made an innkeeper answer for what was stolen under his roof (Digest
// 4.9). Brigands worked the roads of Italy itself: Augustus posted guards against them (Suetonius, Augustus 32), and
// still the knight Robustus set out toward Ocriculum with his slaves and was never seen again (Pliny, Letters 6.25).
// Augustus founded the state post, the cursus publicus (Suetonius, Augustus 49.3); under the emperors an official rode
// it on a dated warrant, the diploma, and Trajan told Pliny that an expired one must not be used at all (Pliny, Letters
// 10.45-46; at 10.120-121 Pliny asks pardon for giving one to his wife when her grandfather died).
//
// How it works: the hook watches s.player.inRome month to month. Leaving Rome for a staff post or an imperial post
// abroad starts an outward crossing (a governor's own landing is the arrival scene in provinces.ts). A command or a
// staff post that lapses at the turn of the year is a homeward crossing, seen in December so that the scene meets the
// man as he comes home in January. Now and then a crossing brings one scene: by sea, the closed sea in winter or a
// storm (the storm's odds are the season's); by road, the inn at the stage, a robbed traveller, or (from AD 14) an
// expired warrant for the state post. A vow made at sea falls due when you land.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addYears, player, sgn, shortName, yearLabel } from './util';
import { isChristian, rel } from './religionState';
import { pietas } from './religion';
import { reigningPrinceps } from './court';
import { bond, hostInItaly } from './hospitium';
import { POST_BY_ID } from './imperial';
import { OFFICES } from '../data/offices';
import { PROVINCES } from '../data/world';

type Ctx = Record<string, string | number>;
export type Season = 'open' | 'doubtful' | 'closed';
type Dir = 'out' | 'home';

/** Months between two crossing scenes. */
export const COOLDOWN = 12;
/** Months an outward crossing waits for a month with nothing else happening. */
export const DUE = 2;
/** A winter sea or a road brings a scene one crossing in two (a storm out of winter comes at the season's odds). */
export const SCENE_CHANCE = 0.5;
export const WAIT_STRESS = 6;
export const STORM_HURT = 8;
export const WRECK_HURT = 15;
export const VOW_PAID = 3;
export const VOW_BROKEN = 8;
export const PAINTED = 100;
export const PAINTED_PIETAS = 3;
export const TABLET_HELP = 0.1;
export const INN = 20;
export const FLEAS = 3;
export const THEFT = 0.25;
export const CARRIAGE = { stress: 5, health: 2 };
export const NIGHT_STRESS = 2;
export const ROBBED_HURT = 8;
export const HOST_CALM = 3;
export const HELP = 100;
export const SOMEONE = 0.35;
export const SOMEONE_GAIN = { clients: 4, dignitas: 1 };
export const SAMARITAN = 2;
export const PASSED_BY = 3;
export const HUNT_DIFF = 8;
export const HUNT_GAIN = { dignitas: 3, clients: 2 };
export const HUNT_HURT = 6;
export const MULES = 300;
export const INFORMER = 0.25;
export const INFORMED = { dignitas: 4, opinion: 5 };
export const LETTER = { stress: 5, opinion: 3 };
/** What arriving early wins, and waiting loses, for whatever needs you at the other end. */
export const EARLY = { trial: 0.05, canvass: 3, senate: 3, house: 2, staff: 5, post: 5 } as const;
type Need = keyof typeof EARLY;

// ————— the sea —————
/** Vegetius 4.39, by month: shut from November to March, safe in June, July and August, doubtful between. */
export const seaSeason = (month: number): Season => (month >= 10 || month <= 2 ? 'closed' : month >= 5 && month <= 7 ? 'open' : 'doubtful');
const STORM: Record<Season, [number, number]> = { open: [0.05, 0.08], doubtful: [0.15, 0.22], closed: [0.3, 0.45] };
/** The chance a crossing meets a storm: by the season, and worse on a long voyage (Asia, Syria, Cilicia, Egypt). */
export const stormOdds = (season: Season, long: boolean): number => STORM[season][long ? 1 : 0];
const CAPTAIN: Record<Season, number> = { open: 0.8, doubtful: 0.7, closed: 0.55 };
/** A good captain running before the wind brings her through: less often in the dead of winter. */
export const captainOdds = (season: Season): number => CAPTAIN[season];
/** Whom a man in a storm calls on: Neptune; a Christian, Christ, and from Constantine on the saints too. */
export const godOf = (s: GameState): string => (isChristian(s) ? (s.year >= 312 ? 'Christ and the saints' : 'Christ') : 'Neptune');
const christ = (god: string) => god.startsWith('Christ');
/** Your tablet on the god's wall, from a storm you lived through ("god|year"). */
function tablet(s: GameState): { god: string; year: number } | undefined {
  const t = s.sflags.iterTablet;
  if (!t) return undefined;
  const [god, y] = t.split('|');
  return { god, year: Number(y) };
}
const tabletHelps = (s: GameState) => { const t = tablet(s); return !!t && christ(t.god) === christ(godOf(s)); };
/** The storm drops when you pray: your name for piety, and a tablet of yours already on the god's wall. */
export const prayOdds = (s: GameState): number => Math.min(0.85, 0.45 + rel(s).pietas / 250 + (tabletHelps(s) ? TABLET_HELP : 0));
/** What goes over the side (or down with the ship): your chests, plate and wine, by what you are worth. */
export const cargoLoss = (s: GameState): number => Math.round(clamp(s.player.money * 0.06, 300, 6000) / 100) * 100;
/** What a man vows in a storm, by what he is worth. */
export const vowSum = (s: GameState): number => Math.round(clamp(s.player.money * 0.04, 400, 4000) / 100) * 100;

// ————— the road —————
/** Brigands on the road: worst before Augustus posted his guards, and in the anarchy of the third century. */
export const banditOdds = (s: GameState): number => (s.year < -27 || (s.year >= 235 && s.year < 285) ? 0.3 : 0.18);
export const stolenSum = (s: GameState): number => Math.round(clamp(s.player.money * 0.02, 50, 1500) / 10) * 10;
export const robbedSum = (s: GameState): number => Math.round(clamp(s.player.money * 0.04, 100, 3000) / 10) * 10;
export const huntOdds = (s: GameState): number => fx.checkChance(s, 'martial', HUNT_DIFF);
/** The state post and its dated warrants: from Augustus, but only once the Principate had settled (AD 14). */
export const permitAge = (s: GameState): boolean => s.year >= 14 && (s.era === 'principate' || s.era === 'civil_war') && s.princepsId !== s.playerId;

// ————— routes: how a man reached each province, where he took ship, which road he rode —————
const ROUTE: Record<string, 'sea' | 'road' | 'both'> = {
  sardinia: 'sea', africa: 'sea', aegyptus: 'sea',
  sicilia: 'both', macedonia: 'both', asia: 'both', syria: 'both', cilicia: 'both', hispania_citerior: 'both', hispania_ulterior: 'both', britannia: 'both',
  gallia_cisalpina: 'road', gallia_transalpina: 'road', pannonia: 'road', dacia: 'road', italia: 'road',
};
const LONG = new Set(['asia', 'syria', 'cilicia', 'aegyptus']);
/** [where you wait to sail going out, where you wait to sail coming home] */
const PORTS: Record<string, [string, string]> = {
  macedonia: ['Brundisium', 'Dyrrachium'], asia: ['Brundisium', 'Ephesus'], cilicia: ['Brundisium', 'Tarsus'], syria: ['Brundisium', 'Seleucia'],
  aegyptus: ['Puteoli', 'Alexandria'], africa: ['Ostia', 'Utica'], sicilia: ['Rhegium', 'Messana'], sardinia: ['Ostia', 'Caralis'],
  hispania_citerior: ['Ostia', 'Tarraco'], hispania_ulterior: ['Ostia', 'Gades'], britannia: ['Gesoriacum', 'Rutupiae'],
};
// Carthage, refounded as a colony, was the proconsul's seat from Augustus on
const portOf = (s: GameState, prov: string, dir: Dir): string => (prov === 'africa' && dir === 'home' && s.year >= -29 ? 'Carthage' : PORTS[prov]?.[dir === 'out' ? 0 : 1] ?? (dir === 'out' ? 'Brundisium' : 'the harbour'));
const ROADS = {
  appia: { name: 'the Appian Way', towns: ['Aricia', 'Forum Appii', 'Tarracina', 'Capua', 'Beneventum', 'Canusium'] },
  flaminia: { name: 'the Flaminian Way', towns: ['Ocriculum', 'Narnia', 'Fanum Fortunae', 'Ariminum'] },
  aurelia: { name: 'the Aurelian Way', towns: ['Alsium', 'Cosa', 'Pisae', 'Luna'] },
  rhegium: { name: 'the road to Rhegium', towns: ['Capua', 'Nuceria', 'Consentia', 'Vibo'] },
};
type Road = keyof typeof ROADS;
const ROAD_OF: Record<string, Road> = {
  macedonia: 'appia', asia: 'appia', syria: 'appia', cilicia: 'appia', sicilia: 'rhegium',
  gallia_cisalpina: 'flaminia', pannonia: 'flaminia', dacia: 'flaminia', britannia: 'flaminia', italia: 'flaminia',
  gallia_transalpina: 'aurelia', hispania_citerior: 'aurelia', hispania_ulterior: 'aurelia',
};
const roadOf = (c: Ctx) => ROADS[(String(c.road) in ROADS ? String(c.road) : 'appia') as Road];
const byRoad = (s: GameState, prov: string): boolean => { const r = ROUTE[prov] ?? 'road'; return r === 'road' || (r === 'both' && chance(s, 0.5)); };

// ————— the watch —————
function clearDue(s: GameState): void { delete s.flags.iterDue; delete s.sflags.iterProv; }

/** The province a man has just set out for, if he went as an officer (not as a governor, an exile or a soldier). */
function outward(s: GameState): string | undefined {
  if (player(s).exiled || s.player.soldier || s.player.command) return undefined;
  return s.player.staffPost?.province ?? s.player.post?.province;
}

/** December: a command or a staff post that lapses at the turn of the year brings its man home in January. */
export function homeward(s: GameState): string | undefined {
  if (s.month !== 11 || player(s).exiled || s.player.soldier) return undefined;
  const next = addYears(s.year, 1);
  const cmd = s.player.command;
  if (cmd) return next > cmd.untilYear && !(s.era === 'civil_war' && s.sflags.cwRebel === s.playerId) ? cmd.province : undefined;
  const sp = s.player.staffPost;
  return sp && next > sp.untilYear ? sp.province : undefined;
}

/** Rome or abroad, month to month: leaving for a post abroad starts an outward crossing. Bookkeeping only, no dice. */
function watch(s: GameState): void {
  const now = s.player.inRome ? 1 : 0;
  const was = s.flags.iterWasInRome;
  s.flags.iterWasInRome = now;
  if (s.sflags.iterWho !== s.playerId) { s.sflags.iterWho = s.playerId; clearDue(s); return; } // a new head of the house: watch afresh
  if (now) { clearDue(s); return; }
  if (was !== 1) return;
  const prov = outward(s);
  if (!prov) return;
  s.flags.iterDue = s.stats.monthsPlayed + DUE;
  s.sflags.iterProv = prov;
}

export function iterMonthly(s: GameState): void {
  if (s.gameOver) return;
  watch(s);
  if (s.pending.length || player(s).exiled) return;
  if (s.flags.iterVow) { s.pending.push({ eventId: 'iter_votum', ctx: {} }); return; } // you pay when you land
  const cool = s.flags.iterAt !== undefined && s.stats.monthsPlayed - s.flags.iterAt < COOLDOWN;
  const home = homeward(s);
  if (home) { if (!cool) journey(s, 'home', home, s.player.command ? 'command' : 'staff'); return; }
  const due = s.flags.iterDue, prov = s.sflags.iterProv;
  if (due === undefined) return;
  clearDue(s); // one throw of the dice for each crossing
  if (cool || !prov || s.stats.monthsPlayed > due || s.player.inRome || outward(s) !== prov) return;
  journey(s, 'out', prov, s.player.staffPost ? 'staff' : 'post');
}

function journey(s: GameState, dir: Dir, prov: string, what: string): void {
  const season = seaSeason(s.month);
  const long = LONG.has(prov);
  const ctx: Ctx = { who: s.playerId, dir, prov, what, season, long: long ? 1 : 0, port: portOf(s, prov, dir) };
  if (!byRoad(s, prov)) {
    if (season === 'closed' ? chance(s, SCENE_CHANCE) : chance(s, stormOdds(season, long))) go(s, season === 'closed' ? 'iter_mare_clausum' : 'iter_tempestas', ctx);
    return;
  }
  if (!chance(s, SCENE_CHANCE)) return;
  const road: Road = ROAD_OF[prov] ?? 'flaminia';
  const id = pick(s, ['iter_caupona', 'iter_viator', ...(permitAge(s) ? ['iter_diploma'] : [])]);
  go(s, id, { ...ctx, road, town: pick(s, ROADS[road].towns), days: randInt(s, 3, 25) });
}
function go(s: GameState, eventId: string, ctx: Ctx): void {
  s.flags.iterAt = s.stats.monthsPlayed;
  s.pending.push({ eventId, ctx });
}

// ————— helpers for the scenes —————
const pct = (x: number) => `${Math.round(x * 100)}%`;
const den = (n: number) => n.toLocaleString('en-US');
const pctSigned = (d: number) => `${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%`;
const provName = (c: Ctx) => PROVINCES[String(c.prov)]?.name ?? 'the province';
const seasonOf = (c: Ctx): Season => (c.season === 'open' || c.season === 'closed' ? c.season : 'doubtful');
const governor = (s: GameState): Person | undefined => { const sp = s.player.staffPost; const g = sp ? s.people[sp.governorId] : undefined; return g?.alive ? g : undefined; };
const mine = (s: GameState, c: Ctx) => c.who === s.playerId && !player(s).exiled;
/** Still on the road: going out, he is still abroad in that post; coming home, he is home (or about to be, in December). */
const still = (s: GameState, c: Ctx) => mine(s, c) && (c.dir === 'out' ? !s.player.inRome && outward(s) === c.prov : s.player.inRome || homeward(s) === c.prov);
const shrine = (god: string) => (christ(god) ? 'the shrine of the martyrs' : 'Neptune\'s temple');
const offering = (god: string) => (christ(god) ? 'a lamp before the shrine of the martyrs' : 'a votive tablet on Neptune\'s wall');

function hangTablet(s: GameState, god: string, why: string): void {
  s.sflags.iterTablet = `${god}|${s.year}`;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${christ(god) ? 'lit a lamp at the shrine of the martyrs' : 'hung a votive tablet in the temple of Neptune'} ${why}.`);
}
function makeVow(s: GameState, sum: number, god: string): void {
  s.flags.iterVow = (s.flags.iterVow ?? 0) + sum; // an earlier unpaid vow is added, not forgotten
  s.sflags.iterVowGod = god;
  s.sflags.iterVowBy = s.playerId;
}
function clearVow(s: GameState): void { delete s.flags.iterVow; delete s.sflags.iterVowGod; delete s.sflags.iterVowBy; }
const owed = (s: GameState) => s.flags.iterVow ?? 0;
const vowGod = (s: GameState) => s.sflags.iterVowGod ?? 'Neptune';

// ————— what needs you at the other end —————
function needOf(s: GameState, c: Ctx): Need {
  if (c.dir === 'out') return s.player.staffPost ? 'staff' : 'post';
  if (s.player.trial) return 'trial';
  if (s.player.candidacy && s.player.candidacy.year === s.year) return 'canvass';
  return player(s).senator ? 'senate' : 'house';
}
function needText(s: GameState, c: Ctx): string {
  const rome = 'you are needed in Rome: ';
  switch (needOf(s, c)) {
    case 'trial': return rome + (s.player.trial?.playerRole === 'defendant' ? 'the charge against you is to be heard, and a defendant who is not there to court his jurors and coach his witnesses is half condemned' : 'you have a case in the courts, and the other side is busy while you are away');
    case 'canvass': return `${rome}you are standing for ${(OFFICES[s.player.candidacy?.office ?? '']?.name ?? 'office').toLowerCase()} this year, and every week away is a week of hands not shaken`;
    case 'senate': return `${rome}the new consuls hold their first sittings, and the House remembers who was in his seat`;
    case 'house': return `${rome}your clients have waited a year at a shut door, and some are looking for another`;
    case 'staff': { const g = governor(s); return `${g ? shortName(g) : 'your governor'} expects his ${s.player.staffPost?.role === 'tribune' ? 'military tribune' : s.player.staffPost?.role ?? 'officer'} in ${provName(c)}, and a governor learns in his first months whom he can trust`; }
    case 'post': return `Caesar's new ${POST_BY_ID[s.player.post?.id ?? '']?.name ?? 'officer'} is expected in ${provName(c)}, and the men there will judge you by when you come`;
  }
}
function needHint(s: GameState, c: Ctx, sign: 1 | -1): string {
  const n = needOf(s, c);
  const d = sign * EARLY[n];
  switch (n) {
    case 'trial': return `your chance at trial ${pctSigned(d)}`;
    case 'canvass': return `canvassing ${sgn(d)}`;
    case 'senate': return `influence ${sgn(d)}`;
    case 'house': return `clients ${sgn(d)}`;
    case 'staff': { const g = governor(s); return g ? `${shortName(g)}'s opinion ${sgn(d)}` : 'your governor is dead: nobody minds'; }
    case 'post': return `your merit in the post ${sgn(d)}`;
  }
}
function needApply(s: GameState, c: Ctx, sign: 1 | -1): string {
  const n = needOf(s, c);
  const d = sign * EARLY[n];
  switch (n) {
    case 'trial': { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${pctSigned(d)}`; }
    case 'canvass': s.player.candidacy!.effort += d; return `canvassing ${sgn(d)}`;
    case 'senate': return fx.influence(s, d);
    case 'house': return fx.clients(s, d);
    case 'staff': { const g = governor(s); if (!g) return ''; addOpinion(g, d, sign > 0 ? 'His officer crossed in winter to join him' : 'His officer waited for spring'); return `${shortName(g)}'s opinion ${sgn(d)}`; }
    case 'post': { const p = s.player.post!; p.merit = clamp(p.merit + d, 0, 100); return `your merit in the post ${sgn(d)}`; }
  }
}

// ————— the scenes —————
const EV: Record<string, EventDef> = {
  iter_mare_clausum: {
    id: 'iter_mare_clausum', image: '🌊', title: () => 'Mare Clausum',
    valid: still,
    text: (s, c) => {
      const isis = s.year >= 1 && s.year < 392 ? ', and none until the priests of Isis launch her ship in March' : '';
      if (c.dir === 'out') {
        const cic = c.port === 'Brundisium' && s.year > -51 ? ' (Cicero once sat here twelve days, waiting for his legate and a wind)' : '';
        const caes = c.port === 'Brundisium' && s.year > -48 ? ' Caesar crossed from here in January once, and caught Pompey\'s fleet asleep.' : '';
        return `You have come down to ${c.port} with your slaves and your baggage to cross to ${provName(c)}, and the sea is shut. No captain with sense sails between the Ides of November and the Ides of March${isis}. Men sit here for weeks waiting for a wind${cic}, and the inns are full of them. But ${needText(s, c)}. A Greek on the mole says he will take you across for a price, if you are not afraid of the winter.${caes}`;
      }
      const done = c.what === 'command' ? `Your successor has landed, and your year in ${provName(c)} is over.` : `Your service in ${provName(c)} is over.`;
      return `${done} At ${c.port} the harbour-master shakes his head before you have finished asking: the sea is shut from the Ides of November to the Ides of March, and no captain who means to grow old sails now${isis}. One will, for enough money: the master of a grain ship says the wind is fair today, and may not be tomorrow. And ${needText(s, c)}.`;
    },
    options: [
      { label: 'Wait for spring.', labelFn: (_s, c) => `Wait at ${c.port} for spring.`,
        hint: (s, c) => `Weeks at the harbour (stress +${WAIT_STRESS}); ${needHint(s, c, -1)}`,
        effect: (s, c) => fx.join(c.dir === 'home' ? 'You take rooms above the harbour and watch the sea for two months. You come home with the swallows' : 'You winter in an inn by the harbour, writing letters and watching the weather', fx.stress(s, WAIT_STRESS), needApply(s, c, -1)) },
      { label: 'Sail now.',
        hint: (s, c) => `Storm risk ${pct(stormOdds('closed', !!c.long))}: if it comes you face it at sea (throw ${den(cargoLoss(s))} denarii of baggage over the side; vow ${den(vowSum(s))} denarii to ${godOf(s)}, ${pct(prayOdds(s))} the wind drops; or trust the captain, ${pct(captainOdds('closed'))}); otherwise you reach ${c.dir === 'home' ? 'Rome' : provName(c)} early: ${needHint(s, c, 1)}`,
        effect: (s, c) => {
          if (chance(s, stormOdds('closed', !!c.long))) {
            s.pending.unshift({ eventId: 'iter_tempestas', ctx: { ...c, season: 'closed', late: 1 } });
            return 'The grain ship clears the mole with the wind behind her. On the second day it backs into the south-west, and begins to rise';
          }
          return fx.join(c.dir === 'home' ? 'The wind holds for four days. You are in Rome while the men who waited are still counting gulls in their harbour inns' : `The wind holds, and you land in ${provName(c)} a month before anyone expected you`, needApply(s, c, 1));
        } },
    ],
  },
  iter_tempestas: {
    id: 'iter_tempestas', image: '⛈', title: () => 'Tempestas',
    valid: still,
    text: (s, c) => {
      const god = godOf(s);
      const where = c.prov === 'sicilia' ? 'In the strait between Rhegium and Messana' : c.prov === 'britannia' ? 'Halfway across the Ocean strait' : `Two days out of ${c.port}`;
      const late = c.late ? ` You sailed against the season, and the season has come for you.${christ(god) ? ' Paul sailed this late once, and his ship broke up on Malta; every soul came ashore.' : ''}` : '';
      const prayers = christ(god) ? 'a deacon among the passengers is leading the rest in prayer to Christ' : 'the passengers are calling on Neptune and on Castor and Pollux';
      const t = tablet(s);
      const old = t && tabletHelps(s) ? ` Your thank-offering from the storm of ${yearLabel(t.year)} is still in ${shrine(t.god)}.` : '';
      return `${where} the sky in the south-west goes the colour of lead. By noon the wind is screaming in the rigging, the mainsail has split, and the ship is taking water faster than the crew can bail.${late} The captain bawls to lighten her; ${prayers}.${old}`;
    },
    options: [
      { label: 'Throw your baggage over the side.',
        hint: (s) => `−${den(cargoLoss(s))} denarii: your chests, your plate and your wine go to the fish; the ship rides higher and comes through`,
        effect: (s) => fx.join('Your chests go over one by one, the silver first. She rides higher, and lives', fx.money(s, -cargoLoss(s))) },
      { label: 'Pray, and vow an offering.', labelFn: (s) => `Pray to ${godOf(s)}, and vow an offering.`,
        hint: (s) => `You vow ${den(vowSum(s))} denarii, to pay when you land (or pietas −${VOW_BROKEN}); ${pct(prayOdds(s))} the wind drops${tabletHelps(s) ? ` (your thank-offering already in ${shrine(godOf(s))}: +${pct(TABLET_HELP)})` : ''}; otherwise a battering (health −${STORM_HURT})`,
        effect: (s) => {
          const god = godOf(s), p = prayOdds(s), sum = vowSum(s);
          makeVow(s, sum, god);
          const vowed = `You vow ${den(sum)} denarii to ${god}`;
          if (chance(s, p)) return fx.join(vowed, christ(god) ? 'Before dawn the wind falls away, and the crew say it was the prayers' : 'Before dawn the wind falls away. The captain pours a cup of wine into the sea');
          return fx.join(vowed, 'The storm blows two days more, and you are thrown against the timbers until you cannot stand', fx.health(s, -STORM_HURT));
        } },
      { label: 'Trust the captain.',
        hint: (s, c) => `${pct(captainOdds(seasonOf(c)))} he runs before the wind and brings her into a cove; otherwise she breaks up on the rocks: health −${WRECK_HURT}, −${den(cargoLoss(s))} denarii (all you had aboard), and you come ashore alive to leave ${offering(godOf(s))} (+${pct(TABLET_HELP)} to your prayers at sea hereafter)`,
        effect: (s, c) => {
          if (chance(s, captainOdds(seasonOf(c)))) return 'He runs before the wind under a rag of sail for a night and a day, and brings her into a cove on a coast nobody knows. Nobody is lost';
          const lost = cargoLoss(s), god = godOf(s);
          hangTablet(s, god, 'after a shipwreck');
          return fx.join('She strikes a reef in the dark and breaks her back. You come ashore at dawn on a plank, with half the crew and none of your baggage', fx.health(s, -WRECK_HURT), fx.money(s, -lost), christ(god) ? 'You light a lamp at the shrine of the martyrs, as the saved do' : 'You hang your sea-soaked clothes in Neptune\'s temple with a painted tablet, as the saved do');
        } },
    ],
  },
  iter_votum: {
    id: 'iter_votum', image: '🏛', title: () => 'Ex Voto',
    valid: (s) => owed(s) > 0,
    text: (s) => {
      const god = vowGod(s), by = s.sflags.iterVowBy, maker = by && by !== s.playerId ? s.people[by] : undefined;
      if (maker) return `${shortName(maker)} vowed ${den(owed(s))} denarii to ${god} in a storm at sea, and died before he paid it. A vow binds the heir as a debt does, and ${christ(god) ? 'the deacons of the church' : 'the priests of Neptune'} have found you.`;
      if (christ(god)) return `You came safe to land, as Paul did on Malta. In the storm you promised ${den(owed(s))} denarii in alms to the poor of the church, in the name of ${god}. Sailors talk, and the deacons already know.`;
      const shut = s.year >= 392 ? ' His temples are shut by the emperor\'s law; the old men who still keep his altar meet you in a back room by the harbour.' : '';
      return `You came safe to land, and Neptune has kept his side of the bargain. In the storm you vowed him ${den(owed(s))} denarii. By the door of his temple the painters of votive tablets are waiting for men like you: for a few denarii they will paint your ship, the wave and the god, to hang on the wall among a hundred others.${shut}`;
    },
    options: [
      { label: 'Pay the vow in full.',
        hint: (s) => `−${den(owed(s))} denarii; pietas +${VOW_PAID}; ${offering(vowGod(s))} (+${pct(TABLET_HELP)} to your prayers at sea hereafter)`,
        blocked: (s) => (s.player.money < owed(s) ? `You need ${den(owed(s))} denarii.` : null),
        effect: (s) => {
          const sum = owed(s), god = vowGod(s);
          hangTablet(s, god, 'in payment of a vow made at sea');
          clearVow(s);
          return fx.join(christ(god) ? 'The deacons count the silver out to the widows at the church door' : 'The silver is weighed out on the temple steps, and your tablet goes up on the wall with your name under the wave', fx.money(s, -sum), pietas(s, VOW_PAID));
        } },
      { label: 'Leave a painted tablet, and no more.', labelFn: (s) => (christ(vowGod(s)) ? 'Light a lamp at the shrine, and no more.' : 'Leave a painted tablet, and no more.'),
        hint: (s) => `−${PAINTED} denarii; pietas −${PAINTED_PIETAS}: the vow was for more; ${offering(vowGod(s))} all the same (+${pct(TABLET_HELP)} to your prayers at sea hereafter)`,
        blocked: (s) => (s.player.money < PAINTED ? `You need ${PAINTED} denarii.` : null),
        effect: (s) => {
          const god = vowGod(s);
          hangTablet(s, god, 'after a storm at sea');
          clearVow(s);
          return fx.join(christ(god) ? 'A small clay lamp, and a prayer said quickly' : 'A cheap painter does your storm in an afternoon: a blue wave, a tiny ship, and Neptune much larger than either', fx.money(s, -PAINTED), pietas(s, -PAINTED_PIETAS));
        } },
      { label: 'Forget the vow: the storm would have blown itself out.',
        hint: () => `Keep the silver; pietas −${VOW_BROKEN}`,
        effect: (s) => { const god = vowGod(s); clearVow(s); return fx.join(christ(god) ? 'You tell the deacons you will see to it, and do not' : 'You walk past the temple, and the painters stop calling to you', pietas(s, -VOW_BROKEN)); } },
    ],
  },
  iter_caupona: {
    id: 'iter_caupona', image: '🛏', title: (_s, c) => `The Inn at ${c.town}`,
    valid: still,
    text: (s, c) => `Night catches you at ${c.town} on ${roadOf(c).name}. The stage-house is a caupona of the kind every traveller knows: one smoky room, a landlord who waters his wine and charges you for the water, mules stamping in the yard, and beds that move by themselves.${s.year > -37 ? ' Horace lay awake in one like it at Forum Appii, for the gnats, the frogs and the bargemen singing.' : ''} Your slaves look at the beds, and then at you. The next station is fifteen miles on, in the dark.`,
    options: [
      { label: 'Take the landlord\'s best bed.',
        hint: (s) => `−${INN} denarii; the fleas: stress +${FLEAS}; ${pct(THEFT)} a thief goes through your baggage in the night (−${den(stolenSum(s))} denarii)`,
        effect: (s) => {
          const lost = stolenSum(s);
          const paid = fx.money(s, -INN), bitten = fx.stress(s, FLEAS);
          if (chance(s, THEFT)) return fx.join('You scratch all night. In the morning a purse is gone from your baggage, and the landlord swears by every god he saw nothing (the praetor\'s edict makes him answer for it, if you could wait a year in his town for the case)', paid, bitten, fx.money(s, -lost));
          return fx.join('You scratch all night, and leave at dawn with everything you came with', paid, bitten);
        } },
      { label: 'Sleep in your carriage in the yard, with a slave on watch.',
        hint: () => `Stress +${CARRIAGE.stress}, health −${CARRIAGE.health}: a cold and cramped night; nothing is stolen`,
        effect: (s) => fx.join('The mules shift and blow all night, and the frost finds you through two cloaks', fx.stress(s, CARRIAGE.stress), fx.health(s, -CARRIAGE.health)) },
      { label: 'Ride on to the next station in the dark.',
        hint: (s) => `${pct(banditOdds(s))} brigands on the road (−${den(robbedSum(s))} denarii, health −${ROBBED_HURT}: men vanish on these roads); otherwise stress +${NIGHT_STRESS}`,
        effect: (s) => {
          const lost = robbedSum(s);
          if (chance(s, banditOdds(s))) return fx.join('Torches across the road at the bottom of a wooded hill. Your escort fights, and runs; you are left in the road with a cut head and an empty strongbox', fx.money(s, -lost), fx.health(s, -ROBBED_HURT));
          return fx.join('Fifteen miles of black road and every shadow a man. You reach the next station at first light', fx.stress(s, NIGHT_STRESS));
        } },
      { label: 'Turn off the road to your guest-friend.', labelFn: (s) => `Turn off the road to your guest-friend ${s.sflags.hospes ?? ''} at ${s.sflags.hospesAt ?? 'his town'}.`,
        hidden: (s) => !hostInItaly(s), blocked: (s) => (hostInItaly(s) ? null : 'You have no guest-friend near this road.'),
        hint: () => `Guest-friendship +1 (at most 5); stress −${HOST_CALM}`,
        effect: (s) => fx.join(`${s.sflags.hospes ?? 'Your guest-friend'} meets you at his door with torches, matches your half of the token to his, and gives you his own room`, bond(s, 1), fx.stress(s, -HOST_CALM)) },
    ],
  },
  iter_viator: {
    id: 'iter_viator', image: '🗡', title: () => 'A Man in the Ditch',
    valid: still,
    text: (s, c) => `A mile past ${c.town} your outriders find a man sitting in the ditch in his tunic, his face bloody. Brigands came out of the trees an hour ago, he says, and took his mules, his cloak, his purse and his slave; he does not know where they went. Your escort looks at the woods, and then at you. ${s.year >= 105 ? 'Men vanish on these roads: the knight Robustus rode out toward Ocriculum with his slaves, and was never seen again.' : 'Men vanish on these roads, slaves and all, and are never found.'}`,
    options: [
      { label: 'Help him: a cloak, a mule, and money for the road.',
        hint: (s) => `−${HELP} denarii; ${pct(SOMEONE)} he is a man of standing in his town (clients +${SOMEONE_GAIN.clients}, dignitas +${SOMEONE_GAIN.dignitas}), otherwise a poor man's blessing (clients +1)${isChristian(s) ? `; pietas +${SAMARITAN}: you did as the Samaritan did` : ''}`,
        effect: (s, c) => {
          const paid = fx.money(s, -HELP), kind = isChristian(s) ? pietas(s, SAMARITAN) : '';
          if (chance(s, SOMEONE)) return fx.join(`He turns out to be a decurion of ${c.town}, on his way home from a lawsuit. His town council votes you its thanks, and he calls at your door every morning you are in Rome`, paid, fx.clients(s, SOMEONE_GAIN.clients), fx.dignitas(s, SOMEONE_GAIN.dignitas), kind);
          return fx.join('He is a freedman with nothing left but your mule and his life. He kisses your hand, and calls himself your client', paid, fx.clients(s, 1), kind);
        } },
      { label: 'Send your escort into the woods after them.',
        hint: (s) => `Martial check ${pct(huntOdds(s))}: the brigands are taken and his goods recovered (dignitas +${HUNT_GAIN.dignitas}, clients +${HUNT_GAIN.clients}); otherwise an arrow from the trees (health −${HUNT_HURT})`,
        effect: (s) => (chance(s, huntOdds(s))
          ? fx.join('You find their fire in a gully by dark and take four of them. The town crucifies them at the crossroads, and the man gets his mules back', fx.dignitas(s, HUNT_GAIN.dignitas), fx.clients(s, HUNT_GAIN.clients))
          : fx.join('The woods are thick and the brigands know them. An arrow out of nowhere opens your arm, and you come back with nothing', fx.health(s, -HUNT_HURT))) },
      { label: 'Ride on.',
        hint: (s) => (isChristian(s) ? `Pietas −${PASSED_BY}: the priest and the Levite passed by on the other side` : 'Nothing spent and nothing gained: he is not your affair'),
        effect: (s) => fx.join('You leave him to the next traveller', isChristian(s) ? pietas(s, -PASSED_BY) : '') },
    ],
  },
  iter_diploma: {
    id: 'iter_diploma', image: '📜', title: () => 'An Expired Warrant',
    valid: (s, c) => still(s, c) && permitAge(s),
    text: (s, c) => `At the post-station at ${c.town} the station-master, a freedman of Caesar's household, turns your diploma over in his hands. It is your warrant for the state post: fresh mules and a carriage at every station and a bed at every mansio, all at the cost of the towns along the road. It is also dated, and the date passed ${c.days} days ago.${s.year >= 111 ? ' Trajan has written to his governors that a diploma whose day has passed must not be used at all.' : ''} The station-master says nothing, and writes something on his tablet.`,
    options: [
      { label: 'Hire mules and a carriage at your own cost.',
        hint: () => `−${MULES} denarii`,
        blocked: (s) => (s.player.money < MULES ? `You need ${MULES} denarii.` : null),
        effect: (s) => fx.join('You hire from a muleteer by the station, who knows exactly what you are and charges for it', fx.money(s, -MULES)) },
      { label: 'Use it anyway: who checks an officer\'s warrant?',
        hint: (s) => { const pr = reigningPrinceps(s); return `${pct(INFORMER)} an informer writes to the palace (dignitas −${INFORMED.dignitas}${pr ? `, ${shortName(pr)}'s opinion −${INFORMED.opinion}` : ''}); otherwise the towns pay`; },
        effect: (s) => {
          if (!chance(s, INFORMER)) return 'The station-master shrugs and brings the mules';
          const pr = reigningPrinceps(s);
          if (pr) addOpinion(pr, -INFORMED.opinion, 'He rode the state post on an expired warrant');
          return fx.join('A month later a friend at court writes that your name has been read out in the palace, with the date on your diploma', fx.dignitas(s, -INFORMED.dignitas), pr ? `${shortName(pr)}'s opinion −${INFORMED.opinion}` : '');
        } },
      { label: 'Write to Caesar for leave, and wait for his answer.',
        hint: (s) => { const pr = reigningPrinceps(s); return `Weeks at the station (stress +${LETTER.stress}); ${pr ? shortName(pr) : 'Caesar'} likes a scrupulous man (opinion +${LETTER.opinion})`; },
        blocked: (s) => (reigningPrinceps(s) ? null : 'There is no Caesar on the throne to write to.'),
        effect: (s) => {
          const pr = reigningPrinceps(s)!;
          addOpinion(pr, LETTER.opinion, 'He asked leave before using an expired warrant');
          return fx.join(`Three weeks later the answer comes in ${shortName(pr)}'s own hand: you may use it this once, and he thanks you for asking`, fx.stress(s, LETTER.stress), `${shortName(pr)}'s opinion +${LETTER.opinion}`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
