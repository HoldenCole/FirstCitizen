// The page of his firms (R899; the rules are engine/societas.ts). The street at the top is the way from one to the other; below it
// the one that he looks at: what it brings, what work there is, who is in it, and who is against it; beside it what the firms do
// for one another, and what the whole company could take on. Everything is one press, and answered where it stands.
import { useMemo, useState } from 'preact/hooks';
import { FIRMS, FIRM_KEYS, GRADES, GREAT, GREATS, JOB, LINKS, type FirmKey } from '../data/societas';
import { ACTIONS, actionBlocked, performAction } from '../engine/actions';
import * as B from '../engine/societas';
import { SEATS, allSteps, companyOf, firmsOf, gradeNo, linksOf, ownLinks, worthOfFirm, type Firm, type Hand } from '../engine/societasState';
import type { GameState } from '../engine/types';
import { age, player, shortName, yearLabel } from '../engine/util';
import { coins } from './coins';
import { Bar, Portrait, Section, oddsClass, pct } from './common';
import { store } from './store';
import { plotsOf, streetPlate, TH } from './tabernaArt';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const say = (t: string): void => { if (t) store.toast(t); store.commit(); };
const one = (n: number): string => String(Math.round(n * 10) / 10);
const months = (s: GameState, end: number): string => { const m = end - s.stats.monthsPlayed; return m <= 1 ? 'done this month' : `${m} months to go`; };
/** An action of the month as a button here: why it is shut stands in its tip. */
function Do({ s, id, k, children }: { s: GameState; id: string; k?: FirmKey; children: string }) {
  const a = ACTIONS.find((x) => x.id === id)!, why = actionBlocked(s, a) ?? a.arg?.options(s).find((o) => o.value === k)?.disabled;
  return <button class="btn small" disabled={!!why} title={why || undefined} onClick={() => say(performAction(s, id, k))}>{children}</button>;
}

function Street({ s, on, pick }: { s: GameState; on?: FirmKey; pick: (k?: FirmKey) => void }) {
  const firms = firmsOf(s), key = JSON.stringify([firms.map((f) => [f.k, f.size]), on]);
  const { plots, width, art } = useMemo(() => { const l = plotsOf(firms, firms.length < FIRM_KEYS.length); return { ...l, art: streetPlate(l.plots, l.width, on) }; }, [key]);
  return (
    <div class="biz-street"><div class="biz-road" style={{ aspectRatio: `${width} / ${TH}`, '--w': width }}>
      <div dangerouslySetInnerHTML={{ __html: art }} />
      {plots.map((p) => <button key={p.k ?? 'next'} class="biz-door" aria-pressed={p.k ? p.k === on : undefined} style={{ left: `${(p.x / width) * 100}%`, width: `${(p.w / width) * 100}%` }} onClick={() => pick(p.k)}><span>{p.k ? FIRMS[p.k].name.replace(/^An? /, '') : (firms.length ? 'Open another' : 'Open the first')}</span></button>)}
    </div></div>
  );
}

/** The nine, to choose from. */
function Found({ s, done }: { s: GameState; done: (k: FirmKey) => void }) {
  const a = ACTIONS.find((x) => x.id === 'firm_found')!, why = age(s, player(s)) < B.FIRM_AGE ? `A boy does not sign a lease. At ${B.FIRM_AGE}.` : s.player.soldier ? 'Not while you are with the legions.' : undefined, have = firmsOf(s).map((f) => f.k);
  return (
    <div class="biz-found">
      <h3>{have.length ? 'What else?' : 'What will it be?'}</h3>
      {!have.length && <p>A house of business begins with one room. You run it yourself to begin with, and put your people in it: brothers, children, friends, freedmen, and whoever asks for work. It earns every month; better work than that comes to the door, and you choose who goes. When its name is good enough it moves to a larger house. And two of them under one roof help each other.</p>}
      {why && <p class="muted">{why}</p>}
      <ul>{FIRM_KEYS.filter((k) => !have.includes(k)).map((k) => {
        const d = FIRMS[k], bar = why ?? actionBlocked(s, a) ?? B.foundBar(s, k), g = B.giftIn(s, player(s), k), l = LINKS.filter((x) => (x.a === k && have.includes(x.b)) || (x.b === k && have.includes(x.a)));
        return <li key={k}><div><b>{d.name}</b> <i>{d.latin}</i><p>{d.line}</p><p class="small muted">You would be {B.skillWord(g)} at it, {Math.round(g)} of 20. Taught by {B.courseNames(k)}.{d.sordid && player(s).senator ? ' A senator keeps it in somebody else\'s name.' : ''}{l.length ? ` With what you have: ${l.map((x) => x.name.toLowerCase()).join(', ')}.` : ''}</p></div>
          <span class="biz-cost">{coins(d.cost)} denarii{bar && !why ? <small>{bar}</small> : null}</span><button class="btn small primary" disabled={!!bar} title={bar ?? undefined} onClick={() => { const t = performAction(s, 'firm_found', k); say(t); if (firmsOf(s).some((f) => f.k === k)) done(k); }}>Open it</button></li>; })}</ul>
    </div>
  );
}

