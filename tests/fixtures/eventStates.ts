// The states the sweep of every event runs in (tests/allEvents.test.ts). allEvents.json holds one recipe for each event:
// the year, the man's standing, the flags and the people the scene reads, taken from a state in which the game itself
// queued it (or, for the rarest, from one built through the scene's own trigger). build() lays a recipe over a new game.
import { createNewGame } from '../../src/engine/newgame';
import { addYears, yearsBetween } from '../../src/engine/util';
import type { Family, GameState, Person } from '../../src/engine/types';

type Bag = Record<string, unknown>;
export interface Recipe {
  id: string; sc: string; y: number;
  /** the scene's own context */
  c: Record<string, string | number>;
  /** what differs from the new game, laid over it key by key (null: removed) */
  d: Bag;
  /** the man himself, and the people and houses the scene needs */
  me: Bag; pl: Bag[]; fam: Bag[];
}
const PERSON = { praenomen: 'Lucius', nomen: 'Vibius', gender: 'm', alive: true, faction: 'moderates', dignitas: 40, health: 85, opinion: 10, ambition: 0.5, senator: false, birthMonth: 0 };
const STATS = { oratory: 8, martial: 8, intrigue: 8, stewardship: 8, learning: 8 };

const cache: Record<string, string> = {};
function base(sc: string, year: number, background: string): GameState {
  const s = JSON.parse(cache[`${sc} ${background}`] ??= JSON.stringify(createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed: 5, scenario: sc } as Parameters<typeof createNewGame>[0]))) as GameState;
  const d = yearsBetween(s.year, year);
  for (const p of Object.values(s.people)) {
    p.birthYear = addYears(p.birthYear, d);
    for (const o of p.offices) o.year = addYears(o.year, d);
  }
  s.year = year;
  s.pending = []; s.log = [];
  return s;
}
const plain = (v: unknown): v is Bag => typeof v === 'object' && v !== null && !Array.isArray(v);
function lay(o: Bag, over: Bag): void {
  for (const [k, v] of Object.entries(over)) {
    if (v === null) delete o[k];
    else if (plain(v) && plain(o[k])) lay(o[k], v);
    else o[k] = v;
  }
}

/** `background`: the birth of the man it is laid over (tests/r611.test.ts lays each scene over all of them). */
export function build(recipe: Recipe, background = 'nobilis'): GameState {
  const s = base(recipe.sc, recipe.y, background);
  const nomen: Record<string, string> = Object.fromEntries(Object.values(s.families).map((f) => [f.nomen, f.id]));
  // "@me" and "@fam" are the man and his house; "@f:Cornelius" is a house of the new game, by its name,
  // and "@w:hannibal" a war of it, whatever number it has been given
  const r = JSON.parse(JSON.stringify(recipe).replace(/@me\b/g, s.playerId).replace(/@fam\b/g, s.playerFamilyId)
    .replace(/@f:([A-Z][a-z]+)/g, (_m, n: string) => nomen[n] ?? s.playerFamilyId)
    .replace(/@w:([a-z]+)/g, (_m, n: string) => s.world.wars.find((w) => w.hist === n)?.id ?? 'w0')) as Recipe;
  for (const f of r.fam) s.families[String(f.id)] = { relation: 0, prestige: 40, isPlayer: false, ...f } as unknown as Family;
  // the famous men the scene brings with it stand in for the new game's own
  const famous = new Set(r.pl.map((p) => p.hist).filter(Boolean));
  for (const p of Object.values(s.people)) if (famous.has(p.hist)) delete p.hist;
  for (const p of r.pl) s.people[String(p.id)] = { ...PERSON, stats: { ...STATS }, traits: [], childrenIds: [], offices: [], ...p } as unknown as Person;
  // a scene of the years after the Ides belongs to a game in which the dictator died on them (engine/timeline.ts idesCame)
  if (recipe.y > -44) for (const p of Object.values(s.people)) if (p.hist === 'caesar' && !r.pl.some((x) => x.id === p.id)) { p.alive = false; p.deathYear = -44; }
  s.people[s.playerId].childrenIds = [];
  lay(s.people[s.playerId] as unknown as Bag, r.me);
  lay(s as unknown as Bag, r.d);
  s.pending = [{ eventId: r.id, ctx: r.c }];
  return s;
}
