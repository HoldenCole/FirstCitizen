// The stage: a battle, a trial, an election, a triumph or a funeral, filling the window. One plate across the top
// (ui/stageArt.ts), who faces whom with the tide between them, the text on the left and the answers on the right. What
// comes of an answer is told in the same place, and the next step of the same affair follows without the scene closing.
// Which events come here, and how an event asks for it: engine/stage.ts.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { cleanPending, EVENTS, optionLabel, resolveEvent } from '../engine/events';
import { eraFactionWords } from '../engine/factionNames';
import { choiceLine } from './hintWords';
import { rulerWords } from '../engine/rulerWords';
import { digest, goesOn, stageAsk, stageEnd, stageView, type Outcome, type StageView } from '../engine/stage';
import { openStages } from '../engine/stageBeats';
import { shortName } from '../engine/util';
import { EventText, Modal, Portrait } from './common';
import { LifeStrip } from './lifeStrip';
import { firstChoice, lastBy, typing } from './keys';
import { Lexed } from './lexicon';
import { ElectionBoard } from './scenes';
import { kindFor, kindForEvent, play } from './sound';
import { plateKey, stagePlate } from './stageArt';
import { frontAt } from './stageBattle';
import { captive, foesOf, romansOf, warrior } from './stageFigures';
import { store } from './store';
import { closeTutorial, tutorialActive } from './tutorial';

/** What the last answer came to: kept on the stage until it is read, or told over the next step's text. */
export interface StageSaid { game: GameState; view: StageView; won: Outcome; title: string; text: string; ended: boolean }

/** Whether the stage is up: a staged scene is next, or the end of one is still to be read. */
export function onStage(s: GameState): boolean {
  if (store.stageSaid && store.stageSaid.game !== s) store.stageSaid = undefined;
  if (store.stageSaid?.ended) return true;
  if (!s.gameOver && stageAsk(s, s.pending[0])) { openStages(s); return true; }
  store.stageSaid = undefined;
  return false;
}

const NUMERAL = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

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
      {list.map((x) => <div class="st-person" key={x.id || x.name}>{s.people[x.id] ? <Portrait p={s.people[x.id]} s={s} /> : <General v={v} />}<div class="st-name">{s.people[x.id] ? shortName(s.people[x.id]) : x.name}{x.role && <span>{x.role}</span>}</div></div>)}
    </div>
  );
}

const range = (k: number): number[] => Array.from({ length: k }, (_, i) => i);
/** Which way it is going, counted in the thing that decides it. */
function Tide({ v }: { v: StageView }) {
  const pct = Math.round(v.tide * 100);
  if (v.unit === 'line') {
    const N = 26, ours = Math.max(1, Math.min(N - 1, Math.round(N * v.tide)));
    return (
      <svg class="st-tide" viewBox="0 0 520 46" role="img" aria-label={v.says}>
        {range(N).map((i) => { const mine = i < ours, x = 10 + i * 20 + (mine ? -3 : 3); return <g key={i} class={mine ? 'mine' : 'theirs'}>{[8, 26].map((y, r) => <path key={r} d={mine ? `M ${x - 6} ${y} h 11 v 13 h -11 Z` : `M ${x} ${y - 1} l 7 7.5 l -7 7.5 l -7 -7.5 Z`} />)}</g>; })}
        <path class="st-mark" d={`M ${ours * 20} 1 V 45`} />
      </svg>
    );
  }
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
    const many = v.groups.length > 1;
    return (
      <div class={`st-votes ${many ? 'many' : ''}`} role="img" aria-label={`${v.says}. ${v.groups.map((g) => `${g.name}: ${g.yours} of ${g.n}`).join(', ')}`}>
        {v.groups.map((g) => {
          const w = g.n > 60 ? 7 : g.n > 30 ? 10 : 12, per = g.n > 60 ? 25 : g.n > 30 ? 25 : 24, rows = Math.ceil(g.n / per);
          return (
            <div class="st-group" key={g.name}>
              <svg viewBox={`0 0 ${Math.min(per, g.n) * w} ${rows * (w + 2)}`} style={{ width: `${(Math.min(per, g.n) * w) / 16}rem` }} aria-hidden="true">
                {range(g.n).map((i) => <path key={i} class={i < g.yours ? 'mine' : 'theirs'} d={`M ${(i % per) * w + 1} ${Math.floor(i / per) * (w + 2) + 1} h ${w - 2.4} v ${w - 0.6} h ${-(w - 2.4)} Z`} />)}
              </svg>
              <div class="st-count"><span>{g.name}</span> <b>{g.yours}</b> of {g.n}</div>
            </div>
          );
        })}
      </div>
    );
  }
  const N = 30, up = Math.round((N * pct) / 100);
  return (
    <svg class="st-tide st-tide-crowd" viewBox="0 0 520 44" role="img" aria-label={v.says}>
      {range(N).map((i) => { const x = 12 + i * 17.1, y = 24 + ((i * 7) % 5), on = (i * 11) % N < up, arm = v.kind === 'triumph' && on; return <g key={i} class={on ? 'mine' : 'theirs'}>{arm && <path class="st-arm" d={`M ${x + 5} ${y + 12} L ${x + 9} ${y - 12}`} />}<path d={`M ${x - 8} 44 C ${x - 8} ${y + 8} ${x - 5} ${y + 6} ${x} ${y + 6} C ${x + 5} ${y + 6} ${x + 8} ${y + 8} ${x + 8} 44 Z M ${x} ${y - 6} a 5 5.6 0 1 0 .1 0 Z`} /></g>; })}
    </svg>
  );
}

