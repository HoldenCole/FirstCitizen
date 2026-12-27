// The stage: a battle, a trial, an election, a triumph or a funeral, filling the window. One plate across the top
// (ui/stageArt.ts), who faces whom with the tide between them, the text on the left and the answers on the right. What
// comes of an answer is told in the same place, and the next step of the same affair follows without the scene closing.
// Which events come here, and how an event asks for it: engine/stage.ts.
import { PostButton } from './postField';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../engine/types';
import { cleanPending, EVENTS, optionLabel, resolveEvent } from '../engine/events';
import { eraFactionWords } from '../engine/factionNames';
import { hintLine } from '../engine/effects';
import { ChoiceFacts, Facts } from './factList';
import { atLimit, readChoice, readResult } from './facts';
import { shutLine } from './facts';
import { rulerWords } from '../engine/rulerWords';
import { closeWord, digest, goesOn, stageAsk, stageEnd, stageView, type Outcome, type StageView } from '../engine/stage';
import { openStages } from '../engine/stageBeats';
import { holdCount } from '../engine/electionEve';
import { battleKind, foregone } from '../engine/pugna';
import { openMoments } from '../engine/moments';
import { divisionTally } from '../engine/discessio';
import { lawTally } from '../engine/honos';
import { byVoice, fearedWord, counted, tallyOf, type Tally } from '../engine/tally';
import { influenceCap, shortName } from '../engine/util';
import { Modal, Portrait } from './common';
import { Telling } from './telling';
import { SourceLine } from './eventWindow';
import { LifeStrip } from './lifeStrip';
import { People } from './people';
import { firstChoice, lastBy, typing } from './keys';
import { Lexed } from './lexicon';
import { ElectionBoard } from './scenes';
import { kindFor, kindForEvent, play } from './sound';
import { SIDE } from './momentArt';
import { plateKey, stagePlate } from './stageArt';
import { frontAt } from './stageBattle';
import { captive, foesOf, romansOf, warrior } from './stageFigures';
import { raceArt, raceVars } from './raceArt';
import { withMe } from './stageMe';
import { hush, isSolemn } from './solemn';
import { store } from './store';
import { closeTutorial, tutorialActive } from './tutorial';

/** What the last answer came to: kept on the stage until it is read, or told over the next step's text. */
export interface StageSaid { game: GameState; /** the event that was answered */ id: string; view: StageView; won: Outcome; title: string; text: string; ended: boolean }

/** Whether the stage is up: a staged scene is next, or the end of one is still to be read. */
export function onStage(s: GameState): boolean {
  if (store.stageSaid && store.stageSaid.game !== s) store.stageSaid = undefined;
  if (store.stageSaid?.ended) return true;
  if (store.fieldEnd?.game === s) return false; // the end of a battle is read first (ui/fieldGame.tsx)
  openMoments(s);
  if (battleKind(s) || foregone(s)) { store.stageSaid = undefined; return false; } // a battle is played, and has no scenes before it
  if (!s.gameOver && stageAsk(s, s.pending[0])) { openStages(s); return true; }
  store.stageSaid = undefined;
  return false;
}

const NUMERAL = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** the enemy, or whoever has no face in the game, as a figure cut from the plate */
function Figure({ v }: { v: StageView }) {
  const art = v.kind === 'triumph' ? captive(v.look.foe, 0, true, v.look.folk) : warrior(foesOf(v.look.foe, v.look.age, v.look.year, v.look.folk)[0]);
  return <svg class="st-figure" viewBox="-38 -128 76 92" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: `<g transform="scale(-1 1)">${art}</g>` }} />;
}

/** a Roman general whom the game has no person for */
function General({ v }: { v: StageView }) {
  const art = warrior({ ...romansOf(v.look.age, v.look.year)[v.look.age === 'late' ? 2 : 0], helm: v.look.age === 'late' ? 'ridge' : 'crested', coat: 'scale', cloak: 'red', plume: 'red', shield: 'none', arm: 'none', beard: false });
  return <svg class="st-figure" viewBox="-38 -128 76 92" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
}

