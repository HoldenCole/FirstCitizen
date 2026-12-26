// What a war leaves to tell (R737): every battle of yours with its place and its men, kept beside the state of the war as it
// is saved (an older war simply has none), and what became of the men who led. Pure; the picture of it is ui/warEnd.tsx.
import type { Fight, Conquest } from '../engine/conquest/state';
import type { Result } from '../engine/conquest/rules';
import { other, placeOf, seasonAt, sideOf, war, yearAt } from '../engine/conquest/state';
import { isMade } from '../engine/conquest/factum';
import { REALLY, type Real } from '../data/conquest/really';

export interface WarDeed { turn: number; at: string; kind: Fight['kind']; won: boolean; /** you came to him */ attack: boolean; me?: string; him?: string; /** bands in the field, and bands lost, yours and his */ in: [number, number]; lost: [number, number]; taken?: boolean; gone?: 'mine' | 'his'; fell?: string }
export type Told = Conquest & { told?: WarDeed[] };
export const deedsOf = (c: Conquest): WarDeed[] => (c as Told).told ?? [];
export function remember(c: Conquest, f: Fight, r: Result, turn: number, me: string | undefined, him: string | undefined, count: [number, number]): void {
  const t = c as Told; (t.told ??= []).push({ turn, at: r.at, kind: r.kind, won: r.won, attack: f.attack, ...(me ? { me } : {}), ...(him ? { him } : {}), in: count, lost: [r.bands, r.hisBands], ...(r.taken ? { taken: true } : {}), ...(r.destroyed ? { gone: r.destroyed } : {}), ...(r.fell ? { fell: r.fell } : {}) });
  if (t.told.length > 60) t.told.shift();
}
/** the battle as one line, twelve words at the most */
export const lineOf = (c: Conquest, d: WarDeed): string => { const p = placeOf(c, d.at).name, he = d.him ?? (d.kind === 'sea' ? 'his ships' : 'the men of the place'); return d.kind === 'sea' ? `${d.won ? 'You beat his ships' : 'His ships beat you'} off ${p}` : d.kind === 'siege' ? (d.attack ? (d.won ? `You take ${p} by storm` : `You are thrown back from ${p}`) : d.won ? `You hold ${p} against ${he}` : `${d.him ?? 'He'} storms ${p}`) : `${d.won ? 'You beat' : 'You lose to'} ${he} at ${p}`; };

/** The great wars as they were, each line with what was made of the same place here (data/conquest/really.ts, R792). */
export function beside(c: Conquest): { from: string; days: (Real & { yours?: string; good?: boolean })[] } | undefined {
  const r = isMade(c.war) ? undefined : REALLY[c.war]; if (!r) return undefined;
  const told = deedsOf(c), mine = (at: string): { yours: string; good?: boolean } => {
    const l = told.filter((d) => d.at === at), d = [...l].reverse().find((x) => x.taken) ?? l[l.length - 1], o = c.towns[at]?.owner;
    // no battle there: how it stands now, against how it stood on the first day
    if (!d) { const was = war(c).places[at]?.of; return { yours: o === c.me ? (was === c.me ? 'Nobody attacked it.' : 'Taken without a battle.') : was === c.me ? 'Lost, without a battle.' : 'You did not fight there.' }; }
    const y = yearAt(c, d.turn), did = d.kind === 'sea' ? (d.won ? 'You won at sea' : 'You lost at sea') : d.kind === 'siege' ? (d.attack ? (d.won ? 'You stormed it' : 'You were thrown back') : d.won ? 'You held it' : 'It was stormed') : d.won ? 'You won' : 'You lost';
    return { yours: `${did}, ${seasonAt(c, d.turn).toLowerCase()} ${y < 0 ? `${-y} BC` : `AD ${y}`}.`, good: d.won };
  };
  return { from: r.from, days: r.days.map((x) => ({ ...x, ...(x.at ? mine(x.at) : {}) })) };
}

