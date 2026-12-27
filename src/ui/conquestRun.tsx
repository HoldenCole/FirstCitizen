// Conquest: war after war (R753, engine/conquest/iter.ts). One page between the wars, which asks one thing at a time: what he is
// known for now, what he takes from the war that was won, and where he goes; and the war itself, which is played on the map of
// every other war. It has a shelf of its own: the campaign that is being fought waits where it was left.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { warOf } from '../data/conquest';
import { ageIn, fame, SCARS, type Man } from '../engine/conquest/dux';
import { duxArmy } from '../engine/conquest/duxWar';
import { WAYS } from '../engine/conquest/duxWays';
import { foeIn, goodRun, levelIn, manIn, markOf, moreIn, newRun, ranked, set, settleRun, SPOILS, takeSpoil, takeWay, type Mark, type Run } from '../engine/conquest/iter';
import { answerNote, between2, lastWord, noteOf, type Sworn } from '../engine/conquest/sworn';
import { MADE_AGES } from '../engine/conquest/factumMaps';
import { newConquest, noOther, seatOf } from '../engine/conquest/rules';
import { unpack } from '../engine/conquest/save';
import { held, other, placeOf, sideOf, war, type Conquest } from '../engine/conquest/state';
import { twistOf } from '../engine/conquest/twists';
import { yearLabel } from '../engine/util';
import type { InLife } from './conquest';
import { DuxFace } from './conquestDux';
import { colours, GIFTS, Roster, Verb } from './conquestKit';
import { WarMap } from './conquestMap';
import { moveFocus, typing } from './keys';
import { Modal } from './common';
import { cue } from './warSound';
import { play } from './sound';
import { store } from './store';
import { EndScene, Story } from './warEnd';
import { Earned } from './conquestPraemia';
import './conquestRun.css';

// —— the shelf ——
const KEY = 'first-citizen-conquest-road', BEST = 'first-citizen-conquest-roads', fresh = (): number => Math.floor(Math.random() * 2 ** 31);
export function keptRun(): Run | undefined {
  try { const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Run | null; if (!goodRun(r)) return undefined; if (r.war) { const c = unpack(JSON.stringify(r.war)); if (!c) return undefined; r.war = c; } return r; } catch { return undefined; }
}
const keepRun = (r: Run | undefined): void => { try { if (r) localStorage.setItem(KEY, JSON.stringify(r)); else localStorage.removeItem(KEY); } catch { /* it lasts as long as the page is open */ } };
export function marks(): Mark[] { try { const l = JSON.parse(localStorage.getItem(BEST) ?? '[]') as Mark[]; return Array.isArray(l) ? l.filter((x) => x && typeof x.name === 'string' && x.wars > 0) : []; } catch { return []; } }
const writeMark = (m: Mark): void => { if (!m.wars) return; try { localStorage.setItem(BEST, JSON.stringify(ranked([...marks(), m]))); } catch { /* unremembered */ } };
const wars = (n: number): string => `${n} ${n === 1 ? 'war' : 'wars'}`;

