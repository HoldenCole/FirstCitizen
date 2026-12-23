// The one-line results of a month's work, in the ages the older lists do not fit (R538c). The older lists (casusState.ts,
// commerce.ts, actions.ts) speak of the late Republic and serve the high Empire; where an age is named here its own list is
// told instead. Each line once before any comes again (casusState.ts nextOf).
import type { Period } from './periods';

const LATE_SHOUT = [
  'You give out the line about the oil. They take it up eighteen times, and the clerk writes it down as eighteen. The crowd applauds.',
  'They shout for the prefect\'s long life, and then, on your sign, for shorter lines at the bakers\'. The crowd applauds.',
  'You keep them in time with one hand. The whole bank falls in, and the crowd applauds.',
  'You put the pork between two compliments, and the box has bowed before it notices. The crowd applauds.',
];
const LATE_CHANT = ['They finish with the emperors, and the prefect, and then, without being asked, with you. The crowd chants your name!', 'Your name goes into the clerk\'s report, with a number after it. The crowd chants your name!'];
const LATE_HECKLE = ['The Blues begin another line across yours, and theirs is easier.', 'The clerk lifts his pen and looks at you, and your voice goes.', 'They shout what you give them, and laugh in the wrong place.'];

export const LINES: Partial<Record<string, Partial<Record<Period, string[]>>>> = {
  plausus: {
    hannibalic: [
      'You speak about the price of spelt, and the crowd applauds.', 'The tribune gives you his place on the step. You say eight sentences, and the crowd applauds.',
      'You ask what has become of the oil that was to go to the army. The crowd applauds.', 'You name the men of the ward who are under arms, and nobody else. The crowd applauds.',
      'You tell them what your grandfather would have said, and it is shorter than what the consul said. The crowd applauds.',
    ],
    highEmpire: [
      'You put it to the box as a favour, and the box nods. The crowd applauds.', 'You wait for the end of the act, and ask about the corn. The crowd applauds.',
      'You thank Caesar for something that he has not done yet. The crowd sees what you are at, and applauds.', 'Four thousand people have the word, and you have the sentence. The crowd applauds.',
      'You ask that the seats be shaded. It is a small thing, and he gives it, and the crowd applauds.',
    ],
    tetrarchy: LATE_SHOUT, christian: LATE_SHOUT,
  },
  clamor: {
    highEmpire: ['The theatre chants your name, and you sit down quickly: it is not a name that ought to be chanted there. The crowd chants your name!', 'They clap you all the way down the steps. The crowd chants your name!'],
    tetrarchy: LATE_CHANT, christian: LATE_CHANT,
  },
  sibilus: {
    hannibalic: ['A man on crutches asks where you were at the battle. You had an answer, a moment ago.', 'The tribune gives the word to somebody else while you are drawing breath.', 'They are listening for a messenger, and not to you.'],
    highEmpire: ['The pantomime comes on, and you are left standing with your mouth open.', 'Somebody behind you shouts a joke about Caesar, and everybody is suddenly looking at the stage.', 'The upper seats have begun to stamp for the bears.'],
    tetrarchy: LATE_HECKLE, christian: LATE_HECKLE,
  },
  causa: {
    hannibalic: ['a carter named Mevius|whose ox went to the army and came back as leather', 'a widow named Oppia|whose husband\'s brother says that he is dead, and that the farm is therefore his', 'the heirs of one Trebonius|over a field that was burnt by order', 'a potter named Pupius|over jars that he sold to the fleet full', 'Vibius, a mason|who was paid in beans', 'Numisius, a farmer|against a neighbour who has let his boundary stones wander', 'a freedman of the Pupii|who carried his master out of a battle, and wants it written down', 'Lollius, a boatman|whose boat was borrowed by the state, and is still being borrowed', 'a schoolmaster named Seius|whose pupils have been called up', 'a landlord named Titinius|against a family who pay him in turnips', 'Naevia, a midwife|over a mule that the army says was always the army\'s', 'two brothers named Herennius|over which of them stays to plough'],
    highEmpire: ['the heirs of one Trebonius|over a will that leaves a third to a dog', 'Tuccius, a baker|whose ticket for the public corn was sold twice', 'a freedman of Caesar\'s house|over a fish-pond', 'a teacher of rhetoric named Seius|whose pupils\' fathers have all gone to their estates', 'Naevia, a midwife|over a slave with a perfect certificate and one lung', 'a landlord named Titinius|against the man on the fourth floor, who has let half of it to somebody else', 'two brothers named Herennius|over which of them was adopted', 'Vibius, a builder|over a crack that was there before, or was not', 'a mime-actress named Arbuscula|whose costume was seized for another woman\'s debts', 'Numisius, who hires out mules|over a mule that came back a different colour', 'a veteran named Mevius|whose plot of land turns out to be a marsh', 'a widow named Oppia|against an undertaker who has charged for four bearers and sent three', 'Lollius, a perfumer|over a shelf that fell on a senator', 'the club of the rag-dealers|over a burial that the club would not pay for, since he had not paid the club', 'a bath-keeper named Pupius|over nine cloaks in one winter', 'a grammarian named Orbilius|against a father who says that the boy has learned nothing', 'a tenant named Ampliatus|on whom a flower-pot fell from a window that nobody will own to', 'an innkeeper named Coranus|over an amphora of old wine that was neither', 'a goldsmith named Septicius|over a ring that has come back lighter'],
    tetrarchy: ['a tenant named Mevius|who has been written down on two estates', 'a baker\'s son named Tuccius|who says that he has always been a mule-driver', 'a widow named Oppia|who has been taxed for a husband', 'a councillor\'s son named Titinius|whom his town wants back', 'the heirs of one Trebonius|who would rather not have inherited', 'Lollius, a boatman|over corn that got wet on the way to the state\'s barn', 'Numisius, a farmer|who has been assessed for a lake', 'Vibius, a mason|who has been paid in a coin that was good on Tuesday', 'an innkeeper named Coranus|over forty soldiers who slept there, and a paper that says who pays', 'a schoolmaster named Seius|who has been written down as a pig-dealer', 'Naevia, a midwife|over a slave who was free in the last census', 'two brothers named Herennius|each of whom says that the other is the elder'],
    christian: ['a tenant named Mevius|whose landlord wants him back from his mother\'s', 'a glass-blower named Agrius|who was promised gold and has been paid in bacon', 'the bath-keeper of the Thirteenth Region|whose furnace has been counted twice for the tax', 'a ship\'s captain named Euplus|over corn that got wet, and corn that was sold', 'a nurse named Prima|to whom a dead man left a room, and his sons left the stairs', 'a stable-boy of the Greens|over a horse that was well on Friday', 'a letter-carrier named Dama|who was robbed on the public road and is asked for the letters', 'a widow named Oppia|over a house that her husband left half to her and half to the church', 'a baker\'s son named Tuccius|who has got himself made a doorkeeper of the clergy', 'a councillor\'s son named Titinius|whom his town wants back', 'Lollius, a boatman|over corn that got wet on the way to the state\'s barn', 'two brothers named Herennius|of whom one has been baptised and one has the statues', 'Vibius, a mason|over columns that belong to a temple, or to nobody', 'a schoolmaster named Seius|whose pupils are not to read about Venus', 'Naevia, a midwife|over a legacy that three churches have each been promised', 'Numisius, a farmer|against a holy man who has settled on his pear tree', 'an innkeeper named Coranus|over a bishop\'s party who left without paying'],
  },
  cliens: {
    hannibalic: ['You find seed corn for a man whose own was fed to the enemy\'s horses. He brings his cousins.', 'You speak to the officer of the levy for a widow who has one son left.', 'You take in the tools of a smith who has gone to the army, and send his wife the rent for them.', 'You stand in the line on the day the names are read, with four families that have nobody to read them.', 'You get a farmer\'s oxen back from the baggage train. He walks them past your door, to show you.'],
    tetrarchy: ['You fill in a man\'s tax form for him, and leave the goat out. He brings you the goat\'s first cheese.', 'You have a word with a clerk, and a potter\'s boy stays off a list.', 'You put your name over a farmer\'s door, and the collectors go to the next one.', 'You find a man his tax in kind, since nobody will take his money. He brings his brothers.', 'You sit with four men in an outer office for a day. They come to you now, and you sit there for them.'],
    christian: ['You fill in a man\'s tax form for him, and leave the goat out. He brings you the goat\'s first cheese.', 'You lend an eel-seller a gold piece for the collector. She brings her sisters.', 'You write to a bishop for a man who is afraid of bishops. He answers, very kindly.', 'You put your name over a farmer\'s door, and the collectors go to the next one.'],
  },
  menu: {
    hannibalic: ['Porridge of spelt, a dish of greens, and a kid that nobody asks the price of.', 'Beans and bacon, sour wine, and an old man who sings about the first war with Carthage.', 'Cheese, olives and a boiled fowl; the women send the lamp away early, to save it.'],
    tetrarchy: ['A ham that cost as much as the slave who carved it, on plates that were in the ground this morning.', 'Good fish. You all look at it, and nobody asks what you paid, or whom.', 'Pork and lentils on old silver, and a song that was new under the Severi.'],
    christian: ['Two dinners, one with meat and one without, and everyone polite about the other.', 'Fish, which offends nobody, and a reading from Virgil, which can be taken either way.', 'A peacock for those who may, and good bread for those who may not today.'],
  },
  opus_advocate: {
    hannibalic: ['You stand before the praetor for eleven men and an ox. You get most of them off.', 'You win a case because you know the old form of words, and the other man\'s son has only been told it.', 'The courts are shut for a levy, and you settle four quarrels on your own doorstep.'],
    tetrarchy: ['You write petitions all the month, with the emperors\' titles in the right order. It takes half the page.', 'You wait nine days for a hearing, and have it over in the time it takes to boil an egg. You win.', 'You find a ruling of an emperor whom one no longer names, and quote it without the name.'],
    christian: ['You write petitions all the month, and lose two clients to the bishop.', 'You wait nine days for a hearing, and have it over in the time it takes to boil an egg. You win.', 'You draw up a will that leaves something to everybody\'s god.'],
  },
  opus_negotiator: {
    hannibalic: ['A convoy gets in from Sardinia, and you had a share in the cheese.', 'Nobody has money, and everybody has something to swap. You go home with a loom.', 'You sell rope to the fleet, on credit, and hope for the fleet.'],
    tetrarchy: ['You take payment in bacon, wool and one donkey, and are not cheated much.', 'You bring in oil by night, and sell it by the light of one lamp to people who bring their own jars.', 'A captain wants old silver, or nothing. You find him old silver.'],
    christian: ['You buy for copper by the bag, and sell for gold by the piece.', 'A cargo of wine comes in for three churches and one theatre. You do well out of all four.', 'You put by for the gold tax, and then you put by some more.'],
  },
  opus_argentarius: {
    hannibalic: ['You weigh bronze all the month. It has got lighter again.', 'You run an auction of a dead man\'s farm things, and buy the plough yourself for his widow.', 'Men bring you their silver to keep, and then they ask you if you think that it is safe.'],
    tetrarchy: ['You take in new coin at a discount in the morning, and at a larger one in the evening.', 'You buy old silver by weight. People bring it in under their cloaks.', 'A soldier wants his gift from the emperor changed. You are most courteous about the rate.'],
    christian: ['Everyone wants gold on the same day, and you are the only one in the street with a jar of it.', 'You weigh the small gold pieces one by one. They are good. You weigh them again, for pleasure.'],
  },
  opus_redemptor: {
    hannibalic: ['You mend a length of the city wall, on credit, at a run.', 'You contract for tunics that somebody else has contracted for. It gets sorted out.', 'You put a new roof on a temple that was struck by lightning, and are paid in thanks.'],
    tetrarchy: ['Your gangs fill in a crack in the new wall, and the guild lends you forty bakers who have never held a trowel.', 'The brickworks belong to the emperor. You buy back his broken ones.', 'You are told what the state will pay, and then what it wants built. It comes out just even.'],
    christian: ['You take the columns out of an old temple for a new church, and only break one.', 'You put a roof on a hall for a bishop, who comes every day to look at it.'],
  },
  opus_teacher: {
    hannibalic: ['You teach nine boys the Twelve Tables by heart, as you were taught them. They sing it.', 'A father asks what you charge. It is not usual to charge, and you are both embarrassed.'],
    tetrarchy: ['You teach them to praise an emperor under thirty heads, and leave the name open.', 'Two fathers pay you in flour. It is the best offer that you have had.', 'Your quickest boy leaves for an office. He can write forty words of shorthand while you say ten.'],
    christian: ['You teach Virgil to the sons of two deacons. They cry over Dido, like all the others.', 'Two fathers pay you in copper, by the bag. You have to have it carried home.'],
  },
  opus_scriba: {
    hannibalic: ['You write names all the month. You leave a space after each, for what will happen to him.', 'The treasury is empty, and you keep the book of what is not in it.'],
    tetrarchy: ['You copy one tax demand four hundred times, and change the name.', 'A petition comes back from court after two years. The man is dead, and he has won.', 'You learn the new order of the emperors\' titles. It is the third this year.'],
    christian: ['You copy one tax demand four hundred times, and change the name.', 'A letter comes from the Bosporus. Nobody can read the hand, and nobody will say so.'],
  },
};
