import { yearLabel } from '../engine/util';
import { provinceKind } from '../engine/imperial';
import { warStory } from './province';
import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { LAND_PATH, MAP_H, MAP_W, project } from '../data/mapPath';
import { PROVINCES, ROME_LONLAT, isRomanIn } from '../data/world';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { shortName } from '../engine/util';

type View = 'wars' | 'prosperity' | 'unrest' | 'regard';
const VIEWS: { id: View; name: string }[] = [{ id: 'wars', name: 'Wars' }, { id: 'prosperity', name: 'Prosperity' }, { id: 'unrest', name: 'Unrest' }, { id: 'regard', name: 'Your standing' }];
/** 0 = bad (red) … 1 = good (green) */
function ramp(v: number): string {
  // red → amber → green
  const t = Math.max(0, Math.min(1, v));
  const [a, b, u] = t < 0.5 ? [[179, 38, 30], [217, 169, 58], t * 2] : [[217, 169, 58], [63, 130, 50], (t - 0.5) * 2];
  const c = a.map((x, i) => Math.round(x + (b[i] - x) * (u as number)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** The Roman world: provinces, wars and your command on a map of the Mediterranean. */
export function WorldMap({ s, compact }: { s: GameState; compact?: boolean }) {
  const [hover, setHover] = useState<string | undefined>();
  const [view, setView] = useState<View>('wars');
  const cmd = s.player.command;
  const [rx, ry] = project(...ROME_LONLAT);
  const provs = Object.values(PROVINCES);
  const h = hover ? PROVINCES[hover] : undefined;
  const hWar = h ? s.world.wars.find((w) => w.province === h.id) : undefined;
  const hPs = h && isRomanIn(h, s.year) ? provState(s, h.id) : undefined;
  const hGov = h ? (cmd?.province === h.id ? undefined : governorOf(s, h.id)) : undefined;
  const staffProv = s.player.staffPost?.province ?? s.player.soldier?.province;
  function fillFor(id: string, roman: boolean, war: boolean, mine: boolean): string {
    if (!roman) return '#a89a83';
    if (view === 'wars') return mine ? '#d9a93a' : war ? '#b3261e' : '#6b1d14';
    const ps = provState(s, id);
    if (view === 'prosperity') return ramp(ps.prosperity / 80);
    if (view === 'unrest') return ramp(1 - ps.unrest / 90);
    return ramp((ps.rep + 60) / 120);
  }
  return (
    <div class="worldmap">
      {!compact && (
        <div class="map-views small">
          {VIEWS.map((v) => <button key={v.id} class={`btn small ${view === v.id ? 'primary' : ''}`} onClick={() => setView(v.id)}>{v.name}</button>)}
        </div>
      )}
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label="Map of the Mediterranean showing Roman provinces and wars">
        <defs>
          <radialGradient id="sea" cx="50%" cy="50%" r="70%">
            <stop offset="0%" stop-color="#b9c8c4" />
            <stop offset="100%" stop-color="#8fa5a3" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width={MAP_W} height={MAP_H} fill="url(#sea)" />
        <path d={LAND_PATH} fill="#efe2c2" stroke="#8a7355" stroke-width="0.8" stroke-linejoin="round" />
        {/* lines from Rome to the legions in the field */}
        {s.world.wars.map((w) => {
          const p = PROVINCES[w.province];
          if (!p) return null;
          const [x, y] = project(p.lon, p.lat);
          return <line key={w.id} x1={rx} y1={ry} x2={x} y2={y} stroke="#8e1f14" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.55" />;
        })}
        {provs.map((p) => {
          const [x, y] = project(p.lon, p.lat);
          const war = s.world.wars.find((w) => w.province === p.id);
          if (p.theatre && !war) return null;
          const roman = isRomanIn(p, s.year);
          const mine = cmd?.province === p.id;
          const r = mine ? 11 : 8;
          return (
            <g key={p.id} class="prov" onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(undefined)} onClick={() => setHover(p.id)} style={{ cursor: 'pointer' }}>
              {war && <circle cx={x} cy={y} r={r + 6} fill="none" stroke="#b3261e" stroke-width="2.5" class="pulse" />}
              <circle cx={x} cy={y} r={r} fill={fillFor(p.id, roman, !!war, mine)} stroke={mine ? '#2b1d14' : roman ? '#2b1d14' : '#7d705c'} stroke-width={mine ? 2.5 : 1.5} stroke-dasharray={roman ? undefined : '3 2'} />
              {staffProv === p.id && <circle cx={x} cy={y} r={r + 3} fill="none" stroke="#2a4d6b" stroke-width="2" />}
              {war && <text x={x} y={y + 4} text-anchor="middle" font-size="11" fill="#fff">⚔</text>}
              {roman && s.provinces?.[p.id]?.patron && <text x={x + r + 2} y={y - r + 2} font-size="12" fill="#b8892d">★</text>}
              {roman && (s.provinces?.[p.id]?.works.length ?? 0) > 0 && <text x={x - r - 2} y={y + r + 8} text-anchor="end" font-size="9" fill="#2b1d14">{'▪'.repeat(Math.min(5, s.provinces[p.id].works.length))}</text>}
              {!compact && <text x={x} y={y - r - 5} text-anchor="middle" class="map-label">{p.name}</text>}
            </g>
          );
        })}
        <g>
          <circle cx={rx} cy={ry} r="7" fill="#d9a93a" stroke="#2b1d14" stroke-width="1.5" />
          <text x={rx + 10} y={ry + 4} class="map-label rome">ROMA</text>
        </g>
      </svg>
      <div class="map-info small">
        {h ? (
          <>
            <b>{h.name}</b> · {h.theatre ? 'a theatre of war' : h.from <= s.year ? `Roman since ${yearLabel(h.from)}` : `not yet Roman (from ${yearLabel(h.from)})`} · {s.era === 'principate' ? (provinceKind(s, h.id) === 'senatorial' ? 'senatorial province (proconsul by lot)' : 'imperial province (the Princeps\' legate)') : h.consular ? 'consular command' : 'praetorian command'}
            {hWar ? <> · <span class="bad">at war with {hWar.name}</span> (severity {hWar.severity}, progress {Math.round(hWar.progress)}/100){hWar.hist ? <div>{warStory(hWar)}</div> : null}</> : <span class="muted"> · at peace</span>}
            {cmd?.province === h.id && <> · <b>your command</b> ({cmd.legions} legions, loyalty {Math.round(cmd.loyalty)})</>}
            {hPs && <div>{prosperityWord(hPs.prosperity)} (prosperity {Math.round(hPs.prosperity)}) · unrest {Math.round(hPs.unrest)} · tax-farmers {Math.round(hPs.publicani)} · regard for your house {Math.round(hPs.rep)}{hPs.patron ? ' · ★ you are its patron' : ''}</div>}
            {hPs && hPs.works.length > 0 && <div>Works: {hPs.works.map((w) => w.name).join(', ')}</div>}
            {hGov && <div>Governor: {shortName(hGov)}{s.player.staffPost?.governorId === hGov.id ? ' — you serve on his staff' : ''}</div>}
          </>
        ) : (
          <span class="muted">
            {s.world.wars.length ? `${s.world.wars.length} war${s.world.wars.length > 1 ? 's' : ''} raging. ` : 'The provinces are at peace. '}
            {cmd ? `You command in ${PROVINCES[cmd.province]?.name}. ` : ''}Hover or tap a province for details.
          </span>
        )}
      </div>
      {!compact && <MapLegend />}
    </div>
  );
}

function MapLegend() {
  return (
    <div class="map-legend small muted">
      <span><i class="dot" style={{ background: '#6b1d14' }} /> Roman province</span>
      <span><i class="dot" style={{ background: '#b3261e' }} /> at war</span>
      <span><i class="dot" style={{ background: '#d9a93a' }} /> your command</span>
      <span><i class="dot" style={{ background: '#a89a83' }} /> not yet Roman</span>
      <span>★ your house is patron · ▪ works you built</span>
    </div>
  );
}
