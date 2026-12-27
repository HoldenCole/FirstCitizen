// A war of his life on the map of Conquest (R742, engine/conquest/vita.ts): the offer at its start, the map with his own end and
// menu, and the way home. The map is Conquest's own (ui/conquest.tsx); what is his is said here. Loaded with the game, shown
// only while his war is on the map and he is at it.
import { useEffect, useRef, useState } from 'preact/hooks';
import { absMonth } from '../engine/courts';
import { yearLabel, player } from '../engine/util';
import { endMonth, type GameState } from '../engine/game';
import { pledgeOf } from '../engine/bonds';
import { monthsFor } from '../data/world';
import { DENARII, finishWar, leaveRest, monthsLeft, offered, openMap, openWar, passMonths, PER, sendSilver, STAFF, STAFF_MOST, settleUp, terms, turnOver, warOfMine, warOfStaff, whyNoSilver, type Vita } from '../engine/conquest/vita';
import { overnight } from '../engine/conquest/after';
import { placeOf, sideOf, type Conquest } from '../engine/conquest/state';
import { general, the, TERM } from '../engine/conquest/legatus';
import { noOther, seatOf, toWin } from '../engine/conquest/rules';
import { avgStrength } from '../engine/campaign';
import { monthNews } from './accounts';
import { coins } from './coins';
import { Modal } from './common';
import { Campaign } from './conquest';
import { colours, pct } from './conquestKit';
import { WarMap } from './conquestMap';
import { play } from './sound';
import { store } from './store';
import './vitaWar.css';

/** He has gone back to his house, and the war waits: which one. */
let away: string | undefined;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const count = (n: number): string => WORDS[n] ?? String(n);
const Cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const left = (s: GameState): string => { const n = monthsLeft(s) - (s.vita?.owe ?? 0); /* those that wait behind a window have gone by on the map */ return n > 0 ? `${n} months left` : s.vita?.staff ? 'your service ends' : 'your command ends'; };
/** The war that can be his on the map: his own, or the one that he serves in. */
const warFor = (s: GameState) => warOfStaff(s) ?? warOfMine(s);

/** The war as it stands: is it on the map, and is he there? */
export const atMap = (s: GameState): boolean => !!s.vita && away !== s.vita.map.id && !s.gameOver;
const begin = (s: GameState): void => { if (!openWar(s)) return; away = undefined; play('battle'); store.commit(); };
/** On his own page, beside the army: the way to the map, for whoever wants it. */
export function MapWay({ s }: { s: GameState }) {
  const [ask, setAsk] = useState(false);
  if (s.vita) return <p class="vw-way">The war is on the map. <button class="linkish" onClick={() => { away = undefined; store.emit(); }}>Back to the war</button></p>;
  if (!warFor(s) || !offered(s)) return null;
  return <p class="vw-way"><button class={s.player.command ? 'linkish' : 'btn'} onClick={() => setAsk(true)}>{s.player.command ? 'Fight this war on the map' : 'Lead a column in this war'}</button>{ask && <Offer s={s} no={() => setAsk(false)} />}</p>;
}
/** What he is asked once, when a war becomes his. */
function Offer({ s, no }: { s: GameState; no: () => void }) {
  const t = terms(s); if (!t) return null;
  if (t.under) return <Modal onClose={no}><h2>A column of your own</h2>
    <p>{t.under} gives you {count(t.bands ?? 4)} bands in the war with {t.war}. You order those, and he orders the rest.</p>
    <dl class="vw-facts">
      <div><dt>A turn</dt><dd>{count(t.per)} months</dd></div>
      <div><dt>Your service</dt><dd>{t.months} months more</dd></div>
      <div><dt>A battle won</dt><dd>dignitas +{STAFF.win}, {STAFF_MOST} at the most</dd></div>
      <div><dt>A battle lost</dt><dd class="down">dignitas −{STAFF.lose}</dd></div>
      <div><dt>What he asks for, taken</dt><dd>his opinion +{STAFF.thanks}</dd></div>
      <div><dt>...and not taken</dt><dd class="down">his opinion −{STAFF.cold}</dd></div>
    </dl>
    <div class="vw-two"><button class="btn primary" data-first onClick={() => { no(); begin(s); }}>Take the column</button><button class="btn" onClick={no}>Serve at his table</button></div>
  </Modal>;
  const legions = s.player.command!.legions;
  return <Modal onClose={no}><h2>The war with {t.war}</h2>
    <p>{Cap(count(t.places))} places on a map, your {legions === 1 ? 'one legion' : `${count(legions)} legions`}, and their whole host.</p>
    <dl class="vw-facts">
      <div><dt>A turn</dt><dd>{count(t.per)} months</dd></div>
      <div><dt>Your command</dt><dd>{t.months} months more</dd></div>
      <div><dt>A battle today</dt><dd>{pct(t.p)} to win</dd></div>
      <div><dt>If it is lost</dt><dd class="down">dignitas −30</dd></div>
    </dl>
    <div class="vw-two"><button class="btn primary" data-first onClick={() => { no(); begin(s); }}>Fight it on the map</button><button class="btn" onClick={no}>Month by month</button></div>
    <p class="vw-small">You can leave the rest to your officers at any time.</p>
  </Modal>;
}

