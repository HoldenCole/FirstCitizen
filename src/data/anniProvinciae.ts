// A year in a province told as one story (R596): a few people who are there from the first month to the last, and who
// remember what he did. Four scenes to a story; engine/annusProvinciae.ts chooses one that this house has not lived.
// Everybody in them is invented, except the governor of 'dolor', who is the man he serves under.
import type { Beat, Pick } from '../engine/scenae';

export interface Prov {
  /** the men and women of the place, by its tongue */
  man: string; woman: string; boy: string; old: string;
  /** what the people there speak, as one says it */ tongue: string;
  prov: string; chief: string; name: string;
  /** what he did in each scene before this one */
  did: (scene: number) => string;
}
export interface ProvStory {
  id: string;
  /** a governor's year, or a year on somebody's staff */
  for: 'gov' | 'staff';
  role?: 'quaestor';
  /** only where the people have a tongue that a Roman does not learn at school; only under a governor who is not from the books */
  strange?: 1; chief?: 1;
  scenes: { title: string; place: 'hall' | 'yard' | 'river' | 'desk' | 'room' | 'market' | 'dock'; beat: (p: Prov) => Beat }[];
}
/** Their names, by the tongue of the province (greek, punic, iberian, celtic, thracian; Latin where the old one is gone). */
export const NAMES: Record<string, [man: string, woman: string, boy: string, old: string, tongue: string]> = {
  greek: ['Dorion', 'Philista', 'Nikias', 'Old Attalos', 'Greek'], punic: ['Iddibal', 'Arishat', 'Bodo', 'Old Hanno', 'Punic'],
  iberian: ['Ambatus', 'Boutia', 'Turros', 'Old Retugenus', 'his own tongue'], celtic: ['Cintusmus', 'Litugena', 'Atto', 'Old Vindex', 'Celtic'],
  thracian: ['Bitus', 'Ziais', 'Dizo', 'Old Mucatra', 'Thracian'], latin: ['Maturus', 'Quieta', 'Ianuarius', 'Old Saturninus', 'Latin'],
};
const o = (k: string, say: string, then: string, g: Pick['g']): Pick => ({ k, say, then, g });
const risk = (k: string, say: string, p: number, then: string, g: Pick['g'], bad: string, bg: Pick['g']): Pick => ({ k, say, p, then, g, bad, bg });

