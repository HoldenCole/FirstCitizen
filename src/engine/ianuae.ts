// Doors into history, opened by whom you know (R729). A great man in the month that made him: press his face, go to him,
// and choose what you do there. What history did stands, whatever you chose; what becomes of you and yours does not. Each
// door is open for a few months, once, and only to a man he knows. The rooms and the choices are here; a few of them come
// back to you in a later year (ECHOES). Nothing is rolled where no door is taken.
//
// Sources: Fabius' advice to Paullus: Livy 22.38-39. Scipio's volunteers and the gifts for his fleet in 205: Livy 28.45. The men
// who slept before Tiberius' door: Plutarch, Tiberius Gracchus 16; the friend who warned him on the Capitol: 18. Gaius at Carthage
// for seventy days while Drusus outbid him: Plutarch, Gaius Gracchus 9-11. Silo in Drusus' house: Plutarch, Cato the Younger 2; the
// plot on the Alban Mount: Florus 2.6. Curius and Fulvia: Sallust, Catiline 23-28. Crassus surety for Caesar: Plutarch, Caesar 11. The
// trial of Clodius, May 61, thirty-one votes to twenty-five, and Causinius of Interamna: Cicero, Letters to Atticus 1.16; For Milo 46.
// Sejanus' door: Tacitus, Annals 4.74, 6.8. Macro and Gaius: Suetonius, Gaius 12. Otho and the Guard: Tacitus, Histories 1.23-27.
// Verginius would not be emperor: Histories 1.8, 2.51; Tigellinus and Vinius: Histories 1.72. Marius Priscus, January 100: Pliny,
// Letters 2.11. Sura, Trajan's friend: Dio 68.15. The certificates of 250: the Decian papyri; Valerian first in the House: Zosimus 1.14.
// Diocletian in Rome, November 303: Lactantius, Deaths of the Persecutors 17; the pardon of prisoners: Eusebius, Martyrs of Palestine 2.
// Maxentius and the Guard, 306: Zosimus 2.9. Constantine in Rome, 312: Panegyrici Latini 12 (9).20.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { fightingAge, give, inCity, optionOf, type Choice, type Gain } from './hingeDays';

import { bonded } from './bonds';
import { inRomeNow } from './presence';
import { governorOf } from './provstate';
import { joinStaff } from './provinces';
import { staffBar } from './oldAgeState';
import { isWard } from './childState';
import { log, player, shortName } from './util';

type When = [year: number, month: number];
export interface Door {
  id: string; key: string[]; from: When; to: When;
  /** the deed, on the man; and what is at hand, for the list of what is open */
  name: string; news: string;
  title: string; image: string; text: string;
  /** how well he must think of you (default 10) */
  need?: number;
  only?: (s: GameState) => string | null;
  /** others who must be alive for it to be about anything */
  with?: string[];
  choices: Choice[];
}
const senator = (s: GameState): string | null => (player(s).senator ? null : 'He wants a senator for this.');
const known = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && p.hist === key);
const owes = (key: string, why: string) => (s: GameState): string => { const p = known(s, key); if (!p) return ''; s.player.favours.push({ personId: p.id, dir: 'due', year: s.year, reason: why }); return `${shortName(p)} owes you a favour`; };
/** Out with him: on his staff, if a man may go at all. */
const goWith = (key: string, province: string, where: string): Pick<Choice, 'need' | 'also'> => ({
  need: (s) => fightingAge(s) ?? staffBar(s) ?? (s.player.candidacy ? 'You are standing for office.' : s.player.post || s.player.command ? 'You have a post to serve in.' : null),
  also: { hint: `you leave Rome for his staff in ${where}`, act: (s) => { const p = key === '' ? governorOf(s, province) : known(s, key); return p ? joinStaff(s, p, province, player(s).senator ? 'legate' : 'tribune') : ''; } },
});

