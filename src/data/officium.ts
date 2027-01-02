// What a man does on a general's staff (R908). The rules are engine/officium.ts. He has a place there, one of eight, and it may be
// another by the spring: each has its own work, its own months, and something that it leaves him. And every month the general has
// a trouble of his own, which three men could take off him, each in his own way. The custom is the sources', the days are invented:
// the staff of a governor and what its men did, Cicero, To his brother Quintus 1.1.10-14; the young man who is sent with orders and
// to look at the enemy, Polybius 10.3 and Tacitus, Agricola 5; camp, hospital and stores under their own officers, Vegetius 2.10;
// letters that went out in the general's name and were not always his, Cicero, To his Friends 8.
import type { StatKey } from '../engine/types';

export type RoleId = 'equi' | 'horrea' | 'fores' | 'litterae' | 'verba' | 'exploratio' | 'castra' | 'valetudo';
/** One piece of work: what it says on the page, how hard it is, and what came of it. */
export interface Work { id: string; say: string; d: number; yes: string; no: string; k?: StatKey; /** denarii or health, if it goes well or badly */ pay?: number; hurt?: number }
export interface Role {
  id: RoleId; name: string; /** the same place, when an officer has it */ officer: string; k: StatKey; what: string; from?: number; read?: true;
  /** what he is called at each of the three steps */ steps: [string, string, string];
  /** what the third step leaves him for good */ leaves: string;
  works: Work[];
}

/** Work well done that the second and third steps want; what each pays a month; what each adds to his odds. */
export const STEP_AT = [0, 4, 10] as const;
export const STEP_PAY = [0, 15, 40] as const;
export const STEP_ODDS = 0.08, WORK_NAME = 1, KNOT_NAME = 3, KNOT_OWN = 0.15, CHANGE_AFTER = 3;

