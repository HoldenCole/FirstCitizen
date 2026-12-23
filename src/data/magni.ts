// Eight sorts of great man (R576). The men whom a young man follows used to speak out of one bag: the same four openings,
// the same dozen remarks, the same joke about the mule. Now each of them is one of these for as long as he lives, no two
// men of one life are the same, and no line here is ever said by a man of another sort. engine/magnusState.ts deals them;
// engine/sermo.ts, tiroPatronus.ts, exitus.ts and natura.ts let them speak.
//
// `story` is a thing that happens to him over years, and only a man whom the game has made up may have it. Of a real man
// (a hist key, or a consul of the lists) nothing is told but `ways`, the lines and the recall: how he talks, waits and
// eats, and what you did yourself. So nothing outside `story` may name an act, an office, a kinsman or a war of his.
//
// HE is his name and YOU your first name; XH is X as he would say it of you to other people; X is a thing that you did, as he would say it to you ("you rode all night with
// my letter"). What stands in [[ ]] is left out when there is no such thing.
import type { Grant } from './voices';
import type { Manner } from './talk';
import type { Was } from './resPatroni';

export type MagnusId = 'castra' | 'iuris' | 'nummi' | 'maiores' | 'populus' | 'graeca' | 'timidus' | 'fessus';
/** Your words, his answer, what he thinks of you for it, how he will remember it ("you ..."), and what follows. */
export type Reply = [you: string, he: string, op: number, mem?: string, grant?: Grant];
export interface Told0 { w: Was; age: number }
export interface MagnusBeat { open: (t: Told0) => string; ans: (t: Told0) => Reply[] }
export interface MagnusWay { open: string; ans: Reply[] }
export interface Magnus {
  id: MagnusId;
  /** the years in which there were such men */
  from?: number; to?: number;
  manner: Manner;
  /** what one sees of him from the steps */
  seen: string;
  /** how an errand begins */
  open: string[];
  /** after an errand: well done, badly done, and with an older thing of yours in mind (a good one, a bad one) */
  good: string[]; bad: string[]; back: [good: string, bad: string];
  /** a month at his side */
  side: string[];
  /** when he sees you: a friend, anybody, one he does not like */
  says: [string, string, string];
  take: string;
  /** your first candidacy: his offer, and his answer if you will not have it */
  commend: string; own: string;
  /** when he lets you go */
  leave: string;
  /** your first trial, your first defeat, and either if he does not think well of you */
  trial: string; lost: string; cold: string;
  /** what you had of him, when he is dead, and beside his bier */
  taught: string; grave: string;
  ways: MagnusWay[];
  /** older talk that is only his (data/talk.ts TOPICS and ASKS) */
  owns: string[];
  recall: MagnusWay;
  story: MagnusBeat[];
}

/** Forty coppers lent to a schoolfellow at eleven, at twelve in the hundred. */
const lentFor = (age: number): number => Math.max(20, age - 11);
const plainSum = (age: number): string => Math.round(40 + 4.8 * lentFor(age)).toLocaleString('en-US');
const heapedSum = (age: number): string => Math.round(40 * 1.12 ** lentFor(age)).toLocaleString('en-US');

