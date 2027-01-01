// Death you see coming. A Roman watched his health as he watched the sky: Cicero's letters to Tiro are half about fevers,
// Atticus starved himself when the pain would not end (Nepos, Atticus 21–22), Augustus took the cold-water cure of
// Antonius Musa (Suetonius, Augustus 81), and Pliny's friends went to the springs of Campania. The great houses had
// Greek physicians among their slaves and freedmen; wives and friends spoke when the physician would not.
// So no man dies of his illness, his worries or his wine before someone has told him, in a scene, with the numbers:
// each threshold of health and stress once, and again only if it worsens (after he recovers, a new decline warns afresh).
// When death comes it is told: at the bed, with last words and the will, if it came slowly; in a few lines, how and
// where, if it came at once. Then the funeral (events.ts `succession`) opens the heir's life with the house's standing
// in plain numbers.
import { suddenCause } from './mortesState';
import { ritesBanned, ritesShut } from './riteLaw';
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, pick, rand } from './rng';
import * as fx from './effects';
import { age, fmtMoney, houseHasMasks, inRomeWords, player, shortName, yearLabel, diesHow } from './util';
import { isCaptive } from './captiveState';
import { currentHeir, mortality, playerDies } from './family';
import { household, SERVANT_NAMES } from './householdState';
import { bonds } from './bonds';
import { isChristian } from './religionState';
import { factionName } from './factionNames';
import { drinks, healthTier, HEALTH_WELL, illDeath, STRESS_CALM, stressTier, warned } from './valetudoState';
import { placeOf } from './place';
import './supremi';

type Ctx = Record<string, string | number>;

export const CURE = 3_000;
export const OFFERING = 200;
export const VOW = 0.5;
export const MANUMIT = 400;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const n = (x: unknown) => Number(x ?? 0);

/** The chance the head of the house dies this month of natural causes, as he is (turn.ts rolled it inline before R528). */
export function monthlyDeathChance(s: GameState): number {
  const cur = player(s);
  // a healthy young man with no one to carry on the house is spared most sudden deaths: an early game over by bad luck alone teaches nothing
  // and a young man in good health does not die of nothing at all: his deaths come from wounds, fevers and plague, whose odds are shown (Round 43)
  const spared = age(s, cur) < 40 && cur.health >= 60 ? 0 : age(s, cur) < 40 && cur.health >= 40 && !currentHeir(s) ? 0.3 : 1;
  return (mortality(s, cur) / 12) * spared + (cur.health < 15 ? 0.03 : 0);
}

/** The month's roll of the dice for a natural death (called from turn.ts). A death the illness, the stress or the wine is
 * behind does not come before a warning has been seen: the dice that would have killed him bring the warning instead. */
export function naturalDeath(s: GameState): void {
  const cur = player(s);
  if (!cur.alive) return;
  if (rand(s) >= monthlyDeathChance(s)) return;
  if (illDeath(s) && !warned(s)) { forceWarning(s); return; }
  playerDies(s, cur.health < 30 ? 'after a long illness' : cur.health < 60 ? 'of a fever that would not break' : age(s, cur) >= 60 && (age(s, cur) >= 75 || (s.year + s.month) % 2 === 0) ? 'of old age, in his bed' : suddenCause(s)); // which, his life says, and the house's memory (R710)
}

type Kind = 'health' | 'stress' | 'drink';
type Who = 'medicus' | 'wife' | 'freedman' | 'neighbour' | 'friend' | 'surgeon' | 'mother' | 'road';
/** Away from his house, on service, at his studies or in exile: his wife and friends are not at the bedside, nor the Forum outside. */
const afar = (s: GameState): boolean => !placeOf(s).home;

