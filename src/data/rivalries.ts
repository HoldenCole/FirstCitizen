// The old quarrels between the powers beyond the frontier, which flare into wars of their own (engine/foreignWars.ts).
// Rome is not a party: a king who is losing may beg the Senate's help. A quarrel flares only inside the windows of years
// history gives it (Round 452), and only while both powers stand (data/powers.ts); outside them its two powers keep
// the peace, whatever the dice. The wars the sources date come in their years as history's own (`dated`): with their
// sides, their kings and their endings, whatever the dice. The great dated turns of these quarrels (Babylon taken in
// 141 BC, Antiochus VII killed in 129) are told as world news (data/foreignNews.ts); these are the wars around them.

/** A window of years in which a quarrel's war is attested. */
export interface WarWindow {
  /** the first January the war can flare (BC negative); a dated war begins in it, or in the first January after it
   *  that it can, and is counted from this year */
  from: number;
  /** the January its war is over by: that year is fought, then the peace is made (in `endMonth` of the year for a
   *  dated war that has one) */
  to: number;
  /** history's own war: it comes in `from` for certain, once a game, whatever the dice, the rest after a peace, the
   *  number of wars, another war its powers fight or a war with Rome (Odaenathus fought Shapur in Rome's name); only a
   *  side that has fallen holds it back, or an older war of the same quarrel still being fought, which it waits for.
   *  It is fought to its end without an early peace or a plea to Rome, and told in its own lines */
  dated?: boolean;
  /** chance a year that its war flares (a window that is not dated); default the quarrel's */
  chance?: number;
  /** the side (a or b) that marches first; default the quarrel's attacker, else the stronger usually */
  by?: string;
  /** the side (a or b) that wins the war still being fought at `to` */
  victor?: string;
  /** a dated war: the line that opens it; the line that ends it (": the war over … ends in …'s favour." follows when
   *  it has a victor); its own lines for years of its fighting, in place of the plain ones */
  begin?: string;
  end?: string;
  lines?: { year: number; text: string }[];
  /** a dated war ends in this month of its `to` year, not in January */
  endMonth?: number;
  /** a dated war ends in the month Rome's first meeting with this power is told (data/firstContact.ts), when that
   *  meeting is what ended it; otherwise at `to` like any other */
  endsWith?: string;
  /** a partner who fights beside one side from the first, bound to it in these years (data/alliances.ts) */
  ally?: { side: string; power: string };
  /** where history tells it */
  source: string;
}

export interface RivalryDef {
  id: string;
  a: string;
  b: string;
  /** the years of all its windows (BC negative): from the first window's `from` to the last window's `to` */
  from: number;
  to: number;
  /** chance a year that it flares inside a window that sets none, while both stand and are at peace with each other */
  chance: number;
  /** what they fight over, for the news ("over Coele-Syria") */
  over: string;
  /** where history tells it */
  source: string;
  /** history's outcome in the last window: the side (a or b) that wins the war still being fought in the year `to` */
  victor?: string;
  /** the side (a or b) that marches first, where history tells who struck; otherwise the stronger usually does */
  attacker?: string;
  /** years in which history gives one side (a or b) the year's battles, as data/foreignNews.ts and the dated wars tell them */
  steer?: { from: number; to: number; side: string }[];
  /** the windows of years in which the quarrel's wars are attested, in order (Round 452): it flares in no other year */
  windows: WarWindow[];
}

/** A quarrel's span and last outcome, read from its windows. */
function quarrel(q: Omit<RivalryDef, 'from' | 'to' | 'victor'>): RivalryDef {
  const last = q.windows[q.windows.length - 1];
  return { ...q, from: Math.min(...q.windows.map((w) => w.from)), to: Math.max(...q.windows.map((w) => w.to)), victor: last.victor };
}

