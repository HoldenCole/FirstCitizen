// A plot against a man who is nobody yet (R597): the words are data/insidiae.ts. It begins in the fourth month of a first life
// that opens in youth, and falls on him inside a year. What he did about it in the two scenes before is the odds of the third,
// and if it goes against him he loses what the hint said that he would, a door for a year included.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { PLOT_TITLES, PLOTS, TALES, WORTH, type Plot, type PlotId } from '../data/insidiae';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { isFastiMan } from './fasti';
import { about } from './forma';
import { inRomeNow } from './presence';
import { waits } from './primordiaState';
import { told, type Ctx } from './scenae';
import { nickOf } from './soldierState';
import { mayFollow } from './tiroPatronus';
import { addOpinion, age, player, shortName } from './util';
import * as fx from './effects';
import { isFreedman } from './libertusState';

const START = 4, GAP = 3, SHUT = 12;
const now = (s: GameState): number => s.stats.monthsPlayed;
const [ID, FOE] = ['insKind', 'insFoe'];
const did = (s: GameState): string[] => (s.sflags.insDid ?? '').split(' ').filter(Boolean);
const patronOf = (s: GameState): Person | undefined => { const p = s.people[s.sflags.tiroPatron ?? '']; return p?.alive && s.sflags.tiroOf === s.playerId ? p : undefined; };
/** The one who wishes him ill: a grown man near his own age and in Rome, and nobody of whom history knows better. */
export function plotter(s: GameState): Person | undefined {
  const mine = age(s, player(s));
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && !p.hist && !isFastiMan(s, p.id) && p.id !== s.princepsId && p.familyId !== s.playerFamilyId && s.families[p.familyId]
    && age(s, p) >= 17 && Math.abs(age(s, p) - mine) <= 9 && p.opinion < 25 && inRomeNow(s, p)).sort((a, b) => a.opinion - b.opinion || a.birthYear - b.birthYear)[0];
}
const shut = (s: GameState): string => (s.player.soldier ? '' : patronOf(s) ? 'your patron\'s opinion −12' : mayFollow(s) ? 'no great man offers to take you for a year' : '');
function plot(s: GameState): Plot {
  const a = about(s), pc = player(s), l = did(s), hand = l.reduce((n, k) => n + (WORTH[k] ?? 0), 0), foe = s.people[s.sflags[FOE] ?? ''];
  return {
    foe: foe ? shortName(foe) : 'a man you hardly know', tale: TALES[s.sflags.background] ?? TALES.nobilis, name: pc.praenomen, steward: a.steward, mother: a.mother || 'Your nurse', friend: s.player.soldier ? nickOf(s.player.soldier.comrades[0] ?? 'Cotta') : a.friend || a.steward,
    odds: Math.min(0.92, 0.18 + hand * 0.16 + Math.max(0, (pc.stats.oratory ?? 5) - 5) * 0.02), sum: Math.max(300, Math.round(Math.min(s.player.money * 0.25, 12_000) / 50) * 50),
    find: Math.min(0.85, fx.checkChance(s, 'intrigue', 6)), did: (n) => l[n] ?? '', door: shut(s), rome: 'Rome', freed: isFreedman(s),
  };
}
const kindFor = (s: GameState): PlotId | undefined => {
  if (s.player.soldier) return s.player.soldier.rank < 3 ? 'castra' : undefined; // a tent of eight, and a centurion over them: it is no tale of a centurion's own (R851)
  if (!s.player.inRome || !plotter(s)) return undefined;
  return TALES[s.sflags.background] && s.seed % 5 < 3 ? 'fama' : s.player.money >= 400 ? 'tabula' : undefined;
};
const end = (s: GameState): void => { for (const k of [ID, FOE, 'insDid']) delete s.sflags[k]; delete s.flags.insAt; s.flags.insOver = 1; };

/** The next scene of it, in a month with nothing else to answer. No dice. */
export function plotScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (s.flags.insOver || s.player.generation > 1 || s.pending.length || isWard(s) || isCaptive(s) || player(s).exiled || age(s, player(s)) > 32 || waits(s, 'ins')) return undefined;
  const k = s.sflags[ID] as PlotId | undefined;
  if (!k) {
    if (now(s) < START) return undefined;
    if (now(s) > 14 || ((s.seed * 7) >>> 3) % 3 !== 1) { // not every life has an enemy with a lawyer in it: one in three (R621)
      s.flags.insOver = 1; return undefined; }
    const kind = kindFor(s);
    if (!kind) return undefined;
    s.sflags[ID] = kind; s.sflags[FOE] = kind === 'castra' ? '' : plotter(s)!.id; s.sflags.insDid = '';
  } else {
    // he has left the camp or the city, or the man is dead: it comes to nothing
    if ((k === 'castra') !== !!s.player.soldier || (s.player.soldier?.rank ?? 0) >= 3 || (k !== 'castra' && !s.people[s.sflags[FOE]]?.alive)) { end(s); return undefined; }
    if (now(s) < (s.flags.insAt ?? 0) || (k !== 'castra' && !s.player.inRome)) return undefined;
  }
  s.flags.insAt = now(s) + GAP;
  return { eventId: 'insidiae', ctx: { n: did(s).length } };
}
const kind = (s: GameState): PlotId => (s.sflags[ID] as PlotId) || 'fama';
Object.assign(EVENTS, {
  insidiae: told({
    id: 'insidiae', image: '🗡', title: (s, c) => PLOT_TITLES[kind(s)][Number(c.n) || 0], valid: (s) => !!s.sflags[ID] && !isCaptive(s) && !player(s).exiled && (kind(s) === 'castra' ? !!s.player.soldier : s.player.inRome && !s.player.soldier),
  }, {
    beat: (s, c) => { const b = PLOTS[kind(s)](plot(s))[Number(c.n) || 0], d = shut(s); if (Number(c.n) === 2 && d) b.opts[0].alsoBad = d; return b; },
    acts: 1,
    then: (s, c, i, x, out, ok) => {
      const foe = s.people[s.sflags[FOE] ?? ''];
      if (Number(c.n) < 2) { s.sflags.insDid = [...did(s), ok ? x.k! : `${x.k}No`].join(' '); return; }
      let more = '';
      if (i === 0 && !ok && shut(s)) {
        const p = patronOf(s);
        if (p) addOpinion(p, -12, 'What was said of you that year'); else s.flags.tiroNext = Math.max(s.flags.tiroNext ?? 0, now(s) + SHUT);
        more = ` ${p ? `${shortName(p)}'s opinion −12` : 'No great man offers to take you for a year'}.`;
      }
      if (foe) addOpinion(foe, i === 0 && ok ? -20 : -8, 'What he tried to do to you');
      end(s);
      return `${out}${more}`;
    },
  }),
});
