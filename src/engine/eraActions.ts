import { killPerson } from './family';
import type { GameState, Person } from './types';
import { ACTIONS } from './actions';
import { canCrossRubicon, beginCivilWar } from './era';
import { clamp } from './rng';
import { addOpinion, player, stat } from './util';
import { citySaid, fathersSaid, purgeSaid, soldiersSaid } from './voxPrincipis';
import * as fx from './effects';

const isPrinceps = (s: Parameters<typeof player>[0]) => s.princepsId === s.playerId;
/** A charge needs a pretext: a man this far set against you has said enough at dinner to be denounced for it. */
export const PURGE_PRETEXT = -20;
/** Months the Senate must be left to breathe between one purge and the next. */
export const PURGE_GAP = 12;
/** The senators who could be denounced now: enemies in earnest, and never a man of your own house or blood. */
export const purgeable = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.opinion <= PURGE_PRETEXT && p.id !== s.playerId
  && p.familyId !== s.playerFamilyId && !player(s).childrenIds.includes(p.id));
function purgeBlock(s: GameState): string | null {
  const left = PURGE_GAP - (s.stats.monthsPlayed - (s.flags.purgeAt ?? -1e6));
  if (left > 0) return `The Senate still counts the empty seat of the last man. A second death so soon would be called a proscription: wait ${left} month${left === 1 ? '' : 's'}.`;
  return purgeable(s).length ? null : 'No senator has given an informer anything to work with: no one hates you openly.';
}

ACTIONS.push(
  {
    id: 'cross_rubicon', name: 'Cross the Rubicon', category: 'command',
    desc: 'March your legions on Rome. Win, and the Republic is yours. Lose, and you die a traitor.',
    // the Republic's march on Rome: not once the Principate has begun (a bid for the purple is engine/purple.ts)
    visible: (s) => !!s.player.command?.legions && s.year <= -28 && (s.era === 'crisis' || (s.era === 'republic' && s.world.stability < 45)),
    blocked: (s) => canCrossRubicon(s),
    run: (s) => {
      beginCivilWar(s, s.playerId, 'senate');
      return 'The die is cast.';
    },
  },
  {
    id: 'fund_cause', name: 'Fund the War Effort', category: 'politics',
    desc: 'Pour money into the armies of your side in the civil war.',
    // not in a bid for the purple, which is won army by army (engine/purple.ts), not by this war's progress
    visible: (s) => s.era === 'civil_war' && !s.sflags.purple && !s.player.soldier && (s.sflags.cwSide === 'rebel' || s.sflags.cwSide === 'loyalist'),
    cost: () => 25_000,
    run: (s) => {
      fx.money(s, -25_000);
      const d = s.sflags.cwSide === 'rebel' ? 8 : -8;
      s.flags.cwProgress = (s.flags.cwProgress ?? 0) + d;
      return `Your silver pays for a fresh legion's arms. (War ${d > 0 ? '+' : '−'}${Math.abs(d)})`;
    },
  },
  {
    id: 'rally_cause', name: 'Rally Support for Your Side', category: 'politics',
    desc: 'Speak, recruit and persuade waverers to join your side in the civil war.',
    visible: (s) => s.era === 'civil_war' && !s.sflags.purple && !s.player.soldier && (s.sflags.cwSide === 'rebel' || s.sflags.cwSide === 'loyalist'),
    odds: (s) => fx.checkChance(s, 'oratory', 9),
    run: (s) => {
      if (fx.roll(s, fx.checkChance(s, 'oratory', 9))) {
        const d = s.sflags.cwSide === 'rebel' ? 6 : -6;
        s.flags.cwProgress = (s.flags.cwProgress ?? 0) + d;
        return `Towns of Italy declare for your cause. (War ${d > 0 ? '+' : '−'}${Math.abs(d)})`;
      }
      return 'Your appeals fall on frightened ears.';
    },
  },
  // ——— Princeps ———
  {
    id: 'donative', name: 'Pay a Donative to the Legions', category: 'office',
    desc: 'A bonus for every soldier. The legions are the foundation of your power.',
    visible: isPrinceps, cost: () => 150_000,
    run: (s) => {
      fx.money(s, -150_000);
      s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 15, 0, 100);
      return `${soldiersSaid(s)} (Legion loyalty +15)`;
    },
  },
  {
    id: 'flatter_senate', name: 'Defer to the Senate', category: 'office',
    desc: 'Attend debates, consult the senators, refuse honours with becoming modesty.',
    visible: isPrinceps,
    run: (s) => {
      const d = 6 + Math.round(stat(player(s), 'oratory') / 3);
      s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100);
      return `${fathersSaid(s)} (Senate favour +${d})`;
    },
  },
  {
    id: 'imperial_grain', name: 'Imperial Grain Distribution', category: 'office',
    desc: 'Feed the city from your own granaries in Egypt and Sicily.',
    visible: isPrinceps, cost: () => 80_000,
    run: (s) => {
      fx.money(s, -80_000);
      s.world.grain = clamp(s.world.grain + 20, 0, 100);
      s.world.plebUnrest = clamp(s.world.plebUnrest - 6, 0, 100);
      return `${citySaid(s)} ${fx.popularity(s, 8)}`;
    },
  },
  {
    id: 'proscribe', name: 'Purge an Enemy', category: 'office',
    desc: 'Have a senator who opposes you denounced, his property confiscated. Effective. Remembered. An informer needs something to work with: only a man known to hate you can be charged, and only one in a year.',
    visible: isPrinceps,
    blocked: purgeBlock,
    arg: {
      kind: 'person', label: 'Who will be purged?',
      options: (s) => purgeable(s).sort((a, b) => a.opinion - b.opinion).slice(0, 25)
        .map((p) => ({ value: p.id, label: `${p.praenomen} ${p.nomen} ${p.cognomen ?? ''}`, detail: `opinion ${p.opinion}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!];
      const fam = s.families[p.familyId];
      s.flags.purgeAt = s.stats.monthsPlayed;
      killPerson(s, p, ', denounced as an enemy of the Princeps');
      const seized = Math.round(fam.wealth * 0.4);
      fam.wealth -= seized;
      fam.relation = -100;
      s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 10, 0, 100);
      for (const q of Object.values(s.people)) if (q.senator && q.alive && q.id !== s.playerId) addOpinion(q, -5);
      return `${p.praenomen} ${p.nomen} is found dead. ${fx.money(s, seized)} confiscated. ${purgeSaid(s)} (Senate favour −10)`;
    },
  },
);
