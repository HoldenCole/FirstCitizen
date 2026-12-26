// Conquest: two on one screen, and two by letter (R741, engine/conquest/duo.ts). The map, the field, the wall and the sea are the
// ones that a man alone plays on; what is new is the curtain between the two, and that whatever is ordered behind it waits until
// the other has given his orders too. By letter the whole war goes to and fro as a text.
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import type { Order } from '../engine/acies';
import { call, chance, change, clashTwo, drawn, endDuel, eyes, fightFor, forTwo, gaveWay, hand, isDuel, meetUp, offers, stepOf, turnedEnd, under, yieldWar } from '../engine/conquest/duo';
import { beginMade, codeOf, factumOf, isMade, type Factum } from '../engine/conquest/factum';
import { asSeen } from '../engine/conquest/read';
import type { Result } from '../engine/conquest/rules';
import { pack, unpack } from '../engine/conquest/save';
import { held, other, placeOf, sideOf, war, yearAt, type Conquest, type Fight as FightState, type Who } from '../engine/conquest/state';
import type { Move, Obsidio } from '../engine/obsidio';
import type { Navalia, Signal } from '../engine/navalia';
import { yearLabel } from '../engine/util';
import { Campaign } from './conquest';
import { chiefArt } from './conquestArt';
import { Menu } from './conquestEnd';
import { Fight, lookOf, type Pair } from './conquestFight';
import { keepWar, letterIs } from './conquestKeep';
import { colours, Fig, heed, pct, still } from './conquestKit';
import { moveFocus, typing } from './keys';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';
import { play } from './sound';
import { store } from './store';
import { EndScene } from './warEnd';
import { wallKind } from './warWalls';
import './conquestDuo.css';

const small = (t: string): string => t.replace(/^The /, 'the ');
const many = (t: string): boolean => /^The /.test(t);
/** A war for two: the one who begins sits down first. By letter, if it is not you, it is sent to him at once. */
export function twoAt(f: Factum, me: Who, letter?: boolean): Conquest { const c = forTwo(beginMade(f, f.first as Who, 'even', Math.floor(Math.random() * 2 ** 31)), letter); if (letter && me !== c.me) c.two!.sent = true; return c; }
/** the letter as it goes out: on the other's table it is not on its way any more */
const letterOf = (c: Conquest): string => { const two = { ...c.two! }; delete two.sent; return pack({ ...c, two }); };

/** The arrows go from one thing to the next, and Escape is the way out where there is one. */
function useKeys(out?: () => void): void {
  const live = useRef(out); live.current = out;
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.defaultPrevented || e.repeat || typing(e) || document.querySelector('.modal')) return; if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (e.key === 'Escape' && live.current) { e.preventDefault(); live.current(); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
}

