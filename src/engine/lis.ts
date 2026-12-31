// The one long matter of a life's first two years (R703). The house's enemy was a line on a page; here he is a man in the
// street, with a way of talking and a reason, who takes something, and in seven scenes over some fifteen months it is decided:
// won, lost, or settled at a price. What is said along the way moves two numbers, the case and the chance of peace, and every
// hint says by how much. What was decided is mentioned again: at the first canvass, at his funeral, by a child, on the tomb.
//
// The words are in data/lis.ts and data/lisPost.ts. Nothing here calls rand but the odds of a choice. The state is one line in
// s.sflags.lis (engine/lisState.ts).
import { orphan } from './solusState';
import type { Family, GameState, Person } from './types';
import { EVENTS, answered, type EventDef } from './events';
import { give, told, type Beat, type Gain, type Pick } from './scenae';
import { LIS, type LisClass, type LisKey, type LisPick, type LisT } from '../data/lis';
import { noteStood } from './forma';
import { ADFINIS, COMITIA, FUNUS, LIBERI, PAX, POST, type LisEnd, type PostPick, type PostScene, type PostT } from '../data/lisPost';
import { ageWords } from '../data/parvusOrbis';
import { chain } from './hingeDays';
import { hasAtrium } from './house';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { motherNow, steady } from './intima';
import { patronOf } from './libertusState';
import { makePerson } from './newgame';
import { marry } from './family';
import { femaleName, PRAENOMINA_M } from '../data/names';
import { fastiIn } from '../data/fasti';
import { beganInOffice } from './honosState';
import { keepLis, lisOf, lisRuns, type LisState } from './lisState';
import { clamp } from './rng';
import { addOpinion, addRelation, age, fullName, gentes, log, player, propertyValue, shortName, yearLabel, yearsBetween } from './util';
import * as fx from './effects';

export const LIS_KEYS: LisKey[] = ['test', 'limes', 'nomen', 'fama', 'servus'];
/** Which matters a birth can have. */
export const OF_CLASS: Record<LisClass, LisKey[]> = {
  noble: ['test', 'limes', 'nomen', 'fama'], novus: ['test', 'limes', 'nomen', 'fama'], heir: ['limes', 'fama'], poor: ['nomen', 'servus'], lib: ['nomen', 'servus'],
};
const CLASS: Partial<Record<string, LisClass>> = { patrician: 'noble', nobilis: 'noble', novus: 'novus', heir: 'heir', plebs: 'poor', libertus: 'lib' };
export const lisClass = (s: GameState): LisClass | undefined => CLASS[s.sflags.background ?? ''];
/** The month of the first scene, and the months from each to the next (one in two of the longer ones waits a month more). */
export const FIRST = 2, GAPS = [2, 2, 2, 3, 2, 2, 2];
/** A matter whose next scene has not been able to come for so long is settled by others. */
const LAPSED = 10;
/** A man away on his own affairs is told in time that his day has been set. */
const WARNED = 5;
/** Away for the state, or held: no judgment is given against him (Digest 4.6.1, on those absent without fault). */
const excused = (s: GameState): boolean => { const pc = player(s), p = s.player; return !!(p.soldier || p.staffPost || p.post || p.command || pc.exiled || pc.currentOffice || isCaptive(s) || isWard(s) || s.princepsId === pc.id); };
/** One that could not even begin (he left Rome in his first month) may still begin until this month. */
const OPENS = 48;
/** One point of either number, in the odds of the last day. */
const PER_CASE = 0.04, PER_PEACE = 0.08;
const TOWNS = ['Lanuvium', 'Praeneste', 'Aricia', 'Nomentum'];

const now = (s: GameState): number => s.stats.monthsPlayed;
const lot = (s: GameState, word: string): number => steady(s.seed, s.playerId, `lis ${word}`);
const theFarm = (s: GameState) => s.player.properties.find((p) => p.type === 'farm');

