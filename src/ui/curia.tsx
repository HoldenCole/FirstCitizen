// The Senate house drawn (ui/curiaArt.ts): the senators on their benches, a block for each side of opinion, the consuls in
// their chairs on the floor and the men who lead before their own. A motion gets them on their feet: they cross to one side of
// the house or the other, as they would vote. Then the year's magistrates in their chairs.
import { Who } from './character';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Faction, GameState, Person } from '../engine/types';
import { factionLeader, factionName, projectedVotes, tribesChance } from '../engine/senate';
import { dictatorNow } from '../engine/util';
import { inHouse } from '../engine/curiaDay';
import { debtorSenators, kinSenators, player, rankOf, shortName } from '../engine/util';
import { yearConsuls } from '../engine/fasti';
import { awayFromRome, inRomeNow } from '../engine/presence';
import { caesarsWar } from '../engine/timeline';
import { MEN, drawingOf, emptyChair, houseFor, inChair, keyMan, leading, perMan, roomPlate, sidesFor, type Spot } from './curiaArt';
import { colours } from './stageKit';
import { meOf } from './stageMe';
import { store } from './store';

export const FACTION_COLOR: Record<Faction, string> = { populares: 'var(--fac-pop)', moderates: 'var(--fac-mod)', optimates: 'var(--fac-opt)' };
const LEFT_TO_RIGHT: Faction[] = ['populares', 'moderates', 'optimates'];
const AYE = 'var(--good)', NO = 'var(--rubric)';

export function factionDesc(f: Faction): string {
  return {
    optimates: 'The "best men": defenders of senatorial authority, tradition and property.',
    moderates: 'The men at the back who never speak, and vote by walking across: order, trade and the treasury.',
    populares: 'Those who work through the people and the tribunes: land, grain, citizenship, reform.',
  }[f];
}

type Mark = 'you' | 'kin' | 'debtor' | undefined;

/** a man of the drawing, for its key */
const Man = ({ cls, up }: { cls: string; up?: boolean }) => <svg class={`curia-key ${cls}`} viewBox="-22 -106 44 110" aria-hidden="true" dangerouslySetInnerHTML={{ __html: keyMan(up) }} />;

/** the sheet's width for the room there is: the men stay about as large on a phone and beside a motion as on the whole page */
const sheetFor = (motion: boolean): number => (typeof innerWidth !== 'number' || innerWidth > 720 ? (motion && innerWidth >= 1200 ? 860 : 1240) : 620);
const still = (): boolean => typeof document === 'undefined' || document.documentElement.hasAttribute('data-still') || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
/** the motion the House has already been seen to rise for */
let risen = '';

