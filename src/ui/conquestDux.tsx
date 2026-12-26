// Conquest (R740): the player's own commander, as he is seen. A strip on the page of choosing (his face, his name, a line that says
// who he is, and the dice for another); his face beside the general's before a battle; what only he can order, on the map and on
// the eve; and after the war what became of him, what he is known for, and the letters on his table.
import { useMemo, useReducer, useState } from 'preact/hooks';
import { FIRST, warOf, type War, type WarId } from '../data/conquest';
import { LESSONS } from '../engine/conquest/ask';
import { ageIn, first, houseName, kinWord, ROLE, roleIn, SCARS, short, whoGoes, whoLine, type House, type Man } from '../engine/conquest/dux';
import { letterSay, type Letter } from '../engine/conquest/duxRoad';
import { duxArmy, bodyOf, partedLine } from '../engine/conquest/duxWar';
import { answer, champion, champOver, EVENLY } from '../engine/conquest/champion';
import { SEIZE, GUARD, endDuel, give, goOut, ordersEve, ordersOn, WAYS } from '../engine/conquest/duxWays';
import { sideOf, war, type Army, type Conquest, type Fight, type Who } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import { ageBand, ageing } from './looks';
import { anotherFace, anotherMan, anotherName, draftFor, goWithout, homeward, houses, known, lettersOf, without } from './conquestDuxKeep';
import { GIFTS, still, Verb } from './conquestKit';
import type { Portrayed } from './looks';
import { play } from './sound';
import { ChiefFace, facesHere, rgbOf } from './warScene';
import './conquestDux.css';

// —— his face ——
const DARK = [58, 42, 32], BLACK = [44, 34, 28], CHESTNUT = [104, 70, 44], BLOND = [176, 134, 80], RED = [150, 84, 46], GREY = [150, 146, 140], WHITE = [196, 190, 180];
const mix3 = (a: number[], b: number[], t: number): number[] => a.map((v, i) => Math.round(v + (b[i] - v) * t));
/** The bones are his line's, and the years do the rest: his son has his nose, and he himself goes grey. */
export function faceOf(m: Pick<Man, 'face' | 'people' | 'born' | 'name'>, year: number, cloak: string, mood?: Portrayed['mood']): Portrayed {
  const age = Math.max(18, Math.min(70, ageIn(m, year))), older = ageing(age, false), [line, i] = m.face, north = m.people === 'tribes' || m.people === 'dacians', roman = m.people === 'romans', pick = <T,>(l: readonly T[], k: number): T => l[(line * 7 + i * k + k) % l.length];
  const own = north ? pick([BLOND, CHESTNUT, RED], 0) : pick([DARK, BLACK, CHESTNUT, DARK], 0), hairRgb = age < 38 ? own : age < 52 ? mix3(own, GREY, (age - 38) / 16) : mix3(GREY, WHITE, Math.min(1, (age - 52) / 14));
  const skin = roman ? pick([[240, 220, 198], [232, 208, 182], [246, 230, 212]], 0) : north ? [255, 247, 242] : m.people === 'riders' ? [192, 156, 130] : m.people === 'mailed' || m.people === 'punic' ? pick([[220, 193, 166], [240, 220, 198]], 0) : [240, 220, 198];
  const hair = roman ? (age > 50 && i === 1 ? 'receding' : pick(['crop', 'fringe', 'swept', 'curls'], 1)) : north ? pick(['long', 'locks'], 1) : pick(['curls', 'locks'], 1), beard = roman ? (year > 117 ? 'stubble' : undefined) : north ? pick(['full', 'long'], 1) : pick(['short', 'full'], 1);
  return { female: false, face: `m_${line}_${i}_${ageBand(age, false)}`, ...(older ? { older: { face: `m_${line}_${i}_${older.band}`, by: older.by } } : {}), skin, eyes: north ? pick(['blue', 'grey', 'hazel'], 1) : 'brown', hair: `m_${hair}`, hairRgb, ...(beard ? { beard: `m_${beard}` } : {}), beardRgb: hairRgb, dress: [{ part: 'm_tunic', rgb: roman ? [214, 200, 172] : [196, 176, 140] }, { part: 'm_cloak', rgb: rgbOf(cloak) }], ...(mood ? { mood } : {}), wall: 0 } as unknown as Portrayed;
}
/** What his battles have taught him, as it goes on from war to war. */
const learntSay = (m: Man): string => (m.knows?.length ? ` He has learnt: ${m.knows.map((x) => LESSONS[x].say).join(', ')}.` : '');
export const DuxFace = ({ m, year, cloak, mood, cls = '', flip }: { m: Pick<Man, 'face' | 'people' | 'born' | 'name'>; year: number; cloak: string; mood?: Portrayed['mood']; cls?: string; flip?: boolean }) => (facesHere() ? <ChiefFace q={faceOf(m, year, cloak, mood)} cls={`dx-face ${cls}`} flip={flip} /> : null);
const inWar = (c: Conquest): Pick<Man, 'face' | 'people' | 'born' | 'name'> => c.dux as unknown as Man;
/** For the pictures of a battle: his own face, where it is he who leads. */
export const duxFace = (c: Conquest, name: string | undefined, mood?: Portrayed['mood']): Portrayed | undefined => (c.dux && c.dux.name === name ? faceOf(inWar(c), war(c).year, sideOf(c, c.me).colour, mood) : undefined);
/** War after war (R776): the man who comes again has the same face in every war. */
export const swornFace = (c: Conquest, name: string | undefined, mood?: Portrayed['mood']): Portrayed | undefined => { const r = c.dux?.rival; return r?.face && r.name === name ? faceOf({ name: r.name, face: r.face, people: r.people as Man['people'], born: r.born! }, war(c).year, sideOf(c, c.me === 0 ? 1 : 0).colour, mood) : undefined; };
/** ...and beside the general, where he serves under him. */
export function DuxBeside({ c, f, won }: { c: Conquest; f: Fight; won?: boolean }) {
  const d = c.dux, a = duxArmy(c); if (!d || !a || a.id !== f.mine || a.chief.name === d.name || !facesHere()) return null;
  return <DuxFace m={inWar(c)} year={war(c).year} cloak={sideOf(c, c.me).colour} mood={won === undefined ? undefined : won ? 1 : -1} cls="dx-beside" />;
}

