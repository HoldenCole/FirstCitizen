// The historian's letter. A historian wrote to the men who had seen what he was writing about. Tacitus asked Pliny how
// his uncle died under Vesuvius; Pliny answered in two letters, the second about his own night at Misenum, and left the
// historian to pick out what mattered, since a letter is one thing and a history another (Pliny, Letters 6.16, 6.20).
// Pliny in turn asked Tacitus to put into the Histories his own part in the prosecution of Baebius Massa in AD 93: he
// foresaw that the Histories would be immortal and wanted all the more to be in them, though history, he added, must
// not go beyond the truth (Letters 7.33). The historians, and the years they were writing: Polybius, a hostage in Rome
// 167-150 BC, who held that a historian must question the men who were present (12.27-28) and wrote how Rome came to
// rule almost the whole world in fewer than fifty-three years (1.1.5); Sallust, from his retirement after 44 BC to his
// death about 35 BC (Catiline 3-4); Asinius Pollio, the civil wars from the consulship of Metellus in 60 BC, under
// Augustus (Horace, Odes 2.1), a severe judge of other men's memoirs (Suetonius, Julius 56.4); Livy, 27 BC to AD 17,
// whose books ended in 9 BC; Velleius Paterculus, for the consulship of Marcus Vinicius in AD 30; Tacitus, the
// Histories (AD 69-96) about 100-110 and the Annals (AD 14-68) about 115-120; Suetonius, the Caesars, about 120;
// Cassius Dio, about 200-229, who began after a dream (72.23); Ammianus Marcellinus, from Nerva to the death of Valens,
// written in Rome about 380-391 (31.16.9). Between them no one is writing, and no letter comes.
//
// What he asks about is the man's own record, never invented here: his part in the age's crises (the stances
// engine/arcs.ts keeps), the battles he fought in command (ProvinceState.battles), a prosecution he won (the log's
// verdict line), a treason trial he walked out of (engine/maiestas.ts), or his consulship. What the house did before he
// was its head, his predecessor did (the chronicle's "death of" line marks the change). The historian's sentence goes
// into the house chronicle, which the annals read, and onto the last screen (legacyLines.ts, from sflags.historiaLine).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { age, player, shortName, yearLabel, yearsBetween } from './util';
import { foeName } from './foeName';
import { HIST_WARS } from '../data/histwars';
import { PROVINCES } from '../data/world';

type Ctx = Record<string, string | number>;
type Way = 'plain' | 'praise' | 'braggart' | 'written';

export interface Historian {
  key: string;
  /** his data/contemporaries.ts key, where the game seats him as a man of the age: dead or exiled, he writes no letters */
  hist?: string;
  name: string;
  /** his name with the possessive ("Livy's", "Tacitus'") */
  poss: string;
  /** his name in full, and who he is, for the letter */
  full: string;
  who: string;
  /** the years he was writing */
  from: number;
  to: number;
  /** the years his work tells, and the work */
  works: [from: number, to: number, work: string][];
  /** what he is writing, and what he asks (ev: the event, as said to you) */
  asks: (ev: string) => string;
  /** how readily he doubts a man's account of himself: the chance, before any witness is counted, that he is contradicted */
  doubt: number;
  /** his sentence about you: n your name, e the event and d what you did (both told of you) */
  lines: Record<Way, (n: string, e: string, d: string) => string>;
}

const TACITUS: Historian['lines'] = {
  plain: (n, e) => `${n} told what he saw during ${e}, and no more; in those years it was a kind of courage to remember.`,
  praise: (n, e) => `${n} looked to his duty during ${e}, while most men looked to their own safety; the example was rare, and is recorded the more willingly.`,
  braggart: (n, e) => `${n} later gave out that he had done great things during ${e}: men who were silent in the danger grow eloquent once it is past.`,
  written: (n, _e, d) => `${n} ${d}. It is set down here, for in those years men's deeds, good and bad, were buried sooner than their bodies.`,
};

