// A governor's year in the West after 407 (R709): what is left of a province, and one man of the place all through it,
// Domnulus, who keeps the land book and cannot stop talking. He and his daughter, the guest, the woman of the bagaudae and
// everything said here are invented. What they live in is not: the land book of crossed-out farms and the sum that never
// falls (Salvian, On the Government of God 4.6, 5.4-9; the Theodosian Code 11.28), the guest's third of the house, the owner
// choosing first (Theodosian Code 7.8.5, of 398), the bagaudae (Salvian 5.6), the bishop's court (Theodosian Code 1.27),
// Narbo shut up in 436 and Litorius' horsemen with two measures of wheat each (Prosper 1324), his end before Tolosa in 439
// (Prosper 1335; Hydatius 116). The engine is engine/gubernator.ts.
import type { Beat, Pick } from '../engine/scenae';

/** What a scene may know: the seat, the people across the line, and what he did before. */
export interface Gub {
  prov: string; seat: string;
  /** the people who hold the next land, one of them, and their town */
  folk: string; one: string; far: string;
  year: number;
  did: (scene: string) => string;
}
/** What a choice does to the province: its regard, its unrest, what the emperor thinks, and cases off the roll. */
export interface Weight { rep?: number; unrest?: number; caesar?: number; docket?: 1; edict?: 'publicani' | 'provincials' | 'balanced' }
export interface GubPick extends Pick { w?: Weight; bw?: Weight }
export interface GubBeat extends Beat { opts: GubPick[] }
export type GubPlace = 'desk' | 'yard' | 'hall' | 'market' | 'room';
export interface GubScene { id: string; title: string; image: string; beat: (p: Gub) => GubBeat }

const o = (k: string, say: string, then: string, g: Pick['g'], w?: Weight): GubPick => ({ k, say, then, g, w });
const r = (k: string, say: string, p: number, then: string, g: Pick['g'], w: Weight | undefined, bad: string, bg: Pick['g'], bw?: Weight): GubPick => ({ k, say, p, then, g, w, bad, bg, bw });

