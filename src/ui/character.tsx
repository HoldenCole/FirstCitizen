// The page of a person, opened by any name or portrait. A man's own: who he is, what he wants, what he has lived through, his
// people. Another's: what you can do with him (the actions and decisions aimed at a person, gathered in one place), then what
// is between you, each memory once.
import { nPoints } from '../engine/puncta';
import { creedLine } from '../engine/conversio';
import { dirtW, holdName } from '../engine/indicia';
import { BENT_TIP, bentWord, calledWords } from '../engine/moresState';
import { vowLine } from '../engine/propositumState';
import { keepsText, likeText, saysText, wantText } from '../engine/natura';
import type { GameState, Person } from '../engine/types';
import { deedsFor } from '../engine/ring';
import { handAt } from './keys';
import { factionName } from '../engine/senate';
import { OFFICES } from '../data/offices';
import { age, fullName, gentes, player, rankOf, shortName, signed, stat, STAT_KEYS, STAT_NAMES, yearLabel } from '../engine/util';
import { friendsOf, guardianOf } from '../engine/childState';
import { BOND_NAME, cleanWhy } from '../engine/bonds';
import { rivals } from '../engine/rivalState';
import { FACTION_COLOR } from './curia';
import { ChangeLook } from './lookEditor';
import { Bar, Fold, Modal, Portrait, oddsClass, pct } from './common';
import { TRAITS, traitWord } from '../data/traits';
import { keptThings } from '../engine/fortuna';
import { rungsNow } from '../engine/elections';
import { lifeDays, memories, whoIs } from './personLines';
import { circle, warmth } from './rail';
import { RoadLink } from './via';
import { CourtLink } from './amor';
import { viaLine } from '../engine/viaState';
import { citizen } from './stageFigures';
import { DEFS } from './titleScene';
import { AMBITION_BY_ID, ambitionProgress, ambitionWords } from '../engine/ambitions';
import { acquaintanceLines } from '../engine/acquaintances';
import { mateLines } from '../engine/contubernales';
import { learningLines, tongueLines, tongueRule } from '../engine/linguae';
import { originLine, peopleLine } from '../engine/origo';
import { store } from './store';
import { nextOffice } from './panels';
import { artes, whereOf } from '../engine/artes';
import { nearLines } from '../engine/coniunx';

/** A clickable name that opens the character window. */
export function Who({ s, p, short = true, you = false }: { s: GameState; p: Person; short?: boolean; you?: boolean }) {
  const label = you && p.id === s.playerId ? 'You' : short ? shortName(p) : fullName(p);
  return <a class="who-link" onClick={(e) => { e.stopPropagation(); store.showPerson(p.id); }}>{label}</a>;
}

function PersonLink({ s, id, note }: { s: GameState; id?: string; note?: string }) {
  const p = id ? s.people[id] : undefined;
  if (!p) return null;
  return <span><Who s={s} p={p} short={false} />{p.alive ? ` (${age(s, p)})` : ' †'}{note ? <span class="muted"> · {note}</span> : null}</span>;
}

/** What else colours his feeling: kinship, house, faction, old friendship. Shown beside the numbers, not added to them. */
function context(s: GameState, p: Person): string[] {
  const out: string[] = [];
  const pc = player(s);
  if (p.familyId !== s.playerFamilyId) {
    const fam = s.families[p.familyId];
    if (fam) {
      out.push(`${p.gender === 'f' ? 'Her' : 'His'} house: ${fam.relation >= 30 ? 'friendly' : fam.relation >= 10 ? 'well disposed' : fam.relation <= -30 ? 'hostile' : 'cool'} toward yours (${signed(fam.relation)})`);
      if (fam.alliance) out.push('Allied to your house by marriage');
      if (s.sflags.nemesis === fam.id) out.push('Your nemesis house');
      else if (rivals(s).some((r) => r.famId === fam.id)) out.push('A rival house with plans against you');
    }
  }
  if (p.gender === 'm' && pc.gender === 'm' && p.familyId !== s.playerFamilyId) out.push(p.faction === pc.faction ? `Of your faction (${factionName(s, p.faction)})` : `Of the ${factionName(s, p.faction)}`);
  const creed = creedLine(s, p);
  if (creed) out.push(creed);
  if (friendsOf(s).some((f) => f.id === p.id)) out.push('Your boyhood friend');
  if (guardianOf(s)?.id === p.id) out.push('Your guardian');
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'due')) out.push('He owes you a favour');
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'owed')) out.push('You owe him a favour');
  for (const b of (s.player.bonds ?? []).filter((x) => x.pid === p.id)) out.push(b.broken !== undefined ? `${BOND_NAME[b.kind]}, broken: ${cleanWhy(b.why)}` : `${BOND_NAME[b.kind]}: ${cleanWhy(b.why)}`);
  return out;
}

