// The great days, for the boy and for the man abroad (R561). A stage of an arc (engine/arcs.ts) was a scene only for the
// grown man in Rome; everybody else had a line of news. A historian playing a boy of ten in 133 BC never saw a day of it,
// and a tribune in Spain read of the proscriptions like weather. Now a boy in the city sees each day from where a boy
// stands, and a man away from Rome has a letter from somebody he knows who was there, and answers it.
// Sources: Plutarch, Ti. Gracchus 10-20 and C. Gracchus 13-17; Appian, BC 1.12-16, 1.25-26, 1.57-60, 1.83, 1.86, 1.95;
// Plutarch, Sulla 9, 27, 31; Tacitus, Hist. 3.72 (the Capitol burned in 83); Plutarch, Caesar 66-68; Livy 22.54-56.
import type { Faction, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { addOpinion, fullName, sgn, shortName } from './util';
import { factionName } from './factionNames';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
interface Way { label: string; cost?: number; hint: (s: GameState, c: Ctx) => string; effect: (s: GameState, c: Ctx) => string }
interface Told { title: string; text: (s: GameState, c: Ctx) => string; ways: Way[] }
interface Day { boy?: Told; letter?: Told }

const from = (s: GameState, c: Ctx) => s.people[String(c.w)];
const stat = (label: string, k: 'learning' | 'oratory' | 'martial' | 'intrigue' | 'stewardship', name: string, line: string, stress = 0): Way =>
  ({ label, hint: () => `${name} +1${stress ? `, stress ${sgn(stress)}` : ''}`, effect: (s) => fx.join(line, fx.improve(s, k), stress ? fx.stress(s, stress) : '') });
/** A letter answered: what he thinks of you, and what the party that hears of it thinks. */
const answer = (label: string, line: string, op: number, f?: Faction, n = 0): Way => ({
  label,
  hint: (s, c) => `${from(s, c) ? shortName(from(s, c)) : 'His'}${from(s, c) ? "'s" : ''} opinion ${sgn(op)}${f ? `; ${sgn(n)} standing with the ${factionName(s, f)}` : ''}`,
  effect: (s, c) => { const p = from(s, c); if (p) addOpinion(p, op, 'What you wrote to him from abroad'); return fx.join(`${line} (His opinion ${sgn(op)})`, f ? fx.standing(s, f, n) : ''); },
});
const quiet = (label: string, line: string): Way => ({ label, hint: () => 'Stress +2; nobody can quote a letter that was never written', effect: (s) => fx.join(line, fx.stress(s, 2)) });

export const DAYS: Record<string, Day> = {
  gr_veto: {
    boy: {
      title: 'What They Did to Octavius',
      text: () => 'You are on the base of a statue, holding on to a bronze foot, because the slave who walks you to school wanted to see too. The tribune Octavius is on the Rostra with his arms folded. The tribes are voting him out, one after another, and after each one Gracchus stops the count and goes over and says something to him, low, and puts his arms round him. Octavius cries. He shakes his head.\n\nThen it is the eighteenth tribe, and he is not a tribune any more, and a freedman has him by the clothes. He holds on to the platform. They pull. A slave of his gets in front of him, and somebody puts a thumb in the slave\'s eye. "Come down," says yours. "Come down off there now."',
      ways: [
        stat('Ask why the man who was winning was crying as well.', 'learning', 'Learning', '"Because they used to dine together," says the slave. He thinks about it as far as the Tuscan Street. "And because he knew that it was a good trick, and that anybody could do it now."'),
        stat('Stay up there until you have seen all of it.', 'intrigue', 'Intrigue', 'You see who shouted, and who only opened his mouth. You see two senators leave early, on different sides, by the same street.', 2),
        stat('Get down, and find the slave who was hurt.', 'stewardship', 'Stewardship', 'He is sitting on the steps of a shop with his hand over it. You give him your napkin, the one with the honey cake in it. He eats the cake. It is the first time you have ever seen anybody need something.'),
      ],
    },
    letter: {
      title: 'A Tribune Pulled Down',
      text: (s, c) => `The letter from ${fullName(from(s, c))} has been carried a long way inside somebody's shirt. "You will have heard that the land bill passed," he writes. "I want to tell you how. Octavius forbade it, and would not move, and Gracchus asked the people if they wanted a tribune who was against the people. I was standing near enough to see Octavius' face. They stopped at the seventeenth tribe to ask him again. He looked at the rich men, who were all together, by the temple, and I think that if they had not been looking back at him he would have given way.\n\n"They dragged him off by his clothes. I went home and could not eat. I cannot make out if I have seen something begin or something end. You are a long way off. What does it look like from there?"`,
      ways: [
        answer('Write that the people can take back what the people gave.', 'He writes again, and keeps the letter, and shows it, as you supposed he would.', 4, 'populares', 4),
        answer('Write that if a tribune can be voted out, nobody is safe behind one again.', 'It is copied, you hear, and has been read out at two dinners.', 4, 'optimates', 4),
        answer('Write that he should eat something, and stay at home on voting days.', 'He says that it is the only sensible thing that anybody has said to him this year.', 10),
      ],
    },
  },
  gr_capitol: {
    boy: {
      title: 'The Legs of the Benches',
      text: () => 'There is no school. You were told to stay inside the house door, and you are only just outside it. Men run down the street from the Capitol without their shoes. Then nobody. Then a very old senator comes by with his toga wound round his arm, quite slowly, and he is carrying the leg of a bench. It is a nice one, turned, with a little bronze foot. There is hair on the bronze.\n\nHe sees you, and changes it over to his other hand, away from you. "Go in, my boy," he says. "It is finished." After dark there are carts. They go down towards the river, all night, with cloth round the wheels.',
      ways: [
        stat('Lie awake and count the carts.', 'stewardship', 'Stewardship', 'You get to thirty-one before you fall asleep. In the morning you tell the number at table, and everybody stops eating. Nobody tells you that you are wrong.', 4),
        stat('Ask at breakfast who the old man was.', 'intrigue', 'Intrigue', 'They tell you his name. They tell you also that you did not see him. You learn both.', 2),
        stat('Go down to the bridge as soon as it is light.', 'martial', 'Martial', 'The river is brown and quick, and there is nothing in it. A woman is there already, looking at it. She has been there all night. She asks you how old you are, and then she tells you how old he was.', 5),
      ],
    },
    letter: {
      title: 'What Was in the River',
      text: (s, c) => `${fullName(from(s, c))} does not begin with the greeting. "They have killed Tiberius Gracchus. I am writing this the same night, and I am going to put down only what I saw. The consul would not do it. So the Pontifex Maximus pulled his toga over his head, as if he were going to sacrifice, and they went up after him, and people got out of the way because they were senators. That is what I keep seeing. They got out of the way. Then the senators broke up the benches.\n\n"No iron. Not one of the three hundred was killed with iron. His brother asked for the body, and was refused. I heard the carts. I am told that nobody will be charged. I should like to know what you would have done, and I should like you not to be kind about it."`,
      ways: [
        answer('Write that you would have stood with him.', 'It is an easy thing to write from here, and you both know that. He keeps it, all the same.', 6, 'populares', 5),
        answer('Write that a man who is taken for a king has been warned.', 'He does not answer for a long time. Others do.', -8, 'optimates', 5),
        answer('Write that you would have got out of the way.', '"Thank you," he writes. "So did I. I was on the third step."', 14),
      ],
    },
  },
  gg_aventine: {
    boy: {
      title: 'Its Weight in Gold',
      text: () => 'The bridge is shut, and you and some other boys are on the roof of the salt sheds, from which you can see it. There has been shouting on the Aventine since the morning, and then arrows, which make no noise from here at all. A man runs across the bridge. Two men stop in the middle of it to hold it for him. They hold it for quite a long time.\n\nLater a man called Septimuleius comes along the street under you with a pole. People are cheering him, and he waves with his free hand. The consul has promised to pay for that head by weight. One of the boys says that he took it home first and poured lead in it. He says it as if it were clever.',
      ways: [
        stat('Say that it is clever.', 'intrigue', 'Intrigue', 'Everybody laughs. You go on being the boy who said it for about a year.'),
        stat('Ask what the two on the bridge were called.', 'learning', 'Learning', 'Nobody knows. You ask at home, and you ask the schoolmaster. It takes you eleven days: Pomponius and Laetorius. You have never forgotten them.', 2),
        stat('Get down and go home by the back streets.', 'martial', 'Martial', 'There are Cretans at the corner, with their bows unstrung, eating figs. One of them gives you one. He is very polite. He has blood to the elbows.', 3),
      ],
    },
    letter: {
      title: 'Three Thousand',
      text: (s, c) => `"It was done under a decree," writes ${fullName(from(s, c))}, "which is new. The consuls were to see that the Republic took no harm. Opimius asked the House what that meant, and nobody would tell him, and so he decided. He had Cretan archers ready. One does not have Cretan archers by accident.\n\n"Gaius Gracchus died in a grove across the river, with one slave. Their mother has gone back to Misenum. I called on her. She talked about both of them as if they were men in a history, without crying, and she gave me a very good lunch. The widows are forbidden to wear black. They say three thousand; I do not know who counted. Opimius is going to build a temple to Concord."`,
      ways: [
        answer('Write to say that no decree is worth a citizen\'s trial.', 'You write it plainly, and sign it. It is the sort of letter that waits in a chest for the right year.', 5, 'populares', 5),
        answer('Write that Rome was a day from civil war, and Opimius ended it.', 'He replies that Opimius says that too, in nearly those words.', -5, 'optimates', 5),
        answer('Ask what she gave him for lunch.', 'Fish, he says, and eggs in some green sauce. He writes four pages about it. He had needed to write four pages about something.', 12),
      ],
    },
  },
  su_march: {
    boy: {
      title: 'Soldiers in the Street',
      text: () => 'You are on the roof with the women, and there is a heap of tiles up there, because everybody has carried some up. Down at the end of the street, inside the wall, where no soldier has ever been allowed to be, there are soldiers. They are not Gauls. They have ordinary faces. One of them looks like the man who brings the oil.\n\nThe first tile goes from the house opposite. Then all the roofs are throwing. The soldiers put up their shields, and then a man on a horse takes a torch from somebody and points at the houses with it, at the doors. The cook has a tile in her hands. She looks at him, and she puts it down again very gently, so that it does not make a noise.',
      ways: [
        stat('Throw yours.', 'martial', 'Martial', 'It breaks on the road a good way short. The man on the horse looks up along the roofs until he finds you, and laughs, and rides on. It was Sulla himself, they tell you later. You never do find out if that is true.', 3),
        stat('Put yours down as she did.', 'learning', 'Learning', 'You put it on top of hers. "That\'s right," says the cook. "Now we live here again."', 2),
        stat('Look at how they come up the street.', 'intrigue', 'Intrigue', 'Six go to a corner, and stop, and then six go past them to the next. It is quite simple. In half an hour the city has changed hands, and you have seen how it is done.'),
      ],
    },
    letter: {
      title: 'Inside the Walls',
      text: (s, c) => `${fullName(from(s, c))} writes from his farm, where he had not planned to be. "A Roman consul has taken Rome. I say it over to see if it will turn into sense. His officers would not do it. Every one of them but a quaestor went home; it was the men who came, because they had been told that other men would get the war, and the loot of it. We threw roof tiles at them. I threw one, at my age. Then he told them to use fire-arrows, and we stopped.\n\n"He is being very correct. He has had some looters flogged on the Sacred Way. There are twelve men whom anyone may kill, and old Marius is one of them, who saved us from the Cimbri. Only one man in the Senate would not vote for it, and that was old Scaevola the Augur, who can hardly stand, and whose granddaughter is married to Marius' son. I voted."`,
      ways: [
        answer('Write that Sulla was consul, and the command was his by law.', 'It is a lawyer\'s letter. It will do you no harm where Sulla\'s friends are reading other people\'s letters.', -2, 'optimates', 6),
        answer('Write that whoever does it next will find it easier.', '"That is what the old man said," he writes. "He said it to me on the steps, afterwards. I told him to keep his voice down."', 8, 'populares', 4),
        answer('Write that anybody would have voted.', 'He thanks you. He says that he has tried saying it to himself, and that it is better in somebody else\'s hand.', 12),
      ],
    },
  },
  su_lists: {
    boy: {
      title: 'The White Boards',
      text: () => 'There are white boards up in the Forum, and there is a crowd in front of them, and nobody in it is talking. The slave who walks you to school cannot read. He has always said that he can. He bends down. "Tell me if you see a name we know," he says.\n\nYou do it with your finger, the way you learned. They are ordinary names. Some are the fathers of boys. A man near you is doing the same thing, and he gets to a place and stops, and he says out loud, quite surprised, "It is my house at Alba. I am killed for my house at Alba." He turns round to go, and does not go, because people are looking at him now, and working it out.',
      ways: [
        stat('Read it to the end, for the slave.', 'learning', 'Learning', 'There are eighty, and tomorrow there will be more. There is one name you know. You read it out in the same voice as the others, and only his hand moves.', 4),
        stat('Point down the street, and shout that someone is coming.', 'intrigue', 'Intrigue', 'Everybody looks. It does not take long, but when they look back there is only a gap where he was. The slave does not say anything until you are home. Then he says, "Don\'t ever do that again," and gives you his own share of the cheese.', 5),
        stat('Say that you do not see anyone.', 'oratory', 'Oratory', 'You say it well. You have never lied to him before, and he believes you, and he finds out the same evening. He tells you that it was kindly meant.', 2),
      ],
    },
    letter: {
      title: 'A Copy of the List',
      text: (s, c) => `There is no letter in it, only the list, copied small, on both sides. It takes you a moment to know the hand. It is ${fullName(from(s, c))}'s. Twelve thousand denarii for each head, it says at the top; a slave who brings one gets his freedom as well; whoever hides a man on it is on it. The sons may not stand for office, or the sons' sons.\n\nYou go down it as you suppose everybody has. You shared a tent with one of them. One owes you money. In the margin near the end, very small, he has written: "Not me. Not you. I look every morning. They put up new ones at dawn."`,
      ways: [
        { label: 'Send money for those who are hiding.', cost: 3000, hint: () => '−3,000 denarii; his opinion +15; −5 standing with the Optimates if it is known, and it will be', effect: (s, c) => { const p = from(s, c); if (p) addOpinion(p, 15, 'You sent money for the hunted'); return fx.join('It goes in a crate of salt fish, with no name on it. Two men get to Spain with it, and one to Africa, and one bought a slave\'s silence with it, for a week. (His opinion +15)', fx.money(s, -3000), fx.standing(s, 'optimates', -5)); } },
        answer('Write a letter that anybody might read, praising the return of order.', 'He understands who it is for. So does the man who opens it on the way.', -3, 'optimates', 6),
        quiet('Burn it, and answer nothing.', 'You burn it in the lamp. You have already learned most of it by heart, without meaning to.'),
      ],
    },
  },
  id_ides: {
    boy: {
      title: 'A Litter With One Arm',
      text: () => 'Everything is running. Doors are banging the whole length of the street, and a man goes by with a tray of sausages, still on his head, still hot, running. Somebody has shouted "Run! Bolt the doors!" and nobody has said why. Then it is empty, and you are the only thing in it, behind a fountain.\n\nThree slaves come down the middle of the road with a litter. There should be four, and it goes crooked. The curtains have been pulled, but not all the way, and an arm hangs out and swings with the walking. It has a purple stripe, and a ring. One of the slaves is about your age. "Which way is the Sacred Way?" he says. He is crying so much that he cannot see the street.',
      ways: [
        stat('Take the fourth pole.', 'martial', 'Martial', 'It is much heavier than you thought. You go with them the whole way, to his own door. A woman opens it, and there is a noise in there that you will hear again at other times in your life. Nobody ever asks who the fourth boy was.', 4),
        stat('Tell him the way, and walk in front.', 'oratory', 'Oratory', '"Make way," you call out, because somebody ought to, and there is nobody there to make it. Behind the shutters, all the way along, people hear a child\'s voice calling to make way for Caesar.', 3),
        stat('Stay where you are, and look at the arm.', 'learning', 'Learning', 'You notice that the ring is loose. He had got thin. You will read forty accounts of this day, and not one of them has it.', 2),
      ],
    },
    letter: {
      title: 'The Ides',
      text: (s, c) => `"I was in the hall," writes ${fullName(from(s, c))}. "I was as far from him as your door is from your table. I thought that they were petitioning him. Then Casca hit him, and it was a bad blow, and he said, 'Casca, what are you doing?' as you would to a man who has trodden on your foot. There were so many of them that they cut each other. We sat there. Six hundred of us, I should think, and only two got up to help him, and I was not one.\n\n"When he saw how it was, he pulled his toga up over his face, and pulled the lower part down, to fall decently. Then Brutus wanted to make a speech, and turned round, and there was nobody left. I was in the street by then. I had lost a shoe. They keep telling us that we are free."`,
      ways: [
        answer('Write that they have freed Rome, and you would have held a cloak for them.', 'It is a dangerous letter for about two years, and then it is a different kind of dangerous.', -2, 'optimates', 6),
        answer('Write that he spared every one of them, once.', '"Yes," he answers. "I counted. I could do it from where I was sitting."', 5, 'populares', 6),
        answer('Ask him if he ever got the shoe back.', 'He did. A boy brought it, and wanted a denarius for it. He says that he laughed till he had to sit down, and then it stopped being laughing.', 12),
      ],
    },
  },
  han_mourning: {
    boy: {
      title: 'Nobody at the Gate',
      text: () => 'They have told the women not to go out, because of the noise. So it comes from inside the houses, all down the hill, on both sides, as if the street were humming. You have been sent to the gate because you are small and nobody minds you. If a horseman comes in, you are to look at his face, and run home and say what sort of face it was.\n\nThere are forty other boys there, sent for the same thing. You all know which of you has whom in the army. You have been there since it was light. When the first one comes he is not even hurried. He is walking the horse. He looks at all of you, along the row, and he takes his helmet off, and it seems that he cannot find the place to start.',
      ways: [
        stat('Ask him, since nobody else will.', 'oratory', 'Oratory', '"All of them," he says. You say, all of which? "No," he says, "all of them." You have it to carry home, and you say it over the whole way so as to get it right.', 5),
        stat('Run home, and say what sort of face it was.', 'martial', 'Martial', 'You cannot find a word for it, so you make the face. Nobody at home ever forgets that. They still ask you not to.', 4),
        stat('Stay with the boys.', 'stewardship', 'Stewardship', 'You go home with each of them in turn, and wait outside, and then on to the next. By dark there are nine of you who do everything together. You are never quite friends, afterwards. It is more than that and not so comfortable.', 3),
      ],
    },
    letter: {
      title: 'The Rings',
      text: (s, c) => `It is short, for ${shortName(from(s, c))}. "You will have the numbers by now, and they are true. A cousin of mine who got away saw them collecting the rings off the fingers, the gold ones, ours, into a corn measure. He says that it was full, and that they started another.\n\n"I want to tell you something else. Nobody here has said the word 'terms'. I keep waiting for it. A man came from Hannibal, and they sent a lictor to tell him to be off our land by dark. They have been up to the temples, and taken down the old Gaulish shields that our grandfathers hung there, to give to boys of seventeen. I think that they are all mad. I have never been so proud of anything in my life. How many men have you there?"`,
      ways: [
        answer('Write down exactly how many, and that they are his if the Senate wants them.', 'It is read in the House, he tells you. They wrote the number down. They are writing down every number.', 8, 'optimates', 4),
        answer('Ask the names of the dead.', 'He sends them, those he is sure of. It takes both sides of three sheets. You knew eleven.', 8),
        answer('Send him your second sword, for one of the boys.', 'It went to a butcher\'s son from the Subura, he tells you, who has cut a notch in it so as to know it again. He read your letter aloud to them.', 6, 'populares', 4),
      ],
    },
  },
  su_capitol: {
    boy: {
      title: 'The Roof of Jupiter',
      text: () => 'They wake you to see it, because you will be asked about it when you are old. The Capitol is on fire. It does not look like a house burning. It has caught inside, among the cedar and the old oil and four hundred years of wax, and the light is coming out between the columns, very straight, as if somebody had left a lamp on in there.\n\nThe gilded tiles begin to go, and they do not fall, they run. Nobody is shouting. There is a war, but it is not here tonight; a watchman let a lamp go out or did not let it go out. The books of the Sibyl are under that floor, in a stone chest, and in them is everything that is going to happen. "Well," says someone old behind you, "now we shall just have to see."',
      ways: [
        stat('Ask what was in the books.', 'learning', 'Learning', 'Nobody knows. It turns out that ten men at a time were allowed to see them, and that they had never agreed.'),
        stat('Watch the men who are watching.', 'intrigue', 'Intrigue', 'Half of them are looking at the fire. The other half are looking to see who looks pleased.'),
        stat('Get as near as you can.', 'martial', 'Martial', 'You bring home a drop of gold the size of a lentil, set hard on a piece of tile. You will have it all your life.', 2),
      ],
    },
    letter: {
      title: 'Jupiter\'s House',
      text: (s, c) => `"Jupiter's house is burned," writes ${fullName(from(s, c))}. "The whole of it, in one night, with the Sibyl's books. Nobody did it. That is what is so hard to bear; people have been going round for days trying to find someone who did it. It is said that it was the consul Carbo, and that it was Sulla's men, and it is said by the same people.\n\n"I went up the next day. The three doors were standing there with no wall to them. The bases of the statues were too hot to touch. They want to build it again just the same, and the priests say that the god does not mind if it is taller. And Sulla is in Campania, with the five legions he landed at Brundisium. I put that at the end because I did not know how to begin with it."`,
      ways: [
        { label: 'Send money for the rebuilding.', cost: 2000, hint: () => '−2,000 denarii; dignitas +3; his opinion +5', effect: (s, c) => { const p = from(s, c); if (p) addOpinion(p, 5, 'You gave to the temple from abroad'); return fx.join('Yours is the first that comes from outside Italy, and it is written up on a board, with your name spelled wrong. (His opinion +5)', fx.money(s, -2000), fx.dignitas(s, 3)); } },
        answer('Ask how many men Sulla has, and who has gone to him.', 'He sends you a list of who has gone to him. He has not marked which of them he thinks is right.', 4),
        quiet('Keep the letter by you, and wait.', 'You read it again on some nights, always from the end.'),
      ],
    },
  },
};

// ————— Rome under Tiberius (R563): engine/tiberiana.ts has the grown man's days and the sources —————
Object.assign(DAYS, {
  tib_ashes: {
    boy: {
      title: 'Whose Children They Were',
      text: () => 'You have been allowed to stay up. The Field of Mars is all torches, and you are on your uncle\'s shoulders, though you are too big for it and he has said so twice. A jar goes past. In it is Germanicus, who beat the Germans, and whom you saw once in a chariot with his children packed in round him. After it comes a lady, by herself, very straight. She has two of them with her. One is a boy of seven in little army boots.\n\nHe is crying, with his mouth open, not like someone who is sad. It is how you cry when you want to go to bed. All round you grown men are crying as well. The boy sees you, up there above the heads. He looks at you, and stops, and puts out his tongue.',
      ways: [
        stat('Put yours out.', 'intrigue', 'Intrigue', 'He is delighted. He does it again. His mother does not turn round; she only puts out her hand, and he takes it, and has an ordinary face by the time that he gets to the soldiers.'),
        stat('Ask your uncle who did it.', 'learning', 'Learning', '"Did what?" says your uncle. All the men who are nearest go quiet, to hear what he will tell you. "He was ill," your uncle says loudly. He takes you down from his shoulders soon after that.', 2),
        stat('Look at how the soldiers carry the jar.', 'martial', 'Martial', 'There are eight of them, all officers, in step. When one is tired he taps the pole twice, and another comes in under it without the jar moving at all. You practise it for a week with a cushion.'),
      ],
    },
    letter: {
      title: 'No Masks and No Bier',
      text: (s: GameState, c: Ctx) => `"You will have been in mourning there too," writes ${fullName(from(s, c))}. "Here the shops shut before anyone had told them to. She landed at Brundisium with the jar in her own arms, and the Guard carried it the rest of the way, and last night we put him in the tomb of Augustus. I had a torch. Everyone had a torch.\n\n"When his own father died, Augustus went as far as Ticinum in the middle of winter to meet the body, and walked in with it. An old man next to me kept saying that. Caesar was at home. His mother was at home. There were no masks. It was given out today that great men have died before, and that people should go back to work, and that it will soon be the Megalesian Games. They are saying one name everywhere, and it is Piso. What do they say where you are?"`,
      ways: [
        answer('Write that they say the same, and that you do not know if it is true.', 'He writes that you are the first person to tell him so, and that he had begun to think it was only himself.', 8),
        answer('Write that Germanicus was the best of them, and everyone knows it.', 'It is passed from hand to hand. By the time it has gone round the city it has been improved.', 4, 'populares', 4),
        answer('Write that Caesar has a right to weep indoors.', 'He supposes so. He shows it to someone who is glad to have it.', -3, 'optimates', 4),
      ],
    },
  },
  tib_piso: {
    boy: {
      title: 'Eleven Boys and a Consul',
      text: () => 'There is a man made of stone coming up the street on his back, in a toga, with a rope round his neck, and about eleven boys have got hold of the feet to help. One of them is from your school. "It\'s Piso!" he shouts. "Come and push!" You are supposed to be buying lamp oil.\n\nThey get him as far as the Gemonian Steps. A cobbler shows you all where to hit. Then somebody shouts "Guard!", and the grown men are gone, all of them at once, like water out of a bath. There are eleven boys left, and a consul. The officer has a list. He looks at the list, and at the consul, and at the boys. "Which of you," he says, "has got the ear?"',
      ways: [
        stat('Give him the ear.', 'stewardship', 'Stewardship', 'He thanks you, and writes it down: one ear. You ask what will happen to it. He says that a mason will put it back tonight, and that in his opinion they will be taking it off again by the summer.'),
        stat('Say that a big boy ran off with it.', 'intrigue', 'Intrigue', '"Which way?" says the officer. You point. He looks at your other hand, which is behind your back, and he sighs, and goes the way that you pointed. You still have it.', 2),
        stat('Ask him what Piso did.', 'learning', 'Learning', '"That is what they are finding out," says the officer. "They are doing it over there, with the doors shut." He has children of his own, probably. He helps you find the lid of your oil jar.'),
      ],
    },
    letter: {
      title: 'The Sword on the Floor',
      text: (s: GameState, c: Ctx) => `${fullName(from(s, c))} writes small, to get it all in. "Piso is dead. They could not prove the poison, and they could prove everything else, and he saw that Tiberius sat there without pity and without anger, shut up tight, and that seems to have been what finished him. He went home in a litter. He wrote for some time, sealed it, and gave it to a freedman. He had his bath. His wife left the room late, and he had the door shut, and in the morning his throat was cut and there was a sword on the floor.\n\n"You will hear that he used to have a paper with him, with Caesar's orders in it, and that he was going to read it to the Senate, and was talked out of it. I have met four people who have seen this paper. None of them saw what was in it. She has been let off, by the way. She is a friend of Caesar's mother."`,
      ways: [
        answer('Ask him who the four people are.', 'He sends you the names. He has thought about it since, he says, and it is three.', 5),
        answer('Write that a man who fights his way into a province knows how it ends.', 'It is a sound letter, and he says so, and shows it to sound people.', 2, 'optimates', 5),
        quiet('Do not answer that one.', 'You burn it, and then you write to him about the harvest. He understands. His next is about the harvest too.'),
      ],
    },
  },
  tib_masks: {
    boy: {
      title: 'The Kings of Alba',
      text: () => 'Behind the Forum there is a street full of dead men having a rest. They are lined up along a wall in old-fashioned clothes, with their faces pushed up on top of their heads, and underneath they have other faces, hot ones. One is eating an onion. Your slave says that they are the ancestors of Drusus, Caesar\'s son, and that the one with the onion was king of Alba before there was a Rome.\n\nThe king sees you staring. He pulls his face down. It is yellow, and quite calm, and it bends over until it is close to yours. The breath that comes out of it is onion. "Boy," it says, in a very deep voice, "have you done your lessons?"',
      ways: [
        stat('Ask him what it was like, before there was a Rome.', 'learning', 'Learning', 'The king thinks about it. "Quieter," he says. Then somebody blows a horn, and they all pull down their faces and stop being anybody, and walk off, in step, to be sorry about Drusus.'),
        stat('Say yes.', 'intrigue', 'Intrigue', '"He\'s lying," says the king to the king behind him, "but he has got a good straight look with it." They all find this very funny. You remember it, the look, for later.'),
        stat('Ask to try it on.', 'martial', 'Martial', 'It is heavy, and it smells of wax, and you cannot see your feet. You stand as he shows you. An old woman across the street, who has not seen how it was done, bows her head to you. You give it back rather quickly.', 2),
      ],
    },
    letter: {
      title: 'What He Said about Hector',
      text: (s: GameState, c: Ctx) => `"Drusus had been ill for so long that people had got used to it," writes ${fullName(from(s, c))}, "and now he is dead. Tiberius came to the Senate on every day of it, and on the day after. He told us that some men look for comfort in weeping, and that he looked for it in the business of the state. Then we went on to the business of the state. I found that I could not look at him.\n\n"He gave the speech himself, dry-eyed, with a cloth hung up between him and the body, because he is a priest. And there has been an embassy from Troy, of all places, to say how sorry they were. They got here late. He thanked them. He said that he was sorry for them too, for having lost so excellent a citizen as Hector. No one knew whether it was allowed to laugh. Sejanus laughed, so then we did."`,
      ways: [
        answer('Write that you laughed, a long way off, by yourself.', 'He is relieved. He had been wondering for a month if there was something wrong with him.', 10),
        answer('Write that a man who can work the day after is the man to have there.', 'He reads that part to some people who will mention it to other people.', 2, 'optimates', 4),
        answer('Ask him why he tells you what Sejanus did.', 'He does not say anything about it in his answer. He says that he has moved his writing desk away from the window.', 5),
      ],
    },
  },
  tib_letter: {
    boy: {
      title: 'What Came Off the Horse',
      text: () => 'This morning there was a man on a horse at the end of your street, in bronze, and you had to kiss your hand to him whenever you went by. His name was Sejanus. It is the afternoon now, and he is lying in the road, and the horse is still up there with a pair of legs on it. The cook is hitting him with a ladle. She has never met him. "Take that," she says.\n\nYour schoolmaster is there. On the prefect\'s birthday he made you all learn sixty lines about him by heart. He has got hold of your arm. His hand is wet. "Which boys still remember the poem?" he says. "You do, don\'t you. You were always very quick." He is smiling in a way that you have not seen before.',
      ways: [
        stat('Say that you have forgotten it.', 'intrigue', 'Intrigue', '"Good boy," he says. "Good. All of it?" You say that you never knew it. He gives you a coin. You have it still, the poem, and find to your annoyance that you will have it all your life.'),
        stat('Say the first line.', 'oratory', 'Oratory', 'He claps his hand over your mouth. Three people have turned round. "Minerva," he says to them. "It is about Minerva." Next day you all learn another one, and it is, and it scans in the same places.', 3),
        stat('Ask him whom we kiss our hands to now.', 'learning', 'Learning', 'He opens his mouth. You can see him look for it. It is the only time you ever ask him something that he truly does not know. "Keep them in your tunic for a few days," he says.'),
      ],
    },
    letter: {
      title: 'From Dawn until the Evening',
      text: (s: GameState, c: Ctx) => `The writing of ${shortName(from(s, c))} goes up and down. "At dawn we were pushing each other out of the way to walk beside him. There was a letter from Capri, and we thought that it was going to make him Caesar's partner. It took a very long time to read. He sat there, and it went about and about, and came a little nearer each time. When Regulus told him to stand up he did not know that it meant him.\n\n"He was led out through the same people. They were hitting him by then. In the evening we met again, next to the prison, and no soldiers came to help him, and so we voted. It was all over before the lamps were lit. I have been trying to remember if I ever wrote to you about him. If I did, will you look? I do not mean anything by it. I only wonder if you would look."`,
      ways: [
        answer('Send him back his letters, all of them, without a word.', 'He never mentions it. For the rest of his life he gets up when you come into a room.', 18),
        answer('Write that you have looked, and that there is nothing.', 'It is not quite true. You put the two that there are into the fire with your own hand.', 12),
        answer('Write that Caesar has saved the state, and that you always thought so.', 'You make three copies. It is that kind of letter, and that kind of year.', -4, 'optimates', 5),
      ],
    },
  },
} satisfies Record<string, Day>);

const told = (c: Ctx): Told => { const d = DAYS[String(c.day)] ?? DAYS.gr_capitol; return (c.way === 'letter' ? d.letter : d.boy)!; };
const EV: Record<string, EventDef> = {
  day_told: {
    id: 'day_told', image: '👁', title: (_s, c) => told(c).title,
    valid: (s, c) => c.way !== 'letter' || !!from(s, c),
    text: (s, c) => told(c).text(s, c),
    options: [0, 1, 2].map((i) => ({
      label: ['Look on.', 'Look away.', 'Remember it.'][i], labelFn: (_s: GameState, c: Ctx) => told(c).ways[i].label,
      blocked: (s: GameState, c: Ctx) => { const m = told(c).ways[i].cost ?? 0; return s.player.money < m ? `You need ${m.toLocaleString()} denarii.` : null; },
      hint: (s: GameState, c: Ctx) => told(c).ways[i].hint(s, c), effect: (s: GameState, c: Ctx) => told(c).ways[i].effect(s, c),
    })),
  },
};
Object.assign(EVENTS, EV);
export { daysMonthly, tellDay } from './dayTell';
