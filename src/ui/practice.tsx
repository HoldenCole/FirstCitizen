// Practice (R749): five short lessons, each played on the very screens of the wars (fieldGame.tsx, siegeGame.tsx, seaGame.tsx and the
// front rank), as conquestBattles.tsx plays a battle outside a war. First the signs, one body at a time: he answers with an order,
// it is played, and he is told what it was. Then one small whole fight, where each turn says what there was to read. The questions
// and the weighing are engine/conquest/drill.ts and drillRank.ts, the words that the hand shows drillWords.ts. It gives nobody
// anything, and touches no life and no war.
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import * as A from '../engine/acies';
import type { Acies, Order } from '../engine/acies';
import { foretold, playPlain } from '../engine/conquest/augur';
import { advice, answer, didWords, fairFight, meansOf, nextProblem, readings, rowOf, sayingOf, SUBJECTS, type Answer, type Dice, type Outcome, type Problem, type Reading1, type Signed, type Subject } from '../engine/conquest/drill';
import { added, costOf, goodDeed, goodOf, handWords, NOTHING, rankCame, rankTip, newRank, rankRow, readingOf, stand, wentWell, wiser, type Came, type Moment, type Stand } from '../engine/conquest/drillRank';
import { FIRST, IN_FIGHT, WORDS, youDid, type Part, type Word } from '../engine/conquest/drillWords';
import type { Conquest, Fight as WarFight } from '../engine/conquest/state';
import { movedNow, playField, playSea, playWall, taleOf, wentNow, type Teller } from '../engine/conquest/tale';
import { trying } from '../engine/conquest/worth';
import type { Meaning } from '../engine/signa';
import type { Navalia, Signal } from '../engine/navalia';
import type { Move, Obsidio } from '../engine/obsidio';
import { nameOf } from '../engine/obsidio';
import { laneName as seaName } from '../engine/navalia';
import { aimMet, doDeed, renownOf, talkOf, type Deed, type Ordo } from '../engine/ordo';
import type { GameState } from '../engine/types';
import { pct } from './conquestKit';
import { Ask, AskKey } from './conquestAsk';
import { AIM, covered, DEED, Field, Rank, STANDING, type OwnWords } from './fieldGame';
import { seenField, seenSea, seenWall } from './foeSigns';
import { moveFocus, typing } from './keys';
import { Best, Leaf, SHORT, SignTable, Ten, verbFor, WorkOn } from './practiceSigns';
import { COLOURS, lookOf, RankPicture, SubjectArt, VIEW } from './practiceArt';
import { finished, hasWon, learnt, practised, taught, wonOne } from './practiceKeep';
import { cameOf, COURSE, IN_SHORT, RULES, seaTips, wallTips, type Tip } from '../engine/conquest/school';
import { fieldTips } from './coach';
import { Hand, there } from './practiceHand';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';
import { Duel } from './duel';
import { newDuel, strike, type Certamen } from '../engine/conquest/duel';
import { play } from './sound';
import { Earned } from './conquestPraemia';
import './conquest.css';
import './conquestBattles.css';
import './practice.css';

const luck = (): number => Math.floor(Math.random() * 2 ** 31), up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1), count = (n: number): string => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
export const LESSON: Record<Subject, [string, string]> = { field: ['A battle', 'three bodies, one order a turn'], out: ['Taking a town', 'a ram at the gate, and men on the wall'], rank: ['In the front rank', 'you, two neighbours, three of them'], in: ['Holding a town', 'they are outside, and help is coming'], sea: ['At sea', 'rams, oars, hooks and fire'] };
type Any = Acies | Obsidio | Navalia;
const ALONE = { war: '', me: 0, tally: { won: 0, lost: 0 } } as unknown as Conquest;
const signOf = (k: Signed, x: Any, at: number): string => (k === 'field' ? seenField(x as Acies, at) : k === 'sea' ? seenSea(x as Navalia, at) : seenWall(x as Obsidio, at));
const placeOf = (k: Signed, x: Any, at: number): string => (k === 'field' ? A.laneName(x as Acies, at) : k === 'sea' ? seaName(x as Navalia, at).replace(/^the /, 'your ') : nameOf(x as Obsidio, at));
const short = (t: string): string => up(t.replace(/^your /, ''));

/** one thing that was asked, and how it went; for the front rank it is a moment and not a sign */
interface Read { name: string; good: boolean; sign?: string; /** the usual answer, and it went wrong this time: nothing to work on */ usual?: boolean; /** the front rank as it stood */ o?: Ordo; means?: Meaning[] }

