// The scenes of a race (engine/raceState.ts): the fourth lap, the last turn, and the finish. Between them you may put more on
// your colour, sell what you have on it to the man behind you, or only shout.
// Seven laps counted by dolphins and eggs (Livy 41.27; Dio 49.43); drivers with the reins round their waists and a knife to
// cut them (Dio 77.10); "shipwrecks" at the posts (Pliny, Natural History 7.186 for a Red's funeral); Ovid's place beside a
// girl, with somebody's knees in her back (Amores 3.2); Pliny the Younger on men who love a rag of colour (Letters 9.6).
import type { GameState } from './types';
import { EVENTS, resolveEvent, type EventOption } from './events';
import { BOOK, finish, nextLap, NEW_BET, raceLook, SALE, SHOUT } from './raceState';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const n = (x: number) => Math.round(x).toLocaleString('en-US');
const p = (c: Ctx) => Number(c.p) / 1000;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const up = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** One more bet at the odds of the moment: as much again, or a first one. */
const more = (c: Ctx): { stake: number; gain: number } => { const stake = Number(c.stake) || NEW_BET; return { stake, gain: Math.max(50, Math.round((stake * (BOOK / Math.max(0.03, p(c)) - 1)) / 50) * 50) }; };
/** What the man behind you gives for your bet as it stands. */
const sale = (c: Ctx): number => Math.round(((Number(c.stake) + Number(c.gain)) * p(c) * SALE) / 10) * 10;
const held = (c: Ctx): string => (Number(c.stake) ? `; as it stands, +${n(Number(c.gain))} denarii if they win and −${n(Number(c.stake))} denarii if not` : '');

/** The answers of a step; `go` is what comes next. */
const answers = (go: (s: GameState, c: Ctx) => void, shout: string, shouted: string): EventOption[] => [
  { label: shout, hint: (_s, c) => `${pct(p(c))} they win${held(c)}; stress −1`, effect: (s, c) => { go(s, c); return fx.join(shouted, fx.stress(s, SHOUT)); } },
  { label: 'Put as much again on them, now.', labelFn: (_s, c) => (Number(c.stake) ? `Put another ${n(more(c).stake)} denarii on them, now.` : `Put ${n(more(c).stake)} denarii on them, now.`),
    hint: (_s, c) => `${pct(p(c))} they win: +${n(Number(c.gain) + more(c).gain)} denarii in all; otherwise −${n(Number(c.stake) + more(c).stake)} denarii`,
    blocked: (s, c) => (s.player.money < Number(c.stake) + more(c).stake ? `You need ${n(Number(c.stake) + more(c).stake)} denarii.` : null),
    effect: (s, c) => { const m = more(c); go(s, { ...c, stake: Number(c.stake) + m.stake, gain: Number(c.gain) + m.gain }); return 'The man with the tablets writes it down without taking his eyes off the sand'; } },
  { label: 'Sell your bet to the man behind you.', hidden: (_s, c) => !Number(c.stake), blocked: (_s, c) => (Number(c.stake) ? null : 'You have nothing on it.'),
    hint: (_s, c) => { const d = sale(c) - Number(c.stake); return `He gives ${n(sale(c))} denarii for it: ${d >= 0 ? `+${n(d)}` : `−${n(-d)}`} denarii on the day, whoever wins`; },
    effect: (s, c) => { const d = sale(c) - Number(c.stake); go(s, { ...c, stake: 0, gain: 0, sold: 1 }); return fx.join('He counts it into your hand while he is still looking over your shoulder', fx.money(s, d)); } },
];
/** The words of a step, for a man whose colour is in front, in the middle or behind. */
const words = (sets: [string[], string[], string[]], c: Ctx): string => {
  const l = raceLook(c, 'race_laps'), at = l.order.indexOf(l.mine), left = l.order.length - (l.out >= 0 ? 1 : 0), set = at === 0 ? 0 : at === left - 1 ? 2 : 1;
  const next = l.names[l.order[at === 0 ? 1 : at - 1]];
  return sets[set][Number(c.say ?? 0) % sets[set].length].replace(/\bNEXT\b/g, (_m, i: number, all: string) => (i === 0 || /[.!?"]\s+$/.test(all.slice(0, i)) ? up(next) : next)).replace(/\bMINE\b/g, (_m, i: number, all: string) => (i === 0 || /[.!?"]\s+$/.test(all.slice(0, i)) ? up(String(c.who)) : String(c.who)));
};

/** The laps were counted with eggs from 174 BC (Livy 41.27), with Agrippa's dolphins from 33 BC (Dio 49.43), and before that by shouting. */
const counted = (s: GameState, t: string): string => (s.year >= -33 ? t : s.year >= -174 ? t.replace('Three of the dolphins have been turned over', 'Three of the eggs have been taken down').replace('One dolphin left', 'One egg left') : t.replace('Three of the dolphins have been turned over', 'Three laps have been called').replace('One dolphin left', 'One lap left'));

