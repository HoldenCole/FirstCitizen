// Your mother (review, change 4): the basket she sends out on the first of the month, and who it is for. Her husband had a
// son by the woman who did the mending; she has fed him for twenty years and told nobody. What you do about it decides who
// sits by her bed, and who stands at her grave. Also: writing home to her, for a man who is away.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { ACTIONS } from './actions';
import { ARC_DEFS, chose, finish, needs, onward, scenes, whose } from './sui';
import { addOpinion, age, player, yearsBetween } from './util';
import { inWords } from './house';
import { innerOf, keepInMind, mindOf, motherNow, motherWidowed, nameOf, steady } from './intima';
import { isWard } from './childState';
import { isFreedman } from './libertusState';
import * as fx from './effects';

const K = 'mater';
const M = (s: GameState) => whose(s, K);
const mum = (s: GameState): string => { const m = M(s); return m ? nameOf(m) : 'your mother'; };
/** What she keeps in mind of it, if she is there to. */
const mind = (s: GameState, text: string, v: number): string => { const m = M(s); if (!m?.alive) return ''; keepInMind(s, m, text, v); return `her opinion ${v < 0 ? '−' : '+'}${Math.abs(v)}`; };
const HOME_TOWN = ['miles', 'socius', 'provincial', 'libertus'];
const VAT = 800;

/** Months since she died, by the calendar; and how long the visit to her grave can be put off before it is no longer this one. */
const deadFor = (s: GameState, m: Person): number => (m.deathYear === undefined ? 0 : yearsBetween(m.deathYear, s.year) * 12 + s.month - (m.diedMonth ?? 0));
const TOMB_LATEST = 24;

ARC_DEFS.push({
  key: K, place: 'rome',
  start: (s) => {
    const m = motherNow(s), a = age(s, player(s));
    return m && motherWidowed(s) && a >= 18 && a <= 45 && !isFreedman(s) && !HOME_TOWN.includes(s.sflags.background ?? '') ? { w: m.id, ev: 'mater_basket' } : undefined;
  },
  holds: (s, a) => !!s.people[a.w] && player(s).motherId === a.w && (a.st === 'mater_end' ? !s.people[a.w].alive && deadFor(s, s.people[a.w]) <= TOMB_LATEST : !!s.people[a.w].alive),
  turn: (s, a) => { // however far it had come, it ends at her grave
    if (s.people[a.w]?.alive || a.st === 'mater_end') return;
    if (away(s)) s.flags.materFar = 1; else delete s.flags.materFar; // the scene must know whether he could stand at the bier
    a.st = a.did.length ? 'mater_end' : ''; a.at = s.stats.monthsPlayed + 1;
  },
});

