// The divinatio. When Verres came home from Sicily, the Sicilians asked Cicero to prosecute him; Verres' friends put up
// Caecilius, a former quaestor of his, to claim the prosecution and lose it gently. Before the trial a court of jurors
// heard both men and chose the accuser. Cicero won the hearing, and then the case. The same contest awaits any man the
// provincials come to: first beat the friendly prosecutor, then the governor.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { scheduleTrial } from './courts';
import { chance } from './rng';
import { addOpinion, age, player, shortName, wearsPurple } from './util';
import * as fx from './effects';
import { markAcquitted } from './courts';
import { neededByHistory } from './historyLock';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const hearingChance = (s: GameState) => fx.checkChance(s, 'oratory', 10);

/** A governor home from his province (a former praetor or consul who is no friend of yours) and a friend of his to stand as his "prosecutor". */
export function pair(s: GameState): [Person, Person] | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.playerId && !wearsPurple(s, p));
  const gov = men.filter((p) => !p.hist && !neededByHistory(s, p) && p.opinion < 10 && p.offices.some((o) => (o.office === 'praetor' || o.office === 'consul') && s.year - o.year >= 1 && s.year - o.year <= 6)).sort((a, b) => b.dignitas - a.dignitas)[0];
  if (!gov) return undefined;
  const friend = men.find((p) => p.id !== gov.id && p.familyId === gov.familyId) ?? men.find((p) => p.id !== gov.id && p.faction === gov.faction);
  return friend ? [gov, friend] : undefined;
}

export function divinatioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || s.player.trial || !s.player.inRome || !pc.senator || imperialNames(s) || s.year < -149 || age(s, pc) < 27) return;
  if (s.stats.monthsPlayed - (s.flags.divinatioAt ?? -999) < 120 || !chance(s, 0.006)) return;
  const pr = pair(s);
  if (!pr) return;
  s.flags.divinatioAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'divinatio', ctx: { gid: pr[0].id, fid: pr[1].id } });
}

const EV: Record<string, EventDef> = {
  divinatio: {
    id: 'divinatio', image: '⚖', title: (s, c) => `The Provincials and ${shortName(s.people[String(c.gid)])}`,
    text: (s, c) => { const g = s.people[String(c.gid)]; const f = s.people[String(c.fid)]; return `A delegation of provincials, in their best clothes and visibly poorer than they were, waits in your atrium. ${shortName(g)} governed them for three years. They have lists: the statues he took, the grain he sold back to them, the men he flogged. They want you to prosecute him.\n\nThey are not the only ones who want him prosecuted. ${shortName(f)}, his friend, has offered to bring the charge himself, and everyone knows how hard he would try. Before the trial, the jurors will hear you both and choose the accuser.`; },
    valid: (s, c) => !!s.people[String(c.gid)]?.alive && !s.people[String(c.gid)].exiled && !s.player.trial,
    options: [
      { label: 'Claim the prosecution at the hearing.', hint: (s) => `Oratory check ${pct(hearingChance(s))}: you win the right to prosecute, with the provincials' evidence (strength 70); popularity +3. Lose: his friend prosecutes and he is acquitted; dignitas −3, and his friend's opinion −10. Either way the governor's opinion −25`,
        effect: (s, c) => {
          const g = s.people[String(c.gid)]; const f = s.people[String(c.fid)];
          addOpinion(g, -25, 'you came for him');
          if (fx.roll(s, hearingChance(s))) {
            const broke = scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: g.id, playerRole: 'prosecutor', strength: 70 });
            return fx.join(`You ask the jurors which accuser a guilty man would choose for himself. They laugh, and then they choose you. ${shortName(f)} goes home. The trial is set for next month. (${shortName(g)}'s opinion −25)`, fx.popularity(s, 3), broke);
          }
          markAcquitted(s, g, 'repetundae');
          addOpinion(f, -10, 'you called him a stooge');
          return fx.join(`${shortName(f)} speaks of his long friendship with the provincials, whom he has never met, and the jurors give him the case. A month later he loses it with great dignity, and ${shortName(g)} is acquitted. (${shortName(g)}'s opinion −25, ${shortName(f)}'s −10)`, fx.dignitas(s, -3));
        } },
      { label: 'Speak for the provincials, but leave the case to others.', hint: () => 'Clients +4 (the provincials remember who listened); the governor goes free',
        effect: (s) => fx.join('You give the delegation dinner, a letter of introduction, and your sympathy. They go home with less than they came for, but they do not forget you.', fx.clients(s, 4)) },
      { label: 'Send them away.', hint: () => 'The governor\'s opinion +5; dignitas −1',
        effect: (s, c) => { addOpinion(s.people[String(c.gid)], 5, 'you would not take the case'); return fx.join(`You tell them you are too busy. They are not surprised. (${shortName(s.people[String(c.gid)])}'s opinion +5)`, fx.dignitas(s, -1)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
