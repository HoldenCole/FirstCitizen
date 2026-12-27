// Altercatio: the exchange after a speech. In the Senate a speech could be answered at once, and the sharpest
// moments of a debate were these exchanges: Cicero and Clodius trading insults about his house and her sister;
// Cato talking out the day. Your opponent attacks in one of three ways, and each has its answer: wit is met with
// gravity, a point of fact with a better fact, a threat with ridicule. The right answer is shown by what he does;
// the odds of each reply are on its button.
import { inRomeNow } from './presence';
import type { Faction, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp, pick } from './rng';
import { addOpinion, player, shortName, stat, wearsPurple } from './util';
import * as fx from './effects';

export type Style = 'wit' | 'fact' | 'fear';
export type Reply = 'gravity' | 'detail' | 'ridicule';
export const ANSWERS: Record<Style, Reply> = { wit: 'gravity', fact: 'detail', fear: 'ridicule' };
const FACTIONS: Faction[] = ['optimates', 'moderates', 'populares'];
export const SHIFT = 0.05;

const LINES: Record<Style, string[]> = {
  wit: [
    '"My colleague speaks so finely of the ancestors. A pity none of his own sat in this House."',
    '"He has borrowed his argument the way he borrows everything else: from his creditors."',
    '"I would answer him, Fathers, but I never argue with a man while he is still drunk."',
  ],
  fact: [
    '"Let him tell the House what the grain cost in the year he proposes to repeat. I have the figures."',
    '"Three times this measure has been tried. Three times it failed. Does he know when, or why?"',
    '"He says the treasury can bear it. The treasury\'s own clerks say otherwise, and I have their accounts here."',
  ],
  fear: [
    '"Remember the Gracchi, Fathers. Remember what follows when men speak like this to the mob."',
    '"Pass this, and the next voice you hear in this House will be the crowd\'s, at the doors."',
    '"There are armies in Italy that would welcome this precedent. Ask yourselves whose."',
  ],
};
// when you spoke against his motion, he defends it: the lines turn round
const DEFENCE: Record<'fact' | 'fear', string[]> = {
  fact: [
    '"He says it cannot work. Let him name the year it was tried and failed. He cannot, because it never was."',
    '"Three harvests short in five years, Fathers. I have the figures from Ostia. What has he?"',
    '"He says the treasury cannot bear it. The treasury\'s own clerks say it can, and I have their accounts here."',
  ],
  fear: [
    '"He tells you to fear the crowd. I tell you the crowd is at the doors because this House did nothing."',
    '"Refuse this, and the next man to offer it will not come to the Senate first. He will go where he is listened to."',
    '"There are armies in Italy that would be glad to see this House refuse. Ask yourselves whose."',
  ],
};
/** His line, fitted to which side you took and to your family: the jibe at your ancestors only lands on a new man. */
export function lineFor(s: GameState, style: Style, stance: string, n: number): string {
  const i = n % 3;
  if (style === 'wit' && i === 0 && s.families[s.playerFamilyId].prestige >= 25) return '"My colleague speaks so finely of the ancestors. A pity he is the first of them to bore this House."';
  if (style !== 'wit' && stance === 'against') return DEFENCE[style][i];
  return LINES[style][i];
}
const REPLY: Record<Reply, { label: string; stat: 'oratory' | 'learning' | 'intrigue' }> = {
  gravity: { label: 'Answer with gravity: ignore the jibe and speak to the House.', stat: 'oratory' },
  detail: { label: 'Answer with the facts: dates, sums, names.', stat: 'learning' },
  ridicule: { label: 'Answer with ridicule: make the House laugh at him.', stat: 'intrigue' },
};
/** Chance a reply lands: the matching answer to his style is far likelier. */
export function replyChance(s: GameState, style: Style, r: Reply): number {
  return clamp(0.25 + stat(player(s), REPLY[r].stat) * 0.03 + (ANSWERS[style] === r ? 0.25 : 0), 0.08, 0.92);
}