function speaker(s: GameState, kind: Kind): { who: Who; name: string } {
  const pc = player(s);
  if (s.player.soldier) return { who: 'surgeon', name: 'the surgeon of the cohort' };
  if (afar(s)) return { who: 'road', name: household(s).find((x) => x.freed)?.name ?? pick(s, SERVANT_NAMES) };
  const mum = pc.motherId ? s.people[pc.motherId] : undefined;
  if (age(s, pc) < 16 && mum?.alive) return { who: 'mother', name: shortName(mum) };
  const opts: { who: Who; name: string; w: number }[] = [];
  const doc = household(s).filter((x) => x.role === 'medicus').sort((a, b) => b.skill - a.skill)[0];
  if (doc) opts.push({ who: 'medicus', name: doc.name, w: kind === 'health' ? 4 : 2 });
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (wife?.alive) opts.push({ who: 'wife', name: shortName(wife), w: kind === 'health' ? 2 : 4 });
  const friend = bonds(s).find((b) => b.kind === 'amicitia' && b.broken === undefined && s.people[b.pid]?.alive);
  if (friend) opts.push({ who: 'friend', name: shortName(s.people[friend.pid]), w: 2 });
  const freed = household(s).find((x) => x.freed);
  // the draw is the same; the man is only named if he is on the household's list (R545e)
  const drawn = freed?.name ?? pick(s, SERVANT_NAMES);
  opts.push(freed ? { who: 'freedman', name: drawn, w: 1 } : { who: 'neighbour', name: 'An old man of your street', w: 1 });
  const tot = opts.reduce((a, o) => a + o.w, 0);
  let r = rand(s) * tot;
  for (const o of opts) { r -= o.w; if (r < 0) return o; }
  return opts[opts.length - 1];
}

const OPEN: Record<Who, Opening[]> = {
  medicus: [
    { text: (_s, c) => `${c.name} the physician takes your wrist, counts against the water-clock, and does not let go when he has finished.` },
    { text: (_s, c) => `${c.name}, your physician, asks to see you alone, and closes the door of the study behind him himself.` },
    { text: (_s, c) => `${c.name} the physician has been watching you at table for a month. Tonight he says what he has seen.` },
  ],
  wife: [
    { text: (_s, c) => `${c.name} waits until the household is asleep, and then sits on the edge of your bed instead of lying down.` },
    { text: (_s, c) => `${c.name} sends the slaves out of the room before you have finished your bread. "Now listen to me," she says.` },
    { text: (_s, c) => `${c.name} has been to the temple of Juno this morning. She will not say what for until you ask her.` },
  ],
  freedman: [
    { text: (_s, c) => `${c.name}, who has served your house since before you wore the toga, stands in the doorway turning his cap in his hands.` },
    { text: (_s, c) => `${c.name} the freedman brings the accounts as usual, and then does not leave. "Master," he says, "forgive an old man."` },
    { text: (_s, c) => `${c.name}, your freedman, has had the litter-bearers told to carry you home by the quiet streets. He tells you why.` },
  ],
  neighbour: [
    { text: () => 'An old man of your street, who has buried two of his sons and looks at people closely, stops you at the fountain.' },
    { text: () => 'The barber stops in the middle, with the razor in the air, and says that he does not like the colour of you. The old men on the bench all lean forward to see.' },
    { text: () => 'You sit down on somebody\'s steps, only for a moment. The woman whose steps they are brings you water, and tells you what she thinks.' },
  ],
  friend: [
    { text: (_s, c) => `${c.name} comes to dinner, eats nothing, and at the third cup puts his hand flat on the table between you.` },
    { text: (_s, c) => `${c.name} walks you home from the Forum, the long way round, and says at your door what he could not say in the street.` },
    { text: (_s, c) => `${c.name} writes, though he lives three streets away: some things a friend finds easier to put on wax.` },
  ],
  road: [
    { text: (_s, c) => `${c.name}, who has looked after you since you left home, sets down the lamp and does not go away.` },
    { text: () => 'The physician they have found for you here has buried a good many Romans, and does not soften what he says.' },
    { text: (_s, c) => `${c.name} has written a letter to your house in Rome and has not sent it. He wants you to hear it first.` },
  ],
  surgeon: [
    { text: () => 'The surgeon of the cohort, a Greek with a bag of bronze hooks, pulls you out of the line at morning muster.' },
    { text: () => 'The capsarius who binds the cohort\'s wounds sits down beside you at the fire, uninvited, and looks at your hands.' },
    { text: () => 'Your tentmates have gone to the surgeon behind your back. He comes to the tent himself, after the evening watch.' },
  ],
  mother: [
    { text: (_s, c) => `Your mother ${c.name} sits by your bed and will not be sent away, the way she did when you were small.` },
    { text: (_s, c) => `Your mother ${c.name} has sent for the physician and the priest together, and now she comes to tell you so.` },
    { text: (_s, c) => `Your mother ${c.name} takes your face in her hands at the door and looks at it a long time.` },
  ],
};

