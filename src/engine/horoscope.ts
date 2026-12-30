// A son's horoscope. Romans of every rank had their sons' charts cast: Nigidius Figulus is said to have read
// Octavian's at his birth and cried that the master of the world was born; Thrasyllus cast charts for Tiberius. But
// a chart that promised a boy greatness was dangerous to keep: under the emperors, to consult the stars about who
// would rule was treason (maiestas), and an informer who found such a chart in your house had his case made.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { reigningPrinceps } from './court';
import { exileNpc } from './courts';
import * as fx from './effects';

/** The famous astrologers in their own years: Nigidius Figulus, exiled in 46 BC (Suetonius, Augustus 94); Thrasyllus,
 *  Tiberius' man, dead in AD 36 (Tacitus, Annals 6.20-21; Dio 58.27); Balbillus under Claudius, Nero and Vespasian;
 *  Ptolemaeus and Seleucus, who read Otho's stars (Tacitus, Histories 1.22; Suetonius, Otho 4). */
const ASTROLOGERS: [string, number, number][] = [['Nigidius', -65, -47], ['Thrasyllus', 2, 36], ['Balbillus', 41, 79], ['Ptolemaeus', 60, 70], ['Seleucus', 60, 79]];
/** In other years a Chaldaean of no name that has lasted. One throw of the dice, as before. */
const PLAIN = ['Berosas', 'Diodorus', 'Apollonius', 'Artemidorus', 'Zenodotus'];
export function astrologer(s: GameState): string {
  const now = ASTROLOGERS.filter(([, a, b]) => s.year >= a && s.year <= b).map(([n]) => n);
  return pick(s, now.length ? now : PLAIN);
}
const famous = (s: GameState, n: string): boolean => ASTROLOGERS.some(([x, a, b]) => x === n && s.year >= a && s.year <= b + 1);
export const FORGET = 5_000;
const sonsUnder = (s: GameState, n: number): Person[] => Object.values(s.people).filter((p) => p.fatherId === s.playerId && p.alive && p.gender === 'm' && age(s, p) <= n);
const wifeOf = (s: GameState): Person | undefined => { const w = s.people[player(s).spouseId ?? '']; return w?.alive && w.gender === 'f' ? w : undefined; };
const caesar = (s: GameState) => (s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined);
export const FOUND = 0.02;
/** a boy goes abroad to his studies no earlier */
export const ABROAD_AGE = 12;

export function horoscopeMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  // the chart in the strongbox: under a Caesar, one day a slave or a freedman sells it. The yearly roll is made in
  // July whatever else is happening, and the scene waits for the first free month, so the odds shown are the odds.
  const kept = s.sflags.horoscopeOf;
  if (kept) {
    const boy = s.people[kept];
    if (!boy?.alive) { delete s.sflags.horoscopeOf; delete s.flags.horoscopeDue; return; }
    if (caesar(s) && s.month === 6 && !s.flags.horoscopeDue && chance(s, FOUND * 12)) s.flags.horoscopeDue = 1;
    if (s.flags.horoscopeDue && !s.pending.length) { delete s.flags.horoscopeDue; s.pending.push({ eventId: 'horoscope_found', ctx: { sid: kept } }); }
    return;
  }
  if (s.pending.length) return;
  if (s.flags.horoscopeSeen) return;
  const sons = sonsUnder(s, 2);
  if (sons.length && chance(s, 0.03)) { s.flags.horoscopeSeen = 1; s.pending.push({ eventId: 'horoscope_cast', ctx: { sid: pick(s, sons).id, who: astrologer(s) } }); }
}

