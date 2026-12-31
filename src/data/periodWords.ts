// The standing actions and decisions in the words of each age (R538c). The mechanics are the same in every century; what a
// man is said to be doing is not. An age left out keeps the older words, which were written for the late Republic. What the
// words of an action's `gain` line change to is in `gain`. engine/cotidie.ts puts them on.
import type { Period } from './periods';

export interface Word { name?: string; desc?: string; gain?: [string, string][] }
export type Words = Partial<Record<Period, Word>>;

export const ACTION_WORDS: Record<string, Words> = {
  study_rhetoric: {
    hannibalic: { name: 'Learn to Speak', desc: 'No man teaches speaking for a fee here. Stand among the old senators, listen, and say it over again to the wall at home until it is short enough. The money goes on the dinners you give them.' },
    tetrarchy: { desc: 'There is a fee that is thought fair for a rhetor, and more than one asks twice that. He teaches you to praise an emperor under thirty heads, and to plead before a judge who has no time.' },
    christian: { desc: 'The rhetor\'s chair is as full as ever. He teaches the praise of emperors, and half his pupils mean to be bishops.' },
  },
  tirocinium: {
    hannibalic: { desc: 'Attach yourself to an older man of the Senate: stand at his door, count what he is told to count, and see how he does it. He will not explain. The fathers of Rome were all taught so.' },
    highEmpire: { desc: 'Attach yourself to an eminent senator: go with him to the courts, the Senate steps and other men\'s recitations, and learn whom he greets, and what he does not say in front of whom.' },
    tetrarchy: { desc: 'Attach yourself to a man of rank. There are no votes for him to win. He can show you which office a petition goes to, what the clerk there expects, and how a man kneels.' },
    christian: { desc: 'Attach yourself to a man of rank. He has friends at court, a cousin who is a bishop, and forty years of knowing which of the two to write to.' },
  },
  patronage: {
    hannibalic: { desc: 'Look after small men: seed corn for one whose farm lies in the enemy\'s road, a word to the officer of the levy, a widow\'s wool. They are your people afterwards, and so are their sons.' },
    highEmpire: { desc: 'Help small men with loans, lawsuits and introductions. They will greet you each morning in a toga, for the dole, and clap where you clap. A man\'s standing is counted by the heads at his door.' },
    tetrarchy: { desc: 'Stand between small men and the offices: a form filled in, a tax put off a month, a son kept off a guild\'s list. It is protection now that they ask for, and they will do a good deal for it.' },
    christian: { desc: 'Stand between small men and the tax-collector. They come to you for that, and to the bishop for bread, and are grateful in both places.' },
  },
  // R613: Gallienus kept the senators out of the camps, and a young man who wants to be an officer goes through the emperor's own guards
  contubernium: {
    tetrarchy: { name: 'Follow an Officer', desc: 'No senator commands an army now. The men who do have come up from the ranks, and they do not talk much. Go out to one\'s camp, hold his horse, and be useful: a post comes sooner to a man whom the army knows.' },
    christian: { name: 'Follow an Officer', desc: 'The army is a trade of its own now, with its own families, and half of them come from across the Rhine. Go out to an officer\'s camp, hold his horse, learn to swear in his language, and be useful: a post comes sooner to a man whom the army knows.' },
  },
  speech_rostra: {
    hannibalic: { name: 'Speak When the Tribune Calls the People', desc: 'Only a magistrate may call the people together, and he says who shall speak. Get a tribune to call on you, and be short: they have come about the levy, or the price of corn. Wins popularity, if it goes well.' },
    highEmpire: { name: 'Speak for the Crowd', desc: 'The people have no assemblies to be spoken to. They have the theatre and the Circus, where they shout for what they want. Stand up and put it into words for the box to hear. Wins popularity, if it goes well.' },
    tetrarchy: { name: 'Lead the People\'s Shout', desc: 'What the people say to the prefect they say in chorus, and the clerks count how many times. Someone must give out the line. The Rostra are for statues. Wins popularity, if it goes well.' },
    christian: { name: 'Lead the People\'s Shout', desc: 'The people\'s shouts are taken down and sent to the emperor, by his own order. Someone must give out the line in the Circus, for oil, or for pork, or against a prefect. Wins popularity, if it goes well.' },
  },
  plead_case: {
    hannibalic: { desc: 'Speak for a man before the praetor, in the open air: a boundary, an ox, a debt. There is one judge. The first three cases of a year make the most noise; after that the praetor has heard you before.' },
    highEmpire: { desc: 'Act for a man before the Hundred Men, in will cases, or before the prefect. You will have a water-clock, and a gallery that has been paid to clap. The first three cases of a year make the most noise; after that they have heard you before.' },
    tetrarchy: { desc: 'Act for a man before an official who judges alone, with clerks taking it all down. It is about tax, or status, or land that somebody has walked off. The first three cases of a year make the most noise; after that the hall has heard you before.' },
    christian: { desc: 'Act for a man before the prefect\'s judge, or lose him to the bishop, who hears cases too and charges nothing. The first three cases of a year make the most noise; after that the hall has heard you before.' },
  },
  prosecute: {
    tetrarchy: { desc: 'Lay an accusation before the prefect, over your own name, against a man of rank. If it falls to the ground you may be made to bear what he would have borne. It makes a name, and it makes enemies.' },
    christian: { desc: 'Lay an accusation before the prefect, over your own name, against a man of rank. If it falls to the ground you may be made to bear what he would have borne. It makes a name, and it makes enemies.' },
  },
  canvass: {
    hannibalic: { name: 'Ask Men for Their Votes', desc: 'Go down among the voters in a whitened toga, and let them see your hands and your scars. They want to know who your father was, and what you did at the war.' },
    highEmpire: { name: 'Canvass the Senators', desc: 'The Senate chooses now, and Caesar\'s nod is worth more than all of it. Go round the houses, and see that your name is spoken where he may hear it.' },
    tetrarchy: { name: 'Ask for a Word in Your Favour', desc: 'The old magistracies are given by the Senate, and the great ones by an emperor who is somewhere else. Go round the men who write to him, and to those who write to them.' },
    christian: { name: 'Ask for a Word in Your Favour', desc: 'The old magistracies are given by the Senate, and the great ones by an emperor on the Bosporus. Go round the men who write to him. Some of them are bishops.' },
  },
  largitio: {
    hannibalic: { name: 'Feast the Voters', desc: 'Oil and wine to whole streets, and nobody says what for. It works. The Senate does not like it, and there are laws against going round for votes, so it is a risk.' },
    highEmpire: { name: 'Sweeten the Senators', desc: 'A gift to one, a debt forgiven to another, a cook lent. There are only some hundreds of votes now, and each has a price and a memory. Effective, illegal and risky.' },
    tetrarchy: { name: 'Pay for a Recommendation', desc: 'The office you want lies on a table, and between you and it are three men who will each move it along a little. There is a word for it, and there is a law against it. Effective and risky.' },
    christian: { name: 'Pay for a Recommendation', desc: 'The office you want lies on a table, and between you and it are three men who will each move it along a little. The emperor writes angry laws about the hands of his clerks. Effective and risky.' },
  },
  endorsement: {
    highEmpire: { desc: 'Ask a great house to speak for you in the Senate, and to write to the Palatine.' },
    tetrarchy: { desc: 'Ask a great house to put its seal to a letter for you. It goes to court, which is a long way off.' },
    christian: { desc: 'Ask a great house to put its seal to a letter for you. It goes to court, which is a long way off.' },
  },
  private_games: {
    hannibalic: { desc: 'Pairs of swordsmen in the Forum at a father\'s funeral, on a floor of brought sand, and meat for the people afterwards. It is a rite for the dead. The living remember who paid for it.' },
    tetrarchy: { desc: 'Swordsmen and beasts for the people, in days when lions are hard to come by. The emperors are far away: a private man who pays for a show is cheered by name.' },
    christian: { desc: 'Swordsmen and beasts for the people. The bishops preach against it, and the seats are full. A man who pays for a show is still cheered by name.' },
  },
  banquet: {
    hannibalic: { desc: 'A plain dinner for men who matter, in the old order: the men on couches, the women on chairs, and more talk than dishes. The law has views on what you may spend.' },
    tetrarchy: { desc: 'Seven guests on the one curved couch, the good plate dug up for the evening, and talk of who has been sent for to court. A house that can still give a dinner is noticed.' },
    christian: { desc: 'Seven guests on the one curved couch. You must know which of them fast, and on what days, and which of them pour wine to the gods. A house where both will dine is noticed.' },
  },
  receive_callers: {
    hannibalic: { desc: 'Sit in the atrium at dawn, in the master\'s chair, and hear what your people have come about: a son at the war, a debt, a boundary, a day in the praetor\'s court. Grant it and he is yours by name; refuse, and he remembers that too.' },
    tetrarchy: { desc: 'Hear what your people have come about before you go yourself to wait in some official\'s outer room. It is mostly the tax. Grant it and he is yours by name; refuse, and he remembers that too.' },
    christian: { desc: 'Hear what your people have come about: the tax, a son\'s place, a word to the bishop. Grant it and he is yours by name; refuse, and he remembers that too.' },
  },
  market_day: {
    hannibalic: { desc: 'Every eighth day the farmers come in, those of them who are not under arms. Walk the stalls, ask the price of spelt, settle a quarrel, and hear what the roads are like.' },
    highEmpire: { desc: 'The whole world is on the stalls: pepper, silk, Baetican oil. Walk about among them, hear your country clients, the talk of the porticoes, a dealer\'s wares, news from your farms.' },
    tetrarchy: { desc: 'See what there is to buy today, and in what money. Coin is weighed or refused, and people would sooner swap. Hear your country clients, the talk, a dealer\'s wares, news from your farms.' },
    christian: { desc: 'Copper by the bag, and gold for those who have it. Walk the stalls, hear your country clients, the talk, a dealer\'s wares, news from your farms.' },
  },
  go_baths: {
    hannibalic: { name: 'Go and Wash', desc: 'One dark room, a slit for a window, and hot water if the aedile has been round. Most men wash the whole of themselves on market days. In the dark they say what they think.' },
    lateRepublic: { desc: 'A farthing at the door, exercise, the hot room, the cold plunge, and the talk of half the city in the steam. Half of it is about who will stand for what.' },
    tetrarchy: { desc: 'The halls are bigger than ever, and the wood runs short. Exercise, the warm room, and talk of who is emperor now, in a low voice.' },
    christian: { desc: 'Exercise, the hot room, the cold plunge, and the talk of half the city in the steam. The preachers say one should be quick about it.' },
  },
  go_races: {
    hannibalic: { desc: 'A day of games that some magistrate has vowed to a god: horses in the valley under the Palatine, planks and grass to sit on. Back a car, and bet if you like. Once a month.' },
    tetrarchy: { desc: 'A day of races in the Circus Maximus, before the emperor\'s empty chair. Back a colour, and bet if you like. Once a month.' },
    christian: { desc: 'A day of races in the Circus Maximus. The preachers are against it, and one may meet a good many of their flock there. Back a colour, and bet if you like. Once a month.' },
  },
  cultivate_informants: {
    tetrarchy: { desc: 'Clerks, doorkeepers and the men who drive the post hear everything. Pay them to tell you.' },
    christian: { desc: 'Clerks, doorkeepers and the men who drive the post hear everything. Pay them to tell you.' },
  },
  lend_senators: {
    highEmpire: { desc: 'Half the Senate lives beyond its means. Lend at easy interest, and a debtor learns to speak well of you where it counts.' },
    tetrarchy: { desc: 'A senator must give games and send gold to the emperor, whether he has it or not. Lend at easy interest, and a debtor learns to speak well of you where it counts.' },
    christian: { desc: 'A senator must give games and send gold to the emperor, whether he has it or not. Lend at easy interest, and a debtor learns to speak well of you where it counts.' },
  },
  aedile_games: {
    highEmpire: { desc: 'The magistrate\'s great test: the people will judge your games, and Caesar will hear how they shouted. The state gives a pittance; the rest comes from your purse.' },
    tetrarchy: { desc: 'It is what the old magistracies are for now: to pay for games. The beasts come late and die on the road. The people will judge, and the rest comes from your purse.' },
    christian: { desc: 'It is what the old magistracies are for now: to pay for games. The beasts come late and die on the road. The people will judge, and the rest comes from your purse.' },
  },
  hold_court: {
    hannibalic: { desc: 'Sit on the praetor\'s chair in the open air, among people shouting, and send each quarrel to its judge with a form of words. Earn a reputation for justice, or for favours.' },
    tetrarchy: { desc: 'Judge the small cases that are still left to a praetor: guardians, and the freeing of slaves. Earn a reputation for justice, or for favours.' },
    christian: { desc: 'Judge the small cases that are still left to a praetor: guardians, and the freeing of slaves. Earn a reputation for justice, or for favours.' },
  },
  call_favour: {
    tetrarchy: { desc: 'The small men you have helped owe you. A client speaks for you to his guild, a poet writes your praises, a centurion stands for you, an informer finds dirt. The more he owes, the likelier he pays. A man who refuses owes you nothing after.' },
    christian: { desc: 'The small men you have helped owe you. A client speaks for you to his guild, a poet writes your praises, a centurion stands for you, an informer finds dirt. The more he owes, the likelier he pays. A man who refuses owes you nothing after.' },
  },
};

