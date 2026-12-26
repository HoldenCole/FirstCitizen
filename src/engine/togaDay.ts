// The first page of a life that begins at sixteen (R581): the morning on which you put on your father's toga. The state of
// the world is what the men in the hall are talking about; what was left to you is read off a tablet; and the house's enemy,
// if there is one, has sent something to mark the day. (The long account of each age stands where the age is chosen.)
import type { GameState } from './types';
import * as fx from './effects';
import { inWords } from './house';
import { motherNow, steady } from './intima';
import { BRONZE_FROM, fortAge } from './castellumState';
import { gentes, player, yearLabel } from './util';

/** What they are talking about, that January: one matter, as a man in a hall would put it. */
export const TALK: Record<string, string> = {
  hannibal: 'about a young man called Hannibal, who means to come to Italy on foot, with elephants. They have all had a good laugh about it',
  gracchi: 'about land. Carthage has been ash for six years; and many of the men who went and burned it came home to find that a rich neighbour had their farm',
  social: 'about the Italians, who have fought in every Roman war for longer than anyone can remember, and would now like a vote',
  catiline: 'about debt, which most of them are in, and about a patrician called Catiline, who might do away with it',
  tiberius: 'about the emperor\'s nephew, whom everybody loves. When a man comes in whom they do not know, they talk about the price of oil',
  nero: 'about nothing much. It is the way that they are talking about nothing. The emperor is on his way home from Greece, with eighteen hundred crowns, for singing',
  trajan: 'about the new emperor. His name is Trajan, he is a soldier, and he has not yet come to Rome to be looked at. They have made up their minds to like him',
  decius: 'about the emperor\'s order. Everybody is to sacrifice to the gods, and be given a paper that says so. They all think it very sensible, except for two at the back, who are looking at the floor',
  diocletian: 'about the Christians, who have been put out of the army. There is more to come, they say, before the spring. One of them has remembered something that he has to do at home',
  constantine: 'about Constantine, who is said to be coming over the Alps with an army, and about Maxentius, who holds Rome. They speak of both of them with the greatest respect',
};
/** What the house's enemy has sent to mark the day (R585: it was a child's rattle in every century). `it` is what the thing
 *  is, `man` what the man who brought it is known by, `kept` what becomes of it if it is taken. */
