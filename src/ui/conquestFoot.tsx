// Conquest: what lies under the map: the army or the place that is looked at, and what can be done with it.
import { lineOf } from '../engine/conquest/mind';
import { opens, canGo, canLevy, canStorm, missing, nightMarch, oddsAt, oddsGoing, storm, WOO, woo, wooChance } from '../engine/conquest/rules';
import { eats, other, placeOf, sideOf, steps, type Army, type Conquest } from '../engine/conquest/state';
import { general, mayOrder, orders } from '../engine/conquest/legatus';
import { giver } from '../engine/conquest/boons';
import { meets, offerOf } from '../engine/conquest/read';
import { besideSay } from '../engine/conquest/line';
import { doOwn, ownDeeds, twistOf, type Deed } from '../engine/conquest/twists';
import { chanceSay, pct, GIFTS, TRICKS, surname, threat, Verb, Roster, GROUND } from './conquestKit';
import { WAYS } from './conquestMap';
import { DuxDeeds, duxHere, DuxPort } from './conquestDux';
import { leanSay, Riders, Unseen } from './conquestSight';
import { seenAt, trickSeen } from '../engine/conquest/sight';
import { ArmyDeeds, Gives, knows, lairSay, Manner, PlaceDeeds, roadSay, shutSay, stanceOf } from './conquestDeeds';

