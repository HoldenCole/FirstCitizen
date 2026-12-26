// A day in the Senate (R543): what is put before the House, how many come, in what order they are asked, and what they say.
//
// The matters are in data/curiaMatters.ts and curiaMattersEmpire.ts, the words about the laws in data/curiaLaws.ts.
//
// Attendance. A House of six hundred was seldom full: some four hundred was a crowd (Cicero, ad Atticum 1.14.5), two
// hundred just before the December holidays was thought good (ad Quintum fratrem 2.1.1), and in the hot months the
// senators were at their villas. Under the Republic no law set a number for ordinary business, but some business had
// one: a hundred for leave to keep a Bacchic shrine (186 BC), two hundred to excuse a man from the laws (the Cornelian
// law of 67 BC: Asconius 59 C). Augustus wanted four hundred until 11 BC (Dio 54.35.1), then fixed the number by the
// kind of business (55.3); Constantius made do with fifty for naming praetors (Theodosian Code 6.4.9, AD 356).
//
// The order. Until Sulla the princeps senatus was asked first; after him the consuls-designate, then the consulars, the
// praetorians and so down the ranks (Gellius 14.7.9; Varro), until the sun went down. The men at the back were seldom
// asked, and voted with their feet. A magistrate was not asked: he spoke when he liked.
//
// The votes themselves are worked out as before, over the whole House (engine/senate.ts); the count that is given out is
// that vote in proportion, among the men who came. Nothing here draws from the game's dice.
import type { DebateSpeech, GameState, Motion, Person, SenateDay } from './types';
import { DECREES, LAWS, type WorldNum } from '../data/laws';
import { LATE_REPUBLIC, MIDDLE_REPUBLIC, stanceOf, type Matter } from '../data/curiaMatters';
import { CHRISTIAN_SENATE, EARLY_EMPIRE, LATE_EMPIRE } from '../data/curiaMattersEmpire';
import { CURIA_YEARS, FLOOR, GRAVE, LIGHT } from '../data/curiaYears';
import { DECREE_WORDS, LAW_WORDS, type Words } from '../data/curiaLaws';
import { PRODIGIA_COMMON, PRODIGIA_IMPERIAL, PRODIGIA_LIVY, PRODIGIA_OBSEQUENS } from '../data/prodigia';
import { imperialNames } from './factionNames';
import { fastiOnRails } from './fasti';
import { figure } from './timeline';
import { applyWorldDeltas, hasHeld, player, rankOf, shortName, yearLabel } from './util';
import { tell, tellIndex, untold, type Line } from './told';
import { clamp, rand } from './rng';
import * as fx from './effects';

// ————— what is put before the House —————
const ERAS: { id: string; from: number; to: number; list: Matter[] }[] = [
  { id: 'a', from: -218, to: -134, list: MIDDLE_REPUBLIC },
  { id: 'b', from: -133, to: -31, list: LATE_REPUBLIC },
  { id: 'c', from: -27, to: 192, list: EARLY_EMPIRE },
  { id: 'd', from: 193, to: 311, list: LATE_EMPIRE },
  { id: 'e', from: 312, to: 420, list: CHRISTIAN_SENATE },
];
export const MATTERS: Matter[] = [...ERAS.flatMap((e) => e.list), ...CURIA_YEARS.map((d) => d.m)];
const BY_KEY = new Map(MATTERS.map((m) => [m.key, m]));
export const matterOf = (m?: Motion): Matter | undefined => (m?.decreeId ? BY_KEY.get(m.decreeId) : undefined);
// a matter is a decree of the House like the others: the vote, the page and the bots read it from the same table
for (const m of MATTERS) DECREES[m.key] = { id: m.key, name: m.title, desc: m.desc, stance: stanceOf(m) };

const FX_NAME: Partial<Record<WorldNum, string>> = {
  treasury: 'treasury', stability: 'stability', plebUnrest: 'the people\'s unrest', alliesDiscontent: 'the allies\' discontent', corruption: 'corruption',
  grain: 'grain', militaryStrength: 'military strength', slaveUnrest: 'the slaves\' unrest',
};
/** What the matter does if it is carried, in numbers. */
export function matterEffects(m: Matter): string {
  const parts = (Object.entries(m.fx) as [WorldNum, number][]).filter(([, n]) => n).map(([k, n]) => `${FX_NAME[k] ?? k} ${n < 0 ? '−' : '+'}${Math.abs(n).toLocaleString('en-US')}`);
  const t = parts.join('; ');
  return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : m.power === 'asks' ? 'A letter is sent. Nothing else changes.' : 'It is entered in the acts. Nothing else changes.';
}
/** A matter carried (engine/senate.ts enactDecree). */
export function enactMatter(s: GameState, m: Motion): void {
  const x = matterOf(m);
  if (x) applyWorldDeltas(s, x.fx);
}

