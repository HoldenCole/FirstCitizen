// The consulship of Julius and Caesar, 59 BC, lived in the city: the day Cato talked, the basket in the Forum, the oath on
// the land law (for a senator) or the count of children for the Campanian land (for a man outside the House), the edicts on
// the walls in July, and the last day of the year. Years after, in 51 BC, Bibulus goes out to govern Syria, and remembers.
// A man who is away hears it once (data/homeNews.ts bibulus_shut_in).
// Sources:
// - Caesar reading the law and asking each man what he would change; no one could fault it; Cato's one objection; led off
//   to prison, and Petreius: "I would rather be with Cato in prison than here with you": Cassius Dio 38.1–3; Gellius
//   4.10.8 (Cato talking the day out); Suetonius, Julius 20.4.
// - the temple of Castor, the rods broken, the tribunes hurt: Dio 38.6; Suetonius, Julius 20.1; Bibulus baring his throat,
//   and taken by his friends against his will into the temple of Jupiter the Stayer: Appian, Civil Wars 2.11. The basket of
//   dung: Plutarch, Pompey 48, Cato the Younger 32. Who emptied it nobody says, and here nobody knows.
// - the oath, Cato and Favonius the last, Cicero's "even if Cato has no need of Rome, Rome has need of Cato": Plutarch,
//   Cato the Younger 32; Appian 2.12; Dio 38.7.
// - the Campanian land for twenty thousand fathers of three children or more: Suetonius, Julius 20.3; Appian 2.10; Dio
//   38.7.3; it could not be sold for twenty years: Appian 3.2.
// - the edicts, so liked that nobody could get past the place where they were posted, and Pompey's sad speech of 25 July:
//   Cicero, To Atticus 2.19–2.21; the king and the kingdom: Suetonius, Julius 49.2; the verse and "Julius and Caesar":
//   20.2; the elections put off to 18 October: To Atticus 2.20.6.
// - 31 December (the old calendar's twenty-ninth): Clodius lets Bibulus swear his oath but not speak: Dio 38.12.3. He did
//   not leave his house in the meantime: Suetonius, Julius 20.1; Dio 38.6.5–6.
// - Bibulus to Syria in the summer of 51 BC, two weak legions and a Parthian war: Cicero, To Friends 2.17, 15.3; Dio 40.30.
import type { GameState } from './types';
import { fastiOnRails } from './fasti';
import { chain, commonerHere, day, inCity, scene, senatorHere } from './hingeDays';
import { lived, marked } from './hingeMarks';
import { figure, isFree, republicStands } from './timeline';
import { lawEnacted, player } from './util';

chain('bibulus', 'The Consulship of Julius and Caesar', 'hg_bib_cato');
const consul = (s: GameState, key: string): boolean => isFree(s, key) && !!s.magistrates.consul?.includes(figure(s, key)!.id);
const year = (s: GameState): boolean => republicStands(s) && fastiOnRails(s) && consul(s, 'caesar') && consul(s, 'bibulus');
const here = (s: GameState): boolean => year(s) && inCity(s);
const kids = (s: GameState): number => player(s).childrenIds.filter((id) => s.people[id]?.alive).length;

