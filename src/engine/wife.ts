// Your wife, as a person. A Roman wife was her father's daughter as much as her husband's partner: her house could
// quarrel with yours, her counsel could be sharper than your friends', and a rumour about her (the Bona Dea scandal)
// could cost you more than any vote. Caesar divorced his wife because Caesar's wife must be above suspicion.
import { isChristian } from './religionState';
import { houseOfBirth } from './gensName';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, addRelation, gentes, player, shortName, stat } from './util';
import { divorce, dowryBack } from './family';
import { rivals } from './rivalState';
import { freshName } from './acquaintances';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const wifeOf = (s: GameState): Person | undefined => { const id = player(s).spouseId; const w = id ? s.people[id] : undefined; return w?.alive && w.gender === 'f' ? w : undefined; };
const birthHouse = (s: GameState, w: Person) => houseOfBirth(s, w);
const counselOdds = (w: Person) => Math.min(0.9, 0.35 + stat(w, 'intrigue') * 0.05);
const mediateOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 8);
const suitOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
/** What her brother says was never paid back: a third of the dowry she brought, never more than there was. */
export const dowrySum = (s: GameState) => Math.max(100, Math.round(dowryBack(s) / 300) * 100);

/** Months between two of these: she has her own wishes and quarrels besides (engine/coniunx.ts). */
export function wifeMonthly(s: GameState): void {
  const w = wifeOf(s);
  if (!w || s.gameOver || s.pending.length || player(s).exiled || !s.player.inRome) return;
  if (s.stats.monthsPlayed - (s.flags.wifeEvAt ?? -99) < 42 || !chance(s, 0.035)) return;
  s.flags.wifeEvAt = s.stats.monthsPlayed;
  const kinds = ['wife_counsel'];
  if (birthHouse(s, w)) kinds.push('wife_quarrel');
  if (player(s).dignitas >= 60) kinds.push('wife_rumour');
  s.pending.push({ eventId: pick(s, kinds), ctx: { wid: w.id, lover: freshName(s) } });
}

