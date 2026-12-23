// The House by letter, for a man abroad (R428). When one of the House's dated days comes (engine/curiaGentium.ts,
// engine/testamenta.ts, engine/patresGentes.ts) and the senator is away on the Republic's business, with an army, on a
// governor's staff, in a province or on a post or embassy abroad, a friend in Rome writes to tell him what is before
// the House and when it will vote, as Caelius wrote the gossip of the Senate to Cicero in Cilicia (Cicero, Letters to
// Friends 8.1, 8.4, 8.8) and Pliny's letters went to and from Trajan in Bithynia (Pliny, Letters 10). He can write to
// the consul for the motion or against it, as Cicero wrote to the magistrates and the Senate from his province about
// the Parthians and King Ariobarzanes (Letters to Friends 15.1–4); send his freedman round the senators' doors; ask the
// friend to speak in his name; or leave it to the House. The answer comes two to four months later and names his part.
// The writer is a living senator who likes him, else a kinsman in Rome, else his freedman or a client. One letter waits
// at a time: a day that finds one waiting is held a few months (LETTERS.wait), then told in its line.
//
// Each module registers its days in DAYS (what is before the House, the House's decision, and the lasting effects of
// the speeches for and against, read from the module's own numbers) and asks houseDay() how each day reaches the man.
import type { Faction, GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { reigningPrinceps } from './court';
import { living } from './arcs';
import { chance, clamp, randInt } from './rng';
import { addOpinion, age, log, player, shortName } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

/** What the letter's choices cost and how far their effects reach. */
export const LETTERS = {
  /** influence spent on a letter to the consul */
  writeInf: 2,
  /** what the freedman's round of the senators' doors costs */
  canvass: 1_000,
  /** what the friend's opinion of you loses when you ask him to speak in your name */
  friendCost: 5,
  /** a friend who likes you this much writes */
  friendMin: 20,
  /** months a day waits for the letter before it is told in its line */
  wait: 3,
  /** the answer comes this many months after you choose (from–to) */
  from: 2, to: 4,
} as const;
const L = LETTERS;

/** A lasting effect of a speech in the House, as data: the letter scales it for a man who was not there. */
export type Delta =
  | { k: 'dig' | 'inf' | 'pop' | 'clients' | 'grain'; n: number }
  | { k: 'standing'; f: Faction; n: number }
  | { k: 'man'; keys: string[]; name: string; n: number }
  | { k: 'caesar'; n: number; risk?: number; more?: number }
  | { k: 'regard' | 'att'; power: string; label: string; n: number };

export interface LetterDay {
  /** the day's premise still holds (its people stand, its men live, its Caesar reigns) */
  holds: (s: GameState) => boolean;
  /** what is before the House and when it will vote, in the friend's words */
  motion: (s: GameState) => string;
  /** what the House decided, told in the answer */
  outcome: string;
  /** the lasting effects of speaking for the motion, and against it */
  pro: Delta[];
  con: Delta[];
  /** a people whose end the day tells: gone once the letter goes (as the scene or the line marks it) */
  ends?: string;
  /** a data/foreignNews.ts line the letter takes the place of: marked heard when it goes */
  news?: string;
  /** what the house said, kept for the module's echoes: [sflags key, the choice for, the choice against] */
  said?: [string, string, string];
  /** a tribune's law the tribes vote in the Forum: the House only debates it (the Gabinian and Manilian laws, Clodius'
   *  Cyprus law; in 67 BC the consul Piso led the opposition: Dio 36.24, 36.37) */
  plebs?: boolean;
}
/** The House's dated days, filled by each module at import. */
export const DAYS: Record<string, LetterDay> = {};
export function registerDays(days: Record<string, LetterDay>): void { Object.assign(DAYS, days); }

/** A senator away on the Republic's business: a command, a legateship, a province, a post or an embassy abroad; not in
 *  exile, and not Caesar himself. */
export function onPost(s: GameState): boolean {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || !pc.senator || s.princepsId === s.playerId) return false;
  return !!(s.player.command || s.player.staffPost || (s.player.post && !s.player.inRome) || (s.sflags.abroadMission && !s.player.inRome));
}
export const letterWaiting = (s: GameState): boolean => s.pending.some((p) => p.eventId === 'lc_letter');
const nowAt = (s: GameState) => s.year * 12 + s.month;
/** From AD 330 a senator who followed Caesar to the Bosporus sits in the senate of the New Rome. */
const newRome = (s: GameState): boolean => s.sflags.novaRoma === 'went' && s.year >= 330;
const city = (s: GameState): string => (newRome(s) ? 'the New Rome' : 'Rome');

