// Marriage and politics (R711): he prosecutes, exiles, ruins or raises a man of his wife's house, of his mother's, or of the
// house his daughter married into, and she says so. What he answers is remembered: it shuts her salon, warns the accused, or
// comes back when the man has been condemned. A daughter kept her father's name and her loyalty to his house, and could be
// caught between the two: Octavia between Antony and her brother (Plutarch, Antony 35, 54), Julia between Pompey and Caesar.
// The people here and what they say are invented.
import type { Side } from './iraState';
import { EVENTS } from './events';
import { keepInMind, nameOf } from './intima';
import { told, type Beat, type Ctx } from './scenae';
import { addOpinion, addRelation, gentes, log, player, shortName } from './util';
import { clamp } from './rng';
import type { GameState, Person } from './types';

const W = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.pid)]; return p?.alive ? p : undefined; };
const HIM = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.him)]; return p?.alive ? p : undefined; };
const side = (c: Ctx): Side => String(c.side) as Side;
const houseOf = (s: GameState, h: Person): string => gentes(s.families[h.familyId]?.nomen ?? h.nomen);
const SHUT = 24;
/** She may keep it to herself. The better she thinks of him the likelier. */
const holdsTongue = (w: Person): number => clamp(0.4 + w.opinion / 200, 0.15, 0.85);

