// The voices of the best-known men (R537e). Each scene is a short exchange: he says something that belongs to him, you
// answer, he answers back and puts a question of his own, you answer that, and he has the last word. A saying that the
// ancient writers record is used only where they put it (the note over the scene names the place); everything else is
// written in his manner, from what they say of his habits, and is nobody's quotation. Years bound each scene, and `when`
// asks what must be true of him in this game (he has been consul, he wears the purple).
import type { GameState, Person } from '../engine/types';
import { VOICES_MORE, VOICES_NAMED } from './voicesMore';

/** What an answer does besides moving his opinion (engine/sermo.ts GRANTS). */
export type Grant = 'vow:word' | 'vow:coin' | 'vow:youth' | 'vow:quiet' | 'owe' | 'know' | 'dig' | 'calm' | 'blunt' | 'refused' | 'mocked';
/** Your words, his answer, the change in his opinion, and what else follows. */
export type Reply = [you: string, he: string, op: number, grant?: Grant];
export interface VoiceScene {
  /** key in data/contemporaries.ts (several keys may be one man) */
  who: string[];
  from: number;
  to: number;
  when?: (s: GameState, p: Person) => boolean;
  /** what he says first */
  open: string;
  one: Reply[];
  /** what he asks when he has answered you */
  ask: string;
  two: Reply[];
}

const held = (o: string) => (_s: GameState, p: Person) => p.offices.some((x) => x.office === o);
const purple = (s: GameState, p: Person) => p.id === s.princepsId;
const private_ = (s: GameState, p: Person) => p.id !== s.princepsId;

