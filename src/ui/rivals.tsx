import type { GameState } from '../engine/types';
import { PLANS, counterChance, headOf, rivals } from '../engine/rivals';
import { planDone, planVerb } from '../engine/rivalState';
import { Who } from './character';
import { held, holdName } from '../engine/indicia';
import { doneNow, plotName, plotNow } from '../engine/machinae';
import { isWard } from '../engine/childState';
import { store } from './store';
import { PageLink } from './pageLink';
import { Bar } from './common';
import { signed, gentes, isPrinceps } from '../engine/util';
import { nemesis, nemesisHead } from '../engine/houses';
import { TEMPER_NAME, temperOf } from '../engine/rivalDeals';

/** The houses set against you, what they plan, and what they remember. */
/** Your own plot, with a bar as theirs have, and what you hold against whom (engine/machinae.ts, indicia.ts, R729). */
function YourOwn({ s }: { s: GameState }) {
  const m = plotNow(s), l = held(s), old = s.sflags.dirtOn ? s.families[s.sflags.dirtOn] : undefined;
  return (
    <>
      <h4>Your own plot</h4>
      {m && !m.end ? <div class="rival">
        <div class="spread"><b>{plotName(s, m)}</b><button class="btn small" onClick={() => { store.plot = true; store.emit(); }}>{doneNow(s, m) ? 'See how it stands' : 'This month\'s deed'}</button></div>
        <div class="meter" data-tip={`Your grip on him is the odds of striking now. He knows ${m.eye} of 100.`}><span>Grip</span><Bar value={m.grip} color="var(--gold)" /><b>{m.grip}%</b></div>
        <div class="meter"><span>He knows</span><Bar value={m.eye} color="var(--red-2)" /><b>{m.eye}%</b></div>
      </div> : <p class="small muted">None. Press any man, and work on him: ruin him, win his clients, break his alliance, or make him your friend.</p>}
      {(l.length > 0 || old) && <><h4>What you hold</h4><ul class="held-list">{l.map((h) => <li key={h.who}><Who s={s} p={s.people[h.who]} /><span>{holdName(s, s.people[h.who])}</span><span class="muted">{['a word', 'a witness', 'proof'][h.w - 1]}</span></li>)}{old && <li><b>The {gentes(old.nomen)}</b><span>a ledger of the bribes they took</span><span class="muted">proof</span></li>}</ul></>}
    </>
  );
}
export function RivalHouses({ s }: { s: GameState }) {
  const list = rivals(s);
  // a feud is sworn apart from the rivals' plans (engine/houses.ts), and the Overview speaks of it: say it here too
  const foe = nemesis(s);
  const foeHead = nemesisHead(s);
  const feud = foe && !list.some((r) => r.famId === foe.id);
  return (
    <div class="card rivals">
      <h3>Rival Houses <span class="latin small">inimici</span></h3>
      {feud && (
        <div class="rival">
          <div class="spread"><b>The {gentes(foe.nomen)}</b><span class="small muted">{foeHead ? <>led by <Who s={s} p={foeHead} /> · </> : null}relation {signed(Math.round(foe.relation))}</span></div>
          <div class="small"><span class="bad">In a blood feud with your house.</span> They work against you at elections and in the Senate.</div>
        </div>
      )}
      {list.length === 0 ? (feud ? <p class="small muted">No other house has set itself against you.</p> : <p class="small muted">No house has set itself against you. Win elections, prosecute senators and vote down their laws, and that will change.</p>) : (
        <>
          <p class="small muted">Each rival house works toward a plan you can see coming. <PageLink t="Spoil it (Actions: Society; 10 influence), or make peace." /></p>
          {list.map((r) => {
            const f = s.families[r.famId];
            const head = headOf(s, f)!;
            return (
              <div class="rival" key={r.famId}>
                <div class="spread"><b>The {gentes(f.nomen)}</b><span class="small muted">led by <Who s={s} p={head} /> · relation {signed(Math.round(f.relation))}</span></div>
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
      {!isPrinceps(s) && !isWard(s) && <YourOwn s={s} />}
    </div>
  );
}
