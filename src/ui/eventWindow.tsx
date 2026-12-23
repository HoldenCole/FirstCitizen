// A matter that comes to him: the place it comes to (ui/places.ts), the people in it, the telling, and the choices with what
// each may bring. What came of the choice is told in the same window: the choices give way to it, and Continue goes on.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/game';
import type { Person } from '../engine/types';
import { ARCS } from '../engine/arcs';
import { castOf } from '../engine/cast';
import { hintLine } from '../engine/effects';
import { hintWords } from './hintWords';
import { EVENTS, optionLabel, resolveEvent, talkGoesOn } from '../engine/events';
import { eraFactionWords } from '../engine/factionNames';
import { traitMark } from '../engine/nature';
import { scenePlace } from '../engine/place';
import { rulerWords } from '../engine/rulerWords';
import { sceneDate } from '../engine/sceneDate';
import { talkMark } from '../engine/sermo';
import { age, shortName, yearLabel } from '../engine/util';
import { noteOf, sourceOf } from '../data/sources';
import { monthsFor } from '../data/world';
import { EventText, Modal, Portrait } from './common';
import { lastChosen, longAgo, type Chosen } from '../engine/sui';
import { ChoiceFacts, Facts } from './factList';
import { readChoice, readResult, shutLine } from './facts';
import { lastBy, typing } from './keys';
import { Lexed } from './lexicon';
import { placePlate, type PlaceView } from './placeArt';
import { darkens, tallPlate } from './placeTall';
import { showNext } from './placeTurn';
import { canStand, sceneOf, type Told } from './places';
import { kindFor, kindForEvent, play } from './sound';
import { store, type Shown } from './store';
import { closeTutorial, tutorialActive } from './tutorial';

/** The head of the window as it stood when the choice was made, kept for the telling of what came of it. */
export interface EventScene { id: string; title: string; view: PlaceView; where: string; date: string; arc?: { name: string; stage: number; of: number }; /** what you did when this was last before you */ since?: string; cast: Person[]; letter: boolean; chose?: string }

/** "Two years ago you chose “Go home by another street, and say nothing.”" The answer is given in its own words. */
export const answerWords = (l: string): string => `“${l.trim().replace(/[“”"]/g, (_m, at: number, all: string) => ((all.slice(0, at).match(/[“”"]/g) ?? []).length % 2 ? '’' : '‘'))}”`;
const sinceOf = (s: GameState, c: Chosen | undefined): string | undefined => c && `${longAgo(s, c)} you chose ${answerWords(c.l)}`;

function sceneNow(s: GameState): EventScene | undefined {
  const pe = s.pending[0], ev = pe && EVENTS[pe.eventId]; if (!ev) return undefined;
  const title = rulerWords(s, ev.title(s, pe.ctx)), [y, m] = sceneDate(s), where = scenePlace(s, pe.eventId, pe.ctx).where;
  const tale: Told = { id: pe.eventId, image: ev.image, title, text: ev.text(s, pe.ctx) };
  // never the picture the last event had (ui/placeTurn.ts); a talk that goes on keeps its own
  const view = showNext(`${pe.eventId} ${title} ${y} ${m}`, sceneOf(s, tale), (p, v) => canStand(s, tale, p, v));
  return {
    id: pe.eventId, title, view, cast: castOf(s, pe.eventId, pe.ctx), letter: ev.image === '✉',
    // an hour out of the histories (hg_) is told where it happened, a captive's days where he is held, an inn or a robber where the
    // road has got to, and the Senate's gold crown is carried to Constantinople: their own words say it
    where: /^(hg|pirates|iter)_|^vis_tricennalia$/.test(pe.eventId) ? '' : where, date: `${monthsFor(y)[m]}, ${yearLabel(y)}`,
    since: sinceOf(s, lastChosen(s, pe.eventId, pe.ctx)),
    // the story's name over the scene's, unless they are the same words or it is a story of one scene
    ...(ev.arc && ev.arc.of > 1 ? { arc: { name: ARCS[ev.arc.id]?.title === title ? '' : ARCS[ev.arc.id]?.title ?? '', stage: ev.arc.stage, of: ev.arc.of } } : {}),
  };
}

/** On a wide screen the place stands down the left side of the window, drawn for that shape (ui/placeTall.ts). */
const ROOMY = '(min-width: 1000px) and (min-height: 520px)', roomy = (): MediaQueryList | undefined => (typeof matchMedia === 'undefined' ? undefined : matchMedia(ROOMY));
function useRoomy(): boolean {
  const [on, set] = useState(() => !!roomy()?.matches);
  useEffect(() => { const m = roomy(), go = () => set(!!m?.matches); m?.addEventListener('change', go); return () => m?.removeEventListener('change', go); }, []);
  return on;
}
function Side({ sc }: { sc: EventScene }) {
  const art = useMemo(() => tallPlate(sc.view), [sc]);
  return <div class="ev-side"><div class={`ev-tall ${darkens(sc.view) ? 'pl-night' : ''}`} data-place={sc.view.place} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} /></div>;
}

