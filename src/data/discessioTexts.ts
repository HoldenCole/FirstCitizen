// What you see from the floor while the House divides, and how it ends (engine/discessio.ts). None of the first may tell
// the second.
export const WATCH: Record<'ahead' | 'even' | 'behind', string[]> = {
  ahead: [
    'They get up slowly, as old men do, and come your way. One of them stops halfway to find his stick, and you will him not to change his mind while he looks for it.',
    'There is hardly room to stand on your side. Someone is on the hem of your toga. You do not ask him to move.',
    'They are coming across in twos and threes, still talking about something else. You try to look as if you had expected it.',
    'A man who told you yesterday that he could do nothing for you has come and stood next to you. He does not mention yesterday.',
  ],
  even: [
    'One goes your way and the next goes the other. Two brothers get up together, nod to each other, and part in the middle of the floor.',
    'An old man gets as far as the middle and stands there. Both sides wait. He appears to be thinking of something quite different.',
    'You count, and lose your place, and count again. The man across the floor is counting too. You can see his lips move.',
    'Somebody starts towards you, sees who is beside you, and turns round.',
  ],
  behind: [
    'They go past you to the other side. Most of them find something to look at on the way.',
    'There is a good deal of empty floor around you. You had not noticed before that it slopes.',
    'A man who dined with you on the Ides goes by. "Nothing personal," he says. You had not thought so until then.',
    'You can hear how few of you there are, because nobody is talking.',
  ],
};
export type End = 'won' | 'wonNear' | 'lost' | 'lostNear';
export const END: Record<End, string[]> = {
  won: [
    'The consul does not trouble to count. "That side seems the larger," he says, which is what consuls always say, and he is looking at yours.',
    'It is plain enough before the last of them have found a place to stand. The consul looks from one side to the other, once, and gives it to yours.',
    'The consul has his arm out before anyone has asked him for it, and it is pointing at you. "I need not trouble the clerks," he says.',
    'You look round for somebody to stand next to, and find that you cannot move for people. The consul looks across at the other side as one looks at a table after dinner.',
    'An old man on the front bench has not got up for either side, and says that he can see from there. The consul can see too. It is yours.',
    'The other side has begun to drift towards the door before the consul has opened his mouth. He gives it to you, and nobody asks for a count.',
    'There is hardly room for them all on your side. The late ones stand in the gangway, on one another\'s hems, and the consul says that he will take it as read.',
    'It takes longer to walk across than it does to settle. The consul has given it to you while two old men in the middle are still asking each other which side is which.',
    'Your side has run out of floor, and three men are standing on the steps of the dais. The consul asks them to get down, and gives it to you.',
    'The consul gives it to you. On the other side there is one old man left standing, who has not heard, and somebody goes over and takes his arm.',
  ],
  wonNear: [
    'Somebody shouts "Count!" and the clerks go down both sides, touching each man on the sleeve. They do it twice. It is yours. It is yours by so few that you could ask them all to dinner.',
    'The consul looks at one side and then at the other, and will not say. So they count. The clerk comes back and tells him in a low voice, and he looks at you before he says it aloud.',
    'Nobody breathes while they count. A bench creaks. Then the consul gives the number, and it is on your side, and a man you hardly know hits you between the shoulders.',
  ],
  lost: [
    'The consul does not trouble to count. "That side seems the larger," he says, and he is not looking at yours.',
    'You have known since the front benches got up. It is another thing to stand and be looked at while the last of them walk away.',
    'The consul gives it to the others, and thanks both sides for their patience. The men around you begin to find that they are wanted at home.',
  ],
  lostNear: [
    'Somebody shouts "Count!" and it is you. The clerks go down both sides, touching each man on the sleeve, and come back, and it is still the others. A dozen men would have done it. You could name the dozen.',
    'They have to count. The consul gives the number quietly, as if he were sorry. You look along the other side, and there are at least four men there who will not look at you.',
    'It is so close that they count it twice, and the second time it is worse by one. An old man on your side sits down again and says that he remembers when a promise was a promise.',
  ],
};
