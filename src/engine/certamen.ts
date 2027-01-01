// Never without a contest (R724). When nothing is being fought for, a grown man is offered two or three things that fit his
// life this month, each with a man against him; one is chosen, or none, and stands on his own page till it is won or lost.
// Six boards, each with rules of its own. There is no second purse and no second month: every stroke is one of the month's
// actions, is paid for in his own money or influence, and rolls his own gifts; and what he does in the city moves the board
// too, once a month (certamenDeed, from engine/actions.ts). What the other man will do is always shown before he does it.
// No window is ever opened. Whoever does not choose (the bots, an old save) has no contest, and no die is thrown for him.
import { FINES } from '../data/certFines';
import { price as going } from './commerce';
import type { GameState, Person, StatKey } from './types';
import { ACTIONS, CONTEST } from './actions';
import { MONTH_TURNS, TURNS_ON, CERT_TOLD, CERTAMINA, COLUMNS, STREET_NAMES, WARES, type CertKey } from '../data/certamina';
import { certFoe, certamenOf, weigh, type Board, type Certamen, type Doors, type Market, type Props, type Stair, type Stone } from './certamenState';
import { billsOf, billWords, honosAgain, honosFree } from './honos';
import { honosOf } from './honosState';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { withTheEight } from './place';
import { isCitizen } from './citizenState';
import { grantCitizenship } from './citizenship';
import { condemned, condemner } from './exsilium';
import { exileTerm, setExileTerm } from './exsiliumState';
import { collegeOf, COLLEGES, collegeTitle, type College } from './religionState';
import { marriageCandidates, marry, marryOwnClass, matchBar, type Match } from './family';
import { ownMatches, streetMan } from './ownClass';
import { nemesisHead } from './houses';
import { dirtW, holdName, spendHold } from './indicia';
import { plotNow } from './machinae';
import { headOf } from './rivalState';
import { aemulus } from './aemulus';
import { lisOf } from './lisState';
import { inRomeNow } from './presence';
import { commandRank, openWars } from './warCommand';
import { giveCommand } from './military';
import { fieldBar } from './oldAgeState';
import { canBeTried, exileNpc, scheduleTrial } from './courts';
import { imperialNames } from './factionNames';
import { caesar } from './rivalState';
import { patron } from './tiroPatronus';
import { onThrone } from './whoNow';
import { humbleBorn } from './station';
import { vowOf } from './propositumState';
import { PROVINCES } from '../data/world';
import { PRAENOMINA_M } from '../data/names';
import { monthsFor } from '../data/world';
import { chance, clamp, rand, randInt } from './rng';
import { addOpinion, addRelation, addYears, age, designateBar, gentes, log, netWorth, player, shortName, stat, wearsPurple, yearLabel, yearsBetween } from './util';
import * as fx from './effects';

const now = (s: GameState): number => s.stats.monthsPlayed;
const hash = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const n0 = (n: number): string => Math.round(n).toLocaleString('en-US');

// ——— who may, and against whom ———
/** A grown man with a life of his own. The common soldier has a season of his own (R725), a boy his guardian, a prisoner nothing. */
export const mayStrive = (s: GameState): boolean => !s.gameOver && !isWard(s) && !isCaptive(s) && !s.player.soldier && player(s).alive && age(s, player(s)) >= 16;
/** He moves among those whose names are in the lists. */
const great = (s: GameState): boolean => onThrone(s) || player(s).senator || !!s.flags.equestrian || (!humbleBorn(s) && !streetMan(s));
/** A man of the street, whom the lists do not know: always the same man for the same matter. */
export function streetFoe(s: GameState, key: CertKey | 'opus'): Person {
  const h = hash(`${s.playerId}|${key}|${now(s)}|${s.seed}`), n = (k: number, m: number) => Math.floor(h / k) % m, own = player(s).nomen;
  const names = STREET_NAMES.filter((x) => x !== own);
  return { id: `cert_${key}_${now(s)}`, praenomen: PRAENOMINA_M[n(3, Math.min(8, PRAENOMINA_M.length))], nomen: names[n(29, names.length)], gender: 'm', birthYear: addYears(s.year, -(32 + n(311, 22))), birthMonth: 4, familyId: s.playerFamilyId, alive: true,
    stats: { oratory: 5 + n(7, 4), martial: 4 + n(11, 4), intrigue: 5 + n(13, 4), stewardship: 5 + n(17, 4), learning: 3 + n(19, 4) }, traits: [], faction: 'moderates', dignitas: 5, health: 85, childrenIds: [], opinion: -20, offices: [], senator: false, ambition: 0.6 };
}
/** Those who may stand against him, the likeliest first: his sworn enemies, the man he is measured by, and then whoever likes him least. */
export function rivalsOf(s: GameState): Person[] {
  const ok = (p?: Person): p is Person => !!p && p.alive && !p.exiled && !p.hist && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && age(s, p) >= 22 && age(s, p) <= 72;
  const h = honosOf(s), l = lisOf(s), old = s.families[s.sflags.inheritedFoe ?? ''];
  const first = [nemesisHead(s), h && s.people[h.foe], l && s.people[l.foe], old && !s.sflags.inimEnd ? headOf(s, old) : undefined, aemulus(s)].filter(ok);
  const rest = Object.values(s.people).filter((p) => ok(p) && p.senator && inRomeNow(s, p)).sort((a, b) => a.opinion + (s.families[a.familyId]?.relation ?? 0) / 2 - b.opinion - (s.families[b.familyId]?.relation ?? 0) / 2 || (a.id < b.id ? -1 : 1));
  return [...new Set([...first, ...rest])];
}

export interface Offer { key: CertKey; foe: string; foeP?: Person; aim?: string; aim2?: string; bride?: Match; /** what or whom it is about */ about: string; until: number; serves: boolean; score: number }
/** The last month of it, by name. */
export const untilName = (s: GameState, until: number): string => monthsFor(s.year)[(((s.month + until - now(s)) % 12) + 12) % 12];
const actionOpen = (s: GameState, id: string): boolean => { const a = ACTIONS.find((x) => x.id === id); return !!a && (a.visible?.(s) ?? true) && !a.blocked?.(s); };
const owes = (s: GameState): number => Math.max(0, -s.player.money) + (s.player.debts ?? []).reduce((n, d) => n + d.amount, 0);

