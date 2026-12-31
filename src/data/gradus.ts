// The words of what a man does at each age of his life (R877): the games of seven to eleven, the work of twelve to fifteen,
// what opens to a young man of sixteen to twenty and when, and an old man's days from fifty-five. The rules are
// engine/gradus.ts. The people and their quarrels are invented; the customs are not:
// - boys played at magistrates and judges, with a chair and a bordered gown: Seneca, On the Firmness of the Wise 12.2; the
//   small Cato broke up such a trial and took the prisoner home: Plutarch, Cato the Younger 2;
// - birds were taught to talk: Pliny, Natural History 10.117-124; the cobbler and his crow, Macrobius, Saturnalia 2.4.30;
// - Cato taught his son to swim, to ride and to box himself: Plutarch, Cato the Elder 20;
// - Scipio Aemilianus hunted while the others of his age hung about the courts: Polybius 31.29;
// - boys were brought to dinner by their fathers in the old days: Plutarch, Roman Questions 33;
// - old Spurinna's day of walks, books and talk: Pliny, Letters 3.1; the old man with the young about him: Cicero, On Old
//   Age 28-29; Marius was laughed at for training among the young men at near seventy: Plutarch, Marius 34.
import type { StatKey } from '../engine/types';

/** The years at which the days change. */
export const AT = { small: 7, big: 12, grown: 16, stagesEnd: 21, old: 55, late: 60 } as const;

export interface Lines { yes: readonly string[]; no: readonly string[] }

// ————————————————— Seven to eleven —————————————————
export const JUDGES: Lines = {
  yes: ['You are the praetor. You have a kitchen stool, and two bigger boys to stand in front of you with brooms.', 'You defend a boy who took a pear. You say that the pear was ripe, and he was passing. He is acquitted, eleven to four.', 'You accuse King Tarquin. He has a very good answer, for once, and you have to think of a better.',
    'You have a purple stripe chalked on your tunic, and you find that people do what you say. You try it again at home.', 'You sum up. They have all sat down on the steps to hear the end of it.', 'It is the case of the broken jug. You ask who was holding the ball. Nobody had thought of that.'],
  no: ['The jury has gone home to dinner, all but one, and he is asleep.', 'You are the accused again. You have been the accused all week.', 'Both sides are you, by the end of it, and you lose.', 'The praetor falls off his chair, and they have to have an election.'],
};
export const SWIM: Lines = {
  yes: ['You let go of the rope, and are still there.', 'You put your face in, and open your eyes. It is green down there, and there is somebody\'s sandal.', 'You go as far as the second post, on your back, looking at a cloud.', 'You are across. You had not meant to go across. You have to come back by the bridge, with nothing on.'],
  no: ['You drink a good deal of the Tiber.', 'You stand in it up to the chest, and say that you are getting used to it.', 'It is the pony that swims. You watch the pony.'],
};
export const RIDE: Lines = {
  yes: ['You stay on the horse when it bolts, and the veterans watching laugh and clap.', 'You get up from the left, and from the right, and once from behind, which was a mistake, but you stayed on.', 'You go round the whole field with your arms folded, because somebody had said that you could not.', 'You hit the post with the wooden sword until your hands ring, and it is the post that gives.'],
  no: ['You fall off the pony, twice.', 'The bigger boys knock you down and keep your wooden sword.', 'The horse goes where it had meant to go in any case.', 'A cut knee keeps you indoors for a week.'],
};
/** So many good days in the water, and he can swim. */
export const SWIM_OF = 4;
export const SWUM = 'You swim the river, there and back, with the big boys walking along the bank and saying nothing.';
export const WILD: readonly string[] = [
  'You watch a juggler in the Velabrum and a fight at the docks.', 'You climb the Tarpeian Rock and look down on the whole city.', 'You follow an elephant from the circus all the way to its stable.', 'You find out where the fullers keep the cat.',
  'You sit on a wall by the river and count barges, with a man who used to be on one.', 'You go into a house where they are plucking geese. You come out white.', 'You ring a bell that you should not have rung, and see how many people live in that street.', 'You find a way over the roofs from the bakery to the temple, and tell nobody.',
];

