// The embassies that sue for peace (Round 448): the dated days on which the Senate heard a beaten enemy's envoys and
// the peace was made, each told once, to a senator in his seat as a scene and to anyone else in a line, and each peace
// written into the one record of engine/paxSenatus.ts that the World tab reads:
// - 203 BC: after the camps of Syphax and Hasdrubal burn and Syphax is taken, thirty elders of Carthage throw themselves
//   at Scipio's feet at Tunis and take his terms (Livy 30.16; Polybius 14.1–10); the Carthaginian envoys are lodged in
//   the public villa and heard in the temple of Bellona, outside the walls, and ask for the peace of Lutatius; asked
//   what it said, they answer that they are too young to remember; Laevinus calls them spies, Metellus would leave the
//   peace to Scipio (Livy 30.21.11–30.23). The sources differ on what the House decided (Polybius 15.1 has the peace
//   ratified), so the scene ends with the debate. It needs Hannibal's war still burning and not going badly for Rome
//   (its progress at or above the House's mark for a losing war, engine/paxSenatus.ts PAX.losing), the Metaurus won
//   and Zama not yet fought (engine/histwars.ts keeps hwc_hannibal_<chapter>);
// - 201 BC: after Zama Carthage takes Scipio's terms: ten thousand talents over fifty years, a hundred hostages between
//   fourteen and thirty, every warship but ten triremes and every elephant, no war outside Africa and none inside it
//   without Rome's leave, Masinissa's lands given back (Polybius 15.18; Livy 30.37); in Rome the consul Gnaeus Lentulus
//   wants Africa for himself (Livy 30.40.7–16, 30.43.1); Hasdrubal Haedus speaks for Carthage, and asked by what gods
//   they will swear, having broken faith with the old ones, answers "by the same gods who punish treaty-breakers so
//   hard" (Livy 30.42.11–21); every tribe votes for the peace, Scipio to grant it and bring the army home (Livy
//   30.43.2–3); the fetials sail to strike the treaty with their own flints and their own herbs (Livy 30.43.9). It needs
//   Zama won; a Zama won after its window still writes the peace (lateCarthage);
// - 196 BC: after Cynoscephalae the consul Marcus Marcellus wants the war and Macedonia kept, but the people vote for
//   peace with Philip (Polybius 18.42; Livy 33.25.4–7), and the Senate's decree frees the Greeks of Europe and Asia,
//   takes Philip's garrisons out of their towns, and makes him give up his prisoners, deserters and decked ships but
//   five and the ship of sixteen banks, and pay a thousand talents, half at once and half over ten years (Polybius
//   18.44; Livy 33.30); the Aetolians say Rome keeps the fetters of Greece, Corinth, Chalcis and Demetrias, for itself
//   (Polybius 18.45; Livy 33.31). It needs Macedon standing under Philip and at peace with Rome in this game;
// - 188 BC: the treaty with King Antiochus is sworn at Apamea: friendship for all time, every city, field and fort this
//   side of the Taurus given up, every elephant, no more than ten decked ships, twelve thousand talents of Attic silver
//   over twelve years, twenty hostages between eighteen and forty-five, changed every three years; the proconsul Gnaeus
//   Manlius swears it and sends Quintus Minucius Thermus and his own brother to take the king's oath (Polybius 21.42–43;
//   Livy 38.37–39). Told in a line to everyone and written into the record (apameaSworn): the Senate's own day with the
//   king's envoys and King Eumenes in 189 BC is engine/romeVisitors.ts vis_eumenes.
// A peace on record is struck off when Rome is at war with that people again (breakPeaces).
import type { Faction, GameState, Person, War } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome, foreignOf, rulerNow } from './foreignState';
import { chapterFought, dayName } from './histwars';
/** Where Hannibal was beaten in this game: at Zama, or on the Bagradas if Zama was lost and fought again (R524). */
const zamaAt = (s: GameState) => { const n = dayName(s, 'hannibal', 'zama'); return n.startsWith('The ') ? `on the ${n.slice(4)}` : `at ${n}`; };
const afterZama = (s: GameState) => { const n = dayName(s, 'hannibal', 'zama'); return n.startsWith('The ') ? `the ${n.slice(4)}` : n; };
import { living } from './arcs';
import { addOpinion, log, player, shortName } from './util';
import { clamp } from './rng';
import { factionName } from './factionNames';
import * as fx from './effects';
import { held, houseDay } from './litteraeCuriae';
import { PAX, breakPax, paxOf, paxPowers, writePax } from './paxSenatus';

