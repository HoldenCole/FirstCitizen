// The old quarrels between the powers beyond the frontier, which flare into wars of their own (engine/foreignWars.ts).
// Rome is not a party: a king who is losing may beg the Senate's help. Each quarrel runs only in the years history
// gives it, and only while both powers stand (data/powers.ts). The great dated turns of these quarrels (Babylon
// taken in 141 BC, Antiochus VII killed in 129) are told as world news (data/foreignNews.ts); these are the wars
// around them.

export interface RivalryDef {
  id: string;
  a: string;
  b: string;
  /** the years in which the quarrel can flare into war (BC negative) */
  from: number;
  to: number;
  /** chance a year that it flares, while both stand and are at peace with each other */
  chance: number;
  /** what they fight over, for the news ("over Coele-Syria") */
  over: string;
  /** where history tells it */
  source: string;
}

export const RIVALRIES: RivalryDef[] = [
  { id: 'syria_egypt', a: 'seleucids', b: 'ptolemies', from: -218, to: -100, chance: 0.1, over: 'Coele-Syria and the cities of the Phoenician coast',
    source: 'Polybius 5.79-86 (Raphia, 217 BC), 16.18-19 (Panium, 200 BC); Livy 45.12 (Eleusis, 168 BC)' },
  { id: 'syria_parthia', a: 'seleucids', b: 'parthia', from: -218, to: -129, chance: 0.08, over: 'Media and the road to Babylon',
    source: 'Polybius 10.27-31 (Antiochus III in the East, 209 BC); Justin 36.1, 38.9-10 (Demetrius II, Antiochus VII)' },
  { id: 'pergamon_bithynia', a: 'pergamon', b: 'bithynia', from: -208, to: -154, chance: 0.07, over: 'the lands along the Hellespont',
    source: 'Polybius 32.15, 33.1, 33.12-13 (Prusias II against Attalus II, 156-154 BC); Livy 39.51 (Hannibal at Prusias\' court)' },
  { id: 'pergamon_galatia', a: 'pergamon', b: 'galatians', from: -218, to: -160, chance: 0.06, over: 'the plunder of the Ionian cities',
    source: 'Polybius 30.1-3, 30.30; Livy 45.19 (Eumenes II\'s Galatian war, 168-166 BC)' },
  { id: 'macedon_pergamon', a: 'macedon', b: 'pergamon', from: -218, to: -197, chance: 0.07, over: 'the islands and the coasts of Asia',
    source: 'Polybius 16.2-9 (Chios and Lade, 201 BC)' },
  { id: 'numidia_carthage', a: 'numidia', b: 'carthage', from: -201, to: -149, chance: 0.12, over: 'the Emporia and the Great Plains',
    source: 'Livy 34.62 (the Emporia, 193 BC); Appian Pun. 68-73 (the war of 150 BC)' },
  { id: 'pontus_cappadocia', a: 'pontus', b: 'cappadocia', from: -116, to: -64, chance: 0.1, over: 'the throne of Cappadocia',
    source: 'Justin 38.1-2 (Ariarathes VI murdered, 116 BC); Appian Mith. 10, 15 (Ariobarzanes driven out)' },
  { id: 'pontus_bithynia', a: 'pontus', b: 'bithynia', from: -100, to: -74, chance: 0.1, over: 'Paphlagonia and the Bithynian throne',
    source: 'Appian Mith. 10-19 (Nicomedes IV driven out, 90 and 88 BC; his raid into Pontus, 89 BC)' },
  { id: 'armenia_parthia', a: 'armenia', b: 'parthia', from: -95, to: 224, chance: 0.08, over: 'the throne of Armenia and the seventy valleys',
    source: 'Strabo 11.14.15 (Tigranes and the seventy valleys); Plutarch Lucullus 21; Tacitus Ann. 12.50 (Vologases and Tiridates, AD 52)' },
  { id: 'germans_gauls', a: 'germans', b: 'gauls', from: -72, to: -58, chance: 0.12, over: 'the lands of the Sequani and the Aedui',
    source: 'Caesar BG 1.31 (Ariovistus called in by the Sequani; Magetobriga)' },
  { id: 'dacia_celts', a: 'dacians', b: 'celts', from: -70, to: -44, chance: 0.08, over: 'the plains of the middle Danube',
    source: 'Strabo 7.3.11, 7.5.2 (Burebista destroys the Boii and the Taurisci)' },
  { id: 'nabataea_judaea', a: 'nabataeans', b: 'judaea', from: -100, to: 44, chance: 0.07, over: 'the lands east of the Jordan',
    source: 'Josephus AJ 13.375 (Jannaeus beaten by Obodas), 14.19-21 (Aretas III before Jerusalem, 65 BC), 15.108-160 (Herod\'s Arabian war), 18.113-115 (Aretas IV beats Herod Antipas, AD 36)' },
  { id: 'iberia_armenia', a: 'caucasus', b: 'armenia', from: 35, to: 60, chance: 0.08, over: 'the throne of Armenia',
    source: 'Tacitus Ann. 6.32-35 (Pharasmanes puts his brother on the Armenian throne, AD 35), 12.44-51 (Radamistus, AD 51)' },
  { id: 'persia_armenia', a: 'persia', b: 'armenia', from: 224, to: 350, chance: 0.09, over: 'the throne of Armenia',
    source: 'Res Gestae Divi Saporis (Armenia taken, AD 252); Ammianus 27.12 (Shapur II and Arsaces)' },
  { id: 'palmyra_persia', a: 'palmyra', b: 'persia', from: 260, to: 272, chance: 0.2, over: 'the Euphrates and the road to Ctesiphon',
    source: 'SHA Gallieni 10, 12; Zosimus 1.39 (Odaenathus marches on Ctesiphon, AD 262 and 266)' },
];