export type Way = 'scene' | 'letter' | 'wait' | 'line';
/** How a dated House day reaches the man this month. `seated`: he is in his seat (the module's test). `last`: the
 *  last month (year * 12 + month) the day may wait for him, its own month when the source dates it exactly.
 *  - in his seat: the scene (a crowded month waits, until the last month brings it whatever else waits);
 *  - away on a post: the friend's letter (one at a time: a day that finds the queue full is held LETTERS.wait months,
 *    then told in its line);
 *  - a senator out of Rome for a while, on a loosely dated day: held, in case he is back in his seat before it passes;
 *  - anyone else: the line. While the day is held, flags.lcWait_<id> marks it due in the months that follow. */
export function houseDay(s: GameState, id: string, seated: boolean, last: number): Way {
  const now = nowAt(s);
  const key = `lcWait_${id}`;
  const done = (w: Way): Way => { delete s.flags[key]; return w; };
  if (seated) {
    if (s.pending.length <= 2 || now >= last) return done('scene');
    s.flags[key] ??= now;
    return 'wait';
  }
  if (onPost(s) && DAYS[id]) {
    // the queue is full while a letter already waits, or more than three scenes do
    if (!letterWaiting(s) && s.pending.length <= 3) { sendLetter(s, id); return done('letter'); }
    const since = s.flags[key] ?? now;
    if (now - since < L.wait) { s.flags[key] = since; return 'wait'; }
    return done('line');
  }
  const pc = player(s);
  if (pc?.alive && pc.senator && !pc.exiled && now < last) { s.flags[key] ??= now; return 'wait'; }
  return done('line');
}
/** The day is held for the man (the module counts it due in later months, even into the next year). */
export const held = (s: GameState, id: string): boolean => s.flags[`lcWait_${id}`] !== undefined;

// ————— the writer —————

/** A living senator in Rome who likes you (the warmest first). */
export function friendOf(s: GameState): Person | undefined {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && p.id !== s.playerId && p.opinion >= L.friendMin && age(s, p) >= 25)
    .sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id))[0];
}
/** A grown kinsman at home in Rome (a senator first). */
function kinsmanOf(s: GameState): Person | undefined {
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId === s.playerFamilyId && p.id !== s.playerId && age(s, p) >= 20)
    .sort((a, b) => Number(b.senator) - Number(a.senator) || age(s, b) - age(s, a))[0];
}
function sendLetter(s: GameState, id: string): void {
  const d = DAYS[id];
  const f = friendOf(s);
  const k = f ? undefined : kinsmanOf(s);
  const freed = (s.player.household ?? []).find((x) => x.freed);
  const ctx: Ctx = f ? { d: id, w: 'friend', f: f.id } : k ? { d: id, w: 'kin', f: k.id } : freed ? { d: id, w: 'freed', n: freed.name } : { d: id, w: 'client' };
  ctx.o = rollOpening(s, `lc_${ctx.w}`, OPEN, ctx);
  s.pending.push({ eventId: 'lc_letter', ctx });
  if (d.news) s.flags[`fn_${d.news}`] = s.year;
  if (d.ends) foreignOf(s, d.ends).gone = true;
}
const writer = (s: GameState, c: Ctx): Person | undefined => (c.f ? s.people[String(c.f)] : undefined);
/** The writer can speak for you in the House: a living senator, not in exile. */
const speaker = (s: GameState, c: Ctx): Person | undefined => {
  const p = writer(s, c);
  return p && p.alive && !p.exiled && p.senator ? p : undefined;
};
const wname = (s: GameState, c: Ctx): string => { const p = writer(s, c); return p ? shortName(p) : ''; };