/** A day with somebody who is his friend already: {n}. For a small boy, and for one of twelve and over. */
export const WITH_FRIEND: { small: readonly string[]; big: readonly string[] } = {
  small: ['{n} has found a wall that can be walked on all the way from the baker\'s to the temple. It can be walked on nearly all the way.', 'You and {n} dig for treasure behind the tombs. You find a spoon.', 'It is too hot for anything. You lie under a cart with {n} and give names to the spokes.', '{n} has a plan. It needs a goat. It takes the whole day to find a goat.',
    'You and {n} are not speaking. You do not speak to one another all afternoon, side by side.', '{n} teaches you to whistle, and you teach him to spit.', 'You and {n} walk behind a funeral, because of the flutes, and eat something at the end of it.', '{n} has a tooth loose. You are both busy with it until the evening.'],
  big: ['You walk to the second milestone with {n} and back, and settle who ought to be consul.', '{n} shows you a house where they are selling everything up. You look at the beds in the street, and neither of you says much.', 'You sit on the temple steps with {n} and give marks to the togas.', '{n} has been to a dinner, and tells you who was sick.', 'You help {n} with a letter to a girl. It takes the whole day, and it says that the weather has been fine.',
    'You and {n} go along the wine-sellers\' street with your hands behind you, like men who are thinking of buying.', '{n} says that he will never marry. He says it for some miles.', '{n} wants to see the ships. You get as far as the salt stores, and look at a barge.', 'You lie to {n} about how much you have read, and find out that he has been lying to you.'],
};

/** The bird: so many lessons, what it costs, and what it may be taught. */
export const BIRD = { of: 4, cost: 2 } as const;
export const BIRD_LINES: Lines = {
  yes: ['It puts its head on one side, and says the first half of it.', 'It says it to the cat, which leaves.', 'You hear yourself talking in the next room, and it is not you.', 'It says it in the middle of the night, eleven times, quite clearly.'],
  no: ['It says nothing. It looks at you as if it were you who was learning.', 'It has learned the sound that the door makes.', 'It bites you, and then says it is sorry, or something very like it.', 'It has learned to cough like the man who feeds it.'],
};
export interface Word { id: string; say: string; why: string }
export const WORDS: readonly Word[] = [
  { id: 'salve', say: '"Good morning."', why: 'It cannot go far wrong' },
  { id: 'nomen', say: 'Your own name.', why: 'So that there is somebody to call you' },
  { id: 'opera', say: '"All that work for nothing."', why: 'It is what the bird-seller said when he sold it' },
];
export const VERBUM = {
  title: 'What Shall It Say?', image: '🕊',
  text: 'The bird-seller has nine cages and one tooth. "That one," says he, "will talk. They do not all talk. You have to say it to him the same way every day, and he has to like you." It is black, and has a very yellow beak, and it is looking at your thumb.\n\nYou carry it home under your cloak. It has cost you two denarii. It will say one thing in its life, and you have to choose it.',
};
export interface SceneOpt { k: string; say: string; then: string; g?: Record<string, number>; p?: number; bad?: string; bg?: Record<string, number>; up?: StatKey; /** what his guardian thinks, going well or badly */ tut?: number; btut?: number; /** a friendship of the first rank for the boy it is about */ pal?: 1; also?: string }
export interface Scene { title: string; image: string; text: string; opts: SceneOpt[] }

