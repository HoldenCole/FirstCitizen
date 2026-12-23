// Where were you? (R620) On the great days a man may keep his counsel, stay at home, or watch from a roof, and until now that
// cost him nothing and was never spoken of again. Somebody always asks. A few months afterwards the man who was there comes
// to the man who was not, and says what he had seen, or had not seen.
// The people are invented except where the note says otherwise: Galba's steward Argius, who buried him, and the four accounts of
// Galba's last words, are in Tacitus (Histories 1.41 and 1.49); Porcius Laeca's house in the street of the scythe-makers is in
// Cicero (Against Catiline 1.8) and Sallust (Catiline 27); the dead of the Capitol went into the river at night (Plutarch,
// Tiberius Gracchus 20); Faberius was Caesar's secretary, and Antony's after him (Appian, Civil Wars 3.5).
import type { GameState } from './types';
import { EVENTS } from './events';
import { told, type Beat } from './scenae';
import { absMonth } from './courts';
import { inCity } from './hingeDays';
import { isFree } from './timeline';
import { player } from './util';

interface Silence { ev: string; at: number; after: number; image: string; title: string; ok?: (s: GameState) => boolean; beat: (s: GameState) => Beat }
const eques = (s: GameState): boolean => !player(s).senator;

export const SILENCES: Record<string, Silence> = {
  veto: { ev: 'gr_veto', at: 2, after: 5, image: '🌾', title: 'He Had Looked for You', beat: () => ({
    text: 'There is a man at your door with a surveyor\'s stake in his hand. He has brought it to show you. He was in Spain for nine years, and he has thirty acres now, in Lucania, and this is what was in the corner of them.\n\nHe had come up for the vote. He and his brother had walked for three days. "I looked for you," he says. "I said to my brother: he will be there, he is the one who spoke to us that time in the winter. We held a place for you by the ropes." He does not seem to be blaming you. He turns the stake round. "Somebody else stood in it in the end," he says.',
    opts: [
      { say: 'Tell him that you had not wanted to be seen there.', then: 'He nods. It is a thing that he understands; he has been in places himself where it was better not to be seen. "Well," he says, "we were seen all right." He leaves you the stake. He has three more', g: { dignitas: -2, stress: 3, bent: 'frank' }, k: 'told' },
      { say: 'Tell him that you had been called away to your estates.', then: '"That is what I told my brother," he says. He is pleased to have been right about it. You go on hearing how pleased he had been for most of that day', g: { stress: 6, bent: 'close' }, k: 'estates' },
      { say: 'Buy the brother a plough, and an ox for each of them.', then: 'He counts on his fingers what an ox would do in Lucania. He will tell them, he says, down there. He does tell them. It is put down to you as if you had been standing by the ropes', g: { money: -500, popularity: 5, clients: 4 }, k: 'ox' },
    ] }) },
  capitol: { ev: 'gr_again', at: 2, after: 4, image: '🌉', title: 'Somebody of Your Sort', beat: (s) => ({
    text: `She is waiting for you by the Aemilian Bridge, where you cross in the mornings. She has asked in the shops which one you are. Her boy went up to the Capitol to vote, she says, and he was a carpenter, and had his good tunic on; and they were put in the river afterwards, all of them, at night, and nobody was let have one back.\n\nShe has been asking ${eques(s) ? 'the gentlemen' : 'the senators'}. "It was all people of your sort up there," she says. "One of them will have seen him. He was tall." She holds her hand up in the air, to show you, and keeps it there.`,
    opts: [
      { say: 'Say that you were not there.', then: 'She looks at you as though you had told her that you had not been born. "Not there," she says. "Where were you, then?" It turns out, when you try, that there is no answer to this that can be said to her. She goes on to the next one', g: { dignitas: -2, stress: 8, bent: 'frank' }, k: 'not' },
      { say: 'Say that you saw him, and that it was quick.', then: '"Was it," she says. She lets the hand down. She wants to know who had been standing next to him, and you tell her that too. You find that you know quite a lot about it, by the end. Everybody would have done as much, you say to yourself, going home by the other bridge', g: { stress: 10, bent: 'kind' }, k: 'quick' },
      { say: 'Have the boatmen asked, down as far as Ostia, and pay them.', then: 'It takes two months, and it costs what a horse costs. They find a tall one. It may be anybody. She says that it is him before they have taken the cloth away. There is a stone now, with a plane and a rule on it, and your name is not on it anywhere, but it is known', g: { money: -400, popularity: 4, stress: 4, bent: 'kind' }, k: 'boats' },
    ] }) },
  laeca: { ev: 'cat_laeca', at: 1, after: 3, image: '🤫', title: 'The Street of the Scythe-Makers', ok: (s) => isFree(s, 'cicero'), beat: (s) => ({
    text: `"You dined with ${s.people[player(s).spouseId ?? '']?.alive ? 'your wife\'s people' : 'an aunt'}," says Cicero.` + '\n\nHe has caught you on the steps, and has sent his people on ahead. He is thinner than he was in the autumn, and he cannot stand still. "On the night after the Nones of November. In the street of the scythe-makers there was a dinner, too. I know everybody who was at it. I know what they ate." He looks at the end of your toga, as if he saw something there. "I had also a list of those who had been asked, and who would not come. It is a much shorter list. I kept waiting for one of them to call on me."\n\nHe was to have been killed in his own hall the next morning. Two men had offered.',
    opts: [
      { say: 'Tell him that you had been afraid of them.', then: 'It is the first time that you have seen him with nothing to say. "So was I," he says after a time. "I had a breastplate on. Did you see it? I let everybody see it. It did not fit." He takes your arm, down to the bottom of the steps. He never speaks of it again, and he does not ask you to dinner either', g: { dignitas: -3, stress: -4, bent: 'frank' }, k: 'afraid' },
      { say: 'Say that you had thought it was only talk.', then: '"Everybody thought so," says Cicero. "I have it from eleven people that they thought so. I shall put it into the speech." He does put it in. He does not say who; but he looks along your bench while he is saying it', g: { influence: -5, stress: 4 }, k: 'talk' },
      { say: 'Ask to see the list.', then: 'He laughs, quite against his will. "You would be good at this," he says. The list is a real one: he has it on him. He lets you see one line of it, with his thumb over the next. The next one, going by the length of it, is somebody that you know well', g: { influence: 4, stress: 5, bent: 'close' }, k: 'list' },
    ] }) },
  galba: { ev: 'fe_galba', at: 2, after: 4, image: '🏛', title: 'What Did He Say?', ok: (s) => !isFree(s, 'galba'), beat: () => ({
    text: 'A freedman has come to see you, by the name of Argius. He is an old man, and very clean. He was steward to Galba for thirty years; it was he who went out for him, on the second night, with a lantern and a sack, and put him in his own garden on the Aurelian Way.\n\n"I am told that you have a friend with a roof in the Via Lata," he says, "and that you go up there when there is something to be seen. One can see the pool of Curtius from the corner of it. I have been up." He has a tablet, and he has written in it already. He is collecting what his master had said at the last. He has it so far that he asked what he had done wrong; and that he asked for a few days to pay the soldiers; and that he held his neck out, and told them to strike, if it was for Rome. It depends on who hated him. "Nobody will say what they saw," says Argius. "They only say that they heard."',
    opts: [
      { say: 'Tell him that you had gone down from the roof by then.', then: 'He writes it down. "At which moment?" he asks. You tell him: when the litter tipped over. He writes that as well. "Then you are the last one who saw him alive, and will own to it," says Argius. He thanks you. It appears that this was what he had wanted', g: { dignitas: -2, stress: 6, bent: 'frank' }, k: 'down' },
      { say: 'Say that he told them to strike, if it was for Rome.', then: 'He looks at you over the tablet for some time. He had known the man for thirty years. "Yes," he says. "I think that we shall have that one." He draws a line through the other two, and he uses a rule for it', g: { stress: 3, dignitas: 2, bent: 'kind' }, k: 'strike' },
      { say: 'Say that you have never been on any roof.', then: '"Of course," says Argius. He puts the tablet away. At the door he turns round, and tells you that you can see it very well from there, all the same; and that the tiles are loose on the left', g: { stress: 6, bent: 'close' }, k: 'never' },
    ] }) },
  table: { ev: 'fe_table', at: 2, after: 9, image: '📜', title: 'One Line for the Year', beat: () => ({
    text: 'There is a clerk going round the better houses, with a boy to carry his ink. The new people have sent him. He is quite young, and has a cold. He is writing down, for each house, what the head of it had been doing in the past year: under Galba, and under Otho, and under Vitellius, and since. There is one line for each.\n\nHe reads you yours. "Nothing," he reads. "Nothing. At home, with accounts. Nothing." He dries his nose. "It is only that I have now got four hundred of these," he says, "and I have to say in the column at the end whether it was loyalty."',
    opts: [
      { say: 'Tell him to write that you had waited to see who would win.', then: 'He looks up. He has a way of holding the pen off the paper that must have cost him something to learn. "Nobody has said that," he says. He does write it. You hear later that it had been read out, at a table on the Palatine, and that an old man with a face like a farmer\'s had laughed until he had to be hit on the back', g: { influence: 5, dignitas: -3, bent: 'frank' }, k: 'waited' },
      { say: 'Tell him that it was loyalty.', then: '"To whom?" says the clerk. He is not being clever; there is a column for that as well. In the end you settle upon "the State". He says that it is the most usual one', g: { stress: 6, influence: -3 }, k: 'loyal' },
      { say: 'Ask what his cold would need, and who has the four hundred to read.', then: 'It would need honey, and a better cloak. It is he who has the four hundred to read. He leaves at noon with a jar under the cloak, and yours has been copied out again in a fairer hand, and there is an adjective in it', g: { money: -300, influence: 4, bent: 'close' }, k: 'cold' },
    ] }) },
  sulpicius: { ev: 'su_sulpicius', at: 2, after: 6, image: '⚔', title: 'The Man in the Best Bedroom', beat: () => ({
    text: 'You have had a military tribune in the best bedroom since the army came into the city. Everybody has one. Yours is a quiet man, who folds things. He was at Nola when the two officers came, with the news that the command had been voted away; and he stood and watched the men pick up stones.\n\nHe has asked you a question, over the fish, that he seems to have had by him for some days. "I have been wondering how it was done," he says. "I know who was for it, and I know the few who spoke. But there must have been thousands of people in this city who knew that it was wrong. What did you all do?"',
    opts: [
      { say: 'Say that you heard it from your doorkeeper.', then: 'He considers this. He is really trying to imagine it. "And we came with six legions," he says, "to a place where they had heard it from the doorkeeper." He helps you to some fish. On the day that he leaves he has folded the bed-clothes, and has given the doorkeeper a gold ring', g: { dignitas: -2, stress: 5, bent: 'frank' }, k: 'door' },
      { say: 'Ask him what he did, when they picked up the stones.', then: 'He puts down his bread. "I folded my cloak," he says. After that you get on rather well. He speaks of you to his general as a man with whom one can sit in a room', g: { influence: 6, stress: 3 }, k: 'stones' },
      { say: 'Tell him that there had been a crowd, and that one could not get near.', then: '"There is always a crowd," says the tribune. He asks for the salt. He mentions it nowhere, you believe; but a man who mentions nothing is not a comfort to have in the best bedroom', g: { stress: 7, bent: 'close' }, k: 'crowd' },
    ] }) },
  cheer: { ev: 'id_lupercalia', at: 1, after: 4, image: '👑', title: 'The Wrong Cheer', ok: (s) => isFree(s, 'antony'), beat: () => ({
    text: '"It was a question of when," says Faberius.\n\nHe was Caesar\'s secretary, and he is Antony\'s now, and he has more ink on him than any man of his age ought to have. You have come about something else. "I was to write it up, you see, for the calendar. So that I had to listen. There was the cheering when the diadem was held out, and that was not much; there were some people there who had been paid for it. And there was the cheering when he pushed it away." He looks for a sheet, and he finds it. He really has got it with him. "I had a boy at each corner. You were by the third column. I have you down as very loud."',
    opts: [
      { say: 'Say that you had been cheering Caesar\'s modesty.', then: '"Yes," he says, "they all were." He takes the sheet back. He tells you what it will cost, if it should be lost; you had not supposed that he would do it for love. You see the boy from the third corner sometimes, in the street, and he bows to you', g: { money: -1200, stress: 3, bent: 'close' }, k: 'modest' },
      { say: 'Say that you would do it again.', then: 'He writes nothing down. "He knew, you know," says Faberius. "He came in, and pulled the toga off his neck, and said that anybody might cut his throat who liked. It was the cheering." He puts the sheet in with the others. Your business, the thing that you had come about, is not done that year', g: { dignitas: 4, influence: -6, bent: 'frank' }, k: 'again' },
      { say: 'Ask who else there was by the third column.', then: 'He tells you, since you have asked nicely. There were two whom you would have expected, and one whom you had not. You dine with that one on the next day, and he finds you attentive', g: { influence: 5, stress: 5 }, k: 'who' },
    ] }) },
};
const keyOf = (s: GameState): string => s.sflags.ubiKey ?? '';
const fit = (s: GameState): boolean => { const x = SILENCES[keyOf(s)]; return !!x && inCity(s) && (x.ok?.(s) ?? true); };
for (const [k, x] of Object.entries(SILENCES)) {
  const o = EVENTS[x.ev]?.options[x.at], was = o?.effect, hint = o?.hint;
  if (o && was) {
    o.effect = (s, c) => { s.sflags.ubiKey = k; s.flags.ubiAt = absMonth(s) + x.after; return was(s, c); };
    if (hint) o.hint = (s, c) => hint(s, c).replace(/^No change/, 'No change today');
  }
  EVENTS[`ubi_${k}`] = told({ id: `ubi_${k}`, image: x.image, title: () => x.title, valid: (s) => keyOf(s) === k && fit(s) },
    { beat: x.beat, acts: 1, then: (s) => { delete s.sflags.ubiKey; delete s.flags.ubiAt; } });
}
/** Each month (turn.ts). No dice: if he is not to be found in a year, nobody asks him any more. */
export function ubiMonthly(s: GameState): void {
  if (!keyOf(s) || s.gameOver || s.flags.ubiAt === undefined) return;
  const late = absMonth(s) - s.flags.ubiAt;
  if (late > 12) { delete s.sflags.ubiKey; delete s.flags.ubiAt; return; }
  if (late < 0 || s.pending.length || !fit(s)) return;
  s.pending.push({ eventId: `ubi_${keyOf(s)}`, ctx: {} });
}
