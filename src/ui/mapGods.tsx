// The gods of the known world on the map (R497): the Gods view draws the great sanctuaries Rome knew, each with what
// befell it in the year shown (a temple, an oracle, the Mysteries, an altar of Rome and the emperor, a druids' grove, a
// church of the Christians; in ash where it lies burned, sacked or banned), and the roads by which foreign gods came to
// Rome: solid for a god of Rome's public worship (by the Senate's vote or an emperor's will), dashed for one worshipped by
// private devotion, grey and dotted while Rome bans the rites. Hovered or focused, the line beneath the map tells the sanctuary's story or the god's, and what you
// did there yourself (initiated at Eleusis, a question at Delphi, a season or a command there). The data and its sources
// are in data/sacra.ts; the layout is pure, so the tests can check it.
// R498: the gods beyond the frontier (the Germans' groves, Zalmoxis, Armenia's temples, Anahita's fire, Dushara, Ammon,
// Philae) are marked in the years Rome knew them; the road of a god you worship yourself is edged in gold and says so,
// and the god a friend abroad sent your house (engine/deusHospitis.ts) has a gold road of its own from his country.
// R499: the faith goes out: Christ's roads run beyond the frontier, each ending in an arrowhead, to the kingdoms whose
// kings took it (Armenia, Iberia, Aksum) and the peoples it reached (the Goths, the Himyarites); and the old gods' end:
// Rome stops paying for their worship in 382 and forbids every sacrifice in 392, and their sanctuaries are shut.
import { overWord } from './pointing';
import type { Exterus, GameState } from '../engine/types';
import { project } from '../data/mapPath';
import { POWER_DEFS, seatIn } from '../data/powers';
import { ROME_LONLAT } from '../data/world';
import { GOD_ROADS, OLD_GODS_BANNED, OLD_GODS_UNPAID, SACRA, inRuin, roadShown, roadState, sacrumShown, type GodRoad, type Sacrum, type SacrumKind, type SacrumLine } from '../data/sacra';
import { isChristian } from '../engine/religionState';
import { hostTown } from '../engine/hospites';
import { isWoman } from '../engine/exteri';
import { lifeOf, spanYears } from '../engine/iterVitae';
import { yearLabel } from '../engine/util';
import type { Box } from './map';
import { seaNameBoxes } from './mapSeas';

/** The ink of the gods: a deep violet, apart from the reds of war, the browns of the roads and the slate of the raiders. */
export const GOD_INK = '#4b3560';
export const ROAD_INK = '#6b4a8a';
export const BANNED_INK = '#8a7f70';
const MARBLE = '#f7f0de', ASH = '#bfae94';
/** Your own: the gold of your house's marks on the map (a guest-friend's house, the places of your life), and a darker
 *  gold for the road of a god a friend abroad sent your house. */
const OWN_GOLD = '#c9a227', GIFT_INK = '#9a6a10';
/** The marks, each standing on its point at scale 1: a temple of four columns under a pediment (10.8 by 9.6), an altar
 *  with horns (7.2 by 7.4), an oak (9 by 10.2), and the fish the Christians drew (13 by 7.4, a stroke). */