const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The effects of each choice (the hints read these). */
export const LEGATI = {
  // 203 BC, the temple of Bellona
  laeDig: 1, laeOpt: 2, laeRegard: -10,
  metInf: 1, metMod: 2, metScipio: 6,
  lutDiff: 12, lutDig: 2, lutOpt: 1, lutFailDig: -1, lutFailStress: 2,
  // 201 BC, the peace with Carthage
  godDiff: 12, godDig: 2, godFailDig: -1, godFailStress: 2,
  lenInf: 1, lenPop: -2,
  triPop: 2, triScipio: 6,
  // 196 BC, the decree for Philip
  freeDig: 1, freePop: 1, freeRegard: 5,
  marOpt: 2, marRegard: -10,
  fetDiff: 12, fetDig: 2, fetMod: 2, fetFailStress: 2,
} as const;
const L = LEGATI;

// ————— who is there —————

/** A senator in his seat: in Rome, not in exile, not away with an army or on a post. */
const inHouse = (s: GameState): boolean => {
  const pc = player(s);
  return pc.alive && !pc.exiled && pc.senator && s.player.inRome && !s.player.command && !s.player.post && !s.player.staffPost;
};
const stands = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powerExists(POWER_DEFS[id], s.year) && !s.foreign?.[id]?.gone;
const hannibalWar = (s: GameState): War | undefined => s.world.wars.find((w) => w.hist === 'hannibal');
/** Publius Scipio, the man history sent to Africa, while he lives. */
const scipio = (s: GameState): Person | undefined => living(s, 'africanus');
/** Who won at Zama in this game: you, if you fought it (legatiMonthly keeps who did, sflags pxZamaBy); Scipio, if history's
 *  man won it and lives; else the proconsul. */
function victor(s: GameState): { name: string; you: boolean; man?: Person } {
  if (s.sflags.pxZamaBy && s.sflags.pxZamaBy === s.playerId) return { name: 'you', you: true };
  const sc = s.sflags.pxZamaBy ? undefined : scipio(s);
  return sc ? { name: shortName(sc), you: false, man: sc } : { name: 'the proconsul', you: false };
}
/** "Scipio" at Tunis in 203 BC, or "the proconsul" if he is dead in this game. */
const atTunis = (s: GameState): string => { const sc = scipio(s); return sc ? shortName(sc) : 'the proconsul'; };
/** Flamininus in Greece in 196 BC, or "the proconsul". */
const inGreece = (s: GameState): string => { const f = living(s, 'flamininus'); return f ? shortName(f) : 'the proconsul'; };

// ————— effects —————

function opinion(s: GameState, p: Person | undefined, d: number): string {
  if (!p || p.id === s.playerId) return '';
  addOpinion(p, d, 'what you said in the House');
  return `${shortName(p)}'s opinion of you ${sg(d)}`;
}
const opHint = (s: GameState, p: Person | undefined, d: number): string => (p && p.id !== s.playerId ? `${shortName(p)}'s opinion of you ${sg(d)}` : '');
/** A people's regard for you moves (while it stands). */
function regard(s: GameState, id: string, d: number): string {
  if (!stands(s, id)) return '';
  const f = foreignOf(s, id);
  const before = f.you ?? 0;
  f.you = clamp(before + d, -100, 100);
  return `${POWER_DEFS[id].name}'s regard for you ${sg(Math.round(f.you - before))}`;
}
const regardHint = (s: GameState, id: string, d: number): string => (stands(s, id) ? `${POWER_DEFS[id].name}'s regard for you ${sg(d)}` : '');
const standHint = (s: GameState, f: Faction, d: number): string => `standing with the ${factionName(s, f)} ${sg(d)}`;
const joinHint = (...parts: string[]) => parts.filter(Boolean).join('; ') || 'Nothing changes';

