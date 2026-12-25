// Conquest: the levy, where silver becomes men, officers, ships and tricks.
import type { ComponentChildren } from 'preact';
import type { Kind } from '../data/conquest';
import { COST } from '../engine/conquest/proelium';
import { noLevy, best, bribed, laid, buy, canLevy, musters, offered, priceOf, seatOf, STRATS, whyNot, type Buy } from '../engine/conquest/rules';
import { armiesOf, bandsOf, held, income, keptAt, upkeep, other, placeOf, sideOf, war, CAP, type Army, type Conquest, type Strat } from '../engine/conquest/state';
import { reachOf } from '../engine/conquest/read';
import { Modal } from './common';
import { chiefArt } from './conquestArt';
import { colours, GIFTS, TRICKS, KINDS, surname, Fig, Man, VET, bandName } from './conquestKit';

export function Levy({ c, a, pick, act, close }: { c: Conquest; a?: Army; pick: (id: number) => void; act: (f: () => void, sound?: 'coin') => void; close: () => void }) {
  const s = sideOf(c, c.me), at = a && canLevy(c, a), get = (b: Buy) => act(() => { buy(c, c.me, b, a); }, 'coin'), no = (b: Buy) => whyNot(c, c.me, b, a), mine = armiesOf(c, c.me);
  const Row = ({ b, name, say, art }: { b: Buy; name: string; say: string; art?: ComponentChildren }) => { const why = no(b); return <button class="cq-buy" data-key data-buy={JSON.stringify(b)} disabled={!!why} onClick={() => get(b)}>{art}<span class="v"><b>{name}</b><span>{why && why !== 'Not enough silver' ? why : say}</span></span><span class="cq-price">{priceOf(c, b, a)}</span></button>; };
  return (
    <Modal size="stage" onClose={close}><div class="cq cq-levy" style={colours(war(c), c.me)}>
      <div class="cq-top"><h1>The levy</h1><span class="cq-count"><b>{c.silver[c.me]}</b> silver, +{income(c, c.me, c.turn + 1)} a turn</span>{bandsOf(c, c.me) >= keptAt(c, c.me) - 1 && <span class="cq-count">{upkeep(c, c.me) ? `${bandsOf(c, c.me)} bands cost you ${upkeep(c, c.me)} silver a turn` : `More than ${keptAt(c, c.me)} bands cost silver each turn`}</span>}<span class="cq-armies">{mine.map((x) => <button key={x.id} class={x.id === a?.id ? 'on' : ''} aria-pressed={x.id === a?.id} onClick={() => pick(x.id)}>{surname(x.chief.name)}, {placeOf(c, x.at).name}</button>)}</span></div>
      {a && <div class="cq-ranks"><div class="cq-chief"><Fig art={chiefArt(c, c.me)} w={150} h={165} x={-74} y={-158} /><b>{a.chief.name}</b>{a.aide && <span>with {a.aide.name}</span>}</div>
        {Array.from({ length: CAP }, (_, i) => a.units[i]).map((u, i) => <div class={`cq-band ${u ? '' : 'none'}`} key={i}>{u ? <><Man c={c} side={c.me} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i><b>{bandName(c, c.me, u)}</b>{u.vet > 0 && <span>{VET[Math.min(2, u.vet)]}</span>}</> : <span>room for a band</span>}</div>)}
      </div>}
      {a && !at && <p class="cq-note">No men can join {a.chief.name} here. {noLevy(c, a)}.</p>}
      <div class="cq-shop">
        <div><h2>Men</h2>{a && <Row b={{ what: 'fill' }} name="Fill the ranks" say="your old bands, brought back to strength" />}
          {a && best(a) && s.units.guard && <Row b={{ what: 'pick' }} name={`Better arms for ${bandName(c, c.me, best(a)!).replace(/^The /, 'the ')}`} say={`they stand with ${s.units.guard.replace(/^The /, 'the ')}`} />}
          {(Object.keys(s.units) as Kind[]).sort((x, y) => COST[x] - COST[y]).map((k) => <Row key={k} b={{ what: 'band', kind: k }} name={s.units[k]!} say={KINDS[k]} art={<Man c={c} side={c.me} u={{ k }} />} />)}</div>
        <div><h2>A stratagem for the next battle</h2>{(Object.keys(STRATS) as Strat[]).map((k) => <Row key={k} b={{ what: 'strat', strat: k }} name={TRICKS[k][0]} say={`${TRICKS[k][1]}${(k === 'gate' && bribed(c, c.me)) || (k === 'ambush' && laid(c, c.me)) ? '; they watch now: dearer each time' : k === 'night' && mine.length > 0 && mine.every((x) => x.struck) ? '; not today, they have fought' : ''}${c.strat[c.me] && c.strat[c.me] !== k ? `; in place of ${TRICKS[c.strat[c.me]!][0].toLowerCase()}` : ''}`} />)}{c.strat[c.me] && <p class="cq-note">You hold {TRICKS[c.strat[c.me]!][0].toLowerCase()}.</p>}</div>
        <div>{offered(c, c.me).length > 0 && <h2>Officers</h2>}{offered(c, c.me).map((o) => <Row key={o.name} b={{ what: 'aide', name: o.name }} name={o.name} say={GIFTS[o.gift]} />)}
          <h2>The state</h2>{war(c).lanes.length > 0 && <Row b={{ what: 'ships' }} name="A squadron" say={`you have ${c.ships[c.me]}, he has ${c.ships[other(c.me)]}`} />}
          {musters(c, c.me).slice(0, 2).map((k) => <Row key={k} b={{ what: 'army', at: k }} name={`An army at ${placeOf(c, k).name}`} say="two bands of foot, and a man to lead them" />)}
          {held(c, c.me).filter((k) => !whyNot(c, c.me, { what: 'walls', at: k }) && armiesOf(c, other(c.me)).some((x) => x.at === k) === false && (k === seatOf(c, c.me) || !!reachOf(c, k))).slice(0, 2).map((k) => <Row key={`w${k}`} b={{ what: 'walls', at: k }} name={`Men for the walls of ${placeOf(c, k).name}`} say={c.towns[k].garr === 1 ? '1 band is there' : `${c.towns[k].garr || 'no'} bands are there`} />)}</div>
      </div>
      <button class="btn primary cq-shut" data-first onClick={close}>Back to the map</button>
    </div></Modal>
  );
}
