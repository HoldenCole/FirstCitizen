// Courtship (R874): where a man meets a woman, what can be talked of with her, what she makes of it, and the few scenes that
// belong to it. engine/amor.ts runs it; ui/amor.tsx is the page. Lines are told in turn, so that no two months read alike.
// Women and men sat together at the circus, as nowhere else (Ovid, Art of Love 1.135-162); Roman wives and daughters dined
// with the guests, which Greeks thought strange (Nepos, preface 6-7); the ring of betrothal was of iron (Pliny, NH 33.12);
// girls gave their dolls to Venus before the wedding (Persius 2.70); a man who broke a betrothal in the late empire paid
// back the pledge fourfold (Theodosian Code 3.5.11).
import type { Pick } from '../engine/scenae';

export type Topic = 'versus' | 'dei' | 'forum' | 'ioci' | 'sui' | 'rus' | 'res' | 'longe';
export type AmorPlace = 'ludi' | 'cena' | 'templum';

/** Whom the lines are about: her name, the man who can give her away, and whether the house is Christian or humble. */
export interface Her { n: string; fa: string; x: boolean; hum: boolean; /** the other man, where there is one */ r: string }
type Line = string | ((h: Her) => string);
export const say = (l: Line, h: Her): string => (typeof l === 'string' ? l : l(h));

