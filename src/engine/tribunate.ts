// The military tribune's year when there is no battle: the levy, the night watch, the road, a quarrel in
// the camp. Serve with the Legions brings one of these now and then (never the same twice running), and an
// ambush only where there is a war to be ambushed in.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { absMonth } from './courts';
import { chance, pick } from './rng';
import * as fx from './effects';

import { tellIndex } from './told';
import { AMBUSH } from '../data/toldTexts';
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** The levy, told a new way each time; in each a rich man's son would rather stay at home. */
const LEVY = [
  'On the Capitol the tribunes sit by tribes to choose the year\'s recruits. A rich man\'s steward takes you aside: his master\'s son is "sickly", and would be so grateful to be passed over. Behind him a line of farmers\' sons waits in the sun.',
  'Four boys are called up at a time, much of a size, and the tribunes take turns to have first pick. The fourth in this lot has soft hands and an uncle, and the uncle has found you before the lot was called. "His chest," the uncle says. The boy coughs, a little late.',
  'It has rained on the Capitol since the second hour and the clerk\'s tablets are running. A boy in a very good cloak is standing out of the wet, beside your chair, where nobody else has thought of standing. He has a letter from his father. The father hopes that you will remember him, and there is a purse to help you.',
  'The next tribe is called. A farmer has walked in from the hills with two sons and says that you may have either, but he would be obliged if you left him one for the ploughing. Next in the line is a banker\'s boy, whose man of business has already asked you what it would cost to be short-sighted.',
  'A physician is here, at a rich man\'s expense, to swear to a rich man\'s son. It is the heart, he says; the boy must not carry anything. The boy carried his own stool up the hill, and is sitting on it. The others in the line have seen the stool, and are waiting to see whether you have.',
  'By noon you have looked at two hundred sets of teeth. The two hundred and first belong to the son of a man who dines with consuls, and his steward would like a word about them. An old centurion who stands by to measure heights looks carefully at the sky.',
];
const DUTIES = ['trib_levy', 'trib_watch', 'trib_road', 'trib_quarrel'];

/** Called by Serve with the Legions: now and then a duty that needs a decision. The levy is held on the Capitol; the watch,
 *  the road, the quarrel and the ambush are the camp's, and come to a tribune who is with the army. */
export function tribuneDuty(s: GameState): void {
  if (s.flags.tribDutyAt !== undefined && absMonth(s) - s.flags.tribDutyAt < 3) return;
  if (!chance(s, 0.4)) return;
  const war = s.world.wars.length > 0;
  const last = s.sflags.tribDutyLast;
  // six levies are all there is to tell: after them the choosing goes on without a scene (R728)
  const pool = s.player.inRome && (s.flags.tribLevies ?? 0) >= LEVY.length ? [] : s.player.inRome ? ['trib_levy'].filter((d) => d !== last) : [...DUTIES.filter((d) => d !== last && d !== 'trib_levy'), ...(war ? ['tribune_skirmish'] : [])];
  if (!pool.length) { delete s.sflags.tribDutyLast; return; }
  const id = pick(s, pool);
  s.flags.tribDutyAt = absMonth(s);
  s.sflags.tribDutyLast = id;
  if (id === 'trib_levy') s.flags.tribLevies = (s.flags.tribLevies ?? 0) + 1;
  if (!s.pending.some((e) => e.eventId === id)) s.pending.push({ eventId: id, ctx: id === 'tribune_skirmish' ? { say: tellIndex(s, 'ambush', AMBUSH.map((_l, i) => i)) } : id === 'trib_levy' ? { say: tellIndex(s, 'levy', LEVY.map((_l, i) => i)) } : {} });
}

