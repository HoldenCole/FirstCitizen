// The recruit's farm and the ward's guardian, brought back until each is settled (R555; the words are in data/promissa.ts).
// The farm: three scenes while he is in the ranks, and the day when he goes to look at it, which finds it there or gone by
// what he had done for it. The guardian: a meeting some years after the toga, and what he leaves when he dies.
import { orphan } from './solusState';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { told } from './scenae';
import { FARM, TUTOR, type FarmT, type TutorT } from '../data/promissa';
import { absMonth } from './courts';
import { atDeath } from './atDeath';
import { isWard } from './childState';
import { isCaptive } from './captiveState';
import { age, fmtMoney, player, yearLabel } from './util';
import * as fx from './effects';
import { waits } from './primordiaState';

const mother = (s: GameState) => s.people[player(s).motherId ?? ''];
const didOf = (l: string | undefined, id: string): string => (l ?? '').split('|').find((x) => x.startsWith(`${id}:`))?.slice(id.length + 1) ?? '';

// —— the farm ——
const FROM_THE_FARM = ['miles', 'socius', 'provincial'];
export const FARM_GAP = { bos: 15, vicinus: 16, mater: 16, limen: 5 } as const;
/** Sent something: for the farm. Sent nothing: against it. */
export const farmTally = (s: GameState): number => ['bos', 'vicinus', 'mater'].reduce((n, id) => { const k = didOf(s.sflags.fundusDid, id); return n + (k === 'gave' ? 1 : k === 'none' ? -1 : 0); }, 0);
/** A brother whom the house knows by name, with a life of his own in its pages: he is not the man at the plough. */
const ownBrother = (s: GameState): boolean => { const { fatherId: f, motherId: m } = player(s); return Object.values(s.people).some((p) => p.id !== s.playerId && p.alive && p.gender === 'm' && ((!!f && p.fatherId === f) || (!!m && p.motherId === m))); };
const farmT = (s: GameState): FarmT => ({ sum: (n) => n, tally: farmTally(s), mater: !!mother(s)?.alive, kin: ownBrother(s) ? 'cousin' : 'brother', far: s.sflags.background === 'provincial', talk: fx.checkChance(s, 'oratory', 6) });
const farmHolds = (s: GameState, id: string): boolean => (id === 'limen' ? !s.player.soldier && s.player.inRome && !player(s).exiled : !!s.player.soldier && !isCaptive(s)) && !s.sflags.fundusEnd;
Object.assign(EVENTS, Object.fromEntries(FARM.map((x) => [`fundus_${x.id}`, told({ id: `fundus_${x.id}`, image: x.image, title: () => x.title, valid: (s) => farmHolds(s, x.id) }, {
  beat: (s) => x.beat(farmT(s)), acts: 1,
  then: (s, _c, i, p) => {
    s.sflags.fundusDid = [s.sflags.fundusDid, `${x.id}:${p.k ?? String(i)}`].filter(Boolean).join('|');
    if (x.id !== 'limen') return;
    s.sflags.fundusEnd = p.k ?? 'tenet';
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${FARM_END[s.sflags.fundusEnd](player(s).praenomen)}.`);
  },
})])) satisfies Record<string, EventDef>);
const FARM_END: Record<string, (n: string) => string> = {
  tenet: (n) => `${n} went home to look at the farm that he had left for the standards, and it was still there`,
  emptus: (n) => `${n} went home from the standards, and found a vineyard, and bought back two rows of it, with the step of the house`,
  perdit: (n) => `${n} went home from the standards, and the farm was a rich man's vineyard, with the step of the house in it`,
};
function farmDue(s: GameState, now: number): string | undefined {
  if (!FROM_THE_FARM.includes(s.sflags.background ?? '') || s.player.generation > 1 || orphan(s) || s.sflags.fundusEnd || waits(s, 'yoke')) return undefined;
  s.flags.fundusAt ??= now;
  const ranks = !!s.player.soldier, next = ranks ? FARM.find((x) => x.id !== 'limen' && !didOf(s.sflags.fundusDid, x.id) && (x.id !== 'mater' || !!mother(s)?.alive)) : FARM[3];
  if (!next || !farmHolds(s, next.id) || now - s.flags.fundusAt < FARM_GAP[next.id as keyof typeof FARM_GAP]) return undefined;
  s.flags.fundusAt = now;
  return `fundus_${next.id}`;
}
/** For the end of his life: the farm, if he never went to look. */
export const farmLine = (s: GameState): string => (!orphan(s) && FROM_THE_FARM.includes(s.sflags.background ?? '') && s.player.generation === 1 && !s.sflags.fundusEnd && s.sflags.fundusDid
  ? `${player(s).praenomen} never went back to the farm. ${farmTally(s) >= 0 ? 'It was there: they had kept a place for him at the end of the bench.' : 'It had been a rich man\'s vineyard for some years, and nobody had liked to write to him about it.'}` : '');
atDeath.push((s) => { const l = farmLine(s); if (l) { s.player.houseHistory.push(`${yearLabel(s.year)}: ${l}`); s.sflags.fundusEnd = 'silet'; } });

// —— the guardian ——
export const TUTOR_GAP = 40;
const tutorT = (s: GameState): TutorT => {
  const how = s.sflags.tutorHow ?? '', took = s.flags.tutorTook ?? 0;
  return { name: s.sflags.tutorNomen ?? 'your guardian', sum: fmtMoney(took), how, honest: took <= 0, won: how === 'won', paid: how === 'half' || how === 'paid', sly: fx.checkChance(s, 'intrigue', 9), age: age(s, player(s)), rich: 300 };
};
const tutorDead = (s: GameState): boolean => !s.people[s.sflags.tutorFuit ?? '']?.alive;
const tutorHolds = (s: GameState, id: string): boolean => !!s.sflags.tutorFuit && s.player.inRome && !player(s).exiled && !isWard(s) && (id === 'testamentum') === tutorDead(s);
Object.assign(EVENTS, Object.fromEntries(TUTOR.map((x) => [`tutor_${x.id}`, told({ id: `tutor_${x.id}`, image: x.image, title: (s) => (x.id !== 'lanx' ? x.title : tutorT(s).honest ? 'Three Denarii' : tutorT(s).won || tutorT(s).paid ? 'Out of the Rain' : x.title), valid: (s) => tutorHolds(s, x.id) }, {
  beat: (s) => x.beat(tutorT(s)), acts: 1,
  then: (s, _c, i, p) => {
    if (x.id === 'lanx') { s.sflags.tutorDid = p.k ?? String(i); s.flags.tutorFuitAt = absMonth(s); return; }
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${s.sflags.tutorNomen}, who had been guardian to ${player(s).praenomen}, died, and left him ${tutorT(s).honest ? 'the ledgers of his boyhood, with a mule in them' : 'a list of all that he had taken'}.`);
    for (const k of ['tutorFuit', 'tutorNomen', 'tutorHow', 'tutorDid']) delete s.sflags[k];
    delete s.flags.tutorTook; delete s.flags.tutorFuitAt;
  },
})])) satisfies Record<string, EventDef>);
function tutorDue(s: GameState, now: number): string | undefined {
  if (!s.sflags.tutorFuit || s.player.soldier) return undefined;
  const dead = tutorDead(s), since = now - (s.flags.tutorFuitAt ?? now);
  if (dead ? since < 6 : s.sflags.tutorDid || since < TUTOR_GAP) return undefined;
  const id = dead ? 'testamentum' : 'lanx';
  return tutorHolds(s, id) ? `tutor_${id}` : undefined;
}

/** Wired into turn.ts, in a quiet month. No dice. */
export function promissaMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !player(s).alive) return;
  const now = absMonth(s), id = farmDue(s, now) ?? tutorDue(s, now);
  if (id) s.pending.push({ eventId: id, ctx: {} });
}
