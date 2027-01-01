// A guided first month: a coach card walks a new player through the real interface, step by step.
// Its progress lives in localStorage, not in the save, so it never touches the simulation.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { age, gentes, player } from '../engine/util';
import { motherNow } from '../engine/intima';
import { store, type Tab } from './store';
import { useHeightVar } from './common';
import { pagesShown } from './pages';
import { touch } from './pointing';
import { Sign } from './signs';
import { beganInOffice } from '../engine/honosState';
import { deedsAt, liveSpots } from '../engine/ring';

const KEY = 'first-citizen-tutorial';

/** `held`: come back to by the player, so the step waits for Next though what it asks is done already */
interface TutState { step: number; base: number; held?: 1 }

interface Step {
  title: string;
  /** the page it speaks of: passed over while that is not in the list of a newcomer (ui/pages.ts), who is told when it opens */
  page?: Tab;
  text: (s: GameState) => string;
  /** CSS selectors of the element to highlight, tried in order; the first visible match is used */
  target?: string | string[] | ((s: GameState) => string[]);
  /** a number captured when the step begins, for done() to compare against */
  base?: (s: GameState) => number;
  /** the step completes itself when this is true; steps without it have a Next button */
  done?: (s: GameState, base: number) => boolean;
}

const tabIs = (t: Tab) => () => store.tab === t;
/** changes when an action is taken or a month goes by, in a life of any length */
const spent = (s: GameState) => s.stats.monthsPlayed * 10 + s.player.actionsLeft;
const boy = (s: GameState) => age(s, player(s)) < 16;
/** Where the tour would have him go first, best first: the ring goes round the first of these places that is in the picture. */
const firstPlaces = (s: GameState): string[] => [...['child_play', 'tirocinium', 'study_rhetoric'].flatMap((id) => [...liveSpots(s)].filter((x) => deedsAt(s, x).some((d) => d.id === id && !d.why)).map((x) => `.ct [data-spot="${x}"]`)), '.ct .ct-new', '.ct .ct-spot'];

/** Those his first morning was about (engine/togaDay.ts): the tour speaks of them, and not of "goals". */
const enemy = (s: GameState): string | undefined => { const f = s.families[s.sflags.inheritedFoe ?? '']; return f && !f.isPlayer && f.relation < 0 ? gentes(f.nomen) : undefined; };
const clientsWord = (s: GameState): string => (s.player.clients > 1 ? `the ${s.player.clients} clients in your hall` : 'those who depend on you');

export const STEPS: Step[] = [
  {
    title: 'Welcome to Rome',
    text: (s) => `You are ${player(s).praenomen} ${player(s).nomen}. ${boy(s) ? 'The friends and habits you make as a boy shape the man.' : `${s.player.clients > 0 ? `${s.player.clients} people in the hall eat because of you` : 'Nobody eats because of you yet, and nobody has heard of you'}${enemy(s) ? `, and the ${enemy(s)} would like ${s.player.clients > 0 ? 'to see that end' : 'to keep it so'}` : ''}.`} ${beganInOffice(s) && !s.stats.monthsPlayed ? 'Your first fight is on this page: click a group of voters, and choose how to win it.' : 'Climb to the consulship, and leave your house greater than you found it.'}`,
  },
  {
    title: 'Your standing',
    target: '.topbar .res',
    text: () => `Money, and what Rome thinks of you. ${touch() ? 'Tap' : 'Hover over'} any of them to see what it does.`,
  },
  {
    title: 'What next?',
    target: '.ov-next',
    text: () => 'Not sure what to do? Your next sensible step always stands here.',
  },
  {
    title: 'Open the Actions tab',
    target: 'nav [data-tab="actions"]',
    text: () => 'You get six action points a month, and what you do not use is kept. Open Actions.',
    done: tabIs('actions'),
  },
  {
    title: 'Take an action',
    target: firstPlaces,
    base: spent,
    text: (s) => `${touch() ? 'Tap' : 'Press'} a place or a person in the picture. What can be done there stands round it, with its cost and its odds. ${boy(s) ? 'The friends you make now stand by you in the Senate.' : 'The people in your house can be pressed too.'}`,
    done: (s, base) => spent(s) !== base,
  },
  {
    title: 'Decisions',
    page: 'decisions',
    target: 'nav [data-tab="decisions"]',
    text: (s) => `The big steps: ${motherNow(s) && !boy(s) && !s.people[s.playerId].spouseId ? 'the marriage your mother is already thinking about' : 'a marriage'}, a vow, crossing the Rubicon.${boy(s) ? ' Most open once you come of age.' : ''}`,
  },
  {
    title: 'Your career',
    page: 'career',
    target: 'nav [data-tab="career"]',
    text: (s) => `The ladder of offices. You stand for election here, once a year.${boy(s) ? ' You are too young yet.' : ` ${enemy(s) ? `The ${enemy(s)} will vote against you; ${clientsWord(s)} will vote for you.` : `Here ${clientsWord(s)} count for you.`}`}`,
  },
  {
    title: 'End the month',
    target: '.end-btn',
    base: (s) => s.stats.monthsPlayed,
    text: () => 'Done? End the month, and the world moves on.',
    done: (s, base) => s.stats.monthsPlayed > base,
  },
  {
    title: 'Events and the Chronicle',
    target: 'nav [data-tab="chronicle"]',
    text: () => 'When something needs an answer, a window opens. Risky choices show their odds. The Chronicle keeps what happened.',
  },
  {
    title: 'Ready',
    target: '.brand',
    text: () => 'That is all. The guide, your saved games and the settings are in the menu here. Good luck.',
  },
];

