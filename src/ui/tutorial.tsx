// A guided first month: a coach card walks a new player through the real interface, step by step.
// Its progress lives in localStorage, not in the save, so it never touches the simulation.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { age, gentes, player } from '../engine/util';
import { motherNow } from '../engine/intima';
import { store, type Tab } from './store';
import { useHeightVar } from './common';
import { touch } from './pointing';
import { Sign } from './signs';
import { ACTIONS, actionName } from '../engine/actions';
import { OFFICES } from '../data/offices';
import { beganInOffice } from '../engine/honosState';

const KEY = 'first-citizen-tutorial';

/** `held`: come back to by the player, so the step waits for Next though what it asks is done already */
interface TutState { step: number; base: number; held?: 1 }

interface Step {
  title: string;
  text: (s: GameState) => string;
  /** CSS selectors of the element to highlight, tried in order; the first visible match is used */
  target?: string | string[];
  /** a number captured when the step begins, for done() to compare against */
  base?: (s: GameState) => number;
  /** the step completes itself when this is true; steps without it have a Next button */
  done?: (s: GameState, base: number) => boolean;
}

const tabIs = (t: Tab) => () => store.tab === t;
/** changes when an action is taken or a month goes by, in a life of any length */
const spent = (s: GameState) => s.stats.monthsPlayed * 10 + s.player.actionsLeft;
const boy = (s: GameState) => age(s, player(s)) < 16;
/** The rows the tour would have him take first, best first: the ring goes round the first that is on the page, and the words name that one. */
const FIRST = ['child_play', 'tirocinium', 'study_rhetoric'].map((id) => `.main .act-row.open[data-id="${id}"]`).concat('.main .act-row.open');
const firstChoice = (s: GameState): string => {
  const id = visible(FIRST)?.dataset.id, a = ACTIONS.find((x) => x.id === id);
  if (!a) return 'A good first choice is highlighted.';
  return `A good first choice is highlighted: ${actionName(s, a)}.${id === 'child_play' ? ' The friends you make now stand by you in the Senate.' : ''}`;
};
const narrow = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 760px)').matches;

/** Those his first morning was about (engine/togaDay.ts): the tour speaks of them, and not of "goals". */
const enemy = (s: GameState): string | undefined => { const f = s.families[s.sflags.inheritedFoe ?? '']; return f && !f.isPlayer && f.relation < 0 ? gentes(f.nomen) : undefined; };
const clientsWord = (s: GameState): string => (s.player.clients > 1 ? `the ${s.player.clients} clients in your hall` : 'those who depend on you');

export const STEPS: Step[] = [
  {
    title: 'Welcome to Rome',
    text: (s) => `You are ${player(s).praenomen} ${player(s).nomen}, ${boy(s) ? 'a boy' : player(s).currentOffice ? `${OFFICES[player(s).currentOffice!].name.toLowerCase()} this year,` : age(s, player(s)) >= 25 ? 'a man of thirty' : 'a young Roman'} of a ${s.families[s.playerFamilyId].patrician ? 'patrician' : 'plebeian'} house. ${boy(s) ? 'For now you are a boy: the friends, skills and habits you make before you take the toga of manhood shape the man. Later you' : `${s.player.clients > 1 ? `There are ${s.player.clients} people in the hall who eat because of you${enemy(s) ? `, and across the city there are the ${enemy(s)}, who would like to see that end` : ''}. You will want to` : 'You will want to'}`} climb the ladder of offices, the cursus honorum, and leave your house greater than you found it. ${beganInOffice(s) ? 'Your first fight is on this page: a count of votes, and three errands a month to win it. ' : ''}This short tour shows you how a month works. It takes about two minutes.`,
  },
  {
    title: 'Your standing',
    target: '.topbar .res',
    text: () => `Along the top: your money, Dignitas (your prestige among the elite), Influence (favours you can spend), Popularity (the plebs’ goodwill), Health and Stress. ${touch() ? 'Tap' : 'Hover over'} any of them for an explanation. Money matters most early on: elections, games and a career all cost denarii.`,
  },
  {
    title: 'What next?',
    target: '.ov-next',
    text: () => 'These lines always suggest your next sensible step, based on your age, rank and the calendar. When in doubt, follow them.',
  },
  {
    title: 'Open the Actions tab',
    target: 'nav [data-tab="actions"]',
    text: () => 'Each month you have three actions: the dots beside End Month. Open the Actions tab to spend them.',
    done: tabIs('actions'),
  },
  {
    title: 'Take an action',
    target: FIRST,
    base: spent,
    text: (s) => `${touch() ? 'Tap' : 'Click'} a row to see what it does, what it costs and its odds, then press its button. What matters now stands first, with the reason. ${firstChoice(s)}`,
    done: (s, base) => spent(s) !== base,
  },
  {
    title: 'Decisions',
    target: 'nav [data-tab="decisions"]',
    text: (s) => `The Decisions tab holds bigger, one-off choices: ${motherNow(s) && !boy(s) && !s.people[s.playerId].spouseId ? 'the marriage your mother is already thinking about' : 'a marriage'}, a philosophy, a vow, crossing the Rubicon. Each lists its requirements and its odds.${boy(s) ? ' Most open once you come of age.' : ''} ${tabIs('decisions')() ? 'This is the page: choose a line to see what it asks of you. Go on when you have looked round.' : 'Open it and have a look.'}`,
  },
  {
    title: 'Your career',
    target: 'nav [data-tab="career"]',
    text: (s) => `The Career tab shows the ladder of offices with each one’s minimum age, and lets you stand for election.${boy(s) ? ' You are years too young yet, but it shows the road ahead.' : ` ${enemy(s) ? `The ${enemy(s)} will vote against you, and bring their friends; ${clientsWord(s)} will vote for you.` : `Here ${clientsWord(s)} count for you.`} Elections come once a year, and a projected win chance is shown before you declare.`} ${tabIs('career')() ? 'Go on when you have looked round.' : 'Open it.'}`,
  },
  {
    title: 'End the month',
    target: '.end-btn',
    base: (s) => s.stats.monthsPlayed,
    text: () => 'When you are done, press End Month. Income and upkeep are settled, the Senate votes, and the world moves on. An action you leave unused goes to your standing focus, if you set one, and is otherwise lost.',
    done: (s, base) => s.stats.monthsPlayed > base,
  },
  {
    title: 'Events and the Chronicle',
    target: 'nav [data-tab="chronicle"]',
    text: () => `Events arrive as cards that need an answer. Every risky option shows its chance of success, so read the hints. What happened is kept in the Chronicle${narrow() ? '' : ' and, for the latest months, in the column at the side'}; each year's turning points go into the Annals of the house for good.`,
  },
  {
    title: 'Ready',
    target: '.brand',
    text: () => 'That is all you need. The menu at the top left (Escape opens it too) holds the guide, this tour, your saved games, the settings and the cheats. Live long, marry well, and may your house be remembered. Good luck.',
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

function go(s: GameState, step: number, held = false): void {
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
    const el = visible(step.target);
    if (!el) return;
    el.classList.add('tut-focus');
    // bring it into view once per step: a row below the fold, a tab off the end of the phone's bottom bar
    if (t && scrolledFor !== t.step) { scrolledFor = t.step; el.scrollIntoView({ block: el.closest('.main') ? 'center' : 'nearest', inline: 'center', behavior: 'smooth' }); }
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
        <b>{step.title}</b>
        <span class="small muted">{t.step + 1} / {STEPS.length}</span>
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
