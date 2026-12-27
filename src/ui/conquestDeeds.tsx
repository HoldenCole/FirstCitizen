// Conquest: the orders beside the march, what a place gives, and what wants an answer (R735). Each order lies where it is
// needed: on the place that is looked at, or with the army that is chosen; each says what it is worth and what it costs.
import { WARS, type Boon } from '../data/conquest';
import { asked, answer, defOf, LESSONS } from '../engine/conquest/ask';
import { giver, shutRoad } from '../engine/conquest/boons';
import { emptied, riskAt, sail, sailTo, SEARAID } from '../engine/conquest/fleet';
import { doDeed, lineOf, unseen } from '../engine/conquest/mind';
import { canDig, canForce, canJoin, canRaid, canSplit, canWatch, hides, POOR, raidGain, sally } from '../engine/conquest/orders';
import { canGo, say, seaChance, type Result } from '../engine/conquest/rules';
import { stormOn, tollOf } from '../engine/conquest/seasons';
import { TWISTS } from '../engine/conquest/twists';
import { chanceFor, standIn } from '../engine/conquest/proelium';
import { comesAt, reachOf } from '../engine/conquest/read';
import { comes } from '../engine/conquest/sight';
import { armyAt, CAP, near, other, placeOf, has, wintry, type Army, type Ask, type Conquest } from '../engine/conquest/state';
import * as F from './stageFigures';
import { chiefArt, manArt, townArt } from './conquestArt';
import { Fig, pct, surname, Verb } from './conquestKit';
import { BOON_ART } from './conquestSigns';
import { swornFace } from './conquestDux';
import { ChiefFace, facesHere } from './warScene';
import type { Fact } from './facts';
import './conquestDeeds.css';

type Do = (f: () => void) => void;
export const GIVES: Record<Boon, string> = {
  stud: 'Horse country: a band of horse costs 2 silver less.', archers: 'Archers live here: they cost 1 silver.', mines: 'Silver mines: 3 silver more a turn.', docks: 'Shipyards: a squadron costs 1 silver.',
  arms: 'Workshops: filling the ranks costs half.', corn: 'Corn country: your armies eat a step farther, and in winter.', engineers: 'Engineers: you storm walls on the day you come.', recruits: 'Many young men: a band for nothing, spring and autumn.',
};
export function Gives({ c, at }: { c: Conquest; at: string }) {
  const g = placeOf(c, at).gives, his = TWISTS[c.war]?.gives?.(c, at), poor = (c.towns[at].poor ?? 0) - c.turn;
  return <>{g && <p class="cq-gives"><svg viewBox="-14 -25 28 28" aria-hidden="true" dangerouslySetInnerHTML={{ __html: BOON_ART[g] }} />{his ?? GIVES[g]}</p>}{poor > 0 && <p>It pays nothing for {poor} more {poor === 1 ? 'turn' : 'turns'}.</p>}</>;
}
/** What is known of the man who stands there. */
export const Manner = ({ a }: { a: Army }) => <> {lineOf(a)}.</>;

/** An army of his that is out of sight may lie on this road: what it would mean. */
export function lairSay(c: Conquest, a: Army, to: string): string | undefined {
  if (armyAt(c, to) || !near(c, a.at).some((n) => n.to === to)) return undefined;
  const e = maybe(c, to); if (!e) return undefined;
  const t = c.towns[to], he = other(c.me); return `${surname(e.chief.name)} may lie in wait there. If he does: ${pct(chanceFor(c, a, e, t.owner === he ? Math.min(2, t.garr) : 0, to, 'field', [], hides(c, e, to) ? ['ambush'] : [], sally(c, c.me, to)))}.`;
}
/** The army that is out of sight, and could be there. */
export const maybe = (c: Conquest, to: string): Army | undefined => unseen(c, c.me).find((e) => (c.level === 'easy' ? e.watch === to : near(c, e.at).some((n) => n.to === to && !n.sea)));

/** What the season adds to the road there. */
export function roadSay(c: Conquest, a: Army, to: string): string | undefined {
  const cold = tollOf(c, a, to), storm = stormOn(c, a.at, to);
  return [cold && `A winter march: ${pct(cold)} of your men are lost on the way.`, storm && `A storm turns your ships back: ${pct(storm)}.`].filter(Boolean).join(' ') || undefined;
}
/** Why the road is shut, if it is. */
export function shutSay(c: Conquest, a: Army, to: string): string | undefined {
  const s = near(c, a.at).some((n) => n.to === to && !n.sea) && shutRoad(c, a.at, to, has(a, 'march'));
  return s === 'snow' ? 'The pass is under snow until spring.' : s === 'bridge' ? 'The bridge is down.' : undefined;
}

