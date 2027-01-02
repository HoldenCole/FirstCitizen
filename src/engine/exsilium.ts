// Writing from exile, and the life of the place a man is sent to (R449). An exile's voice was his letters: Cicero
// wrote from Thessalonica begging Atticus and his brother to work for his recall, and was recalled by a law the consul
// Lentulus carried in 57 BC (Cicero, Letters to Atticus 3; On His Return, to the Senate 8–9); under the emperors Ovid
// asked Paullus Fabius Maximus to speak for him to Augustus (Ovid, Letters from Pontus 1.2), and wrote a whole book to
// Augustus himself, who had condemned him (Ovid, Tristia 2), and was never let home. A man might also write to his
// condemner to defy him: Rutilius Rufus bore his exile gladly and refused Sulla his return (Seneca, Letters 24.4).
// (His letters to kings abroad are engine/amiciExteri.ts, which lets an exile write to any people not at war with Rome.)
// The place had a life of its own. Young Romans came to a famous exile in a free city: Cicero heard Rutilius at Smyrna
// as a young man (Cicero, On the Republic 1.13), and Rutilius wrote the story of his own life there (Tacitus, Agricola
// 1). On an island of relegation there was little but rock and the sea: Gyarus had no water (Tacitus, Annals 4.30), and
// an exile might keep no more than one merchant ship and two boats, twenty slaves or freedmen, and half a million
// sesterces (Dio 56.27.2–3, AD 12).
// Where he is, who condemned him and how long it runs are engine/exsiliumState.ts; the sentence engine/courts.ts
// exilePlayer; a refuge at a court abroad engine/abroad.ts, at a guest-friend's house engine/hospitium.ts.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp } from './rng';
import { addOpinion, addYears, log, player, rankOf, shortName, stat, yearLabel, yearsBetween } from './util';
import * as fx from './effects';
import { imperialNames } from './factionNames';
import { inRomeNow } from './presence';
import { exileStart, refugeTaken } from './abroadState';
import { hostInItaly } from './hospitium';
import { POSTS } from './imperial';
import { BOARD_BY_ID } from './boards';
import { SOLDIER_RANKS } from './soldier';
import { SERVICE_NAMES, confined, exileSeat, exileTerm, exileTown, quitService, serving, setExileTerm, settleExile } from './exsiliumState';

// the names a sentence uses for the service it ends (exsiliumState.ts cannot import these modules)
SERVICE_NAMES.post = (id) => POSTS.find((p) => p.id === id)?.name;
SERVICE_NAMES.board = (id) => BOARD_BY_ID[id]?.name;
SERVICE_NAMES.rank = (n) => SOLDIER_RANKS[n]?.title;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const now = (s: GameState) => s.stats.monthsPlayed;
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
/** A man's opinion of you moves; the line states the change that really happened ('' when none). */
function moved(p: Person, d: number, why: string, name: string): string {
  const o0 = p.opinion;
  addOpinion(p, d, why);
  const got = Math.round(p.opinion - o0);
  return got ? `${name}'s opinion of you ${sg(got)}` : '';
}

/** A man condemned and in exile (not one who only withdrew from Rome). */
export const condemned = (s: GameState): boolean => !!player(s)?.exiled && !s.flags.withdrawn;
/** Under the emperors, a living Caesar who is not you. */
const caesar = (s: GameState): Person | undefined => {
  if (!imperialNames(s) || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
};

// —— the letters ——
/** A letter to Rome for your recall: a messenger, and a gift for your friend's trouble. */
export const RECALL_COST = 300;
/** A letter to the man who condemned you: a messenger. */
export const FOE_COST = 100;
/** Months between two letters of either kind. */
export const LETTER_EVERY = 12;
/** The year off a successful letter gives: the exile must have more than a year to run. */
const shortenable = (s: GameState): boolean => { const t = exileTerm(s); return t !== undefined && yearsBetween(s.year, t) > 1; };
/** A year off the exile in hand; the new term. */
export function yearOff(s: GameState): number {
  const t = addYears(exileTerm(s)!, -1);
  setExileTerm(s, t);
  return t;
}
/** The months before another letter of this kind may go (flag: the month the last went), or 0. */
const waitFor = (s: GameState, flag: string): number => { const at = s.flags[flag]; return at === undefined ? 0 : Math.max(0, LETTER_EVERY - (now(s) - at)); };

/** Senators in Rome who would carry an exile's case: who think well of him (opinion 10 or more), and are not exiles
 *  themselves; the warmest first, at most six. */
export function recallFriends(s: GameState): Person[] {
  return Object.values(s.people)
    .filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && p.id !== s.playerId && p.id !== s.princepsId && p.opinion >= 10 && inRomeNow(s, p))
    .sort((a, b) => b.opinion - a.opinion || rankOf(s, b) - rankOf(s, a) || (a.id < b.id ? -1 : 1))
    .slice(0, 6);
}
/** Odds that a friend carries your recall: his regard for you and his rank, and your name with the people; under the
 *  emperors Caesar's opinion of you as well. 5% to 60%. */