export const TEMPLE_D = 'M-5.2 0H5.2V-1.1H-5.2ZM-4.4 -1.1V-5.6H-3.2V-1.1ZM-1.8 -1.1V-5.6H-0.6V-1.1ZM0.6 -1.1V-5.6H1.8V-1.1ZM3.2 -1.1V-5.6H4.4V-1.1ZM-5.4 -5.6H5.4V-6.6H-5.4ZM-5.4 -6.8L0 -9.6L5.4 -6.8Z';
export const ALTAR_D = 'M-3.6 0H3.6V-1H-3.6ZM-2.8 -1V-5H2.8V-1ZM-3.4 -5H3.4V-6H-3.4ZM-3.4 -6V-7.4L-2 -6ZM3.4 -6V-7.4L2 -6Z';
export const GROVE_D = 'M-0.7 0V-3.2H0.7V0ZM0 -3.1C-3.9 -3.1 -4.6 -6.3 -2.6 -7.5C-2.7 -9.6 -0.4 -10.3 0.6 -9.2C2.7 -9.8 4.5 -7.7 3.2 -6.1C4.4 -4.3 2.8 -3.1 0 -3.1Z';
export const FISH_D = 'M6.2 -3.6C3.6 -7.8 -2.8 -7.6 -6.2 -1.4M6.2 -3.6C3.6 0.6 -2.8 0.4 -6.2 -5.8';
const GLYPH: Record<SacrumKind, string> = { temple: TEMPLE_D, oracle: TEMPLE_D, mysteries: TEMPLE_D, altar: ALTAR_D, grove: GROVE_D, church: FISH_D };
/** Each mark's room, around its point at scale 1: [left, top, right, bottom]. */
const ROOM: Record<SacrumKind, Box> = { temple: [-5.6, -9.9, 5.6, 0.3], oracle: [-5.6, -9.9, 5.6, 0.3], mysteries: [-5.6, -9.9, 5.6, 0.3], altar: [-3.8, -7.7, 3.8, 0.3], grove: [-4.8, -10.5, 4.8, 0.3], church: [-6.8, -8, 6.8, 0.8] };

type Anchor = 'start' | 'middle' | 'end';
export interface GodMark { id: string; name: string; kind: SacrumKind; ruin: boolean; x: number; y: number; k: number; fs: number; word?: { x: number; y: number; a: Anchor } }
/** A road drawn: a god's road into Rome (`mine` if you worship that god yourself), the road of a god a friend abroad
 *  sent your house (`friend`, his key in s.exteri; its id "x:<key>"), or a road out of the empire (`out`, the land it
 *  reaches, with an arrowhead `tip` at its end). `label` names it for the keyboard. */
export interface GodPath { id: string; d: string; ax: number; ay: number; state: ReturnType<typeof roadState>; mine?: boolean; friend?: string; out?: string; tip?: string; label: string }

const f1 = (v: number): string => v.toFixed(1);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function textBox(x: number, y: number, text: string, size: number, anchor: Anchor, k = 0.55): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}
/** The lines whose time has come, each with its year after it unless it is timeless, runs for a span or is bare. Pure. */
export function toldLines(lines: SacrumLine[], year: number, month: number): string[] {
  const now = year * 12 + month;
  return lines.filter((l) => now >= l.from * 12 + (l.fromMonth ?? 0) && (l.to === undefined || year <= l.to))
    .map((l) => (l.from <= -1000 || l.to !== undefined || l.bare ? l.text : `${l.text} (${yearLabel(l.from)})`));
}
const list = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The sanctuaries that stand in the state's year and month, and the gods' roads drawn. Pure. */
export const sacraNow = (s: GameState): Sacrum[] => SACRA.filter((x) => sacrumShown(x, s.year, s.month));
export const godRoadsNow = (s: GameState): GodRoad[] => GOD_ROADS.filter((r) => roadShown(r, s.year, s.month));

/** The cults a man can join (engine/religionState.ts CULTS), by the road of their god on this map. */
const CULT_ROAD: Record<string, string> = { bacchus: 'bacchus', isis: 'isis', magna_mater: 'magna', mithras: 'mithras', christ: 'christ' };
/** What a god's road says to one of the god's own worshippers. */
const OWN_LINE: Record<string, string> = { bacchus: 'You are one of his initiates.', isis: 'You are one of her initiates.', magna: 'You keep her rites.', mithras: 'You are one of his initiates.', christ: 'You are one of them.' };
/** The roads of the gods you worship yourself, by the cults you have joined. Pure. */
export function ownGodRoads(s: GameState): Set<string> {
  return new Set((s.religion?.cults ?? []).map((c) => CULT_ROAD[c]).filter((r): r is string => !!r));
}
/** The gods your friends abroad sent your house that it keeps (R456): set up in its household shrine, given to a temple
 *  of Rome, or put away in a chest; not one still on its way, nor the gift your house sent to Jerusalem. Pure. */
export function friendGods(s: GameState): { key: string; x: Exterus }[] {
  return Object.entries(s.exteri ?? {}).filter(([, x]) => !!x.deus && ['home', 'temple', 'kept'].includes(x.deus.where)).map(([key, x]) => ({ key, x }));
}
/** How far a friend's god's road bows: the other way from most of the gods' roads, a little more for each after the first. */
const FRIEND_BOW = -0.14;