export const RIVALRIES: RivalryDef[] = [
  quarrel({ id: 'syria_egypt', a: 'seleucids', b: 'ptolemies', chance: 0.1, over: 'Coele-Syria and the cities of the Phoenician coast',
    source: 'Polybius 5.58-87 (Raphia, 217 BC), 16.18-19 (Panium, 200 BC), 29.27 (Eleusis, 168 BC); 1 Maccabees 11 (Philometor, 145 BC)',
    // Raphia, 217 BC (Polybius 5.82-86); Panium, 200 BC (Polybius 16.18-19); Antiochus IV takes Memphis, 169 BC, and comes
    // back in 168 (1 Maccabees 1.17-19; Livy 45.11); Ptolemy VI wins on the Oenoparas, 145 BC (1 Maccabees 11.13-18)
    steer: [{ from: -217, to: -217, side: 'ptolemies' }, { from: -200, to: -200, side: 'seleucids' }, { from: -169, to: -168, side: 'seleucids' },
      { from: -145, to: -145, side: 'ptolemies' }],
    windows: [
      // The Fourth Syrian War: Antiochus III takes back Seleucia in Pieria and Ptolemy IV's governor Theodotus hands him
      // Tyre and Ptolemais, 219 BC (Polybius 5.58-62); Ptolemy's phalanx beats him at Raphia, June 217, and he asks for
      // peace and gives up what he took in Coele-Syria (Polybius 5.79-87). At the Hannibal start it is already burning.
      { from: -219, to: -217, dated: true, by: 'seleucids', victor: 'ptolemies', endMonth: 6,
        begin: 'King Antiochus of Syria is at war with King Ptolemy of Egypt for Coele-Syria. Last year he took back Seleucia in Pieria, and Ptolemy\'s governor Theodotus went over to him with Tyre and Ptolemais.',
        end: 'At Raphia, at the edge of the desert before Egypt, King Ptolemy\'s phalanx has beaten King Antiochus, and Antiochus has asked for peace and given back the towns of Coele-Syria he took',
        source: 'Polybius 5.58-62, 5.79-87' },
      // The Fifth Syrian War: Antiochus III marches on Coele-Syria while Egypt is ruled for the boy Ptolemy V by quarrelling
      // ministers (Polybius 15.20, 15.25-33); Panium, 200 BC (Polybius 16.18-19); Gaza and the towns of Coele-Syria taken
      // (Polybius 16.22a, 16.39; Josephus, Antiquities 12.129-138; Jerome, On Daniel 11.13-16). The peace of 195 BC, with
      // Cleopatra promised to Ptolemy (Livy 33.40.3, 35.13.4; Appian, Syrian Wars 5; Jerome, On Daniel 11.17).
      { from: -202, to: -195, dated: true, by: 'seleucids', victor: 'seleucids',
        begin: 'War beyond the frontier: King Antiochus of Syria has marched into Coele-Syria to take it from Egypt, whose king is a boy and whose ministers are fighting over him.',
        end: 'King Ptolemy of Egypt has made peace with King Antiochus and is to marry his daughter Cleopatra, and the towns of Coele-Syria stay with the Syrian king',
        source: 'Polybius 16.18-19, 16.22a, 16.39; Josephus, Antiquities 12.129-138; Jerome, On Daniel 11.13-17' },
      // The Sixth Syrian War: the boy king's ministers Eulaeus and Lenaeus boast that they will take Coele-Syria back
      // (Diodorus 30.15-16), and Antiochus IV strikes first; he wins by Pelusium and takes Memphis and the young Ptolemy VI,
      // and Alexandria makes the king's brother king (1 Maccabees 1.16-19; Livy 44.19.6-14); in 168 BC he takes Cyprus and
      // marches on Alexandria (Livy 45.11), and at Eleusis, four miles out, Popillius Laenas draws his circle in the sand
      // (Polybius 29.27; Livy 45.12.3-8), in July 168.
      { from: -170, to: -168, dated: true, by: 'seleucids', victor: 'ptolemies', endMonth: 6,
        begin: 'War beyond the frontier: the ministers of young King Ptolemy of Egypt have boasted that they will take back Coele-Syria, and King Antiochus of Syria has marched on Egypt to strike first.',
        lines: [
          { year: -169, text: 'From Egypt: King Antiochus of Syria has beaten the Egyptians by Pelusium and taken Memphis, and young King Ptolemy is in his hands. In Alexandria the people have made the king\'s younger brother king instead.' },
          { year: -168, text: 'King Antiochus of Syria has come back into Egypt with his army, his fleet has taken Cyprus, and he is marching on Alexandria.' },
        ],
        end: 'Four miles from Alexandria, at Eleusis, the Roman envoy Gaius Popillius Laenas gave King Antiochus the Senate\'s decree, drew a circle round him in the sand with his staff, and told him to answer before he stepped out of it. The king has left Egypt and Cyprus',
        source: 'Diodorus 30.15-16; 1 Maccabees 1.16-19; Livy 44.19, 45.11-12; Polybius 29.27' },
      // Ptolemy VI turns on his son-in-law Alexander Balas, takes back his daughter Cleopatra and gives her to Demetrius,
      // and enters Antioch (1 Maccabees 11.1-13; Josephus, Antiquities 13.103-116); he wins on the Oenoparas and dies of his
      // wounds (data/foreignNews.ts philometor); his army goes home and his garrisons are killed (1 Maccabees 11.18-19;
      // Josephus, Antiquities 13.120). The bond of 150-146 BC (data/alliances.ts cleopatra_thea) has ended.
      { from: -145, to: -144, dated: true, by: 'ptolemies',
        begin: 'War beyond the frontier: King Ptolemy Philometor of Egypt has turned on his son-in-law, King Alexander of Syria. He has taken back his daughter Cleopatra and given her to young Demetrius, and Antioch has opened its gates to him.',
        end: 'The Egyptian army has gone home from Syria without its king, and the townsmen have killed the garrisons Ptolemy left on the coast. Demetrius reigns at Antioch, and the war for Coele-Syria is over',
        source: '1 Maccabees 11.1-19; Josephus, Antiquities 13.103-120; Polybius 39.7' },
    ] }),
  quarrel({ id: 'syria_parthia', a: 'seleucids', b: 'parthia', chance: 0.08, over: 'Media and the road to Babylon',
    source: 'Polybius 10.27-31 (Antiochus III in the East, 209 BC); Justin 36.1, 38.9-10, 41.5-6 (Mithridates I, Demetrius II, Antiochus VII)',
    // Antiochus III besieges Arsaces II, 209 BC (Polybius 10.28-31); Babylon taken, 141 BC, and Demetrius II, 138 BC (Justin 36.1, 41.6);
    // Antiochus VII wins three battles in 130 BC and dies in 129, and no Seleucid crosses the Euphrates again (Justin 38.10)
    steer: [{ from: -209, to: -209, side: 'seleucids' }, { from: -141, to: -141, side: 'parthia' }, { from: -138, to: -138, side: 'parthia' },
      { from: -130, to: -130, side: 'seleucids' }, { from: -129, to: -129, side: 'parthia' }],
    windows: [
      // Antiochus III marches through Media on Arsaces II, crosses the desert before the Parthians can wreck its underground
      // channels, takes Hecatompylos and storms Sirynx (Polybius 10.27-31); Arsaces fights bravely and is taken into
      // alliance (Justin 41.5.7), and Antiochus goes on against Bactria (Polybius 10.48-49).
      { from: -210, to: -208, dated: true, by: 'seleucids', victor: 'seleucids',
        begin: 'War beyond the frontier: King Antiochus of Syria has marched east through Media against Arsaces of Parthia, to win back the lands beyond the Caspian Gates.',
        lines: [{ year: -209, text: 'King Antiochus of Syria has crossed the desert before the Parthians could wreck its underground water channels, taken their city of Hecatompylos, and stormed Sirynx in Hyrcania.' }],
        end: 'Arsaces of Parthia has made peace with King Antiochus and become his ally, and the Syrian army marches on east against Bactria',
        source: 'Polybius 10.27-31, 10.48-49; Justin 41.5.7' },
      // Mithridates I takes Media from the Seleucids (Justin 41.6.6-7), about 148-147 BC
      { from: -148, to: -146, by: 'parthia', source: 'Justin 41.6.6-7' },
      // Mithridates I comes down from Media on Babylonia (Justin 36.1.3-4, 41.6.6-8; the Babylonian astronomical diaries:
      // Seleucia his by July 141 BC, data/foreignNews.ts babylon_falls); Demetrius II marches east and is taken, 138 BC
      // (Justin 36.1.5-6, 38.9.2-3; 1 Maccabees 14.1-3; data/foreignNews.ts demetrius_taken).
      { from: -141, to: -138, dated: true, by: 'parthia', victor: 'parthia',
        begin: 'War beyond the frontier: Mithridates, king of the Parthians, has come down out of Media against the Seleucid king Demetrius, to take the land between the rivers.',
        end: 'With King Demetrius a prisoner in Hyrcania, the Syrians have given up the fight for the land between the rivers',
        source: 'Justin 36.1, 38.9, 41.6; 1 Maccabees 14.1-3' },
      // Antiochus VII marches east with 80,000 soldiers and 300,000 followers, most of them cooks, bakers and actors (Justin
      // 38.10.1-3; Diodorus 34/35.17; Josephus, Antiquities 13.249-252), wins three battles and takes Babylon (Justin
      // 38.10.6); Phraates II lets the captive Demetrius go home to Syria to call him back (Justin 38.10.7-11), and he is
      // killed in Media in 129 BC (data/foreignNews.ts sidetes_falls).
      { from: -131, to: -129, dated: true, by: 'seleucids', victor: 'parthia',
        begin: 'War beyond the frontier: King Antiochus of Syria has marched east to win back Babylon and free his brother Demetrius, with eighty thousand soldiers and three hundred thousand camp followers, most of them cooks, bakers and actors.',
        lines: [{ year: -130, text: 'From the East: King Antiochus of Syria has won three battles against the Parthians and taken back Babylon, and the peoples of the East are coming over to him.' }],
        end: 'Phraates of Parthia, who let the captive King Demetrius go home to make trouble behind his brother, keeps the land between the rivers',
        source: 'Justin 38.10, 39.1.1; Diodorus 34/35.15-17; Josephus, Antiquities 13.249-253' },
    ] }),
  quarrel({ id: 'pergamon_bithynia', a: 'pergamon', b: 'bithynia', chance: 0.07, over: 'the lands along the Hellespont',
    source: 'Livy 28.7, 39.51; Nepos, Hannibal 10-11; Justin 32.4 (Prusias I against Eumenes II, 186-183 BC); Polybius 32.15, 33.12-13 (Prusias II against Attalus II, 156-154 BC)',
    attacker: 'bithynia',
    // Hannibal's jars of snakes win a sea fight for Prusias I, about 184 BC (Nepos, Hannibal 10.4-11.6; Justin 32.4.6-7);
    // Eumenes II beats Prusias, Ortiagon and the Galatians on land (OGIS 298, a decree of Telmessus)
    steer: [{ from: -184, to: -184, side: 'bithynia' }, { from: -183, to: -183, side: 'pergamon' }],
    windows: [
      // Prusias I falls on Attalus I's kingdom while Attalus is in Greece, 208 BC (Livy 28.7.10); both are written into
      // the peace of Phoenice, 205 BC (Livy 29.12.14)
      { from: -208, to: -205, by: 'bithynia', source: 'Livy 28.7.10, 29.12.14' },
      // Prusias I goes to war with Eumenes II over the lands along the Hellespont, with Hannibal at his court (Nepos,
      // Hannibal 10.1-2; Polybius 3.3.6; Livy 39.51.1); the Senate's envoys force both kings into peace and demand Hannibal
      // (Justin 32.4.8; Livy 39.51), in 183 BC: engine/legatiRegum.ts tells Flamininus' embassy in April.
      { from: -186, to: -183, dated: true, by: 'bithynia', victor: 'pergamon', endMonth: 5,
        begin: 'War beyond the frontier: King Prusias of Bithynia has gone to war with King Eumenes of Pergamon, Rome\'s friend, over the lands along the Hellespont. Hannibal, who fled to his court when Antiochus made peace with Rome, has his ear.',
        lines: [
          { year: -184, text: 'At sea, Hannibal has won a battle for King Prusias of Bithynia: his men threw clay jars full of snakes onto King Eumenes\' ships, and the crews, who laughed at the jars, gave way when they saw what was in them.' },
          { year: -183, text: 'King Eumenes of Pergamon has beaten King Prusias of Bithynia and his Galatian allies on land.' },
        ],
        end: 'The Senate\'s envoys have made King Prusias of Bithynia keep the peace with King Eumenes of Pergamon',
        source: 'Nepos, Hannibal 10-11; Justin 32.4.2-8; Livy 39.51.1; OGIS 298' },
      // Prusias II marches on Pergamon and plunders the temples outside it (Polybius 32.15); Rome's envoys come, and
      // Attalus II's allies invade Bithynia (Polybius 33.1, 33.7, 33.12); the peace of 154 BC: twenty decked ships and five
      // hundred talents over twenty years (Polybius 33.13).
      { from: -156, to: -154, dated: true, by: 'bithynia', victor: 'pergamon',
        begin: 'War beyond the frontier: King Prusias of Bithynia has marched on Pergamon against King Attalus, Rome\'s friend, and his men are plundering the temples outside the city.',
        end: 'King Prusias of Bithynia, with Rome\'s envoys at his court and King Attalus\' allies in his country, has made peace. He gives Attalus twenty decked ships and will pay him five hundred talents within twenty years',
        source: 'Polybius 32.15, 33.1, 33.7, 33.12-13' },
    ] }),
  // Round 452: the war the first meeting with Pontus tells (data/firstContact.ts pontus, 183 BC)
  quarrel({ id: 'pontus_pergamon', a: 'pontus', b: 'pergamon', chance: 0.07, over: 'Galatia and Paphlagonia',
    source: 'Strabo 12.3.11 (Sinope taken); Polybius 23.9, 24.1, 24.5, 25.2 (the war of Pharnaces I with Eumenes II and Ariarathes IV, 183-179 BC)',
    attacker: 'pontus',
    windows: [
      // Pharnaces I takes Sinope (Strabo 12.3.11) and overruns Galatia and Paphlagonia; Eumenes II and his father-in-law
      // Ariarathes IV of Cappadocia fight him (data/alliances.ts stratonice); the kings' envoys accuse each other before the
      // Senate, which sends envoys of its own (Polybius 23.9.1-3, 24.1.1-3; engine/legatiRegum.ts, 182 BC). The peace of
      // 179 BC: Pharnaces leaves Galatia and Paphlagonia, sends home the people he carried off, gives back Ariarathes'
      // towns and hostages, and pays the kings nine hundred talents and Eumenes three hundred more for the war (Polybius 25.2).
      { from: -183, to: -179, dated: true, by: 'pontus', victor: 'pergamon', ally: { side: 'pergamon', power: 'cappadocia' },
        begin: 'War beyond the frontier: King Pharnaces of Pontus has seized the Greek city of Sinope for his capital and sent his army into Galatia and Paphlagonia. King Eumenes of Pergamon and his father-in-law, King Ariarathes of Cappadocia, are marching against him.',
        end: 'King Pharnaces of Pontus has made peace with King Eumenes and King Ariarathes. He gives up Galatia and Paphlagonia, sends home the people he carried off, gives back the Cappadocian towns he took, and pays the kings nine hundred talents, and Eumenes three hundred more for the war',
        source: 'Strabo 12.3.11; Polybius 23.9.1-3, 24.1.1-3, 25.2' },
    ] }),
  quarrel({ id: 'pergamon_galatia', a: 'pergamon', b: 'galatians', chance: 0.3, over: 'the plunder of the Ionian cities',
    source: 'Polybius 30.1-3; Livy 45.19, 45.34 (Eumenes II\'s Galatian war, 168-166 BC)',
    attacker: 'galatians',
    windows: [
      // the Galatians fall on Eumenes II's kingdom, 168 BC, and he beats them by 166 (Polybius 30.1-3; Livy 45.19, 45.34.10-14)
      { from: -168, to: -166, by: 'galatians', victor: 'pergamon', source: 'Polybius 30.1-3; Livy 45.19, 45.34.10-14' },
    ] }),
  quarrel({ id: 'macedon_pergamon', a: 'macedon', b: 'pergamon', chance: 0.07, over: 'the islands and the coasts of Asia',
    source: 'Polybius 16.1-9 (Chios and Lade, 201 BC), 18.18-27, 18.44 (Cynoscephalae and the peace)',
    attacker: 'macedon',
    windows: [
      // Philip V takes the islands and the towns of the Asian coast and ravages the country round Pergamon; Attalus I and
      // the Rhodians fight him at sea off Chios (Polybius 16.1-9); beaten by Rome at Cynoscephalae in June 197 BC, he gives
      // up the towns of Asia (Polybius 18.18-27, 18.39, 18.44).
      { from: -201, to: -197, dated: true, by: 'macedon', victor: 'pergamon', endMonth: 6,
        begin: 'War beyond the frontier: King Philip of Macedon has sailed into the Aegean, taking the islands and the towns of the Asian coast, and his soldiers have laid waste the country round Pergamon. King Attalus and the Rhodians have put to sea against him.',
        end: 'King Philip of Macedon, beaten by the Romans at Cynoscephalae, has agreed to give up the towns he took in Asia and the islands',
        source: 'Polybius 16.1-9, 18.18-27, 18.39, 18.44' },
    ] }),
  quarrel({ id: 'numidia_carthage', a: 'numidia', b: 'carthage', chance: 0.12, over: 'the Emporia and the Great Plains',
    source: 'Livy 34.62, 40.17, 42.23-24; Polybius 31.21 (Masinissa\'s seizures, 193-161 BC); Appian, Punica 70-73 (the war of 150 BC)',
    // Masinissa beats the Carthaginian army, 150 BC, and keeps the lands he took (Appian Pun. 70-73)
    steer: [{ from: -150, to: -150, side: 'numidia' }],
    windows: [
      { from: -193, to: -192, by: 'numidia', source: 'Livy 34.62 (the Emporia ravaged, 193 BC)' },
      { from: -182, to: -181, by: 'numidia', source: 'Livy 40.17.1-6 (land seized, 182 BC)' },
      { from: -174, to: -172, by: 'numidia', source: 'Livy 42.23-24 (seventy towns and forts taken in two years, 172 BC)' },
      { from: -162, to: -161, by: 'numidia', source: 'Polybius 31.21 (the Emporia seized, 162-161 BC)' },
      // Carthage sends Hasdrubal against Masinissa, who is besieging Oroscopa, though the peace of 201 BC forbids it any war
      // without Rome's leave (Appian, Punica 70; Livy, Periochae 48); beaten, starved in its camp and surrendered, the army is
      // cut down as it marches away disarmed (Appian, Punica 72-73).
      { from: -151, to: -149, dated: true, by: 'carthage', victor: 'numidia',
        begin: 'War beyond the frontier: Carthage has sent an army under Hasdrubal against King Masinissa, who is besieging its town of Oroscopa, though the peace with Rome forbids Carthage any war without Rome\'s leave.',
        end: 'Hasdrubal\'s army, starved in its camp, has surrendered to King Masinissa, and the Numidian horsemen cut it down as it marched away disarmed',
        source: 'Appian, Punica 70-73; Livy, Periochae 48' },
    ] }),
  quarrel({ id: 'pontus_cappadocia', a: 'pontus', b: 'cappadocia', chance: 0.1, over: 'the throne of Cappadocia',
    source: 'Justin 38.1-3 (Mithridates and the Cappadocian kings); Appian Mith. 10-11, 15 (Ariobarzanes driven out and restored)',
    attacker: 'pontus',
    windows: [
      // Mithridates murders his nephew Ariarathes VII at a parley and sets up his own son, and drives out the Cappadocians'
      // own choice (Justin 38.1.5-10, 38.2.1-2)
      { from: -102, to: -99, by: 'pontus', source: 'Justin 38.1.5-10, 38.2.1-2' },
      // Tigranes, at Mithridates' wish, drives out Ariobarzanes (Justin 38.3.2; Appian Mith. 10, 15), and Manius Aquillius
      // sets him back on his throne (Appian Mith. 11)
      { from: -93, to: -89, by: 'pontus', victor: 'cappadocia', source: 'Justin 38.3.2; Appian Mith. 10-11, 15' },
    ] }),
  quarrel({ id: 'pontus_bithynia', a: 'pontus', b: 'bithynia', chance: 0.1, over: 'Paphlagonia and the Bithynian throne',
    source: 'Appian Mith. 10-19 (Nicomedes IV driven out, 90 and 88 BC; his raid into Pontus, 89 BC)',
    // Mithridates' generals rout Nicomedes IV on the Amnias, 88 BC (Appian Mith. 18-19)
    steer: [{ from: -88, to: -88, side: 'pontus' }],
    windows: [
      // Socrates, sent by Mithridates, drives out Nicomedes IV; Aquillius restores him, and he raids Pontus; the Amnias
      // (Appian Mith. 10-13, 18-19)
      { from: -91, to: -88, source: 'Appian Mith. 10-13, 18-19' },
    ] }),
  quarrel({ id: 'armenia_parthia', a: 'armenia', b: 'parthia', chance: 0.08, over: 'the throne of Armenia and the seventy valleys',
    source: 'Strabo 11.14.15 (Tigranes and the seventy valleys); Dio 36.51, 37.5-7 (Phraates III, 66-64 BC); Tacitus Ann. 12.50-51, 15.1-17 (Vologases, AD 52 and 61-63); Dio 68.17.1-3 (Osroes, AD 112-113)',
    windows: [
      // Tigranes takes back the seventy valleys and ravages the Parthian country round Ninus and Arbela (Strabo 11.14.15)
      { from: -87, to: -85, by: 'armenia', source: 'Strabo 11.14.15' },
      // Phraates III invades Armenia with the younger Tigranes, 66 BC, and quarrels with Tigranes over Gordyene until
      // Pompey's legate Afranius drives the Parthians out (Dio 36.51, 37.5-7; Plutarch, Pompey 33, 36)
      { from: -66, to: -64, by: 'parthia', source: 'Dio 36.51, 37.5-7; Plutarch, Pompey 33, 36' },
      // Vologases I invades Armenia to set his brother Tiridates on the throne, and Radamistus flees (Tacitus, Annals 12.50-51)
      { from: 52, to: 53, by: 'parthia', source: 'Tacitus, Annals 12.50-51' },
      // Tigranes VI, Corbulo's king, raids Adiabene and Vologases sends Monaeses against him; the war ends with Tiridates
      // king of Armenia by the settlement of Rhandeia, AD 63 (Tacitus, Annals 15.1-6, 15.13-17, 15.24-31). Armenia is
      // Rome's client under the governor of Syria, so the Parthians march first (engine/foreignWars.ts).
      { from: 61, to: 63, by: 'parthia', victor: 'parthia', source: 'Tacitus, Annals 15.1-6, 15.13-17, 15.24-31' },
      // R479: Osroes deposes his nephew Exedares (Axidares), "satisfactory neither to the Romans nor to the Parthians",
      // and gives Armenia to Parthamasiris, another son of Pacorus II, without Trajan's leave: the cause of Trajan's war
      // (Dio 68.17.1-3, 68.19-20). Dio gives no year for the deposition; the game's kings change in AD 113 (data/
      // powersEast.ts), and Osroes' envoys meet Trajan at Athens in the autumn of that year (data/itinera.ts it_traianus).
      { from: 112, to: 113, dated: true, by: 'parthia', victor: 'parthia',
        begin: 'War beyond the frontier: King Osroes of Parthia has sent an army into Armenia against his own nephew, King Exedares, who he says has been fit to rule neither for the Romans nor for the Parthians.',
        end: 'King Osroes has driven Exedares out of Armenia and given its diadem to another of his nephews, Parthamasiris, without asking Caesar\'s leave',
        source: 'Dio 68.17.1-3, 68.19-20' },
    ] }),
  quarrel({ id: 'germans_gauls', a: 'germans', b: 'gauls', chance: 0.12, over: 'the lands of the Sequani and the Aedui',
    source: 'Caesar BG 1.31, 1.36, 1.44 (Ariovistus called in by the Sequani; Magetobriga); Cicero, Ad Atticum 1.19.2',
    attacker: 'germans',
    windows: [
      // Ariovistus crosses the Rhine for the Sequani and Arverni, about 71 BC (in Gaul fourteen years by 58: Caesar BG
      // 1.36.7), beats the Aedui more than once (BG 1.31.3-6), and wins at Magetobriga (BG 1.31.12, 1.44.2), heard of in
      // Rome by March 60 BC (Cicero, Ad Atticum 1.19.2)
      { from: -71, to: -60, by: 'germans', victor: 'germans', source: 'Caesar BG 1.31.3-12, 1.36.7, 1.44.2; Cicero, Ad Atticum 1.19.2' },
    ] }),
  quarrel({ id: 'dacia_celts', a: 'dacians', b: 'celts', chance: 0.2, over: 'the plains of the middle Danube',
    source: 'Strabo 5.1.6, 7.3.11, 7.5.2 (Burebista destroys the Boii and the Taurisci)',
    attacker: 'dacians',
    windows: [
      // Burebista falls on the Boii of Critasirus and the Taurisci and leaves their land a desert, about 60 BC (Strabo 5.1.6,
      // 7.3.11, 7.5.2); the date is not sure, so the war may flare in any of these years
      { from: -62, to: -59, by: 'dacians', victor: 'dacians', source: 'Strabo 5.1.6, 7.3.11, 7.5.2' },
    ] }),
  quarrel({ id: 'nabataea_judaea', a: 'nabataeans', b: 'judaea', chance: 0.07, over: 'the lands east of the Jordan',
    source: 'Josephus AJ 13.374-375 (Jannaeus beaten by Obodas), 13.392 (Adida), 14.14-33 (Aretas III before Jerusalem, 65 BC), 15.106-160 (Herod\'s Arabian war, 32-31 BC)',
    // Obodas ambushes Jannaeus, c. 93 BC (Josephus AJ 13.375); Aretas III beats Aristobulus II and besieges him, 65 BC (AJ 14.19-21);
    // Herod beats the Arabs at Philadelphia, 31 BC (AJ 15.147-160)
    steer: [{ from: -93, to: -93, side: 'nabataeans' }, { from: -65, to: -65, side: 'nabataeans' }, { from: -31, to: -31, side: 'judaea' }],
    windows: [
      // Jannaeus subdues Moab and Gilead and is ambushed by Obodas I in Gaulanitis (Josephus, Antiquities 13.374-375;
      // Jewish War 1.89-90)
      { from: -94, to: -92, chance: 0.25, by: 'judaea', source: 'Josephus, Antiquities 13.374-375; Jewish War 1.89-90' },
      // Aretas III beats Jannaeus at Adida and goes home on terms (Josephus, Antiquities 13.392; Jewish War 1.103)
      { from: -84, to: -82, chance: 0.25, by: 'nabataeans', victor: 'nabataeans', source: 'Josephus, Antiquities 13.392; Jewish War 1.103' },
      // Aretas III marches with fifty thousand men for Hyrcanus, beats Aristobulus II and besieges him in the Temple
      // (Josephus, Antiquities 14.14-21; Jewish War 1.123-126); Scaurus, Pompey's legate, orders him off (data/firstContact.ts
      // nabataeans), and Aristobulus beats him at Papyron as he goes, killing about six thousand (Antiquities 14.29-33;
      // Jewish War 1.127-130). No war of these two in 70-68 or in 59 BC: Salome Alexandra and Hyrcanus II fought none, and in
      // 59 BC Jerusalem's walls were down and Judaea paid Rome tribute (Tacitus, Histories 5.9; Josephus, Antiquities 14.74);
      // the Arab war of those years was Scaurus' own march on Petra, 62 BC (Antiquities 14.80-81).
      { from: -65, to: -64, dated: true, by: 'nabataeans', victor: 'judaea', endsWith: 'nabataeans',
        begin: 'War beyond the frontier: King Aretas of the Nabataeans has marched on Judaea with fifty thousand men, to put Hyrcanus, who fled to him, on the throne in place of his brother Aristobulus. Aristobulus has been beaten and is shut up in the Temple at Jerusalem.',
        end: 'As King Aretas marched away from Jerusalem, Aristobulus came out after him and beat him at Papyron, killing some six thousand of his men',
        source: 'Josephus, Antiquities 14.14-33; Jewish War 1.123-130' },
      // Antony orders Herod to make war on Malichus, who has stopped paying Cleopatra's tribute (Josephus, Antiquities
      // 15.106-111; Jewish War 1.364-365); after Canatha and the earthquake, Herod beats the Arabs near Philadelphia, takes
      // their camp by cutting off its water, and they choose him protector of their nation (Antiquities 15.111-160; Jewish
      // War 1.366-385), in the summer of 31 BC. Both are Rome's clients now, and only Antony's order could make the war.
      { from: -32, to: -31, dated: true, by: 'judaea', victor: 'judaea', endMonth: 6,
        begin: 'War beyond the frontier: King Herod of Judaea, on Antony\'s orders, has marched on King Malichus of the Nabataeans, who has stopped paying the tribute he owes Queen Cleopatra.',
        end: 'Herod has beaten the Arabs near Philadelphia, across the Jordan, and taken the camp they fled to by cutting off its water; the Nabataeans have sued for peace and taken him as the protector of their nation',
        source: 'Josephus, Antiquities 15.106-160; Jewish War 1.364-385' },
      // King Aretas IV destroys the army of Herod Antipas, AD 36 (Antiquities 18.109-115): Judaea is no kingdom then (data/
      // powersEast.ts gaps), so it is told as world news (data/foreignNews.ts aretas_antipas) and the march on Petra it
      // brings as a scene (engine/legatiRegum.ts).
    ] }),
  quarrel({ id: 'iberia_armenia', a: 'caucasus', b: 'armenia', chance: 0.08, over: 'the throne of Armenia',
    source: 'Tacitus Ann. 6.32-36 (Pharasmanes puts his brother on the Armenian throne, AD 35), 12.44-47 (Radamistus, AD 51)',
    // Pharasmanes takes Armenia for his brother and beats the Parthian Orodes, AD 35-36 (Tacitus Ann. 6.33-35); Radamistus takes it, AD 51 (Ann. 12.45-47)
    attacker: 'caucasus',
    steer: [{ from: 35, to: 36, side: 'caucasus' }, { from: 51, to: 51, side: 'caucasus' }],
    windows: [
      // Pharasmanes, with Rome's leave, has Arsaces poisoned and takes Artaxata for his brother Mithridates (Tacitus, Annals
      // 6.32-33), beats Orodes (6.34-35, data/foreignNews.ts pharasmanes); Artabanus, with Vitellius on the Euphrates and his
      // nobles against him, gives up Armenia (6.36). Armenia's king in AD 35 is the brother himself (data/powersEast.ts), so
      // the war has its own lines.
      { from: 35, to: 36, dated: true, by: 'caucasus', victor: 'caucasus',
        begin: 'War beyond the frontier: King Pharasmanes of Iberia, with Rome\'s leave, has marched into Armenia to set his brother Mithridates on its throne. The Parthian prince Arsaces, whom his father put there, has been poisoned by his own servants, and Artaxata is taken.',
        end: 'King Artabanus of the Parthians, with the legions of Syria on the Euphrates and his own nobles turning against him, has given up his war for Armenia, and Mithridates the Iberian holds its throne',
        source: 'Tacitus, Annals 6.32-36' },
      // Radamistus, Pharasmanes' son, invades Armenia; his uncle Mithridates shuts himself up in Gorneae with its Roman
      // garrison, is lured out on an oath of no sword or poison and smothered under a heap of clothes (Tacitus, Annals
      // 12.44-47). Radamistus is Armenia's king in AD 51 (data/powersEast.ts), so the war has its own lines.
      { from: 51, to: 52, dated: true, by: 'caucasus', victor: 'caucasus',
        begin: 'War beyond the frontier: Radamistus, son of King Pharasmanes of Iberia, has invaded Armenia with an Iberian army, and his uncle, King Mithridates, has shut himself up in the fort of Gorneae with its Roman garrison.',
        end: 'Radamistus holds Armenia. He swore his uncle Mithridates no harm by sword or poison, lured him out of Gorneae, and had him smothered under a heap of clothes',
        source: 'Tacitus, Annals 12.44-47' },
    ] }),
  // R479: the Alans, counted among the Sarmatians (data/powersWest.ts; their road on the map is data/migrationes.ts
  // alans), are let through the gates of the Caucasus by the king of the Hyrcanians, plunder Media, whose king Pacorus
  // flees into the hills and ransoms his wife and concubines for a hundred talents, and fall on Armenia, where King
  // Tiridates is nearly dragged from his horse by a noose and cuts it with his sword; they go home with their captives
  // and plunder (Josephus, Jewish War 7.244-251). Josephus tells it after the fall of Masada and gives no year: AD 72,
  // with Tiridates' last year in data/powersEast.ts. Vologaeses' plea to Vespasian against the Alans, AD 75 (engine/
  // curiaGentium.ts cg_alans), speaks of a later raid.
  quarrel({ id: 'alani_armenia', a: 'sarmatians', b: 'armenia', chance: 0.1, over: 'the plunder of Media and Armenia',
    source: 'Josephus, Jewish War 7.244-251',
    attacker: 'sarmatians',
    windows: [
      { from: 72, to: 73, dated: true, by: 'sarmatians', victor: 'sarmatians',
        begin: 'War beyond the frontier: the Alans, horsemen from the steppe north of the Caucasus, have come south through the mountain gates, which the king of the Hyrcanians opened for them. They have stripped Media bare, and its king, Pacorus, has fled into the hills and paid a hundred talents to have his wife and concubines back. Now they are riding into Armenia.',
        end: 'The Alans have gone home through the Caucasus with their captives and their plunder. King Tiridates of Armenia met them in the field and was nearly taken alive: a noose thrown from far off caught him, and he got free only by cutting it with his sword',
        source: 'Josephus, Jewish War 7.244-251' },
    ] }),
  // R479: between Trajan's two wars Decebalus took a piece of the Iazyges' country, which Trajan would not give back to
  // them when they asked (Dio 68.10.3); Dio gives no year, only that it was before the second war, so the war is dated to
  // the years of the peace, AD 103-104 (data/peaces.ts trajan_decebalus). The Iazyges are the Sarmatians of the plain
  // west of Dacia; the Roxolani, who rode with Decebalus (data/alliances.ts roxolani_decebalus), are their kin east of it.
  quarrel({ id: 'dacia_iazyges', a: 'dacians', b: 'sarmatians', chance: 0.1, over: 'the plain at the foot of the Dacian mountains',
    source: 'Dio 68.10.3',
    attacker: 'dacians',
    windows: [
      { from: 103, to: 104, dated: true, by: 'dacians', victor: 'dacians',
        begin: 'War beyond the frontier: King Decebalus of Dacia, who swore to count Rome\'s friends as his own, has fallen on the Iazyges, the Sarmatians of the plain west of his mountains, and is taking their grazing land for himself.',
        end: 'The Iazyges have given up the fight, and Decebalus keeps the land he took from them; they say they will ask Rome to give it back',
        source: 'Dio 68.10.3' },
    ] }),
  // R479: the Alans again, AD 135, set on, it was said, by Pharasmanes of Iberia: they ravage Albania and Media and then
  // threaten Armenia and Cappadocia, and stop, bought off by Vologaeses' gifts and afraid of Flavius Arrianus, governor
  // of Cappadocia, who marched out against them (Dio 69.15.1; Arrian, Order of Battle against the Alans). Some take Dio's
  // Vologaesus for the king of Armenia; the game has the Parthian king, whose envoys complain of Pharasmanes to Hadrian
  // the next year (data/foreignNews.ts vologaeses_pharasmanes). Dated: the Sarmatians are Rome's clients on the Danube
  // in these years, and a client opens no war of his own (engine/foreignWars.ts flare).
  quarrel({ id: 'alani_media', a: 'sarmatians', b: 'parthia', chance: 0.1, over: 'the plunder of Albania and Media',
    source: 'Dio 69.15.1; Arrian, Order of Battle against the Alans',
    attacker: 'sarmatians',
    windows: [
      { from: 135, to: 136, dated: true, by: 'sarmatians',
        begin: 'War beyond the frontier: the Alans are loose south of the Caucasus again. King Pharasmanes of Iberia, men say, opened the passes for them; they have plundered Albania and the Parthians\' Media, and their bands are riding on towards Armenia and Cappadocia.',
        end: 'The Alans have gone home through the Caucasus, bought off with King Vologaeses\' gifts and in no hurry to meet Flavius Arrianus, the governor of Cappadocia, who marched out against them with his legions',
        source: 'Dio 69.15.1; Arrian, Order of Battle against the Alans' },
    ] }),
  // R479: King Tiberius Julius Sauromates II of the Bosporus "subdued the Siraces and the Scythians" (the inscription of
  // AD 193 from Tanais, CIRB 1237; Corpus Inscriptionum Regni Bosporani). The years of the war are not known: it may
  // flare in any of the years before the stone, and the Bosporus is a client with no Roman province beside it, so a
  // king who is losing may send to Caesar (engine/foreignWars.ts).
  quarrel({ id: 'bosporus_siraces', a: 'bosporus', b: 'sarmatians', chance: 0.1, over: 'the steppe east of the Maeotis',
    source: 'CIRB 1237 (Sauromates II, AD 193)',
    windows: [
      { from: 190, to: 193, chance: 0.4, by: 'bosporus', victor: 'bosporus', source: 'CIRB 1237' },
    ] }),
  quarrel({ id: 'persia_armenia', a: 'persia', b: 'armenia', chance: 0.09, over: 'the throne of Armenia',
    source: 'Dio 80.3.3 (Ardashir repulsed); Res Gestae Divi Saporis and Zonaras 12.21 (Armenia taken, AD 252); Julian, Orations 1.20-21; Faustus of Byzantium 3.20-21 (Shapur II)',
    attacker: 'persia',
    // Shapur I takes Armenia, AD 252 (Res Gestae Divi Saporis 1)
    steer: [{ from: 252, to: 252, side: 'persia' }],
    windows: [
      // Ardashir attacks Armenia and is thrown back by the Armenians, some Medes and the sons of Artabanus (Dio 80.3.3)
      { from: 227, to: 229, by: 'persia', source: 'Dio 80.3.3' },
      // Shapur I takes Armenia, and Tiridates II flees to the Romans (Res Gestae Divi Saporis; Zonaras 12.21)
      { from: 251, to: 253, by: 'persia', victor: 'persia', source: 'Res Gestae Divi Saporis; Zonaras 12.21' },
      // Shapur II, king from his birth in 309, makes war on Armenia and Rome only in his manhood, after Constantine's death
      // in 337 (Julian, Orations 1.18-21); no war of his before that. Tiran is betrayed to the Persians and blinded, about
      // 350 (Faustus of Byzantium 3.20-21).
      { from: 337, to: 339, by: 'persia', source: 'Julian, Orations 1.18-21' },
      { from: 348, to: 350, by: 'persia', source: 'Faustus of Byzantium 3.20-21' },
    ] }),
  quarrel({ id: 'palmyra_persia', a: 'palmyra', b: 'persia', chance: 0.2, over: 'the Euphrates and the road to Ctesiphon',
    source: 'Festus 23; SHA Gallieni 10, 12; Zosimus 1.39 (Odaenathus marches on Ctesiphon, AD 262 and 266)',
    // Odaenathus harries Shapur back over the Euphrates, AD 260, and marches on Ctesiphon in 262 and 266 (data/foreignNews.ts
    // odaenathus); the quarrel dies with him, AD 267 (SHA Gallieni 13.1), and Persia fights Rome, not Zenobia
    attacker: 'palmyra',
    steer: [{ from: 261, to: 267, side: 'palmyra' }],
    windows: [
      // Valerian is taken in June 260 (data/foreignNews.ts valerian_taken); Odaenathus falls on Shapur's army as it goes home
      // with the spoils of Syria (Festus 23; Historia Augusta, Gallieni 10.1-3; Zosimus 1.39.1), so the war is counted from
      // the January after; he marches to Ctesiphon in 262 and again later (Historia Augusta, Gallieni 10, 12; Zosimus 1.39).
      { from: 261, to: 267, dated: true, by: 'palmyra', victor: 'palmyra',
        begin: 'War beyond the frontier: Odaenathus of Palmyra has fallen on King Shapur\'s army as it went home over the Euphrates, laden with the plunder and the captives of Syria, and taken much of its baggage.',
        end: 'Odaenathus has come back from the walls of Ctesiphon a second time, and the Persians keep to their own side of the Euphrates',
        source: 'Festus 23; Historia Augusta, Gallieni 10, 12; Zosimus 1.39' },
    ] }),
  // R471: the Aetolians (data/powersGraecia.ts) and Philip V. The Social War: the Hellenic League declares war on the
  // Aetolians at Corinth in 220 BC for their raids on the Peloponnese (Polybius 4.3–26); Philip takes Oeniadae and the
  // towns of Acarnania in 219 (Polybius 4.61–66); the Aetolians burn Dium and sack Dodona (Polybius 4.62, 4.67), and
  // Philip falls on Thermum in 218 and throws down its statues (Polybius 5.7–9); at Naupactus in the late summer of 217,
  // after the news of Trasimene, each side keeps what it holds, and Agelaus warns the Greeks of "the cloud in the west"
  // (Polybius 5.101–105). Their later war (211–206 BC) is Rome's own war with Philip, told in data/foreignNews.ts.
  quarrel({ id: 'aetolia_macedon', a: 'aetolians', b: 'macedon', chance: 0.1, over: 'the raids on the Peloponnese and the towns of Acarnania',
    source: 'Polybius 4.3–37, 4.61–67, 5.2–30, 5.91–105',
    attacker: 'macedon',
    windows: [
      { from: -218, to: -217, dated: true, by: 'macedon', victor: 'macedon', endMonth: 8,
        begin: 'War beyond the frontier: King Philip of Macedon and his Greek allies, the Achaeans first among them, are at war with the Aetolians, who have plundered the Peloponnese for years. The young king spent last summer taking their towns in Acarnania.',
        lines: [{ year: -217, text: 'From Greece: King Philip of Macedon fell on the Aetolians\' sanctuary at Thermum last summer, burned its porticoes and threw down its statues, in payment for their sack of Dium and Dodona.' }],
        end: 'At Naupactus the Aetolians have made peace with King Philip and his allies, each side keeping what it holds. Their spokesman Agelaus told the Greeks to look to the cloud rising in the west, where Rome and Carthage are fighting for the world',
        source: 'Polybius 4.61–67, 5.7–9, 5.101–105' },
    ] }),
];
