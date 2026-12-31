// Her opinion of you, as a story. A Roman wife who loved her husband could go where he could not: to the wives
// of the jurors' patrons, to the Vestals, to her father's friends (Terentia worked for Cicero's recall while he
// sat in exile). A wife who did not could end the marriage with one sentence, "tuas res tibi habeto", and take
// her dowry home. Long years abroad wear at a marriage: Pompey came home from the East to divorce Mucia.
import { houseOfBirth } from './gensName';
import { innerOf } from './intima';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, addRelation, log, player, shortName, stat, fullName } from './util';
import { divorce, dowryBack } from './family';
import { wifeOf } from './wife';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const PLEA = 0.06;
const giftSum = (s: GameState) => Math.round(Math.max(3_000, s.player.money * 0.05) / 500) * 500;
const pleadOdds = (s: GameState) => Math.min(0.85, 0.3 + stat(player(s), 'oratory') * 0.04);
const dowryOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 9);

/** What a year without a word costs, and the share of a great love that a year takes back. */
export const COLD = { year: -6, warm: 50, fade: 0.12 } as const;
/** You did something with her or for her in the twelve months gone by: an evening, a present, her counsel, her salon, a kindness that she remembers. */
export function hadTimeFor(s: GameState, w: Person): boolean {
  const m = w.inner?.to === s.playerId ? w.inner : undefined, since = s.stats.monthsPlayed - 12, last = s.year === 1 ? -1 : s.year - 1;
  return [m?.talk, m?.gift, m?.counsel, s.flags.salonMonth].some((x) => x !== undefined && x >= since) || !!m?.said?.some((x) => x.v > 0 && x.y === last);
}
/** Each January: affection has to be kept up. Nobody in your own house was ever forgetting anything, so a husband who had
 *  not looked at his wife in ten years was loved without end (R873). */
function wifeYearly(s: GameState, w: Person): void {
  const now = s.year * 12 + s.month, wed = s.flags[`wed_${w.id}`];
  if (wed !== undefined && now - wed < 12) return;
  if (w.opinion > COLD.warm) addOpinion(w, -Math.round((w.opinion - COLD.warm) * COLD.fade), 'The years go by');
  // away from home it is the months abroad that wear (below); and she does not hate him for ever for a silence alone
  if (!s.player.inRome || s.player.soldier || w.opinion <= -40 || hadTimeFor(s, w)) return;
  const was = w.opinion, m = innerOf(s, w);
  addOpinion(w, COLD.year, 'You had no time for her');
  if (w.opinion <= -10 && was > -10 && (m.cold ?? 0) < 2) { m.cold = 2; log(s, `${shortName(w)} has had enough. She says it to her mother and not to you: if this goes on, she will take her dowry and go home (her opinion −${was - w.opinion}).`, 'family'); }
  else if (!m.cold) { m.cold = 1; log(s, `${shortName(w)} remarks that she has not had one evening of you all year (her opinion −${was - w.opinion}).`, 'family'); }
}

export function wifeArcMonthly(s: GameState): void {
  const w = wifeOf(s);
  if (!w || s.gameOver || player(s).exiled) return;
  if (s.month === 0) wifeYearly(s, w);
  // years abroad wear at a marriage
  if (!s.player.inRome && w.opinion > -40 && chance(s, 0.4)) addOpinion(w, -1, 'You were always away');
  if (s.pending.length) return;
  const t = s.player.trial;
  if (t && t.playerRole === 'defendant' && !t.wife && w.opinion >= 50 && chance(s, 0.5)) {
    t.wife = 1;
    s.pending.push({ eventId: 'wife_intercedes', ctx: { wid: w.id } });
    return;
  }
  if (w.opinion <= -20 && s.player.inRome && s.stats.monthsPlayed - (s.flags.wifeLeaveAt ?? -99) >= 24 && chance(s, 0.05)) {
    s.flags.wifeLeaveAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'wife_leaves', ctx: { wid: w.id, dowry: dowryBack(s) } });
  }
}

