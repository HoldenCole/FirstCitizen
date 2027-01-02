// Your man abroad (R477): one of the house's freedmen set up with a stake in a trading city abroad, as the Italians of
// Delos, Cirta and Ephesus were mostly the freedmen and agents of houses at home. He sends the year's profit each
// October, more in peace and less when war or raiders touch his trade; he writes two or three times a year, with the
// news of his city's world as Rome has it, and some of his letters ask the house to decide (a great chance, a wife of
// the place, his freedom in full, an Italian in a king's prison). What you answer he remembers, and his later letters
// say so. On the dated days of history (data/emporia.ts CLADES) the city he lives in may be put to the sword, sacked
// or shaken down, and the house must choose whether to buy him out, petition for redress, or write him off; if his
// city's king goes to war with Rome he is held, or must run. He grows old; at his death his son may carry on.
// State and its readers: engine/institorState.ts (keys under 'inst:'). Wire: the side-effect import in engine/game.ts,
// institorMonthly in engine/turn.ts after the world's news; the action and the scenes register here.
import { livesAt } from './place';
import { onThrone } from './whoNow';
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS } from './actions';
import * as fx from './effects';
import { chance, clamp, pick, rand, randInt, weightedPick } from './rng';
import { relationLabel } from './family';
import { adjustWorld, age, fmtMoney, log, player, stat, yearLabel } from './util';
import { CLADES, CLADES_BY_ID, EMPORIA, EMPORIUM_BY_ID, FREEDMAN_NAMES, ITALIAN_NAMES, SON_NAMES, WIFE_NAMES, type Clades, type Emporium } from '../data/emporia';
import { INST, SLOTS, allMen, cityOpen, freeSlot, ik, landPower, landProvince, liveMen, manIn, maxMen, pastMen, recordPast, shortOf, yieldIn, type Man, type ManFate } from './institorState';
import { POWER_DEFS, civicPower, rulerIn } from '../data/powers';
import { atWarWithRome, foreignView, rulerNow, warPower } from './foreignState';
import { knownToRome, rumourOf } from '../data/firstContact';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { newsText } from './foreign';
import { HIST_BY_ID } from '../data/histwars';
import { dayName } from './histwars';
import { price } from './commerce';
import { tongueName } from './linguae';
import { imperialNames } from './factionNames';
import { refugeOpen, refugeTaken, takeRefuge } from './abroadState';
import { freeToGo, settleExile } from './exsiliumState';
import { hostTown } from './hospites';
import { sceneNums } from './sceneRules';

type Ctx = Record<string, string | number>;
const now = (s: GameState): number => s.year * 12 + s.month;
const den = (n: number): string => `${fmtMoney(n)} denarii`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const round500 = (x: number): number => Math.max(500, Math.round(x / 500) * 500);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** A war named for a people's raiders takes the article: "the war with the Cilician pirates", "the rebel slaves" ("the
 *  Thracians" has it already; "Sertorius and the Spanish rebels" and "King Pharnaces' armies" need none). */
const theWar = (name: string): string => (/^[A-Z][a-z]+(?: [a-z-]+)*s$/.test(name) && name.includes(' ') ? `the ${name.replace(/^Rebel /, 'rebel ')}` : name);

const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty'];
const TENS_ORD = ['', '', 'twentieth', 'thirtieth', 'fortieth', 'fiftieth', 'sixtieth'];
/** "eleventh", "thirty-fourth". */
function ordinal(n: number): string {
  if (n >= 1 && n <= 20) return ORD[n - 1];
  const t = Math.floor(n / 10), u = n % 10;
  if (t < TENS.length) return u ? `${TENS[t]}-${ORD[u - 1]}` : TENS_ORD[t];
  return `${n}th`;
}
/** "a year", "eleven years", "34 years". */
const yearsWord = (n: number): string => (n <= 1 ? 'a year' : n < NUMS.length ? `${NUMS[n]} years` : `${n} years`);
const monthsWord = (n: number): string => (n <= 1 ? 'a month' : n < NUMS.length ? `${NUMS[n]} months` : `${n} months`);
/** A wording rolled when his letter was queued (0–59 in the ctx, so it divides evenly among 2 to 6 choices), so the
 *  text stays the same however long the letter waits; old ctxs fall back on a fixed choice. */
const rolled = (c: Ctx, key: string, n: number, fallback: number): number => { const v = Number(c?.[key]); return (Number.isInteger(v) && v >= 0 ? v : Math.abs(fallback)) % n; };
/** Within so many months of a thing he still mentions (a flag holding the absolute month it happened). */
const lately = (s: GameState, n: number, k: string, months: number): boolean => { const t = s.flags[ik(n, k)]; return t !== undefined && now(s) - t <= months; };
/** The time since his last letter, as a letter-carrier would put it. */
const gapWord = (n: number): string => (n > 24 ? 'more than two years' : monthsWord(n));
/** Towns with no harbour (Palmyra and Petra on the caravan roads, Cirta on its rock): their letters speak of caravans,
 *  gates and markets, not of ships and quays. */
const DRY = new Set(['palmyra', 'petra', 'cirta']);
const dry = (e: Emporium | undefined): boolean => !!e && DRY.has(e.id);
/** "on the quay" at a port, "in the market" in a caravan town. */
const quay = (e: Emporium | undefined): string => (dry(e) ? 'in the market' : 'on the quay');

// —— the man, his city and his times ——
/** The man a scene was queued for, while he is still the one in that slot. */
function manOf(s: GameState, c: Ctx): Man | undefined {
  const m = manIn(s, Number(c?.n));
  return m && m.id === Number(c?.id) ? m : undefined;
}
const yearsThere = (s: GameState, m: Man): number => Math.max(0, Math.floor((now(s) - m.since) / 12));
const ageOf = (s: GameState, m: Man): number => s.year - m.born;
const sonAge = (s: GameState, m: Man): number | undefined => (m.son && m.sonBorn !== undefined ? s.year - m.sonBorn : undefined);
const sonOfAge = (s: GameState, m: Man): boolean => (sonAge(s, m) ?? 0) >= 18;
/** "your freedman", or the house's when he was sent by a head of house before you. */
const whose = (s: GameState, m: Man): string => (m.pat && m.pat !== s.playerId ? 'your house\'s freedman' : 'your freedman');
const stakeOf = (m: Man | undefined): number => m?.stake ?? 20_000;

/** The power's people as Rome names them now: by name once Rome knows them, else by rumour. */
const peopleOf = (s: GameState, id: string): string => {
  const d = POWER_DEFS[id];
  if (!d) return 'their neighbours';
  return knownToRome(s, id) ? d.people : rumourOf(id, d.people);
};
/** The ruler's title now, and whether a queen reigns in her own right (Cleopatra at Alexandria, Dynamis on the
 *  Bosporus, Zenobia at Palmyra), as engine/abroad.ts names them. */
function crownOf(s: GameState, id: string): { title: string; queen: boolean } {
  const d = POWER_DEFS[id];
  const r = rulerNow(s, id), h = d ? rulerIn(d, s.year, s.month) : undefined;
  const queen = !!h?.queen && h.name === r;
  const t = (h && h.name === r && h.title) || d?.title || 'king';
  return { title: queen ? t.replace(/king/i, (x) => (x[0] === 'K' ? 'Queen' : 'queen')) : t, queen };
}
/** Who holds a city's Italians to account: a king or queen (by name, if Rome knows the ruler), a city's magistrates,
 *  the governor. `crown` is the word for a prison's or a treasurer's owner: "the queen's prison". */
function lordOf(s: GameState, e: Emporium): { who: string; kingly: boolean; roman: boolean; crown: string } {
  const p = landPower(s, e);
  if (p) {
    const d = POWER_DEFS[p];
    if (civicPower(d)) return { who: `the magistrates of ${d.name.replace(/^the /, '')}`, kingly: false, roman: false, crown: 'magistrates\'' };
    const { title, queen } = crownOf(s, p);
    const r = knownToRome(s, p) ? rulerNow(s, p) : undefined;
    const plain = /^(king|queen)$/i.test(title);
    const who = !r ? `the ${plain ? title.toLowerCase() : title}` : /^[A-Z]/.test(title) ? r : plain ? `${cap(title.toLowerCase())} ${r}` : `the ${title} ${r}`;
    return { who, kingly: true, roman: false, crown: queen ? 'queen\'s' : 'king\'s' };
  }
  if (landProvince(s, e)) return { who: 'the governor', kingly: false, roman: true, crown: 'governor\'s' };
  return { who: 'the town\'s magistrates', kingly: false, roman: false, crown: 'magistrates\'' };
}

/** What touches a city's trade this year: what is left of a good year's profit, the odds lost, and why. */
interface Times { cut: number; odds: number; why: string[] }
function timesAt(s: GameState, e: Emporium): Times {
  let cut = 1, odds = 0;
  const why: string[] = [];
  const war = s.world.wars.find((w) => { if (e.touch.includes(w.province)) return true; const p = warPower(s, w); return !!p && e.touch.includes(p); });
  if (war) { cut *= INST.warCut; odds -= 0.2; why.push(`the war with ${theWar(war.name)}`); }
  const pir = s.world.wars.find((w) => w !== war && e.pirates?.includes(w.name));
  if (pir) { cut *= INST.pirateCut; odds -= 0.1; why.push(`the ${pir.name.replace(/^the /, '')} out at sea`); }
  const land = landPower(s, e);
  const kw = land ? (s.foreignWars ?? []).find((w) => w.by === land || w.on === land) : undefined;
  if (kw && land) { cut *= INST.kingsCut; odds -= 0.05; why.push(`${POWER_DEFS[land].people}' war with ${peopleOf(s, kw.by === land ? kw.on : kw.by)}`); }
  if (s.era === 'civil_war') { cut *= INST.civilCut; odds -= 0.05; why.push('Rome at war with itself'); }
  return { cut, odds, why };
}
/** A year's odds of being a good one for him. */
export function yearOdds(s: GameState, m: Man): number {
  return clamp(INST.goodYear + (stat(player(s), 'stewardship') - 8) * 0.01 + (m.regard - 50) / 1000 + timesAt(s, m.city).odds, 0.3, 0.95);
}
/** A good year's profit for him now, in denarii. */
export function goodYear(s: GameState, m: Man): number {
  const t = timesAt(s, m.city);
  return Math.round(m.stake * yieldIn(m.city, s.year) * t.cut * (m.free === 'yes' ? INST.freeShare : 1) * (m.wife ? INST.wifeBonus : 1));
}
/** For a new man at a city: a good year's profit and its odds. */
function newManYear(s: GameState, e: Emporium): { sum: number; odds: number; why: string[] } {
  const t = timesAt(s, e);
  return { sum: Math.round(e.stake * yieldIn(e, s.year) * t.cut), odds: clamp(INST.goodYear + (stat(player(s), 'stewardship') - 8) * 0.01 + t.odds, 0.3, 0.95), why: t.why };
}