export const HISTORIANS: Historian[] = [
  {
    key: 'polybius', name: 'Polybius', poss: 'Polybius\'', full: 'Polybius of Megalopolis', who: 'the Achaean hostage whom the sons of Aemilius Paullus keep in Rome',
    from: -167, to: -150, works: [[-264, -150, 'Histories']], doubt: 0.3,
    asks: (ev) => `He is writing, in Greek, how almost the whole world came under the rule of Rome in fewer than fifty-three years, and he trusts no account he has not had from a man who was there. He asks what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `${n} gave me a plain account of what he saw during ${e}, and I have relied on it, for a historian must question those who were present.`,
      praise: (n, e) => `${n} bore himself during ${e} with that judgement in danger which the Romans prize above mere courage; those who would learn how such affairs are managed should study him.`,
      braggart: (n, e) => `${n} told me of his own part during ${e} at great length; those who were there told it more briefly, and I have followed them, for a man is the worst witness of his own merits.`,
      written: (n, _e, d) => `${n} ${d}; I set it down, since the reader who would understand how the Romans came to rule the world must know what such men did.`,
    },
  },
  {
    key: 'sallust', name: 'Sallust', poss: 'Sallust\'s', full: 'Gaius Sallustius Crispus', who: 'the former governor of Africa, who writes history now in his famous gardens',
    from: -44, to: -35, works: [[-118, -104, 'War with Jugurtha'], [-78, -67, 'Histories'], [-66, -62, 'Conspiracy of Catiline']], doubt: 0.25,
    asks: (ev) => `He has put public life behind him, he writes, and with it the ambition that nearly ruined him, and is writing up the deeds of the Roman people piece by piece, as each seems worth remembering. He has come to ${ev}, and asks what you saw.`,
    lines: {
      plain: (n, e) => `${n} told what he saw during ${e} plainly, without praise or blame, a rare thing in an age when every tongue was for hire.`,
      praise: (n, e) => `${n} bore himself well during ${e}: he did more than he said, risked more than he gained, and sought glory by deeds rather than by money.`,
      braggart: (n, e) => `${n} afterwards made much of his part during ${e}; those who were there remembered less of it, and in that age it was easier to boast than to act.`,
      written: (n, _e, d) => `${n} ${d}, as he himself relates; I add it, since in those days few men did anything worth the telling.`,
    },
  },
  {
    key: 'pollio', name: 'Asinius Pollio', poss: 'Asinius Pollio\'s', full: 'Gaius Asinius Pollio', who: 'consul, general and orator, who gave Rome its first public library',
    from: -27, to: -20, works: [[-60, -42, 'history of the civil wars']], doubt: 0.35,
    asks: (ev) => `He is writing the history of the civil wars from the consulship of Metellus, and he has no patience, he says, with the memoirs of men who were always in the right. He asks what you saw during ${ev}, and wants it without ornament.`,
    lines: {
      plain: (n, e) => `${n} gave me his account of what he saw during ${e}; I found that it agreed with the other witnesses, which cannot be said of most memoirs of those years.`,
      praise: (n, e) => `${n} kept faith during ${e}, when few kept it with anyone; I have praised few men in this history, and I praise him.`,
      braggart: (n, e) => `${n} sent me an account of ${e} in which he did everything; the men who were there remember him doing rather less, and I have believed them.`,
      written: (n, _e, d) => `${n} ${d}; I record it, because in those years what men did is harder to find in the records than what they claimed.`,
    },
  },
  {
    key: 'livy', name: 'Livy', poss: 'Livy\'s', full: 'Titus Livius', who: 'the man from Patavium who is writing the history of Rome from its founding',
    from: -27, to: 17, works: [[-753, -9, 'history of Rome']], doubt: 0.2,
    asks: (ev) => `For the years that living men remember, he writes, he wants the men who remember them, before they are all gone. He asks what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `${n} saw what happened during ${e}, and much of what is written here comes from his plain account of it.`,
      praise: (n, e) => `Nor should ${n} be passed over, who during ${e} showed that the old Roman spirit was not yet dead; let those who come after take him for an example.`,
      braggart: (n, e) => `${n} claimed a great part for himself during ${e}; the other authorities give him less, and where they disagree I have followed the many rather than the one.`,
      written: (n, _e, d) => `${n} ${d}; I record it as he told it, and leave the reader to judge what in it to follow and what to shun.`,
    },
  },
  {
    key: 'velleius', name: 'Velleius Paterculus', poss: 'Velleius Paterculus\'', full: 'Velleius Paterculus', who: 'who served under Tiberius in Germany and Pannonia',
    from: 29, to: 30, works: [[-753, 30, 'Roman history']], doubt: 0.15,
    asks: (ev) => `He is writing a short history of Rome in great haste, he says, to have it done for the consulship of his friend Marcus Vinicius, and he has no time for long letters. He asks, in a few lines, what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `${n} saw with his own eyes what happened during ${e} and told it to me simply; my haste lets me repeat it only as simply.`,
      praise: (n, e) => `Who could pass over ${n} in silence? During ${e} he joined the old severity to the new courtesy, and deserves a longer praise than my haste allows!`,
      braggart: (n, e) => `${n}, if we believe him, carried ${e} on his own shoulders; others remember it otherwise, and my haste does not allow me to settle the matter.`,
      written: (n, _e, d) => `I must not leave out ${n}, who ${d}: my haste allows me only to name him, and the reader may supply the rest.`,
    },
  },
  {
    key: 'tacitus_h', hist: 'tacitus', name: 'Tacitus', poss: 'Tacitus\'', full: 'Cornelius Tacitus', who: 'a former consul, and the finest speaker in the Senate',
    from: 100, to: 110, works: [[68, 96, 'Histories']], doubt: 0.35, lines: TACITUS,
    asks: (ev) => `He is writing the history of the years from Galba to the death of Domitian, and he wants it from the men who lived through them, since what was written at the time was written by flatterers or by enemies. He asks what you saw during ${ev}.`,
  },
  {
    key: 'tacitus_a', hist: 'tacitus', name: 'Tacitus', poss: 'Tacitus\'', full: 'Cornelius Tacitus', who: 'a former consul and governor of Asia, the finest speaker of his day',
    from: 115, to: 120, works: [[14, 68, 'Annals']], doubt: 0.35, lines: TACITUS,
    asks: (ev) => `He has gone back, he writes, to the years after the death of Augustus, which were written up in fear while the Caesars lived and in fresh hatred once they were dead. He asks what you saw during ${ev}.`,
  },
  {
    key: 'suetonius', hist: 'suetonius', name: 'Suetonius', poss: 'Suetonius\'', full: 'Suetonius Tranquillus', who: 'the scholar who collects everything that is told of the Caesars',
    from: 117, to: 122, works: [[-100, 96, 'Lives of the Caesars']], doubt: 0.25,
    asks: (ev) => `He is gathering all that can be learned of the Caesars: their habits and sayings, the omens of their reigns, how each of them died. He has read the archives; now he wants the men who were there. He asks what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `${n}, who was there, used to tell what he had seen during ${e}; I give it as he told it.`,
      praise: (n, e) => `All who were there agree that ${n} bore himself better than any man during ${e}.`,
      braggart: (n, e) => `${n} used to boast at dinner of what he had done during ${e}; those who had been with him laughed at the story.`,
      written: (n, _e, d) => `${n} ${d}; he told me so himself, and I have found nothing against it.`,
    },
  },
  {
    key: 'dio', hist: 'dio', name: 'Cassius Dio', poss: 'Cassius Dio\'s', full: 'Cassius Dio', who: 'the senator from Nicaea who is writing the whole history of Rome in Greek',
    from: 200, to: 229, works: [[-753, 229, 'Roman History']], doubt: 0.3,
    asks: (ev) => `He has spent years gathering everything the Romans ever did, and is writing it all down, because a dream, he says, told him to. He asks what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `Much of this I learned from ${n}, who saw what happened during ${e} and told it without ornament.`,
      praise: (n, e) => `${n} showed during ${e} that the old virtue of the Romans was not yet dead, and I record it, as I record the omens, so that it is not forgotten.`,
      braggart: (n, e) => `${n} told me much of his own part during ${e}; but those who were present told it otherwise, and I have written what is true rather than what is pleasing.`,
      written: (n, _e, d) => `${n} ${d}; I record it as he told it to me, for I write what I saw myself and what I learned from those who saw.`,
    },
  },
  {
    key: 'ammianus', name: 'Ammianus Marcellinus', poss: 'Ammianus Marcellinus\'', full: 'Ammianus Marcellinus', who: 'a Greek and an old soldier, who is writing the history of the empire in Latin',
    from: 380, to: 391, works: [[96, 378, 'history']], doubt: 0.3,
    asks: (ev) => `He is writing the history of the empire from Nerva to his own day, as a soldier who saw much of it himself and will not lie about the rest. He asks what you saw during ${ev}.`,
    lines: {
      plain: (n, e) => `${n}, who saw what happened during ${e}, gave me an account in plain words, as soldiers speak, and I have followed it.`,
      praise: (n, e) => `${n} showed during ${e} the old Roman steadiness, a rare thing in a nobility that spends its days at the baths and the races.`,
      braggart: (n, e) => `${n} told of ${e} as though he alone had stood in the line; others who were there remembered it otherwise, and the truth is not to be bent for any man.`,
      written: (n, _e, d) => `${n} ${d}. I record it as he told it, for the truth is owed to every man, noble or not.`,
    },
  },
];
const BY_KEY: Record<string, Historian> = Object.fromEntries(HISTORIANS.map((h) => [h.key, h]));

export const MIN_AGE = 25;
export const MONTHLY = 0.015;
/** months between letters (a letter lost with its addressee waits this long for his heir) */
export const GAP = 24;
/** the most surviving witnesses counted against an embellished account */
export const WIT_CAP = 6;
export const PLAIN = { dig: 2, prestige: 1 };
export const PRAISE = { dig: 5, prestige: 3 };
export const BRAG = { dig: 3 };
export const ASK = { cost: 3, dig: 3, prestige: 3 };

/** the chance an embellished account is contradicted: the historian's doubt, and 5% for each surviving witness (up to six) */
export const braggartOdds = (c: Ctx): number => clamp((BY_KEY[String(c.h)]?.doubt ?? 0.25) + 0.05 * Math.min(WIT_CAP, Number(c.wit) || 0), 0.1, 0.7);
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** the work of his that tells this year, if any */
export const workOf = (h: Historian, year: number): string | undefined => h.works.find(([a, b]) => year >= a && year <= b)?.[2];

/** a historian the game seats as a man of the age writes only while he lives, and not from exile */
function living(s: GameState, h: Historian): boolean {
  if (!h.hist) return true;
  const p = Object.values(s.people).find((x) => x.hist === h.hist);
  return !p || (p.alive && !p.exiled);
}
/** the historians at work this year */
export const writing = (s: GameState): Historian[] => HISTORIANS.filter((h) => s.year >= h.from && s.year <= h.to && living(s, h));

/** the year this man became head of the house: the last head's death in the chronicle (family.ts playerDies writes "death
 *  of …" for each head and no one else); what the house did before then, his predecessor did */
export function headSince(s: GameState): number {
  const hh = s.player.houseHistory;
  for (let i = hh.length - 1; i >= 0; i--) {
    const m = /^(?:(\d+) BC|AD (\d+)): (?:death of |.+ handed the house to )/.exec(hh[i]); // …or the day on which the old man gave it up (R710)
    if (m) return m[1] ? -Number(m[1]) : Number(m[2]);
  }
  return -Infinity;
}

export interface Subject {
  kind: 'arc' | 'trial' | 'war' | 'office';
  year: number;
  /** the event, told of him ("the conspiracy of Catiline", "his consulship") */
  ev: string;
  /** what he did, told of him ("informed the consul of the meeting at Laeca's house") */
  deed: string;
  /** within a kind, the weightier first: battles fought, the office's rank */
  weight: number;
}

/** the age's crises (engine/arcs.ts ids) as a historian names them */
const ARC_EVENTS: Record<string, string> = {
  cannae: 'the war with Hannibal', gracchi: 'the tribunate of Tiberius Gracchus', gracchi_echo: 'the tribunates of Gaius Gracchus',
  sulla: 'the wars of Marius and Sulla', catiline: 'the conspiracy of Catiline', catiline_echo: 'the tribunate of Clodius',
  ides: 'the year of Caesar\'s murder', four_emperors: 'the year of the four emperors',
};
/** a stance recorded for a man who was not there ("Away from Rome when …", engine/arcs.ts whereAway) */
const AWAY = /^(A boy|In the ranks|Away|In exile)\b/;
/** the verdict courts.ts logs for a prosecution won */
const PROSECUTION = /^You win your prosecution: (.+?) is condemned\b/;
const OFFICE_EVENTS: Record<string, { ev: string; rank: number; deed: (colleague?: string) => string }> = {
  consul: { ev: 'his consulship', rank: 1, deed: (c) => `was consul${c ? ` with ${c}` : ''}, and kept the Republic steady through his year` },
  censor: { ev: 'his censorship', rank: 2, deed: (c) => `was censor${c ? ` with ${c}` : ''}, and read the roll of the Senate` },
  dictator: { ev: 'his dictatorship', rank: 3, deed: () => 'was named dictator in a dangerous hour' },
};
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n: number) => NUM[n] ?? String(n);
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** a war by its name in history ("the war with Jugurtha", "the Cimbric War"), or by its enemy */
function warName(enemy: string): string {
  const t = HIST_WARS.find((w) => w.name === enemy)?.title;
  return t ? t.replace(/^The /, 'the ').replace(/^the (Slave War|War|Conquest)\b/, (m) => m.toLowerCase()) : `the war against ${foeName(enemy)}`;
}

/** every great event of his own life the game has recorded, in the narrowest record it keeps */
export function subjects(s: GameState): Subject[] {
  const pc = player(s);
  const since = headSince(s);
  const past = (y: number) => y < s.year && yearsBetween(pc.birthYear, y) >= 16;
  const mine = (y: number) => past(y) && y > since;
  const out: Subject[] = [];
  // the last stance he took in each of the age's crises, where he was there to take it
  for (const [id, st] of Object.entries(s.arcs ?? {})) {
    const ev = ARC_EVENTS[id];
    if (!ev) continue;
    for (let i = st.stances.length - 1; i >= 0; i--) {
      const m = /^(.+), (?:(\d+) BC|AD (\d+))$/.exec(st.stances[i]);
      if (!m || AWAY.test(m[1])) continue;
      const y = m[2] ? -Number(m[2]) : Number(m[3]);
      if (!mine(y)) continue;
      out.push({ kind: 'arc', year: y, ev, deed: lower(m[1]), weight: 0 });
      break;
    }
  }
  // a prosecution he won, while the log still holds the verdict; a treason trial he walked out of
  for (const e of s.log) {
    const m = PROSECUTION.exec(e.text);
    if (m && mine(e.year)) out.push({ kind: 'trial', year: e.year, ev: `the trial of ${m[1]}`, deed: `prosecuted ${m[1]} before the jury, and won`, weight: 0 });
  }
  const wy = s.flags.maiestasWalkoutYear;
  const of = s.sflags.maiestasWalkoutOf;
  if (s.sflags.maiestasWalkoutBy === s.playerId && of && wy !== undefined && past(wy)) {
    out.push({ kind: 'trial', year: wy, ev: `the trial of ${of} for treason`, deed: `walked out of the Senate house rather than give his opinion on ${of}`, weight: 0 });
  }
  // the battles he fought in command, war by war
  const wars = new Map<string, { enemy: string; prov: string; n: number; won: number; year: number }>();
  for (const [prov, ps] of Object.entries(s.provinces ?? {})) {
    for (const b of ps.battles ?? []) {
      if (!mine(b.year)) continue;
      const k = `${prov}|${b.enemy}`;
      const w = wars.get(k) ?? { enemy: b.enemy, prov, n: 0, won: 0, year: b.year };
      w.n++;
      if (b.won) w.won++;
      w.year = Math.max(w.year, b.year);
      wars.set(k, w);
    }
  }
  for (const w of wars.values()) {
    const fought = w.n === 1 ? 'a battle' : `${num(w.n)} battles`;
    const end = w.won === w.n ? (w.n === 1 ? ', and won it' : ', and won them all') : w.won === 0 ? (w.n === 1 ? ', and lost it' : ', and lost them all') : `, and won ${num(w.won)}`;
    out.push({ kind: 'war', year: w.year, ev: warName(w.enemy), deed: `fought ${fought} against ${foeName(w.enemy)} in ${PROVINCES[w.prov]?.name ?? 'the provinces'}${end}`, weight: w.n });
  }
  // his consulship, censorship or dictatorship: his own record, whoever was head of the house
  for (const o of pc.offices) {
    const def = OFFICE_EVENTS[o.office];
    if (!def || !past(o.year)) continue;
    const col = Object.values(s.people).find((p) => p.id !== pc.id && p.offices.some((x) => x.office === o.office && x.year === o.year));
    out.push({ kind: 'office', year: o.year, ev: def.ev, deed: def.deed(col ? shortName(col) : undefined), weight: def.rank });
  }
  return out;
}

const KIND_RANK: Record<Subject['kind'], number> = { arc: 4, trial: 3, war: 2, office: 1 };
/** his weightiest subject among the years this historian tells */
export function subjectFor(h: Historian, list: Subject[]): Subject | undefined {
  return list.filter((x) => workOf(h, x.year)).sort((a, b) => KIND_RANK[b.kind] - KIND_RANK[a.kind] || b.weight - a.weight || b.year - a.year)[0];
}

/** men of other houses, in the Senate now, who were grown men in that year: they read histories too */
function witnessPool(s: GameState, year: number): Person[] {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && yearsBetween(p.birthYear, year) >= 20);
}

const OPENINGS: ((h: Historian) => string)[] = [
  (h) => `A letter comes in with the morning callers, in a hand you do not know. It is from ${h.full}, ${h.who}.`,
  (h) => `Among the bills and petitions on your table lies a letter sealed with a stranger's ring. It is from ${h.full}, ${h.who}.`,
  (h) => `A freedman waits in your atrium with a letter, and orders to carry back an answer. His master is ${h.full}, ${h.who}.`,
  (h) => `Your steward brings a letter in to you at dinner, and waits while you break the seal. It is from ${h.full}, ${h.who}.`,
];