export function SenateSeats({ s }: { s: GameState }) {
  const m = s.senate.motion;
  const [showVote, setShowVote] = useState(true);
  const seats = s.senate.seats;
  const total = seats.optimates + seats.moderates + seats.populares, per = perMan(total);
  const [w, setW] = useState(() => sheetFor(!!m));
  useEffect(() => { const fit = () => setW(sheetFor(!!m)); fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit); }, [!!m]);
  const drawn = LEFT_TO_RIGHT.map((f) => (seats[f] ? Math.max(1, Math.round(seats[f] / per)) : 0));
  const h = useMemo(() => houseFor(drawn, w), [drawn.join(), w]), all = h.seats.length;
  const room = useMemo(() => roomPlate(h, s.year), [h, s.year >= -28]);
  const pc = player(s);
  // within each block the front rows go first (consulars sit in front)
  const byFaction: Record<Faction, number[]> = { populares: [], moderates: [], optimates: [] };
  h.seats.forEach((q, i) => byFaction[LEFT_TO_RIGHT[q.block]].push(i));
  for (const f of LEFT_TO_RIGHT) byFaction[f].sort((a, b) => h.seats[a].row - h.seats[b].row || a - b);
  const marks: Mark[] = new Array(all).fill(undefined);
  const taken = new Set<number>();
  const claim = (f: Faction, mark: Mark, fromFront: number) => {
    const list = byFaction[f];
    const start = list.length ? fromFront % list.length : 0;
    const idx = list.slice(start).concat(list).find((i) => !taken.has(i));
    if (idx !== undefined) { taken.add(idx); marks[idx] = mark; }
  };
  const isSenator = pc.senator && !pc.exiled && s.player.inRome, inFront = LEFT_TO_RIGHT.some((f) => factionLeader(s, f)?.id === s.playerId) || (s.magistrates.consul ?? []).includes(s.playerId);
  if (isSenator && !inFront) claim(pc.faction, 'you', Math.max(0, (6 - rankOf(s, pc)) * 6));
  // kinsmen and debtors are scattered through their blocks, as men sat where they pleased
  const kin = kinSenators(s), debtors = debtorSenators(s);
  kin.slice(0, Math.ceil(kin.length / per)).forEach((k, i) => claim(k.faction, 'kin', 7 + i * 23));
  for (let i = 0; i < Math.ceil(debtors / per); i++) claim(LEFT_TO_RIGHT[i % 3], 'debtor', 15 + i * 29);

  const vote = !!m && showVote && !m.vetoed && tribesChance(s, m) === undefined; // the House does not vote on what the tribes decide
  const [yes, no] = m ? inHouse(m, projectedVotes(s, m)) : [0, 0];
  // the last division (discessio): senators walk to either side of the house
  const last = s.senate.history[0];
  const canDivide = !m && !!last?.support && last.year === s.year && last.votes[0] + last.votes[1] > 0;
  const [divided, setDivided] = useState(false);
  const dividing = canDivide && divided;
  // a new motion is seen to get the House on its feet; after that they are found where they stand
  const [up, setUp] = useState(() => !m || risen === m.id || still());
  useEffect(() => { if (!m || risen === m.id) { setUp(true); return; } risen = m.id; if (still()) { setUp(true); return; } setUp(false); const t = setTimeout(() => setUp(true), 900); return () => clearTimeout(t); }, [m?.id]);
  const afoot = (vote && up) || dividing;
  const share = vote ? m!.support : dividing ? last.support! : undefined, votes = vote ? [yes, no] : dividing ? last.votes : [0, 0];
  // the men who stayed at home leave their seats empty, more of them towards the back
  const absent = new Set<number>();
  const here = m?.day && m.route === 'senate' ? m.day.present : dividing && !last.body ? last.votes[0] + last.votes[1] : total;
  if (here < total) {
    const free = h.seats.map((_, i) => i).filter((i) => !marks[i]).sort((a, b) => ((a * 7919) % 101) - h.seats[a].row * 6 - (((b * 7919) % 101) - h.seats[b].row * 6));
    free.slice(0, Math.max(0, all - Math.round(here / per))).forEach((i) => absent.add(i));
  }
  // how it stands, in the same numbers as the words beside it: the front of each block goes to the ayes first
  const aye = new Set<number>();
  if (share) {
    for (const f of LEFT_TO_RIGHT) byFaction[f].slice(0, Math.round(byFaction[f].length * share[f])).forEach((i) => aye.add(i));
    if (vote || !last.body) {
      const want = Math.round(votes[0] / per), order = LEFT_TO_RIGHT.flatMap((f) => byFaction[f]).filter((i) => !absent.has(i)), ayes = order.filter((i) => aye.has(i)), rest = order.filter((i) => !aye.has(i));
      while (ayes.length > want) aye.delete(ayes.pop()!);
      while (ayes.length < want && rest.length) { const i = rest.shift()!; ayes.push(i); aye.add(i); }
    }
  }
  const place: (Spot | undefined)[] = new Array(all).fill(undefined);
  if (share) {
    const men = h.seats.map((_, i) => i).filter((i) => !absent.has(i)), ayes = men.filter((i) => aye.has(i)), noes = men.filter((i) => !aye.has(i)), [a, b] = sidesFor(ayes.length, noes.length, h);
    ayes.forEach((i, k) => { place[i] = a[k]; }); noes.forEach((i, k) => { place[i] = b[k]; });
  }
  const onFloor = (p: Person): boolean => (p.id === s.playerId ? s.player.inRome : inRomeNow(s, p)); // nobody stands on the floor while he is in his province, or with Pompey (R708)
  const consuls = (s.magistrates.consul ?? []).map((id) => s.people[id]).filter((p) => !!p).slice(0, 2);
  const gone = consuls.filter((p) => !onFloor(p)), exiles = caesarsWar(s) && (s.year === -49 && s.month >= 1 || s.year === -48 && s.month <= 7);
  const cx = w / 2, phone = w < 700, gap = phone ? 34 : 50, near = h.floor + 88;
  /** he goes where he has said he goes, or else where most of his own do */
  const says = (p: Person, f: Faction): boolean => { const d = vote ? m!.debate?.find((x) => x.speakerId === p.id && !x.hedge) : undefined; return p.id === m?.proposerId ? true : d ? d.stance === 'for' : (share?.[f] ?? 0) >= 0.5; };
  const chiefs = LEFT_TO_RIGHT.map((f, b) => ({ f, b, p: factionLeader(s, f) })).filter((x) => x.p && onFloor(x.p) && !consuls.includes(x.p) && seats[x.f]) as { f: Faction; b: number; p: Person }[];
  const spots = new Map<string, Spot & { left: boolean }>();
  for (const { f, b, p } of chiefs) {
    const k = phone ? 0.84 : 0.98;
    if (afoot) { const ay = says(p, f), n = [...spots.values()].filter((q) => q.left === ay).length; spots.set(p.id, { x: cx + (ay ? -1 : 1) * ((phone ? 74 : 122) + n * (phone ? 58 : 82)), y: near + 22, k, left: ay }); }
    else { const x = h.blocks[b].mid, off = x - cx; spots.set(p.id, { x: Math.abs(off) < gap * 2.3 ? cx + (off > 0 ? 1 : -1) * gap * 2.5 : x, y: near, k, left: off <= 0 }); }
  }
  /** where the names over the blocks stand, so that two never touch */
  const heads = LEFT_TO_RIGHT.map((_, b) => h.blocks[b].mid), room1 = phone ? 148 : 168;
  heads[0] = Math.max(room1 / 2, Math.min(heads[0], heads[1] - room1)); heads[2] = Math.min(w - room1 / 2, Math.max(heads[2], heads[1] + room1));
  if (heads[1] - heads[0] < room1) heads[1] = heads[0] + room1; if (heads[2] - heads[1] < room1) heads[1] = heads[2] - room1;

  return (
    <div class="curia">
      {/* the room keeps still on a sheet of its own, so that six hundred men can cross it without its being painted again */}
      <div class="curia-hall" style={{ aspectRatio: `${w} / ${Math.round(h.h)}` }}>
      <svg viewBox={`0 0 ${w} ${Math.round(h.h)}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: room }} />
      <svg class={`curia-room ${afoot ? 'afoot' : ''} ${phone ? 'narrow' : ''}`} viewBox={`0 0 ${w} ${Math.round(h.h)}`} role="img" aria-label={`${vote ? `The house divides: ${yes} aye, ${no} no. ` : ''}Senate: ${LEFT_TO_RIGHT.map((f) => `${factionName(s, f)} ${seats[f]}`).join(', ')}`}>
        <g dangerouslySetInnerHTML={{ __html: MEN }} />
        {!afoot && LEFT_TO_RIGHT.map((f, b) => seats[f] > 0 && <g key={f} data-tip={factionDesc(f)} style={{ fill: FACTION_COLOR[f] }} text-anchor="middle"><text x={heads[b]} y={26} class="curia-n">{seats[f]}</text><text x={heads[b]} y={48} class="curia-name">{factionName(s, f)}</text></g>)}
        {afoot && <>
          <text x={cx - gap * 2} y={42} class="curia-vote" style={{ fill: AYE }} text-anchor="end">Aye {votes[0]}</text>
          <text x={cx + gap * 2} y={42} class="curia-vote" style={{ fill: NO }}>No {votes[1]}</text>
          {dividing && <text x={cx} y={42} class="curia-name" text-anchor="middle">{last.passed ? 'Carried' : 'Rejected'}</text>}
        </>}
        <g>
          {h.seats.map((q, i) => {
            const f = LEFT_TO_RIGHT[q.block], mk = marks[i], gone = absent.has(i), to = afoot ? place[i] : undefined, at = to ?? q;
            return (
              <g key={i} class={`curia-man ${mk ? `m-${mk}` : ''}`} style={{ color: FACTION_COLOR[f], transform: `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) scale(${at.k.toFixed(3)})`, transitionDelay: `${(i * 37) % 900}ms`, ...(gone ? { opacity: 0 } : {}) }}>
                <use href={`#sn-${to ? 'u' : 's'}${drawingOf(i, q.row, h.rows, s.year)}`} />
                {mk === 'you' && <path class="curia-line-me" d="M -24 3 C -8 8 12 8 27 2" />}
                <title>{mk === 'you' ? 'You' : `${factionName(s, f)}${mk === 'kin' ? ', a kinsman by marriage' : mk === 'debtor' ? ', in your debt' : ''}${share && !gone ? (aye.has(i) ? ', aye' : ', no') : ''}`}</title>
              </g>
            );
          })}
        </g>
        {isSenator && marks.map((mk, i) => { const q = mk === 'you' ? (afoot ? place[i] : undefined) ?? h.seats[i] : undefined; return q ? <text key={i} class="curia-you" text-anchor="middle" style={{ transform: `translate(${q.x.toFixed(1)}px, ${(q.y - (afoot ? 110 : 86) * q.k).toFixed(1)}px)` }}>You</text> : null; })}
        {/* the presiding consuls, in their ivory chairs on the floor */}
        {consuls.map((c, i) => (gone.includes(c) ? <g key={c.id} style={{ transform: `translate(${cx + (consuls.length > 1 ? (i ? gap : -gap) : 0)}px, ${near}px)` }}><title>{`The chair of ${shortName(c)}, consul, is empty`}</title><g dangerouslySetInnerHTML={{ __html: emptyChair() }} /></g> : <Figure key={c.id} s={s} p={c} draw={(o) => inChair(o)} x={cx + (consuls.length > 1 ? (i ? gap : -gap) : 0)} y={near} k={phone ? 0.86 : 1} flip={i > 0} name={(c.cognomen ?? c.nomen).split(' ').pop()!} />))}
        {chiefs.map(({ f, p }) => { const q = spots.get(p.id)!; return <Figure key={p.id} s={s} p={p} draw={(o) => leading(o, rankOf(s, p) >= 3, p.id === m?.proposerId ? 'out' : 'fold')} x={q.x} y={q.y} k={q.k} flip={q.x > cx} title={`${shortName(p)} leads the ${factionName(s, f)}`} mark={FACTION_COLOR[f]} />; })}
      </svg>
      </div>
      <div class="curia-legend small">
        {afoot && <span><Man cls="aye" up />Aye, to the left</span>}
        {afoot && <span>No, to the right<Man cls="no" up /></span>}
        {isSenator && !inFront && <span><Man cls="m-you" />You</span>}
        {kin.length > 0 && <span><Man cls="m-kin" />Kinsmen {kin.length}</span>}
        {debtors > 0 && <span><Man cls="m-debtor" />Your debtors {debtors}</span>}
        {total - here > 0 && <span class="muted">{total - here} not here</span>}
        {gone.length > 0 && <span class="muted">{gone.map((p) => `${shortName(p)}, consul, is ${awayFromRome(s, p)}`).join('; ')}</span>}
        {exiles && <span class="muted">The count is of the roll: some two hundred of these are with Pompey</span>}
        {per > 1 && <span class="muted">One man drawn for every {['', '', 'two', 'three', 'four', 'five'][per] ?? per}</span>}
        {m && !m.vetoed && tribesChance(s, m) === undefined && <button class="curia-do" onClick={() => setShowVote(!showVote)}>{showVote ? 'See them on their benches' : 'See how they would divide'}</button>}
        {canDivide && <button class="curia-do" data-tip="Pedibus ire in sententiam: senators voted by walking to one side of the house or the other." onClick={() => setDivided(!divided)}>{divided ? 'Send them back to their benches' : `See the last division again: ${last.title.length > 40 ? last.title.slice(0, 40) + '…' : last.title}`}</button>}
      </div>
    </div>
  );
}

