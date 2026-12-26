// Conquest: the small things that all its pages use (words for a gift or a trick, a figure in its frame, one thing to do).
import type { ComponentChildren } from 'preact';
import type { Gift, Kind, War } from '../data/conquest';
import type { Praise } from '../engine/conquest/save';
import { NEXT, showsNext } from '../engine/conquest/first';
import { comesAt, reachOf } from '../engine/conquest/read';
import { comes } from '../engine/conquest/sight';
import { armyAt, green, hisOwn, sideOf, CAP, shortOf, type Army, type Conquest, type Level, type Strat, type Who } from '../engine/conquest/state';
import { manArt } from './conquestArt';
import { store } from './store';
import { OLD } from '../engine/conquest/proelium';

export const pct = (p: number): string => `${Math.round(p * 100)}%`;
export const still = (): boolean => document.documentElement.dataset.still !== undefined || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The settings say whether his next move is shown, on the map and in every battle. */
export const heed = (): void => { NEXT.always = store.prefs.nextMove === true; };
export const colours = (w: War, me: Who): Record<string, string> => { const a = w.sides[me], b = w.sides[me === 0 ? 1 : 0]; return { '--cq-us': a.colour, '--cq-us-dark': a.dark, '--cq-him': b.colour, '--cq-him-dark': b.dark }; };
export const GIFTS: Record<Gift, string> = { horse: 'better horse', foot: 'better foot', walls: 'a way with walls', march: 'quick marches, two places a turn', store: 'full stores, never hungry', voice: 'a voice that men follow' };
export const TRICKS: Record<Strat, [string, string]> = { ambush: ['An ambush', 'they begin tired and shaken'], night: ['A night march', 'one army moves again'], gate: ['A bribed gate', 'a town is stormed the day you come, as if unwalled; a capital a turn later, at half its wall'], fresh: ['Fresh reserves', 'a second reserve in the battle'], omen: ['A good omen', 'every heart is higher'] };
export const LEVELS: Record<Level, [string, string]> = { easy: ['Easy', 'he is slow, and your officers think for themselves'], even: ['Middle', 'he plays as well as you do'], hard: ['Hard', 'he misses nothing, and lies'] };
export const KINDS: Record<Kind, string> = { foot: 'holds the middle of the line', guard: 'the best foot there is', horse: 'the two ends of the line', light: 'one volley a battle', beasts: 'one charge a battle, at a risk' };
export const surname = (n: string): string => shortOf(n);
/** ...and by his first name where a brother of his has an army as well: there were three Barcas. */
export const nameIn = (c: Conquest, a: Army): string => { const n = surname(a.chief.name), same = c.armies.filter((b) => b !== a && b.side === a.side && surname(b.chief.name) === n).map((b) => b.chief.name); if (!same.length) return n;
  // the shortest of his names that no other of his family there has: "Hasdrubal", "M. Metellus", or all three
  const first = (x: string): string => { const w = x.split(/,? /)[0]; return w.endsWith('.') ? `${w} ${surname(x)}` : w; }; return same.some((x) => first(x) === first(a.chief.name)) ? a.chief.name : first(a.chief.name); };
export const PRAISE: Record<Praise, string> = { swift: 'swiftly', sparing: 'at small cost', weaker: 'as the weaker side' };

/** A figure in a frame of its own size. */
export function Fig({ art, w = 64, h = 112, x = -32, y = -106, cls = '' }: { art: string; w?: number; h?: number; x?: number; y?: number; cls?: string }) {
  return <svg class={`cq-fig ${cls}`} viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
}
export const wideKind = (k: Kind): boolean => k === 'horse' || k === 'beasts';
export const Man = ({ c, side, u }: { c: Conquest; side: Who; u: { k: Kind; name?: string } }) => <Fig art={manArt(c, side, u.k, u.name)} {...(wideKind(u.k) ? { w: 150, h: 160, x: -76, y: -152 } : { w: 84, h: 124, x: -38, y: -118 })} />;
/** One thing to do, and what it is worth or costs. */
export function Verb({ name, say, onClick, why, on }: { name: ComponentChildren; say?: ComponentChildren; onClick: () => void; why?: string; on?: boolean }) {
  return <button class={`fg-verb ${on ? 'on' : ''}`} disabled={!!why} onClick={onClick}><span class="v">{name}</span><span class="n">{why ?? say}</span></button>;
}
export function Roster({ c, a, foe }: { c: Conquest; a: Army; foe?: boolean }) {
  return <div class={`cq-roster ${foe ? 'foe' : ''}`} aria-label={`${a.chief.name}: ${a.units.length} of ${CAP} bands`}>{a.units.map((u, i) => <span key={i} data-tip={`${bandName(c, a.side, u)}: ${u.men} men in a hundred${u.vet ? `. ${'I'.repeat(Math.min(2, u.vet))}: ${VET[Math.min(2, u.vet)]}, ${Math.round(OLD * 100 * Math.min(2, u.vet))}% stronger` : ''}`}><Man c={c} side={a.side} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i>{u.vet > 0 && <b>{'I'.repeat(Math.min(2, u.vet))}</b>}</span>)}</div>;
}
export const VET = ['', 'have won a battle', 'veterans'];
export const bandName = (c: Conquest, side: Who, u: { k: Kind; name?: string; title?: string }): string => u.title ?? u.name ?? sideOf(c, side).units[u.k] ?? '';

/** Your chance if he comes, and the worst that it could be, with the reason: nothing is counted that is not said (R789b). */
export const chanceSay = (p: ReturnType<typeof comesAt>): string => { const known = p.with ? `, with ${TRICKS[p.with][0].toLowerCase()}` : ''; return p.worst === undefined ? `${pct(p.now!)} is your chance if he comes${known}` : `${pct(p.now!)} for you as he stands${known}, ${pct(p.worst)} with ${[p.men && 'more men', p.lair && 'an ambush'].filter(Boolean).join(' and ')}`; };
/** From here nobody could lose it: said over a gate that was whole, after two storms that were thrown back, "you have won" was not to be believed (R789b). */
export const DONE_SAY = 'End it: as good as won';
/** Where his next move is not shown: that he could be here next turn, and what it would come to. It is a danger, and not a plan. */
function near(c: Conquest, at: string): string | undefined {
  const ours = c.towns[at].owner === c.me || armyAt(c, at, c.me), by = ours ? reachOf(c, at) : undefined, a = by ?? (ours && !(green(c) && at === hisOwn(c)?.at) ? comes(c, at) : undefined); if (!a) return undefined; const p = comesAt(c, a, at);
  return `${nameIn(c, a)} ${by ? 'is one march away' : 'can be here next turn'}: ${p.now === undefined ? 'nobody could stop him' : chanceSay(p)}.`;
}
/** What he is seen to be about, at a place, or with an army of his. */
export function threat(c: Conquest, at: string): string | undefined {
  const p = c.plan.find((x) => x.to === at), a = p && c.armies.find((x) => x.id === p.army); if (!a || !p) return showsNext(c) ? undefined : near(c, at);
  const name = surname(a.chief.name), here = a.at === at, odds = p.p !== undefined ? `: your chance ${pct(p.p)}` : '';
  if (p.raid) return `${name} means to burn the country here.`;
  return here ? `${name} means to storm it${odds}.` : `${name} means to come here${odds}.`;
}
/** the same, as a place where men fight */
export const ON = { plain: 'on open ground', hills: 'in the hills', river: 'across a river', forest: 'in the forest' } as const;
export const GROUND = { plain: 'open ground', hills: 'hills', river: 'a river', forest: 'forest' } as const;
