// Courtship (R874), all on one page: first the places where a wife might be met, then the woman herself. What can be said,
// written and given stands in one table by subject, so that what he has learnt of her is read at a glance (engine/amor.ts).
import { useState } from 'preact/hooks';
import { TOPIC_KEYS, TOPICS } from '../data/amores';
import { amorOf, betrothed, herOf, rivalOfHeart } from '../engine/amorState';
import { askBar, askForHer, askOdds, atTheWall, breakCost, callBar, callFirst, clueOf, courtBar, dayName, faceBar, faceHim, faceOdds, FEELS, feels, FAULT_OF, giftBar, giftPrice, giftsLeft, giftWorth, giveHer, giverOf, giverWord, goodTurn, goOut, herWord, herWordBar, isKnown, lessBar, letGo, letterBar, letterWorth, lookBar, lookInto, lookOdds, matchNow, mayCallOn, mayCourt, placesNow, putOff, putOffBar, RIVAL_DOES, rivalWord, seenNow, sitBar, sitOdds, SITS, sitWith, speakTo, takeLess, takes, talkWorth, turnBar, visit, visitBar, WALL, wallBar, wallOdds, write } from '../engine/amor';
import type { Match } from '../engine/family';
import { nameOf } from '../engine/intima';
import type { GameState, Person } from '../engine/types';
import { age, fullName, player, shortName, signed, gentes } from '../engine/util';
import { Modal, oddsClass, pct, Portrait, Traits } from './common';
import { coins } from './coins';
import { store } from './store';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** The window has one name: whom he courts is in the state. */
export const COURTING = 'amor';
const open = (): void => store.openRoad(COURTING);

/** In one line, for the page of the house and the list of what is going on. */
export function amorNow(s: GameState): string {
  const a = amorOf(s), w = herOf(s); if (!a || !w) return '';
  return betrothed(s) ? `You are betrothed to ${nameOf(w)}. The wedding is ${dayName(s)}.` : `You are courting ${nameOf(w)}. She ${feels(a.w)}.${a.riv ? ` ${a.riv.name} is after her too, and ${rivalWord(a.riv.n)}.` : ''}`;
}
/** On the page of the house. */
export function AmorCard({ s }: { s: GameState }) {
  if (!mayCourt(s)) return null;
  const now = amorNow(s);
  return <p class="amor-card">{now ? <>{now} <button class="linkish" onClick={open}>{betrothed(s) ? 'See her' : 'Go on'}</button></> : <><button class="linkish" onClick={open}>Look for a wife yourself</button> at the races, at dinner or at a temple, and court her before you ask.</>}</p>;
}
/** On a woman's own page. */
export function CourtLink({ s, p }: { s: GameState; p: Person }) {
  const a = amorOf(s);
  if (a) return a.id === p.id ? <button class="linkish via-in" onClick={open}>{betrothed(s) ? 'Your betrothed' : 'You are courting her'}</button> : null;
  if (!mayCallOn(s, p)) return null;
  const why = callBar(s, p);
  return <button class="linkish via-in" disabled={!!why} title={why ?? undefined} onClick={() => { const t = callFirst(s, p); if (amorOf(s)) { store.after('A Reason to Call', t); open(); } else store.toast(t, true); store.commit(); }}>Call on her, and court her (1 action)</button>;
}

export function AmorWindow({ s }: { s: GameState }) {
  const w = herOf(s), [said, setSaid] = useState('');
  // what he is told stands on the page itself, above everything else
  const run = (t: string): void => { setSaid(t); store.commit(); document.querySelector('.amor-top')?.scrollIntoView({ block: 'nearest' }); };
  if (!w) return mayCourt(s) ? <Looking s={s} said={said} run={run} /> : null;
  return <Courting s={s} w={w} said={said} run={run} />;
}
type Run = (t: string) => void;
const Said = ({ t }: { t: string }) => <div class="amor-said" role="status">{t && t.split('\n\n').map((x, i) => <p key={i}>{x}</p>)}</div>;
const people = (s: GameState, m: Match): string => (m.station ? `${m.widow ? 'A widow, daughter' : 'Daughter'} of ${m.station}` : `Of the ${gentes(s.families[m.houseId ?? m.person.familyId].nomen)}${s.families[m.houseId ?? m.person.familyId].cognomen ? ` ${gentes(s.families[m.houseId ?? m.person.familyId].cognomen!)}` : ''}`);

