// The World tab: the map of the known world and the peoples beyond the frontier, each as the player meets it: a king
// with a name and a reign, a court that knows (or does not know) his name, a guest-friend, the news from its borders.
import { stopped } from './logFold';
import { useEffect, useState } from 'preact/hooks';
import { store } from './store';
import type { GameState, LogEntry } from '../engine/types';
import { WorldMap, houseYear, pinLine, rulerLine, type MapFrame } from './map';
import { placeOf } from '../engine/place';
import { prosperityWord, provState } from '../engine/provstate';
import { newsKeys } from './newsKeys'; // which power a line or a battle speaks of (R515)
import { bordersIn, civicPower, nameIn, noteOf, POWER_DEFS, rulerIn, seatIn, sketchIn, type PowerDef, type Stance } from '../data/powers';
import { POWERS } from '../data/mapRegions';
import { PROVINCES, isRomanIn, monthsFor, provinceNameIn } from '../data/world';
import { warPlace } from './mapTemper';
import { atWarWithRome, attitudeWord, foreignView, mightWord, powersNow, regardWord, rulerNow, warAgainst } from '../engine/foreignState';
import { ACTIONS, actionBlocked, actionShown, type ActionDef } from '../engine/actions';
import { yearLabel } from '../engine/util';
import { runAction } from './panels';
import { foreignWarLine, warsOf } from '../engine/foreignWars';
import { bondCard, bondsOf, partnerOf } from '../engine/foreignBonds';
import { houseInBond } from '../engine/nuptiaeRegum';
import { LETTER_GAP, letterGift } from '../engine/abroad';
import { inheritedTie } from '../engine/tieAbroad';
import { peaceOf } from '../engine/foreign';
import { footingNow, paxLine } from '../engine/paxSenatus';
import { Bar, Section } from './common';
import { Sign } from './signs';
import { coinSvg } from './coinSvg';
import { rulerCoin } from './foreignCoin';
import { Lexed } from './lexicon';
import { describeExterus, exteriOf, fateWords, friendRecord, isHouseFriend, isWoman, livesAbroad, noteTold } from '../engine/exteri';
import { friendWhere, letterLine } from '../engine/cursus'; // R507: how long a letter takes to reach each
import { amicusChoices, standingLine } from '../engine/amiciExteri';
import type { Exterus } from '../engine/types';
import { FIRST_CONTACT, knownToRome } from '../data/firstContact';
import { FOREIGN_NEWS } from '../data/foreignNews';

/** Rome's footing with a power, in words. */
const FOOTING: Record<Stance, string> = {
  ally: 'an ally of the Roman people', client: 'a client of Rome', friend: 'a friend of the Roman people', neutral: 'bound to Rome by no treaty',
  wary: 'at an uneasy peace with Rome', hostile: 'hostile to Rome', war: 'at war with Rome',
};
const KIND: Record<PowerDef['kind'], string> = { kingdom: 'a kingdom', empire: 'an empire', tribes: 'a people of many chiefs', city: 'a city', league: 'a league' };

const colourOf = (id: string): string => POWERS[id]?.[1] ?? '#8a7a6a';
const strip = (t: string): string => t.replace(/^the /, '');
const queenly = (title: string): string => title.replace(/King/g, 'Queen').replace(/king/g, 'queen');
/** The Roman provinces this power borders, as they stand this year. */
const romanBorders = (s: GameState, def: PowerDef): string[] => bordersIn(def, s.year).filter((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], s.year));
const isNeighbour = (s: GameState, def: PowerDef): boolean => romanBorders(s, def).length > 0;
const capFirst = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const listed = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** The goods of a people as traders name them: without the sources some of the data cites in brackets. */
export const tradersGoods = (def: PowerDef): string[] => def.goods.map((g) => g.replace(/\s*\([^)]*\d[^)]*\)/g, '').trim()).filter(Boolean);
/** A chip for a people known in Rome only by hearsay: hollow and dashed, as the map draws them without borders. */
const HEARSAY_CHIP = { background: 'transparent', border: '1px dashed #a09080' };
const HEARSAY_INK = 'var(--ink-2)';

/** What the World tab's card tells of a power this year (R463). Once Rome knows them (data/firstContact.ts knownToRome:
 *  met, or the meeting told): their ruler, their mind to Rome, their strength, their wars and their bonds. Before, only
 *  what traders say: their chief town and the goods that come from their land, under the people's own name, with no
 *  ruler's name, no word of their mind to Rome, of their strength or of their wars, and nothing of when Rome will meet
 *  them. Pure, for the tests. */
