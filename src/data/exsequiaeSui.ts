// What his own people say when the head of the house is buried (R710): the widow, the mother of the heir whom he had put away,
// his mother, his brother, a daughter, the freedman. They do not speak as his clients do. They are angry, or practical, or
// they ask the heir for something. What the heir answers is remembered (sflags.exqAnswer; engine/heresMane.ts comes back to
// it). The person and what passed between them are found by engine/funus.ts on the day he dies.
import type { Beat } from '../engine/scenae';

export type KinRel = 'widow' | 'exwife' | 'mother' | 'brother' | 'sib' | 'daughter' | 'freed';
export interface KinTold {
  /** as the family calls her */ name: string;
  /** the dead man's short name, and what he was to the heir: "your father", or his name */ dead: string; old: string;
  heir: string; young: boolean; pyre: boolean; quiet: boolean; f: boolean; steward: string;
  /** the wish of hers that he granted, in her mouth: "he freed my old nurse" */ met: string;
  /** the one he never did: "he never spoke of my old nurse, who died a slave" */ lost: string;
  /** what they had been quarrelling about when he died */ feud: string;
  /** the greatest thing he did to her, or for him */ deed: string;
}
export interface KinSpeech {
  /** it needs one of these to be true of them */
  when?: 'met' | 'lost' | 'feud' | 'deed' | 'own' | 'step' | 'wed';
  beat: (t: KinTold) => Beat;
}
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
const at = (t: KinTold): string => (t.pyre && !t.quiet ? 'the fire' : 'the stone');

export const SUI_TITLES: Record<KinRel, string> = {
  widow: 'His Widow', exwife: 'The One He Put Away', mother: 'It Should Have Been the Other Way', brother: 'His Brother', sib: 'The Two of You', daughter: 'His Daughter', freed: 'The Man Who Has His Name',
};

