// A matter that comes to him: the place it comes to (ui/places.ts), the people in it, the telling, and the choices with what
// each may bring. What came of the choice is told in the same window: the choices give way to it, and Continue goes on.
import { PostButton } from './postField';
import { sentences } from '../engine/brevis';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/game';
import type { Person } from '../engine/types';
import { ARCS } from '../engine/arcs';
import { castOf } from '../engine/cast';
import { presentIn } from '../engine/present';
import { hintLine } from '../engine/effects';
import { hintWords } from './hintWords';
import { EVENTS, optionLabel, resolveEvent, talkGoesOn } from '../engine/events';
import { eraFactionWords } from '../engine/factionNames';
import { traitMark } from '../engine/nature';
import { scenePlace, withTheEight } from '../engine/place';
import type { PlaceId } from './placeArt';
import { rulerWords } from '../engine/rulerWords';
import { sceneDate } from '../engine/sceneDate';
import { talkMark } from '../engine/sermo';
import { age, influenceCap, shortName, yearLabel } from '../engine/util';
import { noteOf, sourceOf } from '../data/sources';
import { monthsFor } from '../data/world';
import { Modal, Portrait, Face, facesShown } from './common';
import { lastChosen, longAgo, type Chosen } from '../engine/sui';
import { ChoiceFacts, Facts } from './factList';
import { atLimit, readChoice, readResult, shutLine } from './facts';
import { lastBy, typing } from './keys';
import { Lexed } from './lexicon';
import { INDOORS, placePlate, type PlaceView } from './placeArt';
import { meOf } from './stageMe';
import { subjectPlate, type Shape, type Subject } from './setPieces';
import { DARK, DAYLIT, subjectOf } from './subjects';
import type { MeLook } from '../engine/stage';
import { ARMED, darkens, tallPlate, type Self } from './placeTall';
import { castWords, type Troupe } from './castWords';
import { showNext } from './placeTurn';
import { canStand, sceneOf, type Told } from './places';
import { kindFor, kindForEvent, play } from './sound';
import { Telling, useShortened } from './telling';
import { hush, isSolemn } from './solemn';
import { store, type Shown } from './store';
import { closeTutorial, tutorialActive } from './tutorial';

/** The head of the window as it stood when the choice was made, kept for the telling of what came of it. */
export interface EventScene { id: string; title: string; view: PlaceView; where: string; date: string; arc?: { name: string; stage: number; of: number }; /** what you did when this was last before you */ since?: string; /** who and what the words put in the picture (ui/castWords.ts), and who stands there for the player */ troupe: Troupe; self: Self; /** how he looks, and what the picture is of when it is not the place */ me?: MeLook; subject?: Subject; /** what each of the cast thought of you when it began */ stood?: Record<string, number>; cast: Person[]; letter: boolean; chose?: string }

/** "Two years ago you chose “Go home by another street, and say nothing.”" The answer is given in its own words. */
export const answerWords = (l: string): string => `“${l.trim().replace(/[“”"]/g, (_m, at: number, all: string) => ((all.slice(0, at).match(/[“”"]/g) ?? []).length % 2 ? '’' : '‘'))}”`;
const sinceOf = (s: GameState, c: Chosen | undefined): string | undefined => c && `${longAgo(s, c)} you chose ${answerWords(c.l)}`;