// ————— the days —————

type Ready = 'due' | 'wait' | 'never';
interface PaxDay {
  id: string;
  year: number;
  /** the first and the last month the day may come (0 January … 11 December) */
  month: number;
  until: number;
  /** where this game's war stands for the day: its state has come, not yet, or never will */
  ready: (s: GameState) => Ready;
  /** the peace it makes, written once whoever hears of it, with the world's line (idempotent) */
  peace?: (s: GameState) => void;
  /** the line a man not in the House hears */
  away: (s: GameState) => string;
}

/** The record of the peace of 201 BC, and its line (Polybius 15.18; Livy 30.37). */
function carthagePeace(s: GameState): void {
  if (paxOf(s, 'carthage')) return;
  const v = victor(s);
  writePax(s, 'carthage', 'granted', 'the war with Hannibal', '10,000 talents over 50 years, 100 hostages, every warship but 10 and every elephant handed over, and no war without Rome\'s leave');
  log(s, `PEACE: Carthage has taken the terms ${v.name} set after ${afterZama(s)}: 10,000 talents of silver over 50 years, 100 hostages between 14 and 30 years old, every warship but 10 triremes and every elephant handed over, King Masinissa's lands given back, and no war outside Africa, nor inside it without the leave of the Roman people.`, 'war');
}

/** M. Valerius Laevinus, consul of 210 BC, can speak in the House: not if the game has buried him. */
const laevinus = (s: GameState): boolean => {
  const men = Object.values(s.people).filter((p) => p.nomen === 'Valerius' && p.cognomen === 'Laevinus' && p.praenomen === 'Marcus');
  return !men.length || men.some((p) => p.alive && !p.exiled);
};

export const PAX_DAYS: PaxDay[] = [
  // Livy 30.16, 30.21.11–30.23
  { id: 'pax_bellona', year: -203, month: 8, until: 11,
    ready: (s) => {
      const war = hannibalWar(s);
      if (!war || !stands(s, 'carthage') || chapterFought(s, 'hannibal', 'zama') || s.sflags.hwc_hannibal_metaurus === 'lost') return 'never';
      return s.sflags.hwc_hannibal_metaurus === 'won' && war.progress >= PAX.losing ? 'due' : 'wait';
    },
    away: (s) => 'Envoys from Carthage have been heard by the Senate in the temple of Bellona, outside the walls. They asked for the peace Lutatius made with their fathers and laid the whole war on Hannibal; asked what that treaty said, they answered that they were too young to remember. ' + (laevinus(s) ? 'Valerius Laevinus' : 'One old consular') + ' called them spies, not envoys; Caecilius Metellus would leave the peace to the man at the gates of Carthage.' },
  // Polybius 15.18; Livy 30.37, 30.40–43
  { id: 'pax_fetiales', year: -201, month: 3, until: 9,
    ready: (s) => (hannibalWar(s) ? 'wait' : s.sflags.hwc_hannibal_zama === 'won' ? 'due' : 'never'),
    peace: carthagePeace,
    away: (s) => `Every tribe has voted that the Senate make peace with Carthage, and that ${victor(s).name} grant it and bring the army home; the consul Lentulus, who wanted Africa for himself, held out to the last. The fetial priests sail for Africa with their own flints and their own sacred herbs, to strike the treaty by the old rite.` },
  // Polybius 18.42, 18.44–45; Livy 33.25, 33.30–31
  { id: 'pax_isthmia', year: -196, month: 1, until: 5,
    ready: (s) => (stands(s, 'macedon') && /Philip/.test(rulerNow(s, 'macedon') ?? '') && !atWarWithRome(s, 'macedon') ? 'due' : 'never'),
    peace: (s) => {
      if (paxOf(s, 'macedon')) return;
      writePax(s, 'macedon', 'granted', 'the war with Philip', 'the Greeks free and his garrisons withdrawn, every decked ship but 5 handed over, and 1,000 talents');
      log(s, 'PEACE: the Senate has decreed the peace with King Philip of Macedon. Every Greek in Europe and Asia is to be free, and his garrisons withdrawn before the Isthmian games; he returns all prisoners and deserters, gives up every decked ship but 5 and his great ship of 16 banks, and pays 1,000 talents, half now and half over 10 years.', 'war');
    },
    away: (s) => `The people have voted for the peace with King Philip, though the consul Marcellus wanted the war and Macedonia for himself, and ten commissioners sail with the Senate's decree to ${inGreece(s)} in Greece. The Aetolians say Rome means only to change the fetters of Greece, Corinth, Chalcis and Demetrias, for its own.` },
];