export const DOORS: Door[] = [
  // ————————————————— Hannibal —————————————————
  { id: 'fabius', key: ['fabius'], from: [-216, 2], to: [-216, 5], name: 'Stand up for the Delayer', news: 'Fabius is called a coward in the Forum',
    title: 'Hannibal\'s Schoolmaster', image: '🏛', text: 'Fabius would not fight, and Rome is still here, and nobody thanks him. A boy in the street does his slow walk behind him. "They want a battle," he says. "They will have one."',
    choices: [
      { label: 'Say it from the steps: he saved the army.', say: 'You are heard to the end, and nobody claps. Fabius nods once', gain: { dig: 6, by: [['optimates', 5]], like: [['fabius', 15, 'You spoke for me when nobody did']], pop: -3 }, check: { stat: 'oratory', dc: 11, say: 'They do the slow walk behind you too, all the way home', gain: { pop: -5, stress: 3 } } },
      { label: 'Carry his advice to the consul Paullus.', say: 'Do not fight him this year, Fabius says, and he will have no army. Paullus thanks you, and looks at the floor', gain: { inf: 3, like: [['fabius', 8, 'You took my word to Paullus'], ['paullus', 10, 'You brought me good advice']] }, mark: ['door_fabius', 1] },
      { label: 'Tell him that Rome must fight.', say: '"Then go and stand in front," he says. It is all over the Forum by noon, and the Forum likes it', gain: { pop: 6, like: [['fabius', -10, 'You wanted a battle']] } },
    ] },
  { id: 'scipio', key: ['africanus'], from: [-205, 0], to: [-205, 3], name: 'Go to Scipio before he sails', news: 'Scipio sails for Sicily, with volunteers',
    title: 'Volunteers Only', image: '⛵', text: 'The Senate gives Scipio Sicily, and no levy. He may take whoever comes. The Etruscans have promised timber and sailcloth. "And you?" he says.',
    choices: [
      { label: 'Go with him.', say: 'He writes your name himself', gain: { like: [['africanus', 15, 'You came when I might only ask']] }, ...goWith('africanus', 'sicilia', 'Sicily') },
      { label: 'Give him a ship.', say: 'It is on the water forty-five days after the tree was standing', gain: { money: -8000, dig: 4, like: [['africanus', 15, 'You gave me a ship']] }, mark: ['door_scipio', 1] },
      { label: 'Speak for Fabius, against it all.', only: senator, say: 'Italy first, you say, and the old men beat their benches. Scipio sails', gain: { inf: 4, by: [['optimates', 6]], like: [['africanus', -20, 'You would have kept me at home'], ['fabius', 10, 'You spoke for me on Africa']] } },
    ] },
  // ————————————————— The Gracchi —————————————————
  { id: 'tiberius', key: ['tiberius'], from: [-133, 1], to: [-133, 5], name: 'Stand by Tiberius Gracchus', news: 'Tiberius Gracchus sleeps badly, and wants friends',
    title: 'The Door in the Evening', image: '🏠', text: 'He has put his little son before the people and asked them to look after him. Now men lie in their cloaks outside his house at night. There is room on the step.',
    choices: [
      { label: 'Sleep on his step.', say: 'A mason lends you half his blanket. By morning the whole street knows your name', gain: { pop: 8, stress: 3, by: [['optimates', -6]], like: [['tiberius', 15, 'You slept at my door']] }, side: ['gracchi', 2, 'Slept at the door of Tiberius Gracchus'] },
      { label: 'Ask Octavius to drop his veto.', say: 'He weeps, and he will not. But he gives you his hand, and both sides hear that you tried', gain: { dig: 6, inf: 4 }, check: { stat: 'oratory', dc: 13, say: 'His slave says that he is not at home. You can hear him', gain: { stress: 3 } } },
      { label: 'Tell him not to stand again.', say: '"If I stop, they will kill me," he says. "If you go on," you say, and do not finish it', gain: { like: [['tiberius', 5, 'You were afraid for me']], by: [['optimates', 3]] } },
    ] },
  { id: 'nasica', key: ['nasica'], from: [-133, 3], to: [-133, 6], name: 'Hear what Nasica means to do', news: 'Nasica is asking who will follow him', with: ['tiberius'],
    title: 'Who Will Save the State?', image: '🗡', text: 'The high priest has a great deal of public land and no doubts. "The consul will do nothing," Nasica says. "Somebody must. Have you a stout slave or two?"', only: senator,
    choices: [
      { label: 'Promise him your hand.', say: 'He takes it. His own is quite cold', gain: { inf: 5, stress: 4, by: [['optimates', 8], ['populares', -8]], like: [['nasica', 15, 'You promised me your hand']] }, side: ['gracchi', -2, 'Gave Nasica his hand against Tiberius Gracchus'] },
      { label: 'Go straight to Tiberius with it.', say: 'He thanks you, and pulls his toga over his head. He goes up to the Capitol all the same', gain: { pop: 5, by: [['optimates', -8]], like: [['tiberius', 20, 'You warned me of Nasica'], ['nasica', -30, 'You carried my words away']] }, side: ['gracchi', 2, 'Warned Tiberius Gracchus of Nasica'] },
      { label: 'Say that you have no slaves to spare.', say: 'He looks at the four behind you', gain: { inf: -2, dig: 2 } },
    ] },
  { id: 'gaius', key: ['gaius_g'], from: [-123, 10], to: [-122, 2], name: 'Help with the new Carthage', news: 'Gaius Gracchus wants names for a colony',
    title: 'Six Thousand Names', image: '📜', text: 'Gaius is to settle Carthage. He has the engineers, the contractors and the envoys in one room, and talks to all of them. "Names," he says to you. "And somebody here, when I am away."',
    choices: [
      { label: 'Find him men, and pay their passage.', say: 'Forty families go out with your name on their lips', gain: { money: -3000, clients: 12, pop: 4, like: [['gaius_g', 12, 'You filled my ships']] } },
      { label: 'Watch Drusus for him.', say: 'Drusus is giving the people twice what Gaius does, and the Senate pays. You write all of it down', gain: { inf: 5, like: [['gaius_g', 15, 'You were my eyes in Rome']] }, side: ['gracchi_echo', 1, 'Kept watch in Rome for Gaius Gracchus'], check: { stat: 'intrigue', dc: 11, say: 'Drusus\' men find yours, and send him home without his shoes', gain: { dig: -2, stress: 3 } } },
      { label: 'Tell the Senate what he is paying for.', only: senator, say: 'The list is read out aloud, twice, and somebody asks for a copy', gain: { inf: 3, by: [['optimates', 8], ['populares', -6]], like: [['gaius_g', -25, 'You read my list to the Senate']] }, side: ['gracchi_echo', -1, 'Read the list of Gaius Gracchus to the Senate'] },
    ] },
  // ————————————————— Livius Drusus —————————————————
  { id: 'drusus', key: ['drusus'], from: [-91, 1], to: [-91, 7], name: 'Stand by Livius Drusus', news: 'Livius Drusus has promised Italy the vote',
    title: 'A House That Can Be Seen Into', image: '🏠', text: 'Drusus told his builder to make the house so that all Rome could see in. Tonight it shows you Pompaedius Silo of the Marsi, eating olives, with ten thousand men behind him.',
    choices: [
      { label: 'Walk home with Drusus every evening.', say: 'The crowd at his door is a little larger every night, and you learn to look at hands', gain: { pop: 4, stress: 4, by: [['optimates', -3]], like: [['drusus', 20, 'You walked home with me']] }, mark: ['door_drusus', 1] },
      { label: 'Take his word to the towns.', say: 'They have waited since Gaius Gracchus. They give you bread and salt, and an oath to read', gain: { clients: 12, inf: 3, like: [['drusus', 10, 'You carried my word to Italy']] }, check: { stat: 'oratory', dc: 11, say: 'They have heard it before. A dog follows you out', gain: { stress: 3 } } },
      { label: 'Tell him his guests mean to kill a consul.', say: 'He goes grey. Then he goes to warn Philippus, whom he hates. Nobody ever asks him how he knew', gain: { dig: 6, like: [['drusus', 8, 'You told me of the Alban Mount'], ['philippus', 10, 'You saved my neck']] }, check: { stat: 'intrigue', dc: 12, say: '"Which of them?" he says, and you do not know', gain: { inf: -2 } } },
    ] },
  { id: 'philippus', key: ['philippus'], from: [-91, 2], to: [-91, 7], name: 'Go to the consul Philippus', news: 'The consul Philippus wants to know Drusus\' guests', with: ['drusus'],
    title: 'What the Consul Will Pay', image: '⚖', text: 'Philippus says that he cannot govern with a Senate like this one. What he wants tonight is smaller: who goes in at Drusus\' door after dark?',
    choices: [
      { label: 'Give him the names.', say: 'He has a clerk behind the curtain. You hear the stylus', gain: { inf: 7, by: [['optimates', 6], ['populares', -5]], like: [['philippus', 15, 'You gave me Drusus\' guests'], ['drusus', -35, 'You sold my guests to the consul']] } },
      { label: 'Give him names, and all of them false.', say: 'He has a dead man watched for a month', gain: { inf: 4, like: [['drusus', 15, 'You lied to the consul for me']], up: 'intrigue' }, check: { stat: 'intrigue', dc: 12, say: 'He knows one of them: his own cousin', gain: { dig: -5, inf: -3, like: [['philippus', -20, 'You lied to a consul']] } } },
      { label: 'Tell him to ask Drusus.', say: '"I am asking you," says the consul. You go home', gain: { dig: 3, like: [['philippus', -8, 'You told a consul to ask elsewhere']] } },
    ] },
  // ————————————————— Catiline, Clodius, Caesar —————————————————
  { id: 'cicero_warn', key: ['cicero'], from: [-63, 6], to: [-63, 9], name: 'Warn Cicero of Catiline', news: 'Cicero pays for word of Catiline', with: ['catiline'],
    title: 'The Consul Is Listening', image: '🕯', text: 'Cicero sees you alone. He has a woman called Fulvia who tells him what her lover says in bed. "But she is not a witness," he says. "Are you?"',
    choices: [
      { label: 'Yes. Put my name to it.', say: 'He writes it down himself, and for once he says nothing at all', gain: { dig: 5, inf: 5, stress: 4, by: [['optimates', 8], ['populares', -5]], like: [['cicero', 20, 'You put your name to it'], ['catiline', -40, 'You gave me to the consul']] }, side: ['catiline', -2, 'Warned Cicero of Catiline'] },
      { label: 'Tell him everything, and leave your name out.', say: '"A friend tells me," he says to the Senate next day, and looks at nobody. It is not quite the same as not looking at you', gain: { inf: 3, like: [['cicero', 10, 'You told me what you knew']] }, side: ['catiline', -1] },
      { label: 'Ask what it is worth.', say: 'He is disappointed in you, and he pays', gain: { money: 6000, dig: -2, like: [['cicero', -6, 'You sold me what you knew']] }, side: ['catiline', -1] },
    ] },
  { id: 'catiline', key: ['catiline'], from: [-63, 6], to: [-63, 9], name: 'Go to Catiline', news: 'Catiline has lost again, and counts his friends', need: 0,
    title: 'Nothing Left to Lose', image: '🍷', text: 'He has lost the consulship again, and is very good company. "I have two bodies to choose from," says Catiline. "One is thin and has a head. The other is huge and has none. I shall be its head."',
    choices: [
      { label: 'Follow him, and lend him the money.', say: 'He does not count it. He embraces you, and you find that you are pleased', gain: { money: -5000, pop: 6, clients: 8, by: [['populares', 10], ['optimates', -10]], like: [['catiline', 30, 'You came when I had lost']] }, side: ['catiline', 3, 'Lent Catiline money'] },
      { label: 'Learn all of it, and take it to Cicero.', say: 'You drink with him until he has named the day. The consul has it before breakfast', gain: { inf: 8, dig: 3, stress: 4, by: [['optimates', 8]], like: [['cicero', 20, 'You sat at Catiline\'s table for me'], ['catiline', -60, 'You drank my wine and sold me']] }, side: ['catiline', -2, 'Betrayed Catiline to Cicero'], check: { stat: 'intrigue', dc: 13, say: 'He stops talking when you stop drinking. Two men see you home, and tell you the way', gain: { health: -8, stress: 6, like: [['catiline', -30, 'You came to listen']] }, note: 'they beat you' } },
      { label: 'Tell him to go to Massilia.', say: 'He has thought of it, he says. He says it to everybody afterwards, and does not go', gain: { dig: 2, like: [['catiline', 8, 'You told me to live']] } },
    ] },
  { id: 'caesar', key: ['caesar'], from: [-62, 11], to: [-61, 1], name: 'Go to Spain with Caesar', news: 'Caesar leaves for Spain, if his creditors let him',
    title: 'Twenty-Five Million Short', image: '🐎', text: 'Caesar has Further Spain for a year. His creditors have his baggage. He needs twenty-five million sesterces, he says, to have nothing at all. He is packing as he says it.',
    choices: [
      { label: 'Go with him.', say: 'He leaves at night, without waiting for his orders. "First in a village," he says in the Alps, "sooner than second in Rome"', gain: { like: [['caesar', 18, 'You rode to Spain with me']] }, ...goWith('caesar', 'hispania_ulterior', 'Further Spain') },
      { label: 'Stand surety with Crassus.', say: 'Crassus takes the most of it, and you take a corner. The mules move off', gain: { money: -10_000, like: [['caesar', 20, 'You stood surety for me']] }, mark: ['door_caesar', 1] },
      { label: 'Tell his creditors which gate.', say: 'They are at the wrong end of the bridge by an hour. They pay you all the same', gain: { money: 4000, like: [['caesar', -30, 'You told them which gate']] } },
    ] },
  { id: 'clodius_for', key: ['clodius'], from: [-61, 2], to: [-61, 4], name: 'Swear for Clodius', news: 'Clodius is tried for the Good Goddess', with: ['cicero'], need: 0,
    title: 'Ninety Miles Away', image: '⚖', text: 'He was found at the women\'s rites in Caesar\'s house, in a dress. That night he was at Interamna, Clodius says, ninety miles off. A man called Causinius will swear to it. Two would be better.',
    choices: [
      { label: 'Swear that you dined with him there.', say: 'You remember the fish, and the jury writes down the fish. Thirty-one of them acquit him, twenty-five do not', gain: { pop: 8, by: [['populares', 10], ['optimates', -8]], like: [['clodius', 35, 'You swore for me'], ['cicero', -25, 'You swore for Clodius']] }, mark: ['door_clodius', 1], check: { stat: 'intrigue', dc: 11, say: 'You are asked the name of the inn. He is acquitted. You are remembered', gain: { dig: -10, pop: 3, like: [['clodius', 20, 'You tried to swear for me']] } } },
      { label: 'Carry the jury\'s money instead.', say: 'It is counted out by night, in a house that is not yours. "Did they want a guard for their purses?" Catulus asks them afterwards', gain: { money: 5000, inf: 4, like: [['clodius', 25, 'You saw to my jury']] }, risk: { p: 0.25, what: 'you are seen', say: 'A slave with a lamp says good evening to you by name', gain: { dig: -8, stress: 4 } }, mark: ['door_clodius', 1] },
      { label: 'Say that you have a cold.', say: '"There is a lot of it about," says Clodius', gain: { like: [['clodius', -8, 'You had a cold']] } },
    ] },
  { id: 'clodius_against', key: ['cicero'], from: [-61, 2], to: [-61, 4], name: 'Swear against Clodius', news: 'Cicero knows where Clodius was that day', with: ['clodius'],
    title: 'Three Hours Before', image: '⚖', text: 'Clodius says that he was at Interamna. Cicero had him in his own house that same morning. "I shall have to say so," he says unhappily. "Terentia insists. Did you see him in the street?"',
    choices: [
      { label: 'Swear that you did.', say: 'The jury rises to shield the pair of you. Then it acquits him, thirty-one to twenty-five, with its pockets full', gain: { dig: 8, by: [['optimates', 10], ['populares', -8]], like: [['cicero', 25, 'You stood up with me against Clodius'], ['clodius', -50, 'You swore against me']] }, mark: ['door_clodius', 2] },
      { label: 'Ask who is paying the jury.', say: 'You find the slave who carries it. The court asks for a guard, and then sells itself all the same', gain: { inf: 6, up: 'intrigue', like: [['cicero', 10, 'You found out who paid them']] }, check: { stat: 'intrigue', dc: 13, say: 'Everybody knows, and nobody will say it', gain: { stress: 3 } } },
      { label: 'Tell him to keep out of it.', say: 'He knows that you are right. Terentia comes in. He goes', gain: { like: [['cicero', 3, 'You gave me good advice about Clodius']] } },
    ] },
  // ————————————————— Sejanus —————————————————
  { id: 'sejanus', key: ['sejanus'], from: [23, 0], to: [31, 7], name: 'Join the queue at Sejanus\' door', news: 'Sejanus gives away the offices', need: -10,
    title: 'The Porter Knows Everybody', image: '🚪', text: 'Senators come here before it is light, and count it an honour to be known to the porter. He looks at your shoes. "And what are you?" he asks.', only: (s) => (s.flags.sejFriend ? 'You are his friend already.' : null),
    choices: [
      { label: 'His friend.', say: 'He finds you on the list. You had not been told that there was one', gain: { inf: 6, dig: 3, like: [['sejanus', 20, 'He sought my friendship']] }, also: { hint: 'you are known as one of his friends', act: (s) => { s.flags.sejFriend = 1; s.flags.sejOffer = 1; return ''; } } },
      { label: 'A buyer. What does a post cost?', say: 'There is a scale. It is quite fair, the porter says; it goes by the province', gain: { money: -6000, inf: 5, by: [['optimates', -2]], like: [['sejanus', 8, 'He paid what he was asked']] } },
      { label: 'A man with a letter for Antonia.', say: 'You say that you have the wrong house, and ask the way. Antonia writes to Capri herself in the end; she remembers who told her first', gain: { dig: 4, stress: 5, by: [['optimates', 5]] }, risk: { p: 0.3, what: 'the porter reads it', say: 'He reads it, seals it again and hands it back. That is the worst of it', gain: { inf: -5, stress: 10, like: [['sejanus', -30, 'He writes to Antonia']] } }, mark: ['door_sejanus', 1] },
    ] },
  { id: 'macro', key: ['macro'], from: [32, 0], to: [37, 0], name: 'Make a friend of Macro', news: 'Macro has the Guard, and looks ahead',
    title: 'The Setting and the Rising', image: '🛡', text: 'Macro has the Guard now, and the ear of Capri. "You leave the setting sun for the rising one," Tiberius told him. He repeats it to you as if it were praise.',
    choices: [
      { label: 'Praise young Gaius to him.', say: 'He repeats every word of it to the boy. You know, for the boy sends you figs', gain: { inf: 4, like: [['macro', 12, 'You spoke well of Gaius'], ['caligula', 15, 'You spoke well of me to Macro']] }, mark: ['door_macro', 1] },
      { label: 'Ask him to lose an accusation.', say: 'It is on his table, he says, under the cup. When he lifts the cup there is nothing there', gain: { money: -5000, clients: 8, inf: 2, stress: -3 } },
      { label: 'Give him a name.', say: 'He thanks you. You read it on the stairs a month later', gain: { inf: 8, dig: -8, stress: 5, by: [['optimates', -8]], like: [['macro', 15, 'You gave me a name']] } },
    ] },
  // ————————————————— Nero's fall —————————————————
  { id: 'otho', key: ['otho'], from: [68, 9], to: [68, 11], name: 'Dine with Otho', news: 'Otho owes the world, and the Guard likes him', need: 0,
    title: 'A Gold Piece Each', image: '🍷', text: 'When Galba dines here, every man of the guard outside has a gold piece from Otho. He owes so much, he says, that he may as well fall to an enemy as to his creditors in the Forum.',
    choices: [
      { label: 'Lend him ten thousand.', say: 'It goes out by the back door in small bags. He kisses you, and smells of very good soap', gain: { money: -10_000, like: [['otho', 30, 'You lent it to me when I had nothing']] }, mark: ['door_otho', 1] },
      { label: 'Tell Galba how the money goes.', say: 'It is laughed off at his own table. Galba is choosing an heir, and has a cold', gain: { dig: 3, inf: 3, like: [['otho', -30, 'You told Galba of my gold pieces']] }, mark: ['door_otho', 2] },
      { label: 'Eat, praise the sauce, and go home.', say: 'It is a very good sauce', gain: { stress: -3, like: [['otho', 4, 'You came to dinner']] } },
    ] },
  { id: 'verginius', key: ['verginius'], from: [68, 9], to: [69, 0], name: 'Sit with Verginius Rufus', news: 'Verginius has refused the throne, and is alone',
    title: 'The Man Who Said No', image: '🪑', text: 'His legions broke Vindex and offered him the world, and Verginius said that the Senate must choose. Galba thanked him, and took his army away. He is reading. Nobody else has come.',
    choices: [
      { label: 'Come every day, where all can see it.', say: 'You talk of books. On the fourth day somebody else comes too', gain: { dig: 6, inf: -2, like: [['verginius', 25, 'You came when nobody did']] } },
      { label: 'Tell him that it is not too late.', say: '"It was never too early," he says. "Shut the door as you go"', gain: { stress: 3, like: [['verginius', -10, 'You wanted me to take it']] }, risk: { p: 0.3, what: 'it is heard', say: 'His doorman is Galba\'s. You are asked about it, politely, by two centurions', gain: { inf: -5, stress: 8 } } },
      { label: 'Ask him how it was done.', say: 'He draws the field at Vesontio in the wine. "And here," he says, "they would not listen to me"', gain: { up: 'martial', like: [['verginius', 8, 'You asked me about Vesontio']] } },
    ] },
  { id: 'tigellinus', key: ['tigellinus'], from: [68, 8], to: [68, 11], name: 'See what Tigellinus offers', news: 'Rome wants the head of Tigellinus', need: -100,
    title: 'He Would Be Grateful', image: '💰', text: 'They shout for his head in the theatre and the circus. Tigellinus has saved the daughter of Galba\'s friend Vinius, and lives by it. He would like more friends. He has the money in the room.',
    choices: [
      { label: 'Take it, and speak for him.', say: 'You say that he is a sick man, and it is even true', gain: { money: 12_000, dig: -3, pop: -4, like: [['tigellinus', 20, 'You spoke for me']] }, risk: { p: 0.35, what: 'the theatre hears who paid you', say: 'They have a new name to shout', gain: { money: 12_000, pop: -15, dig: -8 } } },
      { label: 'Tell the theatre where he sleeps.', say: 'They go there, and the Guard is at the door. But it was you who told them', gain: { pop: 12, stress: 3, like: [['tigellinus', -40, 'You told the theatre']] } },
      { label: 'Ask only for his letters.', say: 'He gives you a box. There are men in it who cried louder than anybody', gain: { inf: 7, stress: 3, dig: -2 } },
    ] },
  // ————————————————— Trajan —————————————————
  { id: 'pliny', key: ['pliny'], from: [99, 9], to: [100, 0], name: 'Help Pliny against Marius Priscus', news: 'Pliny accuses a governor before Trajan', only: senator,
    title: 'Five Hours on His Feet', image: '⚖', text: 'Marius Priscus sold a knight\'s exile for three hundred thousand. He is to be tried in the Senate, with Trajan as consul in the chair. Pliny has sixteen water-clocks, and a cough.',
    choices: [
      { label: 'Speak after him.', say: 'You take the seven hundred thousand for the second knight, slowly. Priscus is banished from Italy. Africa gets nothing back', gain: { dig: 8, inf: 4, like: [['pliny', 20, 'You spoke with me against Priscus']] }, check: { stat: 'oratory', dc: 12, say: 'The lamps are brought in while you are still on your second heading', gain: { dig: -2, stress: 4, like: [['pliny', 5, 'You tried to help me against Priscus']] } } },
      { label: 'Find him the witnesses from Africa.', say: 'One of them cries on the stand. It is worth four clocks, Pliny says', gain: { money: -2000, clients: 8, like: [['pliny', 15, 'You found me my witnesses']] } },
      { label: 'Take Priscus\' side.', say: 'You ask for mercy, and are heard by your friends. Priscus goes into exile and drinks from the eighth hour', gain: { money: 8000, dig: -4, inf: 3, like: [['pliny', -20, 'You spoke for Priscus']] } },
    ] },
  { id: 'sura', key: ['sura'], from: [100, 9], to: [101, 1], name: 'Ask Sura for a place in the war', news: 'Trajan marches on Dacia in spring',
    title: 'The Emperor\'s Friend', image: '🦅', text: 'Trajan goes to the Danube in March, and Licinius Sura makes up the lists. Men say so many things of Sura that Trajan once sent his guard home, and let Sura\'s barber shave him.',
    choices: [
      { label: 'Go to the war.', say: '"Boots," says Sura. "Everybody forgets the boots"', gain: { like: [['sura', 8, 'You asked me for the war']] }, ...goWith('', 'moesia', 'Moesia'), only: (s) => (governorOf(s, 'moesia') ? null : 'There is no legate to send you to.') },
      { label: 'Send remounts for the cavalry.', say: 'Twenty horses go up the Flaminian Way with your mark on them', gain: { money: -8000, dig: 5, inf: 4, like: [['sura', 12, 'You sent horses']] } },
      { label: 'Ask what they say of him, and tell him.', say: 'He laughs at nine of them, and writes down the tenth', gain: { inf: 5, like: [['sura', 12, 'You told me what they say']] }, risk: { p: 0.3, what: 'one of them was true', say: 'He does not laugh at the fourth', gain: { inf: -2, like: [['sura', -12, 'You repeated it to me']] } } },
    ] },
  // ————————————————— Decius —————————————————
  { id: 'valerian', key: ['valerian'], from: [250, 0], to: [251, 5], name: 'Ask Valerian to lose a name', news: 'Valerian has the lists of who has sacrificed',
    title: 'One Line of a List', image: '📜', text: 'Everybody is to sacrifice, and be given a paper for it. A weaver of yours has not gone, and says that he will not. Valerian has the Senate\'s ear, and tonight he has the list.',
    choices: [
      { label: 'Ask him, as a friend, to lose the name.', say: 'He spills a lamp on it. "The clerks must be more careful," says Valerian', gain: { clients: 10, stress: 3, like: [['valerian', -5, 'You asked me for a name']] }, check: { stat: 'intrigue', dc: 11, say: 'He turns the list round for you to read. Your own door is on it', gain: { inf: -3, stress: 6 } } },
      { label: 'Buy the weaver a paper.', say: 'It has two witnesses, and both of them can write. The weaver thanks you, and burns it, and goes to the altar of his own god', gain: { money: -1500, clients: 5 } },
      { label: 'Offer to sit on the board yourself.', say: 'You sit at a table by the Capitol and hand out papers. Some of them shake so much that they put out the coal', gain: { dig: 6, inf: 4, stress: 5, pop: -3, like: [['valerian', 12, 'You took your turn at the table']] } },
    ] },
  { id: 'etruscus', key: ['etruscus'], from: [250, 0], to: [250, 2], name: 'Ride north with the emperor\'s son', news: 'Decius\' son goes ahead to the Danube',
    title: 'Ahead of the Army', image: '🐎', text: 'The Goths are over the river. Herennius Etruscus is to go ahead of his father, and has been given a general\'s cloak and four old men to advise him. He would like somebody to talk to.',
    choices: [
      { label: 'Go with him.', say: 'He talks as far as Aquileia. After that he looks at the smoke', gain: { like: [['etruscus', 15, 'You rode north with me'], ['decius', 8, 'You rode with my son']] }, ...goWith('', 'moesia', 'Moesia'), only: (s) => (governorOf(s, 'moesia') ? null : 'There is no legate to send you to.') },
      { label: 'Give him your best horse.', say: 'He is very young. He names it before he is out of the gate', gain: { money: -2000, dig: 3, like: [['etruscus', 15, 'You gave me your horse'], ['decius', 8, 'You gave my son a horse']] } },
      { label: 'Tell his father that he is too young.', say: '"So was I," says Decius', gain: { dig: 3, like: [['etruscus', -10, 'You told my father I was too young']] } },
    ] },
  // ————————————————— Diocletian —————————————————
  { id: 'diocletian', key: ['diocletian'], from: [303, 10], to: [303, 11], name: 'Ask something of Diocletian', news: 'Diocletian is in Rome, for one month', need: 0,
    title: 'He Does Not Like Rome', image: '👑', text: 'Twenty years an emperor, and he has come to see the city. It makes jokes to his face. He wants to be gone before the new year. You kneel, you are given a corner of purple to kiss, and one request.',
    choices: [
      { label: 'The prisoners. Let them go for the feast.', say: 'It is the custom, says Diocletian, and signs. The thieves go home. The bishops are told to sacrifice first', gain: { clients: 12, pop: 5, inf: -2 } },
      { label: 'A place for your house.', say: 'He asks what you have done. You tell him, and it takes less time than you had thought', gain: { inf: 8, dig: 4 }, check: { stat: 'oratory', dc: 11, say: '"Next," says a man with a staff', gain: { dig: -2 } } },
      { label: 'Tell him that the city loves him.', say: 'He looks at you with something like pity. On the twentieth of December he leaves in the rain', gain: { dig: -2, inf: 3 } },
    ] },
  { id: 'maxentius_306', key: ['maxentius_y', 'maxentius'], from: [306, 7], to: [306, 9], name: 'Ride out to Maxentius', news: 'The Guard is to be sent away, and drinks',
    title: 'A Villa on the Labican Road', image: '🛡', text: 'Severus is taxing Rome like a province, and breaking up the Guard. Maxentius is the son of an emperor, and lives six miles out. Two tribunes and a pork-seller are at dinner. They stop talking.',
    choices: [
      { label: 'Pay for the Guard\'s wine.', say: 'On the twenty-eighth of October they put the purple on him, and the prefect\'s deputy is dead', gain: { money: -6000, like: [['maxentius_y', 25, 'You paid for the wine'], ['maxentius', 25, 'You paid for the wine']] }, mark: ['door_maxentius', 1] },
      { label: 'Tell the prefect of the city.', say: 'He thanks you, and does nothing, and in October he is retired', gain: { dig: 3, stress: 5, like: [['maxentius_y', -30, 'You told the prefect'], ['maxentius', -30, 'You told the prefect']] }, mark: ['door_maxentius', 2] },
      { label: 'Have some pork, and hear nothing.', say: 'It is excellent pork', gain: { stress: -2 } },
    ] },
  // ————————————————— Constantine —————————————————
  { id: 'maxentius_312', key: ['maxentius', 'maxentius_y'], from: [312, 3], to: [312, 8], name: 'Go to Maxentius', news: 'Maxentius counts who will stay',
    title: 'The Walls and the Corn', image: '🌾', text: 'Constantine is coming down through Italy, and every town opens its gate. Maxentius has the walls, the Guard and all the corn of Africa. He has been told by the priests not to go out. He asks who is with him.', need: 0,
    choices: [
      { label: 'Lend him corn for the siege.', say: 'He has your sacks carried past the Senate House, so that everybody can count them', gain: { money: -4000, pop: 8, inf: 4, like: [['maxentius', 15, 'You lent me corn'], ['maxentius_y', 15, 'You lent me corn']] }, mark: ['door_pons', 1] },
      { label: 'Write to Constantine by night.', say: 'It goes out in a cheese. No answer comes, and you had not really wanted one', gain: { stress: 5 }, risk: { p: 0.25, what: 'the cheese is cut', say: 'They cut every third cheese at the gate. You pay for the rest of the cart, and the officer, and his brother', gain: { money: -8000, stress: 10 } }, mark: ['door_pons', 2] },
      { label: 'Tell him to stay behind the walls.', say: '"So they all say," says Maxentius. He is looking at the river', gain: { dig: 2, like: [['maxentius', 5, 'You told me to stay inside'], ['maxentius_y', 5, 'You told me to stay inside']] } },
    ] },
  { id: 'constantine', key: ['constantine', 'constantine_y'], from: [312, 10], to: [313, 0], name: 'Ask something of Constantine', news: 'Constantine is in Rome until the new year', need: 0,
    title: 'He Did Not Go Up', image: '👑', text: 'He has come in at the gate with Maxentius\' head on a pole, and he did not go up to Jupiter. He is polite to the Senate. It would like to know how polite.',
    choices: [
      { label: 'Speak for a man who served Maxentius.', say: 'He asks for the list of them, and puts it in the fire unread. "There were a great many," he says', gain: { dig: 6, clients: 8 }, check: { stat: 'oratory', dc: 11, say: 'He asks for whom you are really speaking', gain: { stress: 5, inf: -2 } } },
      { label: 'Move him an arch.', say: 'It is carried at once. Nobody can say what god to thank, so they put "by the prompting of the divine"', gain: { inf: 6, by: [['optimates', 3]] }, only: senator },
      { label: 'Give his bishop a house.', say: 'The bishop walks through it and counts the pillars. The emperor hears of it the same evening', gain: { money: -8000, inf: 8, clients: 8, by: [['optimates', -4]] } },
    ] },
];
for (const d of DOORS) EVENTS[`door_${d.id}`] = { id: `door_${d.id}`, image: d.image, title: () => d.title, text: () => d.text, valid: (s) => !!manAt(s, d), options: d.choices.map(optionOf) };