/** What can be done with this man, from the one list of it (engine/ring.ts); taken here, it is answered round him. */
const interactions = (s: GameState, p: Person): { name: string; why: string | null; odds?: number; run: () => void }[] =>
  deedsFor(s, p.id).map((d) => ({ name: d.name, why: d.why, odds: d.odds, run: () => { const at = handAt(); store.closePerson(); store.openRing({ who: p.id, start: d }, at); } }));

/** The offices of a life as a ladder: what he has held is inked, with its years; he stands on the highest of them. */
function OfficeLadder({ s, p }: { s: GameState; p: Person }) {
  const had = (o: string) => p.offices.filter((x) => x.office === o).map((x) => x.year), now = p.currentOffice;
  const extra = [...new Set([...p.offices.map((x) => x.office), ...(now ? [now] : [])])].filter((o) => OFFICES[o]);
  const all = [...new Set([...extra, ...(p.id === s.playerId ? rungsNow(s) : [])])].sort((a, b) => (OFFICES[a].rank ?? 0) - (OFFICES[b].rank ?? 0));
  if (!all.length) return null;
  const on = (o: string) => o === now || had(o).length > 0, top = all.reduce((t, o, i) => (on(o) ? i : t), -1);
  // he may stand higher than the last rung: there is room for him
  const big = store.prefs.textSize / 100, gap = Math.round(40 * big), h = all.length * gap + 16 + Math.max(0, 28 * big - (all.length - 1 - top) * gap), y = (i: number) => h - 6 - gap / 2 - i * gap, next = p.id === s.playerId ? nextOffice(s) : undefined;
  const rail = (x: number) => `<path d="M ${x} ${h - 4} V ${y(all.length - 1) - 22}" stroke="var(--ts-ink)" stroke-width="7" stroke-linecap="round"/><path d="M ${x} ${h - 5} V ${y(all.length - 1) - 21}" stroke="var(--ts-roof)" stroke-width="4.4" stroke-linecap="round"/>`;
  const rungs = all.map((o, i) => (on(o) ? `<path d="M 14 ${y(i)} H 70" stroke="var(--ts-ink)" stroke-width="7"/><path d="M 14 ${y(i)} H 70" stroke="var(--ts-gold)" stroke-width="4.2"/>` : `<path d="M 16 ${y(i)} H 68" stroke="var(--ts-ink)" stroke-width="1.4" stroke-dasharray="4 4" opacity=".6"/>`)).join('');
  const him = `<g transform="translate(42 ${top < 0 ? h - 3 : y(top) - 3}) scale(.6)">${citizen({ border: rankOf(s, p) > 2, arm: 'fold', beard: s.year > 117 && s.year < 312 })}</g>`;
  return (
    <div class="who-ladder" style={{ height: `${h}px` }}>
      <svg viewBox={`0 0 84 ${h}`} width="84" height={h} aria-hidden="true" dangerouslySetInnerHTML={{ __html: DEFS + rail(14) + rail(70) + rungs + (p.gender === 'm' ? him : '') }} />
      <ul>{all.map((o, i) => <li key={o} class={on(o) ? 'held' : ''} style={{ top: `${y(i) - gap / 2}px` }}>{OFFICES[o].name}<span>{o === now ? 'this year' : had(o).length ? had(o).slice(-2).map(yearLabel).join(', ') : next?.office === o ? `from ${yearLabel(next.year)}` : ''}</span></li>)}</ul>
    </div>
  );
}

