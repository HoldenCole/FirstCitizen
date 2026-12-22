// Scenes that come more than once in a life, told in other words the second time and the third (R542b). Each scene keeps
// its own text; a way here puts other words in the place of the part that would be read twice. Names and sums caught in
// the pattern come back as $1, $2. A leaf module; engine/retold.ts chooses the way.
export interface Retold {
  /** told only of a man at Rome (his own door, his own kitchen) */
  home?: true;
  /** what is replaced, and what may stand there instead; all of one way go together */
  of: RegExp[];
  ways: string[][];
}
const one = (of: RegExp, ...ways: string[]): Retold => ({ of: [of], ways: ways.map((w) => [w]) });
const atHome = (r: Retold): Retold => ({ ...r, home: true });

const STAND = /There is a moment before it starts\. ([^.]+?) wipes his hand on his tunic and takes hold of his javelin again\. You can hear the centurion walking along behind the line, saying the same thing to every man\./;
const LADDERS = /The ladders are lying in the grass, and the century crouches beside them with shields up\. ([^.]+?) has been counting the rungs\. The trumpet has not gone yet\./;
const PRESS = /The two lines meet with a noise like a cart going over\. After that there is only the man in front of you, and the shield of the man beside you, and no room to fall down\./;
const PRESS_WALL = /The ladders are up\. The man above you stops, and the man below you pushes, and stones and roof tiles come down past both of you\./;
const SHOCK = /Nobody in the ranks can see a battle\. You see dust, and the neck of the man ahead\. Then he goes down, and there is nobody ahead of you\./;
const PRESS_WAYS = [
  'It is slower than you remember. The two lines lean on each other like men holding a door from both sides, and it is some time before anyone finds room to use his arm.',
  'The shout goes up, and stops all at once when the shields touch. After that it is mostly breathing.',
];
const PRESS_WALL_WAYS = [
  'The first ladder goes over backwards with six men on it. Yours holds. You climb with your shield on your head, and it rings like a pot.',
  'You are on the ladder before you have thought about it. There is a hand on your heel, and nothing above you that you want to look at.',
];
const press = (line: string, wall: string): string[] => [line, wall];

