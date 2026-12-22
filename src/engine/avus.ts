// The grandfather. Roman boys learned the mos maiorum at an old man's knee: the elder Cato taught his own son his
// letters, the law and to swim the Tiber (Plutarch, Cato 20), and the young Cicero was put in the care of the old
// augur Scaevola. Senators took their sons to the Senate door to hear the debates (Gellius 1.23). What you teach
// your son's son now is what the house will know when it is his.
import type { GameState, Person, StatKey } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';
import { age, player, shortName } from './util';

const taught = (s: GameState) => (s.sflags.avusTaught ?? '').split(',').filter(Boolean);
export function grandsons(s: GameState): Person[] {
  const pc = player(s);
  return pc.childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && c.gender === 'm')
    .flatMap((c) => c.childrenIds.map((id) => s.people[id]))
    .filter((g): g is Person => !!g?.alive && g.gender === 'm' && age(s, g) >= 6 && age(s, g) <= 12 && !taught(s).includes(g.id));
}

export function avusMonthly(s: GameState): void {
  const pc = player(s);
  if (!aetasQuiet(s) || s.gameOver || s.pending.length || pc.exiled || age(s, pc) < 55) return;
  if (s.flags.avusAt !== undefined && s.stats.monthsPlayed - s.flags.avusAt < 24) return;
  const gs = grandsons(s);
  if (!gs.length || !chance(s, 0.03)) return;
  s.flags.avusAt = s.stats.monthsPlayed;
  const g = pick(s, gs);
  s.sflags.avusTaught = [...taught(s), g.id].join(',');
  s.pending.push({ eventId: 'avus_knee', ctx: { pid: g.id } });
}

const G = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const teach = (s: GameState, c: Record<string, unknown>, k: StatKey, n: number) => { const g = G(s, c); g.stats[k] = Math.min(25, g.stats[k] + n); return `${shortName(g)}'s ${k} +${n}`; };
const best = (s: GameState): StatKey => (['oratory', 'martial', 'intrigue', 'stewardship', 'learning'] as StatKey[]).sort((a, b) => player(s).stats[b] - player(s).stats[a])[0];

const EV: Record<string, EventDef> = {
  avus_knee: {
    id: 'avus_knee', image: '👴', title: (s, c) => `${shortName(G(s, c))} at your knee`,
    valid: (s, c) => !!G(s, c)?.alive,
    text: (s, c) => `Your grandson ${shortName(G(s, c))}, ${age(s, G(s, c))} years old, has taken to following you about the house. His father is busy with his own career; the boy wants to know what the masks in the atrium mean, why you limp in winter, and what the Senate does all day. You have more time than you used to.`,
    options: [
      { label: 'Teach him what you know best.', hint: (s, c) => `${shortName(G(s, c))}'s ${best(s)} +2 (your best skill); stress −3`,
        effect: (s, c) => fx.join(`Every afternoon for a winter you sit with him in the peristyle`, teach(s, c, best(s), 2), fx.stress(s, -3)) },
      { label: 'Take him to the Senate door to hear the debates.', hint: (s, c) => `${shortName(G(s, c))}'s oratory +1; his dignitas +3; your dignitas +1 (the house is seen to go on)`,
        effect: (s, c) => { const g = G(s, c); g.dignitas += 3; return fx.join(`He sits on the threshold of the Curia with the other senators' boys and hears a consul shouted down`, teach(s, c, 'oratory', 1), `${shortName(g)}'s dignitas +3`, fx.dignitas(s, 1)); } },
      { label: 'Teach him to swim the Tiber, as Cato did.', labelFn: (s) => (s.year >= -180 ? 'Teach him to swim the Tiber, as Cato did.' : 'Teach him to swim the Tiber.'), hint: (s, c) => `${shortName(G(s, c))}'s martial +1 and health +5; your health −2 (the river is cold)`,
        effect: (s, c) => { const g = G(s, c); g.health = Math.min(100, g.health + 5); return fx.join(`He swims the Tiber at the Campus, against the current, while you shout from the bank and then go in after him`, teach(s, c, 'martial', 1), `${shortName(g)}'s health +5`, fx.health(s, -2)); } },
      { label: 'Leave him to his tutors.', hint: () => 'No effect', effect: (s, c) => `You send ${shortName(G(s, c))} back to the schoolroom. There will be time later. There is less of it than you think.` },
    ],
  },
};
Object.assign(EVENTS, EV);