export const AVIS = (word: string, name: string, hall: boolean): Scene => {
  const heard = word === 'salve' ? '"Good morning," says the bird.' : word === 'nomen' ? `"${name}," says the bird. "${name}. ${name}."` : '"All that work for nothing," says the bird.';
  return {
    title: 'It Speaks', image: '🕊',
    text: `${hall ? 'There are nine at dinner, and one of them has been telling the others for some time how he came by his farm.' : 'Half the stair is sitting on the steps in the evening, and the man from the third floor has been telling the others for some time how he came by his mule.'} He stops to drink.\n\n${heard}\n\nNobody had known that it was there. Somebody puts down a cup.`,
    opts: [
      { k: 'bow', say: 'Come out from behind the door, and bow.', then: `They clap. The man has to be told what it said, twice, and in the end he laughs as well. For a year after that you are "the boy with the bird" to people whom you have never met`, g: { popularity: 3, stress: -4 } },
      { k: 'sell', say: 'One of them wants to buy it. Sell it.', then: 'He counts it out in front of everybody. The bird goes off under his arm, and says it once more, from the street. It is very quiet in your room', g: { money: 60, stress: 3 }, up: 'stewardship' },
      { k: 'free', say: 'Open the window in the morning.', then: 'It sits on the sill until noon. Then it goes. Every spring there is something on the roof opposite that says it, to the sparrows, and the sparrows do not know what to do', g: { stress: -8 } },
    ],
  };
};
export const CARCER = (p: number, q: number, name: string): Scene => ({
  title: 'The Prisoner', image: '⚖',
  text: `It is a real court today: somebody's birthday, twenty boys, and a proper chair. ${name}, who is smaller than the rest, has been tried for treason, and found guilty, and put in the wood-cellar. That was the game.\n\nBut the boy who took him there is fourteen, and he is standing against the door, and it has been a long time. You can hear ${name} from here. He is not playing. He is calling you.`,
  opts: [
    { k: 'push', say: 'Go through them, and get him out.', p, then: `You put your head down. You are not sure, afterwards, who it was that you bit. You take ${name} home through the streets by the hand, and neither of you says anything, and the others come behind, and they do not say anything either`, g: { dignitas: 2, popularity: 2 }, up: 'martial', pal: 1, bad: `It is like running at a wall, and then the wall sits on you. But it makes a great deal of noise, and somebody's father comes down to see. ${name} gets out that way`, bg: { health: -4 } },
    { k: 'appeal', say: 'Say that he appeals to the people.', p: q, then: `"He what?" says the big boy. You explain it to him. A citizen has the right. You say it loudly, and all the way through, and by the end there are nineteen boys who want to vote. ${name} is let off`, g: { popularity: 3 }, up: 'oratory', pal: 1, bad: '"This is not that sort of court," says he. You had thought that it might not be. It is the cook who opens the door in the end, because she wants the wood', bg: { stress: 4 } },
    { k: 'grown', say: 'Fetch somebody grown.', then: `You come back with ${name}'s uncle, who is not pleased to be fetched. The door is opened. It is the right thing, and it takes a month before anybody asks you to play again`, g: { popularity: -1, stress: 2 }, pal: 1 },
  ],
});

