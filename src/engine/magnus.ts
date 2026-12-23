// The great men are not each other (R576). The man whom you follow is dealt one of the eight sorts of data/magni.ts, by what
// the game knows of him, and keeps it: his way of talking, his joke, and (if he is no real man) a story that goes on for
// years. No two men of one life are of the same sort. No dice: the same man in the same game is always the same.
// He comes of his own accord to your first trial and after your first defeat, with what he remembers of you.
import type { GameState, PendingEvent, Person } from './types';
import { MAGNI, type Magnus, type MagnusId } from '../data/magni';
import type { Was } from '../data/resPatroni';
import { EVENTS, type EventDef } from './events';
import { isFastiMan } from './fasti';
import { natureOf } from './natura';
import { steady } from './intima';
import { inRomeNow } from './presence';
import { MEET_EVERY, ownOf, wasOf } from './res';
import { untold } from './told';
import { fill, magniOf, magnusOf, memOf, memText, memToken, putRec, recOf, remember, seenOf, speech } from './magnusState';
import { addOpinion, age, shortName, stat, yearsBetween } from './util';
import * as fx from './effects';
import { MASTERS } from './masters';


type Ctx = Record<string, string | number>;

/** A man of history: nothing is told of him but his manners. */
export const isReal = (s: GameState, p: Person): boolean => !!p.hist || isFastiMan(s, p.id);
/** A praetor or a consul, now or once. */
export const isGreat = (p: Person): boolean => p.gender === 'm' && p.senator && (p.currentOffice === 'consul' || p.currentOffice === 'praetor' || p.offices.some((o) => o.office === 'consul' || o.office === 'praetor'));

// ——— who is what ———
const OLD: Partial<Record<MagnusId, number>> = { maiores: 50, fessus: 42 };
function leaning(s: GameState, p: Person, id: MagnusId): number {
  const has = (...t: string[]) => t.filter((x) => p.traits.includes(x)).length, n = natureOf(p), a = age(s, p);
  switch (id) {
    case 'castra': return stat(p, 'martial') - 10 + has('veteran') * 5 + has('brave') * 2 + (n === 'bold' ? 2 : 0);
    case 'iuris': return stat(p, 'learning') - 10 + (p.nomen === 'Mucius' && p.cognomen === 'Scaevola' ? 12 : 0) + (n === 'cool' || n === 'sly' ? 3 : 0);
    case 'nummi': return stat(p, 'stewardship') - 10 + has('greedy') * 6 + (n === 'greedy' ? 2 : 0);
    case 'maiores': return (p.faction === 'optimates' ? 2 : 0) + has('pious', 'honest', 'stoic') * 2 + (n === 'upright' || n === 'proud' ? 3 : 0) + (a >= 60 ? 2 : 0);
    case 'populus': return (p.faction === 'populares' ? 5 : -3) + has('charismatic', 'charming') * 2 + (stat(p, 'oratory') - 10) / 2;
    case 'graeca': return stat(p, 'learning') - 11 + has('scholarly') * 5 + (n === 'learned' ? 3 : 0);
    case 'timidus': return has('craven') * 9 + (n === 'timid' ? 5 : 0) - (stat(p, 'martial') - 9) / 2;
    case 'fessus': return (a >= 58 ? 3 : 0) + (n === 'easy' ? 4 : 0) + (p.ambition < 0.35 ? 2 : 0) + has('epicurean') * 2;
  }
}
/** Of a real man it is not said that he was a coward, or hid his books, unless it is known. */
const fits = (s: GameState, p: Person, m: Magnus): boolean => (m.from === undefined || s.year >= m.from) && (m.to === undefined || s.year <= m.to) && age(s, p) >= (OLD[m.id] ?? 0)
  && (!isReal(s, p) || (m.id !== 'graeca' && (m.id !== 'timidus' || p.traits.includes('craven'))));