/** One of the men on the floor: his own hair, beard and skin, and under him his name. The player has the red line. */
function Figure({ s, p, draw, x, y, k, flip, name, title, mark }: { s: GameState; p: Person; draw: (own: { hair: string; beard: string } | undefined) => string; x: number; y: number; k: number; flip: boolean; name?: string; title?: string; mark?: string }) {
  const you = p.id === s.playerId, look = useMemo(() => meOf(s, p), [p.id, s.year, store.prefs.portraits]);
  const html = useMemo(() => draw({ hair: look.hair, beard: look.beard }), [look]);
  return (
    <g class="curia-chief" style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }} onClick={() => store.showPerson(p.id)}>
      <title>{title ?? `${shortName(p)}, consul`}</title>
      <g transform={`scale(${flip ? -k : k} ${k})`} style={colours(look)} dangerouslySetInnerHTML={{ __html: html }} />
      {(you || mark) && <path d="M -24 5 C -8 9 12 9 26 4" class={you ? 'curia-line-me' : 'curia-line-own'} style={you ? undefined : { stroke: mark }} />}
      {(name || you) && <text x={name ? (flip ? -28 : 28) : 0} y={24} class="curia-name" text-anchor={name ? (flip ? 'start' : 'end') : 'middle'}>{you ? 'You' : name}</text>}
    </g>
  );
}

