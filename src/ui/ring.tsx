// The ring of deeds: a person or a place is pressed, and round him stand the few things that can be done with him now, each
// with its cost and its odds. Pressed, it is done there: his face answers, a line of a dozen words stands under it, and what
// changed goes up to its place in the bar. Which deeds they are is said in one place (engine/ring.ts).
import { Always } from './mos';
import { MOST_PUSH, nPoints, points } from '../engine/puncta';
import { pushedOdds } from '../engine/actions';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ACTIONS } from '../engine/actions';
import { playWith } from '../engine/childhood';
import { takeDecision } from '../engine/decisions';
import { cityNews } from '../engine/occasio';
import { cannotRise, openCuria } from '../engine/oratio';
import { choicesOf, deedsAt, deedsFor, isFar, takeOwn, type Choice, type Deed, type Spot } from '../engine/ring';
import type { GameState, Person } from '../engine/types';
import { age, shortName } from '../engine/util';
import { send } from './answer';
import { brief, shortened, wentWell, type Brief } from './brief';
import { coins } from './coins';
import { Face, Portrait, facesShown, oddsClass, pct } from './common';
import { figureLine } from './facts';
import { lastBy, moveFocus, topWindow } from './keys';
import { plotNow, putAway, settlePlot } from '../engine/machinae';
import { runAction } from './panels';
import { placePlate, type PlaceId } from './placeArt';
import { pageView } from './pageBand';
import { awayScene } from './places';
import { play } from './sound';
import { circle, warmth } from './rail';
import { spotName } from './spotNames';
import { deedMonth, store, type Figures, type Tab } from './store';
import { COURTING } from './amor';
import { plays } from './playing';

/** how many stand round him at once; the rest are a press further */
const AT_ONCE = 6;
/** The page a place is the door of, for those who want all of it. */
const PAGE: Partial<Record<Spot, [Tab, string]>> = {
  desk: ['decisions', 'All decisions'], books: ['career', 'Your career'], chest: ['estates', 'Your estates'], altar: ['gods', 'The gods'], masks: ['family', 'Your family'], couch: ['people', 'The great houses'],
  curia: ['senate', 'Into the Senate'], campus: ['career', 'The offices'], palace: ['republic', 'The empire'], temple: ['gods', 'The gods'], rival: ['people', 'The great houses'], docks: ['world', 'The world'], treasury: ['republic', 'The state'], market: ['estates', 'Your estates'],
};
const PLATE: Partial<Record<Spot, PlaceId>> = { curia: 'curia', courts: 'court', rostra: 'rostra', market: 'forum', campus: 'campus', baths: 'baths', circus: 'circus', subura: 'street', temple: 'temple', treasury: 'desk', docks: 'docks', school: 'school', palace: 'palace', rival: 'doorstep', desk: 'desk', books: 'library', chest: 'desk', altar: 'atrium', masks: 'atrium', couch: 'dinner', door: 'morning' };

