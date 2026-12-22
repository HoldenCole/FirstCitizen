// Whose death touches the head of the house, outside his own family: read as the man dies (family.ts killPerson), before
// his house, his bonds and his seats are settled, and kept until the month's end, when engine/exitus.ts makes a scene of
// it. A state module: it registers no events, so family.ts may ask it.
import type { GameState, PendingEvent, Person } from './types';
import { bondsWith } from './bonds';
import { isWard } from './childState';
import { stateEnemy } from './presence';
import { rivals } from './rivalState';
import { tellMore } from './told';
import { regardOf } from './una';
import { age, player, shortName } from './util';

type Ctx = Record<string, string | number>;
export type Kind = 'magister' | 'alumnus' | 'patronus' | 'creditor' | 'debitor' | 'inimicus' | 'uxor' | 'contubernalis';
/** The line of a scene that a long life can meet more than once, after the one it has always (told.ts). */
export const MORE: Partial<Record<Kind, string[]>> = {
  inimicus: ['There was a thing that you were going to say to him one day. You had it by heart.', 'You find that you know his age, and the year of his first office, and what he paid for his house. There are friends of whom you know less.', 'You had got used to asking yourself what he would say to a thing before you did it.'],
  creditor: ['Nobody else was in the room when it was done.', 'Such things are not written down, because to write them down would spoil them.'],
  debitor: ['You had been keeping it, as a man keeps a good wine, for a day that would be worth it.', 'It was the kind of debt that is worth most while nobody collects it.'],
  alumnus: ['There are rules for burying a father and rules for burying a son. Nobody has made any for this.', 'You had left him some of your work to finish, and now it has come back to you.'],
};
const inCity = (s: GameState) => s.player.inRome && !player(s).exiled;

export const listOf = (s: GameState, key: string): string[] => { const [me, rest] = (s.sflags[key] ?? '').split('|'); return me === s.playerId && rest ? rest.split(',') : []; };
/** The months at this man's heels with the 'tirocinium' action (sflags.tiroMen: tiroPatronus.ts followedOf). */
export function monthsBehind(s: GameState, id: string): number {
  const x = listOf(s, 'tiroMen').find((e) => e.startsWith(`${id}:`));
  return x ? Number(x.slice(id.length + 1)) : 0;
}
/** How a man's death was told bars a funeral: proscribed, executed, condemned, killed on someone's orders, or his body
 *  thrown away. */
export const disgraced = (told: string): boolean => /proscri|execut|condemn|strangl|Tullianum|Gemonian|nailed|sentence|orders?\b|centurion sent|into the Tiber|clubbed to death/i.test(told);
/** A man he followed as a youth: the patron who took him to the Forum, or one whose heels he kept for half a year. */
export const wasMaster = (s: GameState, p: Person): boolean => s.sflags.tiroPatron === p.id || listOf(s, 'exi_mag').includes(p.id) || (monthsBehind(s, p.id)) >= 6;
export const wasPupil = (s: GameState, p: Person): boolean => s.flags[`pupil_${p.id}`] !== undefined || bondsWith(s, p.id).some((b) => b.why.startsWith('you brought him forward'));
/** An enemy of his own: the head of a house that is his rival, or a man who hated him for something he had done. */
const wasEnemy = (s: GameState, p: Person, led: boolean): boolean => (led && rivals(s).some((r) => r.famId === p.familyId)) || (p.opinion <= -50 && (p.deeds ?? []).some((d) => d.to === s.playerId && d.v <= -15));

/** What this person outside the house was to him, the nearest tie first; undefined for a man he only knew. */
export function tieBroken(s: GameState, p: Person, led = false): Kind | undefined {
  const me = player(s);
  if (p.id === s.playerId || p.id === s.princepsId || p.familyId === s.playerFamilyId) return undefined;
  if (s.flags[`divorced_${me.id}_${p.id}`]) return 'uxor'; // engine/family.ts putAway
  if (p.gender !== 'm') return undefined;
  if (wasMaster(s, p)) return 'magister';
  if (wasPupil(s, p)) return 'alumnus';
  if (s.sflags.dynastOf === p.id) return 'patronus';
  // an enemy buried in Rome before his eyes has a scene of his own (rivalFuneral.ts)
  if (wasEnemy(s, p, led)) return led && inCity(s) && rivals(s).some((r) => r.famId === p.familyId) ? undefined : 'inimicus';
  if (bondsWith(s, p.id, 'gratia').length) return 'creditor';
  if (bondsWith(s, p.id, 'beneficium').length) return 'debitor';
  return undefined;
}

/** Called as a man outside the house dies (family.ts killPerson, before anything of his is settled): his scene is due at
 *  the month's end. True if he has one. */
export function markDeath(s: GameState, p: Person, cause: string, led: boolean): boolean {
  const me = player(s);
  if (!me?.alive || s.gameOver || isWard(s) || age(s, me) < 16) return false;
  const kind = tieBroken(s, p, led);
  if (!kind) return false;
  const low = p.exiled || disgraced(cause) || stateEnemy(s, p);
  // the master of a man still at his heels has his funeral in Rome (tiroPatronus.ts tiro_funeral)
  if (kind === 'magister' && s.sflags.tiroPatron === p.id) {
    if (inCity(s) && !low) return false;
    s.sflags.tiroLost = shortName(p);
    delete s.sflags.tiroPatron; delete s.flags.tiroDone; delete s.flags.tiroGoneAt;
  }
  if (kind === 'creditor' || kind === 'debitor') {
    if (s.stats.monthsPlayed - (s.flags.exi_bondAt ?? -99) < 36) return false;
    s.flags.exi_bondAt = s.stats.monthsPlayed;
  }
  const c: Ctx = { pid: p.id, to: s.playerId, reg: regardOf(s, p), n: tellMore(s, `ex_${kind}`, MORE[kind] ?? []), cause: cause.replace(/^(?=\w)/, ' '), low: low ? 1 : 0, ...(kind === 'patronus' ? { led: s.flags.dynastLedger ?? 0 } : {}) };
  if (kind === 'patronus') { delete s.sflags.dynastOf; delete s.flags.dynastLedger; } // the scene tells the end of the account (dynast.ts does not log it again)
  const q = queue(s);
  if (!q.some((x) => x.ctx.pid === p.id)) q.push({ eventId: `ex_${kind}`, ctx: c });
  s.sflags.exi_q = JSON.stringify(q);
  return true;
}
export const readList = (raw: string | undefined): PendingEvent[] => { try { return raw ? JSON.parse(raw) as PendingEvent[] : []; } catch { return []; } };
export const queue = (s: GameState) => readList(s.sflags.exi_q);