export interface CardData {
  known: boolean;
  /** the map's name for a people Rome knows, the people as traders name them for one it does not */
  name: string;
  /** the line under the name */
  sub: string;
  ruler?: string;
  attitude?: number;
  might?: number;
  wars: string[];
  bonds: string[];
  /** while Rome does not know them: what traders say */
  traders?: string;
}
export function cardData(s: GameState, id: string): CardData {
  const def = POWER_DEFS[id];
  const seat = seatIn(def, s.year).name;
  if (!knownToRome(s, id)) {
    const rumour = FIRST_CONTACT[id]?.rumour;
    return {
      known: false, name: capFirst(def.people), wars: [], bonds: [],
      sub: rumour ? `Known in Rome only by hearsay: ${rumour}, as the traders call them.` : 'Known in Rome only by hearsay.',
      traders: `Traders who have been among them tell of ${def.kind === 'tribes' ? 'a chief place' : 'a chief town'} called ${seat}, and of what comes from their land: ${listed(tradersGoods(def))}.`,
    };
  }
  const f = foreignView(s, id);
  return {
    known: true, name: nameIn(def, s.year),
    sub: `${capFirst(def.people)}: ${KIND[def.kind]}, ${def.kind === 'tribes' ? 'whose chief place is' : 'ruled from'} ${seat}.`,
    ruler: rulerNow(s, id), attitude: f?.attitude, might: f?.might,
    wars: warsOf(s, id).map((w) => foreignWarLine(s, w, id)),
    bonds: bondsShown(s, id).map((b) => b.text),
  };
}

/** A power's bonds as its card shows them this year: only those with a court Rome knows (R461's rule: the card does not
 *  name a court Rome has not met; Round 474), each with the house's part in it, a wedding gift or a speech in the
 *  Senate (engine/nuptiaeRegum.ts). Pure. */
export function bondsShown(s: GameState, id: string): { id: string; text: string }[] {
  return bondsOf(s, id).filter((b) => knownToRome(s, partnerOf(b, id))).map((b) => {
    const card = bondCard(b, id, s.year), h = houseInBond(s, b.id);
    return { id: b.id, text: h ? `${card} ${h}` : card };
  });
}

/** Whether a line speaks of this power, by newsKeys. */
const speaksOf = (def: PowerDef, l: LogEntry): boolean => {
  const { keys, longer } = newsKeys(def, l.year);
  const text = longer.reduce((t, x) => t.split(x).join(''), l.text);
  return keys.some((k) => text.includes(k));
};

/** The last few lines of the annals that speak of this power or its people, newest first. */
function newsOf(s: GameState, def: PowerDef, n = 5): LogEntry[] {
  const about = (l: LogEntry): boolean => {
    if (l.year < def.from - 1 || (def.to !== undefined && l.year > def.to + 1)) return false; // not in its own years
    return speaksOf(def, l);
  };
  const out: LogEntry[] = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) if (about(s.log[i])) out.push(s.log[i]);
  return out;
}

/** The dated lines of the wars of kings among themselves (data/foreignNews.ts, party 'kings'): an old save filed them as
 *  war news before R461 filed them as world news, and the strip reads them under either. */
const KINGS_WARS = new Set(FOREIGN_NEWS.filter((n) => n.kind === 'war' && n.party === 'kings').flatMap((n) => [n.text, n.rumour ?? '']).filter(Boolean));
/** The words of a great event beyond the frontier: a war between kings, a city taken, an army beaten, a peace bought. */
const GREAT = /\b(?:wars?|marche[sd]? (?:on|against|into)|besieg\w*|sieges?|sack(?:s|ed)?|razed|destroy\w*|taken|took|captur\w*|falls?|fallen|fell|beat(?:s|en)?|defeat\w*|rout(?:s|ed)?|slain|killed|battles?|invad\w*|storm(?:s|ed)?|risen|revolt\w*|rebel\w*|conquer\w*|overr(?:an|un)|massacre\w*)\b/i;
/** The words of a court's own turn: a king dead, a new king on the throne. */
const TURN = /\b(?:dies|dead|died|death|succeeds?|succeeded|throne|crowned|heir|murdered|poisoned|deposed|no more|no longer)\b/i;
/** The commonest line of a year and the least: envoys given audience by the Senate or by Caesar (engine/foreign.ts
 *  heardWithout and envoyYear) and sent home with an answer. */
const ENVOYS = /\b(?:envoys?|embass(?:y|ies))\b/i;
const AUDIENCE = /\b(?:heard?|hears|audience|answers?|answered|guest-house|waited|wait their turn|came and went|morning callers|among the senators|long road)\b/i;
/** How high a line of the year stands on the World tab's strip (R463, after R461's defect J1): the great events first, a
 *  war of kings, a city taken, a king beaten (3; a dated war line of data/foreignNews.ts always); then a court's own turn,
 *  a king dead or crowned, a first meeting with Rome, a dated line of politics (2); then the rest (1); and last the
 *  envoys heard in Rome (0), which a year of Caesar's audiences would otherwise fill the strip with. On the entry's text
 *  alone, so it holds for every module that logs world news. */
