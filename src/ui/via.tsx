// A child's page (R872): the road, who teaches him, whom he follows and what he does for the house. All of it is in words
// and plain lines: a road is chosen by its name, a teacher by what he is like and what he costs (engine/via.ts).
import { useState } from 'preact/hooks';
import { COURSES } from '../data/schools';
import { FAULTS, JOBS, STEP_AT, TEACH, VIAE, type JobKey, type ViaKey } from '../data/viae';
import { TRAITS } from '../data/traits';
import { childCourseBlocked, childDiplomas, SCHOOL_UNTIL } from '../engine/education';
import { relationLabel } from '../engine/family';
import { nameOf } from '../engine/intima';
import type { GameState, Person, StatKey } from '../engine/types';
import { age, shortName, stat, STAT_KEYS, STAT_NAMES, yearLabel } from '../engine/util';
import { chooseRoad, dismissTutor, endJob, FOLLOW_TO, follow, followBar, hireTutor, jobBar, jobDoing, jobMoney, jobName, jobOdds, jobsFor, lessons, mastersFor, roadBar, roadHint, ROAD_FROM, setToWork, theYoung, tutorBar, tutorsFor, TUTOR_TO, yoursToRaise } from '../engine/via';
import { gifted, giftOf, nameOn, road, roadOf, stepOf, viaAway, wishOf, worthOf } from '../engine/viaState';
import { Modal, oddsClass, pct, Portrait } from './common';
import { coins } from './coins';
import { store } from './store';

const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const run = (text: string): void => { if (text) store.toast(text, true); store.commit(); };
/** In a few words, for the list and the card: what he is doing now. */
export function viaNow(s: GameState, p: Person): string {
  const v = p.via, r = roadOf(p), n = stepOf(nameOn(p)), out: string[] = [];
  if (r) out.push(`${road(s, p, r.k).name}: ${low(road(s, p, r.k).steps[n])}`);
  if (v?.with) out.push(`${viaAway(p) ? `${viaAway(p)}, ` : ''}with ${v.with.id && s.people[v.with.id] ? shortName(s.people[v.with.id]) : p.gender === 'f' ? 'her teacher' : 'his master'} until ${left(s, v.with.until)}`);
  if (v?.job) out.push(jobDoing(s, p, v.job.k as JobKey));
  if (v?.tutor) out.push(`taught by ${v.tutor.n}`);
  if (p.studying) out.push(`at school: ${COURSES[p.studying.course].name}`);
  return out.join('; ');
}
const left = (s: GameState, until: number): string => { const m = until - s.stats.monthsPlayed; return m <= 1 ? 'next month' : `${m} months from now`; };

/** On the page of the house: everyone whose life is yours to arrange, and what each is doing. */
export function TheYoung({ s }: { s: GameState }) {
  const all = theYoung(s).filter((p) => age(s, p) <= 40);
  if (!all.length) return null;
  return (
    <ul class="via-young">
      {all.map((p) => <li key={p.id}><button class="linkish" onClick={() => store.openRoad(p.id)}>{nameOf(p)}</button><i>{relationLabel(s, p)}, {age(s, p)}</i><span>{viaNow(s, p) || (age(s, p) >= ROAD_FROM ? 'no road yet' : 'at home')}</span></li>)}
    </ul>
  );
}
/** The way in, from a card or a person's own page. */
export function RoadLink({ s, p }: { s: GameState; p: Person }) {
  return yoursToRaise(s, p) ? <button class="linkish via-in" onClick={(e) => { e.stopPropagation(); store.openRoad(p.id); }}>{p.gender === 'f' ? 'Her' : 'His'} road, teachers and work</button> : null;
}

