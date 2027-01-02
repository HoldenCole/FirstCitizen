// The men whom he can fight with a wooden sword (R892), one after another, each better than the last. Boys fought so in the
// streets, young men at the post on the Campus Martius, and the recruits twice a day with swords of wood and shields of
// wicker that weighed double (Vegetius 1.11-12). The rules are engine/palus.ts.
export type Stroke = 'strike' | 'feint' | 'guard';
export interface Rival { n: string; /** the least age at which he will stand up to him */ from: number; /** his skill at it, as Martial counts */ m: number; /** how well he hides what he means, 0 to 0.3 */ sly: number; /** how often he strikes, feints, covers */ habit: [number, number, number]; /** marks to win */ need: number; /** how he stands there, and what is said of him */ who: string; /** when he is beaten */ down: string }
export const RIVALS: readonly Rival[] = [
  { n: 'the baker\'s boy', from: 7, m: 2, sly: 0, habit: [0.6, 0.1, 0.3], need: 3, who: 'He has a lid for a shield, and he shuts his eyes when he hits.', down: 'He gives you half a loaf, and asks how you did it.' },
  { n: 'Two-Teeth', from: 7, m: 3, sly: 0.04, habit: [0.3, 0.2, 0.5], need: 3, who: 'He stands behind his lid and waits for you to be tired.', down: '"Again," says he. You do it again.' },
  { n: 'the fuller\'s eldest', from: 8, m: 4, sly: 0.06, habit: [0.55, 0.3, 0.15], need: 3, who: 'He comes at you like washing off a line.', down: 'He sits in the gutter and laughs. There is quite a crowd by now.' },
  { n: 'the boy with the real shield', from: 9, m: 5, sly: 0.09, habit: [0.2, 0.3, 0.5], need: 4, who: 'It was his grandfather\'s. There is a hole in it, which he shows to everybody.', down: 'He lets you hold it. It is heavier than it looks.' },
  { n: 'the porter\'s son', from: 10, m: 6, sly: 0.12, habit: [0.35, 0.45, 0.2], need: 4, who: 'He looks at your feet, and hits you on the head.', down: 'He shows you how he does it with the feet.' },
  { n: 'the champion of the Campus', from: 12, m: 7, sly: 0.15, habit: [0.4, 0.3, 0.3], need: 4, who: 'He won there last year, in front of some people who matter, and he has brought two of them.', down: 'The two of them ask him what your name was.' },
  { n: 'the one-eyed soldier', from: 13, m: 8, sly: 0.17, habit: [0.25, 0.35, 0.4], need: 4, who: 'He sells lamps now. He has a stick, and he does not get up.', down: 'He gets up. "Well," he says. He is quiet for some time. Then he goes to fetch his other stick.' },
  { n: 'the fencing master', from: 14, m: 9, sly: 0.2, habit: [0.34, 0.4, 0.26], need: 5, who: 'He teaches men who do it for a living. He yawns.', down: 'He stops yawning. He would like to know who taught you, and you tell him about the baker\'s boy.' },
  { n: 'the best of the recruits', from: 16, m: 10, sly: 0.2, habit: [0.5, 0.25, 0.25], need: 5, who: 'He is a head taller than you are, and everybody has money on him.', down: 'A good deal of money changes hands. Some of it is put into yours.' },
  { n: 'the drill master', from: 17, m: 11, sly: 0.23, habit: [0.25, 0.4, 0.35], need: 5, who: '"Hit me," he says. "No. Hit me."', down: '"Stop hitting me," says he.' },
  { n: 'the old centurion', from: 18, m: 13, sly: 0.26, habit: [0.34, 0.33, 0.33], need: 5, who: 'He has a wooden sword in one hand, and his breakfast in the other.', down: 'He puts down the breakfast. He has not done that, they tell you, since Sardinia.' },
  { n: 'the man whom nobody has beaten', from: 18, m: 15, sly: 0.3, habit: [0.34, 0.36, 0.3], need: 6, who: 'He is not big. He is very polite. People have moved back rather a long way.', down: 'It is so quiet that you can hear the wood fall. He picks it up, and gives it to you by the handle.' },
];
export const STROKES: readonly Stroke[] = ['strike', 'feint', 'guard'];
export const STROKE_SAYS: Record<Stroke, [string, string]> = { strike: ['Strike', 'Beats a feint. A shield stops it.'], feint: ['Feint', 'Beats a shield. Too slow for a real blow.'], guard: ['Cover', 'Stops a blow, and gives one back. A feint goes round it.'] };
export const SIGNS: Record<Stroke, string> = { strike: 'His shoulder goes back.', feint: 'He looks one way, and his feet are the other.', guard: 'He tucks his chin in behind the shield.' };
export const DID: Record<Stroke, string> = { strike: 'struck', feint: 'feinted', guard: 'covered' };
export const HABIT_IS: Record<Stroke, string> = { strike: 'He likes to hit first.', feint: 'He likes a trick.', guard: 'He likes to wait.' };
/** Who stands there instead, when it is a grown man who begins: nobody of twenty fights the baker's boy. By the place in the row. */
export const GROWN: Partial<Record<number, Pick<Rival, 'n' | 'who' | 'down'>>> = {
  0: { n: 'the cook\'s mate', who: 'He holds the sword like a ladle, and he shuts his eyes when he hits.', down: 'He gives you half a loaf, and asks how you did it.' },
  1: { n: 'Two-Teeth', who: 'He stands behind his shield and waits for you to be tired.', down: '"Again," says he. You do it again.' },
  2: { n: 'the big Umbrian', who: 'He comes at you like washing off a line.', down: 'He sits down where he is, and laughs. There is quite a crowd by now.' },
  3: { n: 'the man with his grandfather\'s shield', who: 'There is a hole in it, which he shows to everybody.', down: 'He lets you hold it. It is heavier than it looks.' },
  4: { n: 'the muleteer', who: 'He looks at your feet, and hits you on the head.', down: 'He shows you how he does it with the feet.' },
  7: { n: 'the fencing master', who: 'He teaches men who do it for a living. He yawns.', down: 'He stops yawning. He would like to know who taught you, and you tell him about the cook\'s mate.' },
};