/** The orders that belong to a place: raid it, watch it, send half there, or send the ships. */
export function PlaceDeeds({ c, a, to, act, drop }: { c: Conquest; a?: Army; to: string; act: Do; drop: () => void }) {
  const p = placeOf(c, to), own = c.towns[to].owner === c.me, go = (f: () => void) => () => { act(f); drop(); }, ships = c.column ? undefined : sailTo(c, c.me, to), risk = riskAt(c, to);
  return <>
    {a && canRaid(c, a, to) && <Verb name="Raid the country" say={`you take ${raidGain(c, to)} silver; no pay there for ${POOR} turns; tired men`} onClick={go(() => { doDeed(c, a, 'raid', to); })} />}
    {a && canWatch(c, a, to) && <Verb name={own ? 'Cover it' : 'Lie in wait there'} say={own ? `${surname(a.chief.name)} meets whoever comes` : hides(c, a, to) ? 'whoever comes is ambushed' : 'he meets whoever comes'} onClick={go(() => { doDeed(c, a, 'watch', to); })} />}
    {a && canSplit(c, a, to) && <Verb name="Send half there" say={`${Math.floor(a.units.length / 2)} bands, under ${a.aide ? a.aide.name : standIn(c, c.me)}`} onClick={go(() => { doDeed(c, a, 'split', to); })} />}
    {ships && <Verb name={ships === 'raid' ? 'Burn its harbour' : 'Seek his fleet'} say={ships === 'raid' ? `you take ${SEARAID + (giver(c, c.me, 'docks') ? 1 : 0)} silver${risk ? `, ${pct(risk)}: a ship is lost` : ''}; your own coast is open` : `${pct(seaChance(c, c.me))}; the loser is two ships fewer`} onClick={go(() => { sail(c, c.me, to, say); })} />}
    {!ships && !c.column && !own && p.port && emptied(c, to) && <span class="cq-far">Its harbour is burnt: nothing to take before turn {c.towns[to].bare}.</span>}
    {p.folk && c.towns[to].owner === 2 && a && canRaid(c, a, to) && <span class="cq-far">Burnt people are not won over.</span>}
  </>;
}
/** The orders that belong to an army where it stands. */
export function ArmyDeeds({ c, a, act }: { c: Conquest; a: Army; act: Do }) {
  // the same man, and the same number, as in the warning beside it (conquestKit.tsx)
  const foe = reachOf(c, a.at) ?? comes(c, a.at), mine = (x: Conquest) => foe && (comesAt(c, foe, a.at, x).now ?? 0), now = mine(c), then = mine({ ...c, armies: c.armies.map((x) => (x.id === a.id ? { ...x, dug: true as const } : x)) }), l = near(c, a.at).filter((n) => canJoin(c, a, n.to));
  return <>
    {canDig(c, a) && !(c.towns[a.at].owner !== c.me && c.towns[a.at].garr > 0) && <Verb name="Dig in" say={foe && then! - now! >= 0.025 ? `if ${surname(foe.chief.name).replace(/^(The|A) /, (x) => x.toLowerCase())} comes: ${pct(then!)}, now ${pct(now!)}` : 'he who comes has the worse of it'} onClick={() => act(() => { doDeed(c, a, 'dig'); })} />}
    {canForce(c, a) && canNext(c, a) && <Verb name="Force the road" say="one step more; tired, and one man in twenty lost" onClick={() => act(() => { doDeed(c, a, 'force'); })} />}
    {l.map((n) => { const b = armyAt(c, n.to, c.me)!, room = Math.min(a.units.length, CAP - b.units.length); return <Verb key={n.to} name={`Join ${surname(b.chief.name)}`} say={room === a.units.length ? `one army of ${a.units.length + b.units.length} bands` : `${room} ${room === 1 ? 'band of his goes' : 'bands of his go'} to ${surname(b.chief.name)}`} onClick={() => act(() => { doDeed(c, a, 'join', n.to); })} />; }).slice(0, 1)}
  </>;
}
const canNext = (c: Conquest, a: Army): boolean => canGo(c, { ...a, steps: 1 }).length > 0;
/** What the army is about, in a few words. */
export const stanceOf = (c: Conquest, a: Army): string => [a.dug && 'Dug in.', a.watch && (a.side === c.me || c.level === 'easy' ? `Watching ${placeOf(c, a.watch).name}.` : 'He is out of sight: look at the roads round him.'), a.tired && 'Tired.', a.shaken && 'His men are shaken.', wintry(c) && c.towns[a.at].owner === a.side && !a.marched && a.side === c.me && 'In winter quarters: the ranks fill by spring.'].filter(Boolean).join(' ');
export const knows = (a: Army): string => (a.chief.knows ?? []).map((x) => LESSONS[x].say).join(', ');