/** History gives this very man the consulship within these years: he does not buy up debts in a cookshop (R837, D. Junius Silanus in 63 BC). */
const consulToBe = (s: GameState, p: { praenomen: string; nomen: string; cognomen?: string }): boolean => { for (let y = s.year - 3; y <= s.year + 12; y++) if (fastiIn(s, y)?.some((n) => n.replace(/^[^A-Za-z]+/, '') === [p.praenomen, p.nomen, p.cognomen].filter(Boolean).join('|'))) return true; return false; };
// ——— who he is ———
const mayBe = (s: GameState, p: Person): boolean => p.alive && !p.exiled && !p.hist && !consulToBe(s, p) && !p.currentOffice && !p.offices.some((o) => o.office === 'consul') && p.id !== s.princepsId && p.id !== s.sflags.pretender && p.health > 45 && age(s, p) >= 32 && age(s, p) <= 60;
function aManOf(s: GameState, f: Family, woman: boolean): Person {
  const all = Object.values(s.people).filter((p) => p.familyId === f.id && mayBe(s, p) && (p.gender === 'f') === woman);
  const one = all.sort((a, b) => Math.abs(age(s, a) - 46) - Math.abs(age(s, b) - 46) || (a.id < b.id ? -1 : 1))[0];
  if (one || woman) return one ?? aManOf(s, f, false);
  // a house with nobody of the right age has a cousin who has: made without a die
  const taken = new Set(Object.values(s.people).filter((p) => p.nomen === f.nomen).map((p) => p.praenomen)), names = PRAENOMINA_M.filter((n) => !taken.has(n) && !consulToBe(s, { praenomen: n, nomen: f.nomen, cognomen: f.cognomen }));
  return makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 46 - (s.year > 0 && s.year <= 46 ? 1 : 0), birthMonth: 4, nomen: f.nomen, cognomen: f.cognomen, praenomen: (names.length ? names : PRAENOMINA_M)[Math.floor(lot(s, 'praenomen') * (names.length || PRAENOMINA_M.length))],
    keepName: true, stats: { oratory: 8, martial: 5, intrigue: 8, stewardship: 9, learning: 7 }, traits: [], health: 85, ambition: 0.4, dignitas: 40, faction: f.faction });
}
function theirHouse(s: GameState): Family | undefined {
  const known = s.families[s.sflags.inheritedFoe ?? ''];
  if (known && !known.isPlayer) return known;
  const patron = patronOf(s)?.familyId, reign = s.people[s.princepsId ?? '']?.familyId;
  const row = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== patron && f.id !== reign && f.prestige >= 20);
  const best = row.filter((f) => Object.values(s.people).some((p) => p.familyId === f.id && p.gender === 'm' && mayBe(s, p)));
  const of = best.length ? best : row;
  return of[Math.floor(lot(s, 'house') * of.length)];
}

/** At the start of the first month of the first life: which matter, and with whom. */
export function lisBegin(s: GameState): void {
  const c = lisClass(s);
  if (now(s) !== 0 || s.player.generation !== 1 || s.sflags.lis !== undefined || beganInOffice(s) || s.gameOver || !c || s.player.soldier || isWard(s) || age(s, player(s)) < 16 || (orphan(s) && c !== 'poor')) return; // a ruined house has nothing that anybody could sue for
  const f = theirHouse(s);
  if (!f) return;
  // one that this player has not had in another game, while there is one
  const heard = s.heard?.lis ?? 0, all = orphan(s) ? (['servus'] as LisKey[]) : OF_CLASS[c], fresh = all.filter((k) => !(heard & (1 << LIS_KEYS.indexOf(k)))), of = fresh.length ? fresh : all;
  const key = of[Math.floor(lot(s, `matter ${s.sflags.background} ${s.year}`) * of.length)];
  if (s.heard) s.heard.lis = heard | (1 << LIS_KEYS.indexOf(key));
  const p = aManOf(s, f, key === 'nomen' && lot(s, 'woman') < 0.4);
  if (p.opinion > -30) addOpinion(p, -30 - p.opinion, 'Something that was done before your time');
  keepLis(s, { key, foe: p.id, step: 0, due: FIRST, did: [], end: '', mark: '', town: TOWNS[Math.floor(lot(s, 'town') * TOWNS.length)] });
}

// ——— the state as the words see it ———
/** Money as this house counts it. */
const fee = (s: GameState) => { const c = lisClass(s); return (n: number): number => Math.max(1, Math.round(c === 'poor' || c === 'lib' ? n / 12 : c === 'heir' ? n / 2.5 : n)); };
const poorOnes = (s: GameState): boolean => ['poor', 'lib'].includes(lisClass(s) ?? '');
const round = (n: number): number => (n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : Math.max(1, Math.round(n)));
/** What peace costs: a part of what he has, and less the better the two know each other. */
export const lisPrice = (s: GameState): number => round(Math.max(poorOnes(s) ? 150 : lisClass(s) === 'heir' ? 1500 : 4000, s.player.money * (poorOnes(s) ? 0.4 : 0.15)) * clamp(1.15 - 0.06 * (s.flags.lisP ?? 0), 0.5, 1.4));

/** Who judges, and how, in that year. The bishop was asked to be the judge between two people who agreed on him long before a
 *  law of Constantine's gave his word its force (Theodosian Code 1.27.1, of 318); a man's freedom he could not judge. */