export function historicusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  if (s.sflags.historiaOf === s.playerId || age(s, pc) < MIN_AGE || s.princepsId === s.playerId) return;
  if (s.flags.historiaAt !== undefined && s.stats.monthsPlayed - s.flags.historiaAt < GAP) return;
  const hs = writing(s);
  if (!hs.length || !chance(s, MONTHLY)) return;
  const list = subjects(s);
  const pairs = hs.map((h) => ({ h, sub: subjectFor(h, list) })).filter((x): x is { h: Historian; sub: Subject } => !!x.sub);
  if (!pairs.length) return;
  const { h, sub } = pick(s, pairs);
  // the opening is chosen now, and is never the one the house saw last
  const last = s.flags.historiaOpen;
  let o = randInt(s, 0, OPENINGS.length - (last === undefined ? 1 : 2));
  if (last !== undefined && o >= last) o++;
  s.flags.historiaOpen = o;
  s.flags.historiaAt = s.stats.monthsPlayed;
  const wit = Math.min(WIT_CAP, witnessPool(s, sub.year).length);
  s.pending.push({ eventId: 'historicus_letter', ctx: { h: h.key, pid: s.playerId, kind: sub.kind, year: sub.year, ev: sub.ev, deed: sub.deed, work: workOf(h, sub.year) ?? 'history', o, wit } });
}