// —— what wants an answer ——
/** The small picture beside it: who has come, or what it is about. */
function pictureOf(c: Conquest, k: Ask): string {
  const me = c.me, he = other(c.me), at = (x: number, y: number, s: number, art: string) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`, man = (x: number, kind: 'foot' | 'horse' | 'light' = 'foot', side = me, y = 0) => at(x, y, 0.92, manArt(c, side, kind)), town = (x: number, who = me) => at(x, -26, 2.5, townArt(k.at ? placeOf(c, k.at).rank : 'walls', who === c.me ? 'mine' : 'his', 2));
  switch (k.id) {
    case 'horse': return man(-38, 'horse') + man(42, 'horse', me, 6);
    case 'turncoats': return at(0, 0, 0.92, `<g transform="scale(-1 1)">${manArt(c, he, 'horse')}</g>`) + man(-62);
    case 'pay': case 'thunder': return at(-46, 0, 1, F.banner('cq-mine')) + man(-10) + man(24, 'foot', me, 5) + man(56);
    case 'fever': return at(0, 0, 1, TENT) + man(-64);
    case 'standard': case 'discharge': return at(-26, 0, 1, F.banner('cq-mine')) + man(20);
    case 'corn': return at(0, -4, 3.4, BOON_ART.corn) + at(-46, 0, 3, BOON_ART.corn) + at(46, 0, 3, BOON_ART.corn);
    case 'hulls': return at(0, 0, 0.62, HULL);
    case 'bridge': return at(0, -30, 2.4, BRIDGE);
    case 'gate': case 'rising': return town(0, he) + man(66);
    case 'youth': case 'tribute': return town(0) + man(-66);
    case 'exchange': return man(-40) + at(40, 0, 0.92, `<g transform="scale(-1 1)">${manArt(c, he, 'foot')}</g>`);
    case 'lesson': return at(0, 0, 0.95, chiefArt(c, me));
    case 'captive': case 'chains': case 'peace': case 'yield': case 'rival': case 'freed': return at(14, 0, 0.95, chiefArt(c, he));
    default: return at(0, 0, 0.95, chiefArt(c, me));
  }
}
const P = (d: string, f: string, w = 2) => `<path d="${d}" fill="${f}" stroke="var(--cq-ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
const TENT = P('M-52 0L-6 -78L40 0Z', 'var(--cq-wall)') + P('M-6 -78L-18 0H8Z', 'var(--cq-gate)') + P('M40 0L62 -14L16 -66L-6 -78Z', 'var(--cq-road)');
const BRIDGE = P('M-40 0V-14C-30 -22 -20 -22 -13 -14L-17 0ZM40 0V-14C30 -22 20 -22 13 -14L17 0Z', 'var(--cq-wall)', 1.2) + `<path d="M-50 4q6 -4 12 0t12 0t12 0t12 0t12 0t12 0t12 0" fill="none" stroke="var(--cq-river)" stroke-width="2.6"/>`;
const HULL = P('M-108 -30C-126 -52 -112 -72 -96 -74C-104 -58 -96 -46 -80 -38H72C82 -42 88 -54 84 -70C98 -62 98 -42 92 -28L104 -8H-92C-102 -12 -106 -20 -108 -30Z', 'var(--cq-roof)', 3) + P('M-6 -40V-146M-6 -146', 'none', 4) + P('M-56 -134H46L40 -66C10 -56 -26 -56 -50 -66Z', 'var(--cq-wall)', 3);
/** One line and two answers, where the army's orders are. */
export function Asked({ c, act }: { c: Conquest; act: Do }) {
  const k = asked(c); if (!k) return null; const d = defOf(k.id), a = d.a(c, k), b = d.b(c, k), face = k.id === 'chains' && facesHere() ? swornFace(c, k.who, -1) : undefined;
  return <div class="cq-asked">{face ? <ChiefFace q={face} cls="cq-chained" /> : <Fig art={pictureOf(c, k)} w={190} h={150} x={-95} y={-140} />}<div key={k.id + (k.who ?? '')}>
    <h2>{d.line(c, k)}</h2>
    <div class="cq-verbs" role="group" aria-label={d.line(c, k)}><Verb name={a.name} say={a.say} why={a.why} onClick={() => act(() => { answer(c, true); })} /><Verb name={b.name} say={b.say} why={b.why} onClick={() => act(() => { answer(c, false); })} /></div>
    {k.id !== 'lesson' && !c.two && <p class="cq-hint">No answer this turn means: {b.name.charAt(0).toLowerCase()}{b.name.slice(1)}.</p>}
  </div></div>;
}
export { asked };
/** What a battle did to names: a band that has one now, one that is no more, a general hurt or taken. */
export function honourFacts(r: Result): Fact[] {
  const h = r.honour; if (!h) return [];
  return [...(h.named ? [{ label: `A band of yours has earned a name: ${h.named.replace(/^The /, 'the ')}`, value: '', cls: 'up' as const }] : []), ...(h.gone ?? []).map(([t]) => ({ label: `${t} fell`, value: '', cls: r.won ? 'up' as const : 'down' as const })), ...(h.hurt ? [{ label: `${h.hurt} is wounded`, value: '', cls: 'down' as const }] : []), ...(h.caught ? [{ label: `${h.caught[0]} is taken`, value: '', cls: r.won ? 'up' as const : 'down' as const }] : [])];
}
/** The war that comes after this one in the list, for the one who has just ended it. */
export const nextWar = (c: Conquest) => WARS[(WARS.findIndex((w) => w.id === c.war) + 1) % WARS.length];
