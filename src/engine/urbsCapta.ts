// Urbs capta: the town that falls to you. A town that gave itself up before the ram touched its wall was spared by
// custom; one taken by storm belonged to the soldiers (Caesar, Gallic War 2.32). Everything in it, its people included,
// was the general's to dispose of. The Atuatuci surrendered to Caesar in 57 BC, threw their arms from the wall but hid a
// third of them, and fell on his lines in the night; next day he broke in and sold the whole town, and the dealers
// reported fifty-three thousand head (Gallic War 2.29-33). Captives were sold "under the crown", wreathed like victims
// for the altar (Aulus Gellius 6.4); in Lucullus' camp a man went for four drachmas (Plutarch, Lucullus 14). Fabius sold
// thirty thousand Tarentines in 209 BC but left the town its colossal gods: "let us leave the Tarentines their angry
// gods" (Livy 27.16). Marcellus wept on the walls of Syracuse before he let his men in, and ordered that Archimedes be
// taken alive; a soldier found him at his figures in the dust and killed him (Plutarch, Marcellus 19). The statues of
// Syracuse went to the temple of Honour and Valour, and Rome learned to stare at Greek art (Livy 25.40; Marcellus 21),
// which old Cato feared would capture Rome rather than Rome them (Livy 34.4). Scipio Aemilianus wept over burning
// Carthage and said a line of Homer, thinking of Rome (Polybius 38.21-22); Mummius shipped the statues of Corinth to
// Italy and told the shipmasters that if they lost any they must replace them with new ones (Velleius 1.13.4). Caesar
// made clemency a policy: "let this be the new way of conquering" (Cicero, ad Atticum 9.7C).
//
// What comes back: a spared town took its conqueror's house as patrons for generations, as Sicily took the Marcelli
// (Cicero, Verrines 2.2.122; engine/patronCity.ts). Servius Galba sold the Lusitanians who had surrendered to him and was
// brought to trial for it in 149 BC; Cato spoke against him, and Galba wept and held up his little sons, and the people
// let him go (Cicero, Brutus 89-90; Livy, Periochae 49). The Locrians came to Rome in 204 BC to accuse the legate who had
// plundered their temple of Proserpina (Livy 29.16-22). Cicero, quaestor in Sicily in 75 BC, found Archimedes' tomb lost
// in brambles outside the gate of Syracuse, knew it by the sphere and cylinder, and had it cleared (Tusculans 5.64-66).
//
// After a battle you win in command, a town of the beaten people opens its gates (scene 1); after a sack, or a stronghold
// you take by siege (provinces.ts town_falls), you decide what becomes of its gods (scene 2); five to twenty years later
// the town, or its sons, or its priest's curse, come to find you in Rome (scene 3).
import type { GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addYears, fmtMoney, player, sgn, shortName, stat, yearLabel, yearsBetween } from './util';
import { absMonth } from './courts';
import { reigningPrinceps } from './court';
import { pietas } from './religion';
import { provState } from './provstate';
import { PROVINCES } from '../data/world';
import { HIST_BY_ID } from '../data/histwars';
import { enemyKind, type EnemyKind } from '../data/warfare';
import { ancestorsMasked } from './station';

type Ctx = Record<string, string | number>;

/** months after a victory during which a town of the beaten people can still open its gates to you */
export const WINDOW = 3;
/** monthly chance, while a victory is fresh, that a town gives itself up */
export const CAPTA_CHANCE = 0.4;
/** chance that the spoils of a stronghold you took by siege come to you to dispose of */
export const SPOLIA_CHANCE = 0.6;
/** months between one fallen town and the next */
export const COOLDOWN = 18;
/** denarii a head at the camp gate: a glut price (Plutarch, Lucullus 14: four drachmas) */
export const PRICE = 4;

export const SACK_LOYALTY = 10;
/** a temple burns in the sack, with its suppliants */
export const SACK_PIETAS = -4;
export const HEARD_DIGNITAS = -6;
export const HEARD_PRINCEPS = -8;
/** the chance that the priest of a sacked town curses you, and the curse finds you years later */
export const CURSE_ODDS = 0.3;

export const SPARE_DIGNITAS = 6;
export const SPARE_LOYALTY = -6;
export const SPARE_WAR = 8;

export const SELL_LOYALTY = 4;
/** extortion (repetundae) risk: a stain an enemy can bring to court (rivals.ts, npc.ts) */
export const SELL_STAIN = 20;

export const WEEP_LOYALTY = 4;
export const WEEP_DIGNITAS = 3;
export const SAGE_DIGNITAS = 4;
export const SAGE_STRESS = 5;

export const SPOLIA_PIETAS = 4;
export const SPOLIA_DIGNITAS = 5;
export const SPOLIA_POPULARITY = 2;
export const VILLA_DIGNITAS = 2;
/** the plate of a town's temples, melted down: this many months of the province's plunder */
export const PLATE = 1.5;
export const RETURN_PIETAS = 3;
export const RETURN_DIGNITAS = 2;
export const RETURN_LOYALTY = -3;

/** years after the deed before the town, or its sons, or its gods, come to find you */
export const MEMOR_MIN = 5;
export const MEMOR_MAX = 20;
export const MEMOR_CHANCE = 0.1;
/** years past due after which the men who remembered are dead */
export const MEMOR_EXPIRE = 10;

export const PATRON_CLIENTS = 8;
export const PATRON_DIGNITAS = 4;
export const DECLINE_DIGNITAS = 2;

export const ACQUIT_DIGNITAS = 3;
export const CONVICT_DIGNITAS = -10;
export const GALBA_DIGNITAS = -3;
export const RANSOM_PIETAS = 3;
export const RANSOM_DIGNITAS = 4;
export const RANSOM_CLIENTS = 3;

export const REBUILD = 15_000;
export const REBUILD_PIETAS = 5;
export const REBUILD_CALM = -5;
export const EXPIATE = 3_000;
export const EXPIATE_PIETAS = 2;
export const LIFT_ODDS = 0.6;
export const CURSE_STRESS = 6;
export const CURSE_HEALTH = -6;
/** a curse scoffed at bites anyway */
export const CURSE_BITE = 0.4;
export const BITE_HEALTH = -10;
export const BITE_STRESS = 4;

