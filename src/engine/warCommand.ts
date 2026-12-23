// Seeking a war instead of waiting for the lot: ask the Senate for a war province, or have a tribune
// carry a bill to the people (as Marius did for Numidia in 107 BC); and lay down a command early, to come
// home and stand for the consulship (as a man had to, to cross the pomerium as a candidate).
import type { GameState, War } from './types';
import { ACTIONS, notInRome } from './actions';
import { endCommand, giveCommand } from './military';
import { extraordinaryChance } from './provinces';
import { PROVINCES } from '../data/world';
import { clamp } from './rng';
import { designateBar, hasHeld, player } from './util';
import * as fx from './effects';
import { fieldBar } from './oldAgeState';

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The rank a man could take a command at: his office this year, or the highest he has held. */
export function commandRank(s: GameState): 'consul' | 'praetor' | undefined {
  const pc = player(s);
  if (pc.currentOffice === 'consul' || hasHeld(pc, 'consul')) return 'consul';
  if (pc.currentOffice === 'praetor' || hasHeld(pc, 'praetor')) return 'praetor';
  return undefined;
}

/** Wars a man might be sent to: not his own already, and not one a great war is reserving for history's general. */
export const openWars = (s: GameState): War[] => s.world.wars.filter((w) => PROVINCES[w.province] && w.province !== s.player.command?.province);

/** The Senate gives a war to its own: Optimate standing, dignitas, influence; a sitting consul has the best claim. */
export function senateCommandChance(s: GameState, w?: War): number {
  const pc = player(s);
  const st = s.player.standing.optimates;
  return clamp(0.1 + st / 200 + pc.dignitas / 1500 + s.player.influence / 400 + (pc.currentOffice === 'consul' ? 0.25 : 0) - (w && w.severity >= 3 ? 0.1 : 0), 0.05, 0.85);
}
/** The people give a war to a favourite: popularity and the Populares (provinces.ts extraordinaryChance), less for a lesser man. */
export function peopleCommandChance(s: GameState): number {
  return clamp(extraordinaryChance(s) - (commandRank(s) === 'consul' ? 0 : 0.1), 0.05, 0.85);
}

const seekVisible = (s: GameState) => (s.era === 'republic' || s.era === 'crisis') && !s.player.command && !s.player.staffPost && !s.player.soldier && !player(s).exiled && !!commandRank(s);
const seekBlocked = (s: GameState, influence: number): string | null =>
  notInRome(s) ?? fieldBar(s) ?? designateBar(s) ?? (s.player.candidacy ? 'Not while you are standing for office.'
    : s.flags.warAskedYear === s.year ? 'You have already asked for a war this year.'
    : !openWars(s).length ? 'Rome is at peace: there is no war to ask for.'
    : s.player.influence < influence ? `You need ${influence} influence.` : null);
const warOptions = (s: GameState, odds: (w: War) => number) => openWars(s).map((w) => ({
  value: w.id, label: `${w.name.charAt(0).toUpperCase()}${w.name.slice(1)}, in ${PROVINCES[w.province].name}`, detail: `${['', 'a small war', 'a serious war', 'a grave war'][w.severity]} · ${pct(odds(w))} you are given it`,
}));

ACTIONS.push(
  {
    id: 'seek_command_senate', name: 'Ask the Senate for a War', category: 'politics',
    desc: 'Lobby the senators to decree you a war province, with an army, instead of waiting for the lot. The Senate gives its wars to men it trusts: your standing with the Optimates, your dignitas and your influence count, and a sitting consul has the best claim. Once a year.',
    visible: seekVisible,
    blocked: (s) => seekBlocked(s, 20),
    odds: (s) => senateCommandChance(s),
    arg: { kind: 'route', label: 'Which war?', options: (s) => warOptions(s, (w) => senateCommandChance(s, w)) },
    run: (s, id) => {
      const w = s.world.wars.find((x) => x.id === id);
      if (!w) return 'That war is over.';
      s.flags.warAskedYear = s.year;
      const p = senateCommandChance(s, w); // the odds he was shown, before the favours are spent
      s.player.influence -= 20;
      if (fx.roll(s, p)) {
        const out = giveCommand(s, commandRank(s)!, w.province, { years: 1 });
        return fx.join(`The Senate decrees you ${PROVINCES[w.province].name} and the war against ${w.name}.`, out, '(Influence −20)');
      }
      return fx.join('The senators listen politely, and give the war to someone else.', fx.standing(s, 'optimates', -2), '(Influence −20)');
    },
  },
  {
    id: 'seek_command_people', name: 'Have a Tribune Give You a War', category: 'politics',
    desc: 'Pay a tribune to carry a bill before the people, taking a war from the Senate\'s man and giving it to you, as the tribunes gave Numidia to Marius. Popularity and the Populares count. The Optimates never forgive it. Once a year.',
    visible: seekVisible,
    blocked: (s) => seekBlocked(s, 15) ?? (s.player.money < 30_000 ? 'You need 30,000 denarii for the tribune and his friends.' : null),
    odds: (s) => peopleCommandChance(s),
    cost: () => 30_000,
    arg: { kind: 'route', label: 'Which war?', options: (s) => warOptions(s, () => peopleCommandChance(s)) },
    run: (s, id) => {
      const w = s.world.wars.find((x) => x.id === id);
      if (!w) return 'That war is over.';
      s.flags.warAskedYear = s.year;
      s.player.influence -= 15;
      const paid = fx.money(s, -30_000);
      if (fx.roll(s, peopleCommandChance(s))) {
        const out = giveCommand(s, commandRank(s)!, w.province, { years: 2, legions: commandRank(s) === 'consul' ? 4 : 3 });
        return fx.join(`The tribes vote it: the war against ${w.name} is yours, for two years.`, out, paid, fx.standing(s, 'optimates', -10), fx.standing(s, 'populares', 5), '(Influence −15)');
      }
      return fx.join('Another tribune vetoes the bill, and the Senate\'s men laugh at you in the Curia.', paid, fx.standing(s, 'optimates', -5), '(Influence −15)');
    },
  },
  {
    id: 'lay_down_command', name: 'Lay Down Your Command', category: 'command',
    desc: 'Hand your province to a successor and come home: to stand for office, to see to your house, or because the war is won. A man who leaves a war unfinished loses some of his name.',
    visible: (s) => !!s.player.command && !s.player.command.imperial && s.era !== 'civil_war',
    run: (s) => {
      const cmd = s.player.command!;
      const unfinished = !!cmd.war && s.world.wars.some((w) => w.id === cmd.war);
      const name = PROVINCES[cmd.province].name;
      const pen = unfinished ? fx.dignitas(s, -10) : '';
      endCommand(s);
      return fx.join(`You lay down your imperium and sail from ${name}.`, unfinished ? 'Your successor will finish the war, and take the credit.' : '', pen, 'You are back in Rome, free to stand for office.');
    },
  },
);