/** Change his regard for the house (0–100), and say so. */
function regard(s: GameState, m: Man, d: number): string {
  const k = ik(m.n, 'regard');
  s.flags[k] = clamp((s.flags[k] ?? 60) + d, 0, 100);
  return `his regard ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
}
/** The freedmen of your household hear how the house treats its own. */
function freedmen(s: GameState, d: number): string {
  for (const v of s.player.household ?? []) if (v.freed) v.loyalty = clamp(v.loyalty + d, 0, 100);
  return `your freedmen take note (their loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)})`;
}

/** Clear a slot: the man is gone (his record kept in inst:past by the caller). */
function clearSlot(s: GameState, n: number): void {
  const pre = `inst:${n}:`;
  for (const k of Object.keys(s.flags)) if (k.startsWith(pre)) delete s.flags[k];
  for (const k of Object.keys(s.sflags)) if (k.startsWith(pre)) delete s.sflags[k];
}
/** The man's time abroad ends: his record, the log, and his slot freed. */
function endMan(s: GameState, m: Man, fate: ManFate): void {
  recordPast(s, m, fate);
  clearSlot(s, m.n);
}

// —— the action: send a man ——
interface CityChoice { value: string; label: string; detail: string; disabled?: string }
/** The cities a new man could go to this year: open, in a land Rome knows. */
function cityChoices(s: GameState): CityChoice[] {
  const men = allMen(s);
  return EMPORIA.filter((e) => { const p = landPower(s, e); return cityOpen(s, e) && (!p || knownToRome(s, p)); }).map((e) => {
    const y = newManYear(s, e);
    const p = landPower(s, e);
    const there = men.find((m) => m.city.id === e.id);
    const tongue = e.tongue ? ` The market speaks ${tongueName(e.tongue, s.year)}.` : '';
    const disabled = there ? `${there.short} is there already.` : p && atWarWithRome(s, p) ? `${POWER_DEFS[p].people.replace(/^./, (x) => x.toUpperCase())} are at war with Rome.` : s.player.money < e.stake ? `Costs ${den(e.stake)}.` : undefined;
    return {
      value: e.id, label: `${e.name} (${den(e.stake)})`,
      detail: `${e.line} A good year brings home about ${den(y.sum)}; ${pct(y.odds)} of years are good${y.why.length ? ` (less now: ${y.why.join(', ')})` : ''}.${tongue}`,
      disabled,
    };
  });
}
function sendBar(s: GameState): string | null {
  const men = allMen(s);
  if (men.length >= maxMen(s)) {
    return men.length >= 2 ? 'You already have two men abroad.' : `You already have a man abroad: ${men[0].name} at ${men[0].city.name}. A house worth ${den(INST.rich)} may keep two.`;
  }
  const open = cityChoices(s).filter((c) => !c.disabled || /^Costs /.test(c.disabled));
  if (!open.length) return 'No trading city abroad is open to your house now.';
  const least = Math.min(...open.map((c) => EMPORIUM_BY_ID[c.value].stake));
  if (s.player.money < least) return `You cannot raise even the smallest stake (${den(least)}).`;
  return null;
}
/** A name for a new man of the house abroad: the patron's praenomen and nomen, and a freedman's own name that no man of
 *  the house abroad has borne. */
function newManName(s: GameState): string {
  const used = new Set([...allMen(s).map((m) => m.short), ...pastMen(s).map((p) => shortOf(p.name))]);
  const pc = player(s);
  // nor any man of the house itself: a freedman's son has a father of that very name (R834)
  const ours = new Set(Object.values(s.people).filter((p) => p.familyId === s.playerFamilyId).flatMap((p) => (p.cognomen ?? '').split(' ')));
  const pool = FREEDMAN_NAMES.filter((x) => !used.has(x) && !ours.has(x));
  return `${pc.praenomen} ${pc.nomen} ${pick(s, pool.length ? pool : FREEDMAN_NAMES)}`;
}
/** Set a man up in a city (the first open one if none is named), under the name given (a scene's) or a new one. */
function sendMan(s: GameState, arg?: string, who?: string): string {
  const n = freeSlot(s);
  if (!n) return 'You have no room for another man abroad.';
  const opts = cityChoices(s);
  const o = (arg ? opts.find((x) => x.value === arg) : undefined) ?? opts.find((x) => !x.disabled);
  const e = o && !o.disabled ? EMPORIUM_BY_ID[o.value] : undefined;
  if (!e) return 'No trading city abroad is open to your house now.';
  const id = (s.flags['inst:serial'] ?? 0) + 1;
  s.flags['inst:serial'] = id;
  const pc = player(s);
  const name = who || newManName(s);
  const f = (k: string, v: number) => { s.flags[ik(n, k)] = v; };
  f('id', id); f('since', now(s)); f('house', s.year); f('stake', e.stake); f('born', s.year - randInt(s, 26, 36)); f('regard', 60); f('gen', 1); f('letter', now(s)); f('earned', 0);
  s.sflags[ik(n, 'city')] = e.id;
  s.sflags[ik(n, 'name')] = name;
  s.sflags[ik(n, 'pat')] = s.playerId;
  const land = landPower(s, e);
  const king = land ? rulerNow(s, land) : undefined;
  if (king) s.sflags[ik(n, 'king')] = king;
  return fx.join(
    `${fx.money(s, -e.stake)}.`,
    `${name}, a freedman of your house who has kept your accounts for years, sets out for ${e.name} with your seal, a letter of credit and a strongbox. He will send the year's profit home each October, and write when there is a ship.`,
    pc.senator ? 'A senator may own no ships, by the old Claudian law; a freedman\'s name on the contracts is how every senator gets round it.' : '',
  );
}

ACTIONS.push({
  id: 'institor_send', name: 'Send a Freedman Abroad', category: 'trade',
  desc: 'Set up one of your freedmen as your man in a trading city abroad, with a stake of your money: Delos or Alexandria, Gades or Antioch, as the age allows. He sends home the year\'s profit each October, more in peace and less in war, and writes two or three times a year; some of his letters will ask you to decide. Far from Rome he lives with the dangers of his city: its wars, its raiders, and worse.',
  visible: (s) => { const pc = player(s); return !!pc?.alive && age(s, pc) >= INST.minAge; },
  blocked: (s) => sendBar(s),
  odds: (s, arg) => { const e = EMPORIUM_BY_ID[arg ?? ''] ?? EMPORIUM_BY_ID[cityChoices(s).find((c) => !c.disabled)?.value ?? '']; return e ? newManYear(s, e).odds : INST.goodYear; },
  gain: () => `A stake of ${den(15_000)}–${den(40_000)} by the city. Each October he sends home the year's profit: in a good year about a sixth of the stake, less when war, raiders or his king's wars touch his trade (as little as ${pct(INST.warCut)} of it), and in a bad year little. The odds shown are for a good year. A man at the right port also helps your ventures through it (+${Math.round(INST.edge * 100)}%). One man abroad; two for a house worth ${den(INST.rich)} or more.`,
  arg: { kind: 'route', label: 'Where?', options: (s) => cityChoices(s) },
  run: (s, arg) => sendMan(s, arg),
});

// —— your letters to him (R893) ——
// A freedman was sent, and his master never heard of him again: he wrote when the dice let him, and the money went by in a
// line. Now he can be written to, from the Estates page, and the page says where he is and when he last wrote.
/** What you may tell him, for the page and the picker. */
export function tellWays(s: GameState, m: Man): { id: string; name: string; p: number; gives: string; cost: string; why?: string }[] {
  const shut = m.dead || m.doomed ? 'There is news of him on its way' : m.held ? 'He is held: nothing reaches him' : undefined;
  const lately = INST.wait - (now(s) - (s.flags[ik(m.n, 'wrote')] ?? -1e9)), more = Math.min(room(m), round500(m.city.stake * INST.more)), keep = !!s.flags[ik(m.n, 'keep')];
  const bigger = Math.round(goodYear(s, m) * (m.stake + more) / m.stake);
  return [
    { id: `${m.n}:write`, name: `Write to ${m.short}`, p: 1, gives: `his answer, with the news of ${m.city.name}; his regard +${INST.kind}`, cost: '', why: shut ?? (lately > 0 ? `Your last letter is on its way: ${lately === 1 ? 'next month' : `in ${lately} months`}` : undefined) },
    { id: `${m.n}:more`, name: 'Send him more money', p: 1, gives: more > 0 ? `his stake +${den(more)}: a good year then brings about ${den(bigger)}, where it brings ${den(goodYear(s, m))} now` : '', cost: more > 0 ? `it costs ${den(more)}` : '', why: shut ?? (more <= 0 ? 'He has as much as that city can use' : s.player.money < more ? `Costs ${den(more)}` : undefined) },
    { id: `${m.n}:keep`, name: keep ? 'Have the profit sent home again' : 'Leave the profit in the business', p: 1, gives: keep ? 'the money comes to you each October' : 'his stake grows each October, and the years with it', cost: '', why: shut ?? (!keep && room(m) <= 0 ? 'He has as much as that city can use' : undefined) },
    { id: `${m.n}:home`, name: 'Call him home', p: 1, gives: `+${den(Math.round(m.stake * INST.windUp))} (the stake, less the cost of winding up); clients +1`, cost: '', why: shut },
  ];
}
/** How long since he last wrote, and what he has sent: what the page says of him. */
export function wordOf(s: GameState, m: Man): { years: number; quiet: number; last?: number; lastAt?: number; earned: number; stake: number; keep: boolean; good: number; odds: number } {
  const f = (k: string) => s.flags[ik(m.n, k)];
  return { years: yearsThere(s, m), quiet: now(s) - Math.max(f('letter') ?? m.since, f('lastAt') === undefined ? m.since : f('lastAt')! * 12 + 9), last: f('last'), lastAt: f('lastAt'), earned: f('earned') ?? 0, stake: m.stake, keep: !!f('keep'), good: goodYear(s, m), odds: yearOdds(s, m) };
}
/** His answer to a letter of yours: news that he has not told, if there is any. */
function answerOf(s: GameState, m: Man): string {
  queueLetter(s, m, 'news');
  const c = s.pending.pop()?.ctx as Ctx;
  return `Your letter goes with the next ${dry(m.city) ? 'caravan' : 'ship'}, and his answer comes back with the same master. "${newsLine(s, m, c)}"`;
}
ACTIONS.push({
  id: 'institor_tell', name: 'Write to Your Man Abroad', category: 'trade',
  desc: 'Your freedman abroad is as near as the next ship. Write to him for his news, send him more money, leave the profit in his business, or call him home.',
  descNow: (s) => { const m = allMen(s)[0]; if (!m) return 'You have no man abroad.'; const w = wordOf(s, m); return `${m.name} is at ${m.city.name}. He last wrote ${w.quiet < 1 ? 'this month' : `${monthsWord(w.quiet)} ago`}. Write to him for his news, send him more money, leave the profit in his business, or call him home.`; },
  visible: (s) => allMen(s).length > 0,
  blocked: (s) => (allMen(s).some((m) => tellWays(s, m).some((w) => !w.why)) ? null : 'Nothing that you write would reach him now.'),
  arg: { kind: 'route', label: 'What will you tell him?', options: (s) => allMen(s).flatMap((m) => tellWays(s, m).map((w) => ({ value: w.id, label: allMen(s).length > 1 ? `${w.name} (${m.city.name})` : w.name, detail: `${w.why ? `${w.why}. ` : ''}${cap(w.gives)}`, disabled: w.why }))) },
  run: (s, arg) => {
    const men = allMen(s), [n, what] = String(arg ?? `${men[0]?.n}:write`).split(':'), m = men.find((x) => x.n === Number(n)) ?? men[0];
    if (!m) return 'You have no man abroad.';
    if (what === 'more') { const more = Math.min(room(m), round500(m.city.stake * INST.more)); s.flags[ik(m.n, 'stake')] = m.stake + more; return fx.join(`A strongbox goes out to ${m.city.name} under your seal. ${m.short} sends a receipt for it, with the number written out in words`, fx.money(s, -more), `his stake is ${den(m.stake + more)} now`, regard(s, m, 2)); }
    if (what === 'keep') { if (s.flags[ik(m.n, 'keep')]) { delete s.flags[ik(m.n, 'keep')]; return `You write to ${m.city.name}: send it home. From next October the year's profit comes to you.`; } s.flags[ik(m.n, 'keep')] = 1; return `You write to ${m.city.name}: put it to work. From next October the profit stays in the business, and his stake grows by it.`; }
    if (what === 'home') { const back = Math.round(m.stake * INST.windUp); endMan(s, m, 'home'); return fx.join(`He sells the stock, gives up the lease, and comes up your street some weeks later, browner than he went, with a present for everybody in the house. He has still got your seal`, fx.money(s, back), fx.clients(s, 1)); }
    s.flags[ik(m.n, 'wrote')] = now(s);
    return fx.join(answerOf(s, m), regard(s, m, INST.kind));
  },
});

// —— the freedman writes first (R505) ——
// R477's man abroad waited behind a menu that no life opened (consultant review 37, proposal 7). Now the chance comes to
// the house: a freedman who asks to be sent; a shipowner of Puteoli with room in his station abroad; a guest-friend with
// a counting-house to let in his own city; a lender on the India cargoes. The Italians of Delos were mostly the freedmen
// of houses at home, named for their patrons in the lists of the island's guilds; the Tyrians kept a station at
// Puteoli and wrote home to Tyre for its rent (OGIS 595, AD 174); the Muziris papyrus is a loan on a cargo of the India
// ships (P. Vindob. G 40822).
/** The offer comes to a head of house of `minAge` or more, in Rome, with no man abroad and a stake he can spare twice
 *  over; `trade` is its weight for a man in trade or of the allies, the provinces or a new family, `other` for anyone
 *  else; `cooldown` months between offers. */
