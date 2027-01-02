// The houses that ask for him (R892): nobody had ever come to propose a match to a young man, he had to do all of it himself.
// {n} is she, {f} the man who speaks for her, {w} what he is to her, {h} her house. Everybody here is eighteen or more.
export const COMES: readonly string[] = [
  '{f} has asked you to walk with him, and he has said nothing for a whole street. Then he stops in front of a wall. "I have a {d}," says he. "You are not married."',
  'There is a dinner at the house of {h}, and you have been put in the good place. {n} is at the other table. It is {f} who keeps filling your cup, and he would like to know what you think of the month of June.',
  'An old woman has been to your house, whom everybody knows: she arranges things. She drinks two cups of your wine before she says whose {d} it is. It is {n}, and {f} has heard nothing but good of you, she says, and some of it she had told him.',
  '{f} is at your door with his cloak on, before anybody is up. He had wished to do it himself. It is about {n}. He has a tablet with some figures on it, and he keeps it behind his back.',
  'You had gone about a horse. {f} sells it to you much too cheaply, and has you in to sit down. {n} comes in with the figs, which she has never done before; she puts them in front of you, gives him a look, and goes out.',
];
export const WRITES: readonly string[] = [
  'There is a letter with the corn. It is from {f}, whom you have met twice. He has been asking about you, he says, and the men who come home all say the same. He has a {d}, {n}. He does not see why one should wait until a war is over to talk about such a thing.',
  'The bag from Rome has something for you in it, with a good seal. {f} writes as he would to a man of forty. It is about {n}. She has been told, and she has asked only whether you can read.',
  'A friend of {f} has come out with the remounts, and he has been watching you for three days. Now he takes a letter out of his boot. It is about {n}, and there is a sum of money in the second line.',
];
export const SHE: readonly string[] = ['She is {a}, and they say that she runs her {w}\'s house better than he does.', 'She is {a}. People tell you that she laughs at the wrong places in a play, and is usually right.', 'She is {a}. She has sent back two rings already, and nobody will tell you why.', 'She is {a}, and she reads; {f} mentions it as one would mention a cough.', 'She is {a}. You have seen her once, telling a carter where to put his cart.'];
export const MORE = { yes: '{f} looks at you, and at his tablet. He rubs out a figure with his thumb, and writes another, and he seems rather pleased with you', no: '{f} gets up. "I had thought that it was about {n}," he says' } as const;
export const NO_THANKS = 'You say it as well as it can be said. {f} says that he quite understands, and looks for his cloak, and it is on his shoulder';
export const MEET_FIRST = '"She said that you would say that," says {f}. "She said that she would not take one who did not." You may call';
