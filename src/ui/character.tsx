// The character window: click any name or portrait to see the person, his family, his opinion of you and why,
// and everything you can do with him (the person-targeted actions and decisions, gathered in one place).
import { deedsOf, keepsText, likeText, saysText, wantText } from '../engine/natura';
import { allStances } from '../engine/arcs';
import type { GameState, Person } from '../engine/types';
import { ACTIONS, actionBlocked, actionName, actionShown, type ActionDef } from '../engine/actions';
import { DECISIONS, decisionBlocked, decisionName, decisionVisible, takeDecision, type DecisionDef } from '../engine/decisions';
import { standingTitle, kinTie } from '../engine/family';
import { factionName } from '../engine/senate';
import { OFFICES } from '../data/offices';
import { age, fullName, gentes, opinionBreakdown, player, shortName, signed, stat, STAT_KEYS, STAT_NAMES } from '../engine/util';
import { friendsOf, guardianOf } from '../engine/childState';
import { BOND_NAME, cleanWhy } from '../engine/bonds';
import { rivals } from '../engine/rivalState';
import { FACTION_COLOR } from './curia';
import { ChangeLook } from './lookEditor';
import { Bar, Modal, Portrait, Traits, oddsClass, pct } from './common';
import { AMBITION_BY_ID, ambitionProgress } from '../engine/ambitions';
import { acquaintanceLines } from '../engine/acquaintances';
import { mateLines } from '../engine/contubernales';
import { learningLines, tongueLines, tongueRule } from '../engine/linguae';
import { store } from './store';
import { runAction } from './panels';
import { NearCard } from './nearCard';
import { nearName } from '../engine/coniunx';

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
      out.push(`${p.gender === 'f' ? 'Her' : 'His'} house: ${fam.relation >= 30 ? 'friendly' : fam.relation <= -30 ? 'hostile' : 'cool'} toward yours (${signed(fam.relation)})`);
      if (fam.alliance) out.push('Allied to your house by marriage');
      if (s.sflags.nemesis === fam.id) out.push('Your nemesis house');
      else if (rivals(s).some((r) => r.famId === fam.id)) out.push('A rival house with plans against you');
    }
  }
  if (p.gender === 'm' && pc.gender === 'm' && p.familyId !== s.playerFamilyId) out.push(p.faction === pc.faction ? `Of your faction (${factionName(s, p.faction)})` : `Of the ${factionName(s, p.faction)}`);
  if (friendsOf(s).some((f) => f.id === p.id)) out.push('Your boyhood friend');
  if (guardianOf(s)?.id === p.id) out.push('Your guardian');
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'due')) out.push('He owes you a favour');
  if (s.player.favours.some((f) => f.personId === p.id && f.dir === 'owed')) out.push('You owe him a favour');
  for (const b of (s.player.bonds ?? []).filter((x) => x.pid === p.id)) out.push(b.broken !== undefined ? `${BOND_NAME[b.kind]}, broken: ${cleanWhy(b.why)}` : `${BOND_NAME[b.kind]}: ${cleanWhy(b.why)}`);
  return out;
}

