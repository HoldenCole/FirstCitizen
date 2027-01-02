import { coins, stateCoins } from './coins';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { Intro } from './intros';
import { Popover } from './floating';
import type { GameState } from '../engine/types';
import { Answer } from './answer';
import { deedMonth, store } from './store';
import { Picker, Section, oddsClass, pct } from './common';
import { firstSentence } from './logFold';
import { DECISIONS, decisionBlocked, decisionDesc, decisionKind, decisionName, decisionReqs, gateFails, gateTags, otherLives, takeDecision, visibleDecisions, availableDecisions, type DecisionDef, type DecisionGroup } from '../engine/decisions';

const KINDS = [['all', 'All'], ['state', 'The state'], ['career', 'Career'], ['family', 'Family'], ['religion', 'Religion'], ['life', 'Daily life']] as const;
type Kind = (typeof KINDS)[number][0];

const GROUPS: { id: DecisionGroup; name: string; latin: string; blurb: string }[] = [
  { id: 'major', name: 'Great Decisions', latin: 'Res magnae', blurb: 'Choices that change Rome. Each has requirements you can work toward.' },
  { id: 'personal', name: 'Your Life and House', latin: 'Res privatae', blurb: 'Your name, your will, your sons, your enemies: once in a life, or when the moment comes.' },
  { id: 'regular', name: 'The Roman Year', latin: 'Mos', blurb: 'Small choices of the season and the household. They come round again.' },
];

/** New decisions open since the player last looked at the tab. */
export function newDecisions(s: GameState): number {
  // before the first visit, only the weighty (major) decisions earn a badge, not every small seasonal one
  if (!s.player.decisionsSeen) return availableDecisions(s).filter((d) => d.group === 'major').length;
  const seen = new Set(s.player.decisionsSeen);
  return availableDecisions(s).filter((d) => !seen.has(d.id)).length;
}

function run(s: GameState, d: DecisionDef, arg?: string) {
  const text = takeDecision(s, d.id, arg);
  // what came of it is read where it was decided (R728)
  store.answerIn({ id: d.id, title: decisionName(s, d), text, list: `dec_${d.group}`, at: 0, ...(arg && s.people[arg] ? { who: arg } : {}) });
  store.commit();
}

/** The details of a decision, shown in a popover when its row is clicked. */
function DecisionDetail({ s, d, other, onDecide }: { s: GameState; d: DecisionDef; other: boolean; onDecide: () => void }) {
  const why = other ? 'Not for you' : decisionBlocked(s, d);
  const reqs = other ? gateFails(s, d.gate).map((label) => ({ label, ok: false })) : decisionReqs(s, d);
  const odds = d.odds?.(s);
  const c = d.cost?.(s) ?? {};
  return (
    <div class="decision-detail">
      <div class="decision-head">
        <b>{decisionName(s, d)}</b>
        {d.once && <span class="tag purple">{d.once === 'life' ? 'Once in a life' : 'Once for the house'}</span>}
      </div>
      {gateTags(d.gate).length > 0 && <div class="decision-tags">{gateTags(d.gate).map((tg) => <span class="tag blue" key={tg}>{tg}</span>)}</div>}
      <p class="small">{decisionDesc(s, d)}</p>
      {reqs.length > 0 && (
        <>
          <div class="small muted">{other ? 'Who it is for' : 'Requirements'}</div>
          <ul class="reqs">{reqs.map((r, i) => <li class={r.ok ? 'good' : 'bad'} key={i}>{r.ok ? '✓' : '✗'} {r.label}</li>)}</ul>
        </>
      )}
      <div class="decision-foot">
        {!!c.money && <span class="tag gold">{coins(c.money)} den.</span>}
        {!!c.influence && <span class="tag blue">{c.influence} influence</span>}
        {!!c.treasury && <span class="tag gold">{stateCoins(c.treasury)} from the treasury</span>}
        {odds !== undefined && odds >= 0 && <span class={`tag ${oddsClass(odds)}`}>{pct(odds)} success</span>}
        {!other && <button class="btn small primary" style={{ marginLeft: 'auto' }} disabled={!!why} onClick={onDecide}>Decide</button>}
      </div>
    </div>
  );
}

/** A one-line row: click it for the details. */
function DecisionRow({ s, d, other, active, onOpen }: { s: GameState; d: DecisionDef; other?: boolean; active: boolean; onOpen: (el: HTMLElement) => void }) {
  const reqs = other ? [] : decisionReqs(s, d);
  const met = reqs.filter((r) => r.ok).length;
  const open = !other && !decisionBlocked(s, d), c = open ? d.cost?.(s) ?? {} : {}, odds = open ? d.odds?.(s) : undefined;
  // what is open says in a line what it is; what is not, the first thing it waits for
  const why = open ? firstSentence(decisionDesc(s, d)) : other ? '' : reqs.find((r) => !r.ok)?.label ?? decisionBlocked(s, d) ?? '';
  return (
    <button class={`drow ${open ? 'open' : 'locked'} ${other ? 'other' : ''} ${d.group} ${active ? 'active' : ''}`} aria-expanded={active} data-card={other ? undefined : `dec:${d.id}`} onClick={(e) => onOpen(e.currentTarget as HTMLElement)}>
      <span class="dname">{decisionName(s, d)}</span>
      <span class="dwhy">{why}</span>
      <span class="dstate">{other ? gateTags(d.gate)[0] ?? gateFails(s, d.gate)[0] ?? 'Another life' : open ? [c.money ? `${coins(c.money)} den.` : '', c.influence ? `${c.influence} influence` : '', odds !== undefined && odds >= 0 ? pct(odds) : ''].filter(Boolean).join(', ') : reqs.length > 1 ? `${met} of ${reqs.length} met` : ''}</span>
    </button>
  );
}