export function ViaWindow({ s, id }: { s: GameState; id: string }) {
  const p = s.people[id];
  if (!p || !yoursToRaise(s, p)) return null;
  const a = age(s, p), f = p.gender === 'f', He = f ? 'She' : 'He', His = f ? 'Her' : 'His', his = f ? 'her' : 'his', g = giftOf(s, p), w = wishOf(s, p), r = roadOf(p);
  const others = theYoung(s).filter((x) => x.id !== id && age(s, x) <= 40);
  return (
    <Modal onClose={() => store.closeRoad()} size="who">
      <div class="who-page via">
        <div class="who-side">
          <Portrait p={p} s={s} big wide={232} />
          <dl class="via-stats">{STAT_KEYS.map((k) => <div key={k}><dt>{STAT_NAMES[k]}</dt><dd>{stat(p, k)}</dd></div>)}</dl>
          {others.length > 0 && <p class="via-others"><span>Also in the house</span>{others.map((x) => <button class="linkish" key={x.id} onClick={() => store.openRoad(x.id)}>{nameOf(x)}, {age(s, x)}</button>)}</p>}
        </div>
        <div class="who-head">
          <h2>{nameOf(p)}</h2>
          <p class="who-is">Your {relationLabel(s, p)}, {a}. {a >= 8 ? `${STAT_NAMES[g]} comes easily to ${f ? 'her' : 'him'}. ` : `It is too early to say what ${f ? 'she' : 'he'} is good at. `}{a >= 13 ? <>What {f ? 'she' : 'he'} wants is <b>{low(road(s, p, w).name)}</b>.</> : null}</p>
          {viaNow(s, p) && <p class="muted">{cap(viaNow(s, p))}.</p>}
        </div>
        <div class="who-main">
          <Road s={s} p={p} />
          {a <= SCHOOL_UNTIL && !p.spouseId && <Lessons s={s} p={p} />}
          {a <= TUTOR_TO && <Teacher s={s} p={p} />}
          {a >= 14 && a <= FOLLOW_TO && r && <Follows s={s} p={p} />}
          {a >= 15 && <Work s={s} p={p} />}
          {!!p.via?.was?.length && <section class="who-part"><h3>{His} life so far</h3><ul class="who-days">{p.via.was.map((x, i) => <li key={i}><i>{yearLabel(x.y)}</i><span>{x.t}</span></li>)}</ul></section>}
          <p class="small muted">{He} brings all of this with {f ? 'her' : 'him'} if the house is one day {his === 'her' ? 'hers' : 'his'}: {his} name, the friend who taught {f ? 'her' : 'him'}, and the man who minded.</p>
        </div>
      </div>
    </Modal>
  );
}
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

function Road({ s, p }: { s: GameState; p: Person }) {
  const [other, setOther] = useState(false);
  const r = roadOf(p), bar = roadBar(s, p), f = p.gender === 'f', n = nameOn(p), at = stepOf(n), here = r && road(s, p, r.k);
  return (
    <section class="who-part">
      <h3>{f ? 'Her' : 'His'} road</h3>
      {here && r && <>
        <p><b class="via-name">{here.name}.</b> {here.line} It teaches {STAT_NAMES[r.main].toLowerCase()} and {STAT_NAMES[r.second].toLowerCase()}.{gifted(s, p) ? ` It suits ${f ? 'her' : 'him'}, and ${f ? 'she' : 'he'} learns it faster.` : ''}</p>
        <ol class="via-steps">{here.steps.map((x, i) => <li key={i} class={i < at ? 'past' : i === at ? 'now' : 'next'}><i>{STEP_AT[i]}</i><span>{x}</span></li>)}</ol>
        <p class="small muted">{f ? 'Her' : 'His'} name on it is <b>{n}</b> of 100. Teachers, courses, a master and work all raise it. At {STEP_AT[1]} a match is easier to make; at {STEP_AT[2]}, if the house is one day {f ? 'hers' : 'his'}, {r.gives(worthOf(r.k, STEP_AT[2]))}, and at {STEP_AT[3]} that becomes {pct(worthOf(r.k, STEP_AT[3]))}.</p>
        {!bar && <button class="linkish" onClick={() => setOther(!other)}>{other ? 'Leave it as it is' : 'Choose another road'}</button>}
      </>}
      {!r && <p>{bar ?? `No road is chosen. ${f ? 'She' : 'He'} learns a little of everything until one is.`}</p>}
      {!bar && (!r || other) && <ul class="via-list">
        {(Object.keys(VIAE) as ViaKey[]).filter((k) => VIAE[k].f === f && k !== r?.k).map((k) => {
          const x = road(s, p, k), hint = roadHint(s, p, k);
          return <li key={k}><p><b>{x.name}.</b> {x.line}<span>{STAT_NAMES[x.main]} and {STAT_NAMES[x.second].toLowerCase()}. {hint ? `${cap(hint)}.` : ''}</span></p><button class="linkish" onClick={() => { setOther(false); run(chooseRoad(s, p, k)); }}>Choose</button></li>;
        })}
      </ul>}
    </section>
  );
}