const spans = (m: Matter): number => m.years.reduce((a, [f, t]) => a + t - f + 1, 0);
/** A matter of its own years, and not one of the standing business of an age. */
export const isDated = (m: Matter): boolean => spans(m) <= 12;
const inYear = (m: Matter, y: number) => m.years.some(([f, t]) => y >= f && y <= t);
/** The consuls went in on 15 March until 153 BC, and on 1 January from then on. */
const newYear = (y: number): number[] => (y < -153 ? [2, 3] : [0, 1]);
const inMonth = (s: GameState, m: Matter) => !m.months || (m.months === 'newyear' ? newYear(s.year) : m.months).includes(s.month);

/** The year whose business the House does: an emperor's House never goes back to the Republic's, nor the other way. Caesar's
 *  own House, while history runs, still does the Republic's: it drew no lots for Asia and Africa yet. */
const yearOfBusiness = (s: GameState) => (imperialNames(s) && !(s.year < -27 && fastiOnRails(s)) ? Math.max(-27, s.year) : Math.min(-31, Math.max(-218, s.year)));

/** A matter that is put as if Caesar were somebody else: not put to a House whose Caesar is the player. */
const ofCaesar = (m: Matter): boolean => /Caesar|\b[Ee]mperor/.test(`${m.title} ${m.desc}`);
/** The matters that could be put to the House this month. */
export function mattersNow(s: GameState): Matter[] {
  const y = yearOfBusiness(s);
  const e = ERAS.find((x) => y >= x.from && y <= x.to) ?? ERAS[ERAS.length - 1];
  return e.list.filter((m) => inYear(m, y) && inMonth(s, m) && (m.when?.(s) ?? true) && !(s.princepsId === s.playerId && ofCaesar(m)) && !s.senate.history.some((h) => h.title.startsWith(m.title) && s.year - h.year < (m.every ?? (m.key === 'prodigies' ? 2 : 3))));
}

// ————— the House's own days (data/curiaYears.ts, R557) —————
const askedOf = (s: GameState, m: Matter, n = 2) => s.senate.history.some((h) => h.title.startsWith(m.title) && s.year - h.year < n);
/** What must have happened as history has it for the matter to be there: a battle lost, a man alive, the Ides told. */
const lives = (...who: string[]) => (s: GameState): boolean => who.every((k) => figure(s, k)?.alive);
const beaten = (day: string) => (s: GameState): boolean => s.sflags[`hwc_hannibal_${day}`] === 'lost';
const theThree = (s: GameState): boolean => s.sflags.triumviri !== undefined;
const HOLDS: Record<string, (s: GameState) => boolean> = {
  y_spring: beaten('trasimene'), y_captives: (s) => beaten('cannae')(s) && !s.player.inRome, /* a man in the city hears it in a scene of its own: arcCannae.ts han_varro */ y_empty: beaten('cannae'), y_sicily: lives('africanus'),
  y_bona_dea: lives('clodius'), y_acta: lives('pompey_m'), y_corn_care: lives('pompey_m'), y_cicero_house: lives('cicero', 'clodius'),
  y_two_gauls: lives('caesar'), y_march: lives('caesar', 'pompey_m'), y_both: lives('caesar', 'pompey_m'),
  y_marcellus: (s) => lives('caesar')(s) && !lives('pompey_m')(s), y_amnesty: theThree, y_young_caesar: theThree, y_mutina: theThree, y_divus: theThree,
};
/** The recorded matter due this month (or left over from the last one, if the floor was taken), while history runs on. */
export function dayMatter(s: GameState): { id: string; title: string; params: Record<string, string> } | undefined {
  if (!fastiOnRails(s)) return undefined;
  const f = FLOOR.find((x) => x.year === s.year && (x.month === s.month || x.month + 1 === s.month) && !askedOf(s, BY_KEY.get(x.key)!) && (HOLDS[x.key]?.(s) ?? true));
  const m = f && BY_KEY.get(f.key);
  return m && { id: m.key, title: m.title, params: { effects: matterEffects(m) } };
}
/** The men who are known to have spoken to it, alive and in the House, with their side and the words given to them here. */
export function dayVoices(s: GameState, m: Motion): { p: Person; stance: 'for' | 'against'; line: string }[] {
  const said = FLOOR.find((x) => x.key === m.decreeId && x.year === s.year)?.said ?? [];
  return said.flatMap(([who, stance, line]) => {
    const p = [who, ...(SAME[who] ?? [])].map((k) => figure(s, k)).find((x) => x);
    return p?.alive && p.senator && !p.exiled && p.id !== s.playerId ? [{ p, stance, line }] : [];
  });
}
const SAME: Record<string, string[]> = { cicero: ['cicero_y'], pompey_m: ['pompey'] };
/** A month of a great day: Cannae, the Ides, the fall of an emperor. Light business stays off the floor. */
export const graveMonth = (s: GameState): boolean => fastiOnRails(s) && GRAVE.some(([y, a, b]) => y === s.year && s.month >= a && s.month <= b);
const light = (m: Matter): boolean => m.draw === -1 || LIGHT.includes(m.key);