// ————— the month —————

/** The peace of a day in the House, written and told once. */
function makePeace(s: GameState, id: string): void {
  delete s.flags[`paxDue_${id}`];
  PAX_DAYS.find((d) => d.id === id)?.peace?.(s);
}

/** A peace on record is struck off when Rome is at war with that people again. */
function breakPeaces(s: GameState): void {
  for (const id of paxPowers(s)) if (atWarWithRome(s, id)) breakPax(s, id);
}

/** Zama won after the day of 201 BC had passed (a war that ran late, ended by its date in October 200 BC: engine/
 *  histwars.ts): the peace is made all the same, told in its line. */
function lateCarthage(s: GameState): void {
  if (s.flags.pax_fetiales === undefined || paxOf(s, 'carthage') || s.year > -199 || hannibalWar(s)) return;
  if (s.sflags.hwc_hannibal_zama === 'won') carthagePeace(s);
}

/** The early summer of 188 BC: the treaty with King Antiochus sworn at Apamea (Polybius 21.42–43; Livy 38.37–39),
 *  told in a line to everyone and written into the record, while the king beaten at Magnesia reigns and this game has
 *  no war of Rome's with him burning. */
function apameaSworn(s: GameState): void {
  if (s.year !== -188 || s.month < 5 || s.flags.paxApamea !== undefined) return;
  s.flags.paxApamea = s.year;
  if (!stands(s, 'seleucids') || !/Antiochus/.test(rulerNow(s, 'seleucids') ?? '') || atWarWithRome(s, 'seleucids') || paxOf(s, 'seleucids')) return;
  writePax(s, 'seleucids', 'granted', 'the war with Antiochus', '12,000 talents over 12 years, the land this side of the Taurus given up, every elephant and every warship but 10 handed over, and 20 hostages');
  log(s, 'PEACE: the proconsul Gnaeus Manlius has sworn the treaty with King Antiochus at Apamea, and sent Quintus Minucius Thermus and his own brother Lucius to take the king\'s oath: friendship with the Roman people for all time; every city, field and fort this side of the Taurus given up; every elephant handed over and none kept; no more than 10 decked ships, and none to sail west of the Calycadnus; 12,000 talents of the best Attic silver over 12 years; and 20 hostages between 18 and 45 years old, changed every 3 years.', 'war');
}

/** Each month: a peace broken by a new war is struck off; the man who won at Zama is remembered; a day due this month
 *  comes to a senator in the House as a scene (unless the month is crowded) or is told in a line to anyone else. The
 *  peace is written when the day is told, or when the scene is answered: not before the House has debated it. */