/** The actions and decisions that can be aimed at this man (or his house). */
function interactions(s: GameState, p: Person): { name: string; why: string | null; odds?: number; run: () => void }[] {
  const out: { name: string; why: string | null; odds?: number; run: () => void }[] = [];
  const optionFor = (spec: ActionDef['arg']) => {
    if (!spec) return undefined;
    const target = spec.kind === 'person' ? p.id : spec.kind === 'family' ? p.familyId : undefined;
    if (!target) return undefined;
    try { return spec.options(s).find((o) => o.value === target); } catch { return undefined; }
  };
  for (const a of ACTIONS) {
    if (!actionShown(s, a) || !a.arg) continue;
    const o = optionFor(a.arg);
    if (!o) continue;
    const why = actionBlocked(s, a) ?? o.disabled ?? null;
    out.push({ name: a.arg.kind === 'family' ? `${actionName(s, a)} (his house)` : nearName(a.id, p) ?? actionName(s, a), why, odds: a.odds?.(s, o.value), run: () => { store.closePerson(); runAction(s, a, o.value); } });
  }
  for (const d of DECISIONS as DecisionDef[]) {
    if (!d.arg || !decisionVisible(s, d)) continue;
    const o = optionFor(d.arg);
    if (!o) continue;
    const why = decisionBlocked(s, d) ?? o.disabled ?? null;
    out.push({ name: `${decisionName(s, d)} (decision)`, why, odds: d.odds?.(s, o.value), run: () => { store.closePerson(); store.report(decisionName(s, d), takeDecision(s, d.id, o.value)); store.commit(); } });
  }
  return out;
}

