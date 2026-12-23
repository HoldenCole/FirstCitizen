// The world mourns (R516). When Germanicus died at Antioch in AD 19, peoples at war with Rome or with each other made a
// truce, as if they had all lost one of their own; some princes cut off their beards and shaved their wives' heads as a
// sign of the deepest mourning; and the King of Kings himself put off his hunting and the banquets of his nobles, which
// among the Parthians is the sign of public mourning (Suetonius, Caligula 5; Tacitus, Annals 2.72–73, the foreign
// peoples and kings who mourned him). Greek cities honoured a Roman who had been their friend with decrees, statues and
// games in his name: the Mucia in Asia for Quintus Mucius Scaevola, the Marcellia at Syracuse for the Marcelli (Cicero,
// Verrines 2.2.51, 2.4.151). The kings of the East had spices for the pyres of the great: Nero burned more cinnamon and
// cassia at Poppaea's funeral than Arabia yields in a year (Pliny, Natural History 12.83).
// When the head of the house dies, abroadSuccession (engine/abroadState.ts) writes down the courts whose regard for him
// was at least LUCTUS_FELT one way or the other, before the succession halves every court's regard
// (sflags.luctusGentium = "deadId|month|rank|pid:regard,…"). From LUCTUS.from months on, in a month with no other scene waiting
// (or at LUCTUS.last months whatever waits), the courts that still stand and are not at war with Rome answer the
// funeral: up to three who loved him mourn him in their own way, and up to two who hated him are glad. A dead man below a
// senator is mourned only by courts that loved him well (LUCTUS.low). The heir chooses how to receive the mourners:
// before all Rome at the tomb (each mourning court keeps three quarters of its regard for the dead man instead of half;
// dignitas +1 a court; under the emperors a subject mourned by kings makes Caesar uneasy, his opinion −4 a court, unless
// the dead man was Caesar himself), or with letters of thanks (each court's regard +5). Only the glad and no mourners:
// one line in the chronicle. Either way a line goes into the house's history, and sflags.luctusMemo keeps the last few
// funerals for the last screen (engine/famaExterna.ts, R517). No save change: all state is in sflags.
// (The house's own mourning for its kin, the year of black and the Parentalia, is engine/luctus.ts; its keys are its own.)
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, atSeat, civicPower, powerExists, seatIn } from '../data/powers';
import { atWarWithRome, foreignOf, foreignView, rulerNow } from './foreignState';
import { isQueen, rulerMid } from './abroad';
import { reigningPrinceps } from './court';
import { TOGA_AGE } from './childState';
import { LUCTUS_FELT } from './abroadState';
import { addOpinion, age, log, player, sgn, shortName, vary, yearLabel } from './util';
import * as fx from './effects';

export const LUCTUS = {
  /** months after the death before the answers come, and the month they come whatever else waits */
  from: 2, last: 6,
  /** a mourning court of a dead man below a senator must have loved him this well */
  low: 60,
  /** at most this many courts mourn in the scene, and this many are glad */
  mourners: 3, glad: 2,
  /** received at the tomb: each court keeps this share of its regard for the dead man */
  keep: 0.75,
  /** received at the tomb: dignitas for each mourning court */
  dignitas: 1,
  /** received at the tomb under the emperors: Caesar's opinion for each mourning court */
  caesar: -4,
  /** thanked by letter: each court's regard */
  letter: 5,
};

type Ctx = Record<string, string | number>;
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** "a", "a and b", "a, b and c". */
const and = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
/** How many funerals the last screen remembers (sflags.luctusMemo, engine/famaExterna.ts). */
export const LUCTUS_MEMO = 4;
/** Write down who mourned whom, for the last screen: "deadId~year~parthia+armenia", the newest last, LUCTUS_MEMO kept. */
function remember(s: GameState, deadId: string, ids: string[]): void {
  const list = (s.sflags.luctusMemo ?? '').split('|').filter(Boolean);
  list.push(`${deadId}~${s.year}~${ids.join('+')}`);
  s.sflags.luctusMemo = list.slice(-LUCTUS_MEMO).join('|');
}