/** At the head of the front rank: that it is he who stands there. */
export const DuxStands = ({ c }: { c: Conquest }) => <span class="dx-stands"><DuxFace m={inWar(c)} year={war(c).year} cloak={sideOf(c, c.me).colour} mood={-1} /><b>{c.dux!.name}</b></span>;

// —— the page of choosing ——
/** The man who would go to this war, and the dice for another. Nothing has to be filled in. */
export function DuxStrip({ w, me, pick, hall }: { hall: () => void; w: War; me: Who; pick: (id: WarId, me: Who) => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), on = (f: () => void) => () => { f(); play('click'); tick(0); }; if (w.id === FIRST.id) return null;
  if (without()) return <div class="dx-strip none"><p>Without a commander of your own.</p><button class="linkish" onClick={on(() => goWithout(false))}>Send one</button></div>;
  const d = draftFor(w, me), m = d.man, s = w.sides[me], h = d.house, l = houses()[0], road = l?.wars.length ? lettersOf(l).filter((x) => x.war !== w.id || x.me !== me) : [], role = d.letter?.term === 'ill' ? 2 : roleIn(w, me, m.role), old = h.old.slice(0, 2);
  return <div class="dx-strip">
    <DuxFace m={m} year={w.year} cloak={s.colour} />
    <div class="dx-who"><h2>{d.fresh ? m.name : <button class="linkish" onClick={hall}>{m.name}</button>}</h2><p>{ROLE(w, me, role).replace(/^./, (x) => x.toUpperCase())}. {whoLine(h, m, w.year)}.</p>
      <p>His gift: {GIFTS[m.gift]}.{learntSay(m)}{m.ways.length > 0 && ` Known for ${m.ways.slice(-3).map((x) => WAYS[x].name.toLowerCase()).join(', ')}.`}</p>
      {d.letter ? <p><em>{letterSay(d.letter)}</em></p> : old.length > 0 && h.now === h.men.indexOf(m) && <p>Old men of his come with him: {old[0].replace(/^The /, 'the ')}.</p>}</div>
    <div class="dx-dice">{d.fresh ? <><button class="linkish" onClick={on(anotherName)}>Another name</button><button class="linkish" onClick={on(anotherFace)}>Another face</button></> : road.slice(0, 1).map((x) => <button key={x.war} class="linkish dx-letter" onClick={() => pick(x.war, x.me)}>A letter: {warOf(x.war).name}</button>)}<button class="linkish" onClick={on(anotherMan)}>Another man</button><button class="linkish" onClick={on(() => goWithout(true))}>Go without him</button></div>
    {!d.fresh && m === h.men[h.now] && !!h.pick?.length && <div class="dx-ask"><p><b>What will he be known for?</b></p><div class="cq-verbs dx-pick">{h.pick.map((x) => <Verb key={x} name={WAYS[x].name} say={WAYS[x].say} onClick={on(() => known(h, x))} />)}</div></div>}
  </div>;
}