/** One of his to be married: himself, or the eldest unmarried child, with the best house that would hear of it. */
function matchFor(s: GameState): { who: Person; m: Match } | undefined {
  const pc = player(s), kids = pc.childrenIds.map((x) => s.people[x]).filter((k) => k?.alive && !k.exiled && !k.spouseId && !k.betrothedTo && k.familyId === pc.familyId && k.vestal === undefined && age(s, k) >= 18);
  // a freedman whose own wife is still another man's slave (engine/libertus.ts) is not offered a second one (R835)
  const waits = s.sflags.libKin === 'uxor' && !s.sflags.libKinId && !s.sflags.libKinEnd && s.player.generation === 0;
  const list = [...(!waits && !pc.spouseId && age(s, pc) >= 18 && age(s, pc) < 55 && !pc.exiled && s.player.inRome ? [pc] : []), ...kids];
  for (const who of list) {
    if (matchBar(s, who.id)) continue;
    const own = ownMatches(s, who.id), all = [...own, ...marriageCandidates(s, who.id).filter((m) => m.acceptChance >= 0.12 && !m.person.hist)].filter((m) => m.person.id !== s.sflags.brideLost);
    const m = all.sort((a, b) => b.acceptChance * (b.station ? 0.5 : 1) - a.acceptChance * (a.station ? 0.5 : 1))[0];
    if (m) return { who, m };
  }
  return undefined;
}
/** The seat that he stood for has been given to another man, and priests do not die every month. */
const seatGone = (s: GameState): boolean => s.player.houseHistory.some((h) => / lost the empty seat among the /.test(h) && [s.year, s.year === 1 ? -1 : s.year - 1].some((y) => h.startsWith(`${yearLabel(y)}: `)));
/** What he could set himself this month, the fittest first. No dice: the same month always offers the same. */
export function allOffers(s: GameState): Offer[] {
  if (!mayStrive(s) || withTheEight(s)) return []; // no weddings and no market on the road to Cannae (R846)
  const pc = player(s), big = great(s), throne = onThrone(s), vow = vowOf(s), row = big ? rivalsOf(s) : [], used = new Set<string>(), out: Offer[] = [];
  const away = !!(s.player.command || s.player.staffPost), rome = s.player.inRome && !pc.exiled, past = s.player.certPast;
  const foeFor = (p: Person): boolean => p.opinion < 20; // nobody ruins the man whose hand he has just taken (R846)
  const add = (key: CertKey, score: number, o: Partial<Offer> & { man?: Person; about?: string } = {}) => {
    const d = CERTAMINA[key], man = o.man ?? row.find((p) => !used.has(p.id) && p.id !== o.aim && (key !== 'ruin' || foeFor(p)) && (key !== 'match' || !p.spouseId)) ?? (key === 'match' ? row.find((p) => !used.has(p.id)) : undefined), serves = !!vow && d.serves.includes(vow);
    if (big && !man) return;
    if (man) used.add(man.id);
    out.push({ key, foe: man?.id ?? '', foeP: man ? undefined : streetFoe(s, key), aim: o.aim, aim2: o.aim2, bride: o.bride, about: o.about ?? '', until: now(s) + d.months - 1, serves,
      score: score + (serves ? 1.5 : 0) - (past?.last === key ? 4 : 0) + (hash(`${key}|${s.playerId}|${now(s)}`) % 100) / 50 });
  };
  const old = s.families[s.sflags.inheritedFoe ?? ''], his = old && !s.sflags.inimEnd && s.player.generation >= 1 && pc.fatherId && !s.people[pc.fatherId]?.alive ? headOf(s, old) : undefined, sworn = nemesisHead(s);
  if (!throne && big && his && !his.hist && !pc.exiled) add('avenge', 4, { man: his });
  if (throne) { const p = row.filter((x) => x.senator).sort((a, b) => b.dignitas - a.dignitas || (a.id < b.id ? -1 : 1))[0]; if (p) add('throne', 4, { man: p }); }
  else if (pc.exiled) { const c = condemner(s); add('ruin', 3, c && !c.exiled && big && !c.hist && !wearsPurple(s, c) /* nobody ruins the emperor from an island */ ? { man: c } : {}); }
  else if (!(his && sworn?.id === his.id) && (big || age(s, pc) >= 18)) add('ruin', big && sworn && foeFor(sworn) ? 4 : 2, sworn && big && !sworn.hist && foeFor(sworn) ? { man: sworn } : {});
  // he came to terms with all three, and they gave him two years: nobody buys the notes before they fall due
  if (owes(s) > 0 && !throne && s.player.money < owes(s) /* who can pay it all has nothing to fight for */ && (s.player.money < 0 || (s.player.debts ?? []).some((d) => d.due - now(s) < 24))) add('debt', 5);
  if (honosFree(s) && billsOf(s).length) add('law', 5, { about: billWords(billsOf(s)[0].id) });
  if (condemned(s) && exileTerm(s) !== undefined && yearsBetween(s.year, exileTerm(s)!) > 1) { const c = condemner(s); add('recall', 8, c && !c.exiled && !wearsPurple(s, c) /* he is at the gate of Rome already */ ? { man: c } : {}); }
  const war = openWars(s)[0];
  if (rome && big && war && commandRank(s) && actionOpen(s, 'seek_command_senate') && !fieldBar(s) && !designateBar(s)) add('command', 5, { aim: war.id, about: war.name });
  if (rome && !throne && pc.senator && !collegeOf(s) && !seatGone(s) && actionOpen(s, 'seek_priesthood')) { const c = s.year >= -196 && pc.dignitas < 120 ? 'epulo' : hash(s.playerId) % 2 ? 'pontifex' : 'augur'; add('college', 4, { aim: c, about: { epulo: 'Keepers of the Feasts', pontifex: 'pontiffs', augur: 'augurs' }[c] }); }
  if (rome && !throne) {
    const c = caesar(s), p = !big ? undefined : patron(s), to = c && !c.exiled && imperialNames(s) && (big || s.player.post) ? c : p ?? Object.values(s.people).filter((x) => x.alive && !x.exiled && x.senator && x.gender === 'm' && x.familyId !== s.playerFamilyId && !wearsPurple(s, x) && x.id !== sworn?.id && x.id !== his?.id && x.opinion > -30 && x.opinion < 60 && inRomeNow(s, x)).sort((a, b) => b.dignitas - a.dignitas || (a.id < b.id ? -1 : 1))[0];
    if (to && to.opinion < 70) add('ear', isCitizen(s) ? 2.5 : 3, { aim: to.id, about: shortName(to) });
  }
  if (!isCitizen(s) && !away) add('citizen', 5);
  const w = !away || pc.childrenIds.length ? matchFor(s) : undefined;
  if (w) { const me = w.who.id === s.playerId, she = shortName(w.m.person); add('match', me ? 4 : 5, { aim: w.who.id, aim2: w.m.person.id, bride: w.m.station ? w.m : undefined, about: me ? `Marry ${she}` : `Marry your ${w.who.gender === 'f' ? 'daughter' : 'son'} ${shortName(w.who)} to ${she}` }); }
  if (away && s.player.command) add('army', 5);
  if (rome) add('street', 2.5);
  if (!throne) add('fortune', s.player.money > 60 ? 2.5 : 0);
  return out.sort((a, b) => b.score - a.score);
}
/** The two or three that are put to him, no two boards alike if it can be helped. */
export function offers(s: GameState): Offer[] {
  if (certamenOf(s) || busy(s) || s.player.certPast?.no === now(s)) return [];
  const all = allOffers(s), out: Offer[] = [];
  for (const o of all) if (out.length < 3 && !out.some((x) => CERTAMINA[x.key].board === CERTAMINA[o.key].board)) out.push(o);
  for (const o of all) if (out.length < 2 && !out.includes(o)) out.push(o);
  return out;
}
/** Something else is being fought out on the page already: the count of a law, or an election that is played (R722). */
export const busy = (s: GameState): boolean => { const h = honosOf(s); return !!plotNow(s) || (!!h && h.phase === 'count' && !honosFree(s)) || !!(s.player.candidacy as { play?: unknown } | undefined)?.play; };

