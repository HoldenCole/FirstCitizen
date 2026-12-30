// The October Horse. On the Ides of October a chariot race was run on the Field of Mars, and the right-hand horse of
// the winning team was speared and sacrificed to Mars. Its tail was rushed to the Regia so that the blood dripped on
// the hearth; its head was fought for by two neighbourhoods, the men of the Sacred Way and the men of the Subura. If
// the Sacred Way won, the head was nailed to the wall of the Regia; if the Subura, to the Mamilian Tower (Festus 190L).
// The Vestals kept the blood for the Parilia in April (Ovid, Fasti 4.733).
// A scene every few years (the calendar ahead counts on GAP), opening one of several ways; a line in the log between.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import { isWard } from './childState';
import { churchAge, gravestWar, isChristian, queueRite, riteLine, riteLog, riteOpening, type Opening } from './religionState';
import * as fx from './effects';
import { festGap, festOff } from './sceneRules';

export const WINE = 500;
export const WIN = 0.5;
/** Years between scenes of the October Horse (engine/calendar.ts foretells it on the same count). */
export const GAP = 10; // a scene every tenth year; the keep_october action of engine/festa.ts when you choose (R531)

const pontifex = (s: GameState) => player(s).currentOffice === 'pontifex_maximus' || !!s.magistrates.pontifex_maximus?.includes(s.playerId);
const ASK = [
  'The men of the Sacred Way, where the great houses are, want it nailed to the Regia. The men of the Subura, where the tenements are, want it on the Mamilian Tower. Both sides are drinking already, and both have come to ask a man of your standing for wine.',
  'By noon both neighbourhoods are drinking: the Sacred Way, the doorkeepers and cooks of the great houses, who mean to nail the head to the Regia; and the Subura, the tenement men, who want it on the Mamilian Tower. Each side has sent a man to your door to ask for wine.',
];
const OPENINGS: Opening[] = [
  { text: () => 'On the Ides the chariots race on the Field of Mars, and the right-hand horse of the winning team is speared at the altar of Mars. Its tail is run to the Regia so the blood can drip on the sacred hearth; its head belongs to whichever neighbourhood can take it.' },
  { text: () => 'The October Horse. The winning team\'s right-hand horse dies under the spear at the altar of Mars, and a runner races the dripping tail across the city to the Regia. The Vestals will keep its blood with the ashes of the unborn calves of April\'s sacrifice, to be thrown on the bonfires of the Parilia, which the shepherds leap. The head belongs to the street.' },
  // the tail comes to your own hearth
  { ok: pontifex, stake: true,
    text: () => 'As Pontifex Maximus you live beside the Regia, and the October Horse\'s tail comes to your hearth: a runner brings it dripping from the Field of Mars, and the blood falls on the sacred fire as it has since the kings. Your household watches from the roof. Below, the Sacred Way is filling with men who mean to nail the head to your wall.' },
  // a young man's first
  { ok: (s) => age(s, player(s)) <= 24,
    text: () => 'This year, for the first time, you watch the October Horse from the crowd and not from a slave\'s shoulders: the race on the Field of Mars, the spear, the horse going down, and the runner with the tail tearing off toward the Regia. Then the two neighbourhoods go for the head, and the young men of your own street go with them.' },
  // under the emperors
  { ok: (s) => imperialNames(s) && s.year >= -27 && !churchAge(s),
    text: () => 'Under the emperors the October Horse is an old priests\' rite, run on the Field of Mars among the new marble porticoes, and half the young men watching could not tell you what it is for. The fight for the head is as fierce as it ever was: the old quarrel of the Sacred Way and the Subura has outlived the Republic.' },
  // the Church's age
  { ok: churchAge,
    text: () => 'The October Horse is still run on the Field of Mars, though the bishops call it the devil\'s horse race and the Christian officials look the other way. The race is shorter than it was and the crowd smaller, but the horse still dies at the old altar of Mars, and the tail still goes dripping to the Regia.' },
  // a year of war
  { ok: (s) => !!gravestWar(s), ctx: (s) => ({ where: gravestWar(s)?.where ?? '' }),
    text: (_s, c) => `The October Horse is Mars's own, and this year Mars has work in ${c.where || 'the provinces'}: the horse dies at his altar for the legions there, the old men say, at the end of the campaigning season. The race is run, the spear goes in, and the fight for the head is the city's own war, fought with fists and cudgels instead of swords.` },
];