// —— the curtain ——
/** Cloth, hung in folds: the colour is that of the one who sits down behind it. */
function Cloth({ side }: { side: 'left' | 'right' }) {
  const w = 720, n = 9, fold = Array.from({ length: n }, (_, i) => i * (w / n)), wave = (x: number, k: number) => `M${x} 26C${x + 9 * k} 260 ${x - 11 * k} 520 ${x + 6 * k} 866`;
  return <svg class={`du-cloth ${side}`} viewBox={`0 0 ${w} 900`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d={`M0 20H${w}V868${fold.slice().reverse().map((x, i) => `Q${x + w / n / 2} ${i % 2 ? 884 : 898} ${x} 868`).join('')}Z`} fill="var(--du)" />
    {fold.map((x, i) => <g key={x}><path d={`${wave(x + 16, 1)}L${x + 46} 866C${x + 38} 520 ${x + 54} 260 ${x + 44} 26Z`} fill="#000" opacity={i % 2 ? 0.2 : 0.13} /><path d={wave(x + 62, i % 2 ? 1 : -1)} fill="none" stroke="#fff" stroke-width="5" opacity=".08" /><path d={wave(x + 16, 1)} fill="none" stroke="#000" stroke-width="2.4" opacity=".34" /></g>)}
    <path d={`M0 846${fold.map((x, i) => `Q${x + w / n / 2} ${i % 2 ? 862 : 876} ${x + w / n} 846`).join('')}`} fill="none" stroke="#c9a14f" stroke-width="7" opacity=".9" />
  </svg>;
}
/** Whoever is called sits down here, and draws the curtain himself. */
function Curtain({ c, who, say, open, first, leave }: { c: Conquest; who: Who; /** what waits behind it */ say: string; open: () => void; /** nobody has sat here before */ first?: boolean; leave?: () => void }) {
  const s = sideOf(c, who), name = s.general.name, [gone, go] = useState(false), top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const draw = () => { if (gone) return; play('call' as never); if (still()) open(); else { go(true); setTimeout(open, 520); } }, live = useRef(draw); live.current = draw;
  useKeys(leave);
  return <div class={`cq du-curtain ${gone ? 'gone' : ''}`} ref={top} style={{ ...colours(war(c), c.me), '--du': s.colour }} data-curtain={who}>
    <Cloth side="left" /><Cloth side="right" />
    <div class="du-words"><div class="du-man" aria-hidden="true"><Fig art={chiefArt(c, who)} w={150} h={165} x={-74} y={-158} /></div><h1>{first ? s.name : `Hand it to ${small(s.name)}`}</h1><p>{say}</p><button class="du-draw" data-first onClick={draw}>I am {name}. Draw the curtain</button>{leave && <button class="du-out" data-back onClick={leave}>Leave the war</button>}</div>
  </div>;
}

// —— a battle with a man on either side ——
/** The new state goes into the thing that the window holds, and it is still the same thing. */
function renew(into: object, from: object): void { const a = into as Record<string, unknown>, b = from as Record<string, unknown>; for (const k of Object.keys(a)) if (!(k in b)) delete a[k]; Object.assign(a, b); }
const Walls = ({ c, f, done, send, horn, odds }: { c: Conquest; f: FightState; done: () => void; send: (o: never[]) => void; horn?: string; odds?: () => number }) => { const x = f.x as Obsidio, o = useMemo(() => asSeen(x), [x]); return <Siege o={o} open={false} look={lookOf(c, f)} name={placeOf(c, f.at).name} turn={(m: Move[]) => send(m as never[])} done={done} odds={odds?.()} own={{ line: x.side === 'out' ? 'The gates are shut.' : 'He has pitched his camp before you.', horn }} />; };
const Ships = ({ c, f, done, send, horn, odds }: { c: Conquest; f: FightState; done: () => void; send: (o: never[]) => void; horn?: string; odds?: () => number }) => { const x = f.x as Navalia, n = useMemo(() => asSeen(x), [x]), l = lookOf(c, f); return <Sea n={n} open={false} coast={{ name: placeOf(c, f.at).name, walls: wallKind({ name: placeOf(c, f.at).name, look: l.foe }), year: war(c).year, ...(l.us ? { us: l.us } : {}) }} turn={(q: Signal[]) => send(q as never[])} done={done} odds={odds?.()} own={{ line: 'Their decks are cleared.', horn }} />; };
export function DuoFight(p: Parameters<typeof Fight>[0]) {
  const [mine] = useState(() => isDuel(p.c, p.f)), was = useRef({ ...p.c.tally });
  // against a people of neither side, or by letter: one man fights it, and the other one's tally hears of it
  const close = (say?: string) => { const c = p.c, t = c.two?.away.tally, a = was.current; if (t) { t.won += c.tally.lost - a.lost; t.lost += c.tally.won - a.won; t.bands += c.tally.hisBands - a.hisBands; t.hisBands += c.tally.bands - a.bands; } p.close(say); };
  return mine ? <Duel {...p} /> : <Fight {...p} life={undefined} close={close} />;
}
function Duel({ c, f, commit, close, menu }: Parameters<typeof Fight>[0]) {
  const [d] = useState(() => meetUp(c)), [who, sit] = useState<Who>(d.at), [down, setDown] = useState(false), [ended, setEnded] = useState<Result>(), [, tick] = useReducer((n: number) => n + 1, 0), home = useRef(false), had = useRef([...c.news]);
  /** the battle from the chair of the one who sits here now; the orders that lie face down are under it for the picture of the turn */
  const see = () => { const v = fightFor(c, who, f, d); if (c.fight) under(v, d.given && d.given.by !== who ? d.given.orders : undefined); return v; }, v = useMemo(see, [who]), her = useMemo(() => eyes(c, who, v), [who, v]);
  const fresh = () => { if (v === f) { if (c.fight) under(v, undefined); return; } const x = fightFor(c, who, f, d); for (const k of ['a', 'x'] as const) if (v[k] && x[k]) renew(v[k] as object, x[k] as object); else (v as unknown as Record<string, unknown>)[k] = x[k]; if (x.line) { v.line = x.line; v.his = x.his; } v.p = x.p; };
  const to = (w: Who) => { call(c, w); commit(); setDown(true); sit(w); }, he = other(who), name = sideOf(c, he).name, mine = () => { const q = chance(c); return who === c.me ? q : 1 - q; }, odds = () => pct(mine());
  /** what the one who sits down saw of the last turn, or how far the day has gone */
  const told = (): string => { const x = v.a ?? (v.x as Obsidio | Navalia | undefined), l = d.says?.[who === c.me ? 0 : 1]?.[0]; return l ? `${l}.` : !x || x.turn < 2 ? `${name} ${many(name) ? 'have' : 'has'} given orders. Now yours.` : x.turn >= x.of ? 'The last turn.' : `Turn ${x.turn}. ${'posts' in x ? (x.posts.every((q) => q.wall > 0) ? 'The walls still stand.' : 'There is a gap in the wall.') : ![...x.mine, ...x.foe].every((q) => q.up) ? 'It is not decided.' : f.kind === 'sea' ? 'Both lines hold.' : 'Nobody has given way.'}`; };
  const end = (r: Result) => { const w = r.won ? c.me : other(c.me); setEnded(w === c.me ? r : turnedEnd(r)); sit(w); play('victory'); commit(); };
  const send = (o: readonly (Order | Move | Signal)[]) => {
    if (!d.given) { d.given = { by: who, orders: [...o] }; to(he); return; }
    const first = d.given.orders; if (who === c.me) clashTwo(c, o, first); else clashTwo(c, first, o); fresh(); commit(); tick(0);
  };
  const horn = d.given ? undefined : 'Give the orders, unseen', live = useRef({ send, horn, odds: mine }); live.current = { send, horn, odds: mine }; const X = useMemo(() => (q: { c: Conquest; f: FightState; done: () => void }) => (f.kind === 'siege' ? <Walls {...q} {...live.current} send={(o) => live.current.send(o)} /> : <Ships {...q} {...live.current} send={(o) => live.current.send(o)} />), [f]);
  const pair: Pair = {
    ready: () => { const go = drawn(c, who, v); if (go) { fresh(); play('battle'); commit(); tick(0); } else to(he); },
    settle: () => { const both = d.offer[he], r = offers(c, who); if (r) end(r); else { play('click'); if (!f.a && !f.x && !both) { to(he); return; } commit(); tick(0); } },
    say: ended ? '' : d.offer[he] ? `Settle, as he offers, ${odds()}` : d.offer[who] ? `Offered: ${odds()}. Take it back` : `Offer to settle, ${odds()}`,
    send, finish: () => { const r = endDuel(c); if (r) end(r); },
    horn, odds: mine, way: (d.says?.[who === c.me ? 0 : 1] ?? []).slice(0, 2).map((x) => `${x}.`).join(' ') || (d.says ? 'Neither line gave way.' : `${sideOf(c, he).general.name} has drawn up his men.`),
    X, ...(ended ? { end: ended, head: `Victory for ${small(sideOf(c, who).name)}` } : {}),
  };
  const back = (say?: string) => { if (!c.fight && !ended && who !== c.me) gaveWay(c, had.current); else if (!c.fight) delete c.two!.duel; if (who === c.me) { close(say); return; } home.current = true; setDown(true); sit(c.me); };
  if (down) return <Curtain key={`${who}${home.current}`} c={c} who={who} say={home.current ? 'The map is yours again.' : d.offer[he] ? 'He offers to leave it to the staff.' : d.given ? told() : !f.a && !f.x ? `${name} ${many(name) ? 'come' : 'comes'} to ${placeOf(c, f.at).name}.` : 'Your orders.'} open={() => { if (home.current) close(); else setDown(false); }} />;
  return <Fight key={`${who}${ended ? 'e' : ''}`} c={her} f={v} commit={commit} close={back} menu={menu} pair={pair} />;
}

// —— by letter ——
function Letter({ c, answer, leave }: { c: Conquest; answer: (x: Conquest) => void; leave: () => void }) {
  const t = useMemo(() => letterOf(c), [c.turn, c.me, c.phase]), [said, setSaid] = useState(''), [typed, setTyped] = useState(''), s = sideOf(c, c.me), top = useRef<HTMLDivElement>(null), area = useRef<HTMLTextAreaElement>(null); useKeys(leave);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const copy = () => { const ok = () => setSaid('Copied. Send it to your friend.'), by = () => { area.current?.select(); setSaid(document.execCommand?.('copy') ? 'Copied. Send it to your friend.' : 'It is marked: copy it by hand.'); }; if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(ok, by); else by(); };
  const read = (x: string) => { setTyped(x); if (x.trim().length < 40) { setSaid(''); return; } const n = unpack(x); setSaid(''); if (!n?.two?.letter) setSaid('That is no letter of this war.'); else if (n.seed !== c.seed || n.war !== c.war) setSaid('That letter belongs to another war.'); else if (stepOf(n) <= stepOf(c)) setSaid('That letter is older than yours.'); else answer(n); };
  return <div class="cq du-letter" style={{ ...colours(war(c), c.me), '--du': s.colour }} ref={top}>
    <div class="du-man" aria-hidden="true"><Fig art={chiefArt(c, c.me)} w={150} h={165} x={-74} y={-158} /></div>
    <h1>A letter to {small(s.name)}</h1><p>{war(c).name}, {yearLabel(yearAt(c))}, turn {c.turn} of {c.of}.</p>
    <textarea ref={area} readOnly rows={5} value={t} aria-label="The letter" onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />
    <button class="btn primary" data-first onClick={copy}>Copy the letter</button>
    {c.phase !== 'over' && <label><span>His answer</span><input value={typed} placeholder="CONQUEST1:" autocomplete="off" spellcheck={false} onInput={(e) => read((e.target as HTMLInputElement).value)} /></label>}
    <p class="du-said" role="status">{said}</p><button class="linkish" data-back onClick={leave}>Leave it for now</button>
  </div>;
}

// —— the war ——
/** what the other has done since, for the one who comes back to the map: the worst of it first */
function news(c: Conquest): string | undefined { const l = [...(c.two?.told ?? []), ...c.news], w = (x: (typeof l)[number]) => (x.good === false ? (x.kind === 'take' ? 4 : 2) : x.good ? 1 : 0), top = [...l].sort((x, y) => w(y) - w(x)).slice(0, 2); return top.length ? l.filter((x) => top.includes(x)).map((x) => `${x.text}.`).join(' ') : undefined; }
export function Duo({ c, go, leave }: { c: Conquest; /** another war begins, or an answer has come */ go: (c: Conquest) => void; leave: () => void }) {
  heed(); const [, tick] = useReducer((n: number) => n + 1, 0), two = c.two!, [down, setDown] = useState(true), [nth, next] = useState(0), over = c.phase === 'over', begun = useRef(c.turn === 1 && c.me === two.first), out = () => { keepWar(c); leave(); };
  const swap = (x: Conquest) => { for (const k of Object.keys(c)) delete (c as unknown as Record<string, unknown>)[k]; Object.assign(c, x); keepWar(c); setDown(true); next(nth + 1); };
  const pass = () => { const was = c.me; hand(c); /* the war ended with his turn: he sees how, and writes to his friend from there (R833) */ if (two.letter) { if ((c.phase as string) === 'over') { if (c.me !== was) change(c); } else two.sent = true; } keepWar(c); begun.current = false; play('month'); setDown(true); next(nth + 1); };
  if (two.sent) return <Letter c={c} leave={out} answer={(x) => { delete x.two!.sent; swap(x); }} />;
  const last = two.letter && !two.closed ? () => { change(c); two.sent = two.closed = true; keepWar(c); tick(0); } : undefined;
  if (over) return <Peace c={c} go={go} leave={out} letter={last} />;
  const who = two.duel?.at ?? c.me; if (down) return <Curtain key={nth} c={c} who={who} first={begun.current || !!two.letter} say={`${war(c).name}, turn ${c.turn} of ${c.of}.`} open={() => { begun.current = false; setDown(false); }} leave={out} />;
  const give = (shut: () => void) => store.ask({ title: 'Give the war up?', text: `${sideOf(c, other(c.me)).name} will have won it.`, yes: 'Give it up', run: () => { yieldWar(c); keepWar(c); shut(); tick(0); } });
  return <Campaign key={nth} c={c} leave={out} again={() => undefined} two={{ end: pass, Fight: DuoFight, line: news(c) }}
    life={{ keep: () => keepWar(c), left: `turn ${c.turn} of ${c.of}`, bar: null, end: <Peace c={c} go={go} leave={out} letter={last} />,
      menu: (shut, settings) => <Menu c={c} shut={shut} leave={out} settings={settings} open={(x) => { const is = letterIs(x, c); if (is !== 'new') return is === 'old' ? 'You have answered that letter already.' : 'That letter lies before you.'; shut(); if (x.two && x.seed === c.seed && x.war === c.war) swap(x); else go(x); return undefined; }} more={!c.fight && <button class="btn" onClick={() => give(shut)}>Give the war up</button>} /> }} />;
}
/** The end, for both to see. */
function Peace({ c, go, leave, letter }: { c: Conquest; go: (c: Conquest) => void; leave: () => void; letter?: () => void }) {
  const w = c.won ?? c.me, l = other(w), a = sideOf(c, w), b = sideOf(c, l), t = w === c.me ? c.tally : c.two!.away.tally ?? c.tally, seen = useMemo(() => eyes(c, w, undefined), [c, w]), f = factumOf(c.war), top = useRef<HTMLDivElement>(null); useKeys(leave);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const how = c.how === 'army' ? `${b.name} ${many(b.name) ? 'have' : 'has'} no army left.` : c.how === 'terms' ? `${b.name} ${many(b.name) ? 'give' : 'gives'} the war up.` : c.how === 'end' ? `The seasons have run out: ${held(c, w).length} places to ${held(c, l).length}.${held(c, w).length === held(c, l).length ? ' Whoever moved second wins an even count.' : ''}` : `${a.name} ${many(a.name) ? 'hold' : 'holds'} ${held(c, w).length} places of ${Object.keys(c.towns).length}.`;
  const again = (turn: boolean) => { if (!f) return; const g = turn ? { ...f, first: 1 - f.first } : f; go(twoAt(g, turn ? other(w) : w, !!c.two?.letter)); };
  return <div class="cq cq-over" style={colours(war(c), w)} ref={top} data-won={w}><EndScene c={seen} />
    <div class="cq-last"><h1>{a.name} {many(a.name) ? 'have' : 'has'} won the war</h1><p>{how}</p>
      <dl class="cq-sum">{([['Turns', t.turns || c.turn], ['Battles won', `${t.won} to ${t.lost}`], ['Bands lost', `${t.bands} to ${t.hisBands}`]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {f && <p class="cq-note">The code of this war: <b>{codeOf(f)}</b></p>}
      <div class="row">{letter && <button class="btn primary" data-first onClick={letter}>Write to your friend</button>}{isMade(c.war) && <button class={`btn ${letter ? '' : 'primary'}`} data-first={letter ? undefined : true} onClick={() => again(false)}>Fight it again</button>}{isMade(c.war) && <button class="btn" onClick={() => again(true)}>Again, the other first</button>}<button class="btn" data-back onClick={leave}>Another war</button></div></div>

  </div>;
}