const TITLE: Record<Kind, string[]> = {
  health: ['Your Health Is Failing', 'Gravely Ill', 'At Death\'s Door'],
  stress: ['Sleepless Nights', 'The Breaking Point'],
  drink: ['The Wine Cup'],
};

/** Hannibal is in Campania from the summer of Cannae until Capua falls; the hot springs of Caere are in Livy (22.1). */
const punicSprings = (s: GameState): boolean => s.year >= -215 && s.year <= -210;
const deathPct = (s: GameState): string => { const p = monthlyDeathChance(s); return p > 0 && p < 0.005 ? 'less than 1%' : pct(p); };
function what(s: GameState, c: Ctx): string {
  const kind = c.kind as Kind; const t = n(c.tier);
  const nums = `Your health is ${n(c.h)} of 100, your stress ${n(c.st)} of 100.`;
  const risk = monthlyDeathChance(s) > 0 ? `As you are, the chance you die in any month is ${deathPct(s)}.` : 'It will not kill you yet.';
  if (kind === 'drink') return `"The wine," comes the answer, when you ask what is wrong. You drink it neat now, before noon, and your hands shake until you have. ${nums} The Drunkard costs you 2 health every year, and ${afar(s) ? 'the men about you' : 'men in the Forum'} have begun to count your cups.`;
  if (kind === 'stress') return t >= 2
    ? `You have not slept a night through in a month. You weep at nothing, you shout at the slaves, and yesterday${afar(s) ? '' : ' in the Forum'} you forgot the name of a man you have known twenty years. ${nums} Above 85 your stress eats 2 health every month, and above 90 you have only 2 actions a month. ${risk}`
    : `You lie awake counting debts, cases and votes, and rise grey. ${nums} Above 85 your stress eats 2 health every month; above 90 it costs you 2 action points every month. ${risk}`;
  return t >= 3
    ? `It is a fever that comes back every third day, and each time it leaves less of you. You cannot climb the stairs of the house without stopping. ${nums} ${risk} Without rest and care this is how men die.`
    : t >= 2
      ? `The cough has gone into your chest, and the physicians speak of the lungs. You have lost weight; your rings slide on your fingers. ${nums} ${risk}`
      : `You have been ill more than you have admitted: the headaches, the stomach, the tiredness that sleep does not mend. ${nums} ${risk}`;
}

function seen(s: GameState): void {
  s.flags.valetudoSeen = 1;
  if (s.flags.valetudoAt === undefined) s.flags.valetudoAt = s.year;
}
const away = (s: GameState): string | null => (s.player.soldier ? 'A soldier cannot leave the standards.' : s.player.command ? 'You cannot leave your province.'
  : isCaptive(s) ? 'You are a prisoner.' : player(s).exiled ? 'You are not free to leave the place of your exile.' : s.player.staffPost && afar(s) ? 'You cannot leave the governor you serve.' : null);
const villa = (s: GameState) => s.player.properties.some((p) => p.type === 'villa');
const restNums = (s: GameState) => (villa(s) ? { st: -40, h: 10 } : { st: -25, h: 6 });
const loseMonth = (s: GameState) => { s.flags.lostActions = Math.max(s.flags.lostActions ?? 0, 3); return 'you lose next month\'s actions'; };