// ————————————————— Twelve to fifteen —————————————————
/** What he does with these days, by the name of the man he goes with. */
export const COURT: Lines = {
  yes: ['You sit behind {who}, with the tablets. When he puts his hand back without looking, the right one is in it.', 'The other side has a witness who scratches his ear when he lies. You say so to {who}, quietly, and see it used.', 'An old advocate says four words, and sits down, and has won. You go over it all the way home.', 'You are sent to count the jurors who are awake. It turns out to matter.',
    'You see a good speech go wrong at the joke. You will not tell that joke.', 'You take down the whole of it, and read it back in the evening, and do the voices.'],
  no: ['It is about a drain. It is still about a drain at the ninth hour.', 'You are behind a pillar. The pillar is very well made.', 'Your foot goes to sleep, and you stand up with it in the middle of the peroration.', 'You drop the tablets. They go down all eleven steps, one at a time.'],
};
export const COURT_ALONE: Lines = {
  yes: ['You have found the place by the third column where one can hear both sides. You get there before it is light.', 'An advocate has a cold, and gives you a coin to shout his witness\'s name. You shout it very well.', 'You go home and do the whole of it for the woman downstairs. She would have acquitted him.'],
  no: ['The usher knows you by now, and moves you on.', 'You are behind a pillar. The pillar is very well made.', 'It is about a drain. It is still about a drain at the ninth hour.'],
};
export const HUNT: Lines = {
  yes: ['You are over the ditch before you have had time to think about the ditch.', 'You hold the net at the gap in the hedge, and it holds, and so do you. It is a hare. It is quite a large hare.', 'You ride home in the dark with mud up to your eyes, and nobody has to tell you to go to sleep.', 'The dogs go left. You go right, because of a bent stalk, and it was right.', 'You put the spear where you were looking. You have never done that before.'],
  no: ['You come off at the ditch. The horse waits for you on the other side, and looks away.', 'You wait at the net from dawn until noon, and a tortoise comes.', 'The dogs find somebody\'s lunch.', 'It rains, and the thing that you had been following was a goat.'],
};
export const STABLES: Lines = {
  yes: ['They want somebody light, to take the young ones round before the sun is up. You are light.', 'You are given the grey that bites. By the end of the month it bites other people.', 'You take four of them down to the river at once, and come back with four.', 'The old driver watches you go by, and says something to another old driver.'],
  no: ['You sweep. There is a great deal more to sweep than there is to ride.', 'The grey bites you. They had said that it would.', 'You are thrown into the straw, and then into some more straw, and then there is no more straw.'],
};
export const ERRANDS: Lines = {
  yes: ['You have to say it by heart, at the door of a man who has eleven slaves to stop you saying it. You say it to the eleventh, and he laughs, and lets you in.', 'You bring back the answer, and also what was on the table when he gave it.', 'You are kept waiting in a passage for an hour, and by the end of it you know why they are selling the house.', 'He gives you a different answer from the one that his face had given. You carry home both.',
    'You find the man at the baths, and give it to him there, with the steam coming off the wax.', '"Who sent you?" they ask. You tell them who, and not why. That was the test, it seems.'],
  no: ['You give it to the wrong brother.', 'The porter says that he will see that it gets there. It is still in his belt in the evening.', 'You had it perfectly in your head as far as the corner.', 'There was a dog. You have written a second one, and it is not as good.'],
};
export const DINNER: Lines = {
  yes: ['You bring the water round, and nobody looks at a boy with a jug. By the time that they have reached the nuts you know who has not paid whom.', 'Two of them never speak to each other. They both speak to the man in between, and it is he who looks frightened.', 'You are told to stand by the lamp and look stupid. You are told afterwards that you did it very well.', 'You hear a consul say what he thinks. It is not what he said this morning in the House.', 'They ask you, for a joke, what you would do about the corn. You tell them. They go on to something else rather quickly.'],
  no: ['You pour it into his lap.', 'It is all about somebody\'s knees.', 'You are sent to bed at the interesting part.', 'You eat something off a dish that was meant to be looked at.'],
};
export const NIGHT: readonly string[] = [
  'Five of you sing under the wrong window for an hour. A very old man comes out on to the balcony, and thanks you.', 'You carry a sleeping doorkeeper, in his chair, to somebody else\'s door.', 'You go over the wall of a garden for the figs, and there are other boys in it already, for the figs. It becomes a battle.', 'You race down the Sacred Way on a borrowed cart, and it is given back, more or less.',
  'You change over the signs of the fishmonger and the undertaker. It is noon before anybody sees it.', 'You sit on the bridge until it is light and settle what each of you is going to be.',
];
export const APER = (p: number): Scene => ({
  title: 'It Comes Out', image: '🏹',
  text: 'The nets are up, and you have been put at the end of them, where nothing ever comes. You have a spear that is too long. You have been thinking about bread.\n\nThe reeds open. It is much lower than you had expected, and a great deal wider, and it has not seen you yet, and then it has. The others are two fields away. You can hear them shouting at some birds.',
  opts: [
    { k: 'stand', say: 'Put the butt against your foot, and stand.', p, then: 'It runs up the spear as if the spear were a road. You remember the smell, and that you were shouting something, and that it was a line of verse from school. When they come, you are sitting beside it. Nobody says anything. One of them takes his hat off', g: { dignitas: 3, stress: -4 }, up: 'martial', tut: 6, bad: 'You had it nearly right. It goes past you, and through you a little on the way, and takes the net and forty feet of rope with it into the next valley', bg: { health: -10 }, btut: 2 },
    { k: 'tree', say: 'There is a tree. Be in it.', then: 'You do not remember climbing. You have a good view from there. It walks about underneath for some time, breathing. You tell them that you had gone up to see better, and it is true that you did see better', g: { stress: 2, health: 1 } },
    { k: 'shout', say: 'Drop the spear, and shout, and run at it.', p: 0.55, then: 'It has been charged by dogs, and by men with nets, and it knows what to do about those. It does not know about this. It turns round. You run after it for some way before you ask yourself why', g: { popularity: 3, stress: -6 }, bad: 'It does not mind being shouted at', bg: { health: -8 } },
  ],
});
export const SIGILLUM = (who: string, p: number): Scene => ({
  title: 'The Seal', image: '🚪',
  text: `This one is different. ${who} has written it standing up, and sealed it twice, and put it into your hand and closed your fingers over it. It is for a man across the river. You are to give it to him, and to nobody else, and you are not to stop.\n\nHalfway over the bridge you see that the wax has cracked across in the heat. You would only have to bend it a little. It has your own name in it. You can see that much from the side.`,
  opts: [
    { k: 'keep', say: 'Give it to him as it is, and tell him about the wax.', then: `The man looks at the wax, and then at you for a good while, and he reads it, and then he reads it out to you. It says: "If the boy has told you about the seal, you can trust him with the other thing." There is no other thing. ${who} hears of it before you are home`, tut: 12, g: { dignitas: 1 } },
    { k: 'read', say: 'Bend it a little.', p, then: 'It says: "If the boy tells you about the seal, you can trust him." You press the wax together with your thumb, and go on; and at the door you tell him all about the seal. You are thought very well of. You have learned something, and it was not what they had meant to teach you', up: 'intrigue', tut: 6, bad: `It comes off in your hand. There is no way at all of putting back a seal. You give him two pieces of it, and he gives you a note for ${who}, and it is short`, btut: -10, bg: { stress: 5 } },
    { k: 'back', say: 'Go back, and have it sealed again.', then: `"You were told not to stop," says ${who}. "You were not told what to do if it broke. So you came back to ask." He thinks about it. "That is what a good clerk does," he says. You cannot tell if it was praise`, tut: 3, up: 'stewardship' },
  ],
});
export const NOCTU = (pal: string, p: number, who: string): Scene => ({
  title: 'The Statue', image: '🌙',
  text: `It had seemed a very good idea to put a hat on him. He is bronze, and a hero of the war with Pyrrhus, and nobody has put a hat on him before.\n\n${pal} is on his shoulders when the arm comes off. It makes a noise like the end of the world. There is a light at the end of the street, and then there are four, and they are running. ${pal} has done something to his ankle. ${who ? 'You think of what will be said at home.' : 'You could be over that wall, and nobody would ever know that you had been there.'}`,
  opts: [
    { k: 'stay', say: 'Stay with him, and say that it was you.', then: `They take you home between them, with the arm. ${who ? `${who} hears it all, and pays for it, and does not raise his voice.` : 'You mend it for them, in the end: a month of holding the ladder for a smith.'} ${pal} has never forgotten it, and he limps a little to this day, so that he should not`, g: { popularity: 2, stress: 4 }, pal: 1, tut: -5 },
    { k: 'carry', say: 'Get him on to your back, and run.', p, then: `You did not know that you could run like that, or that ${pal} could stay so quiet. You go through a laundry. When you put him down you are both laughing too much to stand. In the morning the arm is lying at the hero's feet, with the hat in it`, g: { stress: -10 }, up: 'martial', pal: 1, bad: `You get as far as the laundry. There were two more of them, coming the other way`, bg: { health: -3, stress: 6 }, btut: -8 },
    { k: 'over', say: 'Over the wall.', then: `You lie on your face in somebody's lettuces and hear them take ${pal} away. He does not tell them who was with him. You keep thinking that he will say something about it, afterwards, and he never does`, g: { stress: 8 }, also: 'he remembers it' },
  ],
});