/** what the day-book says is cheap is cheap on the quay too (engine/commerce.ts): wool has no price of its own there (R837) */
const ofTown = (s: GameState, i: number): number => { const c = (['grain', 'oil', 'wine'] as const)[i]; return c ? going(s, c) / 100 : 1; };
// ——— the boards as they are laid out ———
function lay(s: GameState, o: Offer): Board {
  const d = CERTAMINA[o.key], cracked = d.board === 'props' ? randInt(s, 0, 4) : 0, cracked2 = d.board === 'props' ? (cracked + randInt(s, 1, 4)) % 5 : 0; // nobody stands quite sound
  switch (d.board) {
    case 'props': return { t: 'props', hp: [3, 3, 3, 3, 3].map((h, i) => (i === cracked || i === cracked2 ? 2 : h)), mend: randInt(s, 0, 4), blow: 'name', err: 0 };
    case 'stair': return { t: 'stair', me: 0, him: 1, n: 8, gates: [2, 5], open: [], plan: 1 };
    case 'scales': { const love = randInt(s, 0, 2) as 0 | 1 | 2; return { t: 'scales', mine: [], his: [{ k: 1, w: 2 }], plan: suit(s, love), love, pledged: 0 }; }
    case 'market': return { t: 'market', price: [5, 4, 6, 5].map((x, i) => clamp(Math.round(x * ofTown(s, i)) + randInt(s, -1, 1), 2, 8)), mine: [0, 0, 0, 0], his: [0, 0, 0, 0], gain: 0, hisGain: 0, plan: { sell: false, i: randInt(s, 0, 3) }, tide: tides(s), know: [], unit: Math.round(clamp(s.player.money * 0.015, 4, 1500)) };
    case 'crowd': return { t: 'crowd', safe: 0, his: 4, plan: 4, goal: 50 };
    default: { const x = owes(s); return { t: 'doors', need: [3, 4, 4], sand: [3, 4, 5], sum: [0.3, 0.3, 0.4].map((k) => Math.max(1, Math.round(x * k))), mark: randInt(s, 0, 2), seized: 0 }; }
  }
}
export function begin(s: GameState, o: Offer): void {
  if (o.key === 'law') { if (honosAgain(s, o.foe)) s.player.certPast = { at: -1, last: 'law' }; return; }
  s.player.certamen = { key: o.key, man: s.playerId, foe: o.foe, foeP: o.foeP, aim: o.aim, aim2: o.aim2, bride: o.bride, since: now(s), until: o.until, b: lay(s, o), last: '' };
  delete s.player.certPast;
}
/** Not this month; next month there are others. */
export const refuse = (s: GameState): void => { s.player.certPast = { ...(s.player.certPast ?? { at: -1 }), no: now(s) }; };
/** He gives it up: the other man has it. */
export const giveUp = (s: GameState): void => { const c = certamenOf(s); if (c) finish(s, c, false); };

const aboutOf = (s: GameState, c: Certamen): string => {
  if (c.key === 'command') return s.world.wars.find((w) => w.id === c.aim)?.name ?? 'the enemy';
  if (c.key === 'college') return { epulo: 'Keepers of the Feasts', pontifex: 'pontiffs', augur: 'augurs' }[c.aim ?? ''] ?? 'priests';
  if (c.key === 'ear') return s.people[c.aim ?? ''] ? shortName(s.people[c.aim!]) : 'the great man';
  if (c.key === 'match') { const w = s.people[c.aim ?? ''], x = c.bride?.person ?? s.people[c.aim2 ?? '']; return !w || !x ? 'A wedding' : w.id === s.playerId ? `Marry ${shortName(x)}` : `Marry your ${w.gender === 'f' ? 'daughter' : 'son'} ${shortName(w)} to ${shortName(x)}`; }
  return '';
};
/** What the month brings, in a line. */
export const turnWords = (s: GameState, c: Certamen): string => { if (!c.turn) return ''; const l = MONTH_TURNS[c.turn]; return l[c.key === 'army' ? 0 : (c.turn === 'ill' ? c.ills ?? now(s) : now(s)) % l.length].replace('{f}', shortName(certFoe(s, c)!)); };
export const certTitle = (s: GameState, c: Certamen): string => CERTAMINA[c.key].name(shortName(certFoe(s, c)!), aboutOf(s, c));
export const offerTitle = (s: GameState, o: Offer): string => CERTAMINA[o.key].name(shortName(o.foeP ?? s.people[o.foe]), o.about);
export const columnsOf = (s: GameState, c: Certamen): [string, StatKey][] => COLUMNS[c.key === 'throne' ? 'throne' : c.foeP || !great(s) ? 'small' : 'great'];

// ——— strokes ———
export interface Stroke { id: string; name: string; p: number; /** what it does, and what it costs */ does: string; why?: string; /** it is part of the night that is running, and takes no action */ free?: 1 }
const bought = (s: GameState, b: Props): number => Math.min(60_000, priceNow(s, 0.04) * 2 ** (b.paid ?? 0));
/** A price that a man of his means feels. */
export const priceNow = (s: GameState, part: number): number => Math.round(clamp(Math.max(s.player.money, netWorth(s) * 0.1) * part * (certamenOf(s)?.turn === 'cheap' ? 0.5 : 1), 6, 20_000));
const gift = (s: GameState, k: StatKey, base: number, per = 0.028): number => clamp(base + stat(player(s), k) * per + (certamenOf(s)?.turn === 'fair' ? 0.15 : 0), 0.05, 0.95);
/** The danger in the next street, after so many. */
export const watchOdds = (s: GameState, c: Certamen, n: number): number => clamp(0.02 + n * 0.16 - stat(player(s), CERTAMINA[c.key].stat ?? 'oratory') * 0.006, 0.03, 0.8);
export const nextVoices = (n: number): number => 2 + n;

/** What he holds on the man against him (engine/indicia.ts, R729): the heaviest stroke there is, and good for once. */
function heldStroke(s: GameState, i: number): Stroke[] {
  const c = certamenOf(s)!, b = c.b, p = c.foeP ? undefined : certFoe(s, c), w = dirtW(s, p);
  if (!p || !w || b.t === 'market' || b.t === 'doors' || (b.t === 'props' && i < 0)) return [];
  const does = b.t === 'props' ? `${['one crack', 'two cracks', 'three cracks'][w - 1]}` : b.t === 'stair' ? `he goes back ${w === 1 ? 'one step' : `${w} steps`}` : b.t === 'scales' ? (w === 1 ? 'his heaviest stone goes' : `his ${w} heaviest stones go`) : `${2 * w} of his voices go`;
  const none = b.t === 'props' ? !b.hp[i] : b.t === 'stair' ? b.him <= 0 : b.t === 'scales' ? !b.his.length : b.his <= 0;
  return [{ id: 'held', name: `Bring out ${holdName(s, p)}`, p: 1, does: `${does}; it is spent`, why: b.t === 'crowd' && b.night ? 'Bring them home first.' : none ? 'It would change nothing here.' : s.player.actionsLeft <= 0 ? 'Not enough action points: it takes 2.' : undefined }];
}
/** Whether this man can be ruined now, from his own card; and why not. */
export function ruinBar(s: GameState, p: Person): string | null {
  return certamenOf(s) ? 'You are fighting for something already: one thing at a time.' : plotNow(s) ? 'You have one plot on foot already.' : busy(s) ? (s.player.candidacy ? 'You are standing for office: finish that first.' : 'Your law is on the count: finish that first.') : !mayStrive(s) || !great(s) ? 'You are not in a place to ruin anybody.' : s.player.certPast?.foe === p.id && now(s) - s.player.certPast.at < 12 ? 'You have made an end of it with him this year.' : p.hist ? 'Too many people need him where he is.' : age(s, p) < 22 || age(s, p) > 72 ? 'He is of no age to be fought.' : null;
}
/** The one he is contending for is won there, and not by a word to her father in the same month (R849). */
export function contestedBy(s: GameState, id: string): string | null {
  const c = certamenOf(s); if (c?.key !== 'match' || (c.bride?.person.id ?? c.aim2) !== id) return null; const p = certFoe(s, c);
  return `${p ? shortName(p) : 'Another'} is asking too. Your contest settles it.`;
}
/** The contest of the season, chosen from the card of the man himself. */
export function ruinHim(s: GameState, p: Person): string {
  if (ruinBar(s, p)) return '';
  begin(s, { key: 'ruin', foe: p.id, about: '', until: now(s) + CERTAMINA.ruin.months - 1, serves: false, score: 0 });
  return `${certTitle(s, certamenOf(s)!)}: the board is on your own page`;
}

