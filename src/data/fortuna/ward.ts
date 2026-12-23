// Chance in boyhood (R727): a boy of good house under a guardian. Pranks, beasts, lessons and the boys of the next street;
// nothing here is for grown men, and nobody is wooed. Boys played at nuts, at ball, at judges and at kings ("you shall be king
// if you do right": Horace, Epistles 1.1.59), drove goats and dogs in little carts, and wore a bulla until they took the toga;
// a master beat time with the rod. An oath sworn as a boy may be asked for when he is a man.
import { been, check, freeborn, keep, kept, later, lose, luck, type Fors } from './types';
import { J, atHome, body, boy, coin, dig, folk, guardian, meet, nerves, pal, servus, skill, vir, wound } from './manus';

const BOY = ['ward'] as const;
const small = boy(6), big = boy(9);

export const WARD: Fors[] = [
  // ————— the war of the two streets —————
  {
    id: 'fo_nuces_war', set: 'nuces', p: 2, who: BOY, image: '🛡', title: 'They Have Taken the Fountain', place: 'street', when: small,
    text: (s) => `The boys of the lower street hold the fountain, with lids for shields. Their king is ${vir(s, 'rex')}, the butcher's son. He has a horn. Yours look at you.`,
    opts: [
      { say: 'Charge!', p: check('martial', 5), good: (s) => J('The fountain is yours, and so is the horn', skill(s, 'martial'), pal(s, 6), keep(s, 'the butcher\'s boy\'s horn')), bad: (s) => J('They had a bucket ready. And stones', wound(s, 4), pal(s, 2)) },
      { say: 'Go round by the roofs.', p: check('intrigue', 5), good: (s) => J('You come down behind the king himself', skill(s, 'intrigue'), later(s, 'fo_nuces_prisoner', 0)), bad: (s) => J('A roof is not as strong as it looks', wound(s, 5), guardian(s, -4)) },
      { say: 'Challenge their king, alone.', p: luck(0.5), good: (s) => J('He bleeds first, and shakes your hand', dig(s, 1), pal(s, 5)), bad: (s) => J('He has fought calves', wound(s, 5), pal(s, 4)) },
    ],
    after: ['fo_nuces_prisoner', 'fo_nuces_cart', 'fo_nuces_king', 'fo_nuces_pie'],
  },
  {
    id: 'fo_nuces_prisoner', set: 'nuces', p: 1.2, who: BOY, image: '⛓', title: 'You Have Their King', place: 'yard', when: (s) => small(s) && been(s, 'fo_nuces_war'),
    text: (s) => `${vir(s, 'rex')} is tied to your fig tree. He has not cried. His herald, who is six, asks what you want for him. It is getting dark.`,
    opts: [
      { say: 'Forty nuts and the herald\'s hoop.', good: (s) => J('Paid in full. The hoop is a good one', pal(s, 4), nerves(s, -4)) },
      { say: 'Let him go, if he swears.', good: (s) => J('He swears on his father\'s cleaver: whatever you ask him, once', pal(s, 3), keep(s, 'an oath from the butcher\'s son'), later(s, 'fo_nuces_oath', 130)) },
      { say: 'Shave off one eyebrow.', p: luck(0.6), good: (s) => J('He wears it like a wound', pal(s, 6), nerves(s, -5)), bad: (s) => J('His father comes, with the cleaver, to see your guardian', guardian(s, -8), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_nuces_oath', set: 'nuces', p: 0, image: '🤝', title: 'Whatever You Ask, Once', place: 'doorstep', when: (s) => atHome(s) && kept(s, 'an oath from the butcher\'s son'),
    text: (s) => `A huge man in a clean apron fills your door. It is ${vir(s, 'rex')}. He has sixty butchers under him now, and he remembers the fig tree.`,
    opts: [
      { say: 'Ask for his sixty butchers.', good: (s) => J('Nobody jostles you in the Forum again', folk(s, 8), lose(s, 'an oath from the butcher\'s son')) },
      { say: 'Ask for money.', good: (s) => J('He counts it out in fat, soft coins', coin(s, 600), lose(s, 'an oath from the butcher\'s son')) },
      { say: 'Give him back his oath.', good: (s) => J('He cries at last, a dozen years late', dig(s, 4), nerves(s, -8), lose(s, 'an oath from the butcher\'s son'), meet(s, 'client', 'the butcher whose oath you gave back', 2, vir(s, 'rex'))) },
    ],
  },
  {
    id: 'fo_nuces_cart', set: 'nuces', p: 1.4, who: BOY, image: '🐎', title: 'Two Goats and a Wine Crate', place: 'street', when: small,
    text: () => 'Your friends have harnessed two goats to a wine crate. The street goes down for three hundred paces, and it turns at the bottom. Somebody has to drive.',
    opts: [
      { say: 'Drive.', p: check('martial', 6), good: (s) => J('Round the corner on one wheel. The whole street roars', skill(s, 'martial'), nerves(s, -8)), bad: (s) => J('The goats turn. The crate does not', wound(s, 7), pal(s, 4)) },
      { say: 'Take bets.', p: check('stewardship', 5), good: (s) => J('You win a hundred nuts, and a knife', skill(s, 'stewardship'), coin(s, 8)), bad: (s) => J('The goats win, and nobody had bet on them', pal(s, -4), nerves(s, 3)) },
      { say: 'Send the smallest boy.', p: luck(0.6), good: (s) => J('He is a genius', pal(s, 3), nerves(s, -3)), bad: (s) => J('Through the fuller\'s sheets, and his mother finds you', guardian(s, -6), nerves(s, 6)) },
    ],
  },
  {
    id: 'fo_nuces_king', set: 'nuces', p: 1.3, who: BOY, image: '👑', title: 'King Until Supper', place: 'garden', when: small,
    text: () => 'The dice have made you king of the game until supper. What the king says must be done. They are all waiting. The cook is asleep by the oven.',
    opts: [
      { say: '"Bring me the cook\'s hat, unwoken."', p: luck(0.6), good: (s) => J('Eleven boys on their stomachs, and one hat', pal(s, 6), nerves(s, -6)), bad: (s) => J('He wakes, with a ladle', wound(s, 2), guardian(s, -3)) },
      { say: 'Hold a court. Everybody has a case.', p: check('oratory', 5), good: (s) => J('They go on bringing you cases for a month', skill(s, 'oratory')), bad: (s) => J('You condemn the wrong boy. He is bigger', wound(s, 3)) },
      { say: 'Make the king wait at table.', good: (s) => J('Your guardian is watching from the window', guardian(s, 7), pal(s, 4)) },
    ],
  },
  {
    id: 'fo_nuces_pie', set: 'nuces', p: 1.3, who: BOY, image: '🧺', title: 'The Baker Turns His Back', place: 'street', when: small,
    text: () => 'Nine honey-cakes are cooling on the baker\'s sill, and he has turned his back. There are nine of you. A tenth boy, thin, is watching you all.',
    opts: [
      { say: 'Take them, and run.', p: luck(0.6), good: (s) => J('You give the thin one half of yours', nerves(s, -7), pal(s, 5)), bad: (s) => J('The thin one is the baker\'s boy', wound(s, 3), guardian(s, -6)) },
      { say: 'Buy one, and cut it into ten.', good: (s) => J('It comes to a mouthful. They talk about it for years', coin(s, -1), pal(s, 7)) },
      { say: 'Tell the baker, and ask for the reward.', good: (s) => J('One cake. You eat it alone', pal(s, -8), guardian(s, 3)) },
    ],
  },

  // ————— the ape from the docks —————
  {
    id: 'fo_simia_box', set: 'simia', p: 2, who: BOY, image: '🚪', title: 'There Is a Hand Coming Out of the Box', place: 'cloakroom', when: small,
    text: () => 'A sea captain owed your father a favour. This box is it. The box has holes, and a small black hand comes out and takes hold of your thumb.',
    opts: [
      { say: 'Open it.', good: (s) => J('An ape. It sits down in your guardian\'s chair', keep(s, 'an ape from Africa'), nerves(s, -8), guardian(s, -2)) },
      { say: 'Ask your guardian first.', p: check('oratory', 5), good: (s) => J('Yes, he says, not having looked in the box', keep(s, 'an ape from Africa'), guardian(s, 4)), bad: (s) => J('The box goes back. The hand waves', nerves(s, 6), guardian(s, 3)) },
      { say: 'Sell it to the boy next door.', good: (s) => J('You can hear it through the wall, being loved', coin(s, 20), nerves(s, 4)) },
    ],
    after: ['fo_simia_ring', 'fo_simia_dinner', 'fo_simia_roof', 'fo_simia_lesson'],
  },
  {
    id: 'fo_simia_ring', set: 'simia', p: 1.4, who: BOY, image: '💍', title: 'Where Has the Seal Ring Gone?', place: 'dinner', when: (s) => small(s) && kept(s, 'an ape from Africa'),
    text: (s) => `Your guardian's seal ring is missing, and he is having ${servus(s, 'puer')} the lamp-boy stripped for the rod. The ape is sitting on the roof-beam with one cheek very round.`,
    opts: [
      { say: 'Say that it was the ape.', good: (s) => J('It swallows. You all wait until morning', guardian(s, -3), folk(s, 1), nerves(s, -3)) },
      { say: 'Offer it a fig.', p: luck(0.7), good: (s) => J('It cannot hold both. The boy never forgets it', skill(s, 'intrigue'), folk(s, 1)), bad: (s) => J('It can hold both', guardian(s, -5), nerves(s, 5)) },
      { say: 'Say nothing.', good: (s) => J('You keep the ape. The boy has eleven stripes', nerves(s, 12)) },
    ],
  },
  {
    id: 'fo_simia_dinner', set: 'simia', p: 1.3, who: BOY, image: '🍷', title: 'It Is Wearing a Toga', place: 'dinner', when: (s) => small(s) && kept(s, 'an ape from Africa'),
    text: () => 'Your guardian is dining with six senators. You made the ape a little toga with a broad stripe. It has got away, and the dining room has gone quiet.',
    opts: [
      { say: 'Walk in and introduce it.', p: check('oratory', 6), good: (s) => J('One of them asks how it voted. They roar', skill(s, 'oratory'), guardian(s, 5)), bad: (s) => J('It looks too much like the oldest', guardian(s, -9), nerves(s, 5)) },
      { say: 'Crawl under the table for it.', p: luck(0.55), good: (s) => J('You hear a good deal, down among the feet', skill(s, 'intrigue')), bad: (s) => J('You catch the wrong leg', guardian(s, -5), wound(s, 2)) },
    ],
  },
  {
    id: 'fo_simia_lesson', set: 'simia', p: 1.3, who: BOY, image: '📜', title: 'It Has Done Your Exercise', place: 'school', when: (s) => small(s) && kept(s, 'an ape from Africa'),
    text: () => 'The ape has been at your wax tablet. The master holds it up to the class. It is the best handwriting, he says, that you have ever shown him.',
    opts: [
      { say: 'Thank him.', p: luck(0.6), good: (s) => J('You get a prize: a small bronze owl', keep(s, 'a small bronze owl'), nerves(s, -6)), bad: (s) => J('He asks you to do it again, here', wound(s, 2), nerves(s, 5)) },
      { say: 'Send the ape tomorrow.', p: check('intrigue', 6), good: (s) => J('It lasts until the second hour', nerves(s, -10), pal(s, 5)), bad: (s) => J('He marks it present, and you absent', guardian(s, -6)) },
      { say: 'Write it properly, all night.', good: (s) => J('He looks from one to the other for a long time', skill(s, 'learning'), nerves(s, 4)) },
    ],
  },
  {
    id: 'fo_simia_roof', set: 'simia', p: 1.1, who: BOY, image: '🌇', title: 'On the Temple Roof', place: 'roofs', when: (s) => small(s) && kept(s, 'an ape from Africa') && been(s, 'fo_simia_ring'),
    text: () => 'The ape is on the roof of the temple, holding on to a bronze eagle. It is afraid to come down. Half the city is watching. It is calling you.',
    opts: [
      { say: 'Climb.', p: check('martial', 7), good: (s) => J('It puts both arms round your neck', dig(s, 2), nerves(s, -10), skill(s, 'martial')), bad: (s) => J('A priest gets you down, with a broken wrist', wound(s, 9), dig(s, 1)) },
      { say: 'Call it by name, and hold out your arms.', p: luck(0.6), good: (s) => J('It shuts its eyes, and jumps', nerves(s, -12)), bad: (s) => J('It goes away over the roofs, and does not come back', nerves(s, 13), lose(s, 'an ape from Africa')) },
    ],
  },
];

export const PUER: Fors[] = [
  // ————— the key —————
  {
    id: 'fo_clavis_found', set: 'clavis', p: 2, who: BOY, image: '🔑', title: 'A Key in the Well-Bucket', place: 'kitchen', when: small,
    text: () => 'The bucket has brought up a key as long as your hand. The old cook drops an egg. "Your grandfather threw that in," she says. "Put it back."',
    opts: [
      { say: 'Try every door in the house.', p: check('intrigue', 5), good: (s) => J('Behind the oil jars there is a door you have never seen', keep(s, 'your grandfather\'s key'), later(s, 'fo_clavis_door', 1)), bad: (s) => J('Your guardian finds you at his desk', guardian(s, -7), keep(s, 'your grandfather\'s key'), later(s, 'fo_clavis_door', 4)) },
      { say: 'Ask the cook what it opens.', p: check('oratory', 5), good: (s) => J('She tells you, for a promise not to go alone', keep(s, 'your grandfather\'s key'), skill(s, 'oratory'), later(s, 'fo_clavis_door', 1)), bad: (s) => J('She crosses her fingers at you, and will not speak all day', nerves(s, 4), later(s, 'fo_clavis_door', 3)) },
      { say: 'Drop it back in.', good: (s) => J('You lie awake. It is still down there', nerves(s, 5), later(s, 'fo_clavis_door', 8)) },
    ],
  },
  {
    id: 'fo_clavis_door', set: 'clavis', p: 0, who: BOY, image: '🚪', title: 'Behind the Oil Jars', place: 'cloakroom', when: small,
    text: () => 'The door is low, and it opens. There is a stair, going down, and cold air. Your lamp has an hour in it. Your friends have all gone home.',
    opts: [
      { say: 'Go down alone.', p: check('martial', 5), good: (s) => J('A little room, a table and a box, all under dust', skill(s, 'martial'), nerves(s, -4), later(s, 'fo_clavis_box', 0)), bad: (s) => J('The lamp goes out at the ninth step', wound(s, 3), nerves(s, 7), later(s, 'fo_clavis_box', 1)) },
      { say: 'Take your worst enemy with you.', good: (s) => J('You are friends by the bottom step', pal(s, 4), nerves(s, -5), later(s, 'fo_clavis_box', 0)) },
    ],
  },
  {
    id: 'fo_clavis_box', set: 'clavis', p: 0, who: BOY, image: '📜', title: 'Your Grandfather\'s Box', place: 'cloakroom', when: small,
    text: () => 'Letters, tied up in red. A dagger wrapped in a child\'s tunic. A list of nine names. Eight of them have been crossed out. The ninth is your guardian\'s father.',
    opts: [
      { say: 'Show it to your guardian.', p: luck(0.55), good: (s) => J('He sits down beside you, and tells you all of it', guardian(s, 14), skill(s, 'learning')), bad: (s) => J('He burns it in front of you', guardian(s, -8), nerves(s, 9)) },
      { say: 'Keep the list, and tell nobody.', good: (s) => J('You look at him differently at supper', keep(s, 'a list with one name left'), skill(s, 'intrigue'), nerves(s, 5), later(s, 'fo_clavis_man', 110)) },
      { say: 'Take the dagger.', good: (s) => J('It fits your hand', keep(s, 'your grandfather\'s dagger'), skill(s, 'martial')) },
    ],
  },
  {
    id: 'fo_clavis_steps', set: 'clavis', p: 1.4, who: BOY, image: '🕯', title: 'Those Are Not Your Footprints', place: 'cloakroom', when: (s) => small(s) && been(s, 'fo_clavis_box'),
    text: () => 'There are fresh footprints in the dust of the little room. The lamp is warm. The box has been moved. Somebody big was here. Something creaks on the stair.',
    opts: [
      { say: 'Blow out your lamp, and wait.', p: check('intrigue', 5), good: (s) => J('It is your guardian, weeping. You never tell him', skill(s, 'intrigue'), nerves(s, 4), guardian(s, 6)), bad: (s) => J('He has hold of your ear before you can breathe', wound(s, 2), guardian(s, -5)) },
      { say: 'Groan like a grandfather.', p: check('oratory', 5), good: (s) => J('The steward flees, and drops his purse', coin(s, 35), nerves(s, -8)), bad: (s) => J('"You always had a poor voice," says your guardian', guardian(s, -3), nerves(s, 3)) },
      { say: 'Up the stair, past him, running.', p: luck(0.6), good: (s) => J('You have his sandal. Tomorrow you look at everyone\'s feet', keep(s, 'one large sandal'), nerves(s, -2)), bad: (s) => J('He does not move out of the way', wound(s, 4)) },
    ],
  },
  {
    id: 'fo_clavis_man', set: 'clavis', p: 0, image: '🌑', title: 'The Ninth Name', place: 'study', when: (s) => atHome(s) && freeborn(s) && kept(s, 'a list with one name left'),
    text: () => 'A very old man is shown in, blind. "I am the ninth," he says. "Your grandfather let me live. I have never known why. Do you?"',
    opts: [
      { say: 'Read him the letters.', good: (s) => J('He loved the same girl, it turns out. He laughs', dig(s, 3), nerves(s, -9), lose(s, 'a list with one name left')) },
      { say: '"He was tired. I am not."', p: check('intrigue', 8), good: (s) => J('He pays, as the other eight should have', coin(s, 1200), nerves(s, 7), lose(s, 'a list with one name left')), bad: (s) => J('"You are very like him." His sons are at the door', wound(s, 8), nerves(s, 6)) },
      { say: 'Cross out the name, and take his arm.', good: (s) => J('He leaves you a farmer\'s blessing, and forty friends', folk(s, 5), dig(s, 2), lose(s, 'a list with one name left')) },
    ],
  },

  // ————— the lessons —————
  {
    id: 'fo_magister_face', set: 'magister', p: 2, who: BOY, image: '🧾', title: 'A Very Good Likeness', place: 'school', when: small,
    text: () => 'You drew the master on your tablet, as a goose. It went round the class. It is coming back in his hand. "Whose is this?" says the goose.',
    opts: [
      { say: '"Mine."', good: (s) => J('Six on the palm. He keeps the drawing', wound(s, 2), skill(s, 'oratory'), pal(s, 3)) },
      { say: 'Look at the boy beside you.', good: (s) => J('He takes it, and looks at you', pal(s, -10), nerves(s, 7)) },
      { say: '"It is Socrates, sir."', p: check('learning', 5), good: (s) => J('He turns it to the light. "So it is," he says', nerves(s, -7), skill(s, 'learning')), bad: (s) => J('He asks you what Socrates said', wound(s, 2), nerves(s, 3)) },
    ],
    after: ['fo_magister_shoe', 'fo_magister_asleep', 'fo_magister_prize', 'fo_magister_road'],
  },
  {
    id: 'fo_magister_shoe', set: 'magister', p: 1.4, who: BOY, image: '🐍', title: 'There Is Something in His Shoe', place: 'school', when: small,
    text: () => 'The master takes off his shoes to declaim. Your friend has put a small green snake into the left one. It is harmless, probably. The poem has four lines left.',
    opts: [
      { say: 'Wait.', p: luck(0.6), good: (s) => J('He finds a new metre. No school for two days', pal(s, 6), nerves(s, -8)), bad: (s) => J('He finds it, and then he finds you', wound(s, 3), guardian(s, -4)) },
      { say: 'Clap, and ask him for another poem.', p: check('oratory', 5), good: (s) => J('Eleven more poems. The snake goes home', skill(s, 'learning'), pal(s, 3)), bad: (s) => J('He puts on his shoes, to bow', nerves(s, -5), guardian(s, -3)) },
      { say: 'Pick it out in front of everyone.', good: (s) => J('He gives you his own Homer. Your friend walks home alone', keep(s, 'the master\'s own Homer'), pal(s, -6)) },
    ],
  },
  {
    id: 'fo_magister_asleep', set: 'magister', p: 1.3, who: BOY, image: '🌙', title: 'The Master Has Not Moved', place: 'school', when: small,
    text: () => 'His chin has been on his chest since the third hour. The class has crept off to the river. You are the last. He does not look comfortable.',
    opts: [
      { say: 'Touch his hand.', p: luck(0.7), good: (s) => J('He sold his lunch for lamp-oil. You bring him yours', guardian(s, 5), skill(s, 'learning'), meet(s, 'poet', 'the schoolmaster you brought your lunch to', 2, vir(s, 'ludi'))), bad: (s) => J('It is cold. You sit with him until they come', nerves(s, 11), dig(s, 1)) },
      { say: 'The river.', p: luck(0.7), good: (s) => J('The best afternoon of the year', nerves(s, -10), body(s, 2)), bad: (s) => J('Your guardian is on the bridge', guardian(s, -7)) },
      { say: 'Sit down in his chair, and teach.', p: check('oratory', 6), good: (s) => J('They come back to see. He wakes up, and lets you finish', skill(s, 'oratory')), bad: (s) => J('He wakes up during the imitation', wound(s, 2), pal(s, 5)) },
    ],
  },
  {
    id: 'fo_magister_prize', set: 'magister', p: 1.3, who: BOY, image: '🏆', title: 'The Other Boy Has No Shoes', place: 'school', when: big,
    text: (s) => `It is between you and ${servus(s, 'discipulus')}, the freedman's boy. The prize is a book. He has walked here barefoot to win it. You have forty books at home.`,
    opts: [
      { say: 'Beat him, if you can.', p: check('learning', 6), good: (s) => J('He shakes your hand, looking at the book', skill(s, 'learning'), dig(s, 1), guardian(s, 4)), bad: (s) => J('He is much better than you are', nerves(s, 4), skill(s, 'learning')) },
      { say: 'Forget the last line.', p: check('intrigue', 5), good: (s) => J('Only he knows it. Some day he will tell you so', nerves(s, -5), meet(s, 'client', 'the boy to whom you lost on purpose', 2, servus(s, 'discipulus'))), bad: (s) => J('They all see it. He throws the book at you', wound(s, 2), nerves(s, 5)) },
      { say: 'Win it, and give it to him outside.', p: check('learning', 6), good: (s) => J('He takes it, and cannot speak', dig(s, 1), folk(s, 1)), bad: (s) => J('He wins, and lends it to you', nerves(s, -3), folk(s, 1)) },
    ],
  },
  {
    id: 'fo_magister_road', set: 'magister', p: 1.2, who: BOY, image: '🐺', title: 'A Dog With White Eyes', place: 'street', when: small,
    text: () => 'A dog with foam on its jaw is walking in circles before the school. The old slave who takes you there has stepped in front of you. He is seventy.',
    opts: [
      { say: 'Pull him up onto the cart with you.', p: check('martial', 5), good: (s) => J('You both sit there until a soldier comes', nerves(s, -4), skill(s, 'martial')), bad: (s) => J('It has his cloak. Only the cloak, he says', nerves(s, 11), wound(s, 2)) },
      { say: 'Throw it your lunch, and walk backwards.', p: luck(0.75), good: (s) => J('It is only hungry, after all', skill(s, 'intrigue'), body(s, -1)), bad: (s) => J('It does not want lunch. You climb a god', wound(s, 5), nerves(s, 5)) },
      { say: 'Shut the street door on it.', p: check('stewardship', 5), good: (s) => J('The whole street comes out to thank you', dig(s, 1), guardian(s, 5)), bad: (s) => J('It is on your side of the door', wound(s, 8)) },
    ],
  },

  // ————— no set: any boy —————
  {
    id: 'fo_puer_river', p: 1.2, who: BOY, image: '🌊', title: 'Who Dares?', place: 'river', when: boy(8),
    text: () => 'The big boys jump off the bridge. It is higher from the top than from the bottom. Now they have stopped jumping, and they are all looking at you.',
    opts: [
      { say: 'Jump.', p: check('martial', 5), good: (s) => J('You come up shouting', skill(s, 'martial'), pal(s, 5), nerves(s, -6)), bad: (s) => J('Flat. You are red for a week', wound(s, 4), pal(s, 5)) },
      { say: '"After the biggest of you, blindfold."', p: check('intrigue', 5), good: (s) => J('He looks at the water for the first time. You all go home', skill(s, 'intrigue')), bad: (s) => J('He does it. So now you have to', wound(s, 3), nerves(s, 4)) },
      { say: 'Climb down again.', good: (s) => J('Nobody says anything. It is a long way down', pal(s, -4), nerves(s, 5)) },
    ],
  },
  {
    id: 'fo_puer_lost', p: 1.2, who: BOY, image: '👥', title: 'He Belongs to Nobody Here', place: 'street', when: boy(5, 11),
    text: () => 'You have held a hand all the way through the crowd. You look up. It is the wrong hand. Its owner is just as surprised as you are.',
    opts: [
      { say: 'Tell him your house and your street.', p: luck(0.8), good: (s) => J('He carries you home on his shoulders, through the whole city', nerves(s, -8), meet(s, 'client', 'the porter who carried you home', 2, vir(s, 'baiulus'))), bad: (s) => J('He knows what your house would pay. You bite him', wound(s, 3), nerves(s, 9)) },
      { say: 'Climb up a statue, and look.', p: check('martial', 4), good: (s) => J('You see your slave, crying, and the whole of Rome', nerves(s, -6), skill(s, 'intrigue')), bad: (s) => J('A magistrate gets you down', guardian(s, -4)) },
      { say: 'Stand still and roar.', good: (s) => J('A praetor stops his procession for you', guardian(s, -2), dig(s, 1)) },
    ],
  },
  {
    id: 'fo_puer_beehive', p: 1.1, who: BOY, image: '🌸', title: 'It Hums', place: 'garden', when: small,
    text: () => 'Hold your breath, says your friend, and bees cannot sting you. He heard it from somebody. The hive is as high as you are. He has brought a spoon.',
    opts: [
      { say: 'Hold your breath.', p: luck(0.35), good: (s) => J('Honey to the elbows', nerves(s, -10), body(s, 2)), bad: (s) => J('Nineteen stings, and one is on the eyelid', wound(s, 5), pal(s, 4)) },
      { say: 'Send for the bee-man, and ask him properly.', good: (s) => J('He shows you the queen. He calls her king', skill(s, 'learning')) },
      { say: 'Give your friend the first turn.', p: luck(0.5), good: (s) => J('It works! He shares it', pal(s, 3), nerves(s, -5)), bad: (s) => J('It does not. He cannot see you laughing', pal(s, -5), nerves(s, -4)) },
    ],
  },
  {
    id: 'fo_puer_soldier', p: 1.1, who: BOY, image: '⚔', title: 'He Lets You Hold It', place: 'street', when: small,
    text: (s) => `An old soldier with one leg sits by the fountain. ${vir(s, 'crus')} lets you hold his sword. It is much heavier than yours. "Who is your enemy?" he says.`,
    opts: [
      { say: 'Ask him to show you.', p: check('martial', 4), good: (s) => J('Every morning, all summer, with a broom', skill(s, 'martial'), meet(s, 'centurion', 'the one-legged soldier who taught you with a broom', 1, vir(s, 'crus'))), bad: (s) => J('You drop it on the foot he has left', nerves(s, 5), coin(s, -3)) },
      { say: '"My guardian."', p: luck(0.7), good: (s) => J('He nods, and shows you how to wait', skill(s, 'intrigue')), bad: (s) => J('Your guardian is just behind you', guardian(s, -9)) },
      { say: 'Ask where the leg is.', good: (s) => J('In Spain. He tells you what it is like without one', nerves(s, 4), skill(s, 'learning')) },
    ],
  },
  {
    id: 'fo_puer_ghost', p: 1.1, who: BOY, image: '🕯', title: 'The Masks Are Whispering', place: 'cloakroom', when: small,
    text: () => 'It is the middle of the night. In the hall, one of your ancestors is whispering. He has a wax face, and he has never said anything before.',
    opts: [
      { say: 'Open the cupboard.', p: check('martial', 4), good: (s) => J('A mouse, in a consul. You keep the mouse', nerves(s, -6), keep(s, 'a mouse from the ancestors\' cupboard')), bad: (s) => J('The steward, with the silver. He begs you on his knees', nerves(s, 6), coin(s, 30), later(s, 'fo_puer_steward', 3)) },
      { say: 'Answer him.', p: check('oratory', 4), good: (s) => J('You have a long talk. You feel better about most things', nerves(s, -10)), bad: (s) => J('He stops, and that is worse', nerves(s, 7)) },
      { say: 'Fetch your guardian.', good: (s) => J('He comes, with a stick. It is a mouse', guardian(s, 5), nerves(s, -3)) },
    ],
  },
  {
    id: 'fo_puer_steward', p: 0, who: BOY, image: '🤫', title: 'The Steward Is Being Very Kind', place: 'kitchen', when: (s) => small(s) && been(s, 'fo_puer_ghost'),
    text: () => 'Since that night there is honey on your bread every day. The steward leaves it himself. Today there is a coin under it, and he is looking at you.',
    opts: [
      { say: 'Put the coin on your guardian\'s plate.', good: (s) => J('He looks at the coin, and then at the steward', guardian(s, 12), skill(s, 'intrigue')) },
      { say: 'Ask for two.', p: check('intrigue', 5), good: (s) => J('Two a week. You are a rich boy', coin(s, 40), skill(s, 'intrigue'), nerves(s, 3)), bad: (s) => J('You give the honey to the pigs, and the pigs die', nerves(s, 14)) },
    ],
  },
];
