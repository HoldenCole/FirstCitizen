// Bonds between the powers beyond the frontier: royal marriages and shared dynasties ('kin'), and sworn alliances
// ('ally'), dated and sourced. engine/foreignBonds.ts brings each into force in its first year with a line of world
// news and keeps it to its last year while both powers stand. While it holds, a partner may come into the other's war
// with a third power when that side is losing (engine/foreignWars.ts), the two do not fall out with each other, and the
// partner of a power Rome is at war with turns cold to Rome and may send it men. Both powers stand (data/powers.ts) in
// every year of a bond. Years are BC negative.
// Round 436: a bond also says what it binds when Rome makes war on one partner (`binds`): kin who fight beside it, from
// the year history dates their coming in; an ally who sends men, one way; a pact against others that never reached
// Rome's wars; or a bare contact (a gift, an embassy) that binds nothing. engine/fidesRegum.ts makes a court choose
// between Rome and its enemy only for the first two, and engine/foreignBonds.ts sends men only for them. KING_HOLDS, at
// the end, is the history the border rule reads: kings Rome put on their thrones, and peoples whose going over waits.
// Round 451: a bond history makes after a battle (`after`: the Armenian wedding after Carrhae) waits for that battle.

import type { WarBeat } from './histwars';

/** What a bond binds a partner to when Rome makes war on the other (Round 436). */
export type Binds = 'fight' | 'men' | 'pact' | 'none';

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
  /** what it binds when Rome makes war on one partner: 'fight', kin or sworn allies who fight beside each other, against
   *  Rome too; 'men', an ally who sends men to the other's war (only `comes`, the one who sends them); 'pact', a bond
   *  against others that never reached Rome's wars; 'none', a contact that binds nothing (a gift, an embassy) */
  binds: Binds;
  /** the first year it binds, where history dates the partner's coming in later than the bond (Tigranes, 70 BC) */
  bindsFrom?: number;
  /** a bond only one side of which came to the other's war: the power that came (the Roxolani to Decebalus) */
  comes?: string;
  /** the month of its first year it is told in, or the first after it (0 = January, and unset) */
  month?: number;
  /** the world news in its first year */
  how: string;
  /** told in place of `how` where the wedding itself comes later that year, and a house may be asked to it
   *  (engine/nuptiaeRegum.ts) */
  plan?: string;
  /** how Rome hears of it while it does not yet know both courts (R461's rule: the world tells what Rome knew); a bond
   *  with no rumour between a court Rome knows and one it does not is not told */
  rumour?: string;
  /** for the people's card, after "Kin to the court of Sinope:" or "Sworn allies of Carthage:" */
  card: string;
  /** where history tells it */
  source: string;
  /** a line of data/foreignNews.ts that already tells the bond's beginning in its year: no line of its own */
  news?: string;
  /** a battle of a great war the bond is made after (Round 451): it comes, with its line, once that battle has been
   *  fought in this game, or, where its war does not burn, once the battle's date in data/histwars.ts has passed
   *  (engine/foreignBonds.ts); `from` is the battle's year */
  after?: WarBeat;
  /** Round 474: the Roman provinces a royal bride's road crossed on her way to her husband, where history gives the
   *  road; a governor or legate there meets her train (engine/nuptiaeRegum.ts) */
  road?: string[];
}

