// A house worthy of your rank. In 62 BC Cicero bought the house of Crassus (the orator's) on the Palatine for three
// and a half million sesterces, mostly borrowed, because a consular must receive the city at his door where the city
// could see it. When he was exiled, Clodius's gangs burned it and Clodius consecrated the site to Liberty, so that
// it could never be rebuilt. Home again, Cicero pleaded before the college of pontiffs (De domo sua) that the
// consecration was void; they agreed, and the Senate paid for the rebuilding.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { PROPERTY_TYPES } from '../data/world';
import { absMonth } from './courts';
import { lenders } from './creditors';
import { chance, pick } from './rng';
import { addOpinion, age, log, player, shortName, isPrinceps } from './util';
import * as fx from './effects';

export const PRICE = PROPERTY_TYPES.domus.cost;
export const REBUILD = 120_000;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const hasDomus = (s: GameState) => s.player.properties.some((p) => p.type === 'domus');
export const pleadChance = (s: GameState) => fx.checkChance(s, 'oratory', 12);
const lender = (s: GameState): Person | undefined => lenders(s)[0];

/** The ruined man whose house comes up: an exile first, else the heirs of a senator lately dead. */
function seller(s: GameState): Person | undefined {
  const ppl = Object.values(s.people).filter((p) => p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId);
  const exile = ppl.filter((p) => p.alive && p.exiled);
  if (exile.length) return pick(s, exile);
  const dead = ppl.filter((p) => !p.alive).sort((a, b) => (b.deathYear ?? -1e9) - (a.deathYear ?? -1e9)).slice(0, 5);
  return dead.length ? pick(s, dead) : undefined;
}

function grant(s: GameState, name: string): string {
  s.player.properties.push({ id: `pr${s.nextId++}`, type: 'domus', name, condition: 85, boughtYear: s.year });
  player(s).dignitas += PROPERTY_TYPES.domus.dignitas;
  return `Dignitas +${PROPERTY_TYPES.domus.dignitas}; your morning salutatio fills the street.`;
}

export function domusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  // exiled: your enemies burn the house and consecrate the ground
  const d = s.player.properties.find((p) => p.type === 'domus');
  if (pc.exiled && d && !imperialNames(s) && !s.flags.domusBurned && chance(s, 0.2)) { // the gangs of the late Republic
    s.player.properties = s.player.properties.filter((p) => p !== d);
    pc.dignitas = Math.max(0, pc.dignitas - PROPERTY_TYPES.domus.dignitas);
    s.flags.domusBurned = 1;
    log(s, `In Rome your enemies' gangs have burned your house on the Palatine, and a priest of their party has consecrated the ground to Liberty, so that no house may ever stand there again. (Dignitas −${PROPERTY_TYPES.domus.dignitas})`, 'bad');
    return;
  }
  if (s.pending.length || pc.exiled || !s.player.inRome || isPrinceps(s)) return; // Caesar has the palace
  if (s.flags.domusBurned === 1) { s.flags.domusBurned = 2; s.pending.push({ eventId: 'domus_pontiffs', ctx: {} }); return; }
  if (hasDomus(s) || !pc.senator || age(s, pc) < 30 || pc.dignitas < 120 || s.stats.monthsPlayed - (s.flags.domusOfferAt ?? -999) < 120 || !chance(s, 0.01)) return;
  const v = seller(s); // none known: a ruined consular nobody remembers
  s.flags.domusOfferAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'domus_auction', ctx: { vid: v?.id ?? '' } });
}

const EV: Record<string, EventDef> = {
  domus_auction: {
    id: 'domus_auction', image: '🏛', valid: (s) => !isPrinceps(s), title: () => 'A House on the Palatine',
    text: (s, c) => { const v = s.people[String(c.vid)]; const whose = v ? (v.alive ? `${shortName(v)}, now in exile,` : `the late ${shortName(v)}`) : 'a ruined consular'; return `The house of ${whose} is to be sold at auction under the spear. It stands on the slope of the Palatine above the Forum, where every man going down to the Rostra passes its door: forty rooms, a peristyle with a fishpond, the beaks of enemy ships nailed up in the vestibule by a man who once won a sea fight. A consular, your friends say, must live where the city can see him. Its price will be about ${PRICE.toLocaleString()} denarii.`; },
    options: [
      { label: 'Buy it outright.', hint: () => `−${PRICE.toLocaleString()} denarii; dignitas +${PROPERTY_TYPES.domus.dignitas}`, blocked: (s) => (s.player.money < PRICE ? 'Not enough money' : null),
        effect: (s, c) => { const v = s.people[String(c.vid)]; return fx.join(fx.money(s, -PRICE), 'The herald\'s spear comes down. The keys are yours.', grant(s, v ? `the house of ${shortName(v)}` : 'the house on the Palatine')); } },
      { label: 'Buy it on borrowed money.', hidden: (s) => !lender(s), blocked: (s) => (lender(s) ? null : 'No one will lend you so much'),
        hint: (s) => { const l = lender(s); return l ? `${shortName(l)} lends you ${PRICE.toLocaleString()} denarii; you owe him ${Math.round(PRICE * 1.36).toLocaleString()} denarii in three years; dignitas +${PROPERTY_TYPES.domus.dignitas}` : ''; },
        effect: (s, c) => {
          const l = lender(s)!; const v = s.people[String(c.vid)];
          (s.player.debts ??= []).push({ personId: l.id, amount: Math.round(PRICE * 1.36), due: absMonth(s) + 36 });
          addOpinion(l, 5, 'you borrowed from him');
          return fx.join(`${shortName(l)} lends you the whole price, smiling. "Pay me when you can, in three years." Rome notes who owns you now.`, grant(s, v ? `the house of ${shortName(v)}` : 'the house on the Palatine'));
        } },
      { label: 'Stay in your father\'s house.', hint: () => 'Optimates +2 (a Roman of the old kind)', effect: (s) => fx.join('Old Curius ate turnips in a farmhouse and beat the Samnites. Your house will do.', fx.standing(s, 'optimates', 2)) },
    ],
  },
  domus_pontiffs: {
    id: 'domus_pontiffs', image: '⚖', title: () => 'On His House',
    text: () => 'You are home. Where your house stood on the Palatine there is a little shrine to Liberty among the blackened walls, and a portico your enemy built across the site so that it can never be yours again. The question goes to the college of pontiffs: was the consecration lawful? If it was not, the ground is yours, and the Senate must pay to rebuild.',
    options: [
      { label: 'Plead your own case before the pontiffs.', hint: (s) => `Oratory check ${pct(pleadChance(s))}: the consecration is void, the Senate pays the ${REBUILD.toLocaleString()} denarii to rebuild and the house rises again (dignitas +${PROPERTY_TYPES.domus.dignitas} and +5 for the speech); otherwise the shrine stands (dignitas −3)`,
        effect: (s) => {
          delete s.flags.domusBurned;
          if (fx.roll(s, pleadChance(s))) return fx.join('You speak for three hours on religion, law, and the crimes of a man who would make a god his accomplice. The pontiffs find the dedication void, and the Senate votes the money to rebuild.', grant(s, 'the house on the Palatine, rebuilt'), fx.dignitas(s, 5));
          return fx.join('The pontiffs will not unmake a god\'s ground. The shrine to Liberty stays where your atrium was.', fx.dignitas(s, -3));
        } },
      { label: 'Let it go, and live elsewhere.', hint: () => 'Stress +5', effect: (s) => { delete s.flags.domusBurned; return fx.join('You will not beg priests for the ground of your own house.', fx.stress(s, 5)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