type Table = (p: { c: Conquest; leave: () => void; again: () => void; life: InLife }) => ComponentChildren;
export function Road({ back, Campaign }: { back: () => void; /** the table that a war is played on (ui/conquest.tsx) */ Campaign: Table }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), [r, setR] = useState<Run>(() => keptRun() ?? newRun(fresh())), [at, setAt] = useState(0), [playing, setPlaying] = useState(() => r.war?.phase === 'over'), top = useRef<HTMLDivElement>(null);
  const keep = () => { keepRun(r); tick(0); }, step = r.over ? 'over' : r.war ? 'war' : r.house.pick?.length ? 'way' : r.spoils ? 'spoil' : r.note ? 'note' : 'go';
  useEffect(() => { if (!playing) top.current?.querySelector<HTMLElement>('[data-first], .rn-three button, .rn-answer button')?.focus({ preventScroll: true }); }, [step, playing, r]);
  useEffect(() => {
    if (playing) return; const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return;
      if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (/^[1-9]$/.test(e.key) && !e.repeat) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-verbs button:not([disabled])')[Number(e.key) - 1]; if (b) { e.preventDefault(); b.click(); } }
    }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [playing]);
  const offer = r.offers?.[Math.min(at, r.offers.length - 1)] ?? r.now, sample = useMemo(() => r.war ?? (offer && newConquest(offer.war, offer.me, 'even', offer.seed)), [offer?.war, offer?.me, !!r.war]);
  if (r.war && playing) {
    const c = r.war, stop = () => { keepRun(r); setPlaying(false); };
    return <Campaign key={c.seed} c={c} leave={stop} again={stop} life={{ road: true, keep: () => keepRun(r), left: '', bar: <span class="cq-count">war <b>{c.run}</b></span>,
      menu: (shut, settings) => <Modal onClose={shut}><h2>War {c.run}</h2><div class="cq-menu"><p>{goal(c)}. Lose this war, and the road ends.</p><button class="btn primary" data-first onClick={shut}>Go on</button><button class="btn" onClick={settings}>Settings</button><button class="btn" onClick={() => { shut(); stop(); }}>Leave it for now</button></div></Modal>,
      end: <After c={c} n={r.wars + 1} f={r.foe} go={() => { settleRun(r); if (r.over) writeMark(markOf(r)); keepRun(r); setAt(0); setPlaying(false); cue('theme', 'romans'); }} /> }} />;
  }
  const m = manIn(r), side = sample ? sideOf(sample, sample.me) : undefined, w = sample && war(sample), l = marks(), begun = r.wars > 0 || !!r.war || !!r.over;
  const start = () => { const c = set(r, at); if (!c) return; keepRun(r); cue('theme', sideOf(c, c.me).look); play('battle'); setPlaying(true); };
  const anew = () => { const go = () => { const n = newRun(fresh()); setR(n); setAt(0); keepRun(undefined); play('click'); }; if (begun && !r.over) store.ask({ title: 'Begin another road?', text: `${m.name} goes home, after ${wars(r.wars)}.`, yes: 'Begin another', run: () => { writeMark(markOf(r)); go(); } }); else go(); };
  const note = step === 'note' ? noteOf(r) : undefined, his = sample ? sideOf(sample, other(sample.me)).colour : '#3a4a6a', year = MADE_AGES[r.age].year;
  return <div class="cq cq-choose rn" style={w && sample ? colours(w, sample.me) : undefined} ref={top} data-step={step}>
    <div class="cq-top"><h1>War after war</h1><span class="cq-say">{r.wars ? `${wars(r.wars)} won, ${yearLabel(MADE_AGES[r.age].year)} and after` : 'One man, his bands, and one war after another. Lose one, and it ends.'}</span><button class="linkish pb-out" data-back onClick={back}>Back to the wars</button></div>
    <div class="rn-mid">
      <div class="rn-man"><DuxFace m={m} year={MADE_AGES[r.age].year} cloak={side?.colour ?? '#8c2f22'} cls={m.died || r.over ? 'dx-dead' : ''} />
        <h2>{m.name}</h2><p>{who(m, r)}</p>{!r.war && r.wars > 0 && <Earned key={r.wars} />}
        {r.units.length > 0 && !r.over && sample && duxArmy2(sample, r) && <><Roster c={sample} a={duxArmy2(sample, r)!} /><p>{bandsSay(r)}</p></>}
        {!begun && <button class="linkish" onClick={anew}>Another man</button>}{begun && !r.over && <button class="linkish" onClick={anew}>Give up the road</button>}
      </div>
      {step === 'over' ? <Over r={r} l={l} cloak={his} /> : note ? <div class="rn-note"><DuxFace key={r.note!.id} m={note.foe ? r.foe! : { name: note.from, face: r.note!.face!, people: ['captain', 'hungry', 'builder'].includes(r.note!.id) && r.foe ? r.foe.people : m.people, born: year - 47 }} year={year} cloak={note.foe || r.note!.id === 'captain' ? his : '#6b5a45'} mood={note.foe ? -1 : undefined} /><blockquote>{note.lines.map((t) => <p key={t}>{t}</p>)}<footer>{note.from}{note.foe && r.foe!.us + r.foe!.him > 0 && <i>{between2(r.foe!)}</i>}</footer></blockquote></div> : <div class="rn-map">{sample && <WarMap c={sample} quiet />}{w && <div class="mk-title" key={w.id}><h2>{w.name}</h2><p>{step === 'way' || step === 'spoil' ? 'One of the next two' : goal(sample!)}</p></div>}{step === 'go' && r.foe && !r.next?.away && <SwornBy f={r.foe} year={year} cloak={his} />}</div>}
    </div>
    <div class="rn-foot">
      {step === 'way' && <><h3>What is he known for now?</h3><div class="cq-verbs rn-three">{r.house.pick!.map((x) => <Verb key={x} name={WAYS[x].name} say={WAYS[x].say} onClick={() => { takeWay(r, x); play('good'); keep(); }} />)}</div></>}
      {step === 'spoil' && <><h3>{r.picks === 1 ? 'Take one with you' : `Take ${r.picks} with you`}{r.dared && <small>{r.foe!.name} came, and ran: one thing more.</small>}</h3><div class="cq-verbs rn-three">{r.spoils!.map((x) => <Verb key={x} name={SPOILS[x].name} say={SPOILS[x].say} onClick={() => { takeSpoil(r, x); play('coin'); keep(); }} />)}</div></>}
      {note && <><h3>{note.foe ? 'What do you answer?' : 'What do you say?'}</h3><div class="cq-verbs rn-three rn-answer">{note.ways.map((x, i) => <Verb key={x.name} name={x.name} say={x.say} onClick={() => { if (answerNote(r, i)) { play(r.said?.good ? 'good' : 'bad'); keep(); } }} />)}</div></>}
      {step === 'go' && r.said && <p class="rn-said" data-good={r.said.good ? 'yes' : 'no'} role="status">{r.said.text}</p>}
      {step === 'go' && <><h3>{r.wars ? 'Where now?' : 'Where does he go?'}</h3><div class="rn-two" role="group" aria-label="The next war">{r.offers!.map((o, i) => <button key={o.war} class={`mk-side ${at === i ? 'on' : ''}`} aria-pressed={at === i} onClick={() => { setAt(i); play('click'); }}><span><b>{warOf(o.war).name}</b><i>{`against ${foeIn(o)}`}</i><em>{odds(r, i)}</em></span></button>)}</div><button class="btn primary cq-go" data-first onClick={start}>To war</button></>}
      {step === 'war' && <><h3>War {r.war!.run}, turn {r.war!.turn} of {r.war!.of}</h3><button class="btn primary cq-go" data-first onClick={() => { cue('theme', sideOf(r.war!, r.war!.me).look); setPlaying(true); }}>Go on with it</button></>}
      {step === 'over' && <button class="btn primary cq-go" data-first onClick={anew}>Take the road again</button>}
      {step === 'go' && !r.wars && l.length > 0 && <p class="rn-best">The best road: {l[0].name}, {wars(l[0].wars)}.</p>}
    </div>
  </div>;
}
/** His army with his own bands in it, for the row of men under his face. */
const duxArmy2 = (c: Conquest, r: Run) => { const a = duxArmy(c) ?? c.armies.find((x) => x.side === c.me && x.chief.general) ?? c.armies.find((x) => x.side === c.me); return a && (r.war ? a : { ...a, units: r.units }); };
const who = (m: Man, r: Run): string => [[`${ageIn(m, MADE_AGES[r.age].year)} years old`, fame(m) ?? ''].filter(Boolean).join(', '), `His gift: ${GIFTS[m.gift]}`, ...m.scars.map((x) => SCARS[x.k].say), m.ways.length ? `Known for ${m.ways.map((x) => WAYS[x].name.toLowerCase()).join(', ')}` : ''].filter(Boolean).map((x) => `${x}.`).join(' ');
const bandsSay = (r: Run): string => { const n = r.units.length, old = r.units.filter((u) => u.vet > 1).length; return `${n} ${n === 1 ? 'band goes' : 'bands go'} with him${old ? `, ${old} of them veterans` : ''}.`; };
const goal = (c: Conquest): string => { const t = twistOf(c)?.goal?.(c, c.me); return t ?? `Take ${placeOf(c, seatOf(c, other(c.me))).name}`; };
function odds(r: Run, i: number): string { const o = r.offers![i], n = moreIn(r, o), more = n ? `He has ${n} ${n === 1 ? 'band' : 'bands'} more` : 'An even war'; return `${more}${levelIn(r, o) === 'hard' ? ', and makes no mistakes' : ''}${o.hard ? '. Win it, and take two' : ''}`; }