export const PROV_STORIES: ProvStory[] = [
  {
    id: 'interpres', for: 'gov', strange: 1, scenes: [
      { title: 'Four Words', place: 'hall', beat: (p) => ({
        text: `The headman of the hill villages has been speaking for as long as it takes to boil an egg hard. He has struck his chest. He has pointed at your chair, at the road, and at the sky. At one point he wept. Now he stops, and everybody looks at you, and you look at ${p.man}, who has interpreted for seven governors and is not a tall man.\n\n${p.man} considers it. "He is not pleased," he says.`,
        opts: [
          o('all', 'Ask for the rest of it.', `"The rest is about your mother," says ${p.man}, looking at the wall. You say that you will have it anyway, and you have it, and it is really very well put. Under it there is a bridge toll that has been taken twice. The headman watches your face while he is being translated. He seems to think better of it`, { stress: 1, popularity: 1 }),
          o('trust', 'Say that you are not surprised, and ask what he would like done.', `${p.man} looks at you for the first time. He says something to the headman, rather longer than what you said. The headman sits down. It is about a toll. It had been about a toll, it turns out, for four governors`, { stress: -2, influence: 1 }),
          o('sharp', 'Tell him that you pay an interpreter to interpret.', `"Yes, sir," says ${p.man}, and does it, every word, in a voice like a man reading out the washing: the goats, your mother, the goats again. It takes until dinner. The headman, hearing himself, begins to look uneasy`, { stress: 3, dignitas: 1 }),
        ] }) },
      { title: 'What He Really Said', place: 'yard', beat: (p) => ({
        text: `You have been learning, a little, from the groom. You have some sixty words: horse, water, please, thief. It is enough to follow an argument if people keep to horses.\n\nSo this morning, when the man in the yard says plainly that Romans are thieves, you know it; and you hear ${p.man} say, in his good flat Latin, "He is honoured to be here." And when you answer that the fellow may take his complaint and go home with it, you hear that come out as well. It comes out with "please" in it.`,
        opts: [
          o('keep', 'Say nothing, and see how long it has been going on.', `You listen for a week. He does it to everybody. He takes the stones out of what they say, and he takes the stones out of what you say, and passes it across. There has been no trouble in this district for eleven years, and you had been told that it was the garrison`, { stress: -3 }),
          o('tell', `Tell ${p.man}, in his own tongue: "Thief. Please."`, `He goes the colour of a candle. Then he sees your face. "Your accent," he says at last, "is dreadful. You said it to me as if I were a horse." He teaches you himself, after that, in the evenings, and he does not take the stones out`, { stress: -4, popularity: 2 }),
          o('stop', 'Tell him that he will say what is said, or go.', `He says what is said. By the end of the month two men have drawn knives in your porch, and somebody has put a dead dog down the garrison's well. ${p.man} translates the note that was with it. He does it very exactly`, { stress: 5, dignitas: 1, popularity: -3 }),
        ] }) },
      { title: 'Say It Another Way', place: 'market', beat: (p) => ({
        text: `There are perhaps two thousand of them in the market, and there is one of you, on a cart. A tax clerk has been killed. You have to tell them that you want the man by tomorrow or you will take twenty of theirs until you have him. It is what one says. You have written it out.\n\nYou say it. ${p.man} does not. He stands there on the cart with his hands hanging down.${p.did(1) === 'stop' ? ' "You told me to say what is said," he says.' : ''} "My sister's boys are down there," he says to you, quietly. "By the fountain. If I say that, sir, in those words, they will all of them hear only the twenty. Could you say it another way?"`,
        opts: [
          risk('other', 'Ask him what he would say.', p.did(1) === 'stop' ? 0.6 : 0.8, `He tells them that the governor has a dead man, who had a wife. He says that the governor does not know what is done here when that happens, and would be glad to be told. It is so quiet that you can hear the fountain. After a time an old man starts to explain it to you. They bring the fellow in themselves, before dark, with his cloak folded over his arm`, { popularity: 5, influence: 2, stress: -3 }, `He tells them about the dead man's wife, and they listen to it. Then they go home, all of them, very politely. Nobody comes. You never do have the man. But nobody burns anything, either, and in the spring somebody leaves a cow at the widow's gate`, { popularity: 2, dignitas: -1 }),
          o('mine', 'Say the twenty again yourself, with the words that you have.', `You have "twenty", and you have "horse", and you do not have "until". They understand it well enough. You see it go back through them like wind through barley. You get the man, with a stone tied to him. ${p.man} has got down off the cart, and he walks home behind it`, { dignitas: 3, popularity: -4, stress: 3 }),
          o('wait', 'Tell him to say only that you will be here tomorrow, on this cart, alone.', `You are there tomorrow, on that cart. It rains. There are thirty of them at first, then two hundred, standing about in it with sacks on their heads, waiting to see if you will go in. About noon somebody brings you a sack. The brother of the man who did it is the one who tells you`, { popularity: 3, dignitas: 1, health: -2 }),
        ] }) },
      { title: 'Seven Governors', place: 'hall', beat: (p) => ({
        text: `Your boxes are on the wagon. The new man has written ahead to ask about the hunting. ${p.man} has come to say goodbye, in a clean tunic, and stands in the place where he always stands, a little to the left and half a step back.\n\n"He will ask me what you were like," he says. "The next one. They always do, on the first day. I have told it seven times." He looks at the wall. "I thought that I would ask you what you would want said."`,
        opts: [
          o('true', '"What did you say about the last one?"', `"That he was fond of dogs," says ${p.man}. You wait. There is no more. It strikes you that he had that man for two years. ${p.did(2) === 'mine' ? '"For you I shall say that you were punctual," he says' : '"For you I had thought of rather more," he says. "I shall have to watch that he does not get bored"'}`, { stress: -2, influence: 1 }),
          o('word', `Say goodbye in ${p.tongue === 'his own tongue' ? 'his tongue' : p.tongue}, as well as you can.`, `He listens with his head on one side. "You have wished me a good horse," he says. Then he says it back to you, right, and you say it, and he says it again. You are half a day down the road, saying it to the mule, when it comes to you that he had been laughing`, { stress: -5, popularity: 1 }),
          o('gift', 'Give him the inkstand, and tell him to say what he likes.', `It is silver, and he turns it over to see who made it. "They always say that," he says. "And then they look at me." You had been looking at him. ${p.did(1) === 'tell' ? 'He laughs out loud. You have never heard it before; it is quite a large laugh, for the size of him' : 'He puts it carefully under his arm, bows, and goes to see about the new man\'s room'}`, { money: -200, stress: -2, dignitas: 1 }),
        ] }) },
    ],
  },
  {
    id: 'mater', for: 'gov', scenes: [
      { title: 'The Woman by the Third Pillar', place: 'hall', beat: (p) => ({
        text: `She has been there every day since you came, by the third pillar. She has a stool, and a basket with her dinner in it. When you go by she stands up, and when you have gone by she sits down.\n\n"That is ${p.woman}," says your secretary. "She is about her son. She was here with the last one. I should not start on it, sir, if I were you. She never raises her voice."`,
        opts: [
          o('start', 'Start on it.', `Her son is ${p.boy}. He was sent to the quarries two years ago for a theft from a temple store, and he did not do it. She says so as you would say that it was raining. She has never told anybody that he was a good boy. "He is lazy," she says. "He would not have carried it so far"`, { stress: 2, popularity: 1 }),
          o('file', 'Have the papers found first.', `It takes nineteen days. There are two witnesses. They have the same name, the same handwriting, and the same spelling of "temple", which is wrong. You look up from it. She is by the pillar, eating an onion`, { stress: 1, influence: 1 }),
          o('pass', 'Go by, and nod to her.', `You nod. She stands up, and sits down. You do it the next day too. By the month's end you have started going round by the kitchen, and there she is, on her stool, in the kitchen passage. The cook has given her a cushion`, { stress: 3 }),
        ] }) },
      { title: 'Two Men Called Varro', place: 'desk', beat: (p) => ({
        text: `There was one witness. He was paid twice, and he signed twice, to look like more. He is the nephew of the man who keeps the temple store, and that man gave a dinner for you in your first week, with quails. He is the richest man in the town, and pays for the lamps in the streets.\n\n${p.woman} has asked your secretary whether you are eating enough. She thinks that you look tired.`,
        opts: [
          o('open', 'Open the case again, in public, and call the nephew.', `He lasts until about ten in the morning. The judge who sat on it two years ago has a cold, and is not seen. You sign an order for the quarry. That night there are no lamps in the streets, and none the night after. People go about with torches, bumping into each other, and seem to be enjoying it`, { popularity: 4, influence: -2, stress: 1 }),
          o('quiet', 'Have a word with the man who gives the quails.', `He is very much upset. He had no idea. The boy shall have a pardon, on some feast day or other, and nobody need say what for; and a pardon, as he points out, is a kindness. You take it to her. "What is he pardoned for?" she says`, { influence: 3, stress: 3 }),
          o('leave', 'Write a note of it for the man who comes after you.', `It is a good note. You seal it. As you are putting it away you find that there is a note there already, in the same drawer, in your predecessor's hand. It is a good one too`, { stress: 5 }),
        ] }) },
      { title: 'The Quarry', place: 'yard', beat: (p) => ({
        text: `You need not have gone yourself. It is a white hole with a road going round and round down into it, and the noise comes up to meet you, a great many small hammers, like rain on a roof. The overseer has got them into lines, and washed the front one.\n\n"${p.boy}?" he says. He calls it down. Nobody answers. He calls it again. In the third line a man of about sixty puts up his hand. He is twenty-three.${p.did(1) === 'leave' ? '\n\nYou did not leave it in the drawer, in the end. You have the order in your sleeve, and have not told anybody.' : ''}`,
        opts: [
          o('horse', 'Put him up on your own horse, and walk.', `He holds on with both hands. He does not say anything until the top, where there is some grass, and a cow. "Is that one ours?" he says. ${p.did(1) === 'quiet' ? 'It is a long walk. You explain the pardon to him. He says that it is all right, he does not mind what they call it' : 'It is a long walk back, and people come out to look, at him, and at you underneath him, all over white dust'}`, { popularity: 4, stress: -3, dignitas: 1 }),
          o('more', 'Ask the overseer how many of the others have papers.', `He laughs, and then does not. It takes eleven days, in a hut, with a lamp. Forty-one have papers. Nine have no papers, nor any idea of why they came. You send the nine up the road with him. One of them keeps stopping to look behind; he thinks that there will be somebody after them with a list`, { popularity: 5, influence: -2, stress: 2, health: -1 }),
          o('send', 'Give the order to the overseer, and have the young man brought when he has been fed.', `He is brought, four days later. They have cut his hair, and it has made it worse. They have also given him somebody's boots. It is all quite in order, and you sign for him`, { stress: 1 }),
        ] }) },
      { title: 'A Basket', place: 'hall', beat: (p) => ({
        text: `There is nobody by the third pillar. It has been so for some months, and you still go by it with your head ready to nod. Tomorrow you sail.\n\nThis morning there is a basket there, on the stool. In it are six eggs, an onion, and a pair of socks, very thick, of the kind that one wears in quarries. ${p.boy} is behind the pillar. He has got fatter. "She says that you look cold," he says. "She says that she would have come. But she has the goats to see to, now that it is settled, and she has got rather behind."`,
        opts: [
          o('wear', 'Put on the socks.', `You put them on then and there, in the hall, with half the council of ${p.prov} looking on. They come up to the knee. "They are too big," says ${p.boy}, with satisfaction. You have them for the rest of your life. They never wear out, and they never fit`, { stress: -6, popularity: 1 }),
          o('ask', 'Ask him what he does with himself.', `"Nothing," he says. "I sit on the wall." He thinks about it. "She comes out and shouts at me that I am lazy. Then she goes back in, and then she comes out again to see if I am there"`, { stress: -5 }),
          o('back', 'Send back the basket with something in it.', `You put in a gold piece, and then take it out, and put in a lamp from your own table. Years later a man who has been in ${p.prov} tells you of an old woman who burns a lamp all day long, on a wall, in the sun. They say that a governor gave it her. Nobody can get her to say why`, { money: -50, stress: -4, dignitas: 1 }),
        ] }) },
    ],
  },
  {
    id: 'pons', for: 'gov', scenes: [
      { title: 'The Man with the String', place: 'river', beat: () => ({
        text: `A centurion called Numisius Vale has come to see you about a bridge. He is not very clean, and there is string coming out of his tunic. For six years he has built latrines. In those six years he has walked down to the river on every one of his free days, and thrown sticks in it, and counted.\n\n"Nine piers," he says. "They will tell you that it cannot be done, on account of the mud. But it is only mud for eleven feet." He holds up a jar. It is mud, and under it something else. He has labelled it.`,
        opts: [
          o('yes', 'Give him sixty men and the winter.', 'He does not thank you. He says, "Eleven feet," and goes out, and comes back for his jar. By dark there are pegs all along the bank, with string between them, and some geese have already got into it', { money: -400, stress: 1, popularity: 1 }),
          o('see', 'Go down to the river with him, and throw a stick.', 'You throw it, and he counts. He throws one, and you count. You are there until you cannot see the sticks. At some point in it you find that you have said "our" bridge, and he has put you down for the third pier', { stress: -4 }),
          o('small', 'Tell him to begin with one pier, and you will see.', '"One," says Vale. He is not offended. He goes and does it, up to his neck, in the winter, with eight men. When it is finished it stands there by itself in the middle of the river with a heron on it, and people come out from the town on feast days to laugh. It does not move, though', { stress: 1, dignitas: 1 }),
        ] }) },
      { title: 'The Ferryman', place: 'river', beat: (p) => ({
        text: `${p.man} has the ferry. So had his father, and there is a grandfather in it somewhere as well, drowned. He takes you across himself. He stands up in the stern, and with one arm he does something to that river that makes it carry you.\n\n"I was just wondering," he says, about halfway. He is looking at the piers. There are four of them now. "What it is that I do, sir, after."`,
        opts: [
          o('toll', 'Offer him the toll-house.', `He turns it over. "Sit down, you mean," he says. "In a hut." He takes it, he has five children. You see him there, whenever you ride by, with his arm out of the window. It is moving a little, this way and that`, { popularity: 2, stress: 1 }),
          o('pilot', 'Ask him where the river is going to go, when it floods.', `Nobody has ever asked him. He shows you, with the oar. "It will not come there, where he thinks. It will come here. It always wants to come here." You take him to Vale, and stand back. They shout at each other for two hours, and then go off together to look at some mud`, { stress: -3, popularity: 2 }),
          o('gold', 'Give him what the boat is worth.', `It is a fair price; he agrees that it is a fair price. He counts it. He ties up the boat, on your side, and gives you the end of the rope, since it is yours. Then he sees that he is on the wrong bank, and there is a moment when neither of you can think what to say`, { money: -300, stress: 2, popularity: 1 }),
        ] }) },
      { title: 'It Wants to Come Here', place: 'river', beat: (p) => ({
        text: `It has rained in the hills for nine days. The river has gone brown, then yellow, and it has begun to talk. Seven piers are up. There are trees coming down, whole ones, turning over, with their roots in the air.\n\nVale is out on the fifth pier. He has a rope round him, and is pushing off trees with a pole. ${p.did(1) === 'pilot' ? `${p.man} is on the end of the rope. "I told him," he is shouting. "I told him here!"` : 'There is nobody on the other end of the rope; it is tied to a bucket.'} The sixth pier leans over, like a man who wants to tell you something, and goes.`,
        opts: [
          risk('go', 'Go out along the planks to him.', p.did(1) === 'pilot' ? 0.85 : 0.65, `You do not remember much of it. There was a second pole. There was a great deal of shouting, of which you did your share. In the grey of the morning you are both sitting on the fifth pier, and it is there, and the river is going down. "That was your one," says Vale. "The third. It never moved"`, { dignitas: 3, popularity: 4, health: -4 }, `A plank turns. They get you out a quarter of a mile down, with a boat-hook, by the belt. You have swallowed what feels like a field. Vale is all right. He had gone in after you, it seems, with the rope on, and the bucket, and left the pier to look after itself; and it had`, { health: -9, popularity: 3, dignitas: 1 }),
          o('call', 'Order him off it.', 'He pretends not to hear. You have it shouted by a trumpeter. He comes in along the planks, slowly, and stands beside you with his pole, and you watch it all night. You lose two more. He says nothing about it, but you notice that he is not counting', { stress: 4 }),
          o('men', 'Turn out the town with ropes.', `They come. You had not thought that they would, they had laughed at it for months; but they come, in the dark, with cart-ropes and washing-lines, and stand up to their waists. Somebody starts a song, a rude one, about the heron. You lose the one pier, and no more`, { popularity: 5, stress: 2, health: -2 }),
        ] }) },
      { title: 'Who Goes First', place: 'river', beat: (p) => ({
        text: `It has nine arches. There is a stone at this end with a place on it for a name, and the mason is waiting with his chisel. The priests have done their part. There are garlands. Everybody has stopped at the edge, for it seems that somebody has to go first, and they have all turned round to look at you.\n\nVale is at the back, behind a cart. He has his good belt on. He is looking at the water through the arches, and his lips are moving. ${p.did(1) === 'gold' ? `On the other bank, a long way off, there is a man standing where there used to be a boat.` : `${p.man} is with him, and is pointing something out.`}`,
        opts: [
          o('vale', 'Have the mason put his name on it, and send him over first.', 'He says no. He says it several times. Then he is walking, by himself, very fast, with his arms held in, as if it were somebody else\'s floor. In the middle he stops. He gets out a stick. You all hear him counting, and the whole town leans over to see it come out on the other side', { dignitas: -1, popularity: 5, stress: -6 }),
          o('me', 'Go first. It is what you are for.', 'You go first. It does not move at all; that is what is strange, you had got used to thinking of it as something that might. Your name is on the stone. Under it, low down, where the grass will cover it, somebody has scratched nine short lines, and a heron', { dignitas: 4, popularity: 1, stress: -2 }),
          o('cow', 'Wait.', 'It goes on for some time. Then a woman who has not been listening comes through the garlands with a cow, says "Is it open?", and goes across. That is who was first over the bridge. She has never been told. You meet it in a history, forty years on, and it says that it was you', { stress: -7, popularity: 2 }),
        ] }) },
    ],
  },
  {
    id: 'arca', for: 'staff', role: 'quaestor', scenes: [
      { title: 'The Third Key', place: 'desk', beat: () => ({
        text: `There are three keys to the chest. The governor has one, and does not know where it is. You have one. The third belongs to the clerk of the accounts, whose name is Volcacius, who has had it for twenty-six years, and wears it round his neck in the bath.\n\nHe has the books ready for you. They are beautiful. Each column comes down like a plumb line. "There is generally no need for the quaestor to count it," he says. "But you would be very welcome."`,
        opts: [
          o('count', 'Count it.', 'It takes two days, on your knees. He holds the lamp. It is four thousand and ninety denarii short. You do it again. When you look up he has not moved, and the lamp is quite steady, and he says, "Yes. That is what I make it, too"', { stress: 4 }),
          o('sign', 'Sign for it. They are beautiful books.', 'You sign. He sands the ink. He seems to be about to say something, and then he blows off the sand instead. That night it comes to you that he had looked, for a moment, like a man on a jetty, seeing the boat go', { stress: 1 }),
          o('why', '"Do they usually?"', '"One did," says Volcacius. "He found an error of six. It was his own." He straightens a pen. "Twenty-five did not." He stands there. It is quite plain that he wants you to count it, and that nothing on earth will make him say so', { stress: 2, influence: 1 }),
        ] }) },
      { title: 'Four Thousand and Ninety', place: 'room', beat: (p) => ({
        text: `${p.did(0) === 'sign' ? 'You go back and count it in the end, by yourself, on a night when you cannot sleep. It is four thousand and ninety short. When you turn round Volcacius is in the door, in the tunic that he sleeps in, with the key.' : 'Volcacius has asked if he may show you something. It is behind the granary.'} It is a room, with a very clean floor. In it there are nine children, a woman with a ladle, and a smell of soup.\n\nIt was the fever, he tells you, fourteen years ago, and then it was another fever. They are soldiers' children. Nobody has them down. "There is a heading for mules," he says. "There is one for lost tent pegs. I looked, for some years, for a heading."`,
        opts: [
          o('head', 'Find him a heading.', `You find one. It takes you most of the night, the two of you, side by side, with the edict and a jug. "Remounts, unfit, upkeep of," says Volcacius at last, in a kind of wonder. "They never look at remounts." He writes it in. His hand is shaking so that it comes out crooked, the only crooked line in twenty-six years`, { influence: -1, stress: -4 }),
          o('pay', 'Put it back yourself, and say nothing.', 'You count it into the chest, and he counts it after you. He says that it is right. He goes on standing there. "I do not know how one enters that," he says. "Do not enter it," you tell him. You can see that it is going to trouble him for the rest of his life', { money: -4090, dignitas: 2, stress: -5 }),
          o('tell', 'Tell the governor.', `The governor is having his hair cut. "How many?" he says. "Nine? Well, for heaven's sake." He signs something. It comes out of the wine. You had walked up and down outside for an hour. Volcacius, when you tell him, sits down on the floor. In fourteen years it had not come into his head that one could ask`, { influence: 2, stress: -3 }),
        ] }) },
      { title: 'A Man from the Treasury', place: 'desk', beat: (p) => ({
        text: `He has come out by the last boat. He has a bag of pens, a weak stomach, and a list. He goes down Volcacius's columns with his finger. It is very quiet. A long way off, behind the granary, somebody is being chased by somebody else, and both of them are shrieking.\n\n${p.did(1) === 'head' ? '"You have a great many remounts," says the man from the Treasury. "What do they eat? Honey?"' : p.did(1) === 'pay' ? '"It is right," says the man from the Treasury. He does not like it. "It is four thousand and ninety better than last year. How does it come to get better?"' : '"The governor drinks a good deal," says the man from the Treasury, with his finger on the wine.'} Volcacius has turned the colour of his own paper. You see him take a breath, and you see that he is going to tell the truth.`,
        opts: [
          risk('talk', 'Speak first.', 0.75, 'You speak. You hardly know what you are saying, there is a good deal about hay. You are quite astonishingly boring. The finger waits, and then it moves on. He closes the book at last and says that he has seen worse. "He has seen worse!" says Volcacius, when the door is shut, and has to be given some water', { stress: -2, influence: 1 }, 'You speak too soon, and too long, and he puts the pen down to look at you. It goes on until evening. There is a letter to Rome about it with your name in it. It does not come to anything, those letters lie in a box; but you know that it is in the box', { dignitas: -3, stress: 4 }),
          o('show', 'Take him behind the granary.', 'He stands in the door with his list. A very small one comes over and takes hold of his bag. He lets her. He says nothing at all until he is back at the desk, and then what he says is that he must have some soup, for his stomach. In the report it says that the remounts are in good condition', { stress: -5, popularity: 1 }),
          o('let', 'Let him tell it.', 'Volcacius tells it. He gives it by years, with totals. The man from the Treasury writes in the wax, and stops writing, and then very slowly turns the pen over and begins to rub out with the other end. "I am rather deaf," he says. "On this side"', { stress: 1, dignitas: 1 }),
        ] }) },
      { title: 'The Next Quaestor', place: 'desk', beat: () => ({
        text: `You hand over tomorrow. The new one is twenty-nine and has read a book about it. Volcacius has laid everything out for him, square to the edge of the table, and has gone to have a bath.\n\nHe has left his key. It is on the table, on its string, on top of your own. In twenty-six years nobody has ever seen it off him. Under it there is a bit of paper, very neat, ruled with a line. It says: One quaestor. Received in good order. Returned the same.`,
        opts: [
          o('add', 'Write "Correct" under it, and sign.', 'You sign. You hang the key on the hook by the bath-house door, where he will find it. When you sail he is on the quay, and there are nine of them with him, in a line, in order of size. He has got them to wave. They do it by numbers', { stress: -6, dignitas: 1 }),
          o('warn', 'Tell the new man to count the chest.', '"They told me there was no need," he says. You tell him to do it all the same, both days, on his knees, and to let Volcacius hold the lamp. He looks at you. He is going to be all right; he has brought his own cushion', { stress: -4, influence: 1 }),
          o('sum', 'Go behind the granary first.', 'There are eleven now. They are doing sums on a wall. "If a legion has five thousand men," reads the biggest, "and each man has two boots." You leave some money with the woman with the ladle, and she bites it; and you are out in the yard before you find that you are working it out', { money: -150, stress: -6 }),
        ] }) },
    ],
  },
  {
    id: 'dolor', for: 'staff', chief: 1, scenes: [
      { title: 'He Is Not to Be Disturbed', place: 'hall', beat: (p) => ({
        text: `${p.chief} is not up. It is the fifth hour, and there are thirty people in the hall. Outside his door there is a freedman called Hermas with a tray on his knees, and nothing on the tray has been touched.\n\n"He is not to be disturbed," says Hermas. It is what he said yesterday. When you do not go away he looks down at the tray. "There was a letter," he says, "nine days ago. It was the little girl. She was seven. He read it, and then he asked me to see about the shutters."`,
        opts: [
          o('hall', 'Go down and take the hall yourself.', `You tell them that the governor has asked you to hear them, and you sit down, not in his chair; you have a stool brought. There is a matter of a wall, and a matter of a mule. You do the wall quite badly. When you come up again Hermas has put the tray by your place at the table, and it is still warm`, { stress: 2, influence: 2 }),
          o('in', 'Go in.', 'It is dark. He is sitting on the end of the bed with one shoe on. He does not ask you what you want. You find the other shoe, and stand there with it. "She could whistle," he says, after perhaps an hour. "Nobody knows where she got it"', { stress: 4 }),
          o('send', 'Tell the thirty to come back in a week.', `They go. They are quite good about it; they have come forty miles, some of them. In the evening Hermas opens the shutters a finger's breadth, to see, and there are people sitting all down the street with their bundles, waiting for it to be a week`, { stress: 1, popularity: -1 }),
        ] }) },
      { title: 'His Name at the Bottom', place: 'desk', beat: (p) => ({
        text: `It has been a month. He gets up now; he walks about at night. He does not come down. You and Hermas have an arrangement. You write what has to be written, and Hermas takes it in, and it comes out again with his seal on it.\n\nThis one is a death. A man has killed his neighbour, there is no doubt of it, he says so himself. It has come out again, sealed. But the wax is quite cold and the tray is in the same place, and Hermas is looking at his feet. ${p.chief} has not seen it. He has not seen any of them.`,
        opts: [
          o('stop', 'Take off the seal, and take it in to him yourself.', `He holds it up to the crack in the shutters. He reads it through twice. "Had he any children?" he says. "The one that was killed?" You had not put that. "Find out," he says, and it is the first thing that he has told anybody to do for a month, and he seems to listen to it`, { stress: 3, dignitas: 1 }),
          o('exile', 'Write it again, for exile. A dead man cannot be written again.', `It is the best that you can do, and it is not yours to do. The man goes off on a boat, looking bewildered. You lie awake and go through all the others: the wall, the mule, the forty-three jars. You had thought that somebody was reading them`, { stress: 4, popularity: 1 }),
          o('send', 'Send it. The man says himself that he did it.', 'It is carried out three days later. It was perfectly just. You have some difficulty, for a time, in signing your own name to things, a receipt, a letter home; you keep looking to see who it is', { stress: 6, dignitas: -1 }),
        ] }) },
      { title: 'What They Say in Rome', place: 'room', beat: (p) => ({
        text: `There is a letter for you, from a man who sits near the front. He has heard that ${p.chief} is ill, or worse than ill. He hears that a very able officer is carrying the whole of ${p.prov} on his back. He would be so glad to have it in a few lines, in your own words. He mentions, lower down, what may be found for able officers.\n\nThere is whistling. It is coming through the wall. It is not a tune, it is somebody trying, over and over, to find how it is done.`,
        opts: [
          o('burn', 'Burn it.', 'It curls up and goes. You can still read "able". Next door it stops, and starts again. He nearly has it. You find that you are standing with your lips pushed out, blowing, with no sound, in the dark, like a fool', { stress: -4, influence: -1 }),
          o('show', 'Take it in to him.', `He reads it. "Able," he says. "Yes, you are." He gives it you back. You say that you had not meant to answer it. "I know," he says. "I should like to come down tomorrow. I wonder if you would sit where I can see you"`, { stress: -3, influence: 2 }),
          o('write', 'Write the few lines.', `They are true, every one of them, you go over them twice. You say that he has had a great sorrow. It is wonderful how it looks, written down. Your friend near the front is most grateful. It is spring before you hear what he did with it, and by then ${p.chief} has heard too`, { influence: 5, dignitas: -3, stress: 5 }),
        ] }) },
      { title: 'One Shoe', place: 'hall', beat: (p) => ({
        text: `He is down before you are, these days. He hears thirty of them in a morning, and he is quicker than he was, and gentler. You go home on the next ship. ${p.did(2) === 'write' ? 'He knows what you wrote. He has never spoken of it. He has been perfectly polite to you since the spring, and it is like living beside a shut window.' : 'He has asked you to walk down to the harbour with him, and has sent Hermas on ahead with the bags.'}\n\nHe stops on the sea wall. There are children on the mole, jumping off it, holding their noses. "I do not remember that month," he says. "Hermas tells me that there were a hundred and twelve letters. Were they any good?"`,
        opts: [
          o('no', '"Some of them. I was wrong about the wall."', '"I know," he says. "They have been to see me about the wall." It is the first time that you have seen him laugh. It is rather a shock; it takes up all of his face. "I left it as it was," he says. "I told them that it had been a very good man who did it"', { stress: -6, dignitas: 2 }),
          o('you', '"They were what you would have said."', 'He looks at the water. "No," he says, "I would have been much shorter." But he takes your arm, the rest of the way, going down the steps. On the ship you find that he has put something in with your papers. It is a child\'s reed whistle. It has been mended, not very well', { stress: -5, influence: 2 }),
          o('girl', 'Whistle.', 'You had not planned it. It comes out rather breathy, just the two notes. He does not turn his head. Then he does it as well, and he has got it, he has got it quite right, and all down the mole the children stop jumping and look round to see who wants them', { stress: -7 }),
        ] }) },
    ],
  },
  {
    id: 'hospes', for: 'staff', scenes: [
      { title: 'The Best Room', place: 'room', beat: (p) => ({
        text: `They have been told to give you a room, and they have given you the best one. You can see where the bed was that has been taken out, and the marks on the wall where somebody has measured a child. The family is in the kitchen, all seven of them. ${p.woman} has the keys at her belt, and shows you the window, the jug and the hook.\n\n${p.old}, in the corner, does not get up. He is her father. He says something, not loudly. "He says that you are welcome," says ${p.woman}. She has gone red.`,
        opts: [
          o('small', 'Say that it is too big for you, and take the one with the onions.', `There is a great argument, all of it in ${p.tongue}. You win it by sitting down on the onions. You sleep under them for a year. For the rest of your life there will be times when you smell an onion, and are perfectly happy, and cannot think why`, { stress: -3, popularity: 2, health: -1 }),
          o('thank', 'Thank her for it, and pay a month ahead.', 'Nobody has paid before. She puts the money on the table, and they all come and look at it. She asks if it is for something. She counts it twice, puts half of it in a jar, and gives you back a small coin, for you had not had the use of the donkey', { money: -120, popularity: 1, stress: -2 }),
          o('learn', '"What did he say really?"', `She thinks about it. "He says," she tells you, "that the last one had bigger feet." It is not what he said either. But it is a good deal nearer; and in the corner something has happened to the old man's moustache`, { stress: -3 }),
        ] }) },
      { title: 'Where the Bed Was', place: 'room', beat: (p) => ({
        text: `${p.boy} is fifteen, and he is always in the door. He wants to hold the sword. He wants to know what one eats, and whether it is true about the pay. He has cut a strap for himself, and walks up and down in the yard with a rake.\n\nTonight ${p.old} has said more than you have ever heard him say. ${p.woman} tells it you, drying a dish. He had a brother. There was a year when your people came, a long time ago. The brother had stood in that yard, just there, with a rake; he was fifteen. "He did not have anything else," she says. "My father would like you to know that it was only a rake."`,
        opts: [
          o('sorry', 'Go and sit down by the old man.', `You sit down. There is nothing to say, and you have not the words for it in ${p.tongue}. By and by he moves his cup, a very little way, along the bench, until it is about halfway between you. It is the worst wine you have ever tasted. You sit there until the lamp goes`, { stress: 1, popularity: 2 }),
          o('boy', 'Take the rake out of the boy\'s hands, and tell him about the pay.', 'You tell him all of it: the pay, and what they stop out of it, for boots, for burial. You tell him about feet. You tell him about a man called Fronto. He is quiet for some time. "But you went," he says. You have been trying to think of an answer to that since you were eighteen', { stress: 2 }),
          o('duty', 'Say that it was a long time ago.', '"Yes," she says. She goes on with the dish. "He says so too. He says that it was the day before the market"', { stress: 4 }),
        ] }) },
      { title: 'Forty Bushels', place: 'yard', beat: (p) => ({
        text: `It is a requisition. It is quite lawful; you drew it up yourself, last week, at a long table, for the whole district, so many bushels to a hearth. You had not thought about it since. Now there is an optio in the yard with a cart. He salutes you. He has a list, and on it, in your own handwriting, there is this house.\n\nForty bushels. They have fifty-one. The seven of them are standing along the wall. They are not looking at the optio at all, they are looking at you, and you have never felt so tall.`,
        opts: [
          o('buy', 'Buy forty in the market, and load that.', 'It costs a good deal, for the whole army is buying. The optio signs for it without a flicker. He has a very wooden face. "There are thirty more houses down this road, sir," he says, picking up the reins. "Will you be living in those as well?"', { money: -500, stress: 1, popularity: 2 }),
          o('table', 'Send back the cart, and go and change the list.', `You are at the long table until past midnight. It can be done; it is only arithmetic; you take it off the hearths, and put it on the three big estates, one of which is a friend's of ${p.chief}. There are words about it in the morning. Some of them are words that you had not known he used`, { influence: -3, popularity: 5, stress: 3 }),
          o('take', 'Help to load it.', `You do that much. You carry them out yourself, one and one, and ${p.boy} carries the other end, for the sacks are heavy. Eleven stay on the floor. That night there is a plate at your place, the same as always, with the same on it. You look along the table, and see that yours is the only one which is the same`, { stress: 7, dignitas: 1 }),
        ] }) },
      { title: 'The Marks on the Wall', place: 'room', beat: (p) => ({
        text: `They have put the bed back already, in their minds; you can see them seeing it there. Your bag is packed. ${p.boy} has grown a hand since you came. There is a new mark for him, by the door.\n\n${p.old} is on his feet. You had never known that he could. He has come across the kitchen by himself, holding on to things, and he has the charcoal in his hand. He takes you by the shoulder, turns you round, and pushes you up against the wall, quite hard, with your heels against it.`,
        opts: [
          o('stand', 'Stand up straight.', `You hear it go scrape, over your head. He writes something beside it. Everybody comes to look. You are between an aunt, and a cousin who went to sea. "What does it say?" you ask. ${p.woman} reads it. "It says, The one with the feet," she says`, { stress: -8, popularity: 1 }),
          o('cheat', 'Go up a little on your toes.', `He puts his hand on the top of your head, and pushes you down. They laugh so much that ${p.woman} has to hold on to the table. You never find out what he wrote. But you were in that part of the world again, once, years after, and you asked the way; and a man said, "Oh, are you him that stood on his toes?"`, { stress: -8 }),
          o('him', 'Then take the charcoal, and do him.', `He stands there. He is quite a small man. He lifts his chin up for it, like a boy. When you have done it he turns to look, and he puts his finger on the mark, and moves it down, and down, to another a long way under it, at the height of a rake. He stands there a while. Then he goes and sits down, and moves his cup along`, { stress: -6, dignitas: 1 }),
        ] }) },
    ],
  },
];
