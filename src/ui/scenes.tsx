// Scenes: the moments that deserve more than a paragraph. The results board on election night, the
// wax masks of your ancestors in the atrium, and the Senate
// dividing on a motion. Each is drawn from the game state; none of them changes it.
import { wasSlave } from '../engine/libertusState';
import { hasAtrium } from '../engine/house';
import { useState } from 'preact/hooks';
import { About } from './common';
import type { GameState, Person } from '../engine/types';
import { imperialNames } from '../engine/factionNames';
import { OFFICES } from '../data/offices';
import { factionName } from '../engine/factionNames';
import { houseHasMasks, playerHouseAll, shortName, yearLabel } from '../engine/util';
import { coinSpec, smokeOf, waxSvg } from './coinSvg';
import { vignetteFor } from './vignettes';
import type { OpusKind } from '../data/opera';
import { onGround as far } from './cityHills';
import { ForumBuilding, ForumPlate, PLATE, type ForumKind } from './forumArt';

// ————————————————— Election night —————————————————

/** Everybody who stood, in the order the votes put them: a list, as it was painted up in the Forum. */
export function ElectionBoard({ s }: { s: GameState }) {
  const e = s.player.lastElection;
  if (!e) return null;
  const senate = imperialNames(s) && s.year >= 14;
  const named = senate && e.office === 'consul' && e.year >= 284; // the emperors name the consuls (engine/historyLock.ts consulsNamed)
  const me = e.rows.findIndex((r) => r.id === s.playerId);
  // the first of them, and whoever stands next to you or next to the line
  const rows = e.rows.map((r, i) => ({ r, i })).filter(({ i }) => i < 6 || Math.abs(i - me) <= 1 || i === e.seats - 1 || i === e.seats).slice(0, 14);
  return (
    <details class="board">
      <summary>{named ? 'The names put before the emperors' : 'Everyone who stood'}, for {e.seats === 1 ? 'one seat' : `${e.seats} seats`}, {OFFICES[e.office]?.name} for {yearLabel((e.month ?? 6) < 6 ? e.year : e.year + 1)}</summary>
      <ol>
        {rows.map(({ r, i }) => {
          const p = s.people[r.id], you = r.id === s.playerId;
          return <li value={i + 1} class={`${you ? 'you' : ''} ${i < e.seats ? 'won' : ''}`} key={r.id}>{you ? 'You' : p ? shortName(p) : 'A man since dead'}{p && !you && <span class="muted">, {factionName(s, p.faction)}</span>}{i < e.seats && <em> {named ? 'named' : 'elected'}</em>}</li>;
        })}
      </ol>
    </details>
  );
}

// ————————————————— The triumph —————————————————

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
          ? <p class="small muted">The old masks of your house's ancestors, consuls of past generations, look down from the cupboards of your atrium; they are older than the family tree the game keeps. No one since has added his own. A curule office (aedile, praetor, consul, censor) earns the right to a wax mask, carried at the funerals of your house forever after.</p>
          : wasSlave(s, s.playerId) ? <p class="small muted">There are no masks in the house of a man who was born a slave, and no office is open to him that would earn one. They are open to a son who is born free.</p>
          : <p class="small muted">{hasAtrium(s) ? 'The cupboards in your atrium are empty.' : 'There are no masks in your house.'} A man who holds a curule office (aedile, praetor, consul, censor) earns the right to a wax mask, carried at the funerals of his house forever after. You could be the first {nomen} to have one.</p>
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
          {houseHasMasks(s) && ['heir', 'nobilis', 'patrician'].includes(s.sflags.background ?? '') && <p class="small muted">Behind them hang the masks of {s.sflags.background === 'heir' ? 'four consuls' : 'older men'} of your house, from before the family tree that the game keeps.</p>}
          <About>Wax masks of the men of your house who held curule office, with their honours painted beneath. At a funeral, actors wear them and walk before the bier, so that all your ancestors come to bury you.</About>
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

interface Landmark { name: string; kind: ForumKind; x: number; w: number; from: number; to?: number; tip: string }