function law(s: GameState, key: LisKey): Pick2 {
  const y = s.year;
  if (key === 'servus') {
    if (y < -27 && y >= -150) return { court: 'the court of the Ten', judge: 'the eldest of the Ten', open: 'There are ten men, chosen every year, who say who is free and who is not. They sit in a row on a bench that is a little too short for ten. The street has come, all of it, and stands at the back with its hats in its hands.' };
    return { court: 'the praetor\'s court', judge: 'the praetor', open: y < -27 ? 'The praetor hears it himself, since it is a man\'s freedom. He sits up on his platform with his chair and his rods, and there are forty people waiting behind you with other things. The street has come, all of it, and stands at the back.' : 'The praetor still hears these himself. It is one of the few things that they have left him. He sits very upright, and has read everything twice, and a clerk turns the water-clock over. The street has come, all of it, and stands at the back.' };
  }
  if (y >= 312) return { court: 'the bishop\'s house', judge: 'the bishop', bishop: true, open: 'You have both agreed to take it to the bishop. He asks no fee, and he will hear it this week, and the prefect\'s people would have kept it for two years. It is all one to him what gods you were brought up with. He sits in a room behind the church, at a table that people eat at, with a deacon on each side of him. He is an old man. There are marks on his wrists from the bad years, and when he sees people looking at them he pulls his sleeves down.' };
  if (y >= 98) return { court: 'the city prefect\'s court', judge: 'the judge', open: `The city prefect judges in the emperor's name, and has sent one of his own people to hear it. It is all indoors now: a long room, with a curtain at the end of it, and a secretary who takes down whatever is said by making small marks. The judge sits up on a platform, under a picture of ${y >= 293 ? 'the four emperors' : 'the emperor'}, and you are never quite sure which of them you are talking to.` };
  if (y >= -27) return { court: 'the praetor\'s court', judge: 'the judge', open: 'The judge has been taken off Caesar\'s list, like all of them now. He is a careful man with a cold. He sits under the colonnade with the water-clock beside him, and you are to have two clocks each, and when the second one is empty you are to stop, even if you are in the middle of a word.' };
  return { court: 'the praetor\'s court', judge: 'the judge', open: 'The praetor has given you a judge, as the law is, and has gone on to the next thing. The judge is an ordinary man off the list, who deals in timber. He sits on a folding chair in a corner of the Forum with two friends to advise him, and anybody may stop and listen, and about sixty people have.' };
}
interface Pick2 { court: string; judge: string; open: string; bishop?: boolean }
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

export function lisWords(s: GameState): LisT | undefined {
  const l = lisOf(s), p = l && s.people[l.foe], c = lisClass(s) ?? 'noble';
  if (!l || !p) return undefined;
  const f = p.gender === 'f', pc = player(s), fa = s.people[pc.fatherId ?? ''], dead = !fa?.alive, m = motherNow(s), w = law(s, l.key), pat = patronOf(s);
  const mum = m ? 'your mother' : c === 'lib' ? 'the old woman downstairs' : 'the old nurse', of = s.families[p.familyId]?.nomen ?? p.nomen;
  return {
    F: fullName(p), f: shortName(p), G: gentes(of), he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his', He: f ? 'She' : 'He', His: f ? 'Her' : 'His',
    cls: c, noble: c === 'noble' || c === 'heir', poor: c === 'poor' || c === 'lib', dead, hall: hasAtrium(s) ? 'hall' : 'room', mum, Mum: cap(mum), hasMum: !!m,
    farm: `${dead ? 'your' : 'your father\'s'} farm at ${l.town}`, town: l.town, slave: pc.cognomen ?? pc.praenomen, patron: pat ? shortName(pat) : 'your old master',
    pa: c === 'lib' ? (l.key === 'servus' ? 'your patron' : 'old Syrus') : 'your father',
    did: (k) => l.did.includes(k), ...w, bishop: !!w.bishop, Judge: cap(w.judge), fee: fee(s), price: lisPrice(s), year: s.year,
  };
}

