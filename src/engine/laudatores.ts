// The praisers. A Roman defendant brought men to speak for his character: laudatores, ten at least if he could,
// for fewer than ten was thought almost an admission (Cicero, In Verrem 2.5.57). Whole towns sent delegations in
// mourning to plead for their patron; Cicero's Pro Balbo, Pro Plancio and Pro Cluentio all name them. Pompey sent a
// written laudatio for Munatius Plancus in 52 BC, against his own law forbidding it, and the jury noticed.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { trialChance } from './courts';
import { PROVINCES } from '../data/world';
import * as fx from './effects';
import { shortName } from './util';
import { arcAwaits } from './arcs';
import { reigningPrinceps } from './court';
import { forBench } from './bench';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const HIRE = 2500;
const edge = (s: GameState, d: number) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%, now ${pct(trialChance(s, 'self'))}`; };
const enough = (s: GameState) => s.player.clients >= 30;
/** The chief of your praisers: he will want the same from you one day (engine/laudReturn.ts). */
const owe = (s: GameState): string => {
  const f = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.player.trial?.prosecutorId && p.opinion >= 20 && !arcAwaits(s, p.hist) && p.id !== reigningPrinceps(s)?.id).sort((a, b) => b.opinion - a.opinion)[0];
  if (!f) return '';
  s.sflags.laudBy = f.id; s.flags.laudAt = s.year;
  return `${shortName(f)} leads them`;
};
const city = (s: GameState) => PROVINCES[s.sflags.patronOf ?? '']?.name;

const EV: Record<string, EventDef> = {
  trial_laudatores: {
    id: 'trial_laudatores', image: '🗣', title: () => 'Men to Speak for You',
    valid: (s) => s.player.trial?.playerRole === 'defendant',
    text: (s) => `Your advocate counts on his fingers. "Ten," he says. "You need ten men of standing to stand up and say you are honest, or the jury will wonder why you could not find them. Fewer than ten is almost a confession." You have ${s.player.clients} clients on your books${city(s) ? `, and the tablet of ${city(s)} hangs in your atrium` : ''}. He waits to hear whom you can bring.`,
    options: [
      { label: 'Call on the friends and clients of the house.', hint: () => 'With 30 clients or more you find ten of standing easily: your chance at trial +6%, and the man who leads them will one day ask the same of you; fewer, and the thin bench is noticed: −4%',
        effect: (s) => enough(s)
          ? fx.join(owe(s), 'On the day, eleven grave men in clean togas rise one after another to say they have known you all their lives. The jury nods along.', edge(s, 0.06))
          : fx.join('You find seven. Your advocate does what he can with seven. The prosecutor counts them aloud, slowly, for the jury.', edge(s, -0.04)) },
      { label: 'Send to your client city for a delegation in mourning.', hint: () => 'A whole town in black on your behalf: chance at trial +10%, dignitas +2',
        blocked: (s) => (!city(s) ? 'No city has taken you as its patron.' : null), hidden: (s) => !city(s),
        effect: (s) => fx.join(`The envoys of ${city(s)} arrive with their hair unkempt and their clothes torn, and stand behind your bench through the whole trial. Their spokesman weeps when he speaks of you.`, edge(s, 0.1), fx.dignitas(s, 2)) },
      { label: `Hire praisers: there are always respectable men short of money (${HIRE}).`, hint: () => `−${HIRE}; chance at trial +4%; if the prosecution learns of it (30%), −8% instead`,
        blocked: (s) => (s.player.money < HIRE ? `You need ${HIRE.toLocaleString('en-US')} denarii.` : null),
        effect: (s) => {
          if (fx.roll(s, 0.3)) return fx.join('One of your praisers, cross-examined, cannot say where your house is. The prosecutor does not need to say anything more.', fx.money(s, -HIRE), edge(s, -0.08));
          return fx.join('Ten men of decent family and doubtful income swear to your virtue with every sign of conviction.', fx.money(s, -HIRE), edge(s, 0.04));
        } },
    ],
  },
};
forBench(EV); // a civil suit has a judge, not a jury
Object.assign(EVENTS, EV);