export const BONDS: BondDef[] = [
  // Hannibal's envoys win the Gauls of the Po (Polybius 3.34); the Boii and Insubres rise as he comes (Polybius 3.40;
  // Livy 21.25); Mago, the last Carthaginian army among them, is beaten in the Insubres' land and recalled in 203 BC
  // (Livy 30.18–19)
  { id: 'gauls_hannibal', a: 'carthage', b: 'gauls', from: -218, to: -203, month: 4, kind: 'ally', binds: 'fight',
    how: 'The Boii and the Insubres have risen and sent word to Hannibal: the Gauls of the Po will fight beside Carthage.',
    card: 'the Boii and the Insubres of the Po rose to fight beside Hannibal',
    source: 'Polybius 3.34, 3.40; Livy 21.25, 30.18–19' },
  // the treaty's oath (Polybius 7.9); the envoys taken off Calabria (Livy 23.33–34, told by data/foreignNews.ts
  // philip_hannibal); the peace of Phoenice ends Philip's war, 205 BC (Livy 29.12)
  { id: 'philip_hannibal', a: 'macedon', b: 'carthage', from: -215, to: -205, kind: 'ally', binds: 'fight', news: 'philip_hannibal',
    how: 'King Philip of Macedon has sworn an alliance with Hannibal against Rome.',
    card: 'Philip swore alliance with Hannibal against Rome, before the gods of both peoples',
    source: 'Polybius 7.9; Livy 23.33–34, 29.12' },
  // the pact of the two kings against the boy Ptolemy V, winter 203/202 BC (Polybius 15.20; Livy 31.14); Antiochus falls
  // on Attalus' kingdom while Attalus fights Philip, 198 BC (Livy 32.8, 32.27); Cynoscephalae, 197 BC. A pact against
  // Egypt, not Rome: Antiochus sent Philip no help against Flamininus, and drew off from Attalus' kingdom when the Senate
  // asked him to (Livy 32.8, 32.27). In the game it comes in 201 BC, the year Rome heard of it (Round 503): its line is
  // the envoys' report, and a bond's line comes in its first year (engine/foreignBonds.ts). Before, the envoys reported it
  // in January 202, a year before they came. It binds nothing against Rome, so the year it holds changes nothing else.
  { id: 'philip_antiochus', a: 'macedon', b: 'seleucids', from: -201, to: -197, kind: 'ally', binds: 'pact',
    how: 'King Philip of Macedon and King Antiochus of Syria have agreed to share out between them the lands of the boy king of Egypt.',
    // Rome heard of the pact from Attalus' and the Rhodians' envoys in 201 BC (Livy 31.2), a year before it dealt with
    // Antiochus himself (data/firstContact.ts)
    rumour: 'Envoys from Rhodes and from King Attalus say that King Philip of Macedon has made a secret pact with the king of the Syrians to share out between them the lands of the boy king of Egypt.',
    card: 'Philip and Antiochus agreed to share out the boy Ptolemy\'s lands between them',
    source: 'Polybius 15.20; Livy 31.14, 32.8' },
  // Cleopatra I married at Raphia, 193 BC, with Coele-Syria's revenues for her dowry (Livy 35.13; Appian, Syrian Wars 5;
  // Josephus, Antiquities 12.154); she ruled for her son after 180 BC and died in 176 BC. It never bound Egypt to her
  // father's war with Rome: Ptolemy's envoys offered the Senate gold, grain and men against Antiochus, 191 BC (Livy 36.4)
  { id: 'cleopatra_syra', a: 'seleucids', b: 'ptolemies', from: -193, to: -176, kind: 'kin', binds: 'pact',
    how: 'King Antiochus has given his daughter Cleopatra in marriage to King Ptolemy of Egypt at Raphia, with the revenues of Coele-Syria for her dowry.',
    plan: 'King Antiochus is giving his daughter Cleopatra in marriage to King Ptolemy of Egypt, with the revenues of Coele-Syria for her dowry. The wedding is to be held at Raphia this year.',
    card: 'Antiochus the Great\'s daughter Cleopatra married Ptolemy V at Raphia',
    source: 'Livy 35.13; Appian, Syrian Wars 5; Josephus, Antiquities 12.154' },
  // Eumenes II betrothed to Stratonice, daughter of Ariarathes IV, wins her father half his fine, 188 BC (Livy 38.39;
  // Strabo 13.4.2); after Eumenes she married his brother Attalus II (Plutarch, On Brotherly Love 18), who died in 138 BC;
  // the Cappadocians send men to Attalus against Prusias II, 154 BC (Polybius 33.12): a bond of two friends of Rome
  // against their neighbours
  { id: 'stratonice', a: 'pergamon', b: 'cappadocia', from: -188, to: -138, kind: 'kin', binds: 'pact',
    how: 'King Eumenes of Pergamon is to marry Stratonice, daughter of King Ariarathes of Cappadocia, and has begged her father off half the fine Rome laid on him.',
    card: 'Eumenes married Stratonice, daughter of Ariarathes of Cappadocia',
    source: 'Livy 38.39; Strabo 13.4.2; Polybius 33.12; Plutarch, On Brotherly Love 18' },
  // Cleopatra Thea married to Alexander Balas at Ptolemais, 150 BC (1 Maccabees 10.51–58; Josephus, Antiquities
  // 13.80–82); in 145 BC her father took her back and gave her to Demetrius II (1 Maccabees 11.8–12): a match of two
  // courts' quarrels in Syria, never of Rome's wars
  { id: 'cleopatra_thea', a: 'seleucids', b: 'ptolemies', from: -150, to: -146, kind: 'kin', binds: 'pact',
    how: 'King Ptolemy Philometor has given his daughter Cleopatra to Alexander, the new king of Syria, and the wedding was held at Ptolemais with royal splendour.',
    plan: 'King Ptolemy Philometor is giving his daughter Cleopatra to Alexander, the new king of Syria, and the wedding is to be held at Ptolemais with royal splendour.',
    card: 'Ptolemy Philometor\'s daughter Cleopatra married Alexander Balas at Ptolemais',
    source: '1 Maccabees 10.51–58; Josephus, Antiquities 13.80–82' },
  // Ptolemy VIII sends his daughter Tryphaena and an army to Antiochus VIII against Alexander Zabinas, about 124 BC
  // (Justin 39.2); Ptolemy VIII died in 116 BC: an army for a throne in Syria, not against Rome
  { id: 'tryphaena', a: 'seleucids', b: 'ptolemies', from: -124, to: -116, kind: 'kin', binds: 'pact',
    how: 'King Ptolemy of Egypt has sent his daughter Tryphaena to marry Antiochus Grypus, and an army with her to win him his throne.',
    card: 'Ptolemy VIII sent his daughter Tryphaena to marry Antiochus Grypus, with an army to win him his throne',
    source: 'Justin 39.2' },
  // Jugurtha's wife was Bocchus' daughter, and Bocchus came into the war in 108 BC (Sallust, Jugurtha 80–81); the two
  // kings fall on Marius together in 106 BC (Jugurtha 97–101); Bocchus gives Jugurtha up to Sulla in 105 BC (113)
  { id: 'bocchus_jugurtha', a: 'numidia', b: 'mauri', from: -108, to: -106, kind: 'kin', binds: 'fight',
    how: 'King Bocchus of the Moors, whose daughter is Jugurtha\'s wife, has sworn to stand by his son-in-law.',
    card: 'Jugurtha married Bocchus\' daughter, and Bocchus swore to stand by him',
    source: 'Sallust, Jugurtha 80–81, 97' },
  // Tigranes II marries Cleopatra, Mithridates' daughter, and invades Cappadocia for him (Justin 38.3); he will not give
  // up his father-in-law to Appius Claudius (Plutarch, Lucullus 21–22); Mithridates' envoy names him his son-in-law
  // (Appian, Mithridatic Wars 15); the younger Tigranes' revolt and the old king's surrender to Pompey, 66 BC (104).
  // Tigranes kept out of his father-in-law's wars with Rome for twenty years: when Mithridates fled to him after Cabira he
  // would not see him, and he took up his cause only when Appius Claudius came to Antioch to demand him, 70 BC
  // (Plutarch, Lucullus 19, 21–22; Appian, Mithridatic Wars 78); data/histwars.ts brings Armenia into Lucullus' war then
  { id: 'tigranes_cleopatra', a: 'pontus', b: 'armenia', from: -94, to: -66, kind: 'kin', binds: 'fight', bindsFrom: -70,
    how: 'Tigranes of Armenia has married Cleopatra, daughter of Mithridates of Pontus, and the two kings have sworn to stand together.',
    plan: 'Tigranes of Armenia is to marry Cleopatra, daughter of Mithridates of Pontus, and the two kings have sworn to stand together.',
    card: 'Tigranes married Cleopatra, Mithridates\' daughter',
    source: 'Justin 38.3; Plutarch, Lucullus 21–22; Appian, Mithridatic Wars 15, 104' },
  // the wedding of Pacorus and Artavasdes' sister, where Crassus' head was brought in (Plutarch, Crassus 33); Pacorus
  // falls at Gindarus, 38 BC (Dio 49.20). Artavasdes had offered Crassus his horsemen and come to terms with Orodes only
  // while Surena fought him (Plutarch, Crassus 19, 22, 33): the wedding comes after Carrhae (Round 451)
  { id: 'pacorus_wedding', a: 'armenia', b: 'parthia', from: -53, to: -38, kind: 'kin', binds: 'fight', after: { war: 'carrhae', chapter: 'carrhae' },
    how: 'King Artavasdes of Armenia has given his sister in marriage to Pacorus, son of the Parthian King of Kings, and the two courts feast together.',
    card: 'Artavasdes\' sister married Pacorus, son of King Orodes',
    source: 'Plutarch, Crassus 33; Dio 49.20' },
  // Claudius sends Mithridates the Iberian back to Armenia, upheld by his brother Pharasmanes (Tacitus, Annals 11.8–9;
  // Dio 60.8.1); Pharasmanes' son Radamistus murders him in AD 51 (Annals 12.44–47): brothers upheld by Rome against
  // the Parthians, never against Rome
  { id: 'pharasmanes_brother', a: 'caucasus', b: 'armenia', from: 42, to: 50, kind: 'kin', binds: 'pact',
    how: 'Mithridates the Iberian is king in Armenia again by Claudius\' leave, upheld by the strength of his brother, King Pharasmanes of Iberia.',
    card: 'Pharasmanes put his brother Mithridates back on the Armenian throne',
    source: 'Tacitus, Annals 11.8–9; Dio 60.8.1' },
  // Vologaeses gives Armenia to his brother Tiridates (Tacitus, Annals 12.50–51, 13.6); Corbulo drives him out, AD 58
  // (Annals 13.37–41)
  { id: 'tiridates', a: 'parthia', b: 'armenia', from: 53, to: 58, kind: 'kin', binds: 'fight',
    how: 'King Vologaeses of Parthia has set his brother Tiridates on the throne of Armenia.',
    card: 'Vologaeses set his brother Tiridates on the Armenian throne',
    source: 'Tacitus, Annals 12.50–51, 13.6' },
  // Tiridates lays his diadem before Nero's statue at Rhandeia and keeps Armenia, AD 63 (Tacitus, Annals 15.28–31); he
  // takes it back from Nero in Rome, AD 66 (Dio 63.1–7), and reigns until the Alans' raid of AD 72
  { id: 'tiridates_rhandeia', a: 'parthia', b: 'armenia', from: 63, to: 72, kind: 'kin', binds: 'fight',
    how: 'Tiridates, brother of the Parthian King of Kings, has laid his diadem before Nero\'s statue at Rhandeia, and holds Armenia again on his promise to go to Rome and take it back from Nero\'s hand.',
    card: 'Vologaeses\' brother Tiridates laid his diadem before Nero\'s statue and kept Armenia',
    source: 'Tacitus, Annals 15.28–31; Dio 63.1–7' },
  // The Arsacid kings of Armenia after Rhandeia: Tiridates' house keeps the throne, Parthia's kin under a crown taken
  // from Rome's hand (Tacitus, Annals 15.28–31; Dio 63.1–6), down to Axidares and Parthamasiris, both sons of Pacorus
  // II, the second set up by Osroes without Rome's leave, which brought Trajan to Armenia and made it a province in
  // AD 114 (Dio 68.17.2–3, 68.19–20)
  { id: 'arsacid_armenia', a: 'parthia', b: 'armenia', from: 73, to: 113, kind: 'kin', binds: 'fight',
    how: 'The throne of Armenia stays with the Arsacids: its kings are kin of the Parthian King of Kings, and take their crown from Rome\'s hand, as Tiridates did.',
    card: 'Armenia\'s kings were Arsacids, kin of the King of Kings, crowned by Rome\'s leave as Tiridates had been',
    source: 'Tacitus, Annals 15.28–31; Dio 63.1–6, 68.17.2–3' },
  // the Sarmatian horsemen, scale-armoured man and horse, who crossed the frozen Danube with the Dacians into Moesia in
  // the first war (Trajan's Column, scene 31), until Decebalus' fall in AD 106; afterwards the Roxolani took a subsidy
  // from Rome instead, and Hadrian made peace with their king when it was cut (Historia Augusta, Hadrian 6.6–8). The
  // horsemen came to Decebalus' war; no Dacian rode in a Sarmatian one
  { id: 'roxolani_decebalus', a: 'dacians', b: 'sarmatians', from: 101, to: 106, kind: 'ally', binds: 'men', comes: 'sarmatians',
    how: 'Sarmatian horsemen of the Roxolani, men and horses in armour of scales, have come to King Decebalus to ride with the Dacians against Rome.',
    card: 'the Roxolani\'s armoured horsemen rode with Decebalus\' Dacians into Moesia',
    source: 'the Column of Trajan, scene 31; Historia Augusta, Hadrian 6.6–8' },
  // Callidromus, a slave of Laberius Maximus taken in Moesia by Susagus, was sent by Decebalus as a gift to Pacorus II
  // and served him for years before he escaped (Pliny, Letters 10.74): the Dacian king sought friends at Rome's back
  // between the two wars, until his fall in AD 106. A gift binds nothing: no source has Pacorus stir in either Dacian
  // war, and Pliny hears of the gift only when Callidromus himself tells it at Nicomedia, years later
  { id: 'callidromus', a: 'dacians', b: 'parthia', from: 102, to: 106, kind: 'ally', binds: 'none',
    how: 'King Decebalus of Dacia has sent King Pacorus of Parthia a gift: a Roman prisoner taken in Moesia. The Dacian is looking for friends at Rome\'s back.',
    card: 'Decebalus sent Pacorus of Parthia a Roman prisoner, Callidromus, as a gift',
    source: 'Pliny, Letters 10.74' },
  // the Arsacid house of Armenia would not bow to the Sasanian who had overthrown its kin: Ardashir's attack on Armenia
  // was beaten off (Dio 80.3.3), and the Armenian king called up the Iberians and the Albanians and opened the passes of
  // the Caucasus against him (Agathangelos, History of the Armenians 18–23), until Shapur took Armenia, about AD 252
  // (Zonaras 12.21): a league against the Persians, never against Rome. The bond is Iberia's; the Albanians, a power of
  // their own since Round 508 (data/powersEast.ts albania), are named in its line but keep no bond of their own, so the
  // league is told once
  { id: 'armenia_iberia', a: 'armenia', b: 'caucasus', from: 228, to: 251, kind: 'ally', binds: 'pact',
    how: 'The king of Armenia, an Arsacid who will not bow to the house of Sasan, has called the Iberians and the Albanians to his side and opened the passes of the Caucasus against the Persians.',
    card: 'the Arsacid king of Armenia called the Iberians and the Albanians to his side against the house of Sasan',
    source: 'Agathangelos, History of the Armenians 18–23; Dio 80.3.3; Zonaras 12.21' },
  // the league of the peoples from Illyricum to Gaul, Sarmatians among them (Historia Augusta, Marcus 22.1); the Iazyges
  // beaten on the frozen Danube (Dio 72.7) and Zanticus' peace, AD 175 (Dio 72.16)
  { id: 'iazyges_marcomanni', a: 'germans', b: 'sarmatians', from: 169, to: 175, kind: 'ally', binds: 'fight',
    how: 'The Sarmatian Iazyges have joined the Marcomanni and the Quadi: the peoples beyond the Danube are leagued together from the Danube\'s bend to the Rhine.',
    card: 'the Iazyges joined the Marcomanni and the Quadi in the great league beyond the Danube',
    source: 'Historia Augusta, Marcus 22.1; Dio 72.7, 72.16' },
  // the Goths draw Huns and Alans to them with hope of plunder (Ammianus 31.8.4); Alan horsemen ride with Alatheus and
  // Saphrax at Adrianople (Ammianus 31.12.17); the treaty of AD 382. The Alans came to the Goths' war, not the Goths to
  // theirs
  { id: 'alans_goths', a: 'goths', b: 'sarmatians', from: 377, to: 382, kind: 'ally', binds: 'men', comes: 'sarmatians',
    how: 'Alan horsemen from the steppe have joined Fritigern\'s Goths, for a share of the plunder of Thrace.',
    card: 'Alan horsemen rode with Fritigern\'s Goths for a share of the plunder',
    source: 'Ammianus 31.8.4, 31.12.17' },
  // Cotys of the Odrysae sides with Perseus (Livy 42.29) and comes to him with a thousand horse and a thousand foot
  // (Livy 42.51); Polybius' portrait of him (Polybius 27.12); Pydna, 168 BC. Cotys brought his men to Perseus' war; no
  // Macedonian came to a Thracian one
  { id: 'cotys_perseus', a: 'macedon', b: 'thracians', from: -171, to: -168, kind: 'ally', binds: 'men', comes: 'thracians',
    how: 'King Cotys of the Odrysae has brought his Thracian horse and foot to Perseus of Macedon.',
    card: 'Cotys of the Odrysae brought his horsemen and his foot to fight for Perseus',
    source: 'Livy 42.29, 42.51; Polybius 27.12' },
  // Round 474: royal weddings
  // Antiochus gave his daughter Antiochis to Ariarathes IV of Cappadocia and offered a third daughter to Eumenes of
  // Pergamon, who would not take her (Appian, Syrian Wars 5), as he made ready for his war with Rome; two thousand
  // Cappadocians sent by Ariarathes stood in his line at Magnesia, in the winter of 190 BC (Livy 37.40.10), so the bond
  // binds from that year. Ariarathes bought his peace with half the fine Rome laid on him, at the asking of Eumenes, now
  // betrothed to his daughter (Livy 38.37.5–6): after the peace of 188 BC he was Rome's friend and Eumenes' kin, and the
  // bond ends. Rome had not yet met the Cappadocians in 193 BC (data/firstContact.ts), so it hears of them as a people.
  { id: 'antiochis', a: 'seleucids', b: 'cappadocia', from: -193, to: -188, kind: 'kin', binds: 'fight', bindsFrom: -190,
    how: 'King Antiochus has given his daughter Antiochis in marriage to King Ariarathes of Cappadocia, and offered another daughter to King Eumenes of Pergamon, who would not take her.',
    plan: 'King Antiochus is giving his daughter Antiochis in marriage to King Ariarathes of Cappadocia, and has offered another daughter to King Eumenes of Pergamon, who will not take her.',
    rumour: 'Word comes from Asia that King Antiochus has given another of his daughters to the king of the Cappadocians, beyond the Taurus, and offered a third to King Eumenes of Pergamon, who would not take her.',
    card: 'Antiochus the Great\'s daughter Antiochis married Ariarathes IV of Cappadocia',
    source: 'Appian, Syrian Wars 5; Livy 37.40.10, 38.37.5–6' },
  // Perseus married Laodice, daughter of Seleucus IV, and the Rhodians brought the bride to him with their fleet
  // (Polybius 25.4.8–10), in 178/177 BC; in 172 BC Eumenes told the Senate that Perseus had married Seleucus' daughter
  // "not seeking her but sought" (Livy 42.12.3). A tie of two courts, not of Rome's wars: Antiochus IV sent Perseus no
  // help, and was at war with Egypt while Rome fought Macedon (Livy 44.19, 44.24)
  { id: 'laodice_perseus', a: 'macedon', b: 'seleucids', from: -178, to: -168, kind: 'kin', binds: 'pact',
    how: 'King Perseus of Macedon has married Laodice, daughter of King Seleucus of Syria, and a Rhodian fleet has brought the bride across the sea to him.',
    plan: 'King Perseus of Macedon is to marry Laodice, daughter of King Seleucus of Syria, and a Rhodian fleet is to bring the bride across the sea to him.',
    card: 'Perseus married Laodice, daughter of Seleucus IV, brought to him by a Rhodian fleet',
    source: 'Polybius 25.4.8–10; Livy 42.12.3' },
  // Eumenes before the Senate, 172 BC: Perseus gave his sister to Prusias II, who begged him for her (Livy 42.12.3–4).
  // The marriage itself is undated, so the bond begins with Eumenes' telling of it. Prusias sat out the war: Rome would
  // not ask him to fight his wife's brother, and a victorious Perseus would forgive him for his sister's sake (Livy
  // 42.29.3); Pydna, 168 BC
  { id: 'prusias_perseus', a: 'macedon', b: 'bithynia', from: -172, to: -168, kind: 'kin', binds: 'pact',
    how: 'King Eumenes has told the Senate that King Perseus of Macedon has given his sister in marriage to King Prusias of Bithynia, who begged him for her.',
    card: 'Perseus gave his sister in marriage to Prusias II of Bithynia, who begged him for her',
    source: 'Livy 42.12.3–4, 42.29.3' },
  // Herod married his son Alexander to Glaphyra, daughter of Archelaus of Cappadocia, when he brought his sons home from
  // Rome, about 17 BC (Josephus, Antiquities 16.11; Jewish War 1.446); Archelaus came to Jerusalem to reconcile father
  // and son, and Herod saw him home as far as Antioch (Antiquities 16.261–270; Jewish War 1.499–512): the road between
  // the two courts ran through the province of Syria. Alexander was put to death in 7 BC, and Glaphyra sent home with
  // her dowry (Jewish War 1.551–553). Two of Rome's client kings: it bound nothing against Rome
  { id: 'glaphyra', a: 'cappadocia', b: 'judaea', from: -17, to: -7, kind: 'kin', binds: 'pact', road: ['syria'],
    how: 'King Herod of Judaea has married his son Alexander to Glaphyra, daughter of King Archelaus of Cappadocia.',
    plan: 'King Herod of Judaea is to marry his son Alexander to Glaphyra, daughter of King Archelaus of Cappadocia.',
    card: 'Herod\'s son Alexander married Glaphyra, daughter of Archelaus of Cappadocia',
    source: 'Josephus, Antiquities 16.11, 16.261–270; Jewish War 1.446, 1.499–512, 1.551–553' },
];

