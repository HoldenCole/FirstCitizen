// Late life for a man who has held high office. Young nobles ask to attach themselves to him and learn the
// Forum (the tirocinium fori, as Cicero learned from Scaevola). Great houses bring him their quarrels to judge.
// The pupils become senators who remember who taught them; the judgments make and lose friends.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { clericHouse } from '../data/contemporaries';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, gentes, player, rankOf, shortName, stat } from './util';
import { aetasQuiet } from './oldAgeState';
import { tellIndex } from './told';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const isElder = (s: GameState) => { const pc = player(s); return age(s, pc) >= 50 && rankOf(s, pc) >= 3 && !pc.exiled && s.player.inRome && !(imperialNames(s) && s.princepsId === s.playerId); };
const splitChance = (s: GameState) => clamp(0.35 + stat(player(s), 'oratory') * 0.025 + stat(player(s), 'learning') * 0.015, 0.1, 0.9);

/** Months between two quarrels brought to him. */
export const ARBITER_REST = 24;
/** What two houses fall out over: each is heard once before any comes back (told.ts). */
export const QUARRELS = [
  'a boundary between two estates in Campania', 'a dowry that was never returned after a divorce', 'water rights on an aqueduct branch', 'the inheritance of a childless uncle',
  'a party wall that leans, and which of them is to prop it', 'a right of way to a family tomb that lies on the other\'s land', 'a betrothal broken off a month before the wedding',
  'a slave whom each of them says he bought', 'a loan between two dead men, of which only half the tablets can be found', 'a wood on the Alban hills, and who has been felling it',
  'a ship they owned in common, and a cargo that only one of them was paid for', 'the bringing up of an orphan who is cousin to both', 'an insult at a funeral, which has already cost one man an ear',
  'an altar that both of them say their grandfathers set up',
] as const;
const wasConsul = (s: GameState) => player(s).offices.some((o) => o.office === 'consul');

export function elderMonthly(s: GameState): void {
  if (!aetasQuiet(s) || s.gameOver || s.pending.length || !isElder(s) || s.month % 4 !== 1 || !chance(s, 0.3)) return;
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && !clericHouse(f) && f.headId && s.people[f.headId]?.alive);
  const youth = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && age(s, p) >= 16 && age(s, p) <= 19 && s.flags[`pupilAsked_${p.id}`] === undefined);
  if (youth.length && chance(s, 0.5)) { s.pending.push({ eventId: 'elder_pupil', ctx: { pid: pick(s, youth).id } }); return; }
  if (new Set(houses.map((x) => x.nomen)).size >= 2 && s.stats.monthsPlayed - (s.flags.told_arbiterAt ?? -1e6) >= ARBITER_REST) {
    const a = pick(s, houses); const b = pick(s, houses.filter((x) => x.nomen !== a.nomen));
    s.pending.push({ eventId: 'elder_arbiter', ctx: { a: a.id, b: b.id, what: QUARRELS[tellIndex(s, 'arbiter', QUARRELS.map((_, i) => i))] } });
    s.flags.told_arbiterAt = s.stats.monthsPlayed;
  }
}

const EV: Record<string, EventDef> = {
  elder_pupil: {
    id: 'elder_pupil', image: '📜', title: (s, c) => `${shortName(s.people[String(c.pid)])} Asks to Learn`,
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${shortName(p)} of the ${gentes(s.families[p.familyId].nomen)}, ${age(s, p)} and not long in the toga of manhood, has been brought by his father. He asks to attach himself to you for a year: to follow you to ${player(s).senator ? 'the Forum, the courts and the Senate' : 'the Forum and the courts'}, and learn how a Roman is made${s.year >= -62 ? ', as Cicero learned from Scaevola the augur' : ', as young men have always learned from their elders'}.`; },
    options: [
      { label: 'Take him on. Teach him everything.', hint: () => 'Stress +3; he will be your man for life (opinion +40); his house +10; once he sits in the Senate he helps you at elections (+1 each, up to 3)', effect: (s, c) => { const p: Person = s.people[String(c.pid)]; s.flags[`pupil_${p.id}`] = s.year; s.flags[`pupilAsked_${p.id}`] = s.year; addOpinion(p, 40, 'You taught him the Forum'); addRelation(s, p.familyId, 10); s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} took ${shortName(p)} as his pupil.`); return fx.join(`${shortName(p)} follows you everywhere for a year, taking notes`, fx.stress(s, 3), `his house +10`); } },
      { label: 'Decline politely. You are tired.', hint: () => 'His house −3', effect: (s, c) => { const p = s.people[String(c.pid)]; s.flags[`pupilAsked_${p.id}`] = s.year; addRelation(s, p.familyId, -3); return wasConsul(s) ? 'The father takes the boy to another consular.' : 'The father thanks you, and takes the boy to another house.'; } },
    ],
  },
  elder_arbiter: {
    id: 'elder_arbiter', image: '⚖', title: () => 'An Arbiter Is Needed',
    valid: (s, c) => !!s.families[String(c.a)] && !!s.families[String(c.b)],
    text: (s, c) => `The ${gentes(s.families[String(c.a)].nomen)} and the ${gentes(s.families[String(c.b)].nomen)} have quarrelled over ${c.what}. Rather than go to law, both have agreed to accept your judgment: ${wasConsul(s) ? "the word of an old consular is worth more than a praetor's verdict" : 'the word of a man who has sat on the tribunal himself, and wants nothing from either of them, is worth more than a verdict'}.`,
    options: [
      { label: 'Find for the first house.', labelFn: (s, c) => `Find for the ${gentes(s.families[String(c.a)].nomen)}.`, hint: () => 'That house +12, the other −10', effect: (s, c) => { addRelation(s, String(c.a), 12); addRelation(s, String(c.b), -10); return 'One house thanks you; the other leaves without a word.'; } },
      { label: 'Find for the second house.', labelFn: (s, c) => `Find for the ${gentes(s.families[String(c.b)].nomen)}.`, hint: () => 'That house +12, the other −10', effect: (s, c) => { addRelation(s, String(c.b), 12); addRelation(s, String(c.a), -10); return 'One house thanks you; the other leaves without a word.'; } },
      { label: 'Craft a settlement both can accept.', hint: (s) => `Your oratory and learning: ${pct(splitChance(s))} both houses +6 and dignitas +3; otherwise both −4`,
        effect: (s, c) => (chance(s, splitChance(s)) ? fx.join('Each side gets enough to save face. Rome talks of your wisdom', fx.dignitas(s, 3), (addRelation(s, String(c.a), 6), addRelation(s, String(c.b), 6), 'both houses +6')) : (addRelation(s, String(c.a), -4), addRelation(s, String(c.b), -4), 'Neither side accepts your compromise. Both houses −4.')) },
    ],
  },
};
Object.assign(EVENTS, EV);
