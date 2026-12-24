// What a war leaves to tell (R737): every battle of yours with its place and its men, kept beside the state of the war as it
// is saved (an older war simply has none), and what became of the men who led. Pure; the picture of it is ui/warEnd.tsx.
import type { Fight, Conquest } from '../engine/conquest/state';
import type { Result } from '../engine/conquest/rules';
import { other, placeOf, sideOf } from '../engine/conquest/state';

export interface WarDeed { turn: number; at: string; kind: Fight['kind']; won: boolean; /** you came to him */ attack: boolean; me?: string; him?: string; /** bands in the field, and bands lost, yours and his */ in: [number, number]; lost: [number, number]; taken?: boolean; gone?: 'mine' | 'his'; fell?: string }
export type Told = Conquest & { told?: WarDeed[] };
export const deedsOf = (c: Conquest): WarDeed[] => (c as Told).told ?? [];
export function remember(c: Conquest, f: Fight, r: Result, turn: number, me: string | undefined, him: string | undefined, count: [number, number]): void {
  const t = c as Told; (t.told ??= []).push({ turn, at: r.at, kind: r.kind, won: r.won, attack: f.attack, ...(me ? { me } : {}), ...(him ? { him } : {}), in: count, lost: [r.bands, r.hisBands], ...(r.taken ? { taken: true } : {}), ...(r.destroyed ? { gone: r.destroyed } : {}), ...(r.fell ? { fell: r.fell } : {}) });
  if (t.told.length > 60) t.told.shift();
}
/** the battle as one line, twelve words at the most */
export const lineOf = (c: Conquest, d: WarDeed): string => { const p = placeOf(c, d.at).name, he = d.him ?? (d.kind === 'sea' ? 'his ships' : 'the men of the place'); return d.kind === 'sea' ? `${d.won ? 'You beat his ships' : 'His ships beat you'} off ${p}` : d.kind === 'siege' ? (d.attack ? (d.won ? `You take ${p} by storm` : `You are thrown back from ${p}`) : d.won ? `You hold ${p} against ${he}` : `${d.him ?? 'He'} storms ${p}`) : `${d.won ? 'You beat' : 'You lose to'} ${he} at ${p}`; };

/** How it went with the real men. Only what is known, and dated. */
const TRUTH: Record<string, string> = {
  'Publius Scipio': 'fell in Spain, 211 BC', Hannibal: 'took poison in Bithynia, about 183 BC', 'Hasdrubal Barca': 'fell at the Metaurus, 207 BC', Marcellus: 'fell in an ambush, 208 BC', 'Gnaeus Scipio': 'fell in Spain, 211 BC', 'Fabius Maximus': 'died old, 203 BC',
  'Julius Caesar': 'was murdered in Rome, 44 BC', Vercingetorix: 'was put to death in Rome, 46 BC', Commius: 'got away to Britain, about 50 BC', Labienus: 'fell at Munda, 45 BC', 'Titus Labienus': 'fell at Munda, 45 BC', 'Publius Crassus': 'fell at Carrhae, 53 BC', Dumnorix: 'was killed as he fled, 54 BC',
  'Cornelius Sulla': 'died in his bed near Puteoli, 78 BC', Mithridates: 'died by the sword of his guard, 63 BC', 'Lucius Lucullus': 'died in Rome, about 56 BC',
  'Pompey the Great': 'was murdered on landing in Egypt, 48 BC', 'Gaius Curio': 'fell in Africa, 49 BC', 'Mark Antony': 'fell on his own sword, 30 BC', 'Gaius Trebonius': 'was murdered at Smyrna, 43 BC', 'Decimus Brutus': 'was killed on the run, 43 BC', 'Metellus Scipio': 'killed himself at sea, 46 BC', 'Marcus Petreius': 'died in Africa, 46 BC', 'Domitius Ahenobarbus': 'fell at Pharsalus, 48 BC', 'Attius Varus': 'fell at Munda, 45 BC',
  Aurelian: 'was murdered by his officers, AD 275', Probus: 'became emperor, AD 276',
};
export interface Fate { name: string; mine: boolean; general: boolean; /** how it went in this war */ here: string; /** how it went with the real man */ truth?: string }
/** What became of those who led: both generals first, then whoever fought a battle or leads an army still. */
export function fates(c: Conquest): Fate[] {
  const told = deedsOf(c), out: Fate[] = [], bands = (n: number) => `${n} ${n === 1 ? 'band' : 'bands'}`;
  for (const mine of [true, false]) {
    const s = sideOf(c, mine ? c.me : other(c.me)), names = [...new Set([s.general.name, ...c.armies.filter((a) => (a.side === c.me) === mine).map((a) => a.chief.name), ...told.map((d) => (mine ? d.me : d.him)).filter((x): x is string => !!x && !/^A /.test(x))])];
    for (const name of names) {
      const army = c.armies.find((a) => (a.side === c.me) === mine && a.chief.name === name), fell = told.find((d) => d.fell === name), end = [...told].reverse().find((d) => (mine ? d.me : d.him) === name && d.gone === (mine ? 'mine' : 'his')), last = [...told].reverse().find((d) => (mine ? d.me : d.him) === name);
      const here = fell ? `fell at ${placeOf(c, fell.at).name}, turn ${fell.turn}` : army ? `at ${placeOf(c, army.at).name} with ${bands(army.units.length)}` : end ? `lost his army at ${placeOf(c, end.at).name}, turn ${end.turn}` : last ? `last seen at ${placeOf(c, last.at).name}, turn ${last.turn}` : 'has no army left';
      out.push({ name, mine, general: name === s.general.name, here, ...(TRUTH[name] ? { truth: TRUTH[name] } : {}) });
    }
  }
  return out;
}