const LAPS: [string[], string[], string[]] = [
  [
    'Three of the dolphins have been turned over, and MINE are in front. The driver has the reins tied round his waist, as they do, and is leaning back on them as if he were sitting in a chair. He has not used the whip yet.\n\nThe woman beside you, who had come for the fresh air, is standing on the bench.',
    'MINE took the inside at the first post and nobody has been able to get it off them. You can hear the axle from here. NEXT are close enough for their horses to be breathing on the back of his neck.\n\n"They\'ll never keep it up," says the man behind you, happily.',
    'It is the fourth lap, and there is clear sand behind MINE. A boy runs along the edge of the track with a jar and throws water at the wheels as they go by. He misses, and gets a senator.',
    'Four laps gone by, and it is MINE, and then a length of sand, and then NEXT. He takes the post so close that the slave who sits there with the water-jar pulls in his feet.',
    'MINE are in front, and the driver is singing. You can see his mouth go. "Is that usual?" asks somebody who has not been before.',
    'It is the fourth lap, and nobody has had a better one than MINE. A very old man two rows down has his eyes shut. He says that he can tell by the sound.',
  ],
  [
    'Three of the dolphins have been turned over. MINE are lying behind NEXT, a little to the right, where the dust is not so bad, and their driver keeps looking to his left.\n\n"He\'s waiting for him to tire," says the man behind you, with his knees in your back. "He always does that. He did it when he lost at the Plebeian Games."',
    'NEXT are holding the inside, and MINE cannot get by without going the long way round. The two drivers are shouting at each other the whole length of the straight. You cannot hear what it is, but the front rows can, and they are delighted.',
    'The fourth lap. There is one length in it, and then half a length, and then one again. You find that you have hold of somebody\'s sleeve, and that he has not noticed.',
    'It is the middle of the race, and MINE are in the middle of it, with sand in front and sand behind. A woman is explaining to her son that this is the clever place to be. He does not believe her.',
    'NEXT drift out, and MINE drift out with them, and for the length of the straight there are eight horses in step. Then somebody\'s trace goes slack, and they come apart.',
    'The fourth lap. MINE come up on NEXT at one end, and fall back at the other, and come up again. The man beside you is rowing.',
  ],
  [
    'Three of the dolphins have been turned over, and MINE are last. It is partly the outside horse, which does not care for the crowd. They have the whole of everybody\'s dust to themselves.\n\n"Early days," says the man behind you. He has nothing on it.',
    'MINE were slow out of the gate, and have been looking at the back of NEXT ever since. The driver is doing something with the traces, bent double, with one hand. He seems quite calm about it, which is more than you are.',
    'The fourth lap, and there are three teams, and then a gap, and then MINE. People around you have begun to be kind about it.',
    'MINE are last into the fourth lap, and by a good way. The driver has one eye on the axle. You had better not think about the axle.',
    'There is the race, and then there are MINE, having one of their own. "They finish well," you say. Nobody has asked you.',
    'The fourth lap. NEXT have sand all over their backs, and it is MINE who are eating it. A boy in front of you turns round to see what sort of person has your colour.',
  ],
];
const TURN: [string[], string[], string[]] = [
  [
    'One dolphin left. MINE come down the straight in front, all four horses with their ears flat, and the noise is no longer made of voices; it comes up through the bench. NEXT have pulled out to go round them.\n\nThere is only the post now. He has to shave it, and not touch it.',
    'It is the last turn, and he has not looked round once. Everybody in your colour is standing. Everybody else is telling the gods something about him.\n\nNEXT have the whip out. You can count the strokes.',
    'MINE have it, if nothing breaks. You think of all the things there are on a chariot that can break.',
    'The last lap, and MINE are still in front, and the whole of one side of the Circus has got to its feet without being told. A cushion goes by, and then a shoe.',
    'MINE come to the post for the last time with a wheel off the ground. It is a long while coming down.',
    'One more turn. He has the whip between his teeth and both hands on the reins, and NEXT are so near that they could read the brand on his horses.',
  ],
  [
    'One dolphin left. NEXT are swinging wide for the post. They have been doing it at every turn, a hand\'s breadth more each time, and now there is a gap on the inside that is almost as wide as a chariot.\n\nHe has seen it. You see him see it.',
    'It is the last turn, and MINE are level with the wheel of NEXT, and then with the horses\' tails, and then with the wheel again. The two whips are going in time, like men threshing.',
    'The last lap. The driver of MINE has let the reins out for the first time today. You had not known that they had any more to give, and nor, by the look of his back, had he.',
    'It is the last turn. NEXT look round. It is a thing that they are all told never to do.',
    'MINE go for the outside, which is the long way, and the fast one. "No!" says the man behind you, and then, "Oh. Yes."',
    'The last lap, and there is a wheel between MINE and NEXT, and it seems to belong to both of them. Nobody near you is breathing.',
  ],
  [
    'One dolphin left, and MINE are behind everybody who is still upright. But the ones in front have begun to look at each other, and not at the post, and they are going into it three wheels wide.',
    'It would take something to happen now. You look at the post, along with some fifty thousand other people who need something to happen.',
    'The last lap. The people in front of you have started to collect their cushions. The driver of MINE does not seem to have been told.',
    'The last turn, and MINE are a long way back. But they are the only four horses out there that are still pulling together.',
    'You had begun to work out what you would say at home. Then NEXT go wide, all of a sudden, as if somebody had called them.',
    'One lap to go. MINE are last, and the driver has begun to use the whip, which he had been saving. He must have been saving it for something.',
  ],
];
const WRECK = [
  'WRECK have gone at the near post: a wheel came past by itself, and then the horses, with nothing behind them. He got his knife to the reins in time. Slaves are running out with a hurdle.',
  'WRECK are out of it. They touched, no more than that, and the car stood up on its end quite slowly. The driver is sitting on the sand with his hands on his head, and the others have to go round him.',
  'There are three teams now. WRECK went into the barrier in the sixth lap, in front of the seats of the knights, who are still brushing themselves.',
    'WRECK lost a wheel on the straight, where nobody ever loses one. It ran on by itself for a whole lap, and was cheered.',
    'WRECK have stopped. There is nothing broken that you can see. The near horse has simply sat down.',
    'WRECK went over at the far end, in front of the cheap seats, and half the cheap seats are now on the sand, helping.',
];

