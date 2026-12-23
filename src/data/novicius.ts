// The recruit's first year (R555): what lies between the oath and the first battle. One scene a month, played by
// engine/novicius.ts. {n} is the man in the next blanket, {o} another of the tent, and Button is a boy of the tent beside it.
//
// - Eight men, one tent, one mule (Polybius 6.33). The day's twenty miles, and the load (Vegetius 1.9, 1.19; the forked
//   pole belongs to Marius, Plutarch, Marius 13). The corn was given out unground, and each tent ground its own.
// - Pay came with the price of food, clothes and any new arms taken off it (Polybius 6.39.15).
// - The night guard: four horsemen went the rounds and took the tablet from each post; if the man slept they called those
//   near to witness it and went on. At dawn the tribunes sat; one touched him with a cudgel, and the camp did the rest
//   (Polybius 6.35-37). A thief in the camp was beaten in the same way (6.37.9). The recruits' oath was to steal nothing,
//   not even one alone, but to bring what they found to the tribunes (6.33.1).
// - Recruits were taught to swim, in armour, so that a river should not stop them (Vegetius 1.10).
//
// 218 BC. Two armies met on the Trebia, and a man levied that spring stood in one or the other:
// - Tiberius Sempronius Longus took two legions to Sicily, with the fleet; at Lilybaeum the praetor Marcus Aemilius had just
//   beaten off a night attack from thirty-five ships; Sempronius took Malta; the enemy's ships burned the fields of Vibo
//   (Livy 21.49-51). Called back, he made his men swear to be at Ariminum on a named day before bedtime, and they came
//   there in forty days, by way of Rome (Polybius 3.61, 3.68).
// - The Boii rose, and shut up the praetor Manlius in the village of Tannetum; the praetor Gaius Atilius was sent with a new
//   legion and five thousand allies, and relieved him without a fight, for the Gauls had gone (Livy 21.25-26). In the autumn
//   Publius Scipio took over these men, new and shaken (21.39), was beaten and wounded by the Ticinus, and lay by
//   Placentia. There some two thousand Gauls of his own camp rose in the night, killed the Romans near them, and went
//   over to Hannibal with the heads (Polybius 3.67).
// - After the Trebia the beaten army lay shut up in Placentia, and all that it ate came up the Po in boats (Livy 21.57).
import type { Beat } from '../engine/scenae';

const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

export interface TiroTold {
  n: string; N: string; o: string; O: string;
  /** what he chose in an earlier scene of the year */
  did: (scene: string) => string;
  odds: (stat: 'martial' | 'intrigue' | 'oratory' | 'stewardship', dc: number) => number;
  year: number;
  /** the one of the two who comes from no river: a Batavian swam the Rhine in his armour (Tacitus, Annals 2.8; Agricola 18) */
  dry?: string;
  men: string; // "the legion", "the cohort"
}
export interface TiroScene {
  id: string; title: string; image: string;
  /** the months (0-11) when it can be; absent: any */
  months?: number[];
  beat: (t: TiroTold) => Beat;
}