const OPEN: Opening[] = [
  // Caelius' gossip (Cicero, Letters to Friends 8.1: "I send you everything that is done in the city")
  { ok: (_s, c) => c.w === 'friend', text: (s, c) => `A letter comes up from the coast with the courier, in the quick untidy hand of ${wname(s, c)}. "I promised to send you everything that is done in the city," it begins, "and I keep my promises, even the dull ones. This one is not dull."` },
  { ok: (_s, c) => c.w === 'friend', text: (s, c) => `${wname(s, c)} writes from Rome: three pages of who is dining with whom, whose wife has left him and which praetor has been laughed at in the Forum, and then, under it all, the business of the House.` },
  { ok: (_s, c) => c.w === 'friend', text: (s, c) => `The courier brings a letter sealed with the ring of ${wname(s, c)}. "You are well out of it," he writes, "and I envy you the distance. But you should know what the fathers are about, and you should say something, if only so that they remember you exist."` },
  // a kinsman
  { ok: (_s, c) => c.w === 'kin', text: (s, c) => `A letter from your kinsman ${wname(s, c)} in Rome. The family is well, the roof of the atrium has been mended at last, and the house is keeping your name warm while you are away. "But there is something before the House," he writes, "and you will want a say in it."` },
  { ok: (_s, c) => c.w === 'kin', text: (s, c) => `${wname(s, c)} writes to you as kinsmen write, short and plain. "Mother sends her love and a cloak. The fathers are about to vote on a thing you care about. Tell me what to say for the house."` },
  // a freedman's careful hand, or a client's
  { ok: (_s, c) => c.w === 'freed', text: (_s, c) => `A letter in the careful, upright hand of your freedman ${String(c.n)}, every letter formed as you taught him. "Your house is in good order, patron, the accounts are kept and the clients are fed. I write because the senators at the salutation talk of one thing only."` },
  { ok: (_s, c) => c.w === 'freed', text: (_s, c) => `${String(c.n)}, your freedman, writes that the rents are in and the bailiff is honest this year, and then, more carefully, that he has heard something at the doors of the great houses that his patron should know.` },
  { ok: (_s, c) => c.w === 'client', text: () => 'One of your clients, a man who owes you his lawsuit and his farm, has paid a courier to bring you a letter. He is no senator, he writes, but he stands at the doors of the House every morning, and he hears what is said there.' },
];

// ————— the effects —————

const cap = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const half = (n: number): number => (n === 0 ? 0 : Math.sign(n) * Math.max(1, Math.round(Math.abs(n) / 2)));
const manOf = (s: GameState, keys: string[]): Person | undefined => keys.map((k) => living(s, k)).find((p): p is Person => !!p);
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
const FACTION: Record<Faction, string> = { optimates: 'Optimates', populares: 'Populares', moderates: 'Silent Benches' };
/** A letter's risk: the odds of Caesar's worse anger at a letter against him are half those of a speech in his face. */
export const letterRisk = (p: number): number => Math.round(p * 50) / 100;

/** The scaled effects as the hint states them. `full`: the man's part counts as fully as a speech (his friend's voice,
 *  his freedman's round); else halved, at least 1, as a letter from far away counts for less. */
function hintOf(s: GameState, ds: Delta[], full: boolean): string[] {
  const n = (x: number) => (full ? x : half(x));
  return ds.map((d) => {
    switch (d.k) {
      case 'dig': return `dignitas ${sg(n(d.n))}`;
      case 'inf': return `influence ${sg(n(d.n))}`;
      case 'pop': return `popularity ${sg(n(d.n))}`;
      case 'clients': return `clients ${sg(n(d.n))}`;
      case 'grain': return `grain ${sg(n(d.n))}`;
      case 'standing': return `standing with the ${FACTION[d.f]} ${sg(n(d.n))}`;
      case 'man': return manOf(s, d.keys) ? `${d.name}'s opinion of you ${sg(n(d.n))}` : '';
      case 'caesar': {
        if (!reigningPrinceps(s)) return '';
        if (!d.risk) return `Caesar's opinion ${sg(n(d.n))}`;
        return `Caesar's opinion ${sg(n(d.n) + n(d.more ?? 0))} at a ${pct(full ? d.risk : letterRisk(d.risk))} chance, else ${sg(n(d.n))}`;
      }
      case 'regard': return stands(s, d.power) ? `${d.label} regard for you ${sg(n(d.n))}` : '';
      case 'att': return stands(s, d.power) ? `${d.label} attitude to Rome ${sg(n(d.n))}` : '';
    }
    return '';
  }).filter(Boolean);
}
function applyOf(s: GameState, ds: Delta[], full: boolean): string[] {
  const n = (x: number) => (full ? x : half(x));
  return ds.map((d) => {
    switch (d.k) {
      case 'dig': return fx.dignitas(s, n(d.n));
      case 'inf': return fx.influence(s, n(d.n));
      case 'pop': return fx.popularity(s, n(d.n));
      case 'clients': return fx.clients(s, n(d.n));
      case 'grain': { const b = s.world.grain; s.world.grain = clamp(b + n(d.n), 0, 100); return `grain ${sg(s.world.grain - b)}`; }
      case 'standing': return fx.standing(s, d.f, n(d.n));
      case 'man': {
        const p = manOf(s, d.keys);
        if (!p) return '';
        addOpinion(p, n(d.n), 'your part in the House');
        return `${d.name}'s opinion of you ${sg(n(d.n))}`;
      }
      case 'caesar': {
        const pr = reigningPrinceps(s);
        if (!pr) return '';
        const worse = !!d.risk && chance(s, full ? d.risk : letterRisk(d.risk));
        const v = worse ? n(d.n) + n(d.more ?? 0) : n(d.n);
        addOpinion(pr, v);
        return worse ? `Caesar's opinion ${sg(v)}: he has read your letter twice` : `Caesar's opinion ${sg(v)}`;
      }
      case 'regard': case 'att': {
        if (!stands(s, d.power)) return '';
        const f = foreignOf(s, d.power);
        const field = d.k === 'regard' ? 'you' : 'attitude';
        const before = field === 'you' ? (f.you ?? 0) : f.attitude;
        const after = clamp(before + n(d.n), -100, 100);
        if (field === 'you') f.you = after; else f.attitude = after;
        return `${d.label} ${field === 'you' ? 'regard for you' : 'attitude to Rome'} ${sg(after - before)}`;
      }
    }
    return '';
  }).filter(Boolean);
}
/** What a choice will do when the answer comes, as its hint states it ('' for a letter without its day). */
function laterHint(s: GameState, c: Ctx, side: 'pro' | 'con', full: boolean): string {
  const d = DAYS[String(c.d)];
  if (!d) return '';
  const parts = hintOf(s, d[side], full);
  return `in ${L.from}–${L.to} months: ${parts.length ? parts.join('; ') : 'nothing changes'}`;
}
const joinHint = (...parts: string[]) => cap(parts.filter(Boolean).join('; ')) || 'Nothing changes';