export function newsWeight(l: LogEntry): number {
  const dated = FOREIGN_NEWS.find((n) => n.text === l.text || n.rumour === l.text || n.retold?.yours === l.text || n.retold?.other === l.text);
  if (dated) return dated.kind === 'war' ? 3 : 2;
  if (Object.values(FIRST_CONTACT).some((c) => c.how === l.text)) return 2;
  if (GREAT.test(l.text)) return 3;
  if (ENVOYS.test(l.text) && AUDIENCE.test(l.text)) return 0;
  return TURN.test(l.text) ? 2 : 1;
}

/** The last twelve months' news from beyond the frontier, the weightiest first (newsWeight) and the newest first among
 *  equals, each with the people it speaks of: the strip under the map, where a click opens that people's card. */
export function yearNews(s: GameState, list: PowerDef[], n = 6): { def: PowerDef; l: LogEntry }[] {
  const since = s.year * 12 + s.month - 11;
  const out: { def: PowerDef; l: LogEntry; w: number; i: number }[] = [];
  for (let i = s.log.length - 1; i >= 0; i--) {
    const l = s.log[i];
    if (l.year * 12 + l.month < since) break;
    if (l.kind !== 'world' && !(l.kind === 'war' && KINGS_WARS.has(l.text))) continue;
    // the people named first in the line is the one it is about (a longer name of another power struck out first, and
    // a name two powers share that year read as neither's: newsKeys)
    const hit = list.map((d) => {
      const { keys, longer } = newsKeys(d, l.year);
      const text = longer.reduce((t, x) => t.split(x).join(' '.repeat(x.length)), l.text);
      return { d, at: Math.min(...keys.map((k) => { const j = text.indexOf(k); return j < 0 ? Infinity : j; })) };
    }).filter((x) => x.at < Infinity).sort((a, b) => a.at - b.at)[0];
    if (hit) out.push({ def: hit.d, l, w: newsWeight(l), i });
  }
  return out.sort((a, b) => b.w - a.w || b.i - a.i).slice(0, n).map(({ def, l }) => ({ def, l }));
}

/** The powers of this year: those Rome knows first, Rome's neighbours first among them, then the strongest; the peoples
 *  known only by hearsay last (R463). */
export function peoples(s: GameState): PowerDef[] {
  return powersNow(s).slice().sort((a, b) => Number(knownToRome(s, b.id)) - Number(knownToRome(s, a.id)) || Number(isNeighbour(s, b)) - Number(isNeighbour(s, a)) || (foreignView(s, b.id)?.might ?? 0) - (foreignView(s, a.id)?.might ?? 0));
}

/** The power the tab opens on: Parthia or Persia while they stand and Rome knows them, else the strongest neighbour, else
 *  the first people Rome knows. */
export function defaultPower(s: GameState, list: PowerDef[]): string | undefined {
  const known = list.filter((d) => knownToRome(s, d.id));
  const east = known.find((d) => d.id === 'persia') ?? known.find((d) => d.id === 'parthia');
  if (east) return east.id;
  const near = known.filter((d) => isNeighbour(s, d));
  return (near[0] ?? known[0] ?? list[0])?.id;
}

/** −100…100 as a bar that grows from the middle: right and green for friendship, left and red for enmity. */
/** How a ruler's years are counted on his card, by his title: a king reigns, a general commands, a chief leads, and a
 *  magistrate, ethnarch or high priest holds office ("Viriathus, chief · reigning since 147 BC" read wrongly). */
export const sinceWord = (title: string): string =>
  (/king|queen/i.test(title) ? 'reigning since' : /general/i.test(title) ? 'in command since' : /chief/i.test(title) ? 'leading them since' : 'in office since');

/** Their mind to Rome in words. While they fight Rome there is one word for it, whatever they thought of us last year. */
export const mindWord = (s: GameState, id: string, a: number): string => (fightsRome(s, id) ? 'enemies of Rome while the war lasts' : attitudeWord(a));
export const fightsRome = (s: GameState, id: string): boolean => atWarWithRome(s, id) || footingNow(s, POWER_DEFS[id]) === 'war';

function AttitudeBar({ a }: { a: number }) {
  const c = a >= 10 ? 'var(--green)' : a <= -10 ? 'var(--red-2)' : 'var(--gold)';
  const w = Math.max(1.5, Math.min(50, Math.abs(a) / 2));
  return <div class="bar world-att"><span style={{ left: a < 0 ? `${50 - w}%` : '50%', width: `${w}%`, background: c }} /></div>;
}

/** Why an abroad action cannot be done with this power now, or null. */
function abroadBlocked(s: GameState, a: ActionDef, def: PowerDef): string | null {
  const why = actionBlocked(s, a);
  if (why) return why;
  if (!a.arg) return null;
  const opt = a.arg.options(s).find((o) => o.value === def.id);
  if (!opt) return `Not open with ${def.name} now.`;
  return opt.disabled ?? null;
}

/** The card of a people Rome knows only by hearsay (R463): its name dim, what traders say of its chief town and its goods,
 *  and nothing else: no ruler, no mind to Rome, no strength, no wars, no dealings and no news (cardData). */