export const TIRO: TiroScene[] = [
  { id: 'march', title: 'Twenty Miles', image: '🧳', beat: (t) => ({
    text: `They march you twenty miles, and then they march you back. It is not to get anywhere. You have the mail, the shield, the two javelins, bread for three days, a stake for the rampart, and a thing like a sieve that nobody has explained. By the eighth mile you know every one of them by the place where it hurts.\n\nYour left boot was made for a man with a different foot. ${t.N} has been watching you not mention it. "They told me that one gets used to the boot," he says. "It is the other way about."`,
    opts: [
      { say: 'Say nothing, and walk.', then: 'You walk. In the evening the boot has to be got off you by two men, and there is something in it that had been a heel. The centurion looks into it, and at you, and makes a mark on his tablet, and it is not a bad mark', g: { regard: 4, health: -4 }, k: 'walked' },
      { say: 'Stop, and pack it with wool from your blanket.', then: 'You are last into camp, with half of a blanket. The centurion has something to say about the first thing, and in the winter you will have something to say about the second. But you have two feet', g: { regard: -2, stress: -2 }, k: 'wool' },
      { say: `Change boots with ${t.n}, turn about.`, then: `One mile you limp, and one mile he does. It turns out that you can carry a good deal if someone else is carrying it every other mile. ${t.N} says that he has never had a brother, and that it must be like this, a pain in the foot`, g: { bond: 6, health: -2 }, k: 'shared' },
    ] }) },
  { id: 'tent', title: 'Eight Men and a Mule', image: '⛺', beat: (t) => ({
    text: `The tent is leather, and ten feet across, and it has eight men in it, and what eight men have eaten. There is one dry place, by the pole, and one wet one, by the flap. The mule sleeps outside, and is thought to have the best of it.\n\n${t.O} has the dry place, because he was there first. You have the wet one. It has rained for three nights, and there is a stream now that comes in under your shoulder and goes out by your knee.`,
    opts: [
      { say: 'Dig a trench round the tent, in the rain, by yourself.', then: `It takes until the second watch. In the morning everybody is dry, and nobody says anything about it. But when you come in from the wood-party your blanket has been moved one place up from the flap`, g: { bond: 5, health: -3, regard: 2 }, k: 'trench' },
      { say: `Tell ${t.o} that the places go by turns from tonight.`, p: t.odds('oratory', 6), then: 'He looks round for somebody to laugh with. There is nobody laughing. "By turns," he says at last, as though it had been his own idea, and after that it is his own idea, and he keeps the list', g: { bond: 4, regard: 1 }, bad: '"Go and tell the mule," he says, and that is what they call you till the end of the month: the mule\'s lawyer', bg: { bond: -3, stress: 3 }, k: 'turns' },
      { say: 'Go and sleep with the mule.', then: 'He is warm the whole way along. He does not talk, and he does not put his elbow in your eye. On the third night you find that there is a man on the other side of him', g: { stress: -4, bond: 1 }, k: 'mule' },
    ] }) },
  { id: 'pay', title: 'Pay', image: '🪙', beat: (t) => ({
    text: `There is a table, and a clerk at it, and a sack, and a soldier with his sword drawn on either side of the sack. You have been looking forward to this for some time. "Name," says the clerk. He reads down the line of it with his finger. So much for corn. So much for the tunic. So much for a javelin, that you broke against the post because they had told you to throw it at the post. So much for the burial club.\n\n"I am not dead," you say. "It is for when you are," says the clerk. He pushes across what is left. It fits under a thumb.`,
    opts: [
      { say: 'Ask him to read you the line for the javelin again.', p: t.odds('intrigue', 5), then: 'He reads it again. He has put it down twice. He looks at it for some time, as one looks at a stain on a friend. "It is a long list," he says. The centurion behind you coughs', g: { money: 9, regard: 1 }, bad: 'He reads it to you again, slowly, with the whole century waiting behind you in the sun, and it is quite correct', bg: { stress: 3, bond: -1 }, k: 'read' },
      { say: 'Send half of it home, by the trader.', then: 'He takes it, and gives you a piece of a broken tile, and keeps the other piece. It is all the proof that there is. You think about that tile a good deal. In the autumn somebody\'s cousin brings a message: they have mended the roof, and is it true that you have a mule?', g: { money: -4, stress: -6 }, k: 'home' },
      { say: 'Drink it, with the tent.', then: `It goes as far as the third jug. ${t.N} makes a speech to the clerk, who is not there, and then to the mule, who is. In the morning you owe the burial club for a jug`, g: { money: -7, bond: 6, stress: -4 }, k: 'drunk' },
    ] }) },
  { id: 'theft', title: 'The Salt', image: '🧺', beat: (t) => ({
    text: `The salt has gone. It was the whole tent's, a pound of it, in a little bag that ${t.o}'s mother had sewn. When you gave your names in at the camp you all swore the same thing, one after another: that you would steal nothing, not so much as a man can carry off by himself, and that whatever you found you would bring to the tribunes. For stealing in the camp there is the cudgel, and there is no lighter thing.\n\nYou have found it. It is in the straw of the tent next to yours, under the blanket of a boy whom they call Button, since that is about the size of him. He has not even eaten it. He has been licking his finger and putting it in the bag.`,
    opts: [
      { say: 'Put it back in its place, and say that it had fallen behind the pole.', then: `${t.O} looks at the bag, and at the knot in it, which is not his mother's knot. He looks at you. "Behind the pole," he says. Button does not thank you. He cleans your boots, once, in the night, so that you should not know who it was`, g: { bond: 2, stress: -2 }, k: 'pole' },
      { say: 'Take it to the tribunes, as you swore.', then: 'The tribune hears it with his mouth full. He asks if it is a whole pound; if it is less than a pound it is a boy with his finger in a bag. You say that it had been a pound. They give him thirty strokes and not the cudgel, since he is new. He looks for you while they do it, along the line', g: { regard: 6, bond: -6, stress: 4 }, k: 'tribune' },
      { say: 'Tell your own tent, and leave it to them.', then: `They take him behind the horse lines, all seven. It does not last long. ${t.N} comes back first, and washes his hands, though there is nothing on them. "He held out his arms, so that we should not hurt his face," he says. "I wish that he had not done that"`, g: { bond: 3, stress: 5 }, k: 'tent' },
    ] }) },
  { id: 'rounds', title: 'The Third Watch', image: '🌙', beat: (t) => ({
    text: `There are four of them, on horses, and they come round in the night, and nobody knows when. At each post the man gives them a little wooden tablet with a mark on it, and in the morning the tribune counts the tablets. That is all. A child could do it. The one thing is that he has to be awake.\n\nYou have the third watch, by the ditch. The next post is Button's. ${t.did('theft') === 'tribune' ? 'He has not spoken to you since the salt. ' : ''}You have called across to him twice, softly, and there was no answer; and now, a long way down the line, you can hear a horse blow through its nose.`,
    opts: [
      { say: 'Leave your post, and go and kick him.', p: t.odds('intrigue', 6), then: 'It is forty paces there. You kick him, and you are back, and they are upon you, with your heart going like a mill. "Quiet night?" says the man with the lantern. Forty paces along you hear a small voice give the word, much too loud', g: { bond: 5, stress: 4 }, bad: 'It is forty paces there, and you are at the thirtieth of them. They have an empty post, and it is yours. The noise has woken Button, who gives the word like a lamb. In the morning you get the staff, twenty, and they tell you that you are lucky, and it is quite true', bg: { regard: -6, health: -8, bond: 4 }, k: 'kicked' },
      { say: 'Throw a stone at him.', p: 0.5, then: 'You hear it hit something, and the something says a word. By the time they come to him he is standing up, with his helmet on the wrong way round. They look at that for some time', g: { bond: 3, stress: 2 }, bad: 'You hear it go into the ditch. So do they. When they have been to him they come back, and ask you what it was, and you say a rat', bg: { stress: 6 }, k: 'stone' },
      { say: 'Stand still. It is his watch, and this one is yours.', then: 'You stand still. You hear them stop there. You hear them call two men out of the nearest tent, to come and look; that is how it is done. No one shouts. When they come to you they take your tablet, and say that it is a quiet night', g: { regard: 3, stress: 6 }, k: 'still' },
    ] }) },
  { id: 'cudgels', title: 'Two Lines', image: '🪵', beat: (t) => {
    const saved = /^kicked|^stone\+/.test(t.did('rounds'));
    return saved ? {
      text: `It is another boy who has slept, three nights after, at the river gate. You had not known him. ${t.men.charAt(0).toUpperCase()}${t.men.slice(1)} is drawn up in two lines, from the tribune's tent to the gate, and everybody has a stick. The tribune touches him on the shoulder with his own, quite lightly, as one might wake a man.\n\nButton is next to you. He has gone the colour of tallow. "That is me," he says. "That is me, there." The boy has begun to run.`,
      opts: [
        { say: 'Bring your stick down on the ground beside him.', then: 'So does the man after you. It goes down the line, not everybody, but a good many. He gets as far as the gate, on his feet. He may not come in again, and he may not go home. He stands out there until the evening, and in the morning he is not there', g: { bond: 4, regard: -3, stress: 3 }, k: 'ground' },
        { say: 'Strike, as you have been told to.', then: 'You find that it is not hard. That is what you think about afterwards. It was one of sixty, and it was not a hard one, and he looked round to see who it was', g: { regard: 4, stress: 7 }, k: 'struck' },
        { say: 'Take Button by the arm, and make him look at the ground.', then: 'You both look at the ground. You hear it come up to you and go by. He is on every watch after that with a thorn in his fist; you can tell him by the way that he shakes hands', g: { bond: 5, stress: 4 }, k: 'button' },
      ],
    } : {
      text: `They have stood Button up before the tribunes. It does not take them as long as the salt would have. ${t.men.charAt(0).toUpperCase()}${t.men.slice(1)} is drawn up in two lines, from there to the gate, and everybody has a stick. The tribune touches him on the shoulder with his own, quite lightly, as one might wake a man.\n\nIt is allowed to him to run. He is quick. He has always been quick. He is coming down between the lines with his arms over his head, and your place is about two thirds of the way.`,
      opts: [
        { say: 'Bring your stick down on the ground beside him.', p: 0.5, then: 'He looks at the stick, and at you. It takes less time than to say it. Some of those after you do the same. He is alive when he comes to the gate, and he goes through it; and nobody at home is allowed to open a door to him, but he had told you once that there was nobody at home', g: { bond: 3, stress: 2 }, bad: 'He looks at the stick, and at you. The man after you does not bring his down on the ground. The centurion had seen yours', bg: { regard: -5, stress: 6, health: -5 }, k: 'ground' },
        { say: 'Strike, as you have been told to.', then: 'He does not get as far as the gate. It is sixty men, and there is not one of them who did it. They all tell each other so in the evening, and some of them say it to you', g: { regard: 4, stress: 8 }, k: 'struck' },
        { say: 'Drop the stick, and stand there.', then: 'You get ten yourself, for that, across the back, from the vine-staff. You had not known that you were going to do it. In the tent they put lard on you, and ask what you had thought that you were doing, and you say that your hand had been wet', g: { health: -9, bond: 7, regard: -4 }, k: 'dropped' },
      ],
    };
  } },
  { id: 'river', title: 'In Up to the Chin', image: '🌊', months: [3, 4, 5, 6, 7, 8, 9], beat: (t) => ({
    text: `Whoever cannot swim is to learn it, and whoever can is to do it in his mail. It is a brown river, and it is going somewhere. The centurion explains that rivers do not have bridges in them where there is an enemy, and that he himself, when he was young, had swum the Po holding his teeth.\n\n${cap(t.dry ?? t.n)} is standing at the edge with his arms round himself.${t.dry && t.dry !== t.n ? ` ${t.N} is half-way over already, on his back, talking.` : ''} He comes from the hills. He has never been in more water than there is in a bucket, he tells you, without moving his lips.`,
    opts: [
      { say: 'Go in first, in your mail, and get to the other side.', p: t.odds('martial', 6), then: 'You get there. You are lower in the water than you like, and for part of the way you believe that you are walking. On the far bank there is a cow, which had not expected anybody', g: { regard: 5, bond: 1 }, bad: 'You get to the middle. They fish you out with a hurdle, and stand you on your head, and a good deal of the river comes out', bg: { health: -7, regard: 1 }, k: 'crossed' },
      { say: `Teach ${t.dry ?? t.n}, in the shallows, with your hand under his belly.`, then: 'It takes nine evenings. He swallows as much as he swims. On the ninth you take away the hand, and do not tell him, and he goes on for the length of a cart; and then he sees where your hand is, and sinks', g: { bond: 8, stress: -2 }, k: 'taught' },
      { say: 'Say that you have a cough.', then: 'You have a very good cough. You sit on the bank with the clothes, and see how it is done. It looks quite easy from there. You think about it afterwards, whenever you come to a bridge', g: { stress: -3, regard: -3 }, k: 'cough' },
    ] }) },
  { id: 'corn', title: 'The Hand-Mill', image: '🌾', beat: (t) => ({
    text: `They give you wheat. Not bread: wheat, in the grain, in your helmet, and there is a hand-mill to a tent, and it is the mule's whole reason for being there. You turn it for an hour, and there is enough to make a loaf that one can break a tooth on, and ${t.n} has.\n\nThere is a man in the lines who will grind it for you, for a fifth. He has a very fat dog. "Everybody does it," says ${t.n}, "that has any sense."`,
    opts: [
      { say: 'Grind it yourself, and learn to do it asleep.', then: 'In a month you can do it asleep. You have an arm on you like a smith\'s, only one, on the right, and it surprises somebody later on', g: { regard: 2, health: 3 }, k: 'ground' },
      { say: 'Pay him his fifth.', then: 'It is good flour, and there is a little chalk in it. You are not hungry; you are never quite not hungry. The dog knows you by the end of the week', g: { stress: -4, health: -2 }, k: 'fifth' },
      { say: 'Offer to grind for the two tents next to yours, for a tenth.', p: t.odds('stewardship', 5), then: 'You have three tents by the new moon, and a list. The fat dog comes and sits by you. His master comes also, after dark, with two friends, and finds eight of you there, all of them interested in grinding', g: { money: 14, bond: 4 }, bad: 'You have three tents by the new moon. Then his master comes, with two friends, and explains to you about the dog', bg: { health: -7, money: 4 }, k: 'mill' },
    ] }) },
  { id: 'winter', title: 'First Winter', image: '❄', months: [10, 11, 0, 1], beat: (t) => ({
    text: `There is a hut now, instead of the tent, and you built it. It leans. There is a hole in the roof to let the smoke out, and what it does is to let the snow in. It gets dark at the ninth hour. You have told each other everything that you know. ${t.O} has told it twice.\n\n${t.did('march') === 'wool' ? 'You have half a blanket. The other half is in a boot. ' : ''}${t.did('march') === 'shared' ? `${t.N} still has your left boot, and you have his. ` : ''}Tonight nobody can sleep for the cold, and ${t.n} says that in his country, on a night like this, one of them would tell a lie, and the rest had to say where it was.`,
    opts: [
      { say: 'Tell them about home, with a lie in it.', p: t.odds('oratory', 5), then: 'You tell them about the well, and the brother who fell down it, and what he said when he came up. They have it to pieces for an hour. It was not the brother. It was that there was a well', g: { bond: 7, stress: -5 }, bad: 'You tell them about the well. Somebody asks how your mother is, and it turns out that you cannot go on just then. They talk about the mule until you can', bg: { bond: 4, stress: 2 }, k: 'lie' },
      { say: 'Get up, and mend the roof.', then: 'You mend it by feel, on your belly, with turf. When you come down again you cannot feel anything. They have kept your place warm by the simple method of all being in it', g: { bond: 4, health: -4, regard: 2 }, k: 'roof' },
      { say: 'Lie still, and count how long there is to go.', then: `${t.year >= -13 ? 'Twenty years, and then they keep you for a while longer under another name.' : 'Six campaigns at the least; ten, if they need you; sixteen, if things go badly.'} You work it out in nights. About midnight you come to a number, and go to sleep from the size of it`, g: { stress: -2 }, k: 'counted' },
    ] }) },
  { id: 'novus', title: 'The New Man', image: '🪖', months: [1, 2, 3, 4], beat: (t) => ({
    text: `There is a new man in the wet place by the flap. He has got a boot that does not fit him. He has asked ${t.o} what the thing like a sieve is for, and ${t.o} has told him, and it is not true.\n\nHe is looking at you. You wonder what at; and then you see that you had been sitting there for some time with your sword across your knees, rubbing it, and had not once had to look at it. "Have you been in long?" he says.`,
    opts: [
      { say: 'Tell him about the boot.', then: `"One gets used to the boot," says ${t.n}, not to anybody. You tell him that it is the other way about. You show him how to pack it${t.did('march') === 'wool' ? ', since it is the one thing of which you know more than anybody' : ''}. It is about all that you know, and it takes you half an hour`, g: { bond: 5, stress: -3 }, k: 'boot' },
      { say: t.did('cudgels') === 'struck' || t.did('rounds').startsWith('still') ? 'Tell him about Button.' : 'Tell him about the third watch.', then: 'You tell it to him from beginning to end, in the order in which it happened, and leave nothing out about yourself. When you have done the tent is very quiet. He is on watch that same night, and at dawn he is standing there with his eyes open like a hare', g: { regard: 4, stress: 1 }, k: 'button' },
      { say: 'Say: "A year."', then: '"A year!" he says. He says it again to himself later on. You lie and listen to the rain. It had seemed to you, till he said it, to be rather a short time', g: { stress: -1, regard: 1 }, k: 'year' },
    ] }) },
];