export const MAGNI: Magnus[] = [
  // ————— the general who misses his camp —————
  { id: 'castra', to: 260, manner: 'blunt',
    seen: 'He stands in the Forum as if he were waiting for somebody to dig a ditch round it',
    open: [
      'HE has you fetched in the last watch of the night, and is surprised to hear that you were asleep.',
      'HE stops short in the street, and you walk into him. He has thought of something for you to do.',
      'There is an old soldier at your door, very straight. HE wants you, he says, and at the double.',
      'HE eats his breakfast standing up, and gives you your orders through the crust.',
    ],
    good: [
      '"That was done," says HE. He does not say by whom, or how well. You have learned to live on it.',
      '"I would put you on the gate for that," he says. It takes you some days to find out that it was praise.',
      '"Good. Eat something," he says. "Not over there. Where I can see you."',
    ],
    bad: [
      '"If that had been a ditch," he says, "we should be lying in it."',
      'He looks at you for about as long as it takes to count a file. "Dismissed," he says.',
      '"That is my own fault," says HE. "I looked at your boots, and not at you."',
    ],
    back: ['"I was pleased with you when X," he says. "This is twice. Do not make a habit of my being pleased."', '"I have never said a word about the day when X," he says, "and I am not saying one now."'],
    side: [
      'He walks at the pace of a legion with its packs on, and the clients who have short legs drop out one by one.',
      'He goes round his own house at dusk trying the shutters, and you go round behind him with the lamp.',
      'You find out that he cannot abide a couch. He holds his interviews on his feet, and they are the shortest in Rome.',
    ],
    says: ['Stand there, on my left. Nobody else knows how to stand.', 'You are late. It does not matter. There is nothing here to be late for.', 'You came in at the front. That is something. I had expected you at the back.'],
    take: 'HE walks round you once, as one walks round a horse. "Before it is light," he says. "Bring your own bread"',
    commend: '"You have come out without a shield," he says, and looks at your white toga as if it were a wound. "Mine is a good one. You may stand behind it.[[ I said to them: that is the one of whom I told you. I had told them that X. They have heard it so often that they think they were there.]]"',
    own: '"Alone?" he says. "Over open ground?" He salutes you, and it is not altogether a joke',
    leave: '"Your time is up," he says. "They give a man a piece of land, as a rule." He looks round the room, and gives you his stool.[[ "I shall say that X," he says. "The rest is nobody\'s business."]]',
    trial: 'HE has come. He does not sit with your friends. He has planted himself in front of the benches with his arms folded, looking at each of the men who will decide it, one after another, as if he were going to have to feed them.[[ "I know him," he tells the usher, who had not asked. "I am here because XH."]]',
    lost: 'HE is at your door before it is light. "How many did you lose?" he says. You begin to explain about the votes. "No. How many of your own?" You think, and say that you have lost none. "Then you have been beaten," he says, "and that is all."[[ He turns round at the corner. "You did not sit down and cry when X," he says.]]',
    cold: 'HE has sent a man to say that he is busy. The man says it very loudly, and looks straight in front of him.',
    taught: 'He taught you to be there before it was light, and to eat when there was food, and to count your own people first.',
    grave: 'There is nobody this morning to tell the bearers to pick up their feet, and they do not pick them up.',
    ways: [
      { open: 'It is the hour when people go to the baths. HE does not go. He has stopped at the top of the street, and is looking down it with his eyes half shut. "Where would you put them?" he says. You ask whom. "Anybody," he says. "Two hundred men, and you had to hold it until dark."', ans: [
        ['"On the roofs. With tiles."', 'He looks up at the roofs. He has walked under them every day. "The baker would complain," he says; and all the way home he looks at nothing but roofs.', 5, 'you put two hundred men on the roofs of my street'],
        ['"Behind the fountain, sir."', '"All two hundred?" he says. He goes and stands behind the fountain. It hides him as far as the belt. "You would have lost it by noon," he says. He is in an excellent temper.', 3, 'you lost my street by noon'],
        ['"I should not hold it. I should go round by the river."', '"Nobody ever says that," he says. "They always hold it." He takes you home by the river, to see.', 6, 'you took me round by the river'],
      ] },
      { open: 'You are at dinner with HE and five others, and there is a dish of sauce with a pattern on it in cream. He looks at it. "I knew a man," he says, "who would eat anything. They gave him a boot once, for a joke. He ate it. He said that it wanted salt." Nobody laughs. He tells it at every dinner, it seems, and he is the only one who does not know that he does.', ans: [
        ['"And the other boot?"', 'He puts down his bread. "Do you know," he says, "that in all these years nobody has ever asked me that?" He tells you. It had been the left one. He had kept the other for the march.', 8, 'you asked me about the other boot', 'calm'],
        ['Laugh.', 'You laugh, a little late, and the five others look at you with gratitude. He passes you the salt himself.', 4, 'you laughed at my story about the boot'],
        ['"You told us that at the Ides, sir."', '"Did I?" he says. He thinks. "Was it any better?"', 1, 'you told me that I had told it at the Ides'],
      ] },
    ],
    owns: ['f_look', 'hq_w_slow', 'tn_f_road'],
    recall: { open: 'HE has sat down on the step of a temple, which he never does, and he moves over so that there is room. "I had a list of you all," he says. "The young men. I keep it in my head. Who can walk, who can carry, who talks. I was going down it last night, and I came to you, YOU, and I stopped." He scratches his chin. "It was the day when X," he says. "I had put it in the wrong place. What would you call that?"', ans: [
      ['"I should call it doing what I was told."', '"I did not tell you to do it like that," he says. He gets up, and gives you a hand up after him, as if you had been the one who was old.', 5, 'you called it doing what you were told'],
      ['"A bad day, sir. I have had better."', '"So have I," he says. "One is judged by the others." He sits on for a time. The priest comes out to see what you want, and goes in again.', 5, 'you owned to a bad day'],
      ['"Leave it where it was."', '"It is my list," he says. But he has moved it; you can see it by the way that he goes down the steps.', 3],
    ] },
    story: [
      { open: () => 'The porter sends you round to the back. In the middle of the garden, between the pool and the box hedge, there is a tent. It is goatskin, and has been mended, and it smells. HE is sitting in the door of it on a folding stool. "I cannot sleep in there," he says, and nods at the house. "It is the ceiling. One lies there, and waits for it." He looks up at the leather with great content. "My gardener wept," he says.', ans: () => [
        ['"Who has the watch?"', '"Nobody," he says slowly. "That is what is wrong with it. I have been lying there listening for him." He finds you a broomstick. You walk round the pool with it on your shoulder until the lamps are out, and from inside the tent there comes, at last, a snore.', 7, 'you walked the watch round my pool with a broomstick'],
        ['"You will catch your death."', '"I have slept in snow," he says, "with a dog on each side. I have never been so warm since." Then he coughs, and sees that you have heard it.', 3, 'you told me that I should catch my death in a garden'],
        ['"What do the neighbours say?"', '"They sent round to ask if anybody had died," says HE. "I said that we were not at full strength." He is still thinking about that answer when you leave, and he likes it more and more.', 5, 'you asked me what the neighbours said'],
      ] },
      { open: ({ w }) => `There are three tents now, and the box hedge has gone, and where it stood there is a ditch. "My old first centurion has come," says HE. "He has a bad hip, and a farm in Umbria, and a wife on it. He walked here. He said that it was too quiet." A very broad old man gets up behind the ditch, a piece at a time, and asks you for the password. ${w.d(0) === 0 ? '"Let him by," HE calls out. "He has done a watch."' : '"He has not got it," HE calls out. "He is a civilian."'}`, ans: () => [
        ['"What is the password?"', '"If I tell you, then it is not one," says the centurion. You stand there until it is dark. In the end he bends down to your ear. "It used to be Victory," he says. "It is Beans, now. It had got about."', 6, 'you stood at my ditch until they gave you the password'],
        ['Give the old man your arm, and take him in to dinner.', 'He does not want an arm. He takes it, as far as the table. He eats with his back against the wall, and tells the cook through the door that he has had worse; and the cook, who knows what he is hearing, comes out and bows.', 7, 'you gave my old centurion your arm'],
        ['"His wife will want him back."', '"She has written," says HE. "She asks if I could go on using him until the harvest."', 4, 'you asked after the centurion\'s wife'],
      ] },
      { open: () => 'It is raining on the garden, and the fires are out. The old centurion has a fever, and will not be carried into the house. "He says that he has never reported sick," HE tells you. He has the man\'s stick across his knees, and turns it over and over. "He asked me in the night how the third cohort was. I said that they were well. They are not well. We left them beside a river, all but nine." He looks up at you. "Ought I to have told him?"', ans: () => [
        ['"He was there. He knows. Let them be well."', '"He asked about a man\'s foot," he says. "I said that it had healed." He goes back in. You hear the two of them through the leather, going down the roll of the third cohort, and everybody on it answers.', 8, 'you let the third cohort be well'],
        ['"He is a soldier. Tell him the truth."', 'He goes in, and is a long time. "He said that he had thought so," he tells you. "He said that he had wondered why none of them ever wrote."', 5, 'you said that a soldier should be told the truth'],
        ['Take the watch yourself tonight, and send the two of them to sleep.', 'You take it. It never stops raining. In the last watch the old man puts out his head, and wants to know who goes there. You tell him. "That will do," he says, and goes in again; and HE gives you dry boots in the morning, and they are his own.', 9, 'you took the watch in the rain'],
      ] },
      { open: ({ w }) => `The ditch has been filled, and there is grass on it. There is one tent, and HE has it down, and is rolling it up. He does it in eleven movements, without looking. "He went in the spring," he says. "In his sleep. ${w.d(2) === 0 ? 'He had just got to the end of the roll, and there was nobody missing.' : w.d(2) === 1 ? 'He said that he would go and look for them himself, since they did not write.' : 'He asked who had had the watch, that night when it rained, and he said to give him his stick. It is in the hall.'} I slept in the house last night. I lay there and looked at the ceiling. It is only a ceiling." He ties the last cord. "You had better have this," he says. "I know nobody else who would know what it was."`, ans: () => [
        ['Take it, and ask how it is put up.', 'He shows you. He shows you four times. When the two of you have it standing it is getting dark, and it would be foolish to take it down again. You sleep in it, with your feet outside. Toward morning somebody walks once round the pool, and you know the step.', 9, 'you slept in my tent', 'calm'],
        ['"Keep it, sir. You may want it."', '"One marches out of a camp," he says, "and one does not look round." So it is not burned, and it is not kept. It is on a shelf in the stable, where neither of you has seen it, and the gardener airs it twice in the year.', 7, 'you told me to keep the tent'],
        ['"Send it to his wife."', 'It goes to Umbria on a cart that same week. She writes to him, by the hand of the priest, that she has hung it up over the cows, and that they are much quieter.', 8, 'you sent the tent to his wife'],
      ] },
    ] },

  // ————— the lawyer who answers a question with a question —————
  { id: 'iuris', manner: 'smooth',
    seen: 'If anybody wishes him good morning he asks in what sense',
    open: [
      '"Are you busy?" asks HE. You say no. "Is that a thing to admit?" he asks, and draws up a stool for you.',
      'HE has a tablet for you, and has written on it that it is a tablet, and for you, and on what day.',
      'HE raises one finger while you are still in the doorway. "What have I sent for you about?" he says. You do not know. "Quite right. Never guess."',
      'You have a note from HE, in four sentences, of which three are exceptions.',
    ],
    good: [
      '"Did I ask you to do it so well?" says HE. He looks into it. He finds that he did not.',
      '"Is there anything wrong with it?" he asks. You say that you do not think so. "Nor do I," he says. "Does that not make you uneasy?"',
      'He reads it twice, and puts his seal to it without a word, and you see his secretary look up.',
    ],
    bad: [
      '"What would you say," he asks, "if I had done that?" You begin to tell him, and hear it, and stop.',
      '"Shall we call it an error of fact?" says HE. "Or of law? One of them can be forgiven."',
      '"Was there not a word in the middle of what I told you?" he says. "Which word do you suppose it was?"',
    ],
    back: ['"Is this not the same person," he asks the ceiling, "of whom it is known that XH?"', '"May I put a case to you?" he says. "Suppose a day when X. Suppose that it were to happen again. What would you advise me?"'],
    side: [
      'A man asks him the way to the river, and is asked which bank, and for what purpose, and by whom he is expected there.',
      'You learn to write down what he did not say. It is a separate column.',
      'He is asked four times in the week what he really thinks. He asks each of them who wants to know.',
    ],
    says: ['Have you eaten? Would you say so, if you had not?', 'You have come about something. Shall I say what, or will you?', 'I am at home. Whether I am at home to you is the question.'],
    take: '"Do you wish to learn the law," asks HE, "or to win cases? No, do not answer. Come tomorrow, and see if you still know"',
    commend: '"Who are you?" asks HE, when you come to him in the white toga. "They will ask it. Ought you not to have an answer? May they have mine?[[ Would you object if I were to say that X? Would it not be true?]]" He has the letters ready under his hand, and there is not one question in any of them.',
    own: '"Is that pride," he asks, "or have you counted?" He does not press you for the answer',
    leave: '"Have I anything more to teach you?" he asks. You say yes. "Then is it not time for you to go, while you still think so?"[[ And at the door, to your back: "Do you suppose that I had forgotten how X?"]]',
    trial: 'HE is sitting behind you with his hands in his sleeves. He does not speak for you. He only asks the man beside him, in a voice that carries, what the exact words of the charge were; and then what the other side takes them to mean; and by the third question the clerk has begun to look it up.[[ "Why am I here?" he says when he is asked. "Is it not known that XH?"]]',
    lost: 'HE has called. "What did they decide?" he asks you. That they did not want you, you say. "Is that what they were asked?" He makes you say over the question that the herald put. "This year," he says. "Did you not hear him say: for this year?"[[ He gets up. "And when X, was that also the end of you?" he asks.]]',
    cold: 'A note comes from HE. It asks what you had expected of him, and whether you have it in writing.',
    taught: 'He never told you anything. You have gone on asking yourself the next question ever since, and it is always in his voice.',
    grave: 'The people standing round have a great many questions, and look about, from habit, for the man who would have asked them another.',
    ways: [
      { open: 'A farmer has walked in from the country to see HE. He has it all by heart. He sold a cow, and the cow was well, and the next day the cow was dead, and who is to bear it? HE listens with his eyes shut. "Was she fond of you?" he asks. The farmer looks at you for help.', ans: [
        ['"He means: when did you hand her over?"', '"Is that what I mean?" says HE, and opens one eye. But the farmer has told you the hour, and it was before noon, and he goes home with an answer. "You will put me out of work," says HE. He gives you his own cup to drink from.', 6, 'you told the farmer what I meant'],
        ['"Was she?"', 'The farmer thinks. "She used to come to the gate," he says. His face goes to pieces. HE takes him by the arm and walks him up and down for some time, and you do not hear what is said, but you notice that none of it goes up at the end.', 7, 'you asked the farmer if his cow had been fond of him'],
        ['Look at the floor.', 'The farmer says that he had better come back another day. "Is he coming back?" HE asks when he has gone. You both know that he is not.', 0, 'you looked at the floor, and the farmer went home'],
      ] },
      { open: 'HE is asked at dinner for his one funny story, and looks modest. "A man comes to a lawyer," he says, "and asks him if his case is good. The lawyer says: is it yours, or the other man\'s? His own, says the man. Then the lawyer says: would you consider an exchange?" He looks round the table to see if anyone has a question.', ans: [
        ['"Did he change?"', '"Would you?" says HE at once. He has been waiting years for somebody to ask it. He is so pleased that he answers the next thing that is said to him, which is whether he would like some more fish, with a plain yes.', 8, 'you asked if he had changed cases', 'calm'],
        ['"What was the case?"', 'He begins to tell you. It has a well in it, and two dates. Around you people take up other conversations, and he does not notice until the nuts.', 5, 'you asked what the case was, and got it'],
        ['"I have heard that one of a doctor."', '"Which of them did you hear it from?" he asks. "Was he well?"', 2, 'you had heard my story of a doctor'],
      ] },
    ],
    owns: ['f_enemy', 'tq_w_study', 'cq_w_sanct'],
    recall: { open: '"May I read you something?" asks HE. He has a roll of cases there, his own, in which there are no names, only a First Man and a Second Man. "The First Man is young," he reads. "He is at the side of an older man. It is asked what follows from this, that X." He lets it roll up. "I have had it on the table for some days," he says. "What does follow from it? Which of the two would you say was bound?"', ans: [
      ['"The older one, sir."', '"By what?" he asks. You say that you do not know the word for it. "There is none, is there?" says HE. "Ought we not to have one?" He writes something down, and turns the tablet over so that you should not see it.', 6, 'you said that it was I who was bound'],
      ['"Neither of them. It was not done for that."', 'He is quiet for a long time. "Is that an answer?" he says. "I believe that it is." He strikes the case out of the roll.', 6, 'you said that nobody was bound'],
      ['"Is it a real case?"', '"Now who asks the questions here?" he says, and he is altogether delighted.', 5, 'you asked me if it was a real case'],
    ] },
    story: [
      { open: () => 'HE has drawn up half the wills in Rome. People have died easy on them. He takes you to the inner room, and shuts the door, and shows you a tablet, and there is good new wax on it and not one letter. "Whose is this?" he asks you. You say that you do not know. "Is it not mine?" he says. "How long would you say that I have been sitting in front of it?"', ans: () => [
        ['"Since you wrote the first one for somebody else."', '"And who was that?" he asks. He remembers perfectly well. It was a baker, who had an oven to leave, and two sons. "He knew what he wanted, did he not?" says HE.', 7, 'you guessed how long my own will had been blank'],
        ['"What are you afraid of?"', '"What is there to be afraid of in a tablet?" he says. He warms the wax over the lamp, and smooths it with his thumb, though there was nothing on it to smooth.', 4, 'you asked me what I was afraid of in a tablet'],
        ['"Ask someone else to draw it up."', '"Whom?" he says. He goes through them, one by one. Each of them has a comma that he could not lie easy under.', 3, 'you told me to ask another lawyer'],
      ] },
      { open: ({ w }) => `"May I read it to you?" asks HE. There is writing on the tablet now. It begins very well. He leaves his soul to nobody, since it is not his; he leaves his books, with nine conditions; and then it says: To my sister's daughter. And there it stops. ${w.d(0) === 0 ? '"The baker had two sons," he says. "Did he not find it simple?"' : '"Is that not a beginning?" he says.'} She has kept his house since she was a girl. She is in the next room; you can hear her being careful with the dishes. "What does she want?" he says. "How would one find out such a thing?"`, ans: () => [
        ['"You could ask her."', '"Ask her?" says HE. You see him look for what is wrong with it. He has put questions to consuls. He gets as far as the door, with his hand up to knock at it in his own house, and comes back again. "In what form?" he says.', 6, 'you told me to ask my niece'],
        ['Go into the next room, and ask her yourself.', 'She goes on drying the plate. "He could ask me to sit down," she says. "He has never done it. I do not think that he knows." You carry that back to him. He looks at the tablet, and then at the chairs.', 8, 'you went into the next room and asked her'],
        ['"Leave her the house. Everybody wants a house."', '"Does everybody?" he says. He writes it in, and looks at it, and warms the wax.', 2, 'you gave away my house for me'],
      ] },
      { open: ({ w }) => `"Is a man bound to answer," asks HE, "if he is asked a thing in his own house?" It is some time before you can make out that this has really happened. ${w.d(1) === 1 ? 'He asked her to sit down. She sat down, and then she asked him.' : 'He said good morning to her, and she sat down of her own accord, and asked him.'} A man wishes to marry her: he sells lamps, and is a widower, and she is not young. "She said: What do you think, uncle?" says HE. "I asked her in what respect. She said: No. What do you think?" He has not slept. "What did she mean by it?"`, ans: () => [
        ['"She wants to know if you will miss her."', 'He opens his mouth, and there is no question in it. After a time he says: "Who would find my shoes?" and then he hears himself, and puts his hand over his eyes.', 9, 'you told me what she had meant'],
        ['"She wants you to say yes."', '"Then why does she not ask me whether I say yes?" he cries. He is quite angry. He has never lost to anyone who had so few words.', 5, 'you said that she wanted a yes'],
        ['"What do you think, sir?"', '"You, too?" says HE. He looks from you to the door, and it is the face of a man who has met himself in the street.', 6, 'you asked me what I thought'],
      ] },
      { open: ({ w }) => `There are lamps all over the house, new ones, a great many. "He brings one every time," says HE. "He is a dull man. She laughs at everything that he says." He puts a tablet into your hand, sealed with seven seals, and it weighs almost nothing. "I said to her: ${w.d(2) === 0 ? 'I shall miss you, and marry him.' : 'I think that you should marry him.'} I heard myself say it. It has a full stop at the end of it. Then I came in here, and I wrote this, and I was done before the water had run out of the clock. It is one line. You are the first to be told what is in it, YOU. I have left her everything, and I have made no conditions."`, ans: () => [
        ['"And if she should ask you why?"', '"I shall tell her," says HE. He sits there among the lamps, very upright. He appears to be trying it over, to see where the weight comes.', 9, 'you heard me give a plain answer', 'calm'],
        ['"Is it good in law?"', '"It is not very good," he says. "Any beginner could upset it. I asked the lamp-seller if he would, and he did not know what I was talking about." He takes the tablet back, and puts it where she will find it when she looks for his shoes.', 8, 'you asked if my one line was good in law'],
        ['Put a question to him about something else.', 'It is a small thing, about a wall. He tells you the answer. He tells it to you straight off, in five words; and then you both sit there and listen to the dishes, which are being washed by somebody else.', 7, 'you asked me about a wall'],
      ] },
    ] },

  // ————— the rich man who counts —————
  { id: 'nummi', to: 380, manner: 'smooth',
    seen: 'His lips move when he goes up a stair, and at the top he looks satisfied or he does not',
    open: [
      'HE has worked out that you cost him one breakfast a day, and has thought of something for you to do.',
      '"Eleven," says HE when you come in. You are the eleventh this morning. He has kept a thing back for you.',
      'HE sends for you by a slave who has two other errands in the same street, so as not to waste the walk.',
      'HE is trimming his own lamp, for he has a view about wicks. He goes on with it while he tells you what he wants.',
    ],
    good: [
      '"That is one to you," says HE, and he does write it down. You see the column. It has your name at the top.',
      '"I had put it down as a loss," he says, and looks at you quite warmly, for him.',
      '"Cheap," he says. "Cheap at the price. Do not tell anybody that I said so, or there will be a price."',
    ],
    bad: [
      '"That is what it cost," says HE, and tells you, to the last copper. He is not angry. He only wished you to have the figure.',
      '"Never mind," he says. "It will come out of something."',
      'He draws a line, and carries the whole of you down to the next page.',
    ],
    back: ['"I carried something over from last time," he says, and runs his finger down the page. "Here. It says that X. That is two entries, on the same side."', '"There is already an entry," he says. "It says that X. I had hoped that you would have covered it by now."'],
    side: [
      'He knows how many steps there are to every temple in Rome, and on one of them somebody has mended a step and put him out.',
      'You learn that he never buys the first of anything, nor the last, and that he feels for beggars exactly in proportion.',
      'Four men ask him for a loan in the week. He refuses three, and the fourth is so frightened that he pays it back.',
    ],
    says: ['Sit down. For you there is no charge. I have looked at it from every side, and there is none.', 'Is this going to be expensive? I like to know at the beginning.', 'I have closed your account. It is a short page.'],
    take: '"Can you add?" asks HE. You say yes. "They all say yes." He gives you his purse to carry, and tells you what is in it',
    commend: '"What have you got?" says HE. You tell him how many votes you are sure of. He takes away a third of them, as one does, and then half of the rest. "Now add me," he says. "I come to more than you would think.[[ I do not lend my name. I am paying something back. It is written here that X.]]"',
    own: '"You would rather owe nothing," he says. "I understand that. It is what I should do." He crosses out something that he had already entered',
    leave: '"I have made it up," says HE, and turns the page round so that you can see it. There are two columns, with your name over them.[[ In the longer one he has written: "X."]] "It comes out," he says. "They hardly ever do. I should like to stop there, while it is right."',
    trial: 'HE has taken a place where he can see everyone, and he is counting them. He holds up some fingers to you behind his neighbour\'s back; then he looks again, and holds up one more.[[ His neighbour asks what you are to him. "I have it written down," he says. "It is there that XH."]]',
    lost: 'HE sends round the figures, tribe by tribe or bench by bench, as nearly as they can be got. He has underlined one of them. It is the number that you were short by, and beside it he has written: "This is not a large number."[[ And below: "See also the day when X."]]',
    cold: 'HE sends his regrets, and the account for your breakfasts.',
    taught: 'He taught you that everything has a price, and then he spent some years, not very well, in showing you what had none.',
    grave: 'Somebody has put the coin under his tongue already. It is the exact fare.',
    ways: [
      { open: 'HE has you carry his purse to the market. He wants a cabbage. He has been to six stalls, and he goes back to the second. He takes the cabbage in both hands, and shuts his eyes, and seems to listen. "Four leaves short," he says to the woman. She says that a cabbage is a cabbage. He holds it out to you. "What do you make it?"', ans: [
        ['Count the leaves.', 'You count them, on the edge of the stall, with a crowd round you. It is four leaves short. The woman gives him the cabbage for nothing, to be rid of him, and he is ashamed all the way home, and sends her a hare.', 7, 'you counted the leaves of my cabbage'],
        ['"I make it a cabbage, sir."', '"It is that," he says at last. He pays. You can see what it costs him: it is a good deal more than the leaves.', 4, 'you told me that a cabbage was a cabbage'],
        ['Pay her out of your own purse.', 'He is silent for a whole street. "That is not how it is done," he says. "Now I do not know what it was worth."', 1, 'you paid for my cabbage'],
      ] },
      { open: '"I shall tell you the only joke I know," says HE. He looks round to see that nobody will get it free. "A man falls into the river with his strongbox. He cannot swim. A sailor shouts to him from the bank: let go, and give me your hand! So the man shouts back." HE stops, and lifts one finger. "He shouts: how much?"', ans: [
        ['"How much was it?"', '"The hand? Two coppers," he says at once. He has gone into it. And then he begins to shake, without any noise, and tears run down his face, and he has to be given water.', 8, 'you asked the price of the hand', 'calm'],
        ['"Did he drown?"', '"It does not say," says HE. You see that it has troubled him. A month later he tells you that in his opinion the box would have floated.', 5, 'you asked if the man had drowned'],
        ['"I had heard that it was a farmer."', '"Farmers have no strongboxes," he says. "It would not be funny."', 2, 'you had heard that it was a farmer'],
      ] },
    ],
    owns: ['f_speech', 'hn_f_credit', 'eq_w_poor'],
    recall: { open: 'HE has the books out, all of them, down to the ones with string round them. "I go over it once a year," he says. "It takes me nine days. I look for the thing that I have entered wrongly. There always is one, YOU." He turns a page toward you, and puts his nail under a line. "It says that X," he says. "I had it as an expense. I cannot make it stay there. Where would you put it?"', ans: [
      ['"Leave it out. It was not business."', 'He looks at the line for a long time, and then at you. "I have no book for that," he says. The next day he sends out for one. It is quite a small one, and so far it has one line in it.', 7, 'you made me buy another book'],
      ['"Under goods in hand."', '"Do you think so? That it keeps?" he says. He enters it there, and blows on it until it is dry.', 5, 'you had yourself put down under goods in hand'],
      ['"What does it come to?"', '"That is what I am asking you," he says, almost crossly. You go over it together until the lamp needs filling. It does not come to anything. You have never seen him so little troubled by a sum.', 6, 'you went over the book with me'],
    ] },
    story: [
      { open: ({ age }) => `HE lends money to half the East. He has a page to show you, and it is not that one. It is a bit of old wood with a child's letters on it. "Forty coppers," he says. "I was eleven. I lent them to the boy who sat beside me at school, and he was to give them back on the Ides. His name was Tuccius. The next day his people moved away." He wipes the wood with his sleeve. "At twelve in the hundred it is ${plainSum(age)} today. If you let the interest bear interest it is ${heapedSum(age)}. I do it every New Year. It is the only money that I ever lost."`, ans: () => [
        ['"What did he want it for?"', '"He never told me," he says. "I have thought of a ball. I have thought of a knife. It was a great deal of money for a ball." He has given it more thought than the East.', 7, 'you asked what Tuccius wanted the money for'],
        ['"I should find him, and ask for it."', '"Find him," says HE. He puts the wood away, and takes it out again. The next time that you come there are four men in the hall with dust on their boots, and he is telling them what a boy with a squint would look like now.', 6, 'you told me to find Tuccius'],
        ['"I should burn it, sir."', 'He draws the wood back to his side of the table. "It is a good debt," he says.', 1, 'you told me to burn it'],
      ] },
      { open: ({ w, age }) => `"They have found him," says HE. ${w.d(0) === 1 ? '"It was you who said it. ' : '"I sent out some men. It cost me nine hundred. '}He mends shoes, behind the temple of Fortune. I have walked past that door for years." He has been to see him, and had a shoe with him, for a reason to go in. "He did not know me. He did the shoe. It was good work. I said to him: you are Tuccius, and you owe me ${heapedSum(age)} coppers. He went on sewing. He said: ${w.d(0) === 0 ? 'was it for the bird?' : 'I never had such a sum in my life.'}" HE looks at his shoe. "I have not been so happy in a shop," he says, "since I do not know when."`, ans: () => [
        ['"What bird?"', '"A thrush," he says. "He saw it in a cage, and he bought it, and he let it go. He told me that it sat on a wall for a while, and looked at him. Forty coppers!" He walks to the window. There are only sparrows. "I should have liked to see that," he says.', 8, 'you asked about the bird'],
        ['"Let him off. You have enough."', '"He will not have it," says HE. "I offered. He said that a debt was a debt. He means to pay it off, at two coppers a month." You can see him doing the sum. It comes to a man of two hundred.', 6, 'you told me to let Tuccius off'],
        ['"He has you there. The interest is not in the writing."', '"It is not," he says. He gets out the wood, and there it is: forty, and no word of interest. He laughs so much that his steward comes in to see.', 5, 'you read the wood, and there was no interest in it'],
      ] },
      { open: ({ w }) => `It is the Kalends, and there is somebody with HE already: a small bent man with a squint and black thumbs. There are two coppers on the table between them. "He brings it himself," says HE. "I said that I would send. He said no." ${w.d(1) === 1 ? 'He has had the figures wrong on purpose, he whispers to you: he has entered every payment as one, to make it last.' : 'They have wine, the ordinary sort, and they are disputing about which side of the schoolroom the window was on.'} Tuccius looks you over. "Are you another one who owes him?" he asks.`, ans: () => [
        ['"Yes. A good deal."', '"He is all right," says Tuccius. "You want to bring it yourself, though. He does not like it sent." HE has turned quite red, and is moving the coppers about with one finger.', 8, 'you told Tuccius that you owed me a good deal'],
        ['"Which side was the window?"', '"The left," they both say; and then neither of them can think what the quarrel was about, and Tuccius says that it must have been the door.', 6, 'you asked us about the window'],
        ['"I am here on business, sir."', '"So is he," says HE. He gives you your papers. As the door shuts behind you somebody in there begins to whistle, badly, like a thrush.', 2, 'you came about business while Tuccius was here'],
      ] },
      { open: ({ w }) => `The bit of wood is lying on the table, and there is a line drawn through it. "It is paid," says HE. "Forty. He counted it out, and I gave him a receipt. He put on his cap." He turns the wood over, and there is nothing on the back. ${w.d(2) === 0 ? '"He asked after you. He wanted to know if you were still paying." He gets up, and sits down. ' : ''}"Then he went home. That was at the Kalends. I had the wine brought up for this one as well, before I thought." You have seen this man lose a fleet, and send for the next page. "What is one to do now?" he says. "He owes me nothing."`, ans: () => [
        ['"Lend him forty coppers."', 'He looks at you. He gets up without his cloak, and he has the exact money in his hand before he is out of the door. You see them from the corner, in the shop: Tuccius is shaking his head, and HE is explaining to him, very earnestly, about birds.', 9, 'you told me to lend it to him again', 'calm'],
        ['"Take him another shoe."', '"I have only the two," he says; and then, "I could walk more." He walks everywhere, that year. He is on the third pair of soles, and it is noticed at the money-changers\', and nobody can think what it means.', 8, 'you sent me back with a shoe'],
        ['"You could go and owe him something."', 'It has never been done. He turns it over and over. "How does one begin?" he says. In the end he asks the man for a drink of water, and does not pay for it, and lies awake the whole night, and in the morning he goes back.', 9, 'you taught me to owe'],
      ] },
    ] },

  // ————— the old man of the old ways —————
  { id: 'maiores', to: 380, manner: 'grave',
    seen: 'His toga is of the old cut, and so scratchy that people who embrace him do it only once',
    open: [
      'HE has been up since cockcrow, and has already forgiven you for not having been.',
      '"In my grandfather\'s house," says HE, and you put down what you are holding, for it means that there is work.',
      'HE makes his offering at the hearth, and you wait. Then he turns round, with the salt still on his fingers, and tells you what he wants.',
      'HE does not send a note. He holds that a man who has something to say has feet. He is at your door with a stick in his hand.',
    ],
    good: [
      '"That is how it is done," says HE. It is not a compliment to you. It is a compliment to how it is done.',
      '"Your grandfather would have nodded," he says. You had not known that it was open to one.',
      'He cuts the loaf, and gives you the end with the crust. He gives it to you every day from then on.',
    ],
    bad: [
      '"When I was a boy," says HE, and leaves it there, which is worse.',
      '"There is a right way," he says. "It was here before you came, and it will be here afterwards."',
      'He takes it out of your hands, and does it again from the beginning, slowly, so that you may see. You wish that he would shout.',
    ],
    back: ['"It was the same when X," says HE. "I thought: somebody brought him up. I must find out who it was."', '"I have been praying about the day when X," he says. "It has done no good yet."'],
    side: [
      'He will not have a cushion. He has the bench at the theatre dusted with his own hat, and sits on it like a man on a horse.',
      'He gets up when an older man comes in. There are not many left, and he goes to look for them.',
      'You ask him why a thing is done with the left hand. He is so astonished that he does it with the right.',
    ],
    says: ['Wipe your feet, and come in to the fire. You are not company.', 'You are thin. In my day a young man had shoulders. Sit up.', 'The door is open because it has always been open. It is not open for you.'],
    take: '"Show me your hands," says HE. You show him. "They will learn," he says, and sends you home to change into something that itches',
    commend: 'HE has put on his own white toga, to go with you: he has had it since he wore it for himself, and the moth has been in it. "A man is not to say that he is good," he says. "Somebody older says it for him. That is what we are for.[[ I shall tell them that X. I shall tell it plainly. They can tell when it is dressed up.]]"',
    own: '"There was a time when men did that," he says, "and lost." He looks at you with a good deal of respect',
    leave: '"You may sit down," says HE. In all this time he has never said it. He sits down as well, across the hearth, and you look at the fire.[[ "I told them at the shrine this morning that X," he says. "I thought that they ought to know who had been in the house."]]',
    trial: 'HE is there, and he has not shaved, and has put on his oldest and darkest toga, as a man does whose own son is on trial. He is the only one in the place who still knows how it is done. People get up to let him pass.[[ "He has his faults," he tells them, in what he takes for a whisper. "But XH."]]',
    lost: 'HE comes on foot, in the rain, with a cheese. "You have lost," he says. "It is very good for you. I should not care to know a man who had not." He cuts it for you himself.[[ "I thought more of you when X," he says, "than I should have if they had cheered."]]',
    cold: 'HE is at home. You see the smoke. Nobody is sent out to say anything, since in his grandfather\'s house nobody would have been.',
    taught: 'He taught you to do a thing slowly with your own hands, and to get up when somebody older came in.',
    grave: 'They have lent him a cushion for the journey. It has slipped, all the same, and he is lying flat on the boards.',
    ways: [
      { open: 'It is raining into the hall, through the hole in the roof, as it does in every house of the old sort. HE sits just at the edge of it. There is a drop on the end of his nose. "People roof them over now," he says. "They tell me that it is drier." You are wet to the skin, both of you. He looks at the rain as if it had called to pay its respects.', ans: [
        ['Move your stool up, and sit in it beside him.', 'Neither of you says anything. After an hour he has a cloak brought, one, and it is large enough. "My grandfather used to say that it was good for the beans," he says. "I never found out which beans."', 7, 'you sat in the rain in my hall'],
        ['"It is drier, sir."', '"Yes," he says. "I dare say it is." He goes on looking up. "But then what would one do, when it rained?"', 3, 'you told me that a roof was drier'],
        ['"There is a pot in the kitchen."', 'You put the pot under the drip. It makes a noise like a small bell, and he puts his head on one side. In the evening you find that he has had the pot moved, by about a hand, to get the note right.', 6, 'you put a pot under my rain'],
      ] },
      { open: 'HE holds that there have been no jokes since the old king\'s time, and he knows the last one. "A Sabine buys a donkey," he says. "The next day he brings it back. He says: it does not speak. The dealer says: I never told you that it spoke. No, says the Sabine; but it might have mentioned it." He sits quite still, with his hands on his knees. You understand after a time that it is over.', ans: [
        ['Tell him that your grandfather used to tell it.', '"He would," says HE. "Which way did he end it?" You make up an end. He weighs it with great care, and tells you that it is older than his.', 6, 'you said that your grandfather told the one about the Sabine'],
        ['Slowly begin to laugh.', 'It is something in his face. The more you laugh the more he looks at you, until the corner of his mouth goes; and then an old slave by the wall lets out a howl, and has to go outside. He has been hearing it for forty years, he says.', 8, 'you laughed at the last joke in Rome', 'calm'],
        ['"I do not understand it, sir."', '"No," he says kindly. "One needs to have known the Sabines."', 3, 'you did not understand the one about the Sabine'],
      ] },
    ],
    owns: ['f_house', 'cq_w_old'],
    recall: { open: 'HE takes down a wooden box from beside the hearth, and there are beans in it. "White for a good day and black for a bad one," he says. "The old men did it. One counts them at the end." He stirs them with his finger. "I have been doing yours as well, YOU," he says. "You have a corner to yourself." He takes one out, and holds it so that you can see. "This is from the day when X," he says. "I am not sure that I put in the right one. My eyes were bad. Which should it be?"', ans: [
      ['"The white one."', '"Hm," says HE. He holds it to the fire. It is white. "I only wished to know whether you would say so," he says. "One ought to be able to."', 6, 'you asked for a white bean'],
      ['"The black one, I think."', 'He looks at you across the box. Then he puts his fingers in and turns them all over, yours and his, until nobody could tell which was which. "They cook the same," he says.', 7, 'you asked for a black bean'],
      ['"Is it the bean that decides, or the day?"', '"You have been talking to a Greek," he says. He shuts the box. But he has not put the bean back. He is holding it.', 3, 'you asked me if it was the bean that decided'],
    ] },
    story: [
      { open: () => 'HE sends for you to the farm. There is a small field behind the house, no bigger than a threshing floor, and he ploughs it himself, on the first dry day, as his grandfather did, with one old ox. His furrow goes away from him to the left. When he gets to the end he looks back along it. "It was straight when I began," he says. The ox has stopped, and is looking back along it too. "He is called Consul," says HE. "My grandfather\'s was called that. They have all been called that."', ans: () => [
        ['Take the plough, and do the next.', 'Yours goes to the right. Between the two of you there is a piece in the middle like a leaf, which nobody has ploughed. "We shall put lupins in that," he says. The ox lies down.', 8, 'you ploughed the second furrow, and it went to the right'],
        ['"Which of you is pulling to the left?"', 'They look at each other, the man and the ox. "I had always put it down to the slope," says HE. There is no slope.', 6, 'you asked which of us was pulling to the left'],
        ['"You have forty men who could do this."', '"They have done it," he says. "They did the rest before breakfast. This one is mine." He turns the ox round with one hand on its neck, and you hold the gate.', 3, 'you told me that I had forty men to plough'],
      ] },
      { open: ({ w }) => `"I should like you to hear this," says HE, "for I cannot find the answer to it." It is the bailiff. He has the farm book with him, and it is all in order. The ox is lame. He eats as much as two. The old men themselves have left it in writing, says the bailiff, and he has it there: one sells the worn-out ox, and the old cart, and the old slave. "It does say that," says HE. ${w.d(0) === 0 ? '"He ploughed with us, that day," he adds, to you. ' : ''}By the wall there stands the man who leads the ox. He is seventy, and is looking at his feet.`, ans: () => [
        ['"Whose hand is it written in?"', 'He takes the book to the light. "A man with no ox," he says at last. He gives it back to the bailiff. "Read me the part about cabbages," he says.', 8, 'you asked whose hand it was written in'],
        ['"Which of the three is the cart?"', 'It is out before you can stop it. The man by the wall laughs, and claps his hand over his mouth. HE looks at his own two hands, which have begun to shake lately, and he laughs as well. The ox is not sold.', 7, 'you asked which of us was the cart'],
        ['"If it is the rule, sir."', '"Yes," he says. "I have always said so." He stands there with the rule in his hand. He tells the bailiff to leave it until the spring; and he does not look at you, nor at the wall.', 1, 'you said that it was the rule'],
      ] },
      { open: ({ w }) => `They are all three of them in the lower meadow. The ox is under the oak, and the old man who leads him is sitting against the ox, and HE has a stool. "They have been telling me what is wrong with the farm," he says. ${w.d(1) === 2 ? '"The spring came, and I did not find the paper. I had put it under the ox." ' : ''}"He says that my grandfather never ploughed that field at all. He was here. He was six. He says that a man called Dama ploughed it, and that my grandfather stood at the gate, and when somebody rode by he would take hold of the handle." He is quiet. "I have been ploughing it for thirty years," says HE.`, ans: () => [
        ['"Then you were the first. It is your own custom."', 'He sits up. "Mine," he says. He tries how it feels. "Then it may go to the left," he says; and the old man against the ox says that in that case it is quite straight.', 9, 'you told me that the custom was my own'],
        ['"Ask him what else your grandfather did not do."', 'It takes until the evening. It is a long list. By the end of it they have both got tears on their faces, and HE has sent for the good wine, which his grandfather, it appears, did not water.', 8, 'you had them tell me about my grandfather'],
        ['"He may remember it wrong."', '"He may," says HE. The old man says that he may, too. All three look at the field, and none of them believes it.', 2, 'you said that he might remember it wrong'],
      ] },
      { open: () => 'It is the first dry day. There is a young ox in the yoke, with a wild eye, and a boy of ten at his head, who has the old man\'s hat on. HE stands at the gate. He is holding on to it. "They went within a week of each other," he says. "Consul, and then he. We put them by the oak. My bailiff wished to know how he should enter it." He lets go of the gate with one hand, and gives you something wrapped in a cloth. It is the goad: an old stick with a worn place on it. "I cannot get to the end of a furrow," he says. "You know how it is done. It goes to the left."', ans: () => [
        ['Plough it.', 'It goes to the left. It goes so far to the left that it comes out at the gate, where he is standing, and he walks beside you for the last few steps with his hand on the handle, as somebody happens to ride by.', 10, 'you ploughed my field for me', 'calm'],
        ['"What is this one called?"', '"The boy wishes to call him Spot," says HE. You wait for the heavens to fall. "He is spotted," says HE. He has thought it over, and can find nothing against it.', 8, 'you asked what the new ox was called'],
        ['Give the goad to the boy.', 'He takes it in both hands. He looks along the field with one eye shut, as he has seen somebody do. "It is a straight one that you want, sir?" he says. HE says no. He says that there is a way of doing it.', 9, 'you gave the goad to the boy'],
      ] },
    ] },

  // ————— the friend of the people who practises being simple —————
  { id: 'populus', to: -28, manner: 'kind',
    seen: 'There is a patch on his cloak, and it is very well placed',
    open: [
      'HE throws an arm round your neck in front of everyone, and says into your ear what he wants done.',
      '"No ceremony!" cries HE. He has had the good chairs carried out, and there is nowhere to sit while he tells you what it is.',
      'HE is eating an onion in the doorway, where it can be seen. He hands it to you to hold, and comes to business.',
      'You are sent for by HE, and find him choosing between two pairs of old shoes. He asks you which look older. Then he says what he wants.',
    ],
    good: [
      '"My friend!" says HE, and shakes your hand in both of his. Then he sees that nobody is looking, and he shakes it again, and that time you believe it.',
      '"They saw that," he says, looking over your shoulder. "The man with the cart saw it. He will tell the others."',
      '"I could not have done that," he says, in his ordinary voice. He has one. It is rather a nice one.',
    ],
    bad: [
      '"We are all men," says HE, with a sigh that you could hear across the street. Indoors he throws a shoe.',
      '"The people forgive," he says. "I am the people\'s friend, and so I shall have to."',
      '"Somebody has written that I am patient," he says between his teeth. "I am being it."',
    ],
    back: ['"I told the barber that X," says HE. "I told him before a full shop. You are quite well known there."', '"I have told nobody that X," says HE, "and there are days when it is hard, for it would make a very good story."'],
    side: [
      'He walks to the Forum. The litter follows, one street behind, with the curtains shut, in case it should rain.',
      'He asks a porter what he has for his dinner. The porter tells him. He is thoughtful for the rest of the day.',
      'You learn to know his two laughs. The large one is for outside.',
    ],
    says: ['Come in, there is nobody here. I can sit down properly.', 'My dear fellow! How is the, how are the, how is everybody?', 'I love every citizen. It is my position. You are a citizen.'],
    take: 'HE embraces you on the open steps, and holds it for as long as it takes a crowd to look round. "Wear something plainer tomorrow," he says in your ear',
    commend: '"Take off the ring," says HE. "And smile with your teeth shut, or they will think that you are selling something." He walks round you. "I shall come with you. When they ask me who you are, I shall say: a friend. I say it of everybody.[[ And then I shall tell them that X, and that I shall say in the other voice.]]"',
    own: '"On your own two feet!" he cries for the street to hear. And then, more softly: "Are you quite sure? They are not very large feet"',
    leave: '"I shall make a speech about it," says HE, and gets up on the step, and nothing comes.[[ "X," he says at last. "I had a phrase to go with it. I cannot find it."]] He gets down again. "Well, there," he says. "Come to the back door. It is the one that I use."',
    trial: 'HE has come, and the street has come with him: you can hear it outside. He has his patch on. He sits down in the very front row and takes your hand, and holds it up, and forgets to let go of it, and after a time you notice that nobody is looking and he is still holding on.[[ "I told them all, on the way here, that X," he says. "They liked it. They are not against you."]]',
    lost: 'HE is there before you have your shoes off. "They were fools," he says. He looks at the window, and lowers his voice. "They are, you know. I love them, and they are. They would do it to me, with a whole sack of onions in my hand." He has brought you one.[[ "I shall go on telling them that X," he says, "until they are sick of it, and vote for you to make me stop."]]',
    cold: 'HE waves to you across the whole width of the Forum, with great warmth, and goes on walking.',
    taught: 'He taught you how to talk to four thousand people, and it was much later that he let you see how he talked to one.',
    grave: 'They have come in from every street, and brought their children, and a porter is telling everybody that he once asked him what he was having for dinner.',
    ways: [
      { open: 'HE has a glass at home, a bronze one, as tall as a boy, and you have come in by the wrong door. He is standing in front of it with a sack on his shoulder. "I am seeing how they do it," he says. "It is the knees." He lets the sack down. It is full of cushions. "One cannot very well ask," he says.', ans: [
        ['Fill the sack with sand, and give it back to him.', 'He gets it as far as his chest. Then he sits down on it. "They do that all day?" he says. "Up from the river?" He is sore for a week, and in that week he is the only man in the Senate who asks what the porters are paid.', 8, 'you filled my sack with sand'],
        ['"You can ask me, sir. I have watched them."', 'You show him. It is the knees, and also that they do not look at anyone. "They do not look at anyone," he says slowly. He takes the sack out of the glass\'s sight.', 5, 'you showed me how a porter stands'],
        ['Shut the door again.', 'You hear nothing for a time. Then you hear him tell somebody that it is a remedy for the back.', 2, 'you saw me in the glass, and shut the door'],
      ] },
      { open: 'HE is on the third step of a temple, telling his story. He tells it to every crowd. "So this great lord says to the fishwife: do you know who I am? And she calls out to the others: girls, here is a poor gentleman who has forgotten his name!" They roar. They have heard it before, and they roar all the same, and an old woman in the front with a basket of sprats says it along with him.', ans: [
        ['"Is she the fishwife?"', '"What?" says HE. He looks. He goes down the steps, and asks her. She is. It was thirty years ago, and it was not he; but she would like to know when she is to be paid for it. He buys every sprat that she has.', 9, 'you found the fishwife', 'calm'],
        ['Shout for the one about the baker.', 'He has none about a baker. You see it go across his face. He makes one up, on the spot, and it is a good deal better than the other, and he goes home as red as a boy.', 6, 'you shouted for the one about the baker'],
        ['Count how many laughed.', '"Four hundred?" he says. "With the ones on the wall?" You say that the ones on the wall were asleep. He asks you not to tell anybody.', 3, 'you counted the ones who laughed'],
      ] },
    ],
    owns: ['f_name', 'w_street'],
    recall: { open: 'HE has sent everybody away, and has his feet in a basin. There is no patch anywhere. "I make up stories about people," he says. "It is most of what I do. I have a baker who gave away his last loaf. I have a soldier with one eye. They are not anybody." He moves his toes. "And I tell them about you, YOU, how X; and last night I was getting to the end of it, and I found that I had not put anything in. I looked all through it. Did you know that it was true, when you did it?"', ans: [
      ['"I did not know that anyone would tell it."', '"No," he says. "That is how one can tell them apart, I expect." He offers you the other side of the basin. The water is still warm.', 7, 'you did not know that anyone would tell it'],
      ['"Put something in, then. Put in a dog."', 'He laughs, the small one. The next time that you hear it in the street there is a dog in it, and you catch his eye over the heads.', 6, 'you put a dog into it'],
      ['"Who is the soldier with one eye?"', '"I saw him once," he says. "He asked me for a copper, and I made him a speech." He takes his feet out of the water. He is quiet, and dries them for a long time.', 5, 'you asked me who the soldier was'],
    ] },
    story: [
      { open: () => '"Try this," says HE. It is bread. It is black, and there is a husk in it, and something else. "It is what they eat," he says. "I had my cook make it. He has been a week getting it bad enough. I am to have it at my dinner on the Nones, before eleven people, and I am not to make a face." He bites, and he makes a face. He looks so unhappy that you turn away to the window.', ans: () => [
        ['"Buy it in the Subura. It is better than this."', '"Better?" he says. You take him there, with a hood on. It is a hole in a wall with an oven in it. He eats half a loaf standing in the street, and says nothing, and goes back for the rest of it.', 8, 'you took me to buy bread in the Subura'],
        ['Eat the whole of yours.', 'He watches you do it. "How?" he says. You say that you did not have any breakfast. He stands there turning that over. "I have never not had breakfast," he says.', 6, 'you ate my cook\'s bread'],
        ['"Give them white bread, and let them talk."', '"That would be honest," he says. He is sorely tempted. But he has already told the eleven what they are to expect.', 3, 'you told me to give them white bread'],
      ] },
      { open: ({ w }) => `"I have taken a room," says HE. ${w.d(0) === 0 ? '"Over the oven. You know the place. ' : '"In the Subura. Fourth floor. '}I shall be seen to go up there. I shall say that I like to live among them. I have had it painted: I had them make it dirty." He shows you. There are three cracks, and one of them goes round a corner very naturally. There is a bed. On the stair as you come down there is a woman with her arms folded, who is as broad as the stair. "Are you the fourth floor?" she says to him. "It is due on the Kalends. And you do not cook up there."`, ans: () => [
        ['"She does not know who you are."', '"No!" says HE. He has stopped dead, on the landing, with the large smile all ready and nobody to have it. He goes back up two steps and pays her. She bites the coin.', 6, 'you noticed that she did not know me'],
        ['Tell her who he is.', '"Then he can pay for two months," she says. He pays. She shows him how to work the shutter; one has to hit it.', 5, 'you told my landlady who I was'],
        ['"Sleep there tonight. One night."', '"There is no need to go so far as that," he says. But he does it. He comes to you in the morning with one cheek all over marks from the straw. "Somebody up there was singing," he says. "All night. To a child. I know the whole of it."', 9, 'you made me sleep there'],
      ] },
      { open: ({ w }) => `You are to find HE at the room, they tell you. He is there three days in the week, now, and nobody has been told of it. He is in his tunic, with his sleeves up, hitting the shutter. ${w.d(1) === 2 ? 'He is humming something, and it is meant for a child.' : 'The painted cracks are peeling, and there is a real one behind them.'} "The man underneath has lost his place at the docks," he says. "I made him a speech. He listened to all of it. He said: that is very fine; could you hold the other end of this bed?" He looks at his hands. "I held it. We got it round the turn of the stair. Do you know that I have been a friend of the people for all these years, and it was the first time that one of them had asked me for something that I had?"`, ans: () => [
        ['"What are you going to do with the speech?"', '"There is a part of it that will do," he says. "The end. I shall cut the rest." He cuts it in the Forum, the week after. It is about a bed. It is the shortest that he has ever made, and there is a silence after it, and he does not know what to do with a silence.', 9, 'you asked me what I would do with the speech'],
        ['Find the man a place.', 'You find him one, at the grain sheds. He comes up all four floors to say so, and brings a piece of fish; and HE, who has a pool of them at home, eats it with his fingers and asks for the bone.', 8, 'you found the man downstairs a place'],
        ['"People ought to be told that you are here."', '"Yes," he says, from habit. Then: "No. I do not think that I should like it. She would put up the rent."', 4, 'you wanted people told about my room'],
      ] },
      { open: ({ w }) => `He has lost them. It was over in one afternoon: there was somebody newer, with a better patch. HE spoke, and they talked all through it, and at the end a man threw a cabbage. You go to the great house, and it is dark. You go to the Subura. The broad woman lets you by. He is sitting on the bed with a bowl on his knees. "They came up," he says. "Eleven of them. ${w.d(2) === 1 ? 'He brought the fish. ' : ''}I thought, now they are going to throw something here as well. They had heard that I was in trouble. They thought that it was the rent." There is a cap on the bed beside him with coppers in it. "They have made a collection," says HE.`, ans: () => [
        ['"What did you say to them?"', '"I said thank you," he says. "Nothing else came." It is the small voice, all of it. He counts the coppers into your hand, and has you write down who gave what, and it is the only list of names that you ever see him learn.', 10, 'you wrote down who had given what', 'calm'],
        ['Put two coppers in the cap.', 'He looks at you, and moves over on the bed. You eat out of the same bowl. It is the black bread, with something hot poured over it. "She made it," he says. "She says that I have been doing it wrong."', 9, 'you put two coppers in the cap'],
        ['"Take it to the Forum. Show it to them!"', 'He has the cap in his hand already, and is halfway to the door, with the large smile coming. Then he stops. He puts it down on the bed. "No," he says. "I have to pay the rent."', 6, 'you wanted me to show them the cap'],
      ] },
    ] },

  // ————— the lover of Greek things who hides it —————
  { id: 'graeca', from: -230, to: -45, manner: 'grave',
    seen: 'He says that he has no Greek, and winces when anybody else gets it wrong',
    open: [
      'HE puts something under a cushion when you come in. It was a book. He tells you what he wants in very plain Latin.',
      'HE is telling two old senators that he never reads. He sees you over their heads, and his eyebrows ask you for help.',
      'HE walks you up and down the colonnade while he explains what he wants. He says that it is for his digestion. Philosophers do it, he understands.',
      'HE begins with a word that you do not know. He turns it into a cough, and goes on in Latin.',
    ],
    good: [
      '"Beautiful," says HE, and looks over his shoulder. "Useful, I mean. That was very useful."',
      '"There is a word for that," he says. He does not tell you what language it is in.',
      'He says a line of something under his breath. It has a swing to it. "An old recipe," he says, "for glue."',
    ],
    bad: [
      '"Somebody has written about that," says HE. "I am told. It ends badly."',
      '"It is a small thing," he says, "and all in the wrong order. One could weep." He goes away for a time, and perhaps he does.',
      '"A Roman does not wring his hands," says HE, wringing them.',
    ],
    back: ['"It was like that when X," says HE. "It had a shape. I have been trying to think who else could have done it, and they are all Athenians."', '"I put it down to youth that X," he says. "The Greeks have a better word. I shall not use it to you."'],
    side: [
      'He has two libraries. You are shown the one with the law in it. There is dust on the law.',
      'A statue is unloaded at the back door, at night. He tells the porter that it is for the weight.',
      'He falls asleep at a debate on pigs, and says something aloud in hexameters, and tells the House that he has a cold.',
    ],
    says: ['Shut the door. Now: what have you been reading?', 'I am a plain man. I hope that you are not one of those who quote.', 'There is a Greek word for your sort of man. I do not know it, of course.'],
    take: '"I shall teach you nothing out of books," says HE loudly; and as you go he puts one up your sleeve',
    commend: '"You are too well dressed," says HE. "Say something ungrammatical when you get there. They like it." He has written the letters himself, forty of them, and they are blunt and Roman, and there is not one in which the second half does not balance the first.[[ "I have told them that X," he says. "I left it quite bare. It is the best thing in the letter."]]',
    own: '"A man alone, against them all," says HE. His eyes light up. "I mean that it is foolish. It is extremely foolish"',
    leave: '"I am told," says HE, "that there was a Greek who had pupils, and when they went away he gave each of them a word." He clears his throat. "I have no Greek. So you had better have this." It is a book, and it is worn soft at the edges.[[ He has written in the front of it: "X."]]',
    trial: 'HE is on the bench behind you with a face of wood. When the other side quotes something, and quotes it wrongly, you hear him draw in his breath; and he leans forward and gives you the end of the line, in a whisper, and you use it.[[ "I came because X," he says when you thank him. "I have no opinion about the verse."]]',
    lost: 'HE sits down across from you, and for a time says nothing. "There was a runner," he says. "He came in last. He came in when they were putting out the torches. Somebody asked him why he had gone on." You wait. "I have forgotten what he said," says HE. "It is in a book, and I do not read."[[ He gets up. "It was something like the day when X," he says.]]',
    cold: 'HE sends word that he does not understand such matters, being a plain man. It is a very well made sentence.',
    taught: 'He taught you to leave out half of what you had written; and he would never say where he had learned it.',
    grave: 'An old man whom nobody knows is standing beside the bier in a Greek cloak, and is saying something under his breath, and it scans.',
    ways: [
      { open: 'There is a dog at the house of HE, a yellow one, and nobody can do anything with it. "It is a stupid beast," he says. "It does not know its own name." The dog gets up on the couch. He says three words to it, very quietly, and it gets down. He sees your face. "It came from Athens," he says. "It is the dog that has the Greek."', ans: [
        ['Say good morning to the dog in Greek.', 'It wags. HE shuts his eyes for a moment. "The second vowel is long," he says; and then he says, "So the dog tells me."', 7, 'you said good morning to my dog'],
        ['"I should teach it Latin, sir."', '"I have tried," he says. "It does what it is told. But it does not look at one in the same way."', 5, 'you told me to teach the dog Latin'],
        ['"Who else knows?"', '"About the dog?" he says. "Nobody." He gives you a cake. It is an Attic one, with honey, and he tells you that it is a kind of biscuit.', 4, 'you asked who else knew about the dog', 'vow:quiet'],
      ] },
      { open: '"A Greek went to sea," says HE. He tells this at every dinner; it is his cover. "There is a storm, and he goes about the deck shouting: is there anyone here who can pray? A Roman says: I can. Good, says the Greek. Then you do that, and the rest of us will put on the corks: there is one too few." All the senators laugh at the Greek. HE looks down into his cup, and waits.', ans: [
        ['"It was the Greek who had the cork."', 'He looks up. It is a look of such pure joy that you are quite embarrassed. "You are the first," he says out of the side of his mouth. "In eleven years. They think that it is about the Greek."', 9, 'you saw who had the cork', 'calm'],
        ['Laugh when the others laugh.', 'He sighs, very slightly, and passes you the olives.', 1, 'you laughed when the senators laughed'],
        ['"What did the Roman say?"', '"He thanked him," he says, and stops. "They do not usually ask," he says. He puts you next to himself at the following dinner.', 6, 'you asked what the Roman had said'],
      ] },
    ],
    owns: ['f_wait'],
    recall: { open: 'HE has shut both doors and hung a cloak over the window. "I make notes," he says. "In the evenings. Only of what one sees, a sentence or two. It is not literature." He has a sheet in his hand, and is a little out of breath. "This one is you, YOU," he says. "X," he reads. There is more, and none of it is unkind. He has done it in Greek and put it into Latin for you, and in one place the seam shows. "I should like to know," he says, "whether you think it is like."', ans: [
      ['"It is better than it was."', '"One leaves things out," he says. "It is only that." He looks at the sheet as other men look at their sons.', 6, 'you said that it was better than it was'],
      ['"There was more rain, sir."', '"More rain," he says. He takes up the pen. He puts it in, and it is right, and he reads you the whole of it over again. Nobody has ever told him about the rain before.', 8, 'you told me that there had been more rain'],
      ['"Burn it. People would laugh at me."', 'He folds it very small. "They would laugh at me," he says. "I had thought that you might not mind that." He puts it into the dog\'s basket.', 0, 'you told me to burn what I had written'],
    ] },
    story: [
      { open: () => 'You have come early. Somebody in the inner room is weeping, in verse. You look in. HE is on his feet, with a coverlet round him and one arm held out to the wall, and he is a queen, and her ship is leaving. He sees you. He lowers the arm. "I am airing the coverlet," he says. There are sheets all over the floor. He has been putting a Greek play into Latin, he says at last. He has been at it for nine years. He would sooner that it were known he took bribes.', ans: () => [
        ['"What does she say when it has gone?"', 'He looks at the wall. He puts the arm out again, a very little. He tells you. It is only four words; and you find that you have sat down on the floor, among the sheets.', 9, 'you asked what the queen said when the ship had gone'],
        ['"I saw nothing, sir."', '"There was nothing," says HE. He thinks about it. "Was it any good?" he says. "The nothing?"', 6, 'you saw nothing, and I asked you if it was any good', 'vow:quiet'],
        ['"Put another man\'s name to it."', '"Whose?" he says. In the door there is his steward, with the accounts: a square man from Capua, who has never read anything longer than a bill for tiles. You both look at him for some time.', 5, 'you told me to put another man\'s name to it'],
      ] },
      { open: ({ w }) => `"It has been taken," says HE. "They are going to act it. ${w.d(0) === 2 ? 'I did what you said. ' : 'I could not put my own name to it. '}I sent it in as my steward's." He does not know if he is happy. All Rome has seen it by the Nones, and all Rome wept. They have carried the steward home on their shoulders. He is in the hall now, that square man, with a wreath over one ear, and a poet from Tarentum is holding his hand and asking what he had felt when he wrote the parting. "I felt that it was time," says the steward.`, ans: () => [
        ['"That is the best answer he could have given."', '"It is," says HE. "I could not have thought of it." He goes and stands behind the poet, to hear what the man will say next. He has a tablet with him.', 7, 'you admired my steward\'s answer'],
        ['"Tell them that it was you!"', 'He takes a step. He takes one step, into his own hall. Then one of the old senators comes by, and says that it is a scandal, a slave\'s head stuffed with such things, and that you and he, at least, are Romans. "Yes," says HE. "Quite."', 5, 'you wanted me to say that it was mine'],
        ['"How did you feel, sir, when you wrote it?"', 'He looks round at you slowly. "Nobody will ever ask me that," he says, "will they?" And he tells you. It had been raining. He had been thinking of somebody\'s hands.', 9, 'you asked what I had felt when I wrote it'],
      ] },
      { open: ({ w }) => `HE cannot sleep. The steward has been asked for another. "He came to me," he says, "and gave notice of it, as if it were tiles: they want a second one by the spring, sir. So I wrote it. And I read it to him, so that he should know what he had written. ${w.d(1) === 0 ? 'He said that he felt it was not time. ' : ''}He listened with his arms folded. He said: she would not say all that. He said that when his sister lost her boy she went out and swept the yard." HE has the sheet in his hand. There is a line through the whole of the queen's speech, from top to bottom. "I have been nine years at this," he says, "and he is right."`, ans: () => [
        ['"Then have her sweep the yard."', '"A queen?" says HE. He walks to the end of the room. When he turns round he has already got the broom in his hand, though there is no broom. He begins to sweep. You do not dare to move.', 9, 'you gave the queen a broom'],
        ['"Put both your names to it."', '"His and mine," he says. "On one sheet." You see him look at it, the way that one looks over the edge of a roof. He writes the two names. Then he hears the porter, and turns the sheet on its face.', 7, 'you told me to put both our names'],
        ['"What does a steward know of it?"', '"He had a sister," says HE. He says it in a tone that he has never used to you before.', -2, 'you asked what a steward knew of it'],
      ] },
      { open: ({ w }) => `They are giving the second one, and you have a seat beside HE among the senators. The queen comes on. She says nothing. ${w.d(2) === 0 ? 'She has a broom.' : 'She has an old broom, and she looks at the empty yard.'} She sweeps, and you can hear it at the back. An old man in front of you puts up his hand to his face. And then somebody at the side stands up, and it is the steward, in his good tunic, and he is pointing. "It was him," he says in a voice for calling across a farmyard. "I only did the broom." Four thousand people turn round and look at HE. The dog knows, and you know. He has gone as white as his toga.`, ans: () => [
        ['Stand up, and move aside, so that they can see him.', 'He gets up. It takes a long time. "I have no Greek," he says, to four thousand people, and his voice cracks; and somebody laughs, and then it goes along the benches like rain coming over a roof, and he stands there under it with his mouth open.', 10, 'you stood up so that they could see me', 'calm'],
        ['Take hold of his hand under the cloak.', 'It is quite cold. He holds on. "He has the second line wrong," says HE, looking straight in front of him, with the tears running down. "She has the broom in the left hand. It ought to be the right." He never denies it again. Nor does he ever once speak of it.', 9, 'you held my hand at the theatre'],
        ['"Say that he is drunk, sir. They would believe it."', '"They would," says HE. He looks across at the square man, who is still pointing. "He does not drink," he says, and gets to his feet.', 5, 'you told me to say that he was drunk'],
      ] },
    ] },

  // ————— the coward who has been lucky —————
  { id: 'timidus', manner: 'kind',
    seen: 'He is said to fear nothing, and he sits where he can see the door',
    open: [
      'HE looks to see who is behind you, and nobody is, and he breathes out. He has a favour to ask.',
      '"You were not followed?" says HE. By whom, he does not say. He tells you what he wants when he has shut the shutters.',
      'HE walks on the side by the wall, and has you walk on the side where the carts are. It is there that he brings it up.',
      'HE has thought of nine things that might go wrong today. You are to see to the tenth, he says.',
    ],
    good: [
      '"And nothing happened to you?" says HE. He feels your arm, to be certain of it.',
      '"I should have run," he says. You laugh. He does not. "How do you do it?" he says.',
      '"You make it look as if there were nothing there," says HE. He looks under the bench, all the same.',
    ],
    bad: [
      '"Well, we are alive," says HE. It is his measure for most things.',
      '"I knew it," he says, almost with relief. "I knew that there would be something."',
      '"Was anyone hurt? Was it noisy?" he asks. "Then we shall say no more about it. Not here."',
    ],
    back: ['"I thought of the day when X," says HE, "and I said to myself: well, he will be there. It is why I came out at all."', '"I do not blame you for the day when X," he says. "I was behind the pillar. I had a very good view."'],
    side: [
      'He is asked to look at a new bridge, and praises it warmly, from the bank.',
      'He goes round three streets on account of a goose. "I knew her mother," he tells you.',
      'He has a name for being cool, for when there is a noise he cannot move at all.',
    ],
    says: ['It is you! Come in. Come right in, and shut it behind you.', 'Is there a crowd? I thought that I heard one.', 'I am not alone in the house, you know. I will say that at once.'],
    take: '"Are you a strong sleeper?" asks HE. "No? Good. Nor am I." He has you shown where the back door is, first of all',
    commend: '"They will all be looking at us," says HE. He has gone rather pale; but he takes your arm. "It is only a matter of walking across it. One looks at the far side.[[ I shall be thinking of how X. I do think of it, at such times.]] If I stop, you are to pull."',
    own: '"You would go out there by yourself?" says HE. He looks at you as one looks at people who eat fire',
    leave: '"I have put it off," says HE. "I have been putting it off since the autumn. I thought: when he goes, who will be on the side where the carts are?" He gives you your letter.[[ "It says in it that X," he says. "I wrote that it did not surprise me. It did."]] He sees you to the corner, and goes back by the wall.',
    trial: 'HE has come. Everyone can see what it costs him, for he keeps his hand on the rail; or, at least, you can. The rest of them see a famous brave man, who has got up in the morning to sit beside you, and does not once look round.[[ "I said to them that X," he whispers. "Is that the way out, over there?"]]',
    lost: 'HE comes in by the garden. "It is over," he says, "and look, you are sitting there. You have both your legs." He seems to find it the most remarkable thing.[[ "X," he says. "I thought of it the whole way. I came by the back streets."]] He stays until it is dark, and then he has to stay the night.',
    cold: 'HE has gone to the country. He has written to you from there, four lines, and has not signed it.',
    taught: 'He taught you, though he would have been horrified to hear it, that one can shake and go in.',
    grave: 'He is lying perfectly still among all these people, and does not turn to see who is behind him.',
    ways: [
      { open: 'There is a bull loose in the cattle market. People are up on the stalls. HE is in the middle of the open space, quite alone, and does not move; and the bull looks at him, and paws the ground, and looks again, and walks round him and goes home. They cheer him the whole length of the street. You are the nearest. "Is it gone?" he says, without moving his lips.', ans: [
        ['"It has gone. You can shut your eyes now."', '"They are shut," says HE. You walk him to a bench. People come up and touch his cloak, for luck, and he lets them.', 7, 'you told me that the bull had gone'],
        ['"How did you do it?"', '"I told my legs," he says. "They would not have it." He would like you not to repeat that, and you see that he would also like somebody to know it.', 6, 'you asked me how I had done it', 'vow:quiet'],
        ['Cheer with the rest.', 'He bows to them. He bows to you as well; and his face, for that moment, is the loneliest in the market.', 1, 'you cheered with the rest'],
      ] },
      { open: '"Two men meet a bear," says HE. He only ever tells it to one person at a time. "One of them starts to put on his shoes. The other says: you will never run faster than a bear. I know that, says the first. I have only to run faster than you." He looks at you anxiously. "I have always thought," he says, "that it was the most sensible story I ever heard. People laugh at it. Why do they laugh?"', ans: [
        ['"Because they think that they are the other one."', '"Oh," says HE. He goes quite quiet. "Poor man," he says. "I never thought about him. I had always been looking at the shoes."', 7, 'you told me why they laughed at the bear'],
        ['"Which of us two is faster?"', 'He looks at your shoes. He looks at his own. "You would wait for me," he says; and it seems to come to him as he says it. "You would, would you not? You would stand there and wait."', 9, 'you were asked if you would wait for me', 'calm'],
        ['"What did the bear do?"', '"I do not like to think about the bear," says HE.', 3, 'you asked what the bear had done'],
      ] },
    ],
    owns: ['f_lie', 'eq_w_silence', 'en_f_bow'],
    recall: { open: 'HE has woken you, with a lamp in his hand and one shoe on. There was a noise, he says; and there is none. He sits down on the end of the bed. "I lie there," he says, "and I count the times that I ought to have been killed. When I have finished with those I count the things that I should never have dared. There are more of them. Yours are in it too, YOU. There is the day when X." The lamp shakes a little. "Did you not think of what might come of it?" he says. "While you were doing it? Truly?"', ans: [
      ['"I thought of it. I was doing it already by then."', '"By then," says HE. He looks at the flame. "So there is a place where one has begun," he says. "I have always stopped just before." He goes off to bed quite calmly. He has left his shoe.', 7, 'you told me that you had already begun'],
      ['"No. I never think of it until afterwards."', '"And afterwards?" You say that then you cannot sleep. "Oh, my dear boy," says HE with the deepest relief, and gets his feet up under the blanket. You talk until it is light.', 8, 'you told me that you could not sleep afterwards'],
      ['"Go back to bed, sir."', '"Yes," he says. He goes. You hear him try the front door, and the side door, and the front door.', 2, 'you sent me back to bed'],
    ] },
    story: [
      { open: () => 'HE has a scar on his forearm, white, as long as a finger, and all Rome could tell you about it: the bridge, the night, and one against six. He looks to see where the slaves are. "There was a bridge," he says to you. "There was a night. I was running. I ran into a gate." He pulls down his sleeve. "It was the wrong gate. It let me out behind them, and I was shouting; and they thought that I was the reserve." He is whispering. "They gave me a wreath," says HE.', ans: () => [
        ['Laugh.', 'He starts as if you had dropped a dish. And then he laughs as well, with his hand over his mouth. "Nobody has ever laughed," he says. "I have been waiting all this time for somebody to laugh."', 8, 'you laughed about the gate'],
        ['"How many people know?"', '"You," says HE, "and the gate." He looks somewhat better already, like a man who has had a tooth out.', 6, 'you were told about the gate', 'vow:quiet'],
        ['"Why do you tell it to me?"', '"You walk on the side where the carts are," he says. "I have watched you do it. I thought, he does not even know that he is doing it. One could tell him."', 6, 'you asked me why I had told you'],
      ] },
      { open: ({ w }) => `"Do not look round," says HE. "There is an old man on the bench in the hall. He has a stick. That is Bassus. He was the sentry. He was at the gate." ${w.d(0) === 0 ? 'He has begun to laugh again, but it is not the same laugh. ' : ''}"He says that he remembers me very well. And then he smiles! He has been here since dawn. He says that he has come about a small thing, and he will wait until I have the time." The old man is sitting in the sun with his chin on the stick. He looks quite comfortable. "What does he want?" says HE. "What would you want?"`, ans: () => [
        ['Sit down by the old man, and ask him what he remembers.', '"He ran into my gate," says Bassus. "He got up, and he said: I beg your pardon. To the gate. I have told that all over Etruria. A gentleman, I say, he begged its pardon." He sniffs. "I never tell them who it was. They would not believe me."', 9, 'you asked Bassus what he remembered'],
        ['"Pay him, whatever it is."', 'It is a goat. He wishes to keep a goat behind the temple, and the priest will not have it, and a word would do it. HE gives the word. He cannot believe it for a week. "A goat?" he says to you in the middle of other things.', 5, 'you told me to pay Bassus'],
        ['"Have him put out."', '"He opened it for me," says HE. "He could have asked for the password." It is the only time that you have seen him look at you as though you were the danger. He gives the man the room beside the porter.', 0, 'you would have put Bassus out'],
      ] },
      { open: () => 'They have asked HE to speak to the boys who have put on the toga this year. "On courage," he says. He has eleven beginnings. In the first there are six men on the bridge, as there always were, and in the eleventh there are nine. Bassus lives beside the porter now, with a goat, and has been asked for his opinion. "He says to leave out the bridge," says HE. "What is there, if one leaves out the bridge?" In the next room you can hear them already, three hundred boys, sitting down.', ans: () => [
        ['"There is the gate."', 'He goes in. He tells them about the gate. There is not a sound. Then a very small boy at the back puts up his hand, and asks if it had hurt. "Yes," says HE. "And I was still frightened. I was frightened the whole way home, and I got there." They do not cheer him. They come up afterwards, one at a time, and tell him what they are afraid of; and it takes until the evening.', 10, 'you sent me in to tell them about the gate'],
        ['"Tell them that you are afraid of them."', '"May one say that?" He says it. It is the first thing that he says. Three hundred boys laugh, all at once, with their whole bodies, and he stands there and looks as if somebody had opened a window.', 8, 'you made me say that I was afraid of them'],
        ['"They have come for the bridge. Give them the bridge."', 'He gives them the bridge. They carry him to the street. In the litter he does not speak until your corner. "There were twelve," he says. "I heard myself say twelve."', 2, 'you told me to give them the bridge'],
      ] },
      { open: ({ w }) => `There has been a fire. It was the end of the house where the porter sleeps, and it is out. You find HE sitting on the kerb across the street, in his shirt, with no eyebrows. He has a goat on a rope. "I went in," he says. "Bassus sleeps so heavily. I was standing out here. I looked round to see who was going, and it was I." The old man is beside him in a blanket, swearing at the goat. People have come from three streets. ${w.d(2) === 0 ? 'There is a boy among them, a small one, who only looks at him, and nods.' : '"Well, he would," somebody says. "What is a fire to him? One against six!"'} HE holds out his hands in front of him. They are shaking so much that the goat's bell is ringing. "I did not once think of the gate," he says.`, ans: () => [
        ['"It was the right one, this time."', '"What was?" he says; and then he sees. He begins to laugh, and Bassus begins, and it hurts them both, and they hold on to each other and to the goat. When you go by that evening he is sitting there still, in the open, with his back to the street.', 10, 'you told me that it was the right gate', 'calm'],
        ['Sit down on the kerb beside him.', 'You sit there until his hands are quiet. It takes until noon. A cart comes by, close, and he does not draw in his feet. "Was that a cart?" he asks you.', 9, 'you sat with me on the kerb'],
        ['Tell the people that he was afraid.', '"I was!" says HE. "I was terrified. Ask him." They look at him, and at his eyebrows, and at the old man in the blanket; and somebody says, in quite another voice, that he would never have dared.', 8, 'you told them that I had been afraid'],
      ] },
    ] },

  // ————— the tired one —————
  { id: 'fessus', manner: 'kind',
    seen: 'He can sleep with his eyes open, and has done it through whole speeches, nodding',
    open: [
      'HE is lying on the couch with a cloth over his face. He says from under it that there is one more thing.',
      '"Sit down," says HE. "One of us ought to." He has a matter for you, and it can wait, he says, but he cannot.',
      'HE has come to you himself, since he was passing, and since there is a bench at your corner. He tells you from the bench.',
      'You find HE in the fourth of the rooms where he is not to be disturbed. He is pleased to see you. He has something that he does not want to do.',
    ],
    good: [
      '"Is it done?" says HE. "All of it? So that I need not think about it again?" You say yes. He looks at you as a man in a desert looks at a well.',
      '"You have saved me an afternoon," he says. "Do you know what I shall do with it?" He is asleep before he has told you.',
      '"I was like you," says HE. "I had legs. Go on. It is a great pleasure to watch."',
    ],
    bad: [
      '"It does not matter," says HE. "It matters a little. Hand me that cushion."',
      '"Then we shall have to do it tomorrow," he says, and you had not known that so much sorrow would go into the word.',
      'He pats your shoulder, twice, and leaves the hand there; you think that it is kindness, and then that he is leaning on you.',
    ],
    back: ['"It is like the day when X," says HE. "I went home early. I sat in the garden. I have been meaning to thank you for it."', '"I was tired already on the day when X," he says, "so that it hardly showed."'],
    side: [
      'He has a way of nodding, at the end of what people say, which has got him through a great many meetings and two weddings.',
      'He is asked to a dinner, a reading and a wedding on one day. He accepts them all, and you find him at his own gate, talking to a tortoise.',
      'He sits down on every step that will hold him, and it is from there, you find, that one sees people\'s faces.',
    ],
    says: ['It is only you? Then I need not get up. Come and not get up as well.', 'Yes, yes. Is it long? Tell me the end first.', 'I had meant to be angry with you. I have not got round to it.'],
    take: '"Can you write a letter that says no?" asks HE. "And be polite, and mean it?" He gives you eleven to do, and goes to lie down',
    commend: '"You want to begin," says HE. "I look at you, and I can feel it in the knees." But he has got up; he has his good shoes on. "I shall come and stand beside you. Standing is a thing that I can do.[[ I owe you several afternoons. I have told them about one of them: how X.]]"',
    own: '"Bless you," says HE, and sits down again so quickly that you both have to smile',
    leave: '"You had better go," says HE, "or I shall never do another thing for myself."[[ He thinks, with his eyes shut. "X," he says. "That is the one that I shall keep."]] When you look back from the street he has come out as far as the step. He is standing up.',
    trial: 'HE is there. He has been there since before the doors were opened. He has a cushion, and he gives it to you. "Lean back," he says. "It makes them think that you have nothing to hide." And he sits through the whole of that day bolt upright, and does not close his eyes.[[ "You did as much for me," he says, "when X."]]',
    lost: 'HE sends a boy with a note, and a boy with a blanket, and in the end he comes. "I shall tell you a thing about next year," he says. "It comes. One need not do anything about it at all." He lies down on your other couch.[[ "Somebody asked me why I thought well of you," he says to the ceiling. "I said that X. Then they let me alone."]]',
    cold: 'HE would have come, his steward says. He was putting on his shoes. He got as far as the one.',
    taught: 'He taught you to say no politely, and to sit down when there was somewhere to sit, and to look at what was in front of you.',
    grave: 'Everybody has lowered his voice, as one does; and you catch yourself pulling up the corner of the cloak over his feet.',
    ways: [
      { open: 'There is a tortoise in the garden of HE. "He was here when I came," he says. "I have never seen him hurry, and I have never seen him late." The three of you are in the shade. Somebody is calling from the house: there are two men from a province, and they have been waiting since breakfast. HE does not turn his head. "If we do not move," he says very softly, "she may go away."', ans: [
        ['Do not move.', 'She comes out, and looks straight at all three of you, and goes in again. "I have not seen them," you hear her say. HE lets out his breath. The tortoise puts its head out. It is the best afternoon that anybody has had that year.', 8, 'you did not move', 'calm'],
        ['"I will go and talk to the two men, sir."', 'You talk to them. It is about a road. By the time that you have it all down you know that province better than its governor does, and the two of you come back to find him asleep, with one hand on the tortoise.', 6, 'you talked to the two men about the road'],
        ['"They have come a long way."', '"They have," he says. He gets up by stages. He is with them until it is dark, and gets them their road; and they never know, and you do, that he had his shoes on the wrong feet.', 5, 'you told me that they had come a long way'],
      ] },
      { open: '"There was a man who could not sleep," says HE. "So he counted sheep, and there was one that would not jump. He waited. He was a patient man. In the morning his wife came in and found him at the wall, in the yard, in the rain, holding a turnip." You wait for the rest of it. HE has shut his eyes. "I never can remember," he says, "whether it jumped."', ans: [
        ['"It jumped, sir."', '"Did it?" says HE. He smiles all over his face, with his eyes still shut. "Good," he says. "Good." In a moment he is snoring.', 8, 'you told me that it had jumped', 'calm'],
        ['"I should like to know, too."', 'He opens one eye. "Now there will be two of us awake," he says. In the morning you have a note from him, by a slave who is yawning. It says: "Perhaps it was afraid of the turnip."', 7, 'you lay awake over the sheep with me'],
        ['"Is that the whole of it?"', '"There may be more," he says. "I have never been awake for it."', 3, 'you asked if that was the whole of it'],
      ] },
    ],
    owns: ['w_turn', 'w_price'],
    recall: { open: 'You had thought that HE was asleep. "I have been going through it all," he says from the couch, "to see what I could leave out. The dinners can go. The speeches can go. I have got it down to about a week." He holds up his hand, and looks at the fingers, one by one. "One of the days is yours, YOU," he says. "It is the one when X. I did not mean to keep it. It was there in the morning, when I had thrown out the rest. Would you mind?"', ans: [
      ['"What are the other six?"', 'He tells you. One of them has a boat in it, and one is only a wall with the sun on it. He takes the whole evening over it, and forgets to be tired.', 8, 'you asked me about the other six days'],
      ['"I would sooner that you had a better one."', '"So would I," says HE, "of nearly all of them." He moves his feet, so that there is room on the couch. "But one goes by what is there."', 6, 'you would sooner that I had a better day of yours'],
      ['"Then you must stay awake for some more of them."', '"That is a threat," he says. But he has sat up. He asks what you are doing tomorrow, and whether it could be done sitting down.', 7, 'you told me to stay awake for some more'],
    ] },
    story: [
      { open: () => 'There are three trunks in the hall of HE, roped, with labels. "I am going to the country," he says. "For good. There is a farm, with a gate, and one can shut the gate." You wish him joy of it, and ask on what day. The porter coughs. It turns out that they have stood there for six years. One has got to know them; the callers sit on them. "There is always one more thing," says HE. "I do it, and I come out here, and I have got my hat on, and there is a man with a letter."', ans: () => [
        ['"What is in them?"', 'He has to think. You undo the first together. There is a hat in it, and a fishing-line; and a child\'s ball, which neither he nor the porter can account for. "I believe that I packed in a hurry," says HE.', 6, 'you asked what was in my trunks'],
        ['"Go now. I shall stand here and stop the man with the letter."', '"Now?" says HE. You put his hat on his head. He gets as far as the street. He is standing there in the sun, with his face up, when the man with the letter comes round the corner; and you do stop him, and it is a summons for the next day, and he goes to it.', 7, 'you put my hat on my head'],
        ['"You would be bored in a week."', '"I should like to be," he says. "I have not been bored since I was nine. I remember it perfectly. There was a wall."', 4, 'you told me that I should be bored'],
      ] },
      { open: ({ w }) => `One of the trunks is open, and HE is on his knees in front of it. "Do not make a noise," he says. ${w.d(0) === 0 ? 'In the bottom, in the hat, ' : 'In the bottom, on his winter cloak, '}there is a grey cat, and there are five kittens. "I had my hand on the lid," he says. "I was going. The cart was at the door, and I had written to everybody." He puts in one finger, and something very small takes hold of it. "One cannot move them," he says. "It would be about six weeks. I asked." You see that he is trying to keep his face straight.`, ans: () => [
        ['"Then you will have to stay."', '"I shall have to," says HE. "There is no help for it." He sends away the cart; and you never saw a man bear a disappointment so well.', 8, 'you agreed that I should have to stay'],
        ['"Take the other two trunks."', 'He looks round at them. "The hat is in this one," he says. He has got down flat on the floor by now, a senator, with his cheek on the tiles. "And who would see to their eyes?"', 5, 'you told me to take the other two trunks'],
        ['"Do you want to go at all, sir?"', 'He does not answer. The finger is let go of, and taken hold of again. "I want to have gone," he says. "It is not the same thing, is it?"', 7, 'you asked if I wanted to go at all'],
      ] },
      { open: ({ w }) => `The hall is empty, and there are three clean squares on the floor. He has gone. They tell you that he went on market day, before it was light, and did not say goodbye. It is ten days before you see him, and it is in his own garden, in the dark. "I came back," says HE. "Do not tell them. ${w.d(1) === 2 ? 'You asked me, and I ought to have listened. ' : ''}I shut the gate. I sat down. It was all exactly as I had thought: the wall, and the bees. I slept for two days. On the third a man came by, and leaned on the gate, and he said that there was a dispute about a ditch, and did I know anything of such things." He takes a breath. "I was over that gate," he says, "before he had finished."`, ans: () => [
        ['"Who won?"', '"Neither of them!" he says. "It is not a ditch at all, it is an old road." He tells you all about it. The lamp has burned out, and he is still walking up and down, with his finger in the air, and has not once sat down.', 9, 'you asked who had won about the ditch'],
        ['"Then you were not tired."', '"I was tired of being asked by the same people," says HE. He tries that over. He is as much surprised at it as you are.', 7, 'you told me that I had not been tired'],
        ['"I am glad that you are back."', 'He takes your hand, and pats it. "There was a wall, though," he says. "In the evening. You would have to see it." And he is quiet; and somebody calls from the house that there is a man with a letter.', 8, 'you were glad that I was back'],
      ] },
      { open: ({ w }) => `You have ridden out to the farm of HE. He asked you to. He goes there for some days in every month now, and comes back for the rest, and the trunks go with him, and there is a grey cat on the cart. He is on a stool in front of the wall. The sun is on it. There is another stool. ${w.d(2) === 2 ? '"I told you that you would have to see it," he says. ' : ''}"I have got it wrong the whole time," says HE. "I thought that one worked until one was done, and then one rested. I kept waiting to be done." A lizard comes out on the stones, and he lets it finish what it is doing. "I am going to be asked for something in a moment," he says. "I can hear him on the road. How long would you say that we have?"`, ans: () => [
        ['Sit down on the other stool, and look at the wall.', 'You sit. It is a wall. By and by it seems to you that you have never looked at one. The man with the letter comes up to the gate, and takes off his hat; and he looks where you are looking, and he does not say anything either, for quite a time.', 10, 'you sat and looked at the wall with me', 'calm'],
        ['Go down to the gate, and meet him.', 'It is about a drain, and you settle it there, over the top bar. When you come back HE has not turned round. "Was it I that he wanted?" he says. You say that it was, but that you had done. "Then that is how it goes on," he says, and he sounds well content with it.', 9, 'you went down to the gate for me'],
        ['"Long enough for you to tell me about the wall."', 'His father had built it, it seems, and had never finished the end; and he had been nine, and it was the summer. He has got as far as the ball when the man comes in. HE tells him to sit down on the grass and wait, for this is important.', 9, 'you asked me about the wall'],
      ] },
    ] },
];