function HearsayCard({ s, def }: { s: GameState; def: PowerDef }) {
  const c = cardData(s, def.id);
  return (
    <div class="card world-power">
      <h3 style={{ color: HEARSAY_INK }}><i class="world-chip" style={HEARSAY_CHIP} /> <i>{c.name}</i></h3>
      <p class="small muted world-sub">{c.sub}</p>
      <p class="world-sketch">{c.traders}</p>
      <p class="small muted">No ruler's name has reached Rome, no word of their mind to Rome, of their strength or of their wars: Rome learns those when it first deals with them.</p>
    </div>
  );
}

/** "171–167 BC", "AD 19–38", "4 BC–AD 6", or the one year. */
export function reignSpan(from: number, to: number): string {
  if (from === to) return yearLabel(from);
  if (to < 0) return `${-from}–${-to} BC`;
  if (from > 0) return `AD ${from}–${to}`;
  return `${yearLabel(from)}–${yearLabel(to)}`;
}

/** The rulers whose reigns are over, newest first, each with what the writers remember of him (the notes in
 *  data/powers*.ts, R485). Only reigns already ended, so the card still tells no future. */
export function pastRulers(s: GameState, def: PowerDef): { name: string; title?: string; span: string; note?: string }[] {
  return def.rulers.filter((r) => r.to < s.year).reverse()
    .map((r) => ({ name: r.name, title: r.title ?? (r.queen ? queenly(def.title) : undefined), span: reignSpan(r.from, r.to), note: noteOf(s, r) }));
}

/** The rulers before this one, folded: a long-lived kingdom has a long list. */
function PastRulers({ s, def }: { s: GameState; def: PowerDef }) {
  const past = pastRulers(s, def);
  if (!past.length) return null;
  return (
    <details class="world-past small">
      <summary>Their {civicPower(def) ? 'leaders' : 'rulers'} before ({past.length})</summary>
      {past.map((r, i) => (
        <p key={i}><b>{r.name}</b>{r.title ? `, ${r.title}` : ''} <span class="muted">({r.span})</span>{r.note ? `: ${r.note}` : ''}</p>
      ))}
    </details>
  );
}

