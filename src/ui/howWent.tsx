// "What they did" (R769): the turn that is over, place by place: what each body of theirs did, what he had ordered there, what that order was
// worth, and the order that would have done more, if there was one, and by how much (worth.ts, R789). For whoever asks. The places without an
// order are in it too, for it is mostly these that lose a day. Of the turn that comes it tells nothing: his next move is his own (R743).
import { useEffect, useMemo, useState } from 'preact/hooks';
import { didWords, type Row, type Signed } from '../engine/conquest/drill';
import { OWN, type Teller } from '../engine/conquest/tale';
import { moreBy, sumOf } from '../engine/conquest/worth';
import { Modal } from './common';
import { verbFor } from './practiceSigns';
import { anyhow, points, TELLS, type Verb } from './readMark';

export interface Went { t: number; k: Signed; l: readonly Row[]; /** whose turn it was */ of?: Teller; /** in Practice: the sums only for whoever asks */ plain?: boolean }
const ELSE: Record<string, string> = { reserve: 'the reserve', ride: 'rode there himself', scout: 'rode to look', volley: 'shot', loose: 'let the beasts go', own: 'as they thought best' };
const ordered = (k: Signed, t: string, own?: (act: string) => string | undefined): string => t.split('+').map((a) => own?.(a) ?? (k === 'sea' && a === 'scout' ? 'sent a boat to look' : k === 'field' || k === 'sea' ? ELSE[a] : undefined) ?? verbFor(k, a)).join(', ');
const Points = ({ n }: { n?: number }) => <td class={n === undefined ? undefined : n > 0 ? 'hw-up' : n < 0 ? 'hw-down' : undefined}>{n === undefined ? '' : points(n)}</td>;
function Table({ went, names, verb }: { went: Went; names: readonly string[]; verb?: Verb }) {
  const { k, l, of } = went, s = useMemo(() => of && sumOf(of, true), []), [more, setMore] = useState<Record<number, number | undefined>>({}), ask = l.filter(([, , , better]) => better);
  // each is played through some scores of times: one after another, so that the page stands at once
  useEffect(() => { if (!of) return; let id = 0; const go = (i: number): void => { if (i >= ask.length) return; const [at, , , better] = ask[i], n = moreBy(of, at, better); setMore((m) => ({ ...m, [at]: n ?? 0 })); id = window.setTimeout(() => go(i + 1), 15); }; id = window.setTimeout(() => go(0), 60); return () => clearTimeout(id); }, []);
  const each = (at: number): number | undefined => { const q = s?.each.filter(([i]) => i === at); return q?.length ? q.reduce((p, [, n]) => p + n, 0) : undefined; }, whole = each(-1), known = !!s?.each.length || !!s?.none;
  return <table class="hw"><thead><tr><th /><th>They</th><th>You</th>{known && <th>Worth</th>}<th>Better</th></tr></thead><tbody>
    {l.map(([at, act, mine, better]) => { const n = more[at]; return <tr key={at}><th scope="row">{names[at]}</th><td>{didWords(k, act).replace(/^they /, '')}</td><td>{mine.startsWith(OWN) ? <i>{ordered(k, mine.slice(1))}, on their own</i> : mine ? ordered(k, mine, (a) => verb?.(a, at)) : <i>no order</i>}</td>{known && <Points n={each(at)} />}<td>{!better || (known && n !== undefined && n < TELLS) ? null : known && n === undefined ? <span class="hw-ok">{'\u2026'}</span> : <b>{verb?.(better, at) ?? verbFor(k, better)}{known && ` ${points(n!)}`}</b>}</td></tr>; })}
    {whole !== undefined && <tr class="hw-rest"><th scope="row" colSpan={3}>What the whole line did</th><Points n={whole} /><td /></tr>}
    {s && known && <>{!s.none && <tr class="hw-rest"><th scope="row" colSpan={3}>What your orders were worth</th><Points n={s.orders} /><td /></tr>}<tr class="hw-rest"><th scope="row" colSpan={3}>{anyhow(k) === 'time' ? 'Time' : 'The enemy'}, had you given no order</th><Points n={s.rest} /><td /></tr><tr class="hw-rest"><th scope="row" colSpan={3}>Luck</th><Points n={s.luck} /><td /></tr><tr class="hw-sum"><th scope="row" colSpan={3}>Your chance</th><Points n={s.rest + s.orders + s.luck} /><td /></tr></>}
  </tbody>{!ask.length || (known && ask.every(([at]) => more[at] !== undefined && more[at]! < TELLS)) ? <caption>No other order was worth much more.</caption> : null}</table>;
}
export function HowWent({ went, names, verb }: { went: Went; names: readonly string[]; verb?: Verb }) {
  const [on, setOn] = useState(false);
  return <> <button type="button" class="linkish fg-ask hw-ask" onClick={() => setOn(true)}>What they did</button>{on && <Modal onClose={() => setOn(false)}><h2>The turn that is over</h2><Table went={went} names={names} verb={verb} />
    <div class="row"><button class="btn primary" data-first onClick={() => setOn(false)}>Back to the battle</button></div></Modal>}</>;
}
