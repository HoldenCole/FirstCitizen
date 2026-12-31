// Twenty-five years in a fort (R586): what fills them, when there is no war. Each scene comes once in a life, to a man
// who is living in his fort (castellumState.ts inFort), the best part of a year apart; what he chose about the woman in the
// village, the child, the letters and the savings comes back at the last roll call. No dice are thrown to choose the scene.
// The people in them are invented. What they do is on record:
// - three pay days a year, the men drawn up in armour taken out of its cases, and called one by one: Josephus, Jewish War
//   5.349–351; the deductions for hay, food, boots, clothing and the Saturnalia of the camp: the Geneva pay sheet of AD 81
//   (P. Gen. Lat. 1); half of the gifts, and the men's savings, kept with the standards: Suetonius, Domitian 7; Vegetius 2.20.
// - "I am very surprised that you have written nothing back to me for such a long time": Tab. Vindol. 310. "My fellow soldiers
//   have no beer. Please order some to be sent": Tab. Vindol. 628.
// - receipts for hay money, a man at a time, "I have received": P. Hamb. 1.39 (AD 179). The small bronze boxes that kept the
//   wax of a seal from breaking are found on every frontier.
// - a purse in each legion for burying its dead: Vegetius 2.20; the club at Lanuvium with its rules, AD 136: ILS 7212.
// - no marriage while they serve, until Severus let them live with their wives (AD 197): Dio 60.24.3; Herodian 3.8.5; Gaius
//   1.57. Hadrian's letter that lets such children inherit, AD 119: BGU 1.140. A child declared before seven witnesses,
//   since the public roll would not have it: BGU 7.1690.
// - the garlands on the standards, two days in May: the calendar of Dura (P. Dura 54); eagles oiled on the feasts: Pliny,
//   Natural History 13.23.
// - "Present strength 752 … absent 456 … eye trouble 10": Tab. Vindol. 154.
// - the diploma: two leaves of bronze wired together, seven witnesses' seals, the citizenship and the right to marry after
//   twenty-five years, copied from the bronze on the wall in Rome (CIL XVI). After about AD 140 the children are left out.
// - the treasure under the chapel of the standards, and the guard on it: Vegetius 2.20; the strongrooms at Chesters and
//   Vindolanda. The commander's bath-house rules are invented; the bath house stood outside the gate for fear of fire.
import { orphan } from './solusState';
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { optionOf, type Choice, type Say } from './hingeDays';
import { BRONZE_FROM, FULL_TERM, inCohort, inFort, served } from './castellumState';
import { captive } from './captivitas';
import * as fx from './effects';
import { inWords } from './house';
import { marked } from './hingeMarks';
import { femaleName } from '../data/names';
import { marryOwnClass } from './family';
import { makePerson } from './newgame';
import { dischargeHint, endService, unitWord } from './soldier';
import { comradeMid, nickOf } from './soldierState';
import { age, player } from './util';
import { steady } from './intima';

const mate = (s: GameState, i = 0): string => nickOf(s.player.soldier?.comrades[i % Math.max(1, s.player.soldier.comrades.length)] ?? 'the man beside you');
const mateFull = (s: GameState, i = 0): string => comradeMid(s.player.soldier?.comrades[i % Math.max(1, s.player.soldier.comrades.length)] ?? 'the man beside you');
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pc = player;
const unit = (s: GameState): string => unitWord(s.player.soldier);
const lowRank = (s: GameState): boolean => (s.player.soldier?.rank ?? 9) <= 2;
const chief = (s: GameState): string => (inCohort(s) ? 'the prefect' : 'the legate');
const legal = (s: GameState): boolean => s.year >= 197;
const took = (s: GameState, id: string): boolean => s.player.decisions?.[`${s.playerId}:${id}`] !== undefined;
/** Somebody in the village waits for him: from the scene, or from the decision (decisionsMore.ts canabae_wife). */
export const villageWife = (s: GameState): boolean => !pc(s).spouseId && (marked(s, 'cst_wife') === 1 || took(s, 'canabae_wife'));
/** Somebody he has taken up with has a child by him (1 a boy, 2 a girl). */
const childOf = (s: GameState): number => marked(s, 'cst_child');
const HER = ['Primilla', 'Saturnina', 'Materna', 'Verecunda'];
/** Her name: the same one every time. */
export const herName = (s: GameState): string => HER[Math.floor(steady(s.seed, s.playerId, 'vicus') * HER.length)];

