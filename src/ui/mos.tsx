// "Always do this" (R895): the switch on every action of the month, and the short list of what is switched on. The rules are
// engine/mos.ts. An action that asks for a choice asks it once, when it is switched on, and keeps it.
import { ACTIONS, actionName } from '../engine/actions';
import { isAlways, mayAlways, mosDid, mosList, mosName, mosWhy, setAlways, TURNS } from '../engine/mos';
import type { GameState } from '../engine/types';
import { Picker } from './common';
import { play } from './sound';
import { store } from './store';
import './mos.css';

const set = (s: GameState, id: string, arg?: string, on?: boolean): void => { setAlways(s, id, arg, on); play('click'); store.commit(); };
/** The switch. `arg` is the choice, where it is known (the work of a day, the answer to what was just done). */
export function Always({ s, id, arg, plain }: { s: GameState; id: string; arg?: string; plain?: boolean }) {
  const a = ACTIONS.find((x) => x.id === id); if (!a || !mayAlways(id)) return null;
  const mine = mosList(s).filter((m) => m.id === id), on = arg !== undefined ? isAlways(s, id, arg) : mine.length > 0;
  const press = (e: MouseEvent) => {
    e.stopPropagation();
    if (on) { if (arg !== undefined) set(s, id, arg, false); else { mine.forEach((m) => setAlways(s, id, m.arg, false)); play('click'); store.commit(); } }
    else if (a.arg && arg === undefined) { store.always = id; store.emit(); } else set(s, id, arg, true);
  };
  return <button class={`mos ${on ? 'on' : ''} ${plain ? 'mos-plain' : ''}`} aria-pressed={on} onClick={press} aria-label={`Always do this: ${actionName(s, a)}`}
    data-tip={on ? 'You always do this. Press to stop.' : 'Do this every month by itself, whenever it is open and you have the points and the money. It begins next month.'}>
    <i aria-hidden="true" />{plain ? (on ? 'You always do this' : 'Always do this') : 'always'}</button>;
}
/** What he always does, and why one of them does not go on now. */
export function AlwaysList({ s }: { s: GameState }) {
  const list = mosList(s); if (!list.length || s.gameOver) return null;
  const did = mosDid(s);
  return (
    <section class="mos-list" aria-label="What you always do">
      <h4>You always do these</h4>
      <ul>{list.map((m) => { const name = mosName(s, m), done = did.includes(name), why = done ? undefined : mosWhy(s, m); return (
        <li key={`${m.id}:${m.arg ?? ''}`}><b>{name}</b><span class={done ? 'good' : 'muted'}>{done ? 'done this month' : why ? why.replace(/\.$/, '') : 'next month'}</span>
          <button class="linkish" aria-label={`Stop: ${name}`} onClick={() => set(s, m.id, m.arg, false)}>Stop</button></li>); })}</ul>
    </section>
  );
}
/** The choice that is kept, asked once. */
export function AlwaysPicker({ s }: { s: GameState }) {
  const a = ACTIONS.find((x) => x.id === store.always); if (!a?.arg) return null;
  const close = () => { store.always = undefined; store.emit(); }, spec = a.arg;
  return <Picker s={s} onClose={close} onPick={(v) => { store.always = undefined; set(s, a.id, v, true); }}
    spec={{ ...spec, label: `Always: ${actionName(s, a)}`, lead: undefined, options: (g) => { const all = spec.options(g); return [...(all.length > 1 ? [{ value: TURNS, label: 'Whatever is open', detail: 'Each of them in turn' }] : []), ...all.map((o) => ({ ...o, disabled: undefined }))]; } }} />;
}