function Side({ s, v, them }: { s: GameState; v: StageView; them?: boolean }) {
  const list = (them ? v.them : v.us).filter((x) => s.people[x.id] || ('name' in x && x.name)).slice(0, 3) as { id: string; role: string; name?: string }[];
  const figure = them && !list.length && (v.kind === 'battle' || v.kind === 'triumph');
  return (
    <div class={`st-side ${them ? 'st-them' : 'st-us'}`}>
      {figure && <div class="st-person"><Figure v={v} /><div class="st-name">{v.against}</div></div>}
      {them && !list.length && !figure && v.against && <div class="st-person"><div class="st-name">{v.against}{v.kind === 'funeral' && <span>the dead</span>}</div></div>}
      {list.map((x) => <div class={`st-person ${v.me && !them && x === list[0] ? 'st-mine' : ''}`} key={x.id || x.name}>{s.people[x.id] ? <Portrait p={s.people[x.id]} s={s} /> : <General v={v} />}<div class="st-name"><u>{s.people[x.id] ? shortName(s.people[x.id]) : x.name}</u>{x.role && <span>{x.role}</span>}</div></div>)}
    </div>
  );
}

const range = (k: number): number[] => Array.from({ length: k }, (_, i) => i);
const TEN = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** How the two sides of a battle stand to each other, in words: "about six to four". */
const against = (tide: number): string => { const a = Math.max(1, Math.min(9, Math.round(tide * 10))); return a === 5 ? 'about even' : `about ${TEN[a]} to ${TEN[10 - a]}`; };
/** The exact figure behind the picture. */
export function figureOf(v: StageView): string {
  if (v.unit === 'line') return v.moment === 'won' || v.moment === 'lost' || v.moment === 'hidden' ? '' : `In strength, yours to theirs: ${against(v.tide)}`;
  if (v.unit !== 'votes' || !v.groups.length) return '';
  const all = v.groups.reduce((a, g) => a + g.n, 0), mine = v.groups.reduce((a, g) => a + g.yours, 0);
  if (v.kind === 'trial') return `${mine} of the ${all} ${v.groups[0].name === 'The tribes' ? 'tribes' : v.groups[0].name === 'The ten' ? 'judges' : 'jurors'} for ${v.look.woman ? 'her' : 'you'}${v.groups[0].name === 'The ten' && v.step === v.of ? '' : ', as it looks now'}`;
  return `${v.groups.map((g) => `${g.name} ${g.yours} of ${g.n}`).join(', ')}, by your agents' count`;
}
/** Which way it is going: people, or for one man's mind a balance. A battle needs neither: its own lines show it. */
function Tide({ v }: { v: StageView }) {
  if (v.unit === 'line' || v.unit === 'none' || v.poll) return null;
  if (v.unit === 'mind') {
    const a = (v.tide - 0.5) * -34, sin = Math.sin((a * Math.PI) / 180) * 92, cos = Math.cos((a * Math.PI) / 180) * 92;
    const pan = (x: number, y: number, c: string) => <g class={c}><path class="st-string" d={`M ${x} ${y} l -17 30 M ${x} ${y} l 17 30`} /><path d={`M ${x - 22} ${y + 30} h 44 c -6 12 -38 12 -44 0 Z`} /></g>;
    return (
      <svg class="st-tide st-tide-mind" viewBox="0 0 260 96" role="img" aria-label={v.says}>
        <path class="st-beam" d={`M 130 24 V 90 M 108 92 H 152 M ${130 - cos} ${24 - sin} L ${130 + cos} ${24 + sin}`} />
        {pan(130 - cos, 24 - sin, 'mine')}{pan(130 + cos, 24 + sin, 'theirs')}<circle class="st-pin" cx="130" cy="24" r="5" />
      </svg>
    );
  }
  if (v.unit === 'votes') {
    const all = v.groups.reduce((a, g) => a + g.n, 0), mine = v.groups.reduce((a, g) => a + g.yours, 0);
    return all ? <People mine={mine} all={all} label={`${v.says}. ${figureOf(v)}`} /> : null;
  }
  const N = 30, up = Math.round(N * v.tide);
  return (
    <svg class="st-tide st-tide-crowd" viewBox="0 0 520 44" role="img" aria-label={v.says}>
      {range(N).map((i) => { const x = 12 + i * 17.1, y = 24 + ((i * 7) % 5), on = (i * 11) % N < up, arm = v.kind === 'triumph' && on; return <g key={i} class={on ? 'mine' : 'theirs'}>{arm && <path class="st-arm" d={`M ${x + 5} ${y + 12} L ${x + 9} ${y - 12}`} />}<path d={`M ${x - 8} 44 C ${x - 8} ${y + 8} ${x - 5} ${y + 6} ${x} ${y + 6} C ${x + 5} ${y + 6} ${x + 8} ${y + 8} ${x + 8} 44 Z M ${x} ${y - 6} a 5 5.6 0 1 0 .1 0 Z`} /></g>; })}
    </svg>
  );
}