export const DECISION_WORDS: Record<string, Words> = {
  // Asinius Pollio was the first Roman to read his work to a hall that he had asked in, after 39 BC; before him it was read to friends
  recitatio: {
    hannibalic: { name: 'Read to Your Friends', desc: 'Ask the men who care for Greek and for verses to dinner, and read them what you have written. Applause is not guaranteed.' },
    lateRepublic: { name: 'Read to Your Friends', desc: 'Ask the men who care for such things to dinner, and read them your verses or your history. Applause is not guaranteed.' },
  },
  // nobody has crossed it yet, and it is not yet the edge of anything: Sulla (88 BC) marched from Nola
  cross_rubicon: {
    hannibalic: { name: 'March on Rome', desc: 'Lead your legions against the city itself. No Roman has ever done it. Civil war: win it and you are master of the state; lose it and you die a public enemy.' },
  },
  sportula: {
    hannibalic: { name: 'Set What the House Gives', desc: 'Your people eat at your table when they have business with you, and in a bad month they do not go home without oil. How open is your house?' },
    tetrarchy: { desc: 'Coin will not do: they ask for bread, oil and an old cloak. How generous is your house in the mornings?' },
    christian: { desc: 'The church feeds its poor by a list. Your house feeds its own, out of habit and pride. How generous is it in the mornings?' },
  },
  sordes: {
    highEmpire: { name: 'Wear Mourning Before the Judges' },
    tetrarchy: { name: 'Wear Mourning Before the Judge', desc: 'Let your hair and beard grow, put on a dirty cloak, and be seen in the prefect\'s outer hall with your weeping children: the old way for an accused man to win pity.' },
    christian: { name: 'Wear Mourning Before the Judge', desc: 'Let your hair and beard grow, put on a dirty cloak, and be seen in the prefect\'s outer hall with your weeping children: the old way for an accused man to win pity.' },
  },
  funeral_games: {
    highEmpire: { desc: 'Honour a kinsman who died this year or last with gladiators, as the great houses used to do. Whoever is seen to do things handsomely is talked of on the Palatine too.' },
    tetrarchy: { desc: 'Honour a kinsman who died this year or last with gladiators, as the great houses used to do. Few of them can now. The people will say your name.' },
  },
  commentarii: {
    hannibalic: { desc: 'Set down what you did, plainly, before your enemies tell it. The great houses keep such books in the atrium, by the masks, and read them out at funerals.' },
    highEmpire: { desc: 'Tell the story of your campaigns and your offices in your own words, and give Caesar the credit where he might look for it. Good memoirs are read for generations.' },
    tetrarchy: { desc: 'Tell the story of your offices in your own words, before it is told in some clerk\'s. Good memoirs are read for generations, by those who can still read long books.' },
    christian: { desc: 'Tell the story of your offices in your own words, before it is told in some clerk\'s. Good memoirs are read for generations, by those who can still read long books.' },
  },
  tirocinium_fori: {
    highEmpire: { desc: 'A year at his father\'s side: the courts, the Senate door, the recitations, the houses where one is seen. He meets your friends, and learns who matters.' },
    tetrarchy: { name: 'Take Your Son to the Offices', desc: 'A year at his father\'s side, in the outer rooms where things are decided. He meets your friends, sees how a petition travels, and learns who matters.' },
    christian: { name: 'Take Your Son to the Offices', desc: 'A year at his father\'s side, in the outer rooms where things are decided. He meets your friends, sees how a petition travels, and learns who matters.' },
  },
  commendatio: {
    tetrarchy: { desc: 'A word from you to a vicar or a prefect for a client\'s son: a stool in an office, a tax put right, a guild\'s claim dropped. Each letter costs a little of your credit.' },
    christian: { desc: 'A word from you to a vicar, a prefect or a bishop for a client\'s son: a stool in an office, a tax put right. Each letter costs a little of your credit.' },
  },
};

