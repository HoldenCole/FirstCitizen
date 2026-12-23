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
  hannibal: 'about a young man called Hannibal, who has taken a town in Spain that was Rome\'s friend. Somebody says that he means to come to Italy, on foot, with elephants, and they have all had a good laugh about it',
  gracchi: 'about land. Carthage has been ash for six years, and the money is still coming in from it; and a good many of the men who went and burned it came home to find that a rich neighbour had their farm',
  social: 'about the Italians, who have fought in every Roman war for longer than anyone can remember, and would now like a vote. The tribune Drusus says that they shall have it. Nobody here would care to be Drusus',
  catiline: 'about debt, which most of them are in; and about a patrician called Catiline, who might do away with it; and about the new consul, Cicero, who comes from Arpinum, and has mentioned it',
  tiberius: 'about Germanicus, the emperor\'s nephew, whom everybody loves. They are not talking about the emperor. When a man comes in whom they do not know, they talk about the price of oil',
  nero: 'about nothing much. It is the way that they are talking about nothing. There is a governor in Gaul who is writing letters to other governors, and the emperor is in Greece, singing, or on his way home from it',
  trajan: 'about the new emperor. His name is Trajan, he was born in Spain, he is a soldier, and he has not yet come to Rome to be looked at. They have made up their minds to like him',
  decius: 'about the emperor\'s order. Everybody is to sacrifice to the gods, before witnesses, and to be given a paper that says so. They all think it very sensible, except for two at the back, who are looking at the floor',
  diocletian: 'about the Christians, who have been put out of the army. There is more to come, they say, before the spring. One of them has remembered something that he has to do at home',
  constantine: 'about Constantine, who is said to be coming over the Alps with an army, and about Maxentius, who holds Rome and says that there is nothing to worry about. They speak of both of them with the greatest respect',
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
/** The first words of the day: how one gets into the thing. */
const DRESSED: Record<string, string> = { hannibal: 'b', nero: 'b', decius: 'b', diocletian: 'b', social: 'c', trajan: 'c', constantine: 'c' };
const foe = (s: GameState): string | undefined => { const f = s.sflags.inheritedFoe && s.families[s.sflags.inheritedFoe]; return f ? gentes(f.nomen) : undefined; };
/** One room up the stairs: no hall, no clients, and no man who sends silver. */
const poor = (s: GameState): boolean => s.player.clients < 1;

export function togaText(s: GameState): string {
  const pc = player(s), m = motherNow(s), n = s.player.clients, name = s.families[s.playerFamilyId].prestige, them = foe(s), money = s.player.money.toLocaleString('en-US');
  const pins = m ? 'and your mother has the last pin in her mouth' : 'and the old nurse has the last pin in her mouth';
  const way = DRESSED[s.sflags.scenario ?? ''], first = way === 'b' ? `It takes two people to put on a toga. This one is your father's, ${pins}.`
    : way === 'c' ? `What a boy wears is on a nail by the hearth. The toga is your father's, ${pins}.`
    : `The toga is your father's. It has been taken up by the width of a hand, ${pins}.`;
  const open = `${yearLabel(s.year)}. ${first} You are ${pc.praenomen} ${pc.nomen}, you are sixteen, and since he died you are the head of the house.`;
  const talk = TALK[s.sflags.scenario ?? ''] ?? 'about the price of corn';
  if (poor(s)) return `${open}\n\nThe house is one room, up four flights. He left ${money} denarii, in a jar, and a name that is known as far as the fountain. The neighbours have come up to see you in it. They are talking ${talk}.\n\n${them ? `Nobody has come from the ${them}, who hated him for twenty years. You had not expected it; but you had listened for it.\n\n` : ''}Then they stop, and look at you. "Well, say something," says the baker. "What's it to be?"`;
  const left = `What he left you is written on one tablet: ${money} denarii, ${inWords(n)} clients, and a name that is ${name > 40 ? 'honoured' : name > 10 ? 'known' : 'not known to anybody'} in Rome. The ${inWords(n)} are in the hall at this moment, to see what you look like. They are talking ${talk}.`;
  const last = them
    ? `The ${them} hated your father for twenty years, and none of them came to the funeral. This morning they have sent a present. ${present(s).it} The man who brought it has been told to wait, and to bring back whatever you say.\n\nIt is quite quiet in the hall.`
    : 'Your father\'s chair is at the end of the hall. Nobody has sat in it since. Nobody mentions it, and all of them are looking at it.\n\n"They will want you to say something," says ' + (m ? 'your mother' : 'the old woman') + ', round the pin.';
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
    ? `It is not the name that your mother calls you by. The clerk could not spell that one, and gave you this. ${s.year >= BRONZE_FROM ? 'It is for twenty-five years, and at the end of it there is a piece of bronze which says that you are a Roman, and that your children are. You have asked to see one. Nobody here has got that far.' : fort ? 'It is for twenty-five years. Some men are made Romans at the end of it, if Caesar has heard of them. You have asked who. Nobody here can think of one.' : 'It is for as long as the war lasts. Some men are made Romans at the end of it, if a general has seen them do something foolish and live. You have asked who. Nobody here can think of one.'}`
    : s.era === 'principate'
    ? 'Nobody made you come. There were five of you at home, and the farm feeds four. The legion pays in silver, less the boots, the shield, the sword and the hay for the beds, and you are in its debt already.'
    : 'The recruiting officers stood up in the market with a list. Your father\'s name was on it, and he is dead, and they looked at you, and said that you were big for sixteen. The sword is on loan.';
  const [a, ...rest] = sol.comrades;
  return `${yearLabel(s.year)}. "${name}," says the clerk, and you are a soldier. ${came}\n\nThey have put you in ${where}, ${fort ? `in a fort${sol.unit === 'auxilia' ? ' with a cohort of five hundred' : ''}, in a barrack room with seven others and one lamp` : 'in a tent with seven others and a mule'}. ${rest.length ? `There is ${a}. There is ${rest.join(', and ')}. The rest have not said anything yet.` : `There is ${a}. The rest have not said anything yet.`}\n\nThe centurion holds up the lamp and looks at the eight of you for some time. "Two of you will be dead by the winter," he says. "See that it isn\'t the one who can cook." He takes the lamp away with him.\n\n"What did you come for?" says somebody, in the dark.`;
}
