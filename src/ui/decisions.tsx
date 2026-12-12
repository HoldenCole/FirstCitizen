import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { store } from './store';
import { Picker, Section, oddsClass, pct } from './common';
import { fmtMoney } from '../engine/util';
import { decisionBlocked, decisionKind, decisionReqs, gateFails, gateTags, otherLives, takeDecision, visibleDecisions, availableDecisions, type DecisionDef, type DecisionGroup } from '../engine/decisions';

const KINDS = [['all', 'All'], ['state', 'The state'], ['career', 'Career'], ['family', 'Family'], ['religion', 'Religion'], ['life', 'Daily life']] as const;
type Kind = (typeof KINDS)[number][0];

const GROUPS: { id: DecisionGroup; name: string; latin: string; blurb: string }[] = [
  { id: 'major', name: 'Great Decisions', latin: 'Res magnae', blurb: 'Choices that change Rome. Each has requirements you can work toward.' },
  { id: 'personal', name: 'Your Life and House', latin: 'Res privatae', blurb: 'Your name, your will, your sons, your enemies: once in a life, or when the moment comes.' },
  { id: 'regular', name: 'The Roman Year', latin: 'Mos', blurb: 'Small choices of the season and the household. They come round again.' },
];

/** New decisions open since the player last looked at the tab. */
export function newDecisions(s: GameState): number {
  const seen = new Set(s.player.decisionsSeen ?? []);
  return availableDecisions(s).filter((d) => !seen.has(d.id)).length;
}

function run(s: GameState, d: DecisionDef, arg?: string) {
  const text = takeDecision(s, d.id, arg);
  store.lastResult = { title: d.name, text };
  store.commit();
}

export function Decisions({ s }: { s: GameState }) {
  const [picking, setPicking] = useState<DecisionDef | null>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [others, setOthers] = useState(false);
  const match = (d: DecisionDef) => kind === 'all' || decisionKind(d) === kind;
  const list = visibleDecisions(s).filter(match);
  const elsewhere = otherLives(s).filter(match);
  const open = availableDecisions(s).map((d) => d.id);
  useEffect(() => {
    const seen = s.player.decisionsSeen ?? [];
    if (open.some((id) => !seen.includes(id))) { s.player.decisionsSeen = [...new Set([...seen, ...open])]; store.commit(); }
  }, [open.join(',')]);
  return (
    <div>
      <Section title="Decisions" latin="Consilia" right={<span class="small">They cost no actions</span>}>
        <p class="small muted" style={{ marginTop: 0 }}>Decisions are the rare and weighty choices of a Roman life. They do not use up your actions for the month, but most have requirements and costs, and many can be taken only once. Locked decisions show what you still need. Which decisions you see depends on who you are: your career, your rank, your family and your faith.</p>
        <div class="decision-filter">
          {KINDS.map(([k, name]) => <button class={`btn small ${kind === k ? 'primary' : ''}`} key={k} onClick={() => setKind(k)}>{name}</button>)}
          <label class="small" style={{ marginLeft: 'auto' }}><input type="checkbox" checked={others} onChange={() => setOthers(!others)} /> Show other lives ({elsewhere.length})</label>
        </div>
      </Section>
      {GROUPS.map((g) => {
        const ds = list.filter((d) => d.group === g.id).sort((a, b) => Number(!!decisionBlocked(s, a)) - Number(!!decisionBlocked(s, b)));
        if (!ds.length) return null;
        return (
          <div key={g.id} style={{ marginBottom: 16 }}>
            <h3>{g.name} <span class="latin small">{g.latin}</span></h3>
            <p class="small muted" style={{ marginTop: 0 }}>{g.blurb}</p>
            <div class="grid2">
              {ds.map((d) => {
                const why = decisionBlocked(s, d);
                const reqs = decisionReqs(s, d);
                const odds = d.odds?.(s);
                const c = d.cost?.(s) ?? {};
                return (
                  <div class={`card decision ${why ? 'locked' : 'open'} ${g.id}`} key={d.id}>
                    <div class="decision-head">
                      <b>{d.name}</b>
                      {gateTags(d.gate).map((tg) => <span class="tag blue" key={tg}>{tg}</span>)}
                      {d.once && <span class="tag purple">{d.once === 'life' ? 'Once in a life' : 'Once for the house'}</span>}
                      {!why && <span class="tag green">Open</span>}
                    </div>
                    <p class="small">{d.desc}</p>
                    {reqs.length > 0 && (
                      <ul class="reqs">
                        {reqs.map((r, i) => <li class={r.ok ? 'good' : 'bad'} key={i}>{r.ok ? '✓' : '✗'} {r.label}</li>)}
                      </ul>
                    )}
                    <div class="decision-foot">
                      {!!c.money && <span class="tag gold">{fmtMoney(c.money)} den.</span>}
                      {!!c.influence && <span class="tag blue">{c.influence} influence</span>}
                      {!!c.treasury && <span class="tag gold">{fmtMoney(c.treasury)} from the treasury</span>}
                      {odds !== undefined && odds >= 0 && <span class={`tag ${oddsClass(odds)}`}>{pct(odds)} success</span>}
                      <button class="btn small primary" style={{ marginLeft: 'auto' }} disabled={!!why} onClick={() => (d.arg ? setPicking(d) : run(s, d))}>Decide</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {others && elsewhere.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3>Other Lives <span class="latin small">Aliae vitae</span></h3>
          <p class="small muted" style={{ marginTop: 0 }}>Decisions open to other kinds of Roman: a soldier, a knight, a priest, a Christian, a father, an exile. Another path, or your heir's, may lead to them.</p>
          <div class="grid2">
            {elsewhere.map((d) => (
              <div class="card decision locked other" key={d.id}>
                <div class="decision-head"><b>{d.name}</b>{gateTags(d.gate).map((tg) => <span class="tag blue" key={tg}>{tg}</span>)}</div>
                <p class="small">{d.desc}</p>
                <ul class="reqs">{gateFails(s, d.gate).map((r, i) => <li class="bad" key={i}>✗ {r}</li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      )}
      {picking && picking.arg && (
        <Picker spec={picking.arg} s={s} onClose={() => setPicking(null)} onPick={(v) => { const d = picking; setPicking(null); run(s, d, v); }} />
      )}
    </div>
  );
}