const PRESENT: Record<string, { it: string; man: string; kept: string }> = {
  hannibal: { it: 'It is a wooden sword, with a ribbon on it.', man: 'the wooden sword', kept: 'You take the sword, and thank him for it, and feel the edge. Wood is wood, says the steward, and it goes in under the porridge' },
  gracchi: { it: 'It is a child\'s rattle, in good silver.', man: 'the rattle', kept: 'You take the rattle, and thank him for it, and send for the scales. It goes into the strongbox, by weight, with the rest' },
  social: { it: 'It is a toga, with a purple hem, for a boy of seven.', man: 'the small toga', kept: 'You take the toga, and thank him for it, and feel the wool. The purple is real. It is unpicked by the evening, and sold by the ounce' },
  catiline: { it: 'It is a bill, for a dinner that he ate in the year of Sulla, with interest.', man: 'the bill', kept: 'You read the bill through from the top, and thank him for it. There is a mistake in the third line, in their favour, and you send it back to be put right, with a bill for your trouble' },
  tiberius: { it: 'It is a silver mirror. It is for when the beard comes, they say.', man: 'the mirror', kept: 'You take the mirror, and look at your chin in it, and thank him. Then you turn it over, and look for the mark. It goes into the strongbox with its face to the wall' },
  nero: { it: 'It is a hoop, with little bells on it.', man: 'the hoop', kept: 'You take the hoop, and thank him for it, and have the bells taken off. There are nine, and they are silver. The cook has the rest of it for a barrel' },
  trajan: { it: 'It is a jar of pap, still warm, and a spoon.', man: 'the pap', kept: 'You send for a bowl, and eat it, all of it, in front of him, and thank him. You keep the spoon. It is silver, and they had not thought of that' },
  decius: { it: 'It is a night-light, in the shape of a mouse.', man: 'the mouse', kept: 'You take the mouse, and thank him for it. It is bronze, and good work, and lamps are dear this year. It is on your table that same night, by the accounts' },
  diocletian: { it: 'It is a pair of red shoes, as long as a finger.', man: 'the red shoes', kept: 'You take the shoes, and thank him for them, and look at the soles. There is a cobbler among your clients with a new daughter. He gives you the price of the leather' },
  constantine: { it: 'It is a horse\'s head, on a stick, with a bridle.', man: 'the stick', kept: 'You take the horse, and thank him for it. The bridle has real silver on the bit. The stick is stood in the corner, by the door, where the big dogs are' },
};
const present = (s: GameState) => PRESENT[s.sflags.scenario ?? ''] ?? PRESENT.gracchi;
/** The first words of the day: how one gets into the thing. Each age has its own. */
/** `who` is the woman who dresses him; `busy` is what she is doing, and what she still has in her hands when she speaks. */
const DRESSING: Record<string, { first: (who: string) => string; busy: string }> = {
  hannibal: { first: (who) => `The toga is your father's, and it is as heavy as a wet sheep. ${who} wove it. It takes two to put it on you, and she is one of them, and she will not be hurried.`, busy: 'pulling the last fold straight' },
  gracchi: { first: (who) => `The toga is your father's. It has been taken up by the width of a hand, and ${who} is still at the hem, on her knees, with the needle.`, busy: 'biting off the thread' },
  social: { first: (who) => `Your boy's toga is on a nail by the hearth, with the purple edge that you will not wear again until they give you a chair to go with it. The white one is your father's. ${who} has chalked it twice, and there is chalk on everything.`, busy: 'wiping the chalk off her hands' },
  catiline: { first: (who) => `There is a wine stain on your father's toga, and it has been folded so that nobody will see it. Only ${who} knows where it is. You are not to lift your left arm.`, busy: 'looking at your left arm' },
  tiberius: { first: (who) => `Nobody wears a toga any more if he can help it, except to be looked at. This one is your father's. There are eighteen feet of it, and ${who} has gone round you with it twice, and has some over.`, busy: 'from somewhere behind you' },
  nero: { first: (who) => `Your father's toga came back from the fuller this morning, and it smells of the fuller. ${who} has hung a bag of lavender inside it, where it will not show. You can feel it when you breathe.`, busy: 'sniffing at your shoulder' },
  trajan: { first: (who) => `The slave who folds the togas began last night, with boards and tongs, as he always did for your father. He has made all the folds the wrong way round for you, since your father was left-handed, and ${who} is putting it right with her thumbs.`, busy: 'with her thumbs in the folds' },
  decius: { first: (who) => `Your father wore this toga four times in a year, and moths have been at it for the rest. ${who} has found the last of the holes, and is standing so that the hall cannot see her put her finger through it.`, busy: 'with her finger in the hole' },
  diocletian: { first: (who) => `Men go about in cloaks now, and trousers, like the soldiers. You are to have a toga, for one morning, because your father did. Nobody in the house was sure which way it goes, and ${who} has had to remember it, end by end.`, busy: 'standing back to see if that is right' },
  constantine: { first: (who) => `The toga is your father's, folded flat across the chest like a board, as it is done now. He was bigger in the chest. ${who} has put a napkin in, and says that nobody will know if you keep your chin up.`, busy: 'patting the napkin flat' },
};
const foe = (s: GameState): string | undefined => { const f = s.sflags.inheritedFoe && s.families[s.sflags.inheritedFoe]; return f ? gentes(f.nomen) : undefined; };
/** One room up the stairs: no hall, no clients, and no man who sends silver. */
const poor = (s: GameState): boolean => s.player.clients < 1;
/** ...and no slave who folds anything. */
const stairs = (who: string): string => `The toga was your father's, and he had it from a dead man's sale. ${who} has had it hanging out of the window since yesterday, so that the whole stair could see it.`;

export function togaText(s: GameState): string {
  const pc = player(s), m = motherNow(s), n = s.player.clients, name = s.families[s.playerFamilyId].prestige, them = foe(s), money = s.player.money.toLocaleString('en-US');
  const way = DRESSING[s.sflags.scenario ?? ''] ?? DRESSING.gracchi, first = (poor(s) ? stairs : way.first)(m ? 'your mother' : 'the old nurse').replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
  const open = `${first} You are ${pc.praenomen} ${pc.nomen}, you are sixteen, and since he died you are the head of the house.`;
  const talk = TALK[s.sflags.scenario ?? ''] ?? 'about the price of corn';
  if (poor(s)) return `${open}\n\nThe house is one room, up four flights. He left ${money} denarii, in a jar, and a name that is known as far as the fountain. The neighbours have come up to see you in it. They are talking ${talk}.\n\n${them ? `Nobody has come from the ${them}, who hated him for twenty years. You had not expected it; but you had listened for it.\n\n` : ''}Then they stop, and look at you. "Well, say something," says the baker. "What's it to be?"`;
  const left = `He left you ${money} denarii, ${inWords(n)} clients, and a name that is ${name > 40 ? 'honoured' : name > 10 ? 'known' : 'not known to anybody'} in Rome. The ${inWords(n)} are in the hall, to see what you look like. They are talking ${talk}.`;
  const last = them
    ? `The ${them} hated your father for twenty years. This morning they have sent a present. ${present(s).it} The man who brought it has been told to wait, and to bring back whatever you say.\n\nIt is quite quiet in the hall.`
    : 'Nobody has sat in your father\'s chair since. Nobody mentions it, and all of them are looking at it.\n\n"They will want you to say something," says ' + (m ? 'your mother' : 'the old woman') + `, ${way.busy}.`;
  return `${open}\n\n${left}\n\n${last}`;
}