/** What can be done, at one part of the board (`i`) or anywhere (`i` −1). */
export const strokes = (s: GameState, i = -1): Stroke[] => (certamenOf(s) ? [...heldStroke(s, i), ...ways(s, i)] : []);
function ways(s: GameState, i = -1): Stroke[] {
  const c = certamenOf(s);
  if (!c) return [];
  const b = c.b, d = CERTAMINA[c.key], k = d.stat ?? 'oratory', none = s.player.actionsLeft < 1 && c.turn !== 'friend' ? 'Not enough action points: it takes 2.' : undefined, idle = c.turn === 'ill' ? 'He does nothing this month.' : undefined;
  const cash = (n: number) => none ?? (s.player.money < n ? `It costs ${(n).toLocaleString('en-US')} denarii, and you have not that much.` : undefined), inf = (n: number) => none ?? (s.player.influence < n ? `It takes ${n} influence.` : undefined);
  switch (b.t) {
    case 'props': {
      const rest: Stroke[] = b.blow === 'mend' ? [] : [{ id: 'cover', name: 'Guard yourself', p: 1, does: 'his blow this month does nothing', why: idle ?? none ?? (b.cover ? 'You are on your guard.' : undefined) }];
      if (i < 0) return rest;
      const [, st] = columnsOf(s, c)[i], pay = bought(s, b), gone = b.hp[i] <= 0 ? 'It is down.' : undefined;
      return [
        { id: 'saw', name: 'Work at it quietly', p: gift(s, st, 0.34), does: 'one crack', why: gone ?? none },
        { id: 'ram', name: 'Throw all you have at it', p: gift(s, st, 0.12), does: 'two cracks; if it fails, a blunder, and stress +3', why: gone ?? none },
        { id: 'buy', name: 'Buy the man who holds it up', p: 0.85, does: `one crack; ${n0(pay)} denarii${b.paid ? ', more than the last, for he knows that you will pay' : ''}`, why: gone ?? (b.paidAt === now(s) ? 'One in a month, or it will be talked about.' : cash(pay)) },
        ...(b.blow === 'mend' && i === b.mend && !gone ? [{ id: 'hold', name: 'Keep his mason away', p: gift(s, 'intrigue', 0.5), does: 'it is not mended this month', why: idle ?? none ?? (b.hold ? 'The mason has gone home.' : undefined) }] : []), ...rest];
    }
    case 'stair': {
      const shut = b.gates.find((g) => b.me === g && !b.open.includes(g)) !== undefined, stop = shut ? 'The porter bars the way.' : undefined, pay = priceNow(s, 0.05);
      const says = { 1: 'he does not go up his step', 2: 'he does not go up his two steps', [-1]: 'he does not trip you' }[b.plan];
      return [
        ...(shut ? [{ id: 'fee', name: 'Pay the porter', p: 1, does: `the way is open; ${n0(pay)} denarii`, why: cash(pay) }, { id: 'word', name: 'Use a friend’s name', p: 1, does: 'the way is open; influence −6', why: inf(6) }, { id: 'talk', name: 'Talk your way past him', p: gift(s, k, 0.16), does: 'the way is open', why: none }] : []),
        { id: 'climb', name: 'Go up a step', p: gift(s, k, 0.4), does: 'one step', why: stop ?? none },
        { id: 'leap', name: 'Take the stair at a run', p: gift(s, k, 0.12), does: 'three steps; if it fails, one step back', why: stop ?? none },
        { id: 'bar', name: 'Get in his way', p: gift(s, 'intrigue', 0.42), does: idle ? 'there is nothing to stop' : says, why: idle ?? none ?? (b.bar ? 'He is stopped already.' : undefined) },
      ];
    }
    case 'scales': {
      const pay = priceNow(s, 0.03), gold = b.mine.filter((x) => x.k === 0).length, top = priceNow(s, 0.12);
      return [
        { id: 'gold', name: s.people[c.aim!]?.gender === 'f' ? 'Promise a larger dowry' : 'Promise the bride richer gifts', p: 1, does: `money, 2; ${n0(top)} denarii, if you win`, why: none ?? (gold >= 3 ? 'They would begin to wonder.' : s.player.money < b.pledged + top ? `It costs ${(b.pledged + top).toLocaleString('en-US')} denarii, and you have not that much.` : undefined) },
        { id: 'name', name: 'Have a great man praise your house', p: gift(s, 'oratory', 0.45), does: 'honour, 3; influence −4', why: inf(4) },
        { id: 'meet', name: c.aim === s.playerId ? 'Walk with her in the garden' : 'Let the two of them meet', p: gift(s, 'learning', 0.42), does: 'kindness, 3; if it fails, he gains 1', why: none },
        { id: 'gift', name: 'Send the mother something', p: 1, does: `kindness, 1; ${n0(pay)} denarii`, why: cash(pay) },
        { id: 'slur', name: 'Say what you know of him', p: gift(s, 'intrigue', 0.24), does: 'his heaviest stone goes; if it fails, he gains 2', why: none ?? (b.his.length ? undefined : 'He has laid nothing in yet.') },
        ...(b.know ? [] : [{ id: 'nurse', name: 'Ask the nurse what they care for', p: 0.8, does: 'one kind counts double there: which?', why: none }]),
      ];
    }
    case 'market': {
      if (i < 0) return [];
      const full = b.mine.reduce((a, x) => a + x, 0) >= 6, cost = b.price[i] * b.unit;
      let take = 0; for (let n = 0, p = b.price[i]; n < b.mine[i]; n++, p = Math.max(1, p - 1)) take += p * b.unit;
      return [
        { id: 'load', name: `Buy two loads of ${WARES[i].toLowerCase()}`, p: 1, does: `${n0(cost + Math.min(9, b.price[i] + 1) * b.unit)} denarii; it grows dearer`, why: full || b.mine.reduce((a, x) => a + x, 0) >= 5 ? 'Your store is full.' : cash(cost + Math.min(9, b.price[i] + 1) * b.unit) },
        { id: 'sell', name: `Sell all your ${WARES[i].toLowerCase()}`, p: 1, does: b.mine[i] ? `+${n0(take)} denarii; each load brings the price down` : 'you have none', why: none ?? (b.mine[i] ? undefined : 'You have none in store.') },
        { id: 'ask', name: 'Ask the captains', p: gift(s, 'intrigue', 0.5), does: 'which way each price will go this month', why: none ?? (b.know.length ? 'You know already.' : undefined) },
      ];
    }
    case 'crowd': {
      const pay = priceNow(s, 0.04), men = c.key === 'army';
      if (b.night) { const p = watchOdds(s, c, b.night.n); return [
        { id: 'on', name: men ? 'On to the next fire' : 'On to the next street', p: 1 - p, does: `${nextVoices(b.night.n)} more; if it fails, all of tonight’s are lost`, free: 1 },
        { id: 'home', name: 'Send them home happy', p: 1, does: `${b.night.crowd} voices are sure`, free: 1 },
      ]; }
      return [
        { id: 'out', name: men ? 'Go round the fires tonight' : 'Go out among them tonight', p: 1, does: 'then on or home, as often as you dare', why: none },
        { id: 'feed', name: men ? 'Open the good wine' : 'Give them bread', p: 1, does: `3 voices are sure; ${n0(pay)} denarii`, why: none ?? (b.fed ? 'They have eaten this month.' : cash(pay)) },
        { id: 'stand', name: men ? 'Stand by the men he is after' : 'Stand in the street he is after', p: 1, does: b.safe < 1 ? 'nobody is sure for you yet' : `he cannot draw your ${Math.min(b.safe, b.plan)} away`, why: idle ?? none ?? (b.stand ? 'You are there.' : b.safe < 1 ? 'There is nobody for him to draw away yet.' : undefined) },
      ];
    }
    case 'doors': {
      if (i < 0) return [];
      const pay = Math.max(2, Math.round(b.sum[i] * 0.14)), gone = b.need[i] <= 0 ? `${i === 2 ? 'She' : 'He'} has signed.` : undefined;
      return [
        { id: 'terms', name: i === 2 ? 'Talk terms with her' : 'Talk terms with him', p: gift(s, 'stewardship', 0.4), does: 'one seal more', why: gone ?? none },
        { id: 'part', name: i === 2 ? 'Pay her something down' : 'Pay him something down', p: 1, does: `one seal more; ${n0(pay)} denarii`, why: gone ?? cash(pay) },
        { id: 'all', name: i === 2 ? 'Pay her all of it' : 'Pay him all of it', p: 1, does: `${i === 2 ? 'she' : 'he'} signs; ${n0(b.sum[i])} denarii, and you owe that much less`, why: gone ?? cash(b.sum[i]) },
        { id: 'pledge', name: 'Have a friend stand surety', p: 1, does: 'two seals more; influence −14', why: gone ?? (b.surety ? 'You have asked him once.' : inf(14)) },
        { id: 'time', name: 'Beg for time', p: gift(s, 'oratory', 0.55), does: `three months more on ${i === 2 ? 'her' : 'his'} water-clock; dignitas −1`, why: gone ?? none },
      ];
    }
  }
}
/** One stroke, done and answered: the odds are the ones shown. */
export function strike(s: GameState, id: string, i = -1): boolean {
  const c = certamenOf(s), x = strokes(s, i).find((y) => y.id === id);
  if (!c || !x || x.why) return false;
  if (!x.free) { if (c.turn === 'friend') delete c.turn; else s.player.actionsLeft--; }
  const ok = x.p >= 1 || rand(s) < x.p, b = c.b, f = shortName(certFoe(s, c)!);
  c.ok = ok ? 1 : 0; c.last = ''; delete c.his; delete s.player.certPast;
  if (id === 'held') {
    const p = certFoe(s, c)!, w = dirtW(s, p), n = holdName(s, p); spendHold(s, p);
    if (b.t === 'props') crack(s, c, b, i, w);
    else if (b.t === 'stair') { b.him = Math.max(0, b.him - w); c.last = `${f} goes back down to hear about ${n}.`; }
    else if (b.t === 'scales') { for (let k = 0; k < w && b.his.length; k++) b.his.splice(b.his.reduce((a, y, j) => (weigh(b, [y]) > weigh(b, [b.his[a]]) ? j : a), 0), 1); c.last = `The father has heard about ${n}.`; }
    else if (b.t === 'crowd') { b.his = Math.max(0, b.his - 2 * w); c.last = `The street has heard about ${n}.`; }
    addOpinion(p, -10, 'You brought it out against him');
  } else if (b.t === 'props') {
    if (id === 'buy') { const n = bought(s, b); fx.money(s, -n); log(s, `You pay ${n0(n)} denarii to a man who holds ${f} up.`, 'info'); b.paid = (b.paid ?? 0) + 1; b.paidAt = now(s); }
    if (id === 'cover') { b.cover = 1; c.last = 'You are on your guard.'; }
    else if (id === 'hold') { if (ok) b.hold = 1; c.last = ok ? 'The mason has gone home.' : 'The mason goes on with his work.'; }
    else crack(s, c, b, i, ok ? (id === 'ram' ? 2 : 1) : 0, id === 'ram');
  } else if (b.t === 'stair') {
    if (id === 'fee') fx.money(s, -priceNow(s, 0.05));
    if (id === 'word') s.player.influence -= 6;
    if (id === 'fee' || id === 'word' || id === 'talk') { if (ok) b.open.push(b.me); c.last = ok ? 'The porter steps aside.' : 'The porter has heard that one before.'; }
    else if (id === 'bar') { if (ok) b.bar = 1; c.last = ok ? `${f} is stopped for this month.` : `${f} walks round you.`; }
    else { const was = b.me; if (ok) up(b, id === 'leap' ? 3 : 1); else if (id === 'leap') b.me = Math.max(0, b.me - 1); c.last = ok ? `${b.me - was === 1 ? 'One step' : `${b.me - was} steps`} up.` : id === 'leap' ? 'You slip, and lose a step.' : 'Nobody lets you by this time.'; }
  } else if (b.t === 'scales') {
    if (id === 'gold') { b.pledged += priceNow(s, 0.12); b.mine.push({ k: 0, w: 2 }); c.last = 'The father writes the sum down.'; }
    if (id === 'name') { s.player.influence -= 4; if (ok) b.mine.push({ k: 1, w: 3 }); c.last = ok ? 'It is said at the right table.' : 'He forgets to say it.'; }
    if (id === 'gift') { fx.money(s, -priceNow(s, 0.03)); b.mine.push({ k: 2, w: 1 }); c.last = 'She keeps it by her.'; }
    if (id === 'meet') { if (ok) b.mine.push({ k: 2, w: 3 }); else b.his.push({ k: 2, w: 1 }); c.last = ok ? (c.aim === s.playerId ? 'You talk until the lamps are lit.' : 'They talk until the lamps are lit.') : c.aim === s.playerId ? 'Neither of you can think of a word.' : 'Neither of them can think of a word.'; }
    if (id === 'slur') { if (ok) { const top = b.his.reduce((a, y, n) => (weigh(b, [y]) > weigh(b, [b.his[a]]) ? n : a), 0); b.his.splice(top, 1); } else b.his.push({ k: 1, w: 2 }); c.last = ok ? `They think less of ${f}.` : `They think the better of ${f}.`; }
    if (id === 'nurse') { if (ok) b.know = 1; c.last = ok ? `In that house ${['money', 'honour', 'kindness'][b.love]} counts double.` : 'The nurse is hard of hearing today.'; }
  } else if (b.t === 'market') {
    if (id === 'load') { const cost = (b.price[i] + Math.min(9, b.price[i] + 1)) * b.unit; fx.money(s, -cost); b.gain -= cost; b.mine[i] += 2; b.price[i] = Math.min(9, b.price[i] + 1); c.last = `Two loads of ${WARES[i].toLowerCase()} in store.`; }
    if (id === 'sell') { const got = empty(b, i, b.mine); fx.money(s, got); b.gain += got; c.last = `Sold for ${n0(got)} denarii.`; }
    if (id === 'ask') { if (ok) b.know = [0, 1, 2, 3]; c.last = ok ? 'They tell you what they have seen on the way.' : 'They want to be bought a drink, and know nothing.'; }
  } else if (b.t === 'crowd') {
    if (id === 'feed') { fx.money(s, -priceNow(s, 0.04)); b.safe += 3; b.fed = 1; c.last = 'Three more are sure.'; }
    if (id === 'stand') { b.stand = 1; c.last = `${f} finds you there before him.`; }
    if (id === 'out') { b.night = { n: 1, crowd: 2 }; c.last = 'Two come out to see who it is.'; }
    if (id === 'on') { if (ok) { b.night!.crowd += nextVoices(b.night!.n); b.night!.n++; c.last = `${b.night!.crowd} are walking behind you.`; } else { c.last = `${s.year >= 6 ? 'The watch breaks' : 'The aedile’s men break'} it up. ${b.night!.crowd} voices gone.`; delete b.night; } }
    if (id === 'home') { b.safe += b.night!.crowd; c.last = `${b.night!.crowd} go home with your name on their lips.`; delete b.night; }
  } else {
    if (id === 'part') fx.money(s, -Math.max(2, Math.round(b.sum[i] * 0.14)));
    if (id === 'all') payOff(s, b.sum[i]);
    if (id === 'pledge') { s.player.influence -= 14; b.surety = 1; }
    if (id === 'time') { fx.dignitas(s, -1); if (ok) b.sand[i] += 3; const who = i === 2 ? 'She' : 'He'; c.last = ok ? `${who} fills the water-clock again.` : `${who} looks at the water-clock, and not at you.`; }
    else { if (ok) b.need[i] = Math.max(0, b.need[i] - (id === 'all' ? 9 : id === 'pledge' ? 2 : 1)); c.last = ok ? (b.need[i] ? 'There is a seal on it. It is a beginning.' : ['', 'That is one of them settled.', 'That is two of them settled.', 'That is the last of them settled.'][b.need.filter((n) => !n).length]) : `${i === 2 ? 'She' : 'He'} wants it in full.`; }
  }
  reached(s, c);
  return true;
}
/** He pays: the sum goes off what he owes, the debt that falls due first before the others. */
function payOff(s: GameState, n: number): void {
  fx.money(s, -n);
  for (const d of [...(s.player.debts ?? [])].sort((a, b) => a.due - b.due)) { const x = Math.min(n, d.amount); d.amount -= x; n -= x; }
  if (s.player.debts) s.player.debts = s.player.debts.filter((d) => d.amount > 0);
}
function crack(s: GameState, c: Certamen, b: Props, i: number, n: number, wild = false): void {
  const name = columnsOf(s, c)[i][0];
  b.hp[i] = Math.max(0, b.hp[i] - n);
  if (n) c.last = b.hp[i] ? `${name}: it cracks.` : `${name}: it is down.`;
  else if (wild) { b.err++; fx.stress(s, 3); c.last = `${name}: it holds, and everybody saw you try.`; }
  else c.last = `${name}: it holds.`;
}
function up(b: Stair, n: number): void { for (let j = 0; j < n && b.me < b.n; j++) { if (b.gates.includes(b.me) && !b.open.includes(b.me)) return; b.me++; } }
/** All of one ware sold: each load for a little less than the one before. */
function empty(b: Market, i: number, store: number[]): number { let got = 0; for (; store[i] > 0; store[i]--) { got += b.price[i] * b.unit; b.price[i] = Math.max(1, b.price[i] - 1); } return got; }
/** Won at once, or lost at once. */
function reached(s: GameState, c: Certamen): void {
  const b = c.b;
  if (b.t === 'props') { if (b.hp.filter((x) => !x).length >= 3) finish(s, c, true); else if (b.err >= 3) finish(s, c, false); }
  else if (b.t === 'stair') { if (b.me >= b.n) finish(s, c, true); }
  else if (b.t === 'crowd') { if (b.safe >= b.goal) finish(s, c, true); else if (b.his >= b.goal) finish(s, c, false); }
  else if (b.t === 'doors') { if (b.need.every((x) => !x)) finish(s, c, true); else if (b.seized >= 2) finish(s, c, false); }
}

