// The words of the fort (engine/castellumWords.ts) laid over the scenes and the standing actions of the camp (R586).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { wordsNow } from './castellumWords';

const say = (s: GameState, id: string, t: string): string => wordsNow(s, id)?.(t) ?? t;

/** The standing actions of the camp, in the same words. */
function layActions(): void {
  for (const a of ACTIONS.filter((x) => x.category === 'camp')) {
    const { descNow, desc, run } = a;
    a.descNow = (s) => say(s, a.id, descNow?.(s) ?? desc);
    a.run = (s, arg) => { const dress = wordsNow(s, a.id), out = run(s, arg); return dress ? dress(out) : out; };
  }
}

const keep = <F extends (...a: never[]) => unknown>(f: F, from: unknown): F => { const src = String(from); f.toString = () => src; return f; };
/** Laid over the scenes when they are all registered (engine/game.ts). What an answer says is dressed in events.ts resolveEvent. */
export function layCastellum(): void {
  layActions();
  for (const [id, ev] of Object.entries(EVENTS) as [string, EventDef][]) {
    const { title, text } = ev;
    ev.title = keep((s, c) => say(s, id, title(s, c)), title);
    ev.text = keep((s, c) => say(s, id, text(s, c)), text);
    for (const o of ev.options) {
      const { label, labelFn, hint, details } = o;
      if (labelFn || /tent|legion/i.test(label)) o.labelFn = keep((s, c) => say(s, id, labelFn ? labelFn(s, c) : label), labelFn ?? label);
      if (typeof hint === 'function') o.hint = keep((s, c) => say(s, id, hint(s, c)), hint);
      if (typeof details === 'function') o.details = keep((s, c) => say(s, id, details(s, c)), details);
    }
  }
}
