// A season of study abroad as a door to the world (consultant review 34, "first hour": a course at Rhodes and the
// Academy brought no one from beyond the frontier). Young Romans crossed to Rhodes and Athens to hear the rhetors and
// the philosophers (Cicero, Brutus 315–316: Athens, Asia and Rhodes, and Molon), and the crossing could be the
// adventure: the young Caesar, sailing to Rhodes to hear Molon, was taken by pirates off Pharmacusa and held for
// ransom (Suetonius, Julius 4; Plutarch, Caesar 1–2; Velleius 2.42). On the benches sat the sons of the Greek East and
// of the kings' courts: Athens honoured the kings who sent it their young men and their gifts (Ariarathes V, schooled
// in Athens: Diodorus 31.19.8), and a friendship made there could outlast both men.
//  - The crossing: in the years of the Cilician and Cretan pirates (140–67 BC, until Pompey swept the sea under the
//    Gabinian law: Plutarch, Pompey 24–28), the first month of a course abroad may bring a ship run down and a ransom.
//  - The bench: halfway through each course abroad, a young noble of a foreign court who studies beside you, who can
//    join the house's list of people known abroad (engine/exteri.ts) and warm his people to you.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import { player } from './util';
import * as fx from './effects';
import { COURSES } from '../data/schools';
import { POWER_DEFS } from '../data/powers';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { knowExterus, recordsNamed } from './exteri';
import { youngNames } from './tieLetter';
import { ACTIONS } from './actions';
import { courseAbroad, placeOf, studyingAt } from './place';
import { captured, studentSeaOdds } from './praedones';
import { queueStudentPirates } from './pirates';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const yr = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);

/** The pirates' years (from the rise of the Cilician strongholds to Pompey's sweep of 67 BC), how likely a first
 *  crossing is to meet them, and what the ransom does. */
export const PEREG_PIRATES = { stress: 5, longStress: 10, citiesInf: -3, boldDig: 3, boldPop: 2, boldP: 0.5, boldFailStress: 10 } as const;
/** The young noble on the bench beside you: what a friendship or a debate does. */
export const PEREG_BENCH = { friendCost: 100, friendRegard: 4, debateDiff: 8, debateRegard: 2, debateDig: 1, debateLose: -2, debateStress: 3 } as const;
/** The courts that sent their young men to the schools of the Greek world, if they stand this year and are at peace
 *  with Rome. */
const BENCH_COURTS = ['pergamon', 'cappadocia', 'pontus', 'bithynia', 'ptolemies', 'seleucids', 'commagene', 'armenia', 'judaea',
  'nabataeans', 'numidia', 'mauri', 'bosporus', 'thracians', 'galatians', 'macedon', 'palmyra',
  // the Caucasus' princes too (R458): the Iberian king Pharasmanes came to Rome himself under Antoninus Pius (Historia
  // Augusta, Antoninus Pius 9.6), and in the fourth century an Iberian prince, Bacurius, rose high in Rome's service
  // (Rufinus, Church History 10.11). Not the Albanians (their own power since Round 508): no source puts an Albanian
  // prince in Rome or in the Greek schools
  'caucasus'];

/** The ransom a young Roman is worth to a pirate: a fifth of his purse, rounded to 100, at least 1,000 denarii and at
 *  most 10,000. */
export const ransomOf = (s: GameState): number => clamp(Math.round(s.player.money / 5 / 100) * 100, 1000, 10000);

const done = (s: GameState, key: string) => (s.sflags.peregDone ?? '').split(',').includes(key);
const mark = (s: GameState, key: string) => { s.sflags.peregDone = [...(s.sflags.peregDone ?? '').split(',').filter(Boolean), key].join(','); };

/** Wire into turn.ts: while a course abroad runs, its crossing (after the first month's lessons) and its fellow student
 *  (halfway through), each once per course and life (sflags.peregDone, cleared for the heir). */
