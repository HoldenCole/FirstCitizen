// A war of his life on the map of Conquest (R742, engine/conquest/vita.ts): the offer at its start, the map with his own end and
// menu, and the way home. The map is Conquest's own (ui/conquest.tsx); what is his is said here. Loaded with the game, shown
// only while his war is on the map and he is at it.
import { useEffect, useRef, useState } from 'preact/hooks';
import { absMonth } from '../engine/courts';
import { yearLabel, player } from '../engine/util';
import { endMonth, type GameState } from '../engine/game';
import { pledgeOf } from '../engine/bonds';
import { monthsFor } from '../data/world';
import { DENARII, finishWar, leaveRest, monthsLeft, offered, openMap, openWar, passMonths, PER, sendSilver, settleUp, terms, turnOver, warOfMine, whyNoSilver, type Vita } from '../engine/conquest/vita';
import { overnight } from '../engine/conquest/after';
import { placeOf, sideOf } from '../engine/conquest/state';
import { seatOf, toWin } from '../engine/conquest/rules';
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
const left = (s: GameState): string => { const n = monthsLeft(s); return n > 0 ? `${n} months left` : 'your command ends'; };

/** The war as it stands: is it on the map, and is he there? */
export const atMap = (s: GameState): boolean => !!s.vita && away !== s.vita.map.id && !s.gameOver;
const begin = (s: GameState): void => { if (!openWar(s)) return; away = undefined; play('battle'); store.commit(); };
/** On his own page, beside the army: the way to the map, for whoever wants it. */
export function MapWay({ s }: { s: GameState }) {
  const [ask, setAsk] = useState(false);
  if (s.vita) return <p class="vw-way">The war is on the map. <button class="linkish" onClick={() => { away = undefined; store.emit(); }}>Back to the war</button></p>;
  if (!warOfMine(s) || !offered(s)) return null;
  return <p class="vw-way"><button class="linkish" onClick={() => setAsk(true)}>Fight this war on the map</button>{ask && <Offer s={s} no={() => setAsk(false)} />}</p>;
}
/** What he is asked once, when a war becomes his. */
function Offer({ s, no }: { s: GameState; no: () => void }) {
  const t = terms(s); if (!t) return null;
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
function pass(s: GameState): void {
  if (!s.vita || s.vita.owe <= 0 || s.pending.length || s.gameOver) return;
  const told = s.log[s.log.length - 1], n = passMonths(s, month); if (!n) return;
  const news = monthNews(s, told).filter((t) => t.length <= 96)[0];
  last.said = `${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}.${news ? ` ${news.replace(/([^.!?"])$/, '$1.')}` : ''}`;
}

export function VitaWar({ s }: { s: GameState }) {
  const v = openMap(s), asked = useRef<string | undefined>(undefined), w = warOfMine(s), want = store.prefs.wars ?? 'months';
  // a war has just become his, and he has said in the settings how he wants it
  const now = !v && !!w && want !== 'months' && !s.pending.length && !store.lastResult && !s.sflags[`vita_${w.id}`] && offered(s) && asked.current !== w.id;
  useEffect(() => { if (now && want === 'map') begin(s); });
  // an answer given to a window over the map lets the rest of the turn's months go by
  useEffect(() => { if (v && atMap(s) && v.owe > 0 && !s.pending.length && !store.lastResult) { pass(s); store.commit(); } });
  if (now && want === 'ask') return <Offer s={s} no={() => { asked.current = w!.id; if (!s.vita) s.sflags[`vita_${w!.id}`] = 'no'; store.commit(); }} />;
  if (!v || !atMap(s)) return null;
  return <OnMap s={s} v={v} key={v.map.id} />;
}

function OnMap({ s, v }: { s: GameState; v: Vita }) {
  useState(() => overnight(v.c)); // he left before the evening was answered: it has been
  const c = v.c, home = () => { away = v.map.id; store.commit(); };
  const keep = () => { settleUp(s); turnOver(s); if (s.vita) pass(s); store.commit(); };
  const rest = () => store.ask({ title: 'Leave the rest to your officers?', text: `The war goes on month by month from where it stands. This map is put away for good.`, yes: 'Leave it to them', no: 'Stay', run: () => { leaveRest(s); play('click'); store.commit(); } });
  const pay = () => { if (sendSilver(s)) { play('coin'); store.commit(); } }, whyNot = whyNoSilver(s);
  const him = sideOf(c, 1);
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
      <p>{c.how === 'terms' ? great ? `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} gathered every man for one last battle.` : `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} asked for peace, and you granted it.` : c.how === 'army' ? won ? `${him} ${/s$|^The /.test(him) ? 'have' : 'has'} no army left.` : 'You have no army left, and no silver for another.' : `${placeOf(c, seatOf(c, won ? 1 : 0)).name} has fallen.`}{great ? won ? c.how === 'terms' ? '' : ' One day of this war is still to come.' : ' The war goes on without a line to hold.' : ''}</p>
      <dl class="cq-sum">{facts.map(([k, x, bad]) => <div key={k}><dt>{k}</dt><dd class={bad ? 'down' : ''}>{x}</dd></div>)}</dl>
      {v.fallen.length > 0 && <p>Fallen: {v.fallen.join(', ')}.</p>}
      <div class="row"><button class="btn primary" data-first data-back onClick={go}>Back to your life</button></div></div>
  </div>;
}
