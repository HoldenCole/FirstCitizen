// More voices of the best-known men, and of two great houses of the fourth century that data/contemporaries.ts does not
// name one by one (R541c). The rules are those of data/voices.ts: a recorded saying only where the note names its place,
// the rest in his manner; years bound each scene.
import type { GameState, Person } from '../engine/types';
import type { VoiceScene } from './voices';

const held = (o: string) => (_s: GameState, p: Person) => p.offices.some((x) => x.office === o);
const purple = (s: GameState, p: Person) => p.id === s.princepsId;
const private_ = (s: GameState, p: Person) => p.id !== s.princepsId;

export const VOICES_MORE: VoiceScene[] = [
  // Livy 22.29-30, Plutarch, Fabius 13: Minucius, saved by him, called him father before both armies
  { who: ['fabius'], from: -216, to: -214,
    open: 'Quintus Fabius is having his supper, which is beans. "Minucius had half my army," he says. "The people voted it to him, because he had won a skirmish. I took him his half myself. Then he went down into the plain with it, and Hannibal had men in every hollow." He eats three beans. "I came down off my hill. It was the only time that they ever saw me hurry."',
    one: [
      ['"You might have let him learn."', '"He had learned by the time that I could see him. There were fifteen thousand others down there who had not voted for anything."', 2],
      ['"What did he say to you after that?"', '"He called me father, in front of both armies. I have been called a good many things since." He looks for the salt. "I did not know where to put my hands."', 4],
      ['"It must have been sweet to be right."', '"It was not," says Fabius. "I have been right three times now, and there was a field full of dead men at the end of each. I should like to be wrong once, and go home."', 0],
    ],
    ask: 'He pushes the dish across to you. "Eat. You go about among the young men. If I sent you down with an army tomorrow, and he ran away from you, what would you do?"',
    two: [
      ['"Sit down, and count the hills."', 'He almost smiles. The wart goes up by the width of a bean. "Come to me on the Nones," he says. "Bring a cloak. It is cold where I like to sit."', 5],
      ['"Follow him."', '"Yes," he says kindly. "They all do. He runs very well."', -1],
      ['"Ask what you would do."', '"I shall not be there," says Fabius. "That is what I lie awake over. Finish the beans."', 2],
    ] },
  // Livy 24.44, Plutarch, Fabius 24: his son, consul in 213 BC, made him get down from his horse
  { who: ['fabius'], from: -213, to: -211,
    open: '"My son is consul," says Quintus Fabius, "and I went to his camp as his legate. He came out to meet me with twelve lictors. I stayed on my horse. I rode past eleven of them, and they are good lads, and looked at their feet. Then my son told the last one to do his duty; and I was told to get down." He has put his cup aside. He wants you to see how it was.',
    one: [
      ['"Were you angry?"', '"I got off faster than I have for twenty years. I said to him: I wished to know if you knew that you are consul." His eyes are wet, and he does not trouble to hide it.', 5],
      ['"He might have looked away, for his father."', '"So he might. And next day some other man\'s father would have ridden by. That is how one loses an army, by looking at one\'s feet."', 1],
      ['"What did the lictors say?"', '"Nothing. But I am told that they have asked to stay with him."', 3],
    ],
    ask: '"I have buried other sons\' fathers," he says, "and now I read the lists every morning like everybody else. Tell me. Is it better to have a son who is safe, or one who is of some use?"',
    two: [
      ['"You have answered it. You got down."', 'He takes your hand in both of his, which are dry and very strong, and holds it for as long as it takes him to be sure of his voice.', 5],
      ['"Safe. I would not tell him so."', '"No," says the Delayer. "One does not tell them so. One gets down from the horse."', 4],
      ['"Of use. There will be time to be safe."', '"There are fifty thousand at Cannae who were told that," he says. But he does not say that you are wrong.', 1],
    ] },
  // Cicero, letters to Atticus 4.1: his reception at Brundisium and Rome; On his House: the shrine on his ground
  { who: ['cicero'], from: -56, to: -53, when: held('consul'),
    open: '"From Brundisium to the Capena Gate," says Marcus Cicero, "there was not a town that did not come out to me. Italy carried me home on her shoulders. I have said that in the House, and I shall say it again." He leads you to the window. "And that is where I live. They had pulled it down. There was a statue of Liberty in my dining room, until the pontiffs had her taken away. She came from a tomb in Greece, and she was not that sort of girl."',
    one: [
      ['"You have come home. The bricks can be laid again."', '"By next winter. They have valued it, and they valued it low. The same men who clipped my wings do not care to see the feathers grow." He is pleased with that, and says it over to himself.', 4],
      ['"Did you really think that they had forgotten you?"', '"For a year and a half I thought of nothing else," he says. "I wrote letters that I hope have been burnt. I was not brave. I would sooner that you had it from me."', 4],
      ['"Clodius says that you wept."', '"I did," says Cicero. "I have eyes. I shall weep all over him, one of these days, in the best prose that he has ever heard."', 1],
    ],
    ask: '"I shall tell you what I have learned," he says, "though it does me no credit. One man alone is nothing. I had thought that it was enough to have been right. Now three gentlemen have very civilly let me know what I think. Would you say it for them?"',
    two: [
      ['"I would say it, and write something else at night."', 'He looks round at his books. "I have begun," he says. "It is about the best state of a commonwealth. It is set a good while ago. Everybody in it is dead."', 5],
      ['"No."', '"No," says Cicero. "That is what Cato says. He has no debts and no brother." He sees you to the door himself, and he is very gentle about it.', 1, 'blunt'],
      ['"If they asked politely."', '"Caesar asks beautifully," he says. "That is what is so terrible. I find myself looking forward to his letters."', 3, 'know'],
    ] },
  // Cicero, to Atticus 12 (Astura, spring 45 BC) and the letters to Varro, Paetus: books, the dead daughter, dinners
  { who: ['cicero'], from: -45, to: -44, when: (s, p) => held('consul')(s, p) && (s.year === -45 ? s.month >= 2 : s.month <= 1),
    open: 'There are rolls on both chairs, and Marcus Cicero has to move one before you can sit. "I am putting the whole of philosophy into Latin," he says. "They tell me that it cannot be done. We have no word for this, and no word for that. I have made some. I have made up the word for \'quality\', this morning, before breakfast. One must do something. The Forum is shut to me, and the nights are too long."',
    one: [
      ['"Does it help?"', '"With Caesar, yes. With the other thing, no." The other thing is his daughter. "I have read everything that anybody has written on grief," he says. "And then I wrote one myself, which nobody has ever done before me. It is all true. It does nothing."', 5],
      ['"It will be read when the Forum is grass."', '"Do you think so?" It is quite the old voice. "They will learn it at school, I suppose, and hate me." He seems to find it very agreeable.', 5],
      ['"They want you in the House, not in the library."', '"To say what? He has pardoned me. Do you know what it is to sit still and be forgiven?"', 0],
    ],
    ask: '"You still go about," he says. "I dine out with Caesar\'s friends. I teach them to speak, and they teach me to eat. Tell me something, as you would tell it to a stranger. Did I leave the ship too late, or did I get off it too soon?"',
    two: [
      ['"You were on the right one. It sank."', 'He is silent, and that is a rare thing. "I shall put that in," he says after a while. "I will give it to Brutus to say."', 5],
      ['"Too late. You should have come home before Pharsalus."', '"I know. I made jokes in Pompey\'s camp, and nobody laughed. I should have understood from that."', 2],
      ['"You are asking the wrong question. What will you do next?"', 'He puts his finger on his lips, and then he points with it at the door, and then he smiles. He looks thirty years old.', 4, 'know'],
    ] },
  // Tacitus, Histories 1.8, 2.51; Pliny, Letters 6.10, 9.19: he refused the purple; his answer to Cluvius; the epitaph
  { who: ['verginius'], from: 69, to: 95, when: private_,
    open: '"They wish to know about the purple," says Verginius Rufus. "Everyone who comes here does. They look at my shoulders as if it might have left a mark. The soldiers offered it, and I said that it was for the Senate to give. They offered it again, and I went out by the back." He is mending a trellis, and does it very neatly. "It is not a long story. One says no."',
    one: [
      ['"Did you not want it?"', '"For as long as it takes to turn round," he says. "I had seen the man who had it. And I thought about my father, who was a knight from Milan, and would have asked me what I was wearing."', 4],
      ['"You might have been a better one than those we got."', '"So I am told, mostly by people who would have had provinces from me." He ties the knot. "I had an army for one afternoon that would have done anything I said. I hope that no one ever finds out what is in him at such a time."', 2],
      ['"The soldiers cannot have thanked you."', '"They came to kill me for it, twice," says Verginius. "It is a thing that hurts their feelings."', 3],
    ],
    ask: '"I have written my own epitaph," he says. "It is two lines. It says that when Vindex was beaten I claimed the empire not for myself, but for my country. A man came to me who writes history. He said: you will have to forgive me if you find things in my book that you do not like. What would you have answered him?"',
    two: [
      ['"That it was done so that he could write what he liked."', 'He puts down the string. "Now, that is what I did say to him," says the old man. "In almost those words. Sit down. No, not there. In the sun."', 6],
      ['"That he should come and mend a trellis first."', 'He laughs without making any noise. "He would have mended it in three books," he says.', 4],
      ['"That I should like to read it before the others do."', '"One always would," he says. "One ought not to."', 0],
    ] },
  // Pliny, Letters 2.1: consul for the third time in AD 97, he fell while rehearsing his speech of thanks; he spoke of death calmly
  { who: ['verginius'], from: 97, to: 97, when: private_,
    open: 'Verginius Rufus is eighty-three, and there is a book beside him that is as thick as his arm. "They have made me consul again," he says. "I have outlived the people who minded. I am to thank Caesar, and I am learning how to stand while I do it. This is the speech. It is too heavy for me. I told them that it had too many adjectives in it."',
    one: [
      ['"Let somebody hold the book."', '"There is a young man, a neighbour of mine from the lakes, who has offered. I was his guardian. He would hold it very well, and tell everybody." He is fond of him; you can hear it.', 3],
      ['"Read it sitting down. Who is going to object?"', '"I should," says Verginius. "I have stood up to four emperors. I will not sit down to the one whom I like."', 4],
      ['"Leave out the adjectives."', '"Then it is one line," he says. "Thank you, Caesar, and be careful. I think that he would prefer it."', 5],
    ],
    ask: '"I might have been where he is, you know," he says after a time. "Thirty years ago. I would be dead, and there would be a hole in the wall where my face was. As it is I have had thirty years of figs. Would you say that I was brave, or that I was lazy?"',
    two: [
      ['"Brave, and then you were allowed to be lazy."', '"That is how I should like to have it," he says. "In that order." He shuts his eyes in the sun, and you go out on your toes.', 6],
      ['"You knew what it cost."', '"I could count," says the old man. "It is not a common gift among generals."', 4],
      ['"I would say that the figs decided it."', '"There was a tree at Mainz," he says. "It never ripened. You may be right."', 3],
    ] },
  // Martial 8.70, 9.26: a quiet man and a poet, whom Nero called the Tibullus of the age; statue in the Palace after AD 65
  { who: ['nerva'], from: 66, to: 95, when: private_,
    open: '"You will have some of the wine," says Cocceius Nerva. "I shall look on. My stomach is a republican, and turns everything out." He speaks low, so that you have to lean forward. "People ask me how one gets on under so many of them. I say that I am a lawyer\'s grandson, and that I write short poems. It is quite true. Nobody has ever been afraid of a man who writes short poems."',
    one: [
      ['"They put up your statue in the Palace."', '"They did," he says. The low voice stops. "That was for a year in which other people had funerals. I go round by the other passage." He does not look at you, and he pours you more wine.', 3, 'know'],
      ['"May one hear a poem?"', 'He gives you four lines about a dove. They are very good, and there is absolutely nothing in them. He watches you find that out.', 4],
      ['"One might call it being careful."', '"One might," he says pleasantly. "One might call it by other names, too. I have done so, at night. You are young, and you will need that sort of word yourself."', 1],
    ],
    ask: 'He turns his cup round by its foot. "I am asked to dinner by everybody," he says, "because I never say anything. It is a kind of fame. If you had to sit next to a man at table whom you knew to have ruined eleven families, what would you talk to him about?"',
    two: [
      ['"The fish."', '"The fish," says Nerva. "I always do. I have talked about more fish than any man alive." He seems very tired.', 2],
      ['"The families."', '"Would you?" He looks at you for some time with real curiosity. "There was a man who did that," he says. "I voted with the others."', 3, 'know'],
      ['"I should be sick, and go home."', '"I am often sick," he says. "It is the most honest thing about me."', 5],
    ] },
  // Dio 68.3 (nothing done that would keep him from laying the power down safely); Pliny, Letters 4.22 (Mauricus' answer at his table)
  { who: ['nerva'], from: 96, to: 97, when: purple,
    open: 'The new Caesar receives you in the smallest room there is. "The other ones echo," he says. He is wrapped in two cloaks. "We had a dinner last night, and we came to speak of old Catullus, the blind one, who used to give the opinions that killed people. I said: what would have happened to him, I wonder, if he were living now? And Junius Mauricus said: he would be dining with us."',
    one: [
      ['"What did you do?"', '"I passed him the bread," says Nerva. "He was right. I looked down my own couch, and there was one of them leaning on my arm. I have let the exiles come home, and I have not had the courage to send the others out."', 4],
      ['"He should not have said it to Caesar."', '"He had been three years on an island for not saying it to Caesar. I do not want them to begin that again." It is the first time that you have heard him raise his voice.', -1],
      ['"It is a good sign that he could."', '"That is what I told myself, in bed," he says. His hands are quite blue. "It was a good sign. I wish that I had not known the answer."', 5],
    ],
    ask: '"I have done nothing," he says, "that would prevent me from laying this down tomorrow, and living safely at home. I have gone through it all, act by act. Do you think that they will let me?"',
    two: [
      ['"Not the soldiers."', '"No," says Caesar. "They want the names of the men who did it. I have offered them my neck instead. They looked at it, and were not interested." He draws up the cloak.', 3, 'know'],
      ['"Choose somebody whom they are afraid of, and love him like a son."', 'He looks up quite quickly, and then at the door, and then he begins to talk to you about fish. But at the end he keeps hold of your sleeve for a moment.', 5],
      ['"You are the first who has asked it."', '"Then it was worth being cold for a year," says Nerva.', 4],
    ] },
];

