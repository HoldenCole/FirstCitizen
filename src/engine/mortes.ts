// The last day of a man who dies at once (R710), told to him in three steps: the matter that he does not finish, the place and
// the hour, and the end. What he chooses is still his to give, and it is his heir who has it. The facts were taken by
// engine/mortesState.ts, the words are data/mortes.ts. A death that has had its scene already (a martyr, a man's own hand)
// and a scene saved before this keep the short one of engine/valetudo.ts.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { DEATHS, FALLS, UNDONE, bookLine, type Death, type Fall, type Last, type Manner, type RestKey } from '../data/mortes';
import type { Beat, Ctx } from './scenae';
import { chain } from './vitae';
import { age, diesHow } from './util';

const dayOf = (c: Ctx): Death | Fall | undefined => DEATHS.find((d) => d.id === c.ev) ?? FALLS[String(c.ev) as Manner]?.[Number(c.vi ?? 0)];
function lastOf(s: GameState, c: Ctx): Last {
  const heir = s.people[String(c.heirId)], w = (k: string) => String(c[k] ?? '');
  return {
    name: w('short'), age: Number(c.age), year: s.year, heir: w('eHeir'), heirRel: w('heirRel'), writer: w('heirName'), child: !!heir && age(s, heir) < 14,
    wife: w('eWife'), friend: w('eFriend'), foe: c.rest === 'letter' ? w('restName') : w('eFoe'), slave: w('eSlave'), steward: w('eSt'), book: Number(c.book ?? 0),
    line: `${w('deceased')} ${c.where ? `died ${c.where}, ${c.cause}` : diesHow(w('cause'), true)}, aged ${c.age}.`,
  };
}
/** The first page ends with the one line that the house has of the day: he does not know it, and the reader does. */
function beat(s: GameState, c: Ctx): Beat | undefined {
  const t = lastOf(s, c), n = Number(c.n ?? 0), d = dayOf(c);
  const b = n === 0 ? UNDONE[String(c.rest) as RestKey]?.(t) : n === 1 ? d?.open(t) : d?.end(t);
  if (!b) return undefined;
  const first = n === 0 || (n === 1 && !c.rest);
  return { text: first ? `${b.text}\n\n${bookLine(t)}` : b.text, opts: b.opts.map((x) => ({ ...x, also: x.also ?? 'for your heir' })) };
}
/** How he is brought home, told to him no longer. */
const HOME: Record<string, string[]> = {
  near: ['Somebody shuts his eyes, and calls him by his name three times, as is done. The third time it is hardly a voice at all.', 'They carry him in, and lay him in the hall with his feet to the door. People keep putting the cover straight.', 'It is all over the quarter before the lamps are lit. The baker sends back the money for the bread.'],
  far: ['It is a month before they have it at home. For a month they go on putting his letters on the desk.', 'His name is read out in the evening, and somebody says "Here", from habit, and then sits down.', 'They send home what there is to send. The men of the house go out along the road to meet it.'],
};
const old = EVENTS.mors_subita;
const eve = chain({ id: 'mors_subita', image: '⚱', title: (_s, c) => (Number(c.n ?? 0) === 0 || (Number(c.n) === 1 && !c.rest) ? `How ${c.short} Died` : Number(c.n) === 1 ? 'The Last Day' : 'The End of the Day') }, {
  beat, most: 3,
  more: (_s, c) => (Number(c.n ?? 0) < 2 ? Number(c.n ?? 0) + 1 : undefined),
  picked: (s, c, x) => { if (Number(c.n ?? 0) === 0 && c.rest) s.sflags.heresRest = [c.rest, x.k ?? '', c.restPid ?? '', c.restName ?? ''].join('|'); },
});
/** A ctx from before this, or a death with no day of its own, is told in the few lines it always had. */
const told = (c: Ctx): boolean => !!c.ev && !!dayOf(c);
Object.assign(EVENTS, {
  mors_subita: {
    ...old, goesOn: true, title: (s: GameState, c: Ctx) => (told(c) ? eve.title(s, c) : old.title(s, c)), text: (s: GameState, c: Ctx) => (told(c) ? eve.text(s, c) : old.text(s, c)),
    stage: (_s: GameState, c: Ctx) => (told(c) ? undefined : { kind: 'death' as const, step: 1, of: 1 }),
    options: eve.options.map((o, i) => ({
      ...o, label: i ? o.label : old.options[0].label,
      labelFn: (s: GameState, c: Ctx) => (told(c) ? o.labelFn!(s, c) : i ? '' : old.options[0].label),
      hint: (s: GameState, c: Ctx) => (told(c) ? o.hint!(s, c) : ''), details: (s: GameState, c: Ctx) => (told(c) ? o.details!(s, c) : ''),
      hidden: (s: GameState, c: Ctx) => (told(c) ? o.hidden!(s, c) : i > 0),
      blocked: (s: GameState, c: Ctx) => (told(c) ? o.blocked!(s, c) : i ? 'There is no such choice now.' : null),
      effect: (s: GameState, c: Ctx) => {
        if (!told(c)) return old.options[0].effect(s, c);
        const out = o.effect(s, c);
        return Number(c.n ?? 0) === 2 ? `${out}\n\n${HOME[c.eBack === 'far' ? 'far' : 'near'][Number(c.book ?? 0) % 3]}` : out;
      },
    })),
  } satisfies EventDef,
});