/** A god's road from where the god came from to Rome: a curve bowed by its share of the length (north for a positive
 *  share, whichever way it runs), stopping short of Rome's mark so the roads meet around it. Pure. */
export function godArc(ax: number, ay: number, bx: number, by: number, bow: number, trim: number): string {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, cut = Math.min(trim, len * 0.2);
  const x1 = bx - ux * cut, y1 = by - uy * cut;
  const sign = ux >= 0 ? 1 : -1;
  const cx = (ax + x1) / 2 + uy * bow * len * sign, cy = (ay + y1) / 2 - ux * bow * len * sign;
  return `M${f1(ax)} ${f1(ay)}Q${f1(cx)} ${f1(cy)} ${f1(x1)} ${f1(y1)}`;
}
/** The arrowhead at the end of a road out of the empire: a small triangle on the road's end, pointing the way the curve
 *  runs there (from its control point to its end). Pure. */
export function arrowTip(d: string, size: number): string {
  const [cx, cy, x1, y1] = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).slice(2, 6);
  const dx = x1 - cx, dy = y1 - cy, len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, h = size * 0.6, w = size * 0.55;
  const bx = x1 - ux * h, by = y1 - uy * h;
  return `M${f1(x1 + ux * h)} ${f1(y1 + uy * h)}L${f1(bx - uy * w)} ${f1(by + ux * w)}L${f1(bx + uy * w)} ${f1(by - ux * w)}Z`;
}

/** Where the Gods view draws its roads and marks: each sanctuary on its town or the nearest free spot (`place`, ui/map.tsx
 *  placeHouse), its name beside it where there is room, clear of the seas' names, and the map does not write it already
 *  (`named`); each mark and name is added to `taken`. The roads take no room: a name may stand over a road. Pure but for `taken`. */
export function godsLayout(s: GameState, o: { known: boolean; z: number; frame: Box; taken: Box[]; place: (cx: number, cy: number, k: number, name: string) => [number, number]; named?: (name: string) => boolean }): { roads: GodPath[]; marks: GodMark[] } {
  const { known, z, frame, taken } = o;
  const [rx, ry] = project(...ROME_LONLAT);
  const own = ownGodRoads(s);
  const roads: GodPath[] = godRoadsNow(s).map((r) => {
    const [ax, ay] = project(...r.from);
    if (r.to) {
      // R499: a road out of the empire, to the land the faith reached, with an arrowhead at its end
      const [bx, by] = project(...r.to);
      const d = godArc(ax, ay, bx, by, r.bow, 6 * z);
      return { id: r.id, d, ax, ay, state: roadState(r, s.year), out: r.toPlace, tip: arrowTip(d, (known ? 7 : 6) * z), label: `${cap(r.god)}, from ${r.place} to ${r.toPlace}` };
    }
    return { id: r.id, d: godArc(ax, ay, rx, ry, r.bow, 7 * z), ax, ay, state: roadState(r, s.year), mine: own.has(r.id), label: `${cap(r.god)}, from ${r.place}` };
  });
  // R498: the god a friend abroad sent your house, from the seat of his people in the year your house came to know him
  friendGods(s).forEach(({ key, x }, i) => {
    const def = POWER_DEFS[x.power];
    if (!def) return;
    const seat = seatIn(def, x.since);
    const [ax, ay] = project(seat.lon, seat.lat);
    roads.push({ id: `x:${key}`, d: godArc(ax, ay, rx, ry, FRIEND_BOW - 0.05 * i, 7 * z), ax, ay, state: 'devotion', friend: key, label: `${cap(x.deus!.short)}, from ${hostTown(x.power, x.name, x.since)}` });
  });
  const inFrame = (b: Box): boolean => b[0] > frame[0] && b[2] < frame[2] && b[1] > frame[1] && b[3] < frame[3];
  const k = (known ? 0.95 : 0.75) * z;
  const fs = (known ? 11 : 8.5) * z;
  const seaNames = seaNameBoxes(known, z);
  const marks: GodMark[] = [];
  for (const m of sacraNow(s)) {
    const [cx, cy] = project(...m.at);
    if (cx < frame[0] || cx > frame[2] || cy < frame[1] || cy > frame[3]) continue;
    const [x, y] = o.place(cx, cy, k, m.name);
    const r = ROOM[m.kind];
    const box: Box = [x + r[0] * k, y + r[1] * k, x + r[2] * k, y + r[3] * k];
    taken.push(box);
    const c = (r[2] + 1) * k;
    const tries: [number, number, Anchor][] = [[x + c, y - 2.4 * k, 'start'], [x - c, y - 2.4 * k, 'end'], [x, box[1] - 1.4 * k, 'middle'], [x, y + fs * 0.95, 'middle']];
    let word: GodMark['word'];
    if (!o.named?.(m.name)) for (const [tx, ty, a] of tries) {
      const b = textBox(tx, ty, m.name, fs, a);
      if (!inFrame(b) || taken.some((q) => overlaps(q, b)) || seaNames.some((q) => overlaps(q, b))) continue;
      taken.push(b);
      word = { x: tx, y: ty, a };
      break;
    }
    marks.push({ id: m.id, name: m.name, kind: m.kind, ruin: inRuin(m, s.year, s.month), x, y, k, fs, word });
  }
  return { roads, marks };
}