scene({
  id: 'hg_bib_cato', key: 'bibulus', n: [1, 5], image: '🏛', title: 'A Day of Talking', who: (s) => year(s) && senatorHere(s),
  text: (s) => `March. The consul Caesar has read the House his land law, one clause after another, and asked every man by name what he would like changed. It is moderate. It is well drawn. There is not even a place in it for himself. Nobody can find anything the matter with it, and they are beside themselves.\n\n${isFree(s, 'cato') ? 'Then he comes to Cato. Cato says that he has no fault to find either, except that there ought to be nothing new this year; and he goes on from there. The House must rise at sunset, and he has the lungs for it. After an hour Caesar has him taken off to prison. Cato talks all the way to the door.' : 'Then an old consular gets up, who has no fault to find either, except that there ought to be nothing new this year; and he goes on from there. The House must rise at sunset. After an hour Caesar has him taken off to prison, still talking.'} And the benches begin to empty after him. "You have not been dismissed," says Caesar to Marcus Petreius, who beat Catiline at Pistoria. "Why are you going?" Petreius does not turn round. "I would rather be in prison with him than here with you."`,
  choices: [
    { label: 'Get up, and follow them out.', say: 'You are a hundred paces down the street, thirty senators behind one jailer who does not know where to look, when Caesar thinks better of it and sends a man to say that it was not meant. The law will not come back to the House. He is taking it to the people', gain: { by: [['optimates', 5], ['populares', -3]], dig: 2, like: [['cato', 6, 'you followed me to the prison'], ['caesar', -5, 'you walked out of my Senate']] } },
    { label: 'Say aloud that it is a good law, whoever wrote it.', say: 'It is the only thing anyone says about the law all day. Caesar thanks you by name. On the way out a man whom you have known for years walks round you, as he would round something in the road', gain: { by: [['populares', 5], ['optimates', -5]], like: [['caesar', 8, 'you spoke for my land law']] } },
    { label: 'Stay where you are, and watch Caesar.', say: 'He is not angry. He watches them go as a man counts sheep through a gate, and by the time the last one is out you think he has the number', gain: { up: 'intrigue' } },
  ],
});
scene({
  id: 'hg_bib_basket', key: 'bibulus', n: [2, 5], image: '🧺', title: 'The Consul\'s Rods', who: here,
  text: (s) => `The day of the vote. The Forum was full before it was light, and a good many of the people in it are Pompey's old soldiers, who have come for their farms and have brought something under their cloaks in case there is any difficulty about it. Caesar is speaking from the steps of Castor. He is asking who is against the land law, and nobody is.\n\nThen Bibulus comes down the Sacred Way with his twelve lictors${isFree(s, 'cato') ? ' and Cato beside him' : ''}. He is consul too, and he means to forbid it. The crowd lets him as far as the steps, out of habit. He gets one foot up. After that you see the rods going, one bundle after another, held up and broken across a knee. A tribune is on the ground. Somebody has brought a basket, of the kind that gardeners bring in to the vegetable market full of dung, and he empties it over the consul's head.\n\nIt is very quiet for a moment. Bibulus stands there. He pulls the toga away from his neck, and shouts at them to strike, since then at least there would be a crime for Caesar to answer for.`,
  choices: [
    { label: 'Get to him, and get him away.', risk: { p: 0.25, what: 'you are hurt', say: 'You do get to him. Something hits you behind the ear on the way out. It is he who holds you up, in the end, and neither of you smells of anything you would care to name', gain: { health: -10, dig: 2, like: [['bibulus', 15, 'you came for me in the Forum'], ['caesar', -4, 'you took Bibulus out of the Forum']] } }, say: 'He does not want to go. Four of you carry him, more or less, up the slope and into the temple of Jupiter the Stayer, and somebody finds a cloak. He asks for water. He asks what the vote is, too, and nobody tells him', gain: { dig: 3, stress: 3, by: [['optimates', 3]], like: [['bibulus', 12, 'you came for me in the Forum'], ['caesar', -4, 'you took Bibulus out of the Forum']] }, mark: ['bib', 1], record: 'took the consul Bibulus out of the Forum when his rods were broken.' },
    { label: 'Vote for the land.', say: 'You go up the gangway behind a man with one hand who was at the Euphrates. He has never voted before and asks you which it is. The law is carried by every tribe, and the pontoons are washed down afterwards', gain: { by: [['populares', 5], ['optimates', -3]], pop: 2, like: [['caesar', 4, 'you voted for my land law']] }, mark: ['bib', 2] },
    { label: 'Ask the man with the basket who sent him.', say: 'Nobody sent him, he says. He was bringing it in for his leeks. He looks at the basket, and then at the consul, and you can see it beginning to come to him what he has done. By nightfall there will be ten men in Rome who say that it was they', gain: { up: 'intrigue', stress: 1 } },
  ],
});
scene({
  id: 'hg_bib_oath', key: 'bibulus', n: [3, 5], image: '✋', title: 'Every Senator Shall Swear', who: (s) => year(s) && senatorHere(s),
  text: (s) => `There is a last clause to the law. Every senator must swear to keep it, by a day that is named, and the penalties for the man who does not are of a kind to make him think. Metellus went into exile forty years ago over an oath like this one.\n\nThey have come in by twos and threes, looking at the wall, and sworn. Now there is hardly anyone left. ${isFree(s, 'cato') && isFree(s, 'cicero') ? 'Cato says that he never will. His wife and his sisters are in tears about it, and Cicero has been to the house. "Cato may be able to do without Rome," he told him. "But Rome cannot do without Cato."' : 'There are three or four who say that they never will, and their wives are in tears about it.'} The clerk has the list on his knee. It is late in the afternoon of the last day but one.`,
  choices: [
    { label: 'Swear.', say: 'You put your hand on the altar and say it. It takes no longer than ordering a dinner. The clerk makes a stroke beside your name, one in a long column of strokes', gain: { stress: -1, by: [['populares', 2]] } },
    { label: 'Hold out until Cato gives way.', only: (s) => (isFree(s, 'cato') ? null : 'Cato is not in Rome.'), say: 'On the last day, an hour before the end of it, Cato comes in with his face like a shut door, and swears, and Favonius after him. There are two men behind Favonius, and you are one', gain: { by: [['optimates', 5], ['populares', -3]], stress: 5, dig: 2, like: [['cato', 6, 'you held out against the oath'], ['caesar', -4, 'you were slow to swear to my law']] } },
    { label: 'Swear, and write to Bibulus why you did.', say: 'You are three days over the letter. His answer is one line. He has not been out of his house since, he says, and there is a very good view of the sky', gain: { stress: 1, like: [['bibulus', 4, 'you wrote to me about the oath']] } },
  ],
});
scene({
  id: 'hg_bib_land', key: 'bibulus', n: [3, 5], image: '🌾', title: 'Three Children or More', who: (s) => year(s) && commonerHere(s),
  text: (s) => `May. There is a second law now, and it is the good land this time: Campania, that the state has let to tenants ever since Hannibal. It is for twenty thousand citizens who are fathers of three children or more. The other consul has sent word that he is watching the sky, so that no vote is lawful. The tables have been set up all the same, and the queue goes twice round the Basilica.\n\nYour neighbour has two. He has two, and a wife who is expected to have a third by the end of next week. He has washed the children and he has washed himself, and he wants to know ${kids(s) ? 'whether you would lend him one of yours for the morning' : 'whether you happen to know of a third, for the morning'}.`,
  choices: [
    { label: 'Put down your own name.', only: (s) => (kids(s) >= 3 ? null : 'You are not the father of three living children.'), say: 'You are called in the autumn. It is ten iugera, near Capua, black as a boot. It cannot be sold for twenty years, so you let it to the man who has been farming it since he was a boy. He pays you in the same place at the same table, and has only had to learn another name', gain: { money: 400, by: [['populares', 3]], stress: -2 }, record: 'drew ten iugera of the Campanian land under Caesar\'s law.' },
    { label: 'Find him a third for the morning.', risk: { p: 0.3, what: 'the clerk asks the child its name', say: 'It gives its own, and its father\'s, very clearly, as it has been taught to. The queue enjoys it a good deal more than you do', gain: { dig: -2, stress: 3 } }, say: 'It is the baker\'s, and it is seven, and it holds his hand and says nothing. The clerk writes "three". The real one is born four days later, and is a girl, and they are farmers now', gain: { clients: 2, pop: 1 } },
    { label: 'Tell him to go up with two, and take his wife.', say: 'She stands sideways to the table. The clerk looks at her for some time. "Three," he says, and writes it, "and be quick about it"', gain: { clients: 1, stress: -3 } },
    { label: 'Tell him that no vote is lawful while a consul watches the sky.', say: 'He thinks about it. "Then who has been taking the rent?" he says. You do not know why that should be an answer, and you think about it for some days', gain: { by: [['optimates', 3], ['populares', -2]], stress: 1 } },
  ],
});
scene({
  id: 'hg_bib_walls', key: 'bibulus', n: [4, 5], image: '📜', title: 'The Edicts on the Wall', who: here,
  text: 'Quintilis. The consul Bibulus has not been seen since the spring. He is at home, watching the sky for signs, and every day that there is a vote he sends out to say that he is still watching. But he writes. He sends out edicts, and they are put up at a corner by the Forum, and there is no getting past that corner now for the people reading them. His colleague Caesar used to be in love with a king, he writes, and now it is with a kingdom.\n\nThe other side has a verse of its own, and the boys sing it outside his door. "Something was done the other day, in Caesar\'s year and not in Bibulus\'; for what was done in Bibulus\' year I can remember nothing." People date their letters by the consuls Julius and Caesar. Yesterday Pompey got up on the Rostra and complained about the edicts. He was once the best thing to look at in Rome, and he stood there explaining himself, and it hurt people to see it.\n\nThe new one says that the elections are put off till October. A slave with a paste-pot is just going away.',
  choices: [
    { label: 'Copy it out, and send it to a friend in the country.', say: 'You are jostled, and your ink runs, and there is a man at your elbow doing the same for a banker in Athens. By Sextilis yours has been read aloud at three dinners', gain: { up: 'learning', by: [['optimates', 2]] } },
    { label: 'Say to the crowd that a consul should come out of his house.', check: { stat: 'oratory', dc: 11, say: 'They tell you that he did come out once, and what happened. It is a fair answer, and they are all rather pleased with it', gain: { stress: 2, pop: -1 } }, say: 'There is a silence, and an old man says that in his day they did. It gets back to Bibulus. He puts it in the next one, without your name: "a certain person, who has not been hit"', gain: { dig: 3, inf: 1 } },
    { label: 'Pull it down.', risk: { p: 0.35, what: 'the crowd has not finished reading it', say: 'They had got as far as the kingdom. You go home without your cloak, and there is another copy up before you are at the end of the street', gain: { health: -5, dig: -2, like: [['caesar', 3, 'you pulled down his edicts']] } }, say: 'It comes away in one piece, the paste being wet. Caesar\'s people hear who did it. Caesar himself is said to have asked what it said', gain: { by: [['populares', 4], ['optimates', -3]], like: [['caesar', 6, 'you pulled down his edicts']] }, mark: ['bib', 2] },
  ],
});
scene({
  id: 'hg_bib_last', key: 'bibulus', n: [5, 5], image: '🚪', title: 'The Other Consul Comes Out', who: here,
  text: (s) => `The last day of December. A door opens on a street where people have stopped expecting it, and Bibulus comes out, thinner, in a clean toga, with his lictors. He has been eight months indoors. He is going down to lay down his office, and every consul who does that makes a speech, and he has had a long time to write it.\n\nHe goes up on the Rostra. ${isFree(s, 'clodius') ? 'Clodius is sitting there. He has been tribune of the people for three weeks. The consul may take the oath, he says, that he has kept the laws; but he may not say anything.' : 'One of the new tribunes is sitting there. The consul may take the oath, he says, that he has kept the laws; but he may not say anything.'} Bibulus has the roll in his hand. He looks at how thick it is.`,
  choices: [
    { label: 'Call out to let him speak.', check: { stat: 'oratory', dc: 12, say: 'Two or three take it up, and a great many whistle. He swears his oath, and comes down', gain: { stress: 3, like: [['bibulus', 5, 'you called for my speech']] } }, say: 'You get him about as much time as it takes to boil an egg, before they shout him down. He uses it to thank the man at his door, who has had a hard year. You had expected more about Caesar', gain: { dig: 3, by: [['optimates', 3]], like: [['bibulus', 8, 'you called for my speech']] }, mark: ['bib', 1] },
    { label: 'Walk home with him.', say: 'There are not many of you. At the door he stops with his hand on the post. He says that he had a bay tree in a pot, on the roof, and that it has done very well. Then he goes in, and leaves the door open behind him', gain: { stress: 1, dig: 1, by: [['optimates', 2]], like: [['bibulus', 8, 'you walked home with me on the last day']] }, mark: ['bib', 1] },
    { label: 'Ask him what he saw in the sky.', say: 'He gives it some thought. "Weather," he says', gain: { stress: -4 } },
  ],
});
const forHim = (s: GameState): string | null => (marked(s, 'bib') === 1 ? null : 'He has nothing to thank you for.');
const againstHim = (s: GameState): string | null => (marked(s, 'bib') === 2 ? null : 'He has nothing against you.');
scene({
  id: 'hg_bib_syria', key: 'bibulus_syria', n: [1, 1], image: '✉', title: 'Bibulus Remembers', who: (s) => inCity(s) && isFree(s, 'bibulus') && marked(s, 'bib') > 0,
  text: (s) => `June. They are sending Bibulus out to govern Syria. He never wanted a province, and it is a bad year for that one: Crassus' army is still lying in the sand at Carrhae, and the Parthians are expected, and he will have two legions that are not much more than a list of names. He comes across the Forum in a travelling cloak, on foot, and people make way for him now.\n\n${marked(s, 'bib') === 1 ? 'He stops in front of you. It is eight years. "You would not remember," he says, "but I have always wanted to know what became of that cloak." He has never spoken of the basket to anyone, his friends say. He has a tablet with him, and a man to write on it. He asks if there is anything that you want in the East.' : 'He sees you. It is eight years, and he has an excellent memory: he had eight months with nothing else to do. He stops, and looks at your hands first, as though there might be something in them. "In the consulship of Julius and Caesar," he says to the friend beside him, "that man was very much in the public eye."'}`,
  choices: [
    { label: 'Ask him for a word to the bankers of Antioch.', only: forHim, say: 'It is a short letter and a stiff one. In the autumn a man you have never met pays you a bill that you had written off, with the interest, and hopes that the governor will be told', gain: { money: 1_200, inf: 2, like: [['bibulus', 3, 'you asked me for something at last']] } },
    { label: 'Tell him that you never missed it.', only: forHim, say: 'He nods. From Syria that winter comes a cloak of Laodicea wool, much too good for you, with a note pinned to the collar. "I was the consul," it says', gain: { dig: 3, stress: -4, like: [['bibulus', 6, 'you never asked for the cloak back']] } },
    { label: 'Say that you voted as you thought right.', only: againstHim, say: '"I dare say," says Bibulus. "I was not asking what you did with your tablet." He goes on toward the gate. The people who were near you are now a little farther off', gain: { dig: -2, stress: 3, by: [['optimates', -3]] } },
    { label: 'Say that you are sorry for it.', only: againstHim, say: 'It is not at all what he was ready for. He stands there with his mouth a little open. Then he says that the leeks, he understands, did well that year, and walks on, and you see his shoulders shaking', gain: { dig: -1, stress: -5, like: [['bibulus', 15, 'you said that you were sorry']] } },
  ],
});
chain('bibulus_syria', 'A Long Memory', 'hg_bib_syria');