export interface TopicDef {
  /** as it stands on the button, and in "she loves …" */
  name: string; of: string;
  /** what can be seen of it across a room: the second taste of hers is always the one that shows */
  clue: [Line, Line];
  love: [Line, Line, Line]; so: [Line, Line]; hate: [Line, Line];
  /** what she writes back */
  letter: Line;
  /** what can be bought for it, what it costs beside the others, and how she takes it */
  gift: string; dear: number; given: Line;
}
export const TOPICS: Record<Topic, TopicDef> = {
  versus: {
    name: 'Plays and verses', of: 'plays and verses',
    clue: ['She is saying something under her breath, and it scans.', 'There is ink on two of her fingers, and she is hiding them in her sleeve.'],
    love: [
      'You quote a line, and get the end of it wrong. She gives you the right one, and then the eleven after it.',
      'She wants to know why nobody in a tragedy ever simply leaves the house. You talk about it until the lamp has to be filled.',
      'She shows you four lines of her own, and then will not let go of the tablet. They are good. You say which word you would change, and she had thought so too.',
    ],
    so: ['She has seen one play, and the man behind her was eating onions. She listens politely.', '"That is pretty," she says. "What does it mean?" You find that you are not sure.'],
    hate: ['Her cousin read his own verses aloud at dinner for a whole winter. She looks at the door.', 'You begin on a poem. At the ninth line she asks whether there are many more.'],
    letter: 'She answers by the same boy. She has turned your letter into verse, and improved you.',
    gift: 'a roll of verses, copied fair', dear: 1, given: 'She has read it before you are at the corner of the street. You know, because she calls down from the window that the third one is a cheat.',
  },
  dei: {
    name: 'What she prays for', of: 'the things that people pray for',
    clue: [(h) => (h.x ? 'She has a small fish of green glass on a cord, and when somebody speaks to her she holds it.' : 'She has a thread tied round one wrist, as people do who have made a vow.'), (h) => (h.x ? 'Her lips move for a moment before she eats anything.' : 'Somebody near her spills his wine, and she makes a small sign with her hand before she knows that she has done it.')],
    love: [
      'She dreams, and writes the dreams down, and two of them have come true. She tells you about the one that has not.',
      'You say that you do not know if anybody listens. "Nor do I, always," she says. "I go on. It is like writing to my cousin in Spain."',
      'There is a low place in the wall where her grandmother knelt to pray. The plaster is worn into a hollow by one hand. She puts hers in it, and then asks you to try yours.',
    ],
    so: ['"I do what is done on the right days," she says. "My nurse worries about the rest of it."', 'She agrees with everything that you say about heaven, in the voice that people use for the weather.'],
    hate: ['"My aunt did everything that they told her to," she says. "She died in April." You talk about something else.', 'You tell her about a sign that somebody saw. She asks what he had been drinking.'],
    letter: 'There is a sprig of something in her answer, for luck. "Keep it or burn it," she writes, "but do not throw it away."',
    gift: 'a small silver lamp, to pray by', dear: 1.5, given: (h) => `She lights it the same night. Her ${h.fa} tells you that it has burnt every night since, and what oil costs.`,
  },
  forum: {
    name: 'The news of the Forum', of: 'the news of the Forum',
    clue: ['Two old men are arguing about who will get what this year, and she has moved half a step nearer to hear.', 'Somebody gets a great man\'s name wrong. She puts it right without turning her head.'],
    love: [
      'She knows whom her uncle spoke for, whom he said that he spoke for, and what he got for the difference.',
      'She asks who pays for it all. You tell her. She asks who pays him. Nobody has ever asked you that before.',
      'You tell her about a man whom you need and cannot bear. "Ask him for something small," she says. "He will like you for it." It works.',
    ],
    so: ['She hears the news all day, through the wall. She had hoped for something else.', 'She says all the right names, and there is a yawn behind the last of them.'],
    hate: ['"Is it always about who hates whom?" she says. You think about it, and it is.', '"Men come here and talk of that," she says. "They stay until the wine is gone, and nothing is ever settled."'],
    letter: 'She sends you three lines about your news, and a fourth about a man whom you had not noticed. You notice him now.',
    gift: 'a writing case with a good lock', dear: 1, given: 'She tries the lock, twice. "Nobody in this house has ever given me a thing with a lock," she says.',
  },
  ioci: {
    name: 'Jokes and gossip', of: 'a good story',
    clue: ['She is telling a story to two others, with all the voices, and one of them has had to sit down.', 'A fat man has sat on a wet bench. Everybody is pretending that they did not see it, and her shoulders are shaking.'],
    love: [
      'You tell her about the auctioneer and the goose. She laughs so loudly that her aunt looks round the door, and then the aunt has to be told it too.',
      (h) => `She does her ${h.fa}, coming home and finding the bill for the oil. She has his cough exactly. You will never be able to look at him again.`,
      'She asks what is the most foolish thing that you ever did. You tell her, and it is the truth. She tells you hers, and hers is worse.',
    ],
    so: ['She smiles at the right place. It is a small smile, and it goes home early.', 'She says that it is very funny. She says it quite gravely.'],
    hate: ['You tell the one about the widow and the soldier. There is a silence. "He was somebody\'s son," she says.', 'She does not see why the man in the story had to fall down the well, and by the end neither do you.'],
    letter: 'Her answer is one line long. You laugh out loud in the street.',
    gift: 'a clay figure of a fat actor', dear: 0.3, given: 'It has her uncle\'s face. She stands it where he will see it.',
  },
  sui: {
    name: 'The people of her house', of: 'the people she grew up with',
    clue: ['She has a small boy by the hand who is not hers, and is answering every one of his questions.', 'She has an old blind woman on her arm, and is telling her quietly everything that there is to be seen.'],
    love: [
      'You ask about everyone in the house, down to the cook\'s boy, and the next time you remember the names. She looks at you as if you had done something difficult.',
      'She tells you what her grandfather said on the day that he died. It was about a mule. You both laugh, and then she has to wipe her eyes.',
      'Her cousin\'s baby is asleep on her arm. She puts it on yours without asking, and goes to see about the wine. It goes on sleeping.',
    ],
    so: ['"They are all well," she says of her people, and that is the end of that road.', 'She answers for each of them in turn, like somebody counting the linen.'],
    hate: ['She has been hearing about her family since she could sit up. She asks if you would very much mind not.', (h) => `You ask after her ${h.fa}. "He is in the next room," she says, "if it was him that you came to see."`],
    letter: 'Two whole pages, about everybody in the house. The last of it is from a small cousin, who has drawn a horse.',
    gift: 'a basket of figs for the whole house', dear: 0.3, given: 'Everybody in the house eats them. The porter opens the door now before you have knocked.',
  },
  rus: {
    name: 'The country, and animals', of: 'the country and its animals',
    clue: ['There is something alive in the fold of her cloak. It puts out a beak, and she puts it back.', 'Her nose is burnt by the sun, and she has not powdered it, as the others have.'],
    love: [
      'She can tell what the weather will do from how low the swallows are, and she makes you a bet for the evening. You pay it, wet through.',
      'You speak of how a field smells after rain. She shuts her eyes. "Go on," she says.',
      'She has been up since before light with a sick puppy. It is asleep now, in a basket by the hearth, and she lets you hold the lamp while she looks.',
    ],
    so: ['She likes the country, she says, for about four days.', 'She asks how many legs a locust has. She is being polite.'],
    hate: ['"Mud," she says. It is the whole of what she thinks about the country.', 'She was once chased by geese. She does not tell it as a funny story.'],
    letter: 'She writes about a mule on her grandfather\'s farm that will not walk past a certain tree. She thinks that the mule is right. There is a piece of the bark in the letter.',
    gift: 'a puppy', dear: 0.8, given: 'It is sick on your shoe. She has never liked anything so much.',
  },
  res: {
    name: 'Money, and running a house', of: 'running a house well',
    clue: ['She is counting something on her fingers, under the edge of her cloak, and is not pleased with the sum.', 'She has asked what the wreaths cost, and has just got two for the price of one.'],
    love: [
      'She has found out how the steward steals. It is in the oil. She shows you the two columns, and you have never seen anybody so happy.',
      'You tell her what your house costs in a month. She asks three questions, and you go home and change your wine merchant.',
      'She knows what she would do with a thousand denarii of her own. She would buy into a tile works. She has been to look at the tile works.',
    ],
    so: ['She can keep accounts. She does not see that it is a thing to talk about.', 'You tell her what oil costs now. She says that it seems a great deal, or not very much.'],
    hate: [(h) => `"Do you know what I cost?" she says. "My ${h.fa} does. He has it written down." That is the end of the talk about money.`, 'She looks out of the window until you have finished with the price of land.'],
    letter: '"I have added up your figures," she writes. "You are eleven richer than you thought."',
    gift: 'a pair of jeweller\'s scales, true to a grain', dear: 1, given: 'She weighs her earrings, and then her aunt\'s. One of the aunt\'s is not gold. It is a wonderful evening.',
  },
  longe: {
    name: 'Far places', of: 'far places',
    clue: ['She has got hold of somebody\'s Greek doctor, and is asking him what he could see from his own door at home.', 'A man goes by with a blue pattern on his arms. Everybody looks away. She has turned right round.'],
    love: [
      'She asks what it is like at sea at night. You tell her what you know, and she can tell which part of it is out of a book.',
      'She has scratched a map of the world on a wax tablet. Spain is the wrong way up. You put in two rivers for her.',
      '"If you could wake up anywhere," she says. You each say a place at the same time, and it is the same place.',
    ],
    so: ['"It sounds hot," she says of Egypt.', 'She goes with you over the Alps, and is glad when you are down.'],
    hate: ['"People go to such places," she says, "and other people get a letter about it." You do not ask who it was.', 'She was sick on the ferry at Ostia, and would rather not hear about ships.'],
    letter: '"Tell me more about the road," she writes, "and leave out the inns."',
    gift: 'a shell from the outer Ocean, set in silver', dear: 1.6, given: 'She holds it to her ear, and does not hear a word that anybody says to her.',
  },
};
export const TOPIC_KEYS = Object.keys(TOPICS) as Topic[];
/** What a trait of hers makes her fond of: this one can be read from her face, or from what is said of her. */
export const FOND: Record<string, Topic> = { pious: 'dei', scholarly: 'versus', greedy: 'res', diligent: 'res', shrewd: 'forum', ambitious: 'forum', generous: 'sui', charismatic: 'ioci', brave: 'longe', content: 'rus', calm: 'rus', wrathful: 'forum' };

