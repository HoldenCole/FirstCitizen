// The evening of a battle in Conquest (R736): the day is over, and one choice is left that the war will feel. The numbers on the
// buttons are the numbers that the map gets (engine/conquest/after.ts). It shows in the window of the end (conquestFight.tsx).
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { aftermath, bandsLeft, choicesAfter, outcome, type After, type Outcome } from '../engine/conquest/after';
import { sweep, type Result } from '../engine/conquest/rules';
import type { Conquest } from '../engine/conquest/state';
import { pct, Verb } from './conquestKit';
import { play } from './sound';

const NAME: Record<After, string> = { chase: 'Ride them down', hold: 'Hold your men', camp: 'Take his camp', cover: 'Your horse cover them', baggage: 'Leave him the baggage', walk: 'Get away as you can', watch: 'Leave men on the walls', rest: 'Rest the army here' };
const cost = (x: After, o: Outcome): string => {
  switch (x) {
    case 'chase': return `his −${-o.his} in a hundred${o.horse ? `, your horse −${-o.horse}` : ''}; ${pct(o.risk ?? 0)} that they turn on you`;
    case 'hold': return `+${o.mine} in a hundred find their way back`;
    case 'camp': return `+${o.silver} silver, and he has 2 less`;
    case 'cover': return `your horse −${-o.horse} in a hundred, nobody else`;
    case 'baggage': return `−${-o.silver} silver, −${-o.mine} in a hundred`;
    case 'walk': return `−${-o.mine} in a hundred on the road`;
    case 'watch': return `+${o.garr} on the walls, the army −${-o.mine} in a hundred`;
    default: return `+${o.mine} in a hundred are fit again`;
  }
};
const told = (x: After, o: Outcome & { bad?: true }): string => {
  switch (x) {
    case 'chase': return o.bad ? `They turned at the first stream. ${o.horse ? `Of your riders ${-o.horse} in a hundred stay there.` : 'Yours came back out of breath.'}` : `Your ${o.horse ? 'riders' : 'men'} were on them till dark. ${-o.his} in a hundred of his are gone.`;
    case 'hold': return `Stragglers come in all night: ${o.mine} in every hundred.`;
    case 'camp': return `His chest was under his bed. ${o.silver} silver.`;
    case 'cover': return `Your horse held the road. ${-o.horse} riders in a hundred did not follow.`;
    case 'baggage': return 'They stopped to open the chests. Most of yours got away.';
    case 'walk': return `${-o.mine} in every hundred did not keep up.`;
    case 'watch': return `${o.garr} bands hold the walls. The army is that much smaller.`;
    default: return `The wounded are under a roof. ${o.mine} in every hundred stand up again.`;
  }
};
/** thin bands join each other, and that is said before it is chosen (R787) */
const fewer = (c: Conquest, r: Result, x: After): string => { const [n, of] = bandsLeft(c, r, x); return n < of ? `; ${n ? `${of} bands become ${n}` : 'nobody is left'}` : ''; };
/** What is left to do tonight; then `next`, which is the way back to the map. */
export function Evening({ c, r, commit, next, done }: { c: Conquest; r: Result; commit: () => void; next: ComponentChildren; /** what was chosen, for the picture */ done?: (x: After, bad: boolean) => void }) {
  const [said, setSaid] = useState<string>(), list = said ? [] : choicesAfter(c, r);
  if (!list.length) return <>{said && <p class="cq-night" role="status">{said}</p>}{next}</>;
  return <div class="cq-verbs cq-evening" role="group" aria-label="This evening">{list.map((x) => <Verb key={x} name={x === 'chase' && !outcome(c, r, x).horse ? 'Run after them' : NAME[x]} say={`${cost(x, outcome(c, r, x))}${fewer(c, r, x)}`} onClick={() => { const o = aftermath(c, r, x); sweep(c); setSaid(told(x, o)); done?.(x, !!o.bad); play(o.bad ? 'bad' : 'click'); commit(); }} />)}</div>;
}