/** The next matter, one that belongs to this very year before the standing business; none is taken up twice while
 *  another waits. Undefined when nothing fits. */
export function nextMatter(s: GameState): { id: string; title: string; params: Record<string, string> } | undefined {
  const grave = graveMonth(s), fits = mattersNow(s).filter((m) => !grave || !light(m));
  if (!fits.length) return undefined;
  const e = ERAS.find((x) => x.list.includes(fits[0]))!;
  let m: Matter | undefined;
  for (const own of [true, false]) {
    const list = e.list.filter((x) => isDated(x) === own);
    const at = fits.filter((x) => isDated(x) === own).map((x) => list.indexOf(x));
    const key = `curia_${e.id}${own ? '1' : '2'}`;
    const free = own ? untold(s, key, at) : at;
    if (!free.length) continue;
    m = list[tellIndex(s, key, free)];
    break;
  }
  if (!m) return undefined;
  const params: Record<string, string> = { effects: matterEffects(m) };
  let title = m.title;
  if (m.key === 'prodigies') {
    title = `${m.title} of ${yearLabel(s.year)}`;
    params.desc = `${m.desc} ${prodigyOf(s)} The pontiffs are asked what will put it right, and the House what it will pay.`;
  }
  return { id: m.key, title, params };
}

/** What has been reported this year: a prodigy of the year itself if there is one, or one of the common kinds. Told once. */
export function prodigyOf(s: GameState): string {
  const own: [string, Line[]][] = [['prodLivy', PRODIGIA_LIVY], ['prodObs', PRODIGIA_OBSEQUENS], ['prodImp', PRODIGIA_IMPERIAL]];
  for (const [key, list] of own) {
    const fits = untold(s, key, list.map((_, i) => i).filter((i) => list[i][0] === s.year));
    if (fits.length) return String(list[tellIndex(s, key, fits)][2]);
  }
  return tell(s, 'prodCommon', PRODIGIA_COMMON);
}

