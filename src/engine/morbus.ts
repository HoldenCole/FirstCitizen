// The falling sickness. Caesar had fits late in life, at Corduba and at Thapsus, and once (men said) could not rise to
// greet the Senate. The Romans called it morbus comitialis, the assembly sickness, because a man falling in a fit at
// the comitia was an omen that dissolved the meeting; the Greeks called it the sacred disease. Augustus's physician
// Antonius Musa cured him with cold baths in 23 BC (and killed Marcellus with the same cure). A man in public life
// could treat it, hide it, or make it a sign of the gods. Whichever he chose, it came back.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, log, player } from './util';
import { pietas } from './religion';
import * as fx from './effects';

type Care = 'physician' | 'hide' | 'gods';
export const FIT = 0.015;
export const FIT_TREATED = 0.008;
export const PHYSICIAN = 2_000;
export const HIDE_FOUND = 0.4;
export const CANVASS_LOSS = 4;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const care = (s: GameState): Care | undefined => s.sflags.morbusCare as Care | undefined;
export const fitChance = (s: GameState) => (care(s) === 'physician' ? FIT_TREATED : FIT);
export const holdChance = (s: GameState) => fx.checkChance(s, 'martial', 11);

export function morbusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  // the physician's yearly fee, in January
  if (care(s) === 'physician' && s.month === 0 && s.flags.morbusFeeYear !== s.year && s.player.money < PHYSICIAN) { delete s.sflags.morbusCare; log(s, 'You can no longer pay your physician. He goes to a richer patient, with your thanks.', 'bad'); }
  if (care(s) === 'physician' && s.month === 0 && s.flags.morbusFeeYear !== s.year) { s.flags.morbusFeeYear = s.year; s.player.money -= PHYSICIAN; log(s, `Your physician's yearly fee: −${PHYSICIAN.toLocaleString()} denarii.`, 'info'); }
  if (s.pending.length) return;
  const a = age(s, pc);
  if (!s.flags.morbus) {
    if (a >= 30 && a <= 60 && pc.senator && chance(s, 0.0003)) { s.flags.morbus = 1; s.pending.push({ eventId: 'morbus_onset', ctx: {} }); }
    return;
  }
  if (s.stats.monthsPlayed - (s.flags.morbusAt ?? 0) < 6 || !chance(s, fitChance(s))) return;
  s.flags.morbusAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: s.player.candidacy ? 'morbus_campus' : 'morbus_fit', ctx: {} });
}

const careHint: Record<Care, string> = {
  physician: `${PHYSICIAN.toLocaleString()} denarii a year to a Greek physician; fits come about half as often`,
  hide: `slaves close round you when it comes; nobody knows, unless they see (${pct(HIDE_FOUND)} each fit)`,
  gods: 'pietas +3, popularity +2; the Optimates sneer at a man who makes a god of his sickness',
};

