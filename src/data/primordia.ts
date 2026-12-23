// The first scenes of a life (R575): the shape of them, and those of the three great houses and the knight from a country
// town. The street, the heir, the freedman and the Christian house are in primordiaUrbs.ts, the camp in primordiaCastra.ts.
// Each birth has three threads of its own; engine/primordia.ts draws two for a life. A thread is one scene in the first
// months, with somebody in it who wants something, and one more before two years are out, which knows what was done.
//
// - Masks bought for a hall, and a house that complained of another which had pushed itself in among its own: Pliny, Natural
//   History 35.8; Livy 8.40 on the false titles under them.
import type { Beat } from '../engine/scenae';
import type { Background } from '../engine/types';

export interface PrimT {
  /** the man in the next blanket, and another of the tent */
  n: string; N: string; o: string; O: string;
  /** what he chose in the first scene; "+" or "-" after it when there were odds */
  did: string;
  odds: (stat: 'martial' | 'intrigue' | 'oratory' | 'stewardship', dc: number) => number;
  /** a battle that an old man of this year might have died in, with its preposition */
  fell: string;
  /** his own age, as a slave-catcher writes it */
  years: string;
}
export interface PrimPart { title: string; image: string; beat: (t: PrimT) => Beat }
export interface PrimThread {
  id: string;
  births: Background[];
  /** the years in which it can begin */
  years?: [number, number];
  /** only in a Christian house */
  christian?: true;
  /** who must be alive for it */
  needs?: 'mother' | 'father' | 'patron';
  /** whose opinion it moves */
  who?: 'mother' | 'father' | 'patron';
  first: PrimPart;
  then: PrimPart;
}

