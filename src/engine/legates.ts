// Your legate, as a man with a will of his own. Legates in the field attacked without orders (Caesar's Sabinus,
// Cicero's brother Quintus holding a winter camp), and a general then had to decide whose glory a victory was, and
// whose fault a defeat. Credit him and his house loves you; claim it and he remembers. Cashier a failure, cover for
// him, or let him earn it back on the flank of the next battle.
import { addBond, bonded, breach, BREACH } from './bonds';
import { DECORATIONS } from '../data/histwars';
import { killPerson } from './family';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, player, shortName, stat } from './util';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const staff = (s: GameState): Person[] => (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive);
/** Those who may be cut off and killed: not the men history still needs (engine/historyLock.ts). */
const free = (s: GameState): Person[] => staff(s).filter((p) => !neededByHistory(s, p));
export const sallyOdds = (p: Person) => Math.min(0.85, 0.35 + stat(p, 'martial') * 0.04);
const TARGETS = ['a hill fort the enemy had left half-manned', 'a column of their wagons at a ford', 'their camp at dawn, while they slept', 'a village that was feeding their army'];

export function legatesMonthly(s: GameState): void {
  const cmd = s.player.command;
  if (s.gameOver || !cmd || !cmd.war || player(s).exiled || s.pending.length || !free(s).length) return;
  if (s.month >= 10 || s.month <= 1) return; // the legions are in winter quarters
  if (s.stats.monthsPlayed - (s.flags.legateActAt ?? -99) < 18 || !chance(s, 0.04)) return;
  s.flags.legateActAt = s.stats.monthsPlayed;
  const l = pick(s, free(s));
  // a quarter of the time he is not winning or losing but cut off, and it is your choice whether he comes back
  if (chance(s, 0.25)) { s.pending.push({ eventId: 'legate_trapped', ctx: { lid: l.id, target: pick(s, TARGETS) } }); return; }
  const won = chance(s, sallyOdds(l));
  s.pending.push({ eventId: won ? 'legate_victory' : 'legate_blunder', ctx: { lid: l.id, target: pick(s, TARGETS) } });
}

