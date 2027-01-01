// Playing as a child: a boy who heads his house before he comes of age is a ward (pupillus). A guardian (tutor)
// manages the estate until he takes the toga of manhood at sixteen, and may help himself to it. The boy's own
// life (lessons, friends, the Forum, mischief) is in engine/childhood.ts; this module holds the state and the
// monthly upkeep, and imports nothing that imports it back.
import { bonded, bonds } from './bonds';
import type { GameState, Person } from './types';
import { chance, randInt } from './rng';
import { orphanBoy, tookOf } from './solusState';
import { addOpinion, age, log, player, shortName, wearsPurple } from './util';

/** The age at which a boy takes the toga of manhood and the wardship ends. */
export const TOGA_AGE = 16;

export const isWard = (s: GameState): boolean => s.sflags.ward === s.playerId;
export const guardianOf = (s: GameState): Person | undefined => (s.sflags.guardian ? s.people[s.sflags.guardian] : undefined);
export const friendsOf = (s: GameState): Person[] => (s.player.friends ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
/** What he chose in the scenes of his boyhood (engine/pueritia.ts): "id:choice:month|…". */
interface Did { id: string; k: string; at: number }
export const dids = (s: GameState): Did[] => (s.sflags.pue_did ?? '').split('|').filter(Boolean).map((x) => { const [id, k, at] = x.split(':'); return { id, k, at: Number(at) }; });
export const didAsBoy = (s: GameState, id: string): string | undefined => dids(s).find((x) => x.id === id)?.k;
export { fathersTime } from './util';

/** What a ward may do: lessons, play, the Forum from the steps, the household shrine, rest. */
export const CHILD_ACTIONS = new Set(['rest', 'enrol_course', 'attend_course', 'child_nurse', 'child_atrium', 'child_salutatio', 'child_play', 'child_forum', 'child_campus', 'child_mischief', 'child_shrine', 'child_accounts', 'child_mother', 'child_library', 'child_foster', 'go_races', 'solus_shine', 'solus_work', 'child_bird', 'contubernium', 'tent_serve', 'tent_learn', 'tent_home']);
/** And what a boy may do who is in a general's tent, a province away from all of that (engine/tabernaculum.ts, R876). */
export const TENT_ACTIONS = new Set(['rest', 'tent_serve', 'tent_learn', 'tent_home']);
/** The youngest a boy can do each thing (below three, a child only sleeps and grows). */
export const CHILD_MIN_AGE: Record<string, number> = {
  rest: 0, enrol_course: 5, attend_course: 5, child_nurse: 3, child_atrium: 3, child_mother: 3, child_salutatio: 4, child_shrine: 4,
  child_play: 5, child_forum: 6, child_library: 6, child_accounts: 7, child_campus: 7, child_mischief: 7, child_bird: 7, child_foster: 6, solus_shine: 7, solus_work: 7, contubernium: 12, go_races: 10, // from the upper rows, for nuts (quadrigae.ts, R723)
};
/** And the oldest: nursery things are left behind. */
export const CHILD_MAX_AGE: Record<string, number> = { child_nurse: 6, child_atrium: 6, child_salutatio: 15 };

/** The heir's start: the living consular who holds the fortune is `heirFather` while the player is his son. When the house has
 *  passed to a man who is not (his grandson, the player's own son), he is `heirElder`: the old man still holds the estate and
 *  leaves it to you, but the father's scenes are not his. */
export function settleHeirFather(s: GameState): void {
  const f = s.people[s.sflags.heirFather ?? ''];
  const pc = player(s);
  if (!f?.alive || !pc.fatherId || pc.fatherId === f.id) return;
  s.sflags.heirElder = f.id;
  delete s.sflags.heirFather;
}
/** The living head of the family over the heir of a great house: his father, or the grandfather he has now. */
export function heirsElder(s: GameState): Person | undefined {
  const f = s.people[s.sflags.heirFather ?? s.sflags.heirElder ?? ''];
  return f?.alive ? f : undefined;
}

const HONESTY: Record<string, number> = { honest: 85, pious: 70, generous: 70, greedy: 20, deceitful: 25, ambitious: 45 };

/** Choose a guardian: a grown kinsman of the house, or else the father's oldest friend among the senators. */
export function pickGuardian(s: GameState): Person | undefined {
  const pc = player(s);
  // then the man the father named in his will (engine/tutorWill.ts), if he lives
  const elder = s.sflags.heirElder ? heirsElder(s) : undefined;
  if (elder && !elder.exiled) return elder; // a boy with a living grandfather over him needs no other
  const named = s.people[s.sflags.namedTutor ?? ''];
  if (named?.alive && !named.exiled && named.id !== pc.id) return named;
  // a father's will named his sworn friend tutor before his kin, if he had one (tutor testamentarius)
  const sworn = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).filter((p) => p?.alive && !p.exiled && !wearsPurple(s, p) && age(s, p) >= 25 && age(s, p) <= 70);
  if (sworn.length) return sworn.sort((a, b) => b.opinion - a.opinion)[0];
  const kin = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.id !== pc.id && p.gender === 'm' && p.familyId === s.playerFamilyId && age(s, p) >= 25 && age(s, p) <= 70);
  if (kin.length) return kin.sort((a, b) => age(s, b) - age(s, a))[0];
  const friends = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !wearsPurple(s, p) && !s.families[p.familyId]?.isPlayer && age(s, p) >= 30 && age(s, p) <= 70 && (p.senator || s.families[p.familyId]?.headId === p.id));
  // a great house does not take on a shopkeeper's boy whom it has never heard of (R834)
  const mine = s.families[s.playerFamilyId].prestige, tie = (p: Person): number => p.opinion + s.families[p.familyId].relation - Math.max(0, s.families[p.familyId].prestige - mine - 20);
  return friends.sort((a, b) => tie(b) - tie(a))[0];
}

