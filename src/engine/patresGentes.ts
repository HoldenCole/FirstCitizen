// The Republican House and the peoples beyond Italy, 200–149 BC: the days, in the age of the Macedonian wars, on which
// the fathers decided about the world before the kings' wills (testamenta.ts). Round 425 gives a senator in Rome:
// - 200 BC: the centuries, worn out by Hannibal's war, vote down the war with Philip of Macedon after the tribune
//   Quintus Baebius tells them the fathers will never let them rest, and the Senate sends the consul Sulpicius back to
//   them: Hannibal needed five months to come from Saguntum, Philip will need five days from Corinth (Livy 31.6–8);
// - 167 BC: the Rhodians, who had offered in the war's worst year to make peace between Rome and Perseus, come to the
//   House in mourning while the praetor Juventius Thalna asks the people for war on Rhodes; Cato asks whether a man is to
//   be punished for what he wished (Gellius 6.3; Livy 45.20–25; Polybius 30.4–5), and the House punishes Rhodes instead
//   by giving Delos to Athens as a free port, until the Rhodian harbour dues fell from a million drachmas a year to a
//   hundred and fifty thousand (Polybius 30.20, 30.31; Strabo 10.5.4);
// - 155 BC: Athens sends three philosophers, Carneades of the Academy, Diogenes the Stoic and Critolaus the Peripatetic,
//   to plead against a fine of five hundred talents for the plundering of Oropus, and the House cuts it to a hundred
//   (Pausanias 7.11.4–8); Carneades speaks for justice one day and against it the next (Lactantius, Divine Institutes
//   5.14.3–5; Cicero, Republic 3.9), the senator Gaius Acilius puts their Greek into Latin for the House, and Cato asks
//   the fathers to settle the business and send them home (Plutarch, Cato Maior 22; Gellius 6.14.8–10);
// - 151 BC: Cato, back from an embassy to Carthage and Masinissa, lets fresh African figs fall from his toga and ends
//   every speech "And I think Carthage must be destroyed"; Scipio Nasica answers that it must stand, so that Rome has
//   something left to fear (Plutarch, Cato Maior 26–27; Pliny, Natural History 15.74–76; Appian, Punica 69);
// - 149 BC: the tribune Libo's bill against Servius Galba, who had cut down the Lusitanians after they surrendered to him
//   on his promise of land; Cato, eighty-five and in the last year of his life, speaks for it, and Galba carries out his
//   two little sons and the orphaned son of his kinsman Gallus in tears and is let off (Livy, Periochae 49; Cicero,
//   Brutus 89–90, On the Orator 1.227–228; Appian, Iberica 59–60).
// Each comes once, in its year and month, to a senator in his seat, while its people stand and the men it needs live,
// and is told to anyone else in a line. Three echoes keep what was said: in 147 BC Viriathus, who got away from Galba,
// kills the praetor Vetilius (Appian, Iberica 61–63); in 146 BC Carthage burns for seventeen days (Appian, Punica
// 127–135; Orosius 4.23); and in 133 BC, when Nasica's own son leads the fathers who club Tiberius Gracchus to death,
// a house that stood with Nasica hears his fear come true (Sallust, Jugurtha 41, Catiline 10). R428: a senator away
// on a post hears each debate by a friend's letter (engine/litteraeCuriae.ts), and what he wrote is kept for the
// echoes as if he had said it; each debate, dated by its year, waits for a senator out of his seat until `until`.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { foreignOf } from './foreignState';
import { living } from './arcs';
import { addOpinion, log, player, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';
import { held, houseDay, litteraeMonthly, registerDays, type LetterDay } from './litteraeCuriae';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

export interface Sententia {
  id: string;
  year: number;
  /** the month the House hears it (0 January … 11 December) */
  month: number;
  /** the last month of the same year the day may wait for a senator out of his seat (R428): every one of these is
   *  dated by its year, not its day */
  until?: number;
  /** a people (a key of POWER_DEFS) that must stand */
  power?: string;
  /** famous men (`hist` keys) the scene needs alive, one of each group */
  needs?: string[][];
  /** the line a man not in the House hears */
  away: string;
}

const CATO = ['cato_e'];
const GALBA = ['galba_s'];
export const SENTENTIAE: Sententia[] = [
  // Livy 31.6–8
  { id: 'pg_philip', year: -200, month: 2, until: 5, power: 'macedon',
    away: 'The centuries have voted down the war with King Philip of Macedon, worn out by Hannibal\'s war. The Senate has sent the consul Sulpicius back to tell them that the choice is not between war and peace but between fighting Philip in Macedonia and fighting him in Italy, and at the second asking they vote for war.' },
  // Gellius 6.3; Livy 45.20–25; Polybius 30.31
  { id: 'pg_rhodes', year: -167, month: 4, until: 9, power: 'rhodes', needs: [CATO],
    away: 'The House has spared Rhodes, which offered to make peace between Rome and Perseus while the war was in doubt, after old Cato spoke for the Rhodians. It has taken Caria and Lycia from them all the same, and given Delos to Athens as a free port, which will empty the Rhodian harbour.' },
  // Plutarch, Cato Maior 22; Pausanias 7.11.4–8
  { id: 'pg_athens', year: -155, month: 3, until: 11, needs: [CATO],
    away: 'Athens has sent three philosophers to plead against a fine for plundering Oropus, and one of them, Carneades, has spoken in public for justice one day and against it the next. The young men of Rome are mad for him. Cato has asked the House to settle the business and send them home.' },
  // Plutarch, Cato Maior 26–27; Pliny, Natural History 15.74–76
  { id: 'pg_carthage', year: -151, month: 1, until: 11, power: 'carthage', needs: [CATO],
    away: 'Cato is back from an embassy to Carthage, and has let fresh figs from Africa fall from his toga on the floor of the House: the land that grew them, he says, is three days\' sail from Rome. Every speech he makes, whatever its subject, ends now: "And I think Carthage must be destroyed."' },
  // Livy, Periochae 49; Cicero, Brutus 89–90; Appian, Iberica 59–60
  { id: 'pg_galba', year: -149, month: 4, until: 10, power: 'iberians', needs: [CATO, GALBA],
    away: 'Old Cato, eighty-five years old, has spoken against Servius Galba, who cut down the Lusitanians after they had surrendered to him. Galba made no answer but to carry his little sons before the people in tears, and the people let him off.' },
];

/** The effects of each choice (the hints read these). */
export const PATRES = {
  phWarDig: 1, phWarOpt: 2, phWarRegard: -10,
  phRestPop: 2, phRestOpt: -2, phRestRegard: 5,
  rhCatoDig: 2, rhCato: 6,
  rhWarInf: 2, rhWarCato: -6,
  rhDelosClients: 4,
  // R471: what Rhodes (data/powersGraecia.ts) makes of the speech, and how far its people's mood towards Rome moves
  rhCatoRegard: 10, rhCatoAtt: 5, rhWarRegard: -15, rhWarAtt: -5, rhDelosRegard: -10,
  atHearLearn: 1, atHearStress: -3, atHearCato: -5,
  atSendCato: 5, atSendOpt: 1,
  atFineDig: 1, atFineInf: 1,
  caDelCato: 8, caDelPop: 1, caDelRegard: -10,
  caStandDig: 2, caStandCato: -8, caStandRegard: 10,
  gaCondDig: 1, gaCondCato: 5, gaCondGalba: -10, gaCondRegard: 8,
  gaAcqGalba: 8, gaAcqPop: 1,
} as const;
const P = PATRES;

/** A senator in his seat: in Rome, not in exile, not away with an army or on a post. */
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return pc.alive && !pc.exiled && pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost;
};
const manOf = (s: GameState, keys: string[]): Person | undefined => keys.map((k) => living(s, k)).find((p): p is Person => !!p);
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
export const holds = (s: GameState, c: Sententia): boolean =>
  !(c.power && !stands(s, c.power)) && !(c.needs ?? []).some((keys) => !manOf(s, keys)) && s.era !== 'civil_war';
