// Bonds between the powers beyond the frontier: royal marriages and shared dynasties ('kin'), and sworn alliances
// ('ally'), dated and sourced. engine/foreignBonds.ts brings each into force in its first year with a line of world
// news and keeps it to its last year while both powers stand. While it holds, a partner may come into the other's war
// with a third power when that side is losing (engine/foreignWars.ts), the two do not fall out with each other, and the
// partner of a power Rome is at war with turns cold to Rome and may send it men. Both powers stand (data/powers.ts) in
// every year of a bond. Years are BC negative.

export interface BondDef {
  id: string;
  /** keys of POWER_DEFS */
  a: string;
  b: string;
  /** the first and last year it holds */
  from: number;
  to: number;
  /** 'kin': a royal marriage or a shared dynasty; 'ally': a sworn alliance */
  kind: 'kin' | 'ally';
  /** the world news in its first year */
  how: string;
  /** for the people's card, after "Kin to the court of Sinope:" or "Sworn allies of Carthage:" */
  card: string;
  /** where history tells it */
  source: string;
  /** a line of data/foreignNews.ts that already tells the bond's beginning in its year: no line of its own */
  news?: string;
}

export const BONDS: BondDef[] = [
  // Hannibal's envoys win the Gauls of the Po (Polybius 3.34); the Boii and Insubres rise as he comes (Polybius 3.40;
  // Livy 21.25); Mago, the last Carthaginian army among them, is beaten in the Insubres' land and recalled in 203 BC
  // (Livy 30.18–19)
  { id: 'gauls_hannibal', a: 'carthage', b: 'gauls', from: -218, to: -203, kind: 'ally',
    how: 'The Boii and the Insubres have risen and sent word to Hannibal: the Gauls of the Po will fight beside Carthage.',
    card: 'the Boii and the Insubres of the Po rose to fight beside Hannibal',
    source: 'Polybius 3.34, 3.40; Livy 21.25, 30.18–19' },
  // the treaty's oath (Polybius 7.9); the envoys taken off Calabria (Livy 23.33–34, told by data/foreignNews.ts
  // philip_hannibal); the peace of Phoenice ends Philip's war, 205 BC (Livy 29.12)
  { id: 'philip_hannibal', a: 'macedon', b: 'carthage', from: -215, to: -205, kind: 'ally', news: 'philip_hannibal',
    how: 'King Philip of Macedon has sworn an alliance with Hannibal against Rome.',
    card: 'Philip swore alliance with Hannibal against Rome, before the gods of both peoples',
    source: 'Polybius 7.9; Livy 23.33–34, 29.12' },
  // the pact of the two kings against the boy Ptolemy V, winter 203/202 BC (Polybius 15.20; Livy 31.14); Antiochus falls
  // on Attalus' kingdom while Attalus fights Philip, 198 BC (Livy 32.8, 32.27); Cynoscephalae, 197 BC
  { id: 'philip_antiochus', a: 'macedon', b: 'seleucids', from: -202, to: -197, kind: 'ally',
    how: 'King Philip of Macedon and King Antiochus of Syria have agreed to share out between them the lands of the boy king of Egypt.',
    card: 'Philip and Antiochus agreed to share out the boy Ptolemy\'s lands between them',
    source: 'Polybius 15.20; Livy 31.14, 32.8' },
  // Cleopatra I married at Raphia, 193 BC, with Coele-Syria's revenues for her dowry (Livy 35.13; Appian, Syrian Wars 5;
  // Josephus, Antiquities 12.154); she ruled for her son after 180 BC and died in 176 BC
  { id: 'cleopatra_syra', a: 'seleucids', b: 'ptolemies', from: -193, to: -176, kind: 'kin',
    how: 'King Antiochus has given his daughter Cleopatra in marriage to King Ptolemy of Egypt at Raphia, with the revenues of Coele-Syria for her dowry.',
    card: 'Antiochus the Great\'s daughter Cleopatra married Ptolemy V at Raphia',
    source: 'Livy 35.13; Appian, Syrian Wars 5; Josephus, Antiquities 12.154' },
  // Eumenes II betrothed to Stratonice, daughter of Ariarathes IV, wins her father half his fine, 188 BC (Livy 38.39;
  // Strabo 13.4.2); after Eumenes she married his brother Attalus II (Plutarch, On Brotherly Love 18), who died in 138 BC;
  // the Cappadocians send men to Attalus against Prusias II, 154 BC (Polybius 33.12)
  { id: 'stratonice', a: 'pergamon', b: 'cappadocia', from: -188, to: -138, kind: 'kin',
    how: 'King Eumenes of Pergamon is to marry Stratonice, daughter of King Ariarathes of Cappadocia, and has begged her father off half the fine Rome laid on him.',
    card: 'Eumenes married Stratonice, daughter of Ariarathes of Cappadocia',
    source: 'Livy 38.39; Strabo 13.4.2; Polybius 33.12; Plutarch, On Brotherly Love 18' },
  // Cleopatra Thea married to Alexander Balas at Ptolemais, 150 BC (1 Maccabees 10.51–58; Josephus, Antiquities
  // 13.80–82); in 145 BC her father took her back and gave her to Demetrius II (1 Maccabees 11.8–12)
  { id: 'cleopatra_thea', a: 'seleucids', b: 'ptolemies', from: -150, to: -146, kind: 'kin',
    how: 'King Ptolemy Philometor has given his daughter Cleopatra to Alexander, the new king of Syria, and the wedding was held at Ptolemais with royal splendour.',
    card: 'Ptolemy Philometor\'s daughter Cleopatra married Alexander Balas at Ptolemais',
    source: '1 Maccabees 10.51–58; Josephus, Antiquities 13.80–82' },
  // Ptolemy VIII sends his daughter Tryphaena and an army to Antiochus VIII against Alexander Zabinas, about 124 BC
  // (Justin 39.2); Ptolemy VIII died in 116 BC
  { id: 'tryphaena', a: 'seleucids', b: 'ptolemies', from: -124, to: -116, kind: 'kin',
    how: 'King Ptolemy of Egypt has sent his daughter Tryphaena to marry Antiochus Grypus, and an army with her to win him his throne.',
    card: 'Ptolemy VIII sent his daughter Tryphaena to marry Antiochus Grypus, with an army to win him his throne',
    source: 'Justin 39.2' },
  // Jugurtha's wife was Bocchus' daughter, and Bocchus came into the war in 108 BC (Sallust, Jugurtha 80–81); the two
  // kings fall on Marius together in 106 BC (Jugurtha 97–101); Bocchus gives Jugurtha up to Sulla in 105 BC (113)
  { id: 'bocchus_jugurtha', a: 'numidia', b: 'mauri', from: -108, to: -106, kind: 'kin',
    how: 'King Bocchus of the Moors, whose daughter is Jugurtha\'s wife, has sworn to stand by his son-in-law.',
    card: 'Jugurtha married Bocchus\' daughter, and Bocchus swore to stand by him',
    source: 'Sallust, Jugurtha 80–81, 97' },
  // Tigranes II marries Cleopatra, Mithridates' daughter, and invades Cappadocia for him (Justin 38.3); he will not give
  // up his father-in-law to Appius Claudius (Plutarch, Lucullus 21–22); Mithridates' envoy names him his son-in-law
  // (Appian, Mithridatic Wars 15); the younger Tigranes' revolt and the old king's surrender to Pompey, 66 BC (104)
  { id: 'tigranes_cleopatra', a: 'pontus', b: 'armenia', from: -94, to: -66, kind: 'kin',
    how: 'Tigranes of Armenia has married Cleopatra, daughter of Mithridates of Pontus, and the two kings have sworn to stand together.',
    card: 'Tigranes married Cleopatra, Mithridates\' daughter',
    source: 'Justin 38.3; Plutarch, Lucullus 21–22; Appian, Mithridatic Wars 15, 104' },
  // the wedding of Pacorus and Artavasdes' sister, where Crassus' head was brought in (Plutarch, Crassus 33); Pacorus
  // falls at Gindarus, 38 BC (Dio 49.20)
  { id: 'pacorus_wedding', a: 'armenia', b: 'parthia', from: -53, to: -38, kind: 'kin',
    how: 'King Artavasdes of Armenia has given his sister in marriage to Pacorus, son of the Parthian King of Kings, and the two courts feast together.',
    card: 'Artavasdes\' sister married Pacorus, son of King Orodes',
    source: 'Plutarch, Crassus 33; Dio 49.20' },
  // Claudius sends Mithridates the Iberian back to Armenia, upheld by his brother Pharasmanes (Tacitus, Annals 11.8–9;
  // Dio 60.8.1); Pharasmanes' son Radamistus murders him in AD 51 (Annals 12.44–47)
  { id: 'pharasmanes_brother', a: 'caucasus', b: 'armenia', from: 42, to: 50, kind: 'kin',
    how: 'Mithridates the Iberian is king in Armenia again by Claudius\' leave, upheld by the strength of his brother, King Pharasmanes of Iberia.',
    card: 'Pharasmanes put his brother Mithridates back on the Armenian throne',
    source: 'Tacitus, Annals 11.8–9; Dio 60.8.1' },
  // Vologaeses gives Armenia to his brother Tiridates (Tacitus, Annals 12.50–51, 13.6); Corbulo drives him out, AD 58
  // (Annals 13.37–41)
  { id: 'tiridates', a: 'parthia', b: 'armenia', from: 53, to: 58, kind: 'kin',
    how: 'King Vologaeses of Parthia has set his brother Tiridates on the throne of Armenia.',
    card: 'Vologaeses set his brother Tiridates on the Armenian throne',
    source: 'Tacitus, Annals 12.50–51, 13.6' },
  // Tiridates lays his diadem before Nero's statue at Rhandeia and keeps Armenia, AD 63 (Tacitus, Annals 15.28–31); he
  // takes it back from Nero in Rome, AD 66 (Dio 63.1–7), and reigns until the Alans' raid of AD 72
  { id: 'tiridates_rhandeia', a: 'parthia', b: 'armenia', from: 63, to: 72, kind: 'kin',
    how: 'Tiridates, brother of the Parthian King of Kings, has laid his diadem before Nero\'s statue at Rhandeia, and holds Armenia again on his promise to go to Rome and take it back from Nero\'s hand.',
    card: 'Vologaeses\' brother Tiridates laid his diadem before Nero\'s statue and kept Armenia',
    source: 'Tacitus, Annals 15.28–31; Dio 63.1–7' },
  // The Arsacid kings of Armenia after Rhandeia: Tiridates' house keeps the throne, Parthia's kin under a crown taken
  // from Rome's hand (Tacitus, Annals 15.28–31; Dio 63.1–6), down to Axidares and Parthamasiris, both sons of Pacorus
  // II, the second set up by Osroes without Rome's leave, which brought Trajan to Armenia and made it a province in
  // AD 114 (Dio 68.17.2–3, 68.19–20)
  { id: 'arsacid_armenia', a: 'parthia', b: 'armenia', from: 73, to: 113, kind: 'kin',
    how: 'The throne of Armenia stays with the Arsacids: its kings are kin of the Parthian King of Kings, and take their crown from Rome\'s hand, as Tiridates did.',
    card: 'Armenia\'s kings were Arsacids, kin of the King of Kings, crowned by Rome\'s leave as Tiridates had been',
    source: 'Tacitus, Annals 15.28–31; Dio 63.1–6, 68.17.2–3' },
  // the Sarmatian horsemen, scale-armoured man and horse, who crossed the frozen Danube with the Dacians into Moesia in
  // the first war (Trajan's Column, scene 31), until Decebalus' fall in AD 106; afterwards the Roxolani took a subsidy
  // from Rome instead, and Hadrian made peace with their king when it was cut (Historia Augusta, Hadrian 6.6–8)
  { id: 'roxolani_decebalus', a: 'dacians', b: 'sarmatians', from: 101, to: 106, kind: 'ally',
    how: 'Sarmatian horsemen of the Roxolani, men and horses in armour of scales, have come to King Decebalus to ride with the Dacians against Rome.',
    card: 'the Roxolani\'s armoured horsemen rode with Decebalus\' Dacians into Moesia',
    source: 'the Column of Trajan, scene 31; Historia Augusta, Hadrian 6.6–8' },
  // Callidromus, a slave of Laberius Maximus taken in Moesia by Susagus, was sent by Decebalus as a gift to Pacorus II
  // and served him for years before he escaped (Pliny, Letters 10.74): the Dacian king sought friends at Rome's back
  // between the two wars, until his fall in AD 106
  { id: 'callidromus', a: 'dacians', b: 'parthia', from: 102, to: 106, kind: 'ally',
    how: 'King Decebalus of Dacia has sent King Pacorus of Parthia a gift: a Roman prisoner taken in Moesia. The Dacian is looking for friends at Rome\'s back.',
    card: 'Decebalus sent Pacorus of Parthia a Roman prisoner, Callidromus, as a gift',
    source: 'Pliny, Letters 10.74' },
  // the Arsacid house of Armenia would not bow to the Sasanian who had overthrown its kin: Ardashir's attack on Armenia
  // was beaten off (Dio 80.3.3), and the Armenian king called up the Iberians and the Albanians and opened the passes of
  // the Caucasus against him (Agathangelos, History of the Armenians 18–23), until Shapur took Armenia, about AD 252
  // (Zonaras 12.21)
  { id: 'armenia_iberia', a: 'armenia', b: 'caucasus', from: 228, to: 251, kind: 'ally',
    how: 'The king of Armenia, an Arsacid who will not bow to the house of Sasan, has called the Iberians and the Albanians to his side and opened the passes of the Caucasus against the Persians.',
    card: 'the Arsacid king of Armenia called the Iberians and the Albanians to his side against the house of Sasan',
    source: 'Agathangelos, History of the Armenians 18–23; Dio 80.3.3; Zonaras 12.21' },
  // the league of the peoples from Illyricum to Gaul, Sarmatians among them (Historia Augusta, Marcus 22.1); the Iazyges
  // beaten on the frozen Danube (Dio 72.7) and Zanticus' peace, AD 175 (Dio 72.16)
  { id: 'iazyges_marcomanni', a: 'germans', b: 'sarmatians', from: 169, to: 175, kind: 'ally',
    how: 'The Sarmatian Iazyges have joined the Marcomanni and the Quadi: the peoples beyond the Danube are leagued together from the Danube\'s bend to the Rhine.',
    card: 'the Iazyges joined the Marcomanni and the Quadi in the great league beyond the Danube',
    source: 'Historia Augusta, Marcus 22.1; Dio 72.7, 72.16' },
  // the Goths draw Huns and Alans to them with hope of plunder (Ammianus 31.8.4); Alan horsemen ride with Alatheus and
  // Saphrax at Adrianople (Ammianus 31.12.17); the treaty of AD 382
  { id: 'alans_goths', a: 'goths', b: 'sarmatians', from: 377, to: 382, kind: 'ally',
    how: 'Alan horsemen from the steppe have joined Fritigern\'s Goths, for a share of the plunder of Thrace.',
    card: 'Alan horsemen rode with Fritigern\'s Goths for a share of the plunder',
    source: 'Ammianus 31.8.4, 31.12.17' },
  // Cotys of the Odrysae sides with Perseus (Livy 42.29) and comes to him with a thousand horse and a thousand foot
  // (Livy 42.51); Polybius' portrait of him (Polybius 27.12); Pydna, 168 BC
  { id: 'cotys_perseus', a: 'macedon', b: 'thracians', from: -171, to: -168, kind: 'ally',
    how: 'King Cotys of the Odrysae has brought his Thracian horse and foot to Perseus of Macedon.',
    card: 'Cotys of the Odrysae brought his horsemen and his foot to fight for Perseus',
    source: 'Livy 42.29, 42.51; Polybius 27.12' },
];
