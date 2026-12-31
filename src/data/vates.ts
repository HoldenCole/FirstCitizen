// Whom a man could go and hear (R861): seers, prophets, holy men, teachers and saints, from the prophecies of Marcius in the war
// with Hannibal to Simeon on his pillar. Each stood in the place, in the years given, and did or said what the note says; the
// words of the meeting are the game's, except where a source has them. The action and its rules are engine/vates.ts.
import type { Pick } from '../engine/scenae';

/** What a choice does in matters of religion, beside the scene's own numbers (engine/vates.ts pays it and writes the hint). */
export interface Pious {
  /** how the Christians regard you */ fav?: number;
  /** standing in the Church, for a Christian */ merit?: number;
  /** for a man of the old gods */ pietas?: number;
  /** you have heard what the Christians teach */ gospel?: 1;
  /** a skill, by one */ up?: 'learning' | 'oratory' | 'intrigue' | 'martial';
  /** he tells you something that is to come (engine/vates.ts keeps it, and it comes out or it does not) */ foretold?: 1;
}
export interface Way extends Pick { x?: Pious; /** only for: a Christian, a man who is not one, a soldier */ for?: 'xn' | 'gods' | 'miles' }
export type VatesKind = 'seer' | 'god' | 'sage' | 'jew' | 'church' | 'sect';
export interface Vates {
  id: string; name: string; kind: VatesKind;
  /** the years he may be met, both included */
  years: [number, number][];
  /** 'rome', or the provinces where a man on the spot may find him */
  at: 'rome' | string[];
  /** the line under his name in the list */
  who: string;
  source: string;
  text: string;
  ways: Way[];
  /** what a second visit is like (one line; the first is the scene) */
  again?: string;
}
const V = (x: Vates): Vates => x;
const w = (say: string, then: string, g?: Pick['g'], x?: Pious, more: Partial<Way> = {}): Way => ({ say, then, g, x, ...more });