const her = (s: GameState, c: Record<string, unknown>) => s.people[String(c.wid)];
const valid = (s: GameState, c: Record<string, unknown>) => wifeOf(s)?.id === c.wid;
function goes(s: GameState, c: Record<string, unknown>, keepDowry: boolean): string {
  const w = her(s, c);
  // she ended it, so the bond with her father's house dissolves without a breach on your side
  s.player.bonds = (s.player.bonds ?? []).filter((b) => !(b.broken === undefined && b.why.startsWith('the marriage of') && b.why.includes(fullName(w))));
  divorce(s, s.playerId, keepDowry ? 'kept' : 'returned');
  return keepDowry ? `${shortName(w)} goes back to her father's house` : fx.join(`${shortName(w)} goes back to her father's house, and her dowry goes with her`, fx.money(s, -Number(c.dowry)));
}

const EV: Record<string, EventDef> = {
  wife_intercedes: {
    id: 'wife_intercedes', image: '🕯️', title: () => 'She Goes to Them', valid: (s, c) => valid(s, c) && !!s.player.trial,
    text: (s, c) => `${shortName(her(s, c))} has heard what the prosecution means to say. She tells you she will call on ${s.player.trial?.charge === 'civil' ? 'the judge\'s wife, and the wives of the friends who advise him' : 'the wives of the men whose freedmen sit on the jury'}, and on ${s.year >= 394 ? 'the widow who keeps the poor-list of the great basilica' : 'the senior Vestal'}, who was a girl with her mother. "They will not refuse me. Let me do what you cannot."`,
    options: [
      { label: 'Let her go to them.', hint: () => `+${PLEA * 100}% to your acquittal; her opinion +5`,
        effect: (s, c) => { const civil = s.player.trial!.charge === 'civil'; s.player.trial!.edge = (s.player.trial!.edge ?? 0) + PLEA; addOpinion(her(s, c), 5, 'You let her plead for you'); return fx.join(`She goes out each morning in a plain stola with one maid, and comes home late. On the third day ${civil ? 'one of the judge\'s advisers' : 'a juror\'s patron'} sends word that his wife has spoken to him`, `acquittal +${PLEA * 100}%`, 'her opinion +5'); } },
      { label: 'Forbid it. You fight your own battles.', hint: () => 'Dignitas +2; her opinion −8',
        effect: (s, c) => { addOpinion(her(s, c), -8, 'You would not let her help you'); return fx.join('"No wife of mine goes begging." She says nothing, and you hear her weeping later', fx.dignitas(s, 2), 'her opinion −8'); } },
    ],
  },
  wife_leaves: {
    id: 'wife_leaves', image: '📜', title: () => 'Tuas Res Tibi Habeto', valid,
    text: (s, c) => `A freedman of ${shortName(her(s, c))}'s father brings a tablet with the old formula on it: "Keep your things to yourself." Your wife is divorcing you. Her father wants her dowry back, ${Number(c.dowry).toLocaleString()} denarii, within the year, as the law says.`,
    options: [
      { label: 'Let her go, and pay back the dowry.', hint: (_s, c) => `Divorce; −${Number(c.dowry).toLocaleString()} denarii; her house −35`, effect: (s, c) => goes(s, c, false) },
      { label: 'Go to her and plead with her to stay.', hint: (s) => `A gift of ${giftSum(s).toLocaleString()} denarii; ${pct(pleadOdds(s))} she stays (her opinion +30); otherwise she goes all the same, with the dowry (her house −35)`,
        blocked: (s) => (s.player.money < giftSum(s) ? `You need ${giftSum(s).toLocaleString()} denarii for the gift` : null),
        effect: (s, c) => {
          const gift = fx.money(s, -giftSum(s));
          if (chance(s, pleadOdds(s))) { addOpinion(her(s, c), 30, 'You pleaded with her to stay'); return fx.join('You bring the necklace yourself, and stay to talk until the lamps are lit. She tears up the tablet', gift, 'her opinion +30'); }
          return fx.join('She hears you out, and keeps the necklace, and goes', gift, goes(s, c, false));
        } },
      { label: 'Fight her father over the dowry.', hint: (s) => `${pct(dowryOdds(s))} you keep the dowry (her house −50); otherwise you pay it and look petty (dignitas −4; her house −35)`,
        effect: (s, c) => {
          const w = her(s, c);
          const fam = houseOfBirth(s, w);
          if (chance(s, dowryOdds(s))) { if (fam) addRelation(s, fam.id, -15); return fx.join('Your accounts show the dowry spent on her household. The arbiter agrees', goes(s, c, true), fam ? 'her house −15' : ''); }
          return fx.join('The arbiter finds for her father, and the Forum enjoys the story', goes(s, c, false), fx.dignitas(s, -4));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