export const LETTER_SO = ['She thanks you for your letter. It is a well-made answer, and might have been to anybody.', 'Her answer comes in four days. Everyone is well.', 'She writes back. It is a neat hand, and there is a good deal of room left at the bottom.', '"I read your letter to my aunt," she writes. You try to remember what was in it.'];
export const LETTER_HATE = ['No answer comes. The boy says that she read half of it.', 'She sends your letter back, with the spelling put right.'];
export const GIFT_SO = ['She thanks you, and puts it with the other things.', 'She says that you should not have. You begin to think so too.', 'She holds it as if it might belong to somebody else.', 'It is much admired by her aunt, who asks what you paid.'];
export const GIFT_HATE = ['She thanks you. A week later you see it on the porter\'s daughter.', '"For me?" she says, and turns it over, to see if she has it the wrong way up.'];

// ——— where they are met ———
export const PLACES: Record<AmorPlace, { name: string; line: Line; go: Line }> = {
  ludi: { name: 'The races', line: 'Men and women sit together at the Circus, as they do nowhere else, and the benches are narrow.', go: 'You do not see who won. You are looking along the benches.' },
  cena: { name: 'A dinner', line: (h) => (h.hum ? 'A neighbour has killed a pig. Everybody in the street will be there, and all of their daughters.' : 'A friend has asked nine to dinner. In Rome the wives and daughters dine too, whatever they do in Athens.'), go: (h) => (h.hum ? 'There is one lamp to each table, and more people than stools.' : 'You are on the third couch, between a banker and a pillar. It is a good place to look from.') },
  templum: { name: 'A temple', line: (h) => (h.x ? 'There is a vigil tonight at a martyr\'s tomb, and half the city walks out to it with lamps.' : 'It is the feast of some goddess or other. The women bring flowers, and stand about on the steps afterwards.'), go: (h) => (h.x ? 'You carry your lamp, and look at the faces over the other lamps.' : 'You have brought a flower too, so as to have a reason. Nobody is deceived.') },
};
export const NOBODY = 'You come home early. There was nobody there whom you had not met.';

// ——— a visit, seen alone, her father ———
export const ALONE = [
  'Her nurse is looking at the moon, very hard, with her back to you. You have as long as it takes the nurse to get tired of it.',
  'You are on one side of the garden wall, and she is on the other. After a while you forget the wall, and she has to remind you to whisper.',
  'She has come out to see to the lamp in the lane. It has never needed so much seeing to.',
  'You sit with your back to the wall, and she with hers to the other side of it. Neither of you can see the other\'s face, and everything is easier to say.',
];
export const CAUGHT: Line[] = [
  (h) => `A dog finds you, and then everybody does. Her ${h.fa} does not raise his voice, which is worse.`,
  'The gardener has a lantern, and opinions.',
  (h) => `You are half over the wall when you see that her ${h.fa} is sitting under the fig tree. He has been there the whole time.`,
  'You have been whispering for some time before you find out that it is her aunt.',
];
export const PROSPECTS = { ok: ['You tell him where you mean to be in ten years. He hears it with his head on one side, like a man who is told the price of a field, and thinks that it is not too much.', 'He asks about your debts before he asks about your grandfathers. You have an answer ready for both.', 'You talk about drains for an hour. He says to his steward afterwards that you are a serious man.'],
  bad: ['You speak very well for as long as he is looking at you. That is for about the first half.', 'He asks what you would do if it all went wrong. You had not thought about that, and he sees it.'] };