// —— the frame that all of it stands in ——
function Page({ k, part, tally, of, children, leave, more, ask, cls = '', k2, head }: { /** what stands over it, where that is not the lesson's name */ head?: string; k: Subject; part: string; tally?: Read[]; of?: number; children: ComponentChildren; leave: () => void; more?: ComponentChildren; ask?: Partial<WarFight>; cls?: string; k2?: string }) {
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, [k2]);
  useKeys(top, leave);
  return <div class={`cq cq-fight pb-fight pr ${cls}`} style={COLOURS} ref={top}><div class="fg-head"><h2>{head ?? LESSON[k][0]}</h2><span class="fg-place">{part}</span>
    {tally && of !== undefined && <span class="pr-tally" aria-label={`${tally.length} of ${of} asked, ${tally.filter((x) => x.good).length} read rightly`}>{Array.from({ length: of }, (_, i) => <Leaf key={i} is={tally[i] ? (tally[i].good ? 'good' : 'bad') : i === tally.length ? 'now' : 'yet'} />)}</span>}
    {more}{ask && <AskKey />}<button class="linkish fg-quick" data-back onClick={leave}>Leave</button></div>{children}
    {ask && <Ask c={ALONE} plain now={ask.p ?? 0.5} f={{ kind: k, p: 0.5, ...ask } as unknown as WarFight} />}</div>;
}
/** Escape goes back; the arrows go from button to button where no battle is played. */
function useKeys(top: { current: HTMLElement | null }, back: () => void): void {
  const go = useRef(back); go.current = back;
  useEffect(() => { const key = (e: KeyboardEvent) => { const el = top.current; if (!el || e.defaultPrevented || typing(e) || e.repeat || el.closest('[hidden]') || covered(el)) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); go.current(); } else if (e.key.startsWith('Arrow') && !el.querySelector('.fg-play')) { e.preventDefault(); e.stopImmediatePropagation(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key, true); return () => document.removeEventListener('keydown', key, true); }, []);
}
/** A word is shown until something is done, and then not again in this lesson. */
function useWord(list: readonly Word[], turn: string | number, on: boolean): Word | undefined {
  const said = useRef(new Set<string>()), now = useRef<{ turn: string | number; w?: Word }>({ turn: '' }), [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { if (!on || now.current.turn === turn) return; const t = setTimeout(() => { const w = list.find((x) => !said.current.has(x.at) && there(x.at)); if (w) said.current.add(w.at); now.current = { turn, w }; tick(0); }, 60); return () => clearTimeout(t); }, [turn, on]);
  return on && now.current.turn === turn ? now.current.w : undefined;
}
/** whether an order is given: the buttons know */
function useGiven(turn: string | number): boolean { const [g, set] = useState(false); useEffect(() => { set(false); const f = () => setTimeout(() => set(!!document.querySelector('.pr .fg-verbs .fg-verb.on')), 0); document.addEventListener('click', f); document.addEventListener('keyup', f); return () => { document.removeEventListener('click', f); document.removeEventListener('keyup', f); }; }, [turn]); return g; }

// —— the signs ——
const QUESTION: Record<Signed, string> = { field: 'What will they do next? Give the order that beats it.', out: 'What are they about at the gate? Answer with an order.', in: 'What are they about before the gate? Answer with an order.', sea: 'What are they about in the middle? Answer with a signal.' };
const verdict = (good: boolean, fair: boolean, luck: boolean): string => (luck ? 'Luck, this time' : good ? 'Well read' : fair ? 'Read rightly, and they did the rarer thing' : 'Not this time');
function After({ p, r }: { p: Problem; r: Outcome }) {
  return <div class="pr-after"><p class={`pr-verdict ${(r.good || r.fair) && !r.luck ? 'good' : ''}`}><Leaf is={(r.good || r.fair) && !r.luck ? 'good' : 'bad'} />{verdict(r.good, r.fair, !!r.luck)}{r.luck && <small>Better as a rule: <b>{verbFor(p.k, r.luck.act)}</b></small>}{r.better && <small>Better this time: <b>{verbFor(p.k, r.better.act)}</b></small>}</p><Ten k={p.k} sign={SHORT[p.k][p.sign]} means={p.means} now={r.act} /></div>;
}
function Signs({ k, done, leave, table }: { k: Signed; done: (l: Read[]) => void; leave: () => void; table: () => void }) {
  const dice = useRef<Dice>({ rng: luck() }).current, [row] = useState(() => rowOf(dice, k)), [i, go] = useState(0), [p, setP] = useState(() => nextProblem(dice, k, row[0], [])), [r, setR] = useState<Outcome>(), tally = useRef<Read[]>([]).current, ahead = useRef<Problem | undefined>(undefined), past = useRef<string[]>([]);
  // what is best is looked up before the round is played on the same men: afterwards there is nothing left to choose
  const looked = useRef(-1), look1 = () => { if (looked.current !== i) { looked.current = i; past.current.push(advice(p).act); } };
  // the next one is looked for while he thinks about this one
  useEffect(() => { if (i + 1 >= row.length) return; const t = setTimeout(() => { look1(); ahead.current = nextProblem(dice, k, row[i + 1], past.current); }, 500); return () => clearTimeout(t); }, [i]);
  const send = (l: readonly Answer[]) => { look1(); const x = answer({ rng: luck() }, p, l); tally.push({ name: SHORT[k][p.sign], sign: p.sign, good: (x.good || x.fair) && !x.luck, usual: x.fair, means: p.means }); setR(x); };
  const next = () => { if (i + 1 >= row.length) { done(tally); return; } const n = ahead.current ?? nextProblem(dice, k, row[i + 1], past.current); ahead.current = undefined; setP(n); setR(undefined); go(i + 1); };
  const given = useGiven(i), word = useWord(WORDS[k], i, i > 0 && !r), x = p.x, own: OwnWords = { one: true, at: p.at, line: QUESTION[k], none: () => 'They only look on today.', end: r ? `${r.truth} ${r.came}` : '', ...(k === 'field' ? { names: [0, 1, 2].map((j) => short(A.laneName(x as Acies, j)).replace('horse', '') + (/horse/.test(A.laneName(x as Acies, j)) ? 'horse' : '')) } : {}), after: { next: i + 1 < row.length ? 'The next sign' : 'How you read them', note: r ? <After p={p} r={r} /> : null } }, asked = `${x.mind ? `Their general is called ${x.mind.t}. ` : ''}${QUESTION[k]}`, look = useMemo(() => lookOf(k, x), [p]);
  return <Page k={k} part="The signs, one at a time" tally={tally} of={row.length} leave={leave} cls="pr-signs" k2={`${i}${!!r}`} more={<button class="linkish fg-quick" onClick={table}>All signs</button>} ask={k === 'field' ? { a: x as Acies } : { x: x as Obsidio }}>
    <div class={`fg fg-on-${look.ground}`}>
      {k === 'field' ? <Field key={i} a={x as Acies} look={look} own={own} open={false} send={send} done={next} /> : k === 'sea' ? <Sea key={i} n={x as Navalia} own={own} open={false} said={r ? undefined : asked} turn={send} done={next} /> : <Siege key={i} o={x as Obsidio} look={look} own={own} open={false} said={r ? undefined : asked} turn={send} done={next} />}
    </div>
    {!r && i === 0 && <Hand key={given ? 'b' : 'a'} at={given ? 'trumpet' : 'sign'} line={FIRST[k][given ? 1 : 0]} />}{!r && word && !given && <Hand at={word.at} line={word.line} />}
  </Page>;
}

