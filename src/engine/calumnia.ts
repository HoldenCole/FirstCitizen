// Calumnia. A prosecutor swore before the trial that he accused in good faith; if the accused was acquitted and the
// jury thought the charge malicious, the accuser could be condemned for calumnia under the lex Remmia, and was said to
// be branded on the forehead with a K (Cicero, pro Roscio Amerino 55–57). At the least he was disgraced (infamis).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, shortName } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const oathChance = (s: GameState) => fx.checkChance(s, 'oratory', 8);
export const buyOff = (s: GameState) => Math.round(Math.max(5000, s.player.money * 0.08) / 500) * 500;

const EV: Record<string, EventDef> = {
  calumnia: {
    id: 'calumnia', image: '🔥', title: () => 'A Charge of Calumny',
    valid: (s, c) => !!s.people[String(c.oid)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.oid)])}, acquitted, is not content to have won. He has gone back to the praetor and charged you with calumnia: that you knew your charge was false and brought it out of malice. ${s.year > -90 ? 'Under the law of Remmius' : 'By the custom of the courts'} a man found guilty of it is disgraced, and the old men say that once such men were branded on the forehead with a K.\n\nThe evidence you brought against him was thin, and everyone knows it.`,
    options: [
      { label: 'Defend the oath you swore: you accused in good faith.', hint: (s) => `Oratory check ${pct(oathChance(s))}: cleared (dignitas +2); if not, you are found a calumniator: dignitas −15, popularity −4`,
        effect: (s) => (chance(s, oathChance(s))
          ? fx.join('You show the jury what you knew and when you knew it. They find that you were wrong, but honest.', fx.dignitas(s, 2))
          : fx.join('The jury finds the charge malicious. Nobody brands you, but men stop greeting you in the Forum.', fx.dignitas(s, -15), fx.popularity(s, -4))) },
      { label: 'Pay him to drop it.', hint: (s) => `−${buyOff(s).toLocaleString()} denarii; the matter ends`, blocked: (s) => (s.player.money < buyOff(s) ? 'Not enough money' : null),
        effect: (s) => fx.join('The money goes to him through two freedmen and a banker. The charge is withdrawn without a word.', fx.money(s, -buyOff(s))) },
      { label: 'Apologise to him publicly.', hint: () => 'Dignitas −6; his opinion +20: the quarrel may end here',
        effect: (s, c) => { const o = s.people[String(c.oid)]; addOpinion(o, 20, 'you apologised for prosecuting him'); return fx.join('You say in the Forum that you were misled and that he is an honest man. It costs you more than money would have.', fx.dignitas(s, -6), `${shortName(o)}'s opinion +20`); } },
    ],
  },
};
Object.assign(EVENTS, EV);
