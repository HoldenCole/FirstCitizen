// The powers beyond Rome's frontier: kingdoms, empires and peoples, with the rulers history gives them, what they
// worship, what Rome buys from them and how they fight. Their changing state (how they feel about Rome and about you,
// how strong they are this year) lives in GameState.foreign (engine/foreignState.ts); everything here is fixed.
// Keys match POWERS in data/mapRegions.ts, so the map paints each one in its colour on the land it holds.
// Years are BC negative. A reign runs from its first year to its last; in a year two reigns share, the later one counts.
// Most powers are written in data/powersWest.ts and data/powersEast.ts, the free Greek cities and leagues in
// data/powersGraecia.ts (R471); the two here show the pattern.
import { WEST_POWERS } from './powersWest';
import { EAST_POWERS } from './powersEast';
import { GREEK_POWERS } from './powersGraecia';
import { retell, type Retold } from './histwars';
import type { GameState } from '../engine/types';

/** Rome's footing with a power in an age: how its people and its ruler stood towards the Roman people. */
export type Stance = 'ally' | 'client' | 'friend' | 'neutral' | 'wary' | 'hostile' | 'war';

export interface RulerDef {
  name: string;
  /** first and last year of the reign */
  from: number;
  to: number;
  /** the month (0 = January) of `from` in which he took the throne, where the year's news dates it: his predecessor
   *  reigns until then */
  month?: number;
  /** the month (0 = January) of `to` in which he was gone, where the year's news dates it */
  gone?: number;
  /** a few words on the ruler for the card, sourced */
  note?: string;
  /** he died late in the last year of his reign: word of it comes the January after, and the next reign is told then */
  late?: true;
  /** a queen reigning in her own right */
  queen?: boolean;
  /** R518: the year he died, where his reign did not end with his life (taken, driven out, or a magistrate's year) */
  died?: number;
  /** R518: his reign ended and he lived on, the year of his death unknown (a king led in a triumph and kept in an
   *  Italian town, one driven out who found refuge): he dies in his old age, after it */
  livedOn?: true;
  /** his own title, where it was not the realm's ('ethnarch', 'high priest') */
  title?: string;
  /** the note told otherwise where the day of a dated great war it names went otherwise in this game (Round 495) */
  retold?: Retold;
}

export interface PowerDef {
  /** a key of POWERS in data/mapRegions.ts */
  id: string;
  /** 'Parthia' */
  name: string;
  /** 'the Parthians' */
  people: string;
  kind: 'kingdom' | 'empire' | 'tribes' | 'city' | 'league';
  /** what its ruler is called: 'king', 'King of Kings', 'chief' */
  title: string;
  /** the years it stands as a power of its own (to: annexed, conquered or broken) */
  from: number;
  to?: number;
  /** spells inside from–to when Rome ruled the land itself and it had no king of its own (first and last such years) */
  gaps?: [number, number][];
  capital: { name: string; lon: number; lat: number };
  /** where its seat stood through the years, for a power whose seat moved or whose town was not yet built: each entry
   *  holds from its year until the next (the first holds before its own year too), and `capital`, the seat of its
   *  best-known years, is one of them. A name that starts "the" is a land, not a town: the map marks no town for it, and
   *  the scenes say "in" it. Read it through seatIn (Round 447). */
  seats?: [from: number, name: string, lon: number, lat: number][];
  /** in order of reign; a people with no single ruler in a year has none (its chiefs act for it) */
  rulers: RulerDef[];
  /** Rome's footing with it through the years: each entry holds from its year until the next */
  footing: [year: number, stance: Stance][];
  /** its strength through the years, 0–100, read between the dated points */
  strength: [year: number, might: number][];
  /** the Roman provinces it borders (ids in data/world.ts), for raids, envoys and trade; read them through bordersIn */
  borders: string[];
  /** the first year it borders a province, where Rome held the province before it held the land along this power
   *  (province id -> year): Transalpine Gaul was Roman from 121 BC, but it reached the Channel only in 56 BC */
  borderFrom?: Record<string, number>;
  /** the last year it borders a province, where Rome came to hold the land between (province id -> year): the Dacians
   *  faced Macedonia across Thrace and the Danube until AD 6 (borderFrom macedonia -60), when Moesia became a command of
   *  its own and stood between them (data/world.ts) */
  borderTo?: Record<string, number>;
  /** the name its armies take in Rome's wars (an enemy listed in data/world.ts) */
  warName?: string;
  /** its gods, in a phrase */
  gods: string;
  /** what Rome buys from it */
  goods: string[];
  /** how its armies fight, in a phrase */
  army: string;
  /** two or three sentences for its card */
  sketch: string;
  /** dated lines added to the sketch once their year has come (a battle, a saying), so a card never tells the future */
  lore?: { from: number; text: string; retold?: Retold }[];
}