export function CharacterWindow({ s, id }: { s: GameState; id: string }) {
  const p = s.people[id];
  if (!p) return null;
  const me = p.id === s.playerId;
  const fam = s.families[p.familyId];
  const kids = p.childrenIds.map((c) => s.people[c]).filter(Boolean);
  const sibs = Object.values(s.people).filter((x) => x.id !== p.id && ((p.fatherId && x.fatherId === p.fatherId) || (p.motherId && x.motherId === p.motherId)));
  const offices = [...new Set(p.offices.map((o) => o.office))].map((o) => OFFICES[o]?.name ?? o);
  const breakdown = me ? [] : opinionBreakdown(p);
  const ctx = me ? [] : context(s, p);
  const acts = me ? [] : interactions(s, p);
  const he = p.gender === 'f' ? 'she' : 'he';
  const want = me ? undefined : wantText(s, p);
  const deeds = me ? [] : deedsOf(p);
  const close = () => store.closePerson();
  return (
    <Modal onClose={close} wide>
      <div class="row" style={{ gap: 14, alignItems: 'flex-start', flexWrap: 'wrap', paddingRight: 40 }}>
        <Portrait p={p} s={s} big />
        <div style={{ flex: '1 1 220px' }}>
          <h2 style={{ margin: 0, textAlign: 'left' }}>{fullName(p)}</h2>
          <div class="small muted">
            {p.alive ? `${age(s, p)} years old` : `died ${p.deathYear !== undefined ? (p.deathYear < 0 ? `${-p.deathYear} BC` : `AD ${p.deathYear}`) : ''}`}
            {fam ? ` · House of the ${gentes(fam.nomen)}${fam.patrician ? ' (patrician)' : ''}${fam.headId === p.id ? ', its head' : ''}` : ''}
            {p.gender === 'm' ? <> · <span style={{ color: FACTION_COLOR[p.faction] }}>{factionName(s, p.faction)}</span></> : null}
            {p.exiled ? ' · in exile' : ''}
          </div>
          <div class="small">{me ? 'You' : kinTie(s, p) ? `Your ${kinTie(s, p)}` : ''}{p.currentOffice ? `${me || kinTie(s, p) ? ' · ' : ''}${p.currentOffice === 'princeps' ? 'Princeps' : `${OFFICES[p.currentOffice]?.name ?? p.currentOffice} this year`}` : p.gender === 'm' && offices.length ? `${me || kinTie(s, p) ? ' · ' : ''}${standingTitle(s, p)}` : ''}</div>
          <Traits p={p} />
          <div style={{ marginTop: 8 }}><ChangeLook s={s} p={p} /></div>
          {!me && p.alive && saysText(s, p) && <p class="says">“{saysText(s, p)}”</p>}
        </div>
        {!me && p.alive && (
          <div style={{ textAlign: 'center', minWidth: 90, marginRight: 44 }}>
            <div class="small muted">Opinion of you</div>
            <div style={{ fontSize: '1.8rem', fontFamily: 'var(--head)' }} class={p.opinion >= 25 ? 'good' : p.opinion <= -25 ? 'bad' : ''}>{signed(p.opinion)}</div>
          </div>
        )}
      </div>

      <div class="small row" style={{ marginTop: 8, gap: 12 }}>{STAT_KEYS.map((k) => <span key={k}>{STAT_NAMES[k]} <b>{stat(p, k)}</b></span>)}</div>
      {offices.length > 0 && <div class="small muted" style={{ marginTop: 4 }}>Offices held: {offices.join(', ')}</div>}

      <div class="grid2" style={{ marginTop: 10 }}>
        <NearCard s={s} p={p} />
        {!me && (
          <div class="card">
            <h3>Why {he} feels as {he} does</h3>
            {breakdown.length ? (
              <table class="small" style={{ width: '100%' }}>
                <tbody>
                  {breakdown.map((m) => <tr key={m.r}><td>{m.r}</td><td style={{ textAlign: 'right' }} class={m.v > 0 ? 'good' : 'bad'}>{signed(m.v)}</td></tr>)}
                </tbody>
              </table>
            ) : <div class="small muted">{he === 'he' ? 'He' : 'She'} has no particular feeling about you.</div>}
            {ctx.length > 0 && <div class="small muted" style={{ marginTop: 6 }}>{ctx.join(' · ')}</div>}
            <div class="small muted" style={{ marginTop: 4 }}>{keepsText(p)}</div>
          </div>
        )}
        {!me && (
          <div class="card">
            <h3>The {p.gender === 'm' ? 'man' : 'woman'}</h3>
            <div class="small">{likeText(p)}{want ? ` ${want}` : ''}</div>
            {deeds.length > 0 && (
              <>
                <div class="small muted" style={{ marginTop: 8 }}>{he === 'he' ? 'He' : 'She'} will not forget:</div>
                <ul class="stances">{deeds.map((d) => <li key={d.r}><span class="muted">{d.y < 0 ? `${-d.y} BC` : `AD ${d.y}`}</span> {d.to !== s.playerId && s.people[d.to] ? `(${shortName(s.people[d.to])}) ` : ''}{d.r}. <span class={d.v > 0 ? 'good' : 'bad'}>{signed(d.v)}</span></li>)}</ul>
              </>
            )}
          </div>
        )}
        {me && <AmbitionCard s={s} />}
        {me && (
          <div class="card">
            <h3>Tongues <span class="latin">linguae</span></h3>
            <ul class="stances">{tongueLines(s).map((x, i) => <li key={i}>{x}.</li>)}</ul>
            {learningLines(s).length > 0 && <div class="small muted" style={{ marginTop: 4 }}>{learningLines(s).map((x, i) => <div key={i}>{x}.</div>)}</div>}
            <div class="small muted" style={{ marginTop: 4 }}>{tongueRule()}</div>
          </div>
        )}
        {me && (
          <div class="card">
            <h3>Men you have known <span class="latin">noti</span></h3>
            {mateLines(s).length + acquaintanceLines(s).length ? (
              <ul class="stances">{[...mateLines(s), ...acquaintanceLines(s)].slice(0, 12).map((x, i) => <li key={i}>{x}.</li>)}</ul>
            ) : <div class="small muted">Small men you help or turn away (a client whose case you won, a poet, an old soldier, an informer) are remembered here, and come back years later.</div>}
          </div>
        )}
        {me && (
          <div class="card">
            <h3>Where you stood <span class="latin">in the crises of your age</span></h3>
            {allStances(s).length ? (
              <ul class="stances">{allStances(s).map((x, i) => <li key={i}>{x}.</li>)}</ul>
            ) : <div class="small muted">No crisis of the age has tested you yet. When one comes, what you did is written here, and men remember it.</div>}
          </div>
        )}
        <div class="card">
          <h3>Family</h3>
          <div class="small" style={{ display: 'grid', gap: 2 }}>
            {p.fatherId && s.people[p.fatherId] && <div>Father: <PersonLink s={s} id={p.fatherId} /></div>}
            {p.motherId && s.people[p.motherId] && <div>Mother: <PersonLink s={s} id={p.motherId} /></div>}
            {p.spouseId && s.people[p.spouseId] && <div>{p.gender === 'm' ? 'Wife' : 'Husband'}: <PersonLink s={s} id={p.spouseId} /></div>}
            {p.betrothedTo && s.people[p.betrothedTo] && <div>Betrothed: <PersonLink s={s} id={p.betrothedTo} /></div>}
            {sibs.length > 0 && <div>{sibs.length > 1 ? 'Brothers and sisters' : sibs[0].gender === 'm' ? 'Brother' : 'Sister'}: {sibs.map((x, i) => <span key={x.id}>{i ? ', ' : ''}<PersonLink s={s} id={x.id} /></span>)}</div>}
            {kids.length > 0 && <div>Children: {kids.map((x, i) => <span key={x.id}>{i ? ', ' : ''}<PersonLink s={s} id={x.id} /></span>)}</div>}
            {!p.fatherId && !p.motherId && !p.spouseId && !kids.length && !sibs.length && <div class="muted">No close family known.</div>}
          </div>
        </div>
      </div>

      {!me && p.alive && (
        <div class="card" style={{ marginTop: 10 }}>
          <h3>What you can do <span class="small muted">({s.player.actionsLeft} action{s.player.actionsLeft === 1 ? '' : 's'} left this month)</span></h3>
          {acts.length ? (
            <div class="grid2">
              {acts.map((x) => (
                <button class="btn" key={x.name} disabled={!!x.why} data-tip={x.why ?? undefined} onClick={x.run} style={{ justifyContent: 'space-between', display: 'flex', width: '100%', minWidth: 0, gap: 8, whiteSpace: 'normal', textAlign: 'left' }}>
                  <span>{x.name}</span>
                  {x.odds !== undefined && <span class={`tag ${oddsClass(x.odds)}`}>{pct(x.odds)}</span>}
                </button>
              ))}
            </div>
          ) : <div class="small muted">{p.gender === 'f' ? 'Nothing you can do with her now. What concerns the women of your house is on the Family page.' : 'Nothing you can do with him now. Pay a call, a banquet or a favour in the Senate open when he is someone you can reach.'}</div>}
          {acts.some((x) => x.why) && <div class="small muted" style={{ marginTop: 4 }}>Greyed out: hover or tap for the reason.</div>}
        </div>
      )}
    </Modal>
  );
}

function AmbitionCard({ s }: { s: GameState }) {
  const a = s.player.ambition;
  const def = a ? AMBITION_BY_ID[a.id] : undefined;
  const done = (s.player.ambitionsDone ?? []).map((id) => AMBITION_BY_ID[id]?.name).filter(Boolean);
  const prog = a ? ambitionProgress(s, a) : 0;
  const house = a?.target ? s.families[a.target] : undefined;
  return (
    <div class="card">
      <h3>Ambition <span class="latin">quod petis</span></h3>
      {a && def ? (
        <div class="small">
          <div><b>{def.name}</b>{house ? `: the ${gentes(house.nomen)}` : ''}. {def.desc}</div>
          <div style={{ margin: '6px 0 2px' }}><Bar value={prog} max={def.goal} /></div>
          <div class="muted">{prog.toLocaleString()} of {def.goal.toLocaleString()} {def.unit}. A small reward at each third of the way; at the end: {def.rewardText}.</div>
        </div>
      ) : <div class="small muted">No ambition yet. Choose one with "Set Your Heart on Something" (Self &amp; Household actions): it costs no action.</div>}
      {done.length > 0 && <div class="small" style={{ marginTop: 6 }}>Achieved: {done.join(', ')}.</div>}
    </div>
  );
}
