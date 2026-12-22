// The soothsayers' answer. In 56 BC a rumbling was heard in the countryside near Rome, and the Senate consulted the
// Etruscan haruspices. Their reply listed the gods' grievances: among them, "sacred and holy places have been
// profaned." Clodius at once told the people that this meant Cicero's house on the Palatine, rebuilt on ground he
// had consecrated to Liberty while Cicero was in exile; Cicero answered with a whole speech (de haruspicum
// responso) turning every clause of the reply against Clodius. A prodigy was a weapon in whoever's hand held it.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { enemyOf } from './rivalState';
import { pietas } from './religion';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const argueOdds = (s: GameState) => fx.checkChance(s, 'learning', 9);
const turnOdds = (s: GameState) => fx.checkChance(s, 'oratory', 11);
export const RITES = 2500;
const foe = (s: GameState, c: Record<string, unknown>): Person | undefined => { const p = s.people[String(c.rid)]; return p?.alive && !p.exiled ? p : undefined; };

export function haruspicesMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || s.year > 300 || !pc.senator || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length) return;
  if (s.flags.haruspicesYear && s.year - s.flags.haruspicesYear < 15) return;
  if (!chance(s, 0.004)) return;
  const r = enemyOf(s);
  if (!r) return;
  s.flags.haruspicesYear = s.year;
  s.pending.push({ eventId: 'haruspices', ctx: { rid: r.id } });
}

const EV: Record<string, EventDef> = {
  haruspices: {
    id: 'haruspices', image: '🔮', title: () => 'The soothsayers\' answer',
    valid: (s, c) => !!foe(s, c),
    text: (s, c) => `There was a rumbling in the earth outside the city, and a noise of weapons in the sky, and the Senate sent for the Etruscan soothsayers. Their answer has been read out in the Curia. The gods have many complaints; among them, that "sacred and holy places are held as private." Before the Senate had risen, ${shortName(foe(s, c)!)} was on the Rostra telling the crowd exactly which private house he thinks the gods mean: yours. A small shrine stood on your ground long ago, he says, and you built over it.`,
    options: [
      { label: 'Argue it before the pontiffs: the ground was never consecrated.', hint: (s) => `Learning check (${pct(argueOdds(s))}): the pontiffs clear you (dignitas +4, pietas +2); or they find for him, and you must give up part of your house to a shrine (dignitas −6, −3,000)`,
        effect: (s) => {
          if (fx.roll(s, argueOdds(s))) return fx.join('You bring the old deeds, the censors\' records and a priest who remembers the shrine being moved in your grandfather\'s day. The pontiffs find unanimously that the ground is yours.', fx.dignitas(s, 4), pietas(s, 2));
          return fx.join('The pontiffs find, by one vote, that a corner of the ground is sacred. A wall comes down, and a little shrine goes up where your garden was, with his friends there to watch.', fx.dignitas(s, -6), fx.money(s, -3000));
        } },
      { label: 'Turn the answer on him, clause by clause.', hint: (s) => `Oratory check (${pct(turnOdds(s))}): the Senate laughs him down (his dignitas −10, your dignitas +5); or it becomes a brawl of prodigies (stress +10). His opinion −15 either way`,
        effect: (s, c) => {
          const r = foe(s, c)!; addOpinion(r, -15, 'You turned the soothsayers\' answer against him');
          if (fx.roll(s, turnOdds(s))) { r.dignitas = Math.max(0, r.dignitas - 10); return fx.join(`You take the soothsayers' answer line by line. Sacred places held as private? Let the Senate ask who fenced in the grove of the Lares at the crossroads behind his villa. Each clause fits ${shortName(r)} better than the last, and by the end the Fathers are laughing at him.`, `${shortName(r)}'s dignitas −10`, fx.dignitas(s, 5), 'his opinion −15'); }
          return fx.join('You answer prodigy with prodigy, and he answers yours, and for a month the Forum is a quarrel between two men about the gods. Nobody comes out of it well.', fx.stress(s, 10), `${shortName(r)}'s opinion −15`);
        } },
      { label: `Pay for the expiations the soothsayers prescribe (${RITES}).`, hint: () => `−${RITES}; pietas +4; the charge loses its force, but some think it an admission (dignitas −1)`,
        blocked: (s) => (s.player.money < RITES ? `You need ${RITES} denarii.` : null),
        effect: (s) => fx.join('You pay for every sacrifice on the soothsayers\' list, in public, and let it be seen. The gods are presumably satisfied.', fx.money(s, -RITES), pietas(s, 4), fx.dignitas(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