function Work({ s, f }: { s: GameState; f: Firm }) {
  const [lead, setLead] = useState(false), [more, setMore] = useState(false), w = f.work, l = lead && !B.takeBar(s, f, true), team = B.teamFor(s, f);
  return (
    <section><h4>Work</h4>
      {w ? <p>{B.jobName(JOB[w.j], w.who)}. {cap(months(s, w.end))}, by {[w.lead ? 'you' : '', ...w.team.map((id) => f.hands.find((h) => h.id === id)).filter((h): h is Hand => !!h).map((h) => B.handName(s, h))].filter(Boolean).join(', ') || 'nobody'}. <b class={oddsClass(B.workOdds(s, f))}>{pct(B.workOdds(s, f))}</b> that it goes well, for {coins(B.jobPay(JOB[w.j], !!w.more))} denarii.</p> : <>
        {f.last && <p class={f.lastOk ? 'good' : 'bad'}>{f.last}</p>}
        <ul class="biz-jobs">{f.offers.map((o, i) => { const j = JOB[o.j], p = B.jobOdds(s, f, j, { lead: l, more }), bar = B.takeBar(s, f, l), g = (['influence', 'popularity', 'dignitas', 'clients'] as const).filter((k) => j.g?.[k]).map((k) => `${k} +${j.g![k]}`).join(', ');
          return <li key={o.j}><div>{B.jobName(j, o.who)}<small>{j.months === 1 ? 'A month' : `${j.months} months`}, {coins(B.jobPay(j, more))} denarii{g ? `, ${g}` : ''}</small></div><b class={oddsClass(p)}>{pct(p)}</b><button class="btn small primary" disabled={!!bar} title={bar ?? undefined} onClick={() => say(B.takeJob(s, f, i, { lead: l, more }))}>Take it</button></li>; })}</ul>
        <p class="small biz-terms"><label><input type="checkbox" checked={more} onChange={() => setMore(!more)} /> Ask half as much again (15% less likely)</label><label title={B.takeBar(s, f, true) ?? undefined}><input type="checkbox" checked={l} disabled={!!B.takeBar(s, f, true)} onChange={() => setLead(!lead)} /> Lead it yourself (2 points)</label></p>
        {!!f.offers.length && B.takeBar(s, f, l) && <p class="small muted">{B.takeBar(s, f, l)}</p>}
        <p class="small muted">{team.length ? `Your best go: ${team.map((h) => B.handName(s, h)).join(', ')}. They do half of their daily work meanwhile. If it goes badly you pay for the damage.` : 'You have nobody to send: lead it yourself, or take somebody on.'} <Do s={s} id="firm_seek" k={f.k}>Look for other work</Do></p></>}
    </section>
  );
}