const rest = (): EventDef['options'][number] => ({
  label: 'Rest in the country, away from Rome.',
  hint: (s) => `Stress ${restNums(s).st < 0 ? '−' : '+'}${Math.abs(restNums(s).st)}, health +${restNums(s).h}${villa(s) ? ' (your villa)' : ''}; you lose next month's actions`,
  blocked: away,
  effect: (s) => { seen(s); const r = restNums(s); return fx.join(villa(s) ? 'You go down to the villa and do nothing at all: the sea, the vines, a little reading, early nights.' : ['A friend lends you his farm in the hills. Goats, bread, well water and sleep.', 'You have a room above an inn at Tibur, and the sound of the falls all night. By the third day you hear nothing else, and then not even that.', 'A client\'s mother takes you in, near Praeneste. She feeds you, puts out the lamp when it is dark, and asks you nothing.'][Math.abs(s.year * 12 + s.month) % 3], fx.stress(s, r.st), fx.health(s, r.h), loseMonth(s)); },
});
const ignore = (): EventDef['options'][number] => ({
  label: 'Ignore it: there is work to do.',
  hint: (s) => `Nothing changes: health ${Math.round(player(s).health)}, stress ${Math.round(s.player.stress)}; the chance you die this month, as you are, ${deathPct(s)}`,
  effect: (s) => { seen(s); return 'You thank them for their care and go back to work. Nothing changes, except that you have been told.'; },
});

const EV: Record<string, EventDef> = {
  valetudo: {
    id: 'valetudo', image: '🐍', arc: { id: 'valetudo', stage: 1, of: 1 },
    title: (_s, c) => TITLE[(c.kind as Kind) ?? 'health']?.[Math.max(0, n(c.tier) - 1)] ?? 'A Warning',
    text: (s, c) => `${openingText(OPEN[(c.who as Who) ?? 'freedman'] ?? OPEN.freedman, s, c)}\n\n${what(s, c)}`,
    options: [
      rest(),
      { label: 'Take the waters at the springs of Campania.', labelFn: (s) => (punicSprings(s) ? 'Take the waters at the springs of Caere.' : 'Take the waters at the springs of Campania.'), hint: () => `−${fmtMoney(CURE)} denarii; health +15, stress −20; you lose next month's actions`,
        hidden: (_s, c) => c.kind === 'drink',
        blocked: (s, c) => (c.kind === 'drink' ? 'Not for this.' : null) ?? away(s) ?? (player(s).exiled ? 'An exile cannot go to Campania.' : afar(s) ? 'Campania is too far from here.' : s.player.money < CURE ? `You need ${fmtMoney(CURE)} denarii.` : null),
        effect: (s) => { seen(s); return fx.join(punicSprings(s) ? 'You take a house at Caere, on the safe side of the Tiber, and sit in the hot water until your skin wrinkles.' : s.year < -100 ? 'You take a house by the hot springs at Cumae and sit in the sulphur water until your skin wrinkles.' : 'You take a house at Baiae, sweat in the sulphur caves above the bay and are rubbed down twice a day.', fx.money(s, -CURE), fx.health(s, 15), fx.stress(s, -20), loseMonth(s)); } },
      { label: 'Go to the camp hospital.', hint: () => 'Health +8, stress −10; you lose next month\'s actions',
        hidden: (s) => !s.player.soldier, blocked: (s) => (s.player.soldier ? null : 'Only in camp.'),
        effect: (s) => { seen(s); return fx.join('A week on a cot in the valetudinarium, with barley water and a medic who hums.', fx.health(s, 8), fx.stress(s, -10), loseMonth(s)); } },
      { label: 'Make a vow to the god of healing.', hint: () => `−${OFFERING} denarii for the offering; ${pct(VOW)}: health +8, stress −10; otherwise stress −5`,
        hidden: (_s, c) => c.kind === 'drink',
        blocked: (s, c) => (c.kind === 'drink' ? 'Not for this.' : !isChristian(s) && ritesBanned(s) ? ritesShut(s) : s.player.money < OFFERING ? `You need ${OFFERING} denarii.` : null),
        effect: (s) => {
          seen(s);
          const where = isChristian(s) ? 'You keep a vigil at the shrine of the martyrs and give to the poor at the door' : afar(s) ? 'You vow a silver cup to Aesculapius, before the little image your freedman carries in the baggage' : s.year >= -291 ? 'You sleep a night in the portico of Aesculapius on the Tiber Island, among the sick, and vow him a silver cup' : 'You vow a silver cup to Apollo the Healer';
          return chance(s, VOW) ? fx.join(`${where}. In the morning the fever is lighter.`, fx.money(s, -OFFERING), fx.health(s, 8), fx.stress(s, -10)) : fx.join(`${where}. You dream of nothing at all.`, fx.money(s, -OFFERING), fx.stress(s, -5));
        } },
      { label: 'Water your wine, and keep to it.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 9))}: you lose the Drunkard trait, health +5; otherwise stress +5`,
        hidden: (_s, c) => c.kind !== 'drink', blocked: (_s, c) => (c.kind === 'drink' ? null : 'Not for this.'),
        effect: (s) => { seen(s); return fx.roll(s, fx.checkChance(s, 'learning', 9)) ? fx.join('Three parts water to one, as your grandfather drank it. The first month is the worst.', fx.removeTrait(s, 'drunkard'), fx.health(s, 5)) : fx.join('You keep to it for nine days.', fx.stress(s, 5)); } },
      { label: 'Pour another cup.', hint: () => 'Stress −8, health −3', hidden: (_s, c) => c.kind !== 'drink', blocked: (_s, c) => (c.kind === 'drink' ? null : 'Not for this.'),
        effect: (s) => { seen(s); return fx.join('You pour it yourself, so no slave sees your hand.', fx.stress(s, -8), fx.health(s, -3)); } },
      ignore(),
    ],
  },
};

