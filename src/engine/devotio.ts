// The devotio. At the Veseris in 340 BC, with his wing breaking, the consul Publius Decius Mus had the pontiff dictate
// the words, veiled his head, stood on a spear, and devoted himself and the legions of the enemy to the gods below and
// to Earth; then he rode into the enemy and was killed, and the battle turned (Livy 8.9). His son did the same at
// Sentinum in 295. A general might devote any soldier of his legions in his place; but if a devoted man lived, an image
// of him seven feet high had to be buried, and he could never again sacrifice for the state (Livy 8.10).
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { age, player } from './util';
import { currentHeir, playerDies } from './family';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const SELF_TURN = 45;
export const SURVIVE = 0.15;
export const SOLDIER_TURN = 15;
const war = (s: GameState) => s.world.wars.find((w) => w.id === s.player.command?.war);
const COLLEGES = ['pontifex', 'augur', 'xvvir', 'epulo'];
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);

export function devotioMonthly(s: GameState): void {
  const pc = player(s);
  const w = war(s);
  if (imperialNames(s) || s.flags.devotioSeen || !w || s.vita?.war === w.id /* he fights it on the map, battle by battle (R848) */ || w.progress > -30 || s.gameOver || s.pending.length || age(s, pc) > 65 || !chance(s, 0.03)) return;
  s.flags.devotioSeen = 1;
  s.pending.push({ eventId: 'devotio', ctx: {} });
}

const EV: Record<string, EventDef> = {
  devotio: {
    id: 'devotio', image: '🗡', title: () => 'The Devotion',
    valid: (s) => !!war(s),
    text: (s) => `The battle is going against you. The left is breaking, the enemy pressing at the camp, and ${war(s)!.name} can smell the end of your army. Beside you the pontiff who marches with the legions is very pale; he knows what you might ask him.\n\nThere is an old rite, older than the Republic: a general may devote himself, and with him the legions of the enemy, to the gods below and to Earth, and then ride into the enemy to die. The Decii did it, father and son, and both times the battle turned.`,
    options: [
      { label: 'Devote a soldier of the legion in your place.', hint: () => `The law allows it: the war turns (+${SOLDIER_TURN}); your men's loyalty −10, for they know whose son it was`,
        effect: (s) => {
          const w = war(s)!; w.progress = clamp(w.progress + SOLDIER_TURN, -100, 100);
          if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty - 10, 0, 100);
          return fx.join('A legionary of the first line volunteers, a farmer\'s son from the Sabine hills. The pontiff speaks the words for him, and he goes into the enemy shouting them.', `war progress +${SOLDIER_TURN}`, 'loyalty −10');
        } },
      { label: 'Veil your head, stand on a spear, and devote yourself.', hint: (s) => `You ride into the enemy to die (${pct(1 - SURVIVE)}): the war turns (+${SELF_TURN}), your house is glorified for ever (prestige +20) ${currentHeir(s) ? 'and your heir takes your place' : 'but you have no heir: your house ends with you'}. If you live, the war still turns and dignitas +15, but you are a man the gods refused: pietas −15, and you lose any priesthood and may never hold one`,
        effect: (s) => {
          const w = war(s)!; w.progress = clamp(w.progress + SELF_TURN, -100, 100);
          const f = s.families[s.playerFamilyId];
          if (chance(s, SURVIVE)) {
            s.flags.devotusVivit = 1;
            const pc = player(s); const held = pc.traits.filter((x) => COLLEGES.includes(x)); pc.traits = pc.traits.filter((x) => !COLLEGES.includes(x));
            s.player.houseHistory.push(`${yl(s)}: ${player(s).praenomen} devoted himself to the gods below for his army, and lived; his image was buried seven feet deep.`);
            return fx.join('You ride through the enemy and out the other side, with the words still in your mouth and not a scratch on you. The battle turns. Afterwards the pontiffs bury an image of you seven feet deep, and you may never sacrifice for Rome again.', held.length ? 'Your priesthood is taken from you' : '', `war progress +${SELF_TURN}`, pietas(s, -15), fx.dignitas(s, 15));
          }
          f.prestige += 20;
          s.player.houseHistory.push(`${yl(s)}: ${player(s).praenomen} devoted himself and the enemy to the gods below, as the Decii did, and died; the battle turned.`);
          playerDies(s, `devoted to the gods below, riding alone into the enemy, as the Decii did`);
          return '';
        } },
      { label: 'Fight on as a soldier, and trust the legions.', hint: () => 'Nothing is vowed; the battle goes as it goes',
        effect: () => 'You send the pontiff back to the baggage, draw your sword, and go to the left wing yourself.' },
    ],
  },
};
Object.assign(EVENTS, EV);