const GROUP: Record<B.Offer['group'], string> = { family: 'Your family', friends: 'Your friends', house: 'Your household', strangers: 'Strangers who ask for work' };
function People({ s, f }: { s: GameState; f: Firm }) {
  const [adding, setAdding] = useState(false), full = B.full(f), learn = B.learnCost(s, f), me = B.giftIn(s, player(s), f.k), leads = f.head === 'me';
  const row = (h: Hand, add?: B.Offer) => { const p = h.pid ? s.people[h.pid] : undefined, k = B.skillOf(s, f, h), bar = add ? add.why ?? (full ? 'There is no room.' : null) : null;
    return <li key={h.id} class={f.head === h.id ? 'biz-head' : ''}>
      <span class="biz-face">{p && <Portrait p={p} s={s} tiny />}</span>
      <div>{p ? <button class="linkish" onClick={() => store.showPage(p.id)}>{shortName(p)}</button> : <b>{h.name}</b>}<small>{add ? (p ? `${cap(B.tieOf(s, h).replace(', and partner', ''))}, ${age(s, p)}. ${add.why ?? add.note}` : add.note) : `${cap(B.tieOf(s, h))}${p ? `, ${age(s, p)}` : ''}${f.head === h.id ? '. Runs it' : ''}${B.isAway(s, h) ? `. Away learning, ${months(s, h.away!)}` : f.work?.team.includes(h.id) ? '. On a job' : ''}`}</small></div>
      <span class="biz-n" title="How good, out of 20">{one(k)}</span><span class="biz-n" title="A month">{h.share ? `${Math.round(h.share * 100)}%` : h.pay ? coins(h.pay) : 'no wage'}</span>
      {add ? <button class="btn small primary" disabled={!!bar} title={bar ?? undefined} onClick={() => say(B.hire(s, f, add))}>Take on</button> : <span class="biz-acts">
        {f.head !== h.id && !B.leadBar(s, f, h) && <button class="linkish" onClick={() => say(B.setHead(s, f, h.id))}>Put in charge</button>}
        {!B.isAway(s, h) && (h.been ?? 0) < 2 && <button class="linkish" disabled={!!B.learnBar(s, f, h)} title={B.learnBar(s, f, h) ?? `Away for ${learn.months} months${learn.fee ? `, ${learn.fee} denarii` : ', in your own school'}; +2.5`} onClick={() => say(B.sendToLearn(s, f, h))}>Send to learn{learn.fee ? `, ${coins(learn.fee)}` : ''}</button>}
        <button class="linkish" onClick={() => store.ask({ title: `Send ${B.handName(s, h)} away?`, text: 'The place is free from today.', yes: 'Send away', run: () => say(B.dismiss(s, f, h)) })}>Let go</button></span>}
    </li>; };
  const offers = adding ? B.offersFor(s, f) : [];
  return (
    <section><h4>People <i>{f.hands.length} of {SEATS[f.size]}</i></h4>
      <ul class="biz-people">
        {(leads || f.hands.length > 0) && <li class="biz-th"><span /><span /><span class="biz-n">Skill</span><span class="biz-n">Pay</span></li>}
        {leads && <li class="biz-head"><span class="biz-face"><Portrait p={player(s)} s={s} tiny /></span><div><b>You</b><small>You run it yourself</small></div><span class="biz-n">{one(me)}</span><span class="biz-n" /><span class="biz-acts"><Do s={s} id="firm_day" k={f.k}>Work there for a day</Do></span></li>}
        {f.hands.map((h) => row(h))}
      </ul>
      {!leads && <p class="small">{!B.headOf(f) ? <b class="bad">Nobody runs it, and it earns a quarter less. </b> : ''}{!B.leadBar(s, f) && <button class="linkish" onClick={() => say(B.setHead(s, f, 'me'))}>Run it yourself</button>} {B.mayLead(s, f.k) && <Do s={s} id="firm_day" k={f.k}>Work there for a day</Do>}</p>}
      <p><button class="btn small" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? 'That will do' : 'Take somebody on'}</button>{full && <span class="small muted">There is no room for anybody else in {FIRMS[f.k].houses[f.size]}.</span>}</p>
      {adding && (['family', 'friends', 'house', 'strangers'] as const).map((g) => { const l = offers.filter((o) => o.group === g).sort((a, b) => Number(!!a.why) - Number(!!b.why) || B.skillOf(s, f, b.h) - B.skillOf(s, f, a.h)).slice(0, 12); return l.length > 0 && <div key={g}><h5>{GROUP[g]}</h5><ul class="biz-people">{l.map((o) => row(o.h, o))}</ul></div>; })}
      {adding && <p class="small muted">What makes a good one here: {FIRMS[f.k].main}, {FIRMS[f.k].second}, and having studied {B.courseNames(f.k)}. A child of your house learns while working, and a place in a firm is open from twelve.</p>}
    </section>
  );
}