const strip = (t: string): string => t.replace(/<[^>]*>/g, '');
/** a boy in his bordered toga, a man of the ranks in his tunic, or the man himself */
const selfOf = (s: GameState, place: PlaceId): Self => (age(s, s.people[s.playerId]) < 14 ? 'boy' : s.player.soldier || (ARMED.has(place) && (s.player.command || s.player.staffPost || s.player.aide || withTheEight(s))) ? 'soldier' : 'man');
function sceneNow(s: GameState): EventScene | undefined {
  const pe = s.pending[0], ev = pe && EVENTS[pe.eventId]; if (!ev) return undefined;
  const title = rulerWords(s, ev.title(s, pe.ctx)), [y, m] = sceneDate(s), where = pe.eventId === 'magna_post' && pe.ctx.k === 'cla' ? 'at Misenum' : scenePlace(s, pe.eventId, pe.ctx).where; // the prefect of the fleet lives where it lies
  const tale: Told = { id: pe.eventId, image: ev.image, title, text: ev.text(s, pe.ctx) };
  // never the picture the last event had (ui/placeTurn.ts); a talk that goes on keeps its own
  const view = showNext(`${pe.eventId} ${title} ${y} ${m}`, sceneOf(s, tale), (p, v) => canStand(s, tale, p, v));
  // whoever the words name first is the one who speaks to you: his face is the large one
  const said = strip(`${title} ${tale.text}`), first = (p: Person): number => { const i = [shortName(p), p.praenomen, p.nomen].map((n) => (n ? said.indexOf(n) : -1)).filter((x) => x >= 0); return i.length ? Math.min(...i) : 1e6; };
  const cast = presentIn(pe.eventId, tale.text, castOf(s, pe.eventId, pe.ctx).filter((p) => !p.alive || s.year - p.birthYear > 1) /* no portrait is as young as a newborn */.sort((a, b) => first(a) - first(b)), (p) => first(p) < 1e6, ev.image === '✉'), pc = s.people[s.playerId];
  return {
    id: pe.eventId, title, view, cast, troupe: castWords(title, tale.text), self: selfOf(s, view.place), ...(pc?.gender === 'm' ? { me: meOf(s, pc) } : {}), subject: subjectOf(tale, view.place), stood: Object.fromEntries(cast.map((p) => [p.id, p.opinion])), letter: ev.image === '✉',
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
/** The people who are named, before the place and large, the speaker nearest: engraved like it, with no wall of their own. */
function Busts({ s, sc, w }: { s: GameState; sc: EventScene; w: number }) {
  const [a, ...rest] = sc.cast, sizes = [w * 0.6, w * 0.5];
  return <div class="ev-busts" aria-hidden="true">{rest.map((p, i) => <div class={`ev-bust back b${i}`} key={p.id}><Face p={p} s={s} w={Math.round(sizes[i])} bare /></div>)}<div class="ev-bust" key={a.id}><Face p={a} s={s} w={w} bare /></div></div>;
}
/** Their names under them, which open their pages; once it is answered, how the speaker took it. */
function Names({ s, sc, side }: { s: GameState; sc: EventScene; side?: boolean }) {
  const moved = (p: Person): string => { const d = sc.chose && sc.stood ? p.opinion - (sc.stood[p.id] ?? p.opinion) : 0; return d >= 12 ? 'much warmer to you' : d >= 3 ? 'warmer to you' : d <= -12 ? 'turned against you' : d <= -3 ? 'cooler to you' : ''; };
  return <p class="ev-names">{(side ? [...sc.cast.slice(1), ...sc.cast.slice(0, 1)] : sc.cast).map((p, i) => { const m = moved(p); return <span key={p.id}>{i ? ', ' : ''}<button class="ev-name" onClick={() => store.showPerson(p.id)}>{shortName(p)}</button>{Number.isFinite(p.birthYear) ? ` ${age(s, p)}` : ''}{m && <i class={/warmer/.test(m) ? 'good' : 'bad'}> {m}</i>}</span>; })}</p>;
}
/** Portraits as faces go into the picture; as coins they stay beside the title. */
const inPicture = (sc: EventScene): boolean => facesShown() && sc.cast.length > 0;
/** What the picture is of: a scene made for this matter, or the thing it turns on, drawn close; a face stands before a place, not before a key. */
const subjectIn = (sc: EventScene, big: boolean): Subject | undefined => (sc.subject && ('piece' in sc.subject || !big) ? sc.subject : undefined);
const drawnSubject = (sc: EventScene, x: Subject, shape: Shape): string => subjectPlate({ ...sc.view, night: nightIn(sc, x) }, x, shape, INDOORS.has(sc.view.place));
const nightIn = (sc: EventScene, x?: Subject): boolean => (x && 'piece' in x ? DARK.has(x.piece) || darkens(sc.view) && !DAYLIT.has(x.piece) : x ? sc.view.night : darkens(sc.view));
/** the sheet takes the night's colours: a lamplit room keeps the day's */
const nightClass = (sc: EventScene, x?: Subject): string => (nightIn(sc, x) && !(x && 'still' in x && INDOORS.has(sc.view.place) && !x.setting) ? 'pl-night' : '');
function Side({ s, sc }: { s: GameState; sc: EventScene }) {
  const big = inPicture(sc), x = subjectIn(sc, big), art = useMemo(() => (x ? drawnSubject(sc, x, 'tall') : tallPlate(sc.view, { troupe: sc.troupe, self: sc.self, me: sc.me, empty: big })), [sc, big]);
  return <div class="ev-side"><div class={`ev-tall ${nightClass(sc, x)}`} data-place={sc.view.place}><div class="ev-ground" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />{big && <><Busts s={s} sc={sc} w={innerWidth >= 1600 ? 400 : 330} /><Names s={s} sc={sc} side /></>}</div></div>;
}

/** The place across the head of the window, unless it stands at its side; whoever is there, and the title. */
function Head({ s, sc, side }: { s: GameState; sc: EventScene; side: boolean }) {
  const big = inPicture(sc), phone = innerWidth <= 720, x = subjectIn(sc, big);
  // on a phone the same sheet is cut close about the people; the wide strip would show them the size of a thumbnail
  const art = useMemo(() => (side ? '' : x ? drawnSubject(sc, x, phone ? 'low' : 'wide') : phone ? tallPlate(sc.view, { troupe: sc.troupe, self: sc.self, me: sc.me, empty: big, low: true }) : placePlate(sc.view, sc.me)), [sc, side, phone, big]), where = sc.where ? `${sc.where[0].toUpperCase()}${sc.where.slice(1)}. ` : '';
  return (
    <div class={`ev-head ${sc.cast.length && !big ? `has-cast cast-${sc.cast.length}` : ''}`}>
      {!side && <div class={`ev-band ${nightClass(sc, x)}`} data-place={sc.view.place}><div class="ev-ground" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />{big && <><Busts s={s} sc={sc} w={phone ? 150 : 170} /><Names s={s} sc={sc} /></>}</div>}
      {sc.cast.length > 0 && !big && <div class="ev-cast">{sc.cast.map((p) => <div class="cast-member" key={p.id}><Portrait p={p} s={s} /><div class="cast-name">{shortName(p)}<span>{age(s, p)}</span></div></div>)}</div>}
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
  return <OutcomeOf s={s} text={text} />;
}
/** …and of a scene: one line of telling, the rest behind "More" (ui/telling.tsx). */
function ShortOutcome({ s, text }: { s: GameState; text: string }) {
  const o = useMemo(() => readResult(text), [text]), [prose, more] = useShortened(o.prose);
  return <OutcomeOf s={s} text={text} prose={prose} more={more} />;
}
function OutcomeOf({ s, text, prose, more }: { s: GameState; text: string; prose?: string; more?: preact.JSX.Element | null }) {
  const all = useMemo(() => readResult(text), [text]), o = prose === undefined ? all : { ...all, prose }, seen = new Set<string>();
  return (
    <div class="oc">
      {o.prose.split('\n\n').filter(Boolean).map((p, i) => <p key={i}><Lexed text={p} year={s.year} seen={seen} marked /></p>)}
      {more}
      {o.facts.length > 0 && <div class={`oc-facts ${o.prose ? '' : 'oc-bare'}`}><Facts facts={o.facts} /></div>}
    </div>
  );
}
export const Continue = () => <div class="oc-foot" data-result><button class="btn primary" data-first onClick={() => store.readResult()}>Continue</button></div>;

/** Where the scene comes from, in one line, for a reader who has not turned the notes off. */
export function SourceLine({ id, year }: { id: string; year?: number }) {
  const at = store.prefs.sources ? sourceOf(id, year) : undefined;
  const note = at ? noteOf(at) : '';
  return at ? <p class="ev-source">{at.src}.{note ? ` ${note}` : ''}</p> : null;
}

/** What the action before it said, less what the matter itself says again, and nothing at all if only a word of course is left. */
const newOf = (was: string, now: string): string => { const l = sentences(was).filter((x) => !now.includes(x.trim().replace(/[.!?]+$/, '').slice(0, 40))); return l.some((x) => /\d/.test(x)) || l.join(' ').split(' ').length > 14 ? l.join(' ') : ''; };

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
    const text = hush(pe.eventId, title, resolveEvent(s, i));
    // a talk goes on in this window: what was said stands in its next turn, so nothing comes between
    if (text && !talkGoesOn(s, pe.eventId)) { play(kindFor(text)); store.report(title, text, 'event', false, from && { ...from, chose }); }
    else store.read(`${title}: ${chose}`); // nothing came of it that he has not just chosen himself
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
      if (/^f$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e) && !e.repeat && document.querySelectorAll('.modal').length < 2) { const b = document.querySelector<HTMLElement>('.opt-post'); if (b) { e.preventDefault(); b.click(); } return; }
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
        {side && <Side s={s} sc={sc} />}
        <div ref={top} class="ev-top">
          <Head s={s} sc={sc} side={side} />
          {sc.chose && <p class="ev-chose"><span>Your answer</span> {sc.chose}</p>}
          <div class="ev-body"><ShortOutcome s={s} text={told.text} /></div>
        </div>
        <Continue />
      </Modal>
    );
  }
  // the tour says what there is to read: a choice may show nothing of what it brings
  const saysMore = shown.some(({ o }) => o.blocked?.(s, pe!.ctx) || o.hint?.(s, pe!.ctx) || (store.prefs.effects === 'figures' && o.details?.(s, pe!.ctx)));
  const body = <Telling s={s} pe={pe!} full={rulerWords(s, ev!.text(s, pe!.ctx))} dated={sc.date.split(', ').pop()} />;
  return (
    <Modal size="event">
      {side && <Side s={s} sc={sc} />}
      <div ref={top} class="ev-top"><Head s={s} sc={sc} side={side} /></div>
      {opened.current === pe && before.map((t) => ({ ...t, text: newOf(t.text, ev?.text(s, pe!.ctx) ?? '') })).filter((t) => t.text).map((t) => <p class="ev-before" key={t.id}><b>{t.title}.</b> <Lexed text={t.text} year={s.year} seen={new Set()} marked /></p>)}
      <div class={`ev-body ${sc.letter ? 'ev-letter' : ''}`}>{body}</div>
      <div class="opts">
        <PostButton s={s} />
        {shown.map(({ o, i }, n) => {
          const why = o.blocked?.(s, pe!.ctx), full = why ? '' : o.details?.(s, pe!.ctx) ?? '';
          // what the other will think of an answer is heard when it is given; it stands on hover, or in the line for a reader who asked for figures
          const figures = store.prefs.effects === 'figures' && !isSolemn(pe!.eventId), raw = why ? '' : (figures && full) || (o.hint?.(s, pe!.ctx) ?? ''), print = (t: string) => rulerWords(s, eraFactionWords(s, hintLine(t)));
          return (
            <button class="btn opt" disabled={!!why} key={i} data-tip={full && !figures && full !== raw ? hintWords(print(full)) : undefined} onClick={() => choose(i)}>
              <span class="opt-say">{n < 9 && <kbd class="key">{n + 1}</kbd>}<span>{optionLabel(s, o, pe!.ctx)}<NatureMark s={s} id={pe!.eventId} i={i} ctx={pe!.ctx} /></span></span>
              {why ? <span class="hint">{shutLine(why, hintLine(o.hint?.(s, pe!.ctx) ?? ''))}</span> : raw ? <ChoiceFacts parts={atLimit(readChoice(print(raw), figures ? 'figures' : 'words', optionLabel(s, o, pe!.ctx)), s.player.influence >= influenceCap(s))} /> : null}
            </button>
          );
        })}
      </div>
      <SourceLine id={sc.id} year={s.year} />
      {tutorialActive() && <p class="tut-line small">{saysMore ? 'The tour waits while you answer. Read what each choice may bring, then take one.' : 'The tour waits while you answer. What these bring is known only once you have answered: take the one you would say.'} <button class="linkish" onClick={closeTutorial}>Leave the tour</button></p>}
    </Modal>
  );
}