function read(): TutState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw || raw === 'done') return null;
    return JSON.parse(raw) as TutState;
  } catch { return null; }
}
function write(t: TutState | 'done'): void {
  try { localStorage.setItem(KEY, t === 'done' ? 'done' : JSON.stringify(t)); } catch { /* storage full or blocked */ }
}

/** Has the player ever started or dismissed the tutorial? */
export const tutorialSeen = (): boolean => { try { return localStorage.getItem(KEY) !== null; } catch { return true; } };

/** Leave the tour, for good. */
export function closeTutorial(): void {
  write('done');
  store.emit();
}

export function startTutorial(): void {
  write({ step: 0, base: 0 });
  store.setTab('overview');
}

const speaks = (s: GameState, x: Step): boolean => !x.page || pagesShown(s, store.prefs).includes(x.page);
function go(s: GameState, to: number, held = false): void {
  let step = to; while (step > 0 && step < STEPS.length && !speaks(s, STEPS[step])) step += held ? -1 : 1;
  if (step >= STEPS.length) write('done');
  else write({ step, base: STEPS[step].base?.(s) ?? 0, ...(held ? { held: 1 } : {}) });
  store.emit();
}

function visible(target: string | string[]): HTMLElement | null {
  for (const sel of Array.isArray(target) ? target : [target]) {
    for (const el of document.querySelectorAll<HTMLElement>(sel)) if (el.offsetParent !== null || getComputedStyle(el).position === 'fixed') return el;
  }
  return null;
}

/** Is the tutorial running? (End Month skips its "unused actions" warning meanwhile.) */
export const tutorialActive = (): boolean => read() !== null;

let scrolledFor = -1;

/** The coach card. Rendered by App; re-renders with the store. */
export function Tutorial({ s }: { s: GameState }) {
  const t = read();
  const step = t ? STEPS[t.step] : undefined;
  const own = !!step?.done && !t?.held, complete = !!(step && t && own && step.done?.(s, t.base));
  // move on as soon as the player has done what the step asks
  useEffect(() => { if (t && complete) go(s, t.step + 1); });
  // the page behind may be drawn after this card: say it again once the row it names is there
  const [, again] = useState('');
  useEffect(() => { if (step) again(step.text(s)); });
  // highlight the step's target
  useEffect(() => {
    if (!step?.target) return;
    const el = visible(typeof step.target === 'function' ? step.target(s) : step.target);
    if (!el) return;
    el.classList.add('tut-focus');
    // bring it into view once per step: a row below the fold, a tab off the end of the phone's bottom bar
    if (t && scrolledFor !== t.step) { scrolledFor = t.step; const pic = el.closest('.ct'); /* the whole picture under the bar, and then the place in the middle of it */ pic?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); el.scrollIntoView({ block: pic ? 'nearest' : el.closest('.main') ? 'center' : 'nearest', inline: 'center', behavior: 'smooth' }); }
    return () => el.classList.remove('tut-focus');
  });
  const card = useRef<HTMLDivElement>(null);
  const shown = !!t && !!step && !s.gameOver && !s.pending.length;
  useHeightVar(card, '--tut-h', shown);
  if (!t || !step || s.gameOver) return null;
  // an event says in its own window that the tour waits (App.tsx); under any other window the card steps aside (styles.css)
  if (s.pending.length > 0) return null;
  return (
    <div class="tutorial" role="dialog" aria-label="Tour" ref={card}>
      <div class="tut-head">
        <b>{step === STEPS[0] && (s.stats.monthsPlayed > 1 || !s.player.inRome) ? 'Where you stand' : step.title}</b>
        <span class="small muted">{STEPS.slice(0, t.step + 1).filter((x) => speaks(s, x)).length} / {STEPS.filter((x) => speaks(s, x)).length}</span>
        <button class="tut-shut" onClick={closeTutorial} aria-label="Leave the tour" title="Leave the tour"><Sign name="cross" size={16} /></button>
      </div>
      <div class="small tut-text" key={t.step} style={{ margin: '6px 0 8px' }}>{step.text(s)}</div>
      <div class="tut-foot">
        <button class="linkish small" onClick={closeTutorial}>Leave the tour</button>
        <span>
          {t.step > 0 && <button class="btn small" onClick={() => go(s, t.step - 1, true)}>Back</button>}{' '}
          {!own && <button class="btn small primary" onClick={() => go(s, t.step + 1)}>{t.step === STEPS.length - 1 ? 'Finish' : 'Next'}</button>}
          {own && <span class="small muted">Your turn</span>}
        </span>
      </div>
    </div>
  );
}