export const DOMI: PrimThread[] = [
  // ——— an old patrician house: a great name and a thin purse ———
  { id: 'imago', births: ['patrician'], needs: 'mother',
    first: { title: 'The Man From the Brickyards', image: '🗿', beat: () => ({
      text: `He has come about a mask. He makes bricks, he tells you, he has made a great many, and he has built a house with a hall in it; and there is nobody in the hall. "You have so many," he says. He has been counting them over your shoulder. "I had thought of that one, at the end. Does anybody ask about that one?"\n\nIt is a great-great-uncle. He was aedile, and there was something about a bridge. The man has put two thousand denarii on the table, in a bag, and your mother has stopped sewing in the next room.`,
      opts: [
        { say: 'Sell him the great-great-uncle.', then: 'He carries him out himself, under his cloak, like a man taking a cat to be drowned. There is a pale place on the wall where he had been. Your mother has a pot of ivy moved in front of it, and says nothing about it for nine days', g: { money: 2000, dignitas: -2, stress: 3 }, k: 'sold' },
        { say: 'Send him away.', then: '"I should have been good to him," says the man. He puts the bag away, and goes along the whole row once more, slowly, with his lips moving. You think that he is praying. He is learning the noses', g: { dignitas: 1 }, k: 'sent' },
        { say: 'Lend him the mask, for one dinner, for three hundred.', then: 'It comes back in the morning, wrapped in wool, with a honey-cake. Somebody has polished it. Your mother finds a grape in its ear', g: { money: 300, stress: 2 }, k: 'lent' },
      ] }) },
    then: { title: 'A Funeral With Your Nose in It', image: '⚱', beat: (t) => ({
      text: t.did === 'sold'
        ? `The man from the brickyards has died, of a goose. You see his funeral by chance, from a corner. There are flutes, and hired women, and one ancestor. An actor is wearing him, in an aedile's toga, and walks as he supposes that aediles walked.\n\nPeople are asking each other who that is. "That is my great-great-uncle," you say, before you have thought about it. A good many heads turn round.`
        : `The man from the brickyards has died, of a goose, and there are five ancestors at his funeral. You see it by chance, from a corner. They are new, and rather yellow. All five of them have your nose.\n\nHis son walks behind, in black, a boy of about fourteen. He has been told who they are, and is trying to remember it. He sees you, and he sees the nose. He goes red to the ears.`,
      opts: t.did === 'sold' ? [
        { say: 'Fall in, and walk behind him to the pyre.', then: 'The son makes room for you without a word. Half of the street takes it that you were cousins. The widow sends the mask back in the evening, and with it a note: he had talked to it, most nights. He had wished you to know that nobody was ever rude to him', g: { dignitas: 1, popularity: 2, stress: -4 }, k: 'walked' },
        { say: 'Buy him back from the son.', then: 'The boy will not take the whole two thousand. He says that it had been used. Your mother hangs the thing up herself, standing on a chair, and then has the ivy put back too, since she had got used to it', g: { money: -1600, dignitas: 2, stress: -4 }, k: 'bought' },
        { say: 'Say that you were mistaken.', then: '"I thought that he had a look of you," says a woman with a basket. He goes round the corner, with his hand up, greeting people. It is more notice than he had ever got in your hall', g: { stress: 3 }, k: 'denied' },
      ] : [
        { say: 'Bow to them, all five, as one does.', then: 'He sees you do it. He stands up a good deal straighter after that. A cart comes to your door before the month is out, with four thousand tiles in it, and a line in a schoolboy\'s hand to say that they were seconds', g: { money: 250, popularity: 2, stress: -3 }, k: 'bowed' },
        { say: 'Have a word with the undertaker about the noses.', then: 'He is most distressed. He had taken them from life, he says, at a dinner. They are given new ones before the next funeral of that house, and now they look like nobody in particular, which is a thing that you had not foreseen', g: { dignitas: 1, popularity: -1 }, k: 'noses' },
        { say: 'Laugh.', then: 'It is not loud. But the flutes had just stopped. You write to the boy afterwards, and he writes back that he had very nearly done it himself', g: { stress: -5, dignitas: -1 }, k: 'laughed' },
      ] }) } },
  { id: 'syngrapha', births: ['patrician'], needs: 'mother',
    first: { title: 'What Your Father Signed', image: '📜', beat: (t) => ({
      text: `He is old, and very clean, and he would rather not sit down. He keeps the books of a banker by the Forum. He has a tablet with your father's seal on it, for twelve hundred denarii, and it was due at midsummer, four years ago. "He asked me not to come to the house," he says. "So I did not come to the house. But now there is only the house."\n\nYour mother has not heard of it. She is in the garden, thirty feet away, telling somebody how your father had never owed a man anything.`,
      opts: [
        { say: 'Pay it, now, before she comes in.', then: 'He counts it twice, with his back to the garden, and breaks the seal in front of you. "He was going to buy a horse," he says. "Then he thought better of it, and did not like to tell us." You never find out what became of the money. You look at the empty stall sometimes', g: { money: -1200, stress: -2 }, k: 'paid' },
        { say: 'Ask him for a year, and give him your own seal on it.', then: '"Fourteen hundred, then," he says, sadly, as if it were the weather. He holds the lamp for you while the wax gets soft. He says that you make your letters like him', g: { stress: 3 }, k: 'year' },
        { say: 'Tell him that this is not your father\'s seal.', p: t.odds('intrigue', 7), then: 'He looks at the tablet, and at you, for as long as it takes. "I must have been mistaken in him," he says, and puts it away. He says good day to your mother, by name, on his way out', g: { stress: 4 }, bad: 'He does not argue. He takes your father\'s last letter to him out of his sleeve, with the same seal on it, and lays them side by side, and waits. You pay it. He thanks you', bg: { money: -1200, dignitas: -1, stress: 4 }, k: 'denied' },
      ] }) },
    then: { title: 'The Clean Old Man Again', image: '🐎', beat: (t) => ({
      text: t.did === 'denied+'
        ? 'You had not thought about him for months. He is standing in the Forum, by the bankers\' tables, but not behind one. He has a tray, with pens on it. They had taken the twelve hundred out of what he had saved, he tells you, since it was he who had let it run. He does not say it as if it had anything to do with you.\n\n"They are good pens," he says.'
        : t.did === 'year'
          ? 'He is at your door again. He has walked, and he has his own stool with him this time, since the year has got into his knees. Fourteen hundred. He has brought the wax, too, in case.\n\n"I have to tell you that I am giving it up," he says. "The young man who comes after me does not hold with waiting. He goes to the house."'
          : 'He has sent to ask you to come to him, if it is not a trouble; he is in bed. It is a very small room, and as clean as he is. There is a horse in it, on the shelf, of bronze, about as long as your hand.\n\n"He left it with us in pledge," he says, "that time. It ought to have gone back when it was paid, and it was I who had forgotten it. I have been looking at it for five years. I had thought that it was mine."',
      opts: t.did === 'denied+' ? [
        { say: 'Buy the whole tray, for twelve hundred denarii.', then: '"There are only thirty of them," he says. He counts them out for you, though, and he wraps each one. You have not run out of pens yet', g: { money: -1200, stress: -8 }, k: 'tray' },
        { say: 'Buy a pen.', then: 'It is quite true. It is a good pen. It makes your letters come out like your father\'s, or you had not noticed before that they did', g: { money: -1, stress: 5 }, k: 'pen' },
        { say: 'Walk by.', then: 'He says good day to you, by name', g: { stress: 6 }, k: 'by' },
      ] : t.did === 'year' ? [
        { say: 'Pay him the fourteen hundred.', then: 'He gives you the tablet, and you break it across your knee. He asks if he may have the piece with the seal. He had known your father for thirty years, he says, and never been let into the house', g: { money: -1400, stress: -5 }, k: 'paid' },
        { say: 'Sell the silver dish, and pay him from that.', then: 'You get it past your mother as a thing which is being mended. It is being mended for a long time. In the end she says that she had never liked that dish, and looks at you, and goes on sewing', g: { money: -900, dignitas: -1, stress: 2 }, k: 'dish' },
        { say: 'Tell him that you have not got it.', then: '"No," he says. "He used to say it just like that." He puts it off again himself, for as long as he may. Then the young man comes, on the dot, with two others, to the front door, at the hour when the clients are there, and they carry out the couches from the dining room, past everybody', g: { dignitas: -4, stress: 7 }, k: 'late' },
      ] : [
        { say: 'Tell him to keep it.', then: 'He has it put where he can see it. When he dies it is sent to you after all, in a box, with straw round it, and a bill, made out to himself, for five years\' hire of a horse, and marked as paid', g: { stress: -6 }, k: 'keep' },
        { say: 'Take it home to your mother.', then: '"So that is where it went," she says. "He told me that it had been stolen. I had the cook whipped for it." She turns it over. The cook is still in the kitchen. She goes down there, and is a long time coming up', g: { stress: 2, dignitas: 1 }, k: 'home' },
        { say: 'Take it, and send him a doctor.', then: 'The doctor says that it is age, and sends you his account. The old man writes, in a beautiful hand, that he had enjoyed it very much. No one had put cups on his back since he was a boy', g: { money: -40, stress: -5 }, k: 'doctor' },
      ] }) } },
  { id: 'argentum', births: ['patrician'], needs: 'mother', who: 'mother',
    first: { title: 'Somebody Else\'s Spoons', image: '🍷', beat: (t) => ({
      text: `Your mother is giving a dinner, for nine, since one must be seen to give one; and there is a certain old senator coming, who can say a word for you or not say it. The silver was sold two years ago. So she has hired some, for the night, from a man behind the cattle market, and told him what would happen to him if he talked.\n\nThe senator has picked up his spoon. He holds it to the lamp. He turns it over, and looks at the back of it, and then he looks at you. "What very handsome spoons," he says. There is an owl on the back. It is his owl. His house was robbed in the winter.`,
      opts: [
        { say: 'Tell him, quietly, that they are hired.', then: '"Are they?" he says, just as quietly. "So are my teeth." He eats the whole of his dinner with it, and tells a very long story. He never once looks at your mother, and he puts it so that you may see how much he is not looking', g: { influence: 2, stress: 3 }, k: 'told' },
        { say: 'Say that they have been in the house for a hundred years.', p: t.odds('oratory', 7), then: 'You say it so well that he turns the spoon over again. "Then my grandfather must have dined here," he says at last, "and not been careful." Everybody laughs, your mother longest. She does not know yet at what', g: { influence: 2, dignitas: 1 }, bad: '"A hundred years," he says. "And I missed them only in the winter." There is a silence, in which one can hear the fish. Your mother asks if anybody would like more of the fish', bg: { dignitas: -2, stress: 6 }, k: 'lied' },
        { say: 'Knock over the lamp.', then: 'There is oil on the cushions and a good deal of screaming. When there is light again the spoons are gone, all nine, and you have a pain in your side where you are sitting on them', g: { money: -30, stress: 4 }, k: 'lamp' },
      ] }) },
    then: { title: 'Nine Spoons in a Box', image: '🧾', beat: (t) => ({
      text: t.did === 'lied-'
        ? 'The man behind the cattle market has been taken up. He has named his customers, and it takes the clerk some time to write them all down. It is a surprise to everybody how much of the silver in Rome goes out in the evenings.\n\nYou are to say before the magistrate when it was, and what you paid. The old senator is there. He has nine spoons in a box on his knees.'
        : t.did === 'told'
          ? 'The old senator has sent you a box, with nothing written on it. There are nine spoons in it, with owls. The boy who has brought it says that he is to wait for an answer, and that he is to say, if you ask, that his master has bought new ones, and that these remind him of a very bad fish.\n\nYour mother has them out on the table already, and is looking at the backs.'
          : 'The old senator has asked you to dinner. It is a large house, and there are a great many people. You are lying quite far down. The soup comes, and there is a spoon with it, and there is an owl on the spoon.\n\nHe is watching you from the top of the room. "How do you like them?" he calls down. "I have only the eighteen left. There were twenty-seven."',
      opts: t.did === 'lied-' ? [
        { say: 'Say what happened, as it happened.', then: 'You say it, with the hire, and the lamp, and the hundred years. The magistrate has to look at the ceiling. The old man says that he withdraws the word he had said about you, since it had been too short a word, and takes you home in his own litter', g: { influence: 3, stress: -4, dignitas: 1 }, k: 'told' },
        { say: 'Say that it was the cook who hired them.', then: 'It is written down so. The cook is asked if it is true, and looks at you, and says that it is. You give him ten denarii afterwards. He takes them, as he takes everything, in the left hand', g: { money: -10, stress: 6 }, k: 'cook' },
      ] : t.did === 'told' ? [
        { say: 'Send them back, with your thanks.', then: 'They come again. You send them back again. It goes on for a year; the boy gets fat on it, since he is given something at both ends. In the end each house keeps the odd one out, and nobody could say how it was arranged', g: { influence: 2, stress: -3 }, k: 'back' },
        { say: 'Keep them, and ask him to dinner.', then: 'He comes. There are nine of you, and nine owls. He eats three helpings of the fish and says that he had been unjust to it. Your mother laughs that night as you had not heard her laugh since the funeral', g: { influence: 3, stress: -5, op: 4 }, k: 'kept' },
      ] : [
        { say: 'Call back that you have the other nine.', then: 'It goes quite quiet. "I know it," he says. "I have been waiting all this time to see if you would say so." He has you moved up, there and then, soup and all, over the heads of eleven people', g: { influence: 4, stress: 3 }, k: 'owned' },
        { say: 'Say that they are very handsome.', then: '"Yes," he says. You eat your soup. You have never known soup to take so long. When you go home there are still eighteen of them, as he has had them counted at the door, in a friendly way, and everybody\'s sleeves with them', g: { stress: 6, influence: -1 }, k: 'mum' },
      ] }) } },

  // ——— the plebeian nobility: a grandfather who was consul, and a block of flats ———
  { id: 'paries', births: ['nobilis'],
    first: { title: 'The Ball on the Fourth Floor', image: '🔨', beat: () => ({
      text: `You own a house of five floors, with sixty people in it, and you have never been up it. A woman from the fourth has come to fetch you. She does not say anything about it. She puts down a child's ball in the middle of her floor, and you both watch it. It goes slowly at first, and then not slowly, to the corner by the street, and there it stops. There are other things in that corner. Everything in the room goes there.\n\n"It was the middle of the wall last year," she says. Your agent, who has come up behind you with his hand on his heart, says that it is only plaster.`,
      opts: [
        { say: 'Have the wall shored up, with oak, down to the ground.', then: 'It costs what a good mule costs, several times over. For a month you are the man who took away their stairs. There is a beam now that comes through the barber\'s shop, and he hangs towels on it', g: { money: -900, popularity: 2 }, k: 'oak' },
        { say: 'Let them live there free until the spring, and look for somewhere else.', then: 'Nobody goes. It is explained to you that nowhere else is free. They put the beds on the other side of the room, and one of them has begun to charge people to see the ball', g: { money: -250, popularity: 3, stress: 3 }, k: 'free' },
        { say: 'Tell the agent to plaster it.', p: 0.5, then: 'He plasters it, and paints a garden on it, with a bird. The ball goes to the corner as before; but it has a view now. You find that you listen for something, when it rains at night', g: { money: -20, stress: 4 }, bad: 'The plaster comes off in one piece, in the night, bird and all, on the street, and on a mule that was in it. The mule was a magistrate\'s', bg: { money: -300, popularity: -3, stress: 5 }, k: 'plaster' },
      ] }) },
    then: { title: 'It Rained for Nine Days', image: '⚡', beat: (t) => ({
      text: t.did === 'oak'
        ? 'It has rained for nine days, and the house next to yours came down this morning. It took about as long as a sneeze. It was not yours; it had been leaning on yours. There are people standing in the street in their blankets, and they are all looking up at your wall, and at the end of an oak beam.\n\nThe woman from the fourth floor is there with the ball under her arm. "There are twenty-six of them," she says, "from next door." She does not say what she thinks about it.'
        : 'It has rained for nine days, and they wake you before it is light. The street wall of your house came down in the night. You can see into it, all five floors, like a cupboard: a bed, and a pot on a nail, and somebody\'s other tunic.\n\nThere is nobody under it. The woman on the fourth had heard the ball begin to roll by itself, in the dark, and she had gone down the stairs and hit every door with a ladle. She has still got the ladle. They are all standing in the street, sixty of them, and it is still raining, and they have seen you.',
      opts: t.did === 'oak' ? [
        { say: 'Put them on your stairs, and in the barber\'s, until it is dry.', then: 'It is dry on the fifth day, and the last of them goes some months later. The barber says that he has shaved men on that beam. A person whom you have never seen before calls you "sir", in the fish market, and gives you a mullet', g: { popularity: 5, money: -60 }, k: 'took' },
        { say: 'Go up and look at your wall first.', then: 'It has not moved by a finger. You stand there in the dark with your hand on it for some time. The people in the street have gone somewhere, when you come down', g: { stress: -3, popularity: -1 }, k: 'looked' },
        { say: 'Buy what is left of the house next door, while its owner is still crying.', p: t.odds('stewardship', 6), then: 'He takes four hundred for the ground, with his head in his hands. You sell the bricks alone for seven. Your agent looks at you with quite a new face', g: { money: 300, popularity: -2 }, bad: 'He stops crying at once, and asks for two thousand. Somebody had been there before you. It had been your agent', bg: { stress: 4, popularity: -2 }, k: 'bought' },
      ] : [
        { say: 'Take them home with you, all sixty.', then: 'They sleep in the hall, under the masks. Your grandfather, who was consul, has a line of washing hung from his chin. It is eleven days before the last of them finds a roof, and there is a good deal of soup in it', g: { popularity: 6, money: -400, clients: 3 }, k: 'home' },
        { say: 'Give each of them ten denarii, and go before you are asked anything.', then: 'They take it in a line, quite politely. The woman from the fourth is the last. She takes hers, and gives you the ball', g: { money: -600, stress: 3, popularity: 1 }, k: 'paid' },
        { say: 'Find the agent, and stand him in front of them.', then: 'He tells them that it had only been plaster. That is about as far as he gets. You have to get him away from them yourself, in the end, and he leaves Rome in a laundry basket. It does not put the wall back. A builder does, and has the rents of it for three years', g: { popularity: 1, influence: -1, stress: 6 }, k: 'agent' },
      ] }) } },
  { id: 'verbum', births: ['nobilis'],
    first: { title: 'A Promise Made at Breakfast', image: '🌿', beat: () => ({
      text: `He is the first in the hall every morning, since he has nothing else to do, and the oldest. He carried your grandfather's chair in the year when your grandfather was consul. Today he does not go away with the others. He would like to know about the place.\n\nIt was at breakfast, he says, forty years ago. "Priscus," your grandfather had said, with his mouth full, "you shall lie next to me." In the tomb, he means, on the great road, with the consul in it. Your cousins say that there is one place left. They had thought of it for an aunt.`,
      opts: [
        { say: 'Say that a consul\'s word is a consul\'s word.', then: 'He nods. He had not expected anything else. He asks you whether it is on the left or on the right, as he is a little deaf on the right. Your aunt hears about it before noon', g: { dignitas: 1, stress: 4, clients: 1 }, k: 'gave' },
        { say: 'Buy him a place of his own, by the same road.', then: 'It is a good one, with a cypress, and it costs you ninety denarii. He thanks you for it very much. He goes out to see it, on foot, and says that it is quite near. "One could almost call across," he says', g: { money: -90 }, k: 'near' },
        { say: 'Ask him if he is sure that it was not a joke.', then: 'He thinks about it. You can see him go back there, and look at the breakfast. "He did laugh," he says. He is in the hall on the next morning just the same, but not the first', g: { stress: 5 }, k: 'joke' },
      ] }) },
    then: { title: 'The Man Who Was Never Late', image: '⚱', beat: (t) => ({
      text: t.did === 'gave'
        ? 'Priscus was not in the hall this morning. He was found with his shoes on. Six of your clients have him on their shoulders already, and there is your aunt, in the doorway of the tomb, in black, with her arms out to both sides of it.\n\n"A man who carried a chair," she says. "Next to my father." She is eighty-one herself. She has had her eye on that place since before you were born.'
        : t.did === 'near'
          ? 'Priscus was not in the hall this morning. He was found with his shoes on. You go out with him to the place with the cypress, you and eleven others; and there is somebody in it. There is a new stone, with a pork-butcher on it. The man who sold it to you has sold it to four people.\n\nThe bearers have put him down in the lee of your grandfather\'s tomb, across the road, since that was the nearest.'
          : 'Priscus was not in the hall this morning. He was found with his shoes on, and there was a tablet under his pillow. It is in your grandfather\'s hand; you know the big careless letters. "To Priscus, who does not believe me," it says. "Next to me. I mean it, you old fool."\n\nHe had never shown it to you. The one who brings it says that he had not liked to seem to press.',
      opts: [
        { say: 'Open the tomb, and put him next to the consul.', then: `It takes four men to move the stone. There is just room. ${t.did === 'gave' ? 'Your aunt watches it done, and tells them that he is crooked. She has herself carried out there once a year, and complains to both of them.' : 'You had thought that you might feel foolish.'} Your clients talk of nothing else for a week, and some of them have begun to wonder about themselves`, g: { popularity: 4, clients: 3, stress: t.did === 'gave' ? 2 : -4 }, k: 'laid' },
        { say: t.did === 'gave' ? 'Give your aunt the place, and him the threshold, outside it.' : 'Have a place cut for him in the outside of the wall.', then: 'You have it cut by the door, at the height of a man who is standing there. "PRISCUS," it says. "HE CARRIED THE CHAIR." It is the only one in the whole tomb that strangers stop to read', g: { money: -70, popularity: 2, stress: -2 }, k: 'door' },
        { say: 'Have him buried by his burial club, and pay for it well.', then: 'It is very properly done. There is a dinner afterwards. The place next to your grandfather is still empty, and on the next morning, in the hall, everybody comes in at once, and there is a gap at the front of them', g: { money: -40, clients: -2, stress: 5 }, k: 'club' },
      ] }) } },
  { id: 'oratiuncula', births: ['nobilis'],
    first: { title: 'Eleven Lines on Your Grandfather', image: '📚', beat: (t) => ({
      text: `On the day your grandfather was made consul his old clients have a dinner, every year, and somebody of the house says a few words. This year it is you. You are sixteen. There will be two hundred of them, and they knew him, and they will have been drinking since noon.\n\nThere is a Greek who has heard about it. He is at the door with a roll under his arm. It is eleven lines, he says; it has a joke in the third and a tear in the ninth; it is forty denarii, and nobody else has ever seen it.`,
      opts: [
        { say: 'Buy the eleven lines.', then: `They laugh in the third line. They cry in the ninth; a man who sells rope has to be taken outside. You sit down with your ears ringing. An uncle wishes to know why you said that he had fallen ${t.fell}, since it was a chill`, g: { money: -40, popularity: 4 }, k: 'bought' },
        { say: 'Write it yourself.', p: t.odds('oratory', 6), then: 'It is not very good. It goes on too long about a dog that he had. But it turns out that they had all known the dog, and they are on their feet, two hundred of them, shouting its name', g: { popularity: 4, dignitas: 1 }, bad: 'You had it by heart, all but one word in the second line. You stand there, and look for it. It is a very ordinary word. After a time somebody begins to clap, out of kindness', bg: { stress: 7, popularity: 1 }, k: 'wrote' },
        { say: 'Say that he was a good man, and that dinner is getting cold.', then: 'They like that very much. It is said all down the table that it was just what he would have said. It was not; he used to speak for two hours. But he is not there', g: { popularity: 2, stress: -2 }, k: 'short' },
      ] }) },
    then: { title: 'The Tear in the Ninth Line', image: '🎭', beat: (t) => ({
      text: t.did === 'bought'
        ? `A young man of your own age is burying his father, and speaks from the Rostra. He speaks well. There is a joke in the third line. You feel the back of your neck go cold, somewhere about the sixth; and in the ninth, where there is the tear, his father falls ${t.fell}.\n\nThere are men in the crowd who had been at that dinner. One after another they turn round, and look for you.`
        : 'A young man of your own age is burying his father, and speaks from the Rostra. It is eleven lines long. There is a joke in the third and a tear in the ninth. You think of the Greek with the roll under his arm.\n\nThe young man has come down, very white. He has seen you laugh; you had not known that you had. "What is it?" he says. "Has somebody else had it?"',
      opts: t.did === 'bought' ? [
        { say: 'Go up to him, and say that nobody could have said it better.', then: 'He looks at you for some time. "Forty?" he says. "Forty," say you. He had paid sixty. You are friends from that day, for want of anybody else to whom either of you could tell it', g: { influence: 3, stress: -4 }, k: 'friend' },
        { say: 'Say, to anyone who asks, that he had it from you.', p: t.odds('intrigue', 6), then: `It is believed. It was so like your grandfather, they say, to fall ${t.fell}. The young man hears of it, and cannot very well say where he had got it`, g: { popularity: 2, influence: 1, stress: 2 }, bad: 'He is asked, and says straight out that it was sixty denarii, from a Greek, behind the fish market. It is a very honest face. You had forgotten how many people know that Greek', bg: { popularity: -4, dignitas: -1, stress: 4 }, k: 'claimed' },
        { say: 'Go home by the back streets.', then: 'You meet the Greek there. He is on his way to a wedding, with a roll. He says that it has a joke in the third line', g: { stress: 4 }, k: 'back' },
      ] : [
        { say: 'Tell him that it was very fine.', then: 'His colour comes back. "I wrote it myself," he says. "Most of it." You keep that for him as one keeps a coat for somebody, and he knows that you have it, and is always very civil to you', g: { influence: 2 }, k: 'fine' },
        { say: 'Tell him about the Greek.', then: '"Sixty denarii!" he says. Then he begins to laugh as well, in black, with his father on the bier behind him; and then it is not laughing. You stand in front of him, so that people should not see', g: { influence: 2, stress: 2 }, k: 'greek' },
      ] }) } },

  // ——— a knight from a country town ———
  { id: 'vocales', births: ['novus'],
    first: { title: 'How You Say "Rose"', image: '🍷', beat: (t) => ({
      text: `It is your first dinner in a great house in Rome. You have said four things. After the last of them there is a young man across the table, with a very good nose, who puts down his cup. "Say that again," says he. "The flower. Do say the flower again."\n\nYou say it. It is what everybody at home calls it. He says it after you, with the whole of your home town in it, the hill, and the mud, and your aunts. The table is delighted. He asks what you call a cow.`,
      opts: [
        { say: 'Tell him, broader than he had said it.', then: 'You give him the cow, and the calf, and what one shouts at them. You give him your uncle at the mule fair. A man at the top of the table has tears running down his face. He had a nurse from there, he tells you, and he had not heard it for fifty years', g: { popularity: 3, influence: 2 }, k: 'broad' },
        { say: 'Take a teacher, tomorrow, and get rid of it.', then: 'He is an actor, and costs you a hundred and twenty. You say "rose" to a wall for three months. It goes. Your mother says that you sound as if you had something hot in your mouth', g: { money: -120, stress: 3, dignitas: 1 }, k: 'teacher' },
        { say: 'Ask him what he calls a debt.', p: t.odds('oratory', 7), then: 'It is a shot in the dark. But the whole table stops with its hand in the dish; and then it roars. It seems that he calls it a great many things, and that three of the people he calls them to are present', g: { influence: 3, dignitas: 1 }, bad: '"A what?" says he, kindly, with a hand behind his ear. You have to say it three times. It gets broader', bg: { dignitas: -1, stress: 6 }, k: 'debt' },
      ] }) },
    then: { title: 'The Young Man With the Nose', image: '👛', beat: (t) => ({
      text: `He has come to you by himself, on foot, at an hour when nobody is about. It is the young man with the nose. He says what a pretty house it is. He says something about the weather. He has never been able to resist the country, he says.\n\n${t.did === 'debt+' ? '"You asked me what I called it," he says then. "I call it eight hundred. By the end of the month."' : 'Then he stops, and it all comes out in one breath. It is eight hundred denarii, and it is by the end of the month, or it goes to his father.'} And he says "please"; and you hear that he says it, when he is frightened, exactly like his nurse, who cannot have been from Rome either.`,
      opts: [
        { say: 'Lend him the eight hundred.', p: 0.6, then: 'It comes back within the season, all of it, by a slave, with a rose in the bag, dried. After that there is a place kept for you at a certain table, next to a nose', g: { influence: 5, money: 40 }, bad: 'He writes you a most charming letter about it, and later on another. You have eleven of them now. Your steward says that they would come to about seventy denarii each', bg: { money: -800, influence: 2, stress: 3 }, k: 'lent' },
        { say: 'Have him say "cow" first.', then: 'He says it. He says it well; he has had practice. You both listen to it go. You give him two hundred, in the end, for the cow, and he takes it, and neither of you is ever funny about it again', g: { money: -200, influence: 2, stress: -3 }, k: 'cow' },
        { say: 'Send him to his father.', then: '"You do not know my father," he says. He goes, though. You see them go by together a month later in one litter. The father bows to you. The son looks at the roofs', g: { influence: 1, dignitas: 1 }, k: 'father' },
      ] }) } },
  { id: 'municipes', births: ['novus'],
    first: { title: 'Seven Cousins and a Cheese', image: '🧺', beat: (t) => ({
      text: `They have come from home, seven of them, in one cart, to see you being great. They have brought a cheese. It is in the hall, and one could find it in the dark. They have walked all through the house, and touched things. "And when do you speak to the Senate?" says the eldest, who is on the town council.\n\nIt appears that there is a road. The neighbours over the hill have had theirs mended, and yours is a disgrace to mules. It wants one word from you, he says, to whoever it is; and he sits down to wait while you say it.`,
      opts: [
        { say: 'Tell them that you do not know a single soul in Rome.', then: 'They look at each other. Then the eldest gets up, and shuts the door, so that the slaves should not hear. "We shall not say so at home," he says. "We shall say that you are looking into it." They leave you the cheese', g: { stress: -3 }, k: 'truth' },
        { say: 'Stand in the corridors, for a week, until somebody listens to you about the road.', p: t.odds('oratory', 6), then: 'It is the ninth man whom you ask. He is a clerk, and his feet hurt. You get him a stool. He writes something down, and you never learn his name; and some weeks later there are eleven slaves on the hill, with shovels', g: { influence: 2, stress: 4 }, bad: 'You are sent from one door to the next until you come to the first again. They remember you. "The road," they say to one another, quite kindly', bg: { stress: 6 }, k: 'asked' },
        { say: 'Feed them for a month, and show them the rope-dancers.', then: 'They see everything. They see it all twice, and tell you about it at dinner. They go home fat, with a cage with a green bird in it, and it is only at the gate that the eldest says, "And the road?"', g: { money: -180, stress: 3 }, k: 'fed' },
      ] }) },
    then: { title: 'The Council Has Voted', image: '🗳', beat: (t) => ({
      text: t.did === 'asked+'
        ? 'The town council has voted you a statue. It is for the road. The eldest cousin has come himself to tell you, and he has a drawing. You are on a horse. You have your hand out, over the road, as if you had just that moment thought of it.\n\nThere is one small thing, he says, and looks at the drawing. They have the base. They have, so to speak, the horse as far as the knees. It wants four hundred denarii.'
        : t.did === 'fed'
          ? 'The town council has voted. The eldest cousin has come by himself to tell you, and holds his hat. There was a feeling, he says, that the people over the hill had a patron who got them things; and that you had rope-dancers. It was close. It was nine to eleven.\n\nThey have asked a man from Tibur, who knows somebody. But they would be glad if you kept up your payments to the baths.'
          : `The town council has voted, and the eldest cousin has come to tell you. There had been a man who offered to be their patron, a fine loud man, who knew the consuls and said so. And the eldest had got up, he says, and had told them that ${t.did === 'truth' ? 'you knew nobody at all, and that you had said it to his face, in your own hall, with the door shut' : 'you had been put out of every door in Rome about that road, and had gone back to the first one and begun again'}.\n\n"So they voted for you," he says. "They said that they would sooner have it from somebody who would tell them." He has brought a cheese.`,
      opts: t.did === 'asked+' ? [
        { say: 'Pay for the rest of the horse.', then: 'It is a very good horse. The face is not like. It is your cousin\'s, who had stood for it, as you were not there. The mules shy at it for a year', g: { money: -400, dignitas: 2, clients: 3 }, k: 'horse' },
        { say: 'Tell them to put the money into the bridge, and leave the knees.', then: 'It is still there. "THE KNEES," they call that corner, and they meet each other at it. There is not a man in the town who could tell you whose they are, but they know who paid for the bridge', g: { money: -200, popularity: 3, clients: 4 }, k: 'knees' },
        { say: 'Tell them that it is very like, and leave it to them.', then: 'It is up by the winter, and the money had come to an end at the saddle. You are standing in the road with your legs apart and your hand out, like a man who has had a horse taken from under him. They are very proud of it', g: { dignitas: 1, stress: 3 }, k: 'afoot' },
      ] : t.did === 'fed' ? [
        { say: 'Keep up the payments to the baths.', then: 'The man from Tibur gets them a letter from somebody, in a frame. It says that their matter has been noted. In the second winter they notice that the water is still hot, and somebody asks whose doing that is', g: { money: -150, clients: 2, dignitas: 1 }, k: 'baths' },
        { say: 'Say that the man from Tibur can heat them.', then: 'He says that he had looked into it. They bathe cold until May. When you go home, at last, for a wedding, nobody is rude; they only ask you, one after another, if you had seen any rope-dancers', g: { stress: 3, clients: -1 }, k: 'cold' },
        { say: 'Go home yourself, and mend the road with your own mules.', then: 'It takes you eleven days, and you are down in the ditch for most of them. By the third day there are forty men down there with you. The council votes again. It says that it had been misunderstood', g: { health: -3, money: -80, clients: 5, stress: -4 }, k: 'mules' },
      ] : [
        { say: 'Swear to do what you can for them.', then: 'You are given a bronze tablet with your name on it, and two of the letters the wrong way round. It is the first office that anybody has ever given you. You have it hung where you can see it from your bed', g: { clients: 5, dignitas: 1, stress: -3 }, k: 'swore' },
        { say: 'Ask him what they expect you to do.', then: '"Nothing," he says. "They know that." He thinks. "There is the road," he says', g: { clients: 4, stress: 1 }, k: 'what' },
      ] }) } },
  { id: 'signum', births: ['novus'],
    first: { title: 'Another Man\'s Stamp', image: '🏺', beat: (t) => ({
      text: `Your workshop makes jars. They are honest jars. The foreman has always done very well with them, and today, for the first time, you have gone round the back to see how. There are two heaps. The one has your father's stamp on the handle. The other, which is much the larger, has a small anchor, and the anchor belongs to Eros, across the river, whose jars do not leak.\n\n"It is the same clay," says the foreman. "Nearly. It was your father's idea." He would like to know if he is to go on. There are three hundred with the anchor on them, and a ship is waiting.`,
      opts: [
        { say: 'Let the ship have them, and then stop it.', then: 'They go for half as much again. You see them go down to the river, three hundred little anchors. The foreman says that your father had always said that too, about stopping', g: { money: 500, stress: 4 }, k: 'ship' },
        { say: 'Break the three hundred.', then: 'It takes the whole of an afternoon, and it is, you are sorry to find, the best afternoon that you have had for months. The boys are allowed to throw. In the evening the foreman sits down among it all with his head in his hands', g: { money: -300, stress: -5 }, k: 'broke' },
        { say: 'Go across the river, and tell Eros.', p: t.odds('oratory', 6), then: 'He hears you with his arms folded. He is a freedman, as wide as a door. "I have known it for eleven years," he says. "I used to buy them, to see how you were getting on." He gives you some olives', g: { influence: 1, stress: -3 }, bad: 'He hears you as far as the word "anchor". You come back across the river with your cloak torn, and he keeps the shoe', bg: { health: -4, stress: 4 }, k: 'told' },
      ] }) },
    then: { title: 'Eros Crosses the River', image: '⚓', beat: (t) => ({
      text: t.did === 'ship'
        ? 'There is a man in the yard as wide as a door, and he has a handle in his hand, with an anchor on it. It is all that is left of a jar. It had been one of three hundred, in a ship, with oil in them, and they had begun to sweat off Ostia, one after another. The sailors had to bale.\n\n"My name is on that," says Eros. "They have come to me for it." He puts it down on your table, quite gently. "I do not mind being robbed. Your father robbed me for years. But I never leaked."'
        : `Eros has come across the river, and he has filled up your door. ${t.did === 'broke' ? 'He has heard about it, he says. He has heard that they were at it with sticks, and that you threw the first. He has been wondering ever since what sort of person does that.' : t.did === 'told+' ? 'He has eaten one of your olives, and put back the dish. He has been wondering, he says, ever since you came, what sort of person comes.' : 'He has brought back the shoe. He has been wondering, he says, ever since he had it, what sort of person comes across the river to say a thing like that.'}\n\nHe is sixty-four, and has no son. He has had an idea; it seems to hurt him. There might be one yard, he says, and not two. There might be an anchor on all of them. "But I look at every jar," he says. "Every jar."`,
      opts: t.did === 'ship' ? [
        { say: 'Pay for the oil, all of it.', then: 'He counts it. "Your father would have said that it was the sailors," he says. He takes the handle away with him again; he has it on a nail over his door, and shows it to people. He does not tell them whose it was', g: { money: -900, dignitas: 1, stress: -4 }, k: 'paid' },
        { say: 'Say that it must have been the sailors.', then: '"Yes," says Eros. "That is what I had thought you would say." He goes. It is a small trade, that of jars, and there is a good deal of talking done in it. In a year the only stamp that you cannot sell is your own', g: { dignitas: -2, stress: 5, popularity: -1 }, k: 'sailors' },
        { say: 'Offer him the foreman, and a third of the oil.', then: 'He laughs until he has to hold the door. But he takes him. He puts him on the wheel, among the boys, and stands behind him. You get a jar from there at the new year. It is by your foreman, and it does not leak', g: { money: -350, stress: -3 }, k: 'foreman' },
      ] : [
        { say: 'Take his hand on it.', then: 'It is like putting your hand in a door. He is at your yard before it is light, and he looks at every jar. Within the half-year the foreman is crying, and there is a queue', g: { money: 700, stress: 3 }, k: 'hand' },
        { say: 'Say that you will keep your own stamp, and make it a good one.', then: 'He thinks about that for some time. "It wants more sand in it," he says. "The clay." It is not a thing that one tells people. He goes back across the river, and you make him a present, every year, of the first one out of the kiln, and he sends it back with a chalk mark where it is wrong', g: { money: 250, dignitas: 1, stress: -3 }, k: 'own' },
      ] }) } },
];