Object.assign(EVENTS, scenes(K, {
  mater_basket: {
    image: '🧺', title: () => 'The Third Basket',
    text: (s) => `On the first of every month your mother sends out three baskets with a cloth over each. One is for her old nurse and one is for the shrine at the crossroads. You had never asked about the third. Today the girl who carries it is ill, and ${mum(s)} takes it herself, and at the corner she turns the wrong way.\n\nYou follow her. It is not one of the better things that you have done. She goes to a dyer's yard by the river, to a man of about your own age, with blue arms, who takes the basket and calls her "lady". He has your father's ears. He stands on one leg when he is thinking, as your father did. His name is Crescens, and he was born in the second year of her marriage, to the woman who did the mending.`,
    options: [
      { label: 'Tell her that you know, and that he may come to the front door like anyone else.', hint: () => 'Her opinion +10, stress −2; people will ask who he is, and he will take it that he may tell them', effect: (s) => { onward(s, K, 'door', 'mater_name', 18); return fx.join('She goes on folding the cloth until it cannot be folded any smaller. "He takes his bread with salt," she says', mind(s, 'opened your door to your father\'s other son', 10), fx.stress(s, -2)); } },
      { label: 'Go home by another street, and say nothing.', hint: () => 'Stress +1; nothing changes, and she will not know that she could have told you', effect: (s) => { onward(s, K, 'silent', 'mater_name', 18); return fx.join('She is home before you, and asks where you have been', fx.stress(s, 1)); } },
      { label: 'Have it stopped. Your father never owned to him, and neither will you.', hint: () => 'Dignitas +1; her opinion −14; it will not be the last that you hear of him', effect: (s) => { onward(s, K, 'stopped', 'mater_name', 14); return fx.join('On the first of the next month there are two baskets. She has set out three cloths', mind(s, 'stopped the third basket', -14), fx.dignitas(s, 1)); } },
    ],
  },
  mater_name: {
    image: '📜', title: () => 'Whose Son He Said He Was',
    text: (s) => `A moneylender from behind the cattle market is in your hall with a tablet. Crescens the dyer has borrowed ${VAT} denarii for a vat of his own, and has not paid the last quarter. ${chose(s, K, 'stopped') ? 'It was after the basket stopped, the man says, and he seems to know all about the basket. ' : ''}Asked for a surety, he gave no name. Asked whose son he was, he gave your father's.\n\n"He did not say that he was the heir," says ${mum(s)}, who has come in without being sent for. "He said that he was the son. Which of those is the lie?" ${chose(s, K, 'silent') ? 'Then she understands that you were not surprised, and looks at you for rather a long time.' : 'The moneylender studies the ceiling.'}`,
    options: [
      { label: 'Pay the man, and tear up the tablet.', ...needs(VAT), hint: () => `−${VAT} denarii; her opinion +8`, effect: (s) => { onward(s, K, 'paid', 'mater_fever', 24); return fx.join('The next week there is a bolt of cloth on your doorstep, dyed the wrong blue, with no message', fx.money(s, -VAT), mind(s, 'paid the dyer\'s debt', 8)); } },
      { label: 'Stand surety for him, and let him pay it himself.', hint: () => `70% he pays, a little late, and is the better for it (her opinion +6); otherwise you owe the ${VAT} denarii (her opinion +2)`, effect: (s) => { onward(s, K, 'paid', 'mater_fever', 24); return fx.roll(s, 0.7) ? fx.join('He pays it in nine parts, in small coin, and brings every one of them himself', mind(s, 'stood surety for the dyer', 6)) : fx.join('The vat cracks in the first frost, and you pay for a hole full of blue water', fx.money(s, -VAT), mind(s, 'stood surety for the dyer', 2)); } },
      { label: 'Say that your father had one son, and that he is speaking to him.', hint: () => 'Dignitas +2; her opinion −12; they will take his vat, and he will leave the city', effect: (s) => { onward(s, K, 'denied', 'mater_letter', 24); return fx.join('It is quite true in law. The moneylender bows. Your mother has already left the room', fx.dignitas(s, 2), mind(s, 'said before a moneylender that your father had one son', -12)); } },
    ],
  },
  mater_fever: {
    image: '🕯', title: () => 'Two Chairs',
    text: (s) => `${mum(s)} has ${s.month >= 7 && s.month <= 10 ? 'the autumn fever' : s.month >= 11 || s.month <= 2 ? 'the winter cough' : 'a fever'}, and it has gone to her chest. You come as soon as you are told, which is the third day. There is a man asleep in the chair by her bed, with his mouth open and his blue hands in his lap. The girl says that he has been here every night, and that he goes from here to the vats.\n\n"Do not wake him," says your mother. "He has to work." And then: "I should have liked to see the two of you quarrel over a wooden sword. I used to think about it."`,
    options: [
      { label: 'Send for another chair, and sit down on the other side.', hint: () => 'Her opinion +10; stress −3; after this he is your brother, whatever the law calls it', effect: (s) => { finishTurn(s, 'brother'); return fx.join('He wakes toward morning and sees you, and gets up to go. You tell him to sit down. It is the first thing you ever said to him that your father might have said. She lives', mind(s, 'sat on one side of the bed, with him on the other', 10), fx.stress(s, -3)); } },
      { label: 'Wake him, thank him, and send him home. You are here now.', hint: () => 'Her opinion −8; dignitas +1', effect: (s) => { finishTurn(s, 'sentaway'); return fx.join('He thanks you too, for some reason. She turns her face to the wall, and is better by the Ides', mind(s, 'sent him away from her bed', -8), fx.dignitas(s, 1)); } },
      { label: 'Let him sleep, and pay a physician to do what the two of you cannot.', ...needs(200), hint: () => '−200 denarii; her opinion +4', effect: (s) => { finishTurn(s, 'physician'); return fx.join('The physician bleeds her, and prescribes lettuce. She says that it was the soup, and that Crescens made the soup', fx.money(s, -200), mind(s, 'sent her a physician', 4)); } },
    ],
  },
  mater_letter: {
    image: '✒', title: () => 'She Asks You to Write',
    text: (s) => `Your mother has something to ask, and has put on her good shawl to ask it. When they took the vat, Crescens went south with a gang of dock-builders. She thinks Puteoli. She can write a list, but not a letter, and she will not have a hired scribe know her business.\n\n"You need not sign it," says ${mum(s)}. "Only put that there is a bed here. And that the loan was wrong, but that he was not wrong." She has brought the ink.`,
    options: [
      { label: 'Write it as she says it, and sign it.', hint: () => 'Her opinion +10; 60% it finds him, and he comes', effect: (s) => { const found = fx.roll(s, 0.6); finishTurn(s, found ? 'brother' : 'wrote'); return fx.join(found ? 'He comes in the spring, burnt black, with a present of dried figs. He and she sit in the kitchen all day and hardly speak' : 'It comes back in the autumn with the seal unbroken. There are a great many men on the docks at Puteoli. She keeps it in the box with her earrings', mind(s, 'wrote to the dyer for her', 10)); } },
      { label: 'Tell her that you will write it tonight, and do not write it.', hint: () => 'Her opinion +4 now; she will wait for an answer as long as she lives', effect: (s) => { finishTurn(s, 'lied'); return fx.join('"What did he say?" she asks in the summer. You say that the posts are slow', mind(s, 'said that you had written to him', 4)); } },
      { label: 'Tell her that there is nothing to write to him about.', hint: () => 'Her opinion −15; she will not ask you for anything again', effect: (s) => { finishTurn(s, 'refused'); return fx.join('She takes the ink away with her, carefully, so as not to spill it', mind(s, 'would not write to him for her', -15)); } },
    ],
  },
  mater_end: {
    image: '⚱', title: () => 'The Man at the Edge of the Crowd',
    text: (s) => {
      const known = chose(s, K, 'brother');
      const m = M(s), n = m ? deadFor(s, m) : 0, late = n > 2, far = late && !!s.flags.materFar;
      const say = known ? (far ? 'He carried the bier when you were not there to, and nobody asked him by what right.' : late ? 'He carried the bier with you, on the other side, and nobody asked him by what right.' : 'He has carried the bier with you, on the other side, and nobody has asked him by what right.')
        : chose(s, K, 'lied') ? '"A bargeman told me that she was dead," he says. "I had been thinking of writing. I thought that perhaps she did not want to hear from me, since she never wrote." You look at the ground, and there is nothing written there either.'
          : chose(s, K, 'door', 'paid') ? 'He has put on a clean tunic, and has scrubbed his arms, and they are still blue.' : 'He does not come any nearer. He has the look of a man who has been told not to touch things.';
      return `${far ? `You were not free on the ninth day. It is ${inWords(n)} months after the funeral that you go out to the tomb at last,` : late ? `You kept the ninth day with the whole family about you. It is ${inWords(n)} months after the funeral that you go out to the tomb by yourself,` : 'On the ninth day after the funeral you go out to the tomb'} with the salt and the lentils and the wine. ${known ? 'Crescens is with you.' : 'There is a man standing on the other side of the road, on one leg.'} ${say}\n\nAmong your mother's things was a cloth, washed and folded, with a coin in the corner and his name on a scrap of wax. It is what was to have gone in the next basket.`;
    },
    options: [
      { label: 'Call him over, and pour the wine with him.', hint: () => 'Stress −5, popularity +2; dignitas −1: it is a public road, and your cousins are there', effect: (s) => { finish(s, K, 'kin'); return fx.join('He does it badly. So did your father. You divide the lentils, and he tells you what she used to say about you, all those years, over the basket', fx.stress(s, -5), fx.popularity(s, 2), fx.dignitas(s, -1)); } },
      { label: 'Give him the cloth and the coin, and a hundred more, and go home.', ...needs(100), hint: () => '−100 denarii; stress −1', effect: (s) => { finish(s, K, 'cloth'); return fx.join('He gives back the hundred. He keeps the cloth', fx.stress(s, -1)); } },
      { label: 'Finish the rite, and do not look across the road.', hint: () => 'Stress +4; dignitas +1; you will not see him again', effect: (s) => { finish(s, K, 'never'); return fx.join('When you have done, he has gone. Somebody has left a heel of bread on the tomb, with salt', fx.stress(s, 4), fx.dignitas(s, 1)); } },
    ],
  },
}));
/** The turning point is behind them; what is left is her death, whenever it comes. */
function finishTurn(s: GameState, what: string): void { onward(s, K, what, 'mater_wait', 1e6); }