// ——— the month: a deed in the city, and what the other man does ———
/** What he has done elsewhere moves the board too, once a month. Returns the line that says so. */
export function certamenDeed(s: GameState, action: string): string {
  const c = certamenOf(s);
  if (!c || c.deed === now(s) || !CERTAMINA[c.key].deeds.includes(action)) return '';
  const b = c.b; c.deed = now(s); delete c.his; let said = '';
  if (b.t === 'props') { const st = { feud_dirt: 4, cultivate_informants: 2, prosecute: 4, plead_case: 1, speech_rostra: 1, rouse_plebs: 1, banquet: 3, donative: 1, flatter_senate: 3 }[action] ?? 0, i = b.hp[st] > 0 ? st : b.hp.findIndex((x) => x > 0); crack(s, c, b, i, 1); said = c.last; }
  else if (b.t === 'stair') { const g = b.gates.includes(b.me) && !b.open.includes(b.me); if (g) b.open.push(b.me); else up(b, 1); said = g ? 'The porter steps aside.' : 'One step up.'; }
  else if (b.t === 'scales') { b.mine.push({ k: 2, w: 2 }); said = 'Kindness, 2, in your pan.'; }
  else if (b.t === 'market') { b.know = [0, 1, 2, 3]; said = 'You hear what the ships will bring.'; }
  else if (b.t === 'crowd') { b.safe += 4; said = 'Four more voices are sure.'; }
  else { const i = b.need.findIndex((x) => x > 0); b.need[i]--; said = b.need[i] ? 'One seal more from a creditor.' : 'One of the creditors has signed.'; }
  c.last = said; c.ok = 1;
  const title = certTitle(s, c);
  reached(s, c);
  return `${title}: ${said}`;
}
CONTEST.deed = certamenDeed;
const suit = (s: GameState, love: 0 | 1 | 2): Stone => ({ k: (chance(s, 0.4) ? love : randInt(s, 0, 2)) as 0 | 1 | 2, w: randInt(s, 2, 4) });
const tides = (s: GameState): number[] => [0, 1, 2, 3].map(() => randInt(s, -2, 2));