/** Told in this order, months apart, whoever governs; `needs` in the engine says which fit the land and the year. */
export const GUB: Record<string, GubScene> = {
  gub_arrival: {
    id: 'gub_arrival', title: 'The Way In', image: '🚪',
    beat: (p) => ({
      text: `You come to ${p.seat} toward evening. The gate is shut, and it takes some time to find the man with the key. The street behind it is swept. Somebody has hung a carpet out of a window for you, and somebody is taking it in again, since it looks like rain.\n\nYour office has forty clerks on the list, and nineteen come out to be introduced. The first of them is called Severianus, and he has a very clean collar. He explains how it goes. It is so much to have a complaint written down, so much to have it carried upstairs, and so much for the man who opens the door. It has always been so. They have had no pay from Ravenna since the spring. "We do keep the door shut, sir," he says, "or they would all come in."\n\nBehind him, against the wall, stands a small man with a very large book. He has a pen behind each ear, and he is trying not to say something.`,
      opts: [
        o('open', 'Have the door taken off.', 'It takes two men and a crowbar. There are eleven people standing behind it, and they were not expecting that. Severianus goes home with a headache. The small man with the book has sat down on it, and he is smiling at his knees', { stress: 2 }, { rep: 4, edict: 'provincials' }),
        o('fees', 'Leave it as it is, and ask what the governor\'s part has been.', 'Severianus tells you, and he seems relieved. It will come up every month, in a covered dish. The small man goes away with his book', { stress: -1 }, { rep: -3, edict: 'publicani' }),
        o('list', 'Have the fees written up beside the door, and let nobody ask for more.', 'It fills a board as long as a man. People come in from the country to have it read to them. There is one line about a fee for asking what the fees are, and it gets a laugh every time', { dignitas: 1 }, { rep: 1, edict: 'balanced' }),
      ],
    }),
  },
  gub_book: {
    id: 'gub_book', title: 'The Man With the Book', image: '📜',
    beat: (p) => ({
      text: `The small man with the large book is called Domnulus. He has kept the land book of ${p.prov} for twenty-six years, and he is telling you about his knee. "It goes before rain, sir, and also after, so one can't say it is any use, my wife says I should hire it out to a farmer." While he talks he turns the pages. Every page is a district. On every page some farms have a small cross beside them, and there are pages with nothing else.\n\n"Those don't pay. That one is woods now. That one burned, that one the son went for a monk, that one I don't know, sir, I went out there and I couldn't find it. But the sum at the bottom is the sum. It's what they paid when Theodosius was alive. So the others pay it for them, the ones without a cross. And then they get a cross."\n\nHe has a pen behind each ear. He has stopped talking, and it seems to be hard for him. "I've sometimes thought that somebody might change the sum," he says.`,
      opts: [
        o('true', 'Strike out the dead farms, and send Ravenna the true sum.', 'He sits down without being asked. He is at it all that night and the next, in red, with his wife holding the lamp. When he has it he reads it to you twice, because he has never written one before', { stress: 2 }, { rep: 8, unrest: -4, caesar: -6 }),
        r('rich', 'Leave the sum, and find out which rich men have given themselves a cross.', 0.55, 'There are fourteen. A senator\'s widow with eleven thousand olive trees has been woods since before you were married. Domnulus rubs her cross out with bread, and blows the crumbs away', { dignitas: 2, influence: 2 }, { rep: 6, caesar: 3 }, 'There are fourteen, and nine of them have a cousin at court. A letter comes from Ravenna asking kindly after your health. Domnulus puts the crosses back', { influence: -6, stress: 4 }, { rep: 1 }),
        o('same', 'Leave the book as it is.', '"Yes, sir," he says. "That is what they all," and he does not finish it. The clerks have a present for you at the end of the week, as they have for every governor who leaves the book as it is', { money: 500 }, { rep: -4, caesar: 2 }),
      ],
    }),
  },
  gub_guest: {
    id: 'gub_guest', title: 'Eleven People and a Door', image: '🏠',
    beat: (p) => ({
      text: `There is a farm that goes with your post, an hour up the road. The steward has come down from it on foot to say that there is a guest.\n\nThe guest is ${p.one}, and his name is Vithimer. He has a paper from the general. He has a wife, her mother, seven children and a cousin with one eye, and they have brought a door with them on the wagon, a good one, oak, because where they were last there was none. He was fifteen years in our army and has his Latin from there.\n\n"Is law," he says. "House is three. You pick first. Then I pick. Then rest is you." It is the law. It has been the law since Honorius was consul for the fourth time, and he has got it exactly right.`,
      opts: [
        o('best', 'Pick the side with the stove.', 'He nods, and picks the barn. "Is dry," he says. They hang the door on it before dark. By spring there has not been a thing stolen within two miles of that farm, and the steward has stopped sleeping with the axe', { stress: -1, money: 200 }, { unrest: -2 }),
        o('kitchen', 'Pick the end by the road, and leave them the kitchen.', 'He looks at you for some time, and says a word to his wife. By the end of the month her mother is cooking for both sides of the wall, and nobody can say who decided it. The steward has put on weight', { stress: -3, popularity: 1 }, { rep: 2 }),
        r('pay', 'Offer him twenty in gold to be somebody else\'s guest.', 0.5, 'He counts it, and has you count it. In the morning they are gone, and the door with them. Your neighbour up the valley does not speak to you again', { money: -800, stress: 1 }, undefined, 'He takes it with both hands. He is very much moved. In his country a man gives his guest a present on the first day, and he had begun to think that nobody here had been taught it. They stay', { money: -800, stress: 3 }),
      ],
    }),
  },
  gub_bagaudae: {
    id: 'gub_bagaudae', title: 'One of the Crosses', image: '⛓',
    beat: () => ({
      text: `The soldiers have brought in twelve of the bagaudae. They had four swords between them and somebody's silver spoons. The one who speaks for them is a woman called Rusticilla, with her hair cut off, and she does not wait to be asked.\n\n"Robbers? You want robbers? He came three times for one harvest, your man! Three times! The third time he took the seed! My husband went to law about it and there was a fee to go in and a fee to come out, and the judge has the farm now, he's got my farm, he's got geese on it! And I'm the robber!"\n\nBehind you Domnulus is whispering a page number. "She's one of the crosses, sir," he says. "Page forty. I had her down as woods."`,
      opts: [
        o('hang', 'Hang the four who had the swords, and send the rest to their landlords.', 'It is done at the third milestone, where it can be seen from the road. She is not one of the four. She walks back to a landlord with a rope round her waist, and she shouts the whole way, until you can\'t hear it', { stress: 6, dignitas: 2 }, { rep: -6, unrest: -7, caesar: 4 }),
        r('land', 'Promise them their land and two years without tax, if they go home and stay there.', 0.6, 'She calls you a liar. She calls you one again at the gate. In the autumn Domnulus goes up to page forty himself, on his knee, and comes back with a cheese and rubs out nineteen crosses', { stress: -3, popularity: 3 }, { rep: 9, unrest: -5, caesar: -2 }, 'She calls you a liar. The judge has cousins, and will not give back the farm, and by the time that you have the order written the twelve of them have gone back to the woods and taken a mule', { influence: -3, stress: 4 }, { rep: 2, unrest: 3 }),
        r('lost', 'Keep the swords and leave the door open. Write down that they got away.', 0.75, 'You have it written that the lock was old. She stops in the doorway and looks at you as if she would like to shout, and can\'t think what', { stress: -1 }, { rep: 4, unrest: 2 }, 'The captain had put a new lock on it that week, and had sent in the bill. He writes to Ravenna about it. He is a tidy man', { dignitas: -3, stress: 4 }, { rep: 4, unrest: 2, caesar: -8 }),
      ],
    }),
  },
  gub_bishop: {
    id: 'gub_bishop', title: 'The Shorter Queue', image: '⛪',
    beat: (p) => ({
      text: `Nine people came to your court this morning, and six of them were advocates. Outside the bishop's house there are sixty, and some of them have brought goats.\n\nYou walk across ${p.seat} to look. He hears them in his yard on a kitchen chair, with his sleeves rolled up. There is no fee. There is no clerk. A man says his piece, the other man says his, and the bishop says, "You owe him the calf. Next." He was a soldier once, or he was married once; people tell it both ways.\n\nHe sees you, and he does not get up. "Sit down," he says. "I've one here about a wall. You'll know more about walls than I do."`,
      opts: [
        o('sit', 'Sit down, and hear the one about the wall.', 'The wall is a foot too far to the left, and it was so in his father\'s time. You tell them to leave it, and to share the figs. They stand there looking at you. After a while you understand that they are waiting to be told what it costs', { stress: -4, popularity: 2 }, { rep: 6 }),
        o('send', 'Send him everything on your roll that is about a calf.', 'It goes over in two baskets. He has it done in nine days. Your clerks, who live on what people pay to be let in, eat their dinner that month without a word', { dignitas: -2, money: -300 }, { rep: 5, unrest: -3, docket: 1 }),
        o('law', 'Tell him that he may judge those who both agree to come to him, and nobody else.', '"That\'s the law," he agrees. "I\'ll have it put on the door." He has it put on the door in large letters. The next morning there are seventy', { dignitas: 3, stress: 2 }, { rep: -5, caesar: 2 }),
      ],
    }),
  },
  gub_letter: {
    id: 'gub_letter', title: 'The Cheese From the Other Side', image: '✉',
    beat: (p) => ({
      text: `There is a cheese on your table, and it has been cut open. The guard at the bridge did that. There was a letter in it, sewn into a cloth. It comes from ${p.far}, where ${p.folk} are, and anybody who carries letters from there is hanged, by us or by them.\n\nDomnulus has come in without the book. "She's twenty-eight," he says. "Prisca. She married one of them. We weren't pleased, sir, I won't say that we were pleased. He's some kind of sergeant. He has very good teeth. She sends one a year, and it's always in a cheese, because of the smell." He looks at the wall over your head. "I know what the rule is. I copied it out. I only wondered if I might have the cheese."\n\nYou have read the letter. The baby has walked. The well is low. And they have been baking all week, she says, bread for the road, for more men than she has ever seen there.`,
      opts: [
        o('gave', 'Give him both, and forget that you can read.', 'He puts the letter inside his shirt. He goes out, and he comes back and cuts the cheese in two, and leaves you the larger piece. He does not say one word while he is doing it', { stress: -2 }, { caesar: -2, rep: 3 }),
        r('spied', 'Give it to him, and have him ask her to write more often, and about bread.', 0.65, 'There are four more cheeses before the winter. You know where they will ride a week before they ride there, and the villages on that road are empty when they come. Domnulus reads you only the parts about bread', { influence: 5, dignitas: 2 }, { rep: 3, caesar: 5 }, 'There is one more cheese. Then there are none. Domnulus goes down to the bridge every evening for a month, and tells the guard about his knee', { stress: 9 }, { caesar: 2 }),
        o('took', 'Send the letter to the general, as the rule says.', 'The general is obliged to you. Three hundred men are waiting when they come, and it goes well. Domnulus brings you the book in the morning and turns the pages, and tells you what is on them, and nothing else', { dignitas: 4, stress: 5 }, { caesar: 5, rep: -2 }),
      ],
    }),
  },
  gub_leave: {
    id: 'gub_leave', title: 'What He Writes Under the Name', image: '📖',
    beat: (p) => {
      const b = p.did('book'), l = p.did('letter');
      const line = b === 'true' ? 'He changed the sum' : b === 'rich' ? 'He rubbed out fourteen crosses' : b === 'richNo' ? 'He tried it with the olive trees' : 'As before';
      return {
        text: `The new man will be here in a week, and your boxes are in the yard. Domnulus has brought the book to be signed. ${l === 'took' ? 'He lays it down and stands back from it. He has not mentioned his knee since the summer.' : l === 'spiedNo' ? 'He looks ten years older. There has been nothing from the other side.' : 'He tells you about the knee, about the roads, and about a governor in his father\'s time who had to be got out of a well.'}\n\nOn the last leaf, where no inspector looks, there is a list of the governors. There are thirty-one, and beside each of them he has put a few words, or his father has. "Fond of peaches." "Sold the lead." "Cried." Yours has the date, and nothing after it yet.${l === 'took' ? '' : '\n\n"I thought you might like to say," he says.'}`,
        opts: [
          o('see', 'Ask what he had thought of putting.', `He goes rather red, and writes it, and turns the book round. "${line}," it says. ${b === 'same' ? 'It says that for eleven of the others too' : 'He has underlined it. None of the others is underlined'}`, b === 'same' ? { stress: 4 } : { stress: -4, dignitas: 2 }),
          o('next', 'Write to the new man that he should listen to Domnulus, and let him finish.', 'It is the only thing that you have written this year that nobody told you to. The new man does listen, you hear afterwards. He says that it takes about four hours', { influence: -2, stress: -2 }, { rep: 6 }),
          l === 'took' || l === 'spiedNo'
            ? o('road', 'Leave him money, to be used at the bridge, for whoever comes over it with a cheese.', 'He counts it into the drawer where the red ink is. "I shall have to enter it," he says. He enters it', { money: -400, stress: -3 }, { rep: 3 })
            : o('rome', 'Ask him to come to Rome with you.', 'He walks with you to the first milestone, talking. There he stops. He says that it is a great honour, and that there is page nineteen to do. When you look round he is still at the stone, telling the mule-driver about it', { stress: -2, clients: 2 }),
        ],
      };
    },
  },
  // ————— the dated ones: Gaul, 436 to 439 —————
  gub_shoe: {
    id: 'gub_shoe', title: 'A Letter in a Shoe', image: '✉',
    beat: () => ({
      text: 'Domnulus went down to Narbo in the spring, to see for himself why it had so many crosses, and King Theodoric shut the town up behind him. That is half a year ago. Now a boy has come in from the salt marshes with one shoe on, and the letter is in the other.\n\n"Sir, I am well. The knee is a good deal better, which I put down to our having had no rain, and no dinner. There is no price for wheat, as there is no wheat. We have eaten the mules of the public post, for which I enclose a receipt. The bishop opened his store to everybody on Sunday, and it was shelves. People are very civil. Yesterday I saw two men take off their hats to a cat, and then I understood what they were doing. They say that Litorius is coming with the Huns. If you should be writing to him, sir, I would ask that he bring something with him."',
      opts: [
        r('boat', 'Buy what wheat there is, and send it in by the lagoon, at night, with the salt boats.', 0.55, 'Seven boats go, and six get in. It is two days\' bread for the town. The bishop has it baked with the doors open, so that nobody can say afterwards that there was more', { money: -1500, dignitas: 3, popularity: 3 }, { rep: 10 }, 'Seven boats go. There was no moon, but there were geese. The Goths have bread for two days, and send you back the sacks', { money: -1500, stress: 6 }, { rep: 4 }),
        o('ride', 'Send every sack you have to Litorius, and ask to ride in with him.', 'He writes back two words: "Bring horses." He is a man who sleeps in his boots, and he has been thinking about the sacks himself. All that winter there is a noise of grinding in every barn from Arelate to the river', { money: -600, influence: 2, stress: 3 }, { rep: 5, caesar: 3 }),
        r('plead', 'Send to Theodoric, and ask him to let the women and children out.', 0.35, 'He lets out four hundred by the west gate, one by one, and counts them himself. He has little girls of his own, it is said. They are fed at Arelate. One of them has a pen behind her ear, and will not say who gave it to her', { dignitas: 5, stress: -3 }, { rep: 8, caesar: -3 }, 'He receives your man well, and gives him dinner. There were eleven dishes, your man says. The answer was no', { stress: 6 }, { rep: 2, caesar: -3 }),
      ],
    }),
  },
  gub_wheat: {
    id: 'gub_wheat', title: 'Two Measures Each', image: '🐎',
    beat: (p) => ({
      text: `It is still dark, and very cold, and there are some thousands of horses standing in it without a sound. Each man has two measures of wheat across his saddle, in a sack. ${p.did('shoe') === 'ride' ? 'A good deal of it is yours. ' : ''}They are Huns, most of them. Litorius goes down the line and pulls at the knots. He says nothing about glory. "Don't stop for anybody," he says. "You're bakers' boys."\n\nThen it is light, and you are going through the Gothic camp at a gallop, past men with one leg in their trousers. You see a pot boiling over. You see the gate, and somebody up on it waving both his arms.\n\nIn the market at Narbo they have spread out sheets. A horseman rides up, tips his sack, and goes to the wall to fight. And there is Domnulus in the middle of it, as thin as a rake, with a pen behind each ear, trying to write down how much. One of the Huns will not let go of his sack until somebody signs for it.`,
      opts: [
        o('sign', 'Sign for it.', 'You sign for two measures, received at Narbo, in good order. He looks at it, folds it up small, and tips out the wheat. Then they all want one. You sign for three hundred and eleven sacks, and by the end your name looks like somebody else\'s', { stress: -3, dignitas: 3 }, { rep: 7 }),
        o('ladle', 'Take a bowl, and get behind the sheet with the women.', 'There is a line, and nobody pushes. An old man holds out his hat. A woman takes hers and goes away three steps with it, and stands there chewing it raw, with her eyes shut. You go on until there is no light', { stress: -5, popularity: 4 }, { rep: 8 }),
        r('wall', 'Leave the sack to Domnulus, and go up on the wall.', 0.75, 'The Goths are striking their tents on the west side. By noon you can see the grass where they stood. A man beside you says that he had forgotten there was a road there', { dignitas: 5, stress: -2 }, { rep: 4, caesar: 3 }, 'You are hit in the shoulder by a stone the size of a loaf. Domnulus holds your head while they set it, and tells you about his knee', { health: -14, dignitas: 5 }, { rep: 5, caesar: 3 }),
      ],
    }),
  },
  gub_peace: {
    id: 'gub_peace', title: 'What Litorius Was Told', image: '🕊',
    beat: (p) => ({
      text: `Litorius had them shut up in Tolosa at last. He wanted to finish it before Aetius came, and so he asked the men who read livers, whom the law forbids, and they told him that he would enter Tolosa in state. He did. He went in with his hands tied. Of his Huns nobody has come back at all.\n\nSo there is a peace, because neither side can stand up. Avitus, who taught the king's son his Virgil, went out to Theodoric and read him something, and the king wept, they say, and signed. The bridge is open. ${p.did('wheat') || p.did('book') ? 'Domnulus' : 'Your clerk Domnulus, who keeps the land book,'} has been standing on it since the morning in his good cloak.\n\nAbout noon there comes a cart. There is a woman on it, and a big man walking beside with very good teeth, and two children who stare at everything, and who call out to each other in Gothic.`,
      opts: [
        o('meet', 'Go down to the bridge, and be there as the governor.', 'You make them a short speech. The big man listens to it standing to attention. Then the smaller child asks Domnulus something, and he turns to his daughter to know what it was. "He wants to know why you have a feather in your ear," she says', { stress: -5, dignitas: 2 }, { rep: 4 }),
        o('far', 'Watch from the window, and tell the guard not to search the cart.', 'He has talked to her for an hour before she can get a word in. You can see that from here. The guard walks round the cart once, and salutes. There is a cheese on it as big as a wheel', { stress: -6, popularity: 1 }, { rep: 2 }),
        o('count', 'Have the man brought in, and ask him how many of them are left who can fight.', 'He thinks about it honestly, and gives you a number. "And you?" he says. You find that you would sooner not tell him. He nods. He had thought it was about that', { influence: 5, stress: 1 }, { caesar: 4 }),
      ],
    }),
  },
};
/** The order of a term, without the dated ones. */
export const GUB_ORDER = ['gub_book', 'gub_guest', 'gub_bagaudae', 'gub_bishop', 'gub_letter', 'gub_leave'];

/** One of the cases, when he sits in judgement in the late West (the action, engine/provinces.ts): in turn. */
export const SAT = [
  'Two brothers both say that the other one has their father\'s debts. You give each of them half.',
  'A man wants to know if he may be a monk, since he is on the list of the town council. You find him the law. He may not.',
  'The advocates speak until the water runs out, and then ask for more water. It is about a hedge.',
  'Nobody has come from the hill villages. It is said that they have a man up there who judges under a tree, and that it is quicker.',
  'A tenant has run to a richer landlord, and his own landlord wants him fetched back. The tenant comes to court to listen, and stands at the back.',
  'You free a woman whose mother was sold in the hunger, against the price that was paid and a fifth over. She has brought the money in a stocking.',
  'A soldier has eaten a farmer\'s pig. He offers to pay for it with a sword, and the farmer, after some thought, takes the sword.',
];