/** What he can do with this person, under the portrait: what is open, and behind one line what is not and why. */
function WhatYouCanDo({ s, p }: { s: GameState; p: Person }) {
  const acts = interactions(s, p), open = acts.filter((x) => !x.why), shut = acts.filter((x) => x.why), left = s.player.actionsLeft;
  return (
    <section class="who-do">
      <h3>What you can do</h3>
      <p class="small muted">You have {nPoints(left)}; each of these takes 2</p>
      {open.map((x) => <button class="who-act" key={x.name} onClick={x.run}><span>{x.name}</span>{x.odds !== undefined && <b class={oddsClass(x.odds)}>{pct(x.odds)}</b>}</button>)}
      {!acts.length && <p class="small muted">{p.gender === 'f' ? 'Nothing you can do with her now. What concerns the women of your house is on the Family page.' : 'Nothing you can do with him now. Pay a call, a banquet or a favour in the Senate open when he is someone you can reach.'}</p>}
      {shut.length > 0 && <details class="who-shut" open={!open.length}><summary>{shut.length} not open now</summary>{shut.map((x) => <p key={x.name}>{x.name}<span>{x.why}</span></p>)}</details>}
    </section>
  );
}

/** What lies between you: each memory once, with its year; the figures add up to the opinion at the head. */
function Between({ s, p }: { s: GameState; p: Person }) {
  const she = p.gender === 'f', near = nearLines(s, p), list = memories(s, p), ctx = context(s, p), says = p.alive ? saysText(s, p) : undefined;
  return (
    <section class="who-part">
      <h3>Between the two of you</h3>
      {says && <p class="says">“{says}”</p>}
      {dirtW(s, p) > 0 && <p>You hold {holdName(s, p)}.</p>}
      {near?.lines.map((l, i) => <p key={i}>{l}</p>)}
      {list.length > 0 ? <ul class="who-mem">{list.map((m, i) => <li key={i} class={m.v === undefined ? 'past' : ''}><i>{m.y !== undefined ? yearLabel(m.y) : ''}</i><span>{m.t}{m.to && m.to !== s.playerId && s.people[m.to] ? `, when ${shortName(s.people[m.to])} was the head of your house` : ''}</span><b class={(m.v ?? 0) >= 0 ? 'good' : 'bad'}>{m.v === undefined ? '' : signed(m.v)}</b></li>)}</ul>
        : <p class="muted">{she ? 'She' : 'He'} has no particular feeling about you.</p>}
      {ctx.length > 0 && <p class="small muted">{ctx.join('. ')}.</p>}
      <p class="small muted">{keepsText(p)}{list.some((m) => m.v === undefined) ? ' What has no figure is remembered, and no longer weighs.' : ''}</p>
    </section>
  );
}

function Kin({ s, p, shown = [] }: { s: GameState; p: Person; /** already on the page */ shown?: string[] }) {
  const kids = p.childrenIds.map((c) => s.people[c]).filter(Boolean);
  const sibs = Object.values(s.people).filter((x) => x.id !== p.id && ((p.fatherId && x.fatherId === p.fatherId) || (p.motherId && x.motherId === p.motherId)));
  const row = (label: string, ids: (string | undefined)[]) => { const xs = ids.filter((x): x is string => !!x && !!s.people[x] && !shown.includes(x)); return xs.length ? <><dt>{label}</dt><dd>{xs.map((x, i) => <span key={x}>{i ? ', ' : ''}<PersonLink s={s} id={x} /></span>)}</dd></> : null; };
  const none = !p.fatherId && !p.motherId && !p.spouseId && !kids.length && !sibs.length;
  return (
    <dl class="who-kin">
      {row('Father', [p.fatherId])}{row('Mother', [p.motherId])}{row(p.gender === 'm' ? 'Wife' : 'Husband', [p.spouseId])}{row('Betrothed', [p.betrothedTo])}
      {row(sibs.length > 1 ? 'Brothers and sisters' : sibs[0]?.gender === 'm' ? 'Brother' : 'Sister', sibs.map((x) => x.id))}{row(kids.length > 1 ? 'Children' : 'Child', kids.map((x) => x.id))}
      {none && <dd class="muted">{p.gender === 'm' ? 'His' : 'Her'} kin are not named here.</dd>}
    </dl>
  );
}