// —— the rules, before anything is asked (R880; of a wall and the sea since R883) ——
const SIDES: Record<Signed, number> = { field: 1, out: 1, in: 1, sea: 2 };
function Learn({ k, done, leave }: { k: Signed; done: () => void; leave: () => void }) {
  const all = COURSE[k], [i, go] = useState(0), [nth, again] = useState(0), r = all[i], x = useMemo(() => r.make(), [i, nth]), [res, setRes] = useState<{ good: boolean; line: string }>(), tell = useRef<Teller>({}).current, given = useGiven(`${i}.${nth}`), look = useMemo(() => lookOf(k, x), [x]), last = i + 1 >= all.length;
  const send = (l: readonly Answer[]) => {
    const s = { rng: luck() } as GameState; if (k === 'field') playField(tell, s, x as Acies, [...l] as Order[], () => 0.5); else if (k === 'sea') playSea(tell, s, x as Navalia, [...l] as Signal[], () => 0.5); else playWall(tell, s, x as Obsidio, [...l, { at: -1, act: 'own' }] as Move[], () => 0.5); // the officers add nothing of their own
    const c = cameOf(k, i, x, l[0]?.act ?? ''); x.over = c.good ? 'won' : 'lost'; if (k !== 'field' && x.last) (x.last as { says: string[] }).says = []; if (x.mind) delete x.mind.why; setRes(c);
  };
  const next = () => { const good = res?.good; setRes(undefined); if (!good) { again((n) => n + 1); return; } if (last) { taught(k); done(); } else go(i + 1); }, skip = () => { taught(k); done(); };
  const mark: Tip[] = [{ at: SIDES[k], act: r.act, line: '' }], own: OwnWords = { one: true, at: SIDES[k], bare: true, none: () => 'They only look on today.', ...(k === 'field' ? { names: ['Left', 'Middle', 'Right'] } : {}), end: res?.line ?? '', does: (j) => (j !== SIDES[k] || res ? '' : r.does), after: { next: !res?.good ? 'Try again' : last ? `Now ${LESSON[k][0].toLowerCase()}` : 'Next', note: last && res?.good ? <p class="pr-rules">{k === 'field' ? RULES.map((q) => <span key={q.act}>They {q.his === 'rest' ? 'wait' : q.his === 'press' ? 'come on' : 'charge'}: <b>{verbFor('field', q.act)}</b></span>) : IN_SHORT[k]}</p> : null } };
  return <Page k={k} part={`The ${count(all.length)} rules, ${i + 1} of ${all.length}`} leave={leave} cls="pr-signs" k2={`${i}.${nth}.${!!res}`} more={<button class="linkish fg-quick" onClick={skip}>To the fight</button>}>
    <div class={`fg fg-on-${look.ground}`}>{k === 'field' ? <Field key={`${i}.${nth}`} a={x as Acies} look={look} own={own} tips={mark} open said={r.line} send={send} done={next} /> : k === 'sea' ? <Sea key={`${i}.${nth}`} n={x as Navalia} own={own} tips={mark} open said={res ? undefined : r.line} turn={send} done={next} /> : <Siege key={`${i}.${nth}`} o={x as Obsidio} look={look} own={own} tips={mark} open said={res ? undefined : r.line} turn={send} done={next} />}</div>
    {!res && (given || i === 0) && <Hand key={given ? 'b' : 'a'} at={given ? 'trumpet' : r.act as Part} line={given ? `Now ${k === 'field' ? 'the trumpet' : k === 'sea' ? 'make the signal' : 'give the word'}: both sides move at once` : k === 'field' ? 'This order beats it' : 'This is the order'} />}
  </Page>;
}