/** The part of the picture that must be seen, as the plate itself says it (ui/stageArt.ts data-box): its middle, across and
 *  down, and how high the picture may be for its width before that part is too wide for it (a phone), by which the window lays the sheet when it cannot show all of it (moments.css). A battle keeps its lines. */
const middleOf = (art: string): [number, number, number] => { const m = /data-box="(\d+) (\d+) (\d+) (\d+)"/.exec(art); return m ? [(+m[1] + +m[3]) / 3200, (+m[2] + +m[4]) / 1240, 620 / (+m[3] - +m[1] + 24)] : [0.5, 0.57, 0]; };
export function Plate({ v }: { v: StageView }) {
  const box = useRef<HTMLDivElement>(null), key = plateKey(v);
  // the picture is drawn once for a scene; after that only the lines of battle move, and the day goes on (styles.css data-moment)
  const art = useMemo(() => (v.race ? raceArt(v) : stagePlate(v)), [key]);
  // the teams change places while they run (moments.css)
  useLayoutEffect(() => { if (v.race && box.current) raceVars(box.current, v.race); });
  useLayoutEffect(() => { box.current?.style.setProperty('--st-front', `${Math.round(v.look.ground === 'rampart' ? (v.moment === 'before' ? 880 : v.moment === 'won' ? 900 : 800) : v.look.ground === 'walls' ? (v.moment === 'won' ? 860 : v.moment === 'lost' ? 620 : v.moment === 'before' ? 640 : 730) : frontAt(v.tide))}px`); const [x, y, tall] = middleOf(art); box.current?.style.setProperty('--st-x', x.toFixed(3)); box.current?.style.setProperty('--st-y', y.toFixed(3)); box.current?.style.setProperty('--st-tall', tall.toFixed(3)); }, [v.tide, v.moment, key]);
  const label = v.kind === 'battle' ? `${v.says}. ${figureOf(v)}` : v.poll?.phase === 'count' ? (v.look.set === 'curia' ? 'Two crowds on the floor of the House, those on your side and the others' : 'Two crowds on the field, those who have voted for you and the others') : undefined;
  return <div class="st-art" data-moment={v.moment ?? 'press'} ref={box} role={label ? 'img' : undefined} aria-label={label} dangerouslySetInnerHTML={{ __html: art }} />;
}

/** The words of a scene, or the answers to it, in a column that scrolls by itself: the picture above never gives up its height to them. A line at
 *  its foot says when there is more. */
export function Words({ children, cls = 'st-text' }: { children: ComponentChildren; cls?: 'st-text' | 'st-does' }) {
  const box = useRef<HTMLDivElement>(null), [more, setMore] = useState(false), [long, setLong] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const see = () => { setLong(el.scrollHeight > el.clientHeight + 4); setMore(el.scrollHeight - el.scrollTop > el.clientHeight + 14); };
    see(); el.addEventListener('scroll', see, { passive: true });
    if (typeof ResizeObserver === 'undefined') return () => el.removeEventListener('scroll', see);
    const ro = new ResizeObserver(see); ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { ro.disconnect(); el.removeEventListener('scroll', see); };
  }, []);
  return <div class={cls} ref={box} tabIndex={long && cls === 'st-text' ? 0 : undefined}><div class="st-words">{children}</div>{more && <div class="st-more" aria-hidden="true">more below</div>}</div>;
}

