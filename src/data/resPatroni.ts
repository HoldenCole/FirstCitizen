// The thing that each man has on his mind. A great man whom you visit is not a list of remarks: he is the one with the
// brother and the plates, or the one with the drains, and he goes on being that one. Each matter is dealt once to one man
// (engine/res.ts), begins the first time he talks to you, and goes on over years to an end that knows what you said to him.
// Nothing here may be untrue of a real man of the lists: no office, no named kinsman, no date.
import type { Grant } from './voices';

/** Your words, his answer, what he thinks of you for it, and what follows. */
export type Said = [you: string, he: string, op: number, grant?: Grant];
/** What the later scenes may look back to. */
export interface Was {
  /** what you answered in that scene (0, 1, 2); -1 if the scene never took place */
  d: (stage: number) => number;
  /** whether he liked it */
  ok: (stage: number) => boolean;
  he: string;
  /** his age when he says it */
  age?: number;
}
export interface ResStage {
  /** an older talk that is this matter's beginning (data/talk.ts TOPICS): its words and its answers */
  topic?: string;
  /** which of its openings, where it has four */
  as?: 'blunt' | 'smooth' | 'kind' | 'grave';
  open?: (w: Was) => string;
  ans?: (w: Was) => Said[];
  /** and what he asks at the end of it (data/talk.ts ASKS) */
  ask?: string;
}
export interface Res {
  id: string;
  /** the years in which a man could have it on his mind */
  from?: number; to?: number;
  /** only for a man who has not been consul; only for one of an old house; only for a man past this age */
  need?: 'unconsular' | 'noble' | 'old' | 'peer'; // peer: a boy when the player was one
  /** it gives him a brother: not for the men of history, whose brothers are known */
  kin?: 1;
  stages: ResStage[];
  /** said in passing, after an errand */
  aside: string[];
}

