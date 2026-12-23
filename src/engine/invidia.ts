// Invidia: in the Republic, standing too far above your peers was dangerous in itself. The Senate heaped honours on
// a man to mark him; his oldest friends found him too busy for them; the leading men dined together and agreed he
// must be cut down (as the boni did to Pompey, and Scipio Africanus's enemies to him). This module notices when your
// dignitas outruns the greatest man outside your house, and turns the envy into scenes. The Principate has its own
// envy (engine/amicusCaesaris.ts): Caesar's.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, addRelation, player, shortName } from './util';
import { bonds, dissolve } from './bonds';
import * as fx from './effects';

const peers = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
/** How far you stand above the greatest man outside your house: 1 = level with him. */
export function eminence(s: GameState): number {
  const top = Math.max(1, ...peers(s).map((p) => p.dignitas));
  return player(s).dignitas / top;
}
export const EMINENT = 1.3;
export const TOWERING = 1.6;
const since = (s: GameState, k: string) => s.stats.monthsPlayed - (s.flags[k] ?? -999);
const oldFriend = (s: GameState): Person | undefined => {
  const b = bonds(s).filter((x) => x.kind === 'amicitia' && x.broken === undefined && s.people[x.pid]?.alive && s.people[x.pid].opinion >= 0).sort((a, b) => a.since - b.since)[0];
  return b ? s.people[b.pid] : undefined;
};
const leaders = (s: GameState, n = 3): Person[] => peers(s).sort((a, b) => b.dignitas - a.dignitas).slice(0, n);
export const RECONCILE = 10_000;
// each time the Senate goes further: the statue, then the title, then something close to worship. Three at most.
const HONOURS = [
  'honours never given a living man: a gilded statue on the Rostra, a chair of state at the games, your name in the prayers.',
  'the title of Father of His Country, the right to wear triumphal dress at every festival, and a laurel wreath for life.',
  'that the month of your birth bear your name, that your image ride with the gods\' in the procession to the Circus, and that a priest be named for your genius.',
];
const honN = (s: GameState) => s.flags.invHonN ?? 0;

export function invidiaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || imperialNames(s) || pc.exiled || !pc.senator || s.pending.length || pc.dignitas < 200) return;
  const e = eminence(s);
  if (e < EMINENT) return;
  if (e >= TOWERING && since(s, 'invCoalAt') >= 60 && chance(s, 0.03)) { s.flags.invCoalAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'inv_coalition', ctx: { ids: leaders(s).map((p) => p.id).join(',') } }); return; }
  const f = oldFriend(s);
  if (f && s.player.inRome && since(s, 'invFriendAt') >= 36 && chance(s, 0.03)) { s.flags.invFriendAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'inv_friend', ctx: { pid: f.id } }); return; }
  if (s.player.inRome && honN(s) < HONOURS.length && since(s, 'invHonAt') >= 48 && chance(s, 0.03)) { s.flags.invHonAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'inv_honours', ctx: { by: pick(s, leaders(s, 5))?.id ?? '' } }); }
}