/** What you did at a sanctuary yourself: initiated at Eleusis, a question at Delphi, and the places of your life (a
 *  season, a command, a post) that are its town. '' if nothing. */
function ownRites(s: GameState, x: Sacrum): string {
  const out: string[] = [];
  const done = s.player.decisions ?? {};
  const when = (id: string): string | undefined => { const m = done[`${s.playerId}:${id}`]; return m === undefined ? undefined : yearLabel(Math.floor(m / 12)); };
  if (x.id === 'eleusis' && when('eleusis')) out.push(`You were initiated here in ${when('eleusis')}.`);
  if (x.id === 'delphi' && when('delphi')) out.push(`You last put a question to the god here in ${when('delphi')}.`);
  const here = lifeOf(s).places.find((p) => p.name === x.name);
  if (here) out.push(`Your own days here: ${here.spans.map((sp) => `${sp.text} (${spanYears(sp)})`).join('; ')}.`);
  if (x.kind === 'church' && isChristian(s)) out.push('You share their faith.');
  return out.join(' ');
}

/** A sanctuary told: its lines that year, and what you did there. Pure. */
export function sacrumLine(s: GameState, id: string): string {
  const x = SACRA.find((m) => m.id === id);
  if (!x) return '';
  const told = `${cap(x.name)}, ${toldLines(x.lines, s.year, s.month).join('; ')}.`;
  const mine = ownRites(s, x);
  return mine ? `${told} ${mine}` : told;
}

const STATE_LINE: Record<GodPath['state'], string> = {
  vote: 'Rome worships this god publicly, at the state\'s cost.',
  devotion: 'Rome has given this god no temple of its own: those who worship do so privately.',
  banned: 'Rome bans these rites this year.',
};
/** How the god stands this year, in words: the road's own line where it has one (a king's faith, a hunted faith), else
 *  what the old gods' end means for it (382: no more of the state's money; 392: every sacrifice forbidden), else the
 *  plain words. Pure. */
export function godStateLine(r: GodRoad, year: number): string {
  const st = roadState(r, year);
  const own = st === 'vote' ? r.voteLine : st === 'devotion' ? r.devotionLine : r.bannedLine;
  if (own) return own;
  if (r.oldGod && st === 'banned' && year >= OLD_GODS_BANNED) return 'Theodosius has forbidden every sacrifice to the old gods, even a lamp or incense in a man\'s own house.';
  const wasPublic = r.how === 'vote' || (r.votedFrom !== undefined && year >= r.votedFrom);
  if (r.oldGod && st === 'devotion' && year >= OLD_GODS_UNPAID && wasPublic) return 'Since Gratian ended the state\'s payments to the old gods in 382, this god\'s temples live on what worshippers give.';
  return STATE_LINE[st];
}
/** A god's road told: how the god came and what befell the worship, how Rome (or the land a road out of the empire
 *  reaches) stands to it this year, and whether you worship the god yourself; or, for a road "x:<key>", where the god a
 *  friend abroad sent your house stands. Pure. */