// —— one whole fight ——
const KIND = { field: 'field', out: 'siege', in: 'siege', sea: 'sea' } as const;
function Whole({ k, large, done, leave, table, learn }: { /** the rules once more */ learn: () => void; k: Signed; large: boolean; done: (l: Read[], won: boolean, tale?: string) => void; leave: () => void; table: () => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), dice = useRef<Dice>({ rng: luck() }).current, x = useRef<Any | undefined>(undefined), tell = useRef<Teller>({}).current, reads = useRef<Read[]>([]).current, said = useRef<string | undefined>(undefined), odds = useRef({ turn: 0, p: 0 }).current, first = useRef(0), [told, tellMe] = useState(() => !wonOne(k)); x.current ??= fairFight(dice, k, large); const b = x.current;
  const chance = (): number => { if (b.over) return b.over === 'won' ? 1 : 0; if (trying()) return foretold(KIND[k], b, 40); /* the turn is only tried again (worth.ts) */ if (odds.turn !== b.turn) { odds.turn = b.turn; odds.p = foretold(KIND[k], b, 40); if (!first.current) first.current = odds.p; } return odds.p; };
  const send = (l: readonly Answer[]) => {
    const was = readings(k, b, l.filter((o) => !('lane' in o) || (o.lane as number) >= 0)).map((q: Reading1) => ({ ...q, name: signOf(k, b, q.at), place: placeOf(k, b, q.at), means: meansOf(k, b, q.at) })), s = dice as GameState, before = chance(), told1 = (q: { at: number; act?: string }): boolean => !!tips?.some((t) => t.at === q.at && l.some((o) => o.act === t.act && ((o as Order).lane ?? (o as Move).at) === t.at)); let had = true; const c = (): number => (trying() ? chance() : had ? ((had = false), before) : chance());
    if (k === 'field') playField(tell, s, b as Acies, [...l] as Order[], c); else if (k === 'sea') playSea(tell, s, b as Navalia, [...l] as Signal[], c); else playWall(tell, s, b as Obsidio, [...l] as Move[], c);
    for (const q of was) reads.push({ name: q.name, sign: q.sign, good: q.good || !!q.usual || told1(q), ...(q.usual || told1(q) ? { usual: true } : {}), means: q.means });
    const t = tell.told![tell.told!.length - 1], q = was[0], what = q && sayingOf(t, q.place), mine = q && youDid(k, l.find((o) => ((o as Order).lane ?? (o as Move).at) === q.at)?.act ?? '');
    // where it was, what he did, what they did; and the better thing, where there was one (R883)
    said.current = q ? `${up(q.place)}: ${mine ? `${mine}, and ` : ''}${didWords(k, q.act)}.${what && mine ? ` ${up(what)}.` : ''}${q.better && !q.usual && !told1(q) ? ` Better: ${verbFor(k, q.better).toLowerCase()}.` : ''}` : undefined;
    // the reading was good and the day still turned: then it says what turned it (R752)
    const bare = (x: string): string => x.toLowerCase().replace(/, (?:though nobody came|for little)\b.*$/, '').replace(/\.$/, '');
    if (t.said && !b.over && !(what && bare(t.said).includes(bare(what)))) said.current = said.current ? `${said.current} But ${t.said.charAt(0).toLowerCase()}${t.said.slice(1)}` : t.said; tick(0);
  };
  const settle = () => { playPlain(KIND[k], b, dice as GameState, false, 0); play(b.over === 'won' ? 'victory' : 'defeat'); end(); }, end = () => { if (b.over === 'won') hasWon(k); done(reads, b.over === 'won', taleOf(tell, b.over === 'won', first.current, undefined, undefined, KIND[k] === 'siege')); };
  const span = KIND[k] === 'siege' ? 'round' : 'turn', p = chance(), given = useGiven(b.turn), word = useWord(IN_FIGHT[k], b.turn, !b.over), look = useMemo(() => lookOf(k, b), []), turnOf = b.turn;
  const tips = useMemo(() => (!told || b.over ? undefined : k === 'field' ? fieldTips(b as Acies) : k === 'sea' ? seaTips(b as Navalia) : wallTips(b as Obsidio)), [turnOf, told, b.over]), w0 = wentNow(tell, b), went = w0 && { ...w0, plain: true };
  return <Page k={k} part="A whole fight" leave={leave} k2="whole" ask={k === 'field' ? { a: b as Acies, p } : { x: b as Obsidio, p }} more={<><span class="fg-turns"><span>{b.over ? '' : b.turn === b.of ? `last ${span}` : `${span} ${b.turn} of ${b.of}`}</span></span>{!b.over && <button class="linkish fg-quick" onClick={settle}>Settle it, {pct(p)}</button>}{!b.over && <button class="linkish fg-quick" data-advice onClick={() => tellMe(!told)}>{told ? 'Hide the advice' : 'Show the advice'}</button>}{!b.over && b.turn === 1 ? <button class={`linkish fg-quick ${told ? 'pr-more' : ''}`} onClick={learn}>The rules</button> : <button class={`linkish fg-quick ${told ? 'pr-more' : ''}`} onClick={table}>All signs</button>}</>}>
    <div class={`fg fg-on-${look.ground}`}>
      {k === 'field' ? <Field a={b as Acies} army look={look} open={false} tips={tips} went={went} moved={movedNow(tell, b)} odds={p} said={said.current} send={send} done={end} /> : k === 'sea' ? <Sea n={b as Navalia} open={false} tips={tips} went={went} moved={movedNow(tell, b)} odds={p} said={said.current} turn={send} done={end} /> : <Siege o={b as Obsidio} look={look} open={false} tips={tips} went={went} moved={movedNow(tell, b)} odds={p} said={said.current} turn={send} done={end} />}
    </div>
    {word && !given && <Hand at={word.at} line={word.line} />}
  </Page>;
}