export const OFFER = { minAge: 25, trade: 4, other: 1, cooldown: 120 } as const;
const TRADE_CALLINGS = new Set(['negotiator', 'argentarius', 'publicanus', 'redemptor']);
const TRADE_BORN = new Set(['provincial', 'socius', 'novus', 'plebs', 'libertus']);
/** The cities an offer could name: open to a new man this year, with a stake the house can spare twice over. */
export function offerCities(s: GameState): Emporium[] {
  return cityChoices(s).filter((c) => !c.disabled).map((c) => EMPORIUM_BY_ID[c.value]).filter((e): e is Emporium => !!e && e.stake * 2 <= s.player.money);
}
/** The house's guest-friend who lives in the city, if any: a noble of its land's court whose own town it is. */
function friendIn(s: GameState, e: Emporium): string | undefined {
  const p = landPower(s, e);
  const f = p ? s.foreign?.[p]?.friend : undefined;
  return p && f && hostTown(p, f, s.year) === e.name ? f : undefined;
}
type OfferHow = 'asks' | 'ship' | 'friend' | 'india';
const howOf = (c: Ctx): OfferHow => String(c.how) as OfferHow;
const offerCity = (c: Ctx): Emporium | undefined => EMPORIUM_BY_ID[String(c.city)];
const offerShort = (c: Ctx): string => shortOf(String(c.name || 'your freedman'));
const OFFER_OPEN: Opening[] = [
  { ok: (_s, c) => howOf(c) === 'asks',
    text: (_s, c) => { const e = offerCity(c)!; return `${offerShort(c)}, the freedman who has kept your accounts for years, asks to speak with you alone. He has a cousin ${quay(e)} at ${e.name} who writes that a man with a stake and a Roman name behind him could do well there, in ${e.goods[0]} and ${e.goods[1] ?? 'whatever the ships bring'}. He would go himself, if you will trust him with the money.`; } },
  { ok: (_s, c) => howOf(c) === 'asks',
    text: (_s, c) => { const e = offerCity(c)!; return `${offerShort(c)} has been reading the letters that come from ${e.name} as closely as you read the Senate's decrees. "Every house that counts keeps a man there, patron," he says, "and yours keeps none." He asks to be sent, with your money and your seal.`; } },
  { ok: (_s, c) => howOf(c) === 'ship',
    text: (_s, c) => { const e = offerCity(c)!; return `A shipowner of Puteoli who has carried your house's cargoes for years comes up to Rome with an offer. His house keeps a station at ${e.name}, with a warehouse of its own ${quay(e)}, and he would take a man of yours into it for a share. "Send me a freedman you trust," he says, "and I will see him settled." Your steward names ${offerShort(c)}.`; } },
  { ok: (s, c) => howOf(c) === 'ship' && String(c.city) === 'tyre' && s.year >= 1,
    text: (_s, c) => `The Tyrians keep a station of their own at Puteoli, and its master, a dyer's son from Tyre, comes to your door. The merchants of his city would take a man of yours into their counting-houses at home, for a share of your stake and the custom of your house. Your steward names ${offerShort(c)}.` },
  { ok: (_s, c) => howOf(c) === 'friend',
    text: (_s, c) => { const e = offerCity(c)!; return `A letter comes from ${String(c.friend)} at ${e.name}, your house's friend there: there is a counting-house to let ${quay(e)}, and he will stand surety for any man you send. "A Roman name and a little money go far here," he writes, "and I would rather deal with your house than with strangers." Your steward names ${offerShort(c)}.`; } },
  { ok: (_s, c) => howOf(c) === 'india',
    text: (_s, c) => { const e = offerCity(c)!; return `A Greek of Alexandria who lends on the India cargoes comes to your atrium. A man of yours at ${e.name} could take shares in the ships that sail for India on the summer wind, he says, on loans written to be repaid when the pepper and the nard are landed. Your steward names ${offerShort(c)}.`; } },
];
const OFFER_TITLE: Record<OfferHow, (c: Ctx) => string> = {
  asks: (c) => `${offerShort(c)} Asks to Go Abroad`,
  ship: () => 'A Share in a Station Abroad',
  friend: (c) => `A Letter from ${String(c.friend)}`,
  india: () => 'A Share in the India Ships',
};
/** What follows the sending, by who made the offer. */
const OFFER_AFTER: Record<OfferHow, (c: Ctx) => string> = {
  asks: () => '',
  ship: () => 'The shipowner carries him out on his own ship, and the share is written into the contract.',
  friend: (c) => `${String(c.friend)} stands surety for him, as he promised.`,
  india: () => 'His first loan is on a ship already fitting out for the summer wind.',
};

// —— his letters ——
/** You are in his province yourself, as its governor or in a post there: he does not write to you, he comes (R701b). */
const hisTown = (s: GameState, m: Man): boolean => livesAt(s, m.city.name);
const hisProvince = (s: GameState, m: Man): boolean => hisTown(s, m) || !player(s).exiled && !!landProvince(s, m.city) && (s.player.command?.province ?? s.player.staffPost?.province ?? s.player.post?.province) === landProvince(s, m.city);
/** The prison there is yours to open: you govern the province. */
const yourPrison = (s: GameState, m: Man): boolean => hisProvince(s, m) && (!!s.player.command || s.player.post?.id === 'praef_aegypti');
const COMES: ((m: Man) => string)[] = [
  (m) => `${m.short} has not written. He has come himself, since you are in his own province now, with a clean cloak on and a basket of dried figs that he says is nothing.`,
  (m) => `Your freedman ${m.short} is at the door. His patron is in the province, he has told everybody ${quay(m.city)} at ${m.city.name}, and it would look strange if he sent a letter.`,
  (m) => `${m.short} comes over from ${m.city.name}. For years you have known him by his handwriting. He has got stout, and he has brought the accounts under his arm.`,
];
/** From across the town, to a man who has come to live in it. */
const COMES_ACROSS = (m: Man): string => `${m.short} has his warehouse at the other end of ${m.city.name}, and no need to write to you now. He comes himself, on foot, with the accounts under his arm.`;
const titleOf = (s: GameState, c: Ctx): string => { const m = manOf(s, c); return m && hisProvince(s, m) ? `${m.short} Comes in Person` : m ? [`A letter from ${m.city.name}`, `${m.short} writes from ${m.city.name}`][rolled(c, 'ti', 2, m.id)] : 'A letter from abroad'; };