function Lessons({ s, p }: { s: GameState; p: Person }) {
  const a = age(s, p), r = roadOf(p), f = p.gender === 'f', done = childDiplomas(p);
  return (
    <section class="who-part">
      <h3>Lessons</h3>
      <p>{done.length ? `Finished: ${done.map((d) => COURSES[d]?.name).filter(Boolean).join(', ')}.` : 'Nothing finished yet.'}{p.studying ? ` Now: ${COURSES[p.studying.course].name}${COURSES[p.studying.course].abroad ? ` in ${COURSES[p.studying.course].abroad}` : ''}, ${Math.floor(p.studying.months)} of ${COURSES[p.studying.course].months} months, ${coins(COURSES[p.studying.course].fee)} a month.` : ''}</p>
      <div class="via-picks">
        {a < 18 && <label>Practised at home <select value={p.education ?? ''} onChange={(e) => { p.education = ((e.target as HTMLSelectElement).value || undefined) as StatKey | undefined; store.commit(); }}>
          <option value="">{r ? `What the road asks for (${STAT_NAMES[r.main].toLowerCase()})` : 'A bit of everything'}</option>
          {STAT_KEYS.map((k) => <option value={k} key={k}>{STAT_NAMES[k]}</option>)}
        </select></label>}
        <label>Next course <select value={p.schoolPlan ?? 'auto'} onChange={(e) => { p.schoolPlan = (e.target as HTMLSelectElement).value; store.commit(); }}>
          <option value="auto">{r ? 'The usual, and then what the road asks for' : f ? 'The usual: letters, grammar' : 'The usual: letters, grammar, rhetoric'}</option>
          <option value="none">No more schooling (save the fees)</option>
          {Object.values(COURSES).filter((c) => c.tier >= (f ? 2 : 3) && !done.includes(c.id) && (!f || r?.courses.includes(c.id))).map((c) => {
            const why = childCourseBlocked(s, p, c.id);
            return <option value={c.id} key={c.id}>{c.name}{c.abroad ? ` (in ${c.abroad})` : ''}, {coins(c.fee)} a month{r?.courses.includes(c.id) ? ' (on the road)' : ''}{why ? /^(From the age|First:)/.test(why) ? ' (later)' : `: ${why}` : ''}</option>;
          })}
        </select></label>
      </div>
    </section>
  );
}

function Teacher({ s, p }: { s: GameState; p: Person }) {
  const [other, setOther] = useState(false), t = p.via?.tutor, He = p.gender === 'f' ? 'her' : 'him';
  return (
    <section class="who-part">
      <h3>A teacher at home</h3>
      {t ? <>
        <p><b>{t.n}</b> {TEACH[t.k]}. {STAT_NAMES[t.k]} +{t.sk} a year, for {coins(t.fee)} a month. {FAULTS[t.fault as keyof typeof FAULTS]}.</p>
        <p class="via-do"><button class="linkish" onClick={() => setOther(!other)}>{other ? 'Keep him' : 'See who else would come'}</button><button class="linkish" onClick={() => run(dismissTutor(p))}>Send him away</button></p>
      </> : <p class="muted">Nobody teaches only {He}. A teacher of {p.gender === 'f' ? 'her' : 'his'} own adds to one skill every January until {TUTOR_TO}, up to a limit for {p.gender === 'f' ? 'her' : 'his'} age, and raises {p.gender === 'f' ? 'her' : 'his'} name if it is a skill of {p.gender === 'f' ? 'her' : 'his'} road.</p>}
      {(!t || other) && <ul class="via-list">
        {tutorsFor(s, p).filter((x) => x.n !== t?.n).map((x) => { const why = tutorBar(s, p, x); return <li key={x.n}><p><b>{x.n}</b> {TEACH[x.k]}.<span>{STAT_NAMES[x.k]} +{x.sk} a year. {FAULTS[x.fault as keyof typeof FAULTS]}.{why ? ` ${why}` : ''}</span></p><button class="linkish" disabled={!!why} onClick={() => { setOther(false); run(hireTutor(s, p, x)); }}>Hire, {coins(x.fee)} a month</button></li>; })}
      </ul>}
    </section>
  );
}