/** The ladder: what an office, a rank or a calling is said to be. An age left out keeps the words of data/offices.ts and
 *  data/trades.ts (which data/datedThings.ts corrects where a single thing in them has a date). */
export interface Rung { desc?: string; duties?: string; requirement?: string }
type Rungs = Record<string, Partial<Record<Period, Rung>>>;
const both = (r: Rung): Partial<Record<Period, Rung>> => ({ tetrarchy: r, christian: r });

export const OFFICE_WORDS: Rungs = {
  military_tribune: { hannibalic: { duties: 'Serve with the legions, and choose the men at the levy. Whoever comes home from it will know your face.' }, highEmpire: { duties: 'Serve a year or two with a legion on the frontier. Learn how the army eats, and be mentioned in the legate\'s letters.' }, ...both({ duties: 'Serve with the armies. The generals now have mostly risen from the ranks, and will want to see if you can ride.' }) },
  quaestor: { ...both({ desc: 'The first of the old honours. It enrols you in the Senate for life, and you pay for a show to have it.', duties: 'Give games, or gold for the paving in place of them. Read out the emperor\'s letters in the Senate if you are his own choice.' }) },
  tribune_plebs: { highEmpire: { duties: 'Hear complaints, sit on your bench, and keep the veto clean and unused.' }, ...both({ duties: 'There are none to speak of. You have a seat, and a title that was once worth a man\'s life.' }) },
  aedile: { hannibalic: { duties: 'Stage the games of the vow, watch the weights in the market, and see that the baths are hot and the corn goes round at the state\'s price.' }, highEmpire: { duties: 'Look after streets, cookshops and weights, and give a share of the games. The corn is Caesar\'s prefect\'s business.' }, ...both({ duties: 'Carry the title. The prefect of the city has the work.' }) },
  praetor: { hannibalic: { desc: 'Judge in the city, or general in the field: in this war a praetor may be handed either, or both. After the year he may be kept on in his province.', duties: 'Name the judges, raise the men, read out the lists, and lead an army where you are sent.' }, highEmpire: { duties: 'Preside over a court, and pay for great games in the emperor\'s sight. Afterwards ask him for a legion or a province.' }, ...both({ duties: 'Pay for the games, name guardians, and free other men\'s slaves in due form.' }) },
  consul: { hannibalic: { duties: 'Raise the legions, and lead them against the enemy yourself. Preside over the Senate on the days between.' }, highEmpire: { duties: 'Preside over the Senate for your few months, thank the emperor in a speech, and give way to the next pair.' }, ...both({ desc: 'The year still bears the consul\'s name. It is the emperor\'s to give, and he often gives it to himself. There is no higher honour, and there is hardly any work in it.', duties: 'Give your name to the year, send ivory tablets to your friends, and pay for games that will be remembered.' }) },
  pontifex_maximus: { highEmpire: { desc: 'High priest of the state religion, held for life. Since Augustus it is the emperor himself.' }, ...both({ desc: 'High priest of the state religion, held for life. Since Augustus it is the emperor himself.' }) },
};
export const RANK_WORDS: Rungs = {
  plebs: { highEmpire: { desc: 'A Roman citizen who has held no office and sits in no order. He has his ticket for the corn, his seat at the games, and as much of the emperor as can be seen from there.' }, ...both({ desc: 'A free man of no rank. Every free man in the empire is a Roman now, so it buys less than it did: what counts is whose list you are on.' }) },
  eques: { hannibalic: { desc: 'A man rich enough to be put on a horse at the state\'s cost, or to come on his own.' }, highEmpire: { desc: 'A knight, who may wear the gold ring. The emperor takes his officers, his treasurers and his prefects from this order.' }, ...both({ desc: 'A knight. The order governs provinces, commands armies and keeps the emperor\'s books, and is called "most perfect" for it.' }) },
  senator: { highEmpire: { desc: 'A member of the Senate of Rome. It hears the emperor\'s letters, tries its own members, and provides him with governors.' }, ...both({ desc: 'One of "the most distinguished". The Senate sits at Rome, and the emperor does not. It has rank, land and memories, and duties that cost money.' }) },
  praetorius: { ...both({ desc: 'A former praetor, who has paid for his games and is still solvent.' }) },
  consularis: { ...both({ desc: 'A former consul. A year of the world has your name on it.' }) },
  princeps_senatus: { ...both({ desc: 'First to speak in every debate, on the days when there is something to debate.' }) },
};
export const CALLING_WORDS: Rungs = {
  advocate: { hannibalic: { desc: 'Speak for men before the praetor. There is no fee, and nobody has ever been seen to take one. They are your people afterwards.' }, highEmpire: { desc: 'Plead before the Hundred Men and the prefect. A fee is forbidden, or it is limited, according to the reign. Nobody has been seen to refuse one.' }, tetrarchy: { desc: 'Plead before an official who judges alone. There is a price that is thought fair for opening a case, and four times that for pleading it.' }, christian: { desc: 'Plead before the prefect\'s judge, or try to keep your man from going to the bishop, who hears cases for nothing.' } },
  jurist: { hannibalic: { desc: 'Sit in your atrium and tell men which words to use, for the wrong ones lose the case. Once only the priests knew them.' }, ...both({ desc: 'Tell men what the emperors have ruled, and which ruling is the last. The great jurists are dead. One quotes them.' }) },
  scriba: { highEmpire: { desc: 'A desk in the offices of the city or of Caesar. Everything is written down, and you are one of those who know where it was put.' }, ...both({ desc: 'A stool in one of the offices. It has a uniform, a belt, a scale of gifts for each paper moved, and a list of men who are waiting for your place.' }) },
  teacher: { hannibalic: { desc: 'Teach boys their letters and the Twelve Tables, in a shop with a curtain. The great houses keep a Greek slave for it.' }, tetrarchy: { desc: 'Teach letters, Virgil and the praise of emperors. So much a month for each boy is thought fair, and nobody says how he is to be made to sit still.' }, christian: { desc: 'Teach Virgil to the sons of men who sacrifice and men who fast. The fathers disagree about the gods in it, and about nothing else.' } },
  negotiator: { hannibalic: { desc: 'Buy and carry: oil, corn, leather, rope, much of it for the army, and much of that on credit until the war is won.' }, highEmpire: { desc: 'Buy, ship and sell, on a sea without pirates: Spanish oil, Egyptian linen, pepper by way of Alexandria. Senators do it through their freedmen.' }, tetrarchy: { desc: 'Buy, carry and sell, in what people will take, while the price of a goose doubles and doubles again. The guilds answer to the state for what it needs.' }, christian: { desc: 'Buy, carry and sell, and put gold by for the tax on trade, which comes round every five years.' } },
  argentarius: { hannibalic: { desc: 'Keep a table by the Forum: weigh bronze and silver, hold what men are afraid to keep at home, run the auctions. Some borrowers never pay.' }, tetrarchy: { desc: 'Keep a table: weigh the new coin, buy the old, and know each morning what the one is worth in the other. Some borrowers never pay, and some pay gladly in copper.' }, christian: { desc: 'Keep a table: copper by the bag against gold by the piece, a little dearer each month. Some borrowers never pay.' } },
  redemptor: { hannibalic: { desc: 'Bid for the state\'s contracts: walls, tunics, corn for the fleet. The treasury is often empty, and one is paid when there is peace.' }, highEmpire: { desc: 'Build for Caesar and for people who would like to be noticed by him: baths, porticoes, roads. Win the lowest bid, then build for less.' }, ...both({ desc: 'Mend walls, baths and granaries at the state\'s price, with whichever guild has been told to help you.' }) },
  publicanus: { highEmpire: { desc: 'Take a share in a company that farms the customs and the mines. The land-tax has gone to Caesar\'s own men, and there is still very good business in what is left.' }, ...both({ desc: 'Bid for what the state still farms out: a customs post, a market due, a mine. You answer for the sum with all that you have.' }) },
};