export function recallOdds(s: GameState, p: Person): number {
  const c = caesar(s);
  const base = 0.1 + Math.max(0, p.opinion) / 250 + rankOf(s, p) * 0.03 + s.player.popularity / 400 + (c ? c.opinion / 300 : 0);
  return clamp(base, 0.05, 0.6);
}
/** Why no letter for your recall can go now, or null. */
function recallBlocked(s: GameState): string | null {
  const t = exileTerm(s);
  if (t === undefined) return s.flags.refugeStay ? 'You have told Rome you will not come home.' : 'Your exile has no term to shorten.';
  if (!shortenable(s)) return 'Your exile already ends with the new year.';
  const w = waitFor(s, 'exsRome');
  if (w) return `Your last letter to Rome is still being answered: you may write again in ${w} month${w === 1 ? '' : 's'}.`;
  if (!recallFriends(s).length) return 'No senator in Rome thinks well enough of you (opinion 10 or more) to carry your case.';
  return null;
}
const friendArg = (s: GameState, arg?: string): Person | undefined => (arg ? s.people[arg] : undefined) ?? recallFriends(s)[0];

/** The man who condemned you, while he lives (his accuser, or Caesar). */
export function condemner(s: GameState): Person | undefined {
  const id = s.sflags.exsBy;
  const p = id ? s.people[id] : undefined;
  return p?.alive && p.id !== s.playerId ? p : undefined;
}
/** Odds that the man who condemned you relents at your letter: his opinion of you, and how well you write. 5% to 60%. */
export function begOdds(s: GameState, p: Person): number {
  return clamp(0.1 + p.opinion / 200 + stat(player(s), 'oratory') * 0.02, 0.05, 0.6);
}
const BEG_OPINION = 15;
const BEG_SHAME = -3;
const DEFY_OPINION = -15;
const DEFY_DIGNITAS = 4;
const DEFY_STRESS = -6;
/** What begging him gives, for the picker and the odds line. */
const begGain = (s: GameState): string => `his opinion +${BEG_OPINION}${shortenable(s) ? ' and a year off your exile' : ''}; if he will not: dignitas −${-BEG_SHAME} and stress +4`;