/** Two houses of Rome in the age of Constantine, known by name and not by one man (data/names.ts has them as houses). */
export const VOICES_NAMED: (VoiceScene & { named: (p: Person) => boolean })[] = [
  // the Ceionii: prefects of the City again and again under Maxentius and Constantine, and keepers of the old rites
  { who: [], named: (p) => p.nomen === 'Ceionius', from: 312, to: 370,
    open: '"The prefecture of the City is not an office," says your host. He is a Ceionius, and has had it from his cradle, as other children have the measles. "It is a kitchen. There are a million of them, and they want bread by the second hour, pork in the winter, and a lion at the New Year. My people have cooked for them under one emperor who was a usurper, and under the next one who said so. The pork was the same."',
    one: [
      ['"And neither of them held it against you?"', '"One holds nothing against a man who knows where the boats are," he says. "That is what a family is for. We keep a book, from father to son. It is nearly all about boats."', 4, 'know'],
      ['"Somebody must have chosen a side."', '"Somebody did," he says. "There is a gap on that wall. You were looking at it, and you were too polite to ask." He does ask you to stay to dinner.', 3],
      ['"It must be fine to be needed."', '"It is fine to be a baker," says the Ceionius. "One is needed, and nobody burns one\'s house down for it. They have burned ours twice. They were hungry. We put it back the way that it was."', 2],
    ],
    ask: 'A bell rings, and he gets up. In the corner is a table with a small bronze bull on it, very old. "I am a priest of six gods," he says. "The emperor knows. He writes to me about pork. My wife lights a lamp for the seventh. If you were to write my epitaph, what would you put first?"',
    two: [
      ['"That they had bread."', 'He stands there with his hand on the bull. "My grandfather would have put the gods," he says, "and my son will put the emperor. Yes. Put the bread."', 6],
      ['"The six gods, in order."', '"There is an order," he says, much pleased, and he tells you what it is.', 3],
      ['"I should leave room."', '"For the seventh?" He laughs. "She has had the stone cut a little long," he says. "She thinks that I have not noticed."', 4],
    ] },
  // the fathers of the orator: senators of the second rank who read, copied and corrected, and married well
  { who: [], named: (p) => p.nomen === 'Aurelius' && p.cognomen === 'Symmachus', from: 312, to: 370,
    open: 'You find Aurelius Symmachus with a pen behind his ear and a Livy open before him, or rather two of them. "They do not agree," he says. "In this one Hannibal has thirty elephants, and in that one he has forty. Some tired man was thinking about his dinner, two hundred years ago, and ever since then there have been ten more elephants. I am putting them right. It is a small thing. But it seems to me that nobody else is doing it."',
    one: [
      ['"Which will you leave in?"', '"The one that has the better Latin," he says, and then he is ashamed of it. "No. I have written to a man at Capua who has a third." He shows you where the letter will go.', 5],
      ['"Does it matter now?"', '"That is what my cousin says. He is at court." He dips the pen. "I think that a day will come when somebody will want to know how many elephants there were. I should not like him to find only us."', 4],
      ['"One could ask the elephants."', 'He takes this quite seriously for a moment, since he is that kind of man, and then he puts his head down on the Livy and laughs.', 3],
    ],
    ask: '"My house is not one of the great ones," he says. "We do not have the boats, like the Ceionii. We write letters. My boy is learning to. I tell him that one should be able to thank a man for a melon in such a way that he will keep the letter. What do you think is worth teaching a son, as things are?"',
    two: [
      ['"To thank a man for a melon."', '"You see it, too!" he says. The next day there is a melon at your door, and a letter. You keep it.', 6],
      ['"To count elephants."', '"And to say it if there are only thirty," he says. "Even at court. Yes. That would be a good deal."', 5],
      ['"To ride, and keep his mouth shut."', '"That is what they teach at Trier," says Symmachus. He goes back to his line. "He rides very badly, poor boy."', -1],
    ] },
];