const ord = ([y, m]: When) => y * 12 + m;
const now = (s: GameState) => ord([s.year, s.month]);
/** The man himself, if he is in Rome to be gone to. */
function manAt(s: GameState, d: Door): Person | undefined {
  return Object.values(s.people).find((p) => p.alive && !p.exiled && !!p.hist && d.key.includes(p.hist) && p.familyId !== s.playerFamilyId && inRomeNow(s, p));
}
const dueNow = (s: GameState, d: Door): boolean => (d.with ?? []).every((k) => known(s, k)) && now(s) >= ord(d.from) && now(s) <= ord(d.to) && s.flags[`door_${d.id}`] === undefined;
const free = (s: GameState): boolean => inCity(s) && !isWard(s) && player(s).gender === 'm';

export interface OpenDoor { door: Door; man: Person; why: string | null; left: number }
/** The doors of this month: whose they are, and why one is shut to you. */
export function doorsNow(s: GameState): OpenDoor[] {
  if (!free(s)) return [];
  return DOORS.flatMap((door): OpenDoor[] => {
    const man = dueNow(s, door) ? manAt(s, door) : undefined;
    return man ? [{ door, man, why: shut(s, door, man), left: ord(door.to) - now(s) + 1 }] : [];
  });
}
function shut(s: GameState, d: Door, p: Person): string | null {
  const need = d.need ?? 10;
  return d.only?.(s) ?? (p.opinion >= need || bonded(s, p.id, 'amicitia') || (s.families[p.familyId]?.relation ?? 0) >= 40 ? null : `He must think better of you first: opinion ${Math.round(p.opinion)} of ${need}`);
}
/** In at the door. It takes one action. */
export function goIn(s: GameState, id: string): string {
  const o = doorsNow(s).find((x) => x.door.id === id);
  if (!o || o.why || s.player.actionsLeft < 1 || s.pending.length) return o?.why ?? '';
  s.player.actionsLeft--;
  s.flags[`door_${id}`] = s.year;
  s.pending.push({ eventId: `door_${id}`, ctx: {} });
  return `You go to ${shortName(o.man)}.`;
}