/** Before the month turns: the other man does what he said he would, and says what he will do next. */
export function certamenTurn(s: GameState): void {
  const c = certamenOf(s);
  turnOf(s, c);
  if (c && !certamenOf(s) && s.player.certPast) s.player.certPast.at = now(s) + 1; // he reads of it when the month has turned
}
function turnOf(s: GameState, c: Certamen | undefined): void {
  if (!c || s.gameOver) return;
  const pc = player(s), p = certFoe(s, c), gone = !p?.alive || !!p.exiled, crowned = !gone && ['ruin', 'avenge'].includes(c.key) && wearsPurple(s, p!);
  if (!mayStrive(s)) { delete s.player.certamen; return; }
  // the matter itself is no more: a bride who has died, a war that is over, a man under sentence
  const w = c.aim ? s.people[c.aim] : undefined, x = c.bride?.person ?? s.people[c.aim2 ?? ''];
  const void1 = (c.key === 'match' && (!w?.alive || w.spouseId || !x?.alive || x.spouseId)) || (c.key === 'command' && !s.world.wars.some((v) => v.id === c.aim)) || (c.key === 'ear' && (!w?.alive || w.exiled)) || (c.key === 'recall' && !condemned(s)) || (c.key === 'citizen' && isCitizen(s))
    || (pc.exiled && !['recall', 'fortune', 'debt', 'match', 'ruin', 'avenge'].includes(c.key)) || (c.key === 'army' && !s.player.command) || (['ruin', 'avenge', 'throne'].includes(c.key) && gone) || crowned || (['command', 'street', 'college'].includes(c.key) && !s.player.inRome);
  if (void1) { past(s, c, undefined, crowned ? `${shortName(p!)} is emperor now, and nobody brings him down.` : gone && ['ruin', 'avenge', 'throne'].includes(c.key) ? `${p ? shortName(p) : 'He'} is ${p?.alive ? 'in exile' : 'dead'}, and it is over.` : 'Nothing is left to fight over.'); return; }
  if (gone) { finish(s, c, true); return; } // nobody stands against him any more
  const f = shortName(p!), b = c.b, times = c.turn === 'ill' ? 0 : c.turn === 'haste' ? 2 : 1, twice = Array.from({ length: times }); let said = '';
  if (b.t === 'props') {
    if (!times) said = `${f} did nothing.`;
    else if (b.blow === 'mend') { if (b.hold || !b.hp[b.mend]) said = 'His mason went home, and mended nothing.'; else { b.hp[b.mend] = Math.min(3, b.hp[b.mend] + times); said = `${columnsOf(s, c)[b.mend][0]}: mended.`; } }
    else said = b.cover ? `${f} struck, and hit nothing.` : twice.map(() => blow(s, b, f)).join(' ');
    delete b.cover; delete b.hold;
    const cracked = b.hp.flatMap((h, i) => (h === 1 || h === 2 ? [i] : [])); b.mend = cracked.length ? cracked[randInt(s, 0, cracked.length - 1)] : b.hp.findIndex((h) => h > 0);
    b.blow = cracked.length && chance(s, 0.65) ? 'mend' : (['name', 'purse', 'crowd'] as const)[randInt(s, 0, 2)];
  } else if (b.t === 'stair') {
    if (b.bar || !times) said = `${f} got nowhere.`; else if (b.plan < 0) { b.me = Math.max(0, b.me - times); said = `${f} tripped you: ${times === 1 ? 'one step' : 'two steps'} back.`; } else { const k = b.plan * times; b.him = Math.min(b.n, b.him + k); said = `${f} went up ${['a step', 'two steps', 'three steps', 'four steps'][k - 1]}.`; }
    delete b.bar;
    b.plan = b.me > 0 && b.me >= b.him - 1 && chance(s, 0.3) ? -1 : chance(s, 0.32) ? 2 : 1;
    if (b.him >= b.n) { finish(s, c, false); return; }
  } else if (b.t === 'scales') { for (const _ of twice) b.his.push({ ...b.plan }); said = times ? `${f} laid in ${['money', 'honour', 'kindness'][b.plan.k]}, ${b.plan.w * times}.` : `${f} laid nothing in.`; if (times) b.plan = suit(s, b.love); }
  else if (b.t === 'market') {
    const i = b.plan.i, ware = WARES[i].toLowerCase();
    if (!times) said = `${f} neither bought nor sold.`;
    else if (b.plan.sell) { const got = empty(b, i, b.his); b.hisGain += got; said = `${f} sold his ${ware}.`; }
    else { for (const _ of twice) { b.hisGain -= (b.price[i] + Math.min(9, b.price[i] + 1)) * b.unit; b.his[i] += 2; b.price[i] = Math.min(9, b.price[i] + 1); } said = `${f} bought ${ware}.`; }
    b.price = b.price.map((v, j) => clamp(v + b.tide[j] + (v > 6 ? -1 : v < 4 ? 1 : 0), 1, 9)); b.tide = tides(s); b.know = [];
    b.hisGain += Math.round(b.unit * 1.5); // what his freedmen bring in besides
    const held = b.his.flatMap((h, j) => (h ? [j] : [])), best = held.sort((l, r) => b.price[r] - b.price[l])[0], cheap = b.price.reduce((a, v, j) => (v < b.price[a] ? j : a), 0);
    b.plan = best !== undefined && (b.price[best] >= 6 || held.length >= 2 || c.until - now(s) <= 1) ? { sell: true, i: best } : { sell: false, i: cheap };
  } else if (b.t === 'crowd') {
    if (b.night) { b.safe += b.night.crowd; delete b.night; }
    if (!times) said = `${f} went nowhere, and found nobody.`; else if (b.stand) { said = `${f} drew nobody away.`; b.his += 4; } else { const n = Math.min(b.safe, b.plan * times); b.safe -= n; b.his += 4 + n; said = `${f} drew ${n || 'none'} of yours away, and found four more.`; }
    delete b.stand; delete b.fed; b.plan = randInt(s, 3, 7);
  } else {
    const i = b.mark;
    if (b.need[i] > 0 && times) { b.need[i] = Math.min(4, b.need[i] + times); said = `${f} has been to ${['the banker', 'the wine-dealer', 'the old widow'][i]}.`; }
    b.sand = b.sand.map((v, j) => (b.need[j] ? v - 1 : v));
    const out = b.sand.findIndex((v, j) => v <= 0 && b.need[j] > 0);
    if (out >= 0) { b.seized++; b.sand[out] = 3; const n = Math.round(b.sum[out] * 0.1); fx.money(s, -n); said += ` A clock has run out: goods seized, ${n0(n)} denarii.`; }
    const open = b.need.flatMap((v, j) => (v ? [j] : [])); b.mark = open.length ? open[randInt(s, 0, open.length - 1)] : 0;
  }
  c.his = said.trim(); c.last = ''; delete c.ok;
  // what the next month brings: two months in three something, and never the same twice running (R821)
  const may = TURNS_ON[b.t].filter((x) => x !== c.turned); delete c.turn; if (chance(s, 0.67)) c.turned = c.turn = may[randInt(s, 0, may.length - 1)]; else delete c.turned; if (c.turn === 'ill') c.ills = (c.ills ?? now(s)) + 1;
  reached(s, c);
  if (certamenOf(s) !== c || now(s) < c.until) return;
  if (c.key === 'match' && matchBar(s, c.aim!) && now(s) < c.until + 3) return; // nobody marries in February or in May: the day is put off
  finish(s, c, b.t === 'scales' ? weigh(b, b.mine, true) > weigh(b, b.his, true) : b.t === 'market' ? b.gain + left(b, b.mine) > b.hisGain + left(b, b.his) : b.t === 'crowd' ? b.safe > b.his : b.t === 'stair' && b.me > b.him);
}
/** What is not sold goes for half. */
const left = (b: Market, store: number[]): number => store.reduce((n, x, i) => n + Math.round((x * b.price[i] * b.unit) / 2), 0);
function blow(s: GameState, b: Props, f: string): string {
  if (b.blow === 'name') return `${f} tells a story about you. ${fx.dignitas(s, -3)}.`;
  if (b.blow === 'purse') { const n = priceNow(s, 0.03); return s.player.money < n ? `${f} sends a bailiff, who finds nothing.` : `${f} has a debt called in. ${fx.money(s, -n)}.`; }
  return `${f} has a song made about you. ${fx.popularity(s, -4)}.`;
}

