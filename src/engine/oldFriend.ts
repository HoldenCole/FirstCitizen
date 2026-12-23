// The friend outgrown. Gaius Gracchus first sorted the crowd at his morning door into ranks: the first admission saw
// him alone, the second in groups, the rest in the mass. Seneca says the custom made friends into a queue. A great
// man's old friends find their place in that queue, and some of them do not forgive it.
import { tellingDeed } from './natura';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, age, log, player, shortName, wearsPurple } from './util';
import { inRomeNow } from './presence';
import { onThrone } from './whoNow';
import * as fx from './effects';

export const OUTGROWN = 0.35;
export const DINNER = 300;

/** A friend of your youth, far below you now: he likes you, and you have left him behind. */
export function oldFriend(s: GameState): Person | undefined {
  const pc = player(s);
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p) && p.opinion >= 40 && p.dignitas * 3 < pc.dignitas && Math.abs(p.birthYear - pc.birthYear) <= 8)
    .sort((a, b) => b.opinion - a.opinion)[0];
}

export function oldFriendMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || onThrone(s) || s.pending.length || !s.player.inRome || age(s, pc) < 35) return;
  if (!pc.offices.some((o) => o.office === 'praetor' || o.office === 'consul')) return;
  if (s.stats.monthsPlayed - (s.flags.oldFriendAt ?? -999) < 180 || !chance(s, 0.008)) return;
  const f = oldFriend(s);
  if (!f) return;
  s.flags.oldFriendAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'old_friend', ctx: { fid: f.id } });
}

/** What is between you: the deed he remembers, or only the years. */
const old = (s: GameState, f: Person): string => { const d = tellingDeed(s, f); return d && d.v > 0 ? `He has liked you since before either of you held an office, and he has not forgotten ${d.y < 0 ? `${-d.y} BC` : `AD ${d.y}`}: ${d.r.charAt(0).toLowerCase()}${d.r.slice(1)}.` : 'You are of an age, and he has liked you since before either of you held an office.'; };

const EV: Record<string, EventDef> = {
  old_friend: {
    id: 'old_friend', image: '🚪', title: (s, c) => `${shortName(s.people[String(c.fid)])} at the Door`,
    text: (s, c) => { const f = s.people[String(c.fid)]; return `Your doorkeeper sorts the morning crowd as great houses do: senators and the men who matter in the first admission, the rest in the second, the clients in the mass. Halfway down the line, in a toga that has been carefully cleaned, stands ${shortName(f)}.\n\n${old(s, f)} He has not asked you for anything in years, and he is not asking now. He is only waiting his turn, and he has seen you notice him.`; },
    valid: (s, c) => { const f = s.people[String(c.fid)]; return !!f?.alive && !wearsPurple(s, f); },
    options: [
      { label: 'Have him brought in first, ahead of the senators.', hint: () => 'His opinion +15; dignitas −2 and clients −3 (the senators kept waiting take note)',
        effect: (s, c) => { const f = s.people[String(c.fid)]; addOpinion(f, 15, 'you put him ahead of the senators'); return fx.join(`You send the doorkeeper down the line, and ${shortName(f)} walks past three former praetors to embrace you. They will remember the order of the morning; so will he. (His opinion +15)`, fx.dignitas(s, -2), fx.clients(s, -3)); } },
      { label: 'Let him wait with the second admission, as the custom is.', hint: () => `His opinion −20; ${Math.round(OUTGROWN * 100)}% he does not forgive it and goes over to your enemies (opinion −20 more)`,
        effect: (s, c) => {
          const f = s.people[String(c.fid)];
          addOpinion(f, -20, 'you kept him waiting with the crowd');
          if (chance(s, OUTGROWN)) { addOpinion(f, -20, 'he has stopped calling you a friend'); log(s, `${shortName(f)} no longer speaks of you as a friend.`, 'bad'); return `${shortName(f)} greets you with the others, correctly, and leaves before the crowd thins. You hear later that he dines now with men who do not love you. (His opinion −40)`; }
          return `${shortName(f)} greets you with the others and says nothing about it. Neither do you. (His opinion −20)`;
        } },
      { label: 'Dine with him tonight, alone, as you used to.', hint: () => `Money −${DINNER}; his opinion +10; stress −5`,
        effect: (s, c) => { const f = s.people[String(c.fid)]; addOpinion(f, 10, 'you dined with him as of old'); return fx.join(`You send word down the line: dinner, tonight, no one else. You talk until the lamps fail about masters long dead and girls long married. (His opinion +10)`, fx.money(s, -DINNER), fx.stress(s, -5)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