/** A few days off, by age. */
export const REST = {
  baby: { name: 'Sleep, and Eat, and Sleep', desc: 'There is not much else to be done yet, and you do it well.', lines: ['You sleep. When you wake up you are a little longer.', 'You have found your foot. It is an excellent foot.', 'You are fed, and you laugh, and nobody ever finds out at what.'] },
  small: { name: 'Stay in Bed', desc: 'A few days with the blanket up, and soup, and nobody asking you anything.', lines: ['You make a cave of the blanket. Soup is brought to the cave.', 'You count the cracks in the ceiling. One of them is Sicily.', 'You are not ill, but you are getting quite good at it.', 'You lie and listen to the street, and know by the shoes who is going past.', 'It rains, and you have nowhere to be. There is nothing better than that.', 'The bed is a ship. Somebody wades out to it with a bowl of soup.'] },
  big: { name: 'A Few Days at the Farm', desc: 'No lessons, and no shoes. The bailiff\'s wife thinks that you are too thin.', lines: ['You sleep in the hay, and are fed five times a day by a woman who does not believe that you have eaten.', 'You are allowed to drive the oxen. They know the way.', 'You lie in the stream with your hat on. The goats come to look.', 'You mend a wall with an old man who says nine words in two days. It is a good wall.', 'You eat figs off the tree until you cannot, and then you lie under it.', 'It rains for three days. You play the bailiff at draughts, and he lets you win, and then he does not.'] },
  bigStreet: { name: 'Do Nothing for a Few Days', desc: 'Lie on the roof, where it is warm, and let them call you.', lines: ['You lie on the roof and look at the swifts. You hear your name twice, a long way down.', 'You go down to the river with a line and no hook, so as not to be disturbed.', 'You lie on a warm wall next to a cat. After an hour or so neither of you moves over.', 'You find a heap of old sails by the docks, and nobody else has found it.', 'You sleep until the sun has gone round to the other side of the street.', 'You do nothing at all, and by the evening you are quite good at it.'] },
} as const;

