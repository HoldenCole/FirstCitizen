// Great days of the faith, seen by a man who was there (R864). Sources:
// AD 64 — Tacitus, Annals 15.44: after the fire Nero gave out that the Christians had done it; torn by dogs in the skins of
//   beasts, crosses, and burned to light the gardens, Nero in the crowd dressed as a charioteer; and people were sorry for them.
// AD 258 — Cyprian, Letter 80 (Sixtus and four deacons on 6 August); Ambrose, On Duties 1.41 and 2.28, and Prudentius, Crowns
//   2: Laurence asks three days to bring the treasure, and brings the poor; the gridiron; "it is done on this side".
// AD 324 — the Lateran basilica (Liber Pontificalis 34: seven silver altars, a silver roof of angels over the chief one).
// AD 366 — Ammianus 27.3.11–15: Damasus and Ursinus; 137 dead in the basilica of Sicininus; what a bishop of Rome lives on;
//   Praetextatus' joke is in Jerome, Against John of Jerusalem 8.
// AD 452 — Prosper, Chronicle; Jordanes, Getica 223: Leo, the consular Avienus and the ex-prefect Trygetius to Attila on the
//   Mincio; Priscus: the Huns remind him that Alaric died after he had taken Rome.
import { favour } from './faith';
import { christianStatus, meritGain, merit } from './faithState';
import { chain, day, inCity, scene, senatorHere, type Choice } from './hingeDays';
import { isChristian } from './religionState';
import { player, sgn } from './util';

const xn = isChristian;
/** What the Christians, and the Church, make of it: the hint's words and the deed's. */
const faith = (fav: number, m = 0): NonNullable<Choice['also']> => ({
  hint: (s) => [`the Christians' regard ${sgn(fav)}`, m && xn(s) ? `standing in the Church ${sgn(meritGain(s, m))}` : ''].filter(Boolean).join('; '),
  act: (s) => [favour(s, fav), m ? merit(s, m) : ''].filter(Boolean).join('; '),
});

// ————— AD 64: the gardens across the Tiber —————
chain('xnnero', 'After the Fire', 'hg_xn_gardens');
scene({
  id: 'hg_xn_gardens', key: 'xnnero', n: [1, 1], image: '🔥', title: 'The Lights in Caesar\'s Gardens', who: inCity,
  text: (s) => `Half the city is ash, and people say that Nero did it. So he has found somebody else. They are called Christians, after a man who was crucified in Judaea when Tiberius was emperor. A few were taken, and gave names, and then there were a great many. It was not the fire that they were found guilty of, in the end. It was that nobody liked them.\n\nThe gardens over the Tiber are open to everyone tonight. The avenue is lit. You are some way along it before you understand what it is lit with. Caesar is walking about in the crowd, dressed as a charioteer, and stopping to talk to people. ${xn(s) ? 'You know two of them. One of them sees you.' : 'A woman next to you has put her cloak over her little boy\'s head. "They hated everybody," somebody says. He says it twice.'}`,
  choices: [
    { label: 'Stay where you are, and do not look away.', say: (s) => (xn(s) ? 'He is saying the prayer that you all say. You say it with him, without moving your lips, as far as it goes' : 'You think that somebody ought to. By the time that the last of them is out the avenue is nearly empty, and nobody is talking about the fire'), gain: { stress: 9 }, also: faith(4, 10), record: 'was in Nero\'s gardens on the night they burned the Christians.' },
    { label: 'Take the woman and the boy home.', say: 'It is a long way, over the bridge and through the black streets. The boy wants to know what was under the cloak. "Nothing," says his mother. "It was lamps"', gain: { stress: 4, clients: 1 }, also: faith(2) },
    { label: 'Tell Caesar that it is well lit.', labelNow: (s) => (xn(s) ? 'Say "Hail, Caesar" when he comes to you.' : 'Tell Caesar that it is well lit.'), only: (s) => (s.princepsId ? null : 'There is no Caesar to tell.'), say: (s) => (xn(s) ? 'He is pleased with you, and pats your arm. He smells of horses. You wash the arm when you get home, and in the morning you wash it again' : 'He looks delighted. He has had a great deal of trouble with it, he says. He asks you whether you like the reins'), gain: { inf: 4, stress: 6 }, also: faith(-10, -8) },
  ],
});
day({ id: 'xn_gardens', at: [64, 9], ready: (s) => christianStatus(s) <= 1, scenes: (s) => (inCity(s) ? ['hg_xn_gardens'] : []),
  news: () => 'Nero has blamed the fire on the people called Christians. He had them burned as lights in his own gardens, and walked about among the crowd. The letters from Rome say that people came home sorry for them, which was not what he wanted.' });