/** What each of these men would be, one after the other, if he were dealt it now; one who has it keeps it. */
export function foreseen(s: GameState, men: Person[]): (Magnus | undefined)[] {
  const dealt = magniOf(s), met = new Set(dealt.filter(([pid]) => s.people[pid]?.alive || recOf(s, pid)).map(([, id]) => id)), ever = new Set(dealt.map(([, id]) => id));
  const heard = s.heard?.magni ?? 0;
  return men.map((p) => {
    const had = magnusOf(s, p.id);
    if (had) return had;
    // one that this house has never known, or this player in no other game, goes a little before the rest
    const worth = (m: Magnus): number => leaning(s, p, m.id) + steady(p.id, m.id, s.seed) * 3 - (ever.has(m.id) ? 6 : 0) - (heard & (1 << MAGNI.indexOf(m)) ? 3 : 0);
    const best = MAGNI.filter((m) => !met.has(m.id) && fits(s, p, m)).map((m) => [m, worth(m)] as const).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (best) met.add(best.id);
    return best;
  });
}
MASTERS.seen = (s, men) => foreseen(s, men).map((m, i) => (m ? seenOf(men[i], m) : ''));
/** He is this from now on. Undefined for one who is not great, and when every sort is taken. */
export function dealMagnus(s: GameState, p: Person, as?: Magnus): Magnus | undefined {
  let m = magnusOf(s, p.id);
  if (!m) {
    if (!isGreat(p) || p.id === s.princepsId || p.familyId === s.playerFamilyId) return undefined;
    m = as ?? foreseen(s, [p])[0];
    if (!m) return undefined;
    s.sflags.magni = [...magniOf(s), [p.id, m.id]].map((x) => x.join(':')).join(',');
    if (s.heard) s.heard.magni = (s.heard.magni ?? 0) | (1 << MAGNI.indexOf(m));
    putRec(s, p.id, { stage: 0, at: -99, did: '', since: s.stats.monthsPlayed, mems: [] });
  } else if (!recOf(s, p.id)) {
    // your father knew him: the story has been told to that house, and he does not begin it again
    putRec(s, p.id, { stage: m.story.length, at: s.stats.monthsPlayed, did: '', since: s.stats.monthsPlayed, mems: [] });
  }
  return m;
}

// ——— his talk (engine/sermo.ts, src 'g') ———
/** Months between two parts of his story, and before he speaks of you. */
export const STORY_GAP = 9;
const RECALL_AFTER = 12;
/** The next part of his story, if it is time; -1 for a real man, and for one whose old matter (res.ts) is under way. */
export function dueBeat(s: GameState, p: Person): number {
  const m = magnusOf(s, p.id), r = recOf(s, p.id);
  if (!m || !r || isReal(s, p) || ownOf(s, p.id)?.stage || r.stage >= m.story.length) return -1;
  return !r.stage || s.stats.monthsPlayed - r.at >= STORY_GAP ? r.stage : -1;
}
/** What else of his own he has to say: the thing that he remembers of you, or one of his ways. */
export function nextWay(s: GameState, p: Person): { key: string; mem?: string } | undefined {
  const m = magnusOf(s, p.id), r = recOf(s, p.id);
  if (!m || !r) return undefined;
  const mem = s.stats.monthsPlayed - r.since >= RECALL_AFTER ? memOf(s, p.id, { liked: true, errand: true, first: true }) : undefined;
  if (mem && untold(s, `mag_${m.id}`, [9]).length) return { key: 'r', mem };
  const [i] = untold(s, `mag_${m.id}`, m.ways.map((_x, n) => n));
  return i === undefined ? undefined : { key: `w${i}` };
}
export const talkCtx = (s: GameState, p: Person, key: string, mem?: string): Ctx => ({ src: 'g', i: 0, mid: magnusOf(s, p.id)!.id, key, did: recOf(s, p.id)?.did ?? '', mem: mem ?? '' });
const told0 = (s: GameState, p: Person, did: string): { w: Was; age: number } => ({ w: wasOf(p, did), age: age(s, p) });
const by = (c: Ctx): Magnus | undefined => MAGNI.find((m) => m.id === c.mid);
export function magnusOpen(s: GameState, p: Person, c: Ctx): string {
  const m = by(c), k = String(c.key);
  if (!m) return '';
  return fill(s, p, k === 'r' ? m.recall.open : k[0] === 'w' ? m.ways[Number(k.slice(1))].open : m.story[Number(k.slice(1))].open(told0(s, p, String(c.did))), memText(m, String(c.mem)));
}
export function magnusAnswers(s: GameState, p: Person, c: Ctx) {
  const m = by(c), k = String(c.key);
  if (!m) return [];
  const l = k === 'r' ? m.recall.ans : k[0] === 'w' ? m.ways[Number(k.slice(1))].ans : m.story[Number(k.slice(1))].ans(told0(s, p, String(c.did)));
  return l.map(([you, he, op, , give]) => ({ you, he: fill(s, p, he), op, give }));
}
/** The talk has been had: it is not had again, and what you said is kept. */
export function magnusPlayed(s: GameState, pid: string, c: Ctx, i: number, liked: boolean): void {
  const r = recOf(s, pid), k = String(c.key);
  if (!r || magnusOf(s, pid)?.id !== c.mid) return;
  if (k[0] === 's' && r.stage === Number(k.slice(1))) putRec(s, pid, { ...r, stage: r.stage + 1, at: s.stats.monthsPlayed, did: r.did.padEnd(r.stage, '-') + (liked ? String(i) : String.fromCharCode(97 + i)) });
  else if (k[0] !== 's') { const f = `told_mag_${String(c.mid)}`; s.flags[f] = (s.flags[f] ?? 0) | (1 << (k === 'r' ? 9 : Number(k.slice(1)))); }
  remember(s, pid, memToken(k, i, true, liked));
}

