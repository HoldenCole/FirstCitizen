// The World tab: the map of the known world and the peoples beyond the frontier, each as the player meets it: a king
// with a name and a reign, a court that knows (or does not know) his name, a guest-friend, the news from its borders.
import { useState } from 'preact/hooks';
import type { GameState, LogEntry } from '../engine/types';
import { WorldMap, rulerLine, type MapFrame } from './map';
import { POWER_DEFS, footingIn, rulerIn, sketchIn, type PowerDef, type Stance } from '../data/powers';
import { POWERS } from '../data/mapRegions';
import { PROVINCES, isRomanIn, monthsFor } from '../data/world';
import { atWarWithRome, attitudeWord, foreignView, mightWord, powersNow, regardWord, rulerNow } from '../engine/foreignState';
import { ACTIONS, actionBlocked, actionShown, type ActionDef } from '../engine/actions';
import { yearLabel } from '../engine/util';
import { runAction } from './panels';
import { foreignWarLine, warsOf } from '../engine/foreignWars';
import { foreignTieHint, letterGift } from '../engine/abroad';
import { Bar } from './common';
import { Lexed } from './lexicon';

/** Rome's footing with a power, in words. */
const FOOTING: Record<Stance, string> = {
  ally: 'an ally of the Roman people', client: 'a client of Rome', friend: 'a friend of the Roman people', neutral: 'bound to Rome by no treaty',
  wary: 'at an uneasy peace with Rome', hostile: 'hostile to Rome', war: 'at war with Rome',
};
const KIND: Record<PowerDef['kind'], string> = { kingdom: 'a kingdom', empire: 'an empire', tribes: 'a people of many chiefs', city: 'a city', league: 'a league' };

const colourOf = (id: string): string => POWERS[id]?.[1] ?? '#8a7a6a';
const strip = (t: string): string => t.replace(/^the /, '');
/** The Roman provinces this power borders, as they stand this year. */
const romanBorders = (s: GameState, def: PowerDef): string[] => def.borders.filter((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], s.year));
const isNeighbour = (s: GameState, def: PowerDef): boolean => romanBorders(s, def).length > 0;