function PowerCard({ s, def }: { s: GameState; def: PowerDef }) {
  if (!knownToRome(s, def.id)) return <HearsayCard s={s} def={def} />;
  const f = foreignView(s, def.id)!;
  const ruler = rulerNow(s, def.id);
  const reign = rulerIn(def, s.year, s.month);
  const own = reign && reign.name === ruler ? reign : undefined;
  // his head as it was struck on coins, his own or Rome's (src/ui/foreignCoin.ts, R486)
  const coin = rulerCoin(def, ruler, s.year);
  const war = atWarWithRome(s, def.id);
  // the war's own name: under the power's name, a great war of history fought against it ("Hannibal of Carthage"), or
  // the war it fights in beside Rome's enemy (a dated ally, or a king who went over: engine/foreignState.ts)
  const warName = warAgainst(s, def.id)?.name;
  const wars = warsOf(s, def.id); // with its neighbours (engine/foreignWars.ts)
  const borders = romanBorders(s, def);
  const news = newsOf(s, def);
  // a Roman abroad's own doings, and the consul's (or Caesar's) motions of war and friendship (engine/bellum.ts)
  const acts = ACTIONS.filter((a) => (a.id.startsWith('abroad_') || a.id === 'bellum_indicere' || a.id === 'amicitia_renew') && actionShown(s, a));
  const tie = inheritedTie(s)?.power === def.id;
  // your dealings with the court beyond its regard: a letter lately sent, an embassy there now
  const wrote = s.flags[`abroadLetter_${def.id}`];
  const ago = wrote !== undefined ? s.stats.monthsPlayed - wrote : undefined;
  const peace = peaceOf(s, def.id);
  // the dated footing, unless this game has ended that war (a peace on record, its last battle won, or the war lost), and
  // the peace on record while it holds (engine/paxSenatus.ts, R448)
  const footing = footingNow(s, def);
  const pax = war ? '' : paxLine(s, def.id);
  const peaceLine = peace ? `Your house gave them peace in ${yearLabel(peace.year)}: ${peace.kind === 'easy' ? 'easy terms, and they kept what was theirs' : 'hard terms, hostages and tribute'} (${peace.mine ? 'your own peace' : `granted by ${peace.by}`})` : '';
  const dealings = [peaceLine, ago !== undefined && ago < LETTER_GAP ? `You wrote to them ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}` : '', s.sflags.abroadMission === def.id ? 'you are on an embassy there now' : ''].filter(Boolean);
  const seen = new Set<string>();
  return (
    <div class="card world-power">
      <h3><i class="world-chip" style={{ background: colourOf(def.id) }} /> {nameIn(def, s.year)}</h3>
      <p class="small muted world-sub">{def.people[0].toUpperCase() + def.people.slice(1)}: {KIND[def.kind]}, {def.kind === 'tribes' ? 'whose chief place is' : 'ruled from'} {seatIn(def, s.year).name}.</p>
      <div class={`world-ruler${coin ? ' with-coin' : ''}`}>
        {coin && <div class="portrait coin world-coin" title={coin.title} dangerouslySetInnerHTML={{ __html: coinSvg(coin.spec, 56) }} />}
        <div>
        {ruler ? (
          <>
            <b>{ruler}</b>, {own?.queen ? queenly(own.title ?? def.title) : own?.title ?? def.title}
            {/* what is known in Rome this year: since when he reigns, not when or how his reign will end */}
            {own && <span class="muted"> · {sinceWord(own.title ?? def.title)} {yearLabel(own.from)}</span>}
            {!own && <span class="muted"> · not in the lists of kings you were taught</span>}
          </>
        ) : <span class="muted">{civicPower(def) ? 'No one man rules them this year: their council speaks for them.' : def.kind === 'tribes' || def.kind === 'league' ? 'No one man rules them this year: their chiefs speak for them.' : `The name of their ${def.title} this year has not reached Rome.`}</span>}
        </div>
      </div>
      <div class="world-stats">
        <div class="world-stat"><span>Rome's footing</span><b class={war ? 'bad' : ''}>{war ? FOOTING.war : FOOTING[footing]}</b></div>
        <div class="world-stat" data-tip="How they feel about Rome, from −100 (war to the knife) to +100 (friends and allies)."><span>Their mind to Rome</span>{fightsRome(s, def.id) ? <b class="bad">{mindWord(s, def.id, f.attitude)}</b> : <><AttitudeBar a={f.attitude} /><b>{attitudeWord(f.attitude)} ({f.attitude > 0 ? '+' : f.attitude < 0 ? '−' : ''}{Math.abs(Math.round(f.attitude))})</b></>}</div>
        <div class="world-stat" data-tip="Their strength in the field and at home, 0–100."><span>Strength</span><Bar value={f.might} /><b>{mightWord(f.might)} ({Math.round(f.might)})</b></div>
        <div class="world-stat" data-tip="What their court thinks of you, from −100 to +100: letters, gifts, embassies and old debts move it."><span>Their court and you</span><b>{regardWord(f.you)}{f.you !== undefined ? ` (${f.you > 0 ? '+' : f.you < 0 ? '−' : ''}${Math.abs(Math.round(f.you))})` : ''}{f.friend ? <> Your guest-friend there: {f.friend}{fateNote(s, def.id, f.friend)}.</> : null}{tie ? <span class="muted"> An old tie of your house, which came to you with its name.</span> : null}</b></div>
        <div class="world-stat"><span>War</span><b class={war || footing === 'war' ? 'bad' : ''}>{war ? `At war with Rome: ${warName ?? 'the legions are in the field'}` : footing === 'war' ? 'At war with Rome, beyond any province' : pax || 'At peace with Rome'}</b></div>
        <div class="world-stat"><span>Borders</span><b>{borders.length ? borders.map((b) => provinceNameIn(b, s.year)).join(', ') : 'no Roman province'}</b></div>
      </div>
      {wars.map((w) => <p class="small world-war" key={w.id}><Sign name="swords" size={14} /> {foreignWarLine(s, w, def.id)}</p>)}
      {/* its kin and sworn allies this year (engine/foreignBonds.ts) */}
      {bondsShown(s, def.id).map((b) => <p class="small world-bond" key={b.id}><span style={{ color: '#b8892d' }}>◆</span> {b.text}</p>)}
      {dealings.length > 0 && <p class="small muted">{dealings.join('; ')}.</p>}
      {exteriOf(s, def.id).length > 0 && <p class="small world-known-line">Known to your house here: {exteriOf(s, def.id).map((x) => x.name).join(', ')}.</p>}
      <p class="world-sketch">{sketchIn(def, s.year, s)}</p>
      <dl class="world-facts small">
        <dt>Gods</dt><dd>{def.gods}</dd>
        <dt>Goods</dt><dd>{tradersGoods(def).join('; ')}</dd>
        <dt>Armies</dt><dd>{def.army}</dd>
      </dl>
      <PastRulers s={s} def={def} />
      {acts.length > 0 && (
        <div class="world-acts">
          <h4>What you can do</h4>
          {acts.map((a) => {
            const why = abroadBlocked(s, a, def);
            const odds = a.odds?.(s, def.id);
            // a letter's gift is the court's own (by its might), so the action has no single cost
            const cost = a.id === 'abroad_letter' ? letterGift(s, def.id) : a.cost?.(s) ?? 0;
            return (
              <div key={a.id} class="world-act">
                <button class="btn small" disabled={!!why} data-tip={a.desc} onClick={() => runAction(s, a, def.id)}>{a.name}</button>
                <span class="small muted">{why ?? [a.desc, cost > 0 ? `${a.id === 'abroad_letter' ? 'a gift of ' : ''}${cost.toLocaleString()} denarii` : '', odds !== undefined ? `${Math.round(odds * 100)}% chance` : ''].filter(Boolean).join(' · ')}</span>
              </div>
            );
          })}
        </div>
      )}
      <h4>News from {nameIn(def, s.year) === def.name && strip(def.name) === def.name ? def.name : def.people}</h4>
      {news.length ? news.map((l, i) => (
        <div key={i} class={`log-entry ${l.kind}`}><span class="d">{monthsFor(l.year)[l.month]?.slice(0, 3)} {yearLabel(l.year)}</span><Lexed text={stopped(l.text)} year={l.year} seen={seen} /></div>
      )) : <p class="small muted">No word of them has reached you lately.</p>}
    </div>
  );
}

