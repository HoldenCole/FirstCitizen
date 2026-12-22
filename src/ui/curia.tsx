// The Curia drawn: the senators on their benches, coloured by faction, or standing on the two sides of the house as they
// would vote; the consuls' curule chairs
import { Who } from './character';
// on the floor, and the year's magistrates in their chairs.
import { useState } from 'preact/hooks';
import type { Faction, GameState, Person } from '../engine/types';
import { factionName, projectedVotes } from '../engine/senate';
import { inHouse } from '../engine/curiaDay';
import { BUST } from './people';
import { debtorSenators, kinSenators, player, rankOf, shortName } from '../engine/util';
import { yearConsuls } from '../engine/fasti';

export const FACTION_COLOR: Record<Faction, string> = { populares: 'var(--fac-pop)', moderates: 'var(--fac-mod)', optimates: 'var(--fac-opt)' };
const LEFT_TO_RIGHT: Faction[] = ['populares', 'moderates', 'optimates'];
const AYE = 'var(--good)', NO = 'var(--rubric)';
const W = 420;
const H = 232;
const CX = W / 2;
const CY = 214;
const ROWS = 8;

interface Seat { x: number; y: number; row: number; angle: number }

/** Seat positions for n senators, front row first; sorted left to right so factions form wedges. */
function layout(n: number): Seat[] {
  const radii = Array.from({ length: ROWS }, (_, i) => 70 + i * 17);
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.max(4, Math.round((n * r) / sum)));
  counts[ROWS - 1] += n - counts.reduce((a, b) => a + b, 0);
  const seats: Seat[] = [];
  radii.forEach((r, row) => {
    const k = counts[row];
    for (let j = 0; j < k; j++) {
      const angle = Math.PI - (Math.PI * (j + 0.5)) / k;
      seats.push({ x: CX + r * Math.cos(angle), y: CY - r * Math.sin(angle), row, angle });
    }
  });
  return seats.sort((a, b) => b.angle - a.angle || a.row - b.row);
}

export function factionDesc(f: Faction): string {
  return {
    optimates: 'The "best men": defenders of senatorial authority, tradition and property.',
    moderates: 'The pragmatic middle: equestrian interests, order, and the treasury.',
    populares: 'Those who work through the people and the tribunes: land, grain, citizenship, reform.',
  }[f];
}

type Mark = 'you' | 'kin' | 'debtor' | undefined;

/** the man of the drawing, for its key */
const Man = ({ fill, stroke }: { fill: string; stroke?: string }) => <svg class="curia-key" viewBox="-5 -6 10 12" aria-hidden="true"><path d={BUST} style={{ fill, stroke: stroke ?? 'none' }} stroke-width="1" /></svg>;