export const LESS = 'You tell him that a smaller dowry would do. He is surprised, and then suspicious, and then very nearly warm.';
export const TURN = (h: Her): string => (h.hum ? 'There is a wall of his that the magistrates want down. You know one of their clerks. The wall stays up.' : 'There is a thing that he has wanted from the magistrates for a year. You see to it, and say nothing about it, and somebody tells him.');

// ——— the answer ———
export const YES: Line[] = [
  (h) => `Her ${h.fa} says yes. He says it at some length. In the middle of it you see that the door behind him is open by the width of a hand, and that somebody is standing at it on one foot.\n\nYou put the ring on her finger yourself. It is iron, as the custom is, and a little too big. She closes her hand on it, so that it will not fall off.`,
  (h) => `"Well," says her ${h.fa}, "she has been telling us so at every meal. It will be a great relief to talk about something else."\n\nThe ring is of iron, as the custom is. ${h.n} looks at it for some time. "It will rust," she says. You say that you will get her another. "No," she says.`,
  (h) => `He says yes, and calls for the good wine, and it is not until the second cup that anybody thinks of telling ${h.n}. She is in the next room. She has heard every word. She has on her best earrings, and one of her cousin's.\n\nYou give her the iron ring. "I had an answer ready," she says, "in case you were nervous."`,
];
export const YES_STRANGE: Line[] = [
  (h) => `Her ${h.fa} says yes, and sends for her. ${h.n} comes in, and stands where she is told to, and you put the iron ring on her finger. Her hand is quite cold. "Good day," she says. You have some months to find out who she is.`,
  (h) => `It is agreed. The two of you are left alone to talk, with an aunt, for as long as it takes to fetch the tablets. ${h.n} turns the iron ring round, once each way. "What do people call you," she says, "at home?"`,
];
export const NO_FOND: Line[] = [
  (h) => `He says no. You are at the end of the street when somebody runs after you. It is ${h.n}, with no cloak on. "He said no to my uncle, too, about the horse," she says. "He sold it to him in the autumn." Then she goes back, before she is missed.`,
  (h) => `He says no. He is very civil about it. Behind him something is thrown at a wall, in another room, and breaks. "She is a good girl," says her ${h.fa}. "She will come round." There is another crash.`,
];

// ——— the scenes: each is told once in the life of a house ———
export interface AmorPick extends Pick { w?: number; h?: number; badW?: number; badH?: number; /** the rival's suit */ rv?: number; badRv?: number; /** part of the dowry given up */ less?: number; /** the wedding put off by so many months */ off?: number }
export interface AmorScene { key: string; title: string; /** not in a Christian house */ old?: 1; /** not for a widow */ girl?: 1; make: (h: Her) => { text: string; opts: AmorPick[] } }