/** The Forum Romanum seen from the Capitol, west (left) to east, as it stood in a given year. Places are measured in halves of the plate's units. */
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
  { name: 'Basilica of Maxentius', kind: 'basilica', x: 600, w: 74, from: 312, tip: 'The last and greatest basilica, vaulted like a bath. Maxentius began it.' },
  { name: 'Arch of Titus', kind: 'arch', x: 678, w: 30, from: 81, tip: 'For the capture of Jerusalem; the relief shows the menorah carried in triumph.' },
];
/** the gaps between the great buildings, where a new one shows above the roofs */
const SITES = [132, 596, 664, 500, 224, 306];
/** the year Rome began to be faced in marble: Augustus boasted of finding it brick */
export const MARBLE = -20;

/** what stood there in a year */
export const forumIn = (year: number): Landmark[] => FORUM.filter((l) => year >= l.from && (l.to === undefined || year <= l.to));

/** one of his own on the slope, as the city draws it (ui/cityHills.ts), with its flag */
const onHill = (w: { kind: OpusKind; name: string; bare?: 1 }, x: number, wd: number): string => far({ kind: w.name.startsWith('Theatre of') ? 'theatre' : w.kind, bare: !!w.bare }, x + wd / 2, PLATE.hill, wd, 104);
/** The Forum as it stands this year, with the buildings your house has raised among the old ones. */
export function ForumView({ s }: { s: GameState }) {
  const now = forumIn(s.year);
  const mine = s.player.works ?? [];
  // your works stand on the slopes behind, above the roofs of the square
  const slots = mine.slice(-6).map((w, i) => ({ ...w, x: SITES[i] * 2, wd: w.kind === 'temple' ? 76 : w.kind === 'portico' ? 116 : 148 }));
  const [told, setTold] = useState<string | null>(null);
  const tell = (text: string) => ({ tabIndex: 0, role: 'img' as const, 'aria-label': text, onMouseEnter: () => setTold(text), onMouseLeave: () => setTold(null), onFocus: () => setTold(text), onBlur: () => setTold(null), onClick: () => setTold(text) });
  return (
    <div class="forum-view">
      <div class="forum-plate">
        <svg class="forum-art" viewBox={`0 ${PLATE.top} ${PLATE.w} ${PLATE.h - PLATE.top}`} role="group" aria-label={`The Forum in ${yearLabel(s.year)}: ${now.map((l) => l.name).join(', ')}`}>
          <ForumPlate year={s.year} back={slots.map((w, i) => (
            <g key={i} class="fa-place" {...tell(`${w.name} (${yearLabel(w.year)}): built by your house`)}>
              <rect x={w.x - 8} y={PLATE.hill} width={w.wd + 16} height="60" class="fa-terrace" />
              <g dangerouslySetInnerHTML={{ __html: onHill(w, w.x, w.wd) }} />
              <rect x={w.x - 8} y={PLATE.hill - 136} width={w.wd + 16} height="152" fill="transparent" />
            </g>
          ))}>
            {now.map((l) => (
              <g key={l.name} class="fa-place" {...tell(`${l.name}: ${l.tip}`)}>
                <ForumBuilding kind={l.kind} x={l.x * 2 + 12} w={l.w * 1.94} base={PLATE.base} m={s.year >= MARBLE ? 'stone' : 'tufa'} />
                <rect x={l.x * 2 + 6} y={PLATE.base - 150} width={l.w * 2 + 6} height="150" fill="transparent" />
              </g>
            ))}
          </ForumPlate>
        </svg>
      </div>
      <div class="small forum-caption">{told ?? `The Forum in ${yearLabel(s.year)}, from the Capitol. ${mine.length ? `Your house has raised ${mine.length} building${mine.length > 1 ? 's' : ''} here, ${mine.length > 1 ? 'those' : 'the one'} with a red flag on the hill.` : 'Endow a public building (Actions) to see your name in stone here.'} Point at a building, or press it, to read of it.`}</div>
    </div>
  );
}