/** The bond moves this partner when Rome makes war on the other: kin or sworn allies who fight beside each other
 *  ('fight'), or the one who sends men ('men', only `comes`); never a pact against others or a bare contact. */
export const movesAgainstRome = (b: BondDef, id: string): boolean => (b.binds === 'fight' || b.binds === 'men') && (!b.comes || b.comes === id);
/** ...and binds it this year: from the year history dates its coming in (`bindsFrom`), else from the bond's first. */
export const bindsAgainstRome = (b: BondDef, id: string, year: number): boolean => movesAgainstRome(b, id) && year >= (b.bindsFrom ?? b.from);

/** A king's history that the border rule of engine/fidesRegum.ts reads (Round 436): 'held', a king Rome's arms put on
 *  his throne or a Roman garrison keeps there, who does not go over to Rome's enemy; 'waits', a people whose going over
 *  history dates later, which does not go over before that year. `why` ends the sentence "He will not go over: ...". */
export interface KingHold {
  power: string;
  /** the first and last year it holds */
  from: number;
  to: number;
  kind: 'held' | 'waits';
  why: string;
  source: string;
}

export const KING_HOLDS: KingHold[] = [
  // Manius Aquillius restored Nicomedes IV and Ariobarzanes in 90/89 BC, and Curio again after Dardanus (Appian,
  // Mithridatic Wars 10–11, 60); Nicomedes left his kingdom to Rome in 74 BC
  { power: 'bithynia', from: -90, to: -74, kind: 'held', why: 'Rome has put him back on his throne each time Mithridates drove him from it', source: 'Appian, Mithridatic Wars 10–11, 60' },
  // Sulla set Ariobarzanes I on his throne (Plutarch, Sulla 5), Aquillius, Curio and Pompey set him back on it
  { power: 'cappadocia', from: -95, to: -63, kind: 'held', why: 'Sulla set him on his throne, and Rome has put him back on it each time he was driven out', source: 'Plutarch, Sulla 5; Appian, Mithridatic Wars 10–11, 60' },
  // Lucullus let Antiochus XIII rule his fathers' kingdom once Tigranes had left Syria; Pompey put him down, 64 BC
  { power: 'seleucids', from: -69, to: -64, kind: 'held', why: 'Lucullus gave him back his fathers\' kingdom when Tigranes left Syria', source: 'Appian, Syrian Wars 49, 70; Justin 40.2' },
  // Pompey took the Temple and gave Hyrcanus II back the high priesthood, 63 BC; the Parthians carried him off, 40 BC
  { power: 'judaea', from: -63, to: -41, kind: 'held', why: 'Pompey\'s legions took the Temple for him and gave him back the high priesthood', source: 'Josephus, Antiquities 14.58–79; Jewish War 1.141–158' },
  // Gabinius restored Ptolemy XII in 55 BC and left soldiers in Alexandria, the Gabiniani (Dio 39.55–58), who were still
  // there when Pompey's son took five hundred of them for his father's fleet, 49 BC (Caesar, Civil War 3.4), and when
  // they fought Caesar for the boy king Ptolemy XIII, 48 BC (Civil War 3.110): so the hold ends in 49 BC
  { power: 'ptolemies', from: -55, to: -49, kind: 'held', why: 'Gabinius\' legions put the king back on his throne, and their men stay in Alexandria', source: 'Caesar, Civil War 3.4, 3.110; Dio 39.55–58' },
  // Caesar won Cleopatra her throne in the Alexandrian war and left legions to guard it (Alexandrian War 33; Suetonius,
  // Julius 35); her war with Rome began in 32 BC
  { power: 'ptolemies', from: -47, to: -33, kind: 'held', why: 'Caesar\'s legions won her throne back for her', source: 'Alexandrian War 33; Suetonius, Julius 35' },
  // the Senate made Herod king, 40 BC, and Sosius took Jerusalem for him, 37 BC; he died in 4 BC
  { power: 'judaea', from: -37, to: -4, kind: 'held', why: 'the Senate made him king, and Sosius\' legions took Jerusalem for him', source: 'Josephus, Antiquities 14.381–389, 14.468–491; Dio 49.22' },
  // Piso put down the Bessi, who had driven Rhoemetalces out, 11 BC (Dio 54.34.5–7; Velleius 2.98)
  { power: 'thracians', from: -8, to: 12, kind: 'held', why: 'Piso\'s legions put him back on his throne when the Bessi rose', source: 'Dio 54.34.5–7; Velleius 2.98' },
  // Tiberius led an army to the East and crowned Tigranes III on the tribunal, 20 BC (Suetonius, Tiberius 9; Res Gestae 27)
  { power: 'armenia', from: -20, to: -8, kind: 'held', why: 'Tiberius led a Roman army into Armenia and crowned him', source: 'Res Gestae 27; Suetonius, Tiberius 9; Dio 54.9.4–5' },
  // Gaius Caesar gave Armenia to Ariobarzanes the Mede, whose son Artavasdes followed him (Res Gestae 27; Annals 2.4)
  { power: 'armenia', from: 2, to: 6, kind: 'held', why: 'Gaius Caesar came with an army and set his house on the throne', source: 'Res Gestae 27; Tacitus, Annals 2.4' },
  // Germanicus crowned Zeno, Artaxias III, at Artaxata, AD 18 (Tacitus, Annals 2.56)
  { power: 'armenia', from: 18, to: 34, kind: 'held', why: 'Germanicus set the crown on his head at Artaxata', source: 'Tacitus, Annals 2.56' },
  // Claudius sent Mithridates the Iberian back (Dio 60.8.1), and a Roman garrison held Gorneae for him until AD 51
  // (Tacitus, Annals 12.45)
  { power: 'armenia', from: 42, to: 50, kind: 'held', why: 'Claudius sent him back to his throne, and a Roman garrison holds Gorneae for him', source: 'Tacitus, Annals 11.8–9, 12.45; Dio 60.8.1' },
  // Corbulo set up Tigranes VI and left him a thousand legionaries, three allied cohorts and two wings of horse
  { power: 'armenia', from: 60, to: 61, kind: 'held', why: 'Corbulo set him up, and a thousand legionaries guard his throne', source: 'Tacitus, Annals 14.26' },
  // Pap was led back to his father's throne by Roman soldiers (Ammianus 27.12.9–13)
  { power: 'armenia', from: 370, to: 374, kind: 'held', why: 'Roman soldiers led him back to his father\'s throne', source: 'Ammianus 27.12.9–13' },
  // the Nabataeans first helped the Parthians in 40 BC, when Pacorus overran Syria, and paid Ventidius for it (Dio 48.41.5)
  { power: 'nabataeans', from: -61, to: -41, kind: 'waits', why: 'the Nabataeans have never taken the Parthians\' side against Rome', source: 'Dio 48.41.5' },
  // Tigranes yielded to Pompey, 66 BC (Plutarch, Pompey 33); Artavasdes II offered Crassus his horsemen and went over
  // only when Orodes invaded Armenia and the two kings made a marriage, 53 BC (Plutarch, Crassus 19, 22, 33)
  { power: 'armenia', from: -65, to: -54, kind: 'waits', why: 'Armenia keeps the peace that Tigranes made with Pompey', source: 'Plutarch, Pompey 33; Crassus 19, 22, 33' },
];