/** The answer, and the bill under it: what it cost, what is won by it, who saw it. */
function Bill({ s, v, text }: { s: GameState; v: StageView; text: string }) {
  const lost = / Your legions lose (\d+) m[ae]n in a hundred on average \(strength −\d+\)\./.exec(text), o = readResult(lost ? text.replace(lost[0], '') : text);
  const men = lost ? [{ label: 'Men lost', value: `${lost[1]} in every hundred` }] : [], rest = (v.after ?? []).filter((f) => !lost || f.label !== 'Men lost');
  const facts = [...men, ...rest.filter((f) => f.label !== 'Seen by'), ...o.facts, ...rest.filter((f) => f.label === 'Seen by')];
  return <>{o.prose.split('\n\n').filter(Boolean).map((p, i) => <p key={i}><Lexed text={stop(p)} year={s.year} marked /></p>)}{facts.length > 0 && <div class="oc-facts"><Facts facts={facts} /></div>}</>;
}

/** An answer that ends on a number still ends its sentence. */
const stop = (t: string) => (/(?:[.!?…:;)\]]|[^\w,]["”’])\s*$/.test(t) ? t : `${t.trimEnd()}.`);

/** The faces beside yours while it is counted: the same two whether you win or lose, so that they give nothing away. */
const facing = (s: GameState, t: Tally): StageView['them'] => {
  const rows = (s.player.lastElection?.rows ?? []).filter((r) => r.id !== s.playerId && s.people[r.id]?.alive).map((r) => r.id);
  return [...new Set([...(t.rival ? [t.rival] : []), ...rows])].slice(0, 2).map((id) => ({ id, role: '' }));
};
/** The view of an election while it is counted (`k` groups heard) and when it is over. */
function countView(s: GameState, v: StageView, t: Tally, k: number): StageView {
  const c = counted(t, k), b = counted(t, Math.max(0, k - 1)), over = k >= t.beats.length;
  const men = (x: number) => (t.need ? Math.min(SIDE + 5, Math.ceil((SIDE * x) / t.need)) : 0);
  const hangs = !!t.law && over && c.yours < t.need && c.his < t.need;
  const says = !t.need ? '' : t.law ? (over ? (hangs ? `${c.yours} tribes for you, ${c.his} for him, and one still to come.` : `${c.yours} tribes for you, ${c.his} for him.`) : k ? `${c.yours} for you, ${c.his} for him. ${t.need} carry it.` : `${t.need} of the thirty-five carry it.`) : t.unit === 'floor' ? (k ? `${c.yours} with you, ${c.his} against you${over ? '' : `, and ${t.beats.slice(k).reduce((a, x) => a + x.n, 0)} still to move`}.` : `There are ${t.beats.reduce((a, x) => a + x.n, 0)} men in the House.`) : over ? `You have ${c.yours} of ${c.n} ${t.unit}. ${t.need} were needed.` : k ? `You have ${c.yours}, and need ${t.need}.` : `${t.need} ${t.unit} are needed.`;
  return { ...v, unit: 'none', groups: [], says, them: over || t.unit === 'floor' || t.law ? v.them : facing(s, t), ...(t.need || over ? { poll: { phase: over && t.unit !== 'floor' && !hangs ? t.end : 'count' as const, mine: men(c.yours), his: men(c.his), was: [men(b.yours), men(b.his)] as [number, number], ...(t.unit === 'floor' ? { left: t.beats.slice(k).reduce((a, x) => a + x.n, 0) / Math.max(1, t.beats.reduce((a, x) => a + x.n, 0)) } : {}) } } : {}) };
}
const WAITING: Record<Tally['unit'], string> = {
  tribes: 'The last men are over the bridges, and the baskets go up to the platform. The herald will cry the thirty-five tribes in the order of the lot, and any man who has eighteen of them is elected.',
  centuries: 'The baskets go up to the platform, and the clerks begin. The richest have voted first, as they always do. There are a hundred and ninety-three centuries, and any man who has ninety-seven of them is elected.',
  votes: 'The doors are shut. The presiding senator has the names in front of him, and the House gives its votes. It takes a long time, and none of it may be seen to matter to you.',
  floor: 'The consul has heard enough. "Those who agree, over to that side," he says. "Those who think anything else, to this." There is a great scraping of benches, and the House gets to its feet. You go to your place, and turn round to see who is coming with you.',
  names: 'A letter has come from the court, and the House has been called to hear it. Next year\'s consuls are in it. The Senate will not be asked what it thinks.',
};
const HEAR: Record<Tally['unit'], [string, string]> = { tribes: ['Hear the first tribes.', 'Hear the next.'], centuries: ['Hear the first centuries.', 'Hear the next.'], votes: ['Listen.', 'Listen for the next.'], names: ['Listen.', 'Wait for the names.'], floor: ['Watch the front benches.', 'Watch the next.'] };
/** The count so far, group by group. */
function Count({ s, t, k }: { s: GameState; t: Tally; k: number }) {
  if (!t.need || !k) return null;
  const c = counted(t, k), rival = t.rival ? s.people[t.rival] : undefined, feared = fearedWord(s, t);
  return (<>
    <table class="st-count">
      <thead><tr><th scope="col">{t.unit === 'votes' || t.unit === 'floor' ? 'The House' : cap(t.unit)}</th><th scope="col">{t.unit === 'floor' ? 'With you' : 'You'}</th><th scope="col">{rival ? <>{shortName(rival)}{!t.law && <i class="st-who">the man nearest you</i>}</> : t.unit === 'floor' ? 'Against you' : 'Others'}</th></tr></thead>
      <tbody>{t.beats.slice(0, k).map((b, i) => <tr key={i} class={i === k - 1 ? 'new' : ''}><th scope="row">{b.name}</th><td>{b.yours} of {b.n}</td><td>{b.his}</td></tr>)}</tbody>
      <tfoot><tr><th scope="row">{k < t.beats.length ? 'So far' : t.unit === 'floor' ? 'The whole House' : 'Where the counting stopped'}</th><td>{c.yours} of {c.n}</td><td>{c.his}</td></tr></tfoot>
    </table>
    {feared && <p class="small muted">{feared}</p>}
  </>);
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export function StageWindow({ s }: { s: GameState }) {
  const said = store.stageSaid, over = said?.ended ? said : undefined;
  const pe = over ? undefined : s.pending[0], ev = pe && EVENTS[pe.eventId];
  // an election is counted before it is told: how many groups have been heard, for this result and no other
  const [heard, setHeard] = useState<{ of: unknown; k: number }>({ of: undefined, k: 0 });
  const tally = useMemo(() => (pe ? divisionTally(pe.eventId, pe.ctx) ?? lawTally(s, pe.eventId, pe.ctx) ?? tallyOf(s, pe.eventId, pe.ctx) : undefined), [pe]);
  const k = tally ? (heard.of === pe ? heard.k : 0) : 0, counting = !!tally && k < tally.beats.length;
  const seen0 = pe ? stageView(s, pe) : undefined, seen = seen0 && withMe(s, seen0), now = seen && tally ? countView(s, seen, tally, k) : seen;
  const v = over?.view ?? now;
  const before = !over && said && now && said.view.kind === now.kind ? said : undefined;
  const words = (t: string) => rulerWords(s, t);
  const top = useRef<HTMLDivElement>(null);

  const choose = (i: number) => {
    if (!pe || !ev || !now) return;
    const title = words(ev.title(s, pe.ctx)), was = digest(s), o = ev.options[i], label = o ? words(o.labelFn?.(s, pe.ctx) ?? o.label) : '';
    const text = hush(pe.eventId, title, store.toldHere(s, () => resolveEvent(s, i)));
    holdCount(s, pe.eventId);
    cleanPending(s);
    if (stageAsk(s, s.pending[0]) && !battleKind(s) && !foregone(s)) openStages(s);
    play(kindFor(text));
    const end = stageEnd(s, now, pe, was, label);
    const next = s.pending[0] && !s.gameOver ? stageView(s, s.pending[0]) : undefined;
    const on = goesOn(now, next);
    // when results are asked to be quiet, a scene that is over simply closes
    // a law that hung on the last tribe: it has voted now (engine/honos.ts)
    if (tally?.law && now.poll) { const n = counted(tally, tally.beats.length); if (n.yours < tally.need && n.his < tally.need) { const ok = pe.ctx.end === 'yes'; now.says = `${n.yours + (ok ? 1 : 0)} tribes for you, ${n.his + (ok ? 0 : 1)} for him.`; now.poll = { ...now.poll, phase: ok ? 'won' : 'near' }; end.view.poll = now.poll; } }
    store.stageSaid = !on && (!text || store.prefs.events === 'quiet') ? undefined : { game: s, id: pe.eventId, view: on ? now : now.poll ? { ...end.view, says: now.says } : end.view, won: tally?.law ? (pe.ctx.end === 'yes' ? 'won' : 'lost') : end.won, title: tally?.law ? words(ev.title(s, pe.ctx)) : title, text, ended: !on };
    store.commit();
  };
  const leave = () => { store.stageSaid = undefined; store.emit(); };
  const hear = (n: number) => { if (tally) setHeard({ of: pe, k: Math.min(n, tally.beats.length) }); };
  const shown = ev && pe && !counting ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx)) : [];
  const act = useRef({ choose, leave, shown, over, counting, hear, k }); act.current = { choose, leave, shown, over, counting, hear, k };
  const at = over ?? pe;
  useEffect(() => {
    // what an election sounds like is not heard before it is known
    if (pe && !counting) play(kindForEvent(pe.eventId, ev?.image));
    // a new step begins at its beginning, for the eye and for the keyboard
    const box = top.current?.closest<HTMLElement>('.modal');
    if (box) { box.scrollTop = 0; (act.current.over && lastBy() === 'pad' ? firstChoice(box) ?? box : box).focus({ preventScroll: true }); }
    const key = (e: KeyboardEvent) => {
      if (typing(e) || document.querySelectorAll('.modal').length > 1) return;
      const a = act.current;
      if (a.over) { if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); a.leave(); } return; }
      if (/^f$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { const b = box?.querySelector<HTMLElement>('.opt-post'); if (b) { e.preventDefault(); b.click(); } return; }
      if (!/^[1-9]$/.test(e.key) || e.repeat) return;
      if (a.counting) { if (e.key === '1' || e.key === '2') { e.preventDefault(); a.hear(e.key === '1' ? a.k + 1 : 99); } return; }
      const pick = a.shown[Number(e.key) - 1];
      if (!pick || !pe || pick.o.blocked?.(s, pe.ctx)) return;
      e.preventDefault(); a.choose(pick.i);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [at, counting]);
  if (!v) return null;
  const head = over ? '' : counting ? (tally!.law ? 'The Tribes Are Called' : tally!.unit === 'floor' ? 'The House Divides' : tally!.need ? 'The Count' : 'A Letter from the Court') : ev && pe ? words(ev.title(s, pe.ctx)) : '';
  const verdict = over ? closeWord(v) : '';
  return (
    <Modal size="stage">
      <div class={`st st-${v.kind} ${!counting && (over ? v.kind === 'election' : shown.length === 1) ? 'st-one' : ''}`} ref={top}>
        <Plate v={v} />
        <div class="st-foot">
        <div class="st-band">
          <Side s={s} v={v} />
          <div class="st-mid">
            <div class="st-place">{v.title && !(over?.title ?? head).includes(v.title) && <b>{words(v.title)}</b>} {v.place}</div>
            <h2 class={verdict && 'st-word'}>{over ? verdict || over.title : head}</h2>
            {v.of > 1 && <ol class="st-steps" aria-label={`Step ${v.step} of ${v.of}`}>{range(v.of).map((i) => <li key={i} class={i + 1 === v.step && !over ? 'on' : i + 1 <= v.step ? 'past' : ''}>{NUMERAL[i + 1] ?? i + 1}</li>)}</ol>}
            <Tide v={v} />
            {v.says && <p class="st-says" aria-live={counting ? 'polite' : undefined}>{v.says}</p>}
            {figureOf(v) && !over && <p class="st-figure-words">{figureOf(v)}</p>}
          </div>
          <Side s={s} v={v} them />
        </div>
        <div class="st-body">
          <Words key={`${at === pe ? 'q' : 'a'}${pe?.eventId}${k}`}>
            {before && !k && <div class={`st-said ${before.won ?? ''}`}><Lexed text={stop(before.text)} year={s.year} marked /></div>}
            {over ? <div class={`st-said ${over.won ?? ''}`}>{verdict && verdict !== over.title && <h3>{over.title}</h3>}{v.end || v.kind === 'election' ? <Bill s={s} v={v} text={over.text} /> : <Lexed text={stop(over.text)} year={s.year} marked />}</div>
              : counting ? <div class="st-beat" aria-live="polite"><p>{k && tally!.beats[k - 1].text ? tally!.beats[k - 1].text : tally!.law ? byVoice(s.year, true) ? 'The askers stand at the bridges with their boards. The herald draws the first lot.' : 'The baskets are on the platform. The herald draws the first lot.' : byVoice(s.year) ? WAITING[tally!.unit].replace('the baskets go', 'the boards with the points go').replace('The baskets go', 'The boards with the points go') : WAITING[tally!.unit]}</p></div>
              : ev && pe && <Telling s={s} pe={pe} full={words(ev.text(s, pe.ctx))} />}
            {pe && !over && pe.eventId === 'succession' && s.people[String(pe.ctx.deadId)] && <LifeStrip s={s} dead={s.people[String(pe.ctx.deadId)]} last={Number(pe.ctx.age)} heir={s.people[s.playerId]} />}
            {tally && counting && <Count s={s} t={tally} k={k} />}
            {tally && !counting && tally.need > 0 && <details class="board"><summary>{tally.unit === 'floor' ? 'How the benches went' : `How the ${tally.unit} went`}</summary><Count s={s} t={tally} k={k} /></details>}
            {pe && !counting && (pe.eventId === 'election_won' || pe.eventId === 'election_lost') && s.player.lastElection?.office === pe.ctx.office && <ElectionBoard s={s} />}
          </Words>
          <Words cls="st-does" key={`d${at === pe ? 'q' : 'a'}${pe?.eventId}${k}`}>
            {over ? <button class="btn primary st-on" data-first onClick={leave}>Continue</button> : pe && (
              <div class="opts">
                {counting && <button class="btn opt" data-first onClick={() => hear(k + 1)}><kbd class="key">1</kbd>{HEAR[tally!.unit][k ? 1 : 0]}</button>}
                {counting && <button class="btn opt" onClick={() => hear(99)}><kbd class="key">2</kbd>Go straight to the result.</button>}
                {!counting && <PostButton s={s} />}
                {shown.map(({ o, i }, n) => {
                  const why = o.blocked?.(s, pe.ctx);
                  return (
                    <button class="btn opt" disabled={!!why} key={`${pe.eventId}${i}`} onClick={() => choose(i)}>
                      <span class="opt-say">{n < 9 && <kbd class="key">{n + 1}</kbd>}<span>{optionLabel(s, o, pe.ctx)}</span></span>
                      {why ? <span class="hint">{shutLine(why, hintLine(o.hint?.(s, pe.ctx) ?? ''))}</span> : o.hint ? <ChoiceFacts parts={atLimit(readChoice(words(eraFactionWords(s, hintLine(o.hint(s, pe.ctx) ?? ''))), isSolemn(pe.eventId) ? 'words' : store.prefs.effects, optionLabel(s, o, pe.ctx)), s.player.influence >= influenceCap(s))} /> : null}
                    </button>
                  );
                })}
              </div>
            )}
            {!counting && !over && <SourceLine id={pe?.eventId ?? ''} year={s.year} />}
            {!over && tutorialActive() && <p class="tut-line small">The tour waits while you answer. <button class="linkish" onClick={closeTutorial}>Leave the tour</button></p>}
          </Words>
        </div>
        </div>
      </div>
    </Modal>
  );
}
