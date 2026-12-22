// R541c: the scenes fit the man (his house, his means, who serves him, his years, where he is); each age has its own
// patrons, callers and dinners; what one game has told waits in the next until the rest of the list has been heard.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { rulerWords } from '../src/engine/rulerWords';
import { abroad, hasFreedmen, hasLand, hasSlaves, hasSteward, houseHolds, houseKind } from '../src/engine/house';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];

/** What a text may not say of him, each with the man it would be wrong of. */
const WRONG: [string, RegExp, (s: GameState) => boolean][] = [
  ['an atrium', /\byour (?:own )?(?:atrium|peristyle|hall|courtyard|stables?)\b/i, (s) => houseKind(s) !== 'atrium'],
  ['a steward', /\byour (?:own )?steward\b/i, (s) => !hasSteward(s)],
  ['a doorkeeper', /\byour (?:own )?(?:door-?keeper|porter|nomenclator)\b/i, (s) => houseKind(s) !== 'atrium' && !hasSteward(s)],
  ['a litter', /\byour (?:own )?litter\b/i, (s) => houseKind(s) !== 'atrium'],
  ['a cook', /\byour (?:own )?cook\b/i, (s) => houseKind(s) !== 'atrium'],
  ['slaves', /\byour (?:own )?slaves?\b(?! (?:past|days|secretary))/i, (s) => !hasSlaves(s)],
  ['a freedman', /\byour freedm[ae]n (?:says|has|knows|hears|had|signs|writes)\b/i, (s) => !hasFreedmen(s)],
  ['a bailiff', /\byour (?:own )?bailiff\b/i, (s) => houseKind(s) !== 'atrium' && !hasLand(s)],
  ['a room up a stair', /\byour (?:own )?room is on\b|\byou are on the third floor\b|\byou have half a room\b|\bon your (?:own )?stair\b|\byour landlord\b|\byour one room\b/i, (s) => houseKind(s) === 'atrium'],
  ['a caller in his atrium', /\b(?:waits?|waiting|stands?) in your atrium\b/i, (s) => abroad(s)],
  ['too many years', /\byou (?:have|had) (?:\w+ ){0,4}for (?:fifteen|twenty|thirty|forty) years\b/i, (s) => s.year - s.people[s.playerId].birthYear < 30],
];
export function wrongOf(s: GameState, text: string, where: string): string[] {
  return WRONG.flatMap(([what, re, of]) => { const m = re.exec(text); return m && of(s) ? [`${where}: ${what}: "${text.slice(Math.max(0, m.index - 50), m.index + 60).replace(/\s+/g, ' ')}"`] : []; });
}

type Hero = 'poor' | 'noble' | 'freedman' | 'abroad' | 'indebted';
function as(s: GameState, h: Hero): GameState {
  const me = s.people[s.playerId], fam = s.families[s.playerFamilyId];
  if (h === 'noble') { s.player.money = Math.max(s.player.money, 200_000); s.player.properties.push({ id: 'prX', type: 'domus', name: '', condition: 80, boughtYear: s.year }); return s; }
  me.senator = false; me.offices = []; delete me.currentOffice; delete s.flags.equestrian;
  fam.patrician = false; fam.prestige = 0;
  s.sflags.background = h === 'freedman' ? 'libertus' : h === 'abroad' ? 'provincial' : 'plebs';
  s.player.generation = 1; s.player.properties = []; s.player.household = []; s.player.clients = h === 'poor' ? 0 : 3;
  s.player.money = h === 'indebted' ? -3_000 : 140;
  if (h === 'abroad') s.player.inRome = false;
  return s;
}
function wrongIn(r: Recipe, h: Hero): string[] {
  const ev = EVENTS[r.id], make = () => as(build(r), h), s = make(), c = s.pending[0].ctx, out: string[] = [];
  if (!houseHolds(s, s.pending[0])) return []; // not told to him at all
  try { if (ev.valid && !ev.valid(s, c)) return []; } catch { return []; }
  const read = (what: string, f: () => string | null | undefined, at = s) => { let t = ''; try { t = f() ?? ''; } catch { return; } out.push(...wrongOf(at, rulerWords(at, t), `${r.id} (${h}) ${what}`)); };
  read('title', () => ev.title(s, c)); read('text', () => ev.text(s, c));
  ev.options.forEach((o, i) => {
    if (o.hidden?.(s, c)) return;
    read(`label ${i}`, () => optionLabel(s, o, c));
    if (o.blocked?.(s, c)) return;
    read(`hint ${i}`, () => o.hint?.(s, c));
    for (const seed of [1, 7, 40]) { const t = make(); t.rng = seed; read(`result ${i}`, () => resolveEvent(t, i), t); }
  });
  return out;
}

describe('every scene fits the man', () => {
  for (const h of ['poor', 'indebted', 'freedman', 'abroad', 'noble'] as Hero[]) {
    it(`${h}`, () => {
      const out = RECIPES.filter((r) => EVENTS[r.id]).flatMap((r) => wrongIn(r, h));
      expect([...new Set(out)]).toEqual([]);
    }, 90_000);
  }
});
