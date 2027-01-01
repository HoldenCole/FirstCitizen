// Fama: what Rome says of you. A Roman's character was public property: Sallust's Catiline, Cicero's Verres, the
// nicknames (Cunctator, Asina, Verrucosus) that stuck to men for life. Every few years the talk of the Forum settles on
// something you have actually done, and you can wear the name, or fight it.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { isChristian, rel } from './religionState';
import { TRAITS } from '../data/traits';
import { saver, slayer } from './manus'; // what the army says of him reaches the Forum (R884)

interface Name { trait: string; when: (s: GameState) => boolean; talk: string; christian?: string }
/** this man's own victories and verdicts, not his father's: the game's counters run on across heirs, so count from his first month */
export const own = (s: GameState, k: 'battlesWon' | 'trialsWon') => s.stats[k] - (s.flags[`fama_${k}_${s.playerId}`] ?? s.stats[k]);
/** The names the Forum can give, in order of precedence; each is offered once per life. */
export const NAMES: Name[] = [
  { trait: 'brave', when: (s) => own(s, 'battlesWon') >= 3 || slayer(s) >= 2 || saver(s) >= 2, talk: 'The veterans in the wine shops say you fight in the front rank like a centurion' },
  { trait: 'famed_orator', when: (s) => own(s, 'trialsWon') >= 4 && player(s).stats.oratory >= 12, talk: 'When you are to speak in a trial, the clerks close their shops and the basilica is full by dawn' },
  { trait: 'greedy', when: (s) => s.player.repetundaeRisk >= 25, talk: 'They say in the Forum that you came back from your province with the provincials\' teeth in your purse' },
  { trait: 'deceitful', when: (s) => s.player.bribeRisk >= 30, talk: 'The bankers on the Sacred Way say your votes were bought by the tribe, and that your word is worth what you paid for it' },
  { trait: 'pious', when: (s) => rel(s).pietas >= 85, talk: 'Old women touch your toga for luck; the priests say no man in Rome keeps the gods\' days more faithfully', christian: 'The poor wait for you at the church door; the deacons say no man in Rome keeps the fasts and vigils more faithfully' },
  { trait: 'cynical', when: (s) => rel(s).pietas <= 10, talk: 'They say you laugh at the auspices and sleep through the sacrifices', christian: 'They say you were baptised for the emperor\'s favour and sleep through the sermons' },
  { trait: 'honest', when: (s) => age(s, player(s)) >= 40 && s.player.bribeRisk === 0 && s.player.repetundaeRisk === 0 && s.player.money >= 0 && !s.player.debts?.length, talk: 'Men say that your account books could be read aloud in the Forum, and nobody would blush' },
];
/** Bad names can be fought; good ones can be declined with modesty. */
/** A living wife at home, to bring you the gossip. */
const wedded = (s: GameState) => { const w = player(s).spouseId ? s.people[player(s).spouseId!] : undefined; return !!w?.alive; };
const BAD = new Set(['greedy', 'deceitful', 'cynical']);
const done = (s: GameState) => (s.sflags.famaDone ?? '').split(',').filter(Boolean);
export const nextName = (s: GameState): Name | undefined => NAMES.find((n) => !done(s).includes(n.trait) && !player(s).traits.includes(n.trait) && n.when(s));
export const fightCost = (s: GameState) => Math.max(2000, Math.round(Math.max(0, s.player.money) * 0.08 / 100) * 100);

export function famaMonthly(s: GameState): void {
  const pc = player(s);
  for (const k of ['battlesWon', 'trialsWon'] as const) s.flags[`fama_${k}_${s.playerId}`] ??= s.stats[k];
  if (s.gameOver || s.pending.length || pc.exiled || age(s, pc) < 25) return;
  if (s.flags.famaAt !== undefined && s.stats.monthsPlayed - s.flags.famaAt < 48) return;
  const n = nextName(s);
  if (!n || !chance(s, 0.04)) return;
  s.flags.famaAt = s.stats.monthsPlayed;
  s.sflags.famaDone = [...done(s), n.trait].join(',');
  s.pending.push({ eventId: 'fama_name', ctx: { trait: n.trait } });
}

const T = (c: Record<string, unknown>) => String(c.trait);
const N = (c: Record<string, unknown>) => NAMES.find((n) => n.trait === T(c))!;
const bonus = (t: string) => Object.entries(TRAITS[t].stats ?? {}).map(([k, v]) => `${k} ${v! > 0 ? '+' : '−'}${Math.abs(v!)}`).join(', ');
const wear = (t: string) => `You gain the trait ${TRAITS[t].name}${bonus(t) ? ` (${bonus(t)})` : ''}${TRAITS[t].opposite ? `, replacing ${TRAITS[TRAITS[t].opposite!].name} if you have it` : ''}`;

const EV: Record<string, EventDef> = {
  fama_name: {
    id: 'fama_name', image: '🗣', title: (_s, c) => `Rome Calls You ${TRAITS[T(c)].name}`,
    text: (s, c) => `${isChristian(s) && N(c).christian ? N(c).christian : N(c).talk}. You hear it from your barber, ${wedded(s) ? 'from your wife, ' : 'from your steward, '}from a boy singing it in the street. A name like this, once it sticks, follows a Roman to his tomb.`,
    options: [
      { label: 'Let the name stand.', hint: (_s, c) => wear(T(c)), effect: (s, c) => fx.join('You let them talk', fx.addTrait(s, T(c))) },
      { label: 'Fight it: answer with open-handed generosity.', hint: (s) => `−${fightCost(s).toLocaleString('en-US')} denarii (8% of your money, at least 2,000); popularity +3; the name does not stick`,
        hidden: (_s, c) => !BAD.has(T(c)), blocked: (s, c) => (!BAD.has(T(c)) ? 'Only a bad name needs fighting' : s.player.money < fightCost(s) ? `You need ${fightCost(s).toLocaleString('en-US')} denarii` : null),
        effect: (s) => fx.join('Gifts to the guilds, a feast for your tribe, a fountain repaired at your cost', fx.money(s, -fightCost(s)), fx.popularity(s, 3)) },
      { label: 'Decline it with a modest word.', hint: () => 'Dignitas +1; the name does not stick',
        hidden: (_s, c) => BAD.has(T(c)), blocked: (_s, c) => (BAD.has(T(c)) ? 'Modesty will not answer this' : null),
        effect: (s) => fx.join('"I only did what any Roman would"', fx.dignitas(s, 1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