export const POWER_DEFS: Record<string, PowerDef> = {
  ...WEST_POWERS,
  ...EAST_POWERS,
  ...GREEK_POWERS,
  numidia: {
    id: 'numidia', name: 'Numidia', people: 'the Numidians', kind: 'kingdom', title: 'king', from: -203, to: -46,
    capital: { name: 'Cirta', lon: 6.61, lat: 36.37 },
    rulers: [
      // Syphax held Cirta and all Numidia until Laelius and Masinissa took him there in 203 BC (Livy 30.12)
      { name: 'Masinissa', from: -203, to: -148, note: 'Scipio\'s friend at Zama, who rode bareback into his nineties (Polybius 36.16)',
        retold: { war: 'hannibal', chapter: 'zama', yours: 'who led the Numidian horse for {you} at Zama, and rode bareback into his nineties', other: 'Rome\'s friend against Hannibal, who rode bareback into his nineties' } },
      { name: 'Micipsa', from: -148, to: -118, note: 'Masinissa\'s son, who adopted his nephew Jugurtha and regretted it (Sallust, Jugurtha 9–10)' },
      // Micipsa left the kingdom to his sons Adherbal and Hiempsal and to Jugurtha together; Jugurtha had Hiempsal
      // murdered, the Senate's commissioners split the kingdom in 116 BC, and Cirta stayed Adherbal's until Jugurtha
      // starved it out in 112 BC (Sallust, Jugurtha 9–16, 21–26): the king at Cirta until then is Adherbal (consultant
      // review 37)
      { name: 'Adherbal', from: -118, to: -112, note: 'Micipsa\'s son, who held Cirta and the east of the kingdom after his brother Hiempsal was murdered, until his cousin Jugurtha starved Cirta out and put him to death (Sallust, Jugurtha 12–16, 21–26)' },
      { name: 'Jugurtha', from: -112, month: 9, to: -105, died: -104, note: 'who murdered his cousins Hiempsal and Adherbal, bought senators and called Rome a city for sale (Sallust, Jugurtha 12, 26, 35)' },
      { name: 'Gauda', from: -105, to: -88, note: 'Jugurtha\'s half-brother, set on the throne by Marius' },
      { name: 'Hiempsal', from: -88, to: -60, note: 'Hiempsal II, a scholar-king who wrote books in Punic (Sallust, Jugurtha 17)' },
      { name: 'Juba', from: -60, to: -46, note: 'Juba I, who destroyed Curio\'s army in 49 BC and died after Thapsus (Caesar, Civil War 2.40–42)' },
    ],
    footing: [[-203, 'ally'], [-112, 'war'], [-105, 'client'], [-49, 'hostile']],
    strength: [[-203, 45], [-150, 60], [-112, 55], [-105, 35], [-60, 45], [-46, 40]],
    borders: ['africa'], warName: 'Numidian raiders',
    gods: 'Baal Hammon and Tanit, the gods of Carthage, and the cult of their dead kings',
    goods: ['yellow marble from the quarries of Simitthus', 'horses', 'lions and leopards for the games', 'grain', 'ivory'],
    army: 'light horsemen who ride without bridles, throw their javelins and are gone; and war elephants',
    sketch: 'Masinissa\'s kingdom, Rome\'s oldest friend in Africa: horsemen, grain, and a royal house that fights over every inheritance.',
    lore: [{ from: -110, text: 'Jugurtha, leaving Rome, called it a city for sale and soon to perish, if it found a buyer.' }], // Sallust, Jugurtha 35: he left in 111 or 110 BC
  },
  parthia: {
    id: 'parthia', name: 'Parthia', people: 'the Parthians', kind: 'empire', title: 'King of Kings', from: -247, to: 224,
    capital: { name: 'Ctesiphon', lon: 44.58, lat: 33.09 },
    // Hecatompylos, "in the middle of Parthia" when Antiochus III took it in 209 BC (Polybius 10.28), "the capital of
    // the Parthians" to Pliny (Natural History 6.44), until the kings came down to the Tigris after Mithridates I took
    // Seleucia in 141 BC and wintered at Ctesiphon across the river (Strabo 16.1.16). The mark stands a little north of
    // the ruins at Shahr-e Qumis, inside the map's coarse outline of Parthyene.
    seats: [[-247, 'Hecatompylos', 54.9, 36.5], [-141, 'Ctesiphon', 44.58, 33.09]],
    // "King of Kings" is dated (R461): the Arsacids before Mithridates II were kings, and he put the title of the
    // Achaemenids on his coins only some fifteen years into his reign, about 109 BC (the drachms of his later issues,
    // BASILEOS BASILEON); Pompey still refused it to Phraates III in 64 BC (Plutarch, Pompey 38.2)
    rulers: [
      { name: 'Arsaces', from: -247, to: -217, title: 'king', note: 'the founder, whose name every later king took as a title' },
      { name: 'Arsaces II', from: -217, to: -191, title: 'king' },
      { name: 'Phriapatius', from: -191, to: -176, title: 'king' },
      { name: 'Phraates I', from: -176, to: -171, title: 'king' },
      { name: 'Mithridates I', from: -171, to: -132, title: 'king', note: 'who took Media and Babylonia from the Seleucids' },
      { name: 'Phraates II', from: -132, to: -127, title: 'king', note: 'who destroyed Antiochus VII\'s army in 129 BC' },
      { name: 'Artabanus I', from: -127, to: -124, title: 'king' },
      { name: 'Mithridates II', from: -124, to: -110, title: 'king', note: 'who avenged on the nomads of the steppe the two kings they had killed before him, and made war on the Armenians (Justin 42.2.3–6)' },
      { name: 'Mithridates II', from: -109, to: -88, note: 'the first to call himself King of Kings on his coins; his envoy Orobazus met Sulla on the Euphrates in 96 BC (Plutarch, Sulla 5)' },
      { name: 'Gotarzes I', from: -88, to: -77 },
      { name: 'Sinatruces', from: -77, to: -70 },
      { name: 'Phraates III', from: -70, to: -57, note: 'who made terms with Pompey and was murdered by his sons' },
      { name: 'Orodes II', from: -57, to: -37, note: 'whose general Surena destroyed Crassus at Carrhae (Plutarch, Crassus 21–33)',
        retold: { war: 'carrhae', chapter: 'carrhae', yours: 'whose general Surena destroyed a Roman army under {your} command at Carrhae', other: 'whose general Surena was beaten by the Romans at Carrhae' } },
      { name: 'Phraates IV', from: -37, to: -2, note: 'who beat Antony in Media and gave back Crassus\' eagles to Augustus in 20 BC' },
      { name: 'Phraataces', from: -2, to: 4, note: 'Phraates V, son of the Italian slave-girl Musa whom Augustus had sent his father' },
      { name: 'Orodes III', from: 4, to: 6, died: 6 },
      { name: 'Vonones I', from: 8, to: 12, died: 19, note: 'raised a hostage in Rome, and despised for it by his nobles (Tacitus, Annals 2.1–2)' },
      { name: 'Artabanus II', from: 12, to: 38, died: 38, note: 'who wrote to Tiberius telling him to kill himself (Suetonius, Tiberius 66)' },
      { name: 'Gotarzes II', from: 40, to: 51 },
      { name: 'Vologaeses I', from: 51, to: 78, note: 'who put his brother Tiridates on the throne of Armenia and made Nero crown him' },
      { name: 'Pacorus II', from: 78, to: 109 },
      { name: 'Osroes', from: 109, to: 129, note: 'whose capital Trajan took in AD 116' },
      { name: 'Vologaeses III', from: 129, to: 147 },
      { name: 'Vologaeses IV', from: 147, to: 191, note: 'whose war with Lucius Verus brought the plague back to Rome' },
      { name: 'Vologaeses V', from: 191, to: 208 },
      { name: 'Vologaeses VI', from: 208, to: 213 },
      { name: 'Artabanus IV', from: 213, to: 224, note: 'the last Arsacid, who beat Macrinus at Nisibis and fell to Ardashir' },
    ],
    footing: [[-247, 'neutral'], [-96, 'friend'], [-66, 'wary'], [-54, 'war'], [-52, 'hostile'], [-36, 'war'], [-33, 'hostile'], [-20, 'friend'], [35, 'wary'], [37, 'friend'],
      [58, 'war'], [63, 'friend'], [114, 'war'], [117, 'wary'], [161, 'war'], [166, 'wary'], [195, 'war'], [199, 'hostile'], [216, 'war'], [218, 'hostile']],
    strength: [[-247, 20], [-141, 55], [-100, 60], [-53, 75], [-20, 60], [60, 60], [116, 35], [130, 50], [165, 40], [198, 35], [224, 30]],
    // Rome met them on the Euphrates once Pompey made Syria a province, 64 BC (Appian, Syrian Wars 49–50; Strabo 16.1.28:
    // "the Euphrates and the land beyond it are the boundary of the Parthian empire"): the border counts from the
    // province's own first year (data/world.ts), so it needs no borderFrom. Cilicia never touched them: Syria and
    // Commagene lay between (Strabo 16.2.3).
    borders: ['syria'], warName: 'Parthian raiders',
    gods: 'Ahura Mazda and the sacred fires of the magi, beside the gods of every people the Arsacids rule',
    goods: ['silk passed west from the Seres', 'pepper and spices from India', 'pearls from the Gulf', 'embroidered Babylonian coverlets'],
    army: 'mailed lancers on armoured horses and clouds of horse archers, with camel trains to keep their quivers full',
    sketch: 'The Arsacid kings rose among the horsemen east of the Caspian, and fight as horsemen still: mailed lancers on armoured horses, and mounted archers who shoot as they ride away.',
    lore: [
      { from: -141, text: 'Since Mithridates took Babylonia from the Seleucids, they rule from the Euphrates to the Indus.' },
      { from: -53, text: 'They destroyed Crassus at Carrhae and carried off his eagles.', // Plutarch, Crassus 31
        retold: { war: 'carrhae', chapter: 'carrhae', yours: 'They destroyed a Roman army under {your} command at Carrhae and carried off its eagles.', other: 'A Roman army beat them at Carrhae, and the eagles stayed with the legions.' } },
      { from: -20, text: 'Augustus won the eagles back by treaty, and Rome hailed it as a victory.' }, // Res Gestae 29
      { from: 14, text: 'An emperor is not safe until he has had his war with Parthia, or a peace that looks like a victory.' },
    ],
  },
};