export const TOMB_COST = 2_000;
export const TOMB_DIGNITAS = 3;
export const TOMB_PIETAS = 2;

export const GIVE_DIGNITAS = 2;
export const GIVE_PIETAS = 2;
export const ANSWER_DIGNITAS = 1;
export const MARK_DIGNITAS = -5;
export const SOLD_DIGNITAS = -2;

/** Peoples with no town to give up: a city mob, raiders, pirates, slaves in arms, wanderers and nomads. */
export const TOWNLESS = /rioters|pirates|sea-raiders|brigands|slave|raiders|sheikhs|bagaudae|bucoli|cimbri|goth|sarmatian|iazyg|roxolan|alan|gaetul|blemm/i;
export const hasTowns = (war: War) => !TOWNLESS.test(war.name);

/** Word reaches Rome that you sacked a town that had surrendered: the fewer tongues in your camp, the less it does. */
export const heardOdds = (s: GameState) => clamp(0.5 - stat(player(s), 'intrigue') * 0.025, 0.2, 0.5);
/** Your orders to take its wise man alive hold in the sack: the discipline of your army. */
export const sageOdds = (s: GameState) => fx.checkChance(s, 'martial', 8);
export const defendOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
/** Galba's way: tears and children before the court. The crowd's love decides it. */
export const pathosOdds = (s: GameState) => clamp(0.35 + s.player.popularity / 200, 0.35, 0.85);
export const answerOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);

const wealthOf = (c: Ctx) => PROVINCES[String(c.prov)]?.wealth ?? 5_000;
const sevOf = (c: Ctx) => clamp(Number(c.sev) || 1, 1, 3);
const captives = (c: Ctx) => Number(c.n) || 5_000;
/** Your share of the sack: the soldiers keep what they carry off. */
export const sackShare = (c: Ctx) => Math.round(wealthOf(c) * (1 + sevOf(c)));
export const weepShare = (c: Ctx) => Math.round(sackShare(c) / 2);
export const saleSum = (c: Ctx) => captives(c) * PRICE;
export const plateValue = (c: Ctx) => Math.round(wealthOf(c) * PLATE);
/** Convicted: half the price of the captives, to the survivors. */
export const fineFor = (amount: number) => Math.round((Number(amount) || 0) / 2);
/** Buy back those the dealers can still find. */
export const ransomFor = (amount: number) => Math.round((Number(amount) || 0) / 4);

const pct = (p: number) => `${Math.round(p * 100)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');
const town = (c: Ctx) => String(c.town || 'the town');
/** a barbarian hill-fort yields torques and cauldrons, not Greek marbles */
const rough = (c: Ctx) => /hill-fort|fortified village|mountain|stronghold|fortress/.test(town(c));
/** A town of the Jews keeps no images of its god: there is nothing there to crate (R701b). */
export const godless = (name: string): boolean => /\bJew|Jerusalem|Judaea/.test(name);
const provName = (c: Ctx) => PROVINCES[String(c.prov)]?.name ?? 'the province';
const list = (...xs: string[]) => xs.filter(Boolean).join(', ');
const kids = (s: GameState) => player(s).childrenIds.filter((id) => s.people[id]?.alive).length;
const atuatuci = (c: Ctx) => /Atuatuci/.test(town(c));
const GREEK = /Tarentum|Locri|Arpi|Greek|Seleucia/;
const GAULS = /Gall|Arverni|Allobrog|Atuatuci|Brigant|Silures|Iceni|Caledon|Picts/;
const geometer = (c: Ctx) => GREEK.test(town(c)) || /Pontic|Mithridates|Macedonian|Seleuc|Pergam|Aristonic/.test(String(c.enemy ?? ''));
const sageOf = (c: Ctx) => (geometer(c) ? 'old geometer' : GAULS.test(`${town(c)} ${String(c.enemy ?? '')}`) ? 'old druid' : 'old priest');
const chronicle = (s: GameState, line: string) => { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${line}.`); };

function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  cmd.loyalty = clamp(cmd.loyalty + d, 0, 100);
  return `legions' loyalty ${sgn(d)}`;
}
const loyHint = (s: GameState, d: number) => (s.player.command ? `legions' loyalty ${sgn(d)}` : '');
const liveWar = (s: GameState, c: Ctx) => { const w = s.world.wars.find((x) => x.id === String(c.war)); return w && s.player.command?.war === w.id ? w : undefined; };
function warBy(s: GameState, c: Ctx, d: number): string {
  const w = liveWar(s, c);
  if (!w) return '';
  w.progress += d;
  return `the war ${sgn(d)}`;
}
const heardBy = (s: GameState) => (reigningPrinceps(s) ? 'the Princeps' : 'the Senate');
const heardCost = (s: GameState) => (reigningPrinceps(s) ? `his opinion ${sgn(HEARD_PRINCEPS)}` : `dignitas ${sgn(HEARD_DIGNITAS)}`);
function heard(s: GameState): string {
  const pr = reigningPrinceps(s);
  if (pr) { addOpinion(pr, HEARD_PRINCEPS, 'sacked a town that had surrendered'); return `A tribune's letter reaches the Palatine: you sacked a town that had surrendered (the Princeps' opinion ${sgn(HEARD_PRINCEPS)})`; }
  return fx.join('A tribune\'s letter is read in the Senate: you sacked a town that had surrendered', fx.dignitas(s, HEARD_DIGNITAS));
}