/** What people say about prices, over the table of them. The numbers are the game's own and do not change with it. */
export const PRICE_TALK: [from: number, to: number, words: string][] = [
  [-9999, -217, 'Corn from Sicily, oil from the hills, and nobody talks of much but Hannibal and the harvest.'],
  [-216, -202, 'It is the war. The farms are burnt or empty, the fleet has the oil, and salt has a price of its own. People ask what there is before they ask what it costs.'],
  [-201, -134, 'There is corn from Sardinia and Africa, and money home from the East. The old men say that it all used to cost less, and that one used to need less of it.'],
  [-133, -59, 'Corn is a matter for the tribunes now, and bread is what they promise. Oil and wine go by the news from the sea: pirates, or a fleet.'],
  [-58, -31, 'Corn is free to a citizen with his name on the list. Everything else goes by who is at war with whom.'],
  [-30, 235, 'The corn fleet comes in from Alexandria, and Caesar sees that it does. When it is late the theatre says so.'],
  [236, 270, 'People quote one price in old silver and another in new. The second goes up while they are talking.'],
  [271, 300, 'There is bread from the state, and pork. For the rest, people ask in what you mean to pay.'],
  [301, 305, 'The edict of the four names a price for everything, and death for asking more. So a thing has the lawful price, at which there is none of it, and another one, which is told to you in the ear.'],
  [306, 312, 'Nobody talks of the edict any longer, except as a joke. Prices are what they are, by the bag.'],
  [313, 9999, 'Copper by the bag and gold by the piece. A thing costs the same in gold as it did last year, says everybody who has gold.'],
];
export const priceTalk = (year: number): string => PRICE_TALK.find(([a, b]) => year >= a && year <= b)![2];