/** The ruler of a power in a year: the last whose reign covers it (none for a people without a king that year). */
export function rulerIn(def: PowerDef, year: number, month = 11): RulerDef | undefined {
  let found: RulerDef | undefined;
  for (const r of def.rulers) if (r.from <= year && year <= r.to && !(r.from === year && (r.month ?? 0) > month) && !(r.to === year && (r.gone ?? 12) <= month)) found = r;
  return found;
}

/** Where a power's seat stood in a year (its `seats`, else its capital), so a card, a letter or the map never names a
 *  town before it was built or after it fell: Hecatompylos, not Ctesiphon, while the Seleucids still held Mesopotamia. */
export function seatIn(def: PowerDef, year: number): { name: string; lon: number; lat: number } {
  if (!def.seats?.length) return def.capital;
  let at = def.seats[0];
  for (const x of def.seats) if (x[0] <= year) at = x;
  return { name: at[1], lon: at[2], lat: at[3] };
}
/** A seat with the word it takes: "at Ctesiphon", but "in the Hercynian forest". */
export const atSeat = (name: string): string => (/^the /.test(name) ? `in ${name}` : `at ${name}`);
/** Going there: "to Ctesiphon", but "into the Hercynian forest". */
export const toSeat = (name: string): string => (/^the /.test(name) ? `into ${name}` : `to ${name}`);