// ————— AD 258: the treasures of the Church —————
chain('xnlaur', 'The Deacon\'s Three Days', 'hg_xn_treasure');
scene({
  id: 'hg_xn_treasure', key: 'xnlaur', n: [1, 1], image: '🪙', title: 'The Treasures of the Church', who: inCity,
  text: (s) => `Four days ago the police went down into the cemetery on the Appian Way and found the bishop Sixtus in his chair, teaching. They took off his head where he sat. The deacon who kept the money was not there. His name is Laurence, and the prefect of the city sent for him and was perfectly civil. The Christians were rich, he said. Caesar had an army to pay. Laurence said that it was true, the Church was very rich, and might he have three days to bring it all together?\n\nThis is the third day. ${player(s).senator ? 'The prefect has asked some of you to stand with him and see it counted.' : 'Half the street has come to see it counted.'} The courtyard is full. There are blind men there, and a man with no hands, and old women, and lepers a little to one side, some hundreds of them, holding on to one another. "These are the treasures," says Laurence.`,
  choices: [
    { label: 'Laugh.', say: 'It is out before you can stop it, and then others laugh, and the blind men, who have not been told what it is, laugh as well. The prefect goes white. He has the deacon roasted over a slow fire. "Turn me over," Laurence says to them after a time. "That side is done." You hear it from the man who was holding the bellows, and he has left the police', gain: { pop: 3, inf: -4, stress: 5 }, also: faith(8, 6) },
    { label: 'Give the man with no hands your arm, and take him out before the soldiers come.', say: 'He knows where they are to go. There is a house by the Viminal with a kitchen, and somebody has already put the water on, though the man who paid for it is on the fire by then. They will need corn for the winter, he says. He says it to you quite simply', gain: { money: -500, stress: 2, dig: 1 }, also: faith(12, 10), record: 'saw the deacon Laurence show the prefect the treasures of the Church.' },
    { label: 'Tell the prefect that he has been made a fool of.', say: 'He had noticed it. It is the fire for the deacon, and not a quick one. It is said that Laurence made a joke at the end. The prefect does not dine out for a month, and remembers who said what to him', gain: { inf: 2, by: [['optimates', 1]] }, also: faith(-14, -15) },
  ],
});
day({ id: 'xn_treasure', at: [258, 7], ready: (s) => christianStatus(s) === 0, scenes: (s) => (inCity(s) ? ['hg_xn_treasure'] : []) });

// ————— AD 324: a palace given away —————
chain('xnlat', 'The First Cathedral', 'hg_xn_lateran');
scene({
  id: 'hg_xn_lateran', key: 'xnlat', n: [1, 1], image: '⛪', title: 'Where the Horse Guards Were', who: inCity,
  text: (s) => `The horse guards of Maxentius had their barracks on the Caelian hill, until they chose the wrong emperor. Constantine pulled the place down, and has built the bishop of Rome a church on the top of it. Today it is dedicated. It is as long as a law court and has the same kind of roof, but nobody is being tried. There are seven altars of silver, and four angels with jewels for eyes.\n\nOld Sylvester comes in under it all, very slowly, in the shoes that he always wears. Behind him are people who used to meet over a stable. ${xn(s) ? 'You are standing beside a man who was sent to the mines with his right eye put out. "Well," he says, looking up. "They never told me about this."' : 'One of them was sent to the mines with an eye put out. Some of the best families are there too, near the front, trying to see what the others do and doing it a moment later.'} Afterwards there is a table, where one may put down one's name for something.`,
  choices: [
    { label: 'Put down a lamp, and the oil for it for ever.', say: 'It is written in a book, with the weight. The clerk has beautiful writing. Yours is between a hundred pounds of spikenard and a farm in Sicily', gain: { money: -2_500, dig: 3, inf: 2 }, also: faith(6, 8) },
    { label: 'Ask the man from the mines where he is sleeping tonight.', labelNow: (s) => (xn(s) ? 'Ask the man from the mines where he is sleeping tonight.' : 'Ask the man with one eye where he is sleeping tonight.'), say: 'He had not thought about it, he says. He is with you for eleven years. He is a great deal of trouble, and he will not have a lamp in his room, and your children are told every story that you had hoped they would not hear', gain: { money: -600, stress: -6, clients: 1 }, also: faith(6, 6) },
    { label: 'Admire the roof.', say: 'It is worth it. Several of your friends are doing the same. "It will never last," says one of them, and you do not know whether he means the roof', gain: { stress: -2 } },
  ],
});
day({ id: 'xn_lateran', at: [324, 10], ready: (s) => christianStatus(s) >= 3, scenes: (s) => (inCity(s) ? ['hg_xn_lateran'] : []) });