// ——— he comes ———
/** No man comes of his own accord before this month of a life's game: the first year and a half has its own order. */
const COMES_FROM = 18;
/** The man you followed, or the one of them who thinks most of you. */
function whose(s: GameState): Person | undefined {
  const men = magniOf(s).map(([pid]) => s.people[pid]).filter((p): p is Person => !!p?.alive && !p.exiled && p.id !== s.princepsId && !!recOf(s, p.id) && inRomeNow(s, p));
  return men.find((p) => p.id === s.sflags.tiroPatron) ?? men.sort((a, b) => b.opinion - a.opinion || a.id.localeCompare(b.id))[0];
}
const accused = (s: GameState): boolean => s.player.trial?.playerRole === 'defendant';
const beaten = (s: GameState): boolean => { const e = s.player.lastElection; return !!e && yearsBetween(e.year, s.year) <= 1 && e.rows.findIndex((r) => r.id === s.playerId) >= e.seats; };
/** Your first trial, or your first defeat: he comes, or lets you know that he does not (engine/turn.ts). */
export function magnusComes(s: GameState): PendingEvent | undefined {
  if (s.gameOver || !s.player.inRome || s.player.soldier || s.stats.monthsPlayed < COMES_FROM) return undefined;
  const what = !s.flags.magTrial && accused(s) ? 'magnus_iudicium' : !s.flags.magLost && beaten(s) ? 'magnus_repulsa' : undefined;
  const p = what && whose(s);
  if (!p) return undefined;
  s.flags[what === 'magnus_iudicium' ? 'magTrial' : 'magLost'] = 1;
  return { eventId: what, ctx: { pid: p.id, cold: p.opinion < 0 ? 1 : 0 } };
}
/** One whom you do not follow any more goes on with his story when he meets you in the turn of those who come with a matter (res.ts), every other time. */
export function magnusMeets(s: GameState): PendingEvent | undefined {
  const now = s.stats.monthsPlayed;
  if (s.gameOver || !s.player.inRome || s.player.soldier || now < COMES_FROM || now - (s.flags.resAt ?? -99) < MEET_EVERY || now - (s.flags.nearAt ?? -99) < 2 || Math.floor(now / MEET_EVERY) % 2) return undefined;
  for (const [pid] of magniOf(s)) {
    const p = s.people[pid];
    if (!p?.alive || p.exiled || pid === s.sflags.tiroPatron && !s.flags.tiroDone || p.opinion < 0 || !recOf(s, pid)?.stage || !inRomeNow(s, p)) continue;
    const n = dueBeat(s, p);
    if (n < 0) continue;
    s.flags.resAt = now;
    return { eventId: 'sermo', ctx: { pid, kind: 'meet', turn: 1, ask: -1, ...talkCtx(s, p, `s${n}`) } };
  }
  return undefined;
}