/** What he remembers of an errand (engine/tiroPatronus.ts): by task and answer, if it went well and if it did not. */
export const SERVED: Record<string, [well?: string, ill?: string][]> = {
  court: [['you were beside me on the day we won that woman her freedom', 'you carried my box home on the day we lost that woman to him'], ['you ran across Rome in your good toga to fetch my witness', 'you ran across Rome for my witness, and came back with nobody'], ['you laughed out loud in court, and won it for me', 'you laughed out loud in court, and nearly lost it for me']],
  notes: [['you caught them contradicting themselves, and had it on your tablets', 'you brought me tablets that nobody could read'], ['you stood behind me in court and watched how it was done'], ['you put a note into my hand while their witness was speaking', 'you put a note into my hand, and I lost my thread']],
  letter: [['you rode through the night with my letter'], [undefined, 'you broke my seal'], ['you took my letter down the river, and it was in time']],
  names: [['you learned three hundred names at my door', 'you called a man by the wrong name at my door, twice'], ['you stood in the queue at my door and asked them about their troubles']],
  dinner: [['you made my whole table laugh at the consuls', 'you said a thing about the consuls at my table, and nobody laughed'], ['you had the right verse at my table'], ['you sat at my table and let the old men talk']],
  law: [['you wrote down every answer that I gave'], ['you asked me a good question before them all', 'you asked me a question that wanted only one word']],
  accounts: [['you found out what my steward had hidden', 'you let my steward run rings round you'], ['you signed what my steward gave you']],
  quarrel: [['you shouted them down for me from the steps', 'you shouted for me, and they laughed at you'], ['you stood between me and the crowd', 'a stone that was meant for me hit you'], [undefined, 'you kept out of it while they threw stones at me']],
  reading: [['you clapped for me until your hands ached'], ['you told me which page was weak', 'you told me that my speech was weak']],
  son: [['you brought my son home over your shoulder', 'you were struck in a tavern on my son\'s account'], ['you paid to have my son looked after'], ['you told me where my son went at night']],
  canvass: [['you walked the Forum for my candidate every day', 'you had doors shut on you for my candidate'], ['you gave a dinner for my candidate'], [undefined, 'you had affairs of your own when I needed you']],
  office: [['you kept my papers in order when I was in office', 'you lost a petition that I needed'], ['you stood beside me where the crowd could see']],
  sick: [['you read to me when I was ill'], ['you found me a better doctor']],
};