// ————————————————— What comes back —————————————————
/** What he did at a door, come back to him in its own month: his own mark (hgx_<key>), and nobody's after him. */
interface Echo { mark: string; v: number; at: When; text: string; gain: Gain; also?: (s: GameState) => string; if?: (s: GameState) => boolean }
const lives = (key: string) => (s: GameState): boolean => !!known(s, key);
export const ECHOES: Echo[] = [
  { mark: 'door_fabius', v: 1, at: [-216, 9], text: 'It is remembered whose advice you carried to Paullus before Cannae', gain: { dig: 8, inf: 4 } },
  { mark: 'door_scipio', v: 1, at: [-201, 10], text: 'Scipio is home from Africa, and has not forgotten your ship', gain: { money: 12_000, dig: 5 }, also: owes('africanus', 'you gave him a ship in 205'), if: lives('africanus') },
  { mark: 'door_drusus', v: 1, at: [-91, 9], text: 'You were beside Drusus when he fell in his own doorway, and you held him. The Italians have heard who did', gain: { dig: 6, clients: 10, stress: 8 }, if: (s) => !known(s, 'drusus') },
  { mark: 'door_caesar', v: 1, at: [-60, 6], text: 'Caesar is back from Spain, and pays like a man who has been there', gain: { money: 14_000 }, also: owes('caesar', 'you stood surety for him before Spain'), if: lives('caesar') },
  { mark: 'door_clodius', v: 1, at: [-58, 0], text: 'Clodius is tribune, and has not forgotten who stood by him in court. His street clubs greet you by name', gain: { pop: 6, clients: 12 }, also: owes('clodius', 'you stood by him at his trial'), if: lives('clodius') },
  { mark: 'door_clodius', v: 2, at: [-58, 0], text: 'Clodius is tribune, and has not forgotten who swore against him. There are stones at your shutters every night', gain: { money: -4000, stress: 8, clients: -5 }, if: lives('clodius') },
  { mark: 'door_sejanus', v: 1, at: [31, 10], text: 'Sejanus is dead, and Antonia tells somebody who wrote to her first', gain: { dig: 8, inf: 6 }, if: (s) => !known(s, 'sejanus') },
  { mark: 'door_macro', v: 1, at: [37, 4], text: 'Gaius is Caesar, and Macro has told him who praised him early', gain: { inf: 8, dig: 4 }, if: (s) => s.people[s.princepsId ?? '']?.hist === 'caligula' },
  { mark: 'door_otho', v: 1, at: [69, 1], text: 'Otho is Caesar, and pays you out of Galba\'s chest', gain: { money: 20_000, inf: 6 }, if: (s) => s.people[s.princepsId ?? '']?.hist === 'otho' },
  { mark: 'door_otho', v: 2, at: [69, 1], text: 'Otho is Caesar. He says before the whole table that he forgives you, and the table looks at you', gain: { inf: -5, stress: 8 }, if: (s) => s.people[s.princepsId ?? '']?.hist === 'otho' },
  { mark: 'door_maxentius', v: 1, at: [306, 11], text: 'Maxentius reigns, and remembers who paid for the wine', gain: { inf: 8, money: 9000, clients: 6 }, if: (s) => /^maxentius/.test(s.people[s.princepsId ?? '']?.hist ?? '') },
  { mark: 'door_maxentius', v: 2, at: [306, 11], text: 'Maxentius reigns, and somebody has shown him your letter to the prefect', gain: { money: -6000, inf: -5, stress: 8 }, if: (s) => /^maxentius/.test(s.people[s.princepsId ?? '']?.hist ?? '') },
  { mark: 'door_pons', v: 1, at: [312, 11], text: 'Constantine\'s clerks have found your name on the sacks in Maxentius\' store', gain: { inf: -6, stress: 6 }, if: (s) => /^constantine/.test(s.people[s.princepsId ?? '']?.hist ?? '') },
  { mark: 'door_pons', v: 2, at: [312, 11], text: 'Constantine did have your letter. He thanks you for the cheese', gain: { inf: 8, dig: 4 }, if: (s) => /^constantine/.test(s.people[s.princepsId ?? '']?.hist ?? '') },
];
/** Once a month, when it has begun. */
export function ianuaeMonthly(s: GameState): void {
  for (const e of ECHOES) {
    const k = `hgx_${e.mark}`;
    if (s.flags[k] !== e.v) continue;
    const wait = now(s) - ord(e.at);
    if (wait < 0 || (wait < 6 && e.if && !e.if(s))) continue;
    delete s.flags[k];
    if (wait >= 6 || s.gameOver) continue;
    const w = [give(s, e.gain, true), e.also?.(s)].filter(Boolean).join('; ');
    log(s, `${e.text}. (${w})`, 'politics');
  }
}
/** The door that stands open at this man, for his ring (engine/ring.ts). */
export const doorOf = (s: GameState, pid: string): OpenDoor[] => doorsNow(s).filter((o) => o.man.id === pid);
