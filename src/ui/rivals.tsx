import type { GameState } from '../engine/types';
import { PLANS, counterChance, headOf, rivals } from '../engine/rivals';
import { planDone, planVerb } from '../engine/rivalState';
import { Who } from './character';
import { Bar } from './common';
import { gentes } from '../engine/util';
import { TEMPER_NAME, temperOf } from '../engine/rivalDeals';

/** The houses set against you, what they plan, and what they remember. */
export function RivalHouses({ s }: { s: GameState }) {
  const list = rivals(s);
  return (
    <div class="card rivals">
      <h3>Rival Houses <span class="latin small">inimici</span></h3>
      {list.length === 0 ? <p class="small muted">No house has set itself against you. Win elections, prosecute senators and vote down their laws, and that will change.</p> : (
        <>
          <p class="small muted">Each rival house works toward a plan you can see coming. Spoil it (Actions → Social, 10 influence), or make peace.</p>
          {list.map((r) => {
            const f = s.families[r.famId];
            const head = headOf(s, f)!;
            return (
              <div class="rival" key={r.famId}>
                <div class="spread"><b>The {gentes(f.nomen)}</b><span class="small muted">led by <Who s={s} p={head} /> · relation {f.relation}</span></div>
                <div class="meter" data-tip={`${planDone(s, r.plan)} when it reaches 100%. Your odds of spoiling it: ${Math.round(counterChance(s, r) * 100)}%.`}>
                  <span>{PLANS[r.plan].name}</span><Bar value={r.progress} color="var(--red-2)" /><b>{Math.round(r.progress)}%</b>
                </div>
                <div class="small">He is {planVerb(s, r.plan)}.{head ? <span class="muted"> {TEMPER_NAME[temperOf(head)]}.</span> : null}</div>
                {r.memory.length > 0 && <div class="small muted">They remember: {r.memory.slice(-3).join('; ')}.</div>}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