function Looking({ s, said, run }: { s: GameState; said: string; run: Run }) {
  const bar = courtBar(s), all = seenNow(s), out = s.player.amorOut;
  return (
    <Modal onClose={() => store.closeRoad()} wide>
      <div class="amor-look via">
        <h2 class="amor-top">Looking for a wife</h2>
        <p>Go where women are, and speak to one of them. Then call on her, write, and bring her things. The more she feels for you, the likelier a yes when you ask.</p>
        <Said t={said} />
        {bar && <p class="muted">{bar}</p>}
        {all.length > 0 && <div class="matches">{all.map((m) => { const p = m.person; return (
          <div class="match" key={p.id}>
            <Portrait p={p} s={s} />
            <div class="match-who">
              <div class="match-name"><b>{fullName(p)}</b>, {age(s, p)}</div>
              <div class="small">{people(s, m)}</div>
              <p class="amor-clue">{clueOf(s, p)}</p>
              <Traits p={p} />
            </div>
            <dl class="match-terms"><div data-tip={m.why}><dt>A yes, if you asked now</dt><dd class={oddsClass(m.acceptChance)}>{pct(m.acceptChance)}</dd></div></dl>
            <button class="btn primary" onClick={() => run(speakTo(s, p.id))}>Speak to her</button>
          </div>); })}</div>}
        {!bar && <section class="who-part"><h3>{out && all.length ? 'Go somewhere else' : 'Where will you go?'}</h3>
          <ul class="via-list">{placesNow(s).map((x) => <li key={x.key}><p><b>{x.name}.</b><span>{x.line}{x.why ? ` ${x.why}` : ''}</span></p><button class="linkish" disabled={!!x.why} onClick={() => run(goOut(s, x.key))}>Go (1 action)</button></li>)}</ul>
        </section>}
      </div>
    </Modal>
  );
}