/** She tells you something. */
export const VOX: AmorScene[] = [
  { key: 'libri', title: 'The Box Under the Bed', make: (h) => ({
    text: `She has sent her aunt to the other end of the house for something that is not there.\n\n"I have forty rolls," ${h.n} says quickly. "They are in a box, under the winter blankets. My ${h.fa} thinks that there are six. If I marry, everybody tells me, I shall have no time for that kind of thing." She listens for the aunt. "I should like to know who is going to be the one to tell me so."`,
    opts: [
      { say: '"Nobody in my house. Bring the box."', then: `"All forty?" she says. She has been holding on to the edge of the table, and now she lets go of it.`, g: {}, w: 10, k: 'yes' },
      { say: '"Bring it. I shall want to borrow some."', then: `"You will not turn down the corners," she says. It is not a question. She thinks for a moment. "You may have the ones with the thumb marks."`, g: { stress: -2 }, w: 7, k: 'borrow' },
      { say: '"There is a great deal to do in a house."', then: `"Yes," she says. "So I hear." The aunt comes back, and tells the family that you are a steady man.`, g: {}, w: -8, h: 6, k: 'no' },
    ] }) },
  { key: 'mortuus', title: 'The Other One', girl: 1, make: (h) => ({
    text: `She is wearing a cloak pin that is too big for her. It is a soldier's pin.\n\n"There was somebody before," says ${h.n}. "I was to have married him when the army came home. He had a fever, in the camp, and they sent me this. It was all quite in order. There was a letter." She turns the pin so that the light is off it. "I did not love him. I had met him four times. I cannot seem to stop wearing it. I thought that you should hear it from me."`,
    opts: [
      { say: '"Then wear it."', then: `She nods. She does not say anything for some time, and you do not either. The next time that you come she has it on, and the time after that she has not.`, g: {}, w: 11, k: 'wear' },
      { say: '"What was he like?"', then: `"He ate too fast," she says. "He was kind to his horse." Then she tells you the rest, and it takes until dark. You go home feeling that you have been to a funeral, and that you would have liked him.`, g: { stress: 2 }, w: 14, k: 'ask' },
      { say: '"I would sooner that you put it away."', then: `She takes it off at once, and lays it on the table between you. It stays there the whole evening. You wish that she had argued.`, g: {}, w: -7, k: 'off' },
    ] }) },
  { key: 'partus', title: 'What Happened to Her Cousin', girl: 1, make: (h) => ({
    text: `You are walking on the road outside the gate, with the aunt ten steps behind. ${h.n} stops at a tomb. It is small, and quite new.\n\n"She was nineteen," she says. "The child is called after me. He is a boy, but they had nothing else ready." She picks a dead leaf out of the letters. "Everybody says how well I shall look in the veil. Nobody ever talks about the next year. I should like somebody to talk about it, just once, and then I shall not ask again."`,
    opts: [
      { say: '"I am afraid of it too."', then: `She looks up. It had plainly never crossed her mind that you might be. "Good," she says, after a time. "That makes two of us." She takes your arm for the rest of the road.`, g: { stress: 2 }, w: 13, k: 'too' },
      { say: '"You shall have the best midwife in Rome, and a doctor in the house."', then: `"I shall hold you to it," she says. You go and find the woman that same week, and pay her something to remember you by.`, g: { money: -150 }, w: 9, k: 'midwife' },
      { say: '"Every woman thinks so, and the streets are full of children."', then: `"Yes," says ${h.n}. "They are." She walks back beside her aunt.`, g: {}, w: -11, k: 'street' },
    ] }) },
  { key: 'nutrix', title: 'The Nurse Comes Too', make: (h) => ({
    text: `Her nurse is about eighty, and deaf when it suits her. She has sat in the corner through every one of your visits. She calls you "that one".\n\n"She will have to come with me," says ${h.n}. "I know what she is like. She put salt in the last one's wine. But she has had me since I was an hour old, and there is nobody else here who remembers to cut up her meat." In the corner the old woman says to nobody that that one has got mud on the floor again.`,
    opts: [
      { say: '"She shall have the warm room, by the kitchen."', then: `${h.n} kneels down and shouts it into the nurse's ear. The old woman looks you up and down. "He's thin," she says. It is a beginning.`, g: { money: -40 }, w: 10, k: 'warm' },
      { say: 'Go over, and shout to her that you are honoured.', then: `"What does he want?" says the nurse, very loudly. "He says that he is honoured!" "He's what?" It goes on for some time. ${h.n} has to go and stand in the passage.`, g: { stress: -3 }, w: 8, k: 'shout' },
      { say: '"I have servants enough."', then: `"Yes," she says. "I am sure they are very good." The nurse, who is deaf, begins to cry.`, g: {}, w: -10, k: 'no' },
    ] }) },
  { key: 'frater', title: 'Two Earrings', make: (h) => ({
    text: `You say that you like her earrings. ${h.n} goes red.\n\n"They are glass," she says. "The real ones were my grandmother's. My cousin Marcus asked me for the loan of them, in March, until the Ides. He plays dice. He is not a bad boy. He is just never going to stop." She looks at the door. "They are with a man behind the fish market. My ${h.fa} has not noticed. He says how well they look."`,
    opts: [
      { say: 'Go and buy them back.', then: `The man behind the fish market is very sorry to part with them. You give them to her in a twist of cloth, with a mackerel round it. She laughs until she has to hold on to the door, and then she is not laughing.`, g: { money: -250 }, w: 15, k: 'buy' },
      { say: '"I never saw a thing."', then: `"No," she says gratefully. "They are very good glass." The two of you admire them, whenever you meet, a little louder than you need to.`, g: {}, w: 7, k: 'glass' },
      { say: (`Tell her ${h.fa}. It is his money.`), then: `He is much obliged to you. There is shouting, and Marcus is sent to an uncle in the country. ${h.n} does not come in while you are there.`, g: {}, w: -14, h: 12, k: 'tell' },
    ] }) },
  { key: 'vir', title: 'She Asks You', make: (h) => ({
    text: `"May I ask you something?" says ${h.n}. "It is not a polite thing to ask."\n\nShe has sent the maid out for a shawl. There is a shawl on the back of the chair.\n\n"If you went to my ${h.fa}, and he said yes, and I said no. What would you do?" She has gone quite white, but she goes on looking at you. "I have asked two others. One of them laughed, and one of them said that it had never come up."`,
    opts: [
      { say: '"I should go home."', then: `"Just that?" "And be sorry." She thinks about it for a long time. "That is the right answer," she says. "I did not know what the right answer was until you said it."`, g: {}, w: 13, h: -3, k: 'home' },
      { say: '"I should ask what I had done, and come back when I had mended it."', then: `"And if it could not be mended?" "Then I should at least know what it was." She laughs. She has got her colour back.`, g: {}, w: 9, k: 'mend' },
      { say: '"It would be for him to say, and not for you."', then: `"I see," she says. "Thank you. That was honest." The maid comes in with the shawl, and she puts it on. Her ${h.fa} hears of it, and thinks that you are a sensible man.`, g: {}, w: -13, h: 8, k: 'his' },
    ] }) },
];