/** The last few lines of the annals that speak of this power or its people, newest first. */
function newsOf(s: GameState, def: PowerDef, n = 5): LogEntry[] {
  const keys = [strip(def.name), strip(def.people)].filter((k) => k.length > 2);
  const out: LogEntry[] = [];
  for (let i = s.log.length - 1; i >= 0 && out.length < n; i--) if (keys.some((k) => s.log[i].text.includes(k))) out.push(s.log[i]);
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
  const wars = warsOf(s, def.id); // with its neighbours (engine/foreignWars.ts)
  const borders = romanBorders(s, def);
  const news = newsOf(s, def);
  const acts = ACTIONS.filter((a) => a.id.startsWith('abroad_') && actionShown(s, a));
  const seen = new Set<string>();
  return (
    <div class="card world-power">
      <h3><i class="world-chip" style={{ background: colourOf(def.id) }} /> {def.name}</h3>
      <p class="small muted world-sub">{def.people[0].toUpperCase() + def.people.slice(1)}: {KIND[def.kind]}, {def.kind === 'tribes' ? 'whose chief place is' : 'ruled from'} {def.capital.name}.</p>
      <div class="world-ruler">
        {ruler ? (
          <>
            <b>{ruler}</b>, {own?.queen ? 'queen' : def.title}
            {own && <span class="muted"> · reigns {yearLabel(own.from)}–{yearLabel(own.to)}</span>}
            {!own && <span class="muted"> · not in the lists of kings you were taught</span>}
            {own?.note && <div class="small muted">{own.note}</div>}
          </>
        ) : <span class="muted">No one man rules them this year: their chiefs speak for them.</span>}
      </div>
      <div class="world-stats">
        <div class="world-stat"><span>Rome's footing</span><b>{FOOTING[footingIn(def, s.year)]}</b></div>
        <div class="world-stat" data-tip="How they feel about Rome, from −100 (war to the knife) to +100 (friends and allies)."><span>Their mind to Rome</span><AttitudeBar a={f.attitude} /><b>{attitudeWord(f.attitude)} ({f.attitude > 0 ? '+' : f.attitude < 0 ? '−' : ''}{Math.abs(Math.round(f.attitude))})</b></div>
        <div class="world-stat" data-tip="Their strength in the field and at home, 0–100."><span>Strength</span><Bar value={f.might} /><b>{mightWord(f.might)} ({Math.round(f.might)})</b></div>
        <div class="world-stat"><span>Their court and you</span><b>{regardWord(f.you)}{f.you !== undefined ? ` (${f.you > 0 ? '+' : f.you < 0 ? '−' : ''}${Math.abs(Math.round(f.you))})` : ''}</b></div>
        <div class="world-stat"><span>War</span><b class={war ? 'bad' : ''}>{war ? `At war with Rome: ${def.warName}` : 'At peace with Rome'}</b></div>
        <div class="world-stat"><span>Borders</span><b>{borders.length ? borders.map((b) => PROVINCES[b].name).join(', ') : 'no Roman province'}</b></div>
      </div>
      {wars.map((w) => <p class="small world-war" key={w.id}>⚔ {foreignWarLine(s, w, def.id)}</p>)}
      {f.friend && <p class="small"><b>Your guest-friend there:</b> {f.friend}</p>}
      {f.you !== undefined || f.friend ? <p class="small muted">{foreignTieHint(s, def.id)}</p> : null}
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

export function World({ s }: { s: GameState }) {
  const [frame, setFrame] = useState<MapFrame>('known');
  const [picked, setPicked] = useState<string | undefined>();
  const list = peoples(s);
  const sel = picked && POWER_DEFS[picked] ? picked : defaultPower(s, list);
  const def = sel ? POWER_DEFS[sel] : undefined;
  const ties = list.filter((d) => { const f = foreignView(s, d.id); return !!f && ((f.you ?? -999) >= 20 || !!f.friend); });
  return (
    <div class="world-tab">
      <div class="card">
        <div class="world-head">
          <h3>{frame === 'known' ? 'The known world' : 'The Mediterranean'}</h3>
          <span class="world-frames">
            <button class={`btn small ${frame === 'known' ? 'primary' : ''}`} onClick={() => setFrame('known')}>The known world</button>
            <button class={`btn small ${frame === 'mediterranean' ? 'primary' : ''}`} onClick={() => setFrame('mediterranean')}>The Mediterranean</button>
          </span>
        </div>
        <WorldMap s={s} frame={frame} selected={sel} onSelect={setPicked} />
      </div>
      <div class="world-grid">
        <div>{def ? <PowerCard s={s} def={def} /> : <div class="card"><p class="muted">No power beyond the frontier stands this year.</p></div>}</div>
        <div>
          <div class="card">
            <h3>The peoples beyond the frontier</h3>
            <p class="small muted">Rome's neighbours first. Click a people to read of them.</p>
            <div class="world-list">
              {list.map((d) => {
                const f = foreignView(s, d.id)!;
                return (
                  <button key={d.id} class={`world-row${d.id === sel ? ' on' : ''}`} onClick={() => setPicked(d.id)}>
                    <i class="world-chip" style={{ background: colourOf(d.id) }} />
                    <span class="world-row-name"><b>{d.name}</b>{isNeighbour(s, d) ? '' : <span class="muted small"> · far off</span>}<br /><span class="small muted">{rulerLine(s, d.id) ?? 'their chiefs'}</span></span>
                    <span class="small world-row-mind">{attitudeWord(f.attitude)}<br /><span class="muted">{mightWord(f.might)}</span></span>
                  </button>
                );
              })}
            </div>
          </div>
          <div class="card">
            <h3>Your ties abroad</h3>
            {ties.length ? ties.map((d) => {
              const f = foreignView(s, d.id)!;
              return (
                <div key={d.id} class="world-tie">
                  <a class="clickable" onClick={() => setPicked(d.id)}><i class="world-chip" style={{ background: colourOf(d.id) }} /> <b>{d.name}</b></a>
                  <span class="small"> · {regardWord(f.you)}{f.friend ? ` Your guest-friend: ${f.friend}.` : ''}</span>
                </div>
              );
            }) : <p class="small muted">No court abroad counts you a friend yet, and you have no guest-friend beyond the frontier.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
