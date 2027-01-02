// The house's man in a trading city abroad (R893), on the Estates page: where he is, when he last wrote, what he has sent, and
// what you may write to him, each in one press with the answer read where it was asked. The rules are engine/institor.ts.
import { useState } from 'preact/hooks';
import { performAction } from '../engine/actions';
import { tellWays, wordOf } from '../engine/institor';
import { allMen, type Man } from '../engine/institorState';
import type { GameState } from '../engine/types';
import { yearLabel } from '../engine/util';
import { coins } from './coins';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

const ago = (n: number): string => (n < 1 ? 'this month' : n === 1 ? 'a month ago' : `${n} months ago`);
function One({ s, m }: { s: GameState; m: Man }) {
  const [said, setSaid] = useState(''), w = wordOf(s, m), r = readResult(said);
  const full = s.player.actionsLeft < 1 ? 'No time left this month' : s.pending.length ? 'Something is waiting for you' : undefined;
  return <div class="pr-man"><h4>{m.name}, at {m.city.name}</h4>
    <p>{m.held ? 'He is held there, in the war. Nothing reaches him, and nothing comes.' : <>{w.years ? `He has been there ${w.years} ${w.years === 1 ? 'year' : 'years'}, and` : 'He is new there, and'} he last wrote {ago(w.quiet)}.</>} He has {coins(w.stake)} of yours. {w.lastAt !== undefined ? <>In October {yearLabel(w.lastAt)} he {w.keep ? 'made' : 'sent home'} <b>{coins(w.last ?? 0)}</b>, and {coins(w.earned)} in all.</> : 'His first accounts come in October, when he has traded for half a year.'} {!m.held && <>A good year now would bring about {coins(w.good)}, and {Math.round(w.odds * 100)}% of years are good.{w.keep && ' The profit stays in the business.'}</>}</p>
    {said && <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>}
    <Ways list={tellWays(s, m).map((x) => ({ ...x, why: x.why ?? full }))} run={(x) => { const t = performAction(s, 'institor_tell', x.id); play('choose'); setSaid(t); store.commit(); }} /></div>;
}
export function Procul({ s }: { s: GameState }) {
  const men = allMen(s);
  return men.length ? <section class="ow" aria-label="Your man abroad"><h3>{men.length > 1 ? 'Your men abroad' : 'Your man abroad'}</h3><div class="ow-two">{men.map((m) => <One key={m.id} s={s} m={m} />)}</div></section> : null;
}
