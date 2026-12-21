// The World tab: the map of the known world and the peoples beyond the frontier, each as the player meets it: a king
// with a name and a reign, a court that knows (or does not know) his name, a guest-friend, the news from its borders.
import { useEffect, useState } from 'preact/hooks';
import { store } from './store';
import type { GameState, LogEntry } from '../engine/types';
import { WorldMap, houseYear, rulerLine, type MapFrame } from './map';
import { bordersIn, POWER_DEFS, rulerIn, seatIn, sketchIn, type PowerDef, type Stance } from '../data/powers';
import { POWERS } from '../data/mapRegions';
import { PROVINCES, isRomanIn, monthsFor, provinceNameIn } from '../data/world';
import { atWarWithRome, attitudeWord, foreignView, mightWord, powersNow, regardWord, rulerNow, warAgainst } from '../engine/foreignState';
import { ACTIONS, actionBlocked, actionShown, type ActionDef } from '../engine/actions';
import { yearLabel } from '../engine/util';
import { runAction } from './panels';
import { foreignWarLine, warsOf } from '../engine/foreignWars';
import { bondCard, bondsOf } from '../engine/foreignBonds';
import { LETTER_GAP, letterGift } from '../engine/abroad';
import { inheritedTie } from '../engine/tieAbroad';
import { peaceOf } from '../engine/foreign';
import { footingNow, paxLine } from '../engine/paxSenatus';
import { Bar } from './common';
import { Lexed } from './lexicon';
import { describeExterus, exteriOf } from '../engine/exteri';
import { amicusChoices, standingLine } from '../engine/amiciExteri';
import type { Exterus } from '../engine/types';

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

/** The last few lines of the annals that speak of this power or its people, newest first. */
function newsOf(s: GameState, def: PowerDef, n = 5): LogEntry[] {
  const keys = [strip(def.name), strip(def.people)].filter((k) => k.length > 2);
  // another power's longer name that holds this one's ('Iberia and Albania' holds 'Iberia') is not news of this one
  const longer = Object.values(POWER_DEFS).filter((o) => o.id !== def.id).flatMap((o) => [strip(o.name), strip(o.people)]).filter((x) => keys.some((k) => x !== k && x.includes(k)));
  const about = (l: LogEntry): boolean => {
    if (l.year < def.from - 1 || (def.to !== undefined && l.year > def.to + 1)) return false; // not in its own years
    const text = longer.reduce((t, x) => t.split(x).join(''), l.text);
    return keys.some((k) => text.includes(k));
  };
  const out: LogEntry[] = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) if (about(s.log[i])) out.push(s.log[i]);
  return out;
}

/** The last twelve months' news from beyond the frontier, newest first, each with the people it speaks of: the strip
 *  under the map, where a click opens that people's card. */
function yearNews(s: GameState, list: PowerDef[], n = 6): { def: PowerDef; l: LogEntry }[] {
  const since = s.year * 12 + s.month - 11;
  const keysOf = list.map((d) => ({ d, keys: [strip(d.name), strip(d.people)].filter((k) => k.length > 2) }));
  const out: { def: PowerDef; l: LogEntry }[] = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) {
    const l = s.log[i];
    if (l.year * 12 + l.month < since) break;
    if (l.kind !== 'world') continue;
    // the people named first in the line is the one it is about
    const hit = keysOf.map(({ d, keys }) => ({ d, at: Math.min(...keys.map((k) => { const j = l.text.indexOf(k); return j < 0 ? Infinity : j; })) })).filter((x) => x.at < Infinity).sort((a, b) => a.at - b.at)[0];
    if (hit) out.push({ def: hit.d, l });
  }
  return out;
}

/** The powers of this year, Rome's neighbours first, then the strongest. */
function peoples(s: GameState): PowerDef[] {
  return powersNow(s).slice().sort((a, b) => Number(isNeighbour(s, b)) - Number(isNeighbour(s, a)) || (foreignView(s, b.id)?.might ?? 0) - (foreignView(s, a.id)?.might ?? 0));
}

/** The power the tab opens on: Parthia or Persia while they stand, else the strongest neighbour. */
function defaultPower(s: GameState, list: PowerDef[]): string | undefined {
  const east = list.find((d) => d.id === 'persia') ?? list.find((d) => d.id === 'parthia');
  if (east) return east.id;
  const near = list.filter((d) => isNeighbour(s, d));
  return (near[0] ?? list[0])?.id;
}

/** −100…100 as a bar that grows from the middle: right and green for friendship, left and red for enmity. */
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

