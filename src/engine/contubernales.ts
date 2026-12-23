// The men of your tent (review, changes 4 and 5): what one of them is saving for, the silver that he hid, the wound; and
// then the years after. The three men of the levy stay with you when you change your legion (season.ts offer_follow), and
// those who are alive at the discharge are kept by name, with the years you did together (soldierState.ts keepMates).
// They come to your door, they write, they tell the story wrong, and one of them outlives the others.
//
// The deaths of tentmates in camp and in battle are contubernium.ts's: a man of this thread who dies there ends it.
import type { GameState, Mate } from './types';
import { EVENTS } from './events';
import { ARC_DEFS, arcOf, chose, finish, needs, onward, scenes } from './sui';
import { comradeMid, keepMates, makeComrade, nickOf } from './soldierState';
import { inWords } from './house';
import { clamp } from './rng';
import { age, player, yearLabel, yearsBetween } from './util';
import { PROVINCES } from '../data/world';
import * as fx from './effects';
import { waits } from './primordiaState';

const T = 'tent', R = 'mates';
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const where = (p: string): string => PROVINCES[p]?.name ?? 'the provinces';

// ——— in camp ———
const mate = (s: GameState): string => nickOf(arcOf(s, T)?.w ?? 'the Mule');
const Mate = (s: GameState): string => cap(mate(s));
const other = (s: GameState): string => nickOf(s.player.soldier?.comrades.find((x) => x !== arcOf(s, T)?.w) ?? 'Old Shield');
const bond = (s: GameState, v: number): string => { const sol = s.player.soldier; if (!sol) return ''; sol.bond = clamp(sol.bond + v, 0, 100); return `bond ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
const regard = (s: GameState, v: number): string => { const sol = s.player.soldier; if (!sol) return ''; sol.regard = clamp(sol.regard + v, 0, 100); return `officers' regard ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
/** He goes home before you, alive: a recruit has his blanket, and his name is kept. */
function part(s: GameState): void {
  const sol = s.player.soldier, n = arcOf(s, T)?.w;
  if (!sol || !n || !sol.comrades.includes(n)) return;
  keepMates(s, n);
  sol.comrades.splice(sol.comrades.indexOf(n), 1);
  sol.comrades.push(makeComrade(s));
}

ARC_DEFS.push({
  key: T, place: 'camp',
  start: (s) => { const sol = s.player.soldier; return sol && (sol.comrades?.length ?? 0) > 1 && sol.bond >= 15 && !waits(s, 'mule') ? { w: sol.comrades[1], ev: 'tent_saving' } : undefined; },
  // once he has gone home there is still a letter to come (tentLives.ts)
  holds: (s, a) => !!s.player.soldier && (a.did.length > 2 && a.did[2] !== 'mended' ? !!s.player.mates?.some((m) => m.n === a.w && !m.gone) : !!s.player.soldier.comrades?.includes(a.w)),
});

Object.assign(EVENTS, scenes(T, {
  tent_saving: {
    image: '🔥', title: (s) => `What ${Mate(s)} Is Saving For`,
    text: (s) => `Second watch, you and ${mate(s)} on the same stretch of rampart, and nothing out there but a dog. He has been sewing something into his belt since the summer. The whole tent knows that it is money, and nobody has said so.\n\n"A cookshop," he says, when you have both given up on the dog. "Two benches and a counter with holes in it for the pots. Chickpeas. My mother did a thing with chickpeas. A cat. I have it down to the cat." He has sixty-one denarii. He thinks that it wants three hundred. He tells you the thing about the chickpeas, which takes until the third watch, and you have never been so hungry in your life.`,
    options: [
      { label: 'Put in twenty of your own, and tell him that you want the end of the bench.', ...needs(20), hint: () => '−20 denarii; bond +6; you will be his partner, for whatever that is worth', effect: (s) => { onward(s, T, 'partner', 'tent_silver', 8); return fx.join('He takes the coins, and undoes four stitches, and does them up again. "By the wall," he says. "You can lean."', fx.money(s, -20), bond(s, 6)); } },
      { label: 'Tell him that they give a man land, and not a shop, and that he had better learn to plough.', hint: () => 'Bond +1; it is true, and he knows it', effect: (s) => { onward(s, T, 'plough', 'tent_silver', 8); return fx.join('"I know what they give you," he says. The dog comes back, and you both watch it', bond(s, 1)); } },
      { label: 'Tell the tent about the cat.', hint: () => 'Stress −4; bond −4; it will be the joke of the winter', effect: (s) => { onward(s, T, 'joke', 'tent_silver', 8); return fx.join('They miaow at him until the spring. He laughs as well. He does not tell you anything else on the rampart', fx.stress(s, -4), bond(s, -4)); } },
    ],
  },
  tent_silver: {
    image: '🥈', title: () => 'Something Under the Floor',
    text: (s) => `There was a baggage train, and it was counted, as the rule is, by the quaestor's men, to be sold for the good of all. It was one cup short. For four days the centurion has been asking whether anybody has seen a silver cup.\n\nYou have. You turned over in the night, and ${mate(s)} was lying on his face with his arm down a hole where the tent peg goes. ${cap(other(s))} has seen it as well, and has said to him, in front of the others, that some people are saving faster than they used to. Nobody has laughed. If it comes out, he will be flogged, and the tent will be on barley until the summer.`,
    options: [
      { label: 'Go with him in the dark, and drop it where the mules drink.', hint: () => '80% it is found in the morning and nobody asks (bond +6); otherwise you are both seen (officers\' regard −12, stress +4)', effect: (s) => { onward(s, T, 'mules', 'tent_wound', 10); const ok = fx.roll(s, 0.8); return ok ? fx.join('It is found at first light by the honestest man in the legion. He is given an extra day\'s wine for it, and you and he and the cup drink none of it', bond(s, 6)) : fx.join('You say that you were watering the mules. It is the fourth watch, and there are two of you, and you have a cup', regard(s, -12), fx.stress(s, 4)); } },
      { label: 'Say nothing, and take the third part of it.', hint: () => '+60 denarii; bond +2; 25% it is found on him, and he says that you knew (officers\' regard −15, −60 denarii)', effect: (s) => { onward(s, T, 'share', 'tent_wound', 10); const caught = fx.roll(s, 0.25); return caught ? fx.join('They find it. He gets thirty strokes. He says your name at the eleventh, and is sorry for it before the twelfth', regard(s, -15), bond(s, -6)) : fx.join('A pedlar gives you a hundred and eighty for it, and asks nothing, in a voice that lets you know what he is not asking', fx.money(s, 60), bond(s, 2)); } },
      { label: 'Go to the centurion.', hint: () => 'Officers\' regard +12; bond −20; he will be flogged for it, and he will know who it was', effect: (s) => { onward(s, T, 'told', 'tent_wound', 10); return fx.join('It is thirty strokes, and it is done in front of the century, and you are in the front rank of it. He looks at you once. That night nobody has moved your blanket. They have moved theirs', regard(s, 12), bond(s, -20)); } },
    ],
  },
  tent_wound: {
    image: '🩸', title: (s) => `${Mate(s)} Is Hit`,
    text: (s) => `It was not even a battle. It was a wall with four boys behind it, and one of them had a sling, and ${mate(s)} has a knee that bends the wrong way. The surgeon says that he will keep the leg. He says it in the tone in which one says that a man will keep his hair.\n\nThe legion marches in the morning. They will leave him here in the hospital shed, with the fevers. "Go on," he says. "I have my belt." ${chose(s, T, 'told') ? 'He does not look at you when he says it. He has not looked at you since the thirty strokes.' : chose(s, T, 'joke') ? 'From the back of the tent somebody miaows, very gently, and he puts his arm across his eyes.' : 'He has it under his head.'}`,
    options: [
      { label: 'Hire a mule for him, and carry his kit on top of your own.', ...needs(30), hint: () => '−30 denarii, stress +3, health −3; bond +8; 60% the knee mends and he stays with you, otherwise he is sent home with a stick', effect: (s) => { const ok = fx.roll(s, 0.6); const n = mate(s); const out = [fx.money(s, -30), fx.stress(s, 3), fx.health(s, -3), bond(s, 8)]; if (!ok) part(s); onward(s, T, ok ? 'mended' : 'carried', 'contubernalis', 7); return fx.join(ok ? `A hundred and thirty miles. He tells you about the chickpeas at every one of them. By the winter ${n} can stand a watch, and predicts the rain` : `A hundred and thirty miles. At the end of it the surgeon looks at the knee, and writes something, and ${n} is a civilian. He gives you his spoon. "So that you will know what it is for," he says`, ...out); } },
      { label: 'Leave him what you have on you, and march.', ...needs(30), hint: () => '−30 denarii; bond +1; he will be sent home, and a recruit will have his blanket', effect: (s) => { const n = mate(s); part(s); onward(s, T, 'leftmoney', 'contubernalis', 7); return fx.join(`You look back at the bend. ${cap(n)} has had himself propped up in the door of the shed, and is counting it`, fx.money(s, -30), bond(s, 1)); } },
      { label: 'March. The legion does not wait for a knee.', hint: () => 'Officers\' regard +3; bond −8; he will be sent home, if the fevers let him', effect: (s) => { part(s); onward(s, T, 'leftbehind', 'contubernalis', 7); return fx.join('Nobody says anything about it for six miles. Then somebody asks who has the pot, and it was he who had the pot', regard(s, 3), bond(s, -8)); } },
    ],
  },
}));

// ——— and afterwards ———
const mates = (s: GameState): Mate[] => (s.player.mates ?? []).filter((m) => !m.gone);
/** The man of this thread, and the one who writes. */
const him = (s: GameState): Mate => mates(s).find((m) => m.n === arcOf(s, R)?.w) ?? { n: 'Marcus Vibius, called the Mule', prov: 'italia', from: s.year - 6, to: s.year, camps: 1 };
const second = (s: GameState): Mate | undefined => mates(s).find((m) => m.n !== arcOf(s, R)?.w);
const H = (s: GameState): string => cap(nickOf(him(s).n));
const h = (s: GameState): string => nickOf(him(s).n);
const spell = (m: Mate): string => { const y = Math.max(1, yearsBetween(m.from, m.to)); return `${inWords(y)} year${y === 1 ? '' : 's'} in the same tent${m.prov === 'italia' ? '' : `, the last of them in ${where(m.prov)}`}`; };
const same = (s: GameState): boolean => arcOf(s, T)?.w === arcOf(s, R)?.w;
/** He was the man with the belt, and this is what you did. */
const was = (s: GameState, ...what: string[]): boolean => same(s) && chose(s, T, ...what);
const SHOP = 300;

ARC_DEFS.push({
  key: R, place: 'rome',
  start: (s) => {
    const list = mates(s), t = arcOf(s, T)?.w;
    const m = list.find((x) => x.n === t) ?? list[0];
    return m && s.year > m.to && age(s, player(s)) < 62 ? { w: m.n, ev: 'mates_door' } : undefined;
  },
  holds: (s, a) => mates(s).some((m) => m.n === a.w),
});

Object.assign(EVENTS, scenes(R, {
  mates_door: {
    image: '🚪', title: (s) => `${H(s)}, at Your Door`,
    text: (s) => `The man at your door has his cap in his hand, and he is looking at the house and not at you. Then he turns round. It is ${comradeMid(him(s).n)}${him(s).n.includes(', called ') ? '' : ','} and you did ${spell(him(s))}, and for a moment neither of you can think of a thing to say, because neither of you has ever seen the other one clean.\n\n${was(s, 'told') ? '"I was not going to come," he says. "Then I thought, who else is there that I could tell?" He does not say what you both know. He stands so that his back is to the wall.' : was(s, 'leftbehind') ? 'He walks with a stick. "The fevers let me go," he says, quite pleasantly. "I thought that you would like to know."' : was(s, 'carried', 'leftmoney') ? 'He walks with a stick, and knocks on your doorpost with it, to show you what sort of a stick it is.' : 'He is thinner, and he has your spoon. You had wondered where it was.'}\n\n${same(s) ? 'He has found the place for the cookshop. It has the two benches. He is' : 'He has found a cookshop to let, two streets from here, and it is what he used to talk about when he could not sleep. He is'} a hundred and fifty short of the ${SHOP}.`,
    options: [
      { label: 'Give him the money, and go and look at the benches.', ...needs(150), hint: () => '−150 denarii; popularity +2, stress −4', effect: (s) => { onward(s, R, 'shop', next(s), 20); return fx.join(was(s, 'partner') ? '"That makes a hundred and seventy," he says, "with the twenty. You are more than half of it." He shows you the end of the bench, by the wall, and you lean' : 'It is a very small shop. He stands behind the counter, and then he comes round and stands in front of it, and then he goes behind it again', fx.money(s, -150), fx.popularity(s, 2), fx.stress(s, -4)); } },
      { label: 'Give him a place about your own door instead.', hint: () => 'Clients +1; stress −1; he will have bread, and no shop', effect: (s) => { onward(s, R, 'client', next(s), 20); return fx.join('He is the best doorkeeper on the street. He lets nobody in whom he does not like, and he likes nobody who comes before it is light', fx.clients(s, 1), fx.stress(s, -1)); } },
      { label: 'Give him a good dinner, and tell him that times are hard.', ...needs(10), hint: () => '−10 denarii; stress +3; he will not ask you twice', effect: (s) => { onward(s, R, 'dinner', next(s), 20); return fx.join('He eats it as you both used to eat, with one arm round the plate. At the door he says that he is glad to have seen you', fx.money(s, -10), fx.stress(s, 3)); } },
    ],
  },
  mates_letter: {
    image: '✉', title: () => 'A Letter in a Hired Hand',
    text: (s) => { const m = second(s); const n = m ? nickOf(m.n) : 'Old Shield'; return `A letter has come from ${m ? comradeMid(m.n) : 'a man of your old tent'}${m?.n.includes(', called ') ? '' : ','} who had the blanket by the door. He has had it written for him at the market, and one can tell where he stopped and the scribe went on. "I am well and hope that you are well. I have the land that they gave. It is stones. I have nine olives, and one is dead."\n\nThen it is about a neighbour, who is a councillor, and who has moved the boundary stone, and moved it again. The magistrate dines with the neighbour. "I thought," says ${n}, "that if somebody wrote who has a name. You need not say that you know me. Only that you know where the stone was." He has drawn the stone.`; },
    options: [
      { label: 'Write to the magistrate, and say that you know him very well.', hint: () => 'Influence −3; stress −3, popularity +1', blocked: (s) => (s.player.influence < 3 ? 'You need 3 influence' : null), effect: (s) => { onward(s, R, 'wrote', 'mates_story', 22); return fx.join('The stone is found to have moved back in the night by itself. In the autumn there comes a jar of olives. It is a small jar. There are eight trees', fx.influence(s, -3), fx.stress(s, -3), fx.popularity(s, 1)); } },
      { label: 'Go there yourself, and stand on the stone.', ...needs(120), hint: () => '−120 denarii; one action fewer next month; popularity +2; stress −6', effect: (s) => { onward(s, R, 'stone', 'mates_story', 22); s.flags.lostActions = (s.flags.lostActions ?? 0) + 1; return fx.join('You stand on it, the two of you, with your arms folded, for most of a morning. The councillor comes out to look, and goes in again. It is the best morning that you have had since you were discharged', fx.money(s, -120), fx.popularity(s, 2), fx.stress(s, -6)); } },
      { label: 'Answer that you will see what can be done.', hint: () => 'Costs nothing; stress +2; he will know what that means', effect: (s) => { onward(s, R, 'seewhat', 'mates_story', 22); return fx.join('He has your letter read to him, and puts it with the other ones. The stone moves again at the vintage', fx.stress(s, 2)); } },
    ],
  },
  mates_story: {
    image: '🍲', title: () => 'How He Tells It',
    text: (s) => `${chose(s, R, 'shop') ? `The cookshop is full tonight, with a grey cat asleep on the counter among the bowls, and ${h(s)} is telling them how it was in ${place(s)}.` : chose(s, R, 'client') ? `You can hear ${h(s)} from the stairs. He has the callers round him at the door, and is telling them how it was in ${place(s)}.` : `You have stopped in the street, because you know the voice. ${H(s)} has found a cookshop after all, as a hired man behind another man's counter, and he is telling them how it was in ${place(s)}.`} You know the story. You were on the bank with the arrows coming down, and one of the two of you froze, with his mouth open, and the other one took him by the belt and dragged him.\n\nIn the way that ${h(s)} tells it, it was he who did the dragging. He tells it very well. He does your face. Then he looks up and sees you there, over the heads of thirty people, and he stops, and thirty people turn round.`,
    options: [
      { label: 'Say: "It is quite true. I should be there still."', hint: () => 'Dignitas −2; popularity +4; stress −4', effect: (s) => { onward(s, R, 'gaveit', 'mates_last', 60); return fx.join('They give you the end of the bench. Later, when they have gone, he wipes the counter for a long time. "I have told it that way so often," he says, "that I can feel the belt"', fx.dignitas(s, -2), fx.popularity(s, 4), fx.stress(s, -4)); } },
      { label: 'Tell them how it was.', hint: () => 'Dignitas +2; stress +2; it is your story too, and he will not tell it again', effect: (s) => { onward(s, R, 'tookit', 'mates_last', 60); return fx.join('You tell it well. They look at him, and he says that yes, now that he thinks of it, it was so. Someone asks him for the chickpeas', fx.dignitas(s, 2), fx.stress(s, 2)); } },
      { label: 'Nod to him, and go on up the street.', hint: () => 'Stress −1; nothing is said', effect: (s) => { onward(s, R, 'nodded', 'mates_last', 60); return fx.join('Behind you it starts again, a little lower. When it comes to the part with the belt, you find that you are holding your own', fx.stress(s, -1)); } },
    ],
  },
  mates_last: {
    image: '⚱', title: () => 'The Last Two of the Tent',
    text: (s) => `The boy who has come for you is out of breath. ${H(s)} is in bed, up four pairs of stairs, and he has asked for you by a name that nobody has called you since the army. His breath is very short. There is a cat on his feet.\n\n"There were eight of us, to begin with," he says. "I was counting them. I could not get the one who had the bad teeth." You give him the name. He is so pleased that he shuts his eyes. After a time he says: "I never told them about the bank. ${chose(s, R, 'tookit') ? 'Not after that night.' : 'Not how it was.'} ${was(s, 'told') ? 'And I never told them about the cup. I should have hated you less, you know, if you had not stood in the front rank."' : was(s, 'mules') ? 'I never told them about the mules, either."' : 'It does not matter now which of us it was."'}`,
    options: [
      { label: 'Sit with him, and go through all eight of them.', hint: () => 'Stress +2; dignitas +1; you will miss two days of business', effect: (s) => { bury(s); finish(s, R, 'sat'); return fx.join('You do the tent, and then you do the century, as far as the signaller. In the morning you are saying the names by yourself. You see to the stone. It has his real name on it, and the other one under it, and the legion', fx.stress(s, 2), fx.dignitas(s, 1)); } },
      { label: 'Tell him that it was he who held the belt.', hint: () => 'Stress −3', effect: (s) => { bury(s); finish(s, R, 'belt'); return fx.join('He opens one eye. "You always were a bad liar," he says, and goes to sleep holding your sleeve, and does not wake up. You have the cat now. It will eat nothing but chickpeas', fx.stress(s, -3)); } },
      { label: 'Send for a physician, and leave money for the stairs.', ...needs(100), hint: () => '−100 denarii; stress +4', effect: (s) => { bury(s); finish(s, R, 'money'); return fx.join('The physician is very good, and is an hour late. On the shelf there is a belt with a great deal of old stitching in it, and it has your name on it, on a bit of wax', fx.money(s, -100), fx.stress(s, 4)); } },
    ],
  },
}));
/** The place of the story: where you served, or the river of the last war for a man who never left Italy. */
const place = (s: GameState): string => { const p = him(s).prov; return p === 'italia' ? 'the hills' : where(p); };
const next = (s: GameState): string => (second(s) ? 'mates_letter' : 'mates_story');
function bury(s: GameState): void {
  const m = him(s);
  m.gone = true;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${m.n}, who had been in the tent with ${player(s).praenomen} ${player(s).nomen}, died.`);
}

/** What his own page says of them: the names, and the service. */
export const mateLines = (s: GameState): string[] => [...(s.player.soldier ? (s.player.soldier.comrades ?? []).map((n) => `${n}: in your tent`) : []), ...(s.player.mates ?? []).map((m) => `${m.n}: ${spell(m)}${m.gone ? '; he is dead' : ''}`)];