interface Fort { id: string; image: string; title: string | ((s: GameState) => string); who: (s: GameState) => boolean; text: Say; choices: Choice[] }
const FORT: Fort[] = [];
const fort = (d: Fort): void => {
  FORT.push(d);
  EVENTS[d.id] = {
    id: d.id, image: d.image, title: (s) => (typeof d.title === 'string' ? d.title : d.title(s)), valid: (s) => !!s.player.soldier && !!pc(s).alive,
    text: (s, c) => (typeof d.text === 'string' ? d.text : d.text(s, c)), options: d.choices.map(optionOf),
  };
};

/** The count of the years in words, as far as a man serves. */
const years = (n: number): string => (n <= 20 ? inWords(n) : n < 30 ? `twenty-${inWords(n - 20)}` : 'thirty');

const DEPOSIT = 40;
fort({
  id: 'cst_pay', image: '🪙', title: 'Pay Parade', who: (s) => lowRank(s) && [0, 4, 8].includes(s.month),
  text: (s) => `It comes three times a year, and it takes two days to get ready for. The armour has been in its bag since the last time. ${cap(mateFull(s))} has been at his with sand and vinegar since before it was light, and has found somebody else's initials on the inside. Then the whole ${unit(s)} stands in the square before the headquarters and shines, and one at a time, by name, you go up to a table.\n\nThere is a heap of silver on the table. It gets smaller while you look at it. "Hay," says the clerk. "Food. Boots. Clothing. The Saturnalia dinner." "I had one helping," you say. "It's by the head," says the clerk. What is left goes across the table, and beside it stands the standard-bearer with another ledger, for those who would like it to be safe.`,
  choices: [
    { label: 'Leave some of it with the standard-bearer.', gain: { money: -DEPOSIT, regard: 2, stress: -2 }, say: 'He writes it down, and turns the ledger round so that you can see, whether you can read or not. It will lie in a chest in the cellar under the standards. A man whose money is there, it is thought, will not run far from them',
      also: { hint: 'the standard-bearer pays it back, with a fifth more, when you leave the army', act: (s) => { s.flags.signaSavings = (s.flags.signaSavings ?? 0) + DEPOSIT; return ''; } } },
    { label: 'Ask to be shown the page about the boots.', check: { stat: 'learning', dc: 7, say: 'You look at the page for some time. It is a page. "Well?" says the clerk. There are four hundred men behind you, and they have all begun to hum', gain: { regard: -3, stress: 3 } },
      say: 'You have been charged for three pairs. You show him your feet. He looks from them to the ledger, and from the ledger to them, and in the end he believes the feet', gain: { money: 24, bond: 3 } },
    { label: 'Take what there is down to the village, with the others.', say: 'It lasts until about the ninth hour. On the way back everybody has a very good opinion of everybody, and somebody is carrying a goose', gain: { money: -15, stress: -7, bond: 5 } },
  ],
});

const letterMark = 'cst_letter';
fort({
  id: 'cst_letter', image: '✉', title: 'You Have Written Nothing', who: (s) => lowRank(s) && !orphan(s),
  text: (s) => `The carter has brought a letter. It is on a leaf of wood as thin as a fingernail, folded over, and somebody has sat on it. It is from your sister's husband, who can write. "I am very surprised," he begins, "that you have sent us nothing for such a long time." They have asked everyone who came from your direction whether you were dead. Your mother has told the neighbours that you are a centurion. If you are not, he says, he would rather know it, as she has been given a better place at the fountain.\n\nHe has sent some socks. ${cap(mate(s))} is already looking at them. "Put that I'm well," he says. "Put that everybody's well. That's what one puts." You have half a leaf, and the ink is freezing.`,
  choices: [
    { label: 'Put that you are well, and about the weather, and who has died.', say: 'It turns out that you have a good deal to say. You go up the margin, and round the corner. A year later you hear that it was read aloud at the fountain, and that they left out the part about the latrines', gain: { stress: -6 }, mark: [letterMark, 1] },
    { label: 'Put that you are a centurion.', say: 'It is only one word. Your mother has it read to her twice a month. You find that you stand rather straighter, for a week or so, whenever the carter is due', gain: { stress: 2, renown: 1 }, mark: [letterMark, 2] },
    { label: 'Put some money in it, and very few words.', gain: { money: -50, stress: -3, clients: 1 }, say: 'You wrap it in the second sock, and give the carter something to forget that it is there. They buy a cow. They call it after you, and tell you so, as a compliment', mark: [letterMark, 1] },
  ],
});

