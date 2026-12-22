// Her opinion of you, as a story. A Roman wife who loved her husband could go where he could not: to the wives
// of the jurors' patrons, to the Vestals, to her father's friends (Terentia worked for Cicero's recall while he
// sat in exile). A wife who did not could end the marriage with one sentence, "tuas res tibi habeto", and take
// her dowry home. Long years abroad wear at a marriage: Pompey came home from the East to divorce Mucia.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, addRelation, player, shortName, stat } from './util';
import { divorce, dowryBack } from './family';
import { wifeOf } from './wife';
import { femaleName } from '../data/names';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const PLEA = 0.06;
const giftSum = (s: GameState) => Math.round(Math.max(3_000, s.player.money * 0.05) / 500) * 500;
const pleadOdds = (s: GameState) => Math.min(0.85, 0.3 + stat(player(s), 'oratory') * 0.04);
const dowryOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 9);

export function wifeArcMonthly(s: GameState): void {
  const w = wifeOf(s);
  if (!w || s.gameOver || player(s).exiled) return;
  // years abroad wear at a marriage
  if (!s.player.inRome && w.opinion > -40 && chance(s, 0.4)) addOpinion(w, -1, 'You are always away');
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
  const fam = Object.values(s.families).find((f) => !f.isPlayer && femaleName(f.nomen) === w.nomen);
  if (fam?.headId) s.player.bonds = (s.player.bonds ?? []).filter((b) => !(b.pid === fam.headId && b.broken === undefined && b.why.startsWith('the marriage of')));
  divorce(s, s.playerId, keepDowry ? 'kept' : 'returned');
  return keepDowry ? `${shortName(w)} goes back to her father's house` : fx.join(`${shortName(w)} goes back to her father's house, and her dowry goes with her`, fx.money(s, -Number(c.dowry)));
}

const EV: Record<string, EventDef> = {
  wife_intercedes: {
    id: 'wife_intercedes', image: '🕯️', title: () => 'She Goes to Them', valid: (s, c) => valid(s, c) && !!s.player.trial,
    text: (s, c) => `${shortName(her(s, c))} has heard what the prosecution means to say. She tells you she will call on ${s.player.trial?.charge === 'civil' ? 'the judge\'s wife, and the wives of the friends who advise him' : 'the wives of the men whose freedmen sit on the jury'}, and on the senior Vestal, who was a girl with her mother. "They will not refuse me. Let me do what you cannot."`,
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
      { label: 'Let her go, and pay back the dowry.', hint: (_s, c) => `Divorce; −${Number(c.dowry).toLocaleString()} denarii`, effect: (s, c) => goes(s, c, false) },
      { label: 'Go to her and plead with her to stay.', hint: (s) => `A gift of ${giftSum(s).toLocaleString()} denarii; ${pct(pleadOdds(s))} she stays (her opinion +30); otherwise she goes all the same, with the dowry`,
        blocked: (s) => (s.player.money < giftSum(s) ? `You need ${giftSum(s).toLocaleString()} denarii for the gift` : null),
        effect: (s, c) => {
          const gift = fx.money(s, -giftSum(s));
          if (chance(s, pleadOdds(s))) { addOpinion(her(s, c), 30, 'You pleaded with her to stay'); return fx.join('You bring the necklace yourself, and stay to talk until the lamps are lit. She tears up the tablet', gift, 'her opinion +30'); }
          return fx.join('She hears you out, and keeps the necklace, and goes', gift, goes(s, c, false));
        } },
      { label: 'Fight her father over the dowry.', hint: (s) => `${pct(dowryOdds(s))} you keep the dowry (her house −15); otherwise you pay it and look petty (dignitas −4)`,
        effect: (s, c) => {
          const w = her(s, c);
          const fam = Object.values(s.families).find((f) => !f.isPlayer && femaleName(f.nomen) === w.nomen);
          if (chance(s, dowryOdds(s))) { if (fam) addRelation(s, fam.id, -15); return fx.join('Your accounts show the dowry spent on her household. The arbiter agrees', goes(s, c, true), fam ? 'her house −15' : ''); }
          return fx.join('The arbiter finds for her father, and the Forum enjoys the story', goes(s, c, false), fx.dignitas(s, -4));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