/** How a letter of his begins: chosen when it is queued (rollOpening), so the same words are not read twice running. */
const OPEN: Opening[] = [
  { ok: (s, c) => { const m = manOf(s, c); return !!m && now(s) - m.since < 12; },
    text: (s, c) => { const m = manOf(s, c)!; return `The first letter from ${m.city.name} has come, in ${m.short}'s careful hand. He has taken a warehouse ${dry(m.city) ? 'by the caravan yard' : 'by the harbour'} and a room above it, and the dealers have stopped laughing at his accent.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && yearsThere(s, m) >= 1; },
    text: (s, c) => { const m = manOf(s, c)!; return `A letter from ${m.city.name}, sealed with the ring of your house. ${m.short} begins as he always does, "To my patron, greetings," and dates it in his ${ordinal(yearsThere(s, m) + 1)} year there.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && yearsThere(s, m) >= 1 && Number(c.gap) > 0; },
    text: (s, c) => { const m = manOf(s, c)!; return `${dry(m.city) ? 'A caravan master' : 'A ship\'s master'} brings you a letter from ${m.short} at ${m.city.name}, ${gapWord(Number(c.gap))} after the last one.`; } },
  { ok: (s, c) => !!manOf(s, c)?.wife,
    text: (s, c) => { const m = manOf(s, c)!; const a = sonAge(s, m); return `${m.short} writes from ${m.city.name}, where he has been ${yearsWord(yearsThere(s, m))} now. ${m.son && a !== undefined && a >= 1 ? `${m.wife} sends her duty to your house, and so does their son ${shortOf(m.son)}, who is ${a < NUMS.length ? NUMS[a] : a} now.` : `${m.wife} sends her duty to your house.`}`; } },
  { ok: (s, c) => { const m = manOf(s, c); return m?.free === 'yes' && lately(s, m.n, 'freeAt', 48); },
    text: (s, c) => { const m = manOf(s, c)!; return `"I write as my own man, and yours still," ${m.short} begins, from ${m.city.name}, in his ${ordinal(yearsThere(s, m) + 1)} year there.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return m?.chance === 'won' && lately(s, m.n, 'chanceAt', 36); },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short} writes from ${m.city.name}, and cannot help reminding you of the cargo you once trusted him with: they still drink to it ${quay(m.city)}, he says.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return m?.chance === 'lost' && lately(s, m.n, 'chanceAt', 36); },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short} writes from ${m.city.name}. He does not mention the money you lost with him; he never does, and you notice it every time.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return (m?.fellow === 'paid' || m?.fellow === 'freed') && lately(s, m.n, 'fellowAt', 60); },
    text: (s, c) => { const m = manOf(s, c)!; return `"${m.who ?? 'The man you got out of prison'} still drinks your health in every tavern ${dry(m.city) ? 'in the town' : 'on the quay'}," ${m.short} writes from ${m.city.name}.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return m?.fellow === 'left' && lately(s, m.n, 'fellowAt', 60); },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short} writes from ${m.city.name}. The Italians there have not forgotten that you would not help ${m.who ?? 'one of their own'}, he says, though he has.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && ageOf(s, m) >= 60; },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short}'s letter from ${m.city.name} is in another hand: his eyes are going, he says, and ${m.son && sonOfAge(s, m) ? `his son ${shortOf(m.son)}` : 'a slave of the counting-house'} writes for him now.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m?.nowife && !m.wife && lately(s, m.n, 'nowifeAt', 48); },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short} writes from ${m.city.name}. He has not married, as you wished; ${m.nowife} married a ship's master from Chios.`; } },
  { ok: (s, c) => { const m = manOf(s, c); const y = m ? s.flags[ik(m.n, 'wasHeld')] : undefined; return y !== undefined && s.year - y <= 2; },
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short} writes from ${m.city.name}, free again since the peace. They gave the Italians back their warehouses, he says: empty.`; } },
  { text: (s, c) => { const m = manOf(s, c); return m ? `The courier from ${m.city.name} brings a fat packet: the bills of lading of ${gapWord(Math.max(1, Number(c.gap) || 4))}, and a letter from ${m.short} folded inside them.` : 'A letter comes from your man abroad.'; } },
  { ok: (s, c) => !!manOf(s, c) && Number(c.heir) === 1,
    text: (s, c) => { const m = manOf(s, c)!; const old = String(c.tie ?? 'father'); return `${m.short} writes from ${m.city.name} ${old === 'father' ? 'to the son as he wrote to the father' : `to you as he wrote to your ${old}`}: "I served your ${old}, and I will serve you as long as the gods let me."`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && !dry(m.city) && (s.month === 9 || s.month === 10); },
    text: (s, c) => { const m = manOf(s, c)!; return `The last ship before the winter brings a letter from ${m.short} at ${m.city.name}, written in a hurry on the quay, in his ${ordinal(yearsThere(s, m) + 1)} year there.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && !dry(m.city) && (s.month === 3 || s.month === 4); },
    text: (s, c) => { const m = manOf(s, c)!; return `The first ship of the spring brings a letter from ${m.short} at ${m.city.name}, written in the winter and kept for the sailing.`; } },
  { ok: (s, c) => { const m = manOf(s, c); return !!m && yearsThere(s, m) < 8; },
    text: (s, c) => { const m = manOf(s, c)!; return `A letter from ${m.short} at ${m.city.name}, in Greek as always, with the sums in the margin in Latin.`; } },
  { ok: (s, c) => !!manOf(s, c) && s.month >= 5 && s.month <= 7,
    text: (s, c) => { const m = manOf(s, c)!; return `${m.short}'s summer letter from ${m.city.name} comes with ${dry(m.city) ? 'a caravan master' : 'a captain'} who will wait three days for your answer.`; } },
];

/** The leads of a line of the world's news as he passes it on. */
const LEADS = ['The talk on the quay is all of one thing.', 'You will have heard it in Rome before this reaches you, but here it is all anyone talks of.', 'Here is the news as the ships bring it.'];
const LEADS_DRY = ['The talk in the market is all of one thing.', 'You will have heard it in Rome before this reaches you, but here it is all anyone talks of.', 'Here is the news as the caravans bring it.'];
const WAR_FEEL_DRY = ['the soldiers buy everything, and no caravan leaves without an escort', 'the roads are shut half the month, and prices change by the hour', 'half the warehouses stand empty, and the other half are full of what no one dares to send down the road'];
const WAR_FEEL = ['the soldiers buy everything, and no ship sails without an escort', 'the roads are shut half the month, and prices change by the hour', 'half the warehouses stand empty, and the other half are full of what no one dares to ship'];

/** The news his letter can carry now, each with a weight: a dated line of his world heard in Rome this year or last; a
 *  new ruler in his land; the war, the raiders or his king's war that touch his trade; a great war's chapter fought
 *  near him; the price of grain at Rome; the place itself; the tongue of the market; or quiet trade. Only what Rome
 *  knows: a line only once Rome has heard it, a king's name only once Rome knows his people (data/firstContact.ts). */
export function newsItems(s: GameState, m: Man): { k: string; v: string; w: number }[] {
  const e = m.city, out: { k: string; v: string; w: number }[] = [];
  const told = (s.sflags[ik(m.n, 'told')] ?? '').split(',');
  const fresh = (key: string) => !told.includes(key);
  const land = landPower(s, e);
  for (const n of FOREIGN_NEWS) {
    const y = s.flags[`fn_${n.id}`];
    if (y === undefined || y < s.year - 1 || !fresh(`line:${n.id}`)) continue;
    if (n.power !== land && !e.near.includes(n.power)) continue;
    if (!knownToRome(s, n.power) || !newsText(s, n)) continue;
    out.push({ k: 'line', v: n.id, w: 3 });
  }
  if (land && !civicPower(POWER_DEFS[land]) && knownToRome(s, land)) {
    const r = rulerNow(s, land), was = s.sflags[ik(m.n, 'king')];
    if (r && was && r !== was) out.push({ k: 'king', v: r, w: 5 });
  }
  const war = s.world.wars.find((w) => { if (e.touch.includes(w.province)) return true; const p = warPower(s, w); return !!p && e.touch.includes(p); });
  if (war && fresh(`war:${war.id}`)) out.push({ k: 'war', v: war.id, w: 3 });
  const pir = s.world.wars.find((w) => w !== war && e.pirates?.includes(w.name));
  if (pir && fresh(`pir:${pir.id}`)) out.push({ k: 'pirates', v: pir.id, w: 2 });
  const kw = land ? (s.foreignWars ?? []).find((w) => w.by === land || w.on === land) : undefined;
  if (kw && land && fresh(`kw:${kw.id}`)) out.push({ k: 'kings', v: kw.by === land ? kw.on : kw.by, w: 2 });
  for (const w of s.world.wars) {
    if (!w.hist || !w.chapter || w.chapterAt === undefined || now(s) - w.chapterAt > 12) continue;
    const p = warPower(s, w);
    if (!e.touch.includes(w.province) && !(p && (e.touch.includes(p) || e.near.includes(p)))) continue;
    const ch = HIST_BY_ID[w.hist]?.chapters[w.chapter - 1];
    if (ch && s.sflags[`hwc_${w.hist}_${ch.id}`] && fresh(`ch:${w.hist}:${ch.id}`)) out.push({ k: 'chapter', v: `${w.hist}:${ch.id}`, w: 3 });
  }
  const g = price(s, 'grain');
  if ((g >= 125 || g <= 80) && [0, 1, 2].every((d) => fresh(`grain:${s.year - d}`))) out.push({ k: 'grain', v: g >= 125 ? 'dear' : 'cheap', w: 1 });
  e.colour.forEach((c, i) => { if ((c.from ?? -9999) <= s.year && s.year <= (c.to ?? 9999) && fresh(`col:${i}`)) out.push({ k: 'colour', v: String(i), w: 2 }); });
  if (e.tongue && e.tongue !== 'greek' && yearsThere(s, m) >= 2 && fresh('tongue')) out.push({ k: 'tongue', v: e.tongue, w: 1.5 });
  out.push({ k: 'quiet', v: '', w: out.length ? 0.5 : 1 });
  return out;
}
/** The key a piece of news is remembered by, so his letters do not tell it twice. */
const newsKey = (k: string, v: string, s: GameState): string => (k === 'line' ? `line:${v}` : k === 'war' ? `war:${v}` : k === 'pirates' ? `pir:${v}` : k === 'kings' ? `kw:${v}` : k === 'chapter' ? `ch:${v}` : k === 'grain' ? `grain:${s.year}` : k === 'colour' ? `col:${v}` : k === 'tongue' ? 'tongue' : '');

/** What his letter says of the news chosen for it (pure: the choice is in the ctx). */
function newsLine(s: GameState, m: Man, c: Ctx): string {
  const k = String(c.k ?? 'quiet'), v = String(c.v ?? '');
  const e = m.city;
  const quiet = QUIET[rolled(c, 'q', QUIET.length, m.id)](e.goods[rolled(c, 'g', e.goods.length, m.id)], e);
  if (k === 'line') {
    const n = FOREIGN_NEWS.find((x) => x.id === v);
    const t = n ? newsText(s, n) : '';
    return t ? `${(dry(e) ? LEADS_DRY : LEADS)[rolled(c, 'q', LEADS.length, m.id)]} ${t}` : quiet;
  }
  if (k === 'king') return `${String(c.was || 'The old ruler')} reigns no more; ${v} sits on the throne now, and the merchants are waiting to see what the new reign will tax.`;
  if (k === 'war') {
    const w = s.world.wars.find((x) => x.id === v);
    return w ? `The war with ${theWar(w.name)} is close enough to feel: ${(dry(e) ? WAR_FEEL_DRY : WAR_FEEL)[rolled(c, 'q', WAR_FEEL.length, m.id)]}.` : quiet;
  }
  if (k === 'pirates') {
    const w = s.world.wars.find((x) => x.id === v);
    return w ? `The ${w.name.replace(/^the /, '')} are out: no ship leaves ${e.name} without an escort, and the money-lenders want a third of the cargo for a sea loan.` : quiet;
  }
  if (k === 'kings') {
    const land = landPower(s, e);
    return land ? `${cap(POWER_DEFS[land].people)} are at war with ${peopleOf(s, v)}, and the war takes every ${dry(e) ? 'pack animal' : 'ship'} and every young man in ${e.name}.` : quiet;
  }
  if (k === 'chapter') {
    const [hw, chId] = v.split(':');
    const ch = HIST_BY_ID[hw]?.chapters.find((x) => x.id === chId);
    if (!ch) return quiet;
    const won = s.sflags[`hwc_${hw}_${chId}`] === 'won';
    return `The news of the war came here soon after it reached you: ‘${dayName(s, hw, chId)}’, as they call it in Rome. ${won ? 'The traders here took it for good news, and prices rose.' : 'Prices have fallen since, and nobody here will lend.'}`;
  }
  if (k === 'grain') return v === 'dear' ? (dry(e) ? DEAR_DRY : GRAIN_PORTS.has(e.id) ? DEAR_HERE : DEAR_ELSEWHERE)[rolled(c, 'q', 2, m.id)] : `Grain is cheap in Rome this year, they say, so I am putting the money into ${e.goods[rolled(c, 'g', e.goods.length, m.id + 1)]} instead.`;
  if (k === 'colour') return e.colour[Number(v)]?.text ?? quiet;
  if (k === 'tongue') return `I have learned enough ${tongueName(v, s.year)} to haggle in the market, which is all a trader needs of any tongue.`;
  return quiet;
}
/** The letter with nothing to tell, in the words of different years. */
const QUIET: ((goods: string, e: Emporium) => string)[] = [
  (g) => `Business is quiet and good: ${g} going out, money coming in, and no news worth the papyrus.`,
  (g, e) => `Nothing to tell but trade: ${g} bought and sold at a fair price, the ${dry(e) ? 'caravans' : 'ships'} in on time, and the accounts in order.`,
  (g, e) => `A quiet season. Prices for ${g} held all summer, no ${dry(e) ? 'caravan' : 'ship'} was lost, and nobody ${quay(e)} has died or gone bankrupt.`,
  (g) => `I have taken on another clerk, a boy who writes a good hand: the business in ${g} keeps us both busy.`,
  (g) => `The ${g.replace(/^the /, '')} came in late this year and sold dear, so the year is better than it looked in the spring.`,
  (g, e) => `A dull letter, I am afraid. I have paid the ${dry(e) ? 'market' : 'harbour'} dues and the gods their share, and the rest is ${g} and arithmetic.`,
  (g, e) => `I have moved the ${g.replace(/^the /, '')} to a drier warehouse, further from the ${dry(e) ? 'gate' : 'water'}. The rent is higher and the rats are fewer.`,
  (g) => `A buyer from up the country took half the ${g.replace(/^the /, '')} on credit, and to everyone's surprise he has paid.`,
  (g, e) => `They have changed the ${dry(e) ? 'market' : 'harbour'} master. The new one weighs everything twice, ${g} included, and takes nothing under the table, which costs us more than the old one did.`,
  (g) => `I was ill in the hot months and am well again. The boy kept the books in the meantime, and only once wrote ${g} on the wrong side of the page.`,
  (g) => `A man here has been selling bad ${g.replace(/^the /, '')} under our mark. I took two witnesses and went to see him, and he has stopped.`,
  (g, e) => `My neighbour on the ${dry(e) ? 'street' : 'quay'} has given up and gone home to Campania. I have taken over his two best customers for ${g}, and his dog.`,
  (g) => `I have sent you a sample of the ${g.replace(/^the /, '')} with this letter. If it has arrived, the captain is an honest man and we should use him again.`,
];
/** Grain dear at Rome, as a man at a grain port writes it, and as a man at any other port does. */
const GRAIN_PORTS = new Set(['alexandria', 'panticapaeum', 'berenice']);
const DEAR_HERE = ['Grain is dear in Rome, they tell me: I have bought what I can here and sent it on, and so has every Italian on the quay.', 'They say the bread is dear in Rome. Every ship in the harbour is loading grain for Ostia, and the shippers name their price.'];
const DEAR_DRY = ['Grain is dear in Rome, they tell me, and dear here too: the carts come in from the country half empty.', 'They say the bread is dear in Rome. It is dear here too, and the market talks of nothing else.'];
const DEAR_ELSEWHERE = ['Grain is dear in Rome, they tell me, and dear here too: the bakers shut their doors when the ships are late.', 'They say the bread is dear in Rome. Here every man with a ship has gone off to Egypt or the Euxine to fetch grain, and freight for anything else costs double.'];
const CLOSE = ['He commends himself to your house.', 'He sends his duty to your household.', 'He asks after your health, and the health of your house.', 'He ends, as he always does, with the gods\' blessing on your house.'];
/** A letter's whole text: its opening, what it says, and his farewell. */
const letterText = (s: GameState, c: Ctx, body: string): string => {
  const m = manOf(s, c);
  if (m && hisProvince(s, m)) return `${hisTown(s, m) ? COMES_ACROSS(m) : COMES[rolled(c, 'cl', COMES.length, m.id + s.month)](m)} ${body.replace('A dull letter, I am afraid.', 'I have nothing to tell you, I am afraid.').replace('with this letter', 'with me').replace('patron," he writes', 'patron," he says')} He stays to dinner, at the bottom of the table, and is gone in the morning.`;
  return m ? `${openingText(OPEN, s, c)} ${body} ${CLOSE[rolled(c, 'cl', CLOSE.length, m.id + s.month)]}` : body;
};

type LetterKind = 'news' | 'chance' | 'wife' | 'free' | 'fellow' | 'gift' | 'old';
function letterKind(s: GameState, m: Man): LetterKind {
  const yrs = yearsThere(s, m), a = ageOf(s, m), t = now(s);
  const fl = (k: string) => s.flags[ik(m.n, k)];
  const w: [LetterKind, number][] = [['news', 4]];
  if (a >= 62 && (fl('oldAt') === undefined || s.year - fl('oldAt') >= 5)) w.push(['old', 6]);
  if (yrs >= 2 && !m.wife && !m.nowife && a < 55) w.push(['wife', 2]);
  if (yrs >= 6 && !m.free) w.push(['free', 1.5]);
  if (yrs >= 1 && t - (fl('chanceAt') ?? m.since) >= 30) w.push(['chance', 1.5]);
  if (yrs >= 1 && !m.fellow) w.push(['fellow', 1.2]);
  if ((m.fellow === 'paid' || m.fellow === 'freed') && !fl('gift') && t - (fl('fellowAt') ?? t) >= 24) w.push(['gift', 2]);
  return weightedPick(s, w, (x) => x[1])?.[0] ?? 'news';
}
const LETTER_EVENT: Record<LetterKind, string> = { news: 'inst_letter', chance: 'inst_chance', wife: 'inst_wife', free: 'inst_free', fellow: 'inst_fellow', gift: 'inst_gift', old: 'inst_old' };
const OVERLAND = new Set(['palmyra', 'petra', 'cenabum', 'lugdunum', 'cirta', 'aquileia']);

/** Queue a letter of his (the dice are thrown here, and the ctx keeps what they gave). */
export function queueLetter(s: GameState, m: Man, kind?: LetterKind): void {
  const k = kind ?? letterKind(s, m);
  const e = m.city;
  const fl = (x: string) => s.flags[ik(m.n, x)];
  const c: Ctx = { n: m.n, id: m.id, gap: Math.max(1, now(s) - (fl('letter') ?? m.since)), ti: randInt(s, 0, 59), q: randInt(s, 0, 59), g: randInt(s, 0, 59), cl: randInt(s, 0, 59) };
  if (m.pat && m.pat !== s.playerId) { c.heir = 1; { const d = s.people[m.pat], r = d ? relationLabel(s, d) : ''; if (r && !r.includes('(')) c.tie = r; } s.sflags[ik(m.n, 'pat')] = s.playerId; }
  if (k === 'news') {
    const item = weightedPick(s, newsItems(s, m), (x) => x.w);
    if (item) {
      c.k = item.k; c.v = item.v;
      if (item.k === 'king') { c.was = s.sflags[ik(m.n, 'king')] ?? ''; s.sflags[ik(m.n, 'king')] = item.v; }
      const key = newsKey(item.k, item.v, s);
      if (key) s.sflags[ik(m.n, 'told')] = [...(s.sflags[ik(m.n, 'told')] ?? '').split(',').filter(Boolean), key].slice(-16).join(',');
    }
  } else if (k === 'chance') {
    s.flags[ik(m.n, 'chanceAt')] = now(s);
    c.good = pick(s, e.goods);
    c.x = round500(m.stake * 0.5);
    c.p = Math.round(clamp(0.55 + (stat(player(s), 'stewardship') - 8) * 0.01 + (m.regard - 50) / 500, 0.35, 0.75) * 100) / 100;
    c.fleet = OVERLAND.has(e.id) ? 'caravan' : 'fleet';
  } else if (k === 'wife') {
    c.w = pick(s, WIFE_NAMES[e.tongue ?? 'latin'] ?? WIFE_NAMES.latin);
    c.f = pick(s, [dry(e) ? 'the daughter of a caravan master of the town' : 'the daughter of a ship-owner of the town', dry(e) ? 'a widow with a house by the market' : 'a widow with a house by the harbour', `the daughter of a man who deals in ${pick(s, e.goods)}`]);
  } else if (k === 'fellow') {
    s.flags[ik(m.n, 'fellowAt')] = now(s);
    const lord = lordOf(s, e);
    c.who = pick(s, ITALIAN_NAMES);
    c.why = lord.kingly ? pick(s, [`for a debt the ${lord.crown} treasurer says he owes`, `for selling horses to the ${lord.crown} enemies`, `for striking one of the ${lord.crown} tax-gatherers`])
      : lord.roman ? pick(s, ['on a charge the governor\'s officers will drop for money', 'after a brawl with a magistrate\'s slaves', 'for a debt to a tax company that has the governor\'s ear'])
        : pick(s, ['for a debt the town\'s magistrates say he owes', 'after a brawl in the market with the magistrates\' slaves']);
    c.cost = round500(Math.max(1500, m.stake * 0.08));
    c.p = Math.round(fellowOdds(s, e) * 100) / 100;
  } else if (k === 'gift') {
    s.flags[ik(m.n, 'gift')] = 1;
    c.x = round500(Math.max(2000, m.stake * 0.12));
    c.good = pick(s, e.goods);
  } else if (k === 'old') {
    s.flags[ik(m.n, 'oldAt')] = s.year;
  }
  s.flags[ik(m.n, 'letter')] = now(s);
  c.o = rollOpening(s, 'inst', OPEN, c);
  s.pending.push({ eventId: LETTER_EVENT[k], ctx: c });
}

/** The odds of a letter on behalf of an Italian in prison: by what the king's court thinks of you, or your standing. */
function fellowOdds(s: GameState, e: Emporium): number {
  const pc = player(s);
  const p = landPower(s, e);
  const dig = Math.min(0.2, pc.dignitas / 400);
  if (p && !civicPower(POWER_DEFS[p])) return clamp(0.35 + clamp((foreignView(s, p)?.you ?? 0) / 200, -0.15, 0.25) + dig, 0.1, 0.85);
  return clamp(0.35 + dig + (pc.senator ? 0.1 : 0), 0.1, 0.85);
}

// —— his disasters ——
/** Where a dated disaster stands in this game: 'due' (its day has come: once, whoever is there), 'wait', or 'never'. */
export function cladesDue(s: GameState, d: Clades): 'due' | 'wait' | 'never' {
  const t = now(s), at = d.year * 12 + d.month;
  if (d.ok && !d.ok(s)) return t >= at ? 'never' : 'wait';
  if (d.heard) {
    if (s.flags[`fn_${d.heard}`] !== undefined) return t >= at ? 'due' : 'wait';
    return t > at + 24 ? 'never' : 'wait';
  }
  if (d.after) {
    const began = s.sflags[`hw_${d.after.war}`];
    if (began === 'missed') return 'never';
    if (began === undefined) return t > at + 48 ? 'never' : 'wait';
    if (s.sflags[`hwc_${d.after.war}_${d.after.chapter}`] !== undefined) {
      if (!d.lag) return 'due';
      const k = `inst:seen:${d.id}`;
      const seen = s.flags[k] ?? (s.flags[k] = t);
      return t >= seen + d.lag ? 'due' : 'wait';
    }
    return s.world.wars.some((w) => w.hist === d.after!.war) ? 'wait' : 'never';
  }
  return t >= at ? 'due' : 'wait';
}
/** Each dated disaster, once, in the month it falls due; a man of the house in that city is in it. */
function watchClades(s: GameState): void {
  for (const d of CLADES) {
    const k = `inst:cl:${d.id}`;
    if (s.flags[k] !== undefined) continue;
    const st = cladesDue(s, d);
    if (st === 'wait') continue;
    s.flags[k] = s.year;
    if (st === 'never') continue;
    for (const m of allMen(s)) {
      if (m.city.id !== d.city || m.dead || m.doomed) continue;
      s.flags[ik(m.n, 'doomed')] = 1;
      const c: Ctx = { n: m.n, id: m.id, d: d.id };
      // an exile living in his house there gets out with his life (the refuge of inst_refugium)
      if (s.sflags.exsAt === `town:${m.city.name}`) {
        delete s.sflags.exsAt;
        c.me = 1;
        log(s, fx.join(`${d.title}: you were living at ${m.city.name} in your exile, and got away on a fishing boat with what you could carry.`, fx.stress(s, 8)), 'bad');
      }
      s.pending.push({ eventId: 'inst_clades', ctx: c });
    }
  }
}
const cl = (c: Ctx): Clades | undefined => CLADES_BY_ID[String(c?.d)];
/** His chance to live through it if no one helps: the day's own, and the Italians he once helped hiding him. */
function liveOdds(s: GameState, m: Man | undefined, d: Clades | undefined): number {
  if (!d) return 0.3;
  let p = d.base(s);
  if (m && d.kind !== 'quake' && (m.fellow === 'paid' || m.fellow === 'freed')) p += 0.1;
  return clamp(p, 0.05, 0.9);
}
const RESCUE = 0.4;
const rescueOdds = (s: GameState, m: Man | undefined, d: Clades | undefined): number => clamp(liveOdds(s, m, d) + RESCUE, 0.05, 0.85);
const rescueCost = (m: Man | undefined): number => round500(Math.max(3000, stakeOf(m) * 0.3));
const redress = (m: Man | undefined): number => round500(stakeOf(m) * 0.5);
/** Who hears a petition for redress: the player himself on the throne, Caesar, or the Senate. */
function petitioned(s: GameState): 'self' | 'caesar' | 'senate' {
  if (s.princepsId && s.princepsId === s.playerId) return 'self';
  if (imperialNames(s) && s.princepsId && s.people[s.princepsId]?.alive) return 'caesar';
  return 'senate';
}
function petitionOdds(s: GameState, d: Clades | undefined): number {
  const who = petitioned(s);
  if (who === 'self') return 1;
  const pc = player(s);
  let p = who === 'caesar'
    ? 0.2 + clamp((s.people[s.princepsId!]?.opinion ?? 0) / 200, -0.15, 0.25) + Math.min(0.2, pc.dignitas / 500)
    : 0.15 + Math.min(0.3, pc.dignitas / 400) + (pc.senator ? 0.1 : 0) + (stat(pc, 'oratory') - 8) * 0.01;
  if (d?.by === 'rome') p *= 0.5;
  if (d?.by === 'nature') p += 0.1;
  return clamp(p, 0.05, 0.75);
}
const RESCUE_LABEL: Record<Clades['kind'], string> = {
  massacre: 'Pay whatever it takes to get him out.', sack: 'Ransom him from the slave-dealers.', pirates: 'Pay the pirates their ransom.',
  quake: 'Send men and money to dig for him.', deport: 'Send men to buy him out of the column.',
};
const SAVED: Record<Clades['kind'], string> = {
  massacre: 'Your money finds the right man: a carter hides him under a load of hides and gets him out of the city, and in the end home to Italy, alive and with nothing.',
  sack: 'Your agents find him in a slave-dealer\'s pen and buy him back.',
  pirates: 'The pirates take your money and put him ashore on a beach with his life and his tunic.',
  quake: 'Your men dig him out of the ruins of his warehouse on the third day, alive.',
  deport: 'Your men catch up with the column at a river crossing and buy him out of it.',
};
const LUCKY: Record<Clades['kind'], string> = {
  massacre: 'He lived: a Greek neighbour hid him behind the oil jars until the killing was over.',
  sack: 'He got away in a fishing boat as the town burned.',
  pirates: 'The pirates let him go when they saw he was not worth a ransom.',
  quake: 'He was dug out alive on the fourth day.',
  deport: 'He slipped out of the column one night and made his way back to Roman country.',
};
/** How he lived through it on his own; a town with no harbour has no fishing boat to get away in. */
const luckyIn = (d: Clades): string => (d.kind === 'sack' && DRY.has(d.city) ? 'He got out over the wall at night as the town burned.' : LUCKY[d.kind]);
const DEAD: Record<Clades['kind'], string> = {
  massacre: 'He is among the dead.', sack: 'He was killed in the sack.', pirates: 'He died in the hold of a pirate ship.',
  quake: 'He was found dead in the ruins of his warehouse.', deport: 'He was carried off with the rest, and no word of him ever comes back.',
};
const DIED_IN: Record<Clades['kind'], string> = {
  massacre: 'in the killing of the Italians', sack: 'when the town was sacked', pirates: 'when pirates raided it',
  quake: 'in the earthquake', deport: 'when its people were carried off',
};
/** Throw for his life, end his time abroad, and queue what follows: his return, or his death's aftermath. */
function fate(s: GameState, m: Man, d: Clades, p: number, how: 'rescue' | 'petition' | 'off', parts: string[]): string {
  const lives = rand(s) < p;
  const earned = s.flags[ik(m.n, 'earned')] ?? 0;
  const base: Ctx = { name: m.name, city: m.city.id, wife: m.wife ?? '', son: m.son ?? '', sonAge: sonAge(s, m) ?? 0 };
  if (lives && how === 'off') {
    endMan(s, m, 'lost');
    return fx.join(...parts, `${luckyIn(d)} Word comes that he has gone to Puteoli to start again. He does not write to you.`);
  }
  if (lives) {
    endMan(s, m, 'home');
    s.pending.push({ eventId: 'inst_home', ctx: { ...base, how: 'clades', d: d.id, rich: earned >= m.stake ? 1 : 0 } });
    return fx.join(...parts, how === 'rescue' ? SAVED[d.kind] : luckyIn(d));
  }
  endMan(s, m, 'killed');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${m.name}, freedman of the house, died at ${m.city.name} ${DIED_IN[d.kind]}.`);
  s.pending.push({ eventId: 'inst_mors', ctx: { ...base, how: 'clades' } });
  return fx.join(...parts, DEAD[d.kind]);
}

// —— his king's war with Rome ——
const FLEE_ODDS = 0.85;
const passageCost = (m: Man | undefined): number => round500(Math.max(2000, stakeOf(m) * 0.15));
const passageOdds = (m: Man | undefined): number => clamp(0.65 + ((m?.regard ?? 60) >= 70 ? 0.1 : 0), 0.05, 0.9);
function warWatch(s: GameState, m: Man): void {
  const land = landPower(s, m.city);
  const war = !!land && atWarWithRome(s, land);
  if (m.held && !war) {
    delete s.flags[ik(m.n, 'held')];
    delete s.flags[ik(m.n, 'bellum')];
    s.flags[ik(m.n, 'wasHeld')] = s.year;
    log(s, `The war is over: ${m.name}, ${whose(s, m)}, is let go at ${m.city.name} and opens his warehouse again.`, 'good');
    return;
  }
  if (!war) { delete s.flags[ik(m.n, 'bellum')]; return; }
  if (m.held || s.flags[ik(m.n, 'bellum')]) return;
  s.flags[ik(m.n, 'bellum')] = 1;
  s.pending.push({ eventId: 'inst_bellum', ctx: { n: m.n, id: m.id, p: land! } });
}
/** Leave him held until the peace. */
const hold = (s: GameState, m: Man): void => { s.flags[ik(m.n, 'held')] = 1; };

// —— the year's accounts, his old age and his death ——
const BAD = ['a ship lost at sea with half the stock', 'a debtor who ran off owing more than the year\'s profit', 'prices that fell the week before the fleet came in', 'a fire in the warehouse by the harbour'];
const BAD_DRY = ['a caravan robbed on the road with half the stock', 'a debtor who ran off owing more than the year\'s profit', 'prices that fell the week before the caravans came in', 'a fire in the warehouse by the market'];
/** What more of your money he could use at his city. */
const room = (m: Man): number => Math.max(0, m.city.stake * INST.most - m.stake);
/** Money put into his business, as much as it can use: what was put in. */
function putIn(s: GameState, m: Man, amt: number): number {
  const put = Math.min(room(m), amt);
  s.flags[ik(m.n, 'stake')] = m.stake + put;
  return put;
}
function accounts(s: GameState, m: Man): void {
  if (m.held) {
    if (chance(s, INST.heldDeath)) dies(s, m, 'held');
    return;
  }
  if (now(s) - m.since < INST.firstAccounts) return;
  const t = timesAt(s, m.city);
  const full = goodYear(s, m);
  const good = rand(s) < yearOdds(s, m);
  const amt = good ? Math.round(full * (0.85 + rand(s) * 0.3)) : Math.round(full * INST.badYear);
  s.flags[ik(m.n, 'earned')] = (s.flags[ik(m.n, 'earned')] ?? 0) + amt;
  s.flags[ik(m.n, 'last')] = amt; s.flags[ik(m.n, 'lastAt')] = s.year;
  // the first accounts are a scene: what is to be done with the money, this year and after (R893)
  if (!s.flags[ik(m.n, 'shown')]) { s.flags[ik(m.n, 'shown')] = 1; s.pending.push({ eventId: 'inst_rationes', ctx: { n: m.n, id: m.id, x: amt, good: good ? 1 : 0 } }); return; } // …and he is alive to ask it
  if (s.flags[ik(m.n, 'keep')] && room(m) > 0) { const put = putIn(s, m, amt); log(s, `${m.name} writes up the year at ${m.city.name}: ${den(amt)} of profit${put < amt ? `, of which ${den(put)}` : ''} stays in the business, as you told him${put < amt ? `; the rest comes home: ${fx.money(s, amt - put)}` : ''}. His stake is ${den(s.flags[ik(m.n, 'stake')] ?? m.stake)} now.`, good ? 'good' : 'info'); }
  else log(s, good
    ? `${m.name} sends the year's accounts from ${m.city.name}: ${fx.money(s, amt)}${t.why.length ? `, less than in peace (${t.why.join(', ')})` : ''}.`
    : `A bad year at ${m.city.name}: ${pick(s, dry(m.city) ? BAD_DRY : BAD)}. ${m.short} sends what is left: ${fx.money(s, amt)}.`, good ? 'good' : 'info');
  const a = ageOf(s, m);
  if (chance(s, a < 55 ? 0.01 : clamp(0.02 + (a - 55) * 0.012, 0, 0.6))) dies(s, m, 'old');
}
/** He dies at his city: of age (his son may carry on), or in a king's prison. */
function dies(s: GameState, m: Man, how: 'old' | 'held'): void {
  const born = (sonAge(s, m) ?? -1) >= 0;
  const base: Ctx = { name: m.name, city: m.city.id, wife: m.wife ?? '', son: born ? m.son ?? '' : '', sonAge: sonAge(s, m) ?? 0, age: ageOf(s, m) };
  if (how === 'old' && ageOf(s, m) < 60) base.cause = pick(s, ['of a fever that went through the town', 'of a fall on the stairs of his own warehouse', 'of a flux of the bowels, in four days', 'of a wound that festered, from a brawl over a debt']);
  if (how === 'old' && m.son && sonOfAge(s, m)) {
    s.flags[ik(m.n, 'dead')] = 1;
    s.pending.push({ eventId: 'inst_heir', ctx: { n: m.n, id: m.id } });
    return;
  }
  if (how === 'old') {
    const back = Math.round(m.stake * INST.windUp);
    log(s, `${m.name}, ${whose(s, m)}, has died at ${m.city.name} at ${ageOf(s, m)}. His partners wind up the business and send the stake home: ${fx.money(s, back)}.`, 'family');
    endMan(s, m, 'died');
  } else {
    log(s, `${m.name}, ${whose(s, m)}, has died in prison at ${m.city.name}, held there in Rome's war.`, 'bad');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${m.name}, freedman of the house, died a prisoner at ${m.city.name}.`);
    endMan(s, m, 'killed');
  }
  s.pending.push({ eventId: 'inst_mors', ctx: { ...base, how } });
}
/** His son takes his place: a new man in the same slot, with the same stake. */
function successor(s: GameState, m: Man): string {
  const son = m.son ?? `${m.name.split(' ').slice(0, 2).join(' ')} ${SON_NAMES[0]}`;
  const id = (s.flags['inst:serial'] ?? 0) + 1;
  s.flags['inst:serial'] = id;
  const keep = { stake: m.stake, house: m.house, gen: m.gen + 1, born: m.sonBorn ?? s.year - 20, city: m.city.id, pat: s.playerId };
  recordPast(s, m, 'son');
  clearSlot(s, m.n);
  const f = (k: string, v: number) => { s.flags[ik(m.n, k)] = v; };
  f('id', id); f('since', now(s)); f('house', keep.house); f('stake', keep.stake); f('born', keep.born); f('regard', 65); f('gen', keep.gen); f('letter', now(s)); f('earned', 0);
  s.sflags[ik(m.n, 'city')] = keep.city;
  s.sflags[ik(m.n, 'name')] = son;
  s.sflags[ik(m.n, 'pat')] = keep.pat;
  const land = landPower(s, m.city);
  const king = land ? rulerNow(s, land) : undefined;
  if (king) s.sflags[ik(m.n, 'king')] = king;
  return `${son} takes up his father's business at ${m.city.name}, with his father's stake (${den(keep.stake)}) and his father's seal.`;
}

// —— the month ——
/** A letter waits while one of his scenes is still unread, or while the month already brings three. */
const crowded = (s: GameState): boolean => s.pending.length >= 3 || s.pending.some((p) => p.eventId.startsWith('inst_'));
/** Wire into turn.ts after the world's news (engine/foreign.ts) and the great wars: the dated disasters, each man's
 *  war, his October accounts and his death, and his letters (one at a time, never while another of his waits). */
export function institorMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  watchClades(s);
  for (const n of SLOTS) {
    const m = manIn(s, n);
    if (!m) { if (s.sflags[ik(n, 'city')]) clearSlot(s, n); continue; }
    if (m.doomed) { if (!s.pending.some((p) => p.eventId === 'inst_clades' && Number(p.ctx?.n) === n)) delete s.flags[ik(n, 'doomed')]; continue; }
    if (m.dead) { if (!s.pending.some((p) => p.eventId === 'inst_heir' && Number(p.ctx?.n) === n)) s.pending.push({ eventId: 'inst_heir', ctx: { n, id: m.id } }); continue; }
    warWatch(s, m);
    if (s.month === INST.accounts) accounts(s, m);
    const live = manIn(s, n);
    if (!live || live.dead || live.held || s.pending.some((p) => p.eventId.startsWith('inst_'))) continue;
    // his first letter always comes, and he is never silent for much more than a year, whatever else is going on (R893)
    const quiet = now(s) - (s.flags[ik(n, 'letter')] ?? live.since), unheard = (s.flags[ik(n, 'letter')] ?? live.since) <= live.since && live.gen === 1;
    if (unheard ? quiet >= INST.firstWord : quiet >= Math.max(INST.silence, sceneNums(s, 'agents').gap + 2)) { queueLetter(s, live, unheard ? 'news' : letterKind(s, live)); continue; }
    if (crowded(s)) continue;
    const often = sceneNums(s, 'agents'); // the player's setting (engine/sceneRules.ts)
    if (now(s) - (s.flags[ik(n, 'letter')] ?? live.since) < often.gap || !chance(s, often.chance)) continue;
    const kind = letterKind(s, live);
    // a letter with nothing new in it comes half as often
    if (kind === 'news' && newsItems(s, live).length === 1 && chance(s, INST.quietSkip)) continue;
    queueLetter(s, live, kind);
  }
  offerRefuge(s);
}