const sentOf = (id: string): Sententia => SENTENTIAE.find((c) => c.id === id)!;
const stillHolds = (id: string) => (s: GameState): boolean => holds(s, sentOf(id)) && inHouse(s);

// ————— what the house said, and its echoes —————

/** What a man of the house said, kept as "choice|personId" so that an heir hears it in the dead man's name. */
const said = (s: GameState, key: string, choice: string): void => { s.sflags[key] = `${choice}|${s.playerId}`; };
/** Who said it, as the sentence's subject: "You", or the dead man by name while the house is his; '' when the house
 *  that spoke is not the one being played. */
function speaker(s: GameState, key: string): { choice: string; who: string } | undefined {
  const [choice, id] = (s.sflags[key] ?? '').split('|');
  if (!choice || !id) return undefined;
  if (id === s.playerId) return { choice, who: 'You' };
  const p = s.people[id];
  return p && p.familyId === player(s).familyId ? { choice, who: `${shortName(p)} of your house` } : undefined;
}

interface Echo { id: string; year: number; month: number; key: string; line: (s: GameState, choice: string, who: string) => string }
const ECHOES: Echo[] = [
  // Appian, Iberica 61–63
  { id: 'pgEchoViriathus', year: -147, month: 4, key: 'pgGalba',
    line: (_s, c, who) => `In Lusitania a shepherd called Viriathus, one of the few who got away when Galba cut down the men who had surrendered to him, has rallied the survivors and beaten a Roman army; the praetor Vetilius is dead. ${c === 'c' ? `${who} spoke for the dead at Galba's trial, and lost. Now the Lusitanians are collecting the debt themselves.` : `${who} let Galba's weeping boys win the day. The Lusitanians did not weep.`}` },
  // Appian, Punica 127–135; Orosius 4.23
  { id: 'pgEchoCarthage', year: -146, month: 4, key: 'pgCarthage',
    line: (_s, c, who) => `Carthage has fallen. Scipio Aemilianus took it street by street, it burned for seventeen days, and the Senate's commissioners have cursed the ground so that no one may live there again. ${c === 'd' ? `${who} stood up after Cato and said it must be destroyed, and it is. Cato did not live to see it.` : `${who} stood with Nasica and said it must stand. Rome has no rival left in the world now, and Nasica's question is the only one that matters: what will Rome fear?`}` },
  // Plutarch, Tiberius Gracchus 19; Sallust, Jugurtha 41, Catiline 10
  { id: 'pgEchoNasica', year: -133, month: 9, key: 'pgCarthage',
    line: (_s, c, who) => (c === 's' ? `The fathers have clubbed Tiberius Gracchus to death on the Capitol, and the man who led them was Nasica's own son. ${who} stood with his father once, when he said Carthage must stand so that Rome would have something to fear. Carthage has been gone thirteen years.` : '') },
];
/** Tiberius Gracchus is dead (and was ever brought on). */
const tiberiusDead = (s: GameState): boolean => Object.values(s.people).some((p) => p.hist === 'tiberius' && !p.alive);

/** Each month: a debate due this month comes to a senator in the House as a scene (unless the month is crowded), or is
 *  told in a line to anyone else; and an echo due this month reminds the house what it said. */
export function patresMonthly(s: GameState): void {
  if (s.gameOver) return;
  litteraeMonthly(s); // the answers to the House's letters (engine/litteraeCuriae.ts), once a month
  for (const c of SENTENTIAE) {
    const due = held(s, c.id) || (c.year === s.year && s.month >= c.month);
    if (!due || s.flags[c.id] !== undefined) continue;
    if (!holds(s, c)) { s.flags[c.id] = s.year; delete s.flags[`lcWait_${c.id}`]; continue; }
    // in his seat a scene, away on a post a friend's letter (engine/litteraeCuriae.ts), out of Rome held to `until`
    const way = houseDay(s, c.id, inHouse(s), c.year * 12 + (c.until ?? c.month));
    if (way === 'wait') continue;
    s.flags[c.id] = s.year;
    if (way === 'scene') s.pending.push({ eventId: c.id, ctx: {} });
    else if (way === 'line') log(s, c.away, 'world');
  }
  for (const e of ECHOES) {
    if (e.year !== s.year || s.month < e.month || s.flags[e.id] !== undefined) continue;
    s.flags[e.id] = s.year;
    const sp = speaker(s, e.key);
    if (!sp || !player(s).alive) continue;
    if (e.id === 'pgEchoNasica' && !tiberiusDead(s)) continue;
    const line = e.line(s, sp.choice, sp.who);
    if (line) log(s, line, 'politics');
  }
}

// ————— effects —————

function opinion(s: GameState, keys: string[], d: number): string {
  const p = manOf(s, keys);
  if (!p) return '';
  addOpinion(p, d, 'what you said in the House');
  return `${shortName(p)}'s opinion of you ${sg(d)}`;
}
const opHint = (s: GameState, keys: string[], name: string, d: number): string => (manOf(s, keys) ? `${name}'s opinion of you ${sg(d)}` : '');
/** A people's regard for you moves (while it stands). */
function regard(s: GameState, id: string, label: string, d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return `${label} regard for you ${sg(f.you - before)}`;
}
const regardHint = (s: GameState, id: string, label: string, d: number): string => (stands(s, id) ? `${label} regard for you ${sg(d)}` : '');
/** A people's attitude to Rome moves (while it stands): R471, for Rhodes. */
function attitude(s: GameState, id: string, label: string, d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = f.attitude;
  f.attitude = clamp(before + d, -100, 100);
  return `${label} attitude to Rome ${sg(f.attitude - before)}`;
}
const attHint = (s: GameState, id: string, label: string, d: number): string => (stands(s, id) ? `${label} attitude to Rome ${sg(d)}` : '');
const joinHint = (...parts: string[]) => parts.filter(Boolean).join('; ') || 'Nothing changes';

const EV: Record<string, EventDef> = {
  pg_philip: {
    id: 'pg_philip', image: '🗳', title: () => 'War with Philip?', valid: stillHolds('pg_philip'),
    text: () => 'Hannibal\'s war has been over a year, and the consul Publius Sulpicius has asked the centuries to declare war on King Philip of Macedon, who swore a treaty with Hannibal in the dark years and now harries Rome\'s friends across the sea: Athens, Rhodes, King Attalus. Nearly every century has voted no. The tribune Quintus Baebius told them that the fathers would never let them rest, one war after another, and they believed him.\n\nThe Senate meets to decide what to tell the people. The consul wants the House behind him when he asks them again.',
    options: [
      { label: 'Speak for the war: better Philip in Macedonia than in Italy.', hint: (s) => joinHint(`Dignitas +${P.phWarDig}`, `standing with the Optimates +${P.phWarOpt}`, regardHint(s, 'macedon', 'Macedon\'s', P.phWarRegard)),
        effect: (s) => fx.join('Hannibal needed five months to come from Saguntum, you remind them; Philip, if we wait, will need five days from Corinth. The consul takes the words to the Campus, and at the second asking the centuries vote for war. In Pella a king\'s secretary writes down your name', fx.dignitas(s, P.phWarDig), fx.standing(s, 'optimates', P.phWarOpt), regard(s, 'macedon', 'Macedon\'s', P.phWarRegard)) },
      { label: 'Say the people have earned their rest.', hint: (s) => joinHint(`Popularity +${P.phRestPop}`, `standing with the Optimates ${sg(P.phRestOpt)}`, regardHint(s, 'macedon', 'Macedon\'s', P.phRestRegard)),
        effect: (s) => fx.join('Sixteen years of Hannibal, you say, and the farms still black from his fires: let the men who won it have one summer at home. The consul speaks after you, and better, and the centuries vote for war at the second asking all the same; but the crowd at the doors of the House heard you', fx.popularity(s, P.phRestPop), fx.standing(s, 'optimates', P.phRestOpt), regard(s, 'macedon', 'Macedon\'s', P.phRestRegard)) },
      { label: 'Vote with the House, and say nothing.', hint: () => 'Nothing changes',
        effect: () => 'The House stands behind the consul, and at the second asking the centuries vote for war with Philip.' },
    ],
  },
  pg_rhodes: {
    id: 'pg_rhodes', image: '⚓', title: () => 'The Rhodians in Mourning', valid: stillHolds('pg_rhodes'),
    text: () => 'Perseus is beaten at Pydna, and the envoys of the East crowd the vestibule of the House to congratulate Rome. Among them, in mourning clothes, are the Rhodians. In the worst year of the war they sent to offer to make peace between Rome and Perseus, and now a praetor, Juventius Thalna, has gone to the people without the Senate\'s leave to ask for war on Rhodes.\n\nThe Rhodians throw themselves down on the floor of the House. Old Cato is on his feet: is a man to be punished for what he wished, he asks, when no law fines a man for wanting more land than the law allows, so long as he does not take it?',
    options: [
      { label: 'Speak after Cato for the Rhodians.', hint: (s) => joinHint(`Dignitas +${P.rhCatoDig}`, opHint(s, CATO, 'Cato', P.rhCato), regardHint(s, 'rhodes', 'Rhodes\'', P.rhCatoRegard), attHint(s, 'rhodes', 'Rhodes\'', P.rhCatoAtt)),
        effect: (s) => fx.join('No law punishes a wish, you say after him, and Rome did not grow great by making enemies of its friends. The tribunes stop the praetor\'s bill, and Rhodes is spared its war, though not Caria and Lycia', fx.dignitas(s, P.rhCatoDig), opinion(s, CATO, P.rhCato), regard(s, 'rhodes', 'Rhodes\'', P.rhCatoRegard), attitude(s, 'rhodes', 'Rhodes\'', P.rhCatoAtt)) },
      { label: 'Speak for war: Rhodes hoped Perseus would win.', hint: (s) => joinHint(`Influence +${P.rhWarInf}`, opHint(s, CATO, 'Cato', P.rhWarCato), regardHint(s, 'rhodes', 'Rhodes\'', P.rhWarRegard), attHint(s, 'rhodes', 'Rhodes\'', P.rhWarAtt)),
        effect: (s) => fx.join('The richest harbour in the Aegean belonged to men who waited to see who would win, you say, and the knights at the doors of the House nod. The tribunes stop the bill, and there is no war; but the men who wanted one remember who spoke for it', fx.influence(s, P.rhWarInf), opinion(s, CATO, P.rhWarCato), regard(s, 'rhodes', 'Rhodes\'', P.rhWarRegard), attitude(s, 'rhodes', 'Rhodes\'', P.rhWarAtt)) },
      { label: 'Move that Delos be made a free port instead.', hint: (s) => joinHint(`Clients +${P.rhDelosClients}`, regardHint(s, 'rhodes', 'Rhodes\'', P.rhDelosRegard)),
        effect: (s) => fx.join('Punish Rhodes with its own harbour, you say: give Delos to Athens as a free port, and let the trade go there. The House likes it: it costs nothing and hurts more than a war. In two years the Rhodians will say their harbour dues have fallen from a million drachmas a year to a hundred and fifty thousand, and the Italian traders crowding into Delos count you their patron', fx.clients(s, P.rhDelosClients), regard(s, 'rhodes', 'Rhodes\'', P.rhDelosRegard)) },
      { label: 'Sit through it in silence.', hint: () => 'Nothing changes',
        effect: () => 'The tribunes stop the praetor\'s bill, and Rhodes is spared its war, though not Caria and Lycia.' },
    ],
  },
  pg_athens: {
    id: 'pg_athens', image: '📚', title: () => 'The Philosophers\' Embassy', valid: stillHolds('pg_athens'),
    text: () => 'Athens has sent three philosophers as its envoys, to ask the House to let the city off a fine of five hundred talents for plundering Oropus: Diogenes the Stoic, Critolaus of the Peripatos, and Carneades of the Academy. While they wait for an audience they lecture, and the young men of Rome crowd to hear them. Yesterday Carneades spoke for justice, so well that men wept; today he spoke against it just as well, and proved that a just man is a fool.\n\nCato, nearly eighty, is furious. Settle their business, he tells the House, and send them home to lecture the sons of the Greeks; let the sons of Rome listen to the laws and the magistrates, as they did before.',
    options: [
      { label: 'Go and hear Carneades.', hint: (s) => joinHint(`Learning +${P.atHearLearn}`, `stress ${sg(P.atHearStress)}`, opHint(s, CATO, 'Cato', P.atHearCato)),
        effect: (s) => fx.join('You stand among the young men under the colonnade. Carneades proves in the morning what he disproves in the afternoon, and you go home unable to say which of him you agree with. Cato saw you there', fx.improve(s, 'learning', P.atHearLearn), fx.stress(s, P.atHearStress), opinion(s, CATO, P.atHearCato)) },
      { label: 'Move with Cato to settle it and send them home.', hint: (s) => joinHint(opHint(s, CATO, 'Cato', P.atSendCato), `standing with the Optimates +${P.atSendOpt}`),
        effect: (s) => fx.join('The House hears the envoys through the senator Gaius Acilius, who puts their Greek into Latin, and settles the matter in a morning. The philosophers sail for home, and the young men go back to the Campus', opinion(s, CATO, P.atSendCato), fx.standing(s, 'optimates', P.atSendOpt)) },
      { label: 'Speak for the Athenians: the fine is too heavy.', hint: () => `Dignitas +${P.atFineDig}; influence +${P.atFineInf}`,
        effect: (s) => fx.join('Athens taught the world its letters, you say, and Rome does not need five hundred talents from a city of lecturers. The House cuts the fine to a hundred, and Carneades bows to you in the street', fx.dignitas(s, P.atFineDig), fx.influence(s, P.atFineInf)) },
    ],
  },
  pg_carthage: {
    id: 'pg_carthage', image: '🌿', title: () => 'Figs from Africa', valid: stillHolds('pg_carthage'),
    text: () => 'Cato is back from Carthage, where the House sent him to settle a quarrel between the Carthaginians and King Masinissa. He found the city he fought in his youth crowded with young men, full of arms and ships, and rich again.\n\nIn the House he lets the fold of his toga fall open, and fresh figs roll across the floor. The fathers admire them. The land that grew them, he says, is three days\' sail from Rome. And he ends, as he has ended every speech since he came home, whatever its subject: "And I think Carthage must be destroyed."\n\nScipio Nasica, the pontifex, rises after him, as he always does. Carthage must stand, he says, so that Rome has something left to fear.',
    options: [
      { label: 'Rise after Cato: Carthage must be destroyed.', hint: (s) => joinHint(opHint(s, CATO, 'Cato', P.caDelCato), `popularity +${P.caDelPop}`, regardHint(s, 'carthage', 'Carthage\'s', P.caDelRegard)),
        effect: (s) => { said(s, 'pgCarthage', 'd'); return fx.join('Three days\' sail, you repeat, and Hannibal came by land. The old man gives you a nod across the floor, which from Cato is an embrace, and in Carthage your name joins his on the list of men to be feared', opinion(s, CATO, P.caDelCato), fx.popularity(s, P.caDelPop), regard(s, 'carthage', 'Carthage\'s', P.caDelRegard)); } },
      { label: 'Rise after Nasica: let Carthage stand.', hint: (s) => joinHint(`Dignitas +${P.caStandDig}`, opHint(s, CATO, 'Cato', P.caStandCato), regardHint(s, 'carthage', 'Carthage\'s', P.caStandRegard)),
        effect: (s) => { said(s, 'pgCarthage', 's'); return fx.join('A people with no one left to fear, you say, will turn on itself. The wiser heads nod; Cato does not. The House votes no war this year, and in Carthage the council hears that one more Roman would let them live', fx.dignitas(s, P.caStandDig), opinion(s, CATO, P.caStandCato), regard(s, 'carthage', 'Carthage\'s', P.caStandRegard)); } },
      { label: 'Admire the figs, and keep your thoughts to yourself.', hint: () => 'Nothing changes',
        effect: () => 'They are very good figs. The House votes no war this year, and Cato will ask again tomorrow.' },
    ],
  },
  pg_galba: {
    id: 'pg_galba', image: '⚖', title: () => 'Galba\'s Sons', valid: stillHolds('pg_galba'),
    text: () => 'Last year the Lusitanians surrendered to the praetor Servius Galba on his promise of land. They came to him in three bodies as he told them, laid down their arms as he told them, and were cut down; a few got away. Now the tribune Libo has a bill to free the ones Galba sold and try him for the rest, and Cato, eighty-five and in the last year of his life, has spoken for it as hard as he ever spoke.\n\nGalba makes no defence. He comes before the people with his two little sons and the orphaned son of his kinsman Gallus, weeping, and commends them to the Roman people as if he were already dead.',
    options: [
      { label: 'Speak with Cato: Rome\'s word was broken.', hint: (s) => joinHint(`Dignitas +${P.gaCondDig}`, opHint(s, CATO, 'Cato', P.gaCondCato), opHint(s, GALBA, 'Galba', P.gaCondGalba), regardHint(s, 'iberians', 'Iberia\'s', P.gaCondRegard)),
        effect: (s) => { said(s, 'pgGalba', 'c'); return fx.join('The word a Roman gives a surrendered enemy is the Roman people\'s word, you say. The crowd listens; then it watches Galba\'s boys cry, and the bill fails. But in the hills of Lusitania men hear that a Roman spoke for the dead', fx.dignitas(s, P.gaCondDig), opinion(s, CATO, P.gaCondCato), opinion(s, GALBA, P.gaCondGalba), regard(s, 'iberians', 'Iberia\'s', P.gaCondRegard)); } },
      { label: 'Let the children move you.', hint: (s) => joinHint(opHint(s, GALBA, 'Galba', P.gaAcqGalba), `popularity +${P.gaAcqPop}`),
        effect: (s) => { said(s, 'pgGalba', 'a'); return fx.join('You weep with the crowd, and say so. The bill fails, and Galba goes home with his sons. Cato writes afterwards that but for the boys and the tears, Galba would have paid', opinion(s, GALBA, P.gaAcqGalba), fx.popularity(s, P.gaAcqPop)); } },
      { label: 'Stay away from the Forum that day.', hint: () => 'Nothing changes',
        effect: () => 'You hear it at second hand: Cato spoke, Galba wept, and the people let him off.' },
    ],
  },
};

// ————— by letter, for a senator away (R428) —————

const day = (id: string, d: Omit<LetterDay, 'holds'>): LetterDay => ({ ...d, holds: (s) => holds(s, sentOf(id)) });
registerDays({
  pg_philip: day('pg_philip', {
    motion: () => 'The centuries have voted down the consul Sulpicius\' war with King Philip of Macedon, worn out by Hannibal\'s war, and the Senate meets this month to decide what to tell them when the consul asks again.',
    outcome: 'The House stands behind the consul, and at the second asking the centuries vote for war with Philip.',
    pro: [{ k: 'dig', n: P.phWarDig }, { k: 'standing', f: 'optimates', n: P.phWarOpt }, { k: 'regard', power: 'macedon', label: 'Macedon\'s', n: P.phWarRegard }],
    con: [{ k: 'pop', n: P.phRestPop }, { k: 'standing', f: 'optimates', n: P.phRestOpt }, { k: 'regard', power: 'macedon', label: 'Macedon\'s', n: P.phRestRegard }],
  }),
  pg_rhodes: day('pg_rhodes', {
    motion: () => 'The Rhodians are in Rome in mourning: in the worst year of the war they offered to make peace between Rome and Perseus, and now the praetor Juventius Thalna asks the people for war on Rhodes. Old Cato will speak for them. The House will be asked this month whether to back the praetor.',
    outcome: 'The tribunes stop the praetor\'s bill, and Rhodes is spared its war, though not Caria and Lycia.',
    pro: [{ k: 'inf', n: P.rhWarInf }, { k: 'man', keys: CATO, name: 'Cato', n: P.rhWarCato }, { k: 'regard', power: 'rhodes', label: 'Rhodes\'', n: P.rhWarRegard }, { k: 'att', power: 'rhodes', label: 'Rhodes\'', n: P.rhWarAtt }],
    con: [{ k: 'dig', n: P.rhCatoDig }, { k: 'man', keys: CATO, name: 'Cato', n: P.rhCato }, { k: 'regard', power: 'rhodes', label: 'Rhodes\'', n: P.rhCatoRegard }, { k: 'att', power: 'rhodes', label: 'Rhodes\'', n: P.rhCatoAtt }],
  }),
  pg_athens: day('pg_athens', {
    motion: () => 'Athens has sent three philosophers to ask the House to let the city off a fine of five hundred talents for plundering Oropus, and Carneades has the young men of Rome mad for him. The House will hear the envoys this month; Cato wants their business settled and the philosophers sent home.',
    outcome: 'The House cuts the Athenians\' fine to a hundred talents, and the philosophers sail for home.',
    pro: [{ k: 'dig', n: P.atFineDig }, { k: 'inf', n: P.atFineInf }],
    con: [{ k: 'man', keys: CATO, name: 'Cato', n: P.atSendCato }, { k: 'standing', f: 'optimates', n: P.atSendOpt }],
  }),
  pg_carthage: day('pg_carthage', {
    motion: () => 'Cato is back from Africa, has let fresh figs roll across the floor of the House, and ends every speech: "And I think Carthage must be destroyed." Scipio Nasica answers him every time that Carthage must stand, so that Rome has something left to fear. The fathers will divide on it this month.',
    outcome: 'The House votes no war this year, and Cato will ask again tomorrow.',
    said: ['pgCarthage', 'd', 's'],
    pro: [{ k: 'man', keys: CATO, name: 'Cato', n: P.caDelCato }, { k: 'pop', n: P.caDelPop }, { k: 'regard', power: 'carthage', label: 'Carthage\'s', n: P.caDelRegard }],
    con: [{ k: 'dig', n: P.caStandDig }, { k: 'man', keys: CATO, name: 'Cato', n: P.caStandCato }, { k: 'regard', power: 'carthage', label: 'Carthage\'s', n: P.caStandRegard }],
  }),
  pg_galba: day('pg_galba', {
    motion: () => 'The tribune Libo has a bill to try Servius Galba, who cut down the Lusitanians after they surrendered to him on his promise of land, and old Cato will speak for it. It goes to the people this month.',
    outcome: 'Galba carries his little sons before the people in tears, and the bill fails.',
    said: ['pgGalba', 'c', 'a'],
    pro: [{ k: 'dig', n: P.gaCondDig }, { k: 'man', keys: CATO, name: 'Cato', n: P.gaCondCato }, { k: 'man', keys: GALBA, name: 'Galba', n: P.gaCondGalba }, { k: 'regard', power: 'iberians', label: 'Iberia\'s', n: P.gaCondRegard }],
    con: [{ k: 'man', keys: GALBA, name: 'Galba', n: P.gaAcqGalba }, { k: 'pop', n: P.gaAcqPop }],
  }),
});

Object.assign(EVENTS, EV);