export function Decisions({ s }: { s: GameState }) {
  const [picking, setPicking] = useState<DecisionDef | null>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [others, setOthers] = useState(false);
  const [sel, setSel] = useState<{ d: DecisionDef; el: HTMLElement; other: boolean } | null>(null);
  const close = useCallback(() => setSel(null), []);
  const match = (d: DecisionDef) => kind === 'all' || decisionKind(d) === kind;
  const list = visibleDecisions(s).filter(match);
  const elsewhere = otherLives(s).filter(match);
  const open = availableDecisions(s).map((d) => d.id);
  useEffect(() => {
    const seen = s.player.decisionsSeen ?? [];
    if (open.some((id) => !seen.includes(id))) { s.player.decisionsSeen = [...new Set([...seen, ...open])]; store.commit(); }
  }, [open.join(',')]);
  // the window that told of it may lead straight to it (engine/ianua.ts)
  useEffect(() => {
    const id = store.goTo?.tab === 'decisions' ? store.goTo.id : ''; if (!id) return; store.goTo = undefined;
    requestAnimationFrame(() => { const d = DECISIONS.find((x) => x.id === id), el = document.querySelector<HTMLElement>(`[data-card="dec:${id}"]`); if (d && el) { el.scrollIntoView({ block: 'center' }); setSel({ d, el, other: false }); } });
  }, [store.goTo]);
  const toggle = (d: DecisionDef, el: HTMLElement, other = false) => setSel(sel?.d.id === d.id ? null : { d, el, other });
  const decide = (d: DecisionDef) => { setSel(null); if (d.arg) setPicking(d); else run(s, d); };
  return (
    <div>
      <Section title="Decisions" latin="Consilia" right={<span class="small">They cost no action points</span>}>
        <Intro s={s} tab="decisions" />
        <div class="decision-filter">
          <span class="seg">{KINDS.map(([k, name]) => <button class={`btn small ${kind === k ? 'primary' : ''}`} aria-pressed={kind === k} key={k} onClick={() => setKind(k)}>{name}</button>)}</span>
          <button class="linkish" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }} aria-pressed={others} onClick={() => setOthers(!others)}>{others ? 'Only this life' : `What other lives may do (${elsewhere.length})`}</button>
        </div>
      </Section>
      {GROUPS.map((g) => {
        const ds = list.filter((d) => d.group === g.id).sort((a, b) => Number(!!decisionBlocked(s, a)) - Number(!!decisionBlocked(s, b)) || a.name.localeCompare(b.name));
        const did = store.deed?.list === `dec_${g.id}` && store.deed.mk === deedMonth(s) ? store.deed : undefined;
        if (!ds.length && !did) return null;
        const row = (d: DecisionDef) => <DecisionRow key={d.id} s={s} d={d} active={sel?.d.id === d.id} onOpen={(el) => toggle(d, el)} />;
        const free = ds.filter((d) => !decisionBlocked(s, d)), later = ds.filter((d) => !free.includes(d));
        return (
          <div key={g.id} class="dgroup">
            <h3 data-tip={g.blurb}>{g.name} <span class="latin small">{g.latin}</span> </h3>
            {did && <div class="act-done"><p class="act-was">{did.title}</p><Answer s={s} d={did} /></div>}
            {free.length > 0 && <div class="drows">{free.map(row)}</div>}
            {/* the great ones are always in sight, however far off: they are what a life is worked toward */}
            {later.length > 0 && (g.id === 'major' ? <div class="drows">{later.map(row)}</div> : (
              <details class="dlater"><summary>{later.length} more to work toward</summary><div class="drows">{later.map(row)}</div></details>
            ))}
          </div>
        );
      })}
      {!list.length && <p class="small muted">Nothing of this kind for you now.</p>}
      {others && elsewhere.length > 0 && (
        <div class="dgroup">
          <h3 data-tip="Decisions open to other kinds of Roman: a soldier, a knight, a priest, a Christian, a father, an exile. Another path, or your heir's, may lead to them.">Other Lives <span class="latin small">Aliae vitae</span></h3>
          <div class="drows">{elsewhere.map((d) => <DecisionRow key={d.id} s={s} d={d} other active={sel?.d.id === d.id} onOpen={(el) => toggle(d, el, true)} />)}</div>
        </div>
      )}
      {sel && (
        <Popover anchor={sel.el} onClose={close} label={decisionName(s, sel.d)}>
          <DecisionDetail s={s} d={sel.d} other={sel.other} onDecide={() => decide(sel.d)} />
        </Popover>
      )}
      {picking && picking.arg && (
        <Picker spec={picking.arg} s={s} onClose={() => setPicking(null)} onPick={(v) => { const d = picking; setPicking(null); run(s, d, v); }} />
      )}
    </div>
  );
}