fort({
  id: 'cst_birthday', image: '🍺', title: 'A Day for Him', who: (s) => lowRank(s) && (s.player.soldier?.comrades.length ?? 0) > 1,
  text: (s) => `It has come out that ${mate(s, 1)} does not know when he was born. He is quite easy about it. There was snow, he says, and his mother was cross. When he joined, the clerk put the first of January for him, as he had for forty others, and on the first of January there is a parade for Caesar, and nobody has ever noticed.\n\nThe mess has talked this over for two nights with the lamp out, and it is not to be borne. He is to have a day. It is to be the ninth of next month. There will be a hen, if the hen can be come by. But the ${unit(s)} has had no beer since the bridge went, and what there is belongs to the officers, and somebody will have to write to the decurion at the crossroads and ask him for some.`,
  choices: [
    { label: 'Write to the decurion: "My fellow soldiers have no beer."', check: { stat: 'oratory', dc: 8, say: 'He answers that he has none either, and would be glad to know if you hear of any. You drink the hen\'s water. It is still thought a great day', gain: { bond: 4, stress: -2 } },
      say: (s) => `He sends a barrel, and a man to see that the barrel comes back. ${cap(mate(s, 1))} makes a speech. It is short, as he gets no further than the hen`, gain: { bond: 9, stress: -7 } },
    { label: 'Give him yours, and keep it together.', say: 'He asks you several times whether you are sure. After that he tells people that you are twins. He is a head taller than you, and has no front teeth', gain: { bond: 7, stress: -3 } },
    { label: 'Buy the beer in the village, at village prices.', gain: { money: -30, bond: 8, stress: -6 }, say: 'It costs what a mule costs to feed for a month. The next morning is a route march. You are all able to remember the first mile' },
  ],
});

fort({
  id: 'cst_seal', image: '🧾', title: 'Forty Bags of Hay Money', who: lowRank,
  text: (s) => `You have been sent up the road to the small fort with a bag of silver, for thirty men who have to buy their own hay there. The neck is tied, and the knot is inside a little bronze box with a lid on it, about as big as a bean, and in the box is the paymaster's seal. So nobody can have been at it.\n\nYou have carried it eleven miles in the rain, inside your shirt. At the gate you take it out, and the lid of the little box is open, and the wax has gone. It has come off on your shirt. You can read it there, backwards. Inside the bag there are twenty-five denarii for each of them, or there were. ${cap(mate(s))} says to count it before you knock. He says it very quietly.`,
  choices: [
    { label: 'Knock, and have them count it in front of everybody.', risk: { p: 0.15, what: 'the paymaster had put it up short', say: 'It is one man\'s hay short. It must have been short when he tied it. You say so. The decurion writes down that you say so', gain: { regard: -6, money: -25, stress: 5 } },
      say: 'It takes an hour, and it is right. Then thirty men come up, one by one, and have it written for them that they have received it, and a man who can write signs for the rest. They have never seen so honest a thing as the inside of your shirt', gain: { regard: 6, stress: 2 } },
    { label: 'Press the wax back into the box, and say nothing.', check: { stat: 'intrigue', dc: 9, say: 'The decurion looks at the seal, and then at you. "Caesar\'s facing the wrong way," he says', gain: { regard: -8, stress: 4 } }, say: 'You do it with your thumb and some spit. The decurion glances at it, and unties it, and throws it on the fire', gain: { stress: -1, bond: 2 } },
    { label: 'Walk back, and have it sealed again.', say: 'It is eleven miles back, and then it is eleven miles. The paymaster does it without looking up. There is a mark on your shirt that no fuller can ever get out', gain: { health: -3, regard: 4, stress: 3 } },
  ],
});