export function godRoadLine(s: GameState, id: string): string {
  if (id.startsWith('x:')) return friendGodLine(s, id.slice(2));
  const r = GOD_ROADS.find((x) => x.id === id);
  if (!r) return '';
  const told = `${cap(r.god)} ${toldLines(r.lines, s.year, s.month).join('; ')}. ${godStateLine(r, s.year)}`;
  return ownGodRoads(s).has(r.id) ? `${told} ${OWN_LINE[r.id]}` : told;
}
/** The god a friend abroad sent your house: who sent it from where, and where it stands now. Pure. */
export function friendGodLine(s: GameState, key: string): string {
  const x = s.exteri?.[key];
  const d = x?.deus;
  if (!x || !d) return '';
  const his = isWoman(x) ? 'her' : 'his';
  const where = d.where === 'home' ? 'stands in your household shrine, beside the Lares'
    : d.where === 'temple' ? `stands in ${d.at ?? 'a temple of Rome'}, with ${his} name on the base`
    : 'lies in its chest in your house';
  // R499: Theodosius' law forbids even the household's lamp and incense, and the temples are shut (Theodosian Code 16.10.12)
  const law = s.year < OLD_GODS_BANNED ? '' : d.where === 'home' ? ' Since Theodosius\' law of 392, even a lamp or incense before it is forbidden.'
    : d.where === 'temple' ? ' The temple is shut now, by Theodosius\' law.' : '';
  return `${cap(d.short)}, which ${x.at === 'dead' ? 'your late guest-friend' : 'your guest-friend'} ${x.name} sent your house from ${hostTown(x.power, x.name, x.since)}, ${where}.${law}`;
}

/** The line beneath the map while nothing is hovered: which foreign gods Rome worships publicly, which are worshipped by
 *  private devotion, and whose rites are banned; where a god's faith has gone out beyond the frontier; and your own gods.
 *  Pure. */
export function godsSummary(s: GameState): string {
  const rs = godRoadsNow(s);
  const home = rs.filter((r) => !r.to);
  const by = (st: GodPath['state']) => home.filter((r) => roadState(r, s.year) === st).map((r) => r.god);
  const [v, d, b] = [by('vote'), by('devotion'), by('banned')];
  const parts = [
    v.length ? `Rome keeps the public worship of ${list(v)}` : '',
    d.length ? `${list(d)} ${d.length > 1 ? 'are' : 'is'} worshipped by private devotion` : '',
    b.length ? `the rites of ${list(b)} are banned` : '',
  ].filter(Boolean);
  // R499: a god's faith gone out beyond the frontier, and the lands where it is hunted
  const outs = rs.filter((r) => r.to);
  const abroad = [...new Set(outs.map((r) => r.god))].map((g) => {
    const its = outs.filter((r) => r.god === g);
    const hunted = its.filter((r) => roadState(r, s.year) === 'banned').map((r) => r.toPlace ?? '');
    return `${g}'s faith has gone out beyond the frontier to ${list(its.map((r) => r.toPlace ?? ''))}${hunted.length ? `, and is hunted among ${list(hunted)}` : ''}`;
  });
  // R498: your own gods, the cults you have joined and the gods your friends abroad sent your house
  const own = ownGodRoads(s);
  const mine = rs.filter((r) => own.has(r.id)).map((r) => r.god);
  const gifts = friendGods(s).map(({ x }) => x.deus!.short);
  const yours = [mine.length ? `you worship ${list(mine)} yourself` : '', gifts.length ? `your house keeps ${list(gifts)}, sent by ${gifts.length > 1 ? 'friends' : 'a friend'} abroad` : ''].filter(Boolean);
  return `The gods of the known world in ${yearLabel(s.year)}.${parts.length ? ` ${cap(parts.join('; '))}.` : ''}${abroad.length ? ` ${cap(abroad.join('; '))}.` : ''}${yours.length ? ` ${cap(yours.join('; '))}.` : ''} ${overWord()} a sanctuary or a god's road for its story.`;
}