/** Queue a warning: who speaks is chosen now (dice), and the numbers are read now. */
function queue(s: GameState, kind: Kind, tier: number): void {
  const { who, name } = speaker(s, kind);
  const c: Ctx = { kind, tier, who, name, h: Math.round(player(s).health), st: Math.round(s.player.stress) };
  c.o = rollOpening(s, `valetudo_${who}`, OPEN[who], c);
  if (kind === 'health') s.flags.valetudoH = Math.max(s.flags.valetudoH ?? 0, tier);
  else if (kind === 'stress') s.flags.valetudoS = Math.max(s.flags.valetudoS ?? 0, tier);
  else s.flags.valetudoDrink = 1;
  s.pending.push({ eventId: 'valetudo', ctx: c });
}
const waiting = (s: GameState) => s.pending.some((p) => p.eventId === 'valetudo');

/** The month's look at the head of the house: a threshold newly crossed brings a warning (it does not wait for a quiet month). */
export function valetudoMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc.alive) return;
  if (pc.health >= HEALTH_WELL) delete s.flags.valetudoH;
  if (s.player.stress <= STRESS_CALM) delete s.flags.valetudoS;
  if (waiting(s)) return;
  const ht = healthTier(pc.health);
  const st = stressTier(s.player.stress);
  if (ht > (s.flags.valetudoH ?? 0)) queue(s, 'health', ht);
  else if (st > (s.flags.valetudoS ?? 0)) queue(s, 'stress', st);
  else if (drinks(s) && !s.flags.valetudoDrink) queue(s, 'drink', 1);
}

/** The dice that would have killed an unwarned man bring the warning instead. */
function forceWarning(s: GameState): void {
  if (waiting(s)) return;
  const pc = player(s);
  if (pc.health < 60) queue(s, 'health', Math.max(1, healthTier(pc.health)));
  else if (s.player.stress >= 80) queue(s, 'stress', Math.max(1, stressTier(s.player.stress)));
  else queue(s, 'drink', 1);
}

// —— The end ——

/** The scene's facts are read as the house tells them of him ("in his bed", "his wife Titinia": the short scene and the
 *  funeral use the same words); at his own bedside they are said to him. */