/** The provinces the power borders in a year: its borders, less those whose first year (borderFrom) has not come or whose
 *  last year (borderTo) has passed. Whether the province itself is Roman that year is still the caller's to ask
 *  (data/world.ts isRomanIn). */
export function bordersIn(def: PowerDef, year: number): string[] {
  return def.borders.filter((id) => (def.borderFrom?.[id] ?? -Infinity) <= year && year <= (def.borderTo?.[id] ?? Infinity));
}

/** Rome's footing with a power in a year (the first entry holds before its own year too). */
export function footingIn(def: PowerDef, year: number): Stance {
  let st: Stance = def.footing[0]?.[1] ?? 'neutral';
  for (const [y, f] of def.footing) if (y <= year) st = f;
  return st;
}

/** A power's strength in a year, read between its dated points. */
export function strengthIn(def: PowerDef, year: number): number {
  const pts = def.strength;
  if (!pts.length) return 40;
  if (year <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y0, m0] = pts[i - 1], [y1, m1] = pts[i];
    if (year <= y1) return Math.round(m0 + ((m1 - m0) * (year - y0)) / (y1 - y0));
  }
  return pts[pts.length - 1][1];
}

/** The power's sketch as a man of this year knows it: the timeless lines, then each dated line whose year has come. With
 *  the game, a line that names a day of a dated great war waits for that day and tells it as it went (Round 495). */
