// What was made of each emperor when he was dead (R556): a god by the Senate's vote, a name to be cut out of the stones, or
// neither. One line of history for each, so that Trajan and Julian are not judged in the same words. Off this list (a man the
// game put on the throne) the Senate decides as the player and his successor have it (engine/religion.ts deification).
// Eutropius' Breviary gives who was "entered among the gods" from Augustus to Jovian; the rest beside each name.
// Pure: no imports.

export interface Memory {
  /** 'told': another scene tells it (engine/damnatio.ts) */
  fate: 'god' | 'damned' | 'none' | 'told';
  /** the scene in the House ('god' and 'damned'), or the one line the log has ('none') */
  text: string;
}
export const MEMORY: Record<string, Memory> = {
  // Dio 56.42-46; Tacitus, Annals 1.8-11, 1.54
  octavian: { fate: 'god', text: 'Augustus was burned on the Field of Mars, and an eagle was let go from the top of the pyre. An ex-praetor will take his oath that he saw the dead man himself go up. The House is to vote him a god, with a temple, a college of priests drawn from the first families, and Livia for his priestess. Nobody has prepared anything to say against it. There are men here with grey hair who have never known another master.' },
  // Dio 58.28, 59.3.7: Gaius asked and did not press it
  tiberius_c: { fate: 'none', text: 'Gaius asked the Senate to give Tiberius the honours Augustus had. The Senate put the matter off, and Gaius has not asked again. Tiberius is not a god, and nobody has moved that his name be cut out. In the streets they had wanted him thrown in the Tiber.' },
  // Suetonius, Claudius 11.3; Dio 60.4.5
  caligula: { fate: 'none', text: 'The Senate wished to damn the memory of Gaius, and Claudius would not have it. His acts are void, and his statues went from their places in the night, by the emperor\'s order, without anybody\'s having voted anything.' },
  // Suetonius, Claudius 45; Seneca, Apocolocyntosis; Dio 60.35
  claudius_e: { fate: 'god', text: 'Claudius has had a funeral like that of Augustus, and Nero spoke over him, in words that Seneca wrote. When he came to the dead man\'s wisdom somebody laughed, and then a good many people. Now he is to be a god. The widow wants a temple on the Caelian, and will be his priestess. Seneca\'s brother says that they got him to heaven with a hook, and there is a small book going round, about what they made of him there, that everyone has read and nobody has seen. Mushrooms, Nero calls the food of the gods.' },
  nero_f: { fate: 'told', text: '' },
  galba: { fate: 'none', text: 'Nobody has asked the Senate to judge Galba. His steward found the head and put it in the tomb with the rest of him.' },
  otho: { fate: 'none', text: 'Otho lies at Brixellum under a small stone with his name on it. The Senate has been asked for nothing on his account.' },
  vitellius: { fate: 'none', text: 'Vitellius\' statues are down, and what the Senate voted him is void. No one moves that he be made a god, and no one takes the trouble to move the other thing.' },
  // Suetonius, Vespasian 23.4; Pliny, Panegyric 11.1
  vespasian: { fate: 'god', text: 'When Vespasian felt his last illness come on he said, "Oh dear, I think I am turning into a god." Titus has asked the House to see to it. There is some smiling, and it is not unkind. At the funeral the chief actor of the mimes wore his mask, and asked what it all cost, and on hearing the figure told them to give him the money and throw him in the river.' },
  // Suetonius, Titus 11; Pliny, Panegyric 11.1
  titus: { fate: 'god', text: 'The senators ran to the House before they were called, while the doors were still shut, and said more good of Titus dead than they had said of him alive. His brother has given him one honour, which is this one: he is to be a god. He has given him nothing else, and speaks of him often, with little sideways remarks. It is noticed who smiles.' },
  domitian: { fate: 'told', text: '' },
  // Pliny, Panegyric 11.3
  nerva: { fate: 'god', text: 'Trajan is on the Rhine, and has written that Nerva is to be a god, and that he asks it as a son. There is a vote. Nerva reigned for sixteen months, and never put a senator to death, and in the end chose the right man. More than one god has been made for less.' },
  // Dio 69.2.3; the title Optimus: Pliny, Panegyric 2.7; Eutropius 8.5.3
  trajan_f: { fate: 'god', text: 'Trajan\'s ashes have come home from Cilicia in a golden urn, and are to lie at the foot of his own column, inside the city, where no man has been buried before. Hadrian has written to ask, very courteously, that the House make him a god. It has done it already, by acclamation, and has voted a good deal that Hadrian did not ask for. It called him the Best while he was alive, and it meant it. There is no other side to this question.' },
  // Dio 69.23.3, 70.1; Historia Augusta, Hadrian 27, Antoninus 5
  hadrian: { fate: 'god', text: 'The House does not want to make Hadrian a god. It wants to cancel his acts. It remembers the four consulars who were killed when he began, and the men who were killed when he was ending. Antoninus, whom he adopted, has come here in tears. If Hadrian was a wicked man, he says, then what Hadrian did is void, and one of the things he did was to adopt me. The soldiers are fond of the dead man too. So the House is thinking again.' },
  // Historia Augusta, Antoninus 13.3-4; Marcus 7.10-11
  antoninus: { fate: 'god', text: 'Everybody asks it at once, for everybody thinks it. Antoninus reigned for twenty-three years, and spilled no citizen\'s blood that he could help, and is compared to Numa. He is to have a priest, a temple beside his wife\'s, games, and a college of his own. An old senator says that it is the first time in his life that he has listened to one of these and agreed with all of it.' },
  // Historia Augusta, Marcus 18.2-8
  marcus: { fate: 'god', text: 'The Senate and the people did not wait to be told in what place to stand, but called out together, on the day of the funeral itself, that Marcus was a god. Nobody weeps for him, because they are sure that he was lent by the gods and has gone back. A man who has no picture of him in his house is thought to be a man with something wrong with him.' },
  commodus: { fate: 'told', text: '' },
  // Dio 75.4-5; Historia Augusta, Pertinax 14-15
  pertinax: { fate: 'god', text: 'Pertinax has been dead for some months, and his head was carried round the camp on a pole. Severus wants him to have what he should have had. A likeness of him in wax has lain in state in the Forum, and a pretty boy kept the flies off it with a peacock\'s feathers, as if he were asleep. Now the House is to make him a god. Severus calls himself Pertinax. It is a very handsome funeral, and it is also a claim.' },
  // Herodian 4.2; Dio 76.15 (the urn)
  severus: { fate: 'god', text: 'Severus came home from Britain in a small urn of purple stone. He is said to have looked at it before he died, and told it that it would hold a man whom the world could not. For seven days his likeness in wax lay on an ivory bed, and the doctors came each morning to say that he was worse. Now the House is to vote him a god. His two sons sit on either side, and have each brought his own guards.' },
  // Dio 79.9; Historia Augusta, Macrinus 5.9, 6.8: the soldiers demanded it
  caracalla: { fate: 'god', text: 'The soldiers want Caracalla to be a god. Macrinus, who is supposed to have had him killed, has written that he sees no objection. The House hated him more than it has hated any man, and on the first news it said so, for an afternoon. Then somebody counted the legions. The motion is to be put. It calls him Antoninus the Great.' },
  macrinus: { fate: 'none', text: '' },
  // Dio 80.17-21; Herodian 5.8.8-10
  elagabal: { fate: 'damned', text: 'His body was dragged through the city by the soldiers, and pushed at a sewer that was too narrow for it, and went into the Tiber with a weight. The House votes that the name of Antoninus is to come off his stones, and that no emperor is to use it again. The black stone is to go home to Emesa. A doorkeeper of the House remembers that he was civil to him once, and has told nobody but you.' },
  // consecrated by the Senate in 238, after Maximinus: Historia Augusta, Alexander 63.3; the priests of ILS 1315
  severus_a: { fate: 'none', text: 'Alexander is dead with his mother, and the soldiers have an emperor of their own. The senators grieve, and are careful how. No one has asked in the House what honours he is to have. It is understood that this is not the year to ask.' },
  // Herodian 7.7, 8.5.8-9; Historia Augusta, Maximini 26
  maximinus: { fate: 'damned', text: 'His head came to Rome on horseback, in four days from Aquileia, and the messenger rode straight into the theatre with it. The House declared Maximinus an enemy while he was still alive, which it had not dared to do for anyone in a long time. Now it is to vote that his name be taken off the stones. He never saw Rome. A good many of the milestones have nothing else on them.' },
  // Eutropius 9.2.3; Historia Augusta, Gordians 31
  gordian: { fate: 'god', text: 'The army raised a mound for Gordian by the Euphrates, and brought the rest of him home. Philip has written to the House with great feeling, and asks that the young man be a god. The House votes it at once, and for the once it is not flattery. He was six years on the throne and nobody can think of anybody whom he harmed.' },
  philip_e: { fate: 'none', text: '' },
  // Eutropius 9.4
  decius: { fate: 'god', text: 'No one has found Decius. He is the first emperor to be killed in battle by an enemy, and it was in a marsh, and there is nothing to burn. The House is to vote him a god with his elder son. The Christians say that he was left for the birds, and that they had told him so.' },
  gallus: { fate: 'none', text: '' }, aemilian: { fate: 'none', text: '' }, valerian: { fate: 'none', text: '' },
  // Aurelius Victor 33.27, 33.31-34
  gallienus: { fate: 'god', text: 'On the first news the House had Gallienus\' ministers and kinsmen thrown down the Gemonian Stairs, and a treasury official had his eyes put out before it, and there was cheering. He had taken the armies away from the senators. Now Claudius has written from the camp. The killing is to stop, and Gallienus is to be a god: the soldiers wish it. There is a silence of some length. Then it is put to the vote.' },
  // Eutropius 9.11.2; Aurelius Victor 34
  claudius_g: { fate: 'god', text: 'Claudius beat the Goths and died of the plague they left behind them. The House votes him a god, a golden shield for its own wall, and a golden statue on the Capitol, ten feet high. These are not times when there is much gold. It is voted without a word against it, and some of those voting had wept.' },
  // Eutropius 9.15.2; Historia Augusta, Aurelian 41
  aurelian: { fate: 'god', text: 'The army has written that Aurelian was killed by mistake, and wants him to be a god. The House, which he used to frighten, is glad to be asked for something so easy. An old man says that he put back the world, and built the wall, and that one was afraid the whole time. He is asked if he is speaking for the motion, and says that he supposes he is.' },
  tacitus_e: { fate: 'none', text: '' }, florian: { fate: 'none', text: '' },
  // Historia Augusta, Probus 21.4, 23; the birthdays of the consecrated emperors in the calendar of 354 include him
  probus: { fate: 'god', text: 'The soldiers who killed Probus have built him a great tomb, with a verse on it to say that he was honest, as his name was. Now the House is to vote him a god. He used to say that there would soon be no need of soldiers. They had not liked the sound of that.' },
  // DIVO CARO on the coins of his sons
  carus: { fate: 'god', text: 'There is not much of Carus to bury, for his tent burned with him in it. His sons have already put him on their coins as a god, with an eagle, so that the House is voting for something that is in its purse. It votes.' },
  carinus: { fate: 'none', text: '' },
  // Eutropius 9.28: the only private man ever to be entered among the gods
  diocletian: { fate: 'god', text: 'Diocletian has died among his cabbages at Spalatum. He had been a private man for years, and no private man has ever been made a god before. It is to be done, all the same.' },
  diocletian_r: { fate: 'god', text: 'Diocletian has died among his cabbages at Spalatum. He had been a private man for years, and no private man has ever been made a god before. It is to be done, all the same.' },
  constantius: { fate: 'god', text: 'Constantius is dead at Eboracum, where Severus died, and his son has been hailed over the body. The House is to vote him a god. He pulled down some churches because he was told to, and killed nobody. Even the Christians speak well of him.' },
  // the coins DIVO MAXIMIANO struck by Maxentius and by Daia
  galerius: { fate: 'god', text: 'Galerius rotted for a year, and at the end asked the Christians to pray for him. It did not help, and they say that they are not surprised. Now there are coins with his altar on them, and he is to be entered among the gods.' },
  // Aurelius Victor 40.26: his works given to Flavius' name; ILS 694 "the tyrant"
  maxentius: { fate: 'damned', text: 'The House has to say what it thinks of Maxentius, and it thinks that he was a tyrant. It had thought so for six years without mentioning it. His acts are to be void, and his name is to come off. The great basilica by the Sacred Way is not quite finished, and neither is the temple he gave his dead son. It is to be voted that Constantine built them.' },
  maxentius_y: { fate: 'damned', text: 'The House has to say what it thinks of Maxentius, and it thinks that he was a tyrant. It had thought so for six years without mentioning it. His acts are to be void, and his name is to come off. The great basilica by the Sacred Way is not quite finished, and neither is the temple he gave his dead son. It is to be voted that Constantine built them.' },
  // Eusebius, Life of Constantine 4.60, 4.69-73; Eutropius 10.8.2; the coins DV CONSTANTINVS PT AVGG with the chariot and the hand
  constantine: { fate: 'god', text: 'Constantine was baptised on his deathbed, and is buried at Constantinople in the church of the Apostles, which he had built for it. There are twelve monuments there, six on each side, one for every Apostle, and he had himself put in the middle. Rome asked for the body and did not get it.\n\nThe House is to do for him what it has done for the others, and enter him among the gods. Nobody has forbidden it. The mint has the coin ready: he is driving a chariot up to heaven, and a hand is coming down to help him, and it does not say whose.' },
  constantine_y: { fate: 'god', text: 'Constantine was baptised on his deathbed, and is buried at Constantinople in the church of the Apostles, which he had built for it. There are twelve monuments there, six on each side, one for every Apostle, and he had himself put in the middle. Rome asked for the body and did not get it.\n\nThe House is to do for him what it has done for the others, and enter him among the gods. Nobody has forbidden it. The mint has the coin ready: he is driving a chariot up to heaven, and a hand is coming down to help him, and it does not say whose.' },
  constans: { fate: 'none', text: '' }, magnentius: { fate: 'none', text: '' },
  // Eutropius 10.15.2; Ammianus 21.16.20; Gregory of Nazianzus, Oration 5.16-17
  constantius_ii: { fate: 'god', text: 'Constantius is buried at Constantinople beside his father, in the church of the Apostles. Julian, who had been marching to fight him, met the coffin at the harbour, and walked before it with his head bare. The Christians say that angels were heard over the Taurus.\n\nIt was Constantius who had the altar carried out of this room. He is to be entered among the gods all the same, because Julian wishes his cousin to have what is usual, and there is a certain enjoyment on the old benches in doing it properly.' },
  // Eutropius 10.16.2; Ammianus 25.9.12-13, 25.10.4-5; Libanius, Oration 18.304
  julian: { fate: 'god', text: 'Julian is buried outside Tarsus, by the road, across from Maximinus Daia, and the Christians say that the company suits him. He had meant to go back there. Some towns have set his statue among those of their gods, and say that prayers have been answered.\n\nThe House is to enter him among the gods. There has been a Christian on the throne since the day after he died, who has not objected. For half of the benches it is what is always done. The other half have loved very few emperors, and they stand up to vote.' },
  // Eutropius 10.18.2: "by the kindness of the princes who succeeded him"
  jovian: { fate: 'god', text: 'Jovian reigned for less than eight months and never got as far as Constantinople. They have taken him on there, and he lies in the church of the Apostles. By the kindness of the men who came after him he is to be entered among the gods. No one here ever saw him. A clerk has to be asked how his father\'s name is spelt, for the stone.' },
  // Ammianus 30.10.1; Symmachus, Relatio 3.19-20 and Ausonius call him divus
  valentinian: { fate: 'god', text: 'Valentinian has been embalmed, and is on his way to Constantinople, to lie among the emperors in the church of the Apostles. In the laws of his sons he is already "the deified". It is a word now. There will not be an eagle, or a priest, or a temple. The House is asked to enter him in the list.' },
  // Ambrose, On the Death of Valentinian 79; Letters 53: buried in porphyry at Milan
  gratian: { fate: 'none', text: 'Maximus will not give up Gratian\'s body, though he has been asked for it. In the laws he is "the deified Gratian". No vote was taken. He was the first who would not have the chief priest\'s robe when it was brought to him, and nobody has cared to propose him for a god.' },
  valentinian_ii: { fate: 'none', text: 'Young Valentinian is at Milan in a coffin of porphyry, near his brother. The bishop, who had been on the road to baptise him, preached that the wish was enough. There was nothing for the Senate to vote.' },
  // Codex Theodosianus 15.14.6-8
  maximus_e: { fate: 'none', text: 'A law has come to be posted: everything that the tyrant Maximus gave, granted or judged is void, and is to be put out of mind. The Senate was not asked to damn him. It was told that it had never obeyed him.' },
  // Codex Theodosianus 15.14.9-12
  eugenius: { fate: 'none', text: 'The time of the tyrant Eugenius is to be counted, says the law, as if it had not been. Men may keep the property they had before it. The honours that he gave them they never held.' },
  // Ambrose, On the Death of Theodosius; Consularia Constantinopolitana, 8 November 395
  theodosius: { fate: 'none', text: 'Theodosius lay forty days at Milan, and the bishop preached over him, and told the soldiers that they owed the sons what they had owed the father. He is to be taken to Constantinople, to lie in the church of the Apostles beside the others. In the laws he is "of deified memory". There is no one now who would ask the Senate to vote about it.' },
  // Paul the Deacon, Roman History 13.7 (the mausoleum by St Peter's)
  honorius: { fate: 'none', text: 'Honorius has been buried in Rome, in the round tomb that he had built beside Saint Peter\'s for himself and his house.' },
  johannes: { fate: 'none', text: 'A law has come: what the tyrant John did is undone. The clergy have their own courts again, and his name is not to be used for dating.' },
  valentinian_iii: { fate: 'none', text: 'Two of his own guards killed Valentinian, and nobody has been punished for it. His murderers are at court. It is not known who saw to the burial.' },
  petronius_maximus: { fate: 'none', text: '' },
};
/** From the sons of Valentinian no emperor's godhead was put to the vote at Rome: "deified" is a word in the laws. */
export const LAST_VOTE = 380;