export const ADEST = { prepared: 1, stress: -3, lost: -5, influence: 1, opinion: 2, ask: 8, dignitas: -1 };
const him = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const cold = (c: Ctx): boolean => !!Number(c.cold);
const ready = (s: GameState): boolean => (s.player.trial?.prepared ?? 3) < 3;
/** What can be said to him only if he has come, and only if he has not. */
const ifWarm = { hidden: (_s: GameState, c: Ctx) => cold(c), blocked: (_s: GameState, c: Ctx) => (cold(c) ? 'He has not come.' : null) };
const ifCold = { hidden: (_s: GameState, c: Ctx) => !cold(c), blocked: (_s: GameState, c: Ctx) => (cold(c) ? null : 'He is here.') };
const askWhy = { label: 'Go to his door, and ask him what you did.', ...ifCold, hint: () => `Dignitas −${-ADEST.dignitas}; his opinion +${ADEST.ask}`,
  effect: (s: GameState, c: Ctx) => {
    const p = him(s, c)!, m = magnusOf(s, p.id), x = m ? memText(m, memOf(s, p.id, { liked: false })).replace(/\bmy\b/g, 'his').replace(/\bme\b/g, 'him').replace(/\bI\b/g, 'he') : '';
    addOpinion(p, ADEST.ask, 'You came and asked him what you had done');
    return fx.join(x ? `He does not have to think. It was that ${x}, he says. He has you sit down while he says it` : 'He has to think. It was a number of small things, he says. He has you sit down while he looks for them', `his opinion +${ADEST.ask}`, fx.dignitas(s, ADEST.dignitas));
  } };
const alone = { label: 'Leave it, and go on without him.', ...ifCold, hint: () => 'Nothing gained or lost', effect: () => 'You go on without him. It is a longer street than you had remembered.' };
const EV: Record<string, EventDef> = {
  magnus_iudicium: {
    id: 'magnus_iudicium', image: '⚖', title: (s, c) => (him(s, c) ? `${shortName(him(s, c)!)} ${cold(c) ? 'Is Not There' : 'Is There'}` : 'Who Is There'),
    valid: (s, c) => accused(s) && s.player.inRome && !!him(s, c)?.alive && !him(s, c)!.exiled,
    text: (s, c) => { const p = him(s, c); return p ? `The charge against you is read out in public today, and everybody who means to have a view of it has come to look at you.\n\n${speech(s, p, cold(c) ? 'cold' : 'trial') ?? ''}` : ''; },
    options: [
      { label: 'Let him stay where everybody can see him.', ...ifWarm,
        hint: (s) => (ready(s) ? `Your case is stronger (preparation +${ADEST.prepared}, your chance +6%)` : `Stress −${-ADEST.stress}`),
        effect: (s) => { if (!ready(s)) return fx.join('People look at him, and then at you, and then they look for somewhere to sit', fx.stress(s, ADEST.stress)); s.player.trial!.prepared += ADEST.prepared; return `Two witnesses who had thought better of it see him there, and think again (preparation ${s.player.trial!.prepared}/3).`; } },
      { label: 'Tell him that he has done enough, and see him home.', ...ifWarm, hint: () => `Stress −${-ADEST.stress}; his opinion +${ADEST.opinion}`,
        effect: (s, c) => { const p = him(s, c)!; addOpinion(p, ADEST.opinion, 'You saw him home from your own trial'); return fx.join('You talk about other things as far as his door. Nobody stops you on the way, and one or two get out of the way for him', `his opinion +${ADEST.opinion}`, fx.stress(s, ADEST.stress)); } },
      askWhy, alone,
    ],
  },
  magnus_repulsa: {
    id: 'magnus_repulsa', image: '🗳', title: (s, c) => (cold(c) ? 'Nobody at the Door' : him(s, c) ? `${shortName(him(s, c)!)} Calls` : 'A Caller'),
    valid: (s, c) => s.player.inRome && !!him(s, c)?.alive && !him(s, c)!.exiled,
    text: (s, c) => { const p = him(s, c); return p ? `The people who came to your door while you were a candidate have stopped coming. The hall is very well swept.\n\n${speech(s, p, cold(c) ? 'cold' : 'lost') ?? ''}` : ''; },
    options: [
      { label: 'Sit with him for a while.', ...ifWarm, hint: () => `Stress −${-ADEST.lost}`, effect: (s) => fx.join('Neither of you speaks about it again. When he has gone you find that you are hungry', fx.stress(s, ADEST.lost)) },
      { label: 'Ask him who stayed at home, and why.', ...ifWarm, hint: () => `Influence +${ADEST.influence}; his opinion +${ADEST.opinion}`,
        effect: (s, c) => { const p = him(s, c)!; addOpinion(p, ADEST.opinion, 'You asked him what had gone wrong'); return fx.join('He knows eleven of them by name. He tells you what each of them wanted, and it is not very much', fx.influence(s, ADEST.influence), `his opinion +${ADEST.opinion}`); } },
      askWhy, alone,
    ],
  },
};
Object.assign(EVENTS, EV);