fort({
  id: 'cst_club', image: '⚱', title: 'What Shall I Put?', who: (s) => (s.player.soldier?.rank ?? 9) <= 3,
  text: (s) => `Festus from the next room is dead. It was nothing, a tooth. He was in the burial club, like everyone, and had paid in for nineteen years; so there is a pyre, and oil, and wine, and enough over for a stone. And he had put you down as his heir. You had no idea. You had spoken to him perhaps twice a week. What you have come into is a cloak, a set of dice, and the business of the stone.\n\nThe mason works in a yard by the road out, among the graves, and has a row of them ready, with the faces done and the names left blank. He would do a horseman for you, riding down a hairy man. He would do an ${s.player.soldier?.unit ? 'archer' : 'eagle-bearer'}. Festus was the cook's mate. "How old was he?" says the mason. "I put thirty-five, if they don't know. I can do it with the one X, if you want it cheap."`,
  choices: [
    { label: 'His name, his years of service, and that you did it.', say: '"The gods below," it says; "Festus; thirty-nine years old; served nineteen; his heir had this made." You go by it on the way to the baths for the rest of your time here. It is odd how often you nod', gain: { stress: -3, bond: 4 } },
    { label: 'The horseman. Add the difference.', gain: { money: -60, bond: 7, dig: 1 }, say: 'He is up there now with his hair streaming, and one foot on a barbarian. The whole of the kitchen comes out to see it. The cook says that it has got him to the life' },
    { label: 'A dinner every year on his birthday, for whoever comes, and a small stone.', gain: { money: -25, bond: 6, stress: -4 }, say: 'You sit on the grave and pour him some through the pipe. The dice are his own. He wins more often than you would expect' },
  ],
});

fort({
  id: 'cst_wife', image: '💍', title: 'The House with the Blue Door', who: (s) => !pc(s).spouseId && !pc(s).betrothedTo && (s.player.soldier?.rank ?? 9) < 3 && !took(s, 'canabae_wife') && age(s, pc(s)) >= 20,
  text: (s) => `Outside the gate the road runs between two rows of houses, narrow ends on, with a shop in the front of each. There are eleven taverns. There is a smith, a temple the size of a cupboard, and a man who writes letters. And at the end there is a blue door, and ${herName(s)}, whose father had twenty-six years in this ${unit(s)} and came out of it with a cough and a licence to sell oil.\n\nShe has told you what she thinks. ${legal(s) ? `${s.year <= 211 ? 'The law has changed. Severus says that a soldier may live with his wife, and half the barrack has moved out already' : 'Since Severus a soldier may live with his wife, and half the barrack does'}, and you can hear the ones who are left rattling. "So I should not have to be your sister when the tribune comes by," she says.` : 'A soldier cannot marry. It is quite plain: whatever he has, it is not a wife. "My mother was not married to him either," she says, "for twenty-six years, and she had six of us, and buried him. The officers call it something. We called it dinner."'} She has a lamp in the window, and she is not going to leave it there for ever.`,
  choices: [
    { label: 'Take the room behind the shop.', gain: { money: -120, stress: -10, bond: -3 }, say: (s) => `You sleep in the barrack when you are on the roster, and behind the oil jars when you are not. ${legal(s) ? 'It is put down in a book, and you both go to see it' : 'Nobody says anything. The centurion has a cousin of his own, two doors down'}`, mark: ['cst_wife', 1], also: { hint: 'she will be there for as long as you are', act: () => '' } },
    { label: 'Tell her that you may be sent away in the spring.', say: 'She says that she knows. Everyone always may. She puts the lamp out herself, and in the autumn she takes up with a farrier, who is sent away in the spring', gain: { stress: 5, regard: 2 }, mark: ['cst_wife', 2] },
    { label: 'Ask her to keep the lamp there for another year.', risk: { p: 0.5, what: 'she does not', say: (s) => { s.flags.hgx_cst_wife = 2; return 'It is there until midwinter. After that there is somebody else\'s cloak on the peg'; }, gain: { stress: 6 } }, say: 'She keeps it for the year, to the day. Then she comes to the gate and asks for you by your century', gain: { stress: -4 }, mark: ['cst_wife', 1] },
  ],
});
fort({
  id: 'cst_child', image: '👶', title: 'Born in Camp', who: (s) => villageWife(s) && (s.flags.cst_wife === undefined || s.stats.monthsPlayed - s.flags.cst_wife >= 11),
  text: (s) => {
    const n = herName(s);
    return `It is a ${boy(s) ? 'boy' : 'girl'}, and very loud. ${n} is sitting up, and has already sold somebody a measure of oil.\n\n${legal(s)
      ? 'So you go to have it put on the roll, like any father. The clerk asks you for the mother\'s name, and the day, and has written it down before you have finished being proud.'
      : `There is a roll of the children who are born. ${boy(s) ? 'He' : 'She'} cannot go on it. The clerk is sorry. The father is a soldier, a soldier has no wife, and ${boy(s) ? 'he' : 'she'} has therefore, for the purposes of the roll, no father. What some do, he says, is to have a paper written of their own, with seven men to put their seals to it, saying that there is a child, and whose, and that it is on account of the regulations.${s.year >= 119 ? ' It is worth having. Since Hadrian such a child may inherit from you, if it can be shown that you ever knew it.' : ' He does not know what good it does. But he has seen a man of fifty who still had his.'}`} You have it on your arm. It weighs about as much as a helmet, and looks at you in the same way.`;
  },
  choices: [
    { label: 'Have the paper written, with seven names.', gain: { money: -20, bond: 5, stress: -5 }, say: (s) => `The whole mess comes to put its seals on it, and as you are only six, the smith makes seven. ${cap(mate(s))} has no seal. He uses the end of his knife`, mark: ['cst_child', 1] },
    { label: 'Hold it up at the window, so that the street can see.', say: 'Somebody cheers. It is the farrier. There is not a word written down anywhere, but there are now eleven taverns that would swear to it', gain: { stress: -7, pop: 1 }, mark: ['cst_child', 2] },
    { label: 'Give it back carefully, and go on watch.', say: 'You are there on the wall for four hours with nothing coming. When you hear it start up, down there among all the lamps, you find that you know which one it is', gain: { stress: -1, regard: 3 }, mark: ['cst_child', 2] },
  ],
});