/** R510: what became of a guest-friend, after his name ("; died in 6 BC"), as the map's hover and the list below write it:
 *  a dead friend keeps his place at his court until his heir's letter comes. Empty while he lives. */
const fateNote = (s: GameState, power: string, name: string): string => { const w = fateWords(s, power, name); return w ? `; ${w}` : ''; };

/** R507: how long a letter takes to reach one the house knows abroad, now and in the other season (engine/cursus.ts
 *  letterLine), from where the head of the house is. Nothing for a people gone from the map; R510: nor for a man who is
 *  dead, gone for good, or under your own roof (engine/exteri.ts livesAbroad). */
export function LetterTime({ s, power, name, she }: { s: GameState; power: string; name: string; she?: boolean }) {
  const d = POWER_DEFS[power];
  const at = d && !s.foreign?.[power]?.gone && livesAbroad(s, power, name) ? friendWhere(power, name, s.year) : undefined;
  const line = at ? letterLine(s, at, she) : '';
  return line ? <div class="world-letter small muted">{line}</div> : null;
}

/** The people your house knows beyond the frontier (engine/exteri.ts), grouped by court, newest acquaintance last:
 *  one line each from describeExterus, with every note of what passed in the hover; under it his own regard and last
 *  answer, and the letters your house can send him, each with its cost and odds (engine/amiciExteri.ts, R438). Shown
 *  only when there is one. */