function PowerCard({ s, def }: { s: GameState; def: PowerDef }) {
  const f = foreignView(s, def.id)!;
  const ruler = rulerNow(s, def.id);
  const reign = rulerIn(def, s.year);
  const own = reign && reign.name === ruler ? reign : undefined;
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
      <h3><i class="world-chip" style={{ background: colourOf(def.id) }} /> {def.name}</h3>
      <p class="small muted world-sub">{def.people[0].toUpperCase() + def.people.slice(1)}: {KIND[def.kind]}, {def.kind === 'tribes' ? 'whose chief place is' : 'ruled from'} {seatIn(def, s.year).name}.</p>
      <div class="world-ruler">
        {ruler ? (
          <>
            <b>{ruler}</b>, {own?.queen ? queenly(own.title ?? def.title) : own?.title ?? def.title}
            {/* what is known in Rome this year: since when he reigns, not when or how his reign will end */}
            {own && <span class="muted"> · reigning since {yearLabel(own.from)}</span>}
            {!own && <span class="muted"> · not in the lists of kings you were taught</span>}
          </>
        ) : <span class="muted">{def.kind === 'tribes' || def.kind === 'league' ? 'No one man rules them this year: their chiefs speak for them.' : `The name of their ${def.title} this year has not reached Rome.`}</span>}
      </div>
      <div class="world-stats">
        <div class="world-stat"><span>Rome's footing</span><b class={war ? 'bad' : ''}>{war ? FOOTING.war : FOOTING[footing]}</b></div>
        <div class="world-stat" data-tip="How they feel about Rome, from −100 (war to the knife) to +100 (friends and allies)."><span>Their mind to Rome</span><AttitudeBar a={f.attitude} /><b>{attitudeWord(f.attitude)} ({f.attitude > 0 ? '+' : f.attitude < 0 ? '−' : ''}{Math.abs(Math.round(f.attitude))})</b></div>
        <div class="world-stat" data-tip="Their strength in the field and at home, 0–100."><span>Strength</span><Bar value={f.might} /><b>{mightWord(f.might)} ({Math.round(f.might)})</b></div>
        <div class="world-stat" data-tip="What their court thinks of you, from −100 to +100: letters, gifts, embassies and old debts move it."><span>Their court and you</span><b>{regardWord(f.you)}{f.you !== undefined ? ` (${f.you > 0 ? '+' : f.you < 0 ? '−' : ''}${Math.abs(Math.round(f.you))})` : ''}{f.friend ? <> Your guest-friend there: {f.friend}.</> : null}{tie ? <span class="muted"> An old tie of your house, which came to you with its name.</span> : null}</b></div>
        <div class="world-stat"><span>War</span><b class={war || footing === 'war' ? 'bad' : ''}>{war ? `At war with Rome: ${warName ?? 'the legions are in the field'}` : footing === 'war' ? 'At war with Rome, beyond any province' : pax || 'At peace with Rome'}</b></div>
        <div class="world-stat"><span>Borders</span><b>{borders.length ? borders.map((b) => provinceNameIn(b, s.year)).join(', ') : 'no Roman province'}</b></div>
      </div>
      {wars.map((w) => <p class="small world-war" key={w.id}>⚔ {foreignWarLine(s, w, def.id)}</p>)}
      {/* its kin and sworn allies this year (engine/foreignBonds.ts) */}
      {bondsOf(s, def.id).map((b) => <p class="small world-bond" key={b.id}><span style={{ color: '#b8892d' }}>◆</span> {bondCard(b, def.id, s.year)}</p>)}
      {dealings.length > 0 && <p class="small muted">{dealings.join('; ')}.</p>}
      {exteriOf(s, def.id).length > 0 && <p class="small world-known-line">Known to your house here: {exteriOf(s, def.id).map((x) => x.name).join(', ')}.</p>}
      <p class="world-sketch">{sketchIn(def, s.year)}</p>
      <dl class="world-facts small">
        <dt>Gods</dt><dd>{def.gods}</dd>
        <dt>Goods</dt><dd>{def.goods.join('; ')}</dd>
        <dt>Armies</dt><dd>{def.army}</dd>
      </dl>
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
      <h4>News from {strip(def.name) === def.name ? def.name : def.people}</h4>
      {news.length ? news.map((l, i) => (
        <div key={i} class={`log-entry ${l.kind}`}><span class="d">{monthsFor(l.year)[l.month]?.slice(0, 3)} {yearLabel(l.year)}</span><Lexed text={l.text} year={l.year} seen={seen} /></div>
      )) : <p class="small muted">No word of them has reached you lately.</p>}
    </div>
  );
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
            <a class="clickable" onClick={() => onPick?.(g.id)}><i class="world-chip" style={{ background: colourOf(g.id) }} /> <b>{d?.name ?? g.id}</b></a>
            <ul class="world-known-list">
              {g.people.map((x) => {
                // R438: his own regard and last answer, and what your house can send him (engine/amiciExteri.ts);
                // a native <details> keeps the rows folded without a hook
                const acts = amicusChoices(s, x).filter((c) => actionShown(s, c.a));
                return (
                  <li key={x.name} class="small">
                    <span data-tip={x.notes.map((n) => `${yearLabel(n.y)}: ${n.t}`).join(' · ') || undefined}>{describeExterus(s, x)}.</span>
                    <div class="world-known-standing muted">{standingLine(s, x)}</div>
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

export function World({ s }: { s: GameState }) {
  const [frame, setFrame] = useState<MapFrame>('known');
  const [picked, setPicked] = useState<string | undefined>(takeCourt);
  useEffect(() => { const id = takeCourt(); if (id) setPicked(id); });
  const list = peoples(s);
  // only a power that stands this year opens a card (a click on an old name, or a pick kept from another year, does not)
  const sel = picked && list.some((d) => d.id === picked) ? picked : defaultPower(s, list);
  const def = sel ? POWER_DEFS[sel] : undefined;
  const ties = list.filter((d) => { const f = foreignView(s, d.id); return !!f && ((f.you ?? -999) >= 20 || !!f.friend); });
  // the house's own lines first (its old tie, a peace of this year), then the year's news without the tie's first story
  const mine = houseYear(s, list);
  const year = yearNews(s, list, 8).filter(({ l }) => !mine.some((h) => h.story?.(l))).slice(0, 6 - Math.min(2, mine.length));
  return (
    <div class="world-tab">
      <div class="card">
        <div class="world-head">
          <h3>{frame === 'known' ? 'The known world' : frame === 'east' ? 'The East' : 'The Mediterranean'}</h3>
          <span class="world-frames">
            <button class={`btn small ${frame === 'known' ? 'primary' : ''}`} onClick={() => setFrame('known')}>The known world</button>
            <button class={`btn small ${frame === 'east' ? 'primary' : ''}`} data-tip="Anatolia, the Levant and Mesopotamia, drawn larger: the kingdoms between Rome and Parthia" onClick={() => setFrame('east')}>The East</button>
            <button class={`btn small ${frame === 'mediterranean' ? 'primary' : ''}`} onClick={() => setFrame('mediterranean')}>The Mediterranean</button>
          </span>
        </div>
        <WorldMap s={s} frame={frame} selected={sel} onSelect={setPicked} />
        {(year.length > 0 || mine.length > 0) && (
          <div class="world-year" aria-label="Your house abroad, and the last twelve months beyond the frontier">
            {mine.map((h, i) => (
              <button key={'h' + i} class="world-year-item house" data-tip={h.tip} onClick={() => setPicked(h.def.id)}>
                <i class="world-chip" style={{ background: colourOf(h.def.id) }} />
                <span class="small t"><b>Your house</b> · {h.text}</span>
              </button>
            ))}
            {year.map(({ def: d, l }, i) => (
              <button key={i} class="world-year-item" data-tip={l.text} onClick={() => setPicked(d.id)}>
                <i class="world-chip" style={{ background: colourOf(d.id) }} />
                <span class="small t"><b>{monthsFor(l.year)[l.month]?.slice(0, 3)} {yearLabel(l.year)}</b> · {l.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div class="world-grid">
        <div>{def ? <PowerCard s={s} def={def} /> : <div class="card"><p class="muted">No power beyond the frontier stands this year.</p></div>}</div>
        <div>
          <div class="card">
            <h3>Your ties abroad</h3>
            {ties.length ? ties.map((d) => {
              const f = foreignView(s, d.id)!;
              return (
                <div key={d.id} class="world-tie">
                  <a class="clickable" onClick={() => setPicked(d.id)}><i class="world-chip" style={{ background: colourOf(d.id) }} /> <b>{d.name}</b></a>
                  <span class="small"> · {regardWord(f.you)}{f.friend ? ` Your guest-friend: ${f.friend}.` : ''}{inheritedTie(s)?.power === d.id ? <span class="muted"> An old tie of your house, which came to you with its name.</span> : null}</span>
                </div>
              );
            }) : <p class="small muted">No court abroad counts you a friend yet, and you have no guest-friend beyond the frontier.</p>}
          </div>
          <KnownAbroad s={s} onPick={setPicked} />
          <div class="card">
            <h3>The peoples beyond the frontier</h3>
            <p class="small muted">Rome's neighbours first. Click a people to read of them.</p>
            <div class="world-list">
              {list.map((d) => {
                const f = foreignView(s, d.id)!;
                return (
                  <button key={d.id} class={`world-row${d.id === sel ? ' on' : ''}`} onClick={() => setPicked(d.id)}>
                    <i class="world-chip" style={{ background: colourOf(d.id) }} />
                    <span class="world-row-name"><b>{d.name}</b>{isNeighbour(s, d) ? '' : <span class="muted small"> · far off</span>}<br /><span class="small muted">{rulerLine(s, d.id) ?? (d.kind === 'tribes' || d.kind === 'league' ? 'their chiefs' : `a ${d.title} unknown to Rome`)}</span></span>
                    <span class="small world-row-mind">{attitudeWord(f.attitude)}<br /><span class="muted">{mightWord(f.might)}</span></span>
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