// —— the front rank ——
const MOMENT: Record<Moment, string> = { aimed: 'an arm over you', aside: 'an arm over another', open: 'an open guard', trick: 'a sly man, open', lean: 'they lean', hole: 'a hole', down: 'a man down', breath: 'no breath left' };
const copy = (o: Ordo): Ordo => JSON.parse(JSON.stringify(o)) as Ordo;
/** what each moment calls for, in a line */
const CALLS: Record<string, string> = { [MOMENT.aimed]: 'Shield up, or shove him before he strikes', [MOMENT.aside]: 'Cover the man he looks at', [MOMENT.open]: 'Strike him, now or never', [MOMENT.trick]: 'Leave him alone, and do something else', [MOMENT.lean]: 'Shove, or strike: the line must not go back', [MOMENT.hole]: 'Into the gap: it is there for one turn', [MOMENT.down]: 'Drag him out before he is trodden down', [MOMENT.breath]: 'Shield up: breath comes back behind it' };
const deedName = (o: Ordo, d: Deed): string => (d.startsWith('foe') ? `Strike ${o.foes[Number(d[3])].kind === 'brute' && o.foes.filter((x) => x.hp > 0 && x.kind === 'brute').length === 1 ? 'the big one' : STANDING[Number(d[3])]}` : DEED[d](o));
function RankSigns({ done, leave }: { done: (c: Came, work?: Read) => void; leave: () => void }) {
  const dice = useRef<Dice>({ rng: luck() }).current, [row] = useState(() => rankRow(dice)), [i, go] = useState(0), [q, setQ] = useState<Stand>(() => stand(dice, row[0])), [r, setR] = useState<{ well: boolean; came: Came; better?: string; line: string }>(), tally = useRef<Read[]>([]).current, sum = useRef<Came>(NOTHING), ahead = useRef<Stand | undefined>(undefined);
  useEffect(() => { if (i + 1 >= row.length) return; const t = setTimeout(() => { ahead.current = stand(dice, row[i + 1]); }, 600); return () => clearTimeout(t); }, [i]);
  // what came of it is what counts in the line; a deed that would mostly do better is a word beside it (R884)
  const send = (d: Deed) => { const o = q.o, was = copy(o), line = readingOf(q.m, o), best = d !== 'back' && goodDeed(q.worth, d) ? undefined : deedName(o, wiser(q.m, o, q.worth)); doDeed({ rng: luck() } as GameState, o, d); if (!o.over) o.over = 'held'; const came = rankCame(was, o), well = wentWell(came), said = o.says.filter((t) => !/trumpet calls/.test(t)).slice(0, 2); o.says = said.length ? said : ['Nobody is hit']; sum.current = added(sum.current, came); tally.push({ name: MOMENT[q.m], good: well, ...(best ? {} : { usual: true }), o: was }); setR({ well, came, line, ...(best ? { better: best } : {}) }); };
  const next = () => { if (i + 1 >= row.length) { done(sum.current, tally.find((x) => !x.good && !x.usual)); return; } const n = ahead.current ?? stand(dice, row[i + 1]); ahead.current = undefined; setQ(n); setR(undefined); go(i + 1); }, word = useWord(WORDS.rank, i, !r);
  return <Page k="rank" part={`Hard moments, ${i + 1} of ${row.length}`} leave={leave} cls="pr-signs" k2={`${i}${!!r}`} ask={{ o: q.o }}>
    <div class="fg fg-on-plain"><Rank key={i} o={q.o} v={VIEW} open={false} send={send} done={next} after={{ next: i + 1 < row.length ? 'The next moment' : 'How you did', note: r ? <div class="pr-after"><p class={`pr-verdict ${r.well ? 'good' : ''}`}>{handWords(r.came, 2) || costOf(r.came)[0]}{handWords(r.came, 2) && costOf(r.came)[0] && <small>{costOf(r.came)[0]}</small>}</p><p class="pr-why">{r.better ? <>Mostly better: <b>{r.better}</b>. </> : null}{r.line}</p></div> : null }} /></div>
    {word && <Hand at={word.at} line={word.line} />}
  </Page>;
}
function RankWhole({ done, leave }: { done: (c: Came, o: Ordo) => void; leave: () => void }) {
  const dice = useRef<Dice>({ rng: luck() }).current, o = useRef<Ordo | undefined>(undefined), sum = useRef<Came>(NOTHING), [, tick] = useReducer((n: number) => n + 1, 0); o.current ??= newRank(dice); const b = o.current;
  const [told, tellMe] = useState(() => !wonOne('rank')), tip = useMemo(() => rankTip(b), [b.turn, b.over]);
  const send = (d: Deed) => { const was = copy(b); doDeed(dice as GameState, b, d); sum.current = added(sum.current, rankCame(was, b)); tick(0); };
  return <Page k="rank" part="A whole fight" leave={leave} k2="whole" ask={{ o: b }} more={<><span class="fg-turns"><span>{b.over ? '' : `turn ${b.turn} of ${b.of}`}</span></span>{!b.over && <button class="linkish fg-quick" data-advice onClick={() => tellMe(!told)}>{told ? 'Hide the advice' : 'Show the advice'}</button>}</>}><div class="fg fg-on-plain"><Rank o={b} v={VIEW} open={false} tip={told && tip ? { ...tip, say: deedName(b, tip.act).toLowerCase().replace(/^(cover|drag) (\w)/, (_x, v: string, n: string) => `${v} ${n.toUpperCase()}`) } : undefined} send={send} done={() => { if (dayWon(b)) hasWon('rank'); done(sum.current, b); }} /></div></Page>;
}
/** How a day in the line ends, by the rule of a life (engine/pugna.ts): driven back or dead it is lost, and it is won by what he did. */
const dayWon = (o: Ordo): boolean => !o.dead && o.over !== 'driven' && talkOf(o) >= 12;
function RankEnd({ came, o, work, again, on, onSay, leave, war }: { came: Came; /** the whole fight; without it, eight moments */ o?: Ordo; work?: Read; again: () => void; on: () => void; onSay: string; leave: () => void; war?: () => void }) {
  const lost = !!o && (o.dead || o.over === 'driven'), great = [came.killed && `${up(count(came.killed))} killed`, came.saved.length && `${count(came.saved.length)} saved`].filter((x): x is string => !!x), cost = costOf(came), rest = goodOf({ ...came, killed: 0, saved: [] }), fame = o && !o.dead ? renownOf(o) : 0;
  return <Page k="rank" part={o ? 'A whole fight' : 'Hard moments'} leave={leave} cls="pr-end" k2="end"><div class="fg fg-over pr-over2" data-end={lost ? 'lost' : 'won'}>
    <h2>{o ? (lost ? 'Defeat' : dayWon(o) ? 'Victory' : 'You held the line') : up(great.join(', ') || 'You came through it')}</h2>
    <div class="pb-told">{o && great.length > 0 && <p class="pr-great">{up(great.join(', '))}</p>}<p>{[rest.length ? `You ${rest.length > 1 ? `${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}` : rest[0]}` : '', ...(cost.length ? cost : ['You were not hit, and nobody beside you was'])].filter(Boolean).join('. ')}.</p>
      {o && <p>Your task, {AIM[o.aim ?? 'hold']}: <b>{aimMet(o) ? 'done' : 'not done'}</b>.{fame > 0 ? ` In the legions a day like this brings renown +${fame}.` : ''}</p>}
      {came.saved.length > 0 && <p>{came.saved.length > 1 ? 'They' : came.saved[0]} will tell the whole camp who came back for {came.saved.length > 1 ? 'them' : 'him'}.</p>}</div>
    {work ? <div class="pr-work">{work.o && <div class="pr-see"><RankPicture o={work.o} /></div>}<div><p>This one cost you: <b>{work.name}</b></p><p>{CALLS[work.name]}</p></div></div> : null}
    {o && <Earned />}
    <div class="pb-next"><button class="btn primary" data-first onClick={on}>{onSay}</button><button class="btn" onClick={again}>Again</button>{war && <button class="linkish" onClick={war}>To Conquest</button>}<button class="linkish" onClick={leave}>All lessons</button></div>
  </div></Page>;
}

