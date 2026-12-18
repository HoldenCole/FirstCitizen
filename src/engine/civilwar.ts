// Civil war beyond the battlefield: defections bought and sold, towns that must choose, neutrals
// squeezed by both sides — and after victory, proscription or clemency.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, shortName } from './util';
import { killPerson } from './family';
import * as fx from './effects';
import { dynastCivilHint, dynastCivilWar } from './dynastState';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** +1 when progress favours the player's side */
const mySign = (s: GameState) => (s.sflags.cwSide === 'rebel' ? 1 : s.sflags.cwSide === 'loyalist' ? -1 : 0);
const push = (s: GameState, d: number) => { s.flags.cwProgress = (s.flags.cwProgress ?? 0) + d * mySign(s); return `(War ${d >= 0 ? 'in your favour' : 'against you'} ${Math.abs(d)})`; };

/** The towns that had to choose in each age's civil war: Sulla's (Praeneste, Norba), Caesar's (Corfinium, Ariminum),
 *  the Perusine war, the year of the four emperors (Cremona, Narnia) and the wars of the third century (Aquileia). */
export function cwTowns(year: number): string[] {
  if (year < -70) return ['Praeneste', 'Norba', 'Capua', 'Volaterrae', 'Aesernia'];
  if (year < -45) return ['Ariminum', 'Corfinium', 'Brundisium', 'Arretium', 'Auximum', 'Iguvium'];
  if (year < 0) return ['Perusia', 'Sentinum', 'Nursia', 'Mutina'];
  if (year < 100) return ['Cremona', 'Placentia', 'Ticinum', 'Narnia', 'Interamna'];
  return ['Aquileia', 'Ravenna', 'Verona', 'Mediolanum', 'Cremona'];
}

export function civilWarMonthly(s: GameState): void {
  // a bid for the purple has its own scenes (engine/purple.ts): no war-progress events beside them
  if (s.era !== 'civil_war' || s.sflags.purple || s.pending.some((e) => e.eventId.startsWith('cw_'))) return;
  const side = s.sflags.cwSide;
  if (side === 'neutral' || side === 'undecided') {
    if (chance(s, 0.08)) s.pending.push({ eventId: 'cw_pressure', ctx: {} });
    return;
  }
  if (chance(s, 0.07)) {
    const staff = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.opinion < 20);
    const losing = (s.flags.cwProgress ?? 0) * mySign(s) < -20;
    if (staff.length && losing && chance(s, 0.5)) s.pending.push({ eventId: 'cw_legate_wavers', ctx: { pid: pick(s, staff).id } });
    else s.pending.push({ eventId: 'cw_defector', ctx: {} });
  } else if (chance(s, 0.05)) {
    // a town on your line of march needs an army of yours on the march (consultant review 28)
    const town = pick(s, cwTowns(s.year));
    if (s.player.command) s.pending.push({ eventId: 'cw_town', ctx: { town } });
  }
}

/** The senators who fought against the winner. */
function vanquished(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion < 0)
    .sort((a, b) => a.opinion - b.opinion).slice(0, 6);
}