function sued(s: GameState, c: Ctx): Beat | undefined {
  const w = W(s, c), h = HIM(s, c);
  if (!w || !h || !s.player.trial) return undefined;
  const n = shortName(h), r = String(c.rel), me = side(c), G = houseOf(s, h);
  const text = me === 'wife'
    ? r === 'father' || r === 'brother'
      ? `The house is quite dark but for one lamp, and she is sitting beside it with her cloak on. She has been to her ${r}'s house and come back. "They had it from the clerk's boy," says ${nameOf(w)}. "I was there, eating a fig, and somebody came in and said, your husband."\n\nYou have laid a charge against ${n}. He is her ${r}. He taught her to swim. She does not shout. "I want to know which of us you were thinking of when you wrote it," she says, "because it was not me. Did it cross your mind at all? I should like you to tell me. I should really like to know."`
      : `"Is it true?" says ${nameOf(w)}. She has come straight in, with flour on her hands. She does not wait to be told. "It is true. Oh, you fool! ${n}! He came to our wedding. He gave us that ugly bowl." You have laid a charge against him, and he is a ${r} of hers, one of the ${G}.\n\n"I never liked him," she says. "Nobody likes him. That isn't it. There are thirty of them, and I shall be asked, by every one, at every door, what I knew. What did I know? I knew nothing! I have to hear it from the woman with the fish!"`
    : me === 'daughter'
      ? r === 'husband'
        ? `${nameOf(w)} has come on foot, through the streets, at night, with one slave. She is your daughter, and she is shaking. "He's my husband," she says. "Father. He's my husband!"\n\nYou have laid a charge against ${n}. It was in the lists this morning. "He read it out to me at breakfast," she says. "He read it quite calmly. Then he said, I suppose that you will want to go home. I didn't know which house he meant." She looks at you. She has your way of holding her chin. "Which did he mean?" she says.`
        : `Your daughter ${nameOf(w)} asks if she can speak to you, as if you were a magistrate. She sits down with her hands in her lap. It is about ${n}. He is her ${r}, and you have laid a charge against him.\n\n"I have to go back there tonight," she says. "I sit opposite them. They stopped talking when I came in. His mother passed me the bread, and she was so polite." She swallows. "I only want to know what I should say. If you tell me what to say, I'll say it. I just need to have something."`
      : `"I hear that you are taking ${n} to court," says your mother. She goes on shelling beans. "My ${r}." She was born one of the ${G}, and it is a thing that you had more or less forgotten. She had not.\n\n"I was given to your father when I was a girl," says ${nameOf(w)}, "so that there should be an end of that kind of thing between them and us. That is what I was for. It took all day, and I had a new dress." Another bean. "I should like to know if I may consider that it is over. I am rather old to go back."`;
  const p = holdsTongue(w), late = `${gentes(s.families[h.familyId]?.nomen ?? h.nomen)}`;
  return { text, opts: [
    { say: 'Tell her why, all of it, with the evidence on the table.', p, k: 'told',
      then: `She reads it. She reads one page twice. "I didn't know that he had done that," she says at last. She squares up the sheets and gives them back to you in order. She will not come to the court. But nobody from that house ever finds out from her what was on them`, g: { op: -3, stress: -3, said: `told her why you had to accuse ${n}` },
      bad: `She hears you out. She asks two or three questions, and they are good ones. In the morning ${n}'s advocate knows what your second witness is going to say, and who the third one is`, bg: { op: -8, stress: 4, said: `told her why you had to accuse ${n}` }, alsoBad: 'your case is weaker by 10' },
    { say: 'Promise her that he shall have time to get away.', k: 'mercy', also: 'if he is condemned, his house +15 for it',
      then: `"With his things?" she says. With his things. The law takes a man's name, and need not have his furniture as well. She thinks about it like somebody buying a mule. "And you'll say it to him yourself," she says, "not through a clerk." You say it to him yourself. He does not thank you`, g: { op: 2, dignitas: -1, said: `promised that ${n} should have time to get away` } },
    { say: 'Drop the charge.', k: 'dropped', also: `there is no trial; the ${late} +8`,
      then: me === 'daughter' ? 'You send to the praetor in the morning. He raises his eyebrows, and strikes it out. The whole Forum knows why by noon, and there is a joke about it. Your daughter has gone home. She left her cloak behind, and when you pick it up it is wet all down the front' : 'You send to the praetor in the morning. He raises his eyebrows, and strikes it out. The whole Forum knows why by noon, and there is a joke about it, with a distaff in it. She does not mention it. There is a dish at supper that you have not had since you were ill', g: { op: 14, dignitas: -5, influence: -2, said: `dropped the charge against ${n} because she asked it` } },
    { say: 'Say that the courts are no business of hers.', k: 'shut', also: me === 'wife' ? 'she receives nobody for you for two years' : undefined,
      then: me === 'wife' ? '"No," says your wife. "Quite right." The next time that the senators\' wives are due the chairs are not put out. She has a headache, she says. She has it for two years' : me === 'daughter' ? '"No, father," she says. She gets up, and puts the stool back where it had been, and she thanks you for your time' : '"I dare say," says your mother. She finishes the beans. She goes to dine with her own people on the day of the hearing, in the good earrings, and has herself carried there by way of the Forum', g: { op: -15, dignitas: 1, said: `told her that the charge against ${n} was no business of hers` } },
  ] };
}
EVENTS.ira_accuses = told({ id: 'ira_accuses', image: '🕯', title: (_s, c) => (side(c) === 'wife' ? 'One of Hers' : side(c) === 'daughter' ? 'She Sits Opposite Them' : 'What She Was For'), valid: (s, c) => !!W(s, c) && !!HIM(s, c) && s.player.trial?.defendantId === String(c.him) }, {
  beat: sued, who: W, most: 4, acts: 1,
  then: (s, c, _i, x, out, ok) => {
    const h = HIM(s, c)!, w = W(s, c)!;
    s.sflags.iraSaid = `${h.id}|${x.k}${ok ? '' : '_bad'}`;
    if (x.k === 'told' && !ok && s.player.trial) { s.player.trial.strength = Math.max(5, s.player.trial.strength - 10); return `${out} Your case is weaker by 10.`; }
    if (x.k === 'dropped') { s.player.trial = undefined; addRelation(s, h.familyId, 8); addOpinion(h, 10, 'You dropped the charge against him'); log(s, `You let the charge against ${shortName(h)} drop. ${nameOf(w)} had asked it of you.`, 'family'); return `${out} There is no trial (his house +8).`; }
    if (x.k === 'shut' && side(c) === 'wife') { s.flags.iraSalon = s.stats.monthsPlayed + SHUT; s.sflags.iraWife = w.id; }
  },
});