/** A sella curulis: the folding ivory chair of the curule magistrates, with its crossed legs. */
export function CuruleChair({ size = 28, you = false }: { size?: number; you?: boolean }) {
  const ivory = you ? '#d9b45a' : '#efe6cf';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 8.5 H21" class="curia-line" stroke-width="2.6" stroke-linecap="round" />
      <path d="M3 8.5 H21" stroke={ivory} stroke-width="1.4" stroke-linecap="round" />
      <path d="M5 9 C 9 13, 15 16, 19 21 M19 9 C 15 13, 9 16, 5 21" fill="none" class="curia-line" stroke-width="2.6" stroke-linecap="round" />
      <path d="M5 9 C 9 13, 15 16, 19 21 M19 9 C 15 13, 9 16, 5 21" fill="none" stroke={ivory} stroke-width="1.3" stroke-linecap="round" />
      <path d="M3.5 21 H7 M17 21 H20.5" class="curia-line" stroke-width="1.6" stroke-linecap="round" />
      <circle cx="12" cy="14.6" r="1.4" fill="#b8892d" class="curia-line" stroke-width="0.6" />
    </svg>
  );
}

/** The tribunes' bench (subsellium): tribunes had no curule chair. */
function Bench({ size = 28, you = false }: { size?: number; you?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="9" width="19" height="3.4" rx="1" fill={you ? '#d9b45a' : '#a07a4e'} class="curia-line" stroke-width="1" />
      <path d="M5 12.4 V20 M19 12.4 V20" class="curia-line" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  );
}