export function legatiMonthly(s: GameState): void {
  if (s.gameOver) return;
  breakPeaces(s);
  if (s.sflags.hwc_hannibal_zama === 'won' && s.sflags.pxZamaBy === undefined) s.sflags.pxZamaBy = s.sflags.hwy_hannibal_zama === '1' ? s.playerId : '';
  for (const d of PAX_DAYS) {
    if (s.flags[d.id] !== undefined) {
      // the scene lapsed without an answer (he left Rome): the House made the peace without him
      if (s.flags[`paxDue_${d.id}`] && !s.pending.some((e) => e.eventId === d.id)) makePeace(s, d.id);
      continue;
    }
    if (!held(s, d.id) && !(s.year === d.year && s.month >= d.month)) continue;
    const last = d.year * 12 + d.until;
    const r = d.ready(s);
    if (r === 'never' || (r === 'wait' && s.year * 12 + s.month >= last)) { s.flags[d.id] = s.year; delete s.flags[`lcWait_${d.id}`]; continue; }
    if (r === 'wait') continue;
    const way = houseDay(s, d.id, inHouse(s), last);
    if (way === 'wait') continue;
    s.flags[d.id] = s.year;
    if (way === 'scene') { s.pending.push({ eventId: d.id, ctx: {} }); if (d.peace) s.flags[`paxDue_${d.id}`] = 1; }
    else { d.peace?.(s); log(s, d.away(s), 'world'); }
  }
  lateCarthage(s);
  apameaSworn(s);
}

// ————— the scenes —————

