// An hour that only this man could give you (R606): one scene for each of the great men history knows, told to the young man
// who stands at his heels (engine/horaSua.ts). What is said of him is in the books named in data/sources.ts; that you were
// there is not. `from` and `to` are the years in which the hour can be told of him.
import type { Beat } from '../engine/scenae';

export interface HisHour extends Beat { title: string; image: string; from?: number; to?: number }

export const HIS_HOUR: Record<string, HisHour> = {
  fabius: {
    title: 'Get Off the Horse', image: '🐎', from: -212,
    text: 'He tells it to you in the porch, because his knees are bad and there is a bench. "My son was consul. I rode up to his camp, his own father, five times consul, and eleven of his lictors let me by. They were afraid of me. So he turned to the twelfth, and the twelfth said: get off the horse."\n\nHe looks at his knees for a time.\n\n"I got off. I told him I had only wanted to see whether he knew that he was consul." Then he asks what you would have done, if you had been the twelfth lictor.',
    opts: [
      { say: '"I would have said it."', then: '"Yes," he says. "You would have been shaking, and you would have said it." He seems to think that this is the right way round. For a month afterwards he makes you hold his bridle.', g: { op: 6, dignitas: 1, said: 'you would have told him to get off the horse' } },
      { say: '"I would have looked at the sky, sir, like the other eleven."', then: 'He laughs so much that a slave comes out. "Eleven!" he says. "Eleven men, and all of them taller than you." You are an honest coward, he tells people. There are few of the first kind.', g: { op: 4, popularity: 1, said: 'you owned that you would have looked at the sky' } },
      { say: 'Ask whether it was true, that he had only wanted to see.', then: 'He takes his time. He takes his time over everything. "By the evening it was," he says.', g: { op: 3, stress: -2, said: 'you asked him if it was true' } },
    ],
  },
  cato_e: {
    title: 'What an Old Man Fetches', image: '🧾',
    text: 'He is selling up at the Sabine farm: an ox past work, a cart with a wheel gone, wool, hides. He reads you the list himself, so that you will learn how it is done. Between the hides and the old iron there is a man called Philo.\n\n"He sees badly," says Cato. "He eats as he always did."\n\nPhilo is standing by the cart. He has put on a clean tunic, to be sold in. He has been at the farm for thirty-one years, he says to nobody in particular, and then he tells you which side of the ox to stand on.',
    opts: [
      { say: 'Write it down as he reads it.', then: 'You write: one man, old. "Good," says Cato, looking over. "You did not put his name. That is quite right. It is not a letter." You have learned how it is done.', g: { op: 6, stress: 4, said: 'you kept the list as he read it' } },
      { say: 'Buy Philo yourself.', then: 'Cato names a price, and it is not a low one, and he counts it twice. "You have been robbed," he tells you, with real concern. Philo rides back to Rome on your baggage. He tells you which side of the mule to stand on.', g: { money: -200, op: -2, stress: -3, dignitas: 1, said: 'you paid good money for his old Philo' } },
      { say: '"You drank from the same jar with him in the war, they say."', then: '"I did," he says. "It was good wine for the price." He does not say anything else until Rome. But the list, when you see it again, has a line through it between the hides and the iron.', p: 0.5, g: { op: -3, dignitas: 2, said: 'you spoke up for Philo' }, bad: '"I did," he says. "And I paid for the jar." Philo goes with the hides. He lifts one of them on to the cart himself, to be useful.', bg: { op: -4, stress: 5, said: 'you spoke up for Philo' } },
    ],
  },
  aemilianus: {
    title: 'Not Before You Have a Friend', image: '👥',
    text: 'It is past the tenth hour, and the Forum is nearly empty. You have been ready to go home for some time. Scipio has not moved.\n\n"When I was eighteen," he says, "a Greek told me never to go home from this place until I had made a friend of somebody. I have kept to it for all these years. It is extremely tiring." He looks about him. There is a man asleep on the steps, a boy with a goat, and an old clerk who is locking up the tables of the treasury, and dropping the keys.\n\n"I have had mine for today," says Scipio. "I am waiting for yours."',
    opts: [
      { say: 'The clerk.', then: 'You pick up his keys. He has thirty years of complaints, and you hear them as far as the Velabrum. Nobody has ever walked with him before. Next month a thing that takes other people nine days takes you one.', g: { influence: 3, op: 3, said: 'you made a friend of the clerk with the keys' } },
      { say: 'The boy with the goat.', then: 'The goat is called Consul. It bites you. By the next market day nineteen people in the Subura know you as the one that Consul bit, and they all wave.', g: { popularity: 3, health: -1, op: 3, said: 'you made a friend of a boy with a goat' } },
      { say: '"I thought, sir, that I might have you."', then: 'He does not answer. He walks home rather fast, and you go behind him. At his door he stops. "The Greek never said what to do about that," he says, and he asks you in to dinner.', p: 0.6, g: { op: 10, said: 'you asked for his friendship to his face' }, bad: '"No," he says, quite kindly. "That is done the other way about." It is a long walk home.', bg: { op: 1, stress: 5, said: 'you asked for his friendship too soon' } },
    ],
  },
  laelius: {
    title: 'Shells', image: '🌊', to: -129,
    text: 'You have ridden to the sea at Caieta with a letter from the Senate, and it is urgent. There are two men a long way down the beach. They have their shoes off. They are walking bent over with their hands behind them, and every now and then one of them shouts.\n\nIt is Laelius, and it is Scipio, who burned Carthage. They are picking up shells.\n\nLaelius sees you, and sees the letter. He goes red to the ears. "This one," says Scipio, who has not looked up, "has all its points."',
    opts: [
      { say: 'Take off your shoes.', then: 'You find a grey one with a hole in it, and Scipio says that it does not count. You find eleven more. The letter is read at sunset. It was about a drain. "You need not tell them," says Laelius, and you never do, till you are old.', g: { op: 8, stress: -6, said: 'you took your shoes off at Caieta' } },
      { say: 'Hold out the letter.', then: 'They wash their feet and read it standing up, and in a moment they are two consulars on a beach. It was about a drain. You are thanked. You have the feeling all the way back that you have broken something.', g: { op: 2, dignitas: 2, stress: 3, said: 'you brought the Senate to the beach' } },
      { say: 'Sit down behind the dune, and arrive in an hour.', then: 'You arrive in an hour, making a great deal of noise. They are sitting on a rock discussing the state. There is sand on Scipio\'s chin. Laelius looks at you, and at the flat place in the dune.', g: { op: 5, influence: 1, said: 'you were an hour late on purpose' } },
    ],
  },
  scaevola: {
    title: 'The Fourteenth Move', image: '🎲',
    text: 'He lost at the board last night, to a grain dealer, by three men. This morning he is taking you out to his farm to teach you the law of water. He has not said one word since the Porta Capena.\n\nAt the sixth milestone he puts up his hand, and the carriage stops.\n\n"The fourteenth," says Scaevola. "He threw a four and a two. I moved up from the sixth line, and I should have stood." He has played it all through again in his head, both sides, with the dice. He looks happier than you have ever seen him. He tells the driver to turn round.',
    opts: [
      { say: '"And the law of water?"', then: '"The same thing," he says. "Somebody downstream is always complaining about the fourteenth move." He gives you the whole of it on the way back, in five miles, and you never need to look it up.', p: 0.7, g: { op: 4, influence: 2, said: 'you still wanted the law of water' }, bad: '"Not now," he says. He is setting out the board on his knee, with nuts. You learn nothing about water that day.', bg: { op: 1, stress: 2, said: 'you still wanted the law of water' } },
      { say: 'Ask what the dealer did on the fifteenth.', then: 'He stares at you. Nobody has ever asked him that. He tells you, and the sixteenth, and so on, as far as the gate. He tells the grain dealer that evening that he has a pupil who can think.', g: { op: 7, stress: 1, said: 'you asked about the fifteenth move' } },
      { say: 'Say that you would sooner see the farm.', then: 'So the carriage turns round again. It is a nice farm. There is a stream, and a neighbour with a grievance, and you are allowed to listen. Scaevola plays the game under the table with his fingers.', g: { op: 1, health: 1, stress: -4, said: 'you made him go on to the farm' } },
    ],
  },
  nasica: {
    title: 'Do You Walk on Them?', image: '🗳',
    text: 'He is canvassing for a friend, and you walk behind him and tell him the names. It goes well as far as the fig tree. Then he takes the hand of a farmer from the hills, a big slow man in his best cloak, and does not let go of it. He turns it over. It is like the bottom of a boot.\n\n"Tell me," says Scipio Nasica, loud and cheerful, "do you walk on them?"\n\nThere are some thirty farmers standing about. Nobody laughs. The man looks at his hand as if he had never noticed it before.',
    opts: [
      { say: 'Laugh, and shake the hand yourself, as hard as you can.', then: '"So would you," you tell Nasica, "if you had his wheat to carry." There is a laugh then, not a large one, and it is on your side. Your friend may yet have the hill tribes. Nasica looks at you a good deal on the way home.', p: 0.6, g: { popularity: 5, op: 3, said: 'you mended what he had said to the farmer' }, bad: 'It comes out wrong. Now it seems that both of you have said it. By the evening they are telling it in every country tribe, with your name in.', bg: { popularity: -3, op: 1, said: 'you made it worse with the farmer' } },
      { say: 'Tell him afterwards what it has cost him.', then: '"It was a joke," he says. You tell him how many tribes were standing there. He counts on his fingers, which are very clean, and he stops talking.', g: { op: -3, influence: 2, dignitas: 1, said: 'you told him what his joke had cost' } },
      { say: 'Say nothing. He is a Scipio, and he knows what he is doing.', then: 'He does not. But he remembers that somebody in that street was on his side.', g: { op: 4, popularity: -2, said: 'you stood by him in the matter of the farmer' } },
    ],
  },
  macedonicus: {
    title: 'If My Tunic Knew', image: '🧥',
    text: 'Metellus Macedonicus is going somewhere tomorrow. You know it because there are nine mules in the yard. You have told four people that you are his pupil and hear everything, and three of them have asked you where.\n\nSo you ask him.\n\nHe is an old general, and he puts a hand on your shoulder like a father. "Can you keep a secret?" he says. You can. "So can I," says Metellus. "If I thought that my own tunic knew, I would take it off and burn it." He goes in to dinner. The nine mules look at you.',
    opts: [
      { say: 'Tell the three that you know, and may not say.', then: 'It is perfectly true that you may not say. They look at you with great respect, and one of them stands you a dinner. In the morning the mules take a load of tiles to his farm.', g: { influence: 3, op: 1, said: 'you kept a secret that you did not have' } },
      { say: 'Tell them about the tunic.', then: 'It is all over the city by noon, and everybody is delighted, and nobody knows anything. Metellus hears of it from his barber. "Well," he says, "that one I meant you to tell."', g: { popularity: 2, op: 3, said: 'you told Rome about his tunic' } },
      { say: 'Ask the mule driver.', then: '"Tiles," says the mule driver. You go to Metellus and tell him: tiles. He looks at you for some time. "In Spain," he says, "you would have been worth a cohort."', g: { op: 6, stress: 1, said: 'you asked the mule driver' } },
    ],
  },
  scaurus: {
    title: 'The Charcoal Scale', image: '⚖️',
    text: 'People say that there is more marble in this house than in the temples. But Scaurus takes you up a back stair, and unlocks a cupboard, and there is a scale in it, a big ugly iron one, black in all the joints.\n\n"My father sold charcoal," he says. "I had six slaves from him, and that. The name is as old as Rome, and there was not one of us in a hundred years that anybody asked to dinner." He runs a finger along the beam and shows you the finger. "It never comes off. Nobody has seen this. When I nod in the Senate, they think that it is the ancestors nodding."',
    opts: [
      { say: '"Then why have you kept it?"', then: '"To know what a thing weighs," he says, "when someone is telling me what it weighs." He locks the cupboard. That week you watch him in the Senate, and you see him rub his finger and thumb together, just before he nods.', g: { op: 5, influence: 2, said: 'you asked him why he had kept the scale' } },
      { say: 'Tell him something of the kind about your own house.', then: 'You have never told it to anybody. He listens with his head on one side. "Good," he says. "Keep it in a cupboard. But keep it."', g: { op: 7, stress: -4, said: 'you told him what your house keeps in a cupboard' } },
      { say: 'Tell the story at a dinner. It does him credit.', then: 'It does. They are all very much struck by it. Scaurus hears of it within the day. He is as polite as ever, and he never takes you up the back stair again.', g: { popularity: 3, op: -10, said: 'you told a dinner table about the scale' } },
    ],
  },
  crassus_o: {
    title: 'In Mourning for a Fish', image: '🐟',
    text: 'The best speaker in Rome is in black. He has not shaved. You ask the doorkeeper which of the family it is, and he says that it was the moray.\n\nShe lived in the pond at the villa. She wore earrings. She came when he called her, and ate out of his hand. Lucius Crassus shows you the place where she is buried, and there is a small stone, and he cannot speak, he who can make a jury do anything.\n\n"Domitius has said in the Senate that I am a man who wept for a fish," he tells you at last. "I must answer him tomorrow. What do I say?"',
    opts: [
      { say: '"Say that Domitius has buried three wives, and did not weep for one."', then: 'He turns round quite slowly. The colour is coming back into his face. The Senate laughs next day until the lictors have to be sent for. Nobody ever knows where he had it from, but he does.', p: 0.65, g: { op: 9, influence: 2, said: 'you gave him his answer to Domitius' }, bad: '"No," he says. "It is cruel." He says it himself next day, all the same, and it is a triumph. He has forgotten that it was yours.', bg: { op: 3, stress: 2, said: 'you talked with him about Domitius' } },
      { say: '"Say that you did."', then: 'He does say so. He stands up and says: "I did." He goes pale, as he does when he is good. And it goes very quiet, for a fish.', g: { op: 5, dignitas: 2, said: 'you told him to own that he had wept' } },
      { say: 'Ask what her name was.', then: 'He tells you. He tells you about the earrings. It gets dark. Nothing is settled about Domitius, but he eats some supper, and the doorkeeper gives you a look as you go, like a man who has been given a night off.', g: { op: 7, stress: -2, said: 'you asked the name of the fish' } },
    ],
  },
  sulla: {
    title: 'The Ring', image: '💍', from: -104,
    text: 'He seals eleven letters while he talks to you. He talks about an actor he likes. He does each seal slowly, and then he turns the letter so that you will see it.\n\nIt is a very small picture. A king is sitting down; it is Bocchus, the Moor. He is handing over a man in chains, and the man is Jugurtha. And the one who is taking him is Sulla.\n\n"Gaius Marius had the triumph for that war," Sulla says. "He has asked me not to use this one. He has asked twice." He breathes on the stone and picks up the twelfth letter, and that one is to Marius.',
    opts: [
      { say: '"Would the other end of the wax not do as well?"', then: '"It would," says Sulla. He presses it down, hard, and shows you. "It would do just as well." He is smiling. He does not ask you to carry that one, and you are glad of it.', g: { op: 2, stress: -1, said: 'you thought the plain end would do' } },
      { say: 'Offer to take it to Marius yourself.', then: 'Marius looks at the seal and not at you. The veins stand up in his neck. He says that there is no answer. But you walk home through the whole of the Forum, and by the time you are at Sulla\'s door he has had it all from three people already. "Go on," he says. "Do the neck."', g: { op: 9, popularity: -2, stress: 5, said: 'you took his seal to Marius' } },
      { say: 'Say that it is a pretty piece of work, and ask who cut it.', then: 'A Greek, he says, and he sends you to the man. You learn a great deal about agate. It comes to you some way down the Sacred Way that you have been let off something.', g: { op: 3, dignitas: 1, said: 'you admired the cutting of his ring' } },
    ],
  },
  cicero: {
    title: 'A Dish From Sicily', image: '🏺',
    text: 'There is a silver dish on the table by the window, a small one. Cicero has seen you looking at it. He is pleased; he had been moving the lamp, you now think, for some time.\n\n"I had three made, when I was quaestor," he says. "For a temple. Read it." It says Marcus, and it says Tullius, and after that, where the third name ought to be, somebody has cut a chick-pea. It is a very good chick-pea, with the cleft in it. "The man at Syracuse thought that I could not spell. All my friends had told me to be called something else, before I stood for anything. One does not elect a vegetable." He turns it to the light. "I said that I would make them forget Scaurus and Catulus for it."\n\nHe is waiting. What do you say?',
    opts: [
      { say: 'Ask him if they have forgotten.', then: 'It goes home; you see it go. He puts the dish down. "Scaurus, on some days," he says. "On some streets." And then he begins to laugh, and has to hold on to the table, and calls in Tiro to hear it, and Tiro has plainly heard a good many worse.', g: { op: 6, stress: -3, said: 'you asked him if they had forgotten Scaurus' } },
      { say: 'Tell him that you can see the cleft from here.', then: '"Can you? Can you really?" He carries it to the other end of the room. You can still see it. You go on being able to see it as far as the garden. He tells you on the way what the man at Syracuse had charged, and what is wrong with the Sicilians, and how one begins a speech against a man who has robbed a temple; and that part you write down.', g: { op: 5, influence: 3, said: 'you could see the chick-pea from the garden' } },
      { say: 'Ask what your own name would look like.', then: 'He considers you quite seriously. He draws something on the wax with his thumb, and turns it round for you. It is not flattering, and it is so like that you keep the tablet for years. "One must do it before they do," says Cicero.', g: { op: 4, dignitas: 1, stress: -4, said: 'he drew your name for you on the wax' } },
    ],
  },
  crassus: {
    title: 'The House Next Door', image: '🔥',
    text: 'You run behind him up the Caelian, because there is a fire. It is a tall house, six floors, and the top two are burning. His builders are there already, five hundred of them, with buckets and hooks and ladders. They are standing in the street with their arms folded.\n\nCrassus is talking to the owner of the house. He makes him an offer. Then he goes across and makes an offer to the owner of the house next door, which is not on fire yet, and he is polite, and in no hurry.\n\n"You have a good hand," he says to you. "Write out the deed. A third of what it was worth this morning."',
    opts: [
      { say: 'Write it.', then: 'You write it on a shutter, by the light of the house. The man signs. Crassus lifts one finger, and five hundred men begin to run. They are very good. It is out before midnight. He gives you a tenth of a floor.', g: { money: 1500, op: 7, stress: 8, said: 'you wrote the deed at the fire' } },
      { say: 'Write a half, and hold it out to him without a word.', then: 'He reads it. He reads everything. The roof goes in. "A half," says Crassus. "Very well. That was expensive, and I shall remember what it was that you bought with it." The finger goes up.', p: 0.55, g: { op: 1, popularity: 3, dignitas: 2, said: 'you wrote a half instead of a third' }, bad: 'He reads it. He reads everything. He gives it back to you, and the pen. "A third," he says. "You are keeping these people waiting." You write a third.', bg: { op: -5, stress: 8, said: 'you tried to write a half' } },
      { say: 'Take a bucket.', then: 'You are one man with a bucket. Then there is a baker, and his boys, and somebody\'s grandmother. You do not save the house. You save the one next door. Crassus withdraws his second offer, quite without rancour, and he sends home your cloak, which you had left.', g: { op: -6, popularity: 6, health: -3, said: 'you took a bucket to a house he was buying' } },
    ],
  },
  cato: {
    title: 'I Do Not Remember It', image: '🧺',
    text: 'You are at the baths with Marcus Cato. He goes with no slave and no shoes, and people get out of his way. One does not. A big fellow, with wine in him, who does not know who it is, hits him in the face.\n\nIt is a real blow. There is blood on the marble. Everybody has stopped. Then somebody tells the man the name, and he goes as white as the wall and gets down on his knees in the wet, and begs pardon.\n\n"What for?" says Cato. "I do not remember being struck." And he goes on into the hot room. The man is still on his knees. He is looking at you.',
    opts: [
      { say: 'Tell him to go home.', then: 'He goes. He looks back twice. In the hot room Cato is sitting very upright with one eye shut. "You were a long time," he says. He never speaks of it. But when you give him a towel with the wet side out, he takes it.', g: { op: 5, stress: -1, said: 'you sent the man home from the baths' } },
      { say: 'Tell Cato that it is not true. He does remember.', then: '"Naturally I remember," he says. "I am not a stone. I said it so that one of us should be able to go home." He thinks about it. "It has made my eye no better," he adds. You have never been so fond of him.', g: { op: 7, said: 'you told him that he did remember' } },
      { say: 'Hit the man yourself.', then: 'It is a thing that you have wanted to do for a long time, though not to him. The baths are on your side. Cato is not. He makes you a speech about anger in the hot room. It has three parts, and there is no way out except past him.', g: { popularity: 2, op: -5, health: -1, said: 'you hit the man who had hit him' } },
    ],
  },
  pompey: {
    title: 'A Thrush in Summer', image: '🧺', from: -62, to: -57,
    text: 'The great man is ill, and off his food, and the doctor has ordered a thrush. It is high summer. There are no thrushes in summer. His whole house has been out looking for one since dawn.\n\n"Lucullus has them," says the steward. "He fattens them all year round." Everybody looks at the floor. Lucullus had the war before Pompey had it.\n\nPompey sits up in bed. He scratches his head with one finger, as he does. "And so," he says, "if Lucullus were not a glutton, Pompey could not live?" He is quite pleased with that. He looks round to see who will write it down. But he is really very yellow.',
    opts: [
      { say: 'Write it down.', then: 'You write it down, and you see to it that it is repeated. He eats some porridge on the strength of it, and he gets better by himself. He asks you some days later how you had put it.', g: { op: 6, influence: 1, said: 'you wrote down what he said of the thrush' } },
      { say: 'Go to Lucullus, by the back door.', then: 'Lucullus comes down himself, in slippers. He hears you out. He picks the bird, and he picks a fat one. "Tell him that it came from the market," he says. "He will know, but tell him." You tell Pompey that it came from the market. He eats it all, down to the feet, and he says nothing.', g: { op: 4, influence: 3, stress: 2, said: 'you found a thrush in the market' } },
      { say: 'Tell the doctor to order something that there is.', then: 'The doctor takes offence, and prescribes a hare. There are a great many hares. "That is what I call a pupil," says Pompey to the steward. "Practical."', g: { op: 3, health: 1, said: 'you had the doctor change his mind' } },
    ],
  },
  cremutius: {
    title: 'The Last of the Romans', image: '📜', to: 24,
    text: 'He reads to you, in the evening, from the history that he is writing. He reads badly, holding it very near his eyes. He has got to Philippi. He writes that Brutus was a good man, and he calls Cassius the last of the Romans.\n\nHe stops there, and listens. It is only the cat.\n\n"Augustus heard me read that," says Cremutius Cordus. "He sat where you are. He said that it was well put." He rolls it up. "This one does not come to readings. There are men who write down who does. I have two copies of it, and I ask myself whether that is one too many or too few."',
    opts: [
      { say: 'Ask to make a third.', then: 'It takes you all the winter. You write small, and you do it at night, with the shutters closed. You get to know Cassius rather well. It goes under the lid of a corn bin in your house, in a sack marked with the name of a horse. "Too few," says Cremutius, when you tell him. "It was too few."', g: { op: 10, stress: 7, dignitas: 2, said: 'you made a third copy' } },
      { say: 'Tell him to strike out five words.', then: '"Which five?" he says. You show him. He looks at the place a long time, with his nose on the paper. "Then what would the others be for?" he asks you. He is not angry at all.', g: { op: -2, stress: 2, said: 'you asked him to strike out five words' } },
      { say: '"Was he, sir? The last one?"', then: '"I thought so when I wrote it," he says. "One hopes to be wrong. It is the only place in the book where I do." He gives you the lamp to go home with.', g: { op: 6, influence: 1, said: 'you asked if Cassius really was the last' } },
    ],
  },
  afer: {
    title: 'The Shouting Next Door', image: '👏', from: 28,
    text: 'Domitius Afer is speaking before the Hundred Men. He speaks slowly. He has the best voice in Rome, and he lays each word down like a man putting out silver. Then from the next court there comes a roar, and clapping, and feet.\n\nHe stops. He waits until it is over, and he goes on. It comes again. He stops, and asks who is speaking there. Somebody says that it is young Licinus.\n\nIt comes a third time. "Gentlemen," says Afer, "this trade is finished." He sits down. You know something that he does not: you have seen a man go round behind the pillars over there, handing out three denarii a head.',
    opts: [
      { say: 'Tell him about the three denarii.', then: 'He shuts his eyes. "Three," he says. "I should have thought two." He gets up, and speaks for an hour, and you could hear a mouse. But he never argues before the Hundred again if he can help it.', g: { op: 6, influence: 1, said: 'you told him what the shouting cost' } },
      { say: 'Go next door, and offer them four.', then: 'It is the cheapest victory of your life. There is a roar for Licinus in quite the wrong place, just as he is speaking of his client\'s dead mother, and then a man at the back starts to crow. Afer does not ask. He finishes in the silence, beautifully, with his eyes on you.', g: { money: -120, op: 8, popularity: 1, said: 'you bought the silence next door' } },
      { say: 'Clap.', then: 'You clap, by yourself, in the wrong court. It makes a small flat noise. "No," says Afer gently. "Thank you. That is how it begins."', g: { op: 2, stress: 3, said: 'you clapped for him by yourself' } },
    ],
  },
  verginius: {
    title: 'Two Lines for a Stone', image: '🪦', from: 70,
    text: 'Verginius Rufus has written his own epitaph, and he has asked you to say if it scans. "Here lies Rufus, who once beat Vindex, and claimed the empire, not for himself, but for his country." It is two lines. It scans.\n\n"The legions held it out to me," he says. "Twice. The second time, they came in at the front door and I went out at the back." He tells you too what Cluvius the historian said to him: Verginius, you know what is owed to history; if you read a thing in mine that you do not like, forgive me.\n\n"I told him that I did what I did so that you people could write what you liked." He frowns at the paper. "Is it too much? One hears that it is a good deal to say about oneself."',
    opts: [
      { say: '"It is all true. Leave it."', then: '"Yes," he says. "It is true that it is true." He puts it in the box with his will. You think of it at odd times for the rest of your life, generally when somebody is holding something out to you.', g: { op: 5, dignitas: 2, said: 'you told him to leave his two lines alone' } },
      { say: '"You might say what it cost."', then: 'He is quiet. "They would have killed me on either day," he says. "I was so frightened that I put my shoes on the wrong feet." He looks at the two lines. "There is no room for the shoes," says Verginius. But he has told you.', g: { op: 8, stress: 1, said: 'you asked him what it had cost' } },
      { say: '"You might have made a good emperor, sir."', then: '"Everybody might," he says, "until about the second month." He asks you to help him up. He weighs almost nothing.', g: { op: 2, influence: 1, said: 'you thought that he might have made an emperor' } },
    ],
  },
  frontinus: {
    title: 'The Fifth Mile', image: '🚰', from: 97, to: 103,
    text: 'Sextus Frontinus has been consul, and has governed Britain, and he is lying on his stomach in the wet with his head in a hole. You are holding his feet. He has the care of the city\'s water, and he has found out that a quarter of it never gets there.\n\n"There!" says the hole. He comes out black to the eyebrows. There is a second pipe on the first, no thicker than a finger, and very neatly soldered. It goes under the road to a garden with a fountain in it.\n\nHe has the bronze gauge out, and he measures the thing as if it were a jewel. "Beautiful work," he says. "Whose garden is that?" You know whose garden it is. You have had dinner there.',
    opts: [
      { say: 'Tell him.', then: 'He writes it down, with the bore of the pipe to a twelfth. The fountain is dry by evening. Nobody in that house knows you now. "People admire the Pyramids," Frontinus says on the way home, dripping. "What are they for?"', g: { op: 8, influence: -2, dignitas: 2, said: 'you told him whose fountain it was' } },
      { say: 'Tell him that you will find out, and warn them.', then: 'The pipe is gone by the morning, and the ground is raked. Frontinus lies down and puts his thumb on the place where the solder was. "Somebody is well informed," he says. He does not look at you, and that is how you know.', g: { op: -8, influence: 4, said: 'the pipe at the fifth mile was gone by the morning' } },
      { say: 'Ask how he knew where to dig.', then: '"The grass," he says. "Look along it, not at it." You lie down in the wet beside a man who has been consul, and look along the grass. It is greener in a line as thin as a finger. You will never not see it again.', g: { op: 6, stress: -2, said: 'you looked along the grass with him' } },
    ],
  },
  spurinna: {
    title: 'Three Miles Before the Baths', image: '🌿', from: 95,
    text: 'You had thought that a visit to Vestricius Spurinna would be a rest. He is past seventy, and he has commanded armies. At the second hour he calls for his shoes and walks three miles. Then there is a book. Then he drives for seven miles, and walks another. Then he writes poems, in Greek. At the ninth hour he takes off his clothes and walks about in the sun, and after that he plays ball, hard, for a long time.\n\n"I find that it fights off old age," he says, throwing it at your head. He does this every day. He has done today what he did yesterday. You are twenty, or near it, and there is something the matter with your side.',
    opts: [
      { say: 'Throw it back, hard.', then: 'He catches it in one hand. He is delighted. By the end you are both sitting on the ground. "Tomorrow," he says, "the same." And it is, exactly, down to the pears.', g: { health: 3, op: 6, stress: -2, said: 'you threw it back hard' } },
      { say: 'Ask him what happens on a day when something happens.', then: '"I had forty years of those," says Spurinna. "One of them was the Rhine." He straightens his spoon. "People think that this is what a man does when he has nothing left to do. I was looking forward to it the whole time."', g: { op: 5, stress: -5, said: 'you asked what happens when something happens' } },
      { say: 'Say that your side hurts, and sit down.', then: 'He puts you in the shade and has a book read at you. It is about digestion. He comes and looks at you now and then, with the ball under his arm, like a dog.', g: { op: 1, stress: -4, said: 'you sat down after the fourth mile' } },
    ],
  },
  pliny: {
    title: 'Three Boars', image: '📜',
    text: 'Gaius Plinius has caught three boars. He tells you so himself, and he waits for you to be surprised, and you are.\n\nIt turns out how he did it. The slaves put the nets up. He sat down by the nets. He had no spear with him; he had a pen and a set of tablets, so that if he came home with his hands empty he would have his pages full. "It is astonishing how the mind is stirred, among trees," he says. "Diana walks on those hills, but so does Minerva." And the boars ran into the nets, all three.\n\nHe is writing to Tacitus about it. He would like it to be funny. He asks you to listen, and to say honestly if it is.',
    opts: [
      { say: 'Say honestly that it is.', then: 'It really is. He goes pink. He reads it to you again, with one word changed, and then with the word put back. You are made to take a copy. You find it years later, and it is still funny.', g: { op: 7, stress: -3, said: 'you laughed at the three boars' } },
      { say: '"Were you afraid?"', then: 'He puts down the letter. "I was in the middle of a sentence," says Pliny. "I looked up, and there was its face, the other side of the string." He thinks. "I finished the sentence," he says, surprised at himself. He does not put that in. You tell him to, and he does not.', g: { op: 5, dignitas: 1, said: 'you asked if he had been afraid of the boar' } },
      { say: 'Ask if you may write to Tacitus too.', then: 'He is charmed. He corrects it for you. It is a stiff little letter by the time he has done, but there is an answer to it, five words long, and one of the words is your name.', p: 0.7, g: { op: 3, influence: 3, said: 'you wrote to Tacitus together' }, bad: 'He is charmed. He corrects it for you until there is nothing of yours left. There is no answer. "He is a great man for not answering," says Pliny, who answers everybody.', bg: { op: 3, stress: 2, said: 'you wrote to Tacitus together' } },
    ],
  },
  tacitus: {
    title: 'Tacitus or Pliny?', image: '🏇', from: 106,
    text: 'You are at the races, next to Cornelius Tacitus, who does not care for them. There is a knight on his other side, a talkative man. They speak of this and that, and of books, and the knight is rather impressed.\n\n"Are you from Italy," he asks, "or from the provinces?"\n\n"You know me," says Tacitus. "And from your reading, too."\n\nThe knight looks hard at him. "Then you are Tacitus," he says, "or Pliny!" The whites and the greens come round the post together, and everybody gets up and screams. Tacitus stays in his seat. He is smiling, and you have never seen it before, and it makes him look like somebody else.',
    opts: [
      { say: '"Pliny," you tell the knight. "Of course."', then: 'The knight is overjoyed, and asks after his villa. Tacitus describes the villa. He describes it for the rest of the afternoon, room by room, with the colonnades. He writes to Pliny that evening, and you hear the pen from the next room, going very fast.', p: 0.7, g: { op: 9, stress: -4, said: 'you told the knight that he was Pliny' }, bad: 'The knight has met Pliny. There is a silence. "How unfortunate," says Tacitus, and he goes back to not watching the horses.', bg: { op: -1, stress: 3, said: 'you told the knight that he was Pliny' } },
      { say: 'Ask him why he likes that so much.', then: '"I have told the truth about four emperors," says Tacitus. "Some of it may last. But that was a man who had come for the horses." He watches a whole race after that, to the end. He has no idea who won.', g: { op: 6, influence: 1, said: 'you asked him why the knight had pleased him' } },
      { say: 'Scream for the greens with everybody else.', then: 'The greens have it by a head. When you sit down again he is looking at you as he looks at a source. "Go on," says Tacitus. "What is it like?"', g: { popularity: 2, op: 3, stress: -4, said: 'you told him what it is like to scream for the greens' } },
    ],
  },
};