// —— a refuge in exile ——
/** The man who could take in his patron's exile: trading, not held, in a city not at war with Rome. */
function refugeMan(s: GameState): Man | undefined {
  return liveMen(s).find((m) => { const p = landPower(s, m.city); return !m.held && !(p && atWarWithRome(s, p)); });
}
function offerRefuge(s: GameState): void {
  if (!player(s).exiled || crowded(s)) return;
  const m = refugeMan(s);
  if (!m || !refugeOpen(s)) return;
  const ex = s.flags.refugeExileAt;
  if (ex === undefined || s.flags['inst:refuge'] === ex) return;
  s.flags['inst:refuge'] = ex;
  s.pending.push({ eventId: 'inst_refugium', ctx: { n: m.n, id: m.id } });
}

// —— the scenes ——
/** His offer of a cargo, in three ways of putting it: the goods, the fleet or caravan, the sum, and where he would buy. */
const PITCH: ((good: string, fleet: string, sum: string, where: string) => string)[] = [
  (g, f, x) => `There is a whole cargo of ${g} to be had before the ${f} comes in, if I can find ${x} more than I hold. If it comes off, I send you back twice what you send me. If it does not, the money is gone, and I will not pretend otherwise.`,
  (g, f, x) => `A partner of mine is selling his share in a cargo of ${g} for ${x}, and he must have it before the ${f} comes in. If it comes in safe, your money comes back to you twice over. If not, it is gone, and I will not dress it up.`,
  (g, f, x, w) => `The ${f} brings ${g.replace(/^the /, '')} next month, and the man who buys ${w} before the others hear of it doubles his money. I need ${x} more than I hold. It is a gamble, patron: double, or nothing at all.`,
];
const WRITE_BACK = 4, GIFT = 300, GIFT_REGARD = 8;
const WED_GIFT = 1000, WED_REGARD = 10, WED_REFUSE = -10;
const FREE_REGARD = 15, FREE_REFUSE = -8, FREE_LOYALTY = 3;
const TOMB = 500, WIDOW = 1500, FARM = 3000;
const windOf = (m: Man | undefined): number => Math.round(stakeOf(m) * INST.windUp);
const cityName = (c: Ctx): string => EMPORIUM_BY_ID[String(c?.city)]?.name ?? 'his city';

