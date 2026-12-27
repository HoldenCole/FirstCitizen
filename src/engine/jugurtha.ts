// Jugurtha's gold: a foreign king in a Roman life. Micipsa sent his nephew Jugurtha with the Numidian horse, archers and
// slingers to Scipio Aemilianus before Numantia (134–133 BC); he won the army's love, nobles and new men in the camp told
// him that at Rome anything could be bought, and Scipio warned him to court the friendship of the Roman people as a
// whole, not of private men (Sallust, Jugurtha 7–9). King after Micipsa (118), he murdered his cousin Hiempsal, and his
// envoys' gold won him the better half of Numidia from the Senate's ten commissioners under L. Opimius in 116 (13,
// 15–16); in 112 he took Cirta and killed Adherbal and the Italian traders (26), and his son came to buy the House in 111
// (28). Brought to Rome under a safe conduct by the tribune C. Memmius, he was forbidden to answer before the people by
// the tribune C. Baebius, whom he had bought (32–34); he had his cousin Massiva murdered in Rome by Bomilcar, was ordered
// out of Italy, and said as he left: "a city for sale, and soon to perish, if it finds a buyer" (35). In 109 the tribune
// C. Mamilius Limetanus' law set up a court on the men who had taken his money, and Bestia, Albinus, Opimius, C. Porcius
// Cato and C. Sulpicius Galba were condemned (40; Cicero, Brutus 127–128). Handed by Bocchus to Sulla, he walked in
// Marius' triumph on 1 January 104 and died of hunger in the Tullianum (113; Plutarch, Marius 12). The war itself, its
// battles and its end, is data/histwars.ts. Here a Roman meets the king: a friend at Numantia, a chest at night, a face
// in the crowd before the Rostra, a name before the Mamilian court. Each scene comes at most once a life, on history's
// date, to a man who is there; a man away hears of it in a dated line, as in arcs.ts. turn.ts runs jugurthaMonthly after arcsMonthly.
import type { GameState, LogEntry, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { age, player, rankOf, shortName, stat } from './util';
import { foreignOf, powersNow, rulerNow } from './foreignState';
import { inTheCity, living, reachable } from './arcs';
import { exileNpc, scheduleTrial } from './courts';
import * as fx from './effects';
import { friendly } from './bonds';
import { comesIn } from './comitatus';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const ord = (y: number, m: number) => y * 12 + m;

/** Numidia's regard for you (engine/foreignState.ts) after each choice. */
export const REGARD = { friend: 15, advice: 5, refuse: -5, gold: 20, silent: 5, denounce: -15, expel: -10, faith: 10, disown: -10 } as const;
/** The gold: 6,000 denarii for a senator and 4,000 more for each step of rank up to princeps senatus, half as much again
 *  (to the next 2,000) for his friend of Numantia; half of it now, the rest once you have spoken for him. */
export const GOLD = { base: 6_000, perRank: 4_000, friend: 1.5 } as const;
/** Bribery exposure, as foreign.ts's gifts: the gold with a speech for him, the first chest alone, the commission's clerk. */
export const RISK = { spoke: 15, silent: 8, clerk: 5 } as const;
/** Evidence before the Mamilian court (0–100): his gold; his gold and a speech for him; a friendship and no gold. */
export const EVIDENCE = { gold: 55, spoke: 70, friend: 40 } as const;
/** The commission's clerk; the cloak and loaf let down into the pit. */
export const CLERK = 3_000;
export const BREAD = 200;
/** The oratory check against the commission's question; the dignitas its verdicts give the man who named the gold. */
export const ANSWER_DIFF = 10;
export const PROVED = 3;
/** A month's chance, while you serve before Numantia, that you meet him. */
const NUMANTIA_CHANCE = 0.25;

const NUMIDIA = 'numidia';
const stands = (s: GameState) => powersNow(s).some((d) => d.id === NUMIDIA);
/** Jugurtha reigns this year (118–105 BC): alone from 112, and before it beside his cousin Adherbal, whom the powers'
 *  list makes the king at Cirta until Jugurtha took it (data/powers.ts; Sallust, Jugurtha 12–16, 26). */
const reigns = (s: GameState) => stands(s) && ['Jugurtha', 'Adherbal'].includes(rulerNow(s, NUMIDIA) ?? '');
/** Numidia's regard for you moves: the words for the result ('' once the kingdom is gone). */
function regard(s: GameState, d: number): string {
  if (!stands(s)) return '';
  const f = foreignOf(s, NUMIDIA);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  if (f.you === y0) return `the Numidians' regard for you can ${d > 0 ? 'rise no higher' : 'fall no lower'}`;
  return `the Numidians' regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
const rh = (d: number, first = false) => `${first ? 'The' : 'the'} Numidians' regard for you ${sg(d)}`;
/** flags.jugMet, for this life: 1 his friend at Numantia (he remembers you), 2 you gave him advice, 3 you kept away,
 *  4 you disowned him before the commission. */
const remembers = (s: GameState) => s.flags.jugMet === 1;
/** Before Numantia: in the ranks, on a staff, or (Round 490) a friend in Scipio's train (engine/comitatus.ts comesIn). */
const serving = (s: GameState) => s.player.soldier?.province === 'hispania_citerior' || s.player.staffPost?.province === 'hispania_citerior'
  || comesIn(s, 'hispania_citerior');
/** A dated scene comes whatever else waits, unless the month is crowded (as romeVisitors.ts). */
const crowded = (s: GameState) => s.pending.length > 2;
const senatorOnly = (s: GameState) => (player(s).senator ? null : 'Only a senator speaks in the House.');
const crowdOnly = (s: GameState) => (player(s).senator ? 'A senator speaks in the House, not from the crowd.' : null);
const answerOdds = (s: GameState) => fx.checkChance(s, 'oratory', ANSWER_DIFF);

/** The gold for you now, by your rank and whether he remembers you (fixed in the scene's ctx when it is queued). */
export function goldFor(s: GameState): number {
  const r = clamp(rankOf(s, player(s)), 2, 6);
  return Math.round(((GOLD.base + GOLD.perRank * (r - 2)) * (remembers(s) ? GOLD.friend : 1)) / 2000) * 2000;
}
const gold = (s: GameState, c: Ctx) => Number(c.gold) || goldFor(s);
const evidence = (s: GameState) => (s.flags.jugSpoke ? EVIDENCE.spoke : EVIDENCE.gold);

/** A line dated on the month a scene would be seen: the hook runs the month before (as arcs.ts). */
function line(s: GameState, text: string, kind: LogEntry['kind'] = 'politics'): void {
  const [year, month] = s.month === 11 ? [s.year + 1, 0] : [s.year, s.month + 1];
  s.log.push({ year, month, text, kind });
}

/** The accuser: a senator of another house, a Memmius first (C. Memmius was the fiercest accuser of the age: Cicero,
 *  Brutus 136), then a man of the populares, the better speaker first and a famous man last. */
function accuser(s: GameState): Person | undefined {
  const score = (p: Person) => (p.nomen === 'Memmius' ? 40 : 0) + (p.faction === 'populares' ? 20 : 0) - (p.hist ? 30 : 0) + stat(p, 'oratory');
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && !friendly(s, p.id))
    .sort((a, b) => score(b) - score(a))[0];
}
/** A treason charge before the Mamilian court, heard three months on so there is time to prepare: the accuser, or
 *  undefined while another case waits or no senator will bring it. */
function accuse(s: GameState, strength: number): Person | undefined {
  const pros = s.player.trial ? undefined : accuser(s);
  if (!pros) return undefined;
  scheduleTrial(s, { charge: 'maiestas', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength });
  const t = s.player.trial;
  if (t) { const at = ord(t.year, t.month) + 2; t.year = Math.floor(at / 12); t.month = at - t.year * 12; }
  return pros;
}
/** The man who took his gold is named; while another case waits the court waits behind it, until it rises (108 BC). */
function charge(s: GameState): void {
  if (!reachable(s) || s.year > -108) { delete s.flags.jugCourtDue; return; }
  if (s.player.trial) return;
  delete s.flags.jugCourtDue;
  const ev = evidence(s);
  const pros = accuse(s, ev);
  if (pros) line(s, `${shortName(pros)} names you before the Mamilian court: Jugurtha's gold${s.flags.jugSpoke ? ', and the speech you made for him' : ''}. You will stand trial for treason (evidence ${ev}).`, 'bad');
}

// ————— history's dates: each stage is a scene for the man who is there, or a line for the rest —————

/** How the night visit begins, and what a man not visited hears, in each year his money was at work in Rome. */
const GOLD_OPEN: Record<number, string> = {
  [-116]: 'Adherbal, King Micipsa\'s son, has stood before the Senate in mourning: his brother Hiempsal murdered, his kingdom overrun by their cousin Jugurtha, and the fathers begged, as his father\'s friends, to give it back. Jugurtha\'s envoys have come too, with gold, and with a list of the houses where it will be welcome.',
  [-112]: 'Cirta has fallen. Jugurtha has put his cousin Adherbal to death with torture and killed the Italian traders who held the walls for him, and the tribune-elect Gaius Memmius is telling the people that the king has bought the Senate. The king\'s agents are busier than ever.',
  [-111]: 'Jugurtha\'s son has come to Rome with two of the king\'s friends, under orders, men say, to buy every senator who can be bought before the House votes on Numidia.',
};
const GOLD_NEWS: Record<number, (s: GameState) => string> = {
  [-116]: (s) => `The Senate's ten commissioners${living(s, 'opimius') ? ', led by Lucius Opimius,' : ''} have divided Numidia between Jugurtha and his cousin Adherbal, and Jugurtha has the better half, the richer land and the more people. Rome says his gold drew the line.`,
  [-112]: () => 'News from Africa: Cirta has fallen to Jugurtha. He has put his cousin Adherbal to death with torture and killed every grown man in the town, the Italian traders among them. In Rome the tribune-elect Gaius Memmius tells the people that the king has bought half the Senate.',
  [-111]: () => 'Jugurtha\'s son has come to Rome with two of the king\'s friends and money for any senator who will take it. The House orders them out of Italy within ten days, unless they have come to surrender the king and his kingdom.',
};
const CITY = '“A city for sale, and soon to perish, if it finds a buyer.”';
const FAREWELL_HOUSE = `The House orders him out of Italy. Outside the walls he looks back at the city a long while, they say, and then: ${CITY}`;
const FAREWELL_CROWD = `Within the month his cousin Massiva, who has come to Rome to claim his throne, is stabbed in the street by men Bomilcar hired, and the House orders the king out of Italy. Outside the walls he looks back at the city a long while, they say, and then: ${CITY}`;

/** A senator at home who has not been visited before in his life has the scene; anyone else hears the year's news. */
function goldStage(s: GameState, y: number): void {
  if (!reigns(s)) return;
  if (player(s).senator && inTheCity(s) && s.flags.jugOffered === undefined && !crowded(s)) {
    s.flags.jugOffered = y;
    s.pending.push({ eventId: 'jugurtha_gold', ctx: { y, gold: goldFor(s) } });
  } else line(s, GOLD_NEWS[y](s));
}
function peopleStage(s: GameState): void {
  if (!reigns(s)) return;
  if (inTheCity(s) && !crowded(s)) { s.pending.push({ eventId: 'jugurtha_people', ctx: {} }); return; }
  line(s, `Jugurtha has been in Rome under a safe conduct, to tell the people which Romans took his money. When the tribune Gaius Memmius put the questions to him before the people, the tribune Gaius Baebius, whom the king had bought, forbade him to answer. Then his cousin Massiva, who had come to Rome to claim his throne, was stabbed in the street by men Bomilcar hired, and the House ordered the king out of Italy. Outside the walls he looked back at the city a long while, they say, and then: ${CITY}`);
}
/** The law, for everyone; then the man who took the gold is charged, and his friend of Numantia is asked. */
function courtStage(s: GameState): void {
  const sc = living(s, 'scaurus');
  line(s, `The tribune Gaius Mamilius Limetanus carries a law setting up a court on every Roman who took Jugurtha's money as envoy, commissioner or commander, or sold him peace. The nobles dare not oppose it openly${sc ? `, and one of the three judges the people choose is ${shortName(sc)}, whom half the Forum believes the king bought long ago` : ''}.`);
  if (!reachable(s)) return;
  if (s.flags.jugGold !== undefined) { s.flags.jugCourtDue = 1; charge(s); return; }
  if (!remembers(s)) return;
  if (inTheCity(s)) s.pending.push({ eventId: 'jugurtha_commission', ctx: {} });
  else line(s, 'The commission\'s men call at your house to ask about your friendship with Jugurtha before Numantia. You are away, and your steward tells them nothing; they do not come back.', 'info');
}
/** The verdicts (Opimius, if he lives, goes into the exile he died in, at Dyrrachium: Cicero, For Sestius 140). */
function verdictStage(s: GameState): void {
  const op = living(s, 'opimius');
  if (op) exileNpc(s, op, 20);
  // the four whom Cicero names (Brutus 128), and nobody of that name is left walking about the Forum the month after (R848)
  const four = ['Lucius Calpurnius Bestia', 'Spurius Postumius Albinus', 'Gaius Porcius Cato', 'Gaius Sulpicius Galba'], own = four.filter((n) => !Object.values(s.people).some((p) => p.alive && s.families[p.familyId]?.isPlayer && `${p.praenomen} ${p.nomen} ${p.cognomen}` === n));
  for (const p of Object.values(s.people)) if (p.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 30 && own.includes(`${p.praenomen} ${p.nomen} ${p.cognomen}`)) exileNpc(s, p, 20);
  const out = `The Mamilian court has done its work: ${own.slice(0, -1).join(', ')} and ${own[own.length - 1]}${op ? `, and ${shortName(op)}, who divided Numidia for the king,` : ''} are condemned by juries of knights who wanted them condemned, and go into exile.`;
  if (s.flags.jugDenounced !== undefined && reachable(s)) line(s, fx.join(`${out} It proves you right: you named the king's gold in the House when it was dangerous to do so.`, fx.dignitas(s, PROVED)), 'good');
  else line(s, out);
}
/** The triumph and the pit. A man who took Jugurtha himself (data/histwars.ts) is not told another man's triumph, and
 *  is not asked to pity him. */
function endStage(s: GameState): void {
  const mine = s.sflags.hwy_jugurtha_bocchus === '1';
  const how = mine ? 'Jugurtha, whom you brought out of Africa in chains, is thrown into the pit of the Tullianum on the Kalends of January'
    : `On the Kalends of January Jugurtha walks in chains in ${living(s, 'marius') ? 'Marius\'' : 'the'} triumph, and that night he is thrown into the pit of the Tullianum`;
  line(s, `${how}, naked, the gold torn from his ears. “Hercules, how cold your bath is!” he says. He lasts six days without food.`);
  if (!mine && remembers(s) && inTheCity(s)) s.pending.push({ eventId: 'jugurtha_prison', ctx: {} });
}

interface Stage { id: string; y: number; m: number; until?: number; ready?: (s: GameState) => boolean; run: (s: GameState) => void }
const STAGES: Stage[] = [
  { id: 'g116', y: -116, m: 3, run: (s) => goldStage(s, -116) },
  { id: 'g112', y: -112, m: 9, run: (s) => goldStage(s, -112) },
  { id: 'g111', y: -111, m: 1, run: (s) => goldStage(s, -111) },
  { id: 'p110', y: -110, m: 0, run: peopleStage },
  { id: 'm109', y: -109, m: 3, run: courtStage },
  { id: 'v109', y: -109, m: 10, run: verdictStage },
  // the war's last chapter must be won first (data/histwars.ts): the triumph comes on the next Kalends of January
  { id: 'e104', y: -104, m: 0, until: ord(-101, 0), ready: (s) => s.month === 11 && s.sflags.hwc_jugurtha_bocchus === 'won', run: endStage },
];

/** Each month, before the calendar turns: history's stages (sflags.jugDone, once a game), a charge the court still owes
 *  you, and the chance of meeting him before Numantia. */
export function jugurthaMonthly(s: GameState): void {
  if (s.gameOver || s.year < -135 || s.year > -100 || (s.era !== 'republic' && s.era !== 'crisis') || s.princepsId === s.playerId) return;
  if (s.flags.jugCourtDue) charge(s);
  const next = s.month === 11 ? ord(s.year + 1, 0) : ord(s.year, s.month + 1);
  const done = (s.sflags.jugDone ?? '').split(',').filter(Boolean);
  for (const st of STAGES) {
    const at = ord(st.y, st.m);
    if (done.includes(st.id) || next < at) continue;
    const late = next > (st.until ?? at + 2); // a game begun after the day hears nothing of it
    if (!late && st.ready && !st.ready(s)) continue;
    done.push(st.id);
    s.sflags.jugDone = done.join(',');
    if (!late) st.run(s);
  }
  if (s.flags.jugMet === undefined && s.flags.rcm_jugurtha_numantia === undefined && serving(s) && reachable(s) && !crowded(s) && next >= ord(-134, 0) && next <= ord(-133, 7)
    && stands(s) && s.world.wars.some((w) => w.hist === 'numantia') && chance(s, NUMANTIA_CHANCE)) {
    s.flags.jugMet = 3;
    s.pending.push({ eventId: 'jugurtha_numantia', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  jugurtha_numantia: {
    id: 'jugurtha_numantia', image: '🐎', title: () => 'A Prince Before Numantia',
    valid: (s) => serving(s) && reachable(s),
    text: (s) => `Among the allied horse before Numantia rides a young Numidian prince: Jugurtha, nephew of King Micipsa, with the horsemen, archers and slingers his uncle has sent to ${living(s, 'aemilianus') ? 'Scipio' : 'the consul'}. He is first out against the Numantines and last back, wise in council and bold in a fight, and the army has come to love him. In the evenings men of new families, and some of old ones, sit at his fire and tell him that when Micipsa dies the whole kingdom could be his, for at Rome anything can be bought. Tonight, at the fire, he asks you whether it is true.`,
    options: [
      { label: 'Ride with him, drink with him, and be his friend.', hint: () => `${rh(REGARD.friend, true)}; he has few friends among the Romans, and counts them`,
        effect: (s) => { s.flags.jugMet = 1; return fx.join('You hunt together in the hills above the Durius, and he swears by his gods that he will not forget the Roman who was his friend before he was a king', regard(s, REGARD.friend)); } },
      { label: 'Tell him the truth: Rome\'s friendship is won from the Roman people, not bought from Roman men.', hint: () => `Dignitas +1; ${rh(REGARD.advice)}`,
        effect: (s) => { s.flags.jugMet = 2; return fx.join(`He hears you out, thanks you gravely, and you cannot tell whether he believes a word.${living(s, 'aemilianus') ? ' Scipio, you hear later, has called him to his tent and told him the same.' : ''}`, fx.dignitas(s, 1), regard(s, REGARD.advice)); } },
      { label: 'Keep to your own fire: kings\' nephews are not your business.', hint: () => 'Nothing changes: he is one prince among the allies',
        effect: () => 'You watch him ride out each morning at the head of his horsemen, and leave it at that' },
    ],
  },
  jugurtha_gold: {
    id: 'jugurtha_gold', image: '💰', title: () => 'Jugurtha’s Gold',
    valid: (s) => player(s).senator && inTheCity(s),
    text: (s, c) => `${GOLD_OPEN[Number(c.y)] ?? GOLD_OPEN[-116]}\n\nTonight a Numidian in a Greek cloak is shown into your study, with two slaves and a chest between them. He sets out the king's case smoothly, in good Latin, and then the price: ${den(gold(s, c) / 2)} now, and as much again when you have spoken for the king in the House.${remembers(s) ? ' The king has not forgotten the Roman who rode with him before Numantia, he says, and has made the gift larger for it.' : ''}`,
    options: [
      { label: 'Send him away with his chest, and say nothing of it.', hint: () => `${rh(REGARD.refuse, true)}; nothing else changes`,
        effect: (s) => fx.join('The Numidian bows, and the chest goes out as it came in', regard(s, REGARD.refuse)) },
      { label: 'Take the gold, and speak for the king in the House.',
        hint: (s, c) => `+${den(gold(s, c))}, bribery exposure +${RISK.spoke}; +2 standing with the Optimates; ${rh(REGARD.gold)}. The tribunes, and any honest man who hears of it, will care very much`,
        effect: (s, c) => {
          s.flags.jugGold = Number(c.y) || s.year; s.flags.jugSpoke = 1; s.player.bribeRisk += RISK.spoke;
          return fx.join('Next day you rise in the House and speak for the king: his rival is weak, the charges are unproved, and Numidia needs a strong man on Rome\'s side. The second chest comes after dark', fx.money(s, gold(s, c)), `bribery exposure +${RISK.spoke}`, fx.standing(s, 'optimates', 2), regard(s, REGARD.gold));
        } },
      { label: 'Take the first chest, and keep your seat when his cause is debated.',
        hint: (s, c) => `+${den(gold(s, c) / 2)}, bribery exposure +${RISK.silent}; ${rh(REGARD.silent)}. The tribunes would care, if they knew`,
        effect: (s, c) => {
          s.flags.jugGold = Number(c.y) || s.year; s.player.bribeRisk += RISK.silent;
          return fx.join('You keep the chest, your seat and your counsel. The king has paid for a voice and bought a silence, and his man lets you see that he knows it', fx.money(s, gold(s, c) / 2), `bribery exposure +${RISK.silent}`, regard(s, REGARD.silent));
        } },
      { label: 'Refuse, and tell the House tomorrow what was offered.',
        hint: () => `+5 standing with the Populares, −2 with the Optimates; ${rh(REGARD.denounce)}. The men who did take it will not thank you`,
        effect: (s, c) => {
          s.flags.jugDenounced = Number(c.y) || s.year;
          return fx.join('Next day you tell the House what was set down in your study, and how much. A few faces on the benches go very still, and the Forum hears of it by noon', fx.standing(s, 'populares', 5), fx.standing(s, 'optimates', -2), regard(s, REGARD.denounce));
        } },
    ],
  },
  jugurtha_people: {
    id: 'jugurtha_people', image: '🏛', title: () => 'Jugurtha Before the People',
    valid: (s) => inTheCity(s),
    text: (s) => (player(s).senator
      ? 'Jugurtha came to Rome under the public faith the praetor Lucius Cassius pledged him, to tell the people which Romans took his money. When the tribune Gaius Memmius put the questions to him before the people, the tribune Gaius Baebius, whom the king had bought, forbade him to answer. Now his cousin Massiva, who came to Rome to claim his throne, has been stabbed in the street by men Bomilcar hired, and the House must decide whether the public faith still covers the king who sent them.'
      : 'Jugurtha has come to Rome in the meanest clothes he owns, under the public faith the praetor Lucius Cassius pledged him, to tell the people which Romans took his money. The tribune Gaius Memmius calls the people to the Rostra and puts his questions to the king one by one: who took the gold, and when, and how much. Then the tribune Gaius Baebius, whom the king has bought, rises and forbids him to answer. The crowd howls; Baebius does not move, and the king stands between them with a little smile.'),
    options: [
      { label: 'Shout for Memmius with the crowd.', hint: () => 'Popularity +4', hidden: (s) => player(s).senator, blocked: crowdOnly,
        effect: (s) => fx.join('You roar with the rest until your throat is raw. Baebius does not move, but the Forum sees who stood with Memmius', fx.popularity(s, 4), FAREWELL_CROWD) },
      { label: 'Speak in the House for sending him out of Italy.', hint: () => `Dignitas +2; +2 standing with the Populares; ${rh(REGARD.expel)}`, hidden: (s) => !player(s).senator, blocked: senatorOnly,
        effect: (s) => fx.join('You say what most of the House is thinking: a king who murders under Rome\'s safe conduct has spent it', fx.dignitas(s, 2), fx.standing(s, 'populares', 2), regard(s, REGARD.expel), FAREWELL_HOUSE) },
      { label: 'Speak in the House for the public faith: Rome gave its word.', hidden: (s) => !player(s).senator, blocked: senatorOnly,
        hint: (s) => `Popularity −3; ${rh(REGARD.faith)}${s.flags.jugGold !== undefined && !s.flags.jugSpoke ? `; it counts as speaking for him: if his gold is ever tried, the evidence against you ${EVIDENCE.gold} → ${EVIDENCE.spoke}` : ''}`,
        effect: (s) => { s.flags.jugSpoke = 1; return fx.join('You remind the House that Rome\'s word is Rome\'s, given to a murderer or not. The fathers hear you out, and vote against you', fx.popularity(s, -3), regard(s, REGARD.faith), FAREWELL_HOUSE); } },
      { label: 'Help Memmius keep the crowd off him: the public faith was given.', hint: () => 'Popularity −2; dignitas +2', hidden: (s) => player(s).senator, blocked: crowdOnly,
        effect: (s) => fx.join('When the crowd surges at the king you link arms with Memmius\' attendants round him, and take an elbow in the face for it', fx.popularity(s, -2), fx.dignitas(s, 2), FAREWELL_CROWD) },
      { label: 'Keep silent, and watch the king.', hint: () => 'Nothing changes',
        effect: (s) => fx.join('You watch him: easy, watchful, smiling, a king among men who think themselves his betters', player(s).senator ? FAREWELL_HOUSE : FAREWELL_CROWD) },
    ],
  },
  jugurtha_commission: {
    id: 'jugurtha_commission', image: '📜', title: () => 'The Commission Asks',
    valid: (s) => remembers(s) && reachable(s),
    text: () => 'Two men of the Mamilian commission wait in your atrium with tablets and a list. They have not come about gold, they say. They have heard that you were Jugurtha\'s friend in the camp before Numantia, that you hunted with him and drank at his fire, and they would like to know whether the friendship ended there.',
    options: [
      { label: 'Answer them yourself: a friendship of the camp, years before he was a king.',
        hint: (s) => `Oratory check ${pct(answerOdds(s))}: they go away satisfied, dignitas +1; otherwise (${pct(1 - answerOdds(s))}) you are charged with treason before the court (evidence ${EVIDENCE.friend})`,
        effect: (s) => {
          if (fx.roll(s, answerOdds(s))) return fx.join('You tell it plainly, the hunting and the wine and the advice he did not take, and they write it down and go', fx.dignitas(s, 1));
          const pros = accuse(s, EVIDENCE.friend);
          return pros ? `They write it down, and do not believe you. Within the week ${shortName(pros)} charges you with treason before the Mamilian court (evidence ${EVIDENCE.friend})`
            : 'They write it down, and do not believe you; but your name sits behind other business on their list, and the court rises before it is reached';
        } },
      { label: 'Pay the clerk who keeps the commission\'s list.', hint: () => `−${den(CLERK)}, bribery exposure +${RISK.clerk}: your name is never called`,
        blocked: (s) => (s.player.money < CLERK ? `You need ${den(CLERK)}.` : null),
        effect: (s) => { s.player.bribeRisk += RISK.clerk; return fx.join('By evening the list is one name shorter. Even a court on bribery has clerks', fx.money(s, -CLERK), `bribery exposure +${RISK.clerk}`); } },
      { label: 'Disown him: you hardly knew the man.', hint: () => `Dignitas −2; ${rh(REGARD.disown)}; no charge`,
        effect: (s) => { s.flags.jugMet = 4; return fx.join('One prince among many, you say; you hardly knew him. They write it down, and an old soldier who served beside you hears of it and spits', fx.dignitas(s, -2), regard(s, REGARD.disown)); } },
    ],
  },
  jugurtha_prison: {
    id: 'jugurtha_prison', image: '⛓', title: () => 'The Pit Under the Capitol',
    valid: (s) => remembers(s) && inTheCity(s),
    text: () => 'The king who rode with you before Numantia is in the pit of the Tullianum, where they threw him after the triumph, and the jailer says he will not last the week. A coin would buy you a word with him through the hole in the floor, or a cloak and a loaf let down on a rope. No one would blame you for staying at home.',
    options: [
      { label: 'Go down to the prison, and speak with him once more.', hint: () => 'Stress −3; dignitas −2: Rome hears where you went',
        effect: (s) => fx.join('He knows your voice at once. He talks of horses, and of the hills above Numantia, and not at all of Rome', fx.stress(s, -3), fx.dignitas(s, -2)) },
      { label: 'Send a cloak and a loaf, and keep your name out of it.', hint: () => `−${den(BREAD)}; stress −2`,
        blocked: (s) => (s.player.money < BREAD ? `You need ${den(BREAD)}.` : null),
        effect: (s) => fx.join('The jailer takes your coin, and swears the cloak went down', fx.money(s, -BREAD), fx.stress(s, -2)) },
      { label: 'Turn away. He chose his road at Cirta.', hint: () => 'Dignitas +1; stress +2',
        effect: (s) => fx.join('You stay at home, and find yourself listening for news of him all week', fx.dignitas(s, 1), fx.stress(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