const toYou = (x: unknown): string => String(x ?? '').replace(/\bhis own\b/g, 'your own').replace(/\bhis\b/g, 'your');
const LECTUS_OPEN: Opening[] = [
  { text: (_s, c) => `The end comes ${toYou(c.where)}, ${toYou(c.cause)}. You are ${c.age}.` },
  { text: (_s, c) => `The physicians have stopped arguing. You are ${c.age}, ${toYou(c.where)}, and you are dying, ${toYou(c.cause)}.` },
  { ok: (s, c) => houseHasMasks(s) && inRomeWords(c.where), text: (_s, c) => `They have moved your bed into the atrium, as the old custom is, so that you die among the masks of the house. You are ${c.age}, and you are dying ${toYou(c.cause)}.` },
  { text: (_s, c) => `Somebody has moved the lamp, so that it does not shine in your eyes, and somebody else has moved it back, so as to see you. You are ${c.age}. You are dying ${toYou(c.where)}, ${toYou(c.cause)}, and what you would really like is a pear.` },
  { text: (_s, c) => `You have asked what day it is, and they have told you, and you have forgotten it again. You are ${c.age}; that you know. You are dying ${toYou(c.where)}, ${toYou(c.cause)}, and everybody is being extremely polite.` },
  { text: (_s, c) => `It has gone on for so long that the others have had to eat, and one can smell it from here. Fish. You are ${c.age}, and you are dying ${toYou(c.where)}, ${toYou(c.cause)}, and for a moment you are quite hungry.` },
  { text: (_s, c) => `There is a fly in the room. You and the fly are the only ones who are not afraid of making a noise. You are ${c.age}, and you are dying ${toYou(c.where)}, ${toYou(c.cause)}; it is all quite clear to you, and nobody else will say it.` },
];

const SUBITA_OPEN: Opening[] = [
  { text: (_s, c) => `${c.deceased} ${c.where ? `dies ${c.where}, ${c.cause}` : diesHow(String(c.cause))}, aged ${c.age}.` },
  { text: (_s, c) => `It is over before anyone can run for a physician. ${c.deceased}, aged ${c.age}, ${c.where ? `dies ${c.where}, ${c.cause}` : diesHow(String(c.cause))}.` },
  { text: (_s, c) => `It takes no longer than it takes to say. ${c.deceased} ${c.where ? `dies ${c.where}, ${c.cause}` : diesHow(String(c.cause))}. He was ${c.age}.` },
  { text: (_s, c) => `There were people who had seen him the same morning, and they say so to everybody, as if it were a proof. ${c.deceased}, aged ${c.age}, ${c.where ? `dies ${c.where}, ${c.cause}` : diesHow(String(c.cause))}.` },
];

/** What he never said, and how the house has it; the same place in the list as the opening. */
const UNSAID: ((c: Ctx) => string)[] = [
  (c) => `There are no last words and no will spoken at a bedside: what he meant to say to his ${c.heirRel} ${c.heirName} he will not say now.`,
  (c) => `There are no last words and no will spoken at a bedside: what he meant to say to his ${c.heirRel} ${c.heirName} he will not say now.`,
  (c) => `He had told his ${c.heirRel} ${c.heirName} that there was something that they must talk about, and that there was no hurry.`,
  (c) => `His ${c.heirRel} ${c.heirName} is told of it in the middle of a sentence, and years later can still say what the sentence was.`,
];
const LAMENT: [home: string, away: string][] = [
  ['The lamps are lit, and somebody shuts his eyes and calls him by his name, as is done, and he does not answer. Then the women begin the lament.', 'The news comes to the house at dusk. The women begin the lament before the messenger has finished.'],
  ['The lamps are lit, and somebody shuts his eyes and calls him by his name, as is done, and he does not answer. Then the women begin the lament.', 'The news comes to the house at dusk. The women begin the lament before the messenger has finished.'],
  ['They have put out the fire on the hearth, as one must, and the cook stands in front of it with his arms hanging. Nobody has told him about dinner.', 'A rider stops in the street, and does not get down. The porter sees his face, and opens both of the doors.'],
  ['His cup is still on the table with something in it. For the rest of that day people walk round the table.', 'It comes in a letter, in a hand that nobody in the house knows, and it is carried about from one to another by the edges, still shut.'],
];