/** The man is gone, or has lost everything, and it was his doing. */
function after(s: GameState, c: Ctx): Beat | undefined {
  const w = W(s, c), h = HIM(s, c);
  if (!w || !h) return undefined;
  const n = shortName(h), k = String(c.k ?? ''), ruined = c.deed === 'ruined', me = side(c), N = nameOf(w), r = String(c.rel ?? 'kinsman');
  const first = ruined
    ? `They sold ${n}'s things in the street this morning. You called in what he owed, and he had not got it. He is ${me === 'wife' ? 'her' : me === 'mother' ? 'your mother\'s' : 'your daughter\'s'} ${r}. ${N} was there. She bought a lamp. It is a plain lamp, and she paid too much for it, and she has put it in the middle of your table.`
    : `${n} went down the road to Ostia, before it was light. You had him condemned, and he is ${me === 'wife' ? 'her' : me === 'mother' ? 'your mother\'s' : 'your daughter\'s'} ${r}. ${N} went down to see him go. She was the only one who did. She has walked back, and her shoes are white with dust, and she has sat down without taking them off.`;
  const then = k === 'mercy' ? `"He had his books with him," she says. "And his cook. You kept your word." She rubs one foot with the other. "He asked me to tell you that he had noticed."`
    : k === 'told' ? '"I know what he did," she says. "You showed me. I kept thinking of it, so as not to cry, and it was not much use."'
    : k === 'told_bad' ? '"I told him what you had," she says. "You may as well know it. I told him about your witnesses, and it did no good. I would do it again."'
    : k === 'shut' ? '"It was no business of mine," she says. "I only thought that somebody ought to carry the bag."'
    : '"You might have told me," she says. "That it was going to be you."';
  return { text: `${first}\n\n${then}`, opts: [
    { say: ruined ? 'Pay for the lamp, and for the rest of what was sold.' : 'Send money after him.', k: 'money', also: 'his house +12',
      then: 'You do it through a banker, with no name on it. She finds out. She looks over the figures, and does not say a word, and she puts her hand for a moment flat on the top of your head, as one does with a child or a dog', g: { op: 12, money: -2000, said: `sent help to ${n} when it was all over` } },
    { say: 'Go with her to his people, and stand there.', p: clamp(0.3 + (s.families[h.familyId]?.relation ?? 0) / 200 + (k === 'mercy' ? 0.25 : 0), 0.1, 0.75), k: 'went', also: 'his house +15',
      then: 'They let you stand in the hall for as long as it takes to boil an egg. Then an old woman comes out, and looks at you, and says to somebody behind her that he had better have a chair. It is a hard chair. You sit on it. Nobody says anything about forgiving', g: { op: 14, stress: 3, said: `stood in the hall of ${n}'s people beside her` },
      bad: 'The door is opened by the breadth of a hand. "You may come in," says the porter to her. He does not say it to you. She looks at the door, and at you, and she goes in. You wait in the street, where everybody can see who it is', bg: { op: 8, dignitas: -3, stress: 6, said: `came with her to ${n}'s people, and waited in the street` } },
    { say: 'Say that he had earned it.', k: 'earned', then: ruined ? '"I expect so," she says. She lights the lamp. It is lit every evening after that, and stands where you have to look round it to see her' : '"I expect so," she says. She takes off the shoes at last, one and then the other. She does not have them cleaned. They stand inside the door for a month, side by side, with the dust on them', g: { op: -9, dignitas: 2, said: `said that ${n} had earned it` } },
  ] };
}
EVENTS.ira_after = told({ id: 'ira_after', image: '🛤', title: (_s, c) => (c.deed === 'ruined' ? 'A Lamp from the Sale' : 'The Road to Ostia'), valid: (s, c) => !!W(s, c) && !!HIM(s, c) }, {
  beat: after, who: W, acts: 1,
  then: (s, c, _i, x, out, ok) => {
    const h = HIM(s, c)!, d = x.k === 'money' ? 12 : x.k === 'went' && ok ? 15 : 0;
    if (d) { addRelation(s, h.familyId, d); return `${out} His house +${d}.`; }
  },
});