// —— in the war ——
/** What he can order on the map: with his army, or towards the place that is looked at. */
export function DuxDeeds({ c, a, to, act }: { c: Conquest; a?: Army; to?: string; act: (f: () => void) => void }) {
  return <>{ordersOn(c, a, to).map((o) => <Verb key={o.way} name={o.name} say={o.say} why={o.why} onClick={() => act(() => { give(c, o.way, to); })} />)}</>;
}
/** His name on the map beside the general's, and his face beside the army. */
export const duxTag = (c: Conquest, a: Army): string => (c.dux && !c.dux.fell && a.side === c.me && a.aide?.name === c.dux.name ? ` and ${short(c.dux.name)}` : '');
export const DuxPort = ({ c, a }: { c: Conquest; a: Army }) => (c.dux && duxArmy(c)?.id === a.id ? <DuxFace m={inWar(c)} year={war(c).year} cloak={sideOf(c, c.me).colour} cls="dx-port" /> : null);
/** That he is here, and how he is. */
export function duxHere(c: Conquest, a: Army): string | undefined {
  const d = c.dux, b = bodyOf(c); if (!d || !b || duxArmy(c)?.id !== a.id) return undefined;
  return [a.chief.name !== d.name && b.health < 100 && `${short(d.name)} is hurt, health ${Math.round(b.health)}.`, d.vow && `He has promised ${c.war && warOf(c.war).places[d.vow.at].name} by turn ${d.vow.until}.`].filter(Boolean).join(' ') || undefined;
}
/** His orders before a battle, and what came of the one that he gave. */
export function DuxEve({ c, f, commit, byHand, was }: { c: Conquest; f: Fight; commit: () => void; /** he goes out himself, and it is not rolled (R786) */ byHand?: boolean; /** how that ended */ was?: string }) {
  const [word, setWord] = useState<string | undefined>(was);
  const man = champion(c, f), n = (p: number) => `${Math.round(p * 100)}%`;
  return <>{man && <Verb name={`${man.name} calls one of you out`} say={`you win ${n(EVENLY)}: ${n(man.won) === n(man.lost) ? `the battle stands at ${n(man.won)} either way` : `the battle then stands at ${n(man.won)}, else at ${n(man.lost)}`}`} onClick={() => { setWord(answer(c, f, !!byHand)); play('battle'); commit(); }} />}{ordersEve(c, f).map((o) => <Verb key={o.way} name={o.name} say={o.say} why={o.why} onClick={() => { if (o.way === 'duel' && byHand) goOut(c, f); else setWord(give(c, o.way)); play('battle'); commit(); }} />)}{word && <p class="dx-word" role="status">{word}.</p>}</>;
}

/** What a man can do when it is over (engine/conquest/duxWays.ts endDuel). */
export function DuelEnd({ c, f, done }: { c: Conquest; f: Fight; done: (word: string) => void }) {
  const x = f.d; if (!x?.over) return null; const go = (take: boolean) => { const w = endDuel(c, f, take); play(take && c.held?.some((h) => h.name === x.name) ? 'victory' : 'click'); done(w); };
  if (f.champ) return <button class="btn primary" data-first onClick={() => { play('click'); done(champOver(c, f)); }}>Back to your army</button>;
  return x.over === 'won' ? <div class="cq-verbs"><Verb name="Take him alive" say={`${Math.round(SEIZE * 100)}%; if not, his guard cuts you: health −${GUARD}`} onClick={() => go(true)} /><Verb name="Let them carry him off" say="he is hurt, and his men are shaken" onClick={() => go(false)} /></div> : <button class="btn primary" data-first onClick={() => go(false)}>Back to your army</button>;
}