/** The place across the head of the window, unless it stands at its side; whoever is there, and the title. */
function Head({ s, sc, side }: { s: GameState; sc: EventScene; side: boolean }) {
  const art = useMemo(() => (side ? '' : placePlate(sc.view)), [sc, side]), where = sc.where ? `${sc.where[0].toUpperCase()}${sc.where.slice(1)}. ` : '';
  return (
    <div class={`ev-head ${sc.cast.length ? `has-cast cast-${sc.cast.length}` : ''}`}>
      {!side && <div class={`ev-band ${darkens(sc.view) ? 'pl-night' : ''}`} data-place={sc.view.place} aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />}
      {sc.cast.length > 0 && <div class="ev-cast">{sc.cast.map((p) => <div class="cast-member" key={p.id}><Portrait p={p} s={s} /><div class="cast-name">{shortName(p)}<span>{age(s, p)}</span></div></div>)}</div>}
      <div class="ev-titles">
        {sc.arc && <div class="ev-arc">{sc.arc.name}<ol class="ev-steps" aria-label={`Stage ${sc.arc.stage} of ${sc.arc.of}`}>{Array.from({ length: sc.arc.of }, (_, i) => <li key={i} class={i + 1 < sc.arc!.stage ? 'past' : i + 1 === sc.arc!.stage ? 'now' : ''} />)}</ol></div>}
        <h2>{sc.title}</h2>
        <p class="ev-where">{where}{sc.date}</p>
        {sc.since && !sc.chose && <p class="ev-since">{sc.since}</p>}
      </div>
    </div>
  );
}

/** The temper at work on a choice (engine/nature.ts): with you, against you, or a door only this man finds open or shut. */
const NATURE_WAY = { for: 'in your nature', against: 'against your nature', bar: 'beyond you', own: 'open to you alone' } as const;
function NatureMark({ s, id, i, ctx }: { s: GameState; id: string; i: number; ctx: Record<string, string | number> }) {
  const m = traitMark(s, id, i) ?? talkMark(s, id, i, ctx);
  return m ? <span class={`nature-mark way-${m.way}`} title={`${m.name}: ${NATURE_WAY[m.way]}`} aria-label={`${m.name}: ${NATURE_WAY[m.way]}`}>{m.name}</span> : null;
}

/** What came of something: the telling first, then its figures on lines of their own. */
export function Outcome({ s, text }: { s: GameState; text: string }) {
  const o = useMemo(() => readResult(text), [text]), seen = new Set<string>();
  return (
    <div class="oc">
      {o.prose.split('\n\n').filter(Boolean).map((p, i) => <p key={i}><Lexed text={p} year={s.year} seen={seen} marked /></p>)}
      {o.facts.length > 0 && <div class={`oc-facts ${o.prose ? '' : 'oc-bare'}`}><Facts facts={o.facts} /></div>}
    </div>
  );
}
export const Continue = () => <div class="oc-foot" data-result><button class="btn primary" data-first onClick={() => store.readResult()}>Continue</button></div>;

/** Where the scene comes from, in one line, for a reader who has not turned the notes off. */
export function SourceLine({ id }: { id: string }) {
  const at = store.prefs.sources ? sourceOf(id) : undefined;
  const note = at ? noteOf(at) : '';
  return at ? <p class="ev-source">{at.src}.{note ? ` ${note}` : ''}</p> : null;
}