// ————————————————— Sixteen to twenty —————————————————
export interface Stage { id: 'forum' | 'table' | 'temple' | 'money' | 'abroad' | 'great'; name: string; from: number; door: string; ids: readonly string[] }
export const STAGES: readonly Stage[] = [
  { id: 'forum', name: 'the courts and the Rostra', from: 18, door: 'when you have followed a great man for a month', ids: ['plead_case', 'speech_rostra'] },
  { id: 'table', name: 'your own table, and men of your own', from: 18, door: 'when you have paid two calls', ids: ['banquet', 'patronage', 'ask_favour', 'cultivate_informants', 'household_style', 'choose_ambition'] },
  { id: 'temple', name: 'the seers and the strange gods', from: 18, door: 'when you have sacrificed once', ids: ['consult_haruspex', 'join_cult', 'seek_vates', 'choose_patron'] },
  { id: 'money', name: 'ventures, and money put out', from: 19, door: 'when you have a calling, or have gone through your affairs twice', ids: ['finance_venture', 'estate_orders', 'lend_to_senator', 'buy_servant', 'institor_send', 'mercator_go'] },
  { id: 'abroad', name: 'letters and friends abroad', from: 19, door: 'when you have served or travelled abroad', ids: ['ext_letter', 'ext_gift', 'ext_news', 'ext_commend', 'abroad_letter', 'abroad_season'] },
  { id: 'great', name: 'games, buildings and great prosecutions', from: 20, door: 'when you have pleaded three cases', ids: ['prosecute', 'private_games', 'endow_building', 'great_work'] },
];