const CW_EVENTS: Record<string, EventDef> = {
  cw_defector: {
    id: 'cw_defector', image: '🤝', title: () => 'A Legion for Sale',
    text: () => 'A legate of the other side sends a freedman by night: his legion will come over to you, for a price, and his debts paid.',
    valid: (s) => s.era === 'civil_war',
    options: [
      { label: 'Pay him.', hint: () => '−120,000 · war +12', blocked: (s) => (s.player.money < 120_000 ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -120_000), 'The legion marches into your camp with its eagle.', push(s, 12)) },
      { label: 'Promise him everything after the victory.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: he believes you (war +8); otherwise the legion stays where it is`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 8)) ? fx.join('He believes you.', push(s, 8)) : 'He wanted gold, not promises. The legion stays where it is.') },
      { label: 'Refuse: a man who betrays once will betray twice.', hint: () => 'Dignitas +3', effect: (s) => fx.dignitas(s, 3) },
    ],
  },
  cw_legate_wavers: {
    id: 'cw_legate_wavers', image: '🗡', title: (s, c) => `${shortName(s.people[String(c.pid)])} Wavers`,
    text: (s, c) => `Your legate ${shortName(s.people[String(c.pid)])} has been writing to the enemy. The war is going badly, and he is thinking of his own neck.`,
    valid: (s, c) => s.era === 'civil_war' && !!s.people[String(c.pid)]?.alive,
    options: [
      { label: 'Confront him and appeal to his honour.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: he swears himself to you again (his opinion +20); otherwise he rides off to the enemy (war −10, his opinion −30)`, effect: (s, c) => {
        const p = s.people[String(c.pid)];
        if (fx.roll(s, fx.checkChance(s, 'oratory', 8))) { addOpinion(p, 20); return `${shortName(p)} weeps and swears himself to you again.`; }
        const cmd = s.player.command;
        if (cmd) cmd.staff = (cmd.staff ?? []).filter((x) => x !== p.id);
        addOpinion(p, -30);
        return fx.join(`${shortName(p)} rides off to the enemy with his cohorts.`, push(s, -10));
      } },
      { label: 'Have him arrested.', hint: () => 'Loyalty −5; his house −20', effect: (s, c) => { const cmd = s.player.command; if (cmd) { cmd.staff = (cmd.staff ?? []).filter((x) => x !== String(c.pid)); cmd.loyalty = clamp(cmd.loyalty - 5, 0, 100); } addRelation(s, s.people[String(c.pid)].familyId, -20); return 'He goes to Rome in chains. His house will not forget.'; } },
      { label: 'Let him go — and save your breath.', hint: () => 'War −6', effect: (s) => push(s, -6) },
    ],
  },
  cw_town: {
    id: 'cw_town', image: '🏰', title: (_s, c) => `${c.town} Shuts Its Gates`,
    text: (_s, c) => `The council of ${c.town} has closed its gates against both armies and says it will wait to see who wins. It sits on your line of march.`,
    valid: (s) => s.era === 'civil_war' && !!s.player.command,
    options: [
      { label: 'Storm it as a warning to others.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 7))}: the town falls and others open their gates (war +8, popularity −3); otherwise the assault fails (war −5)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 7)) ? fx.join('The town falls; others open their gates in a hurry.', fx.popularity(s, -3), push(s, 8)) : fx.join('The assault fails under the walls.', push(s, -5))) },
      { label: 'Offer the town your protection.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: the gates open and the town feeds your men (dignitas +5, war +5); otherwise they keep the gates shut`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? fx.join('The gates open, and the town feeds your men.', fx.dignitas(s, 5), push(s, 5)) : 'They thank you politely and keep the gates shut.') },
      { label: 'March round it.', hint: () => 'Nothing', effect: () => 'You lose a few days.' },
    ],
  },
  cw_pressure: {
    id: 'cw_pressure', image: '⚖', title: () => 'No Neutrals',
    text: (s) => `Agents of both ${shortName(s.people[s.sflags.cwRebel])} and the consuls visit your house. "He who is not with us," says one, "is against us." The other only looks at your strongroom.`,
    valid: (s) => s.era === 'civil_war',
    options: [
      { label: 'Declare for the Senate.', hint: (s) => `Optimates +8; ${shortName(s.people[s.sflags.cwRebel])} −30${dynastCivilHint(s, 'loyalist')}`, effect: (s) => { const dl = dynastCivilWar(s, 'loyalist'); s.sflags.cwSide = 'loyalist'; addOpinion(s.people[s.sflags.cwRebel], -30); return fx.join(fx.standing(s, 'optimates', 8), dl); } },
      { label: `Declare for the march on Rome.`, hint: (s) => `Optimates −10; populares +5; ${shortName(s.people[s.sflags.cwRebel])} +30${dynastCivilHint(s, 'rebel')}`, effect: (s) => { const dl = dynastCivilWar(s, 'rebel'); s.sflags.cwSide = 'rebel'; addOpinion(s.people[s.sflags.cwRebel], 30); return fx.join(fx.standing(s, 'optimates', -10), fx.standing(s, 'populares', 5), dl); } },
      { label: 'Pay both, and stay home.', hint: () => '−10% of your money', effect: (s) => fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.1)) },
    ],
  },
  proscriptions: {
    id: 'proscriptions', image: '📜', title: () => 'The Lists',
    text: (s) => `Victory. Now the question every victor in a civil war must answer: what to do with the men who fought against you? Your friends are drawing up lists. ${vanquished(s).length} leading senators are within your reach.`,
    options: [
      { label: 'Post the lists: proscribe your enemies.', hint: (s) => `${vanquished(s).length} men die; a quarter of each house's wealth is yours; their houses −60; optimates −20; stress +8; stability −6; the Senate's favour −15`, effect: (s) => {
        const vs = vanquished(s);
        let take = 0;
        for (const p of vs) { const f = s.families[p.familyId]; const t = Math.round(f.wealth * 0.25); f.wealth -= t; take += t; addRelation(s, p.familyId, -60); killPerson(s, p, ', proscribed'); }
        s.world.stability = clamp(s.world.stability - 6, 0, 100);
        if (s.flags.senateFavour !== undefined) s.flags.senateFavour = clamp(s.flags.senateFavour - 15, 0, 100);
        return fx.join(`${vs.length} men die; their estates are sold at auction to your friends.`, fx.money(s, take), fx.standing(s, 'optimates', -20), fx.stress(s, 8), '(Stability −6)');
      } },
      { label: 'Clemency: pardon them all.', hint: (s) => `Dignitas +30; optimates +8; ${vanquished(s).length} pardoned men +25 each; the Senate's favour +10; pardoned men may plot`, effect: (s) => {
        for (const p of vanquished(s)) addOpinion(p, 25);
        s.flags.clemency = 1;
        if (s.flags.senateFavour !== undefined) s.flags.senateFavour = clamp(s.flags.senateFavour + 10, 0, 100);
        return fx.join('You raise your enemies from their knees. Rome marvels.', fx.dignitas(s, 30), fx.standing(s, 'optimates', 8));
      } },
      { label: 'Punish only the ringleaders.', hint: (s) => { const vs = vanquished(s).slice(0, 2); return `${vs.length ? `${vs.map((p) => shortName(p)).join(' and ')} executed (their houses −40); ` : ''}dignitas +8`; }, effect: (s) => {
        const vs = vanquished(s).slice(0, 2);
        for (const p of vs) { addRelation(s, p.familyId, -40); killPerson(s, p, ', executed after the civil war'); }
        return fx.join(`${vs.map((p) => shortName(p)).join(' and ') || 'No one'} pay${vs.length === 1 ? 's' : ''} with their lives; the rest are spared.`, fx.dignitas(s, 8));
      } },
    ],
  },
};

Object.assign(EVENTS, CW_EVENTS);