export const RETOLD: Record<string, Retold> = {
  canvass_escort: one(/Every morning of the canvass you walk down to the Forum, and every morning Rome counts the men walking with you\. Yesterday your rival came down the Sacred Way with a crowd that filled the street from wall to wall, and the shopkeepers stood in their doorways to watch\. You have (\d+) clients on your books\. The handbooks say a candidate's escort is a poll the whole city reads\./,
    'You have done this before: the walk down the hill in a chalked toga, the crowd behind you, the shopkeepers counting. Your rival has been out since first light, and the street behind him is still filling. There are $1 names on your books, and you know which of them get up early.',
    'The barber at the foot of the hill takes bets on it now: how many will walk with each man tomorrow. Your rival stands well with him. You have $1 clients on your books, and Rome will count them as it has always counted them, one doorway at a time.'),
  debt_due: atHome(one(/sends his freedman with the tablets(.*?): ([\d,]+ denarii), due today\. He is a reasonable man, the freedman says\. There are other ways a friend can be repaid\./,
    'has come himself, which he need not have done, and has the tablets$1 with him: $2, due today. He asks after everybody in the house by name. There are other ways a friend can be repaid, he says, when he has run out of names.',
    'sends round the tablets$1 with a boy, who has been told to wait, and sits down on the step. It is $2, due today. The boy has learned the rest by heart: there are other ways a friend can be repaid.')),
  freedman_fortune: atHome(one(/has done well: a share in a grain ship, a bakery on the Aventine, a warehouse at Ostia\. By law and custom he owes you respect and service, and he has come to pay it\./,
    'has done well: he buys old houses, mends one wall in each, and sells them. He has a gold ring that he may not wear, and shows it to you in his palm. By law and custom he owes you respect and service, and he has come to pay it.',
    'has done well: three trains of mules on the road to Capua, and a wife who can add. He stands by the door, where he used to stand, until you tell him to sit down. By law and custom he owes you respect and service, and he has come to pay it.')),
  defixio_found: atHome(one(/Your steward, mending the floor of the dining room, finds a rolled sheet of lead pierced with a bronze nail\./,
    'The mason who has come about a loose threshold lifts it, and stops whistling. There is a rolled sheet of lead under the stone, pierced with a bronze nail.',
    'The dog will not leave one corner of the dining room alone. When two tiles are taken up to please it, there is a little roll of lead beneath them, with a bronze nail through it.')),
  library_offer: atHome(one(/A dealer from the Argiletum, where the booksellers have their stalls, has (.*?): (\d+) rolls, asking/,
    'The bookseller from the Argiletum is back, and he has learned what you like. This time he has $1: $2 rolls, asking',
    'There has been a death and a sale, and a dealer from the Argiletum has come to you before he goes to anybody else. He has $1: $2 rolls, asking')),
  sumptuary_lictor: atHome(one(/Your guests have just reclined when the porter comes in white-faced: (.*?) at the door, with soldiers, asking to see what is being served\. In the kitchen a mullet worth more than a farmhand sits on its silver dish beside the fattened thrushes, and the law says one hen, not fattened\. Your guests have gone very quiet\./,
    'The second course is on its way from the kitchen when it is stopped in the passage: $1, with soldiers, and a tablet to write on. The second course is a mullet worth more than a farmhand, and the law says one hen, not fattened. In the dining room they have heard the boots, and have gone very quiet.',
    'Somebody has been counting the baskets that came to your kitchen today, and has told the right man. There is a knock, and $1 at the door, with soldiers. In the big dish lies a mullet worth more than a farmhand, and the law says one hen, not fattened. Your guests have gone very quiet.')),
  familia_hire: atHome(one(/The steward has come to hire your men:/,
    'The eldest son has come about it himself, in black, and has never done it before. He would like to hire your men:',
    'Their freedman has been to two other schools already, and did not like the look of the men. Now he has come about yours:')),
  favour_asked: atHome(one(/waits in your atrium in a clean toga that has been folded away for a long time\. He has always been grateful, he says, and he would not ask if he had anyone else to ask:/,
    'has let three others go in before him, and now there is nobody left to let in. He has never asked you for anything, he says, and he has talked it over with his wife:',
    'is at your door before it is light, so that nobody should see him ask. He remembers what you did for him, he says, and would sooner owe you twice than another man once:')),
  feud_begins: atHome(one(/has sworn, before witnesses, to ruin you\. Whatever began it,/,
    'does not greet you any more, and has told the whole Forum why. Whatever began it,',
    'has had your name taken out of his will, and has read the clause aloud at dinner. Whatever began it,')),
  trial_witness: atHome(one(/has had visitors at night: men from (.*?)'s house\. Your freedman says he is frightened, or he has been paid, or both\./,
    'has a new cloak, and has not been seen in his shop since the market. One of $1\'s men was drinking with him the evening before. Your freedman says he is frightened, or he has been paid, or both.',
    'sends to say that he is ill. Your freedman has been round, and found him at dinner with two men from $1\'s house, and eating well. He is frightened, or he has been paid, or both.')),
  grain_famine: one(/Women queue at the bakers before dawn and come away with nothing; there is talk in the Subura of burning the granaries\./,
    'The bakers have taken to opening the shutter by a hand\'s breadth, and taking the money first. Last night somebody put a stone through one of them, and the watch did not look very hard for him.',
    'First there was bean flour in the bread, and now there is no bread. Half the Subura has run down to the wharves to meet a ship, which turned out to be carrying marble.'),
  officium_loan: atHome(one(/It is a bad year for ([^:]*): a ship lost, a harvest failed, a (?:son|friend)'s debts\. He would not ask a stranger\. He asks you,/,
    '$1 stays behind when the others have gone, and talks about the weather. Then he names his creditors, one after another, like a man reading a gravestone. He asks you,',
    '$1 is selling his horses, and has told people that he was tired of them. He tells you the truth, which costs him something. He asks you,')),
  rc_bribe: atHome({ of: [/tribe by tribe with purses: a dinner here, a "gift" there, money left with the divisores who deliver the votes\./, /from one senator's house to the next with purses: a dinner here, a "gift" there, a loan that nobody will be asked to repay\./],
    ways: [
      ['round the taverns with purses. There are free dinners in two tribes and free seats for a third, and the divisores have been seen counting.', 'round the senators\' houses after dark with purses. One man has found the money for his daughter\'s dowry, and another for his roof.'],
      ['about with purses again, and are no longer troubling to do it at night. The divisores who deliver the votes have put up their price.', 'about with purses again, and are no longer troubling to do it at night. A senator complains to you that he has not been asked.'],
    ] }),
  convivium: atHome(one(/Nine guests on three couches, as is proper\.|Seven guests on the one curved couch, as is the fashion\./,
    'You have been twice round the couches yourself, moving the cushions and the names. Now the guests are washing their hands, and it is too late to move anybody.',
    'Somebody has brought a friend, and somebody has not come, and so the number is right.',
    'The lamps are lit, the garlands are handed round, and everybody has said how well everybody looks.')),
  athens_letter: { of: [
    /in careful Latin: the young man rises before dawn, declaims twice a day, and argued a thesis before the head of the Academy last month without disgracing himself\. He would benefit, the tutor adds, from a few more books\./,
    /He is well\. He is studying hard\. Athens is very expensive\. There is a list of what he owes enclosed, which is longer than the letter:/,
    /He is also drinking every night with his teacher of rhetoric, a Greek named Gorgias who teaches him a great deal about pleasure and very little about declamation\./,
  ], ways: [[
    'who does not praise easily, and says so: the young man has asked a question in the lecture that nobody could answer, and has not mentioned it since. He is copying out his books by hand. He should have some of his own.',
    'He is well, and so is the weather. He asks after the dog. On the back of the last sheet, very small, he has written what he owes:',
    'He was carried home that night by his teacher of rhetoric, a Greek named Gorgias, who was himself being carried. The slaves seemed to know the way.',
  ]] },
  stage_stand: { of: [STAND, LADDERS], ways: [
    ['Nobody is talking. $1 has tied his cheek-pieces twice. Along the line a man is being sick, politely, behind his shield, and the men on each side of him are looking at the sky.', 'The ladders were made in the night, and smell of sap. $1 puts his foot on a rung and tries it. The trumpet has not gone yet, and the men on the wall have stopped shouting and are waiting too.'],
    ['You know by now what comes next, and it does not help. $1 stamps his feet as though it were cold. Somebody behind you begins a prayer, and loses his place, and begins again.', 'It is a long way up. $1 says that the last one was higher, and it was not. The centurion has taken off his crest and given it to a boy to hold.'],
  ] },
  stage_shock: { of: [PRESS, PRESS_WALL, SHOCK], ways: [
    [...press(PRESS_WAYS[0], PRESS_WALL_WAYS[0]), 'From inside it is a very small thing, no wider than your arms. The back in front of you has been the same back for an hour. Then it is not there.'],
    [...press(PRESS_WAYS[1], PRESS_WALL_WAYS[1]), 'The word comes from hand to hand that the left is winning, or that it has gone. The man ahead of you turns his head to hear it, and that is the end of him, and there is nobody ahead of you.'],
  ] },
  soldier_fight: { of: [PRESS, PRESS_WALL], ways: [press(PRESS_WAYS[0], PRESS_WALL_WAYS[0]), press(PRESS_WAYS[1], PRESS_WALL_WAYS[1])] },
};
RETOLD.soldier_battle = RETOLD.soldier_fight;