// ——— the town of the beaten people ———
const CHAPTER_TOWNS: Record<string, { town: string; n?: number }> = {
  gaul_sambre: { town: 'the stronghold of the Atuatuci', n: 53_000 }, // Gallic War 2.29-33
  jugurtha_muthul: { town: 'Capsa' }, // Sallust, Jugurtha 89-91
  dacia_tapae: { town: 'a Dacian fortress in the mountains' },
  parthia2_ctesiphon: { town: 'Seleucia on the Tigris' }, // Cassius Dio 68.30
};
/** In the war with Hannibal the towns that opened their gates were Italians who had gone over to him. */
const HIST_TOWNS: Record<string, (y: number) => { town: string; n?: number }> = {
  hannibal: (y) => (y <= -217 ? { town: 'a town of the Boii that went over to Hannibal' } : y <= -213 ? { town: 'Arpi' } : y <= -211 ? { town: 'Capua' } : y <= -208 ? { town: 'Tarentum', n: 30_000 } : { town: 'Locri' }),
  jugurtha: () => ({ town: 'Vaga' }),
  mithridates: () => ({ town: 'a Greek city that went over to Mithridates' }),
};
const PREFIX: Record<EnemyKind, string> = { host: 'a hill-fort', phalanx: 'a walled city', horse: 'a walled town', raiders: 'a mountain stronghold' };
/** peoples whose towns were not what their way of war would suggest */
const PLACES: [RegExp, string][] = [
  [/Persian|Palmyren|Parthian/, 'a walled city'],
  [/Italian/, 'a walled town'],
  [/Dacia/, 'a mountain fortress'],
  [/German|Frank|Alamanni|Iuthungi|Marcomanni|Quadi|Vandal/, 'a fortified village'],
];

/** "the Vaccaei", "King Decebalus of Dacia", and "the Pontic armies" for a bare "Pontic armies". */
export const theFoe = (name: string) => (/^the /i.test(name) || /^(King |[A-Z][a-z]+( [A-Z][a-z]+)? (of|and) |[A-Z][a-z]+’)/.test(name) ? name : `the ${name}`);

/** The town that gives itself up after a victory over this war's enemy (and how many people are in it, if known). */
export function townFor(s: GameState, war: War, key?: string): { town: string; n?: number } {
  if (key && CHAPTER_TOWNS[key]) return CHAPTER_TOWNS[key];
  const h = war.hist ? HIST_TOWNS[war.hist] : undefined;
  if (h) return h(s.year);
  const pre = PLACES.find(([re]) => re.test(war.name))?.[1] ?? PREFIX[enemyKind(war.name)];
  const foe = theFoe(war.name);
  return { town: /^the /.test(foe) && !/(armies|rebels)$/.test(foe) ? `${pre} of ${foe}` : `${pre} held by ${foe}` };
}

export interface Victory { at: number; war: War; how: 'battle' | 'chapter'; key?: string }

/** A victory you won in command within the last few months over a people with towns, not yet answered (read-only). */
export function recentVictory(s: GameState): Victory | undefined {
  const cmd = s.player.command;
  if (!cmd) return undefined;
  const now = absMonth(s);
  const seen = s.flags.urbsSeen ?? -Infinity;
  // a battle won in the field (military.ts fightBattle), from the record
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    const at = e.year * 12 + e.month;
    if (now - at > WINDOW) break;
    if (at <= seen || e.kind !== 'good') continue;
    const m = /^Victory (?:over|in the war against) (.+)! \(/.exec(e.text);
    if (!m) continue;
    const war = s.world.wars.find((w) => w.name === m[1] && w.province === cmd.province);
    if (war && hasTowns(war)) return { at, war, how: 'battle' };
  }
  // a turning point of a great war that you won yourself, after which a town fell (histwars.ts applyChapter)
  const war = s.world.wars.find((w) => w.id === cmd.war && w.province === cmd.province);
  const at = war?.chapterAt;
  if (!war?.hist || at === undefined || at <= seen || now - at > WINDOW) return undefined;
  const ch = HIST_BY_ID[war.hist]?.chapters[(war.chapter ?? 0) - 1];
  const key = ch ? `${war.hist}_${ch.id}` : '';
  if (!ch || !CHAPTER_TOWNS[key] || s.sflags[`hwc_${key}`] !== 'won' || s.sflags.urbsCh === key) return undefined;
  return { at, war, how: 'chapter', key };
}

/** A stronghold you took by siege since the last look at the house chronicle (provinces.ts endSiege). */
const TOOK = / took (the (?:hill-fort|walled town|stronghold|citadel) of [^.]+)\.$/;
function fallenStronghold(s: GameState): string | undefined {
  const hh = s.player.houseHistory;
  let from = s.flags.urbsHH;
  if (from === undefined || from > hh.length) from = hh.length; // older sieges are history
  s.flags.urbsHH = hh.length;
  if (!s.player.command) return undefined;
  const fresh = [yearLabel(s.year), yearLabel(addYears(s.year, -1))].map((y) => `${y}:`);
  for (let i = hh.length - 1; i >= from; i--) {
    const m = TOOK.exec(hh[i]);
    if (m && fresh.some((y) => hh[i].startsWith(y))) return m[1];
  }
  return undefined;
}

// ——— what is remembered: kind|town|province|due year|sum|year of the deed, in s.sflags.urbsMem ———
export type MemKind = 'spared' | 'gods' | 'sold' | 'curse' | 'tomb' | 'villa';
export interface Memory { kind: MemKind; town: string; prov: string; due: number; amount: number; year: number }
export function memories(s: GameState): Memory[] {
  return (s.sflags.urbsMem ?? '').split(';').filter(Boolean).map((e) => {
    const [kind, t, prov, due, amount, year] = e.split('|');
    return { kind: kind as MemKind, town: t, prov, due: Number(due), amount: Number(amount) || 0, year: Number(year) };
  });
}
function saveMemories(s: GameState, ms: Memory[]): void {
  if (!ms.length) { delete s.sflags.urbsMem; return; }
  s.sflags.urbsMem = ms.slice(-6).map((m) => [m.kind, m.town, m.prov, m.due, m.amount, m.year].join('|')).join(';');
}
function remember(s: GameState, kind: MemKind, c: Ctx, amount = 0): void {
  saveMemories(s, [...memories(s), { kind, town: town(c).replace(/[|;]/g, ''), prov: String(c.prov ?? ''), due: addYears(s.year, randInt(s, MEMOR_MIN, MEMOR_MAX)), amount, year: s.year }]);
}
const MEMOR_EVENT: Record<MemKind, string> = { spared: 'urbs_memor', gods: 'urbs_memor', sold: 'urbs_accusers', curse: 'urbs_curse', tomb: 'urbs_tomb', villa: 'urbs_bronzes' };
/** a curse and a letter find you anywhere; embassies, prosecutors and censors find you in Rome */
const FINDS_YOU_ABROAD: MemKind[] = ['curse', 'tomb'];