/** A bundle of fasces with its axe, carried before magistrates with imperium. */
function Fasces({ n }: { n: number }) {
  return (
    <span class="fasces" title={`${n} lictors carry the fasces before him`}>
      <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true">
        <rect x="3.5" y="3" width="5" height="16" rx="1" fill="#a07a4e" class="curia-line" stroke-width="0.8" />
        <path d="M3.5 7 H8.5 M3.5 11 H8.5 M3.5 15 H8.5" stroke="#8c1c13" stroke-width="0.9" />
        <path d="M8.5 2 C 12 2, 12 6.5, 8.5 6.5 Z" fill="#c9c9c9" class="curia-line" stroke-width="0.7" />
      </svg>
      ×{n}
    </span>
  );
}

const COLLEGES: { office: string; title: string; seat: 'curule' | 'bench' | 'none'; fasces?: number }[] = [
  { office: 'dictator', title: 'Dictator', seat: 'curule', fasces: 24 },
  { office: 'consul', title: 'Consuls', seat: 'curule', fasces: 12 },
  { office: 'censor', title: 'Censors', seat: 'curule' },
  { office: 'praetor', title: 'Praetors', seat: 'curule', fasces: 6 },
  { office: 'aedile', title: 'Aediles', seat: 'curule' },
  { office: 'tribune_plebs', title: 'Tribunes of the Plebs', seat: 'bench' },
  { office: 'quaestor', title: 'Quaestors', seat: 'none' },
];

/** The magistrates of the year, each in his chair. */
export function Magistrates({ s }: { s: GameState }) {
  const year = yearConsuls(s), suffects = new Set(year.suffects.map((p) => p.id));
  return (
    <div class="card">
      <div class="spread"><h3>Magistrates of the Year</h3><span class="small muted">Sellae curules · the ivory chairs</span></div>
      <div class="colleges">
        {COLLEGES.map((c) => {
          const holders = (c.office === 'dictator' ? [dictatorNow(s)] : (s.magistrates[c.office] ?? []).map((id) => s.people[id])).filter((p): p is Person => !!p);
          if (!holders.length) return null;
          if (c.seat === 'none') {
            return (
              <div class="college" key={c.office}>
                <div class="college-head small"><b>{c.title}</b><span class="muted"> · {holders.length}, no chair of office</span></div>
                <div class="small">{holders.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<span class={p.id === s.playerId ? 'you-name' : ''} style={{ borderBottom: `2px solid ${FACTION_COLOR[p.faction]}` }}>{p.id === s.playerId ? 'You' : <Who s={s} p={p} />}</span></span>)}</div>
              </div>
            );
          }
          return (
            <div class="college" key={c.office}>
              <div class="college-head small"><b>{c.office === 'consul' && holders.every((p) => suffects.has(p.id)) ? 'Suffect consuls' : c.title}</b>{c.fasces ? <Fasces n={c.fasces} /> : null}<span class="muted"> · {holders.length}{c.office === 'consul' && suffects.size ? `. The year is ${year.named}` : ''}</span></div>
              <div class="chairs">
                {holders.map((p) => {
                  const you = p.id === s.playerId;
                  return (
                    <div class={`chair ${you ? 'you' : ''}`} key={p.id} title={`${shortName(p)} — ${factionName(s, p.faction)}${!you && awayFromRome(s, p) ? `, ${awayFromRome(s, p)}` : ''}`}>
                      {c.seat === 'curule' ? <CuruleChair you={you} size={c.office === 'consul' ? 40 : 28} /> : <Bench you={you} />}
                      <span class="who" style={{ borderColor: FACTION_COLOR[p.faction] }}>{you ? 'You' : <Who s={s} p={p} />}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