// ——— the odds and the stakes ———
export const lisOdds = {
  speak: (s: GameState): number => clamp(0.1 + PER_CASE * (s.flags.lisC ?? 0) + 0.02 * (player(s).stats.oratory ?? 0), 0.08, 0.92),
  other: (s: GameState): number => clamp(0.2 + PER_CASE * (s.flags.lisC ?? 0) + (lisOf(s)?.did.some((k) => k === 'law' || k === 'friends') ? 0.1 : 0), 0.08, 0.92),
  hand: (s: GameState): number => clamp(0.12 + PER_PEACE * (s.flags.lisP ?? 0), 0.05, 0.92),
};
const farmLost = (s: GameState, k: LisKey) => (k === 'test' || k === 'limes' || (k === 'nomen' && !poorOnes(s)) ? theFarm(s) : undefined);
const share = (s: GameState, part: number): number => (s.player.money > 0 ? -Math.min(s.player.money, round(s.player.money * part)) : 0);
/** What it costs to lose, and what it brings to win. */
export function lisStakes(s: GameState): { win: Gain; lose: Gain; also: string; alsoBad?: string } {
  const l = lisOf(s)!, fe = fee(s), land = farmLost(s, l.key), f = s.people[l.foe] ? shortName(s.people[l.foe]) : 'he';
  const alsoBad = [land ? `you lose the farm at ${l.town} (worth ${propertyValue('farm', land.condition).toLocaleString('en-US')} denarii)` : '', `${f} rises by it`].filter(Boolean).join(', ');
  const win: Record<LisKey, Gain> = {
    test: { money: fe(1500), dignitas: 6, popularity: 3, stress: -8 }, limes: { money: fe(2500), dignitas: 5, popularity: 4, stress: -8 }, nomen: { money: fe(1500), dignitas: 4, popularity: 5, stress: -10 },
    fama: { money: fe(1000), dignitas: 8, clients: 6, popularity: 4, stress: -8 }, servus: { money: fe(2400), dignitas: 4, popularity: 10, stress: -12 },
  };
  const lose: Record<LisKey, Gain> = {
    test: { money: share(s, land ? 0.1 : 0.5), dignitas: -5, influence: -5, stress: 12 }, limes: { money: share(s, land ? 0.1 : 0.5), dignitas: -5, influence: -5, stress: 12 },
    nomen: { money: share(s, poorOnes(s) ? 0.6 : 0.3), dignitas: -3, health: poorOnes(s) ? -4 : -1, stress: 14 },
    fama: { money: share(s, 0.2), dignitas: -8, influence: -8, popularity: -8, clients: -Math.round(s.player.clients * 0.4), stress: 14 }, servus: { money: share(s, 0.75), popularity: -3, health: -4, stress: 15 },
  };
  return { win: win[l.key], lose: lose[l.key], also: `${f} is ruined`, alsoBad };
}
/** What he takes in the second scene, whatever is answered: money, clients, strength, and the state of the farm. */
function taken(s: GameState): { g: Gain; farm?: number } {
  const l = lisOf(s)!, land = theFarm(s), pay = (n: number): Gain => ({ money: -Math.min(Math.max(0, s.player.money), round(n)) });
  if (l.key === 'test') return { g: pay(400) };
  if (l.key === 'limes') return land ? { g: pay(300), farm: -35 } : { g: pay(s.player.money * 0.15) };
  if (l.key === 'nomen') return { g: pay(s.player.money * (poorOnes(s) ? 0.3 : 0.12)) };
  if (l.key === 'fama') return { g: { clients: -Math.min(6, s.player.clients), popularity: -3 } };
  return { g: { health: -3, stress: 4 } };
}
const plus = (a: Gain | undefined, b: Gain): Gain => { const o: Gain = { ...a }; for (const k of ['money', 'clients', 'popularity', 'health', 'stress'] as const) if (b[k]) o[k] = (o[k] ?? 0) + b[k]!; return o; };
const sign = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(Math.round(n * 100))}%`;
/** What a choice adds, said as it will be counted. */
export const lisMoves = (w: [number, number] | undefined): string => [w?.[0] ? `your case ${sign(w[0] * PER_CASE)}` : '', w?.[1] ? `chance of peace ${sign(w[1] * PER_PEACE)}` : ''].filter(Boolean).join(', ');

type Made = Pick & { raw: LisPick };
function made(s: GameState, step: number): (Beat & { opts: Made[] }) | undefined {
  const l = lisOf(s), t = lisWords(s);
  if (!l || !t) return undefined;
  const b = LIS[l.key].scenes[step].beat(t), hurt = step === 1 ? taken(s) : undefined, st = step === 6 ? lisStakes(s) : undefined;
  return { text: b.text, opts: b.opts.map((x): Made => {
    const { w, way, ...p } = x;
    if (way === 'terms') return { ...p, raw: x, g: { money: -t.price, stress: -8 }, also: `it is settled with the ${t.G}, and nothing more is lost` };
    if (st) return way === 'hand'
      ? { ...p, raw: x, p: lisOdds.hand(s), g: { dignitas: 4, influence: 3, stress: -12 }, also: `peace with the ${t.G}`, bg: st.lose, alsoBad: st.alsoBad }
      : { ...p, raw: x, p: way === 'speak' ? lisOdds.speak(s) : lisOdds.other(s), g: way === 'speak' ? { ...st.win, dignitas: (st.win.dignitas ?? 0) + 3 } : { ...st.win, influence: -3 }, also: st.also, bg: way === 'speak' ? st.lose : { ...st.lose, influence: (st.lose.influence ?? 0) - 3 }, alsoBad: st.alsoBad };
    const land = hurt?.farm ? `the farm's condition −${Math.min(-hurt.farm, theFarm(s)?.condition ?? 0)}` : '';
    return { ...p, raw: x, g: hurt ? plus(p.g, hurt.g) : p.g, ...(p.p === undefined ? {} : { bg: hurt ? plus(p.bg, hurt.g) : p.bg, alsoBad: land || undefined }), also: [land, lisMoves(w)].filter(Boolean).join(', ') || undefined };
  }) };
}

// ——— the scenes ———
/** At home, and free to walk about. */
const home = (s: GameState): boolean => { const pc = player(s); return !s.gameOver && pc.alive && !pc.exiled && !isCaptive(s) && s.player.inRome && !isWard(s) && !s.player.soldier && !s.player.command && !s.player.staffPost && s.princepsId !== pc.id; };
const foeNow = (s: GameState): Person | undefined => { const p = s.people[lisOf(s)?.foe ?? '']; return p?.alive && !p.exiled ? p : undefined; };
export const lisId = (key: LisKey, step: number): string => `lis_${key}_${step + 1}`;