/** There is another man. `r` is his name. */
export const RIVAL: AmorScene[] = [
  { key: 'lucerna', title: 'Another Lamp at the Door', make: (h) => ({
    text: `Somebody else's boy is sitting on ${h.n}'s step with somebody else's lantern. A moment later ${h.r} comes out. He sees you, and stands aside, and holds the door for you, as if it were his.\n\n"You will find her in very good spirits," he says. "I left her so."`,
    opts: [
      { say: '"Then I have only to keep her so."', then: `He cannot think of anything. You see him still trying to, halfway down the street. ${h.n} was behind the door.`, bad: `It comes out badly, and he waits politely until you have finished. "Good night," he says. ${h.n} was behind the door.`, g: {}, bg: {}, p: 0.55, w: 6, rv: -10, badW: -2, badRv: 6, k: 'keep' },
      { say: 'Say nothing. Go in, and stay later than he did.', then: `You stay until the oil gives out. She does not seem to mind it. Her ${h.fa} does, and says so in the morning.`, g: {}, w: 8, h: -4, k: 'late' },
      { say: `Go in to her ${h.fa} first.`, then: `He is pleased that somebody has thought of him. The other one walked straight past. You talk about roof tiles, and he sees you to the door himself.`, g: {}, h: 7, k: 'father' },
    ] }) },
  { key: 'violae', title: 'A Bigger Bowl', make: (h) => ({
    text: `You have brought violets. There is a bowl of violets on the table already, and it is a bigger bowl.\n\n"${h.r} was here," says ${h.n}. "He tells me that they are from his own garden. He goes out before it is light, with his own hands." She moves a leaf. "I saw him buy them, in the fish market. He beat the woman down to two coppers."`,
    opts: [
      { say: '"I paid three."', then: `"Three!" says ${h.n}. She takes his out of the bowl, and puts yours in.`, g: {}, w: 9, rv: -4, k: 'three' },
      { say: 'Send for every violet in the market.', then: `They come on a cart. They fill the hall and the passage, and nobody can get to the kitchen. ${h.r}, who calls the next day, has to be let in by the yard.`, g: { money: -60 }, w: 4, rv: -14, k: 'cart' },
      { say: '"They are very fine. He has taken trouble."', then: `She gives you a long look. "He has," she says. "You are a fair man." Afterwards you cannot decide whether that is a good thing to be.`, g: { stress: 1 }, w: 5, h: 4, k: 'fair' },
    ] }) },
  { key: 'locus', title: 'Somebody Is in Your Seat', make: (h) => ({
    text: `It is a day at the races. You had sent a boy to keep the place next to ${h.n}, and the boy is still there. He is standing in the gangway with a coin in his hand, looking guilty. ${h.r} is in the seat.\n\n"I am so sorry," he says. "Was it somebody's?" On the other side of him ${h.n} is reading the list of horses very hard, upside down.`,
    opts: [
      { say: 'Sit down behind them, next to the aunt, and make the aunt laugh.', then: `By the fourth race the aunt is weeping into her cloak, and ${h.n} has turned right round to hear. ${h.r} sees a good deal of horses that day.`, bad: `The aunt is deaf on that side. You tell it to her three times. ${h.r} turns round and asks if you would mind.`, g: {}, bg: { stress: 2 }, p: 0.6, w: 7, rv: -8, badRv: 4, k: 'aunt' },
      { say: '"It was mine. It is again."', then: `There are some of your own people on the bench behind. He looks at them, and finds that he had promised to sit with his mother.`, bad: `He does not get up. The whole row is looking, and in the end it is you who must go and sit somewhere else.`, g: {}, bg: { dignitas: -1 }, p: 0.5, rv: -15, badW: -4, k: 'up' },
      { say: 'Bow to her, and go home before the end.', then: `A note comes the next day. "You missed the crash," it says. "I should have liked you to see it. The seat was empty by then." You go about for the rest of the week with it in your sleeve.`, g: { stress: -2 }, w: 6, rv: 3, k: 'bow' },
    ] }) },
  { key: 'fama', title: 'What He Told Her People', make: (h) => ({
    text: `"I am to ask you about your debts," says ${h.n}.\n\nShe has it written on her hand. "It was ${h.r}. He was sorry to have to say it. He says that you owe money to four men, and that you snore, and that your house at the back is falling down." She looks at the hand again. "My ${h.fa} did not like the part about the house. I have told him that everybody snores."`,
    opts: [
      { say: 'Lay your accounts open on the table.', then: `He goes through them with one finger, and it takes the whole of the evening. "Four men," he says at last. "I make it none that I would lose sleep over." He sends for ${h.r}'s next.`, g: { stress: 2 }, h: 9, rv: -7, k: 'books' },
      { say: '"Only three. And it is the front of the house."', then: `It takes her a moment. Then she says it over to her ${h.fa} through the door, and you hear him laugh, which you had not known that he could do.`, g: {}, w: 8, k: 'three' },
      { say: 'Say what you have heard about him.', then: `It is a good deal, and most of it is true. Her ${h.fa} writes some of it down. ${h.n} looks from one of you to the other as if she were buying a mule.`, g: {}, w: -5, rv: -16, k: 'him' },
    ] }) },
];

