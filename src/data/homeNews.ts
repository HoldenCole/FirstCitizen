// The news of Rome that every man in the city heard: great days of the last Republic and of the third and fourth centuries
// that no scene of the game tells. Told once, in its month, while the men it names live and stand where history had them
// (engine/homeNews.ts); silent in a game that has gone another way.

export interface HomeNews {
  id: string;
  /** the month it is told in, and the last month it can still be told in */
  at: [number, number];
  until: [number, number];
  /** famous men (data/contemporaries.ts keys) who must be alive, and neither exiled nor fled, for it to have happened (a|b: whichever key he has in this start) */
  men: string[];
  /** ...and the office one of them must have held in a year */
  held?: [string, string, number];
  /** the man who must be on the throne (null: the Republic must stand) */
  throne: string[] | null;
  /** an earlier line that must have been told first */
  after?: string;
  text: string;
  source: string;
}

export const HOME_NEWS: HomeNews[] = [
  { id: 'mancinus_handed_over', at: [-136, 4], until: [-136, 9], men: [], throne: null,
    text: 'The Senate will not keep the treaty of Mancinus, and to free Rome of the oath it has given back the man who swore it. The consul Furius Philus had him led to the gate of Numantia, stripped, with his hands bound, and left there. The Numantines would not take him. He stood before the wall until night, and then was brought back to the camp.',
    source: 'Cicero, On Duties 3.109; Appian, Iberica 83; Plutarch, Tiberius Gracchus 7; Velleius 2.1.5' },
  // the month is not recorded: the summer of the consuls Piso and Laenas
  { id: 'viriathus_dead', at: [-139, 7], until: [-139, 11], men: [], throne: null,
    text: 'Viriathus is dead. He sent three friends to the Roman camp to talk of peace, and they came back to him with a price agreed. He slept little, and in his armour, and his friends might come in to him at any hour, so they came in and cut his throat where the armour stopped. They have asked for their money. They have been told that they may keep what they had in advance, and that for the rest they must apply to Rome.',
    source: 'Appian, Iberica 74; Livy, Summaries 54' },
  { id: 'fregellae_falls', at: [-125, 8], until: [-125, 11], men: [], throne: null,
    text: 'Fregellae is gone. It was a Latin town that had stood by Rome against Hannibal, and it took up arms alone, when it heard that the allies would not be made citizens after all. The praetor Lucius Opimius was let in by one of its own men, Numitorius Pullus. The walls are down, and the people are to be settled in the plain, at a new town, Fabrateria. No other town moved.',
    source: 'Livy, Summaries 60; Cicero, On Ends 5.62; Velleius 1.15.4, 2.6.4' },
  { id: 'bona_dea', at: [-62, 11], until: [-61, 1], men: ['caesar', 'clodius'], throne: null,
    text: 'The women were keeping the night of the Good Goddess at Caesar\'s house, where no man may come, when a maid found a lute-player whose voice was a man\'s. All Rome says it was Publius Clodius, in a woman\'s dress, come for Caesar\'s wife. The Vestals have kept the rites again from the beginning.',
    source: 'Plutarch, Caesar 9-10; Cicero, Letters to Atticus 1.12.3, 1.13.3' },
  { id: 'bona_dea_trial', at: [-61, 4], until: [-61, 6], men: ['cicero', 'clodius'], throne: null, after: 'bona_dea',
    text: 'Clodius is acquitted of sacrilege, by thirty-one votes to twenty-five. He swore he was at Interamna on the night; Cicero swore he had seen him in Rome that very day. The jurors had asked the Senate for a guard, and the joke in the Forum is that they wanted it for the money they were taking home.',
    source: 'Cicero, Letters to Atticus 1.16.5, 1.16.10; Plutarch, Cicero 29' },
  { id: 'pompey_triumph', at: [-61, 8], until: [-61, 10], men: ['pompey_m|pompey'], throne: null,
    text: 'Pompey triumphs for two days, the last of them his birthday, over the pirates, King Mithridates and the whole of the East. The placards name fourteen nations. Kings\' children walk before the chariot, and there was still not time to show everything he brought. He has sent his army home, and asks the Senate for land for it.',
    source: 'Plutarch, Pompey 45; Pliny, Natural History 7.98, 37.13; Appian, Mithridatic Wars 116-117' },
  { id: 'pact_of_three', at: [-60, 11], until: [-59, 2], men: ['caesar', 'pompey_m|pompey', 'crassus'], throne: null,
    text: 'Men who know such things say that Caesar has made peace between Pompey and Crassus, and that the three have sworn that nothing shall be done in the state that any one of them dislikes. Nobody has announced it, and nobody doubts it.',
    source: 'Suetonius, Julius 19.2; Velleius 2.44; Cicero, Letters to Atticus 2.3.3' },
  { id: 'bibulus_shut_in', at: [-59, 4], until: [-59, 10], men: ['caesar', 'bibulus'], held: ['bibulus', 'consul', -59], throne: null,
    text: 'The consul Bibulus was thrown out of the Forum with his rods broken and a basket of dung emptied over his head. He has shut himself in his house, and sends out word every day that he is watching the sky, so that no vote is lawful. Nobody takes any notice. The wits date their letters "in the consulship of Julius and Caesar".',
    source: 'Suetonius, Julius 20; Plutarch, Pompey 48; Cassius Dio 38.6' },
  { id: 'cicero_exile', at: [-58, 2], until: [-58, 5], men: ['cicero', 'clodius'], throne: null,
    text: 'The tribune Clodius has a law against whoever put a Roman citizen to death without trial, and everyone knows whom it means. Cicero went about in mourning, and Pompey would not see him. He has left Rome by night, and Clodius\' men have burned his house on the Palatine.',
    source: 'Cicero, On his House 62; Plutarch, Cicero 30-33; Cassius Dio 38.14-17' },
  { id: 'cicero_return', at: [-57, 8], until: [-57, 10], men: ['cicero'], throne: null, after: 'cicero_exile',
    text: 'Cicero came home on the fourth of September, sixteen months after he left. The whole of Italy, he says, carried him back on its shoulders, and the steps of the temples at the Capena Gate were white with people.',
    source: 'Cicero, Letters to Atticus 4.1.4-5; After his Return in the Senate 39; Plutarch, Cicero 33' },

  { id: 'plague_252', at: [251, 10], until: [252, 6], men: [], throne: ['gallus'],
    text: 'The plague that came out of Egypt is in Rome, and Hostilian, the dead emperor Decius\' son, is among those it has taken. Gallus sees to the burial of the poorest, and men who agree about nothing else speak well of him for it.',
    source: 'Aurelius Victor, On the Caesars 30.2; Epitome 30; Zosimus 1.26' },
  { id: 'aemilian_hailed', at: [253, 6], until: [253, 7], men: [], throne: ['gallus'],
    text: 'Aemilianus, who governs Moesia, has beaten the Goths across the Danube and shared out among his soldiers the money that was meant to buy them off. They have hailed him emperor, and he is marching on Italy faster than the news of him. The Senate has declared him an enemy.',
    source: 'Zosimus 1.28; Aurelius Victor, On the Caesars 31; Eutropius 9.5' },
  { id: 'aemilian_dead', at: [253, 9], until: [254, 2], men: [], throne: ['valerian'],
    text: 'Aemilianus, whom the Senate called an enemy in the summer and emperor in the autumn, is dead by the hands of his own soldiers, who would not fight the army Valerian brought down from the Rhine. He wore the purple for about three months.',
    source: 'Zosimus 1.29; Eutropius 9.6; Zonaras 12.22' },
  { id: 'vicennalia', at: [303, 10], until: [303, 10], men: [], throne: ['diocletian', 'diocletian_r'],
    text: 'On the twentieth of November Diocletian and his colleague Maximian keep the twentieth year of their reign at Rome, with a triumph over the Persians and games in the Circus. Most of the city has never seen him before. The games are thought mean for the occasion, and the people, who are used to saying what they like to emperors, say so.',
    source: 'Lactantius, Deaths of the Persecutors 17.1-2; Eutropius 9.27.2; Historia Augusta, Carinus 20' },
  { id: 'vicennalia_left', at: [303, 11], until: [303, 11], men: [], throne: ['diocletian', 'diocletian_r'], after: 'vicennalia',
    text: 'Diocletian could not bear the free tongues of the Roman people. He has left the city in the cold and the rain, not two weeks before the first of January, when he was to put on the consul\'s robe here for the ninth time.',
    source: 'Lactantius, Deaths of the Persecutors 17.2-3' },
];