const EV: Record<string, EventDef> = {
  horoscope_cast: {
    id: 'horoscope_cast', image: '✨', title: (_s, c) => `${c.who} Reads the Stars`,
    text: (s, c) => { const b = s.people[String(c.sid)]; const w = wifeOf(s); return `${w ? `${shortName(w)} has` : 'Your household has'} paid ${c.who}, ${famous(s, String(c.who)) ? 'the most famous astrologer in Rome' : 'a Chaldaean with a great name in the better houses'}, to cast the chart of little ${b ? b.praenomen : 'your son'}. He bends over his tables for an hour, then goes very pale and asks to speak with you alone. "Saturn, Jupiter, the Sun at the midheaven. I have cast such a chart once before. This boy will be master of the world."\n\nIt is either nonsense or treason. ${s.era === 'principate' ? 'Men have died for owning less.' : 'In the Republic it is merely dangerous to repeat.'}`; },
    valid: (s, c) => !!s.people[String(c.sid)]?.alive,
    options: [
      { label: 'Keep the chart, and tell no one.', hint: (s) => `Your son's dignitas +10 (the house believes in him)${imperialNames(s) ? `; each year ${Math.round(FOUND * 12 * 100)}% that an informer finds it` : '; if one man ever rules Rome, an informer may find it'}`,
        effect: (s, c) => { const b = s.people[String(c.sid)]; b.dignitas += 10; s.sflags.horoscopeOf = b.id; return `You lock it in the strongbox with your father's will. ${shortName(b)}'s dignitas +10.`; } },
      { label: 'Burn it in front of him.', hint: (s) => (wifeOf(s) ? 'Your wife\'s opinion −10; nothing to find' : 'Nothing to find'), effect: (s, c) => { const w = wifeOf(s); if (w) addOpinion(w, -10, 'you burned her son\'s chart'); return fx.join(`The chart curls in the brazier. ${c.who} watches it go with something like relief.`, w ? `${shortName(w)} does not speak to you for a week (her opinion −10).` : ''); } },
      { label: 'Pay him to forget he ever cast it.', hint: () => `−${FORGET.toLocaleString()} denarii; nothing to find`, blocked: (s) => (s.player.money < FORGET ? 'Not enough money' : null),
        effect: (s, c) => fx.join(fx.money(s, -FORGET), `${c.who} remembers that he must have misread the tables, and takes the next ship to Alexandria.`) },
    ],
  },
  horoscope_found: {
    id: 'horoscope_found', image: '👁', title: () => 'The Chart in the Strongbox',
    text: (s, c) => { const b = s.people[String(c.sid)]; const pr = caesar(s); return `A freedman you dismissed last year has been to the Palatine. He swears that in your strongbox there is a chart, cast by an astrologer, promising that ${b ? shortName(b) : 'your son'} will rule the world. ${pr ? shortName(pr) : 'Caesar'} has consulted the stars about his own successor often enough to take such things very seriously.`; },
    valid: (s, c) => String(c.sid) !== s.playerId && !!caesar(s) && !!s.people[String(c.sid)]?.alive && s.sflags.horoscopeOf === String(c.sid),
    options: [
      { label: 'Burn it tonight and deny everything.', hint: (s) => `Intrigue check ${Math.round(fx.checkChance(s, 'intrigue', 10) * 100)}%: nothing is found; otherwise Caesar's opinion −25`,
        effect: (s) => {
          delete s.sflags.horoscopeOf;
          if (fx.roll(s, fx.checkChance(s, 'intrigue', 10))) return 'When the Guard comes at dawn, the strongbox holds a will and some mortgages. The freedman is flogged for lying.';
          const pr = caesar(s)!; addOpinion(pr, -25, 'a treasonous horoscope');
          return `The ashes are still warm in the brazier, and the freedman has a copy. Caesar's opinion −25, now ${pr.opinion}.`;
        } },
      { label: 'Take it to Caesar yourself, and laugh at it.', hint: () => "Caesar's opinion −5; dignitas −3; your son's dignitas −10 (he is marked)", effect: (s, c) => { const pr = caesar(s)!; addOpinion(pr, -5, 'a foolish horoscope'); const b = s.people[String(c.sid)]; b.dignitas = Math.max(0, b.dignitas - 10); delete s.sflags.horoscopeOf; return fx.join(`"Astrologers," you say, "promise every mother's son the world." Caesar smiles thinly and keeps the chart. Caesar's opinion −5, now ${pr.opinion}.`, fx.dignitas(s, -3)); } },
      { label: 'Send your son abroad until it is forgotten.', blocked: (s, c) => { const b = s.people[String(c.sid)]; return b && age(s, b) < ABROAD_AGE ? `He is ${age(s, b) < 1 ? 'a baby' : age(s, b) === 1 ? 'a year old' : `${age(s, b)} years old`}, too young to be sent across the sea without you.` : null; }, hint: () => "Your son lives abroad at Rhodes for 8 years (an exile in all but name: his dignitas falls by 60%); Caesar's opinion −5", effect: (s, c) => { const b = s.people[String(c.sid)]; exileNpc(s, b, 8); const pr = caesar(s)!; addOpinion(pr, -5, 'a horoscope'); delete s.sflags.horoscopeOf; return `${shortName(b)} sails for Rhodes "to study". He will be older, and safer, when he comes back. Caesar's opinion −5, now ${pr.opinion}.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