/** Between the ring and the day. */
export const SPONSA: AmorScene[] = [
  { key: 'velum', title: 'The Colour of the Veil', make: (h) => ({
    text: `The bride's veil is dyed the colour of a flame. ${h.n} has dyed hers herself, as a bride should, and it is the colour of a brick.\n\nShe has it on. She has come to the door in it, so as to have it over with. "The whole house has been so kind," she says. "Nobody has said one word."`,
    opts: [
      { say: '"Wear it. I shall be able to find you."', then: `She takes it off, and looks at it, and puts it on again. "In a fog," she says. "At night." She is going to wear it.`, g: {}, w: 9, k: 'wear' },
      { say: 'Buy her the best that is to be had.', then: `It comes in cedar shavings, and it is exactly the colour of a flame. She thanks you. She keeps the other one, too, and you are not supposed to know.`, g: { money: -90 }, w: 5, h: 3, k: 'buy' },
      { say: 'Say one word.', then: `The word is "brick". There is a terrible silence, and then a snort, from under the veil, and after that nobody in the house can stop.`, bad: `The word is "brick". The door shuts. You stand in the street for some time, thinking of better words.`, p: 0.6, g: { stress: -3 }, bg: {}, w: 13, badW: -8, k: 'word' },
    ] }) },
  { key: 'dos', title: 'He Wants to Talk About the Money', make: (h) => ({
    text: `${h.n}'s ${h.fa} has asked you to walk round the garden with him. You go round it four times. He admires his own beans.\n\n"About the dowry," he says, at the beans. "It is all there. Nobody is saying that it is not all there. It is only that some of it is in a ship." Behind an upstairs shutter somebody is listening. You can see the shutter breathing.`,
    opts: [
      { say: '"Then let us say four parts in five, and call it settled."', then: `He shakes your hand for a long time. At dinner he calls you his son, and has to go out and see to something. The shutter has opened, and there is a hand waving at it.`, g: {}, w: 8, h: 0, less: 0.2, k: 'less' },
      { say: '"We agreed on a sum."', then: `"We did," he says. "Of course we did." He finds it somewhere. ${h.n} says nothing about it at all, and her ring has been moved to the other hand.`, g: {}, w: -7, k: 'sum' },
      { say: '"Which ship?"', then: `It is a real ship. You know somebody at the harbour who knows the captain. She comes in ten days later, with the whole of it, and some very good olives.`, bad: `There is no ship. He says so, in the end, on the fifth time round. It is not a thing that a man should be made to say in his own garden. You let a fifth of it go after all.`, g: {}, bg: {}, p: 0.55, w: 5, badW: -4, k: 'ship' },
    ] }) },
  { key: 'bubo', title: 'Something on the Roof', old: 1, make: (h) => ({
    text: `There has been an owl on ${h.n}'s roof. It sat there for the whole of the forenoon, in the sun, looking at everybody. Two people have been sick. The aunt has taken to her bed.\n\n"They say that we must put it off," says ${h.n}. "For three months. They say that it was looking straight at my window." She lowers her voice. "It was looking at the gutter. There is a nest of mice in the gutter. I have been trying to tell them since the morning."`,
    opts: [
      { say: '"Three months is not so long."', then: `"It is ninety-one days," she says. "I have counted." But the aunt gets up, and her ${h.fa} breathes again, and says that he had always known you for a man of sense.`, g: {}, w: 3, h: 8, off: 3, k: 'wait' },
      { say: 'Pay a diviner to find that owls are lucky.', then: `He finds it in a very old book. He finds that they are luckiest of all in the forenoon. The aunt eats an egg.`, g: { money: -50 }, w: 6, k: 'pay' },
      { say: 'Get up on the roof yourself, and bring down the mice.', then: `You come down with a tile, a nest and eleven mice, in front of the whole family. Nobody can think of anything to say about omens. ${h.n} has the mice put somewhere safe.`, bad: `You come down rather faster than you went up. The aunt says that there it is: that was what the owl meant.`, g: {}, bg: { health: -3 }, p: 0.65, w: 12, badW: 6, k: 'roof' },
    ] }) },
  { key: 'pupa', title: 'The Last of the Dolls', old: 1, girl: 1, make: (h) => ({
    text: `Before the wedding a bride gives her dolls to the goddess, and is a child no more. ${h.n} has them in a row on the bench. There are five. Four of them are quite calm about it.\n\nThe fifth is made of wood, and her nose has gone, and one of her arms is a spoon. "Would it be very bad," says ${h.n}, not looking at you, "if there had only ever been four?"`,
    opts: [
      { say: '"I count four."', then: `"So do I," she says. She puts the fifth one under her cloak. The goddess, as far as anybody has ever heard, did not ask.`, g: {}, w: 11, k: 'four' },
      { say: '"Let her come too. We have a spare spoon."', then: `She has to sit down. The doll goes into the chest with the linen, between the good sheets, with both of her arms for the first time in years.`, g: { stress: -2 }, w: 10, k: 'spoon' },
      { say: '"It is time to put such things away."', then: `She gives all five. She does it very well, and everybody says so. On the way home she holds the empty cloth folded up small.`, g: { dignitas: 1 }, w: -8, h: 3, k: 'five' },
    ] }) },
  { key: 'risus', title: 'What Somebody Told Her', make: (h) => ({
    text: `"I am told that you laughed," says ${h.n}.\n\nYou have no idea what she means. "At the baths. Somebody asked if you were marrying for love, and you laughed, and everybody laughed." She is folding a piece of linen, and folding it again. It cannot get much smaller. "I only want to know what sort of a laugh it was."`,
    opts: [
      { say: '"I was found out. That sort."', then: `She stops folding. She goes on looking at the linen, and one corner of her mouth is not doing as it is told. "I see," she says. "That sort."`, g: {}, w: 12, k: 'found' },
      { say: '"The sort that a man laughs at the baths. I am sorry for it."', then: `"Thank you," she says. She shakes out the linen, and holds one end of it out to you, and you fold it together.`, g: { stress: 1 }, w: 8, k: 'sorry' },
      { say: '"Who told you?"', then: `She tells you. It was a friend of yours. "I did not ask you that so that you should ask me who," she says.`, g: { influence: 1 }, w: -5, k: 'who' },
    ] }) },
];