export function peregrinatioMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length) return;
  const sc = s.player.schooling;
  const c = sc ? COURSES[sc.course] : undefined;
  if (!sc || !c?.abroad || !player(s)?.alive) return;
  // he must be there (R483): a course abroad is a crossing and a bench only for a man who went to its city
  if (!studyingAt(s)) return;
  const by = String(s.playerId);
  // the crossing: once a life, in the pirates' years, after the first month of a course abroad
  if (sc.months >= 1 && !done(s, `x${by}`)) {
    mark(s, `x${by}`);
    // a man is taken at sea once in his life, on a student's crossing or any other (engine/praedones.ts, R488): marked
    // when he answers this scene, so a capture that never came does not count, and none is queued while another waits
    // (R502). One throw for the crossing, at the odds of its years (studentSeaOdds, R509), and one of two tellings: these
    // galleys, or the Cilicians off Pharmacussa who set Caesar's price (engine/pirates.ts)
    if (chance(s, studentSeaOdds(s, c.abroad))) {
      if (chance(s, 0.5)) { queueStudentPirates(s); return; }
      s.pending.push({ eventId: 'pereg_pirates', ctx: { who: by, place: c.abroad, ransom: ransomOf(s) } });
      return;
    }
  }
  // the bench: halfway through each course abroad
  if (sc.months >= Math.ceil(c.months / 2) && !done(s, `b${by}${c.id}`)) {
    mark(s, `b${by}${c.id}`);
    const courts = powersNow(s).filter((d) => BENCH_COURTS.includes(d.id) && !atWarWithRome(s, d.id));
    if (!courts.length) return;
    // a court not yet met on the bench in this life first (R458: in the fourth century nearly every fellow student was
    // a Bosporan)
    const fresh = courts.filter((x) => !done(s, `p${x.id}`));
    const pool = fresh.length ? fresh : courts;
    const d = pool[randInt(s, 0, pool.length - 1)];
    mark(s, `p${d.id}`);
    const names = youngNames(s, d.id, foreignView(s, d.id)?.friend ?? '').filter((n) => !recordsNamed(s, d.id, n).length);
    if (!names.length) return;
    s.pending.push({ eventId: 'pereg_bench', ctx: { pid: d.id, name: names[randInt(s, 0, names.length - 1)], place: c.abroad, course: c.id } });
  }
}

const pidOf = (c: Ctx) => String(c.pid);
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const regardHint = (s: GameState, c: Ctx, d: number) => `their regard for you ${sg(d)} (${num(youNow(s, c))} → ${num(clamp(youNow(s, c) + d, -100, 100))})`;
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
/** "a young noble of the court of King Ariarathes V", "a young noble of the Galatians". */
function whoHe(s: GameState, c: Ctx): string {
  const d = POWER_DEFS[pidOf(c)];
  if (!d) return 'a young noble from the East';
  const r = rulerNow(s, d.id);
  if (d.kind === 'tribes') return `a young noble of ${d.people}`;
  if (d.kind === 'city' || d.kind === 'league') return `a young man of one of the first houses of ${d.name}`;
  return r ? `the son of one of the first men at the court of ${r}` : `a young noble of ${d.name}`;
}
/** Where the lessons are: the rhetors of Rhodes, or the school of Athens the course belongs to. */
function benchOf(c: Ctx): string {
  const id = String(c.course);
  if (id === 'philosophy_stoa') return 'the Painted Porch';
  if (id === 'philosophy_garden') return 'the Garden';
  if (id === 'philosophy_academy') return 'the Academy';
  if (id === 'philosophy_lyceum') return 'the Lyceum';
  return String(c.place) === 'Rhodes' ? 'the rhetors\' school at Rhodes' : `the lecture halls of ${String(c.place)}`;
}
const toWhere = (c: Ctx) => (String(c.place) === 'Rhodes' ? 'among the islands off the coast of Caria' : 'off Cape Malea');
/** He answers the scene: the life's one capture at sea, where they held him on the map of a life, the house's record
 *  (engine/praedones.ts captured). Every answer comes here. */
const taken = (s: GameState, c: Ctx): void => captured(s, { ...c, ...(String(c.place) === 'Rhodes'
  ? { town: 'Pharmacussa', camp: 'a rocky island among the islands off the coast of Caria' }
  : { town: 'Cydonia', camp: 'a rocky island off Cape Malea' }) }, 'Cilician pirates');
const ransom = (c: Ctx) => Number(c.ransom) || 1000;
/** The cities of the coast raise a Roman's ransom more readily for a man of standing. */
export const citiesOdds = (s: GameState): number => clamp(0.35 + (player(s)?.dignitas ?? 0) / 200, 0.35, 0.85);

