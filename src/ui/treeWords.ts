// Who each face in the family tree is (R710): the widow of the man before you has a name for what she is, and the father and
// grandfather of the first head of a house stand above him, though nobody in the game ever met them. Pure; ui/familyTree.tsx.
import type { GameState, Person } from '../engine/types';
import { relationLabel } from '../engine/family';
import { steady } from '../engine/intima';
import { PRAENOMINA_M } from '../data/names';

/** The men of his line beyond his grandfather, whom relationLabel calls only kinsmen. */
export function forefather(s: GameState, p: Person): string | undefined {
  let at: Person | undefined = s.people[s.playerId];
  for (let n = 0; at && n < 30; n++) {
    if (at.id === p.id && n > 2) return n === 3 ? 'great-grandfather' : 'forefather';
    at = s.people[at.adoptedBy ?? at.fatherId ?? ''];
  }
  return undefined;
}
/** What he or she is to you. `mate`: the man of the house beside whom she stands. */
export function treeRole(s: GameState, p: Person, mate?: string): string {
  const me = s.people[s.playerId];
  if (p.id === me.id) return 'you';
  if (mate === me.id && me.spouseId !== p.id) return `former ${p.gender === 'f' ? 'wife' : 'husband'}`;
  const own = forefather(s, p) ?? relationLabel(s, p);
  const him = s.people[mate ?? ''] ?? (s.sflags.heresWidow === p.id ? s.people[s.sflags.heresOf ?? ''] : undefined);
  // a word of blood is hers before a word of marriage: a mother is a mother, whoever's widow she is
  if (p.gender !== 'f' || !him || him.id === me.id || !['stepmother', 'kinswoman'].includes(own)) return own;
  const tie = forefather(s, him) ?? relationLabel(s, him);
  if (tie === 'kinsman') return own;
  if (s.flags[`divorced_${him.id}_${p.id}`]) return `${tie}'s former wife`;
  return him.alive || (p.deathYear !== undefined && him.deathYear !== undefined && p.deathYear < him.deathYear) ? `${tie}'s wife` : `${tie}'s widow`;
}

export const GHOST = 'avus_';
/** The same game with the first head's father and grandfather in it, for the drawing only. A freedman had no father in law,
 *  and none is made up for him; the man who begins as a senator's heir has his father already. */
export function withForefathers(s: GameState): GameState {
  let top: Person | undefined = s.people[s.playerId];
  const been = new Set<string>();
  for (;;) { const f: Person | undefined = top && s.people[top.adoptedBy ?? top.fatherId ?? '']; if (!top || !f || been.has(f.id)) break; been.add(f.id); top = f; }
  if (!top || !top.praenomen || top.gender !== 'm' || top.familyId !== s.playerFamilyId || s.sflags.background === 'libertus') return s;
  const people = { ...s.people }, man = (n: number, son: Person, kids: string[], wife?: string): Person => ({
    ...son, id: `${GHOST}${n}`, praenomen: PRAENOMINA_M[Math.floor(steady(s.seed, 'avus', n) * 6)], styled: undefined, birthYear: son.birthYear - 26 - Math.floor(steady(s.seed, 'anni', n) * 9), alive: false, deathYear: undefined, diedMonth: undefined,
    traits: [], offices: [], currentOffice: undefined, senator: false, spouseId: wife, fatherId: undefined, motherId: undefined, adoptedBy: undefined, childrenIds: kids, opMods: undefined, deeds: undefined, look: undefined, exiled: undefined,
  });
  const mum = s.people[top.motherId ?? ''], kids = [top.id, ...(mum?.childrenIds ?? []).filter((id) => id !== top!.id && s.people[id]?.familyId === top!.familyId && !s.people[id].fatherId)];
  const father = man(1, top, kids, mum?.id);
  for (const id of kids) people[id] = { ...people[id], fatherId: father.id };
  people[father.id] = father;
  if (s.sflags.background !== 'heir') { const old = man(2, father, [father.id]); people[old.id] = old; father.fatherId = old.id; }
  return { ...s, people };
}