// —— man against man (R786) ——
function Single({ leave, again }: { leave: () => void; again: () => void }) {
  const dice = useRef<Dice>({ rng: luck() }).current, d = useRef<Certamen | undefined>(undefined), [, tick] = useReducer((n: number) => n + 1, 0); d.current ??= newDuel(dice as GameState, { name: 'Their champion', p: 0.72 }); const x = d.current, [told, tellMe] = useState(() => !wonOne('single')); if (x.over === 'won') hasWon('single');
  return <Page k="rank" head="Single combat" part="One man and you" leave={leave} k2="single" more={<><span class="fg-turns"><span>{x.over ? '' : `turn ${x.turn} of ${x.of}`}</span></span>{!x.over && <button class="linkish fg-quick" data-advice onClick={() => tellMe(!told)}>{told ? 'Hide the advice' : 'Show the advice'}</button>}</>}><div class="fg fg-on-plain"><Duel d={x} tips={told} v={VIEW} send={(m) => { strike(dice as GameState, x, m); tick(0); }} end={<div class="cq-verbs"><button class="btn primary" data-first onClick={again}>Another man</button><button class="linkish" onClick={leave}>Leave</button></div>} /></div></Page>;
}

// —— how it went ——
function End({ k, reads, won, tale, fight, again, on, onSay, leave, war }: { k: Signed; reads: Read[]; won?: boolean; tale?: string; fight: boolean; again: () => void; on: () => void; onSay: string; leave: () => void; war?: () => void }) {
  const good = reads.filter((r) => r.good).length, miss = new Map<string, number>(); for (const r of reads) if (!r.good && !r.usual) miss.set(r.name, (miss.get(r.name) ?? 0) + 1); const work = [...miss].sort((a, b) => b[1] - a[1])[0]?.[0], miss1 = reads.find((r) => r.name === work && !r.good && !r.usual), means = miss1?.means;
  return <Page k={k} part={fight ? 'A whole fight' : 'The signs, one at a time'} leave={leave} cls="pr-end" k2="end"><div class="fg fg-over pr-over2" data-end={won === false ? 'lost' : 'won'}>
    <div class="pr-row" aria-hidden="true">{reads.map((r, i) => <Leaf key={i} is={r.good ? 'good' : 'bad'} />)}</div>
    <h2>{fight ? (won ? 'Victory' : 'Defeat') : `${up(count(good))} of ${count(reads.length)}`}</h2>
    <div class="pb-told"><p>{reads.length ? `${fight ? `You read ${count(good)} of ${count(reads.length)}` : `${good === reads.length ? 'Every one read rightly' : good * 2 === reads.length ? 'Half of them read rightly' : good * 2 > reads.length ? 'Most of them read rightly' : 'They fooled you more than once'}`}.` : 'You answered no sign.'}</p>{tale && <p>{tale}</p>}{fight && won === false && <p><b>How it is won:</b> {IN_SHORT[k]}</p>}</div>
    {work ? <div class="pr-work">{miss1?.sign && <WorkOn k={k} sign={miss1.sign} />}<div><p>Work on this one: <b>{work}</b></p>{means && <Ten k={k} sign={work} means={means} />}{miss1?.sign && <Best k={k} sign={miss1.sign} />}</div></div> : <p class="pr-work">Nothing fooled you today.</p>}
    {fight && <Earned />}
    <div class="pb-next"><button class="btn primary" data-first onClick={on}>{onSay}</button><button class="btn" onClick={again}>Again</button>{war && <button class="linkish" onClick={war}>To Conquest</button>}<button class="linkish" onClick={leave}>All lessons</button></div>
  </div></Page>;
}