/** What is wrong with the other man, when somebody has gone and looked. */
export const FAULTS_OF = ['He has buried two wives, and is still in the courts about both of the dowries', 'He has promised the same farm to three men', 'He keeps a second household across the river, and it has a very large grocer\'s bill', 'His mother has already chosen, and it is not this one', 'He owes his tailor, his barber, and the man who lends to barbers'];
/** Men of the street who court where a humble man does. */
export const STREET_RIVALS: [string, string][] = [['Titus Oppius', 'who has two mules'], ['Gaius Numisius', 'who sells lamps'], ['Marcus Fadius', 'who has his uncle\'s shop'], ['Lucius Pupius', 'who has been to Spain'], ['Quintus Tuccius', 'who is something at the docks'], ['Publius Seius', 'who sings']];
export const LOST: Line[] = [
  (h) => `${h.n} is to marry ${h.r}. Her ${h.fa} tells you so himself, and gives you a very good dinner. She does not come down.`,
  (h) => `There are garlands on ${h.n}'s door, and they are not for you. ${h.r} has asked for her, and has her.`,
];
export const NOT_HIM: Line[] = [(h) => `${h.r} has asked for ${h.n}. Her ${h.fa} was ready to say yes, and she would not come out of her room for three days. He has been told to wait.`];

/** The day itself, for two people who know each other (engine/coniunx.ts nuptiae_meae). */
export const COURTED_DAYS: ((v: { N: string; x: boolean }) => string)[] = [
  (v) => `A bride must not look glad. It is thought to be hard on her mother. ${v.N} walked the whole way from her door to yours with her eyes on the ground and her mouth turned down, like somebody walking behind a bier, and at the second corner you saw that the veil was shaking. She was trying so hard not to laugh that she had to be held up by both elbows. The women said how touching it was.\n\n${v.x ? 'The priest joined your hands, and said the blessing over them.' : 'You gave her fire and water at the door.'} "Where you are Gaius," she said, "I am Gaia," and then, so that only you could hear, "Is there anything to eat?"`,
  (v) => `They pull a bride out of her mother's arms. It is only for show, and her mother is supposed to hold on. ${v.N} had it wrong. She was out of the door before anybody had got hold of her, and had to be sent back in to be taken.\n\nThe torches went ahead, and the boys sang. They had made up a verse about the number of times that you had been seen in her street. ${v.x ? 'The priest was waiting, and joined your hands.' : 'You lifted her over your threshold, and gave her fire and water.'} "Where you are Gaius, I am Gaia," said ${v.N}. "I have said it to the cat every night for a month. The cat has been very patient."`,
  (v) => `You had thought that you would be quite calm. You have stood in front of a great many people. But she came out under the veil, on the arm of a small boy with a torch, and looked for you along the whole line of faces, and found you, and stopped looking.\n\nYou do not remember much of the street. There were nuts, and somebody sang. ${v.x ? 'A priest put her hand in yours.' : 'An old woman put her hand in yours.'} "Where you are Gaius," she said, and waited, because it is the bride who says it, and there is nothing at all that the man has to say. You said "Yes" all the same. People were very nice about it.`,
];

/** The first words, by the place. */
export const FIRST: Record<AmorPlace | 'domus', Line[]> = {
  ludi: ['You say something about the horses. It is not a good remark. "It will be the grey," she says, and it is the grey.', 'The man in front leans back, and there is dust on her shoulder, and you brush it off. There was no dust. She looks at the shoulder, and then at you.'],
  cena: ['You ask her for the salt. It is beside your hand. She passes it to you all the same.', 'Your host is telling the one about the tax collector. You look across the table at the wrong moment, and so does she, and neither of you can look again until he has finished.'],
  templum: ['She has dropped a flower on the steps. You pick it up. "That is not mine," she says, "but I will have it."', 'It is a long business, and it is cold. She has bread in her sleeve. She breaks it in half, without looking round, and holds one half out behind her.'],
  domus: [(h) => `You have found a reason to call. It is about a drain. Her ${h.fa} hears you out, and says that he will send a man. ${h.n} has been sent in with the cups. "Is it a very bad drain?" she says.`, (h) => `You are shown into the hall, and left there. The first person to come through it is ${h.n}, with a broom, chasing a hen. She stops. The hen does not.`],
};
export const DEAD: Line = (h) => `${h.n} is dead. It was a fever, and it took four days. Her ${h.fa} sent you word on the second day, and you came, and were let in as far as the door of the room. She knew who it was. She asked if it was raining, and you said that it was.\n\nThere is a parcel for you. It is everything that you ever sent her, in order.`;