/** What comes of the first thing you ever say as the head of a house. */
export function togaSaid(s: GameState, i: 0 | 1 | 2): string {
  const them = foe(s), k = steady(s.seed, s.playerId, 'toga') < 0.5;
  if (poor(s)) return ['The baker says that he has never seen it, himself, but that he is glad somebody will be looking after it', 'They bang on the table, which is the only one, and something falls off it. Down in the street somebody shouts up to ask who has won', '"That\'s right," says the old woman from the second floor, and tells you who owed your father money, and how much, and what time he gets home'][i];
  if (them) return [`The man with ${present(s).man} listens to the end. He bows on his way out, rather lower than he had meant to`, `Somebody at the back claps, and then they all do. The man with ${present(s).man} is already at the door. He will have to say that he could not hear himself think`, present(s).kept][i];
  return [k ? 'The old men nod. One of them is crying, but he cries at most things' : 'They look at one another, and then at the chair, and somebody pulls it out for you', 'It is a good deal noisier than your father\'s mornings ever were. The doorkeeper puts his head in to see', 'You go and sit down in the chair. It is too big. The steward, who had been waiting to see, remembers a bag that he had left off the tablet'][i];
}
export const said = (s: GameState, i: 0 | 1 | 2, ...rest: string[]): string => fx.join(togaSaid(s, i), ...rest);

/** The other beginning: the first night in a tent (the levy, the allied cohort, the auxiliaries, the emperors' legions). */
export function levyText(s: GameState, where: string): string {
  const sol = s.player.soldier!, pc = player(s), fort = fortAge(s), name = `${pc.praenomen} ${pc.nomen}`;
  const came = sol.unit === 'ala'
    ? 'Your town was told how many men to send to Rome\'s war, and you were one of the number. You will stand in the same line as the Romans, with the same shield. They have a vote, when they get home, and more of the plunder. A Roman told you this, on the first day, so that there should be no misunderstanding.'
    : sol.unit === 'auxilia'
    ? `It is not the name that your mother calls you by. The clerk could not spell that one, and gave you this. ${s.year >= 212 ? 'It is for twenty-five years. Men used to do it to be made Romans. Your grandfather was made one by a letter, with the whole of the province, on a day when he was mending a roof, and he went on mending it. You are here for the pay, and because your brother has the farm.' : s.year >= BRONZE_FROM ? 'It is for twenty-five years, and at the end of it there is a piece of bronze which says that you are a Roman, and that your children are. You have asked to see one. Nobody here has got that far.' : fort ? 'It is for twenty-five years. Some men are made Romans at the end of it, if Caesar has heard of them. You have asked who. Nobody here can think of one.' : 'It is for as long as the war lasts. Some men are made Romans at the end of it, if a general has seen them do something foolish and live. You have asked who. Nobody here can think of one.'}`
    : s.era === 'principate'
    ? 'Nobody made you come. There were five of you at home, and the farm feeds four. The legion pays in silver, less the boots, the shield, the sword and the hay for the beds, and you are in its debt already.'
    : 'The recruiting officers stood up in the market with a list. Your father\'s name was on it, and he is dead, and they looked at you, and said that you were big for sixteen. The sword is on loan.';
  const [a, ...rest] = sol.comrades;
  return `${yearLabel(s.year)}. "${name}," says the clerk, and you are a soldier. ${came}\n\nThey have put you in ${where}, ${fort ? `in a fort${sol.unit === 'auxilia' ? ' with a cohort of five hundred' : ''}, in a barrack room with seven others and one lamp` : 'in a tent with seven others and a mule'}. ${rest.length ? `There is ${a}. There is ${rest.join(', and ')}. The rest have not said anything yet.` : `There is ${a}. The rest have not said anything yet.`}\n\nThe centurion holds up the lamp and looks at the eight of you for some time. "Two of you will be dead by the winter," he says. "See that it isn\'t the one who can cook." He takes the lamp away with him.\n\n"What did you come for?" says somebody, in the dark.`;
}