ACTIONS.push(
  {
    id: 'exs_recall_letter', name: 'Ask a Friend in Rome for Your Recall', category: 'self',
    desc: 'Write to a senator in Rome who thinks well of you, and beg him to work for your recall: to speak for you in the House, to win over a tribune or a consul, or to put your letter into the right hands. A messenger and a gift for his trouble cost money; a friend may do what he can and fail.',
    visible: (s) => condemned(s),
    cost: () => RECALL_COST,
    blocked: recallBlocked,
    odds: (s, arg) => { const p = friendArg(s, arg); return p ? recallOdds(s, p) : 0; },
    gain: (s) => { const t = exileTerm(s); return `Success: a year off your exile${t !== undefined ? ` (to ${yearLabel(addYears(t, -1))})` : ''}, and his opinion of you +5. Failure: stress +5. The letter costs ${den(RECALL_COST)} either way.`; },
    arg: {
      kind: 'person', label: 'Write to whom?',
      options: (s) => recallFriends(s).map((p) => ({ value: p.id, label: shortName(p), detail: `opinion of you ${Math.round(p.opinion)}; ${pct(recallOdds(s, p))} he carries your recall` })),
    },
    run: (s, arg) => {
      const p = friendArg(s, arg);
      s.flags.exsRome = now(s);
      const paid = fx.money(s, -RECALL_COST);
      if (!p) return fx.join('Your letter finds no one in Rome to carry it', paid);
      const c = caesar(s);
      if (chance(s, recallOdds(s, p))) {
        const t = yearOff(s);
        return fx.join(c ? `${shortName(p)} puts your letter into Caesar's hand himself, and speaks for you, and Caesar grants a year of his indulgence` : `${shortName(p)} reads your letter in the House and moves for your recall, and a tribune carries it: a year off your exile`, `it now ends in ${yearLabel(t)}`, paid, moved(p, 5, 'He carried your recall', shortName(p)));
      }
      return fx.join(c ? `${shortName(p)} does what he can, but Caesar will not hear your name yet` : `${shortName(p)} does what he can, but your enemies talk the motion out`, paid, fx.stress(s, 5));
    },
  },
  {
    id: 'exs_foe_letter', name: 'Write to the Man Who Condemned You', category: 'self',
    desc: 'Write to the man who had you condemned. You may beg his pardon, and if he relents he may let you come home the sooner; or you may tell him plainly what you think of his justice, and let Rome read it.',
    visible: (s) => condemned(s) && !!condemner(s),
    cost: () => FOE_COST,
    blocked: (s) => { const w = waitFor(s, 'exsFoe'); return w ? `Your last letter to him went this year: you may write again in ${w} month${w === 1 ? '' : 's'}.` : null; },
    odds: (s, arg) => { const p = condemner(s); return arg === 'defy' ? 1 : p ? begOdds(s, p) : 0; },
    gain: (s) => `Begging: ${begGain(s)}. Defiance (certain): dignitas +${DEFY_DIGNITAS}, stress ${DEFY_STRESS < 0 ? `−${-DEFY_STRESS}` : DEFY_STRESS}, his opinion ${DEFY_OPINION < 0 ? `−${-DEFY_OPINION}` : DEFY_OPINION}. The letter costs ${den(FOE_COST)}.`,
    arg: {
      kind: 'route', label: 'What will you write?',
      options: (s) => {
        const p = condemner(s);
        const n = p ? shortName(p) : 'him';
        return [
          { value: 'beg', label: `Beg ${n}'s pardon`, detail: `${p ? pct(begOdds(s, p)) : '0%'}: ${begGain(s)}` },
          { value: 'defy', label: 'Tell him what you think of his justice', detail: `Certain: dignitas +${DEFY_DIGNITAS}, stress −${-DEFY_STRESS}; his opinion −${-DEFY_OPINION}` },
        ];
      },
    },
    run: (s, arg) => {
      const p = condemner(s);
      s.flags.exsFoe = now(s);
      const paid = fx.money(s, -FOE_COST);
      if (!p) return fx.join('The man you would write to is dead', paid);
      const him = p.id === s.princepsId ? 'Caesar' : shortName(p);
      if (arg === 'defy') {
        return fx.join(`You write that you would rather be condemned by ${him} than acquitted by him, and you let your friends copy the letter. Rome reads it, and some men admire it`, paid, fx.dignitas(s, DEFY_DIGNITAS), fx.stress(s, DEFY_STRESS), moved(p, DEFY_OPINION, 'You wrote to him from exile in contempt', him));
      }
      if (chance(s, begOdds(s, p))) {
        const off = shortenable(s) ? `he no longer opposes your recall: a year off your exile, which now ends in ${yearLabel(yearOff(s))}` : 'he answers kindly, and no longer speaks against you';
        return fx.join(`${him} reads your letter twice`, off, paid, moved(p, BEG_OPINION, 'You begged his pardon from exile', him));
      }
      return fx.join(`${him} reads your letter aloud at dinner, and Rome hears of it`, paid, fx.dignitas(s, BEG_SHAME), fx.stress(s, 4));
    },
  },
);

