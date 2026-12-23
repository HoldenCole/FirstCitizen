// The small change of a boyhood (R609): what the boy reads, declaims and is ill with, so that no month says the last one over.
// The tales are the ones Romans told their children (Livy's books 1 to 22 have most of them); the prizes and the great man's
// words are invented.

export const READ = [
  'You read about Regulus going back to Carthage to die, and do not sleep that night.',
  'You read about Mucius, who put his hand in the fire. You try it with a finger, and a lamp.',
  'You read about Cincinnatus, who was fetched from the plough. You look for somebody to fetch you.',
  'Odysseus is in the cave, under the ram. You are called to dinner, and you say "Nobody".',
  'You read how Horatius jumped into the Tiber in his armour. You ask how much armour weighs, and whom he had to give it back to.',
  'Hector is dead, and there are still two books of it. You had been on his side.',
  'You read about Camillus and the schoolmaster of Falerii, whom his own boys whipped home. You read it again, slowly.',
  'You read of the consul Decius, who covered his head and rode at the enemy to be killed. You go about for a day with a blanket on.',
  'You find out why nobody has ever liked Tarquin. It takes you a week, and there are good things in it.',
  'You read about the old senators who sat in their chairs when the Gauls came, and did not move. You sit in a chair. You last until noon.',
  'You read what Brutus did to his own sons. You put the roll back, and go and find something with animals.',
  'There is a word in the margin that is not in any other book. You ask what it means, and they take the book away.',
  'You read about the fox and the crane, and then about the frogs who asked for a king. It seems to you that the second one is not about frogs.',
];
export const READ_FAILS = [
  'The Greek defeats you this month.',
  'You read the same line until it is dark. It says something about a shield.',
  'There is a hole in the best place, where a worm has been.',
  'You had it all clear in your head, and then somebody asked you what it was about.',
  'You have got to the list of the ships. You are asleep before the Boeotians have landed.',
  'It turns out that you had it the wrong way up in the box, and began at the end.',
];

export const SHRINE = [
  'You put fresh garlands on the Lares and pour wine for your father\'s genius.',
  'You sweep out the shrine. There is a mouse\'s nest behind the left-hand Lar. You leave it there, and mention it to him.',
  'You throw the cake into the fire, and it lands the right side up, which is good, or so you have decided.',
  'You say your father\'s words over the hearth. You had forgotten that you knew them.',
  'You oil the little bronze gods, one after the other. One of them has been put back facing the wall, and nobody will say who did it.',
  'You spill the wine. You say it all again from the beginning, as one must, and spill none.',
  'You hang up violets. They smell of nothing by the evening, but the whole house has been in to look.',
];
export const SHRINE_CHRISTIAN = [
  'You pray with the household and read a psalm to them.',
  'You read them the story of the boy with the sling. You are asked for it again.',
  'You keep your eyes shut for the whole of the prayer, except once.',
  'You take the bread round to the old women on the corner. One of them blesses you for so long that you are late.',
  'You ask who made the fleas. The answer is not a long one.',
  'You sing. Somebody asks if you would sing a little lower, as he has heard that angels do.',
];

export const PRIZES: { text: string; win: string; lose: string; plain: string }[] = [
  { text: 'The school holds its contest at the Quinquatria. Each boy declaims a set piece before the parents. This year: Hannibal, at the Alps, speaking to his frightened army.',
    win: 'You win the prize: a book of Ennius and the envy of every boy in the school', lose: 'You forget the middle and invent a new one; second place', plain: 'The fathers nod: a sensible boy' },
  { text: 'It is the contest again, and there are more benches. You are to be the mother of Coriolanus, at her son\'s tent, begging him to spare Rome. You drew it by lot. The boy who drew Coriolanus is a head shorter than you.',
    win: 'A man in the second row is wiping his eyes, and pretending that it is dust. You win a silver pen case, and are called Mother until the summer', lose: 'Your voice breaks on "my son". It goes right up into the roof. They are kind about it, and you come in fourth', plain: 'You say it standing still, with your hands at your sides. An old lady tells you that it was just so' },
  { text: 'Third contest, and the last that you will be in. The master has set it himself: should the three hundred Spartans have gone home? You are given the side that says yes. Nobody has ever won with that side.',
    win: 'You make it Leonidas\' cook who says so, and why. There is laughter, and then there is none. You win, with the side that never wins; and the master shakes hands with you as with a man', lose: 'You prove it, point by point. They ought to have gone home. Everybody rather wishes to go home by then, and the prize goes to a boy who shouts', plain: 'You say that you would have wanted to go, and that you hope you would have stayed. The fathers look at their feet' },
];

export const FAMOUS: { text: (who: string) => string; win: string; lose: string; bow: string }[] = [
  { text: (w) => `In the Forum, ${w} stops in the middle of his clients, looks down at you and asks whose son you are.`,
    win: 'He laughs and says you will go far.', lose: 'You stammer, and he smiles kindly and walks on.', bow: 'A well brought-up boy, he says to his clients.' },
  { text: (w) => `You run round a corner and straight into a stomach. It belongs to ${w}. There are twenty men behind him, and all of them have stopped. "Well?" he says. "Are you being chased, or are you chasing?"`,
    win: '"Chasing," you say, and who, and why. He gives judgment on the spot, in your favour, and tells the twenty men to let you through.', lose: 'You say "Yes". He thinks about it. "One can see that," he says.', bow: 'He puts your collar straight. "Look where you are going," he says. "I never did."' },
  { text: (w) => `It has come on to rain, and everybody is under the same arch. The man next to you is ${w}. He is holding a letter inside his cloak, and he looks tired. "Talk to me about something," he says, "that has nothing to do with anything."`,
    win: 'You tell him about snails. You know a good deal about snails. When the rain stops he does not go at once.', lose: 'You cannot think of one thing. You tell him that it is raining.', bow: 'You stand there, the two of you, and look at the rain. "Thank you," he says when it is over. "That was just right."' },
  { text: (w) => `${w} has come to look over the school. He sits on the master's chair, which nobody ever does, and he points. He points at you. "That one," he says. "What does he want to be?" The master opens his mouth, but it is you who have been asked.`,
    win: 'You tell him. He leans back. "So did I," he says. "It is a long way up, and there is a wind." He asks how your name is spelled.', lose: 'You say what your last neighbour said, and your last neighbour said "a gladiator".', bow: '"He does not know yet," says the great man. "At last, an honest answer."' },
];

/** [how it began, how it stands]: one to each boy of the house. */
export const FEVERS: [string, string][] = [
  ['You wake burning and cannot keep down water.', 'Children die of less every summer in Rome.'],
  ['It began with a cough, and you were rather proud of it. Now there are people in the room whom you know not to be there.', 'You hear somebody ask, outside the door, how old you are.'],
  ['You ate something, or you drank something, or it was the night air; they have all said something different. You have not been able to stand since yesterday.', 'Nobody has told you to sit up straight, and that is how you know that it is bad.'],
];