const EV: Record<string, EventDef> = {
  pax_bellona: {
    id: 'pax_bellona', image: '🏛', title: () => 'Envoys in the Temple of Bellona',
    valid: (s) => !!hannibalWar(s) && !chapterFought(s, 'hannibal', 'zama') && inHouse(s),
    text: (s) => `Thirty of the elders of Carthage have thrown themselves at ${atTunis(s)}'s feet in his camp at Tunis, as men do before kings in the East their fathers came from, and laid the whole war on Hannibal and his faction. ${atTunis(s) === 'the proconsul' ? 'The proconsul' : atTunis(s)} gave them his terms: prisoners, deserters and runaways handed back; their armies called home from Italy and Gaul; Spain given up, and every island between Italy and Africa; every warship but twenty surrendered; five hundred thousand measures of wheat and three hundred thousand of barley for his army. Carthage took them, and sent envoys to Rome.\n\nThe envoys of an enemy do not come inside the walls. They are lodged in the public villa on the Campus Martius, and the Senate hears them in the temple of Bellona. They ask for the peace Lutatius made with their fathers, no more and no less: Hannibal, they say, crossed the Ebro and the Alps without their city's leave. An old senator asks them what the treaty of Lutatius said. They answer that they are too young to remember.\n\nMarcus Valerius Laevinus, who has been consul, is on his feet: these men came as spies, not envoys, and should be marched to their ships under guard. Quintus Caecilius Metellus, consul three years ago, answers that no man alive can judge better than the one at the gates of Carthage whether they mean it.`,
    options: [
      { label: 'Rise with Laevinus: march them to their ships under guard.', labelFn: (s) => (laevinus(s) ? 'Rise with Laevinus: march them to their ships under guard.' : 'Rise with the old consulars: march them to their ships under guard.'), hint: (s) => joinHint(`Dignitas +${L.laeDig}`, standHint(s, 'optimates', L.laeOpt), regardHint(s, 'carthage', L.laeRegard)),
        effect: (s) => fx.join('They come to the House of the Roman people to lie, you say, as their city lied at Saguntum. The older men growl agreement, and in Carthage they will hear your name with his', fx.dignitas(s, L.laeDig), fx.standing(s, 'optimates', L.laeOpt), regard(s, 'carthage', L.laeRegard)) },
      { label: 'Rise with Metellus: the peace is for the man at the gates of Carthage.', hint: (s) => joinHint(`Influence +${L.metInf}`, standHint(s, 'moderates', L.metMod), opHint(s, scipio(s), L.metScipio)),
        effect: (s) => fx.join(`Rome has a general at the gates of Carthage who has beaten them in the field, you say: let him judge what their elders' knees are worth. ${scipio(s) ? `${shortName(scipio(s)!)} will hear of it from his friends in the House` : 'His friends in the House nod'}`, fx.influence(s, L.metInf), fx.standing(s, 'moderates', L.metMod), opinion(s, scipio(s), L.metScipio)) },
      { label: 'Recite the treaty of Lutatius to them, clause by clause.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', L.lutDiff))}: Dignitas +${L.lutDig}, ${standHint(s, 'optimates', L.lutOpt)}; otherwise Dignitas ${sg(L.lutFailDig)}, Stress +${L.lutFailStress}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'learning', L.lutDiff))
          ? fx.join('Sicily given up, you remind the young men, and every island between Sicily and Italy; their prisoners handed back without ransom; three thousand two hundred talents in ten years. Their fathers remembered it well enough to swear to it. The envoys look at the floor, and the House laughs at them, not at you', fx.dignitas(s, L.lutDig), fx.standing(s, 'optimates', L.lutOpt))
          : fx.join('You begin well, and lose the sum: was it two thousand two hundred talents, or three thousand two hundred, and in twenty years or in ten? An old senator who sat in this House when it was sworn puts you right, and the envoys, who are too young to remember, smile', fx.dignitas(s, L.lutFailDig), fx.stress(s, L.lutFailStress))) },
    ],
  },
  pax_fetiales: {
    id: 'pax_fetiales', image: '📜', title: () => 'The Peace with Carthage',
    valid: (s) => inHouse(s),
    text: (s) => {
      const v = victor(s);
      const won = v.you ? `You beat Hannibal ${zamaAt(s)}, and Carthage has taken the terms you set` : v.man ? `${v.name} has beaten Hannibal ${zamaAt(s)}, and Carthage has taken the terms he set` : `Hannibal has been beaten ${zamaAt(s)}, and Carthage has taken the proconsul's terms`;
      return `${won}: ten thousand talents of silver over fifty years; a hundred hostages between fourteen and thirty, chosen by the Roman general; every warship but ten triremes, and every elephant, handed over; no war outside Africa, and none inside it without the leave of the Roman people; and to King Masinissa every house, field and town that was ever his or his fathers'. Its envoys have come to Rome to ask the Senate and the people to ratify them.\n\nTheir spokesman is Hasdrubal, whom the Carthaginians call the Kid, who was always for peace and against the house of Barca. He makes no excuses. A few men led his city astray, he says, and Rome's glory will be the greater for its mercy.\n\nThe consul Gnaeus Cornelius Lentulus wants Africa as his province and the honour of ending the war, and will hear of no peace he has not made. The tribunes Quintus Minucius Thermus and Manius Acilius Glabrio are ready to put the question to the people.`;
    },
    options: [
      { label: 'Ask Hasdrubal by what gods Carthage will swear, having broken faith with the old ones.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', L.godDiff))}: Dignitas +${L.godDig}; otherwise Dignitas ${sg(L.godFailDig)}, Stress +${L.godFailStress}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', L.godDiff))
          ? fx.join('"By the same gods," Hasdrubal answers, "who punish so hard those who break their treaties." The House murmurs at the answer, and remembers who drew it out of him. Every tribe votes for the peace', fx.dignitas(s, L.godDig))
          : fx.join('"By the same gods," Hasdrubal answers, "who punish so hard those who break their treaties." The House likes the answer better than the question, and the laugh is his. Every tribe votes for the peace', fx.dignitas(s, L.godFailDig), fx.stress(s, L.godFailStress))) },
      { label: 'Stand with the consul Lentulus: let him finish Carthage.', hint: () => `Influence +${L.lenInf}; Popularity ${sg(L.lenPop)}`,
        effect: (s) => fx.join('Carthage on its knees today, you say, will be Carthage in arms in twenty years, and the consul is ready to sail. Lentulus thanks you warmly. The tribunes take the question to the people all the same, and every tribe votes for the peace', fx.influence(s, L.lenInf), fx.popularity(s, L.lenPop)) },
      { label: 'Move that the people be asked, and that the man who won at Zama make the peace.', hint: (s) => joinHint(`Popularity +${L.triPop}`, opHint(s, victor(s).man, L.triScipio)),
        effect: (s) => { const v = victor(s); return fx.join(`Let the people say whether they want peace, you say, and let the man who beat Hannibal give it. The tribunes put the question that week: every tribe votes that the Senate make the peace, and that ${v.name} grant it and bring the army home`, fx.popularity(s, L.triPop), opinion(s, v.man, L.triScipio)); } },
    ],
  },
  pax_isthmia: {
    id: 'pax_isthmia', image: '🤝', title: () => 'The Decree for King Philip',
    valid: (s) => stands(s, 'macedon') && inHouse(s),
    text: (s) => `${inGreece(s) === 'the proconsul' ? 'The proconsul in Greece' : inGreece(s)} has beaten King Philip of Macedon at Cynoscephalae, and the king's envoys have come to Rome. The consul Marcus Claudius Marcellus, who would like Macedonia for his own province and the war with it, tells the House the king will break any peace the moment the legions sail.\n\nThe decree the fathers are framing runs as follows. Every Greek, in Europe and in Asia, is to be free and live under his own laws; the towns Philip holds are to be handed over before the Isthmian games, and his garrisons withdrawn from Euromus, Pedasa, Bargylia and Iasus, from Abydos, Thasos, Myrina and Perinthus. He is to return all prisoners and deserters, give up every decked ship but five and his great ship of sixteen banks, and pay a thousand talents, half now and half over ten years. Ten commissioners will carry it to Greece.\n\nAnd the Aetolians are saying already that Rome means only to change the fetters of Greece, Corinth, Chalcis and Demetrias, for its own.`,
    options: [
      { label: 'Vote for the peace, and the freedom of the Greeks.', hint: (s) => joinHint(`Dignitas +${L.freeDig}`, `Popularity +${L.freePop}`, regardHint(s, 'macedon', L.freeRegard)),
        effect: (s) => fx.join('A thousand talents and a free Greece, you say, are worth more than one consul\'s triumph. The people vote for the peace, and the ten commissioners sail with the decree', fx.dignitas(s, L.freeDig), fx.popularity(s, L.freePop), regard(s, 'macedon', L.freeRegard)) },
      { label: 'Speak with the consul Marcellus: keep the war until Philip is broken.', hint: (s) => joinHint(standHint(s, 'optimates', L.marOpt), regardHint(s, 'macedon', L.marRegard)),
        effect: (s) => fx.join('A king who swore an oath to Hannibal in Rome\'s worst year, you say, will swear anything. Marcellus nods at every word. The people vote for the peace all the same, and in Pella a secretary writes your name down', fx.standing(s, 'optimates', L.marOpt), regard(s, 'macedon', L.marRegard)) },
      { label: 'Move that the fetters of Greece be given up too: Corinth, Chalcis and Demetrias.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', L.fetDiff))}: Dignitas +${L.fetDig}, ${standHint(s, 'moderates', L.fetMod)}; otherwise Stress +${L.fetFailStress}`,
        effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', L.fetDiff))
          ? fx.join('A free Greece means Corinth too, you say, or the Aetolians are right and Rome has only changed the masters. The fathers send the commissioners off with your words in their ears; Corinth, men say, will go back to the Achaeans', fx.dignitas(s, L.fetDig), fx.standing(s, 'moderates', L.fetMod))
          : fx.join('The House hears you out, and then hears the older men: King Antiochus is in Asia with an army and his eyes on Europe, and the fetters are what keep him out of Greece. The garrisons stay for now, and the Aetolians will quote you', fx.stress(s, L.fetFailStress))) },
    ],
  },
};
// the peace a day makes is decreed once the House has spoken: whatever he said, the people vote for it
for (const d of PAX_DAYS) if (d.peace) for (const o of EV[d.id].options) {
  const said = o.effect;
  o.effect = (s, c) => { const out = said(s, c); makePeace(s, d.id); return out; };
}
Object.assign(EVENTS, EV);
