// The standard thrown. When a line would not go forward, a Roman commander might snatch a standard and hurl it into
// the enemy ranks, so that the men must go after it or bear the disgrace of losing it: Livy tells it of Camillus'
// officers (6.8) and of Salvius the Paelignian at Pydna (Plutarch, Aemilius 20). It worked, mostly. Crassus lost his
// standards at Carrhae, and it took Rome thirty-three years and Augustus' whole diplomacy to get them back.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const HURL_TURN = 15;
export const LOST = -12;
const war = (s: GameState) => s.world.wars.find((w) => w.id === s.player.command?.war);
export const hurlOdds = (s: GameState) => clamp(fx.checkChance(s, 'martial', 8) + ((s.player.command?.loyalty ?? 50) - 50) / 200, 0.1, 0.9);

export function standardMonthly(s: GameState): void {
  const w = war(s);
  if (!w || w.progress > 10 || w.progress < -70 || s.gameOver || s.pending.length || (s.flags.standardYear && s.year - s.flags.standardYear < 6) || !chance(s, 0.02)) return;
  s.flags.standardYear = s.year;
  s.pending.push({ eventId: 'standard_hurled', ctx: {} });
}

const move = (s: GameState, d: number) => { const w = war(s)!; w.progress = clamp(w.progress + d, -100, 100); return `war progress ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
const loy = (s: GameState, d: number) => { if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + d, 0, 100); return `loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  standard_hurled: {
    id: 'standard_hurled', image: '🦅', title: () => 'The line will not go forward',
    valid: (s) => !!war(s),
    text: (s) => `The second line has come up to the first and stopped there, shields locked, thirty paces from ${war(s)!.name}, and no shouting from the centurions will make it move. Men are looking sideways at each other. In a moment someone will step back, and then they all will. The standard-bearer of the first cohort is beside your horse, looking up at you.`,
    options: [
      { label: 'Take the standard and throw it into the enemy.', hint: (s) => `They must go after it or be disgraced (${pct(hurlOdds(s))}, better with a loyal army): the line breaks through (war progress +${HURL_TURN}, dignitas +6, loyalty +5); or the enemy keep it (war progress ${LOST}, dignitas −10, loyalty −8)`,
        effect: (s) => {
          if (fx.roll(s, hurlOdds(s))) return fx.join('The standard turns once in the air and falls among the enemy. There is a roar behind you, and the whole line goes forward after it at a run. They bring it back with blood on the shaft and half the enemy\'s front rank dead around it.', move(s, HURL_TURN), fx.dignitas(s, 6), loy(s, 5));
          return fx.join('The standard falls among the enemy, and the line, gods help you, does not follow. That night it is carried round the enemy camp on a spear, and every man in your army can hear them singing.', move(s, LOST), fx.dignitas(s, -10), loy(s, -8));
        } },
      { label: 'Ride along the front yourself, calling men by name.', blocked: (s) => (s.people[s.playerId].traits.includes('blind') ? 'You cannot see the line.' : null), hint: (s) => `Martial check (${pct(fx.checkChance(s, 'martial', 6))}): they go forward (war progress +6, loyalty +3); or you are wounded for nothing (health −10)`,
        effect: (s) => {
          if (fx.roll(s, fx.checkChance(s, 'martial', 6))) return fx.join('You ride the length of the line within a spear\'s throw of the enemy, naming centurions and old soldiers. They go forward to be rid of you.', move(s, 6), loy(s, 3));
          return fx.join('A sling-stone takes you on the shoulder halfway along the line and you are carried back. The line holds, but goes nowhere.', fx.health(s, -10));
        } },
      { label: 'Sound the recall and fight another day.', hint: () => 'War progress −4; loyalty −2', effect: (s) => fx.join('The trumpets sound and the line steps back in good order. The enemy jeer.', move(s, -4), loy(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