export const SUI: Record<KinRel, KinSpeech[]> = {
  widow: [
    {
      when: 'met', beat: (t) => ({
        text: `${t.name} has stood all morning as a widow should, and the veil has not moved. Now she puts it back. "I asked him for one thing," she says. "I had been told never to ask a man for anything after dinner, and I asked him after dinner. And ${t.met}. He grumbled so. He went about for a month telling everybody what it had cost."\n\nShe is not speaking to you. She is speaking to the women behind her, over her shoulder. "I would have you know," says ${t.name}, "that I have been a good deal luckier than I was brought up to expect."`,
        opts: [
          { say: 'Give her your arm for the rest of the day.', then: 'She does not lean on it. She holds it as if it were you who might fall. When you get home she says that you have his elbow', g: { op: 8, stress: -2, bent: 'kind' }, k: 'arm' },
          { say: 'Tell her what he used to say about it when she was not there.', then: `You tell her. He had been so proud of it that people ran away from him. "Was he?" says ${t.name}. She puts the veil down again, and stays under it for some time`, g: { op: 10, stress: 1 }, k: 'proud' },
          { say: 'Say that the guests are waiting to be thanked.', then: 'She thanks them, every one, by name, and there is a word about each one\'s children. You could not have done it. She does not look at you', g: { op: -2, clients: 1 }, k: 'guests' },
        ],
      }),
    },
    {
      when: 'lost', beat: (t) => ({
        text: `"I have been trying to be sorry," says ${t.name}, "and I am, I am; and all the time I keep thinking of the other thing." She says it quite low, close to your ear, with her face to ${at(t)}. "${cap(t.lost)}. I said that it did not matter. I said it so well that he believed me. One should not be so good at it." She takes hold of your sleeve. "Do not marry anybody who says that it does not matter," she says.`,
        opts: [
          { say: 'Ask if it can still be done.', then: `"No," she says; and then, a long way down the road: "Some of it." You have two or three years of finding out which part`, g: { op: 12, stress: 2, money: -100 }, k: 'still' },
          { say: 'Say that he knew.', then: `"Did he say so?" He had never said a word about it; but he had never been able to hear it named, and you tell her that. "The old coward," says ${t.name}, with such affection that you have to look away`, g: { op: 8, stress: 1 }, k: 'knew' },
          { say: 'Say that this is not the place.', then: 'The hand is taken off your sleeve. She smoothes down the cloth where it had been. "No," she says. "It never was"', g: { op: -6, dignitas: 1 }, k: 'place' },
        ],
      }),
    },
    {
      when: 'feud', beat: (t) => ({
        text: `They had not been speaking. Everybody knows it, and everybody has been looking at ${t.name} to see how she will do this. She does it like a soldier, until the very end. Then she walks up to ${at(t)}, as near as one can get. "You were wrong," she says to it, "about ${t.feud}. You were wrong, and I was going to let you say so on the Kalends. I had it all arranged. I had ordered the lamb."`,
        opts: [
          { say: 'Say: "He had ordered the wine."', then: 'He had. It came yesterday, and nobody had known what it was for. She looks at you. Then she begins to laugh, and it goes on for too long, and you hold her up', g: { op: 12, stress: 2 }, k: 'wine' },
          { say: 'Stand beside her, and let her finish.', then: 'There is a good deal more. The women look at the ground. When it is finished she straightens her dress, and thanks him, and goes home on foot', g: { op: 8, stress: 1, bent: 'kind' }, k: 'finish' },
          { say: 'Take his side.', then: '"Naturally," says she. You eat the lamb on the Kalends, the two of you, one at each end of the table', g: { op: -10, dignitas: 1, stress: 2 }, k: 'side' },
        ],
      }),
    },
    {
      when: 'own', beat: (t) => ({
        text: `Your mother has a comb. She has had it up her sleeve the whole time, and now that the great men have gone she wets it with her tongue and does your hair, there, in front of all of them, as she did when you were five. "He would have said something about this parting," says ${t.name}.\n\nHer hand is perfectly steady. It is only that she does not stop. She has done the one side, and gone round, and come back to it, and people have begun to turn their heads away.`,
        opts: [
          { say: 'Let her do it.', then: `It is done for as long as she wants. You have never been so well combed. ${t.young ? 'You put your head against her when it is finished, and nobody minds' : 'You are the head of the house, and a grown man, and you find that you have shut your eyes'}`, g: { op: 10, stress: -5, bent: 'kind' }, k: 'comb' },
          { say: 'Take the comb, and do hers.', then: 'You are very bad at it. The grey comes down on one side. "You are pulling," she says, exactly as she used to say it to him; and then she has to hold on to you', g: { op: 12, stress: -1 }, k: 'hers' },
          { say: 'Take her hand, and put it down.', then: 'She looks at the comb as if someone had given it to her to hold. "Of course," she says. "You are quite right. I was not thinking." People say afterwards how well you bore yourself', g: { op: -3, dignitas: 2, stress: 3 }, k: 'down' },
        ],
      }),
    },
    {
      when: 'step', beat: (t) => ({
        text: `${t.name} was his wife, and she is not your mother, and there has never been an easy word for it. She has brought her own basket. She has her cloak on, the travelling one. "I shall not make a speech," she says. "You will want to know when I am going. Everybody has been so careful not to ask me. My brother says that I may have the back room."\n\nShe looks at ${at(t)}, and not at you. "He was going to teach me to play at counters," she says. "We had only got as far as setting them out."`,
        opts: [
          { say: '"Nobody is going anywhere."', then: '"Do you mean it?" She does not take off the cloak that day, nor the next. On the third evening you come in and find it on the hook, and the counters set out', g: { op: 14, stress: -1, bent: 'kind' }, k: 'stay' },
          { say: 'Say that it can be talked about when the mourning is over.', then: '"Thank you," says she. It is what a sensible woman would have said in your place, and she knows it. The basket stands in the passage, packed, for nine days', g: { op: 2, stress: 1 }, k: 'later' },
          { say: 'Ask when it would suit her.', then: `"Tomorrow," says ${t.name}. ${t.steward} carries the basket. She leaves you the counters, in their box, on the table, as they were`, g: { op: -8, money: 50, stress: 1, bent: 'hard' }, k: 'when' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `"He has gone off without his cap," says ${t.name}. She has it in her hand. "I said to him: put your cap on. Every day since I have known him I have said it. He would get as far as the corner, and I would send the boy after him with it. And there he is, on a day like this." The wind is certainly very sharp.\n\nShe is quite calm. She looks from one of you to another, holding it out. She is waiting for somebody to run after him.`,
        opts: [
          { say: 'Take the cap, and run with it.', then: t.pyre ? 'You go as near as you can, and nearer than you should, and throw it. It drops just where it ought to. You have no eyebrows for a month. "There," she says' : 'They have not sealed it yet. You go in, and it is not as dark as you had thought. You come out without the cap. "There," she says', g: { op: 12, stress: 2, health: -1 }, k: 'run' },
          { say: 'Put it on your own head.', then: 'It comes down over your ears. She looks at you, and her face does something that you have not seen before, and then she reaches up and sets it straight', g: { op: 8, stress: -2 }, k: 'own' },
          { say: 'Send a servant with it.', then: 'The servant goes. It is how it was always done, after all. "He will only take it off again," she says', g: { op: 3, stress: -1 }, k: 'boy' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} is furious. One would not know it unless one knew her: she is pulling the leaves off a wreath, one at a time, and has done nearly half. "He had only to sit down," she says. "I told him to sit down. The physician told him. The cook told him! And no: he had just this one thing to finish. He always had just this one thing to finish." Another leaf. "Now who is going to finish it?" says ${t.name}, and looks at you, and one can see her begin to be afraid.`,
        opts: [
          { say: '"I am. But I will sit down for it."', then: 'She gives you what is left of the wreath. It is mostly wire. "I shall come in and look," she says; and she does, at all hours, for years', g: { op: 10, stress: 1 }, k: 'sit' },
          { say: '"Nobody. It can stay as it is."', then: `"Can it?" says ${t.name}. She has never thought of that, in all her married life. She looks round at the trees and the road like somebody who has been let out`, g: { op: 7, stress: -4 }, k: 'nobody' },
          { say: 'Pick up the leaves.', then: 'You do it on your knees. After a time she gets down and does it with you, and you have them all, and it is of no use whatever', g: { op: 9, stress: -1 }, k: 'leaves' },
        ],
      }),
    },
    {
      when: 'deed', beat: (t) => ({
        text: `People make way for ${t.name}, and she comes to the front, and says what she has to say to his face, so far as that is possible. "${cap(t.deed)}. I never told my family. They think that I had it easy." It is not a voice that carries, but it is quiet enough here to hear a leaf drop. "I have thought about it on most days. I should not like it to be put on the stone. But I am his wife, and I am not going to stand here and hear about his speeches, and nobody say it."`,
        opts: [
          { say: 'Ask her to tell you the rest, some day.', then: '"Some day," she says. It is a wet evening in the next winter. She tells it with her hands in her lap, looking at the lamp, and it changes three or four things that you thought you knew', g: { op: 8, stress: 1, influence: 1 }, k: 'rest' },
          { say: 'Say, to all of them, that it is so.', then: 'You had been in the house. You had heard it through the wall, as children do. Her head comes round. She had not known that you knew', g: { op: 7, stress: -1, bent: 'frank' }, k: 'so' },
          { say: 'Ask her not to say such things in public.', then: '"What public?" she says, and looks about her at nine people and a mule', g: { op: -6, dignitas: 1, stress: 1 }, k: 'public' },
        ],
      }),
    },
  ],
  exwife: [
    {
      beat: (t) => ({
        text: `There is a woman by the road, beside a hired chair, with her veil down. She has not come in among you, since she is not of the house any longer. It takes you a moment, and then it does not take you any time at all. It is your mother. "I am only passing," says ${t.name}.\n\nNobody passes here. She has her good shoes on, and they are ruined. "He sent me back with everything that I had brought," she says. "Every spoon. There was a list. I have had it all these years, and I look at it, and do you know, I cannot find anything wrong with that list?"`,
        opts: [
          { say: 'Bring her in, to the front, among the family.', then: `Some of the faces are like shut doors. She walks past all of them on your arm. She stands with her head up and looks at ${at(t)} for as long as anybody. "Well, ${t.dead}," she says`, g: { op: 14, stress: -1, dignitas: -1 }, k: 'front' },
          { say: 'Go out, and stand with her by the chair.', then: 'So there are two of you by the road. She has brought figs, because it is a long way, and you were always hungry. You eat them with your back to everybody', g: { op: 10, stress: -3 }, k: 'road' },
          { say: 'Thank her for coming.', then: '"Not at all," she says. It is very well said on both sides. The chairmen take her up, and the chair goes off rather fast, and one of its curtains has been pulled to', g: { op: -6, dignitas: 1, stress: 4 }, k: 'thanked' },
        ],
      }),
    },
    {
      when: 'deed', beat: (t) => ({
        text: `"You need not look at me like that. I was asked," says your mother. She was not asked. ${t.name} has come in a colour that is almost mourning. She was his wife once, and she looks about at the people who used to come to her table, and they become interested in the ground.\n\n"I promised myself that I would say one true thing and go," says she. "${cap(t.deed)}. That is one. I had others. I find that I do not want them." She has begun to look for something in her sleeve. "He used to fold his napkin into a boat," she says. "Every single night. I could have killed him."`,
        opts: [
          { say: '"He still did. Every night."', then: 'She did not know what she had been afraid of hearing, and it was not that. She sits down on the nearest step. You sit there too, till the cold comes up through the stone', g: { op: 12, stress: 1 }, k: 'boat' },
          { say: 'Ask her for the other things.', then: 'You are told two of them, walking up and down. One is worse than you had thought, and one is so much better that you make her say it again', g: { op: 9, stress: 2, bent: 'frank' }, k: 'others' },
          { say: 'Say that she has said it now.', then: '"So I have," says your mother. She finds the handkerchief, and does not use it', g: { op: -5, dignitas: 1, stress: 2 }, k: 'said' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} came last, and she has your chin in her hand before you can speak. "Are they feeding you?" says your mother. "Who cuts your hair? No, do not tell me. I have eyes." She has not been allowed into this house since the day that he put her out of it, and she talks as though she had been in the next room. "I am not going to cry for that man. I did it once, and it took two years, and I had a great deal of sewing to do." She turns your face to the light. "You have grown exactly like him," she says; and that is what does it.`,
        opts: [
          { say: 'Ask her to come to the house.', then: '"Through the front?" says she. Through the front. She comes on the Nones, and stands in the atrium, and puts one pot straight, and then she can sit down', g: { op: 14, stress: -2, bent: 'kind' }, k: 'house' },
          { say: '"I am not like him."', then: '"No?" You had not meant it to sound like that. She lets go of your chin. "Tell me about it," she says; and it turns out that you have a good deal to tell', g: { op: 8, stress: -3 }, k: 'not' },
          { say: 'Say that people are looking.', then: '"They always did," says she. She puts down her veil. But she does come back, at the turn of the road, and calls out something about your chest, and wool', g: { op: 0, dignitas: 1, stress: 2 }, k: 'looking' },
        ],
      }),
    },
  ],
  mother: [
    {
      beat: (t) => ({
        text: `His mother has been given a stool, and has not sat on it. "I have done this before," says ${t.name}. "I did it for my husband, and I did it for the little girl. One gets to know how. You keep something in your hand." She shows you. It is a tooth, a child's, gone brown. "He swallowed the other one," she says. "He was so frightened. He thought that it would grow, inside. I told him that it would come up as a pear tree, and he went out every morning to look."`,
        opts: [
          { say: 'Ask her where he used to look.', then: 'She takes you there next day, by the elbow. It is under a window. There is a pear tree there. She has never told anybody who planted it', g: { op: 8, stress: -2 }, k: 'tree' },
          { say: 'Hold the hand with the tooth in it.', then: 'It is like holding a bird. You stand there so long that they have begun to put out the torches before she says, in her usual voice, that her feet are wet', g: { op: 7, stress: 1, bent: 'kind' }, k: 'hand' },
          { say: 'Make her sit down.', then: '"I can stand," she says. She sits. She is very small when she sits, and she lets you see it, just the once', g: { op: 3, stress: 1 }, k: 'stool' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `"They keep telling me that it was quick," says ${t.name}, who bore him. "It was not quick. It took a day and a night, and half of the next day, and he was the wrong way round." The women who were holding her have let go. "That is what I think about," says the old woman. "Not this. This is nothing to do with me. I look at all of you, and I think: I know what he weighed."`,
        opts: [
          { say: '"What did he weigh?"', then: 'She shows you, with her arms. She stands there with her arms like that. In the end it is you who has to put something in them, and there is nothing there but your cloak', g: { op: 9, stress: 2 }, k: 'weighed' },
          { say: 'Take her home, before the end.', then: 'You miss the last of the rites, and it is noticed. The two of you eat bread and milk in the kitchen. She tells you about the day and the night', g: { op: 8, dignitas: -1, stress: -3, bent: 'kind' }, k: 'home' },
          { say: 'Let the women see to her.', then: 'They see to her. It is well done, with shawls. You can see her face for a long way over the shawls, turned back towards you all, looking for somebody', g: { op: -3, stress: 3 }, k: 'women' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} says that there has been a mistake in the order. She has it from her own mother: the old go first, and the young ones carry them, and she had bought the oil for it, years ago, for herself, the good kind. "He has had my oil," she tells you. "I gave it to them. What was I to do? I could not let him go in the kitchen oil. And now I have none."\n\nShe is not wandering in her mind. She puts it to you, as the head of the house, as a matter that will have to be seen to.`,
        opts: [
          { say: 'Promise her the best that there is, when it is wanted, and not before.', then: '"Not before," she agrees. She lives for years on that. "It has not been wanted yet," she tells you, at every new year, with some satisfaction', g: { op: 9, stress: -2 }, k: 'oil' },
          { say: 'Send for some at once, so that she may see it on her shelf.', then: 'It comes from a shop by the Circus, in a blue flask. She smells it, and nods, and puts it by. She never speaks about it again, and she sleeps that night', g: { op: 11, money: -60, stress: 1 }, k: 'shelf' },
          { say: 'Say that she must not talk so.', then: '"Who else will tell you?" says the old woman. She goes and asks the steward instead, and he writes it down', g: { op: -3, stress: 2 }, k: 'talk' },
        ],
      }),
    },
  ],
  brother: [
    {
      beat: (t) => ({
        text: `"You have all got him wrong," says his brother. ${t.name} has the same nose. It is very strange to see it moving. "Upright. Careful. Who is this? When he was nine he sold me. He sold me to a Syrian for a knife. I was four. I sat in that shop till it was dark, and was given raisins, and he came back for me with his own shoes in his hand, and swapped them for me, and then he found out what the raisins had cost." He looks at ${at(t)}. "He was the best brother that I had," he says. "He was the only one. But still."`,
        opts: [
          { say: 'Ask what became of the knife.', then: 'He has it in his belt. He has peeled his fruit with it for as long as you have known him, and you had never thought to ask', g: { op: 8, stress: -4 }, k: 'knife' },
          { say: 'Ask him to come and tell you such things, on market days.', then: 'He comes. He tells you about a man whom you would have liked. He eats a very great deal, and it is worth it', g: { op: 10, stress: -2, money: -40 }, k: 'market' },
          { say: '"He never told me that."', then: '"No," says your uncle. "He would not. He gave you the other one, the one with the straight back." It is meant kindly. You think about it all the way home', g: { op: 4, stress: 2, bent: 'frank' }, k: 'never' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} is his brother, and is not weeping, and has noticed that this has been noticed. "I will tell you why," he says to you, a good deal too loudly. "It should have been divided. Our father said so. He said it in front of me and the cook. And your man there told me that I must have misheard, and he looked me in the face, and he looked me in the face at every dinner for twenty years. And I went to the dinners!" He is red to the ears. "They were good dinners," says ${t.name}. "He always kept me the crackling. How does one bury a man like that? I ask you."`,
        opts: [
          { say: 'Say that you will have it looked into.', then: 'The cook is dead, and the will is plain. But you had it looked into, and showed him, line by line. He folds it up small. "He might have shown me," he says', g: { op: 10, stress: 1, bent: 'frank' }, k: 'looked' },
          { say: 'Offer him the field by the river.', then: '"I do not want it," says your uncle. He is there by the next evening, walking round it, with his hands behind his back, and touching the posts', g: { op: 16, money: -400, stress: -1 }, k: 'field' },
          { say: '"You will have the crackling at my table too."', then: 'He glares at you. He does come. It is kept for him, on a dish by itself, and he eats it as if it were evidence', g: { op: 6, stress: -2 }, k: 'crackling' },
          { say: '"You misheard."', then: 'You have the same voice as the dead man, people say. He takes a step back. After that you see him at weddings', g: { op: -12, dignitas: 1, stress: 2, bent: 'hard' }, k: 'misheard' },
        ],
      }),
    },
    {
      when: 'deed', beat: (t) => ({
        text: `His brother has let everybody else go before him. He has made a small heap of gravel with his foot, and flattened it, and made it again. "${cap(t.deed)}," says ${t.name}. "He told me not to tell our mother. Well, she is dead now." He looks sideways at you to see how you are taking it. "One does not thank a brother," he says. "It is not done. You hit him on the arm. I was going to hit him on the arm at the vintage."`,
        opts: [
          { say: 'Hold out your arm.', then: 'He looks at it. Then he hits it. It goes blue, and yellow, and you are sorry when it fades', g: { op: 9, stress: -3, health: -1 }, k: 'arm' },
          { say: 'Say that he knew quite well.', then: '"Of course he knew," says your uncle angrily. "That is not what I said. I said that I did not do it"', g: { op: 4, stress: 1 }, k: 'knew' },
          { say: 'Ask him to stand beside you when the callers come.', then: 'He stands there for the whole of the first month, on your left, chewing something. Nobody tries anything with you. He had been a very large boy, it seems, and is remembered', g: { op: 7, influence: 2 }, k: 'stand' },
        ],
      }),
    },
  ],
  sib: [
    {
      beat: (t) => ({
        text: `You had forgotten ${t.name}. You have been the head of the house for two days, and have thanked two hundred people, and there is your own ${t.f ? 'sister' : 'brother'} standing by a tree, whom nobody has thanked. "I thought that I would wait until you had finished," ${t.f ? 'she' : 'he'} says. "You do it very well. You do it with your head on one side." You had not known that. "He did that," says ${t.name}. "When he wanted people to go."`,
        opts: [
          { say: 'Go and stand under the tree.', then: 'It is a big cypress, and it is dry underneath. You stand there, as you used to under the stairs. For as long as it lasts you are not the head of anything', g: { op: 9, stress: -5 }, k: 'tree' },
          { say: '"Come and do it with me."', then: `So the next fifty are thanked by two of you, and it goes quicker. ${t.name} is better at names`, g: { op: 7, clients: 1, stress: -1 }, k: 'both' },
          { say: 'Say that you will come when you can.', then: 'It takes you until dark. There is nobody under the tree. There is a cloak there, folded, yours; you had left it on the cart', g: { op: -4, dignitas: 1, stress: 3 }, k: 'when' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `"What did he say to you?" asks ${t.name}. ${t.f ? 'She' : 'He'} has got you by yourself, behind ${t.pyre ? 'the wood-cart' : 'the next tomb'}. "Last. What did he say last? He told me to shut the door. That is what I have got. I shut it, and I said good night, and I have been thinking for days that it might have been a way of saying something."\n\nIt is a real question, and ${t.f ? 'she' : 'he'} is looking at you as if you had the other half of a torn letter.`,
        opts: [
          { say: 'Tell the truth: that he asked you where his other shoe was.', then: 'The two of you look at each other. Shut the door; where is my shoe. It begins in your stomach. You have to hold each other up, and somebody comes round to see what the noise is, and goes away again on tiptoe', g: { op: 9, stress: -7, bent: 'frank' }, k: 'shoe' },
          { say: '"He asked me if you had shut the door. He was pleased that it was you."', then: `It is taken away without a word, like something that might spill. You hope that ${t.name} never asks you what day that was`, g: { op: 11, stress: 2 }, k: 'pleased' },
          { say: 'Say that you would rather keep it.', then: `"So he did say something," says ${t.name}. You had only meant that he had not. It lies there between you, and after that neither of you can pick it up`, g: { op: -8, stress: 3, bent: 'close' }, k: 'keep' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} is being useful. ${t.f ? 'She' : 'He'} has counted the stools, and paid the pipers, and has found the shoe of a child who had lost it, and has not once looked at ${at(t)}. "There is enough wine for the bearers," ${t.f ? 'she' : 'he'} tells you. "I have told them one cup. Is that right? He would have said two, and then he would have complained. Is it right?" ${t.f ? 'She' : 'He'} is quite grey in the face. "You must tell me now," says ${t.name}. "I do not know who else there is to ask."`,
        opts: [
          { say: '"Two. And I will complain."', then: `It is what was wanted. ${t.f ? 'She' : 'He'} goes off to say so, and stops half-way, with a cup in each hand, and there it is at last; and the bearers, who have seen everything, turn round and face the other way`, g: { op: 9, money: -15, stress: -2 }, k: 'two' },
          { say: 'Take the cups away, and make your sister or brother stand still.'.replace('your sister or brother', t.f ? 'your sister' : 'your brother'), then: 'You stand there and hold on. It is like holding a door against a wind. Nobody pays the last of the pipers, and he stays, and plays something of his own accord', g: { op: 10, stress: 1, bent: 'kind' }, k: 'still' },
          { say: 'Say that it is all in very good hands.', then: 'The stools are counted again. It was all in very good hands; everybody says so. You hear the hands at work in the store-room until long after midnight', g: { op: 1, stress: 1, influence: 1 }, k: 'hands' },
        ],
      }),
    },
  ],
  daughter: [
    {
      beat: (t) => ({
        text: `${t.name} is his daughter, and nobody has asked her to speak, and it has not occurred to anybody that nobody has asked. "I used to cut his toenails," she says. It falls into the middle of the great silence like a pan. "When he could not bend. He did not want it known. He would give me a coin for each foot. He used to say that I was the only one in the house with a steady hand." She holds it out in front of her, to see. "I could have done the accounts," says ${t.name}. "I should have told him. I used to see them lying there, wrong."`,
        opts: [
          { say: 'Ask her where they are wrong.', then: 'She shows you, that night, with a pin. It is in eleven places. You have never been so angry with him, nor so pleased with anybody, and the house is better off by more than you would like to say', g: { op: 12, money: 300, stress: -1 }, k: 'accounts' },
          { say: 'Give her a coin.', then: 'She looks at it in her palm. "Two," she says. "There are two feet." You had forgotten that she could be funny', g: { op: 8, money: -2, stress: -4 }, k: 'coin' },
          { say: 'Look at her, so that she stops.', then: 'She stops. She has had a good deal of practice in it. The hand goes back under the shawl, quite steady', g: { op: -8, dignitas: 1, stress: 2 }, k: 'stop' },
        ],
      }),
    },
    {
      when: 'wed', beat: (t) => ({
        text: `"I have come without the baby," says ${t.name}, his daughter, "because he has a cough, and I have come without my husband, because he has a cough too, and I should like somebody to tell me which of them I am supposed to believe." She has run most of the way, and her hair is down. She sees where she is. "Oh," she says. "Is that all there is left?"\n\nThen she tells ${at(t)} about the cough, both of the coughs, and what she gave them, and that the baby can say "goat". It is what she always did. She came in without knocking and told him everything, and he went on writing and said "Hm."`,
        opts: [
          { say: 'Say "Hm."', then: 'It comes out in exactly his voice. She turns round so fast that she nearly falls. Then she comes and puts her wet face into your neck, and tells you about the goat again', g: { op: 12, stress: -2 }, k: 'hm' },
          { say: 'Ask her to come and tell you, from now on.', then: 'She looks you over, doubtfully. But she does come. It is mostly coughs. You find that one can go on writing, and that one writes better', g: { op: 9, stress: -3, bent: 'kind' }, k: 'come' },
          { say: 'Have her hair seen to.', then: 'A woman does it up again, behind a tomb. She comes back very neat, and stands where she is put. She does not say anything more about goats', g: { op: -2, dignitas: 1, stress: 1 }, k: 'hair' },
        ],
      }),
    },
  ],
  freed: [
    {
      beat: (t) => ({
        text: `${t.name} is wearing the cap of freedom, as they do at a master's funeral, and it is brand new, and has a crease down the middle. "I have his name," he says. "He gave it to me with his hand, on the shoulder, like that. It is on my door. It is on my boy." He is a man who does everything thoroughly, and he is going to do this. "What he bought me for, I know: nine hundred. What he let me go for, I know. What I was in between, I have never got to the bottom of. He used to ask me what I thought of things. One does not ask a chair."`,
        opts: [
          { say: '"What do you think of things now?"', then: `He takes the cap off, and looks into it. "I think that you should not sign anything until the spring," says ${t.name}. It is the best advice that you are given that year`, g: { influence: 2, stress: -2 }, k: 'think' },
          { say: 'Say that his name is safe on the door.', then: '"It is my name," he says, politely. He has thought about that as well', g: { clients: 1 }, k: 'door' },
          { say: 'Ask him to walk with the family.', then: 'There is a certain amount of whispering. He walks between you and an aunt, in step, and the boy who has the same name walks behind, looking at everybody\'s heels', g: { stress: -1, dignitas: -1, clients: 2, bent: 'kind' }, k: 'walk' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `There has been trouble with the shoes. He was to have the red ones, and the undertaker had the black ones, and it was ${t.name} who went back for them, two miles, at a run, at his age. He is only now getting his breath. "All these years," he says. "I have put those on him every day. Left foot first. He would not have it the other way, it was bad luck. And today that fellow," and he looks at the undertaker's fellow as one looks at something in a drain, "did the right one first. I saw him do it. I was coming in at the door."`,
        opts: [
          { say: 'Ask whether it can be put right.', then: t.pyre ? 'It is a little late for that. But there are the sandals, at home, by the bed. The two of you put them on the ashes the next morning, left foot first' : 'You have the lid up again. It is most irregular. He does it himself, left foot first, and pulls the strap to the third hole', g: { stress: -3, money: -20, bent: 'kind' }, k: 'left' },
          { say: '"It was a day for bad luck in any case."', then: `${t.name} considers it. "That is so," he says. "He was dead already." It does seem to be a comfort. He tells it to the cook, in those words`, g: { stress: -4 }, k: 'luck' },
          { say: 'Say that he may come and do yours.', then: 'He comes next day before it is light. You had meant it kindly. You put on your own shoes every day for the rest of your life with a sort of guilt, except for that one morning', g: { stress: 1, influence: 1 }, k: 'yours' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `${t.name} was his slave, and then his freedman, and he has been asked by the other servants to say something for all of them. He has it on a potsherd. "He was just," he reads. He turns the potsherd round. "He was not often in the kitchen. He sold Lydia." There is a movement at the back. "They told me to put that in," says ${t.name}, not looking at you. "I said that I would, if I might put in the other thing as well. When I had the fever he sat with me. He was no good at it. He read me the price of lead."`,
        opts: [
          { say: 'Ask who bought Lydia.', then: 'A dyer at Capua, who would take three hundred and twenty for her. She comes back in June, with blue hands. Nobody in the kitchen says anything to you about it. But the food is better', g: { money: -320, stress: -4, bent: 'kind' }, k: 'lydia' },
          { say: 'Say that both of them may stand.', then: 'He gives you the potsherd. You keep it with the wills. You have heard a great many things said about him by now, and it is the only one that has him in it', g: { stress: -1, bent: 'frank' }, k: 'both' },
          { say: 'Tell him that it was a private matter.', then: '"As you wish, patron," says the freedman. The kitchen goes home by itself, in front of you, and nobody has lit the lamps when you come in', g: { dignitas: 1, stress: 3, bent: 'hard' }, k: 'private' },
        ],
      }),
    },
    {
      beat: (t) => ({
        text: `"I will be quick, I know that you are all cold," says ${t.name}, who was the dead man's, and is free, and sells lamps in his spare hours, and is never quick. "He comes in to me, last month it was, and looks at my lamps. He says, what do you want for the one with the duck? I say, for you, nothing. He says, I did not ask you what it was for me. So I tell him the price. So he beats me down! Me! Half an hour we were at it, he had the sweat on his forehead, he had not enjoyed himself so much since the elections. And then he pays, and goes off, and leaves the duck on the counter." He has it under his cloak. He does not know whom he should give it to.`,
        opts: [
          { say: 'Take it, and light it.', then: 'It has never been lit before. It smokes. It stands on your desk from then on, and it does smoke, and you do not have it mended', g: { stress: -4 }, k: 'light' },
          { say: 'Beat him down.', then: '"For the duck? It is paid for!" says the freedman; and then he sees. You are at it for a quarter of an hour, while the others stamp their feet. He lets you win. He was always going to', g: { stress: -5, clients: 1 }, k: 'beat' },
          { say: 'Tell him to put it with the things for the dead.', then: 'He puts it with the rest, and moves it, so that the duck looks outwards. "He got it for forty," he says. "It is worth sixty"', g: { stress: -1, dignitas: 1 }, k: 'dead' },
        ],
      }),
    },
  ],
};
/** The widow who bore the heir is his mother first. */
export const titleOf = (rel: string, own: boolean): string => (own ? 'Your Mother' : SUI_TITLES[rel as KinRel] ?? 'At the Grave');