const EV: Record<string, EventDef> = {
  pereg_pirates: {
    id: 'pereg_pirates', image: '🌊', title: () => 'Pirates',
    valid: (s, c) => !!studyingAt(s) && (c.who === undefined || c.who === s.playerId),
    text: (_s, c) => `On the crossing to ${String(c.place)}, two light galleys, low and fast, run your ship down ${toWhere(c)}. They are Cilicians, and they know their business: the passengers worth a ransom are taken ashore on a rocky island, the rest sent on with the ship. They set your price at ${den(ransom(c))}, to be paid within forty days, and leave you a freedman and two slaves to fetch it.`,
    options: [
      { label: 'Send to Rome for the ransom, and wait.',
        hint: (_s, c) => `Certain: −${den(ransom(c))}, stress +${PEREG_PIRATES.stress}, and you go on to your studies`,
        blocked: (s, c) => (s.player.money < ransom(c) ? `Your house cannot raise ${den(ransom(c))}.` : null),
        effect: (s, c) => { taken(s, c); return fx.join(`Your freedman comes back from Rome with the silver within the forty days, and the pirates set you ashore at ${String(c.place)} with their compliments`, fx.money(s, -ransom(c)), fx.stress(s, PEREG_PIRATES.stress)); } },
      { label: 'Send your freedman to the cities of the coast: they must ransom a Roman.',
        hint: (s, c) => `${pct(citiesOdds(s))} (better with your Dignitas): the cities pay, and the house owes them, Influence ${sg(PEREG_PIRATES.citiesInf)}, stress +${PEREG_PIRATES.stress}; if not, forty days pass and you pay all your house can raise, up to ${den(ransom(c))}, and stress +${PEREG_PIRATES.longStress}`,
        effect: (s, c) => {
          taken(s, c);
          if (fx.roll(s, citiesOdds(s))) return fx.join('The magistrates of three cities find the money between them, sooner than offend Rome, and the pirates set you ashore with a receipt', fx.influence(s, PEREG_PIRATES.citiesInf), fx.stress(s, PEREG_PIRATES.stress));
          const paid = Math.min(s.player.money, ransom(c));
          return fx.join('The cities plead their own debts, the forty days run out, and in the end the silver comes from your own house, all it can raise', fx.money(s, -paid), fx.stress(s, PEREG_PIRATES.longStress));
        } },
      { label: 'Tell them they ask too little, and promise to come back and crucify them.',
        hint: (_s, c) => `You pay the ransom (−${den(ransom(c))}) either way. ${pct(PEREG_PIRATES.boldP)}: they laugh and take it for a jest, and when the story reaches Rome, Dignitas +${PEREG_PIRATES.boldDig} and popularity +${PEREG_PIRATES.boldPop}; if not, they beat you for it, stress +${PEREG_PIRATES.boldFailStress}`,
        blocked: (s, c) => (s.player.money < ransom(c) ? `Your house cannot raise ${den(ransom(c))}.` : null),
        effect: (s, c) => {
          taken(s, c);
          const cost = fx.money(s, -ransom(c));
          if (fx.roll(s, PEREG_PIRATES.boldP)) return fx.join('You order them to be quiet while you sleep, read them your verses and call them barbarians when they do not admire them, and they laugh and call you a madman. The story goes round Rome', cost, fx.dignitas(s, PEREG_PIRATES.boldDig), fx.popularity(s, PEREG_PIRATES.boldPop));
          return fx.join('The pirates do not care for jokes from a prisoner, and you pay for this one with your ribs as well as your silver', cost, fx.stress(s, PEREG_PIRATES.boldFailStress));
        } },
    ],
  },
  pereg_bench: {
    id: 'pereg_bench', image: '📜', title: (_s, c) => `${String(c.name)}, at ${String(c.place)}`,
    valid: (s, c) => powersNow(s).some((d) => d.id === pidOf(c)) && !atWarWithRome(s, pidOf(c)) && !!studyingAt(s),
    text: (s, c) => `On the benches of ${benchOf(c)} this season sits ${String(c.name)}, ${whoHe(s, c)}, sent by his father to learn Greek eloquence and Greek ideas before he takes his place at home. He is homesick, quick, and generous with his purse, and he has noticed the Roman. Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Make a friend of him: share your lodging and your books.',
        hint: (s, c) => `Costs ${den(PEREG_BENCH.friendCost)}. ${regardHint(s, c, PEREG_BENCH.friendRegard).replace(/^t/, 'T')}. He joins your house's list of people known abroad, and will remember the Roman he studied beside`,
        blocked: (s) => (s.player.money < PEREG_BENCH.friendCost ? `You need ${den(PEREG_BENCH.friendCost)}.` : null),
        effect: (s, c) => {
          knowExterus(s, pidOf(c), String(c.name), 'met', { born: s.year - 19, note: `studied beside you at ${String(c.place)} in ${yr(s.year)}, and shared your lodging and your books` });
          return fx.join(`You share a lodging, a library and a great many late nights with ${String(c.name)}, and when the course ends he swears that a Roman will always have a friend among his people`, fx.money(s, -PEREG_BENCH.friendCost), moveRegard(s, c, PEREG_BENCH.friendRegard));
        } },
      { label: 'Argue the other side of every question with him, before the whole school.',
        hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', PEREG_BENCH.debateDiff))}: you win the room and his respect, Dignitas +${PEREG_BENCH.debateDig} and ${regardHint(s, c, PEREG_BENCH.debateRegard)}; if not, he does, stress +${PEREG_BENCH.debateStress} and ${regardHint(s, c, PEREG_BENCH.debateLose)}. Either way he joins your house's list of people known abroad`,
        effect: (s, c) => {
          const won = fx.roll(s, fx.checkChance(s, 'oratory', PEREG_BENCH.debateDiff));
          knowExterus(s, pidOf(c), String(c.name), 'met', { born: s.year - 19, note: won ? `argued against you at ${String(c.place)} in ${yr(s.year)}, lost, and respected you for it` : `argued against you at ${String(c.place)} in ${yr(s.year)}, and won` });
          if (won) return fx.join(`The school takes sides, and by the end of the season yours is the larger. ${String(c.name)} is the first to say so`, fx.dignitas(s, PEREG_BENCH.debateDig), moveRegard(s, c, PEREG_BENCH.debateRegard));
          return fx.join(`${String(c.name)} argues like a man defending his king's honour, and the school gives him the day. He is gracious about it, which is worse`, fx.stress(s, PEREG_BENCH.debateStress), moveRegard(s, c, PEREG_BENCH.debateLose));
        } },
      { label: 'Keep to your books.',
        hint: () => 'Nothing changes',
        effect: (_s, c) => `You nod to ${String(c.name)} on the benches, and leave it there. He finds other friends.` },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— coming home before the course is done (R483) ——
