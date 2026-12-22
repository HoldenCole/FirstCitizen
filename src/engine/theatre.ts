// The stone theatre. Rome had no permanent theatre: plays were given on wooden stages pulled down after the games,
// and when the censors began one in stone in 151 BC the Senate had it torn down as bad for public morals. In 55 BC
// Pompey built one anyway, the largest in the world, and put a temple of Venus Victrix at the top of its seating, so
// that the whole thing could be called the steps up to a shrine. Its portico held a hall where the Senate met, and a
// statue of Pompey at whose foot Caesar fell.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player, shortName } from './util';
import { pietas } from './religion';
import * as fx from './effects';

export const PLAIN = 500_000;
export const SHRINE = 600_000;
export const PULLED_DOWN = 0.4;
export const FIG_LEAF = 0.1;

const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);

function build(s: GameState): void {
  const fam = s.families[s.playerFamilyId];
  (s.player.works ??= []).push({ kind: 'portico', name: `Theatre of ${fam.nomen}`, year: s.year });
  s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} gave Rome its first theatre of stone.`);
}

export function theatreMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.theatreSeen || s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || imperialNames(s) || s.year <= -151 || s.year >= -55 || age(s, pc) < 40) return; // after the censors' theatre was pulled down, before Pompey's stood
  if (!pc.offices.some((o) => o.office === 'consul') || s.player.money < PLAIN || !chance(s, 0.02)) return;
  s.flags.theatreSeen = 1;
  s.pending.push({ eventId: 'stone_theatre', ctx: {} });
}

const EV: Record<string, EventDef> = {
  stone_theatre: {
    id: 'stone_theatre', image: '🏛', title: () => 'A theatre of stone',
    text: () => 'Every festival the aediles put up a wooden stage and wooden benches on the Campus Martius, and every festival they pull them down again, because the Fathers decided long ago that a permanent theatre would make the Roman people soft. The last time censors began one in stone, the Senate had it demolished half built.\n\nAn architect from Greece has brought you drawings: a great half-circle of seats for forty thousand, a portico of gardens behind the stage, a hall where the Senate itself might meet, and room in it for a statue. He has a suggestion about the Fathers, too: put a temple at the top of the seats, and the seats become its steps.',
    options: [
      { label: 'Build it, and put a temple of Venus Victrix at the top.', hint: () => `−${SHRINE.toLocaleString()}; ${Math.round((1 - FIG_LEAF) * 100)}% it stands: dignitas +20, popularity +8, pietas +2, a lasting work in your name, Optimates −3; ${Math.round(FIG_LEAF * 100)}% the Senate sees through the shrine and has the seats torn down (dignitas −5, pietas +2)`,
        blocked: (s) => (s.player.money < SHRINE ? 'Not enough money' : null),
        effect: (s) => { if (chance(s, FIG_LEAF)) return fx.join('A consular rises to observe that the goddess seems to need forty thousand seats. The House laughs, and votes. The temple stays; the seats go.', fx.money(s, -SHRINE), fx.dignitas(s, -5), pietas(s, 2)); build(s); return fx.join('You dedicate the temple and invite the Senate to the steps. Nobody quite dares to call a shrine of Venus bad for public morals. Rome has a theatre.', fx.money(s, -SHRINE), fx.dignitas(s, 20), fx.popularity(s, 8), pietas(s, 2), fx.standing(s, 'optimates', -3)); } },
      { label: 'Build it as a theatre, plainly, and let them object.', hint: () => `−${PLAIN.toLocaleString()}; ${Math.round(PULLED_DOWN * 100)}% the Senate votes it down as bad for morals and it is demolished (dignitas −5); otherwise dignitas +20, popularity +8, Optimates −6`,
        blocked: (s) => (s.player.money < PLAIN ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, PULLED_DOWN)) return fx.join('A consular rises to remind the House what the ancestors thought of Greek idleness. The vote is not close. The half-built seats are sold off for rubble.', fx.money(s, -PLAIN), fx.dignitas(s, -5));
          build(s); return fx.join('The Fathers grumble, and then they come to the first performance like everyone else.', fx.money(s, -PLAIN), fx.dignitas(s, 20), fx.popularity(s, 8), fx.standing(s, 'optimates', -6));
        } },
      { label: 'Roll up the drawings: the ancestors had no theatre.', hint: () => 'Optimates +2', effect: (s) => fx.join('The architect goes to try the drawings on someone richer.', fx.standing(s, 'optimates', 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