// ——— the end ———
function past(s: GameState, c: Certamen, won: boolean | undefined, line: string, seen = false): void {
  delete s.player.certamen;
  if (!seen) log(s, line, 'info'); // where no scene shows the end of it, the month says it: the page of his contests may have something else on it (R850)
  s.player.certPast = { at: now(s), key: c.key, won: won === undefined ? undefined : won ? 1 : 0, line, foe: c.foe, foeP: c.foeP, last: c.key };
}
export function finish(s: GameState, c: Certamen, won: boolean): void {
  const p = certFoe(s, c)!, f = shortName(p), d = CERTAMINA[c.key], pc = player(s), about = c.key === 'match' ? aboutOf(s, c).replace(/^Marry (?:your (?:son|daughter) )?/, '').replace(/^(.*) to (.*)$/, '$1 marries $2') : aboutOf(s, c), b = c.b;
  const got: string[] = [];
  if (b.t === 'crowd' && b.night) delete b.night;
  if (b.t === 'market') { const n = left(b, b.mine); if (n) { b.gain += n; got.push(fx.money(s, n)); } }
  if (won) got.push(...prize(s, c, p)); else got.push(...price(s, c, p));
  if (won && vowOf(s) && d.serves.includes(vowOf(s)!)) { s.flags.vowSteps = Math.min(3, (s.flags.vowSteps ?? 0) + 1); got.push('a step nearer to what you want', fx.stress(s, -4)); }
  const line = fx.minus(`${(won ? d.won : d.lost)(f, about)} ${sentence(got)}`.trim());
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} ${CERT_TOLD[c.key][won ? 0 : 1](f, about)}.`);
  const told = `${c.key}${won ? '+' : '-'}`, had = (s.sflags.finesTold ?? '').split('|'), scene = !had.includes(told) && !!FINES[c.key]?.[won ? 'won' : 'lost'] && (['ruin', 'avenge', 'throne'].includes(c.key) || (p.alive && !p.exiled));
  past(s, c, won, line, scene);
  // and then it is seen (engine/certFinis.ts): a man who is dead or gone is not in the picture, unless that is what it shows
  // once in a man's life: the second time he has the line on his page, and not the same scene word for word (R835)
  if (scene) { s.sflags.finesTold = [...had, told].filter(Boolean).join('|'); s.pending.push({ eventId: 'cert_finis', ctx: { k: c.key, won: won ? 1 : 0, f, x: about, ...(c.foeP ? {} : { foe: p.id }), ...(c.key === 'ear' && c.aim ? { aim: c.aim } : {}) } }); }
}
const sentence = (x: string[]): string => { const t = x.filter(Boolean).map((y, i) => (i ? y.replace(/^(?:Influence|Popularity|Dignitas|Clients|Stress) (?=is )/, (w) => w.toLowerCase()) : y)).join(', '); return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : ''; };
/** He has his seat: what it is called, once, and what it lets him do. */
function ordained(s: GameState, k: College): string[] { const { member } = collegeTitle(s.year, k), got = fx.addTrait(s, k); return [`you are ${member} now, and may ${COLLEGES[k].power.split('. ')[0].replace(/^./, (x) => x.toLowerCase())}`, got.endsWith(`: ${member}`) ? '' : got]; }
/** What the whole market came to, beside the last sum that was paid out: two bare sums in one line did not agree (R835). */
const spread = (n: number): string => `${n0(Math.abs(n))} denarii ${n >= 0 ? 'more' : 'less'} than you laid out`;
function prize(s: GameState, c: Certamen, p: Person): string[] {
  const b = c.b, listed = !c.foeP;
  switch (c.key) {
    case 'ruin': case 'avenge': case 'throne':
      if (listed) { exileNpc(s, p, 6); if (c.key !== 'throne') addRelation(s, p.familyId, -15); s.rivals = (s.rivals ?? []).filter((r) => r.famId !== p.familyId); }
      if (c.key === 'throne') { s.world.plebUnrest = clamp(s.world.plebUnrest - 8, 0, 100); s.world.stability = clamp(s.world.stability + 4, 0, 100); return ['unrest −8', 'stability +4']; }
      return c.key === 'ruin' ? [fx.dignitas(s, 8), fx.influence(s, 8)] : [fx.dignitas(s, 12), fx.stress(s, -10)];
    case 'command': { const w = s.world.wars.find((x) => x.id === c.aim), r = commandRank(s); s.flags.warAskedYear = s.year; if (!w || !r || s.player.command) return [fx.influence(s, 10)]; const n = PROVINCES[w.province]?.name ?? ''; giveCommand(s, r, w.province, { years: 1 }); return [`you leave for ${n}`]; }
    case 'college': return collegeOf(s) ? [fx.dignitas(s, 8)] : [...ordained(s, c.aim as College), fx.dignitas(s, 15)].filter(Boolean);
    case 'ear': { const g = s.people[c.aim!]; if (g) addOpinion(g, 25, 'He found you worth listening to'); return ['his opinion of you +25', fx.influence(s, 10)]; }
    case 'recall': { const t = exileTerm(s); if (t === undefined) return []; const to = yearsBetween(s.year, t) > 2 ? addYears(t, -2) : addYears(s.year, 1); setExileTerm(s, to); return [`your exile ends in ${yearLabel(to)}`]; }
    case 'citizen': grantCitizenship(s, 'by decree, for your services'); return [fx.dignitas(s, 5)];
    case 'match': {
      const who = s.people[c.aim!], pay = b.t === 'scales' ? Math.min(Math.max(0, s.player.money), b.pledged) : 0, out = pay ? [fx.money(s, -pay)] : [];
      if (c.bride) { marryOwnClass(s, who.id, c.bride); return [...out, `she brings ${n0(c.bride.dowry)} denarii`]; }
      const x = s.people[c.aim2!], m = marriageCandidates(s, who.id).find((y) => y.person.id === x.id), dowry = m?.dowry ?? 0;
      if (m?.houseId && m.houseId !== x.familyId && s.families[m.houseId]) { x.familyId = m.houseId; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; }
      const house = gentes(s.families[x.familyId].nomen);
      marry(s, who, x, dowry);
      return [...out, `the ${house}: relation +30`, dowry ? `her dowry ${n0(dowry)} denarii` : ''].filter(Boolean);
    }
    case 'fortune': return [b.t === 'market' ? spread(b.gain) : '', fx.influence(s, 6)].filter(Boolean);
    case 'street': return [fx.popularity(s, 12), fx.clients(s, 10)];
    case 'army': if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + 10, 0, 100); return ['loyalty +10', fx.dignitas(s, 4)];
    case 'debt': {
      let off = 0; if (s.player.money < 0) { off += Math.round(-s.player.money / 2); s.player.money += off; }
      for (const x of s.player.debts ?? []) { const n = Math.round(x.amount / 2); off += n; x.amount -= n; x.due += 24; }
      return [off ? `${n0(off)} denarii struck off` : 'you owe nobody anything'];
    }
    default: return [];
  }
}
function price(s: GameState, c: Certamen, p: Person): string[] {
  const b = c.b;
  switch (c.key) {
    case 'ruin': case 'avenge': {
      const out = [fx.dignitas(s, -5), fx.popularity(s, -3)];
      if (b.t === 'props' && b.err >= 3 && !c.foeP && canBeTried(s)) { scheduleTrial(s, { charge: 'civil', prosecutorId: p.id, defendantId: s.playerId, playerRole: 'defendant', strength: 55 }); out.push('he is taking you to court'); }
      return out;
    }
    case 'match': { // she is married to him, if he had no wife; and she is not asked for again (R846)
      const x = c.bride ? undefined : s.people[c.aim2 ?? '']; s.sflags.brideLost = c.bride?.person.id ?? c.aim2 ?? '';
      if (x?.alive && !x.spouseId && !c.foeP && p.alive && !p.spouseId && p.gender !== x.gender && p.familyId !== x.familyId) { x.spouseId = p.id; p.spouseId = x.id; delete x.betrothedTo; }
      return [fx.dignitas(s, -3), fx.stress(s, 3)];
    }
    case 'throne': s.world.stability = clamp(s.world.stability - 3, 0, 100); return ['stability −3', fx.stress(s, 4)];
    case 'command': s.flags.warAskedYear = s.year; return [fx.dignitas(s, -3)];
    case 'debt': return [fx.dignitas(s, -4), fx.stress(s, 6)];
    case 'fortune': return b.t === 'market' && b.gain ? [spread(b.gain)] : [];
    case 'street': return [fx.popularity(s, -4)];
    case 'army': return [fx.dignitas(s, -3)];
    default: return [fx.dignitas(s, -3), fx.stress(s, 3)];
  }
}

// ——— "let your friends see to it" ———
/** The rest of the month's actions, spent as a plain man would spend them. */
export function certamenAuto(s: GameState, best = plain): void {
  for (let g = 0; g < 14; g++) {
    const c = certamenOf(s); if (!c) return;
    const x = best(s, c); if (!x || !strike(s, x[0], x[1])) return;
  }
}
/** The plain man: the likeliest stroke at the part that is nearest to falling. */
export function plain(s: GameState, c: Certamen): [string, number] | undefined {
  const b = c.b, can = (id: string, i = -1): boolean => strokes(s, i).some((x) => x.id === id && !x.why);
  if (b.t === 'props') { const i = b.hp.map((h, j) => ({ j, v: h > 0 ? h * 2 + (j === b.mend ? 1 : 0) - stat(player(s), columnsOf(s, c)[j][1]) / 10 : 99 })).sort((l, r) => l.v - r.v)[0].j; return can('saw', i) ? ['saw', i] : undefined; }
  if (b.t === 'stair') { for (const id of ['climb', 'talk'] as const) if (can(id)) return [id, -1]; return undefined; }
  if (b.t === 'scales') return can('nurse') && !b.mine.length ? ['nurse', -1] : can('name') ? ['name', -1] : can('meet') ? ['meet', -1] : undefined;
  if (b.t === 'market') { const h = b.price.map((v, i) => ({ v, i })), top = h.filter((x) => b.mine[x.i] && (x.v >= 6 || s.player.actionsLeft === 1 && c.until - now(s) <= 0)).sort((l, r) => r.v - l.v)[0], low = h.sort((l, r) => l.v - r.v)[0]; return top ? ['sell', top.i] : low.v <= 4 && c.until > now(s) && can('load', low.i) ? ['load', low.i] : undefined; }
  if (b.t === 'crowd') return b.night ? [b.night.n >= 3 ? 'home' : 'on', -1] : can('out') ? ['out', -1] : undefined;
  const i = (b as Doors).need.map((v, j) => ({ j, v: v ? (b as Doors).sand[j] : 99 })).sort((l, r) => l.v - r.v)[0].j; return can('terms', i) ? ['terms', i] : undefined;
}