/** 218 BC, with Sempronius to Sicily and back; or with the new legion against the Boii, and then under Scipio. By month. */
export const TIRO_218: Record<'semp' | 'atil', Record<number, TiroScene>> = {
  semp: {
    5: { id: 'lilybaeum', title: 'Lilybaeum', image: '⛵', beat: (t) => ({
      text: `It is an island, then, and it is hot, and there are a hundred and sixty ships in the harbour. They have put your legion in them, and taken it out again, and put it in. The consul Sempronius means to cross to Africa and finish it there, before the summer is out. He says so himself, from a rostrum, with his arm.\n\nAcross that water is Carthage. In the spring they had come over with five and thirty ships by moonlight, and the man on the watch-tower had seen the sails. You have the watch-tower now, with ${t.n}. There is a moon. There is something on it, very small, on the edge.`,
      opts: [
        { say: 'Light the fire.', p: 0.4, then: 'It takes a long time to catch, and then the whole coast has it, from tower to tower. There are seven of them. They stand off when they see the lights, and turn. The praetor sends up a jar of wine, addressed to the eyes of the tower', g: { regard: 7, stress: 2, bond: 2 }, bad: 'It takes a long time to catch, and then the whole coast has it. Four thousand men get out of bed. It is a fishing boat out of Drepana, with an old man and his wife in it, very much astonished', bg: { regard: -3, stress: 4 }, k: 'fire' },
        { say: 'Wait, and be sure of it.', p: 0.6, then: 'You wait until you can see the oar. It is one oar. It belongs to an old man who has been fishing for squid. Next day the men of the next tower, who had lit theirs, are carrying water', g: { regard: 3, stress: 3 }, bad: 'You wait until you can see the oars. There are a great many of them. By then the next tower has lit its fire, and the tribune wishes to know what you had been looking at', bg: { regard: -5, stress: 5 }, k: 'waited' },
        { say: `Wake ${t.n}, and ask him what he sees.`, then: `"Water," he says. Then he says: "Money." He has worked it out: if it is they, and you light it, it is a crown, and if it is not, it is the staff; and there are two of you, and only one back between you if you both say the same thing. You both say the same thing. It is a squid-boat`, g: { bond: 6, stress: -2 }, k: 'asked' },
      ] }) },
    7: { id: 'vibo', title: 'The Fields at Vibo', image: '🔥', beat: () => ({
      text: `The Carthaginian ships are not off Sicily any more. They are behind you, in Italy, at Vibo, and by the time that you have been put across to look for them they have been and gone. There is a smell of bread. It is the corn.\n\nAn old man is walking up and down in what had been his field, with his hands behind him, looking at the ground as though he had dropped something. His house is standing. He has a jar of oil under his arm. He sees the standards, and comes over to you, since you are at the end of the line. "You are ours?" he says.`,
      opts: [
        { say: 'Give him your bread for the day.', then: 'He takes it, and looks at it, and gives you the oil. You try to make him take it back. In the end you go down the road with a jar of oil, and all eight of you eat it on nothing', g: { bond: 3, stress: -4, health: -1 }, k: 'bread' },
        { say: 'Ask him how many ships, and which way.', then: 'He had counted them, on the beads of a string, as one counts sheep: twenty. They had gone south, with his two mules. You take the string to the centurion. He looks at you, as he had looked at the boot', g: { regard: 5 }, k: 'ships' },
        { say: 'Take the oil.', then: 'He gives it up at once. He had thought that you would. It is good oil. That evening nobody asks where it is from, and in the night you hear somebody get up and be sick', g: { money: 6, stress: 4 }, k: 'oil' },
      ] }) },
    10: { id: 'ariminum', title: 'Forty Days', image: '🛤', beat: (t) => ({
      text: `Hannibal is over the Alps. Nobody is to go to Africa. The consul has had you all swear to it, by tents, that you will be at Ariminum on a day which he named, before it is time to go to bed; and then he has let you go. There is no column. The whole army is walking up Italy by itself, in heaps, like people coming home from a fair.\n\nYou have come through Rome. They stood along the street, and were quiet, and a woman ran out and buttoned ${t.n}'s cloak. That was nine days ago. It is sleeting. You have twelve days left in which to do what the milestones say is fourteen, and here is a turning, and a stone on it, and it is the road to your mother's house.`,
      opts: [
        { say: 'Go. It is one night. You will make it up on the flat.', p: t.odds('martial', 6), then: 'She does not know you. Then she does. She puts seven eggs into you, and says that you have got thin, and that you have got fat. You run a good part of the next eleven days. You come into Ariminum with the lamps lit, on the day, at bedtime, and give your name', g: { stress: -9, health: -4 }, bad: 'She puts seven eggs into you. You run a good part of the next eleven days, and you come into Ariminum with the lamps out. The optio is sitting at the gate with the list, and one name on it', bg: { stress: -6, health: -8, regard: -6 }, k: 'home' },
        { say: 'Go on with the tent.', then: 'You look at the stone, and it says how far. Nobody says anything about it. After about a mile it seems that everybody has at one time or another come past a stone. You are at Ariminum two days before the day, and sleep through them', g: { bond: 6, stress: 3, regard: 2 }, k: 'on' },
        { say: 'Give the message to a carter, and go on.', then: 'You give him three coins, and tell him what to say, and he says it over: that you are well; that you are going north; that you have a mule. In the spring you hear that he had got it all right, but for the mule. He had said that you were a mule', g: { money: -3, stress: -3, regard: 1 }, k: 'carter' },
      ] }) },
  },
  atil: {
    5: { id: 'tannetum', title: 'The Road to Tannetum', image: '🌲', beat: (t) => ({
      text: `You had been told Spain. Then the Boii rose, up by the Po, and drove the settlers of the new colonies off their land into Mutina; and the army that went to help them walked into a wood. What is left of it is in a village called Tannetum, eating what comes up the river by boat. So the praetor Atilius has been given a legion to go and fetch it, and that is you. You have had your sword for nine weeks.\n\nThis is the wood. There is one road in it. By the side of the road there is a Roman shield, propped up against a tree, quite carefully, as though somebody had meant to come back for it.`,
      opts: [
        { say: 'Keep your eyes on the back of the man in front.', then: 'You know that back now. There is a darn in it like a fish. You look at the fish for eleven miles, and then there is light, and a village with people in it, thin, and shouting. The Gauls had heard that a legion was coming. It had not occurred to them to ask how old it was', g: { stress: 3, regard: 2 }, k: 'back' },
        { say: 'Go out on the flank with the skirmishers, and see what is in there.', p: t.odds('martial', 6), then: 'There is nobody in there, and there has been, and not long ago. The ashes are warm. You bring back a cloak-pin in the form of a horse, and the news, and the whole column begins to breathe', g: { regard: 5, stress: 2 }, bad: 'There is nobody in there, but for one, and he is in a tree. He is about twelve. It is a very good shot, for twelve', bg: { health: -9, regard: 2 }, k: 'flank' },
        { say: 'Take up the shield, and carry it as well as your own.', then: 'There is a name inside it. You ask for him at Tannetum, up and down the street. He is there, and he has a bandage on, and he is sitting on a step. "I had only put it down," he says. "It was getting in my way"', g: { bond: 3, health: -2, stress: -4 }, k: 'shield' },
      ] }) },
    7: { id: 'mutina', title: 'The Colony of Placentia', image: '🏚', beat: () => ({
      text: `They had given out the land at Placentia in the last days of May, six thousand families, by lot. You are helping to put up the wall round it. The Gauls whose land it had been come to the gate on market days, and sell the colonists cheese.\n\nThe man at the next post is a colonist called Cominius. He has been driven off it once already. He takes you out to see his field, and there is another man in it, ploughing. They know each other. "He says that his grandfather is buried in it," says Cominius. "It is true. I have found him."`,
      opts: [
        { say: 'Say that it was given to Cominius by the Roman people.', then: '"That is what I tell him," says Cominius. He goes and stands at the end of the furrow with his arms folded. The other comes up to him with the oxen, and stops, and waits, and has all the time in the world. It is a thing that you remember in the winter', g: { regard: 3, stress: 2 }, k: 'lot' },
        { say: 'Ask the Gaul what he wants for his grandfather.', then: 'He wants a corner, with a thorn hedge round it, and to come there once a year. Cominius thinks about that. You all three pace it out. It is the only treaty that you ever make, and it holds until December', g: { stress: -4, bond: 1 }, k: 'corner' },
        { say: 'Buy a cheese.', then: 'It is a large one, with a hole in the middle where he carries it on a stick. He asks how many of you there are, in a friendly way. You have told him before you have noticed that it was a question', g: { money: -2, health: 3, bond: 3 }, k: 'cheese' },
      ] }) },
    10: { id: 'galli', title: 'The Night of the Gauls', image: '🌑', beat: (t) => ({
      text: `Scipio has you now, the consul, and you had two days of him. There was a horse-fight by the Ticinus that you did not see. What you saw was the consul carried by, white, with his son walking beside him, a boy of your own age; and then the bridge, and the men breaking up the bridge.\n\nNow it is the camp by Placentia. There are two thousand Gauls in it, on our side, in the lines next to yours. They have very good songs. Tonight there are none. You had woken because of that. ${t.N} is asleep. Somebody is standing in the flap of the next tent with his back to you, wiping something on the leather.`,
      opts: [
        { say: 'Shout, as loud as you can.', p: t.odds('martial', 5), then: 'You had not known that you had such a voice. The whole street of tents gets up at once, all in its shirt, with whatever was next to its hand. They are gone over the rampart by then, two thousand of them, to Hannibal, with something in their cloaks. But they had nothing out of your street but the one tent', g: { regard: 6, bond: 5, stress: 6 }, bad: 'You shout, and he turns round. You have a blanket, and he has a sword. Then there are eight of you, and it is over; and all along the lines you can hear that it is not over', bg: { health: -12, bond: 5, stress: 6 }, k: 'shouted' },
        { say: `Put your hand over ${t.n}'s mouth, and wake him, and then the next.`, then: 'You go round the tent like that, from one to another, on your knees: a hand on the mouth, and the lips at the ear. You sit in the dark, all eight, with your swords, looking at the flap. It moves once. In the morning you find out what had been in the next tent, and that they had taken the heads', g: { bond: 9, stress: 7 }, k: 'hand' },
        { say: 'Lie quite still, and breathe like a man asleep.', then: 'You hear him listen. Then he is gone, and there are a great many feet, all going one way. When it gets light they call the roll, and at the next tent nobody answers. You do not tell the others that you had been awake. You tell it to somebody forty years after', g: { stress: 12 }, k: 'still' },
      ] }) },
  },
};
/** The first winter after the Trebia, for either army: Placentia. */
export const PLACENTIA: TiroScene = { id: 'placentia', title: 'What Comes Up the River', image: '❄', beat: (t) => ({
  text: `Those who got away are in Placentia, and so are you. The gates are shut. Hannibal's Numidians go round the outside like boys round an orchard, and everything that you eat comes up the Po in a boat, at night, with straw round the oars.\n\nThere are ten thousand men in a town that has not got all its roofs yet. You sleep in a cooper's shop, in the barrels. ${t.O} has not said a word since the river. He sits and looks at his hands. ${t.N} says that they are only hands. "I know that," says ${t.o}. It is the first thing that he has said.`,
  opts: [
    { say: 'Go down at night, and pull the boats in.', p: t.odds('martial', 5), then: 'You stand in it again, up to the waist, and it is no warmer. But this time it is corn that you are handing across. On the fourth night there is a cheese in it, and the bargemaster says that he had not seen a cheese', g: { regard: 5, bond: 4, health: -3 }, bad: 'You stand in it again, up to the waist. They have an archer on the far bank, who has learned to shoot at the sound of straw', bg: { health: -11, regard: 3 }, k: 'boats' },
    { say: `Sit beside ${t.o}, and look at your own.`, then: 'You sit there for the best part of a week. On the sixth day he begins to pick at a stave with his nail, and then he asks if anybody has a knife. He makes a spoon. By the spring the whole of the cooper\'s shop has spoons', g: { bond: 8, stress: -5 }, k: 'spoon' },
    { say: 'Get out of a barrel each morning, and drill.', then: 'You do it by yourself on the first day, and with six others on the second, and on the third a centurion comes and tells you that you are doing it wrong. There are people at the windows. It is the first time since the river that anyone has been told that he was doing something wrong, and it cheers everybody', g: { regard: 6, stress: -3, health: 2 }, k: 'drill' },
  ] }) };