/** The courts in sflags.luctusGentium as [power, regard for the dead man]. */
const parse = (list: string): [string, number][] => list.split(',').filter(Boolean).map((e) => { const [id, v] = e.split(':'); return [id, Number(v)] as [string, number]; });
/** A court that can answer this month: it stands, it is not gone, and it is not at war with Rome. */
const answers = (s: GameState, id: string): boolean => {
  const d = POWER_DEFS[id];
  return !!d && powerExists(d, s.year) && !foreignView(s, id)?.gone && !atWarWithRome(s, id);
};
const mournOf = (c: Ctx): [string, number][] => parse(String(c.mourn ?? ''));
const gladOf = (c: Ctx): string[] => String(c.glad ?? '').split(',').filter((id) => !!POWER_DEFS[id]);
const deadName = (s: GameState, c: Ctx): string => { const p = s.people[String(c.dead)]; return p ? shortName(p) : 'the dead man'; };

/** The ways a court can mourn, by its kind: the Parthian king's rite, a king's gifts, a people's chiefs, a city's
 *  honours. A kingdom with no king named this year mourns through its court, not its chiefs. */
function mournLines(s: GameState, id: string): { kind: string; lines: string[] } {
  const d = POWER_DEFS[id];
  const seat = seatIn(d, s.year).name;
  const king = rulerNow(s, id);
  if (id === 'parthia' && king) return { kind: 'parthia', lines: [`${rulerMid(s, id)} has put off his hunting and the banquets of his nobles: among the Parthians that is how a king mourns.`] };
  if (civicPower(d)) {
    return { kind: 'civic', lines: [
      `The council of ${d.people} votes him a bronze statue in the market place, and a decree cut in stone that calls him their benefactor.`,
      `${cap(d.people)} vote games in his name every fourth year, and a day of mourning in their calendar.`,
      `${cap(d.people)} shut their courts and their market on the day the news comes, and send their best speaker to praise him at his tomb.`,
    ] };
  }
  if (d.kind === 'tribes') {
    return { kind: 'tribes', lines: [
      `Among ${d.people}, chiefs who ate at his table have cut off their beards, and some have shorn their wives' heads, as a sign of the deepest mourning.`,
      `${cap(d.people)} keep a truce among themselves for the days of mourning, and send two of their chiefs to stand at his tomb.`,
      `The chiefs of ${d.people} raise a cairn for him beside the road where he last passed, as they do for their own dead.`,
    ] };
  }
  const who = king ? rulerMid(s, id) : `the court of ${d.name}`;
  return { kind: 'royal', lines: [
    `${cap(who)} sends an envoy from ${seat} with myrrh and cinnamon for the pyre, and a letter that grieves for a friend.`,
    `${cap(who)} has ordered a month's mourning ${atSeat(seat)}, and sends a robe of purple to lie on the bier.`,
    `An envoy of ${who} comes from ${seat} too late for the pyre, and pours wine at the tomb in ${!king ? 'his masters\'' : isQueen(s, id) ? 'the queen\'s' : 'his master\'s'} name.`,
  ] };
}
/** The mourning courts' lines for the scene, each in its own words: two peoples of one kind never mourn in the same
 *  sentence. */
function mournText(s: GameState, ids: string[]): string[] {
  const used = new Set<string>();
  return ids.map((id, n) => {
    const { kind, lines } = mournLines(s, id);
    const start = lines.indexOf(vary(s, lines, n * 7 + (kind === 'civic' ? 3 : kind === 'tribes' ? 5 : 11)));
    for (let k = 0; k < lines.length; k++) {
      const j = (start + k) % lines.length;
      if (!used.has(`${kind}:${j}`)) { used.add(`${kind}:${j}`); return lines[j]; }
    }
    return lines[start];
  });
}
/** How a people that hated him hears of it: cheered in the streets only where its seat is a town, not a forest or a
 *  land ("the Hercynian forest"); two glad peoples never in the same words. */