function ended(s: GameState, end: LisEnd): string {
  const l = lisOf(s)!, foe = s.people[l.foe], fam = s.families[foe?.familyId ?? ''], pc = player(s), was = LIS[l.key].was(lisWords(s)!), land = theFarm(s);
  const out: string[] = [];
  keepLis(s, { ...l, end, step: 7, due: now(s) + GAPS[6] });
  s.flags.lisEndAt = now(s);
  if (end === 'victus') {
    const gone = farmLost(s, l.key);
    if (gone) { s.player.properties = s.player.properties.filter((x) => x.id !== gone.id); out.push(`You lose the case, and the farm at ${l.town} is no longer yours.`); } else out.push(l.key === 'servus' ? 'You lose the case. By the evening the street has bought you from him, and he has freed you in the proper form.' : 'You lose the case.');
    if (foe) { foe.dignitas += 40; foe.ambition = Math.max(foe.ambition, 0.9); addOpinion(foe, 5, `Beat you in the matter of ${was}`); }
    if (fam) { fam.prestige += 2; fam.wealth = Math.round(fam.wealth * 1.1); }
  } else if (end === 'vici') {
    out.push('You win the case.');
    if (land && (l.key === 'limes' || l.key === 'test')) land.condition = Math.max(land.condition, 80);
    if (foe) { foe.dignitas = Math.round(foe.dignitas * 0.4); foe.ambition = 0; addOpinion(foe, -25, `You ruined him over ${was}`.replace('him', foe.gender === 'f' ? 'her' : 'him')); }
    if (fam) { fam.prestige = Math.max(0, fam.prestige - 3); fam.wealth = Math.round(fam.wealth * 0.6); }
  } else {
    if (land && l.key === 'limes') land.condition = Math.max(land.condition, 80);
    if (foe) addOpinion(foe, 45, `You made peace over ${was}`);
    if (fam) {
      // only terms end a feud (util.ts FEUD_CAP): these are the terms, and with them the old enmity is over (engine/inimicitiae.ts)
      if (s.sflags.nemesis === fam.id) delete s.sflags.nemesis;
      if (s.sflags.inheritedFoe === fam.id) s.sflags.inimEnd = 'pax';
      fam.relation = Math.max(fam.relation, 8);
    }
  }
  const who = foe ? shortName(foe) : 'his enemy';
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} ${end === 'vici' ? `won his case against ${who} over ${was}` : end === 'victus' ? `lost to ${who} over ${was}, before all Rome` : `made peace with ${who} over ${was}`}.`);
  return out.join(' ');
}
function onward(s: GameState, k: string | undefined, w: [number, number] | undefined): void {
  const l = lisOf(s)!;
  s.flags.lisC = (s.flags.lisC ?? 0) + (w?.[0] ?? 0); s.flags.lisP = (s.flags.lisP ?? 0) + (w?.[1] ?? 0);
  keepLis(s, { ...l, did: k ? [...l.did, k] : l.did, step: l.step + 1, due: now(s) + GAPS[l.step] + (l.step === 2 || l.step === 4 ? (lot(s, `gap ${l.step}`) < 0.5 ? 1 : 0) : 0) });
}
const more = (out: string, ...x: string[]): string => { const y = x.filter(Boolean); return y.length ? `${out}\n\n${y.map((z) => cap(z.replace(/[.]$/, ''))).join('. ')}.` : out; };

for (const key of LIS_KEYS) {
  chain(`lis_${key}`, LIS[key].title, lisId(key, 0));
  LIS[key].scenes.forEach((sc, step) => {
    const def: EventDef = told({ id: lisId(key, step), image: sc.image, title: () => sc.title, arc: { id: `hg_lis_${key}`, stage: step + 1, of: 7 },
      valid: (s) => { const l = lisOf(s); return home(s) && !!l && l.key === key && OF_CLASS[lisClass(s) ?? 'noble'].includes(key) && l.step === step && !l.end && !!foeNow(s); } }, {
      acts: 1, most: 4, who: (s) => foeNow(s), beat: (s) => made(s, step),
      then: (s, _c, _i, p, out, ok) => {
        const x = (p as Made).raw;
        if (x.way === 'terms') return more(out, ended(s, 'pax'));
        if (x.way) return more(out, ended(s, ok ? (x.way === 'hand' ? 'pax' : 'vici') : 'victus'));
        const land = step === 1 ? taken(s).farm : undefined, f = theFarm(s), hurt = land && f ? Math.min(-land, f.condition) : 0;
        if (hurt) f!.condition -= hurt;
        onward(s, x.k, ok ? x.w : undefined);
        return more(out, hurt ? `the farm's condition −${hurt}` : '', ok ? lisMoves(x.w) : '');
      },
    });
    EVENTS[def.id] = def;
  });
}

/** He dies, or is sent away, before it is over: the matter falls to a house that never wanted it. */
EVENTS.lis_mors = told({ id: 'lis_mors', image: '⚱', title: () => 'Nobody to Be Angry With', valid: (s) => home(s) && lisRuns(s) && !foeNow(s) && !!s.people[lisOf(s)!.foe] }, {
  acts: 1,
  beat: (s) => {
    const l = lisOf(s)!, t = lisWords(s)!, dead = !s.people[l.foe].alive, was = LIS[l.key].was(t);
    return { text: `${t.f} is ${dead ? 'dead' : 'gone from Rome, and not coming back'}. You hear it from the barber.\n\nThe nephew comes in the evening. He has a box under his arm with everything in it that has to do with ${was}, and he puts it down on your table as one puts down something that has been leaking. "I never understood it," he says. "${t.He} used to talk about it at breakfast. I've a wife who's expecting, and I've the roof." He looks at the box. "What does one do with it?"`,
      opts: [
        { say: 'Put it on the fire, the two of you, with a jug of wine.', then: 'It makes a very good fire. He stays until the jug is empty and tells you about the roof. It is only when he has gone that you find that you had things still to say, and had been getting them ready', g: { stress: -5, influence: 3 }, also: `peace with the ${t.G}`, k: 'pax' },
        { say: 'Tell him that he can sign it, there, at the bottom.', then: 'He signs. He would have signed anything. You have won, on paper, and you put the paper with the other papers', g: { money: t.fee(500), dignitas: 1, stress: 2 }, also: 'the matter is won', k: 'vici' },
      ] };
  },
  then: (s, _c, _i, p, out) => { const end = p.k === 'pax' ? 'pax' : 'vici'; ended(s, end); keepLis(s, { ...lisOf(s)!, step: 8, mark: 'mors' }); return out; },
});

