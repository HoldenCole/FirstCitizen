// A married daughter (review, change 4): the letters that get shorter, the box she comes home with, and what she makes of
// the house you sent her back to, or did not. A father could still fetch a married daughter home in this age; it was
// thought better of him if he asked her first.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { ARC_DEFS, chose, finish, needs, onward, scenes, whose } from './sui';
import { addRelation, age, player, shortName, WED_AGE } from './util';
import { childrenNow, keepInMind, nameOf, wifeNow } from './intima';
import * as fx from './effects';

const K = 'filia';
const D = (s: GameState): Person | undefined => whose(s, K);
const she = (s: GameState): string => { const p = D(s); return p ? nameOf(p) : 'your daughter'; };
const man = (s: GameState): Person | undefined => { const id = D(s)?.spouseId; const h = id ? s.people[id] : undefined; return h?.alive ? h : undefined; };
const husband = (s: GameState): string => { const h = man(s); return h ? shortName(h) : 'her husband'; };
const mind = (s: GameState, text: string, v: number): string => { const p = D(s); if (!p) return ''; keepInMind(s, p, text, v); return `her opinion ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
const his = (s: GameState, v: number): string => { const h = man(s); if (!h || h.familyId === s.playerFamilyId) return ''; addRelation(s, h.familyId, v); return `his house ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };

/** The marriage is over: she lives under your roof again, and what is said of it is said of both houses. */
function bringHome(s: GameState): void {
  const p = D(s), h = man(s);
  if (!p) return;
  if (h) h.spouseId = undefined;
  p.spouseId = undefined;
  if (p.familyId !== s.playerFamilyId) { p.familyId = s.playerFamilyId; s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1; }
}
const lost = (s: GameState) => chose(s, K, 'home');

ARC_DEFS.push({
  key: K, place: 'rome',
  start: (s) => { const p = childrenNow(s).find((x) => { const h = x.spouseId ? s.people[x.spouseId] : undefined; return x.gender === 'f' && age(s, x) >= WED_AGE && age(s, x) <= 38 && !!h?.alive && !h.exiled && h.id !== s.princepsId; }); return p ? { w: p.id, ev: 'filia_letters' } : undefined; },
  holds: (s, a) => { const p = s.people[a.w], h = p?.spouseId ? s.people[p.spouseId] : undefined; return !!p?.alive && !p.exiled && player(s).childrenIds.includes(p.id) && (a.did.includes('home') || (!!h?.alive && !h.exiled) || a.st === 'filia_bundle'); },
});