/** The will, the witnesses, and the breath that is left. */
const WILL: ((s: GameState, c: Ctx) => string)[] = [
  (s, c) => `Your will lies sealed ${s.year > 391 ? 'in the city archive' : 'in the temple of Vesta'}, and the seven witnesses ${inRomeWords(c.where) ? 'are in the house' : 'are at hand'}. There is breath left for one thing more.`,
  (_s, c) => `The seven witnesses have been given wine, and one of them has asked in a whisper how long it is likely to be. The will is sealed, and has been for years. ${c.heirName} is holding your foot, through the blanket, and does not seem to know it. You can say one thing more.`,
  () => 'The seven witnesses stand along the wall in the order of their age. The tallest has hit his head on the lamp. You have made the will, and put it away, and there is nothing in it that will surprise anybody. But there is one thing still that you could say, if you were quick.',
  (_s, c) => `They have read you the will, since the law likes it, and you have nodded where you ought to nod. Seven men have put their rings to it. ${c.heirName} has bent down, close to your mouth, and is waiting; so you had better say something.`,
];

/** He died under his own roof: nobody has to bring the news, or him, home. */
const atHome = (c: Ctx): boolean => /in his house/.test(String(c.where));
const boyHeir = (s: GameState, c: Ctx): boolean => { const h = s.people[String(c.heirId)]; return !!h && age(s, h) < 14; };
const legacy = (c: Ctx) => n(c.bequest);
const EV_END: Record<string, EventDef> = {
  mors_lectus: {
    id: 'mors_lectus', image: '🕯', arc: { id: 'mors', stage: 1, of: 2 }, title: (_s, c) => `The Deathbed of ${c.short}`,
    text: (s, c) => {
      const warn = c.warnedAt !== '' && c.warnedAt !== undefined ? ` You were warned in ${yearLabel(n(c.warnedAt))}, and you know it.` : '';
      return `${openingText(LECTUS_OPEN, s, c)}${warn}\n\nAt the bed: ${toYou(c.at)}. ${c.slaveName ? `${c.slaveName}, who has nursed you, wets your lips with a sponge.` : 'The slaves who have nursed you stand by the wall.'}\n\n${WILL[n(c.wv) % WILL.length](s, c)}${c.unsaid === 'refused' ? ` ${c.heirName} asked you once when the house would be his, and you told him: when you were carried out of it. He has not said a word about that tonight.` : c.unsaid === 'broke' ? ` You gave ${c.heirName} a date once for the house, and let it go by. You have both been thinking of it all evening.` : ''}`;
    },
    options: [
      { label: 'Name your heir before the witnesses, and commend him to them.', hint: () => 'Your heir begins with dignitas +3 and clients +5: the men at the bed will stand by him',
        effect: (s, c) => fx.join(`"${c.heirName} is my heir. Be to him what you were to me." The witnesses swear it with their hands on yours`, fx.dignitas(s, 3), fx.clients(s, 5)) },
      { label: 'Leave a legacy to the people of Rome.', hint: (_s, c) => `−${fmtMoney(legacy(c) || 500)} denarii from the estate (a twentieth); popularity +6 for your heir`,
        blocked: (s, c) => (String(c.willed ?? '').includes('people') ? 'They are in your will already.' : !legacy(c) || s.player.money < legacy(c) ? 'The estate cannot spare it.' : null),
        effect: (s, c) => fx.join('A codicil: a sum to every citizen of your tribe, and the garden by the river opened to the people. The Forum will hear it read', fx.money(s, -legacy(c)), fx.popularity(s, 6)) },
      { label: 'Free your faithful slaves in your will.', hint: (_s, c) => `${c.slaveName ? `${c.slaveName} goes free and stays as the house's freedman (loyalty 100)` : 'The slaves who nursed you go free'}; clients +3; the twentieth on freedom, −${MANUMIT} denarii`,
        blocked: (_s, c) => (String(c.willed ?? '').includes('freedom') ? 'Your will frees them already.' : null),
        effect: (s, c) => {
          const sv = household(s).find((x) => x.id === c.slaveId);
          if (sv) { sv.freed = true; sv.loyalty = 100; }
          return fx.join(`"${c.slaveName || 'They'} took care of me. Let ${c.slaveName ? 'him' : 'them'} go free." ${c.slaveName ? `${c.slaveName} will wear the cap of freedom at your funeral, and take your name` : 'They will wear the cap of freedom at your funeral, and take your name'}`, fx.money(s, -MANUMIT), fx.clients(s, 3));
        } },
      { label: '"Be worthy of the house." Say only that.', hint: () => 'Your heir\'s stress −10; your last words go into the house\'s history',
        effect: (s, c) => { s.player.houseHistory.push(`${yearLabel(s.year)}: the last words of ${c.short} to his ${c.heirRel}: "Be worthy of the house."`); return fx.join(`You hold ${c.heirName}'s hand. "Be worthy of the house." Then you sleep, and do not wake`, fx.stress(s, -10)); } },
      { label: 'Take the ring from your finger, and put it on his.', hint: () => 'Influence +6 for your heir: your seal is his before the witnesses, and no letter of the house stops for a day',
        effect: (s, c) => fx.join(`It is loose on you now, and comes off without soap. You put it on ${c.heirName}'s hand and close the fingers over it, and he keeps them closed`, fx.influence(s, 6)) },
      { label: 'Send the others out, and say to him what you never said.', hint: () => 'Your heir\'s stress −18; no one else will ever know what was said',
        hidden: (_s, c) => !c.unsaid, blocked: (_s, c) => (c.unsaid ? null : 'There is nothing unsaid between you.'),
        effect: (s, c) => fx.join(c.unsaid === 'broke' ? `"I said a day, and I let it pass. I was afraid of the morning after it." ${c.heirName} says that he knew, and stays until it is over` : `"I should have given it to you while I could watch you have it." ${c.heirName} says that it does not matter, and it nearly does not`, fx.stress(s, -18)) },
    ],
  },
  mors_subita: {
    id: 'mors_subita', image: '⚱', arc: { id: 'mors', stage: 1, of: 2 }, title: (_s, c) => `How ${c.short} Died`,
    text: (s, c) => `${openingText(SUBITA_OPEN, s, c)} ${(UNSAID[n(c.o)] ?? UNSAID[0])(c)}\n\n${(LAMENT[n(c.o)] ?? LAMENT[0])[atHome(c) ? 0 : 1]}`,
    options: [
      { label: 'Carry him to the tomb of his fathers.', effect: (s, c) => (atHome(c) ? `${c.heirName} walks behind ${c.short} to the tomb${boyHeir(s, c) ? ', with an old slave of the house holding his hand' : ''}.` : boyHeir(s, c) ? `The men of the house go to bring ${c.short} home, and ${c.heirName} waits for them at the door.` : `${c.heirName} goes to bring ${c.short} home.`) },
    ],
  },
};