// ————————————————— From fifty-five —————————————————
export const TEACH: Record<StatKey, Lines> = {
  oratory: { yes: ['You make {n} say it again, and leave out half. It is twice as good.', 'You sit at the very back, with your eyes shut, and put up your hand whenever you cannot hear {n}. By the end your hand stays down.'], no: ['{n} has a cold, and an opinion about your oratory.', 'You tell {n} how it was done in your day. You are still telling him when it gets dark.'] },
  martial: { yes: ['You cannot do it any more. But you can see what {n} is doing wrong from across the field, and you have a stick.', 'You have {n} mount from the wrong side until it is not the wrong side.'], no: ['{n} is quicker than you were, and knows it, and does not listen.', 'You take the wooden sword to show {n}, and have to be helped to a bench.'] },
  intrigue: { yes: ['You walk {n} round the Forum, and ask who was lying. He has two out of three.', 'You tell {n} what each of them wanted from you, thirty years ago, and what they said that they wanted.'], no: ['You tell {n} a secret, and it is round the baths by the evening.', '{n} says that people are not really like that. You had forgotten that anybody thought so.'] },
  stewardship: { yes: ['You give {n} a year of the accounts, with one false line in it. He brings it back with two.', 'You take {n} round a farm at noon, and ask him what is missing. It is the noise.'], no: ['{n} adds it up, and it comes to a different sum, and he goes to the baths.', '{n} would like to know when there will be something to eat.'] },
  learning: { yes: ['You read with {n} until the lamp goes out, and then you both find that you know the rest.', '{n} asks you a thing that you cannot answer. You are so pleased that you go and look it up.'], no: ['You and {n} have the same page open for a month. There are a great many flies.', '{n} asks whether it is a long book. It is a long book.'] },
};
export interface Quarrel { q: string; yes: string; no: string }
export const DOOR_QUARRELS: readonly Quarrel[] = [
  { q: 'Two bakers have one oven.', yes: 'You give one of them the mornings, and the other the evenings. They both think that they have won.', no: 'They go away agreeing about one thing, which is you.' },
  { q: 'A widow and her late husband\'s brother have half a mule each.', yes: 'You buy the front half, and give it to the back.', no: 'It is a very old mule. It settles the matter itself, while you are thinking.' },
  { q: 'A wall has come down in the night, on both sides.', yes: 'You make each of them carry up the other\'s stones. By noon they are arguing about lime, like friends.', no: 'You go to look at it, and stand on the wrong side, and that is that.' },
  { q: 'A father says that the boy hit him. The boy says so too.', yes: 'You send the father out, and then the boy, and then you send them home by different streets. They have to wait for each other at the door.', no: 'They both turn on you. It does them a great deal of good.' },
  { q: 'Somebody has sold the same well twice.', yes: 'You ask who has the rope. Nobody had thought about the rope.', no: 'The third buyer arrives while you are speaking.' },
  { q: 'There is a dead man\'s ring, and there are two women.', yes: 'You ask which of them had known that it was glass.', no: 'You give it to the one who is crying. It is the wrong one who is crying.' },
  { q: 'Two brothers have not spoken since the funeral. They ask you to tell each other so.', yes: 'You carry it back and forth for an hour, and leave out more of it each time. In the end there is only the weather.', no: 'You carry it back and forth for an hour, exactly. That was the mistake.' },
  { q: 'A dyer upstream, a laundry down.', yes: 'Blue on some days, and white on the others. You have it written on the bridge.', no: 'You find for the laundry. In the morning your own tunics are green.' },
  { q: 'A man has let his friend\'s house to a third man, who keeps bees.', yes: 'The bees have a lease, as you point out, and the others have not. They all sit down.', no: 'You had not known that they would bring the bees.' },
  { q: 'It was a joke, says one. It was a leg, says the other.', yes: 'He is to carry him to the baths and back until it mends. They were seen last week, going there, and it has mended.', no: 'You laugh. You should not have laughed.' },
  { q: 'Eleven heirs, and one bed.', yes: 'You have them say what they remember of him, one after the other. By the seventh there is only one who wants the bed.', no: 'They leave with a piece of it each.' },
  { q: 'He was to have married her at the vintage. It is now the second vintage.', yes: 'You ask him what he is afraid of. It is her aunt. You go and talk to the aunt.', no: 'He says that he will think about it. She has brought her brothers.' },
];
export const HOUSE_WORDS: Lines = {
  yes: ['They ask you third, and the fourth man says that he agrees with you, and so does the ninth.', 'You say that you remember the last time that this was tried. You are the only one who does. You tell them how it ended.', 'You get up slowly. It is worth a good deal, getting up slowly: by the time that you are standing there is nobody talking.', 'You say nine words. They are still saying them on the steps.'],
  no: ['You tell them about the last time that this was tried. It was not this.', 'You lose the end of the sentence, and they wait for it, kindly.', 'A young man says that things have changed. They laugh, and it is not at him.', 'You sit down, and find that you had been speaking to the other question.'],
};
export interface Part { id: 'accounts' | 'callers' | 'letters'; name: string; gone: readonly string[]; stat: StatKey; does: string; give: string }
/** What an old man can put into his son's hands and still be the head of the house. */
export const PARTS: readonly Part[] = [
  { id: 'accounts', name: 'The accounts and the farms', gone: ['manage_estates', 'estate_orders'], stat: 'stewardship', does: 'he keeps what you own in repair', give: 'You give {n} the keys of the chest, and the names of the two bailiffs who can be believed. He weighs the keys in his hand.' },
  { id: 'callers', name: 'The morning callers', gone: ['receive_callers', 'patronage'], stat: 'oratory', does: 'he sits in the hall at dawn, and you do not', give: 'You have your chair moved back a yard, and {n}\'s put where it was. They all see it. You go back to bed, and lie there listening.' },
  { id: 'letters', name: 'The letters abroad', gone: ['ext_letter', 'ext_gift', 'ext_news', 'ext_commend', 'abroad_letter'], stat: 'intrigue', does: 'he writes to your friends in his own hand', give: 'You go through the box with {n}: who can read, who cannot and says so, who cannot and does not. It takes until midnight.' },
];
/** What there is to put in order, one a year. */
export const ORDER: readonly { name: string; text: string; heir: number; prestige?: number }[] = [
  { name: 'what you owe, and what is owed to you', text: 'You have it all written out on one sheet, in large letters. It is a shorter list than you had thought, and there are two names on it that surprise you.', heir: 2 },
  { name: 'the letters', text: 'You sit by the brazier with forty years of them. You keep eleven. Three men whom you never liked will sleep better, if they ever hear of it.', heir: 2 },
  { name: 'the stone, and what is to be on it', text: 'You walk out along the road and choose the place, under a tree, near enough for people to read it without getting down. You write the words yourself. Then you cross out half of them.', heir: 2, prestige: 1 },
];