function FirmView({ s, f, gone }: { s: GameState; f: Firm; gone: () => void }) {
  const d = FIRMS[f.k], b = B.booksOf(s, f), y = B.yearFor(s, f.k), grow = B.growBar(s, f), short = b.could < b.wanted * 0.9, buy = B.buyBar(s, f), lines: [string, string][] = [
    ['Comes in', `+${coins(b.income)}`], ...(b.wages ? [['Wages', `−${coins(b.wages)}`] as [string, string]] : []), ['Rent', `−${coins(b.rent)}`], ...(b.shares ? [['Partners', `−${coins(b.shares)}`] as [string, string]] : []), ['Left, a month', `${b.net < 0 ? '−' : '+'}${coins(Math.abs(b.net))}`]];
  return (
    <div class="biz-firm">
      <h3>{d.name.replace(/^An? /, 'Your ')} <i>{d.houses[f.size]}</i></h3>
      <div class="biz-top">
        <div><div class="spread"><span>Its name in the city</span><b>{Math.round(f.fame)}</b></div><Bar value={f.fame} />
          <p class="small muted">{short ? 'More is asked of it than its people can do: take somebody on, or somebody better.' : b.could > b.wanted * 1.25 ? 'Its people could do more than is asked of them: it needs a better name, or a larger house.' : 'It has about as much to do as it can manage.'} {y > 0.03 ? `A good year for the trade (+${pct(y)}).` : y < -0.03 ? `A bad year for the trade (−${pct(-y)}).` : 'An ordinary year for the trade.'}{b.links ? ` Your other interests add ${pct(b.links)}.` : ''}</p>
          <p class="small">It does this for the house: {d.home(f.size + 1)}.</p></div>
        <table class="biz-books"><tbody>{lines.map(([k, v], i) => <tr key={k} class={i === lines.length - 1 ? 'biz-sum' : ''}><td>{k}</td><td class={i === lines.length - 1 ? (b.net < 0 ? 'bad' : 'good') : ''}>{v}</td></tr>)}</tbody></table>
      </div>
      <Work s={s} f={f} key={f.k} />
      <People s={s} f={f} key={`p${f.k}`} />
      <section><h4>The house, and the street</h4>
        {f.size < 4 && <p>Next: {d.houses[f.size + 1]}, room for {SEATS[f.size + 1]}, {coins(B.growCost(f))} denarii, and a name of {B.GROW_FAME[f.size + 1]}. <button class="btn small primary" disabled={!!grow} title={grow ?? undefined} onClick={() => say(B.growFirm(s, f))}>Move</button>{grow && <span class="small muted"> {grow}</span>}</p>}
        {f.rival.f > 5 ? <p>Against you: {f.rival.n}. Their name is {Math.round(f.rival.f)}{f.rival.f > f.fame ? ', better than yours, and it costs you customers' : ''}. <Do s={s} id="firm_rival" k={f.k}>{`Take their customers, ${pct(B.rivalOdds(s, f))}`}</Do> <button class="btn small" disabled={!!buy} title={buy ?? undefined} onClick={() => say(B.buyRival(s, f))}>Buy them out, {coins(B.buyCost(f))}</button>{buy && <span class="small muted"> {buy}</span>}</p> : <p>Nobody in the street does what you do.</p>}
        <p class="small"><button class="linkish" onClick={() => store.ask({ title: `Sell the ${d.word}?`, text: `You would get ${coins(worthOfFirm(f))} denarii for it. Its people would look for other work.`, yes: 'Sell it', run: () => { say(B.sellFirm(s, f)); gone(); } })}>Sell it</button></p>
      </section>
    </div>
  );
}