/** After your speech: someone on the other side may rise to answer it (called from engine/senate.ts speak). */
export function opponentFor(s: GameState, stance: 'for' | 'against', st: Record<Faction, number>, proposerId: string): Person | undefined {
  if (stance === 'against') { const p = s.people[proposerId]; if (p?.alive && p.id !== s.playerId) return p; }
  const dir = stance === 'for' ? 1 : -1;
  const opp = FACTIONS.filter((f) => st[f] * dir < -0.1);
  if (!opp.length) return undefined;
  // who has spoken in this debate stands where he spoke: first the men who are against you, and never one who is with you (R837)
  const spoke = (p: Person) => s.senate.motion?.debate?.find((d) => d.speakerId === p.id)?.stance, rank = (p: Person) => (spoke(p) ? 0 : 1);
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && inRomeNow(s, p) && (spoke(p) ? spoke(p) !== stance : opp.includes(p.faction)))
    .sort((a, b) => rank(a) - rank(b) || b.dignitas - a.dignitas)[0];
}
export const styleFor = (s: GameState): Style => pick(s, ['wit', 'fact', 'fear'] as Style[]);

function answer(s: GameState, c: Record<string, unknown>, r: Reply): string {
  const m = s.senate.motion; const o = s.people[String(c.oid)];
  const style = String(c.style) as Style;
  const dir = c.stance === 'for' ? 1 : -1;
  const ok = fx.roll(s, replyChance(s, style, r));
  if (m) for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + dir * (ok ? SHIFT : -SHIFT * 0.8), 0.01, 0.99);
  if (ok) { addOpinion(o, -5, 'you bested him in the House'); return fx.join({ gravity: 'You let the jibe fall to the floor and go on as if he had not spoken. The older men approve.', detail: 'You give the year, the price, the consul\'s name. He has no answer.', ridicule: 'One line, and the benches are laughing at him. He sits down red to the ears.' }[r], fx.dignitas(s, 2), `The House moves your way (each side ${dir > 0 ? '+' : '−'}${Math.round(SHIFT * 100)}% for the motion).`); }
  return fx.join({ gravity: 'Your solemnity reads as having no answer.', detail: 'You reach for a figure and get it wrong. He corrects you, politely.', ridicule: 'Your joke falls flat; his lands.' }[r], fx.dignitas(s, -2), `The House moves against you (each side ${dir > 0 ? '−' : '+'}${Math.round(SHIFT * 80)}% for the motion).`);
}

const EV: Record<string, EventDef> = {
  altercatio: {
    id: 'altercatio', image: '🗣', title: (s, c) => `${shortName(s.people[String(c.oid)])} Rises to Answer`,
    text: (s, c) => { const o = s.people[String(c.oid)]; const style = String(c.style) as Style; return `You have hardly sat down when ${shortName(o)} is on his feet, ${style === 'wit' ? 'smiling' : style === 'fact' ? 'holding a sheaf of tablets' : 'grave as a funeral'}.\n\n${c.said ? `"${c.said}"` : lineFor(s, style, String(c.stance), Number(c.line))}\n\nThe House turns to see how you will answer.`; },
    valid: (s, c) => !!s.senate.motion && !!s.people[String(c.oid)]?.alive,
    options: (['gravity', 'detail', 'ridicule'] as Reply[]).map((r) => ({
      label: REPLY[r].label,
      hint: (s: GameState, c: Record<string, unknown>) => `${REPLY[r].stat[0].toUpperCase() + REPLY[r].stat.slice(1)} ${Math.round(replyChance(s, String(c.style) as Style, r) * 100)}%: the House moves ${Math.round(SHIFT * 100)}% your way, dignitas +2, and his opinion −5; otherwise it moves ${Math.round(SHIFT * 80)}% against you and dignitas −2`,
      effect: (s: GameState, c: Record<string, unknown>) => answer(s, c, r),
    })).concat([{ label: 'Let it pass.', hint: () => 'Nothing changes', effect: () => 'You do not dignify it with an answer. Some think that wise.' } as never]),
  },
};
Object.assign(EVENTS, EV);