// ——— a letter home ———
const LETTER_EVERY = 4;
const away = (s: GameState): boolean => !s.player.inRome || !!player(s).exiled;
const ANSWERS: ((s: GameState, m: Person) => string)[] = [
  () => 'Her answer reaches you after two months. It is about the roof. At the foot she has written: "You do not say whether you are cold."',
  (s) => `She has had your letter read to the whole street, it seems, and the street has opinions about your ${s.player.command ? 'province' : s.player.soldier || s.player.staffPost ? 'commander' : 'landlord'}.`,
  (_s, m) => `She sends socks, and a list of the people who have died. ${nameOf(m)} has always written the way that other people go to market.`,
  () => '"I can tell from the writing that you are tired," she answers. "Your father\'s letters leaned over like that."',
  () => 'She writes that all is well, twice, and so you know that it is not, and you turn the letter over, but there is nothing on the back.',
];
ACTIONS.push({
  id: 'near_letter', name: 'Write to Your Mother', category: 'self', desc: 'She will have it read aloud. She will know what you left out.',
  gain: () => 'Her opinion +4; stress −3; no more than once in four months',
  visible: (s) => !isWard(s) && away(s) && !!motherNow(s),
  arg: { kind: 'person', label: 'To whom?', options: (s) => { const m = motherNow(s); if (!m) return []; const left = LETTER_EVERY - (s.stats.monthsPlayed - (mindOf(s, m).talk ?? -99)); return [{ value: m.id, label: nameOf(m), detail: 'Your mother. Opinion +4; stress −3', disabled: left > 0 ? `Your last letter is still on the road. In ${left} month${left > 1 ? 's' : ''}.` : undefined }]; } },
  run: (s, arg) => { const m = s.people[String(arg)]; innerOf(s, m).talk = s.stats.monthsPlayed; addOpinion(m, 4, 'You wrote home'); return fx.join(ANSWERS[Math.floor(steady(m.id, s.stats.monthsPlayed, 'letter') * ANSWERS.length)](s, m), 'her opinion +4', fx.stress(s, -3)); },
});
