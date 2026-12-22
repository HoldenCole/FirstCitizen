// What a candidate sees and hears while the votes are counted (engine/tally.ts). A list for the first group to be cried and
// one for the groups in the middle, by the way it is going. UNITS is "tribes" or "centuries". None of them may tell the end.
export type Trend = 'ahead' | 'even' | 'behind';

export const FIRST: Record<Trend, string[]> = {
  ahead: [
    'The first UNITS are cried, and your name is in most of them. Somebody behind you begins to count aloud, and is told to stop.',
    'The herald has a cold, and has to say everything twice. He says your name twice, and then again.',
    'It begins well. You look at your feet, so that nobody shall see you thinking so.',
  ],
  even: [
    'The first UNITS are cried. One has your name in it, the next has not, the next has. You find that you are holding your secretary by the sleeve.',
    'The first men come down from the bridge and look for some shade. You try to read their faces. They look like men who want their dinner.',
    'The clerks tip the first baskets out and begin to sort. It is done very carefully, and you have never hated anybody as you hate those clerks.',
  ],
  behind: [
    'The first UNITS are cried, and your name is not in them as often as you had been told it would be. The man who told you is studying the sky.',
    'It begins badly. Nobody near you says so. They have all found something to look at on the Capitol.',
    'The herald reads, and stops, and reads. You wait for your name so hard that you miss the one he does say.',
  ],
};
export const MIDDLE: Record<Trend, string[]> = {
  ahead: [
    'It goes on well. A man whom you do not know has come to stand beside you, and is telling people that he knows you.',
    'Your name, and your name, and another man\'s, and your name. Your freedman has stopped making marks on his tablet, because his hand is shaking.',
    'The noise from your side of the field is getting louder, and the herald waits for it to stop.',
    'Your friends have begun to talk about next year. You tell them to be quiet, and then you listen.',
  ],
  even: [
    'Nobody can say how it stands. Two men with tablets have counted the same UNITS, and have come to blows over it.',
    'The sun has come round to where you are standing. A boy sells you water, and wishes you luck, and wishes the next man luck.',
    'It goes one way, and then it goes the other. You had never noticed how slowly a man can read out a name.',
    'Somebody\'s cousin has it from a clerk that you are in. Somebody\'s brother has it from the same clerk that you are not.',
  ],
  behind: [
    'There is more room around you than there was. People have gone to stand where they can see better, they say.',
    'The names go past, and yours is not among them, and then it is, and by then you had stopped listening.',
    'An old client takes your hand, and holds it a little too long.',
    'You do the sum again. It can still be done, if the rest of them are not like these.',
  ],
};
/** The Senate votes: a smaller room, and everyone in it can see your face. */
export const HOUSE: Record<Trend, string[]> = {
  ahead: [
    'They give it as they give everything, without hurrying. But the old man in front turns round on his bench, and nods to you.',
    'Your name again. The senator beside you, who has not spoken to you all morning, asks after your family.',
  ],
  even: [
    'Yours, and another man\'s, and yours. The consul\'s voice does not change at all. You would give a good deal for his voice to change.',
    'Nobody looks at you. You cannot tell what it means. Nobody is looking at the others either.',
  ],
  behind: [
    'Another man\'s name, and another\'s. The senator beside you has become very interested in the ceiling.',
    'You go on looking as you looked when it began. It is harder than speaking.',
  ],
};
/** The emperors name the consuls: no count, only a letter, and the names in it. */
export const LETTER: string[] = [
  'The courier\'s boots are still white from the road. The presiding senator shows the seal round, so that everyone can see that it is whole, and breaks it, and begins with the greetings. There are a great many greetings.',
  'He has come to the names. He stops, and holds the letter further away, because he is an old man and will not own to it.',
];