export const RES_PATRONI: Res[] = [
  { id: 'plates', kin: 1, stages: [
    { topic: 'a_brother' },
    { open: (w) => (w.d(0) === 0 && w.ok(0)
      ? 'There is a basket in the hall with straw in it. "He brings the plates," he says, "and he takes them home again. Every month. I offered him the cupboard. He says that he had rather carry them." He lifts the straw, and puts it back. "He counts them before he goes. He does it where I can see him. I have begun to count the dishes, where he can see me."'
      : '"He has bought new dishes," he says, before you have sat down. "My brother. I have seen them. They have a blue rim. Our mother could not be in a room with blue." He walks to the end of the hall and back. "Either he has forgotten that, and he is a stone. Or he has not forgotten it, and they were bought for me to hear of."'),
    ans: (w) => (w.d(0) === 0 && w.ok(0) ? [
      ['"Count them together. It would save time."', '"Aloud?" he says. He thinks about it. "She used to make us count them aloud. When we had washed them. We were six and eight." He goes on looking at the basket.', 5],
      ['"Give him the dishes to carry home as well. See what he does."', '"He would send them back." "And then?" "And then I should send them again," he says slowly. You can see him begin to look forward to it.', 4],
      ['"It is only crockery."', '"It is not crockery," he says. "It is Samian." He puts the straw straight, and does not say any more about it that day.', -3],
    ] : [
      ['"Then he thinks of you when he buys dishes. It is a start."', '"Hm," he says. He says it again at the door. When you look back he is standing in the hall with one of the old dishes, holding it up to the light.', 5],
      ['"Buy blue plates."', 'He laughs until he has to sit down. He does not buy them, but he tells the story to eleven people, and one of them is certain to tell his brother.', 4],
      ['"Are you sure that it was he who bought them, and not his wife?"', '"His wife," he says. It is plain that in all these years he has not once thought of her. "Is she well, do you know? She was a nice girl."', 6],
    ]) },
    { open: (w) => (w.d(0) === 0 && w.ok(0) || w.d(1) === 2 && w.ok(1)
      ? 'He gives you dinner himself, on a good plate, out of a good dish. "Look at it," he says. "The whole service. He died on the fourth day before the Ides, and his heir sent them round the same evening, in the basket. There was a tablet in the straw. It said: twenty-three. One is broken. You were there." He turns his own plate round by the rim. "I should have thought that I would be pleased."'
      : 'The dishes are standing on the table, all of them, in a row. "He is dead," he says. "Eight days ago. I heard it from the man who sells us crockery. I went, and I stood at the back, and his boy knew who I was, and came down the whole length of the street to bring me to the front." He moves one of the dishes a little. "He has left me the plates. What did he want to do that for?"'),
    ans: () => [
      ['"Give the whole of it to his boy."', '"Yes," he says at once. Then he says, "I shall tell him about the blue rim." He sends them round that same night, and goes with them, walking beside the cart.', 7, 'calm'],
      ['"He wanted you to have to think about him at dinner."', '"Then he has got what he wanted," he says. "He generally did." He asks you to stay. He has you served from every dish, one after another, and tells you which of them had what in it in their mother\'s time.', 6],
      ['Say nothing, and eat what is on the plate.', 'He eats too. It is a plain dinner, beans and a bit of bacon. When it is done he picks up both plates himself and carries them out, and you hear him washing them, and counting.', 8],
    ] }],
    aside: ['"Has my brother been seen about?" he adds, as if it were nothing.', '"I had eggs this morning," he says. "In a dish."', '"You have a brother?" he says. "No? Then you will not know what I am talking about."'] },

  { id: 'tomb', need: 'old', stages: [
    { topic: 'a_tomb' },
    { open: (w) => (w.d(0) === 0 && w.ok(0)
      ? '"I have put my brother on it," he says. "On the stone. Now the mason tells me that the line is too long, and that I must lose a letter or an office. He was quite reasonable about it. He asked me which of the offices I had enjoyed the least."'
      : w.d(0) === 1 && w.ok(0) ? '"I went out to look at the empty space," he says. "On the tomb. A dog had been there. I stood and tried to think of something that I might still do, and I could think of eleven things, and I was cold, and I came home. The mason says that he charges for a space as if it were letters."'
        : '"They have finished the tomb," he says. "It looks well from the road. I sat down on the step of it, and a pedlar came and sat beside me, and asked if I had known the man. I said slightly. He said that it was a good deal of stone for slightly."'),
    ans: (w) => [
      [w.d(0) === 0 && w.ok(0) ? '"Lose the quaestorship. Everybody has had it."' : '"What would you have told him, if you had known the man well?"', w.d(0) === 0 && w.ok(0) ? '"I spent a year counting sheepskins," he says. "Yes. Let it go." It is a load off his mind, and he walks you to the corner himself.' : '"That he was always in time," he says, after a while. "And that he did not like many people. And that he had wished to." He is surprised at himself, and gives you some more wine.', 6],
      ['"You go there very often, for a man who is well."', '"It is quiet," he says. "And nobody there wants a letter written." But he does not go in the next month, or the month after. His wife sends you a jar of quinces, and no reason with it.', 5],
      ['"In a hundred years nobody will read it."', '"In a hundred years," he says, "somebody will be keeping goats in it. I know that. I should like them to be well-built goats." He is not as angry as he looks.', 1],
    ] },
    { open: () => '"Come and see something," he says, and takes you out along the road in his own litter, an hour, and hardly speaks. It is a small square tomb of grey stone with a door. On the step an old woman is selling chickpeas. "I found her there in the winter, out of the wind," he says. "The steward wished to have her moved. She has been here every day since. She sweeps it. I have asked the priests, and there is nothing against it until I am in there." He looks at her with great satisfaction. "What do you say?"',
    ans: () => [
      ['Buy some chickpeas.', 'He buys some also. The two of you stand and eat them in front of his name. "Not enough salt," he says to her. "You have said so before," says the old woman. "It is the way you like them."', 8, 'calm'],
      ['"Put her in the will. Let her stay when you are inside."', '"I have," he says. "It is the only clause that my heir has asked about." You ride home. He sleeps for part of the way, with his mouth open, like a man with nothing on his mind.', 7],
      ['"The family will not like it."', '"They will be alive," he says, "and will have to put up with a good many things." He says it quite kindly. You think that he is saying it to somebody else.', 2],
    ] }],
    aside: ['"I pass my own tomb on the way to the farm," he says. "One gets used to it. One nods."', '"The mason is dead," he tells you. "I had not expected that."', '"It has a lizard now," he says. You know at once what he is speaking of.'] },

  { id: 'portrait', need: 'old', stages: [
    { topic: 'a_portrait' },
    { open: (w) => `The head is on a pillar by the door, in marble. ${w.d(0) === 1 && w.ok(0) ? 'The chin has gone. Something about it is still not right.' : 'It has kept its chin.'} "People speak to it," he says. "They come in out of the sun and cannot see, and they say good morning to it, and then they see me, and I get what is left. My steward asked it for his orders. I was standing behind him. Do you know, he stood up straighter for it than he does for me?"`,
    ans: () => [
      ['"Let it receive the callers, then, and go to the baths."', 'He does. He tries it for a whole morning: he sits behind a curtain, and hears two men tell the marble what they would never have told him. He repeats it all to you in a whisper, delighted.', 6],
      ['"It never interrupts them. That is all it is."', 'He opens his mouth, and shuts it again. For the rest of the visit he lets you finish every sentence, and you can see what it costs him.', 4],
      ['"It does look more like you than you do."', '"That is what I am afraid of," he says. He goes and stands beside it, and puts up his chin.', 2],
    ] },
    { open: () => 'The pillar is empty. "My grandson pulled it down," he says. "He is three. He was trying to give it a drink." The head is on a cushion on the floor, with the nose off, and it is more like him than it has ever been. "The man says that he can put a new one on, in better stone," he says. "He has brought some with him to try. I have been sitting here all morning looking at noses." He holds one out to you on the palm of his hand.',
    ans: () => [
      ['"Leave it off. Now you could pass for a Greek philosopher."', '"Or a boxer," he says, and looks at it with new respect. It goes back on the pillar as it is. Nobody says good morning to it any more; they say, "What happened?" and he tells them.', 7, 'calm'],
      ['Take the nose, and put it to the face, and look at him, and then take it away.', '"No?" he says. "No," you say. He throws it out of the window into the pool, and the two of you listen to it go in.', 8],
      ['"The boy ought to be told whose face he broke."', 'He has the child brought. The child looks at the head, and looks at the old man, and puts a finger on the place in the middle of each. "Grandfather," he says, to the one with the nose. It seems to settle it.', 7],
    ] }],
    aside: ['He turns his profile to you as he says it. He has done that ever since the sculptor.', '"You have a good plain face," he says. "Do not let anybody do anything about it."', '"Marble is cold," he tells you. "One would not think that it would matter."'] },

  { id: 'view', stages: [
    { topic: 'a_noise', ask: 'judge' },
    { open: (w) => (w.d(0) === 0 && w.ok(0)
      ? 'He takes you up a ladder. On his own roof there are two chairs. "He has the one that faces the mountain," he says. "It was his idea. We shout across. I have learned the whole of Reate from him, and who married whom. He keeps bees on his. I have lived in this house all this time, and did not know that I had a roof."'
      : w.d(0) === 1 && w.ok(0) ? '"I have won!" he shouts, though it is quite quiet now. "He is to take down four feet of it. The judge came and stood in my court and said that it was dark. It was raining at the time." He is silent. "He came round himself to tell me when the men would begin," he says. "He brought honey. He asked if the noise would trouble me."'
        : '"He has finished," he says. "You hear? Nothing. And in the evening they carry chairs up there, he and his wife, and sit, and I can hear them saying nothing to each other, for hours. I did not mind the hammers half so much."'),
    ans: (w) => [
      [w.d(0) === 0 && w.ok(0) ? '"What does one see, if one looks the other way?"' : '"Have you ever been up there?"', w.d(0) === 0 && w.ok(0) ? '"Rome," he says. "I do not look that way until the evening. One gets it all day." He gives you the chair that faces the mountain, which is not his to give.' : '"He has asked me," he says. "Twice. I said that I had a bad knee." He bends the knee, and looks at it. "It is quite a good knee," he says.', 6],
      ['"Plant a tall tree."', '"I am not a young man," he says. "How tall?" He plants three. They are as high as your belt, and he measures them on the first of every month.', 4],
      ['"A man should keep to his own side of a wall."', '"I have done that," he says. "I am not sure that there was anything on it."', -1],
    ] },
    { open: () => 'There is a black cloth on the neighbour\'s door. "I went over," he says. "I went up. She asked me to; she said that he had left a chair up there, and that it ought to be sat in by somebody who would be rude about it." He pours for you both. "It is a perfectly good view. There is a hill, and there is some haze. I had made it a great deal better than that, down here. I sat until it was dark. Do you know what one can see from up there? One can see straight down into my court. He could see me the whole time. Every night. He never said."',
    ans: () => [
      ['"What did he see?"', '"A man listening," he says. He gets up and shuts the door to the court, and thinks better of it, and opens it again. He has asked the widow to dinner, on the ground floor, and wishes to know what one gives to people from Reate.', 8],
      ['"Then he had the better view."', 'He looks at you so long that you think you have offended him. "That," he says, "is a very handsome thing to say about my court." He has the chair brought down, and nobody else is ever given it.', 7],
      ['"Will she sell?"', '"I have not asked," he says, "and nor will you." He says it without heat. But you notice that you are shown out by the slave.', -3],
    ] }],
    aside: ['He stops in the middle of it to listen to the wall.', '"Clear today," he says. "One will see the mountain. If one is up there."', '"My neighbour says so, too," he adds. A year ago he would not have said it.'] },

  { id: 'figs', from: -148, need: 'old', stages: [
    { topic: 'a_doctor', ask: 'dinner' },
    { open: () => '"This one is an Egyptian," he says in the doorway. "He has thrown out the walking, and he has thrown out the figs, and I am to have lettuce, and be read to. I have been read to since the third hour. It is a book about bees." There is a fig in his left hand, and he sees you see it. "It is not mine," he says.',
    ans: (w) => [
      ['"Then you had better give it to me."', 'He gives it to you. You eat it. It is an excellent fig, and he watches every bit of it go down. "What was it like?" he says. You tell him in detail. He says that it has done him more good than the lettuce.', 6],
      [w.d(0) === 1 ? '"And the pain? The one that comes in the night?"' : '"What is it that they are all looking for?"', '"Oh, they do not find it," he says. "I ask them to look, and they look somewhere else, and tell me what they have found there. It is quite well, thank you. It comes at about the time that the carts stop." He eats the fig after all.', 6],
      ['"My cook swears by cabbage. Cato did, and he saw eighty-five."', '"Cato," he says, "had a wife and a son die on that cabbage. I looked it up." It is the first time that you have seen him cheerful about the matter.', 3],
    ] },
    { open: () => 'He is in bed, in the big room, with a fig tree in a pot at the foot of it. There is no doctor in the house. "I have paid them off," he says. "All five. I got them in here together, and asked them what I had. They were at it until the lamps were lit. The Egyptian struck the one from Cos. I have not laughed so much since I was a boy, and it hurt, and after that they all agreed about where it was." He is a very bad colour. "Pick me one," he says. "That one, at the back. It has been ready since yesterday."',
    ans: () => [
      ['Pick it for him.', 'He eats it slowly, with the skin on. "Now ask me what it was like," he says. You ask him. He tells you in detail. You go there every day, and there is one fig fewer each time, and he has counted how many there are. On the day that the tree is bare he is up, and in a bad temper. "I had reckoned on going with the last one," he says. "Now what am I to eat?"', 9, 'calm'],
      ['Pick two.', '"That is the way," he says. You eat them without talking. When you go he says that he hopes you will come tomorrow, and that he hopes he will be there to see it. He is. By the time that the tree is bare he is walking round it. None of the five can explain this, and each of them sends in his bill.', 9],
      ['"What did they say that it was?"', '"They said it in Greek," he says. "It is a much longer word than I had thought it would be. I have forgotten it. Pick me the fig." It turns out that one can live for a long time with a word like that.', 5],
    ] }],
    aside: ['He puts something quickly into his sleeve. It leaves a seed on his chin.', '"I am to breathe through the left side," he says. "Until the Ides."', '"Do I look yellow to you?" he asks. You say that he does not. He seems a little let down.'] },

  { id: 'river', stages: [
    { topic: 'a_slave', as: 'grave', ask: 'slave' },
    { open: () => '"He goes every day," he says. "The man that I freed. You asked, or somebody did. I had him followed. I am ashamed of it, but I did. He walks down to the bridge and he stands there until noon, and then he buys a sausage and goes home. He has a room by the cattle market. He has bought a bird." He turns his ring round. "I went by, yesterday, in the litter, and I told them to stop, and then I told them to go on."',
    ans: () => [
      ['"Get out of the litter next time."', '"And say what?" "Nothing. Look at the river." He says that he does not see how that could be done, a man in his position. But he asks you what time of day it is that the barges come up.', 7],
      ['"What sort of bird?"', '"A jackdaw," he says. "It says my name. My man heard it. He has taught it to say my name, and then a word that my man would not repeat to me." He is trying to be offended. It will not come.', 6],
      ['"He is a free man. Leave him be."', '"Yes," he says. "It is only that I had thought the thing I gave him was larger than that. I had thought that he would do something with it." He looks at his hands. "I suppose that he is."', 4],
    ] },
    { open: (w) => `"Do you want a jackdaw?" he says. It is in the court, on the back of a chair, and it looks at you with one eye and says his name, and then the other word, very clearly. "He left it to me," he says. "And eleven denarii, and the lease of the room. ${w.d(1) === 0 ? 'I had been going down there, after what you said. Two or three times in a month. We stood. He never asked me why I had come. On the last day he said that the water was lower than last year, and I said yes, it was.' : 'I never did get out of the litter. He had left word with the landlord that if a gentleman in a litter should ask, he was to be told that the best time was before noon.'}"`,
    ans: () => [
      ['"Keep the bird. Learn to answer it."', 'He keeps it. When you come again it says his name, and he says the other word, very gravely, in the voice he keeps for the Senate; and then the bird has nothing to say, and he goes away satisfied.', 8, 'calm'],
      ['"Go down tomorrow, and see how low it is."', 'He goes. You go with him. It is low. There is a barge with bricks, and a dead branch, and a boy fishing. "What did he see in it?" he says after an hour. After another hour he says, "Oh."', 9],
      ['"I would let it go."', 'He opens the cage. The bird walks out, and goes round the court, and gets up on the chair again, and says his name. "There," he says. "I did that once, too, and look what came of it."', 6],
    ] }],
    aside: ['"What does one do on a bridge, do you suppose?" he says. "When one is not crossing it?"', 'Something in the next room says his name, in his own voice. He pretends that he has not heard it.', '"I ought to have asked," he says, and does not say whom, or what.'] },

  { id: 'dream', stages: [
    { topic: 'a_dream', ask: 'gods' },
    { open: () => '"It came back," he says, and draws you behind the pillar. "The dream. The same steps, the same crowd, no toga. And this time I had the sense to listen. I woke, and I had a line of it. I had it in my hand like a fish. I called for a light, and I said it to the boy, and he wrote it down." He gives you the tablet. It says: IT IS NOT THE GEESE, CITIZENS, IT IS THE POND. "Well?" he says.',
    ans: () => [
      ['"It is very good. It is true of almost everything."', '"That is what I feel!" he says. He uses it that same month, in a debate about the harbour dues, and sits down in a deep silence. Three men tell him afterwards that they had never seen it in that light.', 7],
      ['"Is it possible that the boy cannot spell?"', 'They have the boy in. He is quite certain. He says that the master said it twice, and wept. He asks if he may keep the tablet, when it is done with.', 4],
      ['"I should go back to sleep, and ask them which pond."', '"I have tried," he says. "I had a cheese for supper on purpose. I dreamed that I was being weighed."', 5],
    ] },
    { open: () => 'He has you sit down, and then he gets up and stands in front of you as if you were a crowd. "I have made the speech," he says. "Yesterday, in the Forum. I had my notes, and I looked down, and they were for another day. I had nothing at all. It was exactly like it. I was so sure of what it was that I looked to see whether I was dressed. And I thought: well, in the other one they do not mind. So I told them about my father\'s mill." He sits down rather suddenly. "I do not know how long it was. They listened. A man was crying. I cannot remember one word."',
    ans: () => [
      ['"I was there. I can tell you what you said."', 'You tell him, as nearly as you can: the wheel, the boy asleep on the sacks, the year when the water failed. He listens with his mouth a little open. "That is good," he says. "Who was he?"', 9, 'dig'],
      ['"Then it is over. You will not have it again."', 'You are right, and he is sorry. "I look for it," he tells you, a year later. "I go to bed early. I have dreams about drains, now, like anyone else."', 6],
      ['"Was the pond in it?"', '"It was a mill," he says with dignity. "Naturally there was a pond." And then you both hear it, and he holds on to the table.', 8],
    ] }],
    aside: ['"I slept," he says. "Nothing. Eight hours of nothing. It is very disappointing."', '"Somebody once said that it was the pond," he remarks. "I forget what about."', '"You were in it, last night," he tells you. "You had a small part."'] },

  { id: 'wine', stages: [
    { topic: 'a_wine' },
    { open: (w) => `There are four cups on the table, with a chalk mark by each. "One of these is mine," he says. "The others I paid for. I have had the whole street through here since noon, and not one of them has got it right, and the baker is asleep in my study. ${w.d(0) === 0 ? 'You are the one who tells the truth. I have been saving you up.' : 'You were very careful, last time. I should like you to be less careful.'} Which is it?"`,
    ans: () => [
      ['Drink all four, and point to the one that you like best.', '"That is the dear one," he says. His face falls, and then he looks again at the chalk. "No. No! I moved it. That is mine!" He embraces you, and wakes the baker to tell him.', 8],
      ['Drink all four, and point to the worst.', '"Yes," he says at once, with a kind of pride. "One would know it anywhere, would one not?" He has it put in better jars, and gives it to people of whom he is not fond.', 5],
      ['"They are all the same wine."', 'He looks at the four cups, and at his steward, and the steward looks at the floor. It is the best thing that anyone has done for him that year. He gets back eleven jars.', 9, 'owe'],
    ] },
    { open: () => 'He does not offer you anything. "They are up," he says. "The vines. All of them. There was a frost on the night after the Cerealia, and my man wrote to me in the morning, and he said that he had walked up and down with a torch all night, he and his wife and the children. With torches. To keep them warm. Two hundred vines." He clears his throat. "I had told him last year that he was a fool with them, and that he had no nose." There is one jar on the floor by the wall, with the seal still on it. "That is what there is," he says.',
    ans: () => [
      ['"Do not open it. Plant again."', '"One waits five years for a vine," he says. He counts something up on his fingers, twice. That autumn he sends you a stick with some roots on it and a label, in case you have a wall that faces south.', 7],
      ['"Send it to the man with the torches."', 'He gets up at once and ties the label on himself. You hear what came of it: they drank it, all of them, the children too, in the yard. The man wrote back that in his opinion it wanted another year.', 9, 'calm'],
      ['"Open it."', 'You drink it between you, the two of you, that same night, out of the good cups. It is dreadful. Neither of you says so, and neither of you leaves a drop.', 8],
    ] }],
    aside: ['"It wants another year," he says. You are not sure whether he means the wine.', 'There is a smell of must in the house, and he has purple thumbs, and does not refer to either.', '"What did you drink there?" he asks. He always asks. "Ah," he says, with pity.'] },

  { id: 'drains', stages: [
    { open: () => 'He meets you in the street, which he never does, and he is wearing boots. "Do not go in," he says. "It is the drains. My grandfather had them laid, and he did not tell anybody where. He was a secretive man. It comes up in the dining room. It came up at the feet of a consular, and he was very good about it, he lifted them." He has a stick in his hand with a mark on it. "I have had four men in," he says. "Each of them has dug where he liked."',
    ans: () => [
      ['"Ask the oldest slave in the house."', 'It is a deaf man of eighty who sits by the stove. They shout at him. He gets up, goes out to the court, takes six steps, and spits. They dig there, and there it is. "He says that he has been waiting for somebody to ask him since I was a boy," your host tells you.', 7],
      ['"Follow the water. Pour in some dye, and see where it goes."', 'He pours in a whole jar of red. It comes out in the fountain of the college of augurs. It takes him a month to write all the letters, and he has never enjoyed anything so much.', 5],
      ['"Sell the house."', '"With that in it?" he says. "I should have to tell them." You had not thought of that, and he sees that you had not.', -2],
    ] },
    { open: () => '"I have been down there," he says. He looks round for his wife. "Myself. With a lamp, in an old tunic. It goes on for a mile, did you know? It is all stone, every bit of it, and dry on the one side, and somebody has cut a number on every arch. Not my grandfather. Long before that. Kings! And I thought: there is not one man in the House who could tell you that this is here. We stand on it and make speeches." His eyes are shining. "There was a light, a long way down," he says. "It was a man with a shovel. We talked for an hour."',
    ans: () => [
      ['"What did he say?"', '"He said that people throw everything into it," he tells you, "and that it always gets through. He said that it was the only thing in Rome of which he could say so." He has written it down. You find that you remember it yourself.', 7],
      ['"Move a vote of money for the man."', 'He does it. He speaks for a whole hour about the ninth arch, in the Senate, and they are so astonished that they pass it. There are eleven men with shovels now. One of them has your friend\'s old boots.', 7, 'dig'],
      ['"I should not tell that at dinner."', '"I did," he says. "I told it at my own. They put down their spoons." He sighs. "I thought that they would want to see it."', 1],
    ] },
    { open: () => 'The porter says that the master is below. You wait in the court beside a hole with a ladder in it. After a time a lamp comes up, and a hat, and your old friend, a good deal thinner, and wet to the thigh. "They have offered me a statue," he says. He sits down on the edge with his legs in the hole. "On the Sacred Way. For my services. I said, which services? It seems that it is the drains. After all the rest of it." He wrings out his hem. "I told them that I should prefer an arch. They thought that I had gone mad with pride. I had to explain to them which one."',
    ans: () => [
      ['"The ninth?"', '"You remembered," he says. It is cut there now, on the inside, at the height of a man\'s eyes: his name, and under it a smaller one, which is that of a man with a shovel. You have seen it. Very few people have.', 9, 'calm'],
      ['"Take the statue. Nobody will ever see the arch."', '"That is what they said about the drains," he says. He takes the statue in the end, to be polite. It has boots on. Strangers think that he must have been a general.', 7],
      ['"What does your wife say?"', '"She says that she had always known I would come to something," he says, "and that I am to leave it at the door." He takes off his boots.', 7],
    ] }],
    aside: ['"Do you smell anything?" he says suddenly, and stands quite still.', '"All this goes somewhere, you know," he says, looking at the rain in the gutter.', '"Which street was that in?" he asks you. "Ah. Fourth arch."'] },

  { id: 'consulship', from: -210, to: -50, need: 'unconsular', stages: [
    { open: () => '"They want me to stand for the consulship," he says. "I say no to them. I say it every day. What should I do with it? I have my trees." He leads you to the window to see the trees. "A man must be a fool," he says. "All that shaking of hands. I have said no to a great many people. Whom have you heard speak of it?"',
    ans: () => [
      ['"Nobody. I am sorry."', '"No," he says. "Well. That is because I have told them not to." He is silent for some time, and it is not about the trees.', -4],
      ['"Everybody. They say that you will not have it."', '"They say that?" he cries. "Who says it? Did they seem sorry?" You are made to stay to supper, and he comes back to it at every course.', 7],
      ['"Do you want it?"', '"I have told you," he says. He looks out at the trees. "One would only like to have been asked by the right people," he says. "It is so hard to know which ones they are."', 6],
    ], ask: 'advice' },
    { open: () => 'You come upon him in the back court, alone, in a toga so white that it hurts the eyes. He turns round, and he has gone red down to the neck. "It is an old one," he says. "I had it chalked. For the moths. I was seeing whether there were moths." In the shade behind him there is a slave with a list of names in his hand, and it is a long list, and somebody has already gone through the first half.',
    ans: () => [
      ['"It is a very good fit, for an old one."', '"Do you think so? Across the shoulders?" He walks up and down for you. "One would not do it, of course," he says. "It is only that one would not look a fool. If one did."', 6],
      ['"I will go through the second half of the list with you."', 'He sits down on the edge of the well. Then he makes room for you on it. You are there until the light goes, you and he and the slave, over tribe after tribe, and he has it all by heart, down to their gout.', 8, 'know'],
      ['"You will tear it if you try to run in it."', '"I am not running," he says. "I am standing still." It is quite true. It has been true for years, and you can see him hear it.', 1],
    ] },
    { open: (w) => `"I have done it," he says. "I gave in my name. ${w.d(1) === 1 ? 'I had our list with me. ' : ''}I stood there on the Campus from dawn, in that thing, and it came to the centuries, and I lost. By a great deal." You begin to say something. "No, no," he says. "Listen to me. I went home. I slept until noon. I got up and I went and looked at my trees, and do you know, they are really very fine trees? I had not seen them. I had been telling people about them for ten years, and I was always looking over the top of them at the road."`,
    ans: () => [
      ['"What is that one?"', '"I have no idea!" he says with joy. He sends for the gardener. By the evening you both know the names of eleven sorts of pear, and he has not once asked you what they are saying in the Forum.', 9, 'calm'],
      ['"Will you stand again next year?"', '"No," he says. You wait. "No," he says again, and it is quite a different word from the one that he used to use. He gives you a pear.', 7],
      ['"You ought to have stood ten years ago."', '"I was afraid that they would say no," he says. "And they did, and here I am. I wish that somebody had told me it was only that."', 4],
    ] }],
    aside: ['"I hear that there is some talk of the consulship," he says. "Not mine! No, no. In general."', '"One would have to get up so early," he says, apropos of nothing.', 'He looks over your shoulder toward the road as he says it.'] },

  { id: 'book', from: -190, to: -19, need: 'old', stages: [
    { open: () => 'There are rolls all over the floor, and he is standing among them on the only clear tile. "I am writing down my war," he says. "The summer that I was in Spain, on the staff. I have done nine books, and we have not left the harbour. One has to explain the harbour." He picks up a roll, and it opens and runs away across the room. "My secretary says that it is very full," he says.',
    ans: () => [
      ['"What happened in Spain?"', '"A man called Rufus was killed," he says, "quite near to me. And it was hot." He stops. "That is not nine books, is it?" he says.', 7],
      ['"Read me some."', 'He reads you the harbour. It gets dark. Somebody brings lamps. When he looks up he is so happy that you do not regret it until you try to stand.', 6],
      ['"Leave out the harbour."', '"But then nobody will know where the ships were!" he says. You ask if anybody has asked. He gives you a look of real dislike.', -3],
    ] },
    { open: () => 'The floor is clear. There are three rolls on the table, in a row. "I have cut it," he says. "I took out the harbour. Then I took out what I said to the general, as I did not say it. I had only thought of it on the way home. When that was gone the general had to go. Then there was a battle, and I went to find out where I had been standing in it, and I was not. I was with the mules." He squares the ends of the rolls. "Do you know that I have told it at dinner for twenty years? I could see it. I can still see it now. The dust, and everything."',
    ans: () => [
      ['"Then write about the mules."', '"Nobody has ever written about the mules," he says slowly. He takes hold of your arm, and it hurts. "There was one called Senator," he says.', 9],
      ['"Leave the battle in. Who is alive to say that you were not?"', '"One," he says. "He was with the mules, too. He comes here every year at the Saturnalia, and he listens to me tell it, and he has never said a word." He looks into his cup. "He eats a good deal," he says.', 3],
      ['"Everybody was with the mules, somewhere."', 'He thinks about that. "I should like to put that at the beginning," he says. "May I? I would say that a friend had said it."', 7],
    ] },
    { open: (w) => `He gives it to you himself. It is one roll, and it is as thin as a finger. "It is done," he says. "A copy for you. Do not read it now." You read it on the way home. ${w.d(1) === 0 ? 'It is about a mule called Senator, who would not cross a bridge, and four men who could not make him; and while they were pulling at him a man called Rufus walked over by himself to see what was wrong with it.' : 'It says that it was hot, and what they had to eat, and that a man called Rufus went to look at a bridge, and that they had been going to play dice with him that evening.'} That is all. There is no general in it. At the end he has put the name of Rufus's town, in case anybody there should wonder.`,
    ans: () => [
      ['Go back and tell him that it is the best thing he has done.', '"It took me thirty years to make it as short as that," he says. "And they will say that it is short." They do. It is copied more than any of the long ones.', 9, 'dig'],
      ['Send it to the town.', 'You do not tell him. In the spring he has a letter, badly spelled, from a woman of seventy. He keeps it in his bosom, and touches it now and then when other people are talking. He never asks you how she came by the book.', 9],
      ['Ask him what became of the harbour.', '"It is in the cellar," he says. "All nine books of it. My steward uses it for fish." He seems to feel that nothing has been wasted.', 6],
    ] }],
    aside: ['"I must put that in," he says. "No," he says, a moment afterwards. "I must not."', '"Would you call it a hill or a rise?" he asks you. "It does not matter. I have cut it."', 'There is ink on his nose, and nobody in the house has had the courage.'] },

  { id: 'lawsuit', stages: [
    { open: () => '"I have won a stage of it," he says, and rubs his hands. "The wall. My father brought the action against the man\'s father. It is older than I am. They have the wrong name for the field, you see, in the second paper, and we say that it is no paper. They say that it is. Oh, it is a lovely thing. Four judges have died." You ask what the wall is like. "I have never seen it," he says.',
    ans: () => [
      ['"Let us go and see it."', 'It is two days on a mule. When you get there the wall is about as high as your knee, and there is a sheep standing on it. He walks up and down it for an hour in silence. "It is smaller than its papers," he says.', 8],
      ['"What would you do if you won?"', 'It is plainly a new idea, and he does not care for it. "My father would have been very pleased," he says at last.', 4],
      ['"Settle. Give him half the field."', '"Which half?" he says at once. "You see? It would only begin again." He is not cross with you. He is sorry for you.', 1],
    ] },
    { open: (w) => `"He came to see me," he says. "The other side! He walked in here by himself. He is about my age. He has a cough. ${w.d(0) === 0 ? 'He had heard that I had been to look at the wall, and he had gone to look at it himself, the week after. ' : ''}He said that he thought we ought to meet once, before one of us was dead, as he has thought about me every day of his life. I said that I had thought about him, too. We could not think of anything else to say. He admired the ceiling."`,
    ans: () => [
      ['"Did you ask him to dinner?"', '"His advocates would not like it," he says, "nor would mine." But it seems that they have both given up telling the advocates things. They meet at the barber\'s, on the Nones, and are shaved side by side.', 7],
      ['"What does he want?"', '"I asked him that," he says. "He said: the same as you. And then neither of us could remember what it was. We had to send for the first paper." He laughs, but he is shaken.', 6],
      ['"It is a trick. He is short of money."', '"I dare say," he says. He is a good deal colder to you for a while; and then you hear that he has sent the man his own doctor.', -2],
    ] },
    { open: () => 'He is sitting in front of a chest, an iron one, and it is empty. "It is over," he says. "He died in the autumn, and his heir sent me one line. He says that I may have the wall." He tips up the chest to show you. "It is longer than I have been alive. The papers filled two of these. I had them burned this morning; it took until noon. And I sat down to my letters, and there were three, and I had answered them before the sun had reached the table." He looks at you as a man looks who has come into a room and forgotten what for. "What do people do?" he says.',
    ans: () => [
      ['"Put him up a stone. On the wall."', 'He does it properly, with both their names, his own and the other man\'s, and under them, in small letters: THEY WERE NEIGHBOURS. It costs him more than the field. He goes there every spring, and turns the sheep off it.', 9, 'calm'],
      ['"I have a small dispute myself, about a gutter."', 'You see the colour come back into his face. He draws up his chair. "Who has the first paper?" he says. By the time that you have understood what you have done he has sent for a clerk.', 7],
      ['"They get old, mostly."', '"Ah," he says. "I had wondered when that would be." He shuts the lid of the chest, and sits on it, and asks you about your children, or whether you have any. In all these years he has never asked.', 6],
    ] }],
    aside: ['"Never put anything in writing," he says, and then: "No. Always put everything in writing."', '"I have a small thing in the courts," he says. You have learned not to ask.', '"That was the year of the third adjournment," he says. He reckons everything so.'] },

  { id: 'mask', from: -230, to: 300, need: 'noble', stages: [
    { open: () => 'The cupboards are open in the hall, and the wax faces look out of them, brown with smoke. He puts a hand on your arm. "Which of them does not belong?" he says in a low voice. "My steward was cleaning them. He is a careful man. He looked inside the fourth from the end, and there is a name written there, and it is not our name." He shows you a stern old face with no eyebrows. "We have carried him at every funeral since my great-grandfather\'s," he says. "I used to be told to sit up straight because he was watching."',
    ans: () => [
      ['"Whose name is it?"', '"A man called Bibulus, or it may be Libo," he says. "It has run. He may have been a guest who left it behind." You ask who leaves behind a face. He has been asking himself that for a week.', 5],
      ['"Rub it out."', 'He looks at the old man, and the old man looks at him. "I could not do it with him there," he says.', 1],
      ['"He has done the work of an ancestor. Let him keep the place."', '"Do you think so?" he says. He is much moved. He shuts the little doors, and it seems to you that he shuts the fourth one more gently than the others.', 7],
    ] },
    { open: () => '"I have found his people," he says. "The fourth from the end. They are in the Subura. They make buckles. I went there. I thought that I should see a poor man\'s house with an empty cupboard and a mark on the wall. There was a woman, and nine children, and they had never heard of him. I described him to her. She called in her husband, and he put his head round the door." He shuts his eyes. "No eyebrows," he says.',
    ans: () => [
      ['"What did you say to him?"', '"I ordered forty buckles," he says.', 7],
      ['"Give it back to them."', '"I offered it. She asked what one did with it. I told her that one looked at it, and tried to be better. She said that they had a mother-in-law for that." He thinks that it was not said to be funny.', 7],
      ['"Say nothing. It would be all over Rome."', '"I have not said anything to anyone but you," he says. He waits for you to understand how much that is, and you are sorry that you spoke.', 2, 'vow:quiet'],
    ] },
    { open: () => 'You have come for the funeral of an aunt of his. The masks are out, and actors are wearing them, in the togas of the dead, and the fourth from the end walks in his place. But he walks well. He walks as if he had come a long way and was not going to be hurried, and people in the street are nudging each other. "You see him?" your friend says in your ear. "It is the buckle-maker. I gave him five denarii. I told him to be himself." He blows his nose. "My aunt asked for it," he says. "I told her everything, at the end. She said that she had always liked that one best."',
    ans: () => [
      ['Uncover your head to the fourth from the end.', 'The mask turns, and looks at you, and inclines itself about an inch. It is done exactly right. No actor has ever got it. Afterwards he asks you, in the voice of the Subura, whether there will be anything to eat.', 9, 'calm'],
      ['"And when he goes home?"', '"He has asked if he could do it again," says your friend. "I said that it depended on my family. He said that he would keep his toga brushed."', 8],
      ['"Your grandfather would have had a stroke."', '"He is third from the front," he says. "I have been watching him. He is taking it very well."', 7],
    ] }],
    aside: ['He shuts one of the little cupboards in the hall as he passes, without looking at it.', '"You have good eyebrows," he says, out of nowhere. "Look after them."', '"We are an old family," he says; and then, "More or less."'] },

  { id: 'fish', from: -90, to: 130, stages: [
    { open: () => 'He is lying on his face at the edge of the pool with one arm in the water up to the shoulder. "Do not let your shadow fall on her," he says. Something long and brown comes up out of the dark, and puts its chin in his hand. "She is a moray," he says. "She is eleven. She knows my step. She will not come for my wife." He gives her a piece of cuttlefish. Her teeth are like a saw. "People laugh at me," he says. "They laughed at Hortensius. I have noticed that they all want to see her."',
    ans: () => [
      ['"What is her name?"', 'He looks round at the slaves, and then he tells you, in a whisper. It is the name of a girl who married somebody else, in the year of his first campaign. You are the only man in Rome who knows it, he says, apart from the fish.', 8],
      ['Put your own hand in the water.', 'She comes up, and has a look at it, and goes away. "That is very good," he says warmly. "She bit the praetor."', 6],
      ['"What would she fetch?"', '"I beg your pardon?" he says. He gets up, wipes his arm, and talks to you about the weather until you go.', -5],
    ] },
    { open: () => '"She has an ear-ring," he says. "I know, I know. It was a joke, at first. I had some people here, and we had dined. I took it off my wife, and it went in as if she had been waiting for it. Now it is all over the city. A man stopped me on the steps of the House, and asked if she had a sister." He looks at the water. "The thing is," he says, "that it suits her."',
    ans: () => [
      ['"What did your wife say?"', '"She asked for it back. I said that I would get it, if she would tell me how. She has not put her head out of her room since the Nones." He seems to be putting two things together for the first time. "I bought her another," he says. "Perhaps one ought to have been first."', 6],
      ['"Tell them yes, she has a sister, and she is in the Senate."', 'He says it, too, the next day, to the right man. It is repeated for a month, and for a month nobody says anything to him about fish.', 7, 'dig'],
      ['"There are men in the Subura who will eat bran tonight."', 'He is silent. "Yes," he says. "I have thought of that. I think of it when I am feeding her. And then I go on feeding her." You did not expect it, and nor, perhaps, did he.', 2],
    ] },
    { open: () => 'The pool has been let out. He is standing in the bottom of it in his good shoes. "It was the heat," he says. "She came up yesterday morning, and put her chin in my hand, and she did not take the fish." Under his arm he has a box, a long one, of citron wood. "I have cried," he says. "In front of the bailiff. When my own father died I made a speech, and people said how well I bore it. I did bear it well. It was no trouble at all. I have been standing here trying to think what sort of man that makes me."',
    ans: () => [
      ['"One who can. You did not know it before."', 'He nods, several times. You bury her under the plane tree, the three of you, for his wife has come out in her old shoes to help. She puts the other ear-ring in.', 9, 'calm'],
      ['"Your father never put his chin in your hand."', '"No," he says. "No, he did not." He begins to laugh, and it goes on too long, and you stand there in the mud with him until it is over.', 9],
      ['"You will be laughed at if this gets about."', '"Then I shall be laughed at," he says. "I find that I do not mind it. I did mind, you know, all the time. She was rather a dreadful animal."', 5],
    ] }],
    aside: ['One of his sleeves is wet to the shoulder. He does not explain it.', '"She is off her food," he says. You say that you hope she will soon be better. It is as well to be careful.', '"Do you find cuttlefish dear, just now?" he asks you.'] },
];