fort({
  id: 'cst_roses', image: '💐', title: 'Roses for the Standards', who: (s) => s.month === 4 && (s.player.soldier?.rank ?? 9) <= 3,
  text: (s) => `Twice in May the standards are carried out into the square, and oiled, and hung with roses, and ${chief(s)} burns incense to them. It is in the calendar. The calendar was drawn up by somebody in Rome, where there are roses in May. Here there is a thorn hedge, and it has some green on it.\n\nThe centurion has sent you out with a sack. ${cap(mateFull(s, 1))} has come with you. So far you have eleven dog-roses, not open, some of a yellow thing that smells, and a great deal of information about ${mate(s, 1)}'s uncle, who was a gardener. There is one garden that has real ones. They are ${chief(s)}'s wife's. She counts them.`,
  choices: [
    { label: 'Go over the wall for them.', risk: { p: 0.35, what: 'she is sitting there', say: 'She looks up from her book. She asks you how many it takes. In the end she cuts them herself, and then she tells her husband', gain: { regard: -5, stress: 4 } }, say: 'You have a sackful, and thorns in places that you will not be able to show to the surgeon. She remarks at the parade how very fine they are this year', gain: { regard: 6, bond: 5 } },
    { label: 'Knock at the front door, and ask her.', check: { stat: 'oratory', dc: 8, say: 'The doorkeeper asks what you are selling', gain: { stress: 2 } }, say: 'She gives you the lot, and her own scissors. Nobody had ever asked, she says. Every year they went, and every year she had to pretend that it was slugs', gain: { dig: 1, regard: 5 } },
    { label: 'Use the yellow thing.', say: 'It goes on very well. It is not until the incense is lit that anyone finds out what it is that attracts bees. Nobody who was there ever forgets the hymn', gain: { bond: 6, regard: -3, stress: -4 } },
  ],
});

