// The face editor: one large portrait, and beside it a line of words for each thing that can be changed, with an arrow at
// either side. Used for the new life (ui/title.tsx) and at any time during the game. Hair, beard and dress can be given
// back to fashion on their own line, everything at once by "Leave to fate"; it then changes with age, rank and the year.
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { GameState, Look, Person } from '../engine/types';
import { addYears } from '../engine/util';
import { Face, Modal } from './common';
import { castReady } from './castArt';
import { moveFocus } from './keys';
import { BARE, HAIRS, lookLines, setLook, sixLooks, yearsOld } from './looks';
import { store } from './store';

/** the thing to turn, its words and its arrows: left and right change it, up and down go to the next */
function Line({ name, words, at, onPick, first }: { name: string; words: string[]; at: number; onPick: (i: number) => void; first?: boolean }) {
  const step = (by: number) => (e: Event) => { onPick((at + by + words.length) % words.length); (e.currentTarget as HTMLElement).closest('.look-line')?.querySelector<HTMLElement>('.look-words')?.focus({ preventScroll: true }); };
  return (
    <div class="look-line">
      <span class="look-name">{name}</span>
      <button type="button" tabIndex={-1} aria-label={`${name}: the one before`} onClick={step(-1)}>‹</button>
      <span class="look-words" role="slider" tabIndex={0} data-first={first || undefined} aria-label={name} aria-valuemin={1} aria-valuemax={words.length} aria-valuenow={at + 1} aria-valuetext={words[at]} onClick={step(1)}>{words[at]}</span>
      <button type="button" tabIndex={-1} aria-label={`${name}: the next`} onClick={step(1)}>›</button>
    </div>
  );
}

/** the ages at which the man of a new life can be looked at */
export interface SeenAt { ages: number[]; at: number; words: (a: number) => string; pick: (a: number) => void }
/** `head` stands above the lines, `name` under the portrait; `seen` belongs to the new life, where age is still open. */
export function LookEditor({ s, p, change, head, name, seen }: { s: GameState; p: Person; change: (x: Partial<Look>) => void; head?: ComponentChildren; name?: string; seen?: SeenAt }) {
  const [turn, setTurn] = useState(0);
  const female = p.gender === 'f', now = yearsOld(s, p), lines = lookLines(s, p), l = p.look ?? {};
  // six strangers of the new life are met at different ages; in the game everyone is as old as he is
  const ages = seen ? [0, 2, 1, 0, 3, 1].map((i) => seen.ages[(i + turn) % seen.ages.length]) : Array<number>(6).fill(now);
  const six = sixLooks(p.id, turn, female, ages, !seen);
  const worn = (x: Look) => (Object.keys(BARE) as (keyof Look)[]).every((k) => x[k] === l[k]);
  const keys = (e: KeyboardEvent) => {
    const on = e.target as HTMLElement, side = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (e.ctrlKey || e.metaKey || e.altKey || on.matches('input, select')) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); moveFocus(e.key === 'ArrowUp' ? 'up' : 'down'); return; }
    const line = on.closest('.look-line');
    if (line && (side || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); line.querySelectorAll('button')[side < 0 ? 0 : 1].click(); }
    const row = side ? [...(on.closest('.look-six')?.querySelectorAll('button') ?? [])] : [];
    if (row.length) { e.preventDefault(); row[(row.indexOf(on as HTMLButtonElement) + side + row.length) % row.length].focus(); }
  };
  const look = (x: Look) => { const hair = Object.values(HAIRS).flat().find((h) => h[0] === x.hair)?.[1], skin = lookLines(s, { ...p, look: x }).find((q) => q.id === 'skin'); return `${hair}, ${skin?.options[skin.at].words} skin`; };
  return (
    <div class="look-editor" onKeyDown={keys}>
      <div class="look-side">
        <div class="look-face"><Face s={s} p={p} w={320} /></div>
        <div class="look-under">
          {name && <b>{name}</b>}
          <button type="button" class="linkish" disabled={!Object.values(p.look ?? {}).some((x) => x !== undefined)} onClick={() => change({ ...BARE, dress: undefined })}>Leave it to fate</button>
        </div>
      </div>
      <div class="look-main">
        {head}
        <div class="look-lines">
          {lines.map((x, i) => <Line key={x.id} name={x.name} words={x.options.map((o) => o.words)} at={x.at} first={!i} onPick={(to) => change(x.options[to].look)} />)}
          {seen && <Line name="Seen at" words={seen.ages.map(seen.words)} at={Math.max(0, seen.ages.indexOf(seen.at))} onPick={(i) => seen.pick(seen.ages[i])} />}
        </div>
        {now >= 14 && <p class="small muted">What is left to fashion changes with age, rank and the year.{!female && !lines.some((x) => x.id === 'cloth') ? ' The purple border comes with the curule chair, the wreath with a triumph.' : ''}</p>}
        <div class="look-six" role="group" aria-label="Six to begin from">
          {six.map((x, i) => {
            const sat = { ...p, look: { ...x, ...(l.dress ? { dress: l.dress } : {}) }, birthYear: addYears(p.birthYear, now - ages[i]) };
            return <button type="button" key={`${turn}.${i}`} class={worn(x) ? 'sel' : ''} aria-pressed={worn(x)} aria-label={`${look(x)}${seen ? `, seen at ${ages[i]}` : ''}`} onClick={() => { change({ ...BARE, ...x }); seen?.pick(ages[i]); }}>
              <Face s={s} p={sat} w={84} />{seen && <span>at {ages[i]}</span>}
            </button>;
          })}
          <button type="button" class="linkish" onClick={() => setTurn(turn + 1)}>Six others</button>
        </div>
      </div>
    </div>
  );
}

/** the button on a person's card, for you and those of your house */
export function ChangeLook({ s, p }: { s: GameState; p: Person }) {
  const [open, setOpen] = useState(false);
  if (!castReady || !p.alive || !(p.familyId === s.playerFamilyId || p.id === s.people[s.playerId].spouseId)) return null;
  return <>
    <button class="btn small" onClick={() => setOpen(true)}>Change appearance</button>
    {open && <Modal wide onClose={() => setOpen(false)}>
      <h2 style={{ marginTop: 0 }}>{p.id === s.playerId ? 'Your appearance' : `How ${p.praenomen || p.nomen} looks`}</h2>
      <LookEditor s={s} p={p} change={(x) => { setLook(p, x); store.commit(); }} />
      <div class="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}><button class="btn primary" onClick={() => setOpen(false)}>Done</button></div>
    </Modal>}
  </>;
}