export const ROLES: readonly Role[] = [
  { id: 'equi', name: 'His rider', officer: 'The cavalry', k: 'martial', what: 'His horses, his orders, and the men who ride with him.', steps: ['you ride behind him', 'you ride beside him', 'the thirty who guard him are yours'], leaves: 'Martial +1, dignitas +3',
    works: [
      { id: 'mane', say: 'Ride with the orders before it is light', d: 4, yes: 'All three wings had it before breakfast, and one of them was surprised.', no: 'You found two of the wings. The third one found you, at noon.' },
      { id: 'pullus', say: 'Break the grey that nobody will sit on', d: 6, hurt: 4, yes: 'He threw you nine times. At the tenth he looked round, to see what you were.', no: 'He threw you nine times, and then he sat down.' },
      { id: 'turma', say: 'Drill the thirty until they turn together', d: 5, yes: 'They turn like a door. He had them do it again, for a visitor.', no: 'They turned together, all but four. Those four have been found.' },
      { id: 'latus', say: 'Keep at his side the whole month', d: 5, yes: 'A spear came over the hedge that had been meant for him. You had the shield there, and nobody made anything of it.', no: 'He went out by the back of the tent, twice.' },
      { id: 'vada', say: 'Find out which fords will carry a horse', d: 4, yes: 'Four of them, and a fifth if one is not proud. He has marked them in red.', no: 'You know now of one that will not.' },
      { id: 'certamen', say: 'Ride against the allies for a bet', d: 6, pay: 40, yes: 'By a neck. The allies paid up, and want to see the horse\'s teeth.', no: 'They had put a boy of eleven on theirs.' },
    ] },
  { id: 'horrea', name: 'The stores', officer: 'The supplies', k: 'stewardship', what: 'Corn, boots, mules, and the men who sell them.', steps: ['you count sacks', 'you have a key', 'nothing is bought without you'], leaves: 'Stewardship +1, and a contractor in Rome: 3 clients',
    works: [
      { id: 'pondus', say: 'Weigh the corn again, without the sacks', d: 4, yes: 'A tenth of it was sack. The price has come down by a tenth.', no: 'It weighs what he says. He is very much hurt, and has told everybody.' },
      { id: 'muli', say: 'Buy forty mules', d: 5, pay: 30, yes: 'Forty, and all of them with four legs. There is something over.', no: 'Thirty-nine mules, and one that had been painted.' },
      { id: 'hiems', say: 'Lay in wood before everybody else thinks of it', d: 4, yes: 'It snowed on the ides. Yours was the one camp in the province that had its boots off.', no: 'It did not snow. There is a great deal of wood.' },
      { id: 'caligae', say: 'Get the third legion its boots', d: 6, yes: 'Four thousand pairs, by the last dry day. They marched past you on purpose, stamping.', no: 'Four thousand, and they are all for the left.' },
      { id: 'furtum', say: 'Sit up in the barn with a lamp under a pot', d: 5, k: 'intrigue', yes: 'It was the baker. He came in at the third hour, by a door that nobody knew was one.', no: 'You fell asleep. The pot is gone too.' },
      { id: 'vectura', say: 'Bring the convoy through yourself', d: 6, hurt: 6, yes: 'Sixty carts, and you had counted sixty out. The cook kissed you.', no: 'Forty-one of the sixty. You know exactly where the others are.' },
    ] },
  { id: 'fores', name: 'The door', officer: 'What is being said', k: 'intrigue', what: 'Who goes in to him, and what they say outside.', steps: ['you hold the flap', 'they ask you first', 'he asks you, when they have gone'], leaves: 'Intrigue +1, influence +5',
    works: [
      { id: 'mora', say: 'Keep two legates waiting together', d: 5, yes: 'They had not spoken since the winter. They came in with one plan between them, and it was a good one.', no: 'They had not spoken since the winter, and now one sees why.' },
      { id: 'vinum', say: 'Drink with the envoy\'s driver', d: 5, yes: 'The envoy says that his king has nine thousand men. The driver buys the barley for them, and it is for four.', no: 'He drinks better than you do. He knows now how many you are.' },
      { id: 'epistulae', say: 'See whose letters go out by night', d: 6, yes: 'There is one a week, to a house on the Palatine, and it is not about the weather. He knows of it now.', no: 'They go to his mother. You have read four of them, and had to seal them up again.' },
      { id: 'rixa', say: 'Find out who began it in the wine tent', d: 4, yes: 'It was about a dog. You gave each of them half of the blame, and one of them the dog.', no: 'Eleven men saw it, and not two saw the same.' },
      { id: 'donum', say: 'Send back a present, politely', d: 5, k: 'oratory', yes: 'He had wanted a road, in return for it. He goes off without one, and very much flattered.', no: 'It was a peacock. It would not go back.' },
      { id: 'speculator', say: 'Find the man who counts your fires', d: 7, hurt: 5, yes: 'He sold onions. He still sells them, and he counts what you tell him to.', no: 'You had the wrong man. It took him some time to forgive you, and a good deal of wine.' },
    ] },
  { id: 'litterae', name: 'His secretary', officer: 'His papers', k: 'learning', read: true, what: 'The letters, the lists, and what goes home to Rome.', steps: ['you sharpen the pens', 'you write what he says', 'you write what he would have said'], leaves: 'Learning +1, influence +4',
    works: [
      { id: 'senatui', say: 'Write the year\'s letter to Rome', d: 6, yes: 'It is two pages, and the defeat is on neither. It is true as well. He had you read it to him twice.', no: 'He put a line through the first page, and then, more slowly, through the second.' },
      { id: 'album', say: 'Put the rolls of the army in order', d: 4, yes: 'There are two hundred dead men drawing pay, and now they are not.', no: 'You have struck out a centurion. He came in person.' },
      { id: 'graeca', say: 'Answer the cities, in Greek', d: 6, yes: 'The cities are delighted. One of them has had it carved.', no: 'You have promised one of them, by way of a participle, a harbour.' },
      { id: 'commentarii', say: 'Keep his diary of the war', d: 5, yes: 'You put down what he did, and left out what he called it. He means to have it copied.', no: 'You wrote down what he called it.' },
      { id: 'arca', say: 'Find the treaty that everybody quotes', d: 5, yes: 'It was under the lamp oil. It says the opposite, and so does he now.', no: 'The mice had it. They have left the seal.' },
      { id: 'consolatio', say: 'Write to the families', d: 5, k: 'oratory', yes: 'Thirty-one, and no two the same. He signed each of them, and did not talk at supper.', no: 'You wrote one of them to a man who turned out to be alive. He has kept it.' },
    ] },
  { id: 'verba', name: 'His voice', officer: 'The towns and the men', k: 'oratory', what: 'The speeches, the complaints, and the towns that want something.', steps: ['you read out the orders', 'they listen', 'he sends you, where he would have gone himself'], leaves: 'Oratory +1, popularity +5',
    works: [
      { id: 'stipendium', say: 'Tell them that the pay is late', d: 6, yes: 'There was a silence, and a turnip. Then somebody laughed, and you lived.', no: 'There were a great many turnips.' },
      { id: 'oppidum', say: 'Ask a town for its barns, and leave it its pride', d: 5, yes: 'They gave you the keys on a cushion. The cushion is to come back.', no: 'They gave you a speech. You have it in your bag, and no barns.' },
      { id: 'querelae', say: 'Hear the complaints, all of them', d: 4, yes: 'A hundred and six. Ninety of them had only wanted to be heard.', no: 'A hundred and six. By the eightieth you had begun to complain.' },
      { id: 'tirones', say: 'Talk to the recruits, the night before', d: 5, yes: 'You told them that everybody is afraid, and what one does with one\'s hands. They slept.', no: 'You told them not to think of it. They had not been thinking of it.' },
      { id: 'foedus', say: 'Talk a chief out of the hills', d: 7, yes: 'He came down with his sons and a cheese. He likes you. He says so at some length.', no: 'He came down, and looked at the tents, and has gone back up to think.' },
      { id: 'funus', say: 'Speak over the dead', d: 5, yes: 'You said their names, and where they came from, and nothing else. It took an hour, and nobody moved.', no: 'You had a fine ending. You did not get to it.' },
    ] },
  { id: 'exploratio', name: 'The scouts', officer: 'The scouts', k: 'martial', from: 15, what: 'What is over the hill. Better paid in name than in anything else.', steps: ['you go out with them', 'you lead six', 'they go where you point'], leaves: 'Martial +1, and something that the men call you: popularity +3, dignitas +2',
    works: [
      { id: 'ignes', say: 'Count their fires', d: 5, hurt: 5, yes: 'Two hundred, and then you walked along and saw that there was nobody at half of them.', no: 'Somebody had counted you.' },
      { id: 'captivus', say: 'Bring one of them back, able to talk', d: 7, hurt: 8, yes: 'He talked the whole way. By the camp you would have paid to have him stop.', no: 'He was bigger than he had looked from the tree.' },
      { id: 'semita', say: 'Find another way over the top', d: 5, yes: 'The goats had known of it all along. So do six hundred men, now, and not one of theirs.', no: 'There is a way. It is a way for goats.' },
      { id: 'aqua', say: 'Find water for tomorrow', d: 4, k: 'learning', yes: 'You watched where the bees went. It is cold, and there is enough for two legions.', no: 'It was salt. The mules did not say so until afterwards.' },
      { id: 'vestigia', say: 'Read the road', d: 5, yes: 'Forty horses, one of them lame, and all of them yesterday. He let them go by, and took the baggage.', no: 'It was your own patrol. You followed them round for a day.' },
      { id: 'pons', say: 'See if the bridge is watched', d: 6, hurt: 6, yes: 'Two men and a dog, and the dog knows you now.', no: 'It was watched.' },
    ] },
  { id: 'castra', name: 'The camp', officer: 'The camp and the siege works', k: 'stewardship', what: 'Ditches, bridges, drains, and everything that must stand up by the evening.', steps: ['you hold the other end of the string', 'you have the string', 'you say where the gate goes'], leaves: 'Stewardship +1, and a builder in Rome who owes you a good turn: 3 clients',
    works: [
      { id: 'vallum', say: 'Have the wall up before dark', d: 4, yes: 'They were throwing the last of it up when the first of them came out of the wood, and stood, and went back in.', no: 'It was up before dark, and down by the morning. It had been sand.' },
      { id: 'pons', say: 'Throw a bridge over the river', d: 7, yes: 'Nine days, and an elephant could go over it. There is no elephant. They all looked at you as if there ought to be.', no: 'Nine days, and it is a very good half of a bridge.' },
      { id: 'cloaca', say: 'Move the latrines', d: 4, k: 'learning', yes: 'Nobody has thanked you. Nobody has been sick either, for a month.', no: 'The wind has changed. The general\'s tent is now the first to know it.' },
      { id: 'machina', say: 'Mend the big catapult', d: 6, hurt: 4, yes: 'It was the left-hand rope. It threw a stone over the town, and then, when you had thought about it, into it.', no: 'It threw the man who was mending it.' },
      { id: 'via', say: 'Cut a road through the marsh', d: 5, yes: 'Logs, and brushwood, and then logs. The carts sing on it.', no: 'The marsh has it, and a cart, and your left boot.' },
      { id: 'horreum', say: 'Build a barn that the wet does not get into', d: 5, yes: 'It stands on legs, like a stork. The quartermaster comes and looks at it, in the rain.', no: 'The wet got into it. It cannot now get out.' },
    ] },
  { id: 'valetudo', name: 'The sick tents', officer: 'The hospital', k: 'learning', what: 'The surgeon, his saws, and those who are waiting for him.', steps: ['you carry the water', 'you carry the lamp', 'the surgeon asks what you think'], leaves: 'Learning +1, health +5',
    works: [
      { id: 'sutura', say: 'Hold the lamp for him all night', d: 5, yes: 'You did not look away. In the morning he let you do one, a small one, and it has held.', no: 'You did very well, up to the knee.' },
      { id: 'febris', say: 'Get the fever out of the third street', d: 6, hurt: 6, yes: 'You had them boil the water, and burn the straw, and hate you. Eleven died. It had been forty the year before.', no: 'You have it yourself now.' },
      { id: 'herbae', say: 'Go out with the herb woman', d: 4, yes: 'You have a bag of it, and the names, and what it must on no account be taken with.', no: 'You have a bag of it. It is parsley.' },
      { id: 'simulans', say: 'Find out which of them are not ill', d: 5, k: 'intrigue', yes: 'You told them what the cure was. Nine of them walked out.', no: 'You sent back a man with a broken rib. He did not say anything. He is like that.' },
      { id: 'vigilia', say: 'Sit with the one who will not see the morning', d: 4, k: 'oratory', yes: 'He talked about a pear tree, and you asked him how tall. He had his hand in yours when it got light.', no: 'You did not know what to say, and said it. He patted your arm.' },
      { id: 'vehicula', say: 'Bring the wounded in under their noses', d: 6, hurt: 7, k: 'martial', yes: 'Three carts, at a walk. You sang, so that they should see that you were not running. They let you by.', no: 'Two carts of the three.' },
    ] },
];
export const ROLE = Object.fromEntries(ROLES.map((r) => [r.id, r])) as Record<RoleId, Role>;

