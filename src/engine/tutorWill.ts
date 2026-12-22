// The guardian in the will. A Roman father could name in his will the man who would be tutor to his children if he
// died before they came of age (tutor testamentarius), and the law preferred his choice to the nearest kinsman's
// claim (Gaius, Institutes 1.144-155). It was the most anxious line in a will: a bad guardian could strip an
// estate in ten years, and many did; Cicero's young clients, and the elder Pliny's nephew, were lucky in theirs.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { age, player, shortName } from './util';
import { currentHeir } from './family';

const ok = (s: GameState, p?: Person) => !!p && p.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 28 && age(s, p) <= 62;

export function tutorWillMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.tutorNamed || age(s, pc) < 50 || pc.exiled || s.gameOver || s.pending.length) return;
  const h = currentHeir(s);
  if (!h || age(s, h) >= 12 || !chance(s, 0.02)) return;
  const others = Object.values(s.people).filter((p) => ok(s, p) && p.familyId !== s.playerFamilyId && p.senator);
  const friend = [...others].sort((a, b) => b.opinion - a.opinion)[0];
  const honest = others.filter((p) => p.traits.includes('honest') && p.id !== friend?.id).sort((a, b) => b.opinion - a.opinion)[0];
  const kin = Object.values(s.people).filter((p) => ok(s, p) && p.familyId === s.playerFamilyId && p.id !== pc.id).sort((a, b) => age(s, b) - age(s, a))[0];
  if (!friend && !honest && !kin) return;
  s.flags.tutorNamed = 1;
  s.pending.push({ eventId: 'tutor_will', ctx: { heir: h.id, friend: friend?.id ?? '', honest: honest?.id ?? '', kin: kin?.id ?? '' } });
}

const who = (s: GameState, c: Record<string, unknown>, k: string) => { const p = s.people[String(c[k] ?? '')]; return ok(s, p) ? p : undefined; };
const name = (s: GameState, c: Record<string, unknown>, k: string) => { s.sflags.namedTutor = who(s, c, k)!.id; return `${shortName(who(s, c, k)!)} is named in your will as guardian`; };

const EV: Record<string, EventDef> = {
  tutor_will: {
    id: 'tutor_will', image: '🖋', title: () => 'A guardian for the boy',
    valid: (s, c) => !!s.people[String(c.heir)]?.alive,
    text: (s, c) => `Your lawyer has the will open on the table, and has stopped at the clause he always stops at with men of your age. ${shortName(s.people[String(c.heir)])} is ${age(s, s.people[String(c.heir)]) || 'not yet a year old'}. If you die before he takes the toga, someone will hold the estate for him, and the law will take the man you name here over any kinsman. "Choose," he says, "as if you were choosing the man who will rob him. Because if you choose badly, that is what he will be."`,
    options: [
      { label: 'Name your closest friend in the Senate.', labelFn: (s, c) => { const p = who(s, c, 'friend'); return p ? `Name ${shortName(p)}, your closest friend in the Senate.` : 'Name your closest friend in the Senate.'; },
        hint: () => 'He loves you; whether he is honest is another matter. His opinion +6',
        blocked: (s, c) => (!who(s, c, 'friend') ? 'No friend fit to be named' : null), hidden: (s, c) => !who(s, c, 'friend'),
        effect: (s, c) => { const p = who(s, c, 'friend')!; p.opinion = Math.min(100, p.opinion + 6); return fx.join(name(s, c, 'friend'), `${shortName(p)}'s opinion +6`); } },
      { label: 'Name the most honest man you know, friend or not.', labelFn: (s, c) => { const p = who(s, c, 'honest'); return p ? `Name ${shortName(p)}, whom no one has ever caught in a lie.` : 'Name the most honest man you know.'; },
        hint: () => 'An honest guardian keeps the estate whole; he is not your friend, and is surprised to be asked',
        blocked: (s, c) => (!who(s, c, 'honest') ? 'You know no man famous for honesty' : null), hidden: (s, c) => !who(s, c, 'honest'),
        effect: (s, c) => name(s, c, 'honest') },
      { label: 'Name the eldest man of your own house.', labelFn: (s, c) => { const p = who(s, c, 'kin'); return p ? `Name ${shortName(p)}, the eldest of your house.` : 'Name the eldest man of your own house.'; },
        hint: () => 'Blood keeps the estate in the family, whatever else it does',
        blocked: (s, c) => (!who(s, c, 'kin') ? 'No grown man of your house' : null), hidden: (s, c) => !who(s, c, 'kin'),
        effect: (s, c) => name(s, c, 'kin') },
      { label: 'Leave the clause blank: let the law decide.', hint: () => 'The praetor will find someone', effect: () => 'The lawyer sighs and moves on to the legacies.' },
    ],
  },
};
Object.assign(EVENTS, EV);
