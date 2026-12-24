// What a man's life has put in his hands for the great days (R730): the scars he can show, the father he can name, the letters
// he holds. The court (causa.ts), the House (curiaFloor.ts), the Rostra (turba.ts) and the front rank read the same facts of his life;
// here they are listed, for his own page, and the lasting ones are told of once, on the day they are won.
import type { GameState } from './types';
import { held as holds, holdName } from './indicia';
import { stat, player, shortName } from './util';

export type Day = 'court' | 'House' | 'Rostra' | 'ranks';
export interface Ars { id: string; name: string; /** what gave it to him */ from: string; use: string; where: Day[]; /** it does not go away: told of once when it is won */ lasts?: 1 }

export function artes(s: GameState): Ars[] {
  const pc = player(s), out: Ars[] = [], dad = pc.fatherId ? s.people[pc.fatherId] : undefined, has = (t: string) => pc.traits.includes(t);
  const held = dad && !dad.alive ? (dad.offices.some((x) => x.office === 'consul') ? 'consul' : dad.offices.some((x) => x.office === 'praetor') ? 'praetor' : undefined) : undefined;
  if (has('scarred') || s.player.decorations?.length) out.push({ id: 'scars', name: 'Show them your scars', from: has('scarred') ? 'from a wound you took' : 'from the crown you won in the field', use: 'moves soft hearts, and warms old soldiers', where: ['court', 'Rostra'], lasts: 1 });
  if (held) out.push({ id: 'father', name: 'Name your father', from: `he was ${held}`, use: 'moves the men of means and old jurors', where: held === 'consul' ? ['court', 'Rostra'] : ['Rostra'], lasts: 1 });
  if (has('famed_orator')) out.push({ id: 'famed', name: 'Your name as a speaker', from: 'from the speeches you gave', use: 'the crowd is warm before you begin', where: ['court', 'Rostra'], lasts: 1 });
  if (pc.childrenIds.some((id) => s.people[id]?.alive)) out.push({ id: 'family', name: 'Bring in your family', from: 'you have a child living', use: 'moves soft hearts when you are accused', where: ['court'], lasts: 1 });
  if (stat(pc, 'intrigue') >= 10 || stat(pc, 'learning') >= 12) out.push({ id: 'knows', name: 'Know your hearers', from: stat(pc, 'intrigue') >= 10 ? 'from your intrigue' : 'from your learning', use: 'you see what most of them want', where: ['court', 'House', 'Rostra'], lasts: 1 });
  if (stat(pc, 'intrigue') >= 9 && s.player.soldier) out.push({ id: 'eyes', name: 'Read the man in front', from: 'from your intrigue', use: 'you see his next stroke', where: ['ranks'] });
  const house = s.sflags.dirtOn ? s.families[s.sflags.dirtOn] : undefined, turned = s.sflags.witnessAgainst ? s.people[s.sflags.witnessAgainst] : undefined;
  if (house || turned?.alive) out.push({ id: 'letters', name: 'Read out his letters', from: house ? `against the house of ${house.nomen}` : `against ${shortName(turned!)}`, use: 'heavy, and it can be done once', where: ['court', ...(house ? ['House' as const] : [])] });
  for (const h of holds(s).filter((x) => s.people[x.who].familyId !== s.sflags.dirtOn).slice(0, 3)) { const p = s.people[h.who]; out.push({ id: 'letters', name: 'Use what you hold', from: `against ${shortName(p)}: ${holdName(s, p)}`, use: 'heavy, and it can be done once', where: ['court', 'House'] }); }
  const due = s.player.favours.filter((f) => f.dir === 'due' && s.people[f.personId]?.alive);
  if (due.length) out.push({ id: 'due', name: 'Call in a debt', from: due.length === 1 ? `${shortName(s.people[due[0].personId])} owes you a favour` : `${due.length} men owe you a favour`, use: 'he brings his group over for nothing', where: ['House'] });
  return out;
}
/** Those won since this was last asked; the first time nobody is told of what he has always had. */
export function newArtes(s: GameState): Ars[] {
  const now = artes(s).filter((a) => a.lasts), was = s.sflags.artes, key = `${s.playerId}:`, old = was?.startsWith(key) ? was.slice(key.length).split(',') : undefined;
  const fresh = old ? now.filter((a) => !old.includes(a.id)) : [];
  if (!old || fresh.length) s.sflags.artes = key + [...new Set([...(old ?? []), ...now.map((a) => a.id)])].join(',');
  return fresh;
}
const DAYS: Record<Day, string> = { court: 'in court', House: 'in the Senate', Rostra: 'on the Rostra', ranks: 'in the front rank' };
export const whereOf = (a: Ars): string => a.where.map((w) => DAYS[w]).join(', ').replace(/, ([^,]*)$/, ' and $1');