/** His gifts: what he is good at, and the traits he was born with or has earned. */
function Gifts({ p, s }: { p: Person; s?: GameState }) {
  const called = s && p.id === s.playerId ? calledWords(s) : [], left = s && p.id === s.playerId ? keptThings(s) : [];
  return (
    <>
      <dl class="who-stats">{STAT_KEYS.map((k) => <div key={k}><dt>{STAT_NAMES[k]}</dt><dd>{stat(p, k)}</dd></div>)}</dl>
      {p.traits.length > 0 && !(s && age(s, p) < 4 /* nobody can say yet of a child in the cradle that it is a coward */) && <p class="who-traits">{p.traits.map((t, i) => <span key={t}>{i ? ', ' : ''}<span class="tip" data-tip={TRAITS[t]?.desc}>{traitWord(t, s?.year)}</span></span>)}</p>}
      {s && p.id === s.playerId && originLine(s) && <p class="who-traits"><span class="tip" data-tip={peopleLine(s) ?? 'The town that your house comes from.'}>{originLine(s)}</span></p>}
      {called.length > 0 && <p class="who-traits">You are called {called.map((x, i) => <span key={x.b}>{i ? ', ' : ''}<span class="tip" data-tip={BENT_TIP[x.b]}>{bentWord(x.b)}</span> ({x.n})</span>)}</p>}
      {left.length > 0 && <p class="who-traits"><span class="tip" data-tip="What came to you by chance and stayed: a thing, a scar, a story, somebody who owes you something. Some of it comes back.">Chance has left you</span> {left.slice(-9).join(', ')}.</p>}
    </>
  );
}

export function CharacterWindow({ s, id }: { s: GameState; id: string }) {
  const p = s.people[id];
  if (!p) return null;
  return <Modal onClose={() => store.closePerson()} size="who">{p.id === s.playerId ? <Himself s={s} p={p} /> : <Another s={s} p={p} />}</Modal>;
}

/** A man's own page: who he is, what he wants, what he has lived through, his people; then his gifts; his languages last. */
function Himself({ s, p }: { s: GameState; p: Person }) {
  const days = lifeDays(s), near = circle(s, 8), moves = artes(s), known = [...mateLines(s), ...acquaintanceLines(s)].slice(0, 12);
  return (
    <div class="who-page">
      <div class="who-side">
        <Portrait p={p} s={s} big wide={232} />
        <ChangeLook s={s} p={p} />
        <OfficeLadder s={s} p={p} />
      </div>
      <div class="who-head">
        <h2>{fullName(p)}</h2>
        <p class="who-is">{whoIs(s, p)}</p>
      </div>
      <div class="who-main">
        <Wish s={s} />
        <section class="who-part">
          <h3>What you have lived through</h3>
          {days.length ? <ul class="who-days">{days.map((d, i) => <li key={i} class={d.crisis ? 'crisis' : ''}><i>{yearLabel(d.y)}</i><span>{d.t}</span></li>)}</ul>
            : <p class="muted">Nothing yet that anyone will tell of. When a crisis of the age comes, what you did is written here, and men remember it.</p>}
        </section>
        <section class="who-part">
          <h3>Your people</h3>
          {near.length > 0 && <ul class="rail-near who-near">{near.map(({ p: x, tie }) => <li key={x.id}><Portrait p={x} s={s} tiny /><button class="linkish" onClick={() => store.showPerson(x.id)}>{shortName(x)}</button><span class="small muted">{tie}{age(s, x) >= 7 ? `; ${warmth(x.opinion)}` : ''}</span></li>)}</ul>}
          <Kin s={s} p={p} shown={near.map((x) => x.p.id)} />
        </section>
        <section class="who-part"><h3>Your gifts</h3><Gifts p={p} s={s} />{viaLine(s) && <p>{viaLine(s)}.</p>}</section>
        <Fold id="who-moves" name="Your moves" note={moves.length ? `given you by your life: ${moves.length}` : 'none yet'}>
          {moves.length ? <ul class="stances">{moves.map((a) => <li key={a.id}><b>{a.name}</b>, {whereOf(a)} ({a.from}): {a.use}.</li>)}</ul> : <p class="small muted">A wound, a father who was consul, a man who owes you: each is a move on a great day.</p>}
        </Fold>
        <Fold id="who-known" name="Men you have known" note={known.length ? `${known.length} who may come back` : 'none yet'}>
          {known.length ? <ul class="stances">{known.map((x, i) => <li key={i}>{x}.</li>)}</ul> : <p class="small muted">Small men you help or turn away (a client whose case you won, a poet, an old soldier, an informer) are remembered here, and come back years later.</p>}
        </Fold>
        <Fold id="who-tongues" name="Languages" note="what you speak, and how a language is learned">
          <ul class="stances">{[...tongueLines(s), ...learningLines(s)].map((x, i) => <li key={i}>{x}.</li>)}</ul>
          <p class="small muted">{tongueRule()}</p>
        </Fold>
      </div>
    </div>
  );
}