function gladText(s: GameState, ids: string[]): string[] {
  const used = new Set<number>();
  return ids.map((id, n) => {
    const d = POWER_DEFS[id];
    const seat = seatIn(d, s.year).name;
    const lines = [
      `Among ${d.people} men drank to the news, and their envoys in Rome did not trouble to hide it.`,
      d.kind === 'tribes' ? `${cap(d.people)} lit fires on the hills when the news reached them, as they do for a victory.`
        : civicPower(d) ? `The council of ${d.people} heard the news without a word of sorrow, and went on to other business.`
        : `At the court of ${d.name} no one put on mourning for him, and no one pretended to.`,
      ...(/^the /.test(seat) ? [] : [`${cap(atSeat(seat))} the news was cheered in the streets.`]),
    ];
    const start = lines.indexOf(vary(s, lines, n * 5 + 2));
    for (let k = 0; k < lines.length; k++) {
      const j = (start + k) % lines.length;
      if (!used.has(j)) { used.add(j); return lines[j]; }
    }
    return lines[start];
  });
}
const OPEN = [
  (who: string) => `The news that ${who} is dead has gone out along the roads and over the sea, and in these months the answers come back to your door.`,
  (who: string) => `Letters with foreign seals have been coming to the house since the funeral of ${who}, and men in strange dress have asked the way to it at the city gate.`,
  (who: string) => `Couriers come in from beyond the provinces with the world's answer to the death of ${who}.`,
];

/** Each month: the courts' answer to the funeral, once, when its time has come. */
export function luctusGentiumMonthly(s: GameState): void {
  const raw = s.sflags.luctusGentium;
  if (!raw || s.gameOver) return;
  const [deadId, at, rank, list] = raw.split('|');
  const k = s.stats.monthsPlayed - Number(at);
  if (!(k >= LUCTUS.from)) return;
  if (s.pending.length && k < LUCTUS.last) return;
  if (!s.player.inRome || player(s).exiled) { if (k < LUCTUS.last * 3) return; delete s.sflags.luctusGentium; return; } // they come to the tomb, and to the heir who stands at it: they wait a year or so for him to come home (R701b)
  delete s.sflags.luctusGentium;
  if (!player(s).alive) return;
  const felt = parse(list ?? '').filter(([id]) => answers(s, id));
  const mourn = felt.filter(([, v]) => v >= (Number(rank) >= 2 ? LUCTUS_FELT : LUCTUS.low)).sort((a, b) => b[1] - a[1]).slice(0, LUCTUS.mourners);
  const glad = felt.filter(([, v]) => v <= -LUCTUS_FELT).sort((a, b) => a[1] - b[1]).slice(0, LUCTUS.glad).map(([id]) => id);
  const dead = s.people[deadId];
  if (!dead) return;
  if (!mourn.length) {
    if (glad.length) log(s, `${gladText(s, glad).join(' ')} (They hated ${shortName(dead)}; you are his heir.)`, 'world');
    return;
  }
  s.pending.push({ eventId: 'luctus_gentium', ctx: { dead: deadId, mourn: mourn.map(([id, v]) => `${id}:${v}`).join(','), glad: glad.join(','), rank: Number(rank) } });
}
/** Received at the tomb: what each mourning court's regard for the heir rises by (back to three quarters of his). */
function restoreOf(s: GameState, id: string, was: number): number {
  const now = foreignView(s, id)?.you ?? 0;
  return Math.max(0, Math.min(100, Math.round(was * LUCTUS.keep)) - now);
}
/** Whether receiving kings' envoys before all Rome troubles Caesar: under the emperors, unless the dead man was Caesar
 *  or the heir is. */
function caesarMinds(s: GameState, c: Ctx): boolean {
  const pr = reigningPrinceps(s);
  return !!pr && pr.id !== s.playerId && Number(c.rank) < 7;
}
const young = (s: GameState): boolean => age(s, player(s)) < TOGA_AGE;
/** Too small to stand through it, or to write his name. */
const infant = (s: GameState): boolean => age(s, player(s)) < 7;