const her = (s: GameState, c: Record<string, unknown>) => s.people[String(c.wid)];
const valid = (s: GameState, c: Record<string, unknown>) => wifeOf(s)?.id === c.wid;
const EV: Record<string, EventDef> = {
  wife_rumour: {
    id: 'wife_rumour', image: '🎭', title: () => 'A Rumour About Your Wife', valid,
    text: (s, c) => `The Forum has a story, and it is about ${shortName(her(s, c))}. A young man, ${String(c.lover)}, was seen leaving your house in a woman's dress on the night of the women's rites, when no man may enter. Perhaps it means nothing. Your enemies say it means everything, and ask how a man who cannot rule his own house means to rule Rome.`,
    options: [
      { label: 'Stand by her in public.', hint: () => 'Her opinion +20; her house +10. 35% the story will not die: dignitas −5',
        effect: (s, c) => { const w = her(s, c); addOpinion(w, 20, 'You stood by her against the rumour'); const h = birthHouse(s, w); if (h) addRelation(s, h.id, 10); return chance(s, 0.35) ? fx.join('You walk through the Forum with her on your arm. The jokes follow you anyway', fx.dignitas(s, -5)) : 'You walk through the Forum with her on your arm, and the story dies for want of air'; } },
      { label: 'Divorce her. Your wife must be above suspicion.', hint: (s) => `Dignitas +3; the marriage ends: her dowry goes back (−${dowryBack(s).toLocaleString()} denarii${s.player.money < dowryBack(s) ? ', and what you have not got of it is a debt' : ''}), her house is offended (−35), the alliance breaks, and if her house was bound to you by the marriage you break faith with its head (his opinion −25, his house −15, dignitas −4)`,
        effect: (s) => fx.join('"I do not say she did it," you tell the Senate. "I say my wife must be above suspicion."', divorce(s, s.playerId), fx.dignitas(s, 3)) },
      { label: 'Prosecute the young man for sacrilege.', hint: (s) => `Oratory check ${pct(suitOdds(s))}: dignitas +4 and her honour restored (her opinion +10); if you fail, the jury is bought and all Rome laughs (dignitas −6)`,
        effect: (s, c) => { if (chance(s, suitOdds(s))) { addOpinion(her(s, c), 10, 'You defended her honour in court'); return fx.join(`${String(c.lover)} is condemned and leaves Rome`, fx.dignitas(s, 4)); } return fx.join(`${String(c.lover)} is acquitted by a jury paid in cash and, it is said, in other ways`, fx.dignitas(s, -6)); } },
    ],
  },
  wife_counsel: {
    id: 'wife_counsel', image: '🕯', title: (s, c) => `${shortName(her(s, c))} Speaks Her Mind`, valid,
    text: (s, c) => { const r = rivals(s)[0]; return `Late at night, when the household is asleep, ${shortName(her(s, c))} tells you what she has heard from the other wives at the baths and ${isChristian(s) ? 'in church' : 'the temple'}: ${r ? `the ${gentes(s.families[r.famId].nomen)} are further along against you than you think, and she knows who is helping them` : 'two of the men you count as friends speak differently of you at their own tables'}. She is clever, and she has been right before, and wrong.`; },
    options: [
      { label: 'Act on what she tells you.', hint: (s, c) => `Her opinion +8. ${pct(counselOdds(her(s, c)))} she is right, from her intrigue: a rival's plan set back (−30) or influence +4; if wrong, influence −3 and dignitas −2 for the man you accused wrongly`,
        effect: (s, c) => {
          const w = her(s, c); addOpinion(w, 8, 'You trusted her counsel');
          if (!chance(s, counselOdds(w))) return fx.join('Her source was wrong, and the man you confronted tells everyone', fx.influence(s, -3), fx.dignitas(s, -2));
          const r = rivals(s)[0];
          if (r) { r.progress = Math.max(0, r.progress - 30); return `She was right. You reach the men helping the ${gentes(s.families[r.famId].nomen)} before they finish (their plan −30)`; }
          return fx.join('She was right, and you know your friends better now', fx.influence(s, 4));
        } },
      { label: 'Thank her, and say these are men\'s affairs.', hint: () => 'Her opinion −8',
        effect: (s, c) => { addOpinion(her(s, c), -8, 'You dismissed her counsel'); return 'She says nothing more, tonight or for a long time after'; } },
    ],
  },
  wife_quarrel: {
    id: 'wife_quarrel', image: '⚖', title: () => 'Her Family Against Yours', valid,
    text: (s, c) => { const w = her(s, c); const h = birthHouse(s, w)!; return `${shortName(w)}'s brother of the ${gentes(h.nomen)} says part of her dowry was never paid back after a land sale, and wants ${dowrySum(s).toLocaleString()} denarii. Your own people say he is lying. She is caught between the house she was born in and the house she married into, and watches which way you turn.`; },
    options: [
      { label: 'Pay her brother.', hint: (s) => `−${dowrySum(s).toLocaleString()} denarii; her opinion +15; her house +10`,
        blocked: (s) => (s.player.money < dowrySum(s) ? 'You cannot pay.' : null),
        effect: (s, c) => { const w = her(s, c); addOpinion(w, 15, 'You paid her family what they asked'); addRelation(s, birthHouse(s, w)!.id, 10); return fx.join('The brother takes the money and embraces you', fx.money(s, -dowrySum(s))); } },
      { label: 'Sit down with both families and find terms.', hint: (s) => `Stewardship check ${pct(mediateOdds(s))}: half the sum, and everyone content (her opinion +10, her house +5); if you fail, the brother leaves angrier (her house −10)`,
        effect: (s, c) => { const w = her(s, c); const h = birthHouse(s, w)!; if (chance(s, mediateOdds(s))) { addOpinion(w, 10, 'You made peace with her family'); addRelation(s, h.id, 5); return fx.join('The accounts are read out, a figure agreed, and wine is poured', fx.money(s, -Math.round(dowrySum(s) / 2))); } addRelation(s, h.id, -10); return `The brother calls your steward a thief and walks out (the ${gentes(h.nomen)} −10)`; } },
      { label: 'Refuse. Your house owes them nothing.', hint: () => 'Her opinion −20; her house −15',
        effect: (s, c) => { const w = her(s, c); addOpinion(w, -20, 'You refused her family'); addRelation(s, birthHouse(s, w)!.id, -15); return 'You send the brother away. Your wife takes her meals in her own rooms for a month'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