/** He has lent to one of hers, saved him, or spoken for him. */
function raised(s: GameState, c: Ctx): Beat | undefined {
  const w = W(s, c), h = HIM(s, c);
  if (!w || !h) return undefined;
  const n = shortName(h), N = nameOf(w), G = houseOf(s, h), who = side(c) === 'wife' ? 'your wife' : side(c) === 'mother' ? 'your mother' : 'your daughter';
  return { text: `${N} is humming. She has been humming since this morning, and it is not like her. There is a goose for supper, and it is nobody's birthday.\n\n"I had ${n} here," says ${who} at last. "He is my ${String(c.rel)}. Did you know that he cries? He sat there and cried into my good napkin. He told me what you had done for him. He seemed to think that I had asked you to!" She cuts the goose, very fast. "I said that you had never mentioned it. I said that you were like that. Are you like that?"`, opts: [
    { say: 'Say that you did it for her.', k: 'her', then: 'She stops cutting. "Well," she says. Then she tells it to her sisters, and her sisters tell everybody. You get a name for being soft, among the women of eleven houses, and there are worse names', g: { op: 12, popularity: 1, said: `said that you had helped ${n} for her sake` } },
    { say: 'Say that he was worth it.', k: 'worth', also: `the ${G} +8`, then: '"Is he?" she says. She had never thought so. She writes to him that you said it. He carries the letter about with him in a fold of his toga, and shows it to people whom he hardly knows', g: { op: 4, said: `said that ${n} was worth helping` } },
    { say: `Ask her what the ${G} would do for you in return.`, k: 'price', then: 'She puts down the knife. "I see," she says. But she knows it all, and she tells you: which of them has votes, and which of them only says so, and what it is that the old one wants. She is quite as good at it as you are. She does not hum any more', g: { op: -4, influence: 7, said: `asked what her family would pay you for helping ${n}` } },
  ] };
}
EVENTS.ira_raised = told({ id: 'ira_raised', image: '🍲', title: () => 'A Goose for Supper', valid: (s, c) => !!W(s, c) && !!HIM(s, c) }, {
  beat: raised, who: W, acts: 1,
  then: (s, c, _i, x, out) => { if (x.k === 'worth') { const h = HIM(s, c)!; addRelation(s, h.familyId, 8); addOpinion(h, 6, 'You spoke well of him to her'); return `${out} His house +8.`; } },
});

/** What is still to be said about it, in its month (turn.ts): it takes the place of the chance scene. */
export function iraScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const [sd, pid, him, deed, at, rel] = (s.sflags.iraAfter ?? '').split('|');
  if (!sd || s.stats.monthsPlayed < Number(at)) return undefined;
  if (!s.player.inRome || player(s).exiled || !s.people[pid]?.alive || !s.people[him]?.alive) { if (s.stats.monthsPlayed > Number(at) + 12) delete s.sflags.iraAfter; return undefined; }
  delete s.sflags.iraAfter;
  const [who, k] = (s.sflags.iraSaid ?? '').split('|');
  if (k === 'mercy' && who === him) { const h = s.people[him]; addRelation(s, h.familyId, 15); log(s, `${shortName(h)} was given time to pack, as you had promised at home. The ${houseOf(s, h)} have taken note of it (+15).`, 'family'); }
  const w = s.people[pid];
  keepInMind(s, w, deed === 'ruined' ? `ruined ${shortName(s.people[him])}` : `had ${shortName(s.people[him])} condemned`, -6);
  return { eventId: 'ira_after', ctx: { side: sd, pid, him, deed, k: who === him ? k ?? '' : '', rel: rel || 'kinsman' } };
}