/** What is the matter with the general this month: each of them once in a life, and three ways to be rid of it. */
export interface Knot { id: string; when?: 'war' | 'peace'; text: string; ways: { r: RoleId; say: string; d: number; yes: string; no: string }[] }
export const KNOTS: readonly Knot[] = [
  { id: 'somnus', text: 'The general has not slept for nine nights. He walks up and down, and has the trumpets blown to see if they are awake.', ways: [
    { r: 'valetudo', say: 'Get him to drink something', d: 5, yes: 'You drank half of it yourself, first. He slept for fourteen hours, and the whole army went about on its toes.', no: 'He smelled it, and gave it to the dog. The dog slept for two days.' },
    { r: 'verba', say: 'Sit up with him, and let him talk', d: 5, yes: 'It was about a thing that he did when he was twenty. You will not tell anybody. He sleeps.', no: 'He talked until it was light, and then he felt very much better, and you had to be on your horse.' },
    { r: 'fores', say: 'Keep everybody away from him for two days', d: 6, yes: 'You told four legates that he was out, while he snored. They were very tactful.', no: 'The one whom you kept out had a message, and it was not one that could wait.' }] },
  { id: 'legati', text: 'Two of his legates are not speaking, and one of them has the left wing and the other one the right.', ways: [
    { r: 'fores', say: 'Find out what it is about', d: 5, yes: 'It is about a woman, and she has married somebody else. When they had both been told so they got drunk together.', no: 'It is about you, it seems. You had seated one of them too low.' },
    { r: 'verba', say: 'Carry each of them a better answer than he sent', d: 6, yes: 'By the sixth message they were being charming. They think to this day that the other one began it.', no: 'They compared. It is the first thing that they have done together for a month.' },
    { r: 'litterae', say: 'Send each of them the order that the other one had', d: 5, yes: 'They had to meet, to change them. It took them all night, with a jug.', no: 'They each obeyed it.' }] },
  { id: 'fames', text: 'The corn ships have not come. There is bread for eleven days, and he has told them that there is bread for thirty.', ways: [
    { r: 'horrea', say: 'Go through every barn in forty miles', d: 6, yes: 'You paid for it, every sack, and wrote it down. There are twenty days of it, and no one has buried anything in the woods.', no: 'They had heard that you were coming. You have some very old beans.' },
    { r: 'verba', say: 'Talk a rich town into lending its own', d: 6, yes: 'You told them what an army is like that has not eaten. You did it quite without threats, which is what frightened them.', no: 'They wept, and showed you an empty barn. It had been swept that morning.' },
    { r: 'equi', say: 'Ride to the coast and turn the ships', d: 5, yes: 'They had gone to the next bay, for the wine. They came round faster than they had ever done it.', no: 'You could see them from the cliff. They waved.' }] },
  { id: 'legatus_regis', text: 'A king has sent a man with a beard and eleven camels. He wants an answer by tomorrow, and will not say what the question is.', ways: [
    { r: 'fores', say: 'Lose him a camel, and see what he does', d: 6, yes: 'He did not care about the camel. He cared about what was sewn in the saddle. You have put it back; and the general has read it.', no: 'He cared about the camel.' },
    { r: 'litterae', say: 'Look for what was sent to his father', d: 5, yes: 'The same man came, with the same beard, thirty years ago. The answer was no. He seemed relieved to have it again.', no: 'There is nothing in the box but a receipt for camels.' },
    { r: 'verba', say: 'Answer him at such length that he is satisfied', d: 6, yes: 'He wrote it all down. He asked for a part of it again. He has gone home with nothing, and with presents.', no: 'He answered you at more length. It was still going on when the lamps went out.' }] },
  { id: 'aestus', when: 'war', text: 'They are on the other side of the river. They have been there for a month, and every morning they turn round, all together, and lift up their shirts.', ways: [
    { r: 'exploratio', say: 'Find a place to cross by night', d: 6, yes: 'It was up to your chin, and you are not short. By the morning there were a thousand of you behind them, and they had their backs turned for once.', no: 'It was up to rather more than your chin.' },
    { r: 'castra', say: 'Build a bridge where they can see it, and another where they cannot', d: 7, yes: 'They had all come down to shoot at the first one. It never was finished. It was quite a good bridge, all the same.', no: 'They could see both.' },
    { r: 'equi', say: 'Ride up and down, and raise a great deal of dust', d: 5, yes: 'They ran up their side, and down it again, for three days. On the fourth they let you cross, and sat down.', no: 'They enjoyed it. They brought their children.' }] },
  { id: 'aurum', text: 'The pay chest has come, and it is light. The man who brought it has a paper to say that it is not.', ways: [
    { r: 'horrea', say: 'Count it in front of him, slowly', d: 5, yes: 'At the fourth bag he remembered that there was another mule.', no: 'It was right, to the last coin. It was a very light sort of coin.' },
    { r: 'litterae', say: 'Look at the paper', d: 5, yes: 'The seal is from a year in which that man was not in office. He went quite grey when you said the year out loud.', no: 'It is an excellent paper. You have seldom seen a better.' },
    { r: 'equi', say: 'Ride back along the road that he came by', d: 5, yes: 'There is a farm, with a new roof and a very large dog. The dog was fond of sausage.', no: 'It is a long road, with a great many farms.' }] },
  { id: 'seditio', text: 'There is no noise from the camp of the fifth cohort. There is usually noise.', ways: [
    { r: 'verba', say: 'Go in by yourself, and ask them', d: 7, yes: 'Nobody would be the first to say it. So you said it for them, all of it, and worse than they would have. They were quite shocked. It is mended.', no: 'They showed you out. They were polite about it, and that is the part that you do not like.' },
    { r: 'valetudo', say: 'See what they have been eating', d: 5, yes: 'They were not plotting. They were lying down. It had been the mutton.', no: 'They have been eating well. Somebody has been buying it for them.' },
    { r: 'fores', say: 'Be told by the cook', d: 5, yes: 'It was three men. They are in three other cohorts now, a long way from each other, and there is noise again.', no: 'The cook tells you that there is nothing. He has known you since you came, and he does not look at you.' }] },
  { id: 'hiems', text: 'It has rained for a month. The ditch has come into the camp, and a part of the camp has gone out into the ditch.', ways: [
    { r: 'castra', say: 'Cut a drain, all night, by torches', d: 5, yes: 'At four in the morning there was a noise like an ox getting up, and all of it went off down the hill.', no: 'It went off down the hill, and took the bakery.' },
    { r: 'horrea', say: 'Get the corn up off the ground', d: 4, yes: 'On shields, and on beds, and on a part of the general\'s bath. You lost one sack in fifty.', no: 'It has begun to grow.' },
    { r: 'valetudo', say: 'Have them dry their feet', d: 5, yes: 'They thought that you had gone mad. There were four hundred bad feet in the next camp, and nineteen in yours.', no: 'You had nothing to dry them with. It was good advice, they said.' }] },
  { id: 'accusator', text: 'A man has come out from Rome, with a pleasant manner. He asks everybody what the general spends.', ways: [
    { r: 'litterae', say: 'Give him the accounts, all of them, in the order in which they were written', d: 5, yes: 'There were nine boxes. He was still on the second when his leave ran out. He said that he had never seen anything so open.', no: 'He could read very fast. He asked about a bath.' },
    { r: 'fores', say: 'Find out who pays him', d: 6, yes: 'You mentioned the name to him at supper, over the fish, as that of a friend. He left in the morning.', no: 'He has found out who pays you.' },
    { r: 'horrea', say: 'Show him the barns', d: 5, yes: 'You showed him every sack. He had a cold by the evening, and he had seen nothing but corn.', no: 'He put his arm into one of them. He likes the feel of it, he says.' }] },
  { id: 'obses', when: 'peace', text: 'They have sent him a hostage for the peace. She is nine, and a princess, and she has bitten the interpreter.', ways: [
    { r: 'equi', say: 'Give her a horse', d: 4, yes: 'She has not been seen on foot since. She has told her father, by letter, that there will be no war.', no: 'She rides better than you do. It took six of you, and the whole of a day, to get her back.' },
    { r: 'valetudo', say: 'Look at the tooth', d: 5, yes: 'It had been hurting for a month, and nobody had asked. She holds your sleeve now when strangers come.', no: 'You have been bitten too.' },
    { r: 'verba', say: 'Ask her to teach you the word for everything', d: 5, yes: 'You know the word for everything. She corrects the interpreter, from behind your shoulder, in front of chiefs.', no: 'You know eleven words. You have used one of them to her uncle, and wish that you had not.' }] },
  { id: 'barba', text: 'The general\'s old barber has died. Nobody else has shaved him for twenty years, and nobody dares say what he looks like.', ways: [
    { r: 'valetudo', say: 'Offer to do it. You have a steady hand', d: 6, yes: 'He shut his eyes, and put his head back. There are kings who have wanted to be where you were. There is one small cut, and you share it.', no: 'There are several small cuts.' },
    { r: 'fores', say: 'Let him find out by himself', d: 5, yes: 'You had a very bright shield hung by the door. He stood before it for a while. He had it done by noon.', no: 'You had a very bright shield hung by the door. He had it taken down.' },
    { r: 'verba', say: 'Say something about the old man, by the grave', d: 4, yes: 'You said that he had held a knife to the general\'s throat seven thousand times, and never once thought of it. He laughed, and then he did not.', no: 'You called him by the wrong name.' }] },
  { id: 'aquila', when: 'war', text: 'There is a hill in front, and he must have it by the evening. He has asked for somebody to go and tell him what is on top of it.', ways: [
    { r: 'exploratio', say: 'Go up the back of it, on your stomach', d: 6, yes: 'There was an old man on it, with eleven sheep, and he was extremely glad of the company. They had it by noon.', no: 'You found what was on top of it, and then it found you.' },
    { r: 'equi', say: 'Ride up it, as if it were yours', d: 7, yes: 'There were twenty of them, and they thought that nobody would do it who had not an army behind him. They went down the other side.', no: 'They thought so too, for a moment.' },
    { r: 'castra', say: 'Look at it, with a string and a stick', d: 5, yes: 'There is no water on it, you told him, and no one will stay there. They had gone by the evening. He asked to see the stick.', no: 'It is higher than you had made it, by about one tree.' }] },
  { id: 'natalis', text: 'It is his birthday. Nobody has said anything about it, and he has asked twice what day it is.', ways: [
    { r: 'horrea', say: 'Find him what they ate at home', d: 5, yes: 'It is a kind of cake, with pepper. He had told you about it once, in the rain. He had two pieces, and put a third one into his sleeve.', no: 'It is a kind of cake. He was very good about it.' },
    { r: 'litterae', say: 'Write him something, in verse', d: 6, yes: 'It is about his nose. He has had it read out to him four times, and it is going home with the next letters.', no: 'It is in verse.' },
    { r: 'equi', say: 'Turn out the whole guard at sunrise', d: 5, yes: 'Three hundred men, and every one of them had shaved. He came out in his shirt. He did not know where to look.', no: 'He thought that it was an attack.' }] },
  { id: 'redemptio', when: 'war', text: 'They have eleven of his men, and want to be paid for them. He has said out loud, before the whole army, that he does not pay.', ways: [
    { r: 'verba', say: 'Go over, and talk about something else', d: 6, yes: 'You talked about horses. They gave you the eleven as one gives a guest the good chair, and you left them yours. It is not pay. He was clear about that.', no: 'You came back with four of them, and without your cloak.' },
    { r: 'exploratio', say: 'Go and fetch them, tonight', d: 7, yes: 'Eleven went in, and two and twenty came out. One of them had brought his pillow.', no: 'You fetched two. The dogs were awake.' },
    { r: 'horrea', say: 'Sell them some corn, very dear, and a little short', d: 6, yes: 'When it had all been reckoned up the other side owed you eleven men. He looked at the sum for a long time. "I did not pay," he said.', no: 'They had it weighed. They have a very good quartermaster over there.' }] },
  { id: 'mathematicus', text: 'A man in a pointed hat has told him that he will die in this province. He has begun to eat with one hand on the table.', ways: [
    { r: 'fores', say: 'Ask the man in the hat who sent him', d: 5, yes: 'The man had been given ten silver pieces, and he had been told which table. He told the general so himself, with his hat off.', no: 'Nobody had sent him. He had seen it, he said. He looked at you, and then he said something kind.' },
    { r: 'litterae', say: 'Find out to whom else he has told it', d: 5, yes: 'He has told it to nine generals, in this province, in thirty years. All of them died at home. You had it from his own book.', no: 'He told it to one other. You have decided not to say how that went.' },
    { r: 'equi', say: 'Take the general out of the province for an afternoon', d: 5, yes: 'There is a stone, and on the other side of it is somewhere else. You ate there, with your feet over the line. He was so pleased that he raced you back.', no: 'You had it from the map where the stone was. It had been moved.' }] },
  { id: 'heres', when: 'peace', text: 'His son is here for the winter. He is fourteen, he has been through your things, and he has told everybody that he could do what you do.', ways: [
    { r: 'exploratio', say: 'Take him out for a night with the scouts', d: 5, yes: 'He lay in a ditch next to you until it was light, and he did not say one word. He has not stopped since, and it is all about you.', no: 'He sneezed. He was very sorry, and so were the rest of you.' },
    { r: 'castra', say: 'Give him a ditch of his own to dig', d: 4, yes: 'It is a very small ditch. He brought his father to see it, by the hand, and had forgotten that he was fourteen.', no: 'He had it dug for him, and paid them out of your purse.' },
    { r: 'verba', say: 'Let him do it, for a day', d: 5, yes: 'By the evening he had been shouted at by nine men. He came and sat by you, and asked how you stood it.', no: 'He did it rather well.' }] },
];