const EV: Record<string, EventDef> = {
  morbus_onset: {
    id: 'morbus_onset', image: '🌀', title: () => 'The Falling Sickness',
    text: (s) => `It happens ${s.player.inRome ? 'in the Forum' : s.player.command ? 'on the tribunal' : s.player.soldier ? 'on the parade ground' : 'in the market square'}, at midday. The ground tilts; you hear a roaring; then you are on your back on the paving with somebody's cloak under your head, your mouth full of blood where you bit your tongue, and a ring of faces above you. Your physician says the word Romans do not like to say: the sickness of the assembly. It will come again. What matters now is what Rome is told.`,
    options: [
      { label: 'Put yourself in the hands of a Greek physician.', hint: () => `Cold baths and a strict diet: ${careHint.physician}; stress +3`,
        effect: (s) => { s.sflags.morbusCare = 'physician'; return fx.join('He prescribes cold baths, lettuce, and no wine. You obey him, grumbling.', fx.money(s, -Math.min(PHYSICIAN, Math.max(0, s.player.money))), fx.stress(s, 3)); } },
      { label: 'Hide it: let no one outside the house know.', hint: () => careHint.hide, effect: (s) => { s.sflags.morbusCare = 'hide'; return 'You pay the men who saw it, and choose four strong slaves to walk close behind you from now on.'; } },
      { label: 'Call it what the Greeks call it: the sacred disease.', hint: () => careHint.gods,
        effect: (s) => { s.sflags.morbusCare = 'gods'; return fx.join('Hercules had it, you remind people, and Alexander. A god takes hold of you, and lets go.', pietas(s, 3), fx.popularity(s, 2), fx.standing(s, 'optimates', -3)); } },
    ],
  },
  morbus_fit: {
    id: 'morbus_fit', image: '🌀', title: () => 'It Comes Again',
    text: (s) => `You feel it coming: the smell of something burning that is not there, the edges of the room drawing in. ${care(s) === 'hide' ? 'Your slaves are watching you, as they have been told to.' : care(s) === 'gods' ? 'Men nearby look at you with something like awe.' : 'You hear your physician\'s voice in your head: sit, breathe, wait.'}`,
    options: [
      { label: 'Fight it off.', hint: (s) => `Martial check ${pct(holdChance(s))}: it passes (stress +3); otherwise you fall where you stand (health −5, dignitas −4${care(s) === 'hide' ? `, and ${pct(HIDE_FOUND)} your secret is out: dignitas −6 more, and a physician at ${PHYSICIAN.toLocaleString()} denarii a year` : care(s) === 'gods' ? ', popularity +1: "the god has him"' : ''})`,
        effect: (s) => {
          if (fx.roll(s, holdChance(s))) return fx.join('You grip the back of a chair until your knuckles whiten. It passes. Nobody noticed, or nobody says.', fx.stress(s, 3));
          return fall(s);
        } },
      { label: 'Dismiss your physician: his cure does nothing.', hidden: (s) => care(s) !== 'physician', blocked: (s) => (care(s) === 'physician' ? null : 'No physician'), hint: () => `No more fee (${PHYSICIAN.toLocaleString()} denarii a year); fits come twice as often; health −3 now`, effect: (s) => { s.sflags.morbusCare = 'gods'; return fx.join('You send him back to his Greeks. The fit takes you that evening, as if to prove him right.', fx.health(s, -3)); } },
      { label: 'Get out before it takes you.', hint: () => 'Stress +4; health −3; you leave whatever you were doing', effect: (s) => fx.join('You make an excuse and are in your litter before your legs go. It takes you behind the curtains.', fx.stress(s, 4), fx.health(s, -3)) },
    ],
  },
  morbus_campus: {
    id: 'morbus_campus', image: '🌀', title: () => 'On the Campus',
    text: () => 'You are canvassing on the Campus Martius, shaking hands along the voting pens, when you smell burning that is not there. If you fall here, before the centuries, it is not only a fit: it is an omen against you, and every voter will have seen it.',
    options: [
      { label: 'Keep shaking hands, and fight it.', hint: (s) => `Martial check ${pct(holdChance(s))}: it passes (stress +4); otherwise you fall before the voters (−${CANVASS_LOSS * 2} in the election; health −5, dignitas −4${care(s) === 'hide' ? `, and ${pct(HIDE_FOUND)} your secret is out: dignitas −6 more, and a physician at ${PHYSICIAN.toLocaleString()} denarii a year` : care(s) === 'gods' ? ', popularity +1' : ''})`,
        effect: (s) => {
          if (fx.roll(s, holdChance(s))) return fx.join('You finish the line of hands with a smile fixed on your face.', fx.stress(s, 4));
          votes(s, -CANVASS_LOSS * 2);
          return fx.join(`The voters see a candidate fall, and an omen. (−${CANVASS_LOSS * 2} in the election)`, fall(s));
        } },
      { label: 'Leave the Campus at once.', hint: () => `−${CANVASS_LOSS} in the election (a day's canvass lost); stress +3`, effect: (s) => { votes(s, -CANVASS_LOSS); return fx.join(`You plead a summons and are gone. Your rivals have the Campus to themselves for the afternoon. (−${CANVASS_LOSS} in the election)`, fx.stress(s, 3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

function votes(s: GameState, d: number): void {
  const c = s.player.candidacy; if (!c) return;
  s.flags.morbusVotes = (s.flags.morbusVotesYear === c.year ? s.flags.morbusVotes ?? 0 : 0) + d;
  s.flags.morbusVotesYear = c.year;
}
function fall(s: GameState): string {
  const out = [fx.health(s, -5), fx.dignitas(s, -4)];
  if (care(s) === 'hide' && chance(s, HIDE_FOUND)) { s.sflags.morbusCare = 'physician'; out.push('This time it is in front of strangers. The secret you paid for is all over Rome by night, and a man who hid it looks worse than a man who had it.', fx.dignitas(s, -6), `You send for a physician at last (${PHYSICIAN.toLocaleString()} denarii a year from now on).`); }
  else if (care(s) === 'gods') out.push('"The god has him," someone says, almost reverently.', fx.popularity(s, 1));
  return fx.join('You wake on the floor with your head in a slave\'s lap.', ...out);
}