function Plate({ v }: { v: StageView }) {
  const box = useRef<HTMLDivElement>(null), key = plateKey(v);
  // the picture is drawn once for a scene; after that only the lines of battle move, and the day goes on (styles.css data-moment)
  const art = useMemo(() => stagePlate(v), [key]);
  useLayoutEffect(() => { box.current?.style.setProperty('--st-front', `${Math.round(v.look.ground === 'rampart' ? (v.moment === 'before' ? 880 : v.moment === 'won' ? 900 : 800) : v.look.ground === 'walls' ? (v.moment === 'won' ? 860 : v.moment === 'lost' ? 620 : v.moment === 'before' ? 640 : 730) : frontAt(v.tide))}px`); }, [v.tide, v.moment, key]);
  return <div class="st-art" data-moment={v.moment ?? 'press'} ref={box} dangerouslySetInnerHTML={{ __html: art }} />;
}

const ENDS: Record<StageView['kind'], [string, string]> = { battle: ['The day is yours', 'The day is lost'], trial: ['The verdict is for you', 'The verdict is against you'], election: ['', ''], triumph: ['', ''], funeral: ['', ''] };

/** An answer that ends on a number still ends its sentence. */
const stop = (t: string) => (/[.!?…:;)"”’\]]\s*$/.test(t) ? t : `${t.trimEnd()}.`);

export function StageWindow({ s }: { s: GameState }) {
  const said = store.stageSaid, over = said?.ended ? said : undefined;
  const pe = over ? undefined : s.pending[0], ev = pe && EVENTS[pe.eventId];
  const now = pe ? stageView(s, pe) : undefined;
  const v = over?.view ?? now;
  const before = !over && said && now && said.view.kind === now.kind ? said : undefined;
  const words = (t: string) => rulerWords(s, t);
  const top = useRef<HTMLDivElement>(null);

  const choose = (i: number) => {
    if (!pe || !ev || !now) return;
    const title = words(ev.title(s, pe.ctx)), was = digest(s);
    const text = resolveEvent(s, i);
    cleanPending(s);
    if (stageAsk(s, s.pending[0])) openStages(s);
    play(kindFor(text));
    const end = stageEnd(s, now, pe, was);
    const next = s.pending[0] && !s.gameOver ? stageView(s, s.pending[0]) : undefined;
    const on = goesOn(now, next);
    // when results are asked to be quiet, a scene that is over simply closes
    store.stageSaid = !on && (!text || store.prefs.events === 'quiet') ? undefined : { game: s, view: on ? now : end.view, won: end.won, title, text, ended: !on };
    store.commit();
  };
  const leave = () => { store.stageSaid = undefined; store.emit(); };
  const shown = ev && pe ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx)) : [];
  const act = useRef({ choose, leave, shown, over }); act.current = { choose, leave, shown, over };
  const at = over ?? pe;
  useEffect(() => {
    if (pe) play(kindForEvent(pe.eventId, ev?.image));
    // a new step begins at its beginning, for the eye and for the keyboard
    const box = top.current?.closest<HTMLElement>('.modal');
    if (box) { box.scrollTop = 0; (act.current.over && lastBy() === 'pad' ? firstChoice(box) ?? box : box).focus({ preventScroll: true }); }
    const key = (e: KeyboardEvent) => {
      if (typing(e) || document.querySelectorAll('.modal').length > 1) return;
      const a = act.current;
      if (a.over) { if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); a.leave(); } return; }
      if (!/^[1-9]$/.test(e.key) || e.repeat) return;
      const pick = a.shown[Number(e.key) - 1];
      if (!pick || !pe || pick.o.blocked?.(s, pe.ctx)) return;
      e.preventDefault(); a.choose(pick.i);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [at]);
  if (!v) return null;
  const head = over ? '' : ev && pe ? words(ev.title(s, pe.ctx)) : '';
  const verdict = over ? (over.won === 'won' ? ENDS[v.kind][0] : over.won === 'lost' ? ENDS[v.kind][1] : '') : '';
  return (
    <Modal size="stage">
      <div class={`st st-${v.kind}`} ref={top}>
        <Plate v={v} />
        <div class="st-band">
          <Side s={s} v={v} />
          <div class="st-mid">
            <div class="st-place">{v.title && !(over?.title ?? head).includes(v.title) && <b>{words(v.title)}</b>} {v.place}</div>
            <h2>{over ? verdict || over.title : head}</h2>
            {v.of > 1 && <ol class="st-steps" aria-label={`Step ${v.step} of ${v.of}`}>{range(v.of).map((i) => <li key={i} class={i + 1 === v.step && !over ? 'on' : i + 1 <= v.step ? 'past' : ''}>{NUMERAL[i + 1] ?? i + 1}</li>)}</ol>}
            <Tide v={v} />
            <p class="st-says">{v.says}</p>
          </div>
          <Side s={s} v={v} them />
        </div>
        <div class="st-body">
          <div class="st-text">
            {before && <div class={`st-said ${before.won ?? ''}`}><Lexed text={stop(before.text)} year={s.year} marked /></div>}
            {over ? <div class={`st-said ${over.won ?? ''}`}>{verdict && <h3>{over.title}</h3>}<Lexed text={stop(over.text)} year={s.year} marked /></div>
              : ev && pe && <EventText text={words(ev.text(s, pe.ctx))} year={s.year} />}
            {pe && !over && pe.eventId === 'succession' && s.people[String(pe.ctx.deadId)] && <LifeStrip s={s} dead={s.people[String(pe.ctx.deadId)]} last={Number(pe.ctx.age)} heir={s.people[s.playerId]} />}
            {pe && (pe.eventId === 'election_won' || pe.eventId === 'election_lost') && s.player.lastElection?.office === pe.ctx.office && <ElectionBoard s={s} />}
          </div>
          <div class="st-does">
            {over ? <button class="btn primary st-on" data-first onClick={leave}>Continue</button> : pe && (
              <div class="opts">
                {shown.map(({ o, i }, n) => {
                  const why = o.blocked?.(s, pe.ctx);
                  return (
                    <button class="btn opt" disabled={!!why} key={`${pe.eventId}${i}`} onClick={() => choose(i)}>
                      {n < 9 && <kbd class="key">{n + 1}</kbd>}{optionLabel(s, o, pe.ctx)}
                      {(o.hint || why) && <span class="hint">{why ?? words(eraFactionWords(s, choiceLine(o.hint?.(s, pe.ctx) ?? '')))}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {!over && tutorialActive() && <p class="tut-line small">The tour waits while you answer. <button class="linkish" onClick={closeTutorial}>Leave the tour</button></p>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