function Courting({ s, w, said, run }: { s: GameState; w: Person; said: string; run: Run }) {
  const a = amorOf(s)!, yes = betrothed(s), m = matchNow(s), fa = giverWord(s, w), giver = a.own ? undefined : giverOf(s, w), odds = yes ? undefined : askOdds(s), bar = askBar(s), [sure, setSure] = useState(false), him = rivalOfHeart(s);
  const loves = TOPIC_KEYS.filter((k) => isKnown(s, k) && takes(w, k) === 'love'), hates = TOPIC_KEYS.filter((k) => isKnown(s, k) && takes(w, k) === 'hate'), step = FEELS.findIndex(([n]) => a.w >= n), next = FEELS[step - 1];
  return (
    <Modal onClose={() => store.closeRoad()} size="who">
      <div class="who-page via amor">
        <div class="who-side">
          <Portrait p={w} s={s} big wide={232} />
          <Traits p={w} />
          <p class="amor-clue">{clueOf(s, w)}</p>
          {loves.length > 0 && <p>She loves {loves.map((k) => TOPICS[k].of).join(', and ')}.</p>}
          {hates.length > 0 && <p>She cannot bear {hates.map((k) => TOPICS[k].of).join(', or ')}.</p>}
        </div>
        <div class="who-head amor-top">
          <h2>{fullName(w)}</h2>
          <p class="who-is">{people(s, m ?? a.own ?? { person: w } as Match)}, {age(s, w)}.{!m && !yes && ' Her people have closed their door for the present.'}{giver && giver.id !== w.id && <> Her {fa} is <button class="linkish via-man" onClick={() => { store.closeRoad(); store.showPage(giver.id); }}>{shortName(giver)}</button>.</>}</p>
          <p class="who-op"><b class={a.w >= 45 ? 'good' : a.w < 25 ? 'bad' : ''}>{Math.round(a.w)}</b> Her feeling for you, of 100: she {feels(a.w)}.{next ? ` At ${next[0]} she ${next[1]}.` : ''}</p>
          <Said t={said} />
        </div>
        <div class="who-main">
          {yes && <Wedding s={s} run={run} />}
          <Table s={s} run={run} />
          {!yes && <section class="who-part"><h3>Her {fa}</h3>
            <ul class="via-list">
              <li><p><b>Sit with him.</b><span>His yes +{SITS.ok}%, or −{-SITS.bad}% if it goes badly. Oratory helps.{sitBar(s) ? ` ${sitBar(s)}` : ''}</span></p><button class="linkish" disabled={!!sitBar(s)} onClick={() => run(sitWith(s))}>Go (1 action) <b class={oddsClass(sitOdds(s))}>{pct(sitOdds(s))}</b></button></li>
              {!turnBar(s)?.startsWith('You have done') && <li><p><b>Do him a good turn.</b><span>His yes +{SITS.turn}%.{turnBar(s) ? ` ${turnBar(s)}` : ''}</span></p><button class="linkish" disabled={!!turnBar(s)} onClick={() => run(goodTurn(s))}>{SITS.influence} influence</button></li>}
              {!lessBar(s)?.startsWith('You have done') && <li><p><b>Ask for a smaller dowry.</b><span>His yes +{SITS.less}%.{lessBar(s) ? ` ${lessBar(s)}` : ''}</span></p><button class="linkish" disabled={!!lessBar(s)} onClick={() => run(takeLess(s))}>{m?.dowry ? `−${coins(Math.round(m.dowry * SITS.share))}` : 'Do so'}</button></li>}
            </ul></section>}
          {!yes && a.riv && <section class="who-part"><h3>Another man</h3>
            <p>{him ? <button class="linkish via-man" onClick={() => { store.closeRoad(); store.showPage(him.id); }}>{shortName(him)}</button> : <b>{a.riv.name}</b>}{a.riv.what ? `, ${a.riv.what},` : ''} {rivalWord(a.riv.n)}. His suit stands at <b class={a.riv.n >= 70 ? 'bad' : ''}>{Math.round(a.riv.n)}</b> of 100, and rises every month. At 100 she is given to him{a.w >= 70 && !a.riv.not ? ', unless she will not have it: once, she will hold out for you' : ''}.{a.riv.fault !== undefined ? ` ${FAULT_OF(a.riv.fault)}.` : ''}</p>
            <ul class="via-list">
              {a.riv.fault === undefined && <li><p><b>Find out about him.</b><span>His suit {signed(RIVAL_DOES.look)}. If nobody will talk, he hears that you asked. Intrigue helps.{lookBar(s) ? ` ${lookBar(s)}` : ''}</span></p><button class="linkish" disabled={!!lookBar(s)} onClick={() => run(lookInto(s))}>Ask about (1 action) <b class={oddsClass(lookOdds(s))}>{pct(lookOdds(s))}</b></button></li>}
              {!a.riv.faced && <li><p><b>Tell him to his face.</b><span>He gives it up, or he does not: then her feeling −4, his suit +6{him ? ', his opinion of you −12' : ''}. You can do it once.{faceBar(s) ? ` ${faceBar(s)}` : ''}</span></p><button class="linkish" disabled={!!faceBar(s)} onClick={() => run(faceHim(s))}>Go (1 action) <b class={oddsClass(faceOdds(s))}>{pct(faceOdds(s))}</b></button></li>}
              {!a.riv.spoke && <li><p><b>Let her speak.</b><span>She tells her {fa} what she thinks of him: his suit {signed(RIVAL_DOES.spoke)}.{herWordBar(s) ? ` ${herWordBar(s)}` : ''}</span></p><button class="linkish" disabled={!!herWordBar(s)} onClick={() => run(herWord(s))}>Ask her to</button></li>}
            </ul></section>}
          {odds && <section class="who-part"><h3>Ask for her</h3>
            <ul class="amor-sum">{odds.parts.map(([t, n], i) => <li key={t}><span>{cap(t)}</span><b class={i === 0 ? '' : n >= 0 ? 'good' : 'bad'}>{i === 0 ? pct(n) : `${signed(Math.round(n * 100))}%`}</b></li>)}</ul>
            <p class="amor-ask"><button class="btn primary" disabled={!!bar} onClick={() => run(askForHer(s).text)}>Ask her {fa} (1 action), {pct(odds.p)}</button>{bar && <span class="muted">{bar}</span>}</p>
            <p class="small muted">A yes is a ring now, and a wedding in some months. After a no you can ask again in three.</p>
          </section>}
          <section class="who-part"><h3>{yes ? 'Your word' : 'Somebody else'}</h3>
            {sure ? <p class="via-do"><button class="linkish" onClick={() => { setSure(false); run(letGo(s)); }}>{yes ? 'Break it off' : 'Go there no more'}: {breakCost(s)}</button><button class="linkish" onClick={() => setSure(false)}>No</button></p>
              : <p class="via-do"><button class="linkish" onClick={() => setSure(true)}>{yes ? 'Break off the betrothal' : 'Stop courting her'}</button></p>}
          </section>
        </div>
      </div>
    </Modal>
  );
}

