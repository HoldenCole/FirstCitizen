// The people an event is about, from its context, for the band of portraits over it (ui/App.tsx): named persons, the man
// of a named house, a courtier. The man of a house is the one the scene itself names: most scenes speak of the head of
// the house, but a dinner has the first of its men who is in Rome (presence.ts houseManInRome), and the picture showed
// one Claudius while the text spoke of another. Pure.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { courtier, type CourtRole } from './courtiers';
import { headOf } from './rivalState';
import { houseManInRome } from './presence';
import { shortName } from './util';

export function castOf(s: GameState, eventId: string, ctx: Record<string, string | number>): Person[] {
  const ev = EVENTS[eventId];
  let said: string | undefined;
  const text = () => (said ??= ev ? `${ev.title(s, ctx)} ${ev.text(s, ctx)}` : '');
  const out: Person[] = [];
  const add = (p?: Person) => { if (p && p.alive && p.id !== s.playerId && !out.some((q) => q.id === p.id)) out.push(p); };
  for (const [k, v] of Object.entries(ctx)) {
    if (typeof v !== 'string' || !v) continue;
    if (s.people[v]) add(s.people[v]);
    else if (s.families[v] && !s.families[v].isPlayer && /^(fam|second|a|b|house)$/.test(k)) {
      const men = [headOf(s, s.families[v]), houseManInRome(s, v)];
      add(men.find((p) => p && text().includes(shortName(p))) ?? men[0]);
    } else if (s.player.amor?.own && s.player.amor.id === v) add(s.player.amor.own.person); // a neighbour's daughter, who is in no register yet (amor.ts)
    else if (k === 'role') add(courtier(s, v as CourtRole));
  }
  return out.slice(0, 3);
}