/** How it went with the real men. Only what is known, and dated. */
const TRUTH: Record<string, string> = {
  'Publius Scipio': 'fell in Spain, 211 BC', '-211:Publius Scipio': 'died at Liternum, his own country house, about 183 BC', Hannibal: 'took poison in Bithynia, about 183 BC', 'Hasdrubal Barca': 'fell at the Metaurus, 207 BC', Marcellus: 'fell in an ambush, 208 BC', 'Gnaeus Scipio': 'fell in Spain, 211 BC', 'Fabius Maximus': 'died old, 203 BC',
  'Julius Caesar': 'was murdered in Rome, 44 BC', Vercingetorix: 'was put to death in Rome, 46 BC', Commius: 'got away to Britain, about 50 BC', Labienus: 'fell at Munda, 45 BC', 'Titus Labienus': 'fell at Munda, 45 BC', 'Publius Crassus': 'fell at Carrhae, 53 BC', Dumnorix: 'was killed as he fled, 54 BC',
  'Cornelius Sulla': 'died in his bed near Puteoli, 78 BC', Mithridates: 'died by the sword of his guard, 63 BC', 'Lucius Lucullus': 'died in Rome, about 56 BC',
  'Pompey the Great': 'was murdered on landing in Egypt, 48 BC', 'Gaius Curio': 'fell in Africa, 49 BC', 'Mark Antony': 'fell on his own sword, 30 BC', 'Gaius Trebonius': 'was murdered at Smyrna, 43 BC', 'Decimus Brutus': 'was killed on the run, 43 BC', 'Metellus Scipio': 'killed himself at sea, 46 BC', 'Marcus Petreius': 'died in Africa, 46 BC', 'Domitius Ahenobarbus': 'fell at Pharsalus, 48 BC', 'Attius Varus': 'fell at Munda, 45 BC',
  Aurelian: 'was murdered by his officers, AD 275', Probus: 'became emperor, AD 276',
  'Gaius Duilius': 'was dictator in his old age, 231 BC', 'Gnaeus Scipio Asina': 'was taken, came home, and was consul again, 254 BC', 'Atilius Regulus': 'died a captive in Carthage, about 250 BC', 'Hannibal, son of Gisco': 'was put to death by his own men, 258 BC',
  'Marcus Crassus': 'fell at Carrhae, 53 BC', Spartacus: 'fell in battle, 71 BC', Crixus: 'fell by Mount Garganus, 72 BC', Gannicus: 'fell in Lucania, 71 BC', Castus: 'fell in Lucania, 71 BC',
  Octavian: 'died at Nola as Augustus, AD 14', 'Marcus Agrippa': 'died in Campania, 12 BC', 'Cornelius Gallus': 'killed himself in disgrace, 26 BC', 'Canidius Crassus': 'was put to death, 30 BC', '-47:Domitius Ahenobarbus': 'went over to Octavian and died, 31 BC',
  'Antonius Primus': 'was still living in Tolosa, about AD 95', 'Cornelius Fuscus': 'fell in Dacia, about AD 86', 'Fabius Valens': 'was put to death at Urbinum, AD 69', 'Caecina Alienus': 'was killed as he left Titus\' table, AD 79', 'Lucius Vitellius': 'was put to death, AD 69', 'Dillius Vocula': 'was murdered at Novaesium, AD 70',
  Trajan: 'died at Selinus in Cilicia, AD 117', Decebalus: 'killed himself as he was overtaken, AD 106', 'Lusius Quietus': 'was put to death, AD 118', 'Licinius Sura': 'died in Rome, about AD 108', 'Pompeius Longinus': 'took poison to leave Trajan\'s hands free, AD 105', Hadrian: 'died at Baiae as emperor, AD 138',
};
/** Two men had one name, father and son: the year in which the war began says which, for a war of his own making has no name to go by (R787). */
const LATER: Record<string, number> = { 'Publius Scipio': -211, 'Domitius Ahenobarbus': -47 };
export const truthOf = (began: number, name: string): string | undefined => (began >= (LATER[name] ?? Infinity) ? TRUTH[`${LATER[name]}:${name}`] : undefined) ?? TRUTH[name];
export interface Fate { name: string; mine: boolean; general: boolean; /** how it went in this war */ here: string; /** how it went with the real man */ truth?: string }
/** What became of those who led: both generals first, then whoever fought a battle or leads an army still. */
export function fates(c: Conquest): Fate[] {
  const told = deedsOf(c), out: Fate[] = [], bands = (n: number) => `${n} ${n === 1 ? 'band' : 'bands'}`;
  for (const mine of [true, false]) {
    const s = sideOf(c, mine ? c.me : other(c.me)), names = [...new Set([s.general.name, ...c.armies.filter((a) => (a.side === c.me) === mine).map((a) => a.chief.name), ...told.map((d) => (mine ? d.me : d.him)).filter((x): x is string => !!x && !/^A /.test(x))])];
    for (const name of names) {
      const away = name === s.general.name && !c.armies.some((a) => a.chief.name === name) && !told.some((d) => d.me === name || d.him === name || d.fell === name);
      if (away && names.length > 1 && (s.general.from ?? -999) <= yearAt(c)) continue; // he was never in it: the war was made with other men (R767)
      const army = c.armies.find((a) => (a.side === c.me) === mine && a.chief.name === name), fell = told.find((d) => d.fell === name), end = [...told].reverse().find((d) => (mine ? d.me : d.him) === name && d.gone === (mine ? 'mine' : 'his')), last = [...told].reverse().find((d) => (mine ? d.me : d.him) === name);
      const here = fell ? `fell at ${placeOf(c, fell.at).name}, turn ${fell.turn}` : army ? `at ${placeOf(c, army.at).name} with ${bands(army.units.length)}` : end ? `lost his army at ${placeOf(c, end.at).name}, turn ${end.turn}` : last ? `last seen at ${placeOf(c, last.at).name}, turn ${last.turn}` : away && (s.general.from ?? -999) > yearAt(c) ? 'was not sent there yet' : 'has no army left';
      out.push({ name, mine, general: name === s.general.name, here, ...(truthOf(yearAt(c, 1), name) ? { truth: truthOf(yearAt(c, 1), name) } : {}) });
    }
  }
  return out;
}