type At = { k: Subject; step: 'learn' | 'signs' | 'fight' | 'read' | 'end'; nth: number; reads?: Read[]; won?: boolean; tale?: string; large?: boolean; /** the front rank: what came of it */ came?: Came; o?: Ordo; work?: Read };
/** Each begins with its rules, once, and then with the fight; the signs one at a time come after it. The front rank is learnt by doing it, and its hard moments come after it too. */
const door = (k: Subject): At['step'] => (k === 'rank' || learnt(k) ? 'fight' : 'learn');
/** `over`: it was opened out of a battle, and goes back to it. */
export function PracticePage({ back, first, table: atTable, war, over }: { back: () => void; first?: Subject; table?: boolean; war?: () => void; over?: boolean }) {
  const [at, setAt] = useState<At | undefined>(first && !atTable ? { k: first, step: door(first), nth: 0 } : undefined), [table, setTable] = useState(!!atTable), [single, setSingle] = useState(0), had = useRef<Read[]>([]);
  const go = (k: Subject, step: At['step'], more: Partial<At> = {}) => { play('click'); setAt((o) => ({ k, step, nth: (o?.nth ?? 0) + 1, ...more })); }, menu = () => { setAt(undefined); };
  const shut = () => { if (atTable && !at) back(); else setTable(false); };
  const page = single ? <Single key={single} leave={() => setSingle(0)} again={() => setSingle((n) => n + 1)} /> : !at ? <Menu single={() => { play('click'); setSingle(1); }} back={back} go={(k) => go(k, door(k))} table={() => setTable(true)} war={war} over={over} /> : (() => {
    const { k, step, nth } = at, next = SUBJECTS[(SUBJECTS.indexOf(k) + 1) % SUBJECTS.length], seen = () => setTable(true);
    if (step === 'learn') return <Learn key={nth} k={k as Signed} done={() => { had.current = []; go(k, 'fight'); }} leave={menu} />;
    if (step === 'signs') { const done = (l: Read[]) => { had.current = l; go(k, 'read', { reads: [...l] }); }; return k === 'rank' ? <RankSigns key={nth} done={(came, work) => go(k, 'read', { came, work })} leave={menu} /> : <Signs key={nth} k={k} done={done} leave={menu} table={seen} />; }
    if (step === 'fight') { const done = (l: Read[], won: boolean, tale?: string) => { const all = [...had.current, ...l]; finished(k, all.filter((r) => r.good).length, all.length); go(k, 'end', { reads: l, won, tale, large: at.large }); }; return k === 'rank' ? <RankWhole key={nth} done={(came, o) => { const first = !practised().done.rank; finished(k, came.killed, came.saved.length); go(k, 'end', { came, o, large: first }); }} leave={menu} /> : <Whole key={nth} k={k} large={!!at.large} done={done} leave={menu} table={seen} learn={() => go(k, 'learn')} />; }
    if (k === 'rank') { const onward = step === 'end' && at.large; return <RankEnd came={at.came!} o={at.o} work={at.work} again={() => go(k, step === 'read' ? 'signs' : 'fight')} on={() => (step === 'read' ? go(k, 'fight') : over ? back() : onward ? go(k, 'signs') : go(next, door(next)))} onSay={step === 'read' ? 'A whole fight' : over ? 'Back to your battle' : onward ? 'The hard moments, one at a time' : `The next lesson: ${LESSON[next][0].toLowerCase()}`} leave={menu} war={step === 'end' ? war : undefined} />; }
    if (step === 'read') return <End k={k} reads={at.reads!} fight={false} again={() => go(k, 'signs')} on={() => go(k, 'fight')} onSay="Now a whole fight" leave={menu} />;
    const reading = !had.current.length; // the signs one at a time come after the first battle, and not before it
    return <End k={k} reads={at.reads!} won={at.won} tale={at.tale} fight again={() => { had.current = []; go(k, 'fight', { large: k === 'field' }); }} on={() => (over ? back() : reading ? go(k, 'signs') : go(next, door(next)))} onSay={over ? 'Back to your battle' : reading ? 'Learn to read their signs' : `The next lesson: ${LESSON[next][0].toLowerCase()}`} leave={menu} war={war} />;
  })();
  // the page of signs lies over the lesson, which stays as it is
  return <div class={over ? 'modal pr-over' : 'pr-root'}>{over && <i class="modal-close" style={{ display: 'none' }} />}{/* a controller's B goes back out of it */}{table && <SignTable moves first={at?.k} back={shut} />}<div class="pr-under" hidden={table}>{page}</div></div>;
}