function Follows({ s, p }: { s: GameState; p: Person }) {
  const w = p.via?.with, bar = followBar(s, p), r = roadOf(p)!, f = p.gender === 'f', He = f ? 'She' : 'He', m = w?.id ? s.people[w.id] : undefined;
  return (
    <section class="who-part">
      <h3>{f ? 'A woman to learn from' : 'A man to follow'}</h3>
      {w ? <p>{He} is {viaAway(p) ? `${viaAway(p)} ` : ''}with <b>{m ? shortName(m) : `${f ? 'her' : 'his'} ${f ? 'teacher' : 'master'}`}</b>, and comes home {left(s, w.until)} with {STAT_NAMES[r.main].toLowerCase()} +{lessons(w.sk)} and {STAT_NAMES[r.second].toLowerCase()} +1.{w.trait && TRAITS[w.trait] ? ` There is a chance (35%) that ${low(He)} picks up a habit: ${TRAITS[w.trait].name}.` : ''}</p>
        : bar ? <p class="muted">{bar}</p>
        : <>
          <p>{r.k === 'castra' ? `Two years in a general's tent. ${He} is away from Rome the whole time, and one in ten is hurt.` : `A year and a half in somebody else's house, doing as they do.`} To ask a great {f ? 'woman' : 'man'} takes 2 action points. If {f ? 'she' : 'he'} says yes, you owe a debt of thanks (gratia).</p>
          <ul class="via-list">{mastersFor(s, p).map((x) => <li key={x.id ?? 'hired'}><p>{x.id ? <button class="linkish via-man" onClick={() => { store.closeRoad(); store.showPage(x.id!); }}>{x.who}</button> : <b>{x.who}</b>}
            <span>Teaches {STAT_NAMES[r.main].toLowerCase()} +{lessons(x.sk)}{x.id ? ` (${f ? 'her' : 'his'} own is ${x.sk})` : `, and ${x.note}`}.{x.trait && TRAITS[x.trait] ? ` Known for: ${TRAITS[x.trait].name}.` : ''}{x.foe ? ` ${shortName(x.foe)} will not like it (−5).` : ''}{x.why ? ` ${x.why}` : ''}</span></p>
            <button class="linkish" disabled={!!x.why} onClick={() => run(follow(s, p, x.id))}>{x.id ? <>Ask <b class={oddsClass(x.odds)}>{pct(x.odds)}</b></> : x.cost ? `Pay ${coins(x.cost)}` : 'Send ' + (f ? 'her' : 'him')}</button></li>)}</ul>
        </>}
    </section>
  );
}

function Work({ s, p }: { s: GameState; p: Person }) {
  const [other, setOther] = useState(false), j = p.via?.job, bar = jobBar(s, p), f = p.gender === 'f', He = f ? 'She' : 'He', r = roadOf(p);
  const good = (k: JobKey): string => { const m = jobMoney(s, k); return k === 'praedium' || k === 'familia' ? `about +${coins(m)}` : JOBS[k].good; };
  const badly = (k: JobKey): string => { const m = jobMoney(s, k); return k === 'praedium' || k === 'familia' ? `about −${coins(Math.round(m / 2))}` : JOBS[k].bad; };
  return (
    <section class="who-part">
      <h3>Work for the house</h3>
      {j && <>
        <p>{He} {jobDoing(s, p, j.k as JobKey)}. It is looked at every half year, next {left(s, j.next)}: <b class={oddsClass(jobOdds(p, j.k as JobKey))}>{pct(jobOdds(p, j.k as JobKey))}</b> that it goes well ({good(j.k as JobKey)}), or else badly ({badly(j.k as JobKey)}).</p>
        <p class="via-do"><button class="linkish" onClick={() => setOther(!other)}>{other ? 'Leave it as it is' : `Give ${f ? 'her' : 'him'} other work`}</button><button class="linkish" onClick={() => run(endJob(s, p))}>Let {f ? 'her' : 'him'} give it up</button></p>
      </>}
      {!j && bar && <p class="muted">{bar}</p>}
      {!j && !bar && <p>What {f ? 'she' : 'he'} does is looked at every half year, and goes well or badly. Work on {f ? 'her' : 'his'} own road goes better, and makes {f ? 'her' : 'his'} name.</p>}
      {!bar && (!j || other) && <ul class="via-list">
        {jobsFor(p).filter((k) => k !== j?.k).map((k) => { const why = jobBar(s, p, k), x = JOBS[k]; return <li key={k}><p><b>{jobName(s, p, k)}.</b>{r && x.roads.includes(r.k) ? ` ${f ? 'Her' : 'His'} own road.` : ''}<span>Well: {good(k)}. Badly: {badly(k)}. {STAT_NAMES[x.stat]} helps.{x.capital ? ` It needs ${coins(x.capital)} to begin; 70% of it comes back.` : ''}{why ? ` ${why}` : ''}</span></p>
          <button class="linkish" disabled={!!why} onClick={() => { setOther(false); run(setToWork(s, p, k)); }}>Begin <b class={oddsClass(jobOdds(p, k))}>{pct(jobOdds(p, k))}</b></button></li>; })}
      </ul>}
    </section>
  );
}
