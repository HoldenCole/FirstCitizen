// The old quarrels between the powers beyond the frontier, which flare into wars of their own (engine/foreignWars.ts).
// Rome is not a party: a king who is losing may beg the Senate's help. Each quarrel runs only in the years history
// gives it, and only while both powers stand (data/powers.ts). The great dated turns of these quarrels (Babylon
// taken in 141 BC, Antiochus VII killed in 129) are told as world news (data/foreignNews.ts); these are the wars
// around them.

export interface RivalryDef {
  id: string;
  a: string;
  b: string;
  /** the years the quarrel runs (BC negative): it can flare from `from`, and its war is fought at most until `to`, when
   *  the quarrel's own span ends and so does the war (engine/foreignWars.ts) */
  from: number;
  to: number;
  /** chance a year that it flares, while both stand and are at peace with each other */
  chance: number;
  /** what they fight over, for the news ("over Coele-Syria") */
  over: string;
  /** where history tells it */
  source: string;
  /** history's outcome, where it is clear: the side (a or b) that wins the war still being fought in the year `to` */
  victor?: string;
  /** the side (a or b) that marches first, where history tells who struck; otherwise the stronger usually does */
  attacker?: string;
  /** years in which history gives one side (a or b) the year's battles, as data/foreignNews.ts tells them */
  steer?: { from: number; to: number; side: string }[];
}