Object.assign(EVENTS, EV, EV_END);

// the last days of an old man (engine/supremi.ts) are a warning seen
for (const o of EVENTS.last_days?.options ?? []) { const f = o.effect; o.effect = (s, c) => { seen(s); return f(s, c); }; }

// the funeral is the second half of the scene of a death, and the first of the heir's life: what passes to him, in numbers
const succ = EVENTS.succession;
if (succ) {
  succ.arc = { id: 'mors', stage: 2, of: 2 };
  const base = succ.text;
  succ.text = (s, c) => (c.cliB === undefined ? base(s, c) : `${base(s, c)}\n\n${carried(s, c)}`);
}

/** What the heir has in his hands now: the last words at the bed may have given some of it away since the figures of the death were taken. */
function carried(s: GameState, c: Ctx): string {
  const arrow = (a: unknown, b: unknown) => fx.minus(n(a) === n(b) ? `${n(b)}` : `${n(a)} → ${n(b)}`);
  const st = (['optimates', 'moderates', 'populares'] as const).map((f) => `${factionName(s, f)} ${arrow(c[`${f}B`], c[`${f}A`])}`).join(', ');
  return `What passes to you: ${fmtMoney(s.player.money)} denarii; clients ${arrow(c.cliB, s.player.clients)} (some of his men will not follow a new patron); influence ${arrow(c.infB, Math.round(s.player.influence))}; popularity ${arrow(c.popB, Math.round(s.player.popularity))}; standing with the ${st} (halved: they knew him, not you). The house's prestige is ${n(c.prestige)}. His dignitas was ${n(c.digDead)}; yours is ${n(c.digHeir)}.`;
}