function Whole({ s }: { s: GameState }) {
  const g = gradeNo(s), next = GRADES[g + 1], ties = linksOf(s), c = companyOf(s), w = c?.great, have = firmsOf(s).map((f) => f.k), near = B.allies(s);
  const could = LINKS.filter((l) => have.includes(l.a) !== have.includes(l.b) && !ties.some((t) => t.link === l)), by = (id?: string) => (id === 'you' ? 'your own calling' : id && s.people[id] ? shortName(s.people[id]) : '');
  return (
    <div class="biz-whole">
      <h3>{GRADES[Math.max(0, g)].name}</h3>
      {g > 0 && <p class="small">Every firm earns {pct(GRADES[g].more)} more; each January influence +{GRADES[g].influence}, clients +{GRADES[g].clients}; in an election +{GRADES[g].votes}.</p>}
      {next && <p class="small muted">{next.name}: {next.firms} firms ({have.length}), {next.links} {next.links === 1 ? 'link' : 'links'} between them ({ownLinks(s)}), {next.steps} steps in size together ({allSteps(s)}).</p>}
      <h4>How one helps another</h4>
      {ties.length ? <ul class="biz-links">{ties.map((t) => <li key={t.link.name}><b>{t.link.name}</b> {t.x === 1 ? t.link.text : `${cap(FIRMS[t.own].word)}, and ${by(t.by)}: ${FIRMS[t.other].word}.`}<small>{t.x === 1 ? `Both earn 10% more, and their work goes better by 3%${t.link.also ? `; ${t.link.also}` : ''}` : 'Half as much as if it were yours: 5% more'}</small></li>)}</ul> : <p class="small">Nothing yet. A second firm, a calling of your own, or a relation in the right trade would do it.</p>}
      {could.length > 0 && <details class="small"><summary>What others would add</summary><ul class="biz-links">{could.map((l) => { const o = have.includes(l.a) ? l.b : l.a; return <li key={l.name}><b>{cap(FIRMS[o].word)}</b> {l.name}. {l.text}</li>; })}</ul></details>}
      {near.length > 0 && <p class="small">Among your relations and friends: {near.slice(0, 6).map((x, i) => <span key={x.p.id}>{i ? ', ' : ''}<button class="linkish" onClick={() => store.showPage(x.p.id)}>{shortName(x.p)}</button> ({FIRMS[x.k].word})</span>)}.</p>}
      <h4>Great undertakings</h4>
      {w ? <p><b>{GREAT[w.id].name}.</b> {cap(months(s, w.end))}. <b class={oddsClass(B.greatOdds(s, GREAT[w.id]))}>{pct(B.greatOdds(s, GREAT[w.id]))}</b> as it stands; {coins(Math.round(GREAT[w.id].stake * GREAT[w.id].pays))} denarii if it succeeds.</p>
        : g < 1 ? <p class="small">When two of your firms are linked, there will be things that only you can take on: the tolls of a harbour, forty ships of corn, a loan to a king.</p>
        : <ul class="biz-links">{B.greatOpen(s).map((x) => { const bar = B.greatBar(s, x); return <li key={x.id}><b>{x.name}</b> {x.text}<small>{coins(x.stake)} denarii down, {x.months} months, {coins(Math.round(x.stake * x.pays))} back. {B.greatLacks(s, x).length ? `It needs a ${x.needs.map((k) => FIRMS[k].word).join(', a ')}.` : <b class={oddsClass(B.greatOdds(s, x))}>{pct(B.greatOdds(s, x))}</b>}</small>
          {!B.greatLacks(s, x).length && <button class="btn small primary" disabled={!!bar} title={bar ?? undefined} onClick={() => store.ask({ title: x.name, text: `${coins(x.stake)} denarii go out today. If it fails, a third of them come back.`, yes: 'Take it on', run: () => say(B.beginGreat(s, x)) })}>Take it on</button>}{!B.greatLacks(s, x).length && bar && <span class="small muted"> {bar}</span>}</li>; })}</ul>}
      {!!c?.greats.length && <p class="small muted">Behind you: {c.greats.map((d) => `${GREATS.find((x) => x.id === d.id)?.name}, ${yearLabel(d.year)}${d.ok ? '' : ' (it failed)'}`).join('; ')}.</p>}
    </div>
  );
}

export function Business({ s }: { s: GameState }) {
  const firms = firmsOf(s), [at, setAt] = useState<FirmKey | 'new'>(), f = at === 'new' ? undefined : firms.find((x) => x.k === at) ?? firms[0], t = B.companyNet(s), people = firms.reduce((n, x) => n + x.hands.length, 0);
  return (
    <div class="biz">
      <Section title="Business" latin="Negotia" right={firms.length ? <span class="small">{firms.length} {firms.length === 1 ? 'firm' : 'firms'}, {people} {people === 1 ? 'person' : 'people'}, <b class={t.net < 0 ? 'bad' : 'good'}>{t.net < 0 ? '−' : '+'}{coins(Math.abs(t.net))}</b> denarii a month</span> : undefined} />
      <Street s={s} on={f?.k} pick={(k) => setAt(k ?? 'new')} />
      {!f ? <Found s={s} done={setAt} /> : <div class="biz-cols"><FirmView s={s} f={f} gone={() => setAt(undefined)} key={f.k} /><Whole s={s} /></div>}
    </div>
  );
}