function Menu({ back, go, table, war, over, single }: { single: () => void;  back: () => void; go: (k: Subject) => void; table: () => void; war?: () => void; over?: boolean }) {
  const top = useRef<HTMLDivElement>(null), did = practised().done; useKeys(top, back);
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  return <div class="cq cq-choose pr pr-menu" style={COLOURS} ref={top}>
    <div class="cq-top"><h1>Practice</h1><span class="cq-say">learn how each is won, and then win one</span><button class="linkish pb-door" onClick={table}>All signs</button><button class="linkish pb-out" data-back onClick={back}>{over ? 'Back to your battle' : 'Back'}</button></div>
    <div class="pr-five">{SUBJECTS.map((k, i) => { const d = did[k]; return <button key={k} data-first={SUBJECTS.find((q) => !did[q]) === k || (i === 0 && SUBJECTS.every((q) => did[q])) ? true : undefined} onClick={() => go(k)}><SubjectArt k={k} /><b>{LESSON[k][0]}</b><span>{LESSON[k][1]}</span><em>{d ? <><Leaf is="good" />{k === 'rank' ? 'done' : `done, ${d[0]} of ${d[1]} read`}</> : 'three to five minutes'}</em></button>; })}</div>
    <p class="pr-school">Between the armies: <button class="linkish" onClick={single}>Single combat</button>, one man and you. The map has a school of its own: {war ? <button class="linkish" onClick={war}>First command, in Conquest</button> : <b>First command, in Conquest</b>}</p>
  </div>;
}