/** The months of a turn, by the same hand as the button that ends one. */
const month = (g: GameState): void => { endMonth(g, store.vote === 'unset' ? pledgeOf(g)?.stance ?? 'abstain' : store.vote); store.vote = 'unset'; };
const last = { said: '' };
/** What a battle on the map has done to his own purse and name: it stood in the top line, and nobody had said why (R848). */
export const spoilsSay = (money: number, dig: number): string => { const n = (x: number): string => `${x < 0 ? '−' : '+'}${Math.abs(Math.round(x)).toLocaleString('en-US')}`, l = [Math.round(money) ? `your plunder ${n(money)} denarii` : '', Math.round(dig) ? `dignitas ${n(dig)}` : ''].filter(Boolean); return l.length ? `From the battle: ${l.join(', ')}.` : ''; };
function pass(s: GameState): void {
  if (!s.vita || s.vita.owe <= 0 || s.vita.c.fight || s.pending.length || s.gameOver) return; // no letter from home is read in the middle of a battle
  const told = s.log[s.log.length - 1], n = passMonths(s, month); if (!n) return;
  const news = monthNews(s, told).filter((t) => t.length <= 96)[0];
  last.said = `${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}.${news ? ` ${news.replace(/([^.!?"])$/, '$1.')}` : ''}`;
}

export function VitaWar({ s }: { s: GameState }) {
  const v = openMap(s), asked = useRef<string | undefined>(undefined), w = warFor(s), want = store.prefs.wars ?? 'months';
  // a war has just become his, and he has said in the settings how he wants it
  const now = !v && !!w && want !== 'months' && !s.pending.length && !store.lastResult && !s.sflags[`vita_${w.id}`] && offered(s) && asked.current !== w.id;
  useEffect(() => { if (now && want === 'map') begin(s); });
  // an answer given to a window over the map lets the rest of the turn's months go by
  useEffect(() => { if (v && atMap(s) && v.owe > 0 && !v.c.fight && !s.pending.length && !store.lastResult) { pass(s); store.commit(); } });
  if (now && want === 'ask') return <Offer s={s} no={() => { asked.current = w!.id; if (!s.vita) s.sflags[`vita_${w!.id}`] = 'no'; store.commit(); }} />;
  if (!v || !atMap(s)) return null;
  return <OnMap s={s} v={v} key={v.map.id} />;
}

function OnMap({ s, v }: { s: GameState; v: Vita }) {
  useState(() => overnight(v.c)); // he left before the evening was answered: it has been
  const c = v.c, home = () => { away = v.map.id; store.commit(); };
  const keep = () => { const m0 = s.player.money, d0 = player(s).dignitas, got = settleUp(s); if (v.staff && got.length) last.said = `${got.join(', ')}.`; else if (got.length && player(s).alive) last.said = spoilsSay(s.player.money - m0, player(s).dignitas - d0); turnOver(s); if (s.vita) pass(s); store.commit(); };
  const rest = () => store.ask({ title: 'Leave the rest to your officers?', text: `The war goes on month by month from where it stands. This map is put away for good.`, yes: 'Leave it to them', no: 'Stay', run: () => { leaveRest(s); play('click'); store.commit(); } });
  const pay = () => { if (sendSilver(s)) { play('coin'); store.commit(); } }, whyNot = whyNoSilver(s);
  const him = sideOf(c, 1);
  if (v.staff) {
    const giveUp = () => store.ask({ title: 'Give up your column?', text: 'You ride back to the general\'s tent. You cannot take a column in this war again.', yes: 'Give it up', no: 'Stay', run: () => { leaveRest(s); play('click'); store.commit(); } });
    return <Campaign c={c} leave={home} again={home} life={{ keep, left: left(s), say: last.said,
      bar: <><i class="vw-br" aria-hidden="true" /><span class="vw-wish">{wish(c)}</span><button class="linkish vw-rest" onClick={giveUp}>Give up your column</button></>,
      menu: (shut, settings) => <Modal onClose={shut}><h2>{v.map.name}</h2><div class="cq-menu">
        <ol class="cq-rules"><li>You order your own column. {general(c)} orders the rest.</li><li>He and his men march when you have ended your turn.</li><li>One march a turn, and a turn is {count(PER)} months.</li><li>Your place may be beside him, or behind their lines.</li><li>If your column is destroyed, he makes it up once.</li></ol>
        <button class="btn primary" data-first onClick={shut}>Go on</button><button class="btn" onClick={() => { shut(); home(); }}>Go home, the war waits</button>
        <button class="btn" onClick={() => { shut(); giveUp(); }}>Give up your column</button><button class="btn" onClick={settings}>Settings</button>
      </div></Modal>,
      end: <Served s={s} v={v} /> }} />;
  }
  return <Campaign c={c} leave={home} again={home} life={{
    keep, left: left(s), say: last.said,
    bar: <><i class="vw-br" aria-hidden="true" /><button class="linkish vw-pay" disabled={!!whyNot} title={whyNot} onClick={pay}>One silver from your chest, {coins(DENARII)}</button><button class="linkish vw-rest" onClick={rest}>Leave the rest to your officers</button></>,
    menu: (shut, settings) => <Modal onClose={shut}><h2>{v.map.name}</h2><div class="cq-menu">
      <ol class="cq-rules"><li>One march a turn, and a turn is {count(PER)} months.</li><li>Walls: storm them the turn after you come, or starve them.</li><li>No road of your own towns behind you: your men starve.</li><li>What he means to do, nobody shows you.</li><li>You win with {toWin(c)} places, {placeOf(c, seatOf(c, 1)).name} among them.</li><li>Only ground never held before brings plunder and dignitas.</li></ol>
      <button class="btn primary" data-first onClick={shut}>Go on</button>
      <button class="btn" onClick={() => { shut(); home(); }}>Go home, the war waits</button>
      <button class="btn" disabled={!!whyNot} title={whyNot} onClick={pay}>One silver from your chest, {coins(DENARII)}</button>
      <button class="btn" onClick={() => { shut(); rest(); }}>Leave the rest to your officers</button>
      <button class="btn" onClick={settings}>Settings</button>
    </div></Modal>,
    end: <Last s={s} v={v} him={him.name} />,
  }} />;
}
/** What the general wants of him now, and how long he will wait. */
const wish = (c: Conquest): string => { const w = c.column?.want; if (!w) return `${general(c)} asks nothing of you yet`; const n = w.until - c.turn + 1; return `${general(c)} wants ${the(placeOf(c, w.at).name)}: ${n >= TERM ? count(TERM) : count(n)} ${n === 1 ? 'turn' : 'turns'} left`; };
/** A war that he served in is over: what his own column did in it. */
function Served({ s, v }: { s: GameState; v: Vita }) {
  const c = v.c, k = c.column!, won = c.won === 0, top = useRef<HTMLDivElement>(null); useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const facts: [string, string, boolean?][] = [['Your battles won', `${k.won} of ${k.won + k.lost}`], ['The whole army\'s', `${c.tally.won} of ${c.tally.won + c.tally.lost}`], [`What ${general(c)} asked for`, `${k.kept} of ${k.kept + k.failed}`], ['Dignitas so far', `${v.glory >= 0 ? '+' : ''}${String(v.glory).replace('-', '−')}`, v.glory < 0]];
  const go = () => { const t = finishWar(s); last.said = ''; if (t) store.lastResult = { title: `The ${v.staff!.free ? 'war' : 'season'} is ${won ? 'won' : 'lost'}`, text: t }; play(won ? 'victory' : 'defeat'); store.commit(); };
  return <div class="cq cq-over" style={colours(v.map, 0)} data-won={won ? 'yes' : 'no'} ref={top}><WarMap c={c} quiet />
    <div class="cq-last"><h1>{won ? 'The field is Rome\'s' : 'The field is theirs'}</h1><dl class="cq-sum">{facts.map(([a, x, bad]) => <div key={a}><dt>{a}</dt><dd class={bad ? 'down' : ''}>{x}</dd></div>)}</dl>
      <div class="row"><button class="btn primary" data-first data-back onClick={go}>Back to your life</button></div></div></div>;
}
/** The war as it was decided on the map, and what it has brought him. */
function Last({ s, v, him }: { s: GameState; v: Vita; him: string }) {
  const c = v.c, won = c.won === 0, w = s.world.wars.find((x) => x.id === v.war), cmd = s.player.command, top = useRef<HTMLDivElement>(null), n = (x: number) => String(Math.round(x)).replace('-', '−'), great = !!w?.hist;
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const glory = v.glory - (!won && !great ? Math.min(30, player(s).dignitas) : 0), months = absMonth(s) - v.from;
  const facts: [string, string, boolean?][] = [['Battles won', `${c.tally.won} of ${c.tally.won + c.tally.lost}`], ['Dignitas', `${glory >= 0 ? '+' : ''}${n(glory)}`, glory < 0], ['Plunder', coins(Math.max(0, v.loot))], ['Men in the ranks', cmd ? pct(avgStrength(cmd) / 100) : 'none'], ['Months', n(Math.max(0, months))]];
  const go = () => { finishWar(s); last.said = ''; play(won ? 'victory' : 'defeat'); store.commit(); };
  return <div class="cq cq-over" style={colours(v.map, 0)} data-won={won ? 'yes' : 'no'} ref={top}>
    <WarMap c={c} quiet />
    <div class="cq-last"><h1>{won ? great ? 'The field is yours' : 'The war is won' : great ? 'The field is his' : 'The war is lost'}</h1>
      <p>{c.how === 'terms' ? great ? `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} gathered every man for one last battle.` : `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} asked for peace, and you granted it.` : c.how === 'army' ? won ? `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} no army left.` : noOther(c, 0) : `${placeOf(c, seatOf(c, won ? 1 : 0)).name} has fallen.`}{great ? won ? c.how === 'terms' ? '' : ' One day of this war is still to come.' : ' The war goes on without a line to hold.' : ''}</p>
      <dl class="cq-sum">{facts.map(([k, x, bad]) => <div key={k}><dt>{k}</dt><dd class={bad ? 'down' : ''}>{x}</dd></div>)}</dl>
      {v.fallen.length > 0 && <p>Fallen: {v.fallen.join(', ')}.</p>}
      <div class="row"><button class="btn primary" data-first data-back onClick={go}>Back to your life</button></div></div>
  </div>;
}