/** What a choice says beside its figures: a clause that holds one is left out whole, with the words before it (R835: "Plebeian unrest more men qualify for the legions (strength"). */
export const picked = (t: string): string => t.replace(/ ?\([^()]*[+−-]\d[^()]*\)/g, '').split(/(?<=(?:[.;]|[.!?]["”];)(?: |$))/).filter((x) => !/[+−-]\d/.test(x)).join('').trim().replace(/([.!?]["”]);$/, '$1').replace(/;$/, '.').replace(/^[a-z]/, (c) => c.toUpperCase());
function plateOf(s: GameState, spot: Spot): string {
  const far = awayScene(s); if (far) return placePlate(far);
  return plateIn(s, PLATE[spot] ?? 'atrium');
}
/** A place of the city as it stands this month. */
export function plateIn(s: GameState, place: PlaceId): string {
  const v = pageView(s, 'overview')!;
  return placePlate({ place: place === 'temple' && s.year >= 392 ? 'church' : place, land: 'italy', season: v.season, night: false, home: v.home, border: v.border, year: v.year });
}
/** The small line under a deed: what it takes, and how likely it is. */
function Terms({ cost, influence = 0, ap, odds }: { cost: number; influence?: number; ap?: number; odds?: number }) {
  const bits = [ap === 0 ? 'no points' : ap ? nPoints(ap) : '', cost > 0 ? `${coins(cost)} den.` : '', influence > 0 ? `${influence} influence` : ''].filter(Boolean);
  return <span class="ring-terms">{bits.join(', ')}{odds !== undefined && <>{bits.length ? ', ' : ''}<b class={oddsClass(odds)}>{pct(odds)}</b></>}</span>;
}

/** The motion before the House is his to speak to, from the door of the Curia (ui/oratio.tsx). */
function risings(s: GameState): Deed[] {
  const m = s.senate.motion;
  if (!m || !plays('senate') || isFar(s) || cannotRise(s)) return [];
  const why = s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : null;
  return (['for', 'against'] as const).map((x) => ({ kind: 'own', id: `rise_${x}`, name: `Speak ${x} ${/^(Lex|Leges|Senatus|Repeal of)\b/.test(m.title) ? `the ${m.title}` : `“${m.title}”`}`, why, cost: 0, influence: 0, ap: 1, about: 'Win the House, bench by bench.' }));
}

interface Told { b: Brief; good?: boolean; feeling: number; moved: Figures; title: string; text: string; n: number }

export function RingLayer({ s }: { s: GameState }) {
  const r = store.ring, shut = !r || s.pending.length > 0 || !!s.oratio || !!s.circus?.day || !!s.gameOver || !!store.personId || !!store.mapView || !!store.lastResult;
  useEffect(() => { if (shut && store.ring) store.ring = undefined; });
  return shut || !r ? null : <Ring s={s} key={`${r.who ?? r.spot}|${r.x}|${r.y}`} />;
}

function Ring({ s }: { s: GameState }) {
  const r = store.ring!, p: Person | undefined = r.who ? s.people[r.who] : undefined, spot = r.spot ?? 'self';
  const box = useRef<HTMLDivElement>(null), [from, setFrom] = useState(0), [deed, setDeed] = useState<Deed>(), [armed, setArmed] = useState<{ d: Deed; arg?: string }>(), [told, setTold] = useState<Told>(), [closed, setClosed] = useState(false), [hint, setHint] = useState(''), [push, setPush] = useState(0);
  const key = `${s.stats.monthsPlayed}|${s.player.actionsLeft}|${told?.n ?? 0}`;
  const order = useRef<string[]>([]);
  // what stood somewhere stays there: after a deed the others do not change places under the hand
  const deeds = useMemo(() => { const at = (d: Deed): number => { const i = order.current.indexOf(d.id); return i < 0 ? 999 : i; }, l = (p ? deedsFor(s, p.id) : [...(spot === 'curia' ? risings(s) : []), ...deedsAt(s, spot)]).map((d, i) => ({ d, i })).sort((a, b) => at(a.d) - at(b.d) || a.i - b.i).map((x) => x.d); order.current = l.map((d) => d.id); return l; }, [key, p?.id, spot]);
  const choices = useMemo(() => (deed ? choicesOf(s, deed) : []), [deed, key]);
  const close = () => store.closeRing();

  const doIt = (d: Deed, arg = d.arg) => {
    const him = p ?? (arg ? s.people[arg] : undefined), was = him?.opinion ?? 0; let title = d.name, text = '';
    setArmed(undefined); setHint('');
    if (d.id === 'rise_for' || d.id === 'rise_against') { const side = d.id === 'rise_for' ? 'for' : 'against'; if (openCuria(s, side)) { s.player.actionsLeft--; store.vote = side; } close(); store.commit(); return; }
    if (d.id === 'door') { takeOwn(s, d, arg); close(); store.commit(); return; } // the room behind it is a scene (engine/ianuae.ts)
    // his own plot has a window of its own; who does not play the games has it settled for him at once
    if (d.id === 'court') { close(); store.openRoad(COURTING); return; } // the page of his courtship (ui/amor.tsx)
    if (d.id === 'road') { close(); if (him) store.openRoad(him.id); return; } // the child's page (ui/via.tsx)
    if (d.id === 'plot' || d.id === 'plot_go') {
      if (d.id === 'plot' && arg === 'ruin') { takeOwn(s, d, arg); close(); store.setTab('overview'); store.commit(); return; } // his board is on his own page (certamen.ts)
      if (d.id === 'plot') { title = takeOwn(s, d, arg); if (!plotNow(s)) { close(); return; } play('choose'); }
      if (plays('plot')) { close(); store.plot = true; store.commit(); return; }
      if (!settlePlot(s)) { close(); store.commit(); return; }
      const e = plotNow(s)!.end!; putAway(s); store.answerIn({ id: d.id, title: d.name, text: `${e.line} ${e.text}.`, list: 'ring', at: 0 }); store.commit(); text = ' ';
    } else if (d.kind === 'act') { const a = ACTIONS.find((x) => x.id === d.id)!; runAction(s, a, arg, { list: 'ring', at: 0 }, pushOf(d, arg)); setPush(0); }
    else { text = d.kind === 'dec' ? takeDecision(s, d.id, arg) : takeOwn(s, d, arg); if (!s.pending.length || d.kind !== 'dec') store.answerIn({ id: d.id, title, text, list: 'ring', at: 0 }); else store.after(title, text); store.commit(); }
    if (s.oratio || s.circus?.day) { close(); return; } // he is on the Rostra now
    const got = store.deed; title = got?.title ?? title; text = got?.text ?? text;
    if (!got || !text || s.pending.length) { close(); return; } // a scene came of it: the scene is the answer
    const b = brief(text), feeling = him?.alive ? Math.round(him.opinion - was) : 0, good = wentWell(b, feeling);
    if (him && good !== undefined) store.marks = { ...Object.fromEntries(Object.entries(store.marks).filter(([, m]) => m.mk === deedMonth(s))), [him.id]: { good, mk: deedMonth(s) } };
    setDeed(undefined); setFrom(0); setClosed(false);
    setTold((t) => ({ b, good, feeling, moved: got.moved ?? {}, title, text, n: (t?.n ?? 0) + 1 }));
    store.emit();
  };
  const press = (d: Deed) => {
    if (d.why) return;
    setTold(undefined);
    if (d.id === 'child_play') { const w = playWith(s); if (w) { doIt(d, w.value); return; } } // one press (R887); somebody else is chosen on the Actions page
    if (d.pick) { setPush(0); setDeed(d); setFrom(0); setHint(''); setArmed(undefined); return; }
    if (d.grave && armed?.d.id !== d.id) { setArmed({ d }); setHint(shortened(d.about, 30) || d.about); return; }
    doIt(d);
  };
  const choose = (c: Choice) => {
    if (c.why || !deed) return;
    if (deed.grave && armed?.arg !== c.value) { setArmed({ d: deed, arg: c.value }); setHint(shortened(c.detail || deed.about, 30) || c.detail || deed.about); return; }
    doIt(deed, c.value);
  };
  useEffect(() => { if (r.start) press(r.start); }, []);
  // a choice with more ways is wider than the card it opened from: it moves in from the edge (R728)
  useLayoutEffect(() => {
    const el = box.current; if (!el || innerWidth <= 720 || !el.style.left) return;
    el.style.left = `${Math.max(10, Math.min(innerWidth - el.offsetWidth - 10, parseFloat(el.style.left)))}px`;
    el.style.top = `${Math.max(10, Math.min(innerHeight - el.offsetHeight - 12, parseFloat(el.style.top)))}px`;
  });

  // it stands round what was pressed, as far as the window lets it; on a phone it comes up from the foot of the screen
  useLayoutEffect(() => {
    const el = box.current!; if (innerWidth <= 720) { el.style.left = el.style.top = ''; return; }
    const w = el.offsetWidth, h = el.offsetHeight, bar = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
    el.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.x - w / 2))}px`;
    el.style.top = `${Math.max(bar + 10, Math.min(innerHeight - h - 12, r.y - h * 0.42))}px`;
  }, []);
  useEffect(() => {
    const el = box.current!, back = document.activeElement as HTMLElement | null;
    if (lastBy() === 'pointer') el.focus({ preventScroll: true }); else (el.querySelector<HTMLElement>('.ring-do') ?? el).focus({ preventScroll: true });
    const down = (e: PointerEvent) => { const t = e.target as Element; if (!el.contains(t) && !t.closest?.('.overlay, .modal, .toasts, .ftip, .end-btn')) close(); };
    const keys = (e: KeyboardEvent) => {
      if (topWindow()) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); goBack.current(); return; }
      const dir = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.key as 'ArrowUp'];
      if (dir) { e.preventDefault(); e.stopImmediatePropagation(); moveFocus(dir); }
    };
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', keys, true);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', keys, true); if (back?.isConnected && lastBy() !== 'pointer') back.focus({ preventScroll: true }); };
  }, []);
  const goBack = useRef(close); goBack.current = () => { if (deed) { setDeed(undefined); setArmed(undefined); setFrom(0); setHint(''); } else close(); };
  useEffect(() => { if (told && box.current) send(box.current.querySelector<HTMLElement>('.ring-told') ?? box.current, told.moved); }, [told?.n]);
  // after a press the hand stays in the ring
  useEffect(() => { const el = box.current; if (el && !el.contains(document.activeElement) && lastBy() !== 'pointer') (el.querySelector<HTMLElement>('.ring-do') ?? el).focus({ preventScroll: true }); });

  /** more put into it than it asks, where that helps (engine/puncta.ts, R888) */
  const actOf = (d: Deed) => (d.kind === 'act' && !(d.id === 'speech_rostra' && plays('speech')) ? ACTIONS.find((x) => x.id === d.id) : undefined);
  const better = (d: Deed, arg?: string, by = push): number | undefined => { const a = actOf(d); return a && s.player.actionsLeft >= d.ap + by ? pushedOdds(s, a, arg, by) : undefined; };
  const pushOf = (d: Deed, arg?: string): number => (push && better(d, arg) ? push : 0);
  const canPush = !told && (deed ? choices.some((c) => !c.why && better(deed, c.value, 1)) : deeds.some((d) => !d.why && !d.pick && better(d, undefined, 1)));
  const mostPush = Math.min(MOST_PUSH, Math.floor(s.player.actionsLeft - (deed?.ap ?? 1)));
  const left = s.player.actionsLeft, open = deeds.filter((d) => !d.why), late = deeds.filter((d) => d.why), list: (Deed | Choice)[] = deed ? choices.filter((c) => !c.why) : open, lateNow = deed ? choices.filter((c) => c.why) : late;
  const many = list.length > AT_ONCE, step = AT_ONCE - 1, page = many ? list.slice(from, from + step) : list, rest = list.length - from - page.length;
  const bare = !deed && !open.length && late.length > 0; // nothing open: why not, at once
  const spent = left < 1 && late.some((d) => /^Not enough action points/.test(d.why ?? ''));
  const news = !p && !told ? cityNews(s).find((x) => x.spot === spot)?.line : undefined;
  const name = p ? (p.id === s.playerId ? 'You' : shortName(p)) : spotName(s, spot), tie = p ? circle(s, 12).find((x) => x.p.id === p.id)?.tie : undefined;
  const under = p ? (p.id === s.playerId ? `${age(s, p)} years old` : [tie ?? '', `${age(s, p)}`, age(s, p) >= 7 ? warmth(p.opinion) : ''].filter(Boolean).join(', ')) : news ?? '';
  const link = p ? { word: p.id === s.playerId ? 'Your own page' : p.gender === 'f' ? 'Her page' : 'His page', go: () => store.showPage(p.id) } : !isFar(s) && PAGE[spot] ? { word: PAGE[spot]![1], go: () => store.setTab(PAGE[spot]![0]) } : undefined;
  const mood = told?.good === undefined ? '' : told.good ? 'glad' : 'cold';
  return (
    <div class="fpop ring" role="dialog" aria-label={`${name}: what you can do`} tabIndex={-1} ref={box}>
      <div class="ring-mid">
        <div class={`ring-face ${mood}`} key={`f${told?.n ?? 0}`} aria-hidden="true">
          {p ? (facesShown() ? <Face p={p} s={s} w={104} close /> : <Portrait p={p} s={s} />) : <div class="ring-place" dangerouslySetInnerHTML={{ __html: plateOf(s, spot) }} />}
          {!!told?.feeling && <b class={`ring-by ${told.feeling > 0 ? 'up' : 'down'}`}>opinion {told.feeling > 0 ? '+' : '−'}{Math.abs(told.feeling)}</b>}
        </div>
        <h3>{deed ? deed.name : name}</h3>
        <div class="ring-under">
          {told ? <div class="ring-told" role="status">{told.b.line && <p>{told.b.line}</p>}{told.b.facts.length > 0 && <p class="ring-facts">{told.b.facts.map((f, i) => <span key={i} class={f.cls ?? ''}>{figureLine(f)}</span>)}</p>}{told.b.more && <button class="linkish" onClick={() => { store.ring = undefined; store.lastResult = { title: told.title, text: told.text }; store.emit(); }}>All of it</button>}</div>
            : hint ? <p class="ring-hint">{hint}</p> : <p>{deed ? 'Choose' : under || (open.length === 1 ? shortened(picked(open[0].about) || open[0].about, 24) : '')}</p>}
        </div>
      </div>
      <div class="ring-round" data-n={page.length + (many ? 1 : 0)} onMouseLeave={() => { if (!armed) setHint(''); }}>
        {page.map((x) => {
          const d = 'kind' in x ? x : undefined, c = d ? undefined : (x as Choice), sure = !!armed && (d ? armed.d.id === d.id && !armed.arg : armed.arg === c!.value), say = picked(d ? d.about : c!.detail) || (d ? d.about : c!.detail);
          const [label, note = ''] = c ? c.label.split(/ [—–] (.*)/) : [''];
          const show = () => { if (!armed && !told) setHint(shortened(say, 24)); };
          return (
            <button class={`ring-do ${sure ? 'sure' : ''}`} key={d ? d.id : c!.value} onClick={() => (d ? press(d) : choose(c!))} data-card={d ? (d.kind === 'act' ? `act:${d.id}` : d.kind === 'dec' ? `dec:${d.id}` : undefined) : undefined} onMouseEnter={show} onFocus={() => { if (lastBy() !== 'pointer') show(); }}>
              {c?.who && s.people[c.who] && facesShown() && <span class="ring-small" aria-hidden="true"><Face p={s.people[c.who]} s={s} w={38} close /></span>}
              <span class="ring-name">{sure ? 'Yes, do it' : d ? d.name : label}</span>
              {d ? <Terms cost={d.cost} influence={d.influence} ap={d.kind === 'dec' ? undefined : d.ap + pushOf(d)} odds={(pushOf(d) && better(d)) || d.odds} /> : <><Terms cost={c!.cost ?? 0} odds={(deed && push && better(deed, c!.value)) || c!.odds} />{(note || (c!.odds === undefined && c!.detail)) && <span class="ring-terms">{note || shortened(c!.detail, 9)}</span>}</>}
            </button>
          );
        })}
        {many && <button class="ring-do ring-more" onClick={() => { setFrom(rest > 0 ? from + step : 0); setTold(undefined); }}><span class="ring-name">{rest > 0 ? 'Show others' : 'Back to the first'}</span><span class="ring-terms">{rest > 0 ? `${rest} not shown yet` : ''}</span></button>}
        {!page.length && <p class="ring-none">{spent ? 'Your action points are spent.' : s.pending.length ? '' : p ? 'Nothing to ask of them this month.' : bare ? 'Not yet:' : 'Nobody wants anything of you here this month.'}</p>}
      </div>
      {(closed || (bare && !spent)) && lateNow.length > 0 && <ul class="ring-late">{(closed ? lateNow : lateNow.slice(0, 3)).map((x) => <li key={'kind' in x ? x.id : x.value}>{'kind' in x ? x.name : x.label}<span>{x.why}</span></li>)}</ul>}
      <div class="ring-foot">
        {told && store.deed && <Always s={s} id={store.deed.id} arg={store.deed.arg} plain />}
        <span class="ring-left">{canPush ? <button class="linkish" aria-pressed={push > 0} onClick={() => setPush(push >= mostPush ? 0 : push + 1)}>{push >= mostPush ? `Take the ${points(push)} extra points out` : push ? `${points(push)} extra points in it. Put 2 more` : 'Put 2 more points into it'}</button> : deed ? '' : `You have ${nPoints(left)}`}</span>
        {deed && <button class="linkish" onClick={() => goBack.current()}>Back</button>}
        {!deed && spent && <button class="linkish ring-end" onClick={() => { close(); store.onEnd?.(); }}>End the month</button>}
        {lateNow.length > (bare && !closed ? 3 : 0) && !(spent && !deed) && <button class="linkish" aria-expanded={closed} onClick={() => setClosed(!closed)}>{closed ? 'Only what is open' : `${lateNow.length} not open now`}</button>}
        {!deed && link && <button class="linkish" onClick={link.go}>{link.word}</button>}
        <button class="linkish" onClick={close}>Leave</button>
      </div>
    </div>
  );
}
