// How fast war teaches, as it is chosen: in the rules of a new life (title.tsx), and in Conquest beside the strength of the enemy (R885).
import { GROWTHS, GROWTH_SAY, growthTip, type Growth } from '../engine/usus';
import { GROWTH_NAME } from './rulesText';

export function Pace({ by, pick }: { by: Growth; pick: (x: Growth) => void }) {
  return <div class="rule-dial"><div class="rule-name">{GROWTH_NAME}</div><div>
    <div class="seg" role="group" aria-label={GROWTH_NAME}>{GROWTHS.map((x) => <button class={`btn small ${by === x ? 'primary' : ''}`} key={x} aria-pressed={by === x} data-tip={growthTip(x)} onClick={() => pick(x)}>{GROWTH_SAY[x]}</button>)}</div>
    <div class="small muted rule-desc">{growthTip(by)}</div>
  </div></div>;
}
/** The same on one line, before a war of Conquest. */
export function WarPace({ by, pick }: { by: Growth; pick: (x: Growth) => void }) {
  return <p class="cq-pace" role="group" aria-label={GROWTH_NAME} title={growthTip(by)}><span>{GROWTH_NAME}</span>{GROWTHS.map((x) => <button key={x} class={by === x ? 'on' : ''} aria-pressed={by === x} onClick={() => pick(x)}>{GROWTH_SAY[x]}</button>)}<small>{by ? 'skill, odds and signs improve as you fight' : 'battles teach you nothing'}</small></p>;
}
