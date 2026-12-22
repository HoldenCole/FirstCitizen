// What a man says when he goes for the player in the House, and what the player says back (R543; engine/lacessit.ts).
// Each charge is only brought when it is true. NAME is the player as he would be named in the House.
export type Charge = 'debt' | 'newman' | 'rich' | 'young' | 'old' | 'province' | 'trial' | 'silent' | 'show' | 'plain';
export const CHARGES: Record<Charge, string[]> = {
  debt: ['Before NAME tells us what the treasury can bear, let him tell us what his own can. There are men at the back of this House holding his paper.', 'NAME will vote as he pleases, I am sure. I only wonder whether his creditors have been told what it is that he pleases.'],
  newman: ['I knew most of your fathers, Fathers. I have asked everybody, and nobody can tell me anything about the father of NAME.', 'NAME sits there as if his family had always sat there. The bench is still surprised.'],
  rich: ['NAME talks of the public good, and he owns a fair part of it. I should like to know which of his farms this will be good for.', 'There sits NAME, with half a district in his strongbox. He came in poor men\'s shoes today, I notice. He keeps a pair.'],
  young: ['We are to be taught by NAME. When I first sat here he was being taught to walk, and I am not sure that he had finished.', 'NAME has a great deal to say, and no scars to say it with.'],
  old: ['NAME remembers how it was done in the old days. He remembers nothing else, and today he has called me by my father\'s name.', 'Let NAME sleep. He votes as well that way as any other.'],
  province: ['Before we go on, will NAME tell us how many carts he took out to his province, and how many he brought home?', 'The provincials have a word for a hailstorm, and I am told that lately they have been using the name of NAME.'],
  trial: ['A man who has to answer to a court this month is telling the House what is right. I admire NAME. I could not do it.', 'NAME is here, I see. I had supposed that he would be with his advocates.'],
  silent: ['There is a man on the back bench called NAME. I name him because in all these years he has not once been heard, and I wished to see whether he would get up.', 'NAME shakes his head. It is the longest speech that we have had from him.'],
  show: ['NAME came down the hill this morning with a crowd before him and a crowd behind. For a moment I thought that it was a funeral, and I was hopeful.', 'I passed the house of NAME last night, and counted the lamps. If oil is dear this winter, Fathers, we know where it went.'],
  plain: ['Look at NAME. He has been looking along the benches for a quarter of an hour, to find out what he thinks.', 'I was told in the porch how NAME would vote, by a man who had it from his barber. I should be glad if he would let us have the reasons as well.', 'NAME smiles. He smiled in just that way at the last three things which he voted against us, and I ask the House to remember how they turned out.'],
};
/** The second time in one debate. */
export const AGAIN = [
  'I had finished, Fathers, and NAME has made me begin again.',
  'That was well said. It was also not an answer, and I shall ask the thing a second time.',
  'NAME is pleased with himself. Let me go on until he is not.',
];
/** The player's answer to a charge against himself, when it lands. */
export const ANSWER: Record<Charge, string> = {
  debt: '"I owe money, and I can say to whom, and how much. Will he do the same?" You give the sum. It is less than they thought.',
  newman: '"My father is easily found. He is the reason that I am careful with what I say." You say it without heat, and an old consular strikes the floor with his stick.',
  rich: '"It will cost me money. I have worked out how much, and I am still of the same opinion." You give them the figure.',
  young: '"I am young. It is a fault that I am correcting every day." Then you go through his argument, one point after another, and it takes you no time at all.',
  old: '"I called him by his father\'s name because for a moment he sounded like him. I beg his father\'s pardon." Then you go through the matter from the beginning, without a slip.',
  province: '"My accounts are in the treasury, and he may read them tomorrow. I shall go with him, in case there are words in them that he does not know." You go through them, item by item, until the House has had enough.',
  trial: '"I am accused. I have not been condemned, and until I am I have a voice here, and he will have to put up with it." You come back to the matter in hand, and stay on it.',
  silent: '"I have been listening. It was interesting until today." They laugh, and then they are quiet, and you say what you have to say in a few sentences.',
  show: '"They are my friends. They walk with me because I ask them how their children are." You turn back to the motion, and the House turns with you.',
  plain: '"He has told you what I think. I shall tell you why." You do it, in order, and nobody interrupts.',
};
/** Turned upon the other man, when it lands, and when it does not. */
export const TURNED = [
  '"He was of the other opinion in the porch. I can name the porch." The laughter starts at the back, and works its way down to him.',
  '"I have known him for years, and he has never yet attacked a man from whom he did not want something. I am trying to think what I have left."',
  '"Ask him who wrote it for him. I would not mention it, but the author is sitting behind him, and his lips were moving."',
  '"He speaks of honour. I looked round when he said the word, to see who had come in."',
];
export const TURNED_ILL = [
  'You say something about his mother that sounded better on the way here. Nobody laughs. He looks at you almost kindly.',
  'You begin upon his private life, and find halfway through that you have hold of the wrong cousin.',
  'It is a good story, but it is about you as much as about him, and he points this out.',
];