export function octoberHorseMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 9 || s.year >= 390 || s.gameOver || pc.exiled || !s.player.inRome || isWard(s) || age(s, pc) < 18) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // the emperor does not stand the Subura its wine
  if (s.flags.octoberKept === s.year) return; // kept by choice this month (keepOctober)
  if (!isChristian(s) && !festOff(s) && s.year - (s.flags.octoberAt ?? -9999) >= festGap(s, GAP) && !s.pending.length) {
    s.flags.octoberAt = s.year;
    queueRite(s, 'october', 'october_horse', OPENINGS);
    return;
  }
  // the other years, one line: who took the head
  const sw = chance(s, WIN);
  const won = sw ? 'the Sacred Way takes the head, and nails it to the Regia' : 'the Subura takes the head, and carries it off to the Mamilian Tower';
  riteLog(s, 'october', riteLine(s, 'october', [
    `The October Horse: the race on the Field of Mars, the spear, and ${won}.`,
    `The October Horse: you watch the fight for the head from a safe doorway; ${won}.`,
    `The October Horse: a bloody afternoon on the Sacred Way, and ${won}.`,
    churchAge(s) ? `The October Horse: a smaller crowd than it used to be, and ${won}.` : null,
  ]));
}

const EV: Record<string, EventDef> = {
  october_horse: {
    id: 'october_horse', image: '🐎', title: () => 'The October Horse',
    text: (s, c) => `${riteOpening(s, OPENINGS, c)}\n\n${ASK[Number(c.v ?? 0) % ASK.length]}`,
    options: [
      { label: 'Stand the Subura its wine.', hint: () => `−${WINE}; ${Math.round(WIN * 100)}% they carry off the head: popularity +4, the Populares' regard +3; if not, popularity +1 for trying`,
        blocked: (s) => (s.player.money < WINE ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, WIN)) return fx.join('The Subura comes down the Sacred Way like a flood, and the head goes up on the Mamilian Tower with your name shouted under it.', fx.money(s, -WINE), fx.popularity(s, 4), fx.standing(s, 'populares', 3));
          return fx.join('The Sacred Way holds the street. The Subura limps home, and drinks your health anyway.', fx.money(s, -WINE), fx.popularity(s, 1));
        } },
      { label: 'Stand the Sacred Way its wine.', hint: () => `−${WINE}; ${Math.round(WIN * 100)}% the head goes up on the Regia: dignitas +2, the Optimates' regard +3; if not, dignitas −1`,
        blocked: (s) => (s.player.money < WINE ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, WIN)) return fx.join('The doorkeepers and cooks of the great houses fight like legionaries, and the head is nailed to the Regia. The pontiff thanks you himself.', fx.money(s, -WINE), fx.dignitas(s, 2), fx.standing(s, 'optimates', 3));
          return fx.join('The Subura takes the head. Your neighbours on the Sacred Way think you might have paid for better wine.', fx.money(s, -WINE), fx.dignitas(s, -1));
        } },
      { label: 'Watch from the steps, and keep your purse shut.', hint: () => 'Nothing changes',
        effect: () => 'You watch three hundred men fight over a horse\'s head in the mud. A Greek beside you asks what it means, and you find you do not know.' },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The October Horse kept by choice (engine/festa.ts, R531). */
export function keepOctober(s: GameState): void {
  s.flags.octoberAt = s.year;
  s.flags.octoberKept = s.year;
  queueRite(s, 'october', 'october_horse', OPENINGS);
}