function Wedding({ s, run }: { s: GameState; run: Run }) {
  const a = amorOf(s)!, bar = putOffBar(s), away = courtBar(s);
  return (
    <section class="who-part"><h3>The wedding</h3>
      <p>It is {dayName(s)}.{away ? ' You must be in Rome for it. It waits for you, but not for ever.' : ''} {a.dow ? `She brings ${coins(a.dow)} denarii. ` : ''}What she feels on the day is what she thinks of you as your wife: come and see her while there is time.</p>
      <p class="via-do"><button class="linkish" disabled={!!bar} onClick={() => run(putOff(s))}>Put it off (her feeling −8)</button>{bar && <span class="muted">{bar}</span>}</p>
    </section>
  );
}

/** What can be talked of, written about and given, by subject. */
function Table({ s, run }: { s: GameState; run: Run }) {
  const see = visitBar(s), note = letterBar(s), gift = giftBar(s), left = giftsLeft(s), wall = wallBar(s), away = !s.player.inRome || !!player(s).exiled;
  const worth = (known: boolean, n: number) => (known ? <b class={n > 0 ? 'good' : n < 0 ? 'bad' : ''}>{signed(n)}</b> : <b>?</b>);
  return (
    <section class="who-part">
      <h3>See her, write to her, bring her something</h3>
      <p class="small muted">Some subjects she loves, one she cannot bear, and you find out which by trying. The same thing is worth less each time. A month without a word from you costs {betrothed(s) ? 1 : 3}.</p>
      <table class="amor-table">
        <thead><tr><th>Subject</th><th>Call on her<i>{see ?? '1 action'}</i></th><th>Write<i>{note ?? (away ? 'every month' : 'every second month')}</i></th><th>Bring her<i>{gift ?? 'every third month'}</i></th></tr></thead>
        <tbody>{TOPIC_KEYS.map((k) => { const known = isKnown(s, k), t = TOPICS[k]; return (
          <tr key={k}><th>{t.name}</th>
            <td><button class="linkish" disabled={!!see} aria-label={`Talk: ${t.name}`} onClick={() => run(visit(s, k))}>Talk {worth(known, talkWorth(s, k))}</button></td>
            <td><button class="linkish" disabled={!!note} aria-label={`Write: ${t.name}`} onClick={() => run(write(s, k))}>Write {worth(known, letterWorth(s, k))}</button></td>
            <td>{left.includes(k) ? <button class="linkish" disabled={!!giftBar(s, k)} aria-label={`Give ${t.gift}`} onClick={() => run(giveHer(s, k))}>{cap(t.gift)}, {coins(giftPrice(s, k))}&nbsp;{worth(known, giftWorth(s, k))}</button> : <span class="muted">Given</span>}</td>
          </tr>); })}</tbody>
      </table>
      {!betrothed(s) && <ul class="via-list"><li><p><b>Meet her at the garden wall.</b><span>Her feeling +{WALL.w}. If you are found: her {giverWord(s, herOf(s)!)}'s yes {signed(WALL.h)}%, dignitas −1. Intrigue helps.{wall ? ` ${wall}` : ''}</span></p><button class="linkish" disabled={!!wall} onClick={() => run(atTheWall(s))}>Go (1 action) <b class={oddsClass(wallOdds(s))}>{pct(wallOdds(s))}</b></button></li></ul>}
    </section>
  );
}