const EV: Record<string, EventDef> = {
  inv_honours: {
    id: 'inv_honours', image: '🏅', title: (s) => ['Honours Beyond Measure', 'Father of His Country?', 'Like a God'][honN(s)] ?? 'Honours Beyond Measure',
    text: (s, c) => { const p = s.people[String(c.by)]; return `${p ? shortName(p) : 'A senior senator'} moves that the Senate vote you ${HONOURS[honN(s)]} The vote will pass. Older men in the House watch you to see how much you will take. Honours heaped on a man are also a way of marking him.`; },
    options: [
      { label: 'Accept them all, with thanks.', hint: (s) => `Dignitas +15; the leading men resent you (each −${8 + 4 * honN(s)})`, effect: (s) => { const n = 8 + 4 * honN(s); s.flags.invHonN = honN(s) + 1; for (const p of leaders(s)) addOpinion(p, -n, 'honours above his station'); return fx.join('The gilded statue goes up beside the Rostra.', fx.dignitas(s, 15), 'The three greatest men in the House are each −8 towards you.'); } },
      { labelFn: (s) => ['Accept the statue, refuse the rest.', 'Accept the title, refuse the rest.', 'Accept the month, refuse the priest.'][honN(s)] ?? 'Accept a little, refuse the rest.', label: 'Accept a little, refuse the rest.', hint: () => 'Dignitas +6', effect: (s) => { s.flags.invHonN = honN(s) + 1; return fx.join('A bronze, not a gilded one. Men call it moderate.', fx.dignitas(s, 6)); } },
      { label: 'Refuse them all, like Cato.', labelFn: (s) => (s.year >= -183 ? 'Refuse them all, like Cato.' : 'Refuse them all.'), hint: () => 'Dignitas +3; Optimates +5; the leading men +5 each', effect: (s) => { s.flags.invHonN = honN(s) + 1; for (const p of leaders(s)) addOpinion(p, 5, 'refused honours'); return fx.join(s.year >= -183 ? '"I would rather men asked why Cato has no statue than why he has one."' : 'You thank the House, and ask it to spend the bronze on the walls.', fx.dignitas(s, 3), fx.standing(s, 'optimates', 5), 'The three greatest men in the House are each +5 towards you.'); } },
    ],
  },
  inv_friend: {
    id: 'inv_friend', image: '🍂', title: (s, c) => `${shortName(s.people[String(c.pid)])} Keeps Away`,
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${shortName(p)}, the oldest of your sworn friends, no longer comes to your morning door. His letters are short. A mutual friend says he tells people you have no time now for the men who helped you up, and that perhaps you were never as clever as Rome now thinks. It is envy, and it is also partly true.`; },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    options: [
      { label: 'Go to his house, as you used to.', hint: () => 'Influence −3 (your own business waits); his opinion +15', effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, 15, 'you came to him'); return fx.join('You dine alone together, and talk of your fathers. At the end he embraces you.', fx.influence(s, -3), `His opinion +15, now ${p.opinion}.`); } },
      { label: 'Lift him up: put your name behind his next campaign.', hint: () => 'Influence −6; his opinion +10; his house +8', effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, 10, 'you lifted him up'); addRelation(s, p.familyId, 8); return fx.join(`You let it be known that ${shortName(p)} is your choice for the next magistracy.`, fx.influence(s, -6), `His opinion +10; his house +8.`); } },
      { label: 'Let him drift.', hint: () => 'The friendship lapses (no breach of faith); his opinion −10', effect: (s, c) => { const p = s.people[String(c.pid)]; dissolve(s, p.id, 'amicitia'); addOpinion(p, -10, 'you let him go'); return `You stop writing. By spring you are men who nod to each other in the Forum. (Sworn friendship lapsed; his opinion −10)`; } },
    ],
  },
  inv_coalition: {
    id: 'inv_coalition', image: '🤝', title: () => 'The Leading Men Combine',
    text: (s, c) => { const ps = String(c.ids).split(',').map((id) => s.people[id]).filter(Boolean); return `${ps.map((p) => shortName(p)).join(', ')}: men who have hated each other for twenty years dined together last night. Your steward's cousin served at table. The talk was of you. One man in the Republic must not stand so far above the rest, they agreed, and whatever you propose next, they will oppose together.`; },
    options: [
      { label: 'Give a dinner of reconciliation.', hint: (s) => `−${RECONCILE.toLocaleString()} denarii; oratory check ${Math.round(fx.checkChance(s, 'oratory', 10) * 100)}%: each of them +10, or each −5`,
        blocked: (s) => (s.player.money < RECONCILE ? 'Not enough money' : null),
        effect: (s, c) => {
          const ps = String(c.ids).split(',').map((id) => s.people[id]).filter((p) => p?.alive);
          const ok = fx.roll(s, fx.checkChance(s, 'oratory', 10));
          for (const p of ps) addOpinion(p, ok ? 10 : -5, ok ? 'your dinner' : 'your clumsy dinner');
          return fx.join(fx.money(s, -RECONCILE), ok ? 'You flatter each in turn and ask their advice. They leave less sure of what they agreed.' : 'They eat your oysters and agree with each other all evening.', `Each of them ${ok ? '+10' : '−5'}.`);
        } },
      { label: 'Make yourself smaller for a while.', hint: () => 'Dignitas −10; each of them +5', effect: (s, c) => { for (const id of String(c.ids).split(',')) if (s.people[id]) addOpinion(s.people[id], 5, 'you stepped back'); return fx.join('You speak less in the House, decline a command, and are seen at your farm.', fx.dignitas(s, -10), 'Each of them +5.'); } },
      { label: 'Defy them before the people.', hint: () => 'Popularity +5; Optimates −8; each of them −10', effect: (s, c) => { for (const id of String(c.ids).split(',')) if (s.people[id]) addOpinion(s.people[id], -10, 'you defied them'); return fx.join('From the Rostra you tell the people who dined with whom, and why.', fx.popularity(s, 5), fx.standing(s, 'optimates', -8), 'Each of them −10.'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