export function KnownAbroad({ s, onPick }: { s: GameState; onPick?: (id: string) => void }) {
  const all = exteriOf(s);
  if (!all.length) return null;
  const courts: { id: string; people: Exterus[] }[] = [];
  for (const x of all) {
    const g = courts.find((c) => c.id === x.power);
    if (g) g.people.push(x); else courts.push({ id: x.power, people: [x] });
  }
  return (
    <div class="card world-known">
      <h3>People your house knows abroad</h3>
      <p class="small muted">Guest-friends, go-betweens, boys raised under your roof: your house remembers them, and they remember your house.</p>
      {courts.map((g) => {
        const d = POWER_DEFS[g.id];
        return (
          <div key={g.id} class="world-known-court">
            <a class="clickable" onClick={() => onPick?.(g.id)}><i class="world-chip" style={!d || knownToRome(s, g.id) ? { background: colourOf(g.id) } : HEARSAY_CHIP} /> <b>{!d ? g.id : knownToRome(s, g.id) ? nameIn(d, s.year) : capFirst(d.people)}</b></a>
            <ul class="world-known-list">
              {g.people.map((x) => {
                // R438: his own regard and last answer, and what your house can send him (engine/amiciExteri.ts);
                // a native <details> keeps the rows folded without a hook
                const acts = amicusChoices(s, x).filter((c) => actionShown(s, c.a));
                return (
                  <li key={x.name} class="small">
                    <span data-tip={x.notes.map((n) => `${yearLabel(n.y)}: ${noteTold(s, n)}`).join(' · ') || undefined}>{describeExterus(s, x)}.</span>
                    <div class="world-known-standing muted">{standingLine(s, x)}</div>
                    {!x.at && !isHouseFriend(s, x.power, x.name) && <LetterTime s={s} power={x.power} name={x.name} she={isWoman(x)} />}
                    {acts.length > 0 && (
                      <details class="world-known-acts">
                        <summary>What your house can send</summary>
                        {acts.map((c) => {
                          const why = c.disabled ?? actionBlocked(s, c.a);
                          return (
                            <div key={c.a.id} class="world-act">
                              <button class="btn small" disabled={!!why} data-tip={c.a.desc} onClick={() => runAction(s, c.a, c.value)}>{c.button}</button>
                              <span class="small muted">{why ?? c.detail}</span>
                            </div>
                          );
                        })}
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** A court whose card the World tab opens when it is next drawn (R450: a court picked on a province map). */
let courtToOpen: string | undefined;
const takeCourt = (): string | undefined => { const id = courtToOpen; courtToOpen = undefined; return id; };
/** Open a court's card on the World tab from elsewhere (ui/provinceMap.tsx): close the map window, go to the tab and
 *  pick the court, as a click on its land does there. */
export function openCourtCard(id: string): void {
  courtToOpen = id;
  store.closeMap();
  store.setTab('world');
}

/** Where on the map he is, east or west. */
const hereLon = (s: GameState): number => { const p = placeOf(s), prov = s.player.command?.province ?? p.prov; return p.pin?.lon ?? (prov ? PROVINCES[prov]?.lon : undefined) ?? 12.5; };

/** The place where he is, or governs: what the page opens on. The province as its governor's desk has it, and who lives
 *  beyond it; in Rome, the wars of the Roman people this year. */
function HereCard({ s, list, onPick }: { s: GameState; list: PowerDef[]; onPick: (id: string) => void }) {
  const at = placeOf(s), id = s.player.command?.province ?? at.prov, def = id ? PROVINCES[id] : undefined;
  const own = def && !def.theatre && isRomanIn(def, s.year) ? def : undefined, ps = own ? provState(s, own.id) : undefined;
  const wars = s.world.wars.filter((w) => !own || w.province === own.id);
  const beside = own ? list.filter((d) => knownToRome(s, d.id) && romanBorders(s, d).includes(own.id)).slice(0, 4) : [];
  const foes = own || wars.length ? [] : list.filter((d) => knownToRome(s, d.id) && fightsRome(s, d.id)).slice(0, 5);
  const line = pinLine(s);
  return (
    <div class="card world-here">
      <h3>{own ? provinceNameIn(own.id, s.year) : at.home ? 'Rome' : capFirst(at.at)}</h3>
      <p class="small muted world-sub">{line}.</p>
      {ps && <p class="small">{capFirst(prosperityWord(ps.prosperity))} (prosperity {Math.round(ps.prosperity)}); unrest {Math.round(ps.unrest)}; its regard for your house {ps.rep < 0 ? '−' : ''}{Math.abs(Math.round(ps.rep))}.</p>}
      <p class="small">{wars.length ? <>Rome's {wars.length > 1 ? 'wars' : 'war'}{own ? ' here' : ''}: {wars.slice(0, 5).map((w, i) => <span key={w.id}>{i ? '; ' : ''}<b class="bad">{w.name}</b>{own ? '' : warPlace(s, w)}</span>)}.</> : own ? 'The province is at peace.' : foes.length ? <>Rome is at war with {foes.map((d, i) => <span key={d.id}>{i ? (i === foes.length - 1 ? ' and ' : ', ') : ''}<button class="linkish" onClick={() => onPick(d.id)}>{nameIn(d, s.year)}</button></span>)}.</> : 'The Roman people are at war with nobody this year.'}</p>
      {beside.length > 0 && <p class="small">Beyond its border: {beside.map((d, i) => <span key={d.id}>{i ? ', ' : ''}<button class="linkish" onClick={() => onPick(d.id)}>{nameIn(d, s.year)}</button></span>)}.</p>}
      {own && <p class="small"><button class="linkish" onClick={() => store.showMap({ kind: 'province', id: own.id })}>Open the map of the province</button></p>}
    </div>
  );
}

export function World({ s }: { s: GameState }) {
  const [frame, setFrame] = useState<MapFrame>('wide');
  const [picked, setPicked] = useState<string | undefined>(takeCourt);
  useEffect(() => { const id = takeCourt(); if (id) setPicked(id); });
  // a people picked from a list lower down: its card comes into sight
  const choose = (id: string) => { pick(id); requestAnimationFrame(() => document.querySelector('.world-room')?.scrollIntoView({ block: 'nearest' })); };
  const list = peoples(s);
  // only a power that stands this year opens a card (a click on an old name, or a pick kept from another year, does not);
  // the page opens on the place where he is, or governs
  const sel = picked && list.some((d) => d.id === picked) ? picked : undefined;
  const def = sel ? POWER_DEFS[sel] : undefined;
  const [shut, setShut] = useState(false);
  const pick = (id: string | undefined) => { setPicked(id); setShut(false); };
  // the drawer lies over the half of the map where the land it tells of is not
  const mid = frame === 'east' ? 36 : frame === 'known' ? 26 : 21, lon = def ? seatIn(def, s.year).lon : hereLon(s);
  const drawer = shut ? null : (
    <div class={`world-card world-drawer${lon > mid ? ' left' : ''}${def ? '' : ' low'}`} key={sel ?? 'here'}>
      <button class="drawer-shut" onClick={() => (def ? setPicked(undefined) : setShut(true))}>{def ? 'Back' : 'Close'}</button>
      {def ? <PowerCard s={s} def={def} /> : <HereCard s={s} list={list} onPick={pick} />}
    </div>
  );
  const ties = list.filter((d) => { const f = foreignView(s, d.id); return !!f && knownToRome(s, d.id) && ((f.you ?? -999) >= 20 || !!f.friend); });
  const hearsay = list.some((d) => !knownToRome(s, d.id));
  // the house's own lines first (its old tie, a peace of this year), then the year's news without the tie's first story
  const mine = houseYear(s, list);
  const year = yearNews(s, list, 8).filter(({ l }) => !mine.some((h) => h.story?.(l))).slice(0, 6 - Math.min(2, mine.length));
  return (
    <div class="world-tab">
      <Section title="The World" latin="Orbis Terrarum" right={<span class="world-frames">
            <button class="map-view" aria-pressed={frame === 'wide'} onClick={() => setFrame('wide')}>Rome and its neighbours</button>
            <button class="map-view" aria-pressed={frame === 'known'} data-tip="As far as India and the land of the silk" onClick={() => setFrame('known')}>The known world</button>
            <button class="map-view" aria-pressed={frame === 'east'} data-tip="Anatolia, the Levant and Mesopotamia, drawn larger: the kingdoms between Rome and Parthia" onClick={() => setFrame('east')}>The East</button>
            {!def && shut && <button class="map-view" onClick={() => setShut(false)}>Where you are</button>}
          </span>} />
      <div class="world-room">
        <WorldMap s={s} frame={frame} selected={sel} onSelect={pick} drawer={drawer} />
        {(year.length > 0 || mine.length > 0) && (
          <div class="world-year" aria-label="Your house abroad, and the last twelve months beyond the frontier">
            {mine.map((h, i) => (
              <button key={'h' + i} class="world-year-item house" data-tip={h.tip} onClick={() => choose(h.def.id)}>
                <i class="world-chip" style={{ background: colourOf(h.def.id) }} />
                <span class="small t"><b>Your house</b> · {h.text}</span>
              </button>
            ))}
            {year.map(({ def: d, l }, i) => (
              <button key={i} class="world-year-item" data-tip={l.text} onClick={() => choose(d.id)}>
                <i class="world-chip" style={knownToRome(s, d.id) ? { background: colourOf(d.id) } : HEARSAY_CHIP} />
                <span class="small t"><b>{monthsFor(l.year)[l.month]?.slice(0, 3)} {yearLabel(l.year)}</b> · {l.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div class="world-grid">
        <div>
          <div class="card">
            <h3>Your ties abroad</h3>
            {ties.length ? ties.map((d) => {
              const f = foreignView(s, d.id)!;
              return (
                <div key={d.id} class="world-tie">
                  <a class="clickable" onClick={() => choose(d.id)}><i class="world-chip" style={{ background: colourOf(d.id) }} /> <b>{nameIn(d, s.year)}</b></a>
                  <span class="small"> · {regardWord(f.you)}{f.friend ? ` Your guest-friend: ${f.friend}${fateNote(s, d.id, f.friend)}.` : ''}{inheritedTie(s)?.power === d.id ? <span class="muted"> An old tie of your house, which came to you with its name.</span> : null}</span>
                  {f.friend && <LetterTime s={s} power={d.id} name={f.friend} she={(() => { const r = friendRecord(s, d.id); return !!r && isWoman(r); })()} />}
                </div>
              );
            }) : <p class="small muted">No court abroad counts you a friend yet, and you have no guest-friend beyond the frontier.</p>}
          </div>
          <KnownAbroad s={s} onPick={choose} />
        </div>
        <div>
          <div class="card">
            <h3>The peoples beyond the frontier</h3>
            <p class="small muted">Rome's neighbours first{hearsay ? ', the peoples Rome knows only by hearsay last' : ''}. Click a people to read of them.</p>
            <div class="world-list">
              {list.map((d) => {
                const f = foreignView(s, d.id)!;
                // R463: a people Rome has not dealt with is a name traders use, with no ruler, no mind to Rome and no strength
                if (!knownToRome(s, d.id)) return (
                  <button key={d.id} class={`world-row${d.id === sel ? ' on' : ''}`} onClick={() => choose(d.id)}>
                    <i class="world-chip" style={HEARSAY_CHIP} />
                    <span class="world-row-name"><i style={{ color: HEARSAY_INK }}>{capFirst(d.people)}</i><br /><span class="small muted">known in Rome only by hearsay</span></span>
                    <span class="small world-row-mind" />
                  </button>
                );
                return (
                  <button key={d.id} class={`world-row${d.id === sel ? ' on' : ''}`} onClick={() => choose(d.id)}>
                    <i class="world-chip" style={{ background: colourOf(d.id) }} />
                    <span class="world-row-name"><b>{nameIn(d, s.year)}</b>{isNeighbour(s, d) ? '' : <span class="muted small"> · far off</span>}<br /><span class="small muted">{rulerLine(s, d.id) ?? (civicPower(d) ? 'their council' : d.kind === 'tribes' || d.kind === 'league' ? 'their chiefs' : `a ${d.title} unknown to Rome`)}</span></span>
                    <span class={`small world-row-mind${fightsRome(s, d.id) ? ' bad' : ''}`}>{fightsRome(s, d.id) ? 'at war with Rome' : attitudeWord(f.attitude)}<br /><span class="muted">{mightWord(f.might)}</span></span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