/** The window of the matter in hand, or, once it is answered, of what came of it (`told`). One window for both. */
export function EventWindow({ s, told }: { s: GameState; told?: Shown }) {
  const side = useRoomy();
  const pe = told ? undefined : s.pending[0], ev = pe && EVENTS[pe.eventId];
  const fresh = useMemo(() => (told ? undefined : sceneNow(s)), [pe, told]), sc = told?.scene ?? fresh;
  // an action that brought this matter to the door has its own result first
  const before = useMemo(() => (told || (pe && EVENTS[pe.eventId]?.goesOn) ? [] : store.takeNotes()), []);
  const top = useRef<HTMLDivElement>(null), stood = useRef(0), opened = useRef(pe);
  const shown = ev ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx)) : [];
  const choose = (i: number) => {
    if (!pe || !ev) return;
    const title = ev.title(s, pe.ctx), chose = optionLabel(s, ev.options[i], pe.ctx), from = fresh;
    stood.current = top.current?.closest('.modal')?.getBoundingClientRect().top ?? 0;
    const text = resolveEvent(s, i);
    // a talk goes on in this window: what was said stands in its next turn, so nothing comes between
    if (text && !talkGoesOn(s, pe.eventId)) { play(kindFor(text)); store.report(title, text, 'event', false, from && { ...from, chose }); }
    store.commit();
  };
  const now = useRef({ choose, shown }); now.current = { choose, shown };
  useEffect(() => { if (pe && !talkGoesOn(s, pe.eventId)) play(kindForEvent(pe.eventId, ev?.image)); }, [pe]); // a lyre as each event opens; a horn for a battle, the crowd for an election
  // each turn of the window is read from its head, and the keyboard finds its way on
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const box = top.current?.closest<HTMLElement>('.modal'); if (!box) return;
    box.scrollTop = 0;
    // the head stays where it stood: only what is under it changes
    const at = told ? stood.current : 0, held = at > 0 && at < innerHeight * 0.45;
    box.style.alignSelf = held ? 'flex-start' : ''; box.style.marginTop = held ? `${at - 16}px` : ''; box.style.maxHeight = held ? `${innerHeight - at - 16}px` : '';
    if (told && lastBy() !== 'pointer') box.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); else box.focus({ preventScroll: true });
  }, [pe, told]);
  // number keys choose among the options shown (1 is the first)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || !/^[1-9]$/.test(e.key) || document.querySelectorAll('.modal').length > 1 || !s.pending[0]) return;
      const pick = now.current.shown[Number(e.key) - 1];
      if (!pick || pick.o.blocked?.(s, s.pending[0].ctx)) return;
      e.preventDefault(); now.current.choose(pick.i);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  if (!sc || (!told && !ev)) { if (!told && pe) s.pending.shift(); return null; }
  if (told) {
    return (
      <Modal size="event">
        {side && <Side sc={sc} />}
        <div ref={top} class="ev-top">
          <Head s={s} sc={sc} side={side} />
          {sc.chose && <p class="ev-chose"><span>Your answer</span> {sc.chose}</p>}
          <div class="ev-body"><Outcome s={s} text={told.text} /></div>
          <SourceLine id={sc.id} />
        </div>
        <Continue />
      </Modal>
    );
  }
  // the tour says what there is to read: a choice may show nothing of what it brings
  const saysMore = shown.some(({ o }) => o.blocked?.(s, pe!.ctx) || o.hint?.(s, pe!.ctx) || (store.prefs.effects === 'figures' && o.details?.(s, pe!.ctx)));
  const body = <EventText text={rulerWords(s, ev!.text(s, pe!.ctx))} year={s.year} dated={sc.date.split(', ').pop()} />;
  return (
    <Modal size="event">
      {side && <Side sc={sc} />}
      <div ref={top} class="ev-top"><Head s={s} sc={sc} side={side} /></div>
      {opened.current === pe && before.map((t) => <p class="ev-before" key={t.id}><b>{t.title}.</b> <Lexed text={t.text} year={s.year} seen={new Set()} marked /></p>)}
      <div class={`ev-body ${sc.letter ? 'ev-letter' : ''}`}>{body}</div>
      <div class="opts">
        {shown.map(({ o, i }, n) => {
          const why = o.blocked?.(s, pe!.ctx), full = why ? '' : o.details?.(s, pe!.ctx) ?? '';
          // what the other will think of an answer is heard when it is given; it stands on hover, or in the line for a reader who asked for figures
          const figures = store.prefs.effects === 'figures', raw = why ? '' : (figures && full) || (o.hint?.(s, pe!.ctx) ?? ''), print = (t: string) => rulerWords(s, eraFactionWords(s, hintLine(t)));
          return (
            <button class="btn opt" disabled={!!why} key={i} data-tip={full && !figures && full !== raw ? hintWords(print(full)) : undefined} onClick={() => choose(i)}>
              <span class="opt-say">{n < 9 && <kbd class="key">{n + 1}</kbd>}<span>{optionLabel(s, o, pe!.ctx)}<NatureMark s={s} id={pe!.eventId} i={i} ctx={pe!.ctx} /></span></span>
              {why ? <span class="hint">{shutLine(why, hintLine(o.hint?.(s, pe!.ctx) ?? ''))}</span> : raw ? <ChoiceFacts parts={readChoice(print(raw), store.prefs.effects)} /> : null}
            </button>
          );
        })}
      </div>
      <SourceLine id={sc.id} />
      {tutorialActive() && <p class="tut-line small">{saysMore ? 'The tour waits while you answer. Read what each choice may bring, then take one.' : 'The tour waits while you answer. What these bring is known only once you have answered: take the one you would say.'} <button class="linkish" onClick={closeTutorial}>Leave the tour</button></p>}
    </Modal>
  );
}