export const RIVALRIES: RivalryDef[] = [
  { id: 'syria_egypt', a: 'seleucids', b: 'ptolemies', from: -218, to: -100, chance: 0.1, over: 'Coele-Syria and the cities of the Phoenician coast',
    source: 'Polybius 5.79-86 (Raphia, 217 BC), 16.18-19 (Panium, 200 BC); Livy 45.12 (Eleusis, 168 BC)',
    // Raphia, 217 BC (Polybius 5.82-86); Panium, 200 BC (Polybius 16.18-19); Ptolemy VI wins on the Oenoparas, 145 BC (1 Maccabees 11.13-18)
    steer: [{ from: -217, to: -217, side: 'ptolemies' }, { from: -200, to: -200, side: 'seleucids' }, { from: -145, to: -145, side: 'ptolemies' }] },
  { id: 'syria_parthia', a: 'seleucids', b: 'parthia', from: -218, to: -129, chance: 0.08, over: 'Media and the road to Babylon',
    source: 'Polybius 10.27-31 (Antiochus III in the East, 209 BC); Justin 36.1, 38.9-10 (Demetrius II, Antiochus VII)',
    // Antiochus III besieges Arsaces II, 209 BC (Polybius 10.28-31); Babylon taken, 141 BC, and Demetrius II, 138 BC (Justin 36.1, 41.6);
    // Antiochus VII wins three battles in 130 BC and dies in 129, and no Seleucid crosses the Euphrates again (Justin 38.10)
    victor: 'parthia',
    steer: [{ from: -209, to: -209, side: 'seleucids' }, { from: -141, to: -141, side: 'parthia' }, { from: -138, to: -138, side: 'parthia' },
      { from: -130, to: -130, side: 'seleucids' }, { from: -129, to: -129, side: 'parthia' }] },
  { id: 'pergamon_bithynia', a: 'pergamon', b: 'bithynia', from: -208, to: -154, chance: 0.07, over: 'the lands along the Hellespont',
    source: 'Polybius 32.15, 33.1, 33.12-13 (Prusias II against Attalus II, 156-154 BC); Livy 39.51 (Hannibal at Prusias\' court)',
    // Prusias II marches on Pergamon, 156 BC, and is made to pay Attalus II for the war, 154 BC (Polybius 32.15, 33.13)
    attacker: 'bithynia', victor: 'pergamon',
    steer: [{ from: -156, to: -156, side: 'bithynia' }] },
  { id: 'pergamon_galatia', a: 'pergamon', b: 'galatians', from: -218, to: -160, chance: 0.06, over: 'the plunder of the Ionian cities',
    source: 'Polybius 30.1-3, 30.30; Livy 45.19 (Eumenes II\'s Galatian war, 168-166 BC)',
    // the Galatians fall on Eumenes II's kingdom, 168 BC, and he beats them by 166 (Polybius 30.1-3; Livy 45.19)
    attacker: 'galatians', victor: 'pergamon' },
  { id: 'macedon_pergamon', a: 'macedon', b: 'pergamon', from: -218, to: -197, chance: 0.07, over: 'the islands and the coasts of Asia',
    source: 'Polybius 16.2-9 (Chios and Lade, 201 BC)',
    // Philip V ravages the Nicephorium of Pergamon, 201 BC (Polybius 16.1), and is beaten with Attalus' help at Cynoscephalae, 197 BC (Polybius 18.18-27)
    attacker: 'macedon', victor: 'pergamon' },
  { id: 'numidia_carthage', a: 'numidia', b: 'carthage', from: -201, to: -149, chance: 0.12, over: 'the Emporia and the Great Plains',
    source: 'Livy 34.62 (the Emporia, 193 BC); Appian Pun. 68-73 (the war of 150 BC)',
    // Masinissa beats the Carthaginian army, 150 BC, and keeps the lands he took (Appian Pun. 70-73)
    victor: 'numidia',
    steer: [{ from: -150, to: -150, side: 'numidia' }] },
  { id: 'pontus_cappadocia', a: 'pontus', b: 'cappadocia', from: -116, to: -64, chance: 0.1, over: 'the throne of Cappadocia',
    source: 'Justin 38.1-2 (Ariarathes VI murdered, 116 BC); Appian Mith. 10, 15 (Ariobarzanes driven out)',
    // Mithridates invades each time; Pompey sets Ariobarzanes back on the throne with more land, 64 BC (Appian Mith. 105, 114)
    attacker: 'pontus', victor: 'cappadocia' },
  { id: 'pontus_bithynia', a: 'pontus', b: 'bithynia', from: -100, to: -74, chance: 0.1, over: 'Paphlagonia and the Bithynian throne',
    source: 'Appian Mith. 10-19 (Nicomedes IV driven out, 90 and 88 BC; his raid into Pontus, 89 BC)',
    // Mithridates' generals rout Nicomedes IV on the Amnias, 88 BC (Appian Mith. 18-19)
    steer: [{ from: -88, to: -88, side: 'pontus' }] },
  { id: 'armenia_parthia', a: 'armenia', b: 'parthia', from: -95, to: 224, chance: 0.08, over: 'the throne of Armenia and the seventy valleys',
    source: 'Strabo 11.14.15 (Tigranes and the seventy valleys); Plutarch Lucullus 21; Tacitus Ann. 12.50 (Vologases and Tiridates, AD 52)' },
  { id: 'germans_gauls', a: 'germans', b: 'gauls', from: -72, to: -58, chance: 0.12, over: 'the lands of the Sequani and the Aedui',
    source: 'Caesar BG 1.31 (Ariovistus called in by the Sequani; Magetobriga)',
    // Ariovistus crosses the Rhine and beats the Gauls at Magetobriga before Caesar comes (Caesar BG 1.31)
    attacker: 'germans', victor: 'germans' },
  { id: 'dacia_celts', a: 'dacians', b: 'celts', from: -70, to: -44, chance: 0.08, over: 'the plains of the middle Danube',
    source: 'Strabo 7.3.11, 7.5.2 (Burebista destroys the Boii and the Taurisci)',
    // Burebista falls on the Boii and the Taurisci and leaves their land a desert (Strabo 7.3.11, 7.5.2)
    attacker: 'dacians', victor: 'dacians' },
  { id: 'nabataea_judaea', a: 'nabataeans', b: 'judaea', from: -100, to: 44, chance: 0.07, over: 'the lands east of the Jordan',
    source: 'Josephus AJ 13.375 (Jannaeus beaten by Obodas), 14.19-21 (Aretas III before Jerusalem, 65 BC), 15.108-160 (Herod\'s Arabian war), 18.113-115 (Aretas IV beats Herod Antipas, AD 36)',
    // Obodas ambushes Jannaeus, c. 93 BC (Josephus AJ 13.375); Aretas III beats Aristobulus II and besieges him, 65 BC (AJ 14.19-21);
    // Herod beats the Arabs at Philadelphia, 31 BC (AJ 15.147-160)
    steer: [{ from: -93, to: -93, side: 'nabataeans' }, { from: -65, to: -65, side: 'nabataeans' }, { from: -31, to: -31, side: 'judaea' }] },
  { id: 'iberia_armenia', a: 'caucasus', b: 'armenia', from: 35, to: 60, chance: 0.08, over: 'the throne of Armenia',
    source: 'Tacitus Ann. 6.32-35 (Pharasmanes puts his brother on the Armenian throne, AD 35), 12.44-51 (Radamistus, AD 51)',
    // Pharasmanes takes Armenia for his brother and beats the Parthian Orodes, AD 35-36 (Tacitus Ann. 6.33-35); Radamistus takes it, AD 51 (Ann. 12.45-47)
    attacker: 'caucasus',
    steer: [{ from: 35, to: 36, side: 'caucasus' }, { from: 51, to: 51, side: 'caucasus' }] },
  { id: 'persia_armenia', a: 'persia', b: 'armenia', from: 224, to: 350, chance: 0.09, over: 'the throne of Armenia',
    source: 'Res Gestae Divi Saporis (Armenia taken, AD 252); Ammianus 27.12 (Shapur II and Arsaces)',
    // Shapur I takes Armenia, AD 252 (Res Gestae Divi Saporis 1)
    attacker: 'persia',
    steer: [{ from: 252, to: 252, side: 'persia' }] },
  { id: 'palmyra_persia', a: 'palmyra', b: 'persia', from: 260, to: 267, chance: 0.2, over: 'the Euphrates and the road to Ctesiphon',
    source: 'SHA Gallieni 10, 12; Zosimus 1.39 (Odaenathus marches on Ctesiphon, AD 262 and 266)',
    // Odaenathus harries Shapur back over the Euphrates, AD 260, and marches on Ctesiphon in 262 and 266 (data/foreignNews.ts
    // odaenathus); the quarrel dies with him, AD 267 (SHA Gallieni 13.1), and Persia fights Rome, not Zenobia
    attacker: 'palmyra', victor: 'palmyra',
    steer: [{ from: 260, to: 267, side: 'palmyra' }] },
];