// —— the place's own life: one scene in each sentence ——
/** Living decently on an island: water and grain at the boatmen's prices. */
export const ISLAND_COST = 1000;
const EV: Record<string, EventDef> = {
  exs_pupils: {
    // young Romans came to a famous exile: Cicero heard Rutilius at Smyrna (On the Republic 1.13); Rutilius wrote the
    // story of his own life in exile (Tacitus, Agricola 1)
    id: 'exs_pupils', image: '📜', title: (s) => `Young Romans at ${exileTown(s) ?? 'Your Door'}`,
    valid: (s) => condemned(s) && !s.sflags.refugeCourt && !confined(s) && !!exileTown(s),
    text: (s) => `Young Romans come through ${exileTown(s) ?? 'the town'}: sons of senators seeing the world, a quaestor's staff on the road to a province, a knight's son who has heard of your case. They come to your door to see a condemned man of Rome, and stay to hear him talk. They will write home about you, and their fathers will read the letters.`,
    options: [
      { label: 'Receive them, and talk of Rome as it was in your day.',
        hint: () => 'Dignitas +3; influence +3 (their fathers hear of it); stress −4',
        effect: (s) => fx.join('They come back every evening for a month, and argue on the way home about what you said', fx.dignitas(s, 3), fx.influence(s, 3), fx.stress(s, -4)) },
      { label: 'Write the story of your own times, and of your case.',
        hint: () => 'Learning +1 (or the chance of it); dignitas +2; stress −3',
        effect: (s) => fx.join('You write in the mornings, before the heat, and read it to them in the evenings. They carry copies home', fx.improve(s, 'learning'), fx.dignitas(s, 2), fx.stress(s, -3)) },
    ],
  },
  exs_island: {
    // an island of relegation: Gyarus had no water (Tacitus, Annals 4.30); an exile might keep one merchant ship, two
    // boats and twenty slaves or freedmen (Dio 56.27.2–3)
    id: 'exs_island', image: '🌊', title: (s) => `The Island of ${exileSeat(s)?.name ?? 'Your Exile'}`,
    valid: (s) => condemned(s) && confined(s),
    text: (s) => { const x = exileSeat(s); return `You know every path on it by now. ${x ? `${x.name}: ${x.what}` : 'The island'}, and you may not leave it. A boat comes from the mainland when the weather allows, with water and grain at the boatmen's prices and letters a month old. The law lets an exile keep one merchant ship and twenty slaves; it does not make the island any larger.`; },
    options: [
      { label: 'Pay what the boatmen ask, and live decently.',
        hint: () => `Costs ${den(ISLAND_COST)}; health +4; stress −6`,
        blocked: (s) => (s.player.money < ISLAND_COST ? `You need ${den(ISLAND_COST)}.` : null),
        effect: (s) => fx.join('Fresh water, wine that has not turned, and a roof that keeps the rain out: you live like a Roman, at a Roman price', fx.money(s, -ISLAND_COST), fx.health(s, 4), fx.stress(s, -6)) },
      { label: 'Live as the islanders live, and read.',
        hint: () => 'Health −4; learning +1 (or the chance of it); stress +2',
        effect: (s) => fx.join('Cistern water, fish, and the books you brought: the islanders think you mad, and you begin to understand the philosophers', fx.health(s, -4), fx.improve(s, 'learning'), fx.stress(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The scene of the place he was sent to, if it has one: an island's, or a town's. */
function placeScene(s: GameState): string | undefined {
  if (s.sflags.refugeCourt) return undefined;
  if (confined(s)) return 'exs_island';
  return exileTown(s) ? 'exs_pupils' : undefined;
}
/** Everything the exile in hand keeps, when it ends. */
function clearExile(s: GameState): void {
  delete s.sflags.exsAt;
  delete s.sflags.exsBy;
  for (const k of ['exsScene', 'exsRome', 'exsFoe']) delete s.flags[k];
}

/** Wire into turn.ts after abroadMonthly: the exile's record kept true (cleared when he is home; no service kept by an
 *  exile, whatever road took him out of Rome; the guest-friend's town he moved to), and once in each sentence, four
 *  months after it began, the scene of the place he was sent to. */
export function exsiliumMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  const ex = exileStart(s, 'exsExile');
  if (!pc.exiled) { clearExile(s); return; }
  if (serving(s)) { const line = quitService(s); if (line) log(s, `In exile, ${lower(line)}`, 'bad'); }
  // a guest-friend's roof outside Italy taken in this exile (hospitium.ts hospitium_refuge): he lives in that town now
  const town = s.sflags.hospesAt;
  if (town && !s.sflags.refugeCourt && !hostInItaly(s) && refugeTaken(s) && s.flags.hospesRefuge !== undefined && s.flags.hospesRefuge === s.flags.hospesExileAt && s.sflags.exsAt !== `town:${town}`) settleExile(s, `town:${town}`);
  if (ex === undefined || !condemned(s) || s.flags.exsScene === ex || s.pending.length || s.year * 12 + s.month - ex < 4) return;
  const id = placeScene(s);
  if (!id) return;
  s.flags.exsScene = ex;
  s.pending.push({ eventId: id, ctx: {} });
}