const EV: Record<string, EventDef> = {
  trib_levy: {
    id: 'trib_levy', image: '📜', title: () => 'The Levy',
    text: (_s, c) => LEVY[Number(c.say ?? 0)] ?? LEVY[0],
    options: [
      { label: 'Choose fairly, rich and poor alike.', hint: () => 'Dignitas +4, popularity +2; the rich man will not forget', effect: (s) => fx.join('The rich man\'s son serves like everyone else, and the farmers notice.', fx.dignitas(s, 4), fx.popularity(s, 2)) },
      { label: 'Take the gift, and pass the boy over.', hint: () => '+3,000 denarii; bribery exposure +5', effect: (s) => { s.player.bribeRisk += 5; return fx.join('A farmer\'s son goes in his place.', fx.money(s, 3_000), '(bribery exposure +5)'); } },
      { label: 'Pick the strongest, and nothing else.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 6))}: a good legion is remembered (dignitas +6, martial +1); otherwise nothing comes of it`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 6)) ? fx.join('Your recruits are the best of the year; the consul asks who chose them.', fx.dignitas(s, 6), fx.improve(s, 'martial')) : 'You choose by the look of them, which is not the same thing.') },
    ],
  },
  trib_watch: {
    id: 'trib_watch', image: '🌙', title: () => 'Asleep on Watch',
    text: () => 'Going the rounds at the third watch with the tessera, you find a sentry asleep at his post. By the law of the camp the penalty is the fustuarium: his own comrades club him to death. He is nineteen.',
    options: [
      { label: 'Report him. The law is the law.', hint: (s) => `Discipline: dignitas +3, ${imperialNames(s) ? 'Traditionalists' : 'Optimates'} +2; stress +6`, effect: (s) => fx.join('He dies under the clubs of his own century, and nobody sleeps on watch again.', fx.dignitas(s, 3), fx.standing(s, 'optimates', 2), fx.stress(s, 6)) },
      { label: 'Wake him, and say nothing.', hint: () => '80%: his comrades\' gratitude (popularity +1, stress −2); 20% it comes out: dignitas −4', effect: (s) => (chance(s, 0.2) ? fx.join('It comes out. The legate calls you soft in front of the other tribunes.', fx.dignitas(s, -4)) : fx.join('He will follow you anywhere now, and so will his friends.', fx.popularity(s, 1), fx.stress(s, -2))) },
      { label: 'Have him flogged instead, quietly.', hint: () => 'A middle way: dignitas +1', effect: (s) => fx.join('Twenty lashes and a month of barley bread instead of wheat. He lives.', fx.dignitas(s, 1)) },
    ],
  },
  trib_road: {
    id: 'trib_road', image: '🛤', title: () => 'The Road',
    text: (s) => (s.world.wars.some((w) => w.province === (s.player.staffPost?.province ?? 'italia')) ? 'The enemy is a long way off this month, and a general who leaves soldiers idle regrets it. The' : 'With no enemy to fight, the') + ' legion is put to building a road through the hills: ditches, gravel, paving stones, and milestones every thousand paces. The legate leaves the work to you.',
    options: [
      { label: 'Drive them hard and finish it this season.', hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 7))}: a road with your name on the milestones (dignitas +5, stewardship +1); otherwise fever and half a road (stress +4)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'stewardship', 7)) ? fx.join('The road is done by the autumn. The milestones carry your name.', fx.dignitas(s, 5), fx.improve(s, 'stewardship')) : fx.join('Half the men are down with fever and the road is half done.', fx.stress(s, 4))) },
      { label: 'Work them steadily, and keep them fit.', hint: () => 'Safe: dignitas +2; Martial +1', effect: (s) => fx.join('A good road, built without killing anyone. The men like you for it.', fx.dignitas(s, 2), fx.improve(s, 'martial')) },
    ],
  },
  trib_quarrel: {
    id: 'trib_quarrel', image: '⚖', title: () => 'A Quarrel in the Camp',
    text: () => 'Two centurions of your legion have drawn swords over a dead man\'s pay and a woman in the camp town. Each has half the cohort behind him. The legate is away; it falls to you.',
    options: [
      { label: 'Hear both, and judge.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: both accept your judgement (dignitas +4, oratory +1); otherwise the feud goes on and the legate hears of it (dignitas −2)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? fx.join('Both centurions accept your judgement, sullenly. The cohort is one again.', fx.dignitas(s, 4), fx.improve(s, 'oratory')) : fx.join('Neither accepts it. The feud goes on and the legate hears of it.', fx.dignitas(s, -2))) },
      { label: 'Break them both to the ranks.', hint: () => 'Order, and two enemies: dignitas +2, stress +3', effect: (s) => fx.join('Two vine-staves are broken over your knee. The camp is quiet, and watchful.', fx.dignitas(s, 2), fx.stress(s, 3)) },
      { label: 'Leave it to the legate.', hint: () => 'No risk, no credit', effect: () => 'The legate settles it when he returns, and asks why you did not.' },
    ],
  },
};
Object.assign(EVENTS, EV);