EVENTS.race_laps = {
  id: 'race_laps', image: '🏇', title: () => 'The Fourth Lap', stage: { kind: 'race', step: 1, of: 3, place: 'The Circus' },
  text: (s, c) => counted(s, words(LAPS, c)),
  options: answers(nextLap, 'Shout until you have no voice.', 'You did not know that you knew those words'),
};
EVENTS.race_turn = {
  id: 'race_turn', image: '🏇', title: () => 'The Last Turn', stage: { kind: 'race', step: 2, of: 3, place: 'The Circus' },
  text: (s, c) => { const l = raceLook(c, 'race_turn'); return `${l.out >= 0 ? `${WRECK[Number(c.say ?? 0) % WRECK.length].replace(/\bWRECK\b/g, (_m, i: number, all: string) => (i === 0 || /[.!?"]\s+$/.test(all.slice(0, i)) ? up(l.names[l.out]) : l.names[l.out]))}\n\n` : ''}${counted(s, words(TURN, c))}`; },
  options: answers(finish, 'Stand on the bench with the others.', 'The bench holds, though it was not made for it'),
};
EVENTS.race_end = {
  id: 'race_end', image: '🏇', title: (_s, c) => (Number(c.won) ? `${up(String(c.who))}!` : 'Beaten'), stage: { kind: 'race', step: 3, of: 3, place: 'The Circus' },
  text: (_s, c) => `${String(c.line).replace(/([^.!?])$/, '$1.')}${Number(c.sold) && Number(c.won) ? '\n\nThe man behind you, who bought your bet from you, puts his arms round your neck.' : Number(c.sold) ? '\n\nThe man behind you, who bought your bet from you, looks at you for some time.' : ''}`,
  options: [
    { label: 'Go home with the crowd.', labelFn: (_s, c) => (!Number(c.stake) ? 'Go home with the crowd.' : Number(c.won) ? 'Hold out your hand for the money.' : 'Pay the man.'),
      hint: (_s, c) => (!Number(c.stake) ? 'You have nothing on it' : Number(c.won) ? `+${n(Number(c.gain))} denarii` : `−${n(Number(c.stake))} denarii`),
      effect: (s, c) => (!Number(c.stake) ? 'You are hoarse, and there is sand in your shoes, and nobody has asked you for anything since noon' : Number(c.won) ? fx.join('He pays in small silver, on purpose, and you have to carry it home in your cloak', fx.money(s, Number(c.gain))) : fx.join('He says that it was very bad luck. He says it to everybody', fx.money(s, -Number(c.stake)))) },
  ],
};

/** For whoever wants no scenes of it: the race told out at once, with nothing more laid or sold. */
export function settleTold(s: GameState): string {
  let said = '';
  for (let i = 0; i < 4 && /^race_/.test(s.pending[0]?.eventId ?? ''); i++) { const pe = s.pending[0], end = pe.eventId === 'race_end' ? `${String(pe.ctx.line).replace(/[.\s]+$/, '')}. ` : '', r = resolveEvent(s, 0); if (end) said = end + r; }
  return said;
}