const EV: Record<string, EventDef> = {
  inst_rationes: {
    id: 'inst_rationes', image: '🧾', title: (s, c) => { const m = manOf(s, c); return m ? `The First Money from ${m.city.name}` : 'The First Money from Abroad'; },
    valid: (s, c) => !!manOf(s, c),
    text: (s, c) => {
      const m = manOf(s, c); if (!m) return 'The accounts have come.';
      return `The last ${dry(m.city) ? 'caravan' : 'ship'} of the year brings a box with your seal on it, and ${m.short}'s accounts on top. He has put down everything, even the lamp oil. ${Number(c.good) ? `When it is all counted there are ${den(Number(c.x))} for you.` : `It has been a bad year, and he says so in the first line. There are ${den(Number(c.x))} for you.`}\n\n"Shall I send it every October," he asks at the bottom, "or would you have me put it to work?"`;
    },
    options: [
      { label: 'Send it home, this year and every year.', hint: (_s, c) => `+${den(Number(c.x))} now, and the year's profit each October. You can change it on your Estates page.`,
        effect: (s, c) => fx.join('You write "home", and sign it. The box goes under your bed', fx.money(s, Number(c.x))) },
      { label: 'Leave it in the business.', hint: (s, c) => { const m = manOf(s, c); return m ? `His stake grows by ${den(Math.min(room(m), Number(c.x)))} to ${den(m.stake + Math.min(room(m), Number(c.x)))}, and a good year brings more. So each October, until you say otherwise on your Estates page.` : ''; },
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; const put = putIn(s, m, Number(c.x)); s.flags[ik(m.n, 'keep')] = 1; return fx.join(`The box goes back as it came. ${m.short} has the money in ${m.city.goods[0]} before the week is out`, put < Number(c.x) ? fx.money(s, Number(c.x) - put) : '', `his stake +${den(put)}`, regard(s, m, 2)); } },
      { label: 'Send it home, less a tenth for him.', hint: (_s, c) => `+${den(Math.round(Number(c.x) * 0.9))} now, and the year's profit each October. His regard +10: a man who is well thought of has better years.`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; return fx.join('He writes back that he has bought a chair. He had been sitting on a jar', fx.money(s, Math.round(Number(c.x) * 0.9)), regard(s, m, 10)); } },
    ],
  },
  inst_letter: {
    id: 'inst_letter', image: '✉', title: titleOf,
    valid: (s, c) => !!manOf(s, c),
    text: (s, c) => { const m = manOf(s, c); return m ? letterText(s, c, `"${newsLine(s, m, c)}"`) : 'A letter from your man abroad.'; },
    options: [
      { label: 'Write back with the news of Rome.', labelFn: (s, c) => { const m = manOf(s, c); return m && hisProvince(s, m) ? 'Sit down with him, and tell him the news of Rome.' : s.player.inRome ? 'Write back with the news of Rome.' : 'Write back with what news you have.'; }, hint: () => `His regard +${WRITE_BACK}.`,
        effect: (s, c) => { const m = manOf(s, c); return m ? fx.join(hisProvince(s, m) ? 'You talk until the lamp wants oil. He asks after streets that you had forgotten, and wants to know what a loaf costs in each.' : s.player.inRome ? 'You write him three pages of Rome: the Forum, the prices, who is up and who is down.' : 'You write him a page: where you are, what corn costs there, and what has come from Rome, which is old.', regard(s, m, WRITE_BACK)) : ''; } },
      { label: 'Send a gift for his household gods.', hint: () => `−${den(GIFT)}. His regard +${GIFT_REGARD}.`,
        effect: (s, c) => { const m = manOf(s, c); return m ? fx.join(fx.money(s, -GIFT), hisProvince(s, m) ? 'You give him a purse and a silver lamp for his household shrine. He carries the lamp himself.' : `A purse and a silver lamp for his household shrine go out with the next ${dry(m.city) ? 'caravan' : 'ship'}.`, regard(s, m, GIFT_REGARD)) : ''; } },
    ],
  },
  inst_chance: {
    id: 'inst_chance', image: '🏺', title: titleOf,
    valid: (s, c) => !!manOf(s, c),
    text: (s, c) => { const m = manOf(s, c); return letterText(s, c, `Then business. "${PITCH[rolled(c, 'q', PITCH.length, m?.id ?? 0)](String(c.good || 'goods'), String(c.fleet || 'fleet'), den(Number(c.x) || 10_000), quay(m?.city))}"`); },
    options: [
      { label: 'Send him the money.',
        hint: (_s, c) => { const x = Number(c.x) || 10_000; return `−${den(x)} now. ${pct(Number(c.p) || 0.6)}: he sends back ${den(2 * x)}; else the money is lost. His regard +3 either way.`; },
        blocked: (s, c) => (s.player.money < (Number(c.x) || 10_000) ? `You cannot raise ${den(Number(c.x) || 10_000)}.` : null),
        effect: (s, c) => {
          const m = manOf(s, c);
          if (!m) return '';
          const x = Number(c.x) || 10_000;
          const out = [fx.money(s, -x)];
          if (rand(s) < (Number(c.p) || 0.6)) {
            s.sflags[ik(m.n, 'chance')] = 'won';
            out.push(`The cargo comes in and sells in a week. ${m.short} sends back twice your money: ${fx.money(s, 2 * x)}`);
          } else {
            s.sflags[ik(m.n, 'chance')] = 'lost';
            out.push(`${String(c.fleet) === 'caravan' ? 'Raiders fall on the caravan on the road' : 'The ship carrying the cargo is lost off the coast'}, and your money with it. ${m.short} writes three pages of apology.`);
          }
          return fx.join(...out, regard(s, m, 3));
        } },
      { label: 'Tell him to keep to the business he knows.', hint: () => 'Nothing ventured. His regard −2.',
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'chance')] = 'no'; return fx.join('He does as you say, and lets the cargo go to a Syrian.', regard(s, m, -2)); } },
    ],
  },
  inst_wife: {
    id: 'inst_wife', image: '💍', title: titleOf,
    valid: (s, c) => { const m = manOf(s, c); return !!m && !m.wife; },
    text: (s, c) => letterText(s, c, `Then, at the very end, the real matter. He wants to marry ${String(c.w || 'a woman of the town')}, ${String(c.f || 'the daughter of a ship-owner of the town')}, and asks your leave, as a freedman should. "It would tie me to this place for good, and your business with me."`),
    options: [
      { label: 'Give your blessing, and a wedding gift.', hint: () => `−${den(WED_GIFT)}. His regard +${WED_REGARD}; he marries and settles there for good (his accounts +5%, and a son of his may carry on the business one day).`,
        effect: (s, c) => {
          const m = manOf(s, c);
          if (!m) return '';
          const w = String(c.w || 'his bride');
          s.sflags[ik(m.n, 'wife')] = w;
          s.flags[ik(m.n, 'wed')] = s.year;
          s.flags[ik(m.n, 'sonBorn')] = s.year + randInt(s, 1, 3);
          s.sflags[ik(m.n, 'son')] = `${m.name.split(' ').slice(0, 2).join(' ')} ${pick(s, SON_NAMES)}`;
          return fx.join(fx.money(s, -WED_GIFT), `${m.short} marries ${w} with your gift on the table and your name in the toasts.`, regard(s, m, WED_REGARD));
        } },
      { label: 'Refuse: he is your freedman, and owes you that much.', hint: () => `His regard ${WED_REFUSE < 0 ? '−' : '+'}${Math.abs(WED_REFUSE)}. He stays unmarried.`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'nowife')] = String(c.w || 'the woman'); s.flags[ik(m.n, 'nowifeAt')] = now(s); return fx.join('He obeys. His next letter is shorter than usual.', regard(s, m, WED_REFUSE)); } },
    ],
  },
  inst_free: {
    id: 'inst_free', image: '🕊', title: titleOf,
    valid: (s, c) => { const m = manOf(s, c); return !!m && !m.free; },
    text: (s, c) => letterText(s, c, 'He comes to it at last: he asks to be released from the services a freedman owes his patron, and to keep a larger share of what he makes. "I would still be yours in everything that matters, but as a partner, not a servant."'),
    options: [
      { label: 'Release him: let him be his own man.', hint: () => `His regard +${FREE_REGARD}; your share of his profit falls by a quarter (his accounts −${Math.round((1 - INST.freeShare) * 100)}%). Your freedmen take note (their loyalty +${FREE_LOYALTY}).`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'free')] = 'yes'; s.flags[ik(m.n, 'freeAt')] = now(s); return fx.join(`You write the release in your own hand and seal it. ${m.short} has it read aloud ${quay(m.city)}.`, regard(s, m, FREE_REGARD), freedmen(s, FREE_LOYALTY)); } },
      { label: 'Refuse: what he has, he has from your house.', hint: () => `His regard −${Math.abs(FREE_REFUSE)}. Your share stays as it is.`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'free')] = 'no'; return fx.join('He takes it well, in writing.', regard(s, m, FREE_REFUSE)); } },
    ],
  },
  inst_fellow: {
    id: 'inst_fellow', image: '⛓', title: titleOf,
    valid: (s, c) => { const m = manOf(s, c); return !!m && !m.fellow; },
    text: (s, c) => {
      const m = manOf(s, c);
      const lord = m ? lordOf(s, m.city) : undefined;
      const jail = m && yourPrison(s, m) ? 'your own prison' : lord?.kingly || lord?.roman ? `the ${lord.crown} prison` : 'the town prison';
      return letterText(s, c, `Then trouble. ${String(c.who || 'An Italian trader')}, an Italian trader there, has been thrown into ${jail} ${String(c.why || 'for a debt')}, and the Italians of the town have asked ${m?.short ?? 'him'} to ask you.`);
    },
    options: [
      { label: 'Pay what it takes to get him out.', hint: (_s, c) => `−${den(Number(c.cost) || 1500)}. He is freed: Clients +1, and the Italians there remember it. His regard +3.`,
        blocked: (s, c) => (s.player.money < (Number(c.cost) || 1500) ? `You cannot raise ${den(Number(c.cost) || 1500)}.` : null),
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'fellow')] = 'paid'; s.sflags[ik(m.n, 'who')] = String(c.who || 'the Italian'); return fx.join(fx.money(s, -(Number(c.cost) || 1500)), `${String(c.who || 'The Italian')} walks out into the sun and goes straight to the tavern.`, fx.clients(s, 1), regard(s, m, 3)); } },
      { label: 'Write on his behalf.', labelFn: (s, c) => { const m = manOf(s, c); const lord = m ? lordOf(s, m.city) : undefined; return m && yourPrison(s, m) ? 'Have him brought before you, and let him go.' : lord?.kingly ? `Write to ${lord.who} on his behalf.` : lord?.roman ? 'Write to the governor on his behalf.' : 'Write to the town\'s magistrates on his behalf.'; },
        hint: (s, c) => (manOf(s, c) && yourPrison(s, manOf(s, c)!) ? 'He is freed (Clients +1): it is your prison' : onThrone(s) ? 'He is freed (Clients +1): it is your name on the letter' : `${pct(Number(c.p) || 0.4)}: he is freed (Clients +1); else he stays where he is, and your letter is wasted credit (Influence −2).`),
        effect: (s, c) => {
          const m = manOf(s, c);
          if (!m) return '';
          s.sflags[ik(m.n, 'who')] = String(c.who || 'the Italian');
          if (onThrone(s)) { s.sflags[ik(m.n, 'fellow')] = 'freed'; return fx.join(`Two lines, and your seal. It is read standing up. By noon he is out, washed, and in a borrowed cloak, being asked by the best people in ${m.city.name} whether he has been comfortable. He sold you some rope once, it turns out. He hardly remembers it himself.`, fx.clients(s, 1)); }
          if (yourPrison(s, m)) { s.sflags[ik(m.n, 'fellow')] = 'freed'; return fx.join('He is brought up blinking. You ask the jailer who sent him down there, and it was you, last month, in a list. You sign another list.', fx.clients(s, 1)); }
          if (rand(s) < (Number(c.p) || 0.4)) { s.sflags[ik(m.n, 'fellow')] = 'freed'; return fx.join('Your letter is read, and the prison door opens.', fx.clients(s, 1)); }
          s.sflags[ik(m.n, 'fellow')] = 'failed';
          return fx.join('Your letter is read and filed. He stays where he is.', fx.influence(s, -2));
        } },
      { label: 'Tell him to stay out of it.', hint: () => 'No cost. His regard −3, and the Italians there take note.',
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; s.sflags[ik(m.n, 'fellow')] = 'left'; s.sflags[ik(m.n, 'who')] = String(c.who || 'the Italian'); return fx.join(`He does as he is told. The Italians ${quay(m.city)} stop greeting him.`, regard(s, m, -3)); } },
    ],
  },
  inst_gift: {
    id: 'inst_gift', image: '💰', title: titleOf,
    valid: (s, c) => !!manOf(s, c),
    text: (s, c) => { const m = manOf(s, c); return letterText(s, c, `${m?.who ?? 'The Italian you got out of prison'} has done well since you got him out of prison, and has sent a gift by ${m ? `the hand of ${m.short}` : 'his hand'}: ${String(c.good || 'goods')} to the value of ${den(Number(c.x) || 2000)}, and his thanks.`); },
    options: [
      { label: 'Accept it with thanks.', hint: (_s, c) => `+${den(Number(c.x) || 2000)}.`, effect: (s, c) => fx.join(fx.money(s, Number(c.x) || 2000), 'A favour done abroad comes home.') },
    ],
  },
  inst_old: {
    id: 'inst_old', image: '🕯', title: titleOf,
    valid: (s, c) => !!manOf(s, c),
    text: (s, c) => {
      const m = manOf(s, c);
      if (!m) return 'A letter from your man abroad.';
      return letterText(s, c, `"I am ${ageOf(s, m)} years old, patron," he writes, "and I have kept your accounts at ${m.city.name} for ${yearsWord(yearsThere(s, m))}. ${m.son && sonOfAge(s, m) ? `My son ${shortOf(m.son)} knows the business as well as I do.` : 'I would like to see Italy again before I die.'}"`);
    },
    options: [
      { label: 'Bring him home to end his days in Italy.', hint: (s, c) => `+${den(windOf(manOf(s, c)))} (the stake, less the cost of winding up); he comes home and joins your clients (Clients +1).`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; const back = windOf(m); endMan(s, m, 'home'); return fx.join(fx.money(s, back), `${m.short} sells up and comes home to a small house near yours.`, fx.clients(s, 1)); } },
      { label: 'Let his son take up the business now.', labelFn: (s, c) => { const m = manOf(s, c); return m?.son ? `Let ${shortOf(m.son)} take up the business now.` : 'Let his son take up the business now.'; },
        hidden: (s, c) => { const m = manOf(s, c); return !m || !sonOfAge(s, m); },
        blocked: (s, c) => { const m = manOf(s, c); return !m || !sonOfAge(s, m) ? 'He has no son of age.' : null; },
        hint: (s, c) => `His son takes his place, and the stake (${den(stakeOf(manOf(s, c)))}) stays where it is. He comes home and joins your clients (Clients +1).`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; return fx.join(successor(s, m), `${m.short} comes home to a small house near yours.`, fx.clients(s, 1)); } },
      { label: 'Ask him to stay on a few years more.', hint: () => 'His regard −5; the accounts go on.',
        effect: (s, c) => { const m = manOf(s, c); return m ? fx.join('He stays, as he always has.', regard(s, m, -5)) : ''; } },
    ],
  },
  inst_clades: {
    id: 'inst_clades', image: '🔥', title: (_s, c) => cl(c)?.title ?? 'Bad News from Abroad',
    valid: (s, c) => !!manOf(s, c) && !!cl(c),
    text: (s, c) => {
      const d = cl(c), m = manOf(s, c);
      if (!d || !m) return 'Bad news from abroad.';
      return `${d.text(s)} Of ${m.name}, ${whose(s, m)} at ${m.city.name} for ${yearsWord(Math.max(1, yearsThere(s, m)))}, there is no word yet. Whatever has become of him, the stake went with the warehouse.${Number(c.me) === 1 ? ' You yourself got out of the town with your life and little else.' : ''}`;
    },
    options: [
      { label: 'Pay to get him out.', labelFn: (_s, c) => RESCUE_LABEL[cl(c)?.kind ?? 'massacre'],
        hint: (s, c) => { const m = manOf(s, c), d = cl(c); return `−${den(rescueCost(m))}. He lives: ${pct(rescueOdds(s, m, d))} (${pct(liveOdds(s, m, d))} if you do nothing).`; },
        blocked: (s, c) => (s.player.money < rescueCost(manOf(s, c)) ? `You cannot raise ${den(rescueCost(manOf(s, c)))}.` : null),
        effect: (s, c) => { const m = manOf(s, c), d = cl(c); if (!m || !d) return ''; return fate(s, m, d, rescueOdds(s, m, d), 'rescue', [fx.money(s, -rescueCost(m))]); } },
      { label: 'Ask the Senate for redress.',
        labelFn: (s, c) => { const who = petitioned(s); return who === 'self' ? 'Order the losses made good.' : who === 'caesar' ? (cl(c)?.by === 'nature' ? 'Ask Caesar for help to rebuild.' : 'Petition Caesar for redress.') : 'Ask the Senate for redress.'; },
        hint: (s, c) => {
          const m = manOf(s, c), d = cl(c), r = redress(m);
          if (petitioned(s) === 'self') return `Certain: +${den(r)} (half his stake), from the treasury. He lives: ${pct(liveOdds(s, m, d))}.`;
          return `${pct(petitionOdds(s, d))}: +${den(r)} (half his stake) made good; else −3 Influence. He lives: ${pct(liveOdds(s, m, d))}.`;
        },
        effect: (s, c) => {
          const m = manOf(s, c), d = cl(c);
          if (!m || !d) return '';
          const r = redress(m), who = petitioned(s);
          const parts: string[] = [];
          if (who === 'self') { adjustWorld(s, 'treasury', -r); parts.push('You order it, and the treasury pays.', fx.money(s, r)); }
          else if (rand(s) < petitionOdds(s, d)) parts.push(`${who === 'caesar' ? 'Caesar hears your petition, and the losses are made good:' : 'The Senate hears you, and votes the losses made good:'} ${fx.money(s, r)}`);
          else parts.push(who === 'caesar' ? 'Your petition goes unanswered.' : 'The Senate hears you out and moves on to other business.', fx.influence(s, -3));
          return fate(s, m, d, liveOdds(s, m, d), 'petition', parts);
        } },
      { label: 'Write him off.',
        hint: (s, c) => `No cost, and no help. Clients −2, and your freedmen take note (their loyalty −5). He lives: ${pct(liveOdds(s, manOf(s, c), cl(c)))}.`,
        effect: (s, c) => { const m = manOf(s, c), d = cl(c); if (!m || !d) return ''; return fate(s, m, d, liveOdds(s, m, d), 'off', [fx.clients(s, -2), freedmen(s, -5)]); } },
    ],
  },
  inst_bellum: {
    id: 'inst_bellum', image: '⛓', title: (s, c) => `War with ${peopleOf(s, String(c?.p))}`,
    valid: (s, c) => { const m = manOf(s, c); return !!m && !m.held && atWarWithRome(s, String(c.p)); },
    text: (s, c) => {
      const m = manOf(s, c);
      if (!m) return 'War, and your man abroad is on the wrong side of it.';
      const lord = lordOf(s, m.city);
      return `Rome is at war with ${peopleOf(s, String(c.p))}, and ${m.name}, ${whose(s, m)}, is at ${m.city.name}, on the wrong side of it. A letter comes out with ${dry(m.city) ? 'a caravan that was let through' : 'a ship\'s master who was let sail'}: ${lord.who} ${lord.kingly ? 'has' : 'have'} ordered every Italian in the city held and their goods sealed. "I can still buy a passage, if you send the money," ${m.short} writes, "or sit tight and hope the war is short. Or I can run tonight and leave everything."`;
    },
    options: [
      { label: 'Buy him a passage out.',
        hint: (s, c) => { const m = manOf(s, c); return `−${den(passageCost(m))}. ${pct(passageOdds(m))}: he gets out with half the stake (+${den(Math.round(stakeOf(m) / 2))}); else he is caught and held, and the money is lost.`; },
        blocked: (s, c) => (s.player.money < passageCost(manOf(s, c)) ? `You cannot raise ${den(passageCost(manOf(s, c)))}.` : null),
        effect: (s, c) => {
          const m = manOf(s, c);
          if (!m) return '';
          const out = [fx.money(s, -passageCost(m))];
          if (rand(s) < passageOdds(m)) {
            const half = Math.round(m.stake / 2);
            const earned = s.flags[ik(m.n, 'earned')] ?? 0;
            endMan(s, m, 'fled');
            s.pending.push({ eventId: 'inst_home', ctx: { name: m.name, city: m.city.id, how: 'war', rich: earned >= m.stake ? 1 : 0 } });
            return fx.join(...out, `He gets out ${dry(m.city) ? 'with a caravan' : 'on a grain ship'} at night, with half the stock sold in a hurry: ${fx.money(s, half)}`);
          }
          hold(s, m);
          return fx.join(...out, dry(m.city) ? 'The caravan master takes the money and gives him up at the gate. He is held with the others.' : 'The captain takes the money and gives him up on the quay. He is held with the others.');
        } },
      { label: 'Tell him to sit tight.', hint: () => `He is held until the peace: no accounts while the war lasts, and each year he may die in prison (${pct(INST.heldDeath)}).`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; hold(s, m); return `${m.short} shuts his warehouse and waits for the peace with the other Italians.`; } },
      { label: 'Tell him to run, and leave everything.', hint: (s, c) => `The stake (${den(stakeOf(manOf(s, c)))}) is lost. He gets out: ${pct(FLEE_ODDS)}; else he is caught and held.`,
        effect: (s, c) => {
          const m = manOf(s, c);
          if (!m) return '';
          if (rand(s) < FLEE_ODDS) {
            const earned = s.flags[ik(m.n, 'earned')] ?? 0;
            endMan(s, m, 'fled');
            s.pending.push({ eventId: 'inst_home', ctx: { name: m.name, city: m.city.id, how: 'war', rich: earned >= m.stake ? 1 : 0 } });
            const lord = lordOf(s, m.city);
            return `He walks out of the town at dusk with his seal and his tunic, and leaves the rest to ${lord.kingly ? `the ${lord.crown.slice(0, -2)}` : 'whoever wants it'}.`;
          }
          hold(s, m);
          return 'He is caught at the gate and held with the others.';
        } },
    ],
  },
  inst_home: {
    id: 'inst_home', image: '⛵', title: (_s, c) => `${shortOf(String(c?.name || 'Your freedman'))} Comes Home`,
    text: (_s, c) => {
      const name = String(c?.name || 'your freedman'), city = cityName(c);
      const d = CLADES_BY_ID[String(c?.d)];
      const inland = dry(EMPORIUM_BY_ID[String(c?.city)]);
      const tale = String(c?.how) === 'war' ? (inland ? 'the guards at the gate, the caravan master who took the money, the road at night with no lamp' : 'the guards on the quay, the captain who took the money, the crossing at night with no lamp')
        : d?.kind === 'massacre' ? 'the knock on the door at dawn, the neighbour who hid him behind the oil jars, the bodies in the street when he came out'
          : d?.kind === 'sack' ? `${inland ? 'the soldiers at the gate' : 'the sails on the horizon'}, the smoke, the slave-dealer's pen where he waited for a buyer`
            : d?.kind === 'pirates' ? 'the black ships at dawn, the weeks chained in a hold, the beach where they put him ashore'
              : d?.kind === 'quake' ? 'the roar in the dark, the beam across his legs, the voices of the men who dug'
                : 'the long column on the road east, the night he slipped away, the shepherds who fed him';
      return `${name} stands in your atrium, thinner and older, and tells the tale of how he got out of ${city}: ${tale}. ${Number(c?.rich) === 1 ? `He has money put by from his years there, and a name in every ${inland ? 'market' : 'harbour'}.` : 'He has nothing left but his name and his gratitude.'}`;
    },
    options: [
      { label: 'Take him among your clients.',
        hint: (_s, c) => (Number(c?.rich) === 1 ? 'Clients +3 and Influence +2: a man of means, he stands among your clients.' : 'Clients +1.'),
        effect: (s, c) => (Number(c?.rich) === 1 ? fx.join('He is at your door every morning, in a better toga than yours.', fx.clients(s, 3), fx.influence(s, 2)) : fx.join('He is at your door every morning.', fx.clients(s, 1))) },
      { label: 'Give him a farm and his rest.', hint: () => `−${den(FARM)}. Your freedmen take note (their loyalty +5), and the city hears of it: Popularity +1.`,
        effect: (s) => fx.join(fx.money(s, -FARM), 'He takes a farm in the hills and tells the story to anyone who will listen.', freedmen(s, 5), fx.popularity(s, 1)) },
    ],
  },
  inst_heir: {
    id: 'inst_heir', image: '🤝', title: (s, c) => { const m = manOf(s, c); return m ? `The Death of ${m.short}` : 'A Death Abroad'; },
    valid: (s, c) => { const m = manOf(s, c); return !!m && m.dead; },
    text: (s, c) => {
      const m = manOf(s, c);
      if (!m) return 'Your man abroad is dead.';
      return `${m.name} is dead at ${m.city.name}, at ${ageOf(s, m)}${m.wife ? `, with ${m.wife} beside him` : ''}. His son ${m.son ?? 'his heir'} writes to you: he kept his father's books for years, and asks to carry on the business in your name.`;
    },
    options: [
      { label: 'Let his son carry on.', labelFn: (s, c) => { const m = manOf(s, c); return m?.son ? `Let ${shortOf(m.son)} carry on.` : 'Let his son carry on.'; },
        hint: (s, c) => `The stake (${den(stakeOf(manOf(s, c)))}) stays where it is, and the accounts go on under the son.`,
        effect: (s, c) => { const m = manOf(s, c); return m ? successor(s, m) : ''; } },
      { label: 'Wind it up and bring the stake home.', hint: (s, c) => `+${den(windOf(manOf(s, c)))} (the stake, less the cost of winding up).`,
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; const back = windOf(m); endMan(s, m, 'died'); return fx.join(`${m.son ? shortOf(m.son) : 'His son'} sells the stock and sends the money home.`, fx.money(s, back)); } },
    ],
  },
  inst_mors: {
    id: 'inst_mors', image: '⚱', title: (_s, c) => `The Death of ${shortOf(String(c?.name || 'your freedman'))}`,
    text: (_s, c) => {
      const name = String(c?.name || 'Your freedman'), city = cityName(c), wife = String(c?.wife || ''), son = String(c?.son || '');
      const kin = wife ? `His widow ${wife} has written to you${son ? `, for herself and their son ${shortOf(son)}` : ''}: she has nothing left.` : son ? `His son ${shortOf(son)} has written to you: he has nothing left.` : 'He left no one: his partners send you his ring.';
      if (String(c?.how) === 'old') return `${name} has died at ${city}, ${c?.cause ? `${String(c.cause)}, at ${Number(c.age) || 40}` : 'old and in his own bed'}. ${wife ? `His widow ${wife} writes to thank your house for his life${son ? `, and for their son ${shortOf(son)}` : ''}.` : son ? `His son ${shortOf(son)} writes to thank your house for his life.` : 'He left no one but the men he traded with.'}`;
      if (String(c?.how) === 'held') return `${name} has died in prison at ${city}, held there in Rome's war. ${kin}`;
      return `The news of ${name}'s death at ${city} has gone round your house, and every freedman in it is watching what you do. ${kin}`;
    },
    options: [
      { label: 'Raise a tomb for him, with your name on it.', labelFn: (_s, c) => (c?.wife && c?.son ? 'Provide for his widow and son.' : c?.wife ? 'Provide for his widow.' : c?.son ? 'Provide for his son.' : 'Raise a tomb for him, with your name on it.'),
        hint: (_s, c) => (c?.wife || c?.son ? `−${den(WIDOW)}. ${c?.son ? 'Clients +1 (his son), and your' : 'Your'} freedmen take note (their loyalty +5).` : `−${den(TOMB)}. Your freedmen take note (their loyalty +3).`),
        effect: (s, c) => (c?.wife || c?.son
          ? fx.join(fx.money(s, -WIDOW), 'His family will not want while your house stands.', c?.son ? fx.clients(s, 1) : '', freedmen(s, 5))
          : fx.join(fx.money(s, -TOMB), `A stone goes up for him by the road out of ${cityName(c)}, with your name on it as his patron.`, freedmen(s, 3))) },
      { label: 'Send your condolences.', hint: () => 'No cost. Your freedmen take note (their loyalty −2).',
        effect: (s) => fx.join('You write a kind letter.', freedmen(s, -2)) },
    ],
  },
  // the house's first man abroad, offered (R505)
  inst_offer: {
    id: 'inst_offer', image: '⚓', title: (_s, c) => (OFFER_TITLE[howOf(c)] ?? OFFER_TITLE.asks)(c),
    weight: (s) => {
      const pc = player(s);
      if (!pc?.alive || pc.exiled || !s.player.inRome || s.player.soldier || age(s, pc) < OFFER.minAge || allMen(s).length || sendBar(s) || !offerCities(s).length) return 0;
      return TRADE_CALLINGS.has(s.player.calling?.id ?? '') || TRADE_BORN.has(s.sflags.background) ? OFFER.trade : OFFER.other;
    },
    cooldown: OFFER.cooldown,
    ctx: (s) => {
      const opts = offerCities(s);
      if (!opts.length) return undefined;
      const friends = opts.filter((e) => friendIn(s, e));
      const e = friends.length && chance(s, 0.6) ? pick(s, friends) : pick(s, opts);
      const f = friendIn(s, e);
      const india = (e.id === 'alexandria' || e.id === 'berenice') && s.year >= -25;
      const how: OfferHow = f ? 'friend' : india && chance(s, 0.5) ? 'india' : !dry(e) && chance(s, 0.4) ? 'ship' : 'asks';
      const c: Ctx = { city: e.id, how, name: newManName(s) };
      if (f) c.friend = f;
      c.o = rollOpening(s, 'inst_offer', OFFER_OPEN, c);
      return c;
    },
    valid: (s, c) => { const e = offerCity(c); return !!e && !allMen(s).length && cityChoices(s).some((x) => x.value === e.id && !x.disabled); },
    text: (s, c) => `${openingText(OFFER_OPEN, s, c)}\n\n${offerCity(c)?.line ?? ''}`,
    options: [
      { label: 'Send him.', labelFn: (_s, c) => `Send ${offerShort(c)} to ${offerCity(c)?.name ?? 'the city'}.`,
        hint: (s, c) => { const e = offerCity(c); if (!e) return 'He sets out.'; const y = newManYear(s, e); return `A stake of ${den(e.stake)} now. Each October he sends home the year's profit: about ${den(y.sum)} in a good year, and ${pct(y.odds)} of years are good${y.why.length ? ` (less now: ${y.why.join(', ')})` : ''}. Far from Rome he lives with the dangers of his city.`; },
        effect: (s, c) => fx.join(sendMan(s, String(c.city), String(c.name)), OFFER_AFTER[howOf(c)]?.(c) ?? '') },
      { label: 'Not now.', hint: () => 'Nothing is spent. A man can still be sent abroad from the Trade actions.',
        effect: (_s, c) => (howOf(c) === 'asks' ? `${offerShort(c)} bows, and goes back to the accounts.` : 'You send your thanks, and nothing more.') },
    ],
  },
  inst_refugium: {
    id: 'inst_refugium', image: '⛵', title: () => 'A Room Above the Counting-house',
    valid: (s, c) => !!manOf(s, c) && freeToGo(s) && !refugeTaken(s),
    text: (s, c) => { const m = manOf(s, c); return `A letter finds you in your exile, from ${m?.name ?? 'your freedman'} at ${m?.city.name ?? 'his city'}: "There is a room above the counting-house, patron, and a place at my table, for as long as Rome is closed to you. No one here will ask who you were."`; },
    options: [
      { label: 'Go to him.', hint: () => 'You live in his city for the rest of your exile: Stress −8. One refuge in each exile.',
        effect: (s, c) => { const m = manOf(s, c); if (!m) return ''; takeRefuge(s); settleExile(s, `town:${m.city.name}`); return fx.join(`${dry(m.city) ? 'You set out' : 'You take ship'} for ${m.city.name}. ${m.short} meets you ${dry(m.city) ? 'at the gate' : 'on the quay'}, gives you the best room in the house, and keeps your exile out of his accounts.`, fx.stress(s, -8)); } },
      { label: 'Thank him, and stay where you are.', hint: () => 'His regard +2. He will not ask again in this exile.',
        effect: (s, c) => { const m = manOf(s, c); return m ? fx.join('You thank him, and stay.', regard(s, m, 2)) : ''; } },
    ],
  },
};
Object.assign(EVENTS, EV);
