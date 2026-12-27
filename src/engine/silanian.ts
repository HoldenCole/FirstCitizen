// The Silanian decree. Under a decree of AD 10, when a master was murdered in his house, every slave under his roof
// was to be put to death. In AD 61 the City Prefect, Pedanius Secundus, was killed by one of his slaves, and four
// hundred men, women and children were condemned. The plebs rioted to save them; in the Senate, Gaius Cassius spoke
// for the old severity ("you will not restrain that scum except by fear") and carried the House; Nero lined the road
// to the execution with soldiers. This module puts you in the House that day, with your own slaves watching.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { age, deathTold, log, player, shortName } from './util';
import { killPerson } from './family';
import * as fx from './effects';
import { freeMen } from './historyLock';

const victimPool = (s: GameState): Person[] => freeMen(s, Object.values(s.people)).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && age(s, p) >= 50 && p.id !== s.princepsId);
export const mercyChance = (s: GameState) => fx.checkChance(s, 'oratory', 11);
const households = (s: GameState, d: number): string => {
  // your own household hears how you spoke: the secretary is one of them (engine/secretary.ts)
  if (!s.sflags.secretary) return '';
  const b = s.flags.secLoyal ?? 60; s.flags.secLoyal = Math.max(0, Math.min(100, b + d));
  return `${s.sflags.secretary}, who was in the gallery, ${d > 0 ? 'looks at you differently afterwards' : 'does not meet your eye for days'} (his loyalty ${d > 0 ? '+' : '−'}${Math.abs(d)}).`;
};

export function silanianMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.flags.silanianSeen || !imperialNames(s) || s.year < 10 || !pc.senator || !s.player.inRome || pc.exiled || s.pending.length || !chance(s, 0.004)) return;
  const pool = victimPool(s);
  if (!pool.length) return;
  const v = pick(s, pool);
  s.flags.silanianSeen = 1;
  killPerson(s, v, ', murdered in his bedroom by one of his own slaves, who has confessed');
  if (!deathTold(s, v)) log(s, `${shortName(v)} has been found murdered in his own house. A slave has confessed.`, 'bad');
  s.pending.push({ eventId: 'silanian', ctx: { vid: v.id, n: chance(s, 0.5) ? 400 : 300 } });
}

const EV: Record<string, EventDef> = {
  silanian: {
    id: 'silanian', image: '⚖', title: (_s, c) => `${Number(c.n) === 300 ? 'Three' : 'Four'} Hundred Under One Roof`,
    text: (s, c) => { const v = s.people[String(c.vid)]; return `${v ? shortName(v) : 'A consular'} was murdered by one of his slaves: over a woman, or over the price of his freedom; nobody is sure. The law is old and clear: when a master is killed in his house, every slave under his roof dies. There were ${c.n} of them, women and children among them.\n\nThe plebs has gathered outside the Senate house with stones and torches, shouting for mercy. Inside, a grim old jurist has risen to speak for the law: "Our ancestors distrusted slaves even when they were born on our estates. Now we keep whole nations of them. You will not restrain that scum except by fear." The consul asks your opinion next.`; },
    options: [
      { label: 'Speak for the law, and for fear.', hint: (s) => `Dignitas +3, Traditionalists +5; popularity −6; your own household hears it${s.sflags.secretary ? ` (${s.sflags.secretary}'s loyalty −10)` : ''}`, effect: (s, c) => fx.join(`The House votes for death. Soldiers line the road to the place of execution, and the crowd throws stones at your litter on the way home. ${c.n} die the next morning.`, fx.dignitas(s, 3), fx.standing(s, 'optimates', 5), fx.popularity(s, -6), households(s, -10)) },
      { label: 'Speak for mercy for the innocent.', hint: (s) => `Oratory check ${Math.round(mercyChance(s) * 100)}%: the women and children are spared (popularity +8, dignitas +3); otherwise you are heard but outvoted (popularity +3). Traditionalists −4 either way${s.sflags.secretary ? `, and ${s.sflags.secretary}'s loyalty +8` : ''}`,
        effect: (s, c) => {
          const ok = fx.roll(s, mercyChance(s));
          return fx.join(ok ? `You do not move the House on the men. But when you speak of the children born in that house, who never saw the murderer's face, the consul allows a second vote: the women and the children are sold abroad instead of killed. ${Number(c.n) - 150} still die.` : `You are heard in a cold silence. The House votes for death, all ${c.n} of them. But the crowd outside learns who spoke for them.`,
            fx.popularity(s, ok ? 8 : 3), ok ? fx.dignitas(s, 3) : '', fx.standing(s, 'optimates', -4), households(s, 8));
        } },
      { label: 'Say nothing.', hint: () => 'Stress +6', effect: (s, c) => fx.join(`You vote with the majority and go home by a back street. ${c.n} die the next morning.`, fx.stress(s, 6)) },
    ],
  },
};
Object.assign(EVENTS, EV);