const ROAD_STROKE: Record<GodPath['state'], string> = { vote: ROAD_INK, devotion: ROAD_INK, banned: BANNED_INK };
/** The gods' roads into Rome: a pale halo, the road, a small ring where the god came from, and a wide unseen stroke
 *  that takes the hover and the keyboard; a road out of the empire ends in an arrowhead. */
export function GodRoads({ roads, known, z, hover, setHover }: { roads: GodPath[]; known: boolean; z: number; hover?: string; setHover: (k: string | undefined) => void }) {
  return (
    <>
      {roads.map((r) => {
        const key = '`' + r.id, hot = hover === key;
        const w = (known ? 2.2 : 1.8) * z + (hot ? 1.2 * z : 0);
        const dash = r.friend ? `${f1(2.6 * z)} ${f1(2.6 * z)}` : r.state === 'devotion' ? `${f1(7 * z)} ${f1(4 * z)}` : r.state === 'banned' ? `${f1(1.6 * z)} ${f1(3.4 * z)}` : undefined;
        const ink = r.friend ? GIFT_INK : ROAD_STROKE[r.state];
        return (
          <g key={r.id} class={`map-god-road ${r.state}${r.mine ? ' mine' : ''}${r.friend ? ' gift' : ''}${r.out ? ' out' : ''}`} data-god-road={r.id}>
            <path d={r.d} fill="none" stroke="#f7f0de" stroke-width={w + 3 * z} stroke-linecap="round" opacity=".85" pointer-events="none" />
            {r.mine && <path d={r.d} fill="none" stroke={OWN_GOLD} stroke-width={w + 2 * z} stroke-linecap="round" pointer-events="none" />}
            <path d={r.d} fill="none" stroke={ink} stroke-width={w} stroke-linecap="round" stroke-dasharray={dash} opacity={r.state === 'banned' ? 0.75 : 0.95} pointer-events="none" />
            {r.tip && <path d={r.tip} fill={ink} stroke="#f7f0de" stroke-width={1.4 * z} stroke-linejoin="round" paint-order="stroke" opacity={r.state === 'banned' ? 0.75 : 0.95} pointer-events="none" />}
            <circle cx={r.ax} cy={r.ay} r={2.4 * z} fill={r.mine || r.friend ? OWN_GOLD : '#f7f0de'} stroke={ink} stroke-width={1.4 * z} pointer-events="none" />
            <path d={r.d} fill="none" stroke="transparent" stroke-width={(known ? 14 : 11) * z} pointer-events="stroke" tabIndex={0} role="img" aria-label={r.label}
              onMouseEnter={() => setHover(key)} onFocus={() => setHover(key)} onBlur={() => setHover(undefined)}><title>{r.label}</title></path>
          </g>
        );
      })}
    </>
  );
}

/** The sanctuaries: each takes the hover and the keyboard (an unseen box a little larger than the mark). */
export function GodMarks({ s, marks, z, hover, setHover }: { s: GameState; marks: GodMark[]; z: number; hover?: string; setHover: (k: string | undefined) => void }) {
  return (
    <>
      {marks.map((m) => {
        const key = '|' + m.id, hot = hover === key;
        const k = m.k * (hot ? 1.12 : 1);
        const title = sacrumLine(s, m.id);
        const r = ROOM[m.kind];
        const ink = m.ruin ? '#6f5d4c' : GOD_INK;
        const sw = ((m.kind === 'church' ? 1.5 : 0.9) * z / k).toFixed(2);
        return (
          <g key={m.id} class={`map-sacrum map-focus${m.ruin ? ' ruin' : ''}`} data-sacrum={m.id} pointer-events="all" tabIndex={0} role="img" aria-label={title}
            onMouseEnter={() => setHover(key)} onFocus={() => setHover(key)} onBlur={() => setHover(undefined)}>
            <title>{title}</title>
            <rect x={m.x + (r[0] - 1) * m.k} y={m.y + (r[1] - 1) * m.k} width={(r[2] - r[0] + 2) * m.k} height={(r[3] - r[1] + 2) * m.k} fill="transparent" />
            <path d={GLYPH[m.kind]} transform={`translate(${f1(m.x)} ${f1(m.y)}) scale(${k.toFixed(2)})`} fill={m.kind === 'church' ? 'none' : m.ruin ? ASH : MARBLE} stroke={ink} stroke-width={sw} stroke-linejoin="round" stroke-linecap="round" opacity={m.ruin ? 0.8 : 1} />
            {m.word && <text x={m.word.x} y={m.word.y} text-anchor={m.word.a} class="map-god-name" style={{ fontSize: `${f1(m.fs)}px`, fill: m.ruin ? '#6f5d4c' : GOD_INK }}>{m.name}</text>}
          </g>
        );
      })}
    </>
  );
}