// ——— what is left of it ———
const VOTES = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)} votes at this poll`;
function postWords(s: GameState): PostT | undefined {
  const l = lisOf(s), t = lisWords(s);
  if (!l?.end || !t) return undefined;
  const c = childWho(s), b = brideOf(s), foe = s.people[l.foe], fem = c?.gender === 'f';
  return { ...t, key: l.key, end: l.end, mark: l.mark, was: LIS[l.key].was(t), child: c ? (fem ? c.nomen : c.praenomen) : 'The child', cHe: fem ? 'She' : 'He', chis: fem ? 'her' : 'his', chim: fem ? 'her' : 'him', bride: b ? shortName(b) : femaleName(foe.nomen), bAge: b ? age(s, b) : 20,
    ago: '', odds: fx.checkChance(s, 'oratory', 9), dowry: bringing(s) };
}
/** A scene of data/lisPost.ts as an event: what his house thinks of it, and the votes it is worth, are in the hint and in the result. */
function after(id: string, sc: (s: GameState) => PostScene, ready: (s: GameState) => boolean, who: (s: GameState) => Person | undefined, then?: (s: GameState, k: string) => string | void): void {
  const beat = (s: GameState): (Beat & { opts: (Pick & { raw: PostPick })[] }) | undefined => {
    const t = postWords(s);
    if (!t) return undefined;
    const b = sc(s).beat(t);
    return { text: b.text, opts: b.opts.map((x) => {
      const rel = x.rel ? `the ${t.G} ${x.rel < 0 ? '−' : '+'}${Math.abs(x.rel)}` : '';
      const wed = x.k === 'wed' ? `you marry her; the dowry is ${t.dowry.toLocaleString('en-US')} denarii` : '';
      return { ...x, raw: x, also: [rel, x.votes ? VOTES(x.votes) : '', wed].filter(Boolean).join(', ') || undefined, ...(x.badVotes !== undefined ? { alsoBad: x.badVotes ? VOTES(x.badVotes) : 'no votes by it' } : {}) };
    }) };
  };
  const title = (s: GameState): string => { try { return sc(s).title; } catch { return ''; } };
  EVENTS[id] = told({ id, image: { lis_comitia: '🗳', lis_funus: '⚱', lis_liberi: '👦', lis_adfinis: '💍', lis_vici: '🪙', lis_victus: '🚪', lis_pax: '🍷' }[id], title, valid: (s) => home(s) && !!lisOf(s)?.end && ready(s) }, {
    acts: 1, who, beat,
    then: (s, _c, _i, p, out, ok) => {
      const x = (p as Pick & { raw: PostPick }).raw, l = lisOf(s)!, fam = s.people[l.foe]?.familyId, v = ok ? x.votes : x.badVotes, t = lisWords(s)!;
      if (x.rel && fam && s.families[fam]) addRelation(s, fam, x.rel);
      if (v) { s.flags.lisVotes = v; s.flags.lisVotesYear = s.player.candidacy?.year ?? s.year; }
      if (id === 'lis_comitia' && /^(stand|chair|arm|story)$/.test(x.k ?? '')) { const f = s.people[l.foe]; noteStood(s, l.foe, 1); if (f && f.opinion < 5) f.opinion = 5; } // he has said in the street what he thinks of you: it is what he thinks now (R728)
      const extra = then?.(s, x.k ?? '');
      return more(out, x.rel ? `the ${t.G} ${x.rel < 0 ? '−' : '+'}${Math.abs(x.rel)}` : '', v ? VOTES(v) : '', extra ?? '');
    },
  });
}
for (const end of ['vici', 'victus', 'pax'] as const) {
  after(`lis_${end}`, (s) => (end === 'pax' ? PAX[lisOf(s)!.key] : POST[end]), (s) => { const l = lisOf(s)!; return l.end === end && l.step === 7 && !!foeNow(s); }, foeNow, (s, k) => { keepLis(s, { ...lisOf(s)!, step: 8, mark: k }); });
}
const over = (s: GameState): LisState | undefined => { const l = lisOf(s); return l?.end && l.step === 8 ? l : undefined; };
/** The child who asks: old enough to have heard it, and young enough to ask. */
const childWho = (s: GameState): Person | undefined => player(s).childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && c.familyId === s.playerFamilyId && age(s, c) >= 7 && age(s, c) <= 12).sort((a, b) => age(s, b) - age(s, a) || (a.id < b.id ? -1 : 1))[0];
/** A grown woman of that house who is free, or a niece from the country: twenty at the least. */
const brideOf = (s: GameState): Person | undefined => { const fam = s.people[lisOf(s)?.foe ?? '']?.familyId, l = s.sflags.lisBride; return l ? s.people[l] : Object.values(s.people).filter((p) => p.alive && p.gender === 'f' && p.familyId === fam && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !p.hist && age(s, p) >= 20 && age(s, p) <= 28 && p.id !== lisOf(s)?.foe).sort((a, b) => age(s, a) - age(s, b) || (a.id < b.id ? -1 : 1))[0]; };
const bringing = (s: GameState): number => { const f = s.families[s.people[lisOf(s)?.foe ?? '']?.familyId ?? '']; return Math.round(Math.min(20_000, Math.max(2000, (f?.wealth ?? 0) * 0.04)) / 100) * 100; };
const single = (s: GameState): boolean => { const pc = player(s); return !pc.spouseId && !pc.betrothedTo && age(s, pc) >= 20 && age(s, pc) <= 36 && !s.flags.peregrinus && !isPoorBorn(s) && !s.people[pc.fatherId ?? '']?.alive; };
const isPoorBorn = (s: GameState): boolean => poorOnes(s);

after('lis_comitia', () => COMITIA, (s) => !!over(s) && !!s.player.candidacy && !!foeNow(s), foeNow);
after('lis_funus', () => FUNUS, (s) => !!over(s) && s.people[over(s)!.foe]?.alive === false, (s) => s.people[lisOf(s)?.foe ?? '']);
after('lis_liberi', () => LIBERI, (s) => !!over(s) && !!childWho(s), childWho);
after('lis_adfinis', () => ADFINIS, (s) => over(s)?.end === 'pax' && single(s) && !!foeNow(s) && !!brideOf(s), brideOf, (s, k) => {
  const b = brideOf(s);
  if (k !== 'wed' || !b) return '';
  const d = bringing(s);
  marry(s, player(s), b, d);
  return `the dowry: +${d.toLocaleString('en-US')} denarii`;
});

// ——— the months ———
const waiting = (s: GameState): number => s.pending.findIndex((e) => e.eventId.startsWith('lis_'));
const push = (s: GameState, eventId: string): void => { const pid = eventId === 'lis_liberi' ? childWho(s)?.id : lisOf(s)?.foe; s.pending.push({ eventId, ctx: pid ? { pid } : {} }); };
/** What a man may be asked about it years later: each once, and in a month with nothing else in it. */
function echo(s: GameState): string | undefined {
  const l = over(s);
  if (!l || l.mark === 'mors' || l.mark === 'lapsed' || !s.people[l.foe]) return undefined;
  const since = now(s) - (s.flags.lisEndAt ?? 0), foe = s.people[l.foe];
  if (s.player.candidacy && !s.flags.lisComit && foeNow(s)) return 'lis_comitia';
  if (!foe.alive && !s.flags.lisFun) {
    // told by the other house's own scene (rivalFuneral.ts), or long ago: then there is nothing more to tell
    if (s.sflags.funeralOf === foe.id || foe.deathYear === undefined || yearsBetween(foe.deathYear, s.year) > 1) { s.flags.lisFun = 1; return undefined; }
    return 'lis_funus';
  }
  if (since >= 48 && !s.flags.lisAdf && l.end === 'pax' && single(s) && foeNow(s)) {
    if (!brideOf(s)) {
      const y = s.year - 20 - (s.year > 0 && s.year <= 20 ? 1 : 0);
      s.sflags.lisBride = makePerson(s, { familyId: foe.familyId, gender: 'f', birthYear: y, birthMonth: 0, nomen: femaleName(s.families[foe.familyId]?.nomen ?? foe.nomen), stats: { oratory: 7, martial: 2, intrigue: 7, stewardship: 9, learning: 11 }, traits: ['honest'], health: 90, ambition: 0.3, opinion: 10, faction: foe.faction }).id;
    }
    return 'lis_adfinis';
  }
  if (since >= 96 && !s.flags.lisLib && childWho(s)) return 'lis_liberi';
  return undefined;
}
const DONE: Record<string, string> = { lis_comitia: 'lisComit', lis_funus: 'lisFun', lis_adfinis: 'lisAdf', lis_liberi: 'lisLib' };
answered.push((s, id, opt) => {
  if (DONE[id]) { s.flags[DONE[id]] = 1; s.flags.lisEchoAt = now(s); return; }
  // a man with nothing to give has said that he can do nothing (engine/lastAnswer.ts): it goes on without him
  const l = lisOf(s), n = id.startsWith('lis_') ? EVENTS[id]?.arc?.stage : undefined;
  if (l && !l.end && n === l.step + 1 && opt >= 4) onward(s, undefined, undefined);
  if (l?.end && l.step === 7 && id === `lis_${l.end}`) keepLis(s, { ...l, step: 8, mark: 'cool' });
});

/** Too much in the month already: a great day of the age, or more than so many other scenes. */
const crowded = (l: GameState['pending'], most: number): boolean => l.length > most || l.some((e) => EVENTS[e.eventId]?.arc || /^(hw|clades|civil_war|election|polling|trial)/.test(e.eventId));
/** Before the other scenes of the month are chosen: his is due, and takes a month with nothing in it yet. */
export function lisMonthly(s: GameState): void {
  const l = lisOf(s);
  if (!l || s.gameOver || waiting(s) >= 0) return;
  // (this is asked before the month has turned: what is put before him now, he sees in the next)
  const at = now(s) + 1, late = at - l.due;
  if (l.step < 8) {
    if (late >= LAPSED) { // he has been away too long: others have settled it for him, or it never began
      if (l.end) keepLis(s, { ...l, step: 8, mark: 'cool' });
      else if (l.step >= 2 && !s.player.inRome && !excused(s) && foeNow(s)) {
        // his day was called, and he was not there: who does not come has lost (Twelve Tables 1.8)
        const t = lisWords(s)!, st = lisStakes(s).lose, cost = give(s, st, foeNow(s)), rest = ended(s, 'victus');
        log(s, `Your day came in ${t.court}, and your name was called three times, and you were not in Rome. Judgment is given for ${t.f}. ${rest}${rest ? ' ' : ''}${cap(cost.join(', '))}.`, 'bad');
      } else if (!l.step) { if (at > OPENS) delete s.sflags.lis; else keepLis(s, { ...l, due: at + 1 }); } else {
        const t = lisWords(s);
        if (t) log(s, `While you were away the matter with ${t.f} was settled for you. Nobody won it.`, 'family');
        // no terms were made: the two houses stand as they stood
        keepLis(s, { ...l, end: 'pax', step: 8, mark: 'lapsed' });
      }
      return;
    }
    if (late === WARNED && l.step >= 2 && !l.end && !s.player.inRome && !excused(s)) {
      const t = lisWords(s);
      if (t) log(s, `A letter from home: ${t.f} has asked for a day to be set. If you are not in Rome within ${LAPSED - WARNED} months, judgment will be given against you.`, 'bad');
    }
    // kept waiting, it comes beside one other scene, but never beside a great day
    if (late < 0 || !home(s) || crowded(s.pending, late > 1 ? 1 : 0)) return;
    if (l.end && !foeNow(s)) { keepLis(s, { ...l, step: 8 }); return; }
    push(s, l.end ? `lis_${l.end}` : foeNow(s) ? lisId(l.key, l.step) : 'lis_mors');
    return;
  }
  if (s.pending.length || !home(s) || now(s) - (s.flags.lisEchoAt ?? -99) < 3) return;
  const e = echo(s);
  if (e && EVENTS[e].valid!(s, {})) push(s, e);
}
/** At the end of the month's work: a great day of the age has come into the same month, or the month is full; his waits for the next. */
export function lisYields(s: GameState): void {
  const i = waiting(s);
  if (i < 0) return;
  if (crowded(s.pending.filter((_e, k) => k !== i), 1)) s.pending.splice(i, 1);
}

/** The one line of the overview while it runs (ui/threads.tsx). */
export function lisLine(s: GameState): { text: string; pid: string; tip: string } | undefined {
  const l = lisOf(s), t = lisWords(s);
  if (!l || l.end || !t || l.step < 1) return undefined;
  const best = Math.max(lisOdds.speak(s), lisOdds.other(s));
  return { pid: l.foe, text: LIS[l.key].line(t, l.step), tip: `As it stands you would have a ${Math.round(best * 100)}% chance before ${t.judge}, and a ${Math.round(lisOdds.hand(s) * 100)}% chance of making peace on the day. What you answer in the scenes still to come moves both.` };
}
/** The last page of his life (engine/legacyLines.ts). */
export function lisLegacy(s: GameState): string | undefined {
  const l = lisOf(s), p = l && s.people[l.foe], t = lisWords(s);
  if (!l?.end || l.mark === 'lapsed' || !p || !t) return undefined;
  const w = LIS[l.key].was(t), f = shortName(p), hers = p.gender === 'f';
  // a freedman of the first start is past thirty when he goes to law: he was no boy
  const at = s.flags.lisEndAt, y = at === undefined ? undefined : Math.floor((yearsBetween(player(s).birthYear, s.year) * 12 + s.month - player(s).birthMonth - (now(s) - at)) / 12); // counted back from today: the mark is in months played, not a year (R831)
  const old = Math.max(17, y ?? 17), boy = old < 19;
  return l.end === 'vici' ? `At ${boy ? 'seventeen' : ageWords(old)} he beat ${f} over ${w}. ${l.mark === 'clemens' ? `He bought one thing back for ${hers ? 'her' : 'him'} at the sale, and it is that which is told.` : 'The old people still speak of the sale.'}`
    : l.end === 'victus' ? `He lost to ${f} over ${w} ${boy ? 'before he was eighteen' : `at ${ageWords(old)}`}. Those who knew him say that everything he did afterwards began on that day.`
      : `He made his peace with ${f} over ${w} ${boy ? 'when he was hardly more than a boy' : `at ${ageWords(old)}`}. ${s.families[p.familyId]?.alliance ? 'The two houses have been one family since.' : `Two of the ${t.G} walked behind him.`}`;
}