/** Anyone else's: what you can do with him first, then what is between you, then the man. */
function Another({ s, p }: { s: GameState; p: Person }) {
  const want = wantText(s, p), posts = [...new Set(p.offices.map((o) => o.office))].map((o) => `${OFFICES[o]?.name ?? o}, ${p.offices.filter((x) => x.office === o).slice(-2).map((x) => yearLabel(x.year)).join(' and ')}`);
  return (
    <div class="who-page">
      <div class="who-side">
        <Portrait p={p} s={s} big wide={232} />
        <ChangeLook s={s} p={p} />
        {p.alive && <WhatYouCanDo s={s} p={p} />}
        <RoadLink s={s} p={p} />
        {p.alive && <CourtLink s={s} p={p} />}
      </div>
      <div class="who-head">
        <h2>{fullName(p)}</h2>
        <p class="who-is">{whoIs(s, p)}{p.gender === 'm' && p.familyId !== s.playerFamilyId ? <> Of the <span style={{ color: FACTION_COLOR[p.faction] }}>{factionName(s, p.faction)}</span>.</> : null}</p>
        {p.alive && <p class="who-op"><b class={p.opinion >= 25 ? 'good' : p.opinion <= -25 ? 'bad' : ''}>{signed(p.opinion)}</b> {p.gender === 'f' ? 'Her' : 'His'} opinion of you: {warmth(p.opinion)}.</p>}
      </div>
      <div class="who-main">
        <Between s={s} p={p} />
        <section class="who-part">
          <h3>The {p.gender === 'm' ? 'man' : 'woman'}</h3>
          <p>{likeText(p)}{want ? ` ${want}` : ''}</p>
          <Gifts p={p} s={s} />
          {posts.length > 0 && <p class="small muted">{posts.join('; ')}.</p>}
        </section>
        <section class="who-part"><h3>{p.gender === 'm' ? 'His' : 'Her'} family</h3><Kin s={s} p={p} /></section>
      </div>
    </div>
  );
}

function Wish({ s }: { s: GameState }) {
  const a = s.player.ambition, vow = vowLine(s);
  const def = a ? AMBITION_BY_ID[a.id] : undefined;
  const done = (s.player.ambitionsDone ?? []).map((id) => AMBITION_BY_ID[id]).filter(Boolean).map((d) => ambitionWords(s, d).name);
  const prog = a ? ambitionProgress(s, a) : 0;
  const house = a?.target ? s.families[a.target] : undefined;
  return (
    <section class="who-part">
      <h3>What you want</h3>
      {vow && <><p class="ov-vow">{vow.head}</p><p class="small muted ov-vow-state">{vow.state}{vow.settle}</p></>}
      {a && def ? (
        <>
          <p><b>{ambitionWords(s, def).name}</b>{house ? `: the ${gentes(house.nomen)}` : ''}. {ambitionWords(s, def).desc}</p>
          <div style={{ margin: '6px 0 2px' }}><Bar value={prog} max={def.goal} /></div>
          <p class="small muted">{prog.toLocaleString()} of {def.goal.toLocaleString()} {ambitionWords(s, def).unit}. A small reward at each third of the way; at the end: {def.rewardText}.</p>
        </>
      ) : <p class="muted">No ambition yet. Choose one with “Set Your Heart on Something” (Self &amp; Household actions): it costs no points.</p>}
      {done.length > 0 && <p class="small">Achieved: {done.join(', ')}.</p>}
    </section>
  );
}