/** Keep the answer: it comes 2–4 months from now, for this man. "choice|writer|month|playerId". */
function expect(s: GameState, c: Ctx, choice: string): number {
  const months = randInt(s, L.from, L.to);
  s.sflags[`lcRes_${String(c.d)}`] = `${choice}|${String(c.f ?? '')}|${nowAt(s) + months}|${s.playerId}`;
  return months;
}
const SENT = 'The courier takes your answer down to the coast in the morning; the answer to it will be months on the road';

/** Each month: an answer that is due reaches the man it was meant for, naming his part, with its lasting effects.
 *  Called from the House's monthly hooks (once a month whichever runs first); a man who has died, or a house that has
 *  passed to his heir, lets it go. */
export function litteraeMonthly(s: GameState): void {
  const now = nowAt(s);
  if (s.gameOver || s.flags.lcAt === now) return;
  s.flags.lcAt = now;
  for (const key of Object.keys(s.sflags).filter((k) => k.startsWith('lcRes_'))) {
    const [choice, fid, due, pid] = String(s.sflags[key]).split('|');
    if (now < Number(due)) continue;
    delete s.sflags[key];
    const id = key.slice('lcRes_'.length);
    const d = DAYS[id];
    if (!d || pid !== s.playerId || !player(s).alive) continue;
    log(s, answer(s, d, choice, fid), 'politics');
  }
}
function answer(s: GameState, d: LetterDay, choice: string, fid: string): string {
  const friend = fid ? s.people[fid] : undefined;
  const fn = friend ? shortName(friend) : 'your friend';
  if (choice === 'l') return `${s.player.inRome ? 'You hear it at home' : `A letter from ${city(s)}`}: the House decided without you. ${d.outcome}`;
  if (d.said) s.sflags[d.said[0]] = `${choice === 'a' ? d.said[2] : d.said[1]}|${s.playerId}`;
  const from = s.player.inRome ? 'You hear at home what became of your letter' : `A letter from ${city(s)}`;
  // a tribune's law is voted by the tribes in the Forum: the House only debates it (consultant 33, H10)
  const head = d.plebs
    ? (choice === 'f' ? `${from}: the consul read your letter in the House when the fathers debated the law, and your name went round the Forum before the tribes voted; you were for it.`
      : choice === 'a' ? `${from}: the consul read your letter in the House when the fathers debated the law, and your name went round the Forum before the tribes voted; you were against it.`
        : choice === 'c' ? `${s.player.inRome ? 'Your freedman comes with his report' : `Your freedman writes from ${city(s)}`}: he went round the senators' doors in your name, morning after morning, and then round the men who carry the votes of the tribes.`
          : `${from}: ${fn} spoke for the law in your name, in the House and at the tribune's meeting in the Forum, and told them both he spoke for you.`)
    : choice === 'f' ? `${from}: your letter to the consul was read in the House before the vote, for the motion, and the fathers heard your name.`
      : choice === 'a' ? `${from}: your letter to the consul was read in the House before the vote, against the motion, and the fathers heard your name.`
        : choice === 'c' ? `${s.player.inRome ? 'Your freedman comes with his report' : `Your freedman writes from ${city(s)}`}: he went round the senators' doors in your name, morning after morning, and asked each of them for his vote.`
          : `${from}: ${fn} spoke for the motion in your name, and told the House he spoke for you.`;
  const parts = applyOf(s, choice === 'a' ? d.con : d.pro, choice === 'c' || choice === 's');
  return fx.join(`${head} ${d.outcome}`, ...parts);
}