const EV: Record<string, EventDef> = {
  luctus_gentium: {
    id: 'luctus_gentium', image: '⚱', title: (s, c) => `The World Mourns ${deadName(s, c)}`,
    valid: (s, c) => mournOf(c).some(([id]) => answers(s, id)),
    text: (s, c) => {
      const who = deadName(s, c);
      const lines = mournText(s, mournOf(c).filter(([id]) => answers(s, id)).map(([id]) => id));
      const glad = gladText(s, gladOf(c).filter((id) => answers(s, id)));
      return `${vary(s, OPEN, 17)(who)}\n\n${lines.join(' ')}${glad.length ? `\n\nNot everyone grieves. ${glad.join(' ')}` : ''}\n\nThe envoys who came to Rome are waiting to be received.`;
    },
    options: [
      { label: 'Receive their envoys at the tomb, before all Rome.',
        labelFn: (s) => (infant(s) ? 'Have your guardian receive their envoys at the tomb, with you in your nurse\'s arms, before all Rome.' : young(s) ? 'Have your guardian receive their envoys at the tomb, with you at his side, before all Rome.' : 'Receive their envoys at the tomb, before all Rome.'),
        hint: (s, c) => {
          const m = mournOf(c ?? {});
          const ups = m.map(([id, v]) => `${POWER_DEFS[id]?.people ?? id} ${sgn(restoreOf(s, id, v))}`).join(', ');
          const n = Math.max(1, m.length);
          return `Their regard for you keeps three quarters of what they felt for him${ups ? ` (${ups})` : ''}; dignitas +${LUCTUS.dignitas * n}${caesarMinds(s, c ?? {}) ? `; Caesar does not like kings to mourn a subject: his opinion ${sgn(LUCTUS.caesar * n)}` : ''}`;
        },
        effect: (s, c) => {
          const m = mournOf(c).filter(([id]) => answers(s, id));
          const parts = m.map(([id, v]) => {
            const f = foreignOf(s, id), up = restoreOf(s, id, v);
            f.you = Math.min(100, (f.you ?? 0) + up);
            return `the regard of ${POWER_DEFS[id].people} for you ${sgn(up)} (now ${f.you})`;
          });
          const pr = caesarMinds(s, c) ? reigningPrinceps(s) : undefined;
          if (pr) { addOpinion(pr, LUCTUS.caesar * m.length); parts.push(`Caesar's opinion of you ${sgn(LUCTUS.caesar * m.length)}`); }
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${and(m.map(([id]) => POWER_DEFS[id].people))} mourned ${deadName(s, c)}, and their envoys were received at his tomb.`);
          remember(s, String(c.dead), m.map(([id]) => id));
          return fx.join('The envoys stand at the tomb in their own dress, and the Forum comes to look at them. Men say the house has friends at the ends of the earth', fx.dignitas(s, LUCTUS.dignitas * m.length), ...parts);
        } },
      { label: 'Thank them by letter, and keep the rites Roman.',
        labelFn: (s) => (young(s) ? 'Have your guardian thank them by letter in your name, and keep the rites Roman.' : 'Thank them by letter, and keep the rites Roman.'),
        hint: (_s, c) => `Each court that mourns him: its regard for you +${LUCTUS.letter}${mournOf(c ?? {}).length ? ` (${mournOf(c ?? {}).map(([id]) => POWER_DEFS[id]?.people ?? id).join(', ')})` : ''}`,
        effect: (s, c) => {
          const m = mournOf(c).filter(([id]) => answers(s, id));
          const parts = m.map(([id]) => {
            const f = foreignOf(s, id), before = f.you ?? 0;
            f.you = Math.min(100, before + LUCTUS.letter);
            return `the regard of ${POWER_DEFS[id].people} for you ${sgn(f.you - before)} (now ${f.you})`;
          });
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${and(m.map(([id]) => POWER_DEFS[id].people))} mourned ${deadName(s, c)}.`);
          remember(s, String(c.dead), m.map(([id]) => id));
          return fx.join(infant(s) ? 'Your guardian writes to each in your name, and presses your ring into the wax; the envoys go home with gifts and a letter apiece' : young(s) ? 'Your guardian writes to each in your name, and you put your own name at the foot in a boy\'s careful letters; the envoys go home with gifts and a letter apiece' : 'You write to each in your own hand, and the envoys go home with gifts and a letter apiece', ...parts);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