export const VOICES: VoiceScene[] = [
  // ————— the war with Hannibal and after —————
  // Plutarch, Fabius 5: to fear men's jeers was the greater cowardice
  { who: ['fabius'], from: -217, to: -212,
    open: 'Quintus Fabius does not hurry to speak either. He has a wart above his lip and a way of waiting until you have looked at it and finished. "They tell me the boys in the Forum have a new word for my friends," he says. "They call us the slow ones. I am told it is meant to hurt."',
    one: [
      ['"Does it?"', '"It would be a poor sort of courage that stood up to Hannibal and ran away from a joke."', 3],
      ['"The people want a battle."', '"The people have had battles. Ask them to count the men who came home from them, and then ask again."', 1],
      ['"Hannibal burns the farms while you wait."', '"He does. And every farm he burns is one he cannot eat from next year. I did not say it was pleasant."', -2, 'blunt'],
    ],
    ask: 'He moves a lamp a finger\'s breadth, looks at it, and moves it back. "You are young enough to be bored by me. Tell me what you would do with an enemy who wins every time you do what he expects."',
    two: [
      ['"The thing he does not expect. Nothing, and for as long as it takes."', '"Say that in the Forum one day, when it is unpopular. I shall come and listen."', 4, 'dig'],
      ['"Find the ground where he cannot use his horse."', '"Better. There is a hill in every country. The trouble is always the man beside you who will not stay on it."', 3],
      ['"Fight him, and win."', '"Yes," says Fabius. "That has been suggested."', -2],
    ] },
  // Cicero, On Old Age 11: Tarentum, "if you had not lost it, I should not have retaken it"
  { who: ['fabius'], from: -205, to: -203, when: held('consul'),
    open: 'The old man is among his augur\'s books, with a rug on his knees. "Livius came to see me," he says. "He held the citadel at Tarentum while the Carthaginians held the town. He told me I should remember that I took the place back by his help. I said certainly: if he had not lost it, I should never have retaken it."',
    one: [
      ['You laugh.', 'He is pleased, and hides it by looking for something among the scrolls.', 3],
      ['"That was hard on Livius."', '"It was. He held that rock for years on what he could get by sea, and I ought to have said so in the same breath. You may tell him I said it now."', 2],
      ['"They say you left the Tarentines their gods."', '"Large gods, and all of them angry, to judge by the faces. I thought it best not to bring that home."', 2],
    ],
    ask: '"I shall not see the end of it," he says. "Young Scipio wants to carry the war to Africa, and they will let him, because he is handsome and I am old. What do they say of it where you go?"',
    two: [
      ['"That you are jealous of him."', 'He is quiet for some time. "At my age a man should know if that is so," he says. "I have looked. I do not like all of what I find."', 3, 'blunt'],
      ['"That Italy should be clear of Hannibal first."', '"So there are still two of us. Come again."', 4],
      ['"That Scipio will win."', '"I hope so. I hope it very much. I only wish he were not so sure that I do not."', 0],
    ] },
  // Cicero, On Divination 2.77: he travelled in a closed litter so as not to be stopped by a sign
  { who: ['marcellus'], from: -218, to: -208,
    open: 'Marcus Marcellus talks standing, one foot on a stool, a man of fifty with the forearms of a wrestler. He is an augur too, and shows you the litter in his court, with thick curtains all round. "When I have made up my mind to fight I travel in that," he says. "If a bird flies the wrong way, I have not seen it."',
    one: [
      ['"And if the bird is right?"', '"Then he and I will both know it by evening." He grins like a boy.', 3],
      ['"The other augurs cannot like it."', '"They have told me so. They told me from the back of the army."', 1],
      ['"That is to cheat the gods, Marcus Claudius."', '"I keep every rite they ever asked of me. I only do not go looking for more." He is not grinning now.', -3, 'blunt'],
    ],
    ask: '"Old Fabius is a shield," he says. "Very well. Rome needs one. But nobody ever killed a man with a shield. Which would you carry?"',
    two: [
      ['"The sword, behind the shield."', '"Hah! In that order. Good. You have been thinking about it, and not only shouting."', 4],
      ['"The sword."', '"Then learn to use it on foot, at night, and tired. Any boy can use it at noon."', 3],
      ['"The shield. We have buried enough swordsmen."', '"I buried them," says Marcellus. "You heard about it." He takes his foot off the stool.', -2],
    ] },
  // Livy 26.19: he sat alone in the temple on the Capitol before daybreak; Livy 25.2: elected aedile under age
  { who: ['africanus'], from: -212, to: -205,
    open: 'Publius Scipio has his hair long, and wears his toga as if someone had arranged it, which someone has. He has come down from the Capitol: he goes there before it is light and sits alone in the temple, and the whole city knows it. "They ask me what the god says," he tells you. "What do you tell people when they ask you what I am doing?"',
    one: [
      ['"That I do not know."', '"Good. Neither do I tell them. It is astonishing how much it answers."', 3, 'dig'],
      ['"That it does no harm for soldiers to believe it."', 'He looks at you a moment longer than is comfortable. "You should not say that aloud," he says pleasantly. "But I am glad somebody noticed."', 2, 'vow:quiet'],
      ['"What does the god say?"', '"To get up early," says Scipio.', 1],
    ],
    ask: '"When I stood for aedile they told me I was too young," he says. "I said that if every Roman wanted me, I had years enough. You will meet the same old men. What will you tell them?"',
    two: [
      ['"The same, if the people will say it with me."', '"They will, if you let them think of it first. That is all the art there is."', 4],
      ['"That I can wait."', '"Then you will be a careful consul at fifty, and I shall ask you to look after my grain." He says it kindly.', 0],
      ['"That their fathers said it of them."', 'He laughs aloud, and a slave looks round the curtain to see who has done it.', 3],
    ] },
  // Cicero, On Duties 3.1 (from Cato): never less idle than when idle, never less alone than when alone
  { who: ['africanus'], from: -187, to: -184, when: held('consul'),
    open: 'The man who beat Hannibal is thinner than his statues. He sends the secretary out. "I used to say that I was never less idle than when I had nothing to do, nor less alone than when I was by myself," he says. "Cato goes about repeating it. I believe he thinks it is a confession."',
    one: [
      ['"Cato counts lamps, too."', '"And he is never wrong about the number. Do not laugh at him. He will be here when we are gone."', 2],
      ['"What do you do, when you do nothing?"', '"I walk up and down and fight it again. In some of them I lose."', 4],
      ['"They ask what became of the money of King Antiochus."', '"Do they? Then they may go up to the temple with me and thank the gods that there was any." His voice has not risen at all.', -3, 'blunt'],
    ],
    ask: '"Tell me something that is not about me," he says. "People stand in that doorway and I see them getting it ready."',
    two: [
      ['You tell him about a mule you once owned.', 'He hears it to the end, asks what became of the mule, and is sorry when you say it is time to go.', 4, 'calm'],
      ['"There is nothing in Rome that is not about you."', '"Yes," says Scipio. "That is what they hold against me."', 0],
      ['You ask him what he thinks of your chances in public life.', '"There," he says. "Now it is about you. I suppose that is a change." But he thinks about it, and answers.', 1, 'know'],
    ] },
  // Plutarch, Cato the Elder 1–4: turnips and rough wine are Dentatus' and his own table; he worked beside his slaves
  { who: ['cato_e'], from: -214, to: -196,
    open: 'Marcus Cato has red hair, grey eyes, and hands that have dug. He offers you water with a little vinegar in it, which is what he had with the army. "You came in a clean toga," he says. "Who cleaned it, and what did it cost?"',
    one: [
      ['You tell him, to the last coin.', '"Too much. But you knew the figure. Most of them do not even know there is one."', 4],
      ['"My mother sees to it."', '"Then your mother should be in the Senate, and you should be at the fuller\'s."', 0],
      ['"Is that what you wanted to see me about?"', '"You wanted to see me. I am seeing you." He goes back to his beans.', -2],
    ],
    ask: '"I had a neighbour in the Sabine country, before my time," he says. "Manius Curius. Three triumphs, and when the Samnites came with gold they found him boiling turnips. I go and look at the hut. What do you go and look at?"',
    two: [
      ['"The house I mean to have on the Palatine."', '"I dare say. I shall come and value it for your creditors."', -2, 'mocked'],
      ['"My father\'s farm, and what is wrong with it."', '"What is wrong with it?" He draws up his stool. It takes an hour, and he is right about the drains.', 5],
      ['"Nothing. I have not thought about it."', '"No. Well. Begin."', 1],
    ] },
  // Plutarch, Cato 19: he would rather men asked why he had no statue than why he had one
  { who: ['cato_e'], from: -195, to: -153, when: held('consul'),
    open: 'Cato is adding up a column, and finishes it before he looks at you. "They have been putting up statues again," he says. "Men I would not trust with a lame ox. Somebody asked me why there was none of me. I said I would sooner be asked why there is no statue of Cato than why there is."',
    one: [
      ['"You will have one in the end."', '"Then let it say that I mended something, and not how I looked."', 2],
      ['"It was well said, and you know it was."', '"I ought to know. I have written it down." He very nearly smiles.', 3],
      ['"Some of those men won their statues in the field."', '"Some did. I can tell you which, and you will not need both hands."', -1],
    ],
    ask: 'He turns the tablet round so that you can read it. It is the account of what his household burned in lamp oil last month. "There is a mistake in it," he says. "I put it there. How long will you be?"',
    two: [
      ['You sit down and look for it.', 'It is in the ninth line. He takes the tablet back and says nothing at all, which his freedman tells you afterwards is rare.', 5, 'dig'],
      ['"I did not come here to be examined."', '"No? Then what did you suppose it was?"', -3],
      ['"Is that how you choose your friends?"', '"It is how I choose my bailiffs. With friends I am more careful."', 2],
    ] },
  // Plutarch, Cato 27; Pliny NH 15.74: Carthage must be destroyed, from his embassy of about 153 BC
  { who: ['cato_e'], from: -152, to: -149,
    open: 'He is past eighty, and his voice is what it was. "I have been to Carthage," says Cato. "I went to settle a quarrel, and I counted. Young men. Timber. Corn. We beat them fifty years ago, and I tell you they have forgotten it better than we have. So I end every speech the same way, whatever it is about."',
    one: [
      ['"Even about drains?"', '"Above all about drains. They are listening then, because they think it will be short."', 3],
      ['"Scipio Nasica says Rome is better for having someone to fear."', '"Nasica says it from a chair. I have seen their dockyard."', 0],
      ['"They have kept the treaty, Marcus Porcius."', '"They have kept it as a man keeps a dog on a rope he is chewing through." He leans forward. "You did not go. I went."', -2, 'blunt'],
    ],
    ask: '"I shall not see it," he says. "But a man likes to know who will vote for it when he is under the ground. Will you?"',
    two: [
      ['"You have my word."', '"I have had a good many words. Yours I shall write down, with the date."', 5, 'vow:word'],
      ['"I will listen to both sides."', '"Then you will be here a long while, and Carthage will be building."', -1],
      ['"No."', 'He considers you with his grey eyes. "That is an answer," he says. "I can do something with an answer."', 1, 'refused'],
    ] },
  // Plutarch, Aemilius 28; Livy 45.32: the same mind that orders a battle line orders a banquet and games
  { who: ['paullus_m'], from: -167, to: -160, when: held('consul'),
    open: 'Lucius Paullus came home from Macedon with a king in chains, and buried two sons within a few days of it, one before the triumph and one after. He receives you courteously. "The Greeks admired my games at Amphipolis more than the battle," he says. "I told them it takes the same mind to draw up a line and to set out a dinner. The one must frighten the enemy, and the other please the guests."',
    one: [
      ['"I am sorry for your sons."', '"I asked the gods that if Rome\'s luck had to be paid for, my house should pay it. They were listening." He pours for you himself.', 4],
      ['"Which was harder?"', '"The dinner. The phalanx had only one idea."', 3],
      ['"The soldiers say you kept the king\'s gold from them."', '"I kept it for the treasury. They had their share, and called it small. You may tell them that it was meant to be."', -2],
    ],
    ask: '"I kept nothing for myself but the king\'s books, for the boys that are left," he says. "Do you read Greek?"',
    two: [
      ['"Well enough to be corrected."', 'He sends for one of the scrolls, and you spend an hour over it. He corrects you twice, gently.', 4, 'calm'],
      ['"No, and I manage without."', '"One does. I managed without a good many things before I knew of them."', 0],
      ['"I would sooner read the king\'s accounts."', '"Then you should have been my quaestor. He complained of them all the way to Brundisium."', 2],
    ] },
  // Appian, Punica 132; Polybius 38.22: the tears at Carthage. Appian, Iberica 85: the camp before Numantia cleared
  { who: ['aemilianus'], from: -145, to: -129,
    open: 'Scipio Aemilianus is shaved every day, which older men still remark on, and there is no more on his table than on a centurion\'s. "I am asked to dinner so that people may hear about Carthage," he says. "They would like it to have been glorious. I watched it burn, and what came into my head was the line about Troy."',
    one: [
      ['"Which line?"', '"That a day will come when it falls, and Priam, and his people. Polybius was with me, and asked me what I meant by it. I meant us."', 4],
      ['"You did what the Senate ordered."', '"To the last wall. I have never said otherwise."', 1],
      ['"It is a strange thing to weep for them."', '"Is it?" says Scipio. "You were not standing there." The subject is closed.', -3],
    ],
    ask: '"You will command men one day, or you will wish you had," he says. "Suppose an army that has been beaten for years: cooks, traders, women, fortune-tellers, and nobody can march ten miles. What do you do first?"',
    two: [
      ['"Turn out the traders and the fortune-tellers."', '"All of them, the first morning, and the soft beds after them. A soldier wants one pot, one spit and one cup. You would do."', 5],
      ['"Win something small."', '"With what? They cannot dig a ditch. No: first they dig, and fill it in, and dig."', 0],
      ['"Pay them."', '"You will be popular," he says, "for about a month."', -2],
    ] },

  // ————— the Gracchi to Sulla —————
  // Plutarch, Tiberius Gracchus 8: the slave-worked land he saw in Etruria on the road to Numantia
  { who: ['tiberius'], from: -136, to: -133,
    open: 'Tiberius Gracchus never raises his voice, and does not move about when he talks. "I went north through Etruria on my way to the army," he says. "I looked for the farms I had been told of. There were chained men in the fields, from the other end of the world, and not one citizen between the road and the hills. I had been told that was where our soldiers came from."',
    one: [
      ['"What did you say to anyone?"', '"Nothing, for a year. I was afraid I should shout."', 3],
      ['"Those estates belong to men you dine with."', '"Yes. I have been watching them eat." He says it without any heat at all.', 1],
      ['"The land was bought and paid for."', '"Some of it was. Most is the People\'s, and rented, and nobody has sent in the rent since my grandfather. Ask them to show you."', -1],
    ],
    ask: '"My mother wants to know if she is always to be called Scipio\'s mother-in-law, and never the mother of the Gracchi," he says, and for once he smiles. "If a law were put to the people for the land: not taken, only the old limit, and payment for the rest. Where would you stand?"',
    two: [
      ['"Beside you."', '"Think about it for a night, and then say it again. There will be people who remember that you did."', 5, 'vow:word'],
      ['"With the Senate, if you go round the Senate."', '"That is fair warning. I would sooner have it from you here than from a crowd there."', 1],
      ['"At home, with the door shut."', '"That is where most of them will be," says Tiberius.', -2],
    ] },
  // Plutarch, Tiberius Gracchus 2: the slave Licinius with a pitch-pipe behind him
  { who: ['gaius_g'], from: -132, to: -121,
    open: 'Gaius Gracchus cannot sit still. He is up, he is at the window, he has let his toga fall from his shoulder again. Behind the chair stands a slave with a small ivory pipe. "That is Licinius," he says. "When I am speaking and I begin to scream, he blows me a soft note, and I come down. My brother never needed one."',
    one: [
      ['"Does he blow it at home?"', 'From behind the chair comes one soft note. Gaius laughs until he has to sit down.', 4],
      ['"Your brother was a gentler man."', '"He was. They killed him with the legs of benches, and threw him in the river at night. I have thought about gentleness."', 2],
      ['"A man who must be piped down should not speak."', '"A man who can be piped down is rarer than you suppose." He is up again, and has his back to you.', -3, 'blunt'],
    ],
    ask: '"I dream about him," says Gaius. "He asks me what I am waiting for, since I shall have the same life and the same death. What would you tell him?"',
    two: [
      ['"That there is no hurry about the second."', '"You are the first person who has said that and not looked at the door." He takes your hand hard.', 4],
      ['"That you have a mother living."', 'He is still for longer than you have seen him. "She wrote me much the same," he says.', 3],
      ['"That dreams are bad counsel."', '"So is fear," says Gaius Gracchus, "and it has more friends in this town."', -1],
    ] },
  // Plutarch, Marius 2, 6: no Greek; the operation on his legs, "I see the cure is not worth the pain"
  { who: ['marius'], from: -119, to: -105,
    open: 'Gaius Marius puts a leg on the bench to show you. The scar runs from knee to ankle, and the other leg is all knots. "The surgeon wanted to tie me down," he says. "I told him to cut. When he came to the other one I said no: I could see that the cure was not worth the pain. Now you know everything the philosophers teach, and I had it from a butcher."',
    one: [
      ['"You did not cry out?"', '"I thought about dinner."', 3],
      ['"The philosophers use longer words."', '"In Greek, too. I never learned it. I did not see that it had made the men who teach it any freer."', 3],
      ['"Why tell me?"', '"Because you are looking at my toga, and wondering who dressed me. Look at that instead."', 0],
    ],
    ask: '"The great houses keep their grandfathers in a cupboard," he says. "Wax. I have only what I have done, and it is all on my front. What have you got?"',
    two: [
      ['"Not enough yet."', '"Then you will work. The ones who have enough at your age are no use after thirty."', 4],
      ['"A name, and I mean to deserve it."', '"The second half of that is worth hearing. I have met the first half before."', 1],
      ['"Better manners."', 'It is very quiet. Then Marius laughs, short and hard. "Go home," he says, "before I like you."', -1, 'mocked'],
    ] },
  // Plutarch, Marius 28: the noise of arms kept him from hearing the law
  { who: ['marius'], from: -101, to: -86, when: held('consul'),
    open: 'He is heavy now, and does not sleep, and the wine is on the table early. "I gave the citizenship to a thousand men from Camerinum," says Marius. "On the field, for holding their ground. A lawyer came to tell me it was against the law. I said that with all the noise of the weapons I could not hear it."',
    one: [
      ['"And can you hear it now?"', '"Now it is quiet," he says. "I hear every word. I liked the other better."', 3],
      ['"They earned it."', '"They did. Say so when the next consul asks for his own thousand, and see who your friends are."', 3],
      ['"That is how laws die, Gaius Marius."', '"Laws," says Marius. "I have saved the lawyers twice."', -3, 'blunt'],
    ],
    ask: '"I go down to the Campus every day and exercise with the boys," he says. "They come to watch the old man. Do they laugh?"',
    two: [
      ['"Some of them."', '"I thought so. The ones who told me no were all wanting something."', 4],
      ['"No. They are afraid of you."', '"That will do," he says. "That will do very well." But he does not look as though it did.', 1],
      ['"You should be at Baiae in the warm water."', '"They all say that. They would like me at Baiae." He fills his own cup and not yours.', -2],
    ] },
  // Plutarch, Sulla 2, 5: actors for friends, the jest at his face, the Parthian envoy and the three chairs on the Euphrates
  { who: ['sulla'], from: -92, to: -83,
    open: 'Lucius Sulla has very pale blue eyes in a face that comes out in red blotches, and he watches to see you notice. There is an actor asleep on the other couch. "At the Euphrates I had three chairs put out," he says. "One for the king of Cappadocia, one for the Parthian, and mine. I sat in the middle one. I am told that the King of Kings cut off his man\'s head for taking the side."',
    one: [
      ['"Did you know that he would?"', '"I knew that somebody would lose something by it. I only made certain it was not I."', 3],
      ['"What did the king of Cappadocia say?"', '"He looked at the chair to see if it was really his. You would do the same, in his place. So should I."', 2],
      ['"Marius would have had two chairs."', 'The eyes go over you slowly. "Marius," says Sulla, "would have stood, and let everyone see his legs."', 1],
    ],
    ask: 'The actor wakes, says something filthy, and goes back to sleep. Sulla is delighted. "They tell me a man of my family should keep better company," he says. "What do you tell them?"',
    two: [
      ['"That you keep them because they ask for nothing but wine."', '"There. Four hundred senators have thought about it, and you walk in and say it."', 4],
      ['"That I would like to know the actor."', '"No, you would not. He owes money. But sit down."', 3],
      ['"That they are right."', '"You are honest," says Sulla. "I shall remember which of you were." It is said in the friendliest way.', -4, 'blunt'],
    ] },
  // Macrobius, Saturnalia 3.15.4; Plutarch, Moralia 811a: the moray eel, and Domitius' three wives
  { who: ['crassus_o'], from: -92, to: -91,
    open: 'Lucius Crassus, who some say is the best speaker Rome has had, goes pale before he begins, and says so to anyone who asks. "Domitius told the whole Senate that I had wept for a fish," he says. "It is true. It was a moray, and it knew my voice. I said that he had buried three wives, and had not wept for one."',
    one: [
      ['You laugh until your eyes run.', '"So did they. We were censors together, and that is all anyone remembers of it."', 3],
      ['"What was the fish called?"', '"Nobody has asked me that. No, I shall not tell you. But I am glad you asked."', 4],
      ['"It is an odd thing for a censor to keep."', '"It gave me less trouble than Domitius."', 1],
    ],
    ask: '"You want to speak well," he says. "They all do. Then tell me what you do the night before."',
    two: [
      ['"I write it all out."', '"Good. As much as you can, and as well as you can. The pen is the best master there is, and the least flattering. Then leave the page at home."', 4],
      ['"I sleep."', '"You are lying, or you are not good yet. I have not slept before a case in thirty years."', 1],
      ['"I pray that the other side is worse."', '"That works," says Crassus, "until the day you meet Antonius."', 2],
    ] },
  // Valerius Maximus 3.7.8; Quintilian 5.12.10: his answer to Varius of Sucro
  { who: ['scaurus'], from: -90, to: -89,
    open: 'Marcus Scaurus is over seventy and has had to be helped to the chair, and from the chair he still governs the room. "Varius says I took money to raise the allies against us," he says. "I got up. I told the people: Quintus Varius of Sucro says that Marcus Scaurus has betrayed Rome, and Marcus Scaurus says that he has not. There are no witnesses. Which will you believe?"',
    one: [
      ['"And they believed you."', '"They would not have, at thirty. I was fifty years preparing that speech. It took less time than putting on my shoes."', 4],
      ['"It was not an answer to the charge."', '"No," says Scaurus, much interested. "You saw that. Nobody else has said so to my face."', 2],
      ['"And had you?"', 'The lids come down over the old eyes. "You will go far," he says, "or not at all."', -3, 'mocked'],
    ],
    ask: '"My father dealt in charcoal," he says. "The house was old and there was nothing in it. I had the name and a few slaves. If you had a name and no money, or money and no name, where would you begin?"',
    two: [
      ['"With the name. Men lend to a name."', '"So they do. See that you never need to find out how soon they stop."', 3],
      ['"With the money. A name can be married."', '"I should have had you for a son-in-law. We should have robbed each other blind."', 2],
      ['"With neither. With a cause."', '"Ah," says Scaurus. "Well. There is always the province of Asia afterwards."', 0],
    ] },
  // Velleius 2.14.3: the architect, and the house that all Rome could see into
  { who: ['drusus'], from: -93, to: -91,
    open: 'Marcus Drusus is building on the Palatine, and shouts over the masons. "The architect promised me a house where nobody could overlook me and no one see in," he says. "I told him that if he had any skill he would build it so that whatever I do can be seen by everybody."',
    one: [
      ['"Everything?"', '"Everything. It is the only way to be let alone."', 3],
      ['"You will never get any sleep."', '"I do not now. Every man in Italy who wants to be a Roman comes to that door, and he is told that I am in."', 3],
      ['"A man who says that has something in the cellar."', '"Go down and look," says Drusus. He means it. You have to go down and look. There are some jars.', -1],
    ],
    ask: '"The Senate will not have the knights, the knights will not have the Senate, and neither will have the Italians," he says. "I mean to give each of them something. They say it cannot be done. You are not one of them yet. Can it?"',
    two: [
      ['"If each thinks he has got the better of the others."', '"That is it. That is all of it. You are wasted where you are."', 4, 'dig'],
      ['"They will all take, and none will thank you."', '"Very likely." He watches the masons for a time. "Somebody has to have been the one who tried."', 2],
      ['"Leave the Italians out of it."', '"They have stood in our line for two hundred years. You leave them out," says Drusus. "I have looked at them."', -3, 'refused'],
    ] },

  // ————— the last age of the Republic —————
  // Plutarch, Pompey 14: more men worship the rising than the setting sun (to Sulla)
  { who: ['pompey', 'pompey_m'], from: -80, to: -76,
    open: 'Gnaeus Pompeius is not thirty, plump and fresh in the face, with a lock of hair that stands up from his forehead as Alexander\'s did, or as he has been told it did. "Sulla did not want me to have the triumph," he says. "I said to him that more men worship the rising sun than the setting one. He did not hear, and asked. They were all afraid to repeat it. I was not."',
    one: [
      ['"And what did he say?"', '"He said: let him triumph. Twice. I do not think it was a compliment. I took the triumph."', 3],
      ['"The setting sun can still burn a man."', '"So my mother told me." He touches the lock of hair. "He called me the Great, you know. I did look to see if he was laughing."', 2],
      ['"It was a foolish thing to risk."', 'The pink goes up to his ears. "It worked," says Pompeius.', -3, 'blunt'],
    ],
    ask: '"I wanted elephants for the chariot," he says. "Four. They would not go through the gate. I had it measured afterwards. Would you have measured first?"',
    two: [
      ['"Yes, and I would not have told anyone."', '"No. No, I see that," says Pompeius, and is thoughtful. "I always tell someone."', 3],
      ['"I would have made the gate wider."', 'He is overjoyed. "That is what I said! They told me it was against religion."', 4],
      ['"I would have taken horses, like other men."', '"Yes. I suppose that you would."', -2],
    ] },
  // Plutarch, Pompey 42: he wished to be received home as the greatest; Cicero, To Atticus 1.13–14, on how he spoke of nothing plainly
  { who: ['pompey', 'pompey_m'], from: -61, to: -60, when: held('consul'),
    open: 'Pompeius receives you in a room with a painted map of Asia on the wall, and lets you look at it first. "I sent the army home at Brundisium," he says. "I came up the road with a few friends, like a man back from his farm. They had all been packing. I thought they would be grateful."',
    one: [
      ['"They were relieved. It is not the same."', '"No," says the conqueror of Asia. "It is not the same at all." He seems to be hearing it for the first time.', 3],
      ['"No one else would have done it."', '"That is what I say to myself. I should like to hear it in the Senate, once."', 4],
      ['"What did you expect them to do?"', '"Something," he says. He turns a ring round on his finger. "I had thought that there would be something."', -1],
    ],
    ask: 'He asks what they are saying of the land for his veterans, and before you can answer he says that he has no opinion on it himself, none whatever, and goes on looking at you.',
    two: [
      ['"You want it badly. You should say so."', '"Everyone would know, then." It takes him a moment. "I suppose that they do know."', 2, 'blunt'],
      ['"I will speak for it, where I can."', '"I did not ask it. You will remember that I did not ask. But I shall remember that you did."', 5, 'vow:word'],
      ['"I have no opinion either."', 'You look at each other politely. It is a long morning.', 0],
    ] },
  // Cicero, On Duties 1.25; Plutarch, Crassus 2–3: no man is rich who cannot keep an army; the fires; he greeted everyone by name
  { who: ['crassus'], from: -75, to: -54,
    open: 'Marcus Crassus remembers your name, your father\'s, and the name of the slave who came with you. "They will have told you that I buy houses while they are burning," he says. "I do. The one that is burning, and the ones on each side, because the owner is frightened. I put the fire out afterwards. I have never been thanked for that part."',
    one: [
      ['"What do you give for them?"', 'He tells you, street by street. It is the best hour you have ever spent, and you should be ashamed of it.', 4],
      ['"The owners must feel it."', '"They feel that they have something, where they had a fire. I have often been poor by comparison with what I wanted. One gets over it."', 1],
      ['"It is an ugly way to be rich."', '"It is," says Crassus with perfect good temper. "What was your family\'s? I believe I know, but you tell me."', -3, 'blunt'],
    ],
    ask: '"I say that nobody should call himself rich who cannot pay an army out of his income," he says. "People think that it is a joke. Do you need anything?"',
    two: [
      ['"Not today."', '"Good. Say that for as long as you can. When you cannot, come to me before you go to anyone else: I ask for no interest from my friends. I do ask for it back on the day."', 3, 'dig'],
      ['"Only to know who owes you."', '"Half the Senate." He lowers his voice, though no one is there. "I will give you one name, since you had the wit to ask."', 2, 'know'],
      ['"How many legions, on yours?"', 'He actually moves his lips. "I should have to sell some timber," says Crassus.', 3],
    ] },
  // Cicero, For Plancius 64–66: home from his quaestorship in Sicily, thinking that Rome talked of nothing else
  { who: ['cicero'], from: -73, to: -63,
    open: '"I will tell you how I was cured of something," says Marcus Cicero. "I had been quaestor in Sicily. I had sent up corn when it was dear, and I thought that Rome talked of nothing else. I landed at Puteoli, among all the best people at the baths there, and one of them said to me: what day did you leave Rome, and is there any news?"',
    one: [
      ['"What did you say?"', '"I said that I was on my way home from my province. \'Ah yes,\' he said. \'Africa.\'" He is watching your face, and when you laugh he is entirely happy.', 4],
      ['"It must have hurt."', '"It did me more good than if they had all kissed me. I learned that they have dull ears and sharp eyes. Since then I have seen to it that they see me every day. My door is never shut, not even when I am asleep."', 3],
      ['"They had other things to think of."', '"Yes," says Cicero. "One finds that out. One does not enjoy it."', 0],
    ],
    ask: 'He walks you to the door with a hand on your back. "I have no wax faces in my hall," he says. "There are men in the Senate who go past me with their eyes on the ceiling. You will have noticed it. What do you say of me, when they ask you?"',
    two: [
      ['"That they had better learn to look at you."', '"Do you? Do you really?" He is as quickly warmed as a cup. "Say it to the thin ones. They repeat things."', 4],
      ['"That you mind it too much."', '"I do," he says. "I mind it every day. It gets me up in the morning." He is hurt, and he is honest, and both of them are plain to see.', 1, 'blunt'],
      ['"I say that I heard you in court, and tell them what you said."', '"Which case?" says Cicero at once. You are not home until dark.', 5],
    ] },
  // Cicero, his letters and Brutus: the pleasure he took in his own jokes and his consulship; Plutarch, Cicero 24–27
  { who: ['cicero'], from: -62, to: -58, when: held('consul'),
    open: 'Marcus Cicero comes to the door himself, talking before he is through it. "You have come to hear about the fifth of December," he says. "No? You are the first. I have it in prose, in Latin; I have sketched it in Greek; I may be driven to verse. They tell me that Rome was saved once, and that I have now saved it eleven times. What do they say in the Forum?"',
    one: [
      ['"That you saved it."', '"There!" He sits down like a man let off a debt. "One does not say these things because one doubts them. One says them because nobody else will."', 4],
      ['"That they were Roman citizens, and had no trial."', 'The colour goes out of his face, and he answers with great care, as he would to a jury. You understand that he has been answering it at night.', -2, 'blunt'],
      ['"That it was eleven times by the Kalends, and is twelve now."', 'He looks at you with real love. "I shall say that I said that," says Cicero.', 5],
    ],
    ask: '"Tell me truly," he says, and takes you by the elbow. "If you had something of mine to read, an hour long, would you want it shorter?"',
    two: [
      ['"I would want it longer."', '"That is a lie, and beautifully made. Come and dine. Bring nobody who writes."', 3],
      ['"The middle, yes."', 'He groans, sends for the scroll, and makes you find the place. By the time you leave he has cut nine lines and put in fourteen.', 4],
      ['"I would want to know how it ended."', '"So should I," he says, and is suddenly a man past his consulship with enemies. "So should I."', 2],
    ] },
  // Cicero, Brutus 304–316: the young Cicero in the Forum of the Social War, writing and practising every day
  { who: ['cicero_y', 'cicero'], from: -91, to: -78,
    open: 'The young man from Arpinum has a long thin neck, a bad digestion, and ink on both hands. "I go to the Forum every day that anyone speaks," says Marcus Cicero. "Then I come home and write it out, and then I write what he should have said. My friends tell me to change the name when I stand for office. It means a chickpea."',
    one: [
      ['"Shall you?"', '"No. I shall make it better known than Scaurus or Catulus." He hears himself, and blushes to the ears, and does not take it back.', 4],
      ['"There are worse vegetables."', '"There are! And they have all been consul." He writes it down.', 4],
      ['"They have a point."', '"They have. It is on the end of my ancestor\'s nose." But he is hurt.', -2],
    ],
    ask: '"When you speak," he says, "do you shake? I shake. At the beginning. I have asked the great men, and they will not say."',
    two: [
      ['"Every time."', '"Oh, thank the gods," says Cicero.', 5],
      ['"No."', '"No. Well. Perhaps you do not hear how good it might be."', -1],
      ['"Only if the jury is listening."', 'He laughs, and then looks as if he had just been told something useful.', 3],
    ] },
  // Suetonius, Julius 45–46, 52; Plutarch, Caesar 4, 11: his hair, his debts, the loose girdle; first in a village rather than second in Rome
  { who: ['caesar'], from: -74, to: -59,
    open: 'Gaius Caesar wears the sleeves of his tunic long and fringed, and his belt loose over it, and scratches his head with one finger so as not to disturb the hair. He is the best-mannered man in Rome. "I hear that you have been asked how much I owe," he says. "Do tell me what you said. I should so like to know the figure."',
    one: [
      ['"I said that nobody could count so high."', '"That is very near it." He is charmed. "It is a great safety, you know. No one lets you fall who hopes to be paid."', 4],
      ['"I said that I did not know."', '"How discreet. You are the only one. Crassus tells them, and he is the man I owe."', 3],
      ['"I said it would end badly."', '"It may," says Caesar, as if you had remarked on the weather. "What does one do about that, do you find?"', -1],
    ],
    ask: '"There is a wretched little place in the Alps," he says. "Mud and goats. My friends were laughing: do you suppose that they canvass here, and are jealous of each other? I said that I would sooner be first there than second in Rome. They thought I was joking. What do you think?"',
    two: [
      ['"I think you should not have told them."', 'He looks at you for the space of a breath with nothing charming in his face at all. Then he takes your arm. "I think so too," he says. "Do come again."', 4, 'know'],
      ['"I would sooner be second in Rome."', '"Somebody must be," says Caesar warmly, "and I shall be so glad that it is you."', 1],
      ['"There are no goats in the Senate."', '"My dear friend," says Caesar. "You have not sat behind Catulus."', 3],
    ] },
  // Plutarch, Cato the Younger 5–6, 44; Cicero, To Atticus 2.1.8: barefoot and without a tunic; as if in Plato's city and not Romulus' dregs
  { who: ['cato'], from: -61, to: -46,
    open: 'Marcus Cato has walked from the Aventine without shoes, and has no tunic under his toga, as they wore it in the time of Romulus. He looks like a disapproving uncle, and is said to have looked like one at school. "You will tell me that they laugh at it," he says. "I do it so that I shall be ashamed only of things that are shameful. One has to practise."',
    one: [
      ['"Is it cold?"', '"Yes," says Cato. He considers. "Very."', 4],
      ['"Cicero says you vote as if this were Plato\'s city."', '"And he votes as if it were Cicero\'s. I have told him."', 2],
      ['"You could be ashamed in shoes."', '"I could. And next year in a litter." He looks at your feet.', -2],
    ],
    ask: '"I shall stand up tomorrow and speak until the sun goes down, so that they cannot vote," he says. "It is within the rules. I have found that no one can do anything about it. Would you sit there and listen, to the end?"',
    two: [
      ['"To the end."', '"I shall look for you when they light the lamps. There are seldom more than four."', 5, 'vow:word'],
      ['"I would bring something to eat."', '"Bring enough," says Cato, "and we may be five."', 3],
      ['"There must be a shorter way to be right."', '"There is," he says. "It is to be right alone, and go home. I have tried that also."', 0],
    ] },
  // Cicero, For Murena 51 (July 63): the two bodies of the state, one weak with a weak head, one strong with none
  { who: ['catiline'], from: -63, to: -63,
    open: 'Lucius Catilina is up before you, or has not been to bed. He is a big man, grey in the face, now quick, now slow, and he looks at you as though you had already agreed to something. "There are two bodies in this city," he says. "One is thin and sick, and has a head on it. The other is strong and large, and has none. I have only said that I could lend it mine."',
    one: [
      ['"The sick one has the legions."', '"It has the generals. Go and ask a legionary what he owes, and to whom."', 3],
      ['"Who has offered you the second body?"', '"Nobody offers," says Catilina. "You came here through the Subura. You saw it."', 1],
      ['"The consul heard you say it, too."', '"The lodger from Arpinum hears everything. He has women for it." He laughs, and does not stop when he should.', -2],
    ],
    ask: 'He takes hold of your shoulder. The hand is hot. "Sulla made men rich in a day," he says. "I was there. Then I watched the rest of it go to people who had never drawn a sword. What do you owe? Do not be shy. Everyone who comes here owes."',
    two: [
      ['"Nothing I cannot pay."', 'The hand is taken away. "Then you have come to look," says Catilina, very softly. "Well. You have looked."', -3],
      ['"What would you do about it, if I did?"', '"New tables. Every debt in Rome wiped with one wet sponge." He watches your face. "You did not hear it here."', 3, 'vow:quiet'],
      ['"Only a call that was due to you, and I have paid it."', 'He roars, and claps you on the back, and the faces in the next room turn to see who it is.', 1],
    ] },
  // Plutarch, Cicero 28–29; Suetonius, Julius 6: the rites of the Good Goddess; he had changed Claudius for Clodius' spelling and, in 59, his order
  { who: ['clodius'], from: -61, to: -59,
    open: 'Publius Clodius is beautiful, and bored, and has six large men sitting in his hall who do not get up. "You want to ask about the dress," he says. "They all do. Yes, it was saffron. The sash was borrowed. I should have been out again in an hour, only the house was dark, and some girl wanted me to play."',
    one: [
      ['"And could you?"', '"The harp? Rather well. It was talking that undid me." He is watching to see if you are shocked, and is pleased either way.', 3],
      ['"It cost you a trial."', '"It cost Crassus one. I only sat there. Cicero swore away my alibi, and I have made a note of it."', 1, 'know'],
      ['"They were the rites of the People."', '"So I heard, through a door," says Clodius. One of the large men has begun to look at you.', -3, 'blunt'],
    ],
    ask: '"My family has been giving Rome consuls since there was a Rome," he says, "and not one of us was ever liked. I am liked. I walk through the Subura and they come out of the cookshops. Do you know what it costs?"',
    two: [
      ['"Bread."', '"Bread. Free, every month, for ever. No one has dared to. Imagine it."', 3],
      ['"Your brothers\' good opinion."', '"I never had that. It was a saving."', 2],
      ['"I know what it will cost."', '"Do you?" says Clodius. "I never look. It gives one a frown."', -1],
    ] },
  // Cicero, To Atticus 5.21, 6.1, 14.1.2: the loan at forty-eight in the hundred; Caesar on what he wants, he wants hard
  { who: ['brutus'], from: -49, to: -44,
    open: 'Marcus Brutus looks up from an epitome he is making of some Greek history, and puts a finger on the place. He is very serious, and he has a famous ancestor over the door. "I am told that I am hard about money," he says. "I lent to a town in Cyprus. They signed for the rate. I do not see what the governor\'s feelings have to do with it."',
    one: [
      ['"What was the rate?"', '"Forty-eight in the hundred." He says it without a flicker. "They might have borrowed elsewhere."', 1, 'know'],
      ['"Is that what the philosophers teach?"', 'He thinks about it properly, which is the trouble with him. "They teach that one should keep to what one has signed," says Brutus.', 2],
      ['"A man might starve on such terms."', '"Some are said to have done so, in their own council house, with horsemen round it. I was sorry to hear it. That was my agent." He returns to the epitome.', -3, 'blunt'],
    ],
    ask: '"People stop me in the street and tell me what my ancestor did to the kings," he says. "They do not say anything else. They only tell me the story, and look at me. What do they want?"',
    two: [
      ['"You know what they want."', '"Yes," says Brutus. After a time he says it again.', 3, 'vow:quiet'],
      ['"A man they can hide behind."', '"That is unjust to them," he says slowly. "I shall have to consider whether it is untrue."', 2],
      ['"To be able to say that they knew you."', '"That would be vanity." He frowns. "Theirs, I mean."', 0],
    ] },
  // Plutarch, Antony 2, 4, 9: Hercules for ancestor, soldiers' tables, dinners and debts; Cicero, Philippics 2.63
  { who: ['antony'], from: -47, to: -43,
    open: 'Marcus Antonius has his tunic hitched on the thigh, like the Hercules he says he comes from, and has been drinking with somebody\'s grooms. "Sit!" he shouts. "I have a head like a siege. I was at a wedding, and then I was in the Forum, and I am told that I was sick into my own toga, in front of a very large meeting. Somebody held it for me. Was it you?"',
    one: [
      ['"It was not, and I am sorry I missed it."', 'He weeps with laughter, and then holds his head. "They will put it in a speech," says Antonius. "I should."', 4],
      ['"Cicero will make something of it."', '"He makes something of my breakfast. He should drink. It would do wonders for the periods."', 2],
      ['"A magistrate should not be seen so."', '"No," he says humbly. Then he looks at you round his hand. "Were you never seen at all, my friend? I had not noticed."', -2],
    ],
    ask: '"I like soldiers," he says. "They say what they want. Everybody in this city comes to me with his face arranged. What do you want? One breath. No clauses."',
    two: [
      ['"To be on the side that wins."', '"Honest! Gods. Come and eat. You will change your mind about which it is, and so shall I."', 4],
      ['"Nothing. I came to see if you were alive."', 'He is really touched. He is easily touched, before noon.', 4, 'calm'],
      ['"It would take two breaths."', '"Then it is a lawsuit," says Antonius, "and I am not in."', -1],
    ] },

  // ————— Augustus and his house —————
  // Suetonius, Augustus 25, 79–82, 87: make haste slowly; the winter tunics; "quicker than you can cook asparagus"
  { who: ['octavian'], from: -38, to: -28, when: (s) => s.month >= 9 || s.month <= 1,
    open: 'Caesar\'s heir is small and very handsome, with bright eyes and a cough, and he is wearing four tunics and something round his chest. He looks younger than he is, and has found that useful. "Sit out of the draught," he says. "People tell me that I am quick. I dislike it. A thing is done fast enough when it is done well. Make haste slowly: I say it to the officers until they hate me."',
    one: [
      ['"And they do it?"', '"They make haste," he says. "I supply the rest."', 3],
      ['"It is not what they say of the lists on the Rostra."', 'He coughs. "No," he says when he has done. "There were three of us, and each of us had a friend to give up. I do not say that I was slow." It is impossible to know what he feels.', -1],
      ['"Is it Greek?"', '"Everything one can say in a letter is Greek. What one cannot, one says in Latin, to nobody."', 3],
    ],
    ask: '"I write down beforehand what I shall say," he tells you, "if it is important. Even to my wife. It prevents my saying too much, or too little. I had written down what I should say to you." He looks at a small tablet. "It says: listen."',
    two: [
      ['You tell him who is discontented, and leave out your friends.', '"Thank you," he says, and writes for a moment. "And the ones you have left out?"', 2, 'know'],
      ['You tell him about the price of corn in your street.', 'He asks four questions about it, one after the other, and every one of them is the right one.', 4],
      ['"Then I shall write mine down too, and come back."', 'It surprises a laugh out of him, and the laugh turns to coughing. "Do," he says. "Do exactly that."', 3, 'dig'],
    ] },
  // Suetonius, Augustus 28, 53, 74, 76, 87; Macrobius 2.4: the elephant and the penny, the plain table
  { who: ['octavian'], from: -7, to: 14, when: purple,
    open: 'Augustus is eating bread and a few dates out of a napkin while he goes through petitions, and does not stop for you. His sandals have thick soles; he is not tall, and knows it. The man before you holds out his paper and snatches it back in terror. "You are giving a penny to an elephant," Augustus tells him, and takes it from his hand.',
    one: [
      ['You hold out yours with a steady hand.', '"There," he says. "It does not bite. I am told that I do, but only by people who were not here."', 3],
      ['"He has waited since before light, Caesar."', '"Then he shall have what he asks for, and you shall have his place in the line, since you have been looking at it from his side." He means both parts.', 3],
      ['You laugh at the man.', '"He has a son in the Rhine army," says Augustus, still reading. "What have you there?"', -2],
    ],
    ask: '"I hear that you have been building," he says. "Or was it somebody else? I am too old for it. I pay for a road, and they ask me for a gate at the end of it. What does the city need that nobody has yet had the courage to tell me?"',
    two: [
      ['"Somebody to say no to you."', '"I had two," he says. "Agrippa, and Maecenas. Neither would have let me ask you that." He wraps the dates in the napkin again.', 4],
      ['"Drains, Caesar."', '"Drains! At last. Sit down. They all say temples."', 4],
      ['"Nothing. It has you."', '"Yes," says Augustus. "That is what the last man said, and he was out of that door quicker than you can cook asparagus." He holds out a hand for the next petition.', -2],
    ] },
  // Dio 49.43 (the boat in the sewer); Seneca, Letters 94.46: Agrippa said he owed much to "by concord small things grow"
  { who: ['agrippa'], from: -21, to: -12,
    open: 'Marcus Agrippa has a heavy brow and a habit of not filling a silence. There is a lead pipe on the table among the letters. "Wider than the stamp on it," he says at last. "They let out more water than is paid for, and share the price." He lets you hold it.',
    one: [
      ['"Who does?"', '"I have the names. I went up the channel with a lamp." You see that he truly did.', 3],
      ['"You went down the great sewer too, they say, in a boat."', '"It wanted looking at," says Agrippa. "Nobody had."', 3],
      ['"Has a man who has won your battles no better work?"', '"No," says Agrippa.', 0],
    ],
    ask: 'He takes back the pipe. "I never read much," he says. "There is one line I got hold of, that small things grow when men agree, and the greatest fall to pieces when they do not. I have done well out of that one. Do you quarrel with people?"',
    two: [
      ['"Only when it matters."', '"It matters about twice," he says. "In a life. Save them."', 4],
      ['"Often."', '"You will be tired," says Agrippa, "before I am."', -1],
      ['"Have you never quarrelled with Caesar?"', 'Nothing in the great face moves. "I went to live at Mytilene for a time," he says. "The air was good."', 2],
    ] },
  // Suetonius, Augustus 86; Seneca, Letters 114; Horace: his ungirt tunic, his myrrh-drenched curls of style, his insomnia
  { who: ['maecenas'], from: -35, to: -20,
    open: 'Gaius Maecenas receives you lying down, in a tunic with no belt, among his gardens on the Esquiline, where the paupers\' burying-ground used to be. Somewhere behind the trees a fountain has been set going to help him sleep, and has not. "I never sat in the Senate," he says. "They would have made me stand up in it. Do you like my poets? They are not tame. I only feed them."',
    one: [
      ['"Which of them is the best?"', '"The slow one. He does a line a day, and licks it like a bear with a cub. Do not tell the fat one."', 4],
      ['"What do they pay you with?"', '"They mention me," says Maecenas. "I shall be dead a thousand years and some boy will be beaten for not knowing who I was."', 3],
      ['"It is a long way from the business of the state."', '"My dear, it is the business of the state. Any fool can make them obey. I am having it made pleasant."', 1],
    ],
    ask: '"He writes to me, you know," he says; there is only one he. "He makes fun of my style. My ebony and my Etruscan ivory. It is a mark of love to be teased by a man who can have one killed. What is he saying in the city, when I am not there to hear?"',
    two: [
      ['You tell him what you have heard.', 'He listens with his eyes shut, and they are not the least sleepy when he opens them. "I am obliged to you," he says, and for once uses no ornament at all.', 4, 'owe'],
      ['"That he misses you at dinner."', '"What a kind liar you are. Have a pear."', 2],
      ['"I would not repeat it."', '"Then you are of no use, and perfectly safe. I shall ask you often."', 2],
    ] },
  // Suetonius, Tiberius 24–25, 32, 57, 68, 70: slow speech, the wolf by the ears, the good shepherd, the riddles for grammarians
  { who: ['tiberius_c'], from: 14, to: 26, when: purple,
    open: 'Tiberius Caesar is tall and stooped, and speaks very slowly, moving his fingers, as if each word were being let out on a rope. He does not like to be called master, and corrects the slave who does it. "They think that this is something one has been given," he says. "I have a wolf by the ears."',
    one: [
      ['"Then you must not let go."', '"Nor may I go on holding it. You see it," says Tiberius. "They do not. They think that I say it for effect."', 4],
      ['"Rome is grateful to you, Caesar."', 'He looks at you with a tired sort of disgust. "There was one before you who said that upon his knees," he says. "I fell over, getting away from him."', -4],
      ['"Is it as bad as that?"', '"You are not afraid to ask," he says. "Not yet." The fingers move. "Yes."', 3],
    ],
    ask: '"The prefect of Egypt has sent me more tax than I asked for," he says. "I wrote back that a good shepherd shears his flock, and does not flay it. He will be offended. Answer me something else. What name had Achilles, when he was hidden among the girls?"',
    two: [
      ['"I do not know, and I believe that nobody does."', '"Nobody does. The professors turn quite grey." It is the first time you have seen him amused, and it is over at once.', 4],
      ['"Pyrrha, some say, for his red hair."', '"Some do say so." He is pleased, and wants your authority for it, and there goes the morning.', 5],
      ['"What does it matter, Caesar?"', '"It does not matter at all. That," says Tiberius, "is the use of it."', -1],
    ] },
  // Suetonius, Claudius 4, 30, 33, 41–42; Tacitus, Annals 11.13–14: the stammer, dice, Etruscan histories and three new letters
  { who: ['claudius_e'], from: 15, to: 54,
    open: 'Claudius has a good head of white hair and weak knees, and when he is interested his head shakes and his nose runs. He is interested now. "The alphabet," he says, "was not all m-made at once. The Greeks added. We have a sound with no letter to it, and we write it with another\'s, like a poor man in a borrowed cloak. I have worked it out. There should be three more."',
    one: [
      ['"Show me."', 'He draws them for you in spilt wine, and explains each of them, and is not foolish at all, and it takes until the table is dry.', 5],
      ['"Will anyone use them?"', '"They would," says Claudius, "if it were d-dangerous not to." You cannot tell if he is joking. You are not sure that he can.', 2],
      ['You try not to look at his nose.', '"My mother used to say that I was something Nature had begun and not finished," he says quietly. "You need not look at the wall."', -2],
    ],
    ask: '"I have written the history of the Etruscans, in twenty books," he says. "In Greek, so that it should be read. The first time that I read my own work in public a fat man broke a bench, and I could not go on for laughing. Every time I remembered it, I b-began again. Do you play dice? I have written a book on dice."',
    two: [
      ['You play, and lose.', '"You counted wrong at the third throw," he says kindly. "I should have told you. I was too h-happy."', 4, 'calm'],
      ['"Lend me the Etruscans."', 'Nobody has asked before. He goes himself to look for the first roll, with one shoe on.', 5],
      ['"I have business in the Forum."', '"Yes," says Claudius. "They mostly do."', -2],
    ] },
  // Tacitus, Annals 11.20: "How fortunate were Roman generals once", AD 47; 13.35: discipline in Armenia
  { who: ['corbulo'], from: 47, to: 54,
    open: 'Gnaeus Corbulo fills the doorway. He is a huge man with an orator\'s voice, and he speaks as if you were at the back of a legion. "I was across the Rhine," he says. "I had them. And a letter comes: bring the garrisons back to our bank. I had time to say one thing before I gave the order. I said that Roman generals were fortunate once."',
    one: [
      ['"And you gave the order."', '"I gave the order. That is the difference between a soldier and a hero. I put them to digging a canal."', 4],
      ['"Caesar was afraid of you."', '"Lower your voice," says Corbulo, who has never lowered his.', 1, 'vow:quiet'],
      ['"It was a wise order, perhaps."', '"It was. A wise man wrote it, a very long way from the river."', 0],
    ],
    ask: '"They say I put a man to death for digging a trench without his sword on," he says. "And another who had only his dagger. What do you make of that?"',
    two: [
      ['"I make it a story that saves you trouble."', '"Hah!" It is like a gate closing. "It has saved me three mutinies. Do not tell them which part is true."', 4],
      ['"That I should wear both."', '"Then you will have one friend on the Rhine, and he will be a centurion."', 3],
      ['"That it was cruel."', '"Then you have not seen what comes over a rampart when they are lazy." He says it without anger. "Go and see it."', -2],
    ] },
  // Seneca, Letters 12, 18, 76, 83, 108; Tacitus, Annals 15.45: old, vegetarian once, practising poverty in very good houses
  { who: ['seneca'], from: 55, to: 65,
    open: 'Lucius Seneca is thin and short of breath, and is worth more than some provinces. He has had a hard bed put in the good bedroom. "I have a few days every month when I eat what a slave eats, and wear what he wears," he says. "Then I ask myself: is this what I was afraid of? I recommend it."',
    one: [
      ['"And then you go back to the citron-wood tables."', '"All of them. There is no greater fool than the man who throws away his tables in order to be seen without them. But it is a fair blow. I have struck it at myself, and better."', 3],
      ['"What does the slave say?"', 'He stops. "I have never asked him," says Seneca, and reaches for a tablet. "That is very good. That is a whole letter."', 5],
      ['"Is it?"', '"What I was afraid of? No," he says. "No. That dines at another house."', 3],
    ],
    ask: '"I am old, and I still go to school," he says. "The young men laugh. They ask how long a man should go on learning. What shall I tell them?"',
    two: [
      ['"As long as he is ignorant."', '"Then as long as he lives. We shall say that we both thought of it."', 4],
      ['"Until he is asked to teach Caesar."', 'There is a very short pause. "You must come and see my vines," he says, in a different voice, and walks you out of doors before he goes on.', 2, 'vow:quiet'],
      ['"Until he can stop."', '"That is neat. One can say anything if it is short enough," says Seneca, who should know.', 1],
    ] },

  // ————— the Flavians, Trajan and after —————
  // Suetonius, Vespasian 4: turnips thrown at Hadrumetum, mules, Tacitus, Annals 16.5: nodding at Nero's singing, and the freedman Phoebus
  { who: ['vespasian'], from: 65, to: 68, when: private_,
    open: 'Titus Flavius Vespasianus has the face of a man straining at something. He is broad, bald, and Sabine, and does not mind if you hear it in the vowels. "I governed Africa," he says. "Honestly. They threw turnips at me, at Hadrumetum. So I came home as poor as I went, and had to go into mules, and they call me the muleteer. Other men come back with palaces. I came back knowing the price of a turnip."',
    one: [
      ['"Were they good turnips?"', '"Excellent. I was hungry." He laughs with his whole belly.', 4],
      ['"You might have taken what others take."', '"I might. My grandmother would have got up out of her grave. You did not know her."', 3],
      ['"Mules are a strange trade for a consular."', '"A mule does what it is for. I have sat with consulars," says Vespasianus.', 0],
    ],
    ask: '"I went to sleep while Caesar was singing," he says, and looks for a moment as he must have looked when he woke. "In the theatre. At the front. His freedman Phoebus called me names for it that I had not heard since I sold the mules. What would you have done?"',
    two: [
      ['"Said that I had shut my eyes to hear better."', '"Why were you not there?" cries Vespasianus. "I had a whole cohort of friends, and not one of them could think of anything."', 4],
      ['"Snored in time."', 'He has to hold on to the table.', 4, 'calm'],
      ['"Stayed awake."', '"You have not heard him," says Vespasianus.', 0],
    ] },
  // Suetonius, Vespasian 8, 22–24; Dio 65.14: garlic and scent; the tax on urine; the statue he asked for in cash
  { who: ['vespasian'], from: 70, to: 79, when: purple,
    open: 'He has been up since before it was light, and has put on his own shoes. "I had a boy in here to thank me for a post," says Vespasian, "stinking of scent. I told him I would sooner it had been garlic, and I took the post away. What is it you smell of?"',
    one: [
      ['"Your waiting room, Caesar. I have been in it since the first hour."', '"That is a good smell. That is work." He shouts for somebody to bring you something to eat.', 4],
      ['"Nothing. I was warned."', '"Then you have friends on the stairs. What did it cost you? No, tell me: I shall want to tax it."', 4],
      ['"Of nard. I put it on for you."', '"Well, take it off for me," says the emperor of the world, and waits.', -2],
    ],
    ask: 'He takes a coin out of a dish, and holds it under your nose. "My son did not like my tax on the fullers\' tubs," he says. "I gave him this from the first payment and asked him if it stank. He said no. And yet it comes from piss, I told him. Now: some town wants to vote me a colossal statue, at a very great price. What do I say?"',
    two: [
      ['You hold out your hand, palm up: "The base is ready."', '"That is what I said! I said it to their faces!" He is beside himself. "Set it up here at once, I said, here is the pedestal!" He keeps his hand out until you have shaken it.', 5],
      ['"That they should keep the money for a road."', '"They would steal it on the road. But it is a decent answer. You have never been poor, have you?"', 1],
      ['"Accept it. It is due to you."', '"Everything is due to me," says Vespasian. "Forty thousand millions, by my count. I would sooner have it in small coin."', -2],
    ] },
  // Suetonius, Titus 1, 3, 7: raised with Britannicus; shorthand and other men's hands
  { who: ['titus'], from: 71, to: 78, when: private_,
    open: 'Titus Flavius is short and strong, with his father\'s belly beginning, and does everything well and knows it. He is taking down a slave\'s dictation in shorthand, for sport, and he is winning. Then he signs the sheet, and turns it for you to see. It is your own name, in your own hand. "I could have been the best forger in Rome," he says cheerfully.',
    one: [
      ['"What have I just sworn to?"', '"That you owe me a dinner." He tears it across, and gives you both halves.', 4],
      ['"Can you do your father\'s?"', '"Better than he can. He says it has saved him a great deal of ink." The smile stays where it is.', 2],
      ['"That is a thing to keep quiet."', '"Is it? Yes. I dare say," says Titus. "I have several of those."', -1],
    ],
    ask: '"I was at Britannicus\' table the day he was poisoned," he says. "We were boys. I drank from the same cup, and was ill for a long time. I have put up a gold statue of him on the Palatine. People ask me why. What do you suppose that I tell them?"',
    two: [
      ['"That he was your friend."', '"You see, it is quite simple," says Titus. "They always look for something else."', 5],
      ['"That you know who mixed it."', '"Everyone knows who mixed it. The thing is to remember the boy."', 2],
      ['"That gold keeps its price."', 'He is perfectly civil to you for the rest of the hour, and it is a great deal worse than being shouted at.', -5, 'mocked'],
    ] },
  // Pliny the Younger, Letters 3.5, 3.5.16: no book so bad it was of no use; reading in the bath; time lost by walking
  { who: ['pliny_e'], from: 60, to: 79,
    open: 'Gaius Plinius is fat, wheezes, and is being read to. A second slave takes notes, in long gloves because the room is cold. He puts up a hand until the reader comes to the end of the sentence. "You walked here," he says. "You might have come in a chair, and read. No time is lost but what one does not spend on study. What did you see?"',
    one: [
      ['You try to remember, and tell him: a stork on the roof of the baths, and what it was carrying.', '"A stork! In this month?" The man in gloves is already writing. "Which leg was it standing on?"', 5],
      ['"Nothing out of the way."', '"There is no such thing as nothing. There is a man who did not look." He is not unkind. He has a great deal to get through.', -1],
      ['"What are you reading?"', '"Something very bad. No book is so bad that some part of it is not of use. I have made notes on two thousand of them."', 3],
    ],
    ask: '"I am collecting the world," he says. "All of it: stars, metals, beasts, and what the farmers\' wives give for a cough. The learned are no use, they only copy one another. What do you know that I do not?"',
    two: [
      ['You tell him a remedy of your nurse\'s, for warts.', 'He has eleven for warts. He had not got that one. You are given a pear.', 4],
      ['"Nothing, I am sure."', '"I had a cook who said that. He knew nine ways to kill a gourd."', 1],
      ['"That you should sleep."', '"To live is to be awake," says Plinius, and motions to the reader.', 0],
    ] },
  // Suetonius, Domitian 3, 18, 20–21: solitary, vain of his lost hair; nobody believes in a conspiracy till the emperor is killed
  { who: ['domitian'], from: 81, to: 96, when: purple,
    open: 'Domitian is alone in a colonnade faced with stone polished like a mirror, so that he can see who is behind him. He is tall, and flushes easily, and the flush is easily mistaken for modesty. "Emperors are the most unlucky of men," he says to your reflection. "When they say that there is a conspiracy, nobody believes it until they have been killed."',
    one: [
      ['"I would believe you, Caesar."', '"Yes," says Domitian. "I wonder why you would." He still has not turned round.', -2],
      ['"Is there one?"', '"You ask it to my back," he says. After a moment he turns. "They generally ask it of each other."', 2],
      ['You step to where he can see your hands.', 'He notices it. You think that he notices everything, and that it does him no good whatever. "Walk with me," he says.', 4],
    ],
    ask: '"I once wrote a small book upon the care of the hair," he says. "I had some at the time. A friend of mine was losing his, and I told him: you see that I am handsome too, and tall, and it is going the same way. You may laugh. I am told people do."',
    two: [
      ['"I would like to read it."', '"It is not a joke?" He looks for the joke for some time. "I shall have a copy sent to you."', 4],
      ['You do not laugh.', '"No," says Domitian. "You are quite right." And he is silent for the length of the colonnade, both ways.', 1],
      ['You laugh.', 'The red comes up from his neck. "Good," he says very pleasantly. "That is good. I like to know."', -5, 'mocked'],
    ] },
  // Pliny, Letters 9.19, on Frontinus: a monument is needless, the memory of us will last if our life deserved it; On Aqueducts 16
  { who: ['frontinus'], from: 97, to: 104,
    open: 'Sextus Frontinus has the water of the whole city under his care, and a plan of every channel drawn in his own office. "People cross the sea to look at the Pyramids," he says, "and at the famous works of the Greeks. Very fine. And quite useless. Look at this." It is an arch. It carries water.',
    one: [
      ['"How much?"', '"That is the question that nobody put, for a hundred years. The books said one thing. I measured, and found ten thousand quinariae they had not got written down."', 5],
      ['"It is not much to look at."', '"No. One drinks it." He rolls up the arch.', 0],
      ['"You have commanded in Britain. Is this not dull?"', '"The Silures were hills and rain. This comes out even at the end of the day. No. It is not dull at all."', 3],
    ],
    ask: '"My friends want to know about my monument," he says. "I have told them to spend nothing on it. If I deserved to be remembered, I shall be. They think that this is pride. Do you?"',
    two: [
      ['"Yes, of the best kind."', '"Verginius did it the other way, and wrote his own lines for the stone," he says. "We each thought the other vain. We were both very fond of it."', 4],
      ['"I think your friends would like somewhere to go."', 'It had not occurred to him. "That is true," says Frontinus slowly. "That is a thing one should allow for in the plan."', 4],
      ['"I would have it carved where men could see."', '"Then live so that it need not say much. The letters are charged for singly."', 1],
    ] },
  // Pliny, Letters 1.6, 1.13, 4.13, 6.16, 9.6, and the letter for every occasion
  { who: ['pliny'], from: 96, to: 113,
    open: 'Gaius Plinius is delighted to see you, and has been delighted all morning, by several people. "You will think that I have done nothing for a week but listen to readings," he says. "There was one every day in April. Hardly anybody came, and those who did sat outside until it was nearly over. I went to all of them. One ought to."',
    one: [
      ['"Were they good?"', '"One was. It would have been worth the others, if I had known which day." He sighs. "I praised them all. I hope you do not think it is weak."', 3],
      ['"You went boar-hunting with a notebook, I heard."', '"Three boars! I was by the nets with my tablets. I caught them quite by accident, in the middle of a sentence." He is enchanted that you had heard.', 5],
      ['"I should have sat outside."', '"You would not. You would have come in, and suffered. I can see that you have been well brought up."', 1],
    ],
    ask: '"I am founding a school at Comum," he says, "and I shall pay a third of the master\'s wage, and make the fathers find the rest. If I paid for all of it they would not trouble to look at what they were getting. My friends think I am being mean. Be candid."',
    two: [
      ['"It is the only sensible gift I have ever heard of."', '"May I write you a letter to say that you said so?" You see that he has already begun it.', 4],
      ['"A little mean. And right."', '"Oh, that is good. Tacitus would have said it shorter," says Plinius, with great affection. "But he would not have come."', 3],
      ['"Pay for all of it. You can."', '"I could," he says, and looks unhappy. "You think that I should not have mentioned the third."', -1],
    ] },
  // Eutropius 8.5; Dio 68.7; Pliny, Panegyric: to be the emperor he would have wished for as a private man; his drinking and his soldiers' names
  { who: ['trajan_f'], from: 102, to: 112, when: purple,
    open: 'Trajan is a tall man, grey before his time, and stands up when you come in. He has mud on his boots, and knows your name. "They are telling me again that I make myself too easy to come at," he says. "I tell them that I want to be the kind of emperor I used to wish for, when I was a private man and had to stand where you are."',
    one: [
      ['"What did you wish for?"', '"Somebody who would let me sit down." He pushes the stool over with his foot.', 4],
      ['"Your friends fear for your safety, Caesar."', '"Sura was accused to me once. I went to his house, sent off the guard, had his doctor see to my eyes, and let his barber shave me. After that they stopped."', 3],
      ['"We all bless you for it."', '"There," says Trajan. "That is what I used to have to say."', -1],
    ],
    ask: '"I have no learning," he says. "Dio of Prusa rides in my carriage and talks to me. I say to him: I do not understand what you are saying, but I love you as I love myself. Pour us something. Not so much water. What do they want from me out there that I am too stupid to see?"',
    two: [
      ['"The truth about what Dacia cost."', 'He stops with the cup halfway. "In men?" he says. "I know every one that I saw. I will think about the others. That was well asked."', 4],
      ['"An heir, Caesar."', 'The room, which was friendly, is a room full of people who are listening. "Yes," says Trajan. "Plotina says that." And he drinks.', 0],
      ['"Nothing. They only want it to last."', '"So do I," he says. "I should be glad if somebody would tell my liver."', 3],
    ] },
  // Dio 69.6: "then do not be emperor"; Historia Augusta, Hadrian 15, 16, 20: rivalry with every master, "I have already refused your father"
  { who: ['hadrian'], from: 126, to: 138, when: purple,
    open: 'Hadrian has a beard, like a Greek, and is out of doors without a hat. He is arguing with an architect, a flute-player and a grammarian at once, and is better informed than each of them, and sees to it that they know. "An old man asked me for something last month," he says. "I refused it. He came back yesterday with his hair dyed. I said that I had already refused his father."',
    one: [
      ['You laugh, with the others.', '"You laughed a little after them," says Hadrian. "That means you were thinking. What were you thinking?"', 2],
      ['"Did he get it the second time?"', '"He got the price of the dye." He is pleased. He likes it when somebody wants the end of a story.', 4],
      ['"It is easy for Caesar to be witty."', 'The grammarian shuts his eyes. "It is easy," says Hadrian, "and I am witty when it is hard, too. Try me."', 0],
    ],
    ask: '"A woman stopped me upon the road," he says, "and I told her that I had no time. She said, then do not be emperor. I got down, and I heard her. I tell this story against myself, and I notice that it does me no harm. Now you: what is wrong with my dome?"',
    two: [
      ['"I do not know enough to say."', '"There was an architect who knew enough," says Hadrian. "He told me to go away and draw my gourds. It is much better not to know."', 1],
      ['"One comes out of it feeling small."', 'He turns right round to look at you. "Yes," he says. "That is what it is for."', 5],
      ['"Nothing, Caesar. It is perfect."', '"You are the ninth." The voice is quite light. "I had hoped to hear something."', -3],
    ] },
  // Historia Augusta, Antoninus Pius 6–7, 10–11: feeds his household from his own estates; "let him be a man"
  { who: ['antoninus'], from: 139, to: 161, when: purple,
    open: 'Antoninus is eating a piece of dry bread, which he does before he receives anybody, to keep himself upright: he is tall, and old, and wears a little corset of limewood for his back. He mentions it so that you need not wonder. "They wanted to stop Marcus from weeping," he says. "His tutor had died. I told the servants to let him be a man. Neither philosophy nor empire takes away one\'s feelings."',
    one: [
      ['"What did he do then?"', '"He wept. And then he went back to his book. I should not have minded if he had stopped there and gone fishing."', 4],
      ['"They mean him to be hard."', '"I know they do. There are enough people to be hard. They come free of charge."', 3],
      ['"An heir should be seen dry-eyed."', '"By whom?" says Antoninus mildly. "There was only the family."', -2],
    ],
    ask: '"I never go anywhere," he says. "An emperor on the road, however little he takes with him, is a dear guest to have in one\'s town. Others did not notice that. I like Lorium, and the fishing. If you were I, is there one thing that you would do?"',
    two: [
      ['"The same as you, and hope it was noticed."', '"It will not be," says Antoninus. "That is how one will be able to tell." He is quite content.', 5],
      ['"I would go and see the frontier."', '"Hadrian saw it. He saw all of it. I have his notes. He was a remarkable man, and so tired."', 1],
      ['"Remit a tax."', '"Which one?" He draws up a stool and a counting-board, and it turns out he means it.', 4],
    ] },
  // Historia Augusta, Marcus 4, 8, 15, 29; Dio 71.35, 72.6: courteous, sickly, reads and signs at the games
  { who: ['marcus'], from: 161, to: 180, when: purple,
    open: 'Marcus Aurelius looks as though he had slept badly for ten years, and stands up to greet you all the same. He has papers with him. He has them at the games, too, and the crowd has begun to make jokes about it. "I am told that they feel I am not enjoying myself," he says. "I should like not to be thought to despise it. I find that I am only counting."',
    one: [
      ['"What do you count?"', '"The hours that a case may be heard for. I have given more time to the advocates. They complain that they now have to fill it." There is a very small smile.', 4],
      ['"Cheer once, Caesar. It would do."', '"Would it?" He gives it his whole attention, as he would to a petition. "For whom? I suppose that I could cheer for the horses."', 4],
      ['"They would sooner have your brother there."', '"Yes," says Marcus. "Lucius did it very well. It is a gift." He says it with no reproach at all, and you wish that he had not.', -1],
    ],
    ask: '"I shall ask you something, and I shall not hold it against you," he says. "When you came in just now, I was out of temper, over a trifle. Did it show?"',
    two: [
      ['"Yes."', '"Thank you." He really is grateful. "One corrects it, and it grows again. Like a beard."', 5],
      ['"Not at all, Caesar."', '"You are kind," says Marcus. He goes back to being perfectly courteous, and you have lost something, and do not know what.', -1],
      ['"What was the trifle?"', '"A man was angry with me. I was in the right." He sighs. "It is much harder then."', 3],
    ] },
  // Dio 76.17, 77.15; Historia Augusta, Severus 18–19: African speech, little sleep, short words
  { who: ['severus'], from: 194, to: 211, when: purple,
    open: 'Septimius Severus is a small man with a big voice, and there is something of Africa in the way he says his s. He has gout, and will not have it spoken of. He has read what you wrote to him, and four things that other people wrote about you. "You talk," he says. "I have until the lamp needs filling."',
    one: [
      ['You say it in three sentences.', '"That is how it is done." He puts his seal to it while you are still standing there. "I have senators who cannot do that with their own names."', 5],
      ['You begin with his victories.', '"I was there," says Severus.', -3],
      ['"What did the four letters say?"', 'He laughs, a bark. "That you ask questions. Two of them were for you."', 3],
    ],
    ask: '"My sister came up from Lepcis," he says. "She hardly has any Latin. I was so ashamed that I gave her presents and sent her home, and then I was ashamed of that. You have relations. What do you do with them?"',
    two: [
      ['"The same, and I am as sorry."', '"Well," says the emperor. "There is some use in talking to people."', 5],
      ['"I keep them where they can be seen. It shows I have nothing to hide."', '"You are a politician." It is not praise, and it is not quite the opposite.', 1],
      ['"One should not be ashamed of Lepcis."', '"I have built them a harbour, and a forum, and an arch," says Severus. "I am not ashamed of Lepcis. It was my sister."', 0],
    ] },
  // Historia Augusta, Aurelian 6, 45, 38 and 50: "Hand-on-sword"; the silk mantle worth its weight in gold
  { who: ['aurelian'], from: 271, to: 275, when: purple,
    open: 'Aurelian receives you in a cavalry cloak, with his sword on; in the army they called him Hand-to-Steel, to tell him from another of the name. "My wife wants a cloak," he says. "One. Purple silk. I asked what it cost. It costs its weight in gold. I said, the gods forbid that a thread should be sold for a pound of gold."',
    one: [
      ['"And what did she say?"', '"She said it was only one," says the emperor. For a moment he looks like any husband on the Danube.', 4],
      ['"It is the merchants who should be ashamed."', '"I have had it looked into. It really does come that far. I should like to see the road."', 3],
      ['"An Augusta might wear what she pleases."', '"With whose money? I have a wall to build," says Aurelian.', -2],
    ],
    ask: '"You people in Rome are afraid of me," he says. "I hanged some of the mint workers. They had been putting copper in the silver, and then they fought me for it on the Caelian, and it cost me seven thousand soldiers. In Rome! Was I wrong?"',
    two: [
      ['"Not about the silver."', '"That is a careful answer." He turns it over. "It is not a coward\'s. I will take it."', 3],
      ['"You were hard, and it stopped."', '"That is what I wanted to know. Nobody will say the second part unless I put it to them."', 4],
      ['"You might have hanged fewer."', '"I might," says Aurelian. "They say in the wineshops that I am a good physician, and let too much blood." He seems to have thought about it.', -1],
    ] },
  // Lactantius, Deaths 17–18; Aurelius Victor 39.2–4; Eutropius 9.26: adoration, jewelled shoes; HA Aurelian 43.2–4 (his complaint of the four or five who shut the emperor in)
  { who: ['diocletian', 'diocletian_r'], from: 286, to: 305, when: purple,
    open: 'Three curtains are drawn, one after another. At the third the usher touches your shoulder, and you go down on the marble, and the hem of the robe is put into your fingers so that you may kiss it. There are jewels on the shoe. A long way above it a tired, sensible, Dalmatian voice tells you to get up. The curtains close, and Diocletian moves his neck. "It weighs what a pack weighs," he says. "But nobody has tried to kill me in it."',
    one: [
      ['"Is that what it is for?"', '"Every emperor I served with sat upon a camp stool, and anyone could walk up to him. I counted how they died. Yes. That is what it is for."', 4],
      ['You remain on one knee.', '"I said get up. There is nobody here." He is a little cross. "It is for out there."', 0],
      ['"The Senate remembers when Caesar was the first among citizens."', '"The Senate remembers a great deal," says Diocletian. "It has the time."', -3, 'blunt'],
    ],
    ask: '"There is nothing so hard as to rule well," he says. "Four or five men get together, and agree about what they will tell me. I am shut in here. I know what they let me know. What have they not told me?"',
    two: [
      ['You tell him what a bushel of wheat really costs in the market.', 'He has it written down, and then he has it written down who told him another figure. "Go out by the garden," says Diocletian.', 5, 'know'],
      ['"That I would not presume to say."', '"No. You are the sixth." He lifts one finger, and the curtains begin to open.', -2],
      ['"That they are afraid of you, my lord."', '"That they do tell me," he says. "Every day. It is the only thing they all agree on, and it is not even news."', 1],
    ] },
  // Eusebius, Life of Constantine 4.24, 4.29, 4.48: "bishop of those outside"; he composed sermons, and stood to hear them
  { who: ['constantine'], from: 326, to: 336, when: purple,
    open: 'Constantine is a big man with a bull\'s neck, whom the soldiers call that behind his back, and he looks up while he talks as if there were writing on the ceiling. A secretary is holding a speech. "I write these at night," he says. "I tell the palace about God, and avarice. When I come to avarice they applaud the loudest. I looked straight at the ones I meant, and they clapped."',
    one: [
      ['"What did you do?"', '"I took a spear, and drew a man\'s length and breadth with it on the floor. I said that is all you will have, if you get so much." He looks up again. "They clapped that, too."', 4],
      ['"They clap because you are Caesar."', '"I know why. I have clapped," says Constantine, who was a hostage at Diocletian\'s court.', 3],
      ['"Perhaps it was well written."', '"It was." He thinks so. He holds out his hand for the page.', 1],
    ],
    ask: '"I told the bishops at dinner that they are bishops of what is inside the Church," he says, "and that perhaps God made me bishop of what is outside it. They laughed very politely. Which are you?"',
    two: [
      ['"Inside."', '"Then pray for me. I am told on good authority that I need it." He says it like a man giving an order for hay.', 4],
      ['"Outside. Your diocese, my lord."', 'He shouts with laughter, and the secretary jumps. "I shall visit you," says Constantine. "I am thorough."', 4],
      ['"I keep my father\'s gods."', '"So did mine, or he let people think so. I do not ask it of you." The great eyes come down from the ceiling. "I only pray for it."', -1],
    ] },
  ...VOICES_MORE,
];
/** How many scenes a man has in all, whatever the year (his mask of the ones already told is kept by this order). */
/** The scenes of this man: by his key in the lists, or by the name of a house that has a voice. */
export const voiceScenes = (p: Pick<Person, 'hist'> & { nomen?: string }): VoiceScene[] => (p.hist ? VOICES.filter((v) => v.who.includes(p.hist!)) : VOICES_NAMED.filter((v) => v.named(p as Person)));
/** The key of the list his scenes are remembered under. */
export const voiceKey = (p: Pick<Person, 'hist'> & { nomen?: string }): string => `v${p.hist ?? (voiceScenes(p).length ? p.nomen : undefined)}`;
