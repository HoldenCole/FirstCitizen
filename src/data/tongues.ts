// Twelve ways of talking (R706). engine/natura.ts says how a man of each nature greets a friend, an acquaintance and an
// enemy; here is the rest of what he may say, so that he does not greet you in the same words every other year. Each nature
// has its own way with a sentence: the hot one interrupts himself, the sly one quotes other people, the greedy one counts,
// the warm one cannot stop, the cool one hardly starts. Nothing here may depend on a fact that the game has not checked.
import type { Nature } from '../engine/natura';

type Said = { friend: string[]; plain: string[]; foe: string[] };
export const TONGUES: Record<Nature, Said> = {
  hot: {
    friend: ['There you are! I have been shouting at people all morning, and not one of them was worth it. Sit!', 'No, no, do not calm me down. You always calm me down. Oh, very well.', 'They told me you were too busy to see me. I said it was a lie. I may have said it loudly.', 'If you need a door broken, ask me. If you need it opened, ask somebody else.'],
    plain: ['What? Who let you in? No, stay, stay, now you are here.', 'I had a bad night, and a worse barber. Be brief!', 'Do not smile at me like that. I never know what it means.', 'Yes! No! I do not know! Ask me after dinner!'],
    foe: ['You! No. No! Not today!', 'I have promised at home that I would not shout today. So go away while I am still promising.', 'Say one more word to me in that voice. One.', 'I broke a good jug this morning thinking about you.'],
  },
  sly: {
    friend: ['Three people have asked me about you this week. I told each of them something different.', 'You did not hear this from me. You did not hear it at all, in fact.', 'Shut the door. No, the other one as well.', 'I could tell you what he paid. Would it help you if I told you what he paid?'],
    plain: ['Somebody was saying that you were in difficulties. Not I. Somebody.', 'You must know so much more about it than I do. Tell me what you know.', 'What a good colour you have. One had heard otherwise.', 'Did you come through the front? People were watching the front.'],
    foe: ['I said nothing but good of you. They laughed, I do not know why.', 'How brave you are to go about as if nothing had happened.', 'You look tired. Is it the thing that everybody is talking about?', 'If I hear who has been spreading it, you will be the second to know.'],
  },
  greedy: {
    friend: ['I put a little aside for you out of that business. Four per cent. Three and a half.', 'Do not sell yet. I say it to you. To the others I said sell.', 'I counted it all again last night. It was very restful.', 'Eat, eat. It was a present. I would not have bought it.'],
    plain: ['Do you know what they asked me for that chair? Guess. No, lower.', 'If it takes long, I shall have to charge myself for it.', 'That is good cloth. What did you give for it? You gave too much.', 'I do not lend. I say it first, and then we can be pleasant.'],
    foe: ['Eleven hundred. I have not forgotten the figure, and I will not.', 'I could forgive a blow. A blow costs nothing.', 'Have you come to pay? Then you have come for nothing.', 'You walk on my floor as if it were free.'],
  },
  driven: {
    friend: ['Two minutes. For you, two. What have you heard about the count?', 'Good. You are early. I trust people who are early.', 'I did not sleep. I had an idea about the voting. Listen.', 'You help me now and I help you next. I keep a list, and you are at the head of it.'],
    plain: ['Your name? No, I know it. I know them all. I practise.', 'Yes or no is enough. I have nine more to see.', 'Everyone tells me to rest. They are all behind me, I notice.', 'Which tribe do you vote in? It matters to me more than to you.'],
    foe: ['I have written your name down. That is all. I have written it down.', 'You will get tired. I do not.', 'Stand where you like. I shall go round.', 'I was told that you laughed. I hope that it was worth it.'],
  },
  upright: {
    friend: ['I thought you were wrong last month, and I said so to you and to nobody else. I would like you to do the same for me.', 'You may read any letter on this table. I have not written one that you could not read.', 'I have been asked to give my word on something, and I should like to hear what you think before I do.', 'I would lend you my name, and there is very little else of mine that I value.'],
    plain: ['I do not take presents. If there is something under your cloak, please leave it there.', 'I will hear you, and then I will hear the other side, and then I will tell you both on the same day.', 'I cannot say that I agree. I would sooner tell you now.', 'If you ask me whether it is allowed, yes. If you ask me whether I would do it, no.'],
    foe: ['I shall speak against you, and I shall tell you why, and you will not like it.', 'I return your greeting because it is right to return a greeting.', 'I have asked myself whether I am unjust to you. I took some time over it. I am not.', 'I do not hate you. I have looked at it carefully, and it is only that I would not leave you alone with my keys.'],
  },
  warm: {
    friend: ['Look who it is! Look, all of you, look who it is! How thin you are, have you eaten, of course you have not eaten.', 'I was going to send you some pears, and then I thought, no, I will make him come for them, and here you are.', 'My dear, my dear. Tell me about your people. All of them. Begin with the smallest.', 'I cried when I heard. Then I heard it was not true, and I cried again. Come here.'],
    plain: ['Sit by me, that chair is terrible, everybody hates that chair, I must do something about that chair.', 'I am sure I know your cousin. Do I know your cousin? I must know somebody of yours.', 'You have come at the right time, there is far too much soup.', 'Oh, do not stand on ceremony, nobody can hear us but the cook.'],
    foe: ['I wept over it, if you want to know. Then I stopped.', 'I asked everybody what I had done to you. Nobody could tell me.', 'There was a cup here that we kept for you. I have given it to the cook.', 'I cannot be cold with people. It makes me ill. Please go before I am ill.'],
  },
  cool: {
    friend: ['You. Good.', 'I kept you a place.', 'I heard your step.', 'Stay as long as you like. I shall go on with this.'],
    plain: ['Yes?', 'I see.', 'You may leave it on the table.', 'So I understand.'],
    foe: ['No.', 'I have a visitor. He is coming later. I mention it now.', 'You are standing in the light.', 'I remember all of it. We need not go through it.'],
  },
  timid: {
    friend: ['Did anybody see you come? It does not matter. Did they, though?', 'I said yes to him, and now I do not know how to say no. You would know how.', 'I had a dream about you. It was all right in the end. Mostly all right.', 'Would you, would you mind very much walking home with me? It is only that it gets dark.'],
    plain: ['I have not said anything to anybody. About anything.', 'You go first. No, please. I would rather that you went first.', 'If they ask me, may I say that we talked about the weather?', 'I am sure that you are right. I was sure that the other one was right, too.'],
    foe: ['Oh. I, no, I was just going out. I am going out now.', 'I never signed it. They told you that I signed it, and I never did.', 'Whatever I said, I am sorry that I said it. What was it?', 'I am not alone here. There is somebody asleep in the next room. He is quite large.'],
  },
  bold: {
    friend: ['Good, somebody to go with. Where are we going?', 'They said that it could not be done. Get your cloak.', 'I backed you with fifty denarii. Do not tell me on what.', 'If we are caught, it was my idea. If we are not, it was still my idea.'],
    plain: ['I like a man who knocks. Come in and quarrel with me.', 'You think too long. I can see you doing it.', 'Ask. The worst I can do is say no, and I hardly ever do.', 'Is it true, what they say of you? A pity. It was a good story.'],
    foe: ['Here I am. You need not say it to other people any more.', 'You were behind me once. I should like you in front, from now on.', 'No friends with you today? Nor with me. Well, then.', 'I am not afraid of you. I wanted you to have it from me.'],
  },
  learned: {
    friend: ['Listen to this. No, wait, I have lost it. It was in the second roll. Listen to this, instead.', 'I have thought of an answer to what you said in the spring. You were wrong, and most interestingly.', 'I have begun a history. You are in it. Only a little, so far.', 'You are the only one who laughs in the right places.'],
    plain: ['Do you read? No. Well, there are other virtues. Hesiod names several.', 'The word that you used just now is not a word. But I know what you meant.', 'Mind the ink. Mind the other ink.', 'There are, broadly, three opinions on that, and I hold a fourth.'],
    foe: ['Aesop has one about you. It is quite short.', 'I looked for something to say to you, in four authors. Nobody had met anything like it.', 'You are in my history as well. I would not look for it, if I were you.', 'Your grammar is as good as your word. I mean that it is not good.'],
  },
  proud: {
    friend: ['I told my doorkeeper that you may come in by the front. He was surprised.', 'We do not say thank you in my family. I mention it, so that you will know what this is.', 'Sit there. It was my grandfather\'s. Nobody sits there.', 'I spoke of you to my cousins. By name.'],
    plain: ['You were announced, I believe. I was not listening.', 'I do not think that our families have met. On a level, I mean.', 'One moment. I am being looked at by my ancestors. Now, what is it?', 'Somebody will see to it. I do not know who. There is somebody.'],
    foe: ['Am I to be spoken to by this? Apparently I am.', 'We had doorkeepers of your sort once. We sold them.', 'You will find that I have not seen you.', 'My family has had better enemies.'],
  },
  easy: {
    friend: ['I was going to come and see you. I had got as far as my sandals.', 'Lie down, you make me tired. Now, who has done what to whom?', 'It can wait. I have never known a thing that could not. Except the melon.', 'I told them that you would see to it. Did you see to it? No matter.'],
    plain: ['Was it today? I thought that it was tomorrow. Well, we are both here.', 'You look as if you were going to ask me to do something.', 'I agree with you. I was agreeing with somebody else a moment ago, but I agree with you.', 'Mm? Yes. Do go on. I was listening to the pigeons.'],
    foe: ['I ought to be angry with you. Remind me on a cooler day.', 'You have come to be unpleasant. Could you do it sitting down?', 'I had almost managed to forget that you existed. It was going so well.', 'Let us say that we have quarrelled, and go home.'],
  },
};