// ————— AD 366: blood in the basilica —————
chain('xndam', 'Two Bishops, and a Hundred and Thirty-seven Dead', 'hg_xn_sicininus');
scene({
  id: 'hg_xn_sicininus', key: 'xndam', n: [1, 1], image: '⛪', title: 'A Hundred and Thirty-seven', who: inCity,
  text: (s) => `They are washing the floor of the basilica of Sicininus. The bishop Liberius died in September, and one half of the clergy chose his deacon Damasus, and the other half his deacon Ursinus, and each side fetched the gravediggers. On the twenty-sixth of October they got the doors down with axes. Somebody has counted: a hundred and thirty-seven, men and women, in one day. The prefect of the city had gone to stay with friends in the country.\n\nPraetextatus, who is a priest of nearly everything, is telling people that he would turn Christian tomorrow if they would make him bishop of Rome. One dines better than the emperor, he says, and goes about in a carriage. ${xn(s) ? 'He says it to you, and waits to see how you will take it.' : 'He looks at you to see whether you have heard it already.'}`,
  choices: [
    { label: 'Laugh at that. It is a good joke.', say: 'It is a good joke, and it lasts him for the rest of his life', gain: { inf: 2, stress: -1 }, also: faith(-3, -2) },
    { label: 'Go and see to the dead.', say: 'There is an old woman going along the row, turning back the cloaks. When she comes to the last one she thanks everybody. Her son is not there, so he will be at home. She goes off quite quickly, and then she stops in the doorway, and comes back and helps you', gain: { stress: 7, dig: 2, pop: 2 }, also: faith(8, 8), record: 'helped to bury the dead of the basilica of Sicininus.' },
    { label: 'Tell him that there are bishops who live on very little.', say: '"In the provinces," he says. "I know. I have met one. He walked to see me, and he would not have wine." He turns his cup round. "It was a very uncomfortable afternoon," says Praetextatus, "and I would not have missed it"', gain: { dig: 1, stress: -2 }, also: faith(3, 4) },
  ],
});
day({ id: 'xn_sicininus', at: [366, 10], ready: (s) => christianStatus(s) >= 2, scenes: (s) => (inCity(s) ? ['hg_xn_sicininus'] : []), tells: /Two men have been elected bishop of Rome/ });

// ————— AD 452: the bishop on the Mincio —————
chain('xnleo', 'The Embassy to Attila', 'hg_xn_mincio');
scene({
  id: 'hg_xn_mincio', key: 'xnleo', n: [1, 1], image: '🕊', title: 'The Bishop Goes to See Attila', who: senatorHere,
  text: () => 'Aquileia is gone. Milan opened its gates, and Attila has found a painting in the palace there of the emperors of Rome with dead Scythians at their feet, and has had it done again with himself on the throne and the emperors pouring gold out of sacks. Valentinian has run from Ravenna to Rome. There is no army between here and the river.\n\nSo the Senate is sending three men to talk to him: Avienus, who was consul two years ago; Trygetius, who has made terms with Gaiseric and knows how it is done; and the bishop. Leo is packing his own box. He has a clean robe in it, and some bread. There is a place in the second carriage, and nobody in the House is looking at anybody else.',
  choices: [
    { label: 'Get into the second carriage.', risk: { p: 0.1, what: 'you catch the fever that is in both the camps', say: 'You see it from a litter. The Huns have the same fever, and it is thought afterwards to have been a good part of the argument', gain: { health: -18, dig: 14, stress: 8 } }, say: 'He is a short man, sitting on a wooden stool. Leo talks to him for as long as it takes to eat an apple, and you are too far off to hear it. Then Attila gets up, and calls for his horse. Later his own people tell yours that they had been reminding him about Alaric, who took Rome and was dead within the year. Leo says nothing about it at all. He sleeps the whole way home', gain: { dig: 18, inf: 8, pop: 5, stress: 6 }, also: faith(10, 14), record: 'went with Pope Leo to the camp of Attila on the Mincio.' },
    { label: 'Send gold with them, and stay.', say: 'It is taken along in the third carriage. Attila does go home. Nobody can tell you afterwards whether anybody ever opened your box', gain: { money: -5_000, dig: 4, inf: 2 }, also: faith(3, 3) },
    { label: 'Have your own silver put down the well.', say: 'You and your steward do it by night. Coming back you meet your neighbour and his steward, with muddy feet, and wish them good evening. Within the month the Huns have gone back over the Alps, and all along the street there is a sound of buckets', gain: { stress: 4 } },
  ],
});
day({ id: 'xn_mincio', at: [452, 7], ready: () => true, scenes: (s) => (senatorHere(s) ? ['hg_xn_mincio'] : []) });