const H = (c: Ctx): Historian | undefined => BY_KEY[String(c.h)];
const prestige = (s: GameState, d: number) => { s.families[s.playerFamilyId].prestige += d; return `house prestige +${d}`; };
function witLine(n: number): string {
  if (n >= WIT_CAP) return 'Many men of the Senate who lived through those days are still alive, and they read history too.';
  if (n > 1) return `${upper(num(n))} men of the Senate who lived through those days are still alive, and they read history too.`;
  if (n === 1) return 'One man of the Senate who lived through those days is still alive, and he reads history too.';
  return 'Few who lived through those days are left alive to say otherwise.';
}

/** his sentence goes into the history: into the house chronicle (the annals read it) and onto the last screen */
function put(s: GameState, c: Ctx, way: Way): string {
  const h = H(c)!;
  const line = h.lines[way](shortName(player(s)), String(c.ev), String(c.deed));
  const where = `in ${h.poss} ${String(c.work)}: “${line}”`;
  s.sflags.historiaOf = s.playerId;
  s.sflags.historiaLine = upper(where);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${where}`);
  return line;
}

const EV: Record<string, EventDef> = {
  historicus_letter: {
    id: 'historicus_letter', image: '✉', title: (_s, c) => `A Letter from ${H(c)?.name ?? 'a Historian'}`,
    valid: (s, c) => { const h = H(c); return !!h && String(c.pid) === s.playerId && s.sflags.historiaOf !== s.playerId && living(s, h); },
    text: (s, c) => {
      const h = H(c);
      if (!h) return '';
      const heard = c.kind === 'office' ? 'He has your name from the lists of magistrates; he wants what the lists do not say.'
        : `He has heard it said that ${shortName(player(s))} ${String(c.deed)}, and would rather have it from you than from the Forum.`;
      return `${OPENINGS[Number(c.o) % OPENINGS.length](h)}\n\n${h.asks(String(c.ev).replace(/^his /, 'your '))}\n\n${heard} ${witLine(Number(c.wit) || 0)}`;
    },
    options: [
      { label: 'Tell him plainly what you saw.', hint: () => `Dignitas +${PLAIN.dig}, house prestige +${PLAIN.prestige}; the history names you soberly, as a witness`,
        effect: (s, c) => { const line = put(s, c, 'plain'); return fx.join(`You write him what you saw, and keep yourself out of it as far as you can. When the book is read, you are in it once: “${line}”`, fx.dignitas(s, PLAIN.dig), prestige(s, PLAIN.prestige)); } },
      { label: 'Make your part larger than it was.', hint: (_s, c) => `${pct(braggartOdds(c))} someone who was there contradicts you, and the history calls you a braggart (dignitas −${BRAG.dig}); otherwise it praises you (dignitas +${PRAISE.dig}, house prestige +${PRAISE.prestige})`,
        effect: (s, c) => {
          if (chance(s, braggartOdds(c))) {
            const pool = witnessPool(s, Number(c.year));
            const w = pool.length ? pick(s, pool) : undefined;
            const line = put(s, c, 'braggart');
            return fx.join(`${w ? shortName(w) : 'An old soldier'}, who was there too, writes to him and remembers it otherwise. The book makes you a braggart: “${line}”`, fx.dignitas(s, -BRAG.dig));
          }
          const line = put(s, c, 'praise');
          return fx.join(`You give your part its due, and a little more, and no one who was there says otherwise: “${line}”`, fx.dignitas(s, PRAISE.dig), prestige(s, PRAISE.prestige));
        } },
      { label: 'Ask him to write your own part into his history.', labelFn: (s) => (s.year >= 108 ? 'Ask to be written in, as Pliny did.' : 'Ask him to write your own part into his history.'),
        hint: () => `Influence −${ASK.cost} (you lean on his friendship); the history tells your own part: dignitas +${ASK.dig}, house prestige +${ASK.prestige}`,
        blocked: (s) => (s.player.influence < ASK.cost ? `You need ${ASK.cost} influence to ask such a favour` : null),
        effect: (s, c) => { const line = put(s, c, 'written'); return fx.join(`You send him your account, and tell him frankly that his book will be read for ever and that you want to be in it. He obliges: “${line}”`, fx.influence(s, -ASK.cost), fx.dignitas(s, ASK.dig), prestige(s, ASK.prestige)); } },
      { label: 'Refuse him, and stay out of his history.', hint: () => 'He writes his history without you: you are left out of it, and nothing else changes',
        effect: (s) => { s.sflags.historiaOf = s.playerId; delete s.sflags.historiaLine; return 'You send back a courteous note: you remember nothing worth his trouble. He writes his book without you'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