/** The boy becomes a ward: a guardian takes over the estate. */
export function beginWardship(s: GameState): Person | undefined {
  const g = pickGuardian(s);
  delete s.sflags.namedTutor;
  s.sflags.ward = s.playerId;
  delete s.flags.guardianSkim;
  delete s.flags.guardianFound;
  if (!g) return undefined;
  s.sflags.guardian = g.id;
  const traitHonesty = g.traits.map((t) => HONESTY[t]).filter((x) => x !== undefined);
  s.flags.guardianHonesty = traitHonesty.length ? Math.round(traitHonesty.reduce((a, b) => a + b, 0) / traitHonesty.length) : randInt(s, 35, 80);
  const friend = bonded(s, g.id, 'amicitia');
  if (friend) s.flags.guardianHonesty = Math.max(s.flags.guardianHonesty, 75); // a sworn friend keeps faith with the dead
  addOpinion(g, 10, 'Named your guardian');
  log(s, `${shortName(g)} is named your guardian (tutor) until you come of age.${orphanBoy(s) ? ' He has you in his house, and there is nothing else for him to look after.' : ' He will manage the estate.'}${friend ? ' He was your father\'s sworn friend, and your father named him in his will for that reason.' : ''}`, 'family');
  return g;
}

/** A boy with nobody has no estate to be handed back (engine/solus.ts, R875). */
export const togaScene = (s: GameState): string => (s.player.aide ? 'tab_toga' : orphanBoy(s) ? 'sol_toga' : 'child_toga');
const comingOfAge = (s: GameState): boolean => age(s, player(s)) + (player(s).birthMonth === 2 ? 1 : 0) >= TOGA_AGE && s.month === 1;
/** The guardian at work: he manages the estate, and a dishonest one skims it. A dead guardian is replaced. */
export function wardMonthly(s: GameState, lines: string[]): void {
  if (!isWard(s)) return;
  const pc = player(s);
  // the boy on the throne: nobody keeps his accounts for him, and nobody but the regent hands him the keys (puerAugustus.ts)
  if (s.princepsId === s.playerId) {
    if (comingOfAge(s) && !s.pending.some((e) => e.eventId === 'puer_toga')) { s.flags[`toga_${pc.id}`] = 1; s.pending.push({ eventId: 'puer_toga', ctx: {} }); }
    return;
  }
  let g = guardianOf(s);
  if ((!g?.alive || g.exiled) && (g || !orphanBoy(s) || tookOf(s) === 'friend')) { // a banished man manages nobody's estate
    const old = g;
    delete s.sflags.guardian;
    g = pickGuardian(s);
    if (g) {
      s.sflags.guardian = g.id;
      s.flags.guardianHonesty = randInt(s, 35, 85);
      if (bonded(s, g.id, 'amicitia')) s.flags.guardianHonesty = Math.max(s.flags.guardianHonesty, 75); // a sworn friend keeps faith with the dead
      const t = `${old ? `Your guardian ${shortName(old)} is ${old.alive ? 'banished' : 'dead'}. ` : ''}The praetor names ${shortName(g)} your new guardian.`;
      log(s, t, 'family');
      lines.push(t);
    }
  }
  const honesty = s.flags.guardianHonesty ?? 60;
  if (g && honesty < 50 && s.player.money > 2000 && chance(s, 0.5)) {
    const take = Math.round(s.player.money * (0.01 + (50 - honesty) / 50 * 0.025));
    s.player.money -= take;
    s.flags.guardianSkim = (s.flags.guardianSkim ?? 0) + take;
    if (s.flags.guardianFound) s.flags.guardianFound += take; // the steward who gave you the proof keeps the tally
  }
  // coming of age: the Liberalia in March of the year he turns sixteen
  // (asked in February, before the calendar turns to March: a boy whose birthday is in March turns sixteen in time)
  if (comingOfAge(s) && !s.pending.some((e) => e.eventId === togaScene(s))) {
    s.flags[`toga_${pc.id}`] = 1;
    s.pending.push({ eventId: togaScene(s), ctx: {} });
  }
}

/** The wardship ends: what the guardian took, and whether the boy found out. */
export function endWardship(s: GameState): void {
  delete s.sflags.ward;
  if (s.player.focus?.startsWith('boy_')) delete s.player.focus; // his days are his own now (R886)
}

/** Kept at the toga (childhood.ts settle), when all the rest of the wardship is forgotten: who he was, what he took, how it was settled. */
export function tutorLeft(s: GameState, id: string, how: string, took: number): void {
  s.sflags.tutorFuit = id; s.sflags.tutorNomen = shortName(s.people[id]); s.sflags.tutorHow = how; s.flags.tutorTook = took; s.flags.tutorFuitAt = s.year * 12 + s.month;
}