fort({
  id: 'cst_strength', image: '🧮', title: 'How Many Are We?', who: (s) => (s.player.soldier?.rank ?? 9) <= 3 && pc(s).stats.learning >= 3,
  text: (s) => `Every so often ${chief(s)} has to tell the governor how many men he has. On the walls it looks like plenty. You have been lent to the clerk because you can count.\n\nThere are seven hundred and fifty-two on the roll. Of these, forty-six are with the governor, being tall. Three hundred and more are at the next fort, and there is a centurion in ${s.player.soldier?.province === 'britannia' ? 'London' : 'the chief town'} whom nobody can account for. Fifteen are sick, six are wounded, and ten have eye trouble. That leaves two hundred and sixty-five fit to fight, which the clerk writes down in small letters. And there is one over. You do it three times. There is a man called Ianuarius, who draws his barley every month, and signs for it with a cross, and is not in the hospital, or on the wall, or on leave, or, so far as anyone can remember, tall.`,
  choices: [
    { label: 'Report it.', say: (s) => `He died the winter before last. The barley has been going to a pony that belongs to the clerk. ${cap(chief(s))} thanks you. The clerk does not lend you his ruler any more`, gain: { regard: 8, bond: -3 } },
    { label: 'Put him down under eye trouble.', risk: { p: 0.2, what: 'a doctor comes to see the eleven', say: 'The governor has sent a man with an ointment. He wants to look at eleven pairs of eyes. You have ten, and the clerk\'s pony', gain: { regard: -9, stress: 5 } }, say: 'It comes out even. The clerk rules a line under it, slowly, and does not say anything; and from that day your boots are never once charged for', gain: { money: 30, bond: 2 } },
    { label: 'Ask the clerk, quietly, for half of the barley.', gain: { money: 45, stress: 3, regard: -1 }, say: 'He looks at you with new respect. You had not thought that you were that sort of man, and for some days you go about being one' },
  ],
});

fort({
  id: 'cst_bronze', image: '📜', title: 'Seven Names on the Back', who: (s) => s.player.soldier?.unit === 'auxilia' && s.year >= BRONZE_FROM && served(s) >= 3 && served(s) <= 22,
  text: (s) => `Old Disacentus keeps the tavern by the bridge. He has something in a cloth that he shows to people, if they have finished their drink and washed their hands. It is two leaves of bronze, wired together, no bigger than your palm. You have heard of it since your first day. Here it is.\n\nCaesar's name is at the top, and all that he is. Then it says to whom: to the horse and foot who have served in these cohorts, and there are eleven of them, and yours is the seventh; who have served five and twenty years, and been honourably discharged; citizenship, ${s.year < 140 ? 'to them, their children, and those that come after' : 'to them, and to such children as they may have from now on'}; and the right to marry the wife that they have already got. It is copied from the big one on the wall in Rome. On the back are seven names. "Who are they?" you say. "No idea," says Disacentus. "Never met them. They're the ones who swear it's true." He cannot read it. He has you find the place where he is, and puts his thumb there. You have ${years(Math.max(1, FULL_TERM - served(s)))} years to go.`,
  choices: [
    { label: 'Read him the whole of it, aloud.', say: 'It takes some time, because of Caesar. The tavern goes quiet. When you get to "and to Disacentus, foot soldier, son of Mucapor, a Bessian", he says "Yes," as if you had called the roll', gain: { stress: -5, bond: 4, up: 'learning' } },
    { label: 'Ask him what was different, the day after.', say: '"I got up," he says. He thinks about it. "The magistrate\'s man came about the drains, and he called me by three names. I looked round to see who had come in"', gain: { stress: -3, dig: 1 } },
    { label: 'Tell him that twenty-five years is a long time for a piece of bronze.', say: '"It is," he says. He wraps it up. "You\'d have had the twenty-five years anyway"', gain: { stress: 3, regard: 2 } },
  ],
});

fort({
  id: 'cst_vault', image: '🗝', title: 'Under the Standards', who: lowRank,
  text: (s) => `It is your turn on the strongroom. At the back of the headquarters is the chapel, where the standards stand in a row in the light of one lamp, and in the floor of the chapel there is a trapdoor, and down seven steps there is a cellar with an oak door, and in the cellar is everybody's money. You are to stand on the trapdoor until the second watch. You may not sit. You may not lean, since what there is to lean on is Caesar.\n\nThere is not a sound. You have never been alone in here before. After an hour the ${inCohort(s) ? 'standards seem' : 'eagle seems'} to be looking slightly to the left. After two there is a scratching. It is under your feet. It is on the other side of the oak.`,
  choices: [
    { label: 'Call out the guard.', risk: { p: 0.6, what: 'it is a rat', say: 'Sixteen men, a centurion and the standard-bearer with his keys go down the steps. The rat has got into the pay for March. It is some time before anyone calls you by your own name', gain: { regard: -2, bond: 3, stress: 3 } }, say: 'There is a hole in the wall of the cellar as big as a dish, and a hand in it. The hand belongs to a plasterer who had worked here in the autumn. You are given a day\'s leave for every finger', gain: { regard: 12, renown: 3 } },
    { label: 'Stamp, three times.', say: 'It stops. You stand there for the rest of the watch with your ears growing. In the morning the standard-bearer counts it, and it is all there, except for the corner of a bag', gain: { stress: 3, regard: 1 } },
    { label: 'Tell the standards about it, in a low voice.', say: 'It passes the time. You tell them about your mother as well. When the relief comes you are explaining the well at home. He says that everybody does it', gain: { stress: -5 } },
  ],
});

