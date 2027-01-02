// His place on a general's staff (R908), and the general at home (R907), on his own page: each thing in one press, with its odds and what
// it gives, and what came of it read where it was asked. The rules are engine/officium.ts and engine/dux.ts.
import { useEffect, useState } from 'preact/hooks';
import { ROLE, STEP_AT, STEP_PAY } from '../data/officium';
import { actionBlocked, ACTIONS, performAction } from '../engine/actions';
import { absMonth } from '../engine/courts';
import { askWays, duxAway, duxSays, duxSync, visitWays } from '../engine/dux';
import { knotNow, knotWays, officiumSync, placeName, placeOf, roleWays, workWays } from '../engine/officium';
import { doneIn, duxOf, oldGeneral, staffOf, stepIn } from '../engine/officiumState';
import type { Way } from '../engine/papilio';
import { nPoints } from '../engine/puncta';
import type { GameState } from '../engine/types';
import { shortName } from '../engine/util';
import { Face, facesShown } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

const cap = (t: string): string => t.replace(/^./, (c) => c.toUpperCase());
/** A list of things that one action does, each in one press; what came of the last is given to `say`. */
function useDo(s: GameState, say: (t: [string, string]) => void) {
  const shut = (l: Way[], days: number): Way[] => { const no = s.pending.length ? 'Something is waiting for you' : s.player.actionsLeft < days ? `It takes ${nPoints(days)}` : undefined; return l.map((w) => ({ ...w, why: w.why ?? no })); };
  return { shut, go: (act: string) => (w: Way) => { const t = performAction(s, act, w.id); play('choose'); say([act, t]); store.commit(); } };
}
const Said = ({ said, of }: { said: [string, string]; of: string }) => { if (said[0] !== of || !said[1]) return null; const r = readResult(said[1]); return <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>; };

/** What he is on the staff, what there is to do this month, and the general's trouble. */
export function Place({ s }: { s: GameState }) {
  const [said, setSaid] = useState<[string, string]>(['', '']), [open, setOpen] = useState(false), on = !!staffOf(s), o = placeOf(s), make = on && (!o || o.at !== absMonth(s)), { shut, go } = useDo(s, setSaid);
  useEffect(() => { if (make) { officiumSync(s); store.commit(); } }, [make]);
  if (!on || !o) return null;
  const r = ROLE[o.role], lv = stepIn(s, r.id), n = doneIn(s, r.id), g = staffOf(s)!.g, knot = knotNow(s), change = actionBlocked(s, ACTIONS.find((a) => a.id === 'tent_role')!);
  return <section class="ow" aria-label="Your place on the staff"><h3>Your place on the staff</h3>
    <p><b>{placeName(r, !!o.officer)}</b>: {r.steps[lv]}{STEP_PAY[lv] ? `, for ${STEP_PAY[lv]} denarii a month` : ''}. {r.what} {lv < 2 ? <>{n} of {STEP_AT[lv + 1]} done well; then {r.steps[lv + 1]}{lv === 1 ? `, and it leaves you something for good: ${r.leaves}` : ''}. </> : null}<button class="linkish" aria-disabled={!!change} data-tip={change ?? 'It costs nothing.'} onClick={() => { if (!change) setOpen(!open); }}>{open ? 'Stay where you are' : 'Take another place'}</button></p>
    {open && !change && <div class="ow-two"><Ways list={roleWays(s)} run={(w) => { setOpen(false); go('tent_role')(w); }} /></div>}
    <Said said={said} of="tent_role" />
    <div class="ow-two"><div><h4>Your work this month</h4><Said said={said} of="tent_work" /><Ways list={shut(workWays(s), 0.5)} run={go('tent_work')} /></div>
      {knot && <div><h4>What is the matter with {g ? shortName(g) : 'the general'}</h4><p>{knot.text}{o.knot?.ok !== undefined ? <i> {o.knot.ok ? 'You have helped him out of it.' : 'It is over now, and no thanks to you.'}</i> : null}</p><Said said={said} of="tent_knot" />{o.knot?.ok === undefined && <Ways list={shut(knotWays(s), 1)} run={go('tent_knot')} />}</div>}</div>
  </section>;
}

/** The general whom he served under, when they are both at home. */
export function OldGeneral({ s }: { s: GameState }) {
  const [said, setSaid] = useState<[string, string]>(['', '']), stale = !staffOf(s) && (!!s.player.officium || (!s.dux && !s.flags.tab_was)), { shut, go } = useDo(s, setSaid);
  useEffect(() => { if (stale) { duxSync(s); store.commit(); } }, [stale]);
  const d = duxOf(s), g = oldGeneral(s);
  if (!d || !g || staffOf(s) || s.player.soldier || !s.player.inRome) return null;
  // what he can ask for now, and the next thing that he cannot
  const away = duxAway(s), been = d.went === absMonth(s), all = askWays(s), asks = [...all.filter((w) => !w.why), ...all.filter((w) => w.why).slice(0, 1)];
  return <section class="ow" aria-label="The general whom you served under"><h3>{shortName(g)}, whom you served under</h3>
    <div class="ow-man">{facesShown() && <button class="vn-face" aria-label={shortName(g)} onClick={() => store.showPerson(g.id)}><Face p={g} s={s} w={78} close /></button>}
      <div><span class="al-near" role="img" aria-label={`${d.b} of 100`}><i style={{ width: `${d.b}%` }} /></span><p>{duxSays(s)} You and he are at <b>{d.b}</b> of 100. {away ? <b>{cap(away)}.</b> : 'The more you are to him, the more you may ask, and asking takes nothing from it.'}</p></div></div>
    {!away && <div class="ow-two"><div><h4>Go to him</h4><Said said={said} of="dux_visit" />{been ? <p>You have been with him this month.</p> : <Ways list={shut(visitWays(s), 0.5)} run={go('dux_visit')} />}</div><div><h4>Ask him</h4><Said said={said} of="dux_ask" /><Ways list={shut(asks, 0.5)} run={go('dux_ask')} /></div></div>}
  </section>;
}