const EV: Record<string, EventDef> = {
  lc_letter: {
    id: 'lc_letter', image: '✉', title: (s) => (newRome(s) ? 'A Letter from the New Rome' : 'A Letter from Rome'),
    valid: (s, c) => { const d = DAYS[String(c.d)]; const pc = player(s); return !!d && pc.alive && pc.senator && !pc.exiled && onPost(s) && d.holds(s); },
    text: (s, c) => {
      const d = DAYS[String(c.d)];
      const how = d?.plebs
        ? 'The tribes will vote it in the Forum, but the fathers will debate it first: a letter from you would be read in the House, if it reached the consul in time; or your freedman could go round the doors with your name.'
        : 'A letter from you would be read in the House, if it reached the consul in time; or your freedman could go round the senators\' doors with your name.';
      return `${openingText(OPEN, s, c)}\n\n${d ? d.motion(s) : 'There is business before the House.'}\n\n${how}`;
    },
    options: [
      { label: 'Write to the consul for the motion.', hint: (s, c) => joinHint(`Influence −${L.writeInf}`, laterHint(s, c, 'pro', false)),
        blocked: (s) => (s.player.influence < L.writeInf ? `Needs ${L.writeInf} influence.` : null),
        effect: (s, c) => { const cost = fx.influence(s, -L.writeInf); const m = expect(s, c, 'f'); return fx.join(`You write to the consul in your own hand, for the motion, and seal it. ${SENT}: ${m} months, the captain says`, cost); } },
      { label: 'Write to the consul against the motion.', hint: (s, c) => joinHint(`Influence −${L.writeInf}`, laterHint(s, c, 'con', false)),
        blocked: (s) => (s.player.influence < L.writeInf ? `Needs ${L.writeInf} influence.` : null),
        effect: (s, c) => { const cost = fx.influence(s, -L.writeInf); const m = expect(s, c, 'a'); return fx.join(`You write to the consul against the motion, plainly, and sign it with your name and your office. ${SENT}: ${m} months, the captain says`, cost); } },
      { label: 'Send your freedman to canvass the senators for it.', hint: (s, c) => joinHint(`−${den(L.canvass)}`, laterHint(s, c, 'pro', true)),
        blocked: (s) => (s.player.money < L.canvass ? `Needs ${den(L.canvass)}.` : null),
        effect: (s, c) => { const cost = fx.money(s, -L.canvass); const m = expect(s, c, 'c'); return fx.join(`You send money and a list of names to your freedman in Rome: he is to go round the senators' doors in your name and ask each of them for his vote. His report will be ${m} months on the road`, cost); } },
      { label: 'Ask your friend to speak for it in your name.',
        hint: (s, c) => { const p = speaker(s, c); return p ? joinHint(`${shortName(p)}'s opinion of you −${L.friendCost}`, laterHint(s, c, 'pro', true)) : 'Your correspondent has no seat in the House: nothing changes'; },
        blocked: (s, c) => (speaker(s, c) ? null : 'Your correspondent has no seat in the House.'),
        effect: (s, c) => {
          const p = speaker(s, c);
          if (!p) return 'There is no one in the House to ask.';
          addOpinion(p, -L.friendCost, 'you asked him to speak for you in the House');
          const m = expect(s, c, 's');
          return `You ask ${shortName(p)} to speak for the motion in your name. He will, he writes back, though it costs him something with men he dines with: ${shortName(p)}'s opinion of you −${L.friendCost}. The news of how it went will be ${m} months on the road.`;
        } },
      { label: 'Leave it to the House.', hint: () => `Nothing changes; the news of the vote comes in ${L.from}–${L.to} months`,
        effect: (s, c) => { const m = expect(s, c, 'l'); return `You thank your correspondent and let the House decide without you. The news of the vote will be ${m} months on the road.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