/** The man who will be there again, whichever war it is. */
const SwornBy = ({ f, year, cloak }: { f: Sworn; year: number; cloak: string }) => <figure class="rn-foe"><DuxFace m={f} year={year} cloak={cloak} mood={-1} /><figcaption><b>{f.name}</b><span>{between2(f)}.</span></figcaption></figure>;
/** A war could end with two armies in the field and not a word of why (R848). */
const whyLost = (c: Conquest): string => (c.how === 'army' ? noOther(c, c.me) : c.how === 'end' ? 'The seasons have run out.' : c.how === 'terms' ? 'You have taken his terms.' : `${placeOf(c, seatOf(c, c.me)).name} has fallen.`);
/** After the last battle of a war: the picture, one line, and on. */
function After({ c, n, f, go }: { c: Conquest; n: number; f?: Sworn; go: () => void }) {
  const met = f && c.dux?.met?.find((x) => x.name === f.name), won = c.won === c.me, top = useRef<HTMLDivElement>(null), t = c.tally; useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  return <div class="cq cq-over" style={colours(war(c), c.me)} data-won={won ? 'yes' : 'no'} ref={top}><EndScene c={c} />
    <div class="cq-last"><h1>{won ? `War ${n} is won` : 'The road ends here'}</h1><p>{c.dux?.fell ? `${c.dux.name} fell at ${placeOf(c, c.dux.fell.at).name}. ` : ''}{won ? '' : `${whyLost(c)} `}{held(c, c.me).length} of the {Object.keys(c.towns).length} places are yours.</p>{met && <p>{met.name} {met.how === 'fled' ? 'ran from' : 'beat'} you at {met.at.replace(/^The /, 'the ')}.</p>}
      <dl class="cq-sum">{([['Turns', t.turns], ['Battles won', t.won + t.lost ? `${t.won} of ${t.won + t.lost}` : 'none fought'], ['Bands wiped out', t.bands], ['Of theirs', t.hisBands]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <div class="row"><button class="btn primary" data-first onClick={go}>{won ? 'What it has given him' : 'What he leaves behind'}</button></div></div>
    <div class="ws-after"><WarMap c={c} quiet /><Story c={c} /></div></div>;
}
/** The road is over: all of it in five numbers, beside the best ones. */
function Over({ r, l, cloak }: { r: Run; l: readonly Mark[]; cloak: string }) {
  const me = markOf(r), i = l.findIndex((x) => x.name === me.name && x.wars === me.wars && x.battles === me.battles);
  return <div class="rn-over"><h2>{r.wars ? `${wars(r.wars)} won` : 'It ended with the first war'}</h2>
    <dl class="cq-sum">{([['Battles won', `${r.battles} of ${r.battles + r.lost}`], ['Places taken', r.taken], ['Bands destroyed', r.bands]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {r.foe && r.foe.us + r.foe.him > 0 && <div class="rn-last"><DuxFace m={r.foe} year={MADE_AGES[r.age].year} cloak={cloak} mood={1} /><blockquote><p>{lastWord(r.foe)}</p><footer>{r.foe.name}<i>{between2(r.foe)}</i></footer></blockquote></div>}
    {l.length > 0 && <><h3>The best roads</h3><ol class="rn-marks">{l.map((x, k) => <li key={k} class={k === i ? 'on' : ''}><b>{x.name}</b><span>{wars(x.wars)}, {x.battles} {x.battles === 1 ? 'battle' : 'battles'}, {yearLabel(MADE_AGES[x.age]?.year ?? -218)}</span></li>)}</ol></>}
  </div>;
}