export function urbsCaptaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  // what you did comes back
  const all = memories(s);
  const kept = all.filter((m) => yearsBetween(m.due, s.year) <= MEMOR_EXPIRE);
  if (kept.length !== all.length) saveMemories(s, kept);
  const i = kept.findIndex((m) => yearsBetween(m.due, s.year) >= 0 && (FINDS_YOU_ABROAD.includes(m.kind) || s.player.inRome));
  if (i >= 0 && chance(s, MEMOR_CHANCE)) {
    const m = kept[i];
    kept.splice(i, 1);
    saveMemories(s, kept);
    s.pending.push({ eventId: MEMOR_EVENT[m.kind], ctx: { kind: m.kind, town: m.town, prov: m.prov, amount: m.amount, ago: Math.max(1, yearsBetween(m.year, s.year)) } });
    return;
  }
  const fell = fallenStronghold(s);
  const cmd = s.player.command;
  if (!cmd) return;
  if (s.flags.urbsAt !== undefined && s.stats.monthsPlayed - s.flags.urbsAt < COOLDOWN) return;
  if (fell && chance(s, SPOLIA_CHANCE)) {
    s.flags.urbsAt = s.stats.monthsPlayed;
    if (!godless(fell)) s.pending.push({ eventId: 'urbs_spolia', ctx: { town: fell, prov: cmd.province, how: 'siege' } });
    return;
  }
  if (s.vita) return; // on the map the towns are places, and are taken there: none opens its gates that is not on it (R825)
  const v = recentVictory(s);
  if (!v || !chance(s, CAPTA_CHANCE)) return;
  s.flags.urbsAt = s.stats.monthsPlayed;
  s.flags.urbsSeen = v.at;
  if (v.key) s.sflags.urbsCh = v.key;
  const t = townFor(s, v.war, v.key);
  const n = t.n ?? Math.max(1, v.war.severity) * randInt(s, 4, 12) * 1000;
  s.pending.push({ eventId: 'urbs_capta', ctx: { town: t.town, enemy: v.war.name, prov: cmd.province, war: v.war.id, sev: v.war.severity, n, hist: v.war.hist ?? '', key: v.key ?? '' } });
}

// ——— the history a man in this year could remember ———
function weptPrecedent(s: GameState): string {
  if (s.year >= -146) return 'When Scipio Aemilianus watched Carthage burn he wept, and turned to Polybius beside him and said a line of Homer: "A day will come when sacred Troy shall perish." He was thinking of Rome.';
  if (s.year >= -212 && s.year <= -210) return 'This year in Sicily, men say, Marcellus wept on the walls of Syracuse before he let his men into it, and gave orders that Archimedes be brought to him alive.';
  if (s.year > -212) return 'When Marcellus took Syracuse he wept on its walls before he let his men in, and gave orders that Archimedes be brought to him alive. A soldier found the old man drawing figures in the dust and killed him.';
  return '';
}
const weepLabel = (s: GameState) => `Weep for it${s.year >= -146 ? ', as Scipio wept for Carthage' : s.year >= -212 ? ', as Marcellus wept for Syracuse' : ''}, and spare its temples and its wise men; the soldiers may have the houses.`;
function spoliaPrecedent(s: GameState): string {
  if (s.year >= 330) return 'Constantine stripped the gods of the Greek cities to stand in the squares of his new capital.';
  if (s.year >= -146) return 'Mummius sent the statues and pictures of Corinth to Italy, and told the shipmasters that if they lost any they would have to replace them with new ones. He kept nothing for his own house.';
  if (s.year >= -211) return 'Marcellus brought the statues of Syracuse to Rome for the temple of Honour and Valour, and Romans learned to stand and stare at Greek bronzes. Old men say it was the beginning of the end.';
  return '';
}
const dedicateLabel = (s: GameState) => (s.year >= 330 ? 'Send them to adorn the squares of Constantinople.' : 'Dedicate them in a temple in Rome, in the name of the Roman people.');
/** under the emperors (era follows stability, so an AD year in crisis still counts: R530) */
const imperial = (s: GameState) => s.era === 'principate' || (s.year > -27 && s.era !== 'republic');
const court = (s: GameState) => (imperial(s) ? 'before the Senate' : s.year < -149 ? 'before the people, on a tribune\'s motion' : 'before the extortion court');
/** "six years", or the figure past twelve; Years() begins a sentence. */
const years = (c: Ctx) => { const n = Number(c.ago); return `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] ?? n} year${n === 1 ? '' : 's'}`; };
const Years = (c: Ctx) => { const w = years(c); return w[0].toUpperCase() + w.slice(1); };

function convict(s: GameState, c: Ctx, line: string): string {
  chronicle(s, `was condemned for selling the people of ${town(c)}`);
  return fx.join(line, fx.money(s, -fineFor(Number(c.amount))), fx.dignitas(s, CONVICT_DIGNITAS));
}
const convictHint = (c: Ctx) => `convicted: −${fmtMoney(fineFor(Number(c.amount)))} denarii (half the price of the captives, to the survivors) and dignitas ${sgn(CONVICT_DIGNITAS)}`;
const canPatron = (s: GameState, c: Ctx) => !s.sflags.patronOf && !!PROVINCES[String(c.prov)] && String(c.prov) !== 'italia';