fort({
  id: 'cst_bath', image: '🏺', title: 'The Bath House Outside the Gate', who: (s) => (s.player.soldier?.rank ?? 9) <= 3 && (s.month <= 2 || s.month >= 9),
  text: (s) => `It stands by itself, down by the stream, so that if it burns it will not take the granary with it. It is the only warm place for forty miles. In winter the whole ${unit(s)} would live there, and very nearly does. There is a game scratched on the bench, and men have gone on leave and come back and finished it.\n\nToday there is a new board by the door. The hours from the sixth to the eighth are for ${chief(s)}'s lady, and her sister, and her sister's little dog. ${cap(mateFull(s))} is standing in front of the board with a towel. It is snowing on him. He would like you to read it to him again, and he would like to know what a man would get for a dog.`,
  choices: [
    { label: 'Offer to carry the wood, if the men may have the seventh hour back.', check: { stat: 'stewardship', dc: 8, say: 'They take the wood. Nothing more is said about the hour', gain: { health: -2, stress: 3 } }, say: (s) => 'It is agreed, on the understanding that it is good wood. The two parties pass each other in the porch, in the ' + (['africa', 'syria', 'aegyptus', 'asia', 'cilicia'].includes(s.player.soldier?.province ?? '') ? 'rain' : 'snow') + ', at the turn of the hour. Everyone looks at the ceiling, including the dog', gain: { regard: 4, bond: 7 } },
    { label: 'Move the hours on the board, with a wet thumb.', risk: { p: 0.3, what: 'somebody has seen the thumb', say: 'It is a very particular thumb, and there is still chalk on it. You carry water for nine days, uphill', gain: { regard: -6, health: -3 } }, say: 'It now reads from the sixth to the sixth. She comes on time, and finds it full, and goes home and has words with her husband about the board', gain: { bond: 9, stress: -5 } },
    { label: 'Read it to him again.', say: 'He listens carefully to the end. "Doesn\'t say anything about the furnace room," he says. You spend the hour in there with nine others, among the cinders, being smoked like cheese', gain: { stress: -4, bond: 3 } },
  ],
});

/** The child in the village: a steady thing, for which no dice are thrown. */
const boy = (s: GameState): boolean => steady(s.seed, s.playerId, 'cst_child') < 0.5;