export const VATES: Vates[] = [
  // ————— the old gods and their voices —————
  V({ id: 'praeneste', name: 'The Lots of Fortune at Praeneste', kind: 'god', years: [[-227, 390]], at: 'rome', who: 'Oak tablets with old letters on them, drawn out of a chest by a small boy',
    source: 'Cicero, On Divination 2.85-87; Suetonius, Tiberius 63 and Domitian 15',
    text: 'It is a day up the hill to Praeneste, and then there are a great many steps. The lots are pieces of oak in a chest of olive wood. Nobody may put a hand in but a boy, who is about six and has a cold. He gives you yours, and a priest with a tired voice reads out the old letters and waits for you to say what you asked.',
    again: 'The boy is a new boy. The tired priest is the same one, and he does not remember you.',
    ways: [
      w('Ask what is coming to you.', 'He turns the tablet to the light. He tells you, and it is plainer than you had expected', { stress: -2 }, { foretold: 1, pietas: 1 }, { for: 'gods' }),
      w('Give the goddess a lamp, and ask nothing.', 'The priest looks up. People do not do that, he says. He lets you put the lamp where you like', { money: -150, stress: -4 }, { pietas: 3 }, { for: 'gods' }),
      w('Give the boy your handkerchief.', 'He looks at it, and then at the priest, and blows his nose. It is the best thing that anybody does at Praeneste that day', { stress: -2 }),
    ] }),
  V({ id: 'cumae', name: 'The Priestess in the Cave at Cumae', kind: 'god', years: [[-227, 391]], at: 'rome', who: 'She sits where the Sibyl sat, and strangers come from the whole bay to ask her things',
    source: 'Virgil, Aeneid 6.9-155; Ovid, Metamorphoses 14.130-153; Petronius, Satyrica 48; Pseudo-Justin, Exhortation to the Greeks 37',
    text: 'The gallery runs into the rock with the light falling through it in bars, and at the end there is a door. They tell you that the first Sibyl got as many years from Apollo as she had grains of sand in her hand, and forgot to ask to stay young, so that she shrank until they kept her in a jar. The priestess is about fifty and has a good strong voice. "Well?" she says.',
    again: 'The door is open this time, and she is eating an apple. She puts it down.',
    ways: [
      w('Ask her what is coming.', 'She shuts her eyes. There is a wind down there that you had not noticed. She tells you a thing, and will not say it twice', { stress: 1 }, { foretold: 1, pietas: 2 }, { for: 'gods' }),
      w('Ask her what the Sibyl in the jar wanted.', '"To die," she says. "The boys used to ask her that, for a joke, and she always told them. I should think that somebody might have opened the window." You walk back up into the light rather quickly', { stress: -3 }, { up: 'learning' }),
    ] }),
  V({ id: 'marcius', name: 'The Man With the Verses of Marcius', kind: 'seer', years: [[-213, -212]], at: 'rome', who: 'A prophet long dead, whose book turned up after Cannae, when the praetor called in every book of prophecy',
    source: 'Livy 25.12',
    text: 'There is so much new religion in the city this year that the praetor has had every book of prophecies handed in. One was by a man called Marcius. "Fly the river Canna, Roman, son of Troy," it says, "that foreigners may not force you to fight on the plain of Diomede." Everybody has somebody who died at Cannae. A freedman near the Porta Capena is selling what he says are the other verses.',
    ways: [
      w('Buy them.', 'They promise that the enemy who is on your land will go, if you give games to Apollo every year. It is good sense, whoever wrote it. The Senate votes the games', { money: -200, influence: 1 }, { pietas: 3 }),
      w('Ask him why nobody read the one about Cannae before Cannae.', 'He has been asked. "Because it was about Cannae, sir," he says. "Before that it was about a river"', { stress: -3 }, { up: 'learning' }),
      w('Report him to the praetor.', 'They take away his whole stock and thank you. The verses about Apollo are copied into the Senate\'s own book the same week', { dignitas: 2, popularity: -1 }),
    ] }),
  V({ id: 'martha', name: 'Martha the Syrian', kind: 'seer', years: [[-104, -101]], at: 'rome', who: 'The Senate would not hear her. Marius\' wife did, and she goes about in a litter now',
    source: 'Plutarch, Marius 17; Frontinus, Stratagems 1.11.12',
    text: 'She offered to tell the Senate how the war with the Cimbri would end, and the Senate had her put out. So she sat down at a fight of gladiators by the feet of Marius\' wife, and told her each time who would win, and now she has a purple cloak and a spear with ribbons on it. She has very bad teeth and looks at you with great interest.',
    ways: [
      w('Ask her about yourself.', '"You," she says, as if she had been waiting for it. She holds your hand upside down', { money: -100 }, { foretold: 1 }),
      w('Put money on her next gladiator.', 'It is the small one with the Gaulish shield. He slips twice, and wins', { money: 600, stress: -2 }, undefined, { p: 0.65, bad: 'It is the small one with the Gaulish shield. "He would have won," she says as they carry him out. "He was thinking about something"', bg: { money: -600 } }),
      w('Ask her how she does it.', '"I look at their feet, darling," says Martha. It is the most useful thing that anyone has told you this year', { stress: -1 }, { up: 'martial' }),
    ] }),
  V({ id: 'battaces', name: 'Battaces, Priest of the Great Mother', kind: 'god', years: [[-102, -102]], at: 'rome', who: 'He has come from Pessinus in a gold crown to say that the goddess promises victory',
    source: 'Plutarch, Marius 17; Diodorus 36.13',
    text: 'He wears a crown as big as a basin and a robe with gold flowers, and he told the people from the platform that the Great Mother gives them the war. A tribune named Pompeius called him a charlatan and had him pushed down the steps. The tribune went home with a sore throat. That was three days ago, and the tribune is dead.',
    ways: [
      w('Go to the platform and stand beside him.', 'A whole crowd is there before you, and half of them want to touch his robe. He is walked to his ship like a king', { popularity: 3, dignitas: -1 }, { pietas: 3 }),
      w('Ask to hear what the goddess says of you.', 'He considers whether you are worth her time. It seems that you are', { money: -300 }, { foretold: 1, pietas: 1 }),
      w('Say loudly that people do die of sore throats.', 'You are quite right. You find that you are swallowing rather carefully until the end of the week', { dignitas: 1, popularity: -2, stress: 3 }, { up: 'learning' }),
    ] }),
  V({ id: 'culleolus', name: 'Cornelius Culleolus', kind: 'seer', years: [[-90, -86]], at: 'rome', who: 'He sees things in a year when nobody wants to be told',
    source: 'Cicero, On Divination 1.4',
    text: 'He is a Roman and a Cornelius of some kind, and he used to see things quietly. But this is the year for it. People stop him in the street with the names of their sons. "I say what I am given," he tells you. "I would much rather be given something else."',
    ways: [
      w('Ask him what he is given about you.', 'He looks at a place beside your ear. Then he looks very much relieved', undefined, { foretold: 1 }),
      w('Give him his dinner, and talk about farming.', 'He knows a great deal about beans. He sleeps for eleven hours in your spare room and sees nothing at all', { money: -30, stress: -5 }, { pietas: 1 }),
    ] }),
  V({ id: 'nigidius', name: 'Nigidius Figulus', kind: 'sage', years: [[-65, -49]], at: 'rome', who: 'A senator who knows the stars, the entrails, the Pythagoreans and where your money is',
    source: 'Suetonius, Augustus 94; Apuleius, Apology 42; Cicero, Timaeus 1; Augustine, City of God 5.3',
    text: 'They call him the Potter, because he once showed with a wheel and two blobs of ink why twins do not have the same fate. He sits in the Senate with you and is, after Varro, the most learned man in Rome. When Fabius lost five hundred denarii he had some boys look into a bowl of water, and they told him where it was buried, and that the philosopher Cato had one of the coins. Cato had.',
    ways: [
      w('Ask him to cast your stars.', 'It takes him the whole evening and a good deal of your oil. "Hm," he says. Then he says it in Latin', { money: -100 }, { foretold: 1 }),
      w('Ask him about the twins.', 'He gets out the wheel. He spins it and strikes it twice as fast as he can, and the two marks are nowhere near each other. "That is how fast the sky goes," he says, delighted', { stress: -3 }, { up: 'learning' }),
      w('Ask him how he knew about Cato.', '"The boys saw it in the water," he says. He waits. "Also, he had told me," he says', { stress: -4, influence: 1 }),
    ] }),
  V({ id: 'spurinna', name: 'Spurinna, Reader of Entrails', kind: 'seer', years: [[-60, -43]], at: 'rome', who: 'An Etruscan of old family. He is not a cheerful man, and he is not often wrong',
    source: 'Suetonius, Julius 81; Cicero, On Divination 1.119; Valerius Maximus 8.11.2',
    text: 'He reads the liver of a sheep the way another man reads a contract, with a finger under each line. He has read them for Caesar. "Most of it is nothing," he tells you. "Most livers say that it will be a year. Now and then the beast has no heart, or the head of the liver is gone. Then I say so, and nobody thanks me."',
    ways: [
      w('Have him read one for you.', 'He takes much longer over it than you like. He wipes his finger. "You had better know," he says', { money: -200, stress: 2 }, { foretold: 1, pietas: 1 }),
      w('Ask him to show you how it is done.', 'There are forty regions, and each has its god. After an hour you can find the gate and the river. He is almost pleased', { money: -50 }, { up: 'learning', pietas: 1 }),
    ] }),
  V({ id: 'thrasyllus', name: 'Thrasyllus', kind: 'seer', years: [[4, 26]], at: 'rome', who: 'Tiberius\' own astrologer. He had others, on Rhodes, and there is a cliff there',
    source: 'Tacitus, Annals 6.20-21; Suetonius, Tiberius 14; Dio 55.11',
    text: 'Tiberius used to take his astrologers up to a house on a cliff, and hear them, and walk back behind them. When it was Thrasyllus\' turn he asked him what he saw in his own stars for that day. Thrasyllus did the sum, went white, and said that he was in very great danger. Tiberius kissed him. He is a pleasant, careful man with a book about Plato on his table.',
    ways: [
      w('Ask him about your stars.', 'He asks who else knows that you are here. Then he does the sum, and tells you, and burns the paper', { money: -500 }, { foretold: 1 }),
      w('Ask him whether he saw the cliff in the stars, or in Tiberius\' face.', '"I have thought about that every day," says Thrasyllus. He does not tell you what he has thought', { stress: -2 }, { up: 'intrigue' }),
      w('Talk about Plato.', 'He has put the dialogues in fours, and would like to tell you why. It gets dark. You are the first man for a month who has not asked him when somebody would die', { stress: -3, influence: 2 }, { up: 'learning' }),
    ] }),
  V({ id: 'balbillus', name: 'Balbillus', kind: 'seer', years: [[64, 68]], at: 'rome', who: 'Scholar, prefect of Egypt, and the man whom emperors ask when they have seen a comet',
    source: 'Suetonius, Nero 36; Dio 66.9; Tacitus, Annals 13.22; Seneca, Natural Questions 4a.2.13',
    text: 'There was a long-haired star for several nights, and Nero could not sleep. It means a king\'s death, said Balbillus, but kings commonly pay for it with somebody else\'s. He is the most learned man you ever met and he has seen dolphins fight crocodiles in the mouth of the Nile. You notice that you have not quite wanted to sit down.',
    ways: [
      w('Ask what the sky has for you.', '"No comets," he says kindly. He has a table of numbers for it, and runs his nail down it', { money: -500 }, { foretold: 1 }),
      w('Ask him about the dolphins.', 'They dive, and come up under, and cut the soft belly with the fin. The crocodiles went off like a beaten army. He was governor at the time and wrote it all down', { stress: -4 }, { up: 'learning' }),
      w('Tell him what you think of the comet.', '"Three men thought so aloud," says Balbillus. "I have lived a long time. I shall forget that you said it." But he asks you to dinner', { dignitas: 3, stress: 4, influence: 1 }),
    ] }),
  V({ id: 'veleda', name: 'Veleda', kind: 'seer', years: [[71, 77]], at: ['germania'], who: 'A maiden of the Bructeri, in a tower by the Lippe. She said that the legions would be destroyed, and some were',
    source: 'Tacitus, Histories 4.61 and 65, 5.22 and 24, Germania 8; Statius, Silvae 1.4.90',
    text: 'You do not see her. Nobody does. There is a tower, with the river going past it, and a cousin who takes your question up the steps and brings the answer down. The Germans gave her a Roman flagship for a present, and rowed it up here. It is tied to a tree.',
    ways: [
      w('Send up a question about yourself.', 'The cousin is gone for a long time. He comes down looking at you in a new way', { stress: 2 }, { foretold: 1 }),
      w('Ask for a truce on the river.', 'The answer is one word, and the cousin says it twice. For a season nobody shoots at your boats', { dignitas: 4, popularity: 2 }, undefined, { p: 0.55, bad: 'There is no answer. In the evening somebody puts an arrow into the side of your boat, quite low down', bg: { stress: 5 } }),
      w('Ask for the flagship.', 'You hear a sound from the window at the top. The cousin says that it was the wind. It was a girl laughing', { stress: -5 }),
    ] }),
  V({ id: 'basilides', name: 'The Priest on Mount Carmel', kind: 'god', years: [[69, 70]], at: ['syria'], who: 'His god has no temple and no statue, only an altar in the open, on top of a mountain above the sea',
    source: 'Tacitus, Histories 2.78; Suetonius, Vespasian 5',
    text: 'The mountain has the same name as its god. There is an altar and the wind, and nothing else whatever. The priest is called Basilides. The general Vespasian was up here with something on his mind that he had not told a soul, and Basilides looked at the entrails and said, "Whatever it is, sir, a house, or more land, or more slaves: you are given a great seat, and wide borders, and many men."',
    ways: [
      w('Ask what you are given.', 'He looks for some time at what is on the altar, with his beard blowing sideways', { money: -100 }, { foretold: 1, pietas: 2 }, { for: 'gods' }),
      w('Say that you worship the one who made the sea.', 'He looks at you, and at the altar, on which there is nobody\'s face. "So did a man called Elijah," says Basilides. "Up here. There was some trouble with the priests." He gives you water for the way down', { stress: -2 }, { merit: 2, up: 'learning' }, { for: 'xn' }),
      w('Look at the sea.', 'You can see the ships for Egypt. Basilides stands beside you with his hands in his sleeves. After a while he says that this is really what he comes for', { stress: -8 }),
    ] }),
  V({ id: 'apollonius', name: 'Apollonius of Tyana', kind: 'sage', years: [[66, 66], [93, 94]], at: 'rome', who: 'He eats no meat, wears linen and no shoes, and is said to have raised a dead girl by speaking to her',
    source: 'Philostratus, Life of Apollonius 4.35-47, 7 and 8; Dio 67.18',
    text: 'He is old, and will not say how old, with hair down to his shoulders. At a funeral here he stopped the bier, asked the girl\'s name, and said something in her ear, and she sat up. Some say that there was a mist on her face already, and that he had seen it and the doctors had not. He says that he does not know himself. The emperor\'s people have asked him what he teaches, and they wrote down the answer, and it was nothing they could use.',
    ways: [
      w('Go without meat for a month, as he does.', 'You are cross for a week. After that you are lighter, and you sleep', { health: 3, stress: -3 }, { up: 'learning' }),
      w('Ask him what is going to happen.', '"Somebody will be asked that by an emperor, and will be too clever," he says, "and I do not intend that it should be me." But then he does tell you a thing', undefined, { foretold: 1 }),
      w('Warn him that the prefect has a file on him.', '"Yes," he says. "I am in it. I am not in the room, however, when they open it." He is gone in the morning, and there are people at Puteoli who swear that he had supper there', { stress: 3, influence: -1, dignitas: 3 }),
    ] }),
  V({ id: 'glycon', name: 'The Agent of Alexander\'s Snake', kind: 'seer', years: [[166, 172]], at: 'rome', who: 'A god with a man\'s face and a snake\'s body answers sealed letters, for a fee, from Abonoteichus',
    source: 'Lucian, Alexander 27-54',
    text: 'You write your question, and seal it, and it goes to Paphlagonia. It comes back with the seal whole and the answer inside. The consular Rutilianus has married the prophet\'s daughter, on the snake\'s advice; her mother was the Moon. In the plague they sold a verse to write over the door, and the houses that had the verse, says your steward, did rather worse, because people in them stopped washing.',
    ways: [
      w('Send a question to the snake.', 'It takes nine weeks. The answer is in quite good hexameters', { money: -120 }, { foretold: 1 }),
      w('Ask in a sealed letter where Homer was born, and have your man let slip that it is about a pain in the side.', 'A Syrian named Lucian told you to do it. The answer comes back, and it is a cure for a pain in the side. You dine out on it until the winter', { money: -120, stress: -6, influence: 2 }, { up: 'intrigue' }),
      w('Buy the verse for your door.', '"Phoebus, god of the uncut hair, keeps off the cloud of plague." It is nicely painted. You go on washing', { money: -60, stress: -2 }, { pietas: 1 }, { for: 'gods' }),
    ] }),
  V({ id: 'theurgist', name: 'Julian the Theurgist', kind: 'sage', years: [[174, 182]], at: 'rome', who: 'He and his father write down what the gods say in verse, and he is supposed to have brought the rain',
    source: 'Suda, under Julian; Dio 71.8 gives the rain to an Egyptian, and Tertullian, Apology 5, to the Christians in the ranks',
    text: 'When the legion was dying of thirst among the Quadi it rained on the Romans, and there was hail on the enemy. An Egyptian says that he did it. The Christians say that they did. Julian says, without raising his voice, that it was he. His gods speak in hexameters about a fire that is a father. He looks as if he slept very little.',
    ways: [
      w('Ask what the fire says to you.', '"Do not lean down," he reads out. "There is a cliff under the earth." It is not at all what you asked, and you think of it on staircases', { stress: 1 }, { foretold: 1, pietas: 1 }, { for: 'gods' }),
      w('Tell him that the Twelfth had Christians in it, and they were praying.', '"Everyone was praying," says Julian. "You did not hear it. I have never heard anything like it." He looks at his hands. "I should not like to be the one who has to say which of them it was"', { stress: -2 }, { fav: 2, merit: 2 }, { for: 'xn' }),
      w('Ask him whose rain it was.', '"It was wet," says Julian. "I was there." It is the first thing he has said that you entirely believe', { stress: -3 }, { up: 'learning' }),
    ] }),
  V({ id: 'plotinus', name: 'Plotinus', kind: 'sage', years: [[245, 268]], at: 'rome', who: 'A philosopher who seems ashamed of having a body, and will not sit for his portrait',
    source: 'Porphyry, Life of Plotinus 1, 9-12',
    text: 'He will not have his picture painted, because his body is a picture already, he says, and why should anyone want a picture of that? There are orphans all over his house, left to him by people who trusted nobody else, and he goes through their accounts himself. A woman in the house had lost a necklace. Plotinus looked along the row of slaves and said, "He has it," and he had.',
    ways: [
      w('Sit at the back and listen.', 'He talks as if he were seeing it over your head. For about as long as it takes to fill a cup, you see something too', { stress: -6 }, { up: 'learning' }),
      w('Ask him about the necklace.', '"He was frightened before I had said anything," says Plotinus. "The rest were only frightened afterwards"', { stress: -2 }, { up: 'intrigue' }),
      w('Give something for the orphans.', 'He asks which orphan, and tells you what she is learning, and how much her olive trees brought in', { money: -500, popularity: 2, stress: -3 }, { pietas: 1 }),
    ] }),

  // ————— Jews, and the first of the Christians —————
  V({ id: 'baptist', name: 'The Man at the Jordan', kind: 'jew', years: [[28, 29]], at: ['syria'], who: 'John, a priest\'s son. He lives on locusts and wild honey, and the whole of Judaea walks out to him',
    source: 'Luke 3:1-14; Josephus, Jewish Antiquities 18.116-119',
    text: 'It is a day down from Jerusalem, and very hot. He stands in the river up to his thighs in a coat of camel\'s hair, and people go down to him in a line and come up different. He shouts at the rich ones. You had been told that he was mad, and he is not. Some soldiers are there before you. "And we," they ask him, "what shall we do?"',
    ways: [
      w('Listen to what he tells the soldiers.', '"Do not rob anybody by force," he says, "or by lying, and be content with your pay." One of them laughs. Another one, an old one, does not, and is very quiet on the road home', { stress: -4, bond: 3 }, { gospel: 1 }),
      w('Ask him if he is the one that they are waiting for.', '"No," he says, louder than there is any need. "There is a man coming, and I am not fit to undo his shoes." He looks past you, up the bank, as if he might be there already', { stress: -1 }, { gospel: 1, up: 'learning' }),
      w('Write to the governor about the crowds.', 'You put down that they are large and quiet. Herod has a man there writing too. His is a longer letter, and by next year John is in Herod\'s fortress, and then he is dead', { influence: 2, stress: 3 }),
    ] }),
  V({ id: 'centurion', name: 'An Old Centurion From Judaea', kind: 'church', years: [[34, 52]], at: 'rome', who: 'He has his discharge and a wine shop, and there is one duty that he talks about',
    source: 'Mark 15:33-39; Luke 23:47; Matthew 27:54',
    text: 'His hands are as big as spades. He put up crosses for eleven years, he says, and it was a Friday like another, three of them, two thieves and a Galilean. "They all curse you," he says. "You get used to it. He asked his father to forgive us. For not knowing what we were about! I was holding the hammer." It had gone dark at noon. He wipes the table, which is clean.',
    ways: [
      w('Ask him what he thinks the man was.', '"I said it at the time," he says. "I said it out loud, with the lads there. I said that this was truly God\'s son. And on the Sunday the grave was empty, and I had put a guard on it." He says it as if he were reporting to you', { stress: -3 }, { gospel: 1, fav: 4 }),
      w('Tell him that it was his duty.', '"That is what I told him," says the centurion. "In my head, like. He knew that." He will not take your money for the wine', { stress: 1 }, { gospel: 1 }),
      w('Drink your wine and talk of the legions.', 'He was at the bridge with Germanicus. It is a good evening. At the door he says, "You come back, sir, if you ever want to hear the rest of it"', { stress: -4 }),
    ] }),
  V({ id: 'tentmakers', name: 'Priscilla and Aquila', kind: 'church', years: [[46, 48]], at: 'rome', who: 'A couple from Pontus with a leather shop on the Aventine, and people sit in it after it is shut',
    source: 'Acts 18:1-3 and 26; Romans 16:3-5; Suetonius, Claudius 25',
    text: 'You came about an awning. Priscilla measures and Aquila cuts, and they finish each other\'s sentences. After dark the stools are put in a ring and there is a loaf, and a slave sits next to a man who owns three ships. In the synagogues they have been fighting so hard about one Chrestus, as the clerks spell it, that the emperor wants the Jews out of Rome.',
    ways: [
      w('Stay for the loaf.', 'They break it and say who gave it to them, on what night, and what he said. The slave passes it to the shipowner. It is not offered to you, and somebody tells you kindly that it is not for strangers yet', { stress: -5 }, { gospel: 1, fav: 5 }),
      w('Order the awning, and pay for it at once.', 'Aquila holds the coins as if he had not seen any since the spring. It is a very good awning', { money: -200, clients: 1 }, { fav: 2 }),
      w('Tell them that the edict is coming.', 'They look at each other. "Corinth?" says Priscilla. "Corinth," says Aquila. They have packed by morning, and she has left you the name of somebody on the Aventine', { stress: 1 }, { fav: 8 }),
    ] }),
  V({ id: 'simon', name: 'Simon the Magician', kind: 'sect', years: [[43, 56]], at: 'rome', who: 'A Samaritan who is called the Great Power of God, and does not discourage it',
    source: 'Acts 8:9-24; Justin, First Apology 26; Irenaeus, Against Heresies 1.23',
    text: 'He was baptised once, by a man named Philip, and then he saw the apostles lay their hands on people and offered them money to be taught it. Peter told him what he could do with his money. Now he has a house by the Tiber and a woman named Helen, whom he found in Tyre, and who was Helen of Troy earlier on. The statues in his hall talk, if you stand in the right place.',
    ways: [
      w('Stand in the right place.', '"You will be great," says a statue, in a voice with a Samaritan accent. "It is a pipe," whispers Helen as she takes your cloak. "I am so tired of the pipe"', { money: -200, stress: -4 }, { up: 'intrigue' }),
      w('Ask him what he wanted to buy from Peter.', 'His face changes entirely. "Did you ever see a lame man get up?" he says. "I can make a statue talk. I would have given him everything I had." He forgets to ask you for your fee', { stress: 1 }, { gospel: 1, up: 'learning' }),
      w('Ask him about your future.', 'He gives it to you with smoke, which costs extra', { money: -300 }, { foretold: 1 }),
    ] }),
  V({ id: 'peter', name: 'Peter', kind: 'church', years: [[57, 63]], at: 'rome', who: 'An old fisherman from Galilee, in a back room across the Tiber. He knew Jesus of Nazareth',
    source: '1 Peter 5:13; Papias in Eusebius, Church History 3.39.15; Irenaeus, Against Heresies 3.3.2; Luke 22:54-62; John 21:9-17',
    text: 'He is mending something while he talks, because he cannot sit with his hands empty. His Greek is dreadful. A younger man called Mark puts it into Latin and leaves things out, and Peter knows it, and stops him. "Tell him about the cock," he says. "I do not have to tell everybody about the cock," says Mark. "Tell him."',
    ways: [
      w('Ask about the cock.', '"They asked me three times if I knew him, and I said no," says Peter himself, slowly, in Latin. "And it crowed. And he turned round, and he looked." He is over sixty, and his eyes fill. "And he came back, and gave me breakfast"', { stress: -6 }, { gospel: 1, fav: 5, merit: 5 }),
      w('Ask him what a man like you should do.', 'Mark begins to put it in a more suitable way. "Give," says Peter over the top of him. "Give, and be sorry, and come on Sunday." He goes back to the net', { money: -300, stress: -4, popularity: 1 }, { gospel: 1, fav: 6, merit: 6 }),
      w('Ask him whether he is not afraid, here.', '"I ran away once already," he says. "It was no better there"', { stress: -2 }, { gospel: 1, fav: 3, merit: 3 }),
    ],
    again: 'He is mending the same thing. He makes room for you on the bench without looking up.' }),
  V({ id: 'paul', name: 'Paul of Tarsus', kind: 'church', years: [[60, 62]], at: 'rome', who: 'A citizen, waiting for his case to be heard by Caesar. He rents a room, and has a soldier chained to his wrist',
    source: 'Acts 28:16-31; Philippians 1:12-13 and 4:22; Philemon 1:10-18',
    text: 'He walks up and down as he talks, and the soldier has to walk up and down as well. He is small and bald, with a very ugly handwriting; he does the last lines of each letter himself. There are people all over the stairs. The soldiers change every six hours, and by now half the Guard has heard the whole of it. "I would to God you were all as I am," he says, "except for the chain."',
    ways: [
      w('Argue with him.', 'You were taught by the best men in Rome. He enjoys it enormously. About the fourth hour you hear yourself say, "But if that were so," and the soldier grins', { stress: 1 }, { gospel: 1, up: 'oratory', fav: 4 }),
      w('Ask about the boy by the door.', 'His name is Onesimus, and he ran away from his master. Paul is sending him back, with a letter. "No longer as a slave," it says, "but as a brother, and if he owes you anything, put it down to me." You think about your own house on the way home', { stress: -4 }, { gospel: 1, fav: 4, merit: 4 }),
      w('Look into where his papers are.', 'They went down with the ship at Malta, and nobody has liked to say so. You have new ones made. His accusers have not come from Judaea at all', { influence: -2, dignitas: 2 }, { fav: 10, merit: 8 }),
    ] }),
  V({ id: 'josephus', name: 'Josephus', kind: 'jew', years: [[76, 96]], at: 'rome', who: 'He was a general against Rome, and told Vespasian that he would be emperor. He lives in Vespasian\'s old house',
    source: 'Josephus, Jewish War 3.340-408, Life 422-425; Suetonius, Vespasian 5',
    text: 'There were forty of them in a cave, and they drew lots to kill one another, and he and one other were left at the end. "By God\'s providence," he says, "or whatever one should call it." Then he told the Roman general what he saw, and was kept on a chain for two years until it came true. He has a pension and a house. The Jews of Rome cross the street.',
    ways: [
      w('Ask him what he saw.', '"I saw a general with two sons and three legions," says Josephus. "It was also a prophecy." He looks at his wine. "I do dream true. I have never been sure that it was a kindness"', { stress: -1 }, { up: 'intrigue' }),
      w('Ask him what he sees for you.', 'He takes it more seriously than you had meant it', undefined, { foretold: 1 }),
      w('Read his book, and tell him what you think.', 'He has made the Romans very just and the walls very high. But he has every street of the city in it, from memory, and how it smelt', { stress: 2 }, { up: 'learning' }),
    ] }),
  V({ id: 'clement', name: 'Clement', kind: 'church', years: [[95, 97]], at: 'rome', who: 'Head of the brethren in Rome. He knew Peter and Paul, and he is writing to Corinth',
    source: 'First Letter of Clement 5, 20, 40-44, 59-61; Irenaeus, Against Heresies 3.3.3',
    text: 'In Corinth the young men have put out the old ones, and somebody has to write about it. He reads you a piece: how the sun and the moon keep to their courses, and the sea does not go over its edge, and even the smallest animals live together in peace. "It is a little long," he says. In the middle there is a prayer for the emperor, that he may have health, and peace, and good advice. The emperor Domitian killed his own cousin, and people say that it was for being one of them.',
    ways: [
      w('Ask him how he can pray for Domitian.', '"With difficulty," says Clement. "I began on a Monday." He shows you where the ink has blotted', { stress: -3 }, { gospel: 1, fav: 4, merit: 4 }),
      w('Tell him where to cut it.', 'He cuts a line about the phoenix, and then he puts it back. They are still reading it in Corinth when your grandsons are old', { stress: -2 }, { up: 'oratory', fav: 3, merit: 3 }),
      w('Pay for the messenger.', 'Three old men go with it, who have been in the church since they were boys. Corinth takes its elders back', { money: -400 }, { fav: 6, merit: 6 }),
    ] }),
  V({ id: 'ignatius', name: 'Ignatius of Antioch', kind: 'church', years: [[107, 108]], at: 'rome', who: 'A bishop, brought from Syria for the beasts, with ten soldiers whom he calls his leopards',
    source: 'Ignatius, To the Romans 4-6; Eusebius, Church History 3.36',
    text: 'The ship is in, and he has a day. The brethren in Rome have friends at the palace and could very likely get him off, and he has written ahead to beg them not to. "I am God\'s wheat," he wrote, "and I am ground by the teeth of the beasts, so that I may be found pure bread." He is an old man with sore wrists. He asks one of the leopards whether he has eaten.',
    ways: [
      w('Speak for him at the palace, whatever he says.', 'You get as far as a secretary. "He has written to us too," says the secretary. "He asks us not to listen to you." He goes in the next day, on the last day of the games', { influence: -3, stress: 4 }, { fav: 8, merit: 6 }),
      w('Do as he asks, and pray with him.', 'He kneels down in the straw between two soldiers, and prays for the churches one by one, by name. It is a long list. One of the leopards has knelt down too', { stress: -2 }, { fav: 5, merit: 10 }, { for: 'xn' }),
      w('Ask him why he will not be helped.', '"I am only now beginning to be a disciple," says Ignatius. He is quite cheerful about it. You do not go to the games', { stress: 1 }, { gospel: 1, fav: 3 }, { for: 'gods' }),
      w('Go to the games.', 'It is over very quickly. They come for the larger bones in the evening, and wrap them in linen, and take them home to Antioch', { stress: 6 }, { gospel: 1 }),
    ] }),
  V({ id: 'hermas', name: 'Hermas', kind: 'church', years: [[140, 148]], at: 'rome', who: 'A freedman who has lost most of his money. An old lady with a book appears to him on the Cumae road',
    source: 'The Shepherd of Hermas, Visions 1-3 and Similitude 2; the Muratorian Fragment',
    text: 'She was very old at first, he says, and sat in a chair because she could hardly stand. The second time her face was younger. The third time she was quite young, and beautiful, but her hair was white. She is the Church. He tells you this while he wraps a cheese. She showed him six young men building a tower out of living stones, and some stones were put aside, not thrown away. "I asked about those," says Hermas.',
    ways: [
      w('Ask about those too.', '"They are the ones who are sorry, but not yet," he says. "They are to lie by the tower. They must not be too long about it, because it is nearly built"', { stress: -5 }, { gospel: 1, fav: 3, merit: 5 }),
      w('Ask what he has been told about money.', '"That the rich man is like an elm," he says. "He does not bear anything himself, but the vine wants something to climb." He gives you the cheese', { money: -300, popularity: 2, stress: -2 }, { fav: 4, merit: 5 }),
      w('Ask why he, and not the bishop.', 'The bishop is his brother. "I asked that," says Hermas humbly. "She said there were better than I am, but that they had not been passing"', { stress: -4 }),
    ] }),
  V({ id: 'marcion', name: 'Marcion the Shipowner', kind: 'sect', years: [[144, 147]], at: 'rome', who: 'He gave the church of Rome two hundred thousand sesterces. He thinks that there are two gods',
    source: 'Tertullian, Prescription Against Heretics 30, Against Marcion 1.2 and 4.4; Irenaeus 3.3.4',
    text: 'He is a very able man, and he has gone through the scriptures the way he goes through a cargo. One god made the world, and is just, and has a temper. The other one is good, and nobody had ever heard of him until Jesus. So the books of the Jews must go, and three of the four Gospels, and a part of the one that is left. The elders of Rome heard him out. Then they gave him back his money, every coin of it.',
    ways: [
      w('Ask him what he will do now.', '"Found another," he says, as if it were a branch office. He has it running in ten years, from here to the Euphrates, with bishops', { influence: 2 }, { up: 'learning', merit: -4 }),
      w('Tell him that it is odd to thank a man for the world and then call him the wrong god.', 'He has no answer to that ready, and says that he will send you one. He never does', { stress: -2 }, { up: 'oratory', merit: 4, fav: 3 }),
      w('Ask the elders why they gave the money back.', '"We should have had to be grateful to him," says the oldest. They are eating lentils', { stress: -3 }, { gospel: 1, fav: 4 }),
    ] }),
  V({ id: 'justin', name: 'Justin the Philosopher', kind: 'church', years: [[150, 164]], at: 'rome', who: 'He wears the philosopher\'s cloak and teaches over the baths of Myrtinus. Anybody may walk in',
    source: 'Justin, Dialogue With Trypho 2-8, Second Apology 3; Acts of Justin 3',
    text: 'He tried the Stoics, who did not know about God, and thought that it was no great matter. He tried a Peripatetic, who asked about the fee. The Pythagorean wanted geometry first. He was happy with the Platonists. Then an old man met him by the sea and asked him some questions. You can smell the baths through the floor. A Cynic named Crescens, whom he beat in an argument, has sworn to have him killed.',
    ways: [
      w('Enrol for the winter.', 'He never raises his voice, and he takes no money. "Whatever has been well said by anybody belongs to us Christians," he says, and gives you Socrates to read', { stress: -3 }, { up: 'learning', gospel: 1, fav: 5, merit: 4 }),
      w('Deal with Crescens.', 'He has a pension from the city, it turns out, and a past. He goes and barks somewhere else. It does not save Justin in the end, but it is some years', { money: -400, influence: -1 }, { fav: 10, merit: 6 }, { p: 0.7, bad: 'Crescens has better friends than you had thought, and now he barks at you as well', bg: { money: -400, dignitas: -2, stress: 3 } }),
      w('Read what he has written to the emperor.', 'He has addressed it to Antoninus and his sons, by name, and signed it, and put down where he comes from. You ask him if that was wise. "You can kill us," he says, "but you cannot hurt us." He is quoting Plato', { stress: 1 }, { gospel: 1, up: 'oratory' }),
    ] }),
  V({ id: 'polycarp', name: 'Polycarp of Smyrna', kind: 'church', years: [[155, 155]], at: 'rome', who: 'He is eighty-five, and has come about the date of Easter. When he was a boy John the apostle taught him',
    source: 'Irenaeus in Eusebius, Church History 4.14, 5.20 and 5.24; Martyrdom of Polycarp 9; Jerome, On Galatians 6:10',
    text: 'You are looking at a man who talked with a man who leaned on the breast of Jesus at supper. He is a little deaf. He and the bishop of Rome have disagreed for a week, with great affection, on which day to keep Easter, and neither has moved an inch, and this morning the bishop had him say the prayer over the bread in his own church. "John ran out of the baths once," he tells you, "because a heretic was in them."',
    ways: [
      w('Ask him what John was like.', '"Old," says Polycarp. "At the end he only ever said one thing, love one another, and people complained. He said, it is what the Lord told us, and if you do it that is enough"', { stress: -6 }, { gospel: 1, fav: 4, merit: 8 }),
      w('Help him down the steps to his ship.', 'He weighs nothing. In Smyrna the next winter they ask him to curse Christ. "I have served him for eighty-six years," he says, "and he has never done me any wrong"', { stress: -2 }, { fav: 5, merit: 5 }),
    ] }),
  V({ id: 'maximilla', name: 'Maximilla the Prophetess', kind: 'sect', years: [[172, 179]], at: ['asia'], who: 'She followed a man named Montanus out of a village in Phrygia. The Spirit talks through her, and says that the end is near',
    source: 'Eusebius, Church History 5.16-18; Epiphanius, Panarion 48',
    text: 'The new Jerusalem is going to come down at Pepuza, which is a village with goats. Hundreds of people are there with their bedding. She fasts, and falls, and says things in the voice of somebody else. "I am driven off from the sheep like a wolf," she says in it. "I am not a wolf. I am word, and spirit, and power." The bishops of the province want to test the spirit in her, and her friends will not let them near.',
    ways: [
      w('Ask her when.', '"After me there will be no other prophet, but the end," she says. She dies in her bed some years later. The goats are still there', { stress: 3 }, { foretold: 1, merit: -3 }),
      w('Get the bishops in to see her.', 'They argue with the voice until dark. She is very tired, and in the end she asks one of them, in her own voice, for some water', { dignitas: 2 }, { fav: 5, merit: 6 }, { p: 0.6, bad: 'Her friends shut their mouths for them, and somebody loses a tooth', bg: { stress: 4, health: -1 } }),
      w('Have the bedding counted, and send bread.', 'Nobody had thought of that. A man writes to ask you whether you are a sign', { money: -500, popularity: 3, stress: -1 }),
    ] }),
  V({ id: 'callixtus', name: 'Callixtus, Deacon of Rome', kind: 'church', years: [[199, 216]], at: 'rome', who: 'He lost a bank, ran from his master, jumped in the harbour, and was sent to the mines. He has charge of the church\'s graveyard',
    source: 'Hippolytus, Refutation of All Heresies 9.12 (his enemy\'s account)',
    text: 'He carries a lamp ahead of you down the stairs by the Appian Way. There are two long passages and some short ones, with shelves on both sides, and he knows who everybody is. "She sold fish," he says. "This one was a senator\'s cook." The learned Hippolytus tells everybody that he is a crook. "I lost the money," says Callixtus. "The rest he had from people who wanted it back. Mind your head."',
    ways: [
      w('Ask him how he came up out of the mines.', 'The emperor\'s mistress had a list, and he was not on it. He went down on his knees to the man who had brought it. "That is all I know about grace," says Callixtus. "I was not on the list"', { stress: -4 }, { gospel: 1, fav: 4, merit: 5 }),
      w('Pay for a new gallery.', 'It takes forty men a winter. He has them leave a room at the end with a bench, so that the old women can sit down', { money: -1500, clients: 3 }, { fav: 10, merit: 10 }),
      w('Ask him about the bank.', 'He goes through it with you, loan by loan, in the dark, and shows you just where it went wrong. He would lend at a third less now', { stress: -1 }, { up: 'intrigue' }),
    ] }),
  V({ id: 'origen', name: 'Origen of Alexandria', kind: 'church', years: [[212, 215]], at: 'rome', who: 'He wished to see the most ancient church of the Romans. They call him the man of steel',
    source: 'Eusebius, Church History 6.2-3 and 6.14.10; Jerome, Letter 33',
    text: 'His father was beheaded for the faith when he was sixteen, and he would have gone too, but his mother hid his clothes. He sold his library for four obols a day, and he sleeps on the floor. He is not thirty. He knows the whole of the scriptures by heart in Greek, and is now learning Hebrew, to see what they really say.',
    ways: [
      w('Bring him the hardest question that you have.', 'He walks round it. He says that there are three ways to read anything: its body, its soul and its spirit. When you leave you have forgotten which question it was, and it has gone', { stress: -5 }, { up: 'learning', gospel: 1, merit: 3 }),
      w('Give him seven shorthand writers.', 'He wears them out by turns. By the end of his life there are two thousand books, and nobody, says Jerome, has read them all', { money: -800, influence: 2 }, { fav: 6, merit: 6 }),
      w('Give him a bed.', 'He thanks you, and sleeps beside it', { money: -60, stress: -4 }),
    ] }),
  V({ id: 'cyprian', name: 'Cyprian of Carthage', kind: 'church', years: [[252, 256]], at: ['africa'], who: 'He was the best advocate in Africa, and sold his gardens for the poor, and they made him bishop before he had learned the job',
    source: 'Pontius, Life of Cyprian 7 and 9; Cyprian, On Mortality, Letters 59 and 62',
    text: 'He still dresses well, and he still talks like a man with a case. There is plague in the harbour quarter. He has called his people together, and told them that there is nothing wonderful in being kind to one\'s own. So they are out in the streets with stretchers, picking up everybody. Not long ago the same streets were shouting, "Cyprian to the lion!"',
    ways: [
      w('Take one end of a stretcher.', 'It is a dyer. He was one of those who shouted; he says so, on the way. The deacon at the other end says, "Yes, I remember you," and shifts his grip', { health: -2, popularity: 4, stress: -3 }, { gospel: 1, fav: 12, merit: 10 }),
      w('Help him with the ransom.', 'The nomads have taken a whole village. He has a hundred thousand sesterces by the end of the week, and a list of everyone who gave, so that they can be prayed for', { money: -2000, dignitas: 2 }, { fav: 10, merit: 8 }),
      w('Ask him how he prepares a case.', '"I find out what the other man is ashamed of," says Cyprian. He considers. "I use it differently now"', { stress: -1 }, { up: 'oratory' }),
    ] }),
  V({ id: 'antony', name: 'Antony in the Desert', kind: 'church', years: [[336, 355]], at: ['aegyptus'], who: 'He gave away two hundred acres and went to live in a tomb, and then in an old fort. After twenty years they broke the door down, and he was perfectly well',
    source: 'Athanasius, Life of Antony 2-3, 14, 72-73, 81; Sayings of the Desert Fathers, Antony 1',
    text: 'You go three days with the camels, and then you climb. He has a garden the size of a bed, and is weaving a mat. The emperor has written to him, and the monks were excited, and he said, "Do not be surprised if an emperor writes to us; he is a man. Be surprised that God wrote the law for men." He seems neither old nor young. He gives you the good end of the mat to sit on.',
    ways: [
      w('Ask him how he bears it.', '"I was tired of it once," says Antony. "I said, Lord, I want to be saved, and my thoughts will not leave me alone. And I saw a man like me, sitting and plaiting a rope. Then he got up and prayed. Then he sat down again. So I did that"', { stress: -14 }, { gospel: 1, merit: 8 }),
      w('Try him with philosophy.', 'Two Greeks have done it already. "Which came first," he asks you, "the mind or the letters?" The mind, you say. "Then a man with a sound mind has no need of the letters." It is a cheat, and you never find out where', { stress: -4 }, { up: 'learning' }),
      w('Leave him your water-skin and go.', 'The camel man has seen it before. "They all go down slower than they came up," he says', { stress: -8 }, { fav: 3 }),
    ] }),
  V({ id: 'athanasius', name: 'Athanasius of Alexandria', kind: 'church', years: [[340, 343]], at: 'rome', who: 'A bishop driven from his see for the second time. He has two monks with him, the first that Rome has ever seen',
    source: 'Athanasius, Apology Against the Arians 20-35; Jerome, Letter 127.5; Socrates 4.23',
    text: 'He is a very small man, and four emperors will be afraid of him. There are bishops in the East who say that the Son of God was made. He says that if so, then nobody has been saved, and he will say it to anybody. One of his monks, Isidore, has taken all Rome by storm by being gentle. The other one, Ammonius, would not look at anything in the city but the tombs of Peter and Paul.',
    ways: [
      w('Ask him if one word is worth all this.', 'He tells you what the word is, and why, in the time it takes to walk round the garden. You had thought that it was a quarrel about grammar. He is quite pale when he has done. So are you', { stress: -1 }, { up: 'learning', gospel: 1, merit: 8 }),
      w('Give him a house for as long as he needs it.', 'It is three years. He leaves you a list of small repairs', { money: -1200, dignitas: 3 }, { fav: 10, merit: 10 }),
      w('Take the monks to see the sights.', 'Isidore likes the elephants. Ammonius stands before the Colosseum with his back to it, looking at the people', { stress: -5 }, { fav: 3 }),
    ] }),
  V({ id: 'marcella', name: 'Marcella on the Aventine', kind: 'church', years: [[359, 409]], at: 'rome', who: 'A widow of one of the great houses, who sent a consul away and turned her palace into a house of prayer',
    source: 'Jerome, Letters 127, 23 and 45',
    text: 'The old consul Cerealis offered to leave her all he had, and to be more a father to her than a husband. "If I wanted a husband," said Marcella, "I should want a husband, and not an inheritance." She wears brown. The first ladies of Rome sit round her on low stools, learning the psalms by heart, and one of them is asking about a word.',
    ways: [
      w('Ask for her advice about your house.', 'She asks who does the accounts, and how often you eat with your children, and does not say anything about the answers. They keep coming back to you', { stress: -5 }, { merit: 4, fav: 3 }),
      w('Give her something for the poor.', 'She gives you back a third of it. "You will need that in March," she says. "I know your steward"', { money: -700, popularity: 2 }, { fav: 6, merit: 7 }),
      w('Ask one of them about the verb.', 'It means to be still, and also to let go. The lady is nineteen, and heiress to half of Calabria. She has let go of it already, she tells you', { stress: -4 }, { up: 'learning', gospel: 1 }),
    ] }),
  V({ id: 'manichee', name: 'A Hearer of Mani', kind: 'sect', years: [[372, 389]], at: 'rome', who: 'Constantius, a rich man, who keeps a house for the Elect. They may not pick a fig, because it weeps',
    source: 'Augustine, Confessions 3.10 and 5.10, On the Morals of the Manichaeans 2.20, Against Faustus 5.5',
    text: 'There is a kingdom of light and a kingdom of dark, and they are mixed up in everything, and most of all in melons. The Elect let the light out by eating them. They must not cut the melon themselves, so the Hearers do it for them, and are forgiven. Constantius has put all the Elect of Rome under one roof to live by their own rule, and he is a disappointed man. "They hit each other," he says. "With the stools."',
    ways: [
      w('Ask him where evil comes from.', 'He has an answer, and it is as neat as a box. It is two days before you see that it lets you off everything', { stress: 1 }, { up: 'learning', merit: -5 }),
      w('Bring a melon.', 'It is received in silence, and prayed over. A thin man eats all of it. You do not feel that very much light has been let out', { money: -20, stress: -5 }),
      w('Take him to hear the bishop.', 'He comes, and stands at the back, and comes again. By the summer he is a catechumen. He still will not pick a fig', { stress: -2 }, { fav: 5, merit: 8 }, { for: 'xn', p: 0.5, bad: 'He comes once. "It is very simple, is it not?" he says kindly, "for simple people"', bg: { stress: 2 } }),
    ] }),
  V({ id: 'martin', name: 'Martin of Tours', kind: 'church', years: [[371, 396]], at: ['gallia_transalpina', 'gallia_comata'], who: 'He was a soldier. He cut his cloak in two for a beggar at Amiens, and they had to trick him into being a bishop',
    source: 'Sulpicius Severus, Life of Martin 3, 4, 9, 13 and Dialogues 2',
    text: 'His hair is badly cut and his clothes are worse, and the other bishops said so when he was elected. He lives in a wooden hut across the river from his own cathedral. Yesterday he was at a village with a holy pine. The people said that they would cut it down themselves if he would stand where it was going to fall. He stood there.',
    ways: [
      w('Ask him what happened with the pine.', '"It fell the other way," says Martin. He seems to have thought it quite natural. The village has asked for a priest', { stress: -4 }, { gospel: 1, fav: 4, merit: 5 }),
      w('Ask him about the cloak.', '"I had only half of it to give," he says. "The other half was the emperor\'s." You see one or two of the old soldiers smile. It is what the regulations say, too', { stress: -4, bond: 3 }, { merit: 4 }),
      w('Give him a proper cloak.', 'It is on a beggar by the time you get to the ferry', { money: -150, stress: -3, popularity: 1 }, { fav: 4, merit: 6 }),
    ] }),
  V({ id: 'ambrose', name: 'Ambrose at Milan', kind: 'church', years: [[386, 396]], at: 'rome', who: 'He came to keep order at the election of a bishop, as governor. A child shouted "Ambrose!", and he was not even baptised',
    source: 'Paulinus, Life of Ambrose 6-9; Augustine, Confessions 6.3 and 9.7; Ambrose, On Duties 2.28',
    text: 'It is nine days by the post road, and his door stands open. Anyone may walk in. He is reading, and his eyes go over the page, and his lips do not move, and there is no sound. You have never seen anybody read like that. People sit down along the wall, and watch him for a time, and creep out again. He once broke up the church\'s silver to buy prisoners from the Goths.',
    ways: [
      w('Wait until he looks up.', 'It is an hour. "You should have coughed," says Ambrose. He gives you the rest of the day, and at the end of it he has got you to promise something', { money: -500, stress: -3 }, { gospel: 1, fav: 6, merit: 9 }),
      w('Ask him what he says to emperors.', '"That he is in the Church, and not over it," says Ambrose. "One should say it from very near, and politely"', { influence: 2 }, { up: 'oratory' }),
      w('Creep out again.', 'At the corner they are singing something in turns, one half of the street and then the other. He wrote it for them when the soldiers were outside. You have it in your head all the way to Rome', { stress: -7 }),
    ] }),
  V({ id: 'jerome', name: 'Jerome', kind: 'church', years: [[382, 384]], at: 'rome', who: 'The bishop\'s secretary, and the worst temper in the Church. He is putting the Gospels into decent Latin',
    source: 'Jerome, Letters 22, 27 and 45, Preface to the Gospels',
    text: 'He once dreamed that he stood before the Judge and said that he was a Christian, and the Judge said, "You lie. You are a Ciceronian," and had him flogged. He woke up with bruises. He is correcting the Gospels now, and has had letters about it. "Two-legged asses," he says of the writers. The priests of Rome curl their hair, he tells you, and visit old ladies. He does not lower his voice, and there are priests present.',
    ways: [
      w('Ask him to look at your Latin.', 'You get it back covered in red. Two of your best sentences are underlined, and beside them he has written "Cicero?"', { stress: 2 }, { up: 'oratory' }),
      w('Tell him that he makes enemies.', '"I barked, and they threw stones," says Jerome. He is nearly in tears. When the bishop dies they run him out of Rome, and he goes to Bethlehem and does the rest of it there', { stress: -1 }, { fav: 3, merit: 5 }),
      w('Buy the first good copy.', 'You read it aloud to the house on a Sunday. An old slave corrects you in the Our Father. She has always said it the other way', { money: -600, stress: -4 }, { gospel: 1, fav: 5, merit: 6 }),
    ] }),
  V({ id: 'augustine_young', name: 'A New Teacher of Rhetoric', kind: 'sage', years: [[383, 384]], at: 'rome', who: 'Augustine, from Africa. He has a weak chest, a mother who prays for him, and pupils who leave the day before the fee is due',
    source: 'Augustine, Confessions 5.8-13 and 8.7',
    text: 'He came because the students at Carthage broke the furniture. At Rome they are quite polite, and when the month is up they all go to another teacher together. He is the cleverest man whom you have ever heard talk. He lodges with a Manichee and has stopped believing him. The prefect Symmachus is looking for somebody to teach rhetoric at Milan, at the public expense.',
    ways: [
      w('Pay for the whole class.', 'He is so grateful that he gives you a lecture on gratitude. You use bits of it for years', { money: -400, stress: -2 }, { up: 'oratory' }),
      w('Speak for him to Symmachus.', 'Symmachus hears him speak, and sends him to Milan, where the bishop will not much like having a friend of the Manichees. "There is a bishop who can talk," you hear later that he has said of it. "I only went for the style"', { influence: 2, dignitas: 1 }, { fav: 3 }),
      w('Ask him what he does believe.', '"That I want to be good," he says, "but not yet." He laughs. He is the only one of you who does', { stress: -3 }, { up: 'learning' }),
    ] }),
  V({ id: 'augustine', name: 'Augustine, Bishop of Hippo', kind: 'church', years: [[396, 429]], at: ['africa'], who: 'He wished to be left alone with his books. They laid hands on him in church, and he wept, and they thought that he had wanted to be made a bishop outright',
    source: 'Possidius, Life of Augustine 4, 19, 22 and 28; Augustine, Sermon 340, Homilies on 1 John 7.8, Letter 10*',
    text: 'He has heard cases since dawn: a cow, a wall, a will. There is a verse painted on his dining table that forbids anyone to speak ill of the absent, and he has got up and left his own dinner over it. In the afternoon the slave-dealers are in the harbour, and his people have taken a shipload of men and girls away from them by force. He does not know yet what the law will say. "For you I am a bishop," he tells them on Sunday. "With you I am a Christian."',
    ways: [
      w('Pay for the people off the ship.', 'Some of them were sold by their own parents. The dealers have friends, and there will be a lawsuit. A girl of about six holds on to your cloak the whole time and does not say anything', { money: -2500, popularity: 3, stress: -4 }, { fav: 14, merit: 14 }),
      w('Ask what one should do, in short.', '"Love," says Augustine, "and do what you like." You look for the catch. It is in the first word', { stress: -7 }, { up: 'learning', gospel: 1, merit: 5 }),
      w('Speak ill of somebody absent.', 'He points at the table', { stress: -3 }),
    ] }),
  V({ id: 'pelagius', name: 'Pelagius the Briton', kind: 'sect', years: [[402, 409]], at: 'rome', who: 'A big, slow monk whom the best families have to dinner. He tells them that they could be good if they tried',
    source: 'Augustine, On the Gift of Perseverance 53, On the Proceedings of Pelagius 46; Pelagius, Letter to Demetrias; Jerome, Commentary on Jeremiah, preface',
    text: 'Somebody was reading aloud from the bishop of Hippo: "Give what you command, Lord, and command what you will." Pelagius could not bear it. If God commands a thing, he says, then you can do it, and if you do not do it then the fault is yours. It is like a cold bath. The young people love him. Jerome will say of him one day that he is stuffed with Scots porridge.',
    ways: [
      w('Try it for a year.', 'You get up early and are just to everybody. By about October you have begun to notice how few other people are', { health: 2, stress: 3, dignitas: 3 }, { merit: -4 }),
      w('Ask him about the thief on the cross, who had no time to try.', 'He is silent for so long that the dishes are taken out. "It is a hard case," says Pelagius. He is an honest man', { stress: -3 }, { up: 'oratory', merit: 7, fav: 3 }),
      w('Ask him how it is in Britain.', '"Wet," says Pelagius. For the first time all evening, everybody likes him', { stress: -4 }),
    ] }),
  V({ id: 'simeon', name: 'Simeon on His Pillar', kind: 'church', years: [[423, 458]], at: ['syria'], who: 'He has stood on a column for years, and each time he has it made higher, to get away from the people. The people build a road',
    source: 'Theodoret, History of the Monks of Syria 26',
    text: 'You can see him from two miles off. Arabs, Persians and Britons are camped round the foot of it. He bends down from the waist in prayer and up again, and one of Theodoret\'s men counted up to one thousand two hundred and forty-four and then stopped. Twice a day he leans over and settles quarrels. There is a ladder.',
    ways: [
      w('Climb the ladder.', 'He is quite ordinary close to, and smells of sores. He asks after your journey. "I only wanted to be quiet," he says. You both look down at the ten thousand people', { stress: -9, health: 1 }, { gospel: 1, merit: 7 }),
      w('Bring him a quarrel of your own.', 'He leans over, and hears both sides, and gives it against you. The crowd is delighted. It is a weight off your mind', { money: -300, stress: -8 }, { fav: 4, merit: 5 }),
      w('Ask the camp what it eats.', 'Nobody has the least idea. You organise it. After a week the Persians are queuing', { popularity: 5, stress: 2 }, { fav: 6, merit: 5 }),
    ] }),
];
export const vatesById = (id: string): Vates | undefined => VATES.find((v) => v.id === id);