export function SenateSeats({ s }: { s: GameState }) {
  const m = s.senate.motion;
  const [showVote, setShowVote] = useState(true);
  const seats = s.senate.seats;
  const total = seats.optimates + seats.moderates + seats.populares;
  const pos = layout(total);
  const pc = player(s);
  // hand out seats to the factions in wedges, left to right
  const faction: Faction[] = [];
  for (const f of LEFT_TO_RIGHT) for (let i = 0; i < seats[f]; i++) faction.push(f);
  // within each wedge, the front rows go first (consulars sit in front)
  const byFaction: Record<Faction, number[]> = { populares: [], moderates: [], optimates: [] };
  pos.forEach((_, i) => byFaction[faction[i]]?.push(i));
  for (const f of LEFT_TO_RIGHT) byFaction[f].sort((a, b) => pos[a].row - pos[b].row || pos[b].angle - pos[a].angle);
  const marks: Mark[] = new Array(total).fill(undefined);
  const taken = new Set<number>();
  const claim = (f: Faction, mark: Mark, fromFront: number) => {
    const list = byFaction[f];
    const start = list.length ? fromFront % list.length : 0;
    const idx = list.slice(start).concat(list).find((i) => !taken.has(i));
    if (idx !== undefined) { taken.add(idx); marks[idx] = mark; }
  };
  const isSenator = pc.senator && !pc.exiled;
  if (isSenator) claim(pc.faction, 'you', Math.max(0, (6 - rankOf(s, pc)) * 6));
  // kinsmen and debtors are scattered through their wedges, as men sat where they pleased
  kinSenators(s).forEach((k, i) => claim(k.faction, 'kin', 7 + i * 23));
  const debtors = debtorSenators(s);
  for (let i = 0; i < debtors; i++) claim(LEFT_TO_RIGHT[i % 3], 'debtor', 15 + i * 29);

  // projected vote, per faction: the front of each wedge votes aye first
  const vote = m && showVote && !m.vetoed;
  const aye = new Set<number>();
  if (vote) {
    for (const f of LEFT_TO_RIGHT) {
      const n = Math.round(seats[f] * m.support[f]);
      byFaction[f].slice(0, n).forEach((i) => aye.add(i));
    }
  }
  const [yes, no] = m ? inHouse(m, projectedVotes(s, m)) : [0, 0];

  // the last division (discessio): senators walk to either side of the house
  const last = s.senate.history[0];
  const canDivide = !m && !!last?.support && last.year === s.year && last.votes[0] + last.votes[1] > 0;
  const [divided, setDivided] = useState(false);
  const dividing = canDivide && divided;
  // the men who stayed at home leave their seats empty, more of them towards the back
  const absent = new Set<number>();
  const here = m?.day && m.route === 'senate' ? m.day.present : dividing && !last.body ? last.votes[0] + last.votes[1] : total;
  if (here < total) {
    const free = pos.map((_, i) => i).filter((i) => !marks[i]).sort((a, b) => ((a * 7919) % 101) - pos[a].row * 6 - (((b * 7919) % 101) - pos[b].row * 6));
    free.slice(0, total - here).forEach((i) => absent.add(i));
  }
  // how it stands today, in the same numbers as the words beside it: those who are here, so many on each side
  if (vote) {
    const order = LEFT_TO_RIGHT.flatMap((f) => byFaction[f]).filter((i) => !absent.has(i)), ayes = order.filter((i) => aye.has(i)), rest = order.filter((i) => !aye.has(i));
    while (ayes.length > yes) aye.delete(ayes.pop()!);
    while (ayes.length < yes && rest.length) { const i = rest.shift()!; ayes.push(i); aye.add(i); }
  }
  const side: ('aye' | 'no' | undefined)[] = new Array(total).fill(undefined);
  const target: [number, number][] = new Array(total).fill([0, 0]);
  // the two sides of the house: ayes to the left, noes to the right, the front of each block nearest the floor
  const most = Math.max(1, ...(dividing ? last.votes : [yes, no])), big = Math.min(1.45, Math.sqrt((144 * 180) / (most * 82))), deep = Math.floor(186 / (10 * big));
  const onSide = (isAye: boolean, k: number): [number, number] => { const x = 62 + Math.floor(k / deep) * 8.2 * big; return [isAye ? CX - x : CX + x, 208 - (k % deep) * 10 * big]; };
  if (vote) {
    let ka = 0, kn = 0;
    for (const f of LEFT_TO_RIGHT) for (const idx of byFaction[f]) if (!absent.has(idx)) { side[idx] = aye.has(idx) ? 'aye' : 'no'; target[idx] = onSide(side[idx] === 'aye', side[idx] === 'aye' ? ka++ : kn++); }
  } else if (dividing && last.support) {
    let ka = 0, kn = 0;
    for (const f of LEFT_TO_RIGHT) {
      const n = Math.round(seats[f] * last.support[f]);
      byFaction[f].forEach((idx, j) => {
        const isAye = j < n;
        side[idx] = isAye ? 'aye' : 'no';
        const k = isAye ? ka++ : kn++;
        target[idx] = onSide(isAye, k);
      });
    }
  }
  const consuls = (s.magistrates.consul ?? []).map((id) => s.people[id]).filter(Boolean);

  return (
    <div class="curia">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${vote ? `The house divides: ${yes} aye, ${no} no. ` : ''}Senate: ${LEFT_TO_RIGHT.map((f) => `${factionName(s, f)} ${seats[f]}`).join(', ')}`}>
        {!vote && !dividing && <path d={`M ${CX - 205} ${CY + 6} A 205 205 0 0 1 ${CX + 205} ${CY + 6}`} fill="none" stroke="#b99f74" stroke-width="1" />}
        {pos.map((p, i) => {
          const f = faction[i];
          const fill = dividing && !absent.has(i) ? (side[i] === 'aye' ? AYE : NO) : vote ? (aye.has(i) ? AYE : NO) : FACTION_COLOR[f];
          const move = (dividing || vote) && !absent.has(i) ? `translate(${target[i][0].toFixed(1)}px, ${target[i][1].toFixed(1)}px) scale(${big.toFixed(2)})` : `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
          const mk = marks[i], against = fill === NO;
          return (
            <path key={i} class="curia-man" d={BUST}
              stroke={mk === 'you' ? 'var(--ink)' : mk === 'kin' ? '#5b1f4a' : mk === 'debtor' ? '#b8892d' : against ? NO : 'none'} stroke-width={mk === 'you' ? 1.3 : mk ? 1.5 : against ? 0.9 : 0}
              opacity={absent.has(i) ? (vote || dividing ? 0 : 0.16) : vote ? 0.92 : 1} style={{ fill: mk === 'you' ? '#d9b45a' : against ? 'var(--paper-hi)' : fill, transform: move, transition: `transform 1.3s ease-in-out ${(i % 50) * 18}ms` }}>
              <title>{mk === 'you' ? 'Your seat' : `${factionName(s, f)}${mk === 'kin' ? ' · a kinsman by marriage' : mk === 'debtor' ? ' · in your debt' : ''}${absent.has(i) ? ' · not here today' : vote ? (aye.has(i) ? ' · aye' : ' · no') : ''}`}</title>
            </path>
          );
        })}
        {vote && <>
          <text x={CX - 58} y={14} font-size="12" style={{ fill: AYE }} font-weight="700" text-anchor="end">Aye {yes}</text>
          <text x={CX + 58} y={14} font-size="12" style={{ fill: NO }} font-weight="700">No {no}</text>
        </>}
        {dividing && <>
          <text x={CX - 58} y={14} font-size="12" text-anchor="end" style={{ fill: AYE }} font-weight="700">AYE {last.votes[0]}</text>
          <text x={CX + 58} y={14} font-size="12" style={{ fill: NO }} font-weight="700">NO {last.votes[1]}</text>
          <text x={CX} y={14} font-size="9" class="curia-ink" text-anchor="middle">{last.passed ? 'CARRIED' : 'REJECTED'}</text>
        </>}
        {/* the presiding consuls on the floor of the Curia */}
        {consuls.slice(0, 2).map((c, i) => (
          <g key={c.id} transform={`translate(${CX - 12 + (consuls.length > 1 ? (i ? 31 : -31) : 0)} ${CY - 34})`}>
            <CuruleChair size={24} you={c.id === s.playerId} />
            <text x={12} y={32} text-anchor="middle" font-size="9" class="curia-ink">{c.id === s.playerId ? 'You' : (c.cognomen ?? c.nomen).split(' ').pop()}</text>
          </g>
        ))}
      </svg>
      <div class="curia-legend small">
        {LEFT_TO_RIGHT.map((f) => <span key={f} data-tip={factionDesc(f)}>{!vote && !dividing && <Man fill={FACTION_COLOR[f]} />}{factionName(s, f)} {seats[f]}</span>)}
        {(vote || dividing) && <span><Man fill={AYE} />Aye, to the left</span>}
        {(vote || dividing) && <span><Man fill="var(--paper-hi)" stroke={NO} />No, to the right</span>}
        {isSenator && <span><Man fill="#d9b45a" stroke="var(--ink)" />Your seat</span>}
        {kinSenators(s).length > 0 && <span><Man fill="#999" stroke="#5b1f4a" />Kinsmen {kinSenators(s).length}</span>}
        {debtors > 0 && <span><Man fill="#999" stroke="#b8892d" />Your debtors {debtors}</span>}
        {absent.size > 0 && <span class="muted">{!vote && !dividing && 'Faint: '}{absent.size} not here</span>}
        {vote && <b class={yes > no ? 'good' : 'bad'}>Projected: {yes} aye · {no} no</b>}
        {m && !m.vetoed && <button class="btn small" onClick={() => setShowVote(!showVote)}>{showVote ? 'Show factions' : 'Show projected vote'}</button>}
        {canDivide && <button class="btn small" data-tip="Pedibus ire in sententiam: senators voted by walking to one side of the house or the other." onClick={() => setDivided(!divided)}>{divided ? 'Return to the benches' : `Replay the division: ${last.title.length > 40 ? last.title.slice(0, 40) + '…' : last.title}`}</button>}
      </div>
    </div>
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
          const holders = (s.magistrates[c.office] ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p);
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
                    <div class={`chair ${you ? 'you' : ''}`} key={p.id} title={`${shortName(p)} — ${factionName(s, p.faction)}`}>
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