// ————— who comes —————
/** A number from 0 to 1 that belongs to this sitting, without touching the dice. */
export function lotOf(s: GameState, salt: string): number {
  let h = (s.seed ^ Math.imul(s.stats.monthsPlayed + 1, 0x9e3779b1)) >>> 0;
  for (const ch of salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const total = (s: GameState) => s.senate.seats.optimates + s.senate.seats.moderates + s.senate.seats.populares;
const WHY: Record<string, Line[]> = {
  great: ['Men have come in from their villas for this one.', 'There are senators here whom nobody has seen since the winter, and some are standing.', 'The benches are full, and the doorway is full of their sons.'],
  dull: ['It is dull business, and the men who had somewhere else to be are there.', 'Half of them have looked at the paper on the door and gone home to dinner.', 'The front bench has come, and a few who like to be seen beside it.'],
  spring: ['It is April, and the best farms are looking their best.', 'The House rises soon for the spring, and a good many have not waited.', 'The road to Campania is full of litters.'],
  heat: ['It is the bad season, with fever in the low streets, and whoever has a hill has gone to it.', 'It is hot, the city stinks, and only those stay who cannot afford the sea.', 'Every week there is another funeral, and those who can are at Tibur.'],
  vintage: ['It is the vintage, and a man must see his own grapes in.', 'The courts are up, the grapes are down, and the back rows are bare.', 'They are at their presses. A letter from the consul has fetched a few.'],
  winter: ['It is dark by the ninth hour, and the holidays are close.', 'A brazier has been lit by the consuls. The rest of the room is thinking about Saturn\'s day.', 'It is cold enough in the Senate House to see a man\'s opinion before he gives it.'],
  storm: ['It is raining so hard that the Forum is a pond, and the old men have been told by their wives to stay in.', 'There was sleet in the night, and the litters cannot get up the hill.', 'The wind has had tiles off all the morning. Those who came look pleased with themselves.'],
  danger: ['There are men about in the streets with sticks, and many have found that they are unwell.', 'Some have come with their freedmen round them, and more have not come.', 'The shops are shut along the Sacred Way. A good few of the House have shut their doors as well.'],
  watched: ['Nobody has stayed away: the names are taken down, and somebody reads them.', 'They have all come. It would have been noticed.', 'The sick have been carried in. They wish it to be known that they were carried in.'],
  estates: ['Most of the roll lives on its estates, and has not seen the city this year.', 'They are in Sicily, in Africa, in Campania. Here there are those who have business with the prefect.', 'The roll is long. The room is not full, and the clerk no longer looks surprised.'],
  open: ['The consuls are new, and everybody wants to hear how they mean to begin.', 'It is the opening of the year, and men have come in clean togas to look at one another.', 'The new consuls have come from the Capitol with half the city after them.'],
  war: ['A third of the House is with the armies.', 'There are gaps where men sat last year, and some of them will not be filled by the same men.', 'The young ones are in the camps, and the benches look old.'],
  cannae: ['Eighty of them lie at Cannae, and nobody has sat down in their places.', 'You can see the wood of the benches. Nobody looks at it.', 'The clerk reads out the roll, and has been told to stop at the living.'],
  plain: ['It is an ordinary day, with an ordinary House.', 'Those are here who are always here.', 'There are about as many as the consul hoped for, and fewer than he sent for.'],
};

/** How many of the House are in it for this motion, and why. */
function attendance(s: GameState, m: Motion): Pick<SenateDay, 'present' | 'why' | 'need'> {
  const x = matterOf(m), y = s.year, mo = s.month, imperial = imperialNames(s);
  const need = x?.need ?? (y >= 356 ? 50 : x && imperial && y >= -18 && y <= -12 ? 400 : undefined);
  const why: [number, string][] = [];
  let f = y >= 284 ? 0.3 : y >= 235 ? 0.42 : 0.6;
  if (y >= 235) why.push([0.1, 'estates']);
  const add = (d: number, key: string) => { f += d; why.push([Math.abs(d), key]); };
  const big = m.lawId ? Math.max(...Object.values(LAWS[m.lawId].stance).map(Math.abs)) >= 0.8 : ['scu', 'dictator', 'raise_legions', 'triumph', 'peace'].includes(m.decreeId ?? '');
  if (x?.draw === 1 || big) add(0.17, 'great');
  if (x?.draw === -1) add(-0.15, 'dull');
  if (newYear(y).includes(mo) && mo === newYear(y)[0]) add(0.12, 'open');
  else if (mo === 3) add(-0.12, 'spring');
  else if (mo === 7 || mo === 8) add(-0.14, 'heat');
  else if (mo === 9) add(-0.12, 'vintage');
  else if (mo === 11) add(-0.1, 'winter');
  const sky = lotOf(s, 'sky');
  if (sky < (mo >= 9 || mo <= 2 ? 0.22 : 0.08)) add(-0.13, 'storm');
  if (s.world.stability < 30 && !imperial) add(big ? 0 : -0.16, 'danger');
  if (imperial && x?.power === 'form' && y < 284) add(0.16, 'watched');
  if (y >= -217 && y <= -202) add(-0.11, 'war');
  if (y === -216 && mo >= 8 && mo <= 10 && s.sflags.hwc_hannibal_cannae === 'lost') add(-0.24, 'cannae'); // Livy 22.49, 23.22-23: eighty dead at Cannae, and a hundred and seventy-seven places to fill in November
  if (need === 400) f += 0.1; // the roll is read out and the fines are paid
  f = clamp(f + (lotOf(s, 'house') - 0.5) * 0.12, 0.16, 0.93);
  why.push([0.09, 'plain']);
  const top = why.sort((a, b) => b[0] - a[0])[0][1];
  return { present: Math.round(total(s) * f), why: tell(s, `cw_${top}`, WHY[top]), need };
}

/** The motion cannot stand for want of numbers. */
export const tooFew = (m?: Motion): boolean => !!m?.day?.need && m.day.present < m.day.need && !!matterOf(m);
/** What it costs to send your people round the doors for the men who stayed at home. */
export const SEND_ROUND = 4;
export function sendRound(s: GameState): string {
  const d = s.senate.motion!.day!;
  const n = d.need! + 3 + Math.floor(lotOf(s, 'round') * 14) - d.present;
  d.present += n;
  return fx.join(`Your freedmen go round the doors, and ${n} men are got out of bath, bed and dinner. There are ${d.present} in the House now, and the vote can stand`, fx.influence(s, -SEND_ROUND));
}

/** The vote as it is counted out among the men who came: in proportion, and never the other way about. */
export function inHouse(m: Motion, [yes, no]: [number, number]): [number, number] {
  const all = yes + no;
  if (!m.day || m.route !== 'senate' || !all) return [yes, no];
  const here = m.day.present;
  let y = Math.round((yes * here) / all);
  if (yes > no) y = Math.max(y, Math.floor(here / 2) + 1);
  else y = Math.min(y, Math.floor(here / 2));
  return [y, here - y];
}
/** A number of senators out of the whole roll, among those who are here. */
export const headsHere = (s: GameState, m: Motion | undefined, n: number): number => (m?.day && m.route === 'senate' ? Math.round((n * m.day.present) / Math.max(1, total(s))) : Math.round(n));

// ————— the order of asking —————
interface Bench { name: string; men: Person[]; you: boolean }
const RANKS: [string, (p: Person) => boolean][] = [
  ['the consulars', (p) => hasHeld(p, 'consul') || hasHeld(p, 'dictator') || hasHeld(p, 'censor')],
  ['the praetorians', (p) => hasHeld(p, 'praetor')],
  ['the men who have been aedile or tribune', (p) => hasHeld(p, 'aedile') || hasHeld(p, 'tribune_plebs')],
  ['the men who have been quaestor, and the rest', () => true],
];
const speaksFreely = (p: Person) => !!p.currentOffice && ['consul', 'praetor', 'tribune_plebs', 'aedile', 'censor', 'dictator'].includes(p.currentOffice);

/** The House in the order in which it is asked, the player's place marked. */
export function askingOrder(s: GameState): Bench[] {
  const pc = player(s);
  const men = Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.id !== s.princepsId && !speaksFreely(p)).sort((a, b) => b.dignitas - a.dignitas);
  const out: Bench[] = [];
  const left = new Set(men);
  const take = (name: string, is: (p: Person) => boolean) => {
    const got = [...left].filter(is);
    for (const p of got) left.delete(p);
    if (got.length) out.push({ name, men: got, you: got.includes(pc) });
  };
  const elect = () => take('the consuls-designate', (p) => !!s.electedNext?.consul?.includes(p.id));
  const first = () => take('the princeps senatus', (p) => p.id === s.senate.princepsSenatus);
  if (s.year < -80) { first(); elect(); } else { elect(); first(); }
  for (const [name, is] of RANKS) take(name, is);
  return out;
}

/** The speakers in the order in which they are asked: the mover first, the magistrates where they please, then by rank. */
export function inOrder(s: GameState, m: Motion, men: Person[]): Person[] {
  const order = askingOrder(s);
  const at = (p: Person) => (p.id === m.proposerId ? -2 : order.findIndex((b) => b.men.includes(p)));
  return men.map((p, i) => ({ p, i, n: at(p) })).sort((a, b) => a.n - b.n || a.i - b.i).map((x) => x.p);
}

/** Whether, and when, the asking reaches the player: a consular always; the lower he sits, the more it wants a short
 *  debate and a long day. */
function askedWhen(s: GameState, m: Motion, present: number): SenateDay['asked'] {
  const pc = player(s);
  if (speaksFreely(pc) || m.proposerId === pc.id || m.params?.sponsor === pc.id || s.princepsId === pc.id) return 'free';
  const r = rankOf(s, pc);
  if (r >= 4 || s.electedNext?.consul?.includes(pc.id)) return 'early';
  const x = matterOf(m);
  const day = lotOf(s, 'asked') + ([10, 11, 0, 1].includes(s.month) ? -0.08 : 0.05) + (present < total(s) * 0.45 ? 0.12 : 0) + (x?.draw === 1 ? -0.08 : 0);
  const bar = r >= 3 ? 0.08 : hasHeld(pc, 'aedile') || hasHeld(pc, 'tribune_plebs') ? 0.28 : 0.42;
  return day >= bar ? 'late' : 'never';
}

/** Seat the House for a motion (engine/senate.ts openDebate). */
export function seatHouse(s: GameState, m: Motion): void {
  if (m.route !== 'senate') return;
  const a = attendance(s, m);
  m.day = { ...a, asked: askedWhen(s, m, a.present) };
}

/** Why the player may not speak to the motion before the House; null when he may. */
export const notAsked = (s: GameState, m = s.senate.motion): string | null => (m?.day?.asked === 'never' && !speaksFreely(player(s)) ? 'You are not asked: the sun is down before the consul comes to your bench. You may still vote.' : null);

/** Where the player stands in the asking, in a sentence. */
export function askedLine(s: GameState, m: Motion): string {
  const order = askingOrder(s), at = order.findIndex((b) => b.you);
  const before = order.slice(0, Math.max(0, at)).map((b) => b.name);
  const list = before.length > 1 ? `${before.slice(0, -1).join(', ')} and ${before[before.length - 1]}` : before[0];
  switch (m.day?.asked) {
    case 'free': return speaksFreely(player(s)) ? 'You hold office: a magistrate is not asked, and speaks when he likes.' : s.princepsId === s.playerId ? 'You are asked first or last, as you choose. It makes a difference to what the rest say.' : 'It is your motion, and you may speak to it when you like.';
    case 'early': return at <= 0 ? 'You are asked before anybody else.' : `You are asked early, after ${list}.`;
    case 'late': return `You sit among ${order[at]?.name ?? 'the rest'}, and wait. ${cap(list ?? 'the others')} are asked before you. It is late when the consul says your name.`;
    default: return `You sit among ${order[at]?.name ?? 'the rest'}. ${cap(list ?? 'the others')} are asked before you, and today it does not come down to you.`;
  }
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ————— what they say —————
const repealWords = (name: string, since: string): Words => ({
  yes: [`We have lived with the ${name} since ${since}, and I ask any man here to tell me what it has mended.`, `It was carried in ${since}, in a hot month, by men who wanted to be cheered. It is cool now. Take it down.`, `Every law makes some honest man a criminal. The ${name} has made a good many, and caught nobody else.`],
  no: [`The ${name} has stood since ${since}, and the sky has not fallen. I should need a better reason than that you were against it then.`, 'If we unmake this year what we made in another, nobody will trouble to obey us in between.', `Take away the ${name}, and be so good as to say what comes in its place. I have listened, and I have not heard it.`],
  dodge: [`I voted on the ${name} once already. I do not remember which way, and I should be glad if nobody would remind me.`],
});
/** The words about what is being debated. */
export function wordsOf(s: GameState, m: Motion): Words {
  if (m.lawId && m.kind === 'repeal') return repealWords(LAWS[m.lawId].name, yearLabel(s.laws.find((l) => l.id === m.lawId)?.enactedYear ?? s.year));
  if (m.lawId && LAW_WORDS[m.lawId]) return LAW_WORDS[m.lawId];
  const x = matterOf(m);
  if (x) return x;
  if (m.decreeId && DECREE_WORDS[m.decreeId]) return DECREE_WORDS[m.decreeId];
  return { yes: [`I am for "${m.title}".`], no: [`I am against "${m.title}".`], dodge: ['I should like to hear more of it.'] };
}
const wordsKey = (m: Motion) => `cs_${m.kind === 'repeal' ? 'repeal' : m.lawId ?? m.decreeId ?? 'x'}`;
/** A line for one side that has not been said in this debate, one not heard in this life before the others; '' if none is left. */
export function lineFor(s: GameState, m: Motion, side: 'yes' | 'no' | 'dodge', extra: string[] = []): string {
  const list = wordsOf(s, m)[side];
  const said = new Set([...(m.debate ?? []).map((d) => d.line), ...extra]);
  const fits = list.map((_, i) => i).filter((i) => ![...said].some((t) => t.startsWith(list[i])));
  return fits.length ? list[tellIndex(s, `${wordsKey(m)}_${side}`, fits)] : '';
}
export const sideOf = (stance: 'for' | 'against'): 'yes' | 'no' => (stance === 'for' ? 'yes' : 'no');

const AGREE: Line[] = [
  'I agree with WHO. I had more to say, but he has said it.', 'I am of the same opinion as WHO, and I can be shorter.', 'WHO has my vote on this, and my place in the queue for the door.',
  'Let the clerk put me down with WHO.', 'I was going to say what WHO has said. It sounded better in my head, and it was the same.',
];

/** Known men, and how they spoke, where somebody has told us (Cicero's Brutus and On the Orator, Suetonius, Tacitus,
 *  Pliny, Dio) or their life suggests it. */
const MANNER: Record<string, [from: number, to: number, how: string]> = {
  fabius: [-218, -203, 'He waits until the House is quiet, and then a little longer.'],
  marcellus: [-218, -208, 'He says it standing on both feet, as if somebody were about to charge.'],
  africanus: [-210, -183, 'He does not look at a note, and he does not look at the quaestors.'],
  cato_e: [-204, -149, 'He speaks as if he were paying for each word himself.'],
  flamininus: [-198, -174, 'He says it well, and would have said it better in Greek.'],
  aemilianus: [-147, -129, 'He speaks quietly, and people lean forward.'],
  scaevola: [-140, -115, 'He says it like a man giving a ruling, and does not look to see how it is taken.'],
  scaurus: [-115, -89, 'He scarcely moves his face, and half the bench has already nodded.'],
  crassus_o: [-110, -91, 'He goes pale before he begins, as he always does, and then nobody else is listened to for the rest of the day.'],
  catulus: [-105, -87, 'He says it so softly that one can hear each letter.'],
  sulla: [-90, -78, 'He seems amused by it.'],
  pompey: [-70, -48, 'He is careful, and when he has sat down his friends have to ask one another what he meant.'],
  pompey_m: [-70, -48, 'He is careful, and when he has sat down his friends have to ask one another what he meant.'],
  crassus: [-75, -53, 'He greets three men by name on his way to saying it.'],
  cicero: [-74, -43, 'He begins low, and somebody shuts the door so as to hear.'],
  cicero_y: [-74, -43, 'He begins low, and somebody shuts the door so as to hear.'],
  caesar: [-69, -44, 'He has a high voice and a quick hand, and he does not hurry.'],
  cato: [-65, -46, 'He speaks without notes and without a smile, and nobody supposes that he will be short.'],
  brutus: [-58, -42, 'What he wants, he wants badly. One can hear it.'],
  antony: [-52, -30, 'He has not slept, and does not mind who knows it.'],
  tiberius_c: [-20, 37, 'He speaks slowly, as if he were pulling each word up out of a well.'],
  claudius_e: [37, 54, 'He reads it, loses his place, and tells the House something about the Etruscans while he looks for it.'],
  seneca: [40, 65, 'Every sentence sounds as if it could be cut out and sold.'],
  verginius: [68, 97, 'He is heard standing, by men who seldom stand for one another.'],
  silius_italicus: [68, 101, 'It is well turned, and there is some Virgil in it.'],
  pliny: [89, 113, 'He has a written copy, and will send it to his friends.'],
  tacitus: [88, 117, 'He speaks gravely. It is how he does everything.'],
  frontinus: [72, 103, 'He gives the figures first, and then his opinion, and sits down.'],
  spurinna: [69, 105, 'He says it in the voice of a man who has already walked his three miles today.'],
  dio: [193, 229, 'He looks round before he says it, and says it for posterity.'],
};
/** What Cato added to every opinion in his last years (Plutarch, Cato the Elder 27). */
const CARTHAGE = ' And I am also of the opinion that Carthage ought not to exist.';

/** The man the player last crossed in the House, and how it went (engine/lacessit.ts). */
export interface Clash { pid: string; year: number; won: 0 | 1; about: string }
export function lastClash(s: GameState): Clash | undefined {
  const [pid, year, won, about] = (s.sflags.curiaClash ?? '').split('|');
  return pid ? { pid, year: Number(year), won: won === '1' ? 1 : 0, about } : undefined;
}
const howOf = (s: GameState, p: Person): string | undefined => {
  const c = lastClash(s);
  if (c?.pid === p.id && s.year - c.year <= 10) return c.won ? 'He looks along the benches until he has found you, and then he begins. He has not forgotten.' : 'He gives you a small nod before he begins, as one does to somebody one has beaten.';
  const m = p.hist ? MANNER[p.hist] : undefined;
  return m && s.year >= m[0] && s.year <= m[1] ? m[2] : undefined;
};

/** What one man says when he is asked. `lean` is how far he is for it (−1 to 1); the vote it moves is reckoned in senate.ts. */
export function sayOpinion(s: GameState, m: Motion, p: Person, stance: 'for' | 'against', lean: number, before: DebateSpeech[]): Pick<DebateSpeech, 'line' | 'hedge' | 'how'> {
  const r = rand(s); // the one roll that choosing his line has always taken
  const said = before.map((d) => d.line);
  const how = howOf(s, p);
  const dull = Math.abs(lean) < 0.16 || (stance === 'against' && !wordsOf(s, m).no.length);
  if (dull) { const line = lineFor(s, m, 'dodge', said); if (line) return { line, hedge: true, how }; }
  const ally = before.filter((d) => d.stance === stance && !d.hedge).map((d) => s.people[d.speakerId]).pop();
  // the later a man is asked, the likelier it is that somebody has said it for him
  let line = ally && before.length > 1 && r < 0.2 ? '' : lineFor(s, m, sideOf(stance), said);
  if (!line) line = ally ? tell(s, 'cs_agree', AGREE).replace(/WHO/g, shortName(ally)) : lineFor(s, m, 'dodge', said) || 'I have given my opinion, and I shall not give it twice.';
  if (p.hist === 'cato_e' && s.year >= -152 && s.year <= -149) line += CARTHAGE;
  return { line, how };
}

// ————— what the House decides, and what it does not —————
export interface Remit { still: string; gone?: string }
const REMIT: [from: number, to: number, still: string, gone?: string][] = [
  [-218, -134, 'The treasury, the provinces and who shall have them, the armies\' numbers and pay, embassies out and embassies in, crimes against the state in Italy, prodigies, and the vote of a triumph. In law it only advises the magistrates. In practice they ask it first.', 'Laws, elections, and peace and war are the people\'s, on a magistrate\'s motion.'],
  [-133, -31, 'Provinces, the governors\' money and staff, embassies, thanksgivings, prodigies, and the treasury from day to day.', 'Since the Gracchi a tribune may take to the people what the House would not have: land, corn, the command in a war. One tribune\'s veto stops a decree.'],
  [-27, 13, 'Asia, Africa and the other provinces without legions; the old treasury; the bronze coin; Italy\'s quarrels; the trial of its own members; honours.', 'The armies, the provinces that hold them, the corn, the gold and silver, and peace and war are Caesar\'s. The people still pass his laws.'],
  [14, 192, 'The proconsuls of Asia, Africa and the peaceful provinces; its own members on trial for extortion; private law, in decrees that carry a consul\'s name; games, guilds and markets; the choosing of magistrates, when Caesar has named those he wants.', 'The armies, the frontiers, the corn, the coinage in gold and silver, taxes, and peace and war are Caesar\'s, and so is his own council, where the matter has generally been settled first.'],
  [193, 261, 'The lots for Asia and Africa; the priesthoods; the games that its praetors must pay for; the repair of its own city; the name and the powers of each new emperor, when the soldiers have chosen him.', 'It no longer makes law: it hears Caesar\'s speech and votes for it. Armies, taxes, corn, coin and justice are elsewhere, and more and more of the commands go to men who rose in the camps.'],
  [262, 283, 'The lots for Asia and Africa; the priesthoods; the games that its praetors must pay for; the repair of its own city; the name and the powers of each new emperor, when the soldiers have chosen him.', 'It no longer makes law: it hears Caesar\'s speech and votes for it. Armies, taxes, corn, coin and justice are elsewhere, and since Gallienus no senator commands a legion.'],
  [284, 311, 'Its own magistrates and their games, its own priests, the buildings of its own city, and what gold it shall offer.', 'Everything else. The emperors live near their armies, and Rome is a city with a prefect. No one has asked the House about a war, a tax or a law for years.'],
  [312, 420, 'The naming of the praetors and quaestors, who give the games; the rating of its members\' estates; embassies to the emperor; vows, statues and repairs. Fifty men are thought a good House.', 'Law, taxes, armies, corn and the gods are the emperor\'s. He sends it letters, and they are heard with applause, and the applause is counted and written down.'],
];
export function remitOf(s: GameState): Remit {
  const y = yearOfBusiness(s);
  const r = REMIT.find(([f, t]) => y >= f && y <= t) ?? REMIT[REMIT.length - 1];
  return { still: r[2], gone: r[3] };
}
/** Whose decision the motion really is, under the emperors. */
export function powerLine(m: Motion): string | undefined {
  const p = matterOf(m)?.power;
  return p === 'form' ? 'This has been settled elsewhere. The vote is how it is announced.' : p === 'asks' ? 'This is not the House\'s to decide. It may ask.' : p === 'house' ? 'This is still the House\'s own to decide.' : undefined;
}
