// Made to defend your enemy. Cicero spent years attacking Vatinius and Gabinius, Caesar's and Pompey's men; then, once
// he had come to terms with the dynasts, he had to defend both of them in court, at Pompey's and Caesar's request,
// and Rome laughed. A debt to a great man is paid in the coin he chooses. When the man you owe calls it in, he may
// ask you to stand up for the very man you once tried to ruin.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { bonds, breach, BREACH, dissolve } from './bonds';
import { exileNpc } from './courts';
import { chance } from './rng';
import { addOpinion, age, player, shortName } from './util';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const breachText = () => `his opinion −${Math.abs(BREACH.opinion)}, his house −${Math.abs(BREACH.house)}, dignitas −${Math.abs(BREACH.dignitas)}, your other bound friends −${Math.abs(BREACH.others)}`;
export const pleadChance = (s: GameState) => fx.checkChance(s, 'oratory', 12);
export const NOTICE = 0.4;

/** A great man you owe (a gratia bond), and a man you have wronged who is not of his house. */
function pair(s: GameState): [Person, Person] | undefined {
  const creditor = bonds(s).filter((b) => b.kind === 'gratia' && b.broken === undefined).map((b) => s.people[b.pid]).find((p) => p?.alive && !p.exiled && p.senator && p.dignitas >= 150);
  if (!creditor) return undefined;
  const enemy = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.familyId !== creditor.familyId && p.opinion <= -30 && !neededByHistory(s, p))
    .sort((a, b) => a.opinion - b.opinion)[0];
  return enemy ? [creditor, enemy] : undefined;
}

export function defendEnemyMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || !pc.senator || age(s, pc) < 30) return;
  if (s.stats.monthsPlayed - (s.flags.defendEnemyAt ?? -999) < 96 || !chance(s, 0.01)) return;
  const pr = pair(s);
  if (!pr) return;
  s.flags.defendEnemyAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'defend_enemy', ctx: { cid: pr[0].id, eid: pr[1].id } });
}

const EV: Record<string, EventDef> = {
  defend_enemy: {
    id: 'defend_enemy', image: '⚖', title: (s, c) => `Defend ${shortName(s.people[String(c.eid)])}?`,
    text: (s, c) => { const cr = s.people[String(c.cid)]; const e = s.people[String(c.eid)]; return `${shortName(e)} is on trial for extortion, and everyone in Rome knows what you think of him: you have said it in the Senate often enough. This morning ${shortName(cr)}, to whom you owe more than you can easily repay, sent a note. ${shortName(e)} is his friend now. He would take it as a great kindness if you would defend him. He does not say what he would take a refusal as.`; },
    valid: (s, c) => !!s.people[String(c.cid)]?.alive && !!s.people[String(c.eid)]?.alive && !s.people[String(c.eid)].exiled,
    options: [
      { label: 'Defend him, and defend him well.', hint: (s) => `Oratory check ${pct(pleadChance(s))}: acquitted; your debt to the great man is paid (the bond is discharged) and the accused's opinion +30, the great man's opinion +10. Lose: the accused's opinion +5. Win or lose, dignitas −3 (Rome laughs at the turn)`,
        effect: (s, c) => {
          const cr = s.people[String(c.cid)]; const e = s.people[String(c.eid)];
          if (fx.roll(s, pleadChance(s))) { dissolve(s, cr.id, 'gratia'); addOpinion(e, 30, 'you saved him'); addOpinion(cr, 10, 'you did as he asked'); return fx.join(`You praise ${shortName(e)} as a man of old Roman virtue, in the same voice in which you once called him a disgrace. The jury acquits. ${shortName(cr)} considers your debt paid. (${shortName(e)}'s opinion +30, ${shortName(cr)}'s +10)`, fx.dignitas(s, -3)); }
          addOpinion(e, 5, 'you tried'); return fx.join(`You do your best, and it is not enough. The jury convicts. You owe the great man still. (${shortName(e)}'s opinion +5)`, fx.dignitas(s, -3));
        } },
      { label: 'Take the case, and lose it on purpose.', hint: () => `The accused is convicted and exiled; dignitas −3 (Rome laughs at the turn, and at the speech); ${pct(NOTICE)} the great man sees what you did, and your bond to him breaks in bad faith (${breachText()})`,
        effect: (s, c) => {
          const cr = s.people[String(c.cid)]; const e = s.people[String(c.eid)];
          exileNpc(s, e);
          if (chance(s, NOTICE)) return fx.join(`Your speech is long, dull, and full of admissions. ${shortName(e)} goes into exile.`, fx.dignitas(s, -3), breach(s, cr.id, 'you threw the case he asked you to win'));
          return fx.join(`Your speech is long, dull, and full of admissions. ${shortName(e)} goes into exile, and ${shortName(cr)} writes to thank you for trying.`, fx.dignitas(s, -3));
        } },
      { label: 'Refuse.', hint: () => `Your bond to the great man breaks in bad faith (${breachText()}); dignitas +3 (a man of his word, at least about his enemies)`,
        effect: (s, c) => { const cr = s.people[String(c.cid)]; return fx.join(`You write to ${shortName(cr)} that there are things you cannot do, even for him.`, breach(s, cr.id, 'you refused the case he asked of you'), fx.dignitas(s, 3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