/** The legend's words for the roads out of the empire, with the kinds of line among them this year. Pure. */
export function outLegend(roads: GodPath[]): string {
  const outs = roads.filter((r) => r.out);
  const how = [
    outs.some((r) => r.state === 'vote') ? 'solid where its king has taken it' : '',
    outs.some((r) => r.state === 'devotion') ? 'dashed where only a few keep it' : '',
    outs.some((r) => r.state === 'banned') ? 'dotted where it is hunted' : '',
  ].filter(Boolean);
  return `Christ's faith going out beyond the frontier${how.length ? ` (${how.join(', ')})` : ''}`;
}

/** The legend's entries: the kinds of mark and of road the map shows. */
export function GodLegend({ marks, roads }: { marks: GodMark[]; roads: GodPath[] }) {
  const has = (k: SacrumKind[]) => marks.some((m) => k.includes(m.kind) && !m.ruin);
  const ico = (d: string, w: number, h: number, vb: string, opts?: { fish?: boolean; ruin?: boolean }) => (
    <svg class="pin-ico" viewBox={vb} width={w} height={h}><path d={d} fill={opts?.fish ? 'none' : opts?.ruin ? ASH : MARBLE} stroke={opts?.ruin ? '#6f5d4c' : GOD_INK} stroke-width={opts?.fish ? 1.5 : 0.9} stroke-linejoin="round" stroke-linecap="round" /></svg>
  );
  const line = (st: GodPath['state']) => (
    <svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={ROAD_STROKE[st]} stroke-width="2.4" stroke-linecap="round" stroke-dasharray={st === 'devotion' ? '7 4' : st === 'banned' ? '1.6 3.4' : undefined} /></svg>
  );
  return (
    <>
      {has(['temple', 'oracle', 'mysteries']) && <span>{ico(TEMPLE_D, 13, 12, '-6 -10.5 12 11')} a sanctuary (hover or tap for its story)</span>}
      {has(['altar']) && <span>{ico(ALTAR_D, 9, 10, '-4 -8 8 8.5')} an altar of Rome and the emperor</span>}
      {has(['grove']) && <span>{ico(GROVE_D, 10, 11, '-5 -10.8 10 11.2')} a sacred grove</span>}
      {has(['church']) && <span>{ico(FISH_D, 14, 9, '-7 -8.4 14 9.6', { fish: true })} a church of the Christians</span>}
      {marks.some((m) => m.ruin) && <span>{ico(TEMPLE_D, 13, 12, '-6 -10.5 12 11', { ruin: true })} burned, sacked or banned</span>}
      {roads.some((r) => r.state === 'vote' && !r.out) && <span>{line('vote')} a god of Rome's public worship</span>}
      {roads.some((r) => r.state === 'devotion' && !r.friend && !r.out) && <span>{line('devotion')} a god worshipped by private devotion</span>}
      {roads.some((r) => r.state === 'banned' && !r.friend && !r.out) && <span>{line('banned')} a god whose rites Rome bans</span>}
      {roads.some((r) => r.out) && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H19" stroke={ROAD_INK} stroke-width="2.4" stroke-linecap="round" /><path d="M24.5 0L17.5 -3.6V3.6Z" fill={ROAD_INK} /></svg> {outLegend(roads)}</span>}
      {roads.some((r) => r.mine) && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={OWN_GOLD} stroke-width="4.4" stroke-linecap="round" /><path d="M2 0H24" stroke={ROAD_INK} stroke-width="2.4" stroke-linecap="round" /></svg> a god you worship yourself</span>}
      {roads.some((r) => r.friend) && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={GIFT_INK} stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.6 2.6" /></svg> a god a friend abroad sent your house</span>}
    </>
  );
}