// ——— the last roll call ———
const enrolled = (s: GameState): boolean => s.player.soldier?.unit === 'auxilia' && s.year >= BRONZE_FROM && s.year < 140 && childOf(s) > 0 && !!s.flags.cst_child;
const wedHer = (s: GameState): string => {
  const me = pc(s);
  const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: me.birthYear + 3, nomen: femaleName('Julius'), cognomen: herName(s), opinion: 70, faction: me.faction });
  marryOwnClass(s, me.id, { person: w, dowry: 0, acceptChance: 1, familyName: 'Julius', station: 'a veteran who sold oil at the gate' });
  if (!enrolled(s)) return `${herName(s)} is your wife`;
  const b = boy(s), born = s.year - Math.floor((s.stats.monthsPlayed - s.flags.cst_child!) / 12) || 1;
  const k: Person = makePerson(s, { familyId: s.playerFamilyId, gender: b ? 'm' : 'f', birthYear: born, nomen: b ? me.nomen : femaleName(me.nomen), fatherId: me.id, motherId: w.id, opinion: 40 });
  me.childrenIds.push(k.id);
  w.childrenIds.push(k.id);
  return `${herName(s)} is your wife, and your ${b ? 'son' : 'daughter'} is on the bronze with you`;
};
const ROLL_AGAIN = 3;
fort({
  id: 'cst_roll', image: '🦅', title: 'The Last Roll Call', who: (s) => lowRank(s) && served(s) >= FULL_TERM && s.month === 0 && s.year - (s.flags.cst_stay ?? -1e6) >= ROLL_AGAIN,
  text: (s) => {
    const n = served(s), aux = s.player.soldier?.unit === 'auxilia';
    return `It is a cold morning in January, and the ${unit(s)} is drawn up in the square. There is a list, and it is of those whose time is served. Forty of you put up your hands on the same day, ${years(n)} years ago. The clerk reads all forty. That is the custom. After each name he waits for as long as it takes to say "Here", and mostly there is just the wait.\n\n"${pc(s).nomen}," he says. ${marked(s, letterMark) === 2 ? 'Your mother always told people that you would be a centurion by now. ' : ''}You find that you have answered to it so many times that you cannot tell whether you have said anything. ${cap(mate(s))} says that you did, and that they heard it in the kitchens. ${aux && s.year >= BRONZE_FROM ? 'There is a small flat thing in a cloth on the table, with your name on it.' : aux ? 'There is a letter on the table with your name in it.' : 'There is a bag on the table, and a paper about some land.'}${villageWife(s) ? ` ${herName(s)} is standing at the gate${childOf(s) ? `, with a ${boy(s) ? 'boy' : 'girl'} who has your ears` : ''}. She has shut the shop. She has never been known to shut the shop.` : ''}${s.flags.signaSavings ? ' The standard-bearer has your money ready, counted, in the bag that you gave him.' : ''}`;
  },
  choices: [
    { label: 'Step out of the line.', say: 'You take four paces, as you were taught. Nobody has ever told you what one does after the four paces. You go on walking', also: { hint: (s) => dischargeHint(s), act: (s) => endService(s) } },
    { label: 'Step out of the line, and marry her in the road.', only: (s) => (villageWife(s) ? null : 'There is nobody waiting at the gate.'),
      say: (s) => `"I suppose you think that this is sudden," you say. "${inWords(Math.max(1, Math.floor((s.stats.monthsPlayed - (s.flags.cst_wife ?? s.stats.monthsPlayed)) / 12)))} years," says ${herName(s)}. The smith is a witness, and so are the eleven taverns`.replace('"one years', '"one year'),
      also: { hint: (s) => `${dischargeHint(s)}; ${herName(s)} becomes your wife${enrolled(s) ? `, and the ${boy(s) ? 'boy' : 'girl'} your child in law` : ''}`, act: (s) => { const w = wedHer(s); return fx.join(w, fx.stress(s, -8), endService(s)); } } },
    { label: 'Ask them to leave your name on the list.', gain: { regard: 6, stress: 3, bond: 5 }, say: 'The clerk looks for the rule about it, and there is one. You go back to your place. The boy beside you, who is seventeen, moves up. He had thought that there would be more room', also: { hint: `you will be asked again in ${ROLL_AGAIN} years`, act: (s) => { s.flags.cst_stay = s.year; return ''; } } },
  ],
});
export const FORT_SCENES = FORT.map((f) => f.id);

/** Months between one scene of the fort and the next. */
const GAP = 8;
/** Once a month, when nothing else waits: a scene of the fort that he has not had. The last roll call is not kept waiting. */
export function castraMonthly(s: GameState): void {
  if (!s.player.soldier || !inFort(s) || !pc(s).alive || captive(s) || s.gameOver) return;
  const now = s.stats.monthsPlayed;
  const has = (id: string) => s.pending.some((e) => e.eventId === id);
  const roll = FORT.find((f) => f.id === 'cst_roll')!;
  if (roll.who(s) && !has('cst_roll')) { s.pending = s.pending.filter((e) => e.eventId !== 'soldier_discharge'); s.pending.push({ eventId: 'cst_roll', ctx: {} }); return; }
  if (s.pending.length || served(s) < 1 || now - (s.flags.cst_at ?? -1e6) < GAP) return;
  const open = FORT.filter((f) => f.id !== 'cst_roll' && s.flags[f.id] === undefined && f.who(s));
  if (!open.length) return;
  // those that have only a month or two in the year come first
  const dated = open.filter((f) => f.id === 'cst_roses' || f.id === 'cst_pay' || f.id === 'cst_child');
  const from = dated.length ? dated : open;
  const f = from[Math.floor(steady(s.seed, s.playerId, 'cst', now) * from.length)];
  s.flags[f.id] = now;
  s.flags.cst_at = now;
  s.pending.push({ eventId: f.id, ctx: {} });
}