export const sketchIn = (def: PowerDef, year: number, s?: GameState): string =>
  [def.sketch, ...(def.lore ?? []).filter((l) => l.from <= year).map((l) => (s ? retell(s, l.text, l.retold) : l.text))].filter(Boolean).join(' ');

/** A ruler's note as this game tells it (Round 495): the day of a dated great war it names, as it went here. */
export const noteOf = (s: GameState, r: RulerDef): string | undefined => (r.note ? retell(s, r.note, r.retold) ?? r.note : undefined);

/** A city or league governed by its council and magistrates rather than a king (Carthage, Massilia, the Achaean League):
 *  its "ruler" is the general or magistrate of the year, so a new one is a new officer, not a new reign (R471). A city
 *  with a king of its own (Hiero's Syracuse, Zenobia's Palmyra) keeps a king's ways. */
export const civicPower = (def: PowerDef): boolean => (def.kind === 'city' || def.kind === 'league') && !/^(king|queen)$/i.test(def.title);

/** Does the power stand on its own in this year? */
export const powerExists = (def: PowerDef, year: number): boolean =>
  def.from <= year && (def.to === undefined || year <= def.to) && !def.gaps?.some(([a, b]) => a <= year && year <= b);
/** A power's name as a list, a card or a hover heads it in a year: its own, unless another power standing then has the
 *  same name, when each goes by its people. Spain's free peoples and the kingdom under the Caucasus are both Iberia
 *  until 19 BC; the World tab lists them as "The Iberians" and "The Iberians of the Caucasus" (R515). */
export function nameIn(def: PowerDef, year: number): string {
  const clash = Object.values(POWER_DEFS).some((o) => o.id !== def.id && o.name === def.name && powerExists(o, year));
  return clash ? def.people.charAt(0).toUpperCase() + def.people.slice(1) : def.name;
}
