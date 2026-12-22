// Scenes: the moments that deserve more than a paragraph. The results board on election night, the
// triumph winding up to the Capitol, the wax masks of your ancestors in the atrium, and the Senate
// dividing on a motion. Each is drawn from the game state; none of them changes it.
import { overWord } from './pointing';
import { useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { OFFICES } from '../data/offices';
import { houseHasMasks, player, playerHouseAll, shortName, yearLabel } from '../engine/util';
import { coinSpec, smokeOf, waxSvg } from './coinSvg';
import { vignetteFor } from './vignettes';
import { Sign, type SignName } from './signs';

// ————————————————— Election night —————————————————

/** The results board, revealed from the bottom of the poll to the top as the centuries come in. */
export function ElectionBoard({ s }: { s: GameState }) {
  const e = s.player.lastElection;
  if (!e) return null;
  const rows = e.rows.slice(0, 12);
  const max = Math.max(...rows.map((r) => r.score), 1);
  const min = Math.min(...rows.map((r) => r.score), 0);
  const centuriate = OFFICES[e.office]?.assembly === 'centuriate';
  const n = rows.length;
  return (
    <div class="board">
      <div class="board-head small">{s.era === 'principate' && s.year >= 14 ? 'The Senate chooses, the Princeps\' candidates first' : centuriate ? 'The centuries vote by class, the richest first' : 'The tribes vote in an order drawn by lot'} · {e.seats} {e.seats === 1 ? 'seat' : 'seats'} · {OFFICES[e.office]?.name} for {yearLabel(e.year + 1)}</div>
      {rows.map((r, i) => {
        const p = s.people[r.id];
        const you = r.id === s.playerId;
        const won = i < e.seats;
        const w = 12 + ((r.score - min) / (max - min || 1)) * 88;
        // the last places are announced first; the winners last
        const delay = (n - 1 - i) * 0.35;
        return (
          <div class={`board-row ${you ? 'you' : ''} ${won ? 'won' : ''}`} key={r.id} style={{ animationDelay: `${delay}s` }}>
            <span class="board-place">{i + 1}</span>
            <span class="board-name">{you ? 'You' : p ? shortName(p) : '—'}{p && !you && <span class="muted"> · {p.faction}</span>}</span>
            <span class="board-bar"><i style={{ width: `${w}%`, animationDelay: `${delay}s` }} /></span>
            <span class="board-mark" style={{ animationDelay: `${delay + 0.3}s` }}>{won ? 'ELECTED' : ''}</span>
          </div>
        );
      })}
    </div>
  );
}

// ————————————————— The triumph —————————————————

const PROCESSION: [SignName, string][] = [
  ['trumpet', 'trumpeters'], ['cart', 'the spoils'], ['picture', 'paintings of the war'], ['bull', 'white oxen for Jupiter'], ['chains', 'captive kings'],
  ['fasces', 'lictors with laurelled fasces'], ['wreath', 'the triumphator'], ['shield', 'the legions, singing'],
];

/** The procession along the Sacred Way to the temple of Jupiter on the Capitol. */
export function TriumphScene({ s }: { s: GameState }) {
  const pc = player(s);
  return (
    <div class="triumph">
      <div class="triumph-sky" />
      <div class="triumph-temple" title="The temple of Jupiter Best and Greatest"><Sign name="temple" size={54} /></div>
      <div class="triumph-road">
        <div class="triumph-line">
          {PROCESSION.map(([g, l], i) => (
            <span class={`triumph-unit ${g === 'wreath' ? 'you' : ''}`} key={i}>
              <span class="g"><Sign name={g} size={g === 'wreath' ? 38 : 30} /></span>
              <span class="l">{g === 'wreath' ? shortName(pc) : l}</span>
            </span>
          ))}
        </div>
      </div>
      <div class="triumph-caption small">IO TRIUMPHE! · Triumph number {s.player.triumphs + 1} of your house · <i>memento te hominem esse</i></div>
    </div>
  );
}

// ————————————————— The atrium —————————————————

const CURULE = ['aedile', 'praetor', 'consul', 'censor', 'dictator', 'princeps'];
const RANK = ['aedile', 'praetor', 'consul', 'censor', 'dictator', 'princeps'];

function highest(p: Person): { office: string; year: number } | undefined {
  let best: { office: string; year: number } | undefined;
  for (const o of p.offices) if (CURULE.includes(o.office) && (!best || RANK.indexOf(o.office) > RANK.indexOf(best.office))) best = o;
  return best;
}

/** A wax ancestor mask (imago): his own face, kept in a little wooden shrine in the atrium and worn by actors at funerals. */
function Mask({ s, p, office, living }: { s: GameState; p: Person; office: string; living: boolean }) {
  const band = office === 'consul' || office === 'dictator' || office === 'princeps' ? '#8c1c13' : office === 'censor' ? '#5b1f4a' : '#b8892d';
  const dead = !living && p.deathYear != null ? s.year - p.deathYear : undefined;
  return <span class="wax" dangerouslySetInnerHTML={{ __html: waxSvg(coinSpec(s, p), living, smokeOf(dead), band) }} />;
}

/** Every man of your house who held a curule office has his mask in the atrium, labelled with his honours. */
export function Atrium({ s }: { s: GameState }) {
  const holders = playerHouseAll(s)
    .filter((p) => p.gender === 'm' && highest(p))
    .sort((a, b) => a.birthYear - b.birthYear);
  const nomen = s.families[s.playerFamilyId].nomen;
  return (
    <div class="card">
      <h3>The Atrium <span class="small muted">Imagines maiorum</span></h3>
      {holders.length === 0 ? (
        houseHasMasks(s)
          ? <p class="small muted">The old masks of your house's ancestors, consuls of past generations, look down from the cupboards of your atrium; none of the men of your own family tree has yet added his. A curule office (aedile, praetor, consul, censor) earns the right to a wax mask, carried at the funerals of your house forever after.</p>
          : <p class="small muted">The cupboards in your atrium are empty. A man who holds a curule office (aedile, praetor, consul, censor) earns the right to a wax mask, carried at the funerals of his house forever after. You could be the first {nomen} to have one.</p>
      ) : (
        <>
          <div class="atrium">
            {holders.map((p) => {
              const h = highest(p)!;
              const living = p.alive;
              const n = p.offices.filter((o) => o.office === h.office).length;
              return (
                <div class={`imago ${p.id === s.playerId ? 'you' : ''}`} key={p.id} data-tip={p.offices.filter((o) => CURULE.includes(o.office)).map((o) => `${OFFICES[o.office]?.name ?? o.office} ${yearLabel(o.year)}`).join(' · ')}>
                  <Mask s={s} p={p} office={h.office} living={living} />
                  <div class="imago-name">{p.id === s.playerId ? 'You' : shortName(p)}</div>
                  <div class="imago-title">{OFFICES[h.office]?.name}{n > 1 ? ` ${['', '', 'twice', 'three times', 'four times'][n] ?? `${n} times`}` : ''} {yearLabel(h.year)}{living ? ' · living' : ''}</div>
                </div>
              );
            })}
          </div>
          <p class="small muted">Wax masks of the men of your house who held curule office, with their honours painted beneath. At a funeral, actors wear them and walk before the bier, so that all your ancestors come to bury you.</p>
        </>
      )}
    </div>
  );
}

/** When the house ends, its masks walk before the bier, worn by actors, as Polybius saw at the funerals of great men (6.53). */
export function Procession({ s }: { s: GameState }) {
  const men = playerHouseAll(s)
    .filter((p) => p.gender === 'm' && highest(p))
    .sort((a, b) => a.birthYear - b.birthYear)
    .slice(-9);
  if (!men.length) {
    // no curule masks to carry: the urn, carved
    const art = vignetteFor('⚱', s.year);
    return art ? <div class="vignette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} /> : null;
  }
  return (
    <div class="procession" aria-label="The masks of the house walk before the bier">
      {men.map((p) => {
        const h = highest(p)!;
        return (
          <div class="imago" key={p.id} data-tip={`${shortName(p)}: ${OFFICES[h.office]?.name ?? h.office} ${yearLabel(h.year)}`}>
            <Mask s={s} p={p} office={h.office} living={p.alive} />
            <div class="imago-name">{shortName(p)}</div>
          </div>
        );
      })}
    </div>
  );
}

// ————————————————— The Forum —————————————————

type Kind = 'temple' | 'round' | 'basilica' | 'arch' | 'curia' | 'rostra' | 'portico' | 'column';
interface Landmark { name: string; kind: Kind; x: number; w: number; from: number; to?: number; tip: string }

/** The Forum Romanum seen from the Capitol, west (left) to east, as it stood in a given year. */
const FORUM: Landmark[] = [
  { name: 'Temple of Saturn', kind: 'temple', x: 8, w: 46, from: -497, tip: 'The treasury of the Roman people (aerarium) is in its podium.' },
  { name: 'Temple of Concord', kind: 'temple', x: 58, w: 40, from: -121, tip: 'Rebuilt by Opimius after he killed Gaius Gracchus. Someone wrote beneath the dedication: "the work of discord makes a temple of Concord."' },
  { name: 'Temple of Vespasian', kind: 'temple', x: 100, w: 30, from: 87, tip: 'Built by his sons for the deified Vespasian.' },
  { name: 'Rostra', kind: 'rostra', x: 134, w: 46, from: -338, tip: 'The speakers\' platform, decorated with the bronze beaks of ships taken at Antium.' },
  { name: 'Arch of Septimius Severus', kind: 'arch', x: 184, w: 36, from: 203, tip: 'For his victories over the Parthians.' },
  { name: 'Curia Hostilia', kind: 'curia', x: 224, w: 40, from: -650, to: -53, tip: 'The old Senate house, said to have been built by King Tullus Hostilius. Burned at Clodius\' funeral in 52 BC.' },
  { name: 'Curia Julia', kind: 'curia', x: 224, w: 40, from: -29, tip: 'The Senate house Caesar began and Augustus finished.' },
  { name: 'Basilica Aemilia', kind: 'basilica', x: 268, w: 70, from: -179, tip: 'Law courts, bankers and shops, rebuilt by the Aemilii again and again.' },
  { name: 'Basilica Sempronia', kind: 'basilica', x: 342, w: 60, from: -169, to: -54, tip: 'Built by the censor Tiberius Sempronius Gracchus, the father of the Gracchi.' },
  { name: 'Basilica Julia', kind: 'basilica', x: 342, w: 70, from: -46, tip: 'Caesar\'s basilica, where the centumviral court sits; idlers have scratched gaming boards into its steps.' },
  { name: 'Temple of Castor', kind: 'temple', x: 416, w: 40, from: -484, tip: 'Vowed at the battle of Lake Regillus, where the Twins fought for Rome.' },
  { name: 'Temple of Divus Julius', kind: 'temple', x: 460, w: 32, from: -29, tip: 'On the spot where Caesar\'s body was burned by the crowd.' },
  { name: 'Temple of Vesta', kind: 'round', x: 496, w: 30, from: -700, tip: 'The round temple where the Vestals keep the eternal fire.' },
  { name: 'Regia', kind: 'curia', x: 530, w: 26, from: -700, tip: 'The office of the Pontifex Maximus, once the house of the kings.' },
  { name: 'Temple of Antoninus and Faustina', kind: 'temple', x: 560, w: 36, from: 141, tip: 'For the deified empress, and later her husband.' },
  { name: 'Basilica of Maxentius', kind: 'basilica', x: 600, w: 74, from: 312, tip: 'The last and greatest basilica, vaulted like a bath. Constantine finished it and put his own colossal statue inside.' },
  { name: 'Arch of Titus', kind: 'arch', x: 678, w: 30, from: 81, tip: 'For the capture of Jerusalem; the relief shows the menorah carried in triumph.' },
];
const FW = 760, BASE = 120;

function Building({ kind, x, w, mine }: { kind: Kind; x: number; w: number; mine?: boolean }) {
  const stone = mine ? '#f0d58a' : '#efe6cf', edge = mine ? '#b8892d' : '#8a7350';
  const cols = (top: number, n: number) => Array.from({ length: n }, (_, i) => <rect key={i} x={x + 3 + (i * (w - 8)) / (n - 1)} y={top} width="2.4" height={BASE - 6 - top} fill={stone} stroke={edge} stroke-width="0.4" />);
  switch (kind) {
    case 'temple': return (<g>
      <rect x={x} y={BASE - 6} width={w} height="6" fill={stone} stroke={edge} stroke-width="0.6" />
      {cols(BASE - 46, Math.max(4, Math.round(w / 8)))}
      <rect x={x} y={BASE - 50} width={w} height="4" fill={stone} stroke={edge} stroke-width="0.6" />
      <path d={`M ${x - 1} ${BASE - 50} L ${x + w / 2} ${BASE - 64} L ${x + w + 1} ${BASE - 50} Z`} fill={stone} stroke={edge} stroke-width="0.6" />
    </g>);
    case 'round': return (<g>
      <rect x={x} y={BASE - 5} width={w} height="5" fill={stone} stroke={edge} stroke-width="0.6" />
      {cols(BASE - 34, 5)}
      <path d={`M ${x} ${BASE - 34} Q ${x + w / 2} ${BASE - 52} ${x + w} ${BASE - 34} Z`} fill="#c9a26a" stroke={edge} stroke-width="0.6" />
    </g>);
    case 'basilica': case 'portico': return (<g>
      <rect x={x} y={BASE - 4} width={w} height="4" fill={stone} stroke={edge} stroke-width="0.6" />
      {cols(BASE - 30, Math.round(w / 6))}
      <rect x={x} y={BASE - 34} width={w} height="4" fill={stone} stroke={edge} stroke-width="0.6" />
      {kind === 'basilica' && <><rect x={x + 6} y={BASE - 46} width={w - 12} height="12" fill={stone} stroke={edge} stroke-width="0.6" />
        <path d={`M ${x + 4} ${BASE - 46} L ${x + w / 2} ${BASE - 54} L ${x + w - 4} ${BASE - 46} Z`} fill="#a8573a" stroke={edge} stroke-width="0.5" /></>}
    </g>);
    case 'arch': return (<g>
      <rect x={x} y={BASE - 44} width={w} height="44" fill={stone} stroke={edge} stroke-width="0.6" />
      <path d={`M ${x + w * 0.3} ${BASE} V ${BASE - 22} A ${w * 0.2} ${w * 0.2} 0 0 1 ${x + w * 0.7} ${BASE - 22} V ${BASE} Z`} fill="#6b5640" />
      <rect x={x - 1} y={BASE - 48} width={w + 2} height="5" fill={stone} stroke={edge} stroke-width="0.6" />
    </g>);
    case 'curia': return (<g>
      <rect x={x} y={BASE - 40} width={w} height="40" fill="#d8c3a0" stroke={edge} stroke-width="0.6" />
      <rect x={x + w / 2 - 4} y={BASE - 18} width="8" height="18" fill="#6b5640" />
      <path d={`M ${x - 1} ${BASE - 40} L ${x + w / 2} ${BASE - 50} L ${x + w + 1} ${BASE - 40} Z`} fill="#a8573a" stroke={edge} stroke-width="0.5" />
    </g>);
    case 'rostra': return (<g>
      <rect x={x} y={BASE - 14} width={w} height="14" fill="#d8c3a0" stroke={edge} stroke-width="0.6" />
      {[0.2, 0.4, 0.6, 0.8].map((f) => <path key={f} d={`M ${x + w * f} ${BASE - 9} l 4 2 l -4 2 Z`} fill="#6b5a2a" />)}
    </g>);
    default: return null;
  }
}

/** The Forum as it stands this year, with the buildings your house has raised among the old ones. */
export function ForumView({ s }: { s: GameState }) {
  const now = FORUM.filter((l) => s.year >= l.from && (l.to === undefined || s.year <= l.to));
  const mine = s.player.works ?? [];
  // your works stand on the slopes behind, along the top of the drawing
  const slots = mine.slice(-6).map((w, i) => ({ ...w, x: 30 + i * 118, wd: w.kind === 'temple' ? 34 : w.kind === 'portico' ? 54 : 70 }));
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div class="forum-view">
      <svg viewBox={`0 0 ${FW} 150`} role="img" aria-label={`The Forum in ${yearLabel(s.year)}: ${now.map((l) => l.name).join(', ')}`}>
        <rect x="0" y="0" width={FW} height={BASE} fill="#f3e3bf" />
        <path d={`M 0 ${BASE - 70} Q 120 ${BASE - 98} 260 ${BASE - 84} T 520 ${BASE - 80} T ${FW} ${BASE - 92} V ${BASE} H 0 Z`} fill="#e6d3a8" />
        {slots.map((w, i) => (
          <g key={i} transform={`translate(0 -58) scale(1)`} onMouseEnter={() => setHover(`${w.name} (${yearLabel(w.year)}): built by your house`)} onMouseLeave={() => setHover(null)}>
            <Building kind={w.kind} x={w.x} w={w.wd} mine />
          </g>
        ))}
        <rect x="0" y={BASE} width={FW} height={150 - BASE} fill="#c9b089" />
        <path d={`M 0 ${BASE + 12} H ${FW}`} stroke="#b39a73" stroke-dasharray="6 5" />
        <text x={FW / 2} y={BASE + 24} text-anchor="middle" font-size="8" fill="#5b4636">VIA SACRA</text>
        {now.map((l) => (
          <g key={l.name} onMouseEnter={() => setHover(`${l.name}: ${l.tip}`)} onMouseLeave={() => setHover(null)} style={{ cursor: 'help' }}>
            <Building kind={l.kind} x={l.x} w={l.w} />
          </g>
        ))}
      </svg>
      <div class="small forum-caption">{hover ?? `The Forum in ${yearLabel(s.year)}, from the Capitol. ${mine.length ? `Your house has raised ${mine.length} building${mine.length > 1 ? 's' : ''} here (in gold).` : 'Endow a public building (Actions) to see your name in stone here.'} ${overWord()} a building.`}</div>
    </div>
  );
}