export function Foot({ c, a, aim, go, act, levy, drop }: { c: Conquest; a?: Army; aim?: string; go: (to: string) => void; act: (f: () => void) => void; levy: () => void; drop: () => void }) {
  const own = (l: Deed[]) => l.map((d) => <Verb key={d.to} name={d.name} say={d.say} why={d.why} onClick={() => act(() => { doOwn(c, c.me, a!, d.id, d.to); })} />);
  const he = other(c.me), way = a && aim && orders(c, a) ? canGo(c, a).find((x) => x.to === aim)?.way : undefined;
  const led = orders(c, a); if (a && !led && !(aim && aim !== a.at)) return <><div class="cq-about"><h2>{a.chief.name}</h2><Roster c={c} a={a} /></div><div class="cq-verbs"><b class="fg-whom">{stanceOf(c, a)} He marches when you have marched.</b></div></>;
  if (aim && aim !== a?.at) {
    const gate = c.strat[c.me] === 'gate';
    const p = placeOf(c, aim), t = c.towns[aim], foe = seenAt(c, aim), offer = a && (way === 'field' || way === 'sea') ? offerOf(c, a, aim, way === 'sea', way === 'sea' && gate ? ['gate'] : []) : undefined, odds = a && way === 'field' ? offer!.p : a && way === 'sea' ? oddsGoing(c, a, aim) : a && way === 'sit' ? oddsAt(c, { ...a, at: aim }, aim, gate ? ['gate'] : []) : undefined, off = a ? steps(c, a.at)[aim] : 0;
    const land = way === 'sea' ? offer?.p : undefined;
    const met = way && a && !foe && seenAt(c, aim) === undefined ? meets(c, a, aim) : undefined, comes = !!met && (met.as.worst ?? met.p) < 0.75 && met.as.now !== undefined; // one man is spoken of once
    const warn = [!comes && threat(c, aim), way && a && !eats(c, a, aim) && 'No bread there: one man in seven lost each turn.', way && a && lairSay(c, a, aim), way && a && roadSay(c, a, aim)].filter(Boolean);
    if (met && comes && met.as.now !== undefined) warn.unshift(`${surname(met.who.chief.name)} may come: ${met.as.worst === undefined ? chanceSay(met.as) : `${pct(met.as.now)} for you, ${pct(met.as.worst)} with ${[met.as.men && 'more men', met.as.lair && 'an ambush'].filter(Boolean).join(' and ')}`}.`);
    // nothing is counted silently, and what is not counted is said (R789b)
    if (foe && offer?.with) warn.push(`${TRICKS[offer.with][0]} of his is counted in your chance.`); else if (offer?.lair !== undefined) warn.push(`If he has laid an ambush, your chance is ${pct(offer.lair)}.`);
    return <>
      <div class="cq-about"><h2>{p.name}</h2><p>{t.owner === 2 ? p.folk : t.owner === c.me ? 'Yours' : sideOf(c, he).name}. {p.worth} silver, {GROUND[p.ground]}{p.rank !== 'open' ? `, ${t.garr} ${t.garr === 1 ? 'band' : 'bands'} on the walls` : t.owner === 2 ? `, ${t.garr} ${t.garr === 1 ? 'band' : 'bands'}` : ''}.{leanSay(c, aim)}</p>{!foe && <Gives c={c} at={aim} />}{foe && <Roster c={c} a={foe} foe />}</div>
      <div class="cq-verbs" role="group" aria-label={p.name}>
        {foe && <b class="fg-whom">{!foe.chief.gift && !foe.aide && lineOf(foe).startsWith(surname(foe.chief.name)) ? '' : <>{surname(foe.chief.name)}{foe.chief.gift ? `: ${GIFTS[foe.chief.gift]}` : ''}{foe.aide ? `. ${foe.aide.name}: ${GIFTS[foe.aide.gift]}` : ''}.</>}<Manner a={foe} /> {stanceOf(c, foe)}</b>}
        <Unseen c={c} at={aim} />
        {way && a && besideSay(c, a, aim, !!foe) && <span class="cq-far">{besideSay(c, a, aim, !!foe)}</span>}
        {warn.length > 0 && <em class="cq-threat">{warn.join(' ')}</em>}
        {way && a && <Verb name={way === 'field' ? 'Give battle' : way === 'sit' ? 'March to its walls' : way === 'sea' ? 'Fight at sea and land' : 'March there'} say={way === 'sit' ? `${gate && opens(c, a, aim) ? 'the gate opens: storm now' : giver(c, c.me, 'engineers') ? 'engineers: storm now' : 'storm next turn'} ${pct(odds!)}, or starve it: ${t.garr} ${t.garr === 1 ? 'turn' : 'turns'}` : odds !== undefined ? way === 'sea' ? `at sea ${pct(odds)}${land !== undefined ? `, then ${foe || p.rank === 'open' ? 'on land' : gate && opens(c, a, aim) || giver(c, c.me, 'engineers') ? 'at the walls' : 'at the walls next turn'} ${pct(land)}` : ''}; beaten at sea, a third drown` : `your chance ${pct(odds)}` : WAYS[way]} onClick={() => go(aim)} />}
        {t.owner === 2 && !c.column && <Verb name="Win them over" say={`${WOO} silver, ${pct(wooChance(c, c.me, aim))}${p.sends ? `, with ${p.sends[1]}` : ''}`} why={c.sent[c.me] ? 'One embassy a turn' : c.silver[c.me] < WOO ? `${WOO} silver` : undefined} onClick={() => { act(() => { woo(c, c.me, aim); }); drop(); }} />}
        <PlaceDeeds c={c} a={led ? a : undefined} to={aim} act={act} drop={drop} /><DuxDeeds c={c} a={a} to={aim} act={act} />
        <Riders c={c} at={aim} act={act} />
        {a && !c.column && own(ownDeeds(c, c.me, a, aim))}
        {!way && a && led && t.owner !== 2 && <span class="cq-far">{shutSay(c, a, aim) ?? twistOf(c)?.far?.(c, a.at, aim) ?? (off === undefined ? 'No road leads there now.' : a.steps <= 0 ? `${surname(a.chief.name)} has marched already.` : off <= a.steps ? `${off} steps off: choose a place on the way.` : `${off} steps off: too far for this turn.`)}</span>}
      </div>
    </>;
  }
  if (!a && c.column) return <p class="cq-wait">Your column is gone. {general(c)} will send you men, or send you home.</p>;
  if (!a) return <><p class="cq-wait">You have no army in the field.</p><div class="cq-verbs"><Verb name="Raise an army" say="7 silver" onClick={levy} /></div></>;
  const t = c.towns[a.at], before = t.owner !== c.me, fedNow = eats(c, a);
  return <>
    <div class="cq-about"><DuxPort c={c} a={a} /><h2>{a.chief.name}</h2><Roster c={c} a={a} /></div>
    <div class="cq-verbs" role="group" aria-label={`What ${a.chief.name} can do`}>
      <b class="fg-whom">{stanceOf(c, a)} {[a.chief.gift && `His gift: ${GIFTS[a.chief.gift]}`, knows(a) && `He has learnt: ${knows(a)}`, a.aide && `${a.aide.name}: ${GIFTS[a.aide.gift]}`, a.chief.health < 85 && `Hurt, health ${Math.round(a.chief.health)}`].filter(Boolean).map((x) => `${x}.`).join(' ')} {duxHere(c, a)}{before && t.garr > 0 && besideSay(c, a, a.at, false) && ` ${besideSay(c, a, a.at, false)}`}{!fedNow && <em> His men are hungry here.</em>}{before && t.garr > 0 && ` ${placeOf(c, a.at).name} starves in ${t.garr} ${t.garr === 1 ? 'turn' : 'turns'} on the map.`}{threat(c, a.at) && <em> {threat(c, a.at)}</em>}</b>
      {before && t.garr > 0 && <Verb name="Storm the walls" say={`your chance ${pct(oddsAt(c, a, a.at, c.strat[c.me] === 'gate' ? ['gate'] : []) ?? 0)}`} why={canStorm(c, a) ? undefined : a.struck ? 'They have fought today: next turn' : c.strat[c.me] === 'gate' ? 'Next turn: a capital has more gates than yours' : 'Next turn: ladders are being made'} onClick={() => act(() => { storm(c, a); })} />}
      {!c.column && own(ownDeeds(c, c.me, a))}
      {c.strat[c.me] === 'night' && <Verb name="March by night" say="one step more, now" why={a.struck ? 'They have fought today' : a.steps > 1 ? 'He can still march twice' : undefined} onClick={() => act(() => { nightMarch(c, a); })} />}
      <ArmyDeeds c={c} a={a} act={act} /><DuxDeeds c={c} a={a} act={act} />
      {!c.column && <Verb name="Levy and buy" say={canLevy(c, a) ? `${missing(a) >= 20 ? 'fill the ranks, ' : ''}new bands, officers, stratagems` : 'stratagems, ships, another army'} onClick={levy} />}
      <span class="cq-hint">{a.steps > 0 ? before && t.garr > 0 ? 'Storm, wait, or march on.' : `Choose a place to march to${a.steps > 1 ? ': two steps' : ''}.` : mayOrder(c).some((x) => x.steps > 0 || canStorm(c, x)) ? 'He marches no more this turn.' : ''}{c.strat[c.me] && ` You hold ${TRICKS[c.strat[c.me]!][0].toLowerCase()}.`}{c.strat[he] && trickSeen(c) && ` He holds ${TRICKS[c.strat[he]!][0].toLowerCase()}.`}</span>
    </div>
  </>;
}