const leg = (s: GameState, c: Record<string, unknown>) => s.people[String(c.lid)];
const valid = (s: GameState, c: Record<string, unknown>) => !!s.player.command && !!leg(s, c)?.alive;
const loyalty = (s: GameState, d: number) => { const c = s.player.command!; c.loyalty = clamp(c.loyalty + d, 0, 100); return `legions' loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
export const rescueOdds = (s: GameState) => fx.checkChance(s, 'martial', 8);
const kinOf = (s: GameState, p: Person) => p.familyId === s.playerFamilyId;
/** the legate's detachment by the army of the day: maniples before Marius, cohorts after, regiments in the late empire */
const units = (s: GameState) => (s.year < -107 ? 'maniples' : s.year >= 284 ? 'regiments' : 'cohorts');
const unit = (s: GameState) => units(s).slice(0, -1);
const holdLine = (s: GameState) => (s.player.command ? `the legions trust a general who will not waste them (${loyalty(s, 2)})` : ''); // hard, but soldiers trust a man who will not throw good cohorts after bad
const EV: Record<string, EventDef> = {
  legate_trapped: {
    id: 'legate_trapped', image: '⚔️', title: (s, c) => `${shortName(leg(s, c))} Is Cut Off`, valid,
    text: (s, c) => `Smoke on the ridge. Your legate ${shortName(leg(s, c))}${kinOf(s, leg(s, c)) ? ', your own kinsman,' : ''} went forward against ${String(c.target)} with two ${units(s)}, and the enemy has closed behind him. A wounded trumpeter says they are holding in a ring of shields, and will not hold till dark.${bonded(s, leg(s, c).id) ? ' He is under your protection: you gave your word.' : ''}`,
    options: [
      { label: 'Lead the rescue yourself.', hint: (s) => `Martial check ${pct(rescueOdds(s))}: you bring him out unhurt (dignitas +5, and the civic crown: dignitas +${(s.player.decorations ?? []).includes('civica') ? Math.round(DECORATIONS.civica.dignitas / 3) : DECORATIONS.civica.dignitas}); if it goes wrong you are wounded (health −15), and he is saved all the same. Either way his opinion +25, his house +15, legions' loyalty +5, and he owes you his life (beneficium)`,
        effect: (s, c) => {
          const l = leg(s, c);
          addOpinion(l, 25, 'You rode to his rescue yourself'); addRelation(s, l.familyId, 15); addBond(s, 'beneficium', l.id, 'you rode into the ring of shields for him');
          if (chance(s, rescueOdds(s))) return fx.join(`You go in at the head of the cavalry, and the ring of shields opens to let you through. ${shortName(l)} embraces you in front of the men`, fx.dignitas(s, 5), loyalty(s, 5), fx.decorate(s, 'civica', `for saving ${shortName(l)} on the ridge`));
          return fx.join('You break through, but a spear finds your thigh on the way back', fx.health(s, -15), `${shortName(l)} is saved`, loyalty(s, 5));
        } },
      { label: 'Send the reserve cohorts.', labelFn: (s) => `Send the reserve ${units(s)}.`, hint: () => 'Certain: he is saved, at a cost in men (legions\' loyalty −3); his opinion +10',
        effect: (s, c) => { addOpinion(leg(s, c), 10, 'You sent the reserve to save him'); return fx.join(`The reserve fights its way through and brings ${shortName(leg(s, c))} out`, loyalty(s, -3)); } },
      { label: 'Hold the line. You will not risk the army for two cohorts.', labelFn: (s) => `Hold the line. You will not risk the army for two ${units(s)}.`, hint: (s, c) => `The legions' loyalty +2. 50% he dies with his men; otherwise he fights his way out and hates you (opinion −40)${bonded(s, String(c.lid)) ? `. He is under your protection: this breaks faith (his opinion −${Math.abs(BREACH.opinion)}, his house −${Math.abs(BREACH.house)}, dignitas −${Math.abs(BREACH.dignitas)}, your other friends −${Math.abs(BREACH.others)})` : ''}${kinOf(s, leg(s, c)) ? '. He is your kinsman: stress +10 if he dies' : ''}`,
        effect: (s, c) => {
          const l = leg(s, c);
          const br = breach(s, l.id, 'you left him to die');
          if (chance(s, 0.5)) { killPerson(s, l, `, cut off with his ${units(s)}`, false); return fx.join(`By dark the shouting on the ridge has stopped. ${shortName(l)} died with his men`, br, holdLine(s), kinOf(s, l) ? fx.stress(s, 10) : ''); }
          addOpinion(l, -40, 'You left him to die on the ridge');
          return fx.join(`At midnight ${shortName(l)} walks into camp with a third of his men, and will not look at you`, br, holdLine(s));
        } },
    ],
  },
  legate_victory: {
    id: 'legate_victory', image: '🦅', title: (s, c) => `${shortName(leg(s, c))} Attacks Without Orders`, valid,
    text: (s, c) => `A rider comes in at a gallop. Your legate ${shortName(leg(s, c))}, without waiting for your orders, has fallen on ${String(c.target)} with two ${units(s)}, and taken it. The men are cheering him in the camp. Now you must write your dispatch to the Senate, and say whose victory this was.`,
    options: [
      { label: 'Give him the credit in your dispatch, by name.', hint: () => 'His opinion +20; his house +15; dignitas +1 for generosity',
        effect: (s, c) => { const l = leg(s, c); addOpinion(l, 20, 'You credited him by name in your dispatch'); addRelation(s, l.familyId, 15); const f = l.fatherId ? s.people[l.fatherId] : undefined; return fx.join(`The Senate reads ${shortName(l)}'s name aloud${f?.alive && f.senator && !f.exiled && f.id !== s.playerId ? '. His father weeps in the Curia' : ', and his friends see to it that the Forum hears it too'}`, fx.dignitas(s, 1)); } },
      { label: 'Report it as your own victory.', hint: () => 'Dignitas +5; his opinion −25, and he will remember whose glory it was',
        effect: (s, c) => { addOpinion(leg(s, c), -25, 'You took the credit for his victory'); return fx.join('Your dispatch tells of a stroke planned by the general and carried out by his officers', fx.dignitas(s, 5)); } },
      { label: 'Reprimand him for acting without orders.', hint: () => 'Legions\' loyalty +3 for discipline; his opinion −10',
        effect: (s, c) => { addOpinion(leg(s, c), -10, 'You reprimanded him for his victory'); return fx.join('You praise the result and reprimand the man in front of the officers. Discipline is the army', loyalty(s, 3)); } },
    ],
  },
  legate_blunder: {
    id: 'legate_blunder', image: '⚔', title: (s, c) => `${shortName(leg(s, c))}'s Rashness`, valid,
    text: (s, c) => `Your legate ${shortName(leg(s, c))}, without waiting for orders, attacked ${String(c.target)}, and was beaten off with the loss of a ${unit(s)}. The survivors are back in camp with their wounded, and the whole army knows whose fault it was.`,
    options: [
      { label: 'Cashier him and send him home.', hint: () => 'He leaves your staff; his house −20; legions\' loyalty +4',
        effect: (s, c) => { const l = leg(s, c); const cmd = s.player.command!; cmd.staff = (cmd.staff ?? []).filter((id) => id !== l.id); addRelation(s, l.familyId, -20); addOpinion(l, -30, 'You cashiered him'); return fx.join(`${shortName(l)} rides for the coast without his command`, loyalty(s, 4), 'his house −20'); } },
      { label: 'Cover for him in your dispatch.', hint: () => 'His opinion +25; 30% the truth reaches Rome: dignitas −4',
        effect: (s, c) => { addOpinion(leg(s, c), 25, 'You covered for his blunder'); return chance(s, 0.3) ? fx.join('A tribune writes home what really happened', fx.dignitas(s, -4)) : 'Your dispatch tells of a reconnaissance in force. No one asks more'; } },
      { label: 'Let him earn it back: give him the flank in the next battle.', hint: (s, c) => `His opinion +10; next battle, his flank march is likelier (+10%: ${pct(Math.min(0.95, 0.3 + stat(leg(s, c), 'martial') * 0.04 + 0.1))}); legions' loyalty −2`,
        effect: (s, c) => { const l = leg(s, c); addOpinion(l, 10, 'You gave him a chance to redeem himself'); s.sflags.legateRedeem = l.id; addBond(s, 'fides', l.id, 'you gave him a chance to redeem himself'); return fx.join(`${shortName(l)} swears he will not fail you again`, loyalty(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
