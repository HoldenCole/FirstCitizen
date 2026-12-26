// The lists of ui/facts.ts on the page: what a choice may bring, under the choice, and the figures of what came of it.
import type { Fact, Part } from './facts';
import { GIFTS } from './forkNames';

function Line({ f }: { f: Fact }) {
  const val = f.value ? <span class={`fx-v ${f.cls ?? ''}`}>{f.value}</span> : null;
  return (
    <span class={`fx-i ${f.value ? '' : 'fx-p'}`}>
      <span class="fx-l">{f.odds ? <b class="fx-odds">{f.odds} </b> : null}{f.label}{f.value ? ' ' : ''}</span>{val}{f.note ? <span class="fx-n"> {f.note}</span> : null}
    </span>
  );
}
export const Facts = ({ facts }: { facts: Fact[] }) => <span class="fx">{facts.map((f, i) => <Line f={f} key={i} />)}</span>;

/** The words that lose their capital inside a line: everything but the names of men, peoples and parties. */
const COMMON = new RegExp(`^(?:${('Costs Client People\'s Corruption Popularity Dignitas Influence Stress Health Pietas Piety Wealth Money Oratory Martial Intrigue Learning Stewardship Standing Prestige Clients Regard Opinion Votes Vote Stability Unrest Grain Treasury Morale Loyalty Merit Renown Relation Attitude Bond Chance Peace War Legion Legions Raid Trade Troupe Bribery Extortion Siege Strength Strain Voice Condition Conviction Corruption Courtiers Nobles Clergy Prosperity Preparation Canvassing Plots Riots Poets Colonies Cost Dowry Savings Price Household House Family Court Jury Trial Province Tribe Enemy Allies Allied Tentmates Officers Father Mother Brother Wife Heir People Men Word Guest-friendship '
  + 'His Her Its Their Your The A An He She It They You Those Everyone Everybody Somebody Someone Nobody Whoever Whatever Whether What Another Each Every Either Both Some All Half Few Fewer More Less No Not Nothing One Three Four Two Five Six Then Else Otherwise Later Next Once Twice Only Even Far About Against Below After Because As But And Or If When While Though With Within From For In On At To Far Home Years Tomorrow Win Lose Gain Lives Left Sold Freed Saved Paid Spent Passed Counts Certain Success Failure Condemned Acquitted Cleared Pardoned Unhurt Named Remembers Break Take Comes').split(' ').join('|')})(?![A-Za-zà-ž])`);
const low = (t: string): string => (COMMON.test(t) && !/^A\. /.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
interface Group { labels: string[]; f: Fact }
/** Things that change alike are said together: "Popularity and piety up". Figures, chances and notes keep a place of their own. */
export function grouped(facts: Fact[]): Group[] {
  const out: Group[] = [];
  for (const f of facts) {
    const g = f.value && !f.note && !f.odds && !/\d/.test(f.value) ? out.find((x) => x.f.value === f.value && x.f.cls === f.cls && !x.f.note && !x.f.odds) : undefined;
    if (g) { if (!g.labels.some((l) => l.toLowerCase() === f.label.toLowerCase())) g.labels.push(f.label); } else out.push({ labels: [f.label], f });
  }
  return out;
}
const names = (l: string[]): string => l.map((t, i) => (i ? low(t) : t)).join(', ').replace(/, ([^,]*)$/, l.length > 1 ? ' and $1' : ', $1');
/** What a choice may bring, as a line to read and not a form to fill: "Nobles and dignitas a little up; stress down". */
function Said({ facts }: { facts: Fact[] }) {
  const g = grouped(facts);
  return (
    <span class="fs">
      {g.map(({ labels, f }, i) => {
        const l = names(labels), money = f.label === 'Money' && f.value, end = i < g.length - 1 ? (f.value || !/[.!?]$/.test(f.label) ? '; ' : ' ') : '';
        return <span class="fs-i" key={i}>{f.odds ? <b class="fx-odds">{f.odds} </b> : null}{money ? null : <>{i ? low(l) : l}{f.value ? ' ' : ''}</>}{f.value ? <span class={`fx-v ${f.cls ?? ''}`}>{f.value}</span> : null}{f.note ? <i> {f.note}</i> : null}{end}</span>;
      })}
    </span>
  );
}

/** Under a choice (inside its button, so all of it is spans): the plain facts, then the two ways of a cast of the dice, the
 *  good one always first. */
export function ChoiceFacts({ parts }: { parts: Part[] }) {
  return (
    <span class="ch">
      {parts.map((p, i) => {
        if ('facts' in p) return <Said facts={p.facts} key={i} />;
        const { fork: k } = p, by = [k.by ? GIFTS[k.by]?.[2] ?? `your ${k.by.toLowerCase()}` : '', k.aside ?? ''].filter(Boolean).join(', ').replace(/\byour better of /, 'the better of your '), long = by.length > 34; // what the odds are made of: beside them, or under both sides when it takes a sentence
        const a = { odds: k.odds, facts: k.a, name: k.name, cls: k.good === 'a' ? 'well' : k.good === 'b' ? 'ill' : '' };
        const b = { odds: k.other, facts: k.b, name: k.otherName, cls: k.good === 'a' ? 'ill' : k.good === 'b' ? 'well' : '' };
        return (
          <span class="fk" key={i}>
            {(k.good === 'b' ? [b, a] : [a, b]).map((w, n) => (
              <span class={`fk-side ${w.cls}`} key={n}>
                <span class="fk-h">{w.name}<b>{w.odds}</b>{by && !long && n === 0 ? <i>{by}</i> : null}</span>
                <Said facts={w.facts} />
              </span>
            ))}
            {long && <span class="fk-by">The odds: {by}.</span>}
          </span>
        );
      })}
    </span>
  );
}