const law = (s: GameState): boolean => s.laws.some((l) => l.id === 'lex_agraria' && l.enactedYear === -59);
day({ id: 'bib_law', at: [-59, 2], ready: (s) => year(s) && !lawEnacted(s, 'lex_agraria'), after: lived('bibulus'),
  scenes: (s) => (senatorHere(s) ? ['hg_bib_cato', 'hg_bib_basket', 'hg_bib_oath'] : inCity(s) ? ['hg_bib_basket'] : []) });
day({ id: 'bib_land', at: [-59, 4], ready: (s) => year(s) && law(s), scenes: (s) => (commonerHere(s) ? ['hg_bib_land'] : []) });
day({ id: 'bib_walls', at: [-59, 6], ready: (s) => year(s) && law(s), scenes: (s) => (inCity(s) ? ['hg_bib_walls'] : []), after: (s, seen) => { if (seen) s.flags.hgx_bibulus = 1; } });
day({ id: 'bib_last', at: [-59, 11], ready: (s) => year(s) && law(s), scenes: (s) => (inCity(s) ? ['hg_bib_last'] : []) });
day({ id: 'bib_syria', at: [-51, 5], ready: (s) => republicStands(s) && isFree(s, 'bibulus'), scenes: (s) => (inCity(s) && marked(s, 'bib') ? ['hg_bib_syria'] : []) });
