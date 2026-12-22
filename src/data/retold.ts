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
  officium_loan: atHome(one(/It is a bad year for ([^:]*): a ship lost, a harvest failed, a son's debts\. He would not ask a stranger\. He asks you,/,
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
  // ————— round 544: the scenes a long life meets most often —————
  polling_day: { of: [
    /Dawn on the Campus Martius\. The urn is shaken, and the lot falls on (.+?) to vote first\. They vote for you\. The crowd murmurs that the gods have spoken, and the others usually follow the first\./,
    /Dawn on the Campus Martius\. The urn is shaken, and the lot falls on (.+?) to vote first\. They vote against you\. The crowd murmurs that the gods have spoken, and the others usually follow the first\./,
  ], ways: [
    ['The grass is wet, and the ropes of the voting pens are black with it. The herald holds the lot up and reads it: $1. They go over the bridge in no hurry, and they are for you. An old man near you says that he never knew the first vote to be wrong.',
      'The grass is wet, and the ropes of the voting pens are black with it. The herald holds the lot up and reads it: $1. They go over the bridge in no hurry, and they are not for you. An old man near you says that he never knew the first vote to be wrong, and then sees who you are.'],
    ['You have stood here before, on the same rise, in the same chalked toga, and your hands are still cold. The lot is drawn for $1. When their vote is cried the men around you begin to shout, and somebody pulls you by the arm. They have given it to you.',
      'You have stood here before, on the same rise, in the same chalked toga, and your hands are still cold. The lot is drawn for $1. When their vote is cried it goes quiet around you, and somebody finds that he has left his cloak on the other side of the field. They have given it to another man.'],
    ['It looks like rain, and the augur looks at it too, and lets the voting begin. The first lot falls to $1. You try to count their faces as they cross. You need not have troubled: the herald cries your name, and a sound goes down the field like wind in barley.',
      'It looks like rain, and the augur looks at it too, and lets the voting begin. The first lot falls to $1. You try to count their faces as they cross, and you make it more than half. The herald cries a name that is not yours, and a sound goes down the field like wind in barley.'],
    ['A sausage-seller has been here since midnight, and has the best place. The urn, the lot, the herald: $1. You know a good many of them. They will not look at you as they go up, and you think the worst. Then the tablets are counted, and they are yours. They were being solemn.',
      'A sausage-seller has been here since midnight, and has the best place. The urn, the lot, the herald: $1. You know a good many of them, and they wave to you as they go up. Then the tablets are counted, and they are not yours. They wave to you again as they come down.'],
  ] },
  election_won: { of: [
    /The returning officer reads out the tally of the (\w+), and your name is among the victors — (.+?)\. Your clients carry you on their shoulders across the Forum\./,
    /The presiding consul reads out the Senate's vote, and your name is among the victors — (.+?)\. Your clients, waiting outside the Curia, carry you home on their shoulders\./,
  ], ways: [
    ['The $1 are counted by torchlight at the end, for it has been a long day. You hear your own name read out, and for a moment it sounds like somebody else\'s: $2. A man whom you have never seen kisses you on both cheeks.',
      'The consul reads the names as if they were a list of stores, and one of them is yours: $1. The senators on each side of you move a little on the bench, to look at you. Outside your clients have heard it already. Nobody knows how.'],
    ['When the last of the $1 has been counted the herald calls you up beside the others, $2. You look down, and find your own people by their noise. There is dust on your toga, and chalk on everyone who has touched you.',
      'You have been watching the consul\'s thumb go down the tablet. It stops, and he reads your name: $1. When you come out on the steps your people do not wait to be told. They look at your face.'],
    ['Somebody had been keeping the count of the $1 on his fingers, and he got to you before the herald did. It is true all the same: $2. You had a speech ready for losing. You find that you have none for this, and it does not matter, because no one could hear it.',
      'A friend had been counting heads, and he told you with his eyebrows before the consul spoke. It is true all the same: $1. You had a face ready for losing. Your doorkeeper, who never says anything, says "Well, master."'],
  ] },
  captatio_offer: one(/^(.+?) is old and rich, with no son and no nephew, and a cough the doctors shake their heads at\. His fortune is said to be ([\d,]+) denarii\. Every morning his atrium is full of men who have suddenly discovered his genius for verse\./,
    'They say that $1 did not get up yesterday. He has buried two wives and has no children, and he is worth $2 denarii. This morning there were eleven litters in his street, and the men in them had all brought soup.',
    '$1 has altered his will again. He does it once a month, with the door open, and the whole town knows it by dinner. There are $2 denarii in it and no son to leave them to, and he has never been so well looked after in his life.',
    'You meet $1 being carried round the garden by his slaves. He tells you his age twice, and then the names of all his friends who are dead. He has no family left. He has $2 denarii. Four men are walking behind the chair, admiring the roses.'),
  moment_scouts: one(/From a ridge you spot the enemy army on the march, much closer than anyone thinks\. You could ride back with the news now, or shadow them a day longer to learn their numbers and route\./,
    'You smell them first: smoke, and a great many animals. Then you come round the shoulder of the hill, and the whole valley is moving. Nobody at headquarters believes that they are within three days of here. You could ride now. Or you could lie in the bracken until tomorrow, and count them.',
    'There is dust where there should be none. You leave the horses with the youngest and go up on your stomachs, and there they are, wagons and all, and they are not going where the general said. You have seen enough to be believed. If you stayed with them for a day you would know enough to be useful.',
    'A shepherd shows you, for a silver piece, and then runs. They are on the old road, in good order, with their own scouts out in front; one of them stops to make water forty paces from where you lie. You could be back by dark. Or you could follow, and see which way they turn at the ford.'),
  contio_called: one(/A tribune has called a meeting of the people about his land bill, and in front of the whole crowd he calls your name: let the senator come up and tell the Roman people what he thinks\. The Forum turns to look at you\. Whatever you say on the Rostra will be repeated in the Curia by dinner\./,
    'You were only crossing the Forum. The tribune sees you over the heads, breaks off in the middle of a sentence about the public land, and holds out his hand to you: here is a man who can tell them. They make a lane for you, very politely. There is no other way out of it.',
    'It is the land bill again. This tribune is a new one, and has a better voice than the last. He has kept a place for you on the Rostra, he says, and he says it to four thousand people. Somebody begins to clap in time. In the door of the Curia you can see two of your colleagues, who have come out to listen.',
    'The tribune asks the crowd whom they would like to hear about the land, and a man at the front, who has plainly been told to, shouts your name. The others take it up because they like shouting. You climb the steps with your mind quite empty.'),
  season_end: { of: [/The leaves are turning and the legion goes into winter quarters\./, /The spoils of the season are being shared out\./], ways: [
    ['There was ice in the buckets this morning, and nobody was surprised when the order came. The legion goes into winter quarters.', 'The takings of the season lie on a blanket in front of the standards, and the clerk has sharpened his pen.'],
    ['The general\'s own baggage went off down the road this morning, and you know by that that it is over for the year. The huts want new thatch.', 'What was taken this season is to be divided today, and every man has a cousin in the clerk\'s office.'],
    ['It has rained for nine days, and the mules are dying, and the legion turns its back on the enemy and goes to look for its winter quarters. The enemy, you suppose, is doing the same.', 'The spoils are shared out in the wet, under an awning, century by century.'],
  ] },
  balneae_strepitus: one(/you live inside its noise\. The grunts of the weightlifters.+?to their own tune\./,
    'you live inside its noise. You know them all by now without having seen one of them: the one who sings, the one who counts, the one who has a cough and is proud of it. This week there is somebody new, who jumps in and shouts before he jumps. The hair-plucker has raised his prices, and tells the whole street.',
    'you live inside its noise. Today it is a quarrel about a towel. It has been going on for an hour, there are two parties to it, and the masseur keeps time. When at last it stops you find that you cannot work at all, for listening.'),
  operae: { of: [
    /(.+?), the freedman of your house, comes to the atrium at the new year to ask how you want the days he swore to you when he was freed\. He owes you some weeks of work\./,
    /The (\d+) freedmen of your house come to the atrium at the new year to ask how you want the days they swore to you when they were freed: (.+?)\. Each owes you some weeks of work\./,
  ], ways: [
    ['It is the new year, and $1 has come about his days. He has put on his good cloak to do it. He says what he says every time, that he has not forgotten what he swore, and he looks past you at the doors of rooms that he used to sweep.',
      'It is the new year, and your freedmen have come about their days, $1 of them: $2. They stand in the order in which they were freed. Nobody arranged it. Each has some weeks of work to give you, and each has a shop that would be glad of him.'],
    ['$1 is late this year. He says that the shop was full, and stops, because it sounds like boasting. He still owes you the weeks that he swore to when you gave him his cap, and he asks where you would like to have them.',
      'Your $1 freedmen are in the atrium with the new year\'s dates and honey: $2. The youngest of them has never done this before, and is told by the others where to stand. They owe you some weeks of work each, and would like to know where.'],
    ['$1 has brought his boy with him this time, to see how it is done. The boy was born free, and owes you nothing, and looks at you with great interest. His father asks how you would like his days this year.',
      'They have come about the days they owe: $2. You notice that there is grey in most of the $1 heads, and that one of them sits down before he is asked to. They swore to some weeks of work a year, and here they are to give them.'],
  ] },
  matrons_appeal: one(/The matrons of Rome, (\w+) among them, are raising money for a new temple of Pudicitia \(Chastity\) and a shrine for the women's goddess, Bona Dea\. They expect the husbands of the committee to pay\./,
    'The roof of Bona Dea\'s shrine on the Aventine lets in the rain. $1 has been to see it, with six other wives, and has come back with a list. No man may go in to look at the damage. The husbands are expected to take it on trust, and to pay.',
    'There are fourteen litters at your door and no one in the atrium but slaves. The matrons are sitting in the back of the house with $1, over a drawing of a new altar for Pudicitia. It has been decided that each of their husbands was very glad to help.',
    '$1 tells you at dinner that the wives have voted. They have a treasurer, and minutes. There is to be a gold wreath for Bona Dea this year, and the names of the houses that gave will be read out, and so will the sums.'),
  kin_stands: one(/Your (.+?) has made up his mind: this (winter|summer) he stands for (.+?)\. He has the age and the right, and he has been canvassing quietly since the (?:winter|summer)\. Now he asks for what only you can give him: your name, your clients in the Forum each morning, and your purse\./,
    'Your $1 comes in wearing a toga with chalk on it, and stands so that you will notice. It is for $3, this $2. He has been learning the names of the voters, and tries some of them on you. Then he stops walking about, and asks what you will do for him.',
    'It is no secret in the house that your $1 means to be $3. The cook knows it. This $2 he has made it certain, and has come to tell the head of his family before he tells the Forum. He has votes of his own, he says. He has counted them, and he needs yours.',
    'Your $1 asks if you have an hour, and sits on the edge of the chair. He is standing for $3 this $2. He will do it without you if he must, he says, and it is plain that he has practised saying it and does not believe a word.'),
  kin_stands_result: { of: [
    /The tribes have spoken, and among the names the herald reads is (.+?)'s\. He will be (.+?) next year: another man of your house in the Fasti\./,
    /The herald reads the names, and (.+?)'s is not among them\. He took it well in the Forum, and badly at home\./,
  ], ways: [
    ['You hear it from the boys running ahead of the crowd: $1 is to be $2 next year. He comes home on other men\'s shoulders, and gets down at your door to walk in on his own feet.',
      'You hear it from the quiet in the street. $1 has not been chosen. He walks home the long way, by himself, and when he comes in he asks what there is for dinner, and does not eat it.'],
    ['$1 has it. He will be $2 next year. He says that he always knew, and his hands shake so much that his mother\'s old slave has to unpin the toga for him.',
      '$1 has lost. It was not close. He thanks everybody by name, and shakes every hand, and goes into the back of the house. After a while something breaks there.'],
  ] },
  birth: { of: [/The midwife washes the child and lays (him|her) on the floor before the household gods, where by old custom a father takes up the children he means to raise: (.+?), to be purified/], ways: [
    ['It is quicker this time. The midwife is still rolling up her sleeves when it is over, and she lays $1 down at your feet before you have thought what to do with your face. You pick up $2, to be purified'],
    ['You have been told to keep out of the way, and you have walked round the garden until the slaves stopped looking. Then there is a cry, and it is not your wife. They lay $1 on the floor before the household gods, very red. You take up $2, to be purified'],
    ['The other women of the house know from the sound what is happening, and you do not, and nobody has time to tell you. At last the door opens. The child is put down on the floor, as the custom is, and you lift $1 before the nurse can say that you are holding $1 wrongly: $2, to be purified'],
  ] },
  tribune_general: one(/As military tribune you may ask to serve in any army in the field\. The choice is political as much as military: a general who wins makes the careers of his officers, and his house will remember who stood beside him\./,
    'You are a military tribune again, and this time you know what to ask. Who feeds his men? Who listens? Who will be consul, or a consul\'s brother, when you need a consul? You may put your name down for any army that is in the field.',
    'The clerk has the list of the armies, and holds his pen over it. A tribune may ask for the general he likes. The last one taught you what a general\'s friendship is worth, and what it costs.'),
  dynast_offer: one(/^(.+?) is the greatest man in Rome, and his freedman has come to say that his master would be glad to count you among his friends\. Everyone knows what it means: his men canvass for you and his favour opens doors, and when he calls, you come\./,
    'The same freedman is back, a little fatter, with the same message. $1 has not forgotten you. He would be glad to have you among his friends: his men would canvass for you, his doors would be open, and when he called, you would come. The freedman remembers how you answered the last time, and does not mention it.',
    '$1 does not ask three times, as a rule, and the man who brings the message lets you see that he is surprised. The terms are what they were. His friends will be your friends at every election. And you will go when you are sent for.'),
  ver_accusator: { of: [/You have won\. All day people whom you hardly know have taken you by the hand, and two young men have asked you for a copy of the speech\./, /Your way home goes past his house, or you have let it\./], ways: [
    ['You have won again. It is easier to win than it was, and the hands you shake are the same hands.', 'You told the slaves to go home by the other street, and then you came this way after all.'],
    ['You have won. There was a dinner, and you left it early.', 'You have stopped keeping count of these streets, and of the doors in them, but your feet still bring you past.'],
  ] },
  election_eve: one(/Tomorrow the (centuries|tribes) gather on the Campus Martius to elect next year's (.+?)\. Your whitened toga is laid out\./,
    'The toga has come back from the fuller so white that it lights the room. Tomorrow the $1 choose next year\'s $2. Everyone has gone home, after telling you that there is nothing more to be done, and you have been thinking of things ever since.',
    'You go through the names again, by the lamp, and again they come out differently. Tomorrow the $1 will settle it, and there will be next year\'s $2, with you or without you. The house is very quiet. They are all awake in it.',
    'Your secretary has fallen asleep on the lists. In the morning the $1 vote for next year\'s $2, and by noon somebody will be sorry that he spent so much. You take off his shoes for him, and sit down again.'),
};
RETOLD.soldier_battle = RETOLD.soldier_fight;