// —— after it ——
const sum = (h: House, c: Conquest): { m: Man; line: string[] } | undefined => {
  const p = h.wars.find((x) => x.seed === c.seed), m = p && h.men[p.man]; if (!p || !m) return undefined; const scar = m.scars[m.scars.length - 1], name = m.names[m.names.length - 1], got = scar && c.dux!.hurts.includes(scar.at), son = m.son && !m.son.fell ? m.son : undefined;
  return { m, line: p.fell ? [`He fell at ${p.fell.replace(/^The /, 'the ')}, ${p.age} years old.`, son ? `He has a son, ${first(son.name)}.` : 'He leaves no son.', ...(m.son?.fell ? [`His son ${first(m.son.name)} fell beside him.`] : [])] : [
    ...(name && p.took.includes(name.at) ? [name.name ? `They call him ${name.name} now.` : `They call him the man who took ${name.at.replace(/^The /, 'the ')}.`] : []), ...(got ? [`${SCARS[scar.k].say}.`] : []), ...(m.son?.fell ? [`His son ${first(m.son.name)} fell at ${m.son.fell.replace(/^The /, 'the ')}.`] : []), ...(p.standards.length ? [`He brings home the standard of ${p.standards[0].replace(/^The /, 'the ')}.`] : []) ] };
};
/** Who would go to that war: himself, or whoever comes after him. */
const goesLine = (h: House, l: Letter): string => { const w = warOf(l.war), m = whoGoes(h, w, l.me), now = h.men[h.now], a = ageIn(m, w.year); return m === now ? `${short(m.name)} is ${a} by then` : `${m.name}, ${a}, ${kinWord(m, now) ?? 'of his blood'}`; };
export function DuxEnd({ c, go }: { c: Conquest; go: (l: Letter, house: number) => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), h = homeward(c), s = h && sum(h, c); if (!c.dux || !h || !s) return null; const { m, line } = s, letters = lettersOf(h), sd = sideOf(c, c.me);
  return <section class="dx-end" aria-label={m.name}>
    <DuxFace m={m} year={war(c).year} cloak={sd.colour} mood={m.died ? undefined : c.won === c.me ? 1 : -1} cls={m.died ? 'dx-dead' : ''} />
    <div class="dx-tale"><h2>{m.name}</h2>{line.map((t) => <p key={t}>{t}</p>)}
      {!!h.pick?.length && <><h3>What will he be known for?</h3><div class="cq-verbs dx-pick">{h.pick.map((w) => <Verb key={w} name={WAYS[w].name} say={h.shown?.includes(w) ? `${WAYS[w].from}: ${WAYS[w].say}` : WAYS[w].say} onClick={() => { known(h, w); play('good'); tick(0); }} />)}</div></>}
      {!h.pick?.length && (m.ways.length > 0 || m.knows?.length) && !m.died && <p>{[m.ways.length ? `Known for ${m.ways.map((w) => WAYS[w].name.toLowerCase()).join(', ')}.` : '', learntSay(m).trim()].filter(Boolean).join(' ')}</p>}
      {!h.pick?.length && (letters.length ? <><h3>{letters.length > 1 ? 'Two letters' : 'A letter'}</h3><div class="cq-verbs dx-letters">{letters.map((l) => <Verb key={l.war} name={`${warOf(l.war).name}, ${yearLabel(warOf(l.war).year)}`} say={<>{letterSay(l)} <i>{goesLine(h, l)}.</i></>} onClick={() => go(l, h.seed)} />)}</div></> : <p>No war comes after this one: the house of {houseName(h.men[0]) || m.name} is at rest.</p>)}
    </div>
  </section>;
}
/** The line on the map on the morning of the first day: who stands on the other side. */
export const duxLine = (c: Conquest): string | undefined => (c.dux?.rival?.was || c.dux?.rival?.hunts ? partedLine(c.dux.rival) : undefined);
export { still, useMemo };
