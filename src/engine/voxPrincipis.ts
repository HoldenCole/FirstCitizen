// The emperor's daily voice (R554). "The Fathers are flattered" came three times in a month. Deferring to the Senate, paying
// the soldiers and feeding the city now each have a store of small events with the senators of this save in them; three
// petitions go on from the answer that was given; and somebody who made him laugh becomes, over years, a difficulty.
// The threads run by a calendar from the month he took the throne: no dice but those an answer shows.
//
// After the habits told of the emperors: help for a poor man of great name whose household was too large (Tiberius and
// Hortalus, Tacitus, Annals 2.37), five years' tax let off to a town after an earthquake (Annals 2.47), favourites who sold
// "smoke", the promise of an emperor's word (Historia Augusta, Alexander 36; Martial 4.5).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { onThrone } from './whoNow';
import { isWard } from './childState';
import { steady } from './intima';
import { tellIndex } from './told';
import { age, shortName } from './util';
import { inRomeNow } from './presence';
import { risk, sure } from './weigh';

const senators = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && !s.families[p.familyId]?.isPlayer && age(s, p) >= 27 && inRomeNow(s, p)).sort((a, b) => a.id.localeCompare(b.id));
/** Two men of the House, other ones each time, without a die. */
function two(s: GameState, k: string): [string, string] {
  const l = senators(s);
  if (l.length < 2) return ['one of the consulars', 'the man beside him'];
  const i = Math.floor(steady(s.seed, s.stats.monthsPlayed, k) * l.length);
  return [shortName(l[i]), shortName(l[(i + 1 + Math.floor(steady(s.seed, k, s.stats.monthsPlayed, 'b') * (l.length - 1))) % l.length])];
}
function line(s: GameState, key: string, list: string[]): string {
  const i = tellIndex(s, key, list.map((_, n) => n)), [a, b] = two(s, `${key}${i}`);
  const t = list[i].replace(/\bAA\b/g, a).replace(/\bBB\b/g, b);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const FATHERS = [
  'You ask AA what he thinks. He has thought nothing, and has to begin; and the whole House watches with great pleasure while he does it.',
  'You stand up when the consuls come in. AA, who had been leaning on the doorpost, stands up straighter.',
  'They offer you a month with your name on it. You say that you would not know what to do with the other eleven. BB writes it down.',
  'AA speaks against you for an hour, about sewers. You thank him, and vote with him, and he does not sleep that night, trying to see what you meant by it.',
  'You are asked for your opinion first, and say that you would rather give it last. This means that they all have to have one.',
  'A golden statue is proposed. You ask whether it might be bronze, and then whether it might be somebody else. BB is quite moved.',
  'You sit through the accounts of the aqueducts from the first figure to the last. At the end only you and AA are awake, and you exchange a look like two men on a raft.',
  'You call at AA\'s house, because he is ill. He had not been ill. By the time you reach the bedroom he is in bed, and has a cloth on his head.',
  'The vote goes against you, by nine. There is an awful quiet. You laugh, and it turns out that one can breathe.',
  'BB reads a poem on your modesty, in four hundred lines. You ask him, modestly, to stop at two hundred.',
  'You refuse the title that they voted you last month. They vote it again, and you refuse it again, and everybody goes home with a feeling of having worked.',
  'You remember the name of AA\'s son, and what was wrong with his foot. It is all over the House before you have sat down.',
  'You go in on foot, without the lictors, in the rain. AA offers you half of his cloak. He will never have it cleaned.',
  'BB says "Master", and is ashamed. You say that you have a good many slaves already, and nobody with whom to argue about the corn.',
  'They ask you to judge between AA and BB about a wall. You say that there are courts for that, and good ones; and the two of them go off together, quite pleased, to find one.',
  'AA is late, and creeps in along the wall. You stop speaking until he has found his seat, and then tell him what he has missed. He would rather have been whipped, and he will vote for anything.',
  'You give back a decree, because there is a mistake in the Latin. It is the first of yours that they have ever wholly believed.',
  'You stay to the end, and help an old consular down the step. He says that the last one never did, and then hears what he has said.',
];
const PAY = [
  'It goes out in sealed bags, and a centurion bites a coin out of every tenth, from habit. They drink your health until the wine is gone, and then somebody else\'s.',
  'In the camps they shout your name. In one of them they shout the last man\'s, by mistake, and then yours twice as loud.',
  'An old soldier sends his back, with a note: he has no use for it, and would rather have a new roof on the hut. He has both by the summer.',
  'The paymasters are three weeks on the road with it, and for three weeks no legion has any complaint of any kind.',
  'They put up an altar to you by the latrines, where the most people will see it. The legate writes to ask whether you mind.',
  'AA remarks in the Senate that it used to be done after a victory. The legions remark that they do not remember AA.',
  'The mule with the last chest falls into a river, and forty men who cannot swim go in after it. Every coin is accounted for, says the report, but for a few.',
  'A recruit on the Rhine asks whose the head is, on the coin. He is told. "He looks tired," the boy says, and it goes round the camp, and they rather like you for it.',
];
const CORN = [
  'The ships are in by the evening, and children run along the quay beside them, shouting out the names on the sterns.',
  'A baker in the Subura makes a loaf with your face on it. It has risen, and looks like AA.',
  'For nine days nobody in the queue pushes. On the tenth they push again, and the clerks take it as a sign that all is well.',
  'They cheer you at the theatre before the play, and somebody throws a crust, in friendship. It hits BB.',
  'An old woman comes back to the counter with a cupful. They had given her too much, she says. The clerk has been there for thirty years, and does not know which form it needs.',
  'There is bread, and so for a month there are no opinions. The prefect of the corn reports that he has slept.',
  'The rats at Ostia have never been so well, AA tells the House. But the prices on the boards come down, and stay down.',
];
/** What the Fathers, the soldiers and the city made of it: the words only, without the figures. */
export const fathersSaid = (s: GameState): string => line(s, 'voxFathers', FATHERS);
export const soldiersSaid = (s: GameState): string => line(s, 'voxPay', PAY);
export const citySaid = (s: GameState): string => line(s, 'voxCorn', CORN);
const PURGED = ['AA moves a vote of thanks to you, very fast.', 'At the next sitting there is a gap on the third bench, and nobody has thought of moving up.', 'BB has remembered that he is wanted in the country.', 'That night there are lamps in a great many studies, and a smell of burnt paper over the hill.'];
export const purgeSaid = (s: GameState): string => line(s, 'voxPurge', PURGED);

// ————————————————— the threads —————————————————
const was = (s: GameState, k: string): string => s.sflags[`vox_${k}`] ?? '';
const set = (k: string, v: string) => (s: GameState): void => { s.sflags[`vox_${k}`] = v; };
const man = (s: GameState): Person | undefined => s.people[was(s, 'noble_pid')];
const noble = (s: GameState): string => { const p = man(s); return p ? shortName(p) : 'the senator'; };
const accuser = (s: GameState): Person | undefined => s.people[was(s, 'widow_pid')];
const FAV = ['Hylas', 'Paris', 'Earinus', 'Lygdus', 'Philo', 'Crispus'];
/** The one who makes you laugh: a slave-born reader at table, whose name is chosen once. */
export const favourite = (s: GameState): string => was(s, 'fav') || (s.sflags.vox_fav = FAV[Math.floor(steady(s.seed, s.playerId, 'fav') * FAV.length)]);
const TOWNS = ['Sardis', 'Apamea', 'Magnesia', 'Philadelphia', 'Mytilene'];
const town = (s: GameState): string => TOWNS[Math.floor(steady(s.seed, 'town') * TOWNS.length)];
const house = (s: GameState): string => (s.year < -27 ? 'your house' : 'the palace');
const master = (s: GameState): string => (s.year < -27 ? 'the First Citizen' : 'Caesar');
const reigning = (s: GameState): boolean => onThrone(s) && !isWard(s);

const EV: Record<string, EventDef> = {
  vox_town_1: {
    id: 'vox_town_1', image: '🏺', title: (s) => `Three Men From ${town(s)}`, valid: reigning,
    text: (s) => `Three men from ${town(s)} have walked from Brundisium to save the fare. The earth shook there last year. They have brought you a piece of the theatre, wrapped in a shirt, so that you can see that they are not lying.\n\nThey are asking for five years without the tax. The eldest does the talking. The youngest keeps on looking at your ceiling, to see how it is held up.`,
    options: [
      sure('Five years, and a man to help them build.', { tre: -120_000, sen: 2, pop: 2 }, 'The eldest had a second speech ready, for when you said no. He gives it all the same, having learned it', { note: `they will be back`, then: set('town', 'five') }),
      sure('Two years.', { tre: -45_000, inf: 1 }, 'They thank you, and withdraw, and can be heard in the passage dividing five by two', { note: 'they will be back', then: set('town', 'two') }),
      sure('No. Everyone\'s earth shakes.', { dig: 1, sen: -2, str: 2 }, 'They wrap the piece of the theatre up in the shirt again. "We will leave it with you," the eldest says; and there it is, on the table, and nobody likes to move it', { note: 'they will be back', then: set('town', 'no') }),
    ],
  },
  vox_town_2: {
    id: 'vox_town_2', image: '🏺', title: (s) => `${town(s)} Again`, valid: (s) => reigning(s) && !!was(s, 'town'),
    text: (s) => (was(s, 'town') === 'five' ? `The three men from ${town(s)} have come by ship this time. The theatre is up. It is larger than it was. They would like to put your statue in it, forty feet high, and they have brought the bill for the foot.`
      : was(s, 'town') === 'two' ? `Two of the three men from ${town(s)} are here. The third is dead: a wall. They have built the baths, the market and a temple to you, all with one roof, and the two years are over, and the roof is not on.`
        : `The youngest of the three men from ${town(s)} has come by himself. He has shoes now, and an army belt. Nobody lives in the upper town, he says. He has enlisted, like most of them. He has only come to see whether you still had the piece of the theatre.\n\nYou have. You use it to keep the papers down.`),
    options: [
      sure((s) => (was(s, 'town') === 'five' ? 'No statue. Let them spend it on the drains.' : was(s, 'town') === 'two' ? 'Give them the roof.' : 'Give it back to him, and three years of the tax with it.'), (s) => (was(s, 'town') === 'five' ? { sen: 4, dig: 2 } : { tre: -60_000, pop: 2, sen: 2 }), (s) => (was(s, 'town') === 'five' ? 'They are shocked. A town can show a statue to other towns. Whom is one to ask to come and look at a drain?' : was(s, 'town') === 'two' ? 'It is of cedar. They have written your name along it on the inside, where only somebody lying on his back could read it, "and in a bath," they say, "one does"' : 'He weighs it in his hand. "It was from the front row," he says. "My father sat there"'), { then: set('town2', 'kind') }),
      sure((s) => (was(s, 'town') === 'five' ? 'Accept it, but life-sized.' : 'Tell them that others have waited longer.'), (s) => (was(s, 'town') === 'five' ? { dig: 4, sen: -3, tre: -8_000 } : { str: 3, sen: -1 }), (s) => (was(s, 'town') === 'five' ? 'It turns out that they had cast the foot already. In the end a man of ordinary size stands in the theatre, on a pedestal in the shape of an enormous foot' : 'He says that this is no doubt so. He says it without any expression, like a soldier, and goes'), { then: set('town2', 'cool') }),
      risk('Send somebody to see where the money went.', () => 0.6, [{ tre: 40_000, inf: 3 }, 'It went into a house by the sea, with a very good view of the ruins. The house is sold, and there is a governor who has remembered an illness', 'something is found'], [{ sen: -3, str: 3 }, 'It went into bricks. Your man counts them. He is there for four months, and lodges with them, and eats what they have, and his bill comes to more than he was looking for', 'it was honestly spent'], { then: (s, _c, won) => set('town2', won ? 'found' : 'cool')(s) }),
    ],
  },
  vox_town_3: {
    id: 'vox_town_3', image: '🏺', title: () => 'The Piece of the Theatre', valid: (s) => reigning(s) && !!was(s, 'town2'),
    text: (s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? `There is a man in Asia who says that he is ${s.year < 15 ? 'you, and that the man in Rome has only your nose' : 'an emperor whom everyone had thought dead'}. He plays the lyre, and has a following, and the largest part of it is from ${town(s)}. The governor cannot think why.`
      : `They are playing a comedy tonight in the theatre at ${town(s)}, and your governor writes that you are in it. You are an old man who says "two and a half!" whenever he is asked for anything. The whole town laughed until it cried. He has the names of the actors, and awaits your instructions.`),
    options: [
      sure((s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? 'Let off the tax now, all of it, and publish it there.' : 'Ask for the text.'), (s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? { tre: -150_000, stab: 3 } : { str: -6, pop: 3 }), (s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? 'They go home in the course of a week. The emperor is found by himself in a barn, tuning his lyre. It has cost you rather more than five years would have' : 'It is really very funny. You have it read to you twice, and say "two and a half!" to your barber, who drops the razor')),
      sure((s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? 'Send a cohort.' : 'Have the actors sent to you, to do it here.'), (s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? { gd: 3, stab: 1, pop: -4 } : { tre: -5_000, sen: 3, str: -3 }), (s) => (was(s, 'town') === 'no' && was(s, 'town2') === 'cool' ? 'It is over in an afternoon. Among the dead there is a young man in an army belt, and in his bag there is a stone, wrapped in a shirt' : 'They come in chains, through some misunderstanding, and play it to you in a cold sweat. The Senate does not know where to look. You laugh first, and then it goes much better')),
      sure('Do nothing. It is a long way off.', { str: 1, dig: 1 }, 'You put the letter under something heavy, and only then see what it is that you have put it under'),
    ],
  },
  vox_noble_1: {
    id: 'vox_noble_1', image: '👪', title: () => 'Four Boys at the Door of the House', valid: (s) => reigning(s) && !!man(s)?.alive,
    text: (s) => `When it is his turn to speak ${noble(s)} does not speak. He goes to the door of the Senate house and brings in four boys, by the hand, in order of size. They have been washed. He has the oldest name in the room, he says, and for a year now he has had no carpets. He never wanted sons; it was put to him by the government that it was his duty.\n\nThe smallest has seen you, and waves.`,
    options: [
      sure('Twenty thousand denarii to each of the boys.', { tre: -80_000, sen: 4, op: 20 }, 'It is a handsome sum. The next time the House meets there are eleven children behind the door, and a baby', { who: man, note: 'he will remember it, and so will the others', then: set('noble', 'gave') }),
      sure('Say that the treasury is not a family fund.', { tre: 0, sen: -5, op: -20, dig: 3 }, 'You say it well, with figures. Nobody can find anything wrong with it. The boys are led out again, in order of size, and the smallest does not wave', { who: man, note: 'he will remember it', then: set('noble', 'refused') }),
      sure('Say nothing now, and send him something at night, from your own purse.', { money: -20_000, op: 25, inf: 2 }, 'He is told that it is from a client of his grandfather\'s. He is a proud man and not a fool, and he bows to you the next morning about an inch lower', { who: man, blocked: (s) => (s.player.money < 20_000 ? 'You need 20,000 denarii in your own purse' : null), then: set('noble', 'quiet') }),
    ],
  },
  vox_noble_2: {
    id: 'vox_noble_2', image: '👪', title: (s) => (was(s, 'noble') === 'refused' ? 'The Eldest of the Four' : 'New Carpets'), valid: (s) => reigning(s) && !!was(s, 'noble') && !!man(s)?.alive,
    text: (s) => (was(s, 'noble') === 'gave' ? `${noble(s)} has carpets again. He also has a pair of white horses, and a cook from Sicily, and, as you hear today, debts. He has asked to be given his turn to speak on Thursday, and the boys have been seen at the barber's.`
      : was(s, 'noble') === 'refused' ? `The eldest of ${noble(s)}'s boys has let himself be hired as a gladiator. The posters are up. They have his whole name on them, all of it, back to the kings, and it takes up three lines, and there is not a seat to be had.`
        : `${noble(s)} has sent you a present, by night, by a slave who says that he does not know whom it is from. It is a dish. It is the last piece of his grandfather's silver, and on the bottom somebody has scratched a sum: what you had sent him, and under it a line, and under the line, "less one dish".`),
    options: [
      sure((s) => (was(s, 'noble') === 'gave' ? 'Pay the debts, and take over the horses.' : was(s, 'noble') === 'refused' ? 'Buy the boy out, and give him a legion\'s eagle to look after.' : 'Eat from it, in his presence, and say nothing.'), (s) => (was(s, 'noble') === 'gave' ? { tre: -50_000, op: 10, sen: -2 } : was(s, 'noble') === 'refused' ? { tre: -10_000, op: 20, sen: 5 } : { op: 15, sen: 3, str: -3 }), (s) => (was(s, 'noble') === 'gave' ? 'He comes to see the horses every day, with sugar figs. He is there so often that your grooms have begun to ask him what is to be done' : was(s, 'noble') === 'refused' ? 'He would have won, he says. He is sixteen, and holds himself like a boy who has been looked at by forty thousand people, and is not sorry' : 'He watches the dish go round. When it comes to him he takes two olives, very carefully, and says that they are excellent olives'), { who: man, then: set('noble2', 'kind') }),
      sure((s) => (was(s, 'noble') === 'refused' ? 'Go and watch.' : 'Send it back, with the sum struck out.'), (s) => (was(s, 'noble') === 'refused' ? { pop: 6, sen: -6, op: -15 } : was(s, 'noble') === 'gave' ? { sen: 3, op: -10, inf: 1 } : { op: -8, dig: 2 }), (s) => (was(s, 'noble') === 'refused' ? 'He is good. He wins, and comes up to your box, as they do, and asks you for the crown in a loud clear voice; and in the third row his father gets up and goes out' : was(s, 'noble') === 'gave' ? 'It is the petition that you send back. He sells the horses, and walks to the House, and lets everybody see that he is walking' : 'It is a mistake. He does not greet you for a year, and then does so with the whole of the correct formula'), { who: man, then: set('noble2', 'hard') }),
      sure('Give him a province.', { sen: 1, op: 25, stab: -2 }, 'It is a small one. He writes from there after a month that the carpets are extraordinary', { who: man, then: set('noble2', 'province') }),
    ],
  },
  vox_noble_3: {
    id: 'vox_noble_3', image: '👪', title: () => 'The Smallest', valid: (s) => reigning(s) && !!was(s, 'noble2'),
    text: (s) => `The smallest of the four boys has been taken on among the pages, and stands at the inner door with a lamp. You would not have known him. He has grown, and has shoes. ${was(s, 'noble2') === 'province' ? 'His father has been accused, by the province, of taking everything but the walls.' : was(s, 'noble2') === 'hard' ? 'His father has not spoken in the House since.' : 'His father still sits on the second bench, and has a cough.'}\n\nAt night, when you go by, he looks straight ahead as he ought to. And then once, down by his side, with two fingers, he waves.`,
    options: [
      sure('Wave back.', { str: -7, gd: 2 }, 'It is not in the regulations for either of you. He has the inner door for as long as you live, and there is no one who sleeps behind a better kept one'),
      sure((s) => (was(s, 'noble2') === 'province' ? 'Ask him what he thinks ought to be done about his father.' : 'Ask him how his father is.'), { sen: 3, inf: 2 }, (s) => (was(s, 'noble2') === 'province' ? 'He is silent for some time. "He never wanted a province," he says. "He wanted carpets." So there is a fine, and no trial, and the carpets are sent back, and most of them are recognised' : '"He says that you were quite right, sir," the boy says, "and that he will never forgive it. He says that both of those are true"')),
      sure('Have him moved to another door.', { str: 4, gd: -1 }, 'It is only prudent. The new man at the inner door is a Batavian, very large, and has no Latin; and you go past him every night with your hand a little out from your side'),
    ],
  },
  vox_widow_1: {
    id: 'vox_widow_1', image: '⚖', title: () => 'A Paper on a Stick', valid: (s) => reigning(s) && !!accuser(s)?.alive,
    text: (s) => `Among the petitions that are held up to you in the street there is one on a stick, because the woman is short. It gets into your litter, and hits you on the ear.\n\nHer husband was a scribe. ${shortName(accuser(s)!)} accused him of treason and had a quarter of the estate for it, as the law allows, and it was the quarter with the house on it. She does not say that the man was innocent. She says that he could not have done it on that day, because it was the day on which he had his tooth out.`,
    options: [
      sure('Hear the case again, yourself.', { sen: -3, pop: 4, str: 4, op: -15 }, 'The tooth-puller is found. He remembers it perfectly; it took two of them. You sit there with the tooth in front of you, in a dish, and it is as good as an alibi has ever been', { who: accuser, note: 'the accuser will not forget it', then: set('widow', 'heard') }),
      sure('Send it to the Senate, whose verdict it was.', { sen: 4, str: 1 }, 'It is put down for the ninth of next month, and then for the ninth of the month after. She is there each time, with the stick', { note: 'it will come back', then: set('widow', 'senate') }),
      sure('Give her a pension, and let the verdict stand.', { money: -3_000, op: 8 }, 'She takes the money. "And the day?" she says. You do not see what she means until you are in bed', { who: accuser, note: 'it will come back', then: set('widow', 'paid') }),
    ],
  },
  vox_widow_2: {
    id: 'vox_widow_2', image: '⚖', title: (s) => (was(s, 'widow') === 'heard' ? 'Everybody Has Had a Tooth Out' : 'The Stick'), valid: (s) => reigning(s) && !!was(s, 'widow') && !!accuser(s)?.alive,
    text: (s) => (was(s, 'widow') === 'heard' ? `Since you heard that case yourself there have been four hundred more. They wait all along the street with sticks. And ${shortName(accuser(s)!)} is there too, at the front, in his good toga. He has a stick as well. He says that you ruined him on the word of a tooth-puller, and that he would like it looked into.`
      : `The woman with the stick has gone home at last. But now a great many people have sticks. It has become a fashion: one holds up a tooth on it, with a thread. When ${shortName(accuser(s)!)} walked through the Forum on Tuesday there were two hundred teeth, and nobody said a word.`),
    options: [
      sure('One day in every month for whoever comes.', { pop: 6, sen: 2, str: 6 }, 'You have never been so tired, nor known so much about walls, and wells, and brothers. You begin to understand what the empire is about. It is about walls, and wells, and brothers', { then: set('widow2', 'days') }),
      sure((s) => `Forbid ${shortName(accuser(s)!)} to accuse anyone again.`, { sen: 5, op: -30, inf: -2 }, 'The informers of Rome hold something like a meeting. One of them opens a fish shop. For some months you are told of no conspiracies whatever, and it takes a little getting used to', { who: accuser, then: set('widow2', 'barred') }),
      sure('Have the street cleared.', { gd: 2, pop: -6, str: -2 }, 'It is very quiet now, going to the baths. There is a tooth in the litter, all the same, under the cushion, and nobody can say how long it has been there', { then: set('widow2', 'cleared') }),
    ],
  },
  vox_widow_3: {
    id: 'vox_widow_3', image: '⚖', title: () => 'On What Day', valid: (s) => reigning(s) && !!was(s, 'widow2'),
    text: (s) => `Somebody has been accused of wanting to kill you, and there is a witness, and a date. It is all in order. Your secretary has the sentence there to be signed.${was(s, 'widow2') === 'cleared' ? ' It is the woman with the stick.' : ' It is a clerk in the corn office, with a stammer.'}\n\nThe pen is in the ink when you find that you have asked, out loud, what else happened on that day.`,
    options: [
      sure('Have it found out.', { sen: 4, pop: 2, inf: 2 }, 'It takes a week. On that day the witness was at Tibur, being sick on a priest; there are eleven people who will swear to it. "How did you know?" your secretary says. You say that you once met a man with a tooth'),
      risk('Sign it. One of these days one of them will be true.', () => 0.3, [{ gd: 3, str: -3 }, 'This one was. They find the knife, and a drawing of your garden with the doors marked, in a very neat hand', 'it was true'], [{ sen: -6, pop: -4, str: 8 }, 'It was not. It comes out in the spring, as it does. There is a widow, and she is short', 'it was false']),
      sure('Send for the accused, and ask.', { str: 3, sen: 2, pop: 1 }, (s) => (was(s, 'widow2') === 'cleared' ? '"I did say that I could kill him," she says. "Everybody says it. It was the day that they took away my stick." You give it back to her' : 'It takes him a long time to say it. He had been telling his wife that he wished somebody would kill the man who cut the clerks\' pay. "Was that me?" you ask. It was')),
    ],
  },
  vox_fav_1: {
    id: 'vox_fav_1', image: '🎭', title: () => 'Someone Has Made You Laugh', valid: reigning,
    text: (s) => `The man who reads aloud at your dinners is called ${favourite(s)}. He was born in the slaves' wing and has a crooked nose. Tonight, in the middle of the Punic War, without changing his voice, he read out four lines that Naevius never wrote, about ${two(s, 'fav1')[0]}'s wig.\n\nNobody else noticed. It is a long time since you laughed until you had to put down the cup, and forty people are smiling at you, and would like to know what at.`,
    options: [
      sure('Send for him afterwards, to go on.', { str: -10 }, 'He goes on until the lamps are out. He does you, too, quite early on. He had looked at you first, to see whether he might, and it was the look, more than anything, that you liked', { then: set('fav1', 'near') }),
      sure('Give him his freedom, and a ring.', { str: -6, sen: -2, money: -2_000 }, 'He looks at the ring for a long time. "What do I do now," he says, "with the funny ones?" You tell him to keep them for you; and he does, and nobody else is told that there were any', { then: set('fav1', 'freed') }),
      sure('Tell him to keep to the text.', { dig: 2, str: 3 }, 'He keeps to the text. He reads it beautifully. At Cannae, though, there is a pause, where something might have been, and he waits until you have looked up', { then: set('fav1', 'text') }),
    ],
  },
  vox_fav_2: {
    id: 'vox_fav_2', image: '🎭', title: (s) => `${favourite(s)} Has a House`, valid: (s) => reigning(s) && !!was(s, 'fav1'),
    text: (s) => `${favourite(s)} has a house on the Quirinal. It has a fountain. He tells you about it himself; it is one of his best evenings. It seems that people give him things. All that he has to do is to walk beside you across a court, and say something, and you laugh; and by the evening there is a man at his door who wishes to know what it was, and leaves a cup.\n\n"I have never once told them that I could do anything," he says. "I say that I will mention it. And then I do not mention it. It is like selling smoke."`,
    options: [
      sure('Laugh.', { str: -8, sen: -4 }, 'He does the men at the door for you, one after another, with their voices. There are some whom you had thought better of. It is only when he has gone that you think: he has told me, so that I shall not be told', { then: set('fav2', 'laughed') }),
      sure('Make him give back the cups.', { sen: 3, str: 3 }, 'He gives them all back, and they take it that the price has gone up. By the end of the month there are larger ones', { then: set('fav2', 'cups') }),
      sure('Ask him for the names of the men with the cups.', { inf: 6, sen: -1 }, (s) => `He gives them to you at once, and there are fifty-one. ${two(s, 'fav2')[1]} is among them, twice. After that you sometimes ask him things, and he always knows`, { then: set('fav2', 'names') }),
    ],
  },
  vox_fav_3: {
    id: 'vox_fav_3', image: '🎭', title: () => 'Forty Thousand for a Yes', valid: (s) => reigning(s) && !!was(s, 'fav2'),
    text: (s) => `You gave judgment for a man in a matter of some mines. It was not a difficult case, and he was in the right. Today it comes out that he had paid ${favourite(s)} forty thousand for it the day before.\n\n"But you would have said yes in any case," says ${favourite(s)}. "I knew that. I had heard you talking about it in your bath. What harm did it do?" He looks quite honestly puzzled. ${was(s, 'fav2') === 'names' ? 'He has brought you a list of the others, without being asked.' : 'He has not made a joke for some time, you notice. You had not noticed when it stopped.'}`,
    options: [
      sure('Take the money from him for the treasury, and keep him.', { tre: 40_000, sen: -4, str: -2 }, 'He pays it by the evening, and it does not seem to have been difficult. That night he reads very badly, and you say that he is tired, and everybody agrees that he is tired', { then: set('fav3', 'kept') }),
      sure('Judge the case again, and find for the other man.', { dig: 3, sen: 2, stab: -1, str: 5 }, 'The other man was in the wrong. Everyone knows that; he knows it himself, and thanks you with some hesitation. There is no price now for your judgments, since nobody can guess them', { then: set('fav3', 'judged') }),
      sure('Tell him that he is to come only when he is sent for.', { str: 6, sen: 3 }, 'You do not send for him for eleven days. He has it put about that he is ill. On the twelfth you send for him, and he comes in with a book under his arm, and neither of you says anything about it', { then: set('fav3', 'away') }),
    ],
  },
  vox_fav_4: {
    id: 'vox_fav_4', image: '🎭', title: (s) => (s.year < -27 ? '"The First Citizen Wishes"' : '"Caesar Wishes"'), valid: (s) => reigning(s) && !!was(s, 'fav3'),
    text: (s) => { const [a, b] = two(s, 'fav4'); return `A legate on the Danube has been recalled, and has come home, and wants to know what he has done. You did not recall him. He shows you the letter. It is your hand, or very like it, and it is how you talk: it is, you see, exactly how you talk. "${s.year < -27 ? 'The First Citizen' : 'Caesar'} wishes," it begins.\n\n${favourite(s)} is standing by the window. He always could do you. ${a} and ${b} are in the outer room, and have come, they say, about nothing in particular, and they are not laughing.`; },
    options: [
      sure('Send him away, tonight, with what he can carry.', { sen: 6, gd: 3, str: 10 }, (s) => `He takes the book. At the door he turns round, and one can see that he has thought of something; and he looks at you, as he did the first time, to see whether he might. You do not look up. ${cap(house(s))} is very well run after that, and dinner is over early`, { then: set('fav4', 'sent') }),
      sure('Give him up to the Senate.', { sen: 12, gd: 2, str: 14, pop: 3 }, 'It takes them a morning. When they ask him by whose order he wrote, he answers in your voice. There is a silence, and an old man on the front bench, who does not see well, gets up', { note: 'they will put him to death', then: set('fav4', 'dead') }),
      risk('Say that the letter was yours.', () => 0.5, [{ sen: -8, gd: -6, str: -4 }, 'The legate salutes, and goes back to the Danube. In the outer room they have heard it, and there is nothing that anybody can say. That night he is as funny as he was at the beginning. It is a very bad sign, and you laugh until you cry', 'it passes over'], [{ sen: -12, gd: -14, str: 8, stab: -3 }, 'You are believed, and that is the trouble. On the Danube they had liked that legate. By the summer there is a song in the camps, for two voices, both of them yours', 'the camps hear of it']),
    ],
  },
  vox_fav_5: {
    id: 'vox_fav_5', image: '🎭', title: () => 'The Reader', valid: (s) => reigning(s) && !!was(s, 'fav4'),
    text: (s) => (was(s, 'fav4') === 'dead' ? 'There is a new man to read at dinner. He has a beautiful voice, and has never been known to make a mistake. They have come to the Punic War.\n\nAt Cannae there is a pause. He has only turned over two leaves at once. But forty people have seen you look up.'
      : was(s, 'fav4') === 'sent' ? `They have a mime at Puteoli whom all Campania goes to see. He wears a mask. He does an old man whom nobody is ever allowed to contradict, and who is so lonely that he falls in love with his own echo. People come out of it quite silent. The mask has a crooked nose.`
        : `${favourite(s)} has written your letters for so long now that you have stopped reading them. Today he has a fever, and cannot, and you have to answer the king of the Parthians yourself. You sit there. You try it several ways. It does not sound like you.`),
    options: [
      sure((s) => (was(s, 'fav4') === 'dead' ? 'Ask him to read something funny.' : was(s, 'fav4') === 'sent' ? 'Go and see it, with your hood up.' : 'Have him taught to read to you again, and nothing more.'), (s) => (was(s, 'fav4') === 'dead' ? { str: 3, sen: 1 } : was(s, 'fav4') === 'sent' ? { str: -8, pop: 3 } : { str: 4, sen: 5, gd: 3 }), (s) => (was(s, 'fav4') === 'dead' ? 'He reads some Plautus. Everybody laughs in the right places, and looks at you to see whether they were' : was(s, 'fav4') === 'sent' ? 'You sit at the back. At one place the old man on the stage stops, and seems to look for somebody along the rows, as if to see whether he might. You laugh out loud. After that he is better than anyone has ever seen him' : 'He is relieved, you think. It is a great deal of work to be somebody else all day. He reads you Livy, as it stands, and at Cannae you both wait')),
      sure((s) => (was(s, 'fav4') === 'ruled' ? 'Write it badly, and sign it.' : 'Say that it is late.'), { dig: 3, str: 2 }, (s) => (was(s, 'fav4') === 'ruled' ? 'The king of the Parthians is delighted. He has it shown to people. He had begun to think, he says, that there was nobody there' : 'It is not late. They all get up at once. There is a great scraping of couches, and then you have the whole of the evening before you')),
      sure((s) => (was(s, 'fav4') === 'ruled' ? 'Wait until he is better.' : 'Pay for a stone, and for a schoolroom in the slaves\' wing.'), (s) => (was(s, 'fav4') === 'ruled' ? { str: -3, sen: -5 } : { money: -8_000, pop: 2, str: -3 }), (s) => (was(s, 'fav4') === 'ruled' ? `So the peace with Parthia waits for eleven days, on account of a reader's throat, and everybody in Rome knows the reason but ${master(s)}` : 'There are thirty children in it by the winter. The master reports that they are backward in their Greek, but that one of them, a girl, does him, when she thinks that he is not looking')),
    ],
  },
};
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
// the third answer of the fourth scene has an outcome either way: he goes on writing the letters
{ const o = EV.vox_fav_4.options[2], did = o.effect; o.effect = (s, c) => { set('fav4', 'ruled')(s); return did(s, c); }; }
Object.assign(EVENTS, EV);

/** The calendar of a reign: months from its beginning. */
const DAYS: [string, number][] = [['vox_town_1', 3], ['vox_fav_1', 5], ['vox_noble_1', 8], ['vox_town_2', 11], ['vox_fav_2', 14], ['vox_widow_1', 17], ['vox_noble_2', 20], ['vox_fav_3', 23], ['vox_town_3', 26], ['vox_widow_2', 29], ['vox_fav_4', 32], ['vox_noble_3', 36], ['vox_widow_3', 40], ['vox_fav_5', 45]];
export function voxMonthly(s: GameState): void {
  if (s.gameOver || !reigning(s)) return;
  s.flags.vox_from ??= s.stats.monthsPlayed;
  if (s.pending.length || !s.player.inRome) return;
  const n = s.flags.vox_n ?? 0, next = DAYS[n], now = s.stats.monthsPlayed;
  if (!next || now - s.flags.vox_from < next[1] || now - (s.flags.vox_last ?? -99) < 2) return;
  s.flags.vox_n = n + 1;
  if (next[0] === 'vox_noble_1' || next[0] === 'vox_widow_1') {
    const l = senators(s).filter((p) => (next[0] === 'vox_noble_1' ? age(s, p) >= 35 : p.id !== was(s, 'noble_pid')));
    if (!l.length) return;
    s.sflags[next[0] === 'vox_noble_1' ? 'vox_noble_pid' : 'vox_widow_pid'] = l[Math.floor(steady(s.seed, s.playerId, next[0]) * l.length)].id;
  }
  if (EVENTS[next[0]].valid?.(s, {}) === false) return;
  s.flags.vox_last = now;
  s.pending.push({ eventId: next[0], ctx: {} });
}