const EV: Record<string, EventDef> = {
  urbs_capta: {
    id: 'urbs_capta', image: '🏛', title: (_s, c) => (/^[A-Z]/.test(town(c)) ? `${town(c)} Surrenders` : 'The Gates Open'),
    valid: (s) => !!s.player.command,
    text: (s, c) => {
      const intro = atuatuci(c)
        ? 'The Atuatuci gave themselves up to you and threw their arms down from the wall, a heap almost as high as the battlements. They had hidden a third of them. In the fourth watch of the night they fell on your lines with everything they had, and four thousand of them died at your rampart. This morning your men broke in the gates, and no one inside resisted.'
        : `Two days after your victory, ${town(c)} opens its gates. Its elders come out bareheaded with olive branches and give themselves into the faith of the Roman people: deditio, the surrender of everything, their walls, their fields, their gods and their bodies, for you to do with as you please.`;
      return `${intro}\n\nBy the custom of war a town that gives itself up before the ram touches its wall is spared, and a town taken by storm belongs to the soldiers, and your soldiers think they have earned it. The slave-dealers who follow every army have already been round the walls and put the people at ${fmt(captives(c))} head, at ${PRICE} denarii a head, cash. The elders wait at your tribunal.${weptPrecedent(s) ? `\n\n${weptPrecedent(s)}` : ''}`;
    },
    options: [
      { label: 'Give the town to the soldiers.',
        hint: (s, c) => `${list(`+${fmtMoney(sackShare(c))} denarii (your share)`, loyHint(s, SACK_LOYALTY), `pietas ${sgn(SACK_PIETAS)} (a temple burns with its suppliants)`)}; ${pct(heardOdds(s))} word reaches ${heardBy(s)} that you sacked a town that had surrendered: ${heardCost(s)}; ${pct(CURSE_ODDS)} its priest curses you before the altar. Then you decide what becomes of its statues and plate`,
        effect: (s, c) => {
          const parts = [`The trumpets sound at noon and the soldiers go in. By night ${town(c)} is burning, and in the temple of its chief god the suppliants burn with it.`, fx.money(s, sackShare(c)), loyalty(s, SACK_LOYALTY), pietas(s, SACK_PIETAS)];
          if (chance(s, heardOdds(s))) parts.push(heard(s));
          if (chance(s, CURSE_ODDS)) { remember(s, 'curse', c); parts.push('On the steps of the burning temple its priest calls down his gods and yours on you and your house.'); }
          chronicle(s, `gave ${town(c)} to his soldiers to sack`);
          if (!godless(town(c))) s.pending.unshift({ eventId: 'urbs_spolia', ctx: { town: town(c), prov: String(c.prov ?? ''), how: 'sack' } });
          return fx.join(...parts);
        } },
      { label: 'Spare it, and take the sons of its leading men as hostages.',
        hint: (s, c) => `${list(`Dignitas +${SPARE_DIGNITAS}`, loyHint(s, SPARE_LOYALTY) && `${loyHint(s, SPARE_LOYALTY)} (they wanted the sack)`, liveWar(s, c) ? `the war +${SPARE_WAR} (other towns hear of it and open their gates)` : '')}. The town will know to whom it owes its roofs`,
        effect: (s, c) => {
          remember(s, 'spared', c);
          chronicle(s, `spared ${town(c)} when it surrendered`);
          const mercy = s.year >= -49 ? '"Let this be the new way of conquering," Caesar wrote: "to make ourselves strong by mercy and generosity."' : 'The hostages go to Rome to be brought up in Roman houses, as hostages are.';
          return fx.join(`You take forty boys of the best families, and leave the town its walls and its gods. ${mercy}`, fx.dignitas(s, SPARE_DIGNITAS), loyalty(s, SPARE_LOYALTY), warBy(s, c, SPARE_WAR));
        } },
      { label: 'Sell them all "under the crown" to the dealers.',
        hint: (s, c) => `${list(`+${fmtMoney(saleSum(c))} denarii (${fmt(captives(c))} head at ${PRICE})`, loyHint(s, SELL_LOYALTY) && `${loyHint(s, SELL_LOYALTY)} (their share)`, `extortion (repetundae) risk +${SELL_STAIN}: a stain your enemies can bring to court`)}. Some of their sons were not in the town`,
        effect: (s, c) => {
          const sum = saleSum(c);
          s.player.repetundaeRisk += SELL_STAIN;
          remember(s, 'sold', c, sum);
          chronicle(s, `sold the people of ${town(c)} under the crown`);
          const count = atuatuci(c) ? ' Afterwards the buyers report the count to you: fifty-three thousand head.' : '';
          return fx.join(`The people of ${town(c)} are led out through the gate in lines, each with a wreath on his head like a beast for the altar: that is what "under the crown" means. The dealers pay in silver at a table by the gate.${count}`, fx.money(s, sum), loyalty(s, SELL_LOYALTY), `extortion (repetundae) risk +${SELL_STAIN}`);
        } },
      { label: 'Weep for it, and spare its temples and its wise men; the soldiers may have the houses.', labelFn: (s) => weepLabel(s),
        hint: (s, c) => `${list(`+${fmtMoney(weepShare(c))} denarii`, loyHint(s, WEEP_LOYALTY), `dignitas +${WEEP_DIGNITAS} (your tears are told in Rome)`)}; no temple burns. Martial check ${pct(sageOdds(s))}: your orders hold and its ${sageOf(c)} is brought to you alive (dignitas +${SAGE_DIGNITAS}); otherwise a soldier kills him (stress +${SAGE_STRESS}), and you will have that to think of. Then you decide what becomes of its statues and plate`,
        effect: (s, c) => {
          const parts = [`You watch from the wall with your staff behind you, and nobody says anything. Guards stand at the temple doors while the soldiers go through the houses.`, fx.money(s, weepShare(c)), loyalty(s, WEEP_LOYALTY), fx.dignitas(s, WEEP_DIGNITAS)];
          if (fx.roll(s, sageOdds(s))) parts.push(`Its ${sageOf(c)} is brought to your tent under guard, frightened and furious, and goes to Rome in your train. Your friends dine out on his conversation for years.`, fx.dignitas(s, SAGE_DIGNITAS));
          else {
            parts.push(geometer(c) ? 'A soldier finds the old geometer drawing figures in the dust, and when the old man asks him to wait until his proof is finished, kills him.' : `A soldier who does not know his face cuts down the ${sageOf(c)} on the temple steps.`, 'You give him a tomb outside the gate, and his kin your protection.', fx.stress(s, SAGE_STRESS));
            remember(s, 'tomb', c);
          }
          chronicle(s, `wept over ${town(c)} as his soldiers went in`);
          if (!godless(town(c))) s.pending.unshift({ eventId: 'urbs_spolia', ctx: { town: town(c), prov: String(c.prov ?? ''), how: 'sack' } });
          return fx.join(...parts);
        } },
    ],
  },

  urbs_spolia: {
    id: 'urbs_spolia', image: '🏺', title: () => 'The Gods of a Fallen Town',
    text: (s, c) => {
      const lead = c.how === 'siege' ? `Whatever became of the houses of ${town(c)}, its temples are yours by the law of war.` : `The fires in ${town(c)} are out.`;
      const pre = spoliaPrecedent(s);
      const haul = rough(c)
        ? 'in the wagon lines: gods of carved oak sheathed in bronze, gold torques from the chieftain\'s hall, a cauldron big enough to boil an ox, silver arm-rings by the basket, the war-trumpets of its warriors. Your quartermaster says the gold alone would buy a senator\'s house.'
        : 'on the quay in straw: bronze gods and marble athletes, a painted panel older than Rome, the silver plate of its treasury, the gilded horns from the altar. A Greek in your train who knows such things says that some of them would buy a senator\'s house.';
      return `${lead} Your quartermasters are crating its gods ${haul} They are yours to dispose of.${pre ? `\n\n${pre}` : ''}`;
    },
    options: [
      { label: 'Dedicate them in a temple in Rome, in the name of the Roman people.', labelFn: (s) => dedicateLabel(s),
        hint: () => `Pietas +${SPOLIA_PIETAS}, dignitas +${SPOLIA_DIGNITAS}, popularity +${SPOLIA_POPULARITY} (the people come to stare)`,
        effect: (s, c) => {
          const gains = [pietas(s, SPOLIA_PIETAS), fx.dignitas(s, SPOLIA_DIGNITAS), fx.popularity(s, SPOLIA_POPULARITY)];
          if (s.year >= 330) {
            chronicle(s, `sent the spoils of ${town(c)} to adorn Constantinople`);
            return fx.join(`${rough(c) ? 'The wagons' : 'The crates'} go down to the coast, and the ships carry them to the Bosporus. On the day they are set up the crowd stands for hours in the square in front of ${rough(c) ? 'the gold and the war-trumpets' : 'the bronzes'} of ${town(c)}, with your name cut on ${rough(c) ? 'the base' : 'every base'}.`, ...gains);
          }
          chronicle(s, `dedicated the spoils of ${town(c)} to the gods of the Roman people`);
          return fx.join((rough(c) ? `The wagons roll for the coast and the ships for Ostia. On the day of the dedication the crowd stands for hours in front of the gold and the war-trumpets of ${town(c)}, with your name cut on the base.` : `The crates go down the coast to Ostia, and up the river. On the day of the dedication the crowd stands for hours in front of the bronzes of ${town(c)}, with your name cut on every base.`), ...gains);
        } },
      { label: 'Keep them for your own house and villa.',
        hint: (s, c) => `+${fmtMoney(plateValue(c))} denarii (the plate, melted down), dignitas +${VILLA_DIGNITAS} (${rough(c) ? 'a house full of barbarian gold' : 'a house full of Greek gods'}). ${imperial(s) ? 'Informers' : 'The censors'} would care where they came from`,
        effect: (s, c) => {
          const v = plateValue(c);
          remember(s, 'villa', c, v);
          return fx.join(rough(c) ? 'The arm-rings go to the melting pot. The oak gods and the cauldron go to your villa, where your guests stare at them and lower their voices.' : 'The plate goes to the melting pot. The gods go to your villa, where they look out over your fishponds with an expression your guests find hard to describe.', fx.money(s, v), fx.dignitas(s, VILLA_DIGNITAS));
        } },
      { label: 'Send the town back its gods.',
        hint: (s, c) => `${list(`Pietas +${RETURN_PIETAS}`, `dignitas +${RETURN_DIGNITAS}`, loyHint(s, RETURN_LOYALTY) && `${loyHint(s, RETURN_LOYALTY)} (they expected a share)`)}. ${town(c).charAt(0).toUpperCase() + town(c).slice(1)} will know who sent them home`,
        effect: (s, c) => {
          remember(s, 'gods', c);
          const fabius = s.year >= -209 ? ' "Let us leave the Tarentines their angry gods," Fabius said at Tarentum; you give these back their temples.' : '';
          return fx.join(`The crates are carried back up the hill, and the priests of ${town(c)} weep in the street as their gods go by.${fabius}`, pietas(s, RETURN_PIETAS), fx.dignitas(s, RETURN_DIGNITAS), loyalty(s, RETURN_LOYALTY));
        } },
    ],
  },

  // the spared town, or the town whose gods you sent home, takes you as patron (patronCity.ts)
  urbs_memor: {
    id: 'urbs_memor', image: '🛡', title: () => 'The Town Remembers',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (s, c) => {
      const why = c.kind === 'gods'
        ? `${Years(c)} ago you sent their gods home from your quay instead of shipping them to Rome. The statues stand in their temples again, and the town has not forgotten whose name is cut on the bases.`
        : `${Years(c)} ago you spared their town when its gates opened to you, and took the sons of its leading men as hostages. One of the envoys was among those boys; he speaks Latin like a Roman, because he grew up in a Roman house.`;
      return `Envoys have come to Rome from ${town(c)}, in ${provName(c)}: grave men in their best cloaks, with a bronze tablet wrapped in linen. ${why}\n\nTheir council has voted to take you and your descendants as patrons for ever, and themselves as your clients.${s.year > -211 ? ' The Marcelli have been patrons of Sicily in the same way ever since Marcellus took Syracuse.' : ''}`;
    },
    options: [
      { label: 'Accept the tablet, and hang it in your atrium.',
        hint: (s, c) => `Clients +${PATRON_CLIENTS}, dignitas +${PATRON_DIGNITAS}${canPatron(s, c) ? `; you become the patron of ${provName(c)}: its petitions will come to you, and the tie passes to your heirs` : ''}`,
        effect: (s, c) => {
          if (canPatron(s, c)) {
            const prov = String(c.prov);
            s.sflags.patronOf = prov;
            provState(s, prov).patron = true;
            s.flags.patronAskAt = s.stats.monthsPlayed;
          }
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${town(c)} took ${player(s).praenomen} and his descendants as its patrons.`);
          return fx.join(`The tablet goes up ${ancestorsMasked(s) ? 'beside the masks of your ancestors' : 'in your atrium'}, where every morning caller can read it.`, fx.clients(s, PATRON_CLIENTS), fx.dignitas(s, PATRON_DIGNITAS));
        } },
      { label: 'Thank them, and decline.', hint: () => `Dignitas +${DECLINE_DIGNITAS}`,
        effect: (s) => fx.join('The old men bow, and take their bronze home. They say in their town that you are too proud, and also that you are not greedy.', fx.dignitas(s, DECLINE_DIGNITAS)) },
    ],
  },

  // the sold town's sons accuse you (Galba and the Lusitanians, 149 BC)
  urbs_accusers: {
    id: 'urbs_accusers', image: '⚖', title: () => 'The Sons of the Sold',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (s, c) => {
      const galba = s.year > -149
        ? 'Servius Galba sold the Lusitanians who had surrendered to him, and when he was brought to trial for it old Cato spoke against him. Galba wept, and held up his little sons before the people, and they let him go.'
        : 'No law says a general may not sell those who surrendered to him. But Romans hold that faith once given binds even towards an enemy, and the people can be made to feel it.';
      return `${Years(c)} ago you sold the people of ${town(c)} to the dealers, under the crown. Some have come back: men who bought their freedom or were bought back by kinsmen, and sons who were children in the lines at the gate. They have found a young man in a hurry to prosecute you ${court(s)}, for selling a people who had given themselves into the faith of Rome.\n\n${galba}`;
    },
    options: [
      { label: 'Defend yourself: the law of war gave them to you.',
        hint: (s, c) => `Oratory check ${pct(defendOdds(s))}: acquitted (dignitas +${ACQUIT_DIGNITAS}); otherwise ${convictHint(c)}`,
        effect: (s, c) => (fx.roll(s, defendOdds(s))
          ? fx.join('You read the law of war to the court, and the terms of their surrender, and ask which of the jurors would have fed a town full of enemies through a winter. You are acquitted.', fx.dignitas(s, ACQUIT_DIGNITAS))
          : convict(s, c, 'The prosecutor brings a woman into court who was sold at the gate with a wreath on her head. The verdict goes against you.')) },
      { label: 'Bring your children into court, and weep.', labelFn: (s) => (s.year > -149 ? 'Bring your children into court and weep, as Galba did.' : 'Bring your children into court, and weep.'),
        hidden: (s) => !kids(s),
        blocked: (s) => (kids(s) ? null : 'You have no children to hold up.'),
        hint: (s, c) => `${pct(pathosOdds(s))} the court is moved (from your popularity): acquitted, but dignitas ${sgn(GALBA_DIGNITAS)} (the old men sneer); otherwise ${convictHint(c)}`,
        effect: (s, c) => (fx.roll(s, pathosOdds(s))
          ? fx.join('You hold up your youngest before the court and commend him to the people, since his father is to be ruined. Half the court is in tears. You are acquitted, and an old senator says you were saved by tears, not by your case.', fx.dignitas(s, GALBA_DIGNITAS))
          : convict(s, c, 'The children cry on cue. So does the woman the prosecutor brings in, who was sold at the gate with a wreath on her head, and her tears are better. The verdict goes against you.')) },
      { label: 'Buy back the survivors from the dealers, and end it.',
        hint: (_s, c) => `−${fmtMoney(ransomFor(Number(c.amount)))} denarii to buy back those the dealers can still find: the case is dropped; pietas +${RANSOM_PIETAS}, dignitas +${RANSOM_DIGNITAS}, clients +${RANSOM_CLIENTS}, extortion (repetundae) risk −${SELL_STAIN}`,
        blocked: (s, c) => (s.player.money < ransomFor(Number(c.amount)) ? `You need ${fmtMoney(ransomFor(Number(c.amount)))} denarii.` : null),
        effect: (s, c) => {
          s.player.repetundaeRisk = Math.max(0, s.player.repetundaeRisk - SELL_STAIN);
          return fx.join(`Your freedmen spend a year going round the slave markets from Delos to Puteoli. Every one of the people of ${town(c)} they can find goes home with a letter in your name. The prosecutor finds he has no witnesses.`, fx.money(s, -ransomFor(Number(c.amount))), pietas(s, RANSOM_PIETAS), fx.dignitas(s, RANSOM_DIGNITAS), fx.clients(s, RANSOM_CLIENTS), `extortion (repetundae) risk −${SELL_STAIN}`);
        } },
    ],
  },

  // the sacked town's priest's curse (rare)
  urbs_curse: {
    id: 'urbs_curse', image: '🕯', title: () => 'The Curse of the Burned Temple',
    text: (_s, c) => `For a year nothing in your house has gone right: a slave dead of a fever, a fire in the kitchen, your sleep full of smoke. A soothsayer you did not send for stops you in the street. A curse is on you, he says, laid ${years(c)} ago by a priest on the steps of his burning temple in ${town(c)}, by his gods and by yours.\n\nYou remember the priest.`,
    options: [
      { label: 'Send gold to rebuild their temple.', hint: () => `−${fmtMoney(REBUILD)} denarii; pietas +${REBUILD_PIETAS}, stress ${sgn(REBUILD_CALM)}: the curse is lifted`,
        blocked: (s) => (s.player.money < REBUILD ? `You need ${fmtMoney(REBUILD)} denarii.` : null),
        effect: (s, c) => { chronicle(s, `rebuilt the temple of ${town(c)} that his soldiers had burned`); return fx.join(`Your agent carries the gold to ${town(c)}, and the new roof goes up over the old altar. You sleep through the night again.`, fx.money(s, -REBUILD), pietas(s, REBUILD_PIETAS), fx.stress(s, REBUILD_CALM)); } },
      { label: 'Have the priests of Rome expiate it.', hint: () => `−${fmtMoney(EXPIATE)} denarii, pietas +${EXPIATE_PIETAS}; ${pct(LIFT_ODDS)} they lift it; otherwise stress +${CURSE_STRESS} and health ${sgn(CURSE_HEALTH)}`,
        blocked: (s) => (s.player.money < EXPIATE ? `You need ${fmtMoney(EXPIATE)} denarii.` : null),
        effect: (s) => (fx.roll(s, LIFT_ODDS)
          ? fx.join('A black lamb for the gods below, and the old words said backwards. The smoke goes out of your dreams.', fx.money(s, -EXPIATE), pietas(s, EXPIATE_PIETAS))
          : fx.join('The priests do everything that is written. It is not enough: whatever gods that priest called on, they do not speak Latin.', fx.money(s, -EXPIATE), pietas(s, EXPIATE_PIETAS), fx.stress(s, CURSE_STRESS), fx.health(s, CURSE_HEALTH))) },
      { label: 'Laugh at it: a beaten people\'s gods are beaten too.', hint: () => `${pct(CURSE_BITE)} it bites anyway: health ${sgn(BITE_HEALTH)}, stress +${BITE_STRESS}; otherwise nothing happens`,
        effect: (s) => (fx.roll(s, CURSE_BITE)
          ? fx.join('You laugh, and that winter the fever comes, and in it you see the priest on his steps.', fx.health(s, BITE_HEALTH), fx.stress(s, BITE_STRESS))
          : 'You laugh, and nothing happens, and after a while you stop listening for it.') },
    ],
  },

  // the wise man killed in the sack: his tomb found (Cicero and Archimedes, Tusculans 5.64-66)
  urbs_tomb: {
    id: 'urbs_tomb', image: '🌿', title: () => 'A Tomb in the Brambles',
    text: (s, c) => {
      const cicero = s.year > -75 ? ' Cicero found the tomb of Archimedes so, outside the gate of Syracuse, and was prouder of it than of most of his speeches.' : '';
      return `A letter from a young quaestor in ${provName(c)}, a man who reads Greek and walks about old cemeteries. Outside the gate of ${town(c)}, under thorn and brambles, he found a tomb with a worn inscription: the one you raised ${years(c)} ago for its ${sageOf(c)}, whom your soldier killed in the sack.${geometer(c) ? ' He knew it by the sphere and cylinder cut on top, as the old man had wished.' : ''} The townspeople had forgotten it was there. He asks whether you wish it cleared.${cicero}`;
    },
    options: [
      { label: 'Pay to have it cleared, and the verses cut again.', hint: () => `−${fmtMoney(TOMB_COST)} denarii; dignitas +${TOMB_DIGNITAS}, pietas +${TOMB_PIETAS}`,
        blocked: (s) => (s.player.money < TOMB_COST ? `You need ${fmtMoney(TOMB_COST)} denarii.` : null),
        effect: (s) => fx.join('Slaves with sickles clear the thorn, and a mason recuts the letters. The young quaestor writes a little book about it, and puts your name in.', fx.money(s, -TOMB_COST), fx.dignitas(s, TOMB_DIGNITAS), pietas(s, TOMB_PIETAS)) },
      { label: 'Let the brambles have it.', hint: () => 'Nothing changes', effect: () => 'You thank him for his letter. The brambles grow back over the old man.' },
    ],
  },

  // the gods kept for your villa: the censors' question (Cato on the statues of Syracuse, Livy 34.4)
  urbs_bronzes: {
    id: 'urbs_bronzes', image: '🗿', title: () => 'The Gods in Your Dining Room',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (s, c) => {
      if (imperial(s)) return `An informer has mentioned in the Senate, with an air of great innocence, the bronze gods of ${town(c)} in your dining room: holy things taken ${years(c)} ago from a people under Caesar's protection, to stand among a private man's couches. Nobody looks at you. Everybody is listening.`;
      const cato = s.year > -195 ? ' Old Cato said it of the statues of Syracuse: "I fear these things will capture us, rather than we them."' : '';
      return `The censors are revising the roll of the Senate, and one of them has asked, before witnesses, about the bronze gods of ${town(c)} that stand in your dining room. ${Years(c)} ago they stood in their temples. A Roman general, he says, used to bring the gods of the conquered home for the temples of the Roman people, not for his own couches.${cato}`;
    },
    options: [
      { label: 'Give them to a temple now.', hint: () => `Dignitas +${GIVE_DIGNITAS}, pietas +${GIVE_PIETAS}`,
        effect: (s, c) => { chronicle(s, `gave the gods of ${town(c)} to the temples of Rome`); return fx.join('The bronzes leave your house on a cart in the morning and stand in a temple by the afternoon. The question is not asked again.', fx.dignitas(s, GIVE_DIGNITAS), pietas(s, GIVE_PIETAS)); } },
      { label: 'Answer him to his face.', hint: (s) => `Oratory check ${pct(answerOdds(s))}: the House laughs with you (dignitas +${ANSWER_DIGNITAS}); otherwise a mark against your name (dignitas ${sgn(MARK_DIGNITAS)})`,
        effect: (s) => (fx.roll(s, answerOdds(s))
          ? fx.join('You ask whether he would have had you leave the gods to the enemy, and whether his own atrium could bear an inventory. The House laughs, and the question dies.', fx.dignitas(s, ANSWER_DIGNITAS))
          : fx.join('Your answer is clever and comes out sounding like a confession. The mark goes down against your name.', fx.dignitas(s, MARK_DIGNITAS))) },
      { label: 'Sell them quietly to a dealer.', hint: (_s, c) => `+${fmtMoney(Number(c.amount) || 0)} denarii; dignitas ${sgn(SOLD_DIGNITAS)} (everyone knows why)`,
        effect: (s, c) => fx.join('A dealer from Delos takes them away at night, and pays well. Everyone knows why.', fx.money(s, Number(c.amount) || 0), fx.dignitas(s, SOLD_DIGNITAS)) },
    ],
  },
};
Object.assign(EVENTS, EV);