Object.assign(EVENTS, scenes(K, {
  filia_letters: {
    image: '✉', title: () => 'The Letters From Her House',
    text: (s) => `When she was first married, ${she(s)} wrote to you every nine days, and crossed the lines to save the sheet, and you learned a good deal about the price of eels. Then it was once a month. Today's says: "All are well here. The weather has been fine. ${husband(s)} sends his respects." It is in her hand. It might be from a tenant.\n\nAt the bottom, where the sheet has been folded over, she has written very small: "He has sent my Phyllis away. Could you speak to him? Do not say that I asked." Phyllis went with her from your house. She has done her hair since she was six.`,
    options: [
      { label: 'Go and see him, and speak to him about it.', hint: () => 'Her opinion +8; his house −6; he will know who asked', effect: (s) => { onward(s, K, 'spoke', 'filia_box', 14); return fx.join('He gives you good wine. "Did she ask you to come?" he says, and you say that she did not, too fast. Phyllis is back within the week. Nobody else is', mind(s, 'went to speak to her husband', 8), his(s, -6)); } },
      { label: 'Buy Phyllis from him, and send her back to your daughter as a present.', ...needs(600), hint: () => '−600 denarii; her opinion +5; nobody has to have asked for anything', effect: (s) => { onward(s, K, 'phyllis', 'filia_box', 14); return fx.join('He can hardly refuse a present. He thanks you for it in four lines, and you see where your daughter has learned to write that way', fx.money(s, -600), mind(s, 'bought Phyllis back for her', 5)); } },
      { label: 'Answer that every marriage has a first few years.', hint: () => 'Costs nothing; her opinion −8; she will not write small at the bottom again', effect: (s) => { onward(s, K, 'waited', 'filia_box', 14); return fx.join('She answers by return. All are well there. The weather has been fine', mind(s, 'told her that every marriage has a first few years', -8)); } },
    ],
  },
  filia_box: {
    image: '📦', title: () => 'One Box',
    text: (s) => `It is after dark when the porter comes to say that there is a lady in the street. It is ${she(s)}, with one box, and she has carried it herself. She sits down on it in your hall and does not take off her cloak.\n\nHe has not raised a hand to her. She wants you to know that he has not raised a hand. He has not raised his eyes either, since the autumn. He dines at one end and she at the other, and he tells the steward what to tell her. "Yesterday I dropped a dish," says ${she(s)}, "on purpose, so that he would have to say something. He got up and went to bed." ${chose(s, K, 'waited') ? 'She does not mention your letter. She has it in the box.' : ''}\n\nThere is a lantern at the end of the street. His man has come to fetch her.`,
    options: [
      { label: 'Tell his man that she is in her father\'s house, and shut the door.', hint: () => 'Her opinion +15; his house −15', effect: (s) => { onward(s, K, 'in', 'filia_answer', 7); return fx.join('She sleeps until the fourth hour of the next day. In the box there are two dresses, the letters that you wrote to her, and a dish with a piece out of it', mind(s, 'took her in at night, and shut the door', 15), his(s, -15)); } },
      { label: 'Walk back with her, and dine with the two of them.', hint: () => 'Stress +3; 50% he talks (her opinion +10); otherwise he talks only to you (her opinion −4)', effect: (s) => { const ok = fx.roll(s, 0.5); onward(s, K, ok ? 'mended' : 'silence', 'filia_visit', 16); return fx.join(ok ? 'It is a dreadful dinner. Over the nuts you say to him that she drops things, and he says that he had noticed, and she laughs, and then he does. It is not much to build a house on. People have done it with less' : 'He is charming. He asks you about the law on boundaries. She looks at her plate, and then she looks at you, and you see what she wanted you to see', mind(s, 'walked back with her and sat between them', ok ? 10 : -4), fx.stress(s, 3)); } },
      { label: 'Send her back with his man tonight, before the street is awake.', hint: () => 'Her opinion −20; his house +6; dignitas +1', effect: (s) => { onward(s, K, 'sentback', 'filia_visit', 16); return fx.join('"Yes," she says, "I see," and does up the clasp of the cloak, which she had not undone. The man carries the box', mind(s, 'sent her back in the night with her box', -20), his(s, 6), fx.dignitas(s, 1)); } },
    ],
  },
  filia_answer: {
    image: '✉', title: () => 'He Has Written',
    text: (s) => `She has been in your house for half a year. She has put your library in order, and quarrelled with the cook, and there is a dish with a piece out of it on the shelf over her bed. Now ${husband(s)} has written. It is a long letter, for him. He would like his wife to come back. He does not say that he was wrong. He says that the house is very quiet.\n\nIt is addressed to you. ${wifeNow(s) ? `${nameOf(wifeNow(s)!)} says that you must do what is best for the girl. ` : ''}Your lawyer says that you may do as you please.`,
    options: [
      { label: 'Give the letter to her. It should have been addressed to her.', hint: () => 'Her opinion +12; she will settle it, and you will live with what she settles', effect: (s) => {
        const p = D(s)!, back = p.opinion < 60 && (p.traits.includes('content') || p.traits.includes('calm') || p.traits.includes('generous') || p.id.charCodeAt(p.id.length - 1) % 2 === 0);
        onward(s, K, back ? 'wentback' : 'home', 'filia_bundle', 30);
        const r = mind(s, 'put the letter into her own hand', 12);
        if (back) return fx.join('She reads it in the garden, three times over, and then she asks for the box. "It is very quiet," she says. "I know what he means. I shall take the dish"', r, his(s, 8));
        bringHome(s);
        return fx.join('She reads it once. "He has spelled my name wrong," she says, and she answers it herself, and is not asked to dinner that winter, and does not mind it. The marriage is over, and she is yours to feed', r);
      } },
      { label: 'Keep her, and send for the dowry.', hint: () => '+1,500 denarii; his house −15; her opinion −4: she would like to have been told', effect: (s) => { const out = fx.join('It is done in a week, by men with seals. She hears of it from the cook', mind(s, 'ended her marriage without asking her', -4), his(s, -15), fx.money(s, 1500)); onward(s, K, 'home', 'filia_bundle', 30); bringHome(s); return out; } },
      { label: 'Send her back, now that he has asked.', hint: () => 'His house +12; her opinion −12', effect: (s) => { onward(s, K, 'returned', 'filia_bundle', 30); return fx.join('She takes the dish. She leaves the letters', mind(s, 'sent her back when he asked for her', -12), his(s, 12)); } },
    ],
  },
  filia_visit: {
    image: '🚪', title: () => 'She Does Not Write Any More',
    text: (s) => `There has been no letter from ${she(s)} since the spring. You hear about her from other people. You hear that ${husband(s)}'s house is very well run now. You hear that it was she who sold the mill, and got more than it was worth, and that when she comes into a room the steward stands up straight. A man at the baths tells you that your daughter is a remarkable woman, and that he would not care to owe her money.\n\n${chose(s, K, 'mended') ? 'You are glad. You notice that you are glad about somebody whom you do not know very well.' : 'Nobody tells you that she is unhappy. They say it in the way that people say it of a town that has surrendered.'}`,
    options: [
      { label: 'Go and see her, without being asked, and take nothing.', hint: () => 'Her opinion +12; stress −2', effect: (s) => { onward(s, K, 'visited', 'filia_bundle', 28); return fx.join('She keeps you waiting in the hall. You find that you have sat down on a box. When she sees you there she stops, and then she comes and sits down on the other end of it', mind(s, 'came to her house without being asked', 12), fx.stress(s, -2)); } },
      { label: 'Write to her, and ask what she got for the mill.', hint: () => 'Her opinion +6', effect: (s) => { onward(s, K, 'mill', 'filia_bundle', 28); return fx.join('She answers with the figure. Below it, where the sheet folds, it says, very small: "It is worth half. Do not tell him"', mind(s, 'wrote to ask her about the mill', 6)); } },
      { label: 'Leave it. She knows where you live.', hint: () => 'Her opinion −6; stress +1', effect: (s) => { onward(s, K, 'left', 'filia_bundle', 28); return fx.join('She does know. She sat in the hall of it', mind(s, 'heard about her only from other people', -6), fx.stress(s, 1)); } },
    ],
  },
  filia_bundle: {
    image: '📜', title: () => 'All Your Letters',
    text: (s) => `${lost(s) ? `${she(s)} has turned out the room that was hers as a girl, and is hers again.` : `${she(s)} has come to see you, by herself, in the middle of the day.`} She has a bundle with her, tied with a green ribbon, and she puts it in your lap. It is every letter that you have written to her since she was married. There are fourteen.\n\n"I wanted you to see how short they are," she says.\n\nYou read one. It says that all are well here, and that the weather has been fine.${chose(s, K, 'waited') ? ' You read another. It says that every marriage has a first few years. That one has been folded and unfolded so often that it has come apart in four.' : ''}`,
    options: [
      { label: 'Read them aloud, all fourteen, and say after each what you had meant.', hint: () => 'Her opinion +14; stress +2', effect: (s) => { finish(s, K, 'read'); return fx.join('It takes much longer than the letters did. At the seventh she says that you are making it up, and you say that you are not. At the ninth she puts her head on your shoulder, as if she were tired', mind(s, 'read her your own letters, and said what you had meant', 14), fx.stress(s, 2)); } },
      { label: 'Ask for a sheet, and begin the twelfth.', hint: () => 'Her opinion +9; stress −3', effect: (s) => { finish(s, K, 'twelfth'); return fx.join('She reads it over your arm. "Cross the lines," she says. "You will get more in"', mind(s, 'wrote her a long letter while she waited', 9), fx.stress(s, -3)); } },
      { label: 'Say that you are a busy man, and always were.', hint: () => 'Her opinion −8; stress −1', effect: (s) => { finish(s, K, 'busy'); return fx.join('"Yes," she says, and ties the ribbon again. She takes them with her. You had thought that she would leave them', mind(s, 'said that you had always been busy', -8), fx.stress(s, -1)); } },
    ],
  },
}));
