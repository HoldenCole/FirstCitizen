// The lists of ui/facts.ts on the page: what a choice may bring, under the choice, and the figures of what came of it.
import type { Fact, Part } from './facts';

const STATS = new Set(['Oratory', 'Martial', 'Intrigue', 'Learning', 'Stewardship']);

function Line({ f }: { f: Fact }) {
  const val = f.value ? <span class={`fx-v ${f.cls ?? ''}`}>{f.value}</span> : null;
  return (
    <span class={`fx-i ${f.value ? '' : 'fx-p'}`}>
      <span class="fx-l">{f.odds ? <b class="fx-odds">{f.odds} </b> : null}{f.label}{f.value ? ' ' : ''}</span>{val}{f.note ? <span class="fx-n"> {f.note}</span> : null}
    </span>
  );
}
export const Facts = ({ facts }: { facts: Fact[] }) => <span class="fx">{facts.map((f, i) => <Line f={f} key={i} />)}</span>;

/** Under a choice (inside its button, so all of it is spans): the plain facts, then the two ways of a cast of the dice, the
 *  good one always first. */
export function ChoiceFacts({ parts }: { parts: Part[] }) {
  return (
    <span class="ch">
      {parts.map((p, i) => {
        if ('facts' in p) return <Facts facts={p.facts} key={i} />;
        const { fork: k } = p, by = !k.by ? k.aside ?? '' : STATS.has(k.by) ? `by your ${k.by.toLowerCase()}` : `the ${k.by.toLowerCase()} check`, aside = k.by ? k.aside : undefined;
        const a = { odds: k.odds, facts: k.a, name: k.good === 'a' ? 'If it goes well' : k.good === 'b' ? 'If it goes badly' : 'If it comes to that', cls: k.good === 'a' ? 'well' : k.good === 'b' ? 'ill' : '' };
        const b = { odds: k.other, facts: k.b, name: k.alt ?? (k.good === 'a' ? 'If it goes badly' : k.good === 'b' ? 'If it goes well' : 'If not'), cls: k.good === 'a' ? 'ill' : k.good === 'b' ? 'well' : '' };
        return (
          <span class="fk" key={i}>
            {(k.good === 'b' ? [b, a] : [a, b]).map((w, n) => (
              <span class={`fk-side ${w.cls}`} key={n}>
                <span class="fk-h">{w.name}<b>{w.odds}</b>{by && n === 0 ? <i>{by}{aside ? `, ${aside}` : ''}</i> : null}</span>
                <Facts facts={w.facts} />
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}