// A course abroad keeps him in its city for its months (engine/education.ts); he may give it up and sail home. Cicero's
// son, at Athens with Cratippus, wrote to Tiro of the errors of his first year there and the work he meant to do
// (Letters to Friends 16.21): a young man abroad could waste his father's money as well as spend it well.
/** He gives up the course abroad and sails home: the months paid for are spent, and the course begun again starts
 *  from its first month. */
function leaveSchool(s: GameState): string {
  const c = courseAbroad(s);
  if (!c || placeOf(s).kind !== 'school') return 'You are not at your studies abroad.';
  const n = s.player.schooling?.months ?? 0;
  delete s.player.schooling;
  delete s.sflags.studyAt;
  delete s.flags.studyFrom;
  s.player.inRome = true;
  const home = placeOf(s);
  const spent = n ? `The ${den(n * c.fee)} of fees you paid there are spent; begun` : 'Begun';
  return `You give up ${c.name} after ${n} of ${c.months} months and sail home from ${c.abroad} to ${home.kind === 'home' ? home.at : 'Rome'}. ${spent} again, the course starts from its first month.`;
}
ACTIONS.push({
  id: 'leave_school', name: 'Come Home from Your Studies', category: 'self',
  desc: 'Give up your course abroad and sail home. The months you have paid for are spent, and the course, begun again, starts from its first month.',
  visible: (s) => placeOf(s).kind === 'school',
  gain: (s) => {
    const c = courseAbroad(s);
    const n = s.player.schooling?.months ?? 0;
    return c ? `You give up ${c.name} after ${n} of ${c.months} months: ${den(n * c.fee)} of fees spent, and the course begun again starts from month 1. At home again: the Forum, elections and posts are open to you.` : '';
  },
  run: (s) => leaveSchool(s),
});
