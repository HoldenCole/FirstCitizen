// An exile from its first morning to the last (R707). The three days before he goes are told in engine/vitae.ts (ruina) and
// engine/versurae.ts (ver_damno); here they are given the whole window, and what he took, who came and who stood across the
// street is kept, so that the day he comes home is about the same people. That day is a scene before exile_ends, opened
// only by the window (stageBeats.ts leadsOf), as the first steps of a battle are.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { wifeNow, keepInMind } from './intima';
import type { StageAsk } from './stage';
import { age, player, shortName, yearsBetween } from './util';
import { imperialNames } from './factionNames';
import { chance } from './rng';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const id = (x: unknown): string => String(x ?? '').split('|')[0];
const TITLE = 'Exile';
/** Where the three days are played; his other falls keep their window. */
export function exileStage(s: GameState, c: Ctx): StageAsk | undefined {
  if (c.k !== 'exile') return undefined;
  const beat = Number(c.n ?? 0), of = Number(c.of) === 4 || s.pending.some((p) => p.eventId === 'ver_damno') ? 4 : 3, b = id(c.b), w = id(c.w);
  const base = { kind: 'honour' as const, title: TITLE, place: 'Rome', of };
  return beat === 0 ? { ...base, step: 1, set: 'packing' } : beat === 1 ? { ...base, step: 2, set: 'lastdinner', us: b ? [b] : [], them: w ? [w] : [] } : { ...base, step: of, set: 'gateout' };
}
/** What he took, who came with a basket and who stood across the street, until he is home again. */
export function noteLeft(s: GameState, c: Ctx, k: string): void {
  if (Number(c.n ?? 0) === 0) s.sflags.exLeft = `${s.year}|${id(c.b)}|${id(c.w)}|${k}`;
}
const left = (s: GameState): { y: number; b?: Person; w?: Person; took: string } | undefined => {
  if (!s.sflags.exLeft) return undefined;
  const [y, b, w, took] = s.sflags.exLeft.split('|');
  return { y: Number(y), b: s.people[b], w: s.people[w], took: took ?? '' };
};
/** He was condemned at Rome, and comes home to it by the common road. */
export const homeward = (s: GameState, c: Ctx): boolean => !!left(s) && !s.flags.withdrawn && !c.fin && !c.by && player(s).exiled === true;

const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const here = (p: Person | undefined): boolean => !!p?.alive && !p.exiled;
const TOOK: Record<string, string> = {
  masks: 'The ancestors are behind you in the cart, in straw, with their faces up. They have now been further than any of them went alive.',
  books: 'The box of books is behind you in the cart. You have read all of them, and two of them you know by heart.',
  chair: 'The chair is behind you in the cart. Somebody abroad has mended the short leg, and you have not sat well in it since.',
  dog: 'There is nothing behind you in the cart but the bed. You took nothing, and you are bringing back a jar of olives.',
};
const DOOR = 0.55;
const EV: Record<string, EventDef> = {
  ex_home: {
    id: 'ex_home', image: '🚪', title: () => 'The Same Gate', valid: (s, c) => homeward(s, c),
    text: (s) => {
      const l = left(s)!, y = yearsBetween(l.y, s.year), w = wifeNow(s), son = l.b && !l.b.alive ? l.b.childrenIds.map((x) => s.people[x]).find((p) => p?.alive && p.gender === 'm' && age(s, p) >= 12) : undefined;
      const friend = !l.b ? 'You look along the faces for one that came to you on the last evening. Nobody came, and so there is nobody to look for.'
        : here(l.b) ? `${shortName(l.b)} has walked out as far as the last milestone. ${l.b.gender === 'f' ? 'She' : 'He'} came to your dinner with a basket when nobody else did, and ${l.b.gender === 'f' ? 'she' : 'he'} has brought it again. “I still do not know what one brings,” ${l.b.gender === 'f' ? 'she' : 'he'} says.`
          : son ? `A young man comes up to the cart and tells you his name twice. ${shortName(l.b)}, who came to your last dinner with a basket, was his father. “He is dead,” he says. “He said that somebody was to be here.”`
            : `${shortName(l.b)} came to your last dinner with a basket. You had thought all the way from Capua of what you would say. ${l.b.alive ? 'But he has been driven out himself, and nobody at the gate will say his name.' : 'A man selling chickpeas tells you that he is dead.'}`;
      const foe = !l.w ? '' : here(l.w) ? `${shortName(l.w)}, who stood across the street that night to see it, is not here. His door is on your way.` : l.w.alive ? `${shortName(l.w)}, who stood across the street that night to see it, has gone the same way himself since.` : `${shortName(l.w)}, who stood across the street that night to see it, is dead. You find that you had wanted him to see this too.`;
      return `It is ${y < 1 ? 'less than a year' : `${NUM[y] ?? y} year${y === 1 ? '' : 's'}`} since you went out here in the dark. The drain over the gate still drips. ${TOOK[l.took] ?? ''}\n\n${w ? `${w.nomen} has come out in front of the others. She looks at you for some time before she says anything. “You are thinner,” she says, “and you have kept the cloak.”\n\n` : ''}${friend}${foe ? ` ${foe}` : ''}`;
    },
    options: [
      { label: 'Go in at noon, through the middle of the city, with everybody.', hint: (s) => `Popularity +4, dignitas +2${here(left(s)?.w) ? `; ${shortName(left(s)!.w!)}’s opinion of you −8` : ''}`,
        effect: (s) => { const l = left(s); if (here(l?.w)) keepInMind(s, l!.w!, 'came home past my door with a crowd', -8); return fx.join('It takes three hours to go a mile. Men who voted against you hold up their children to look. Your hand is kissed by somebody you are nearly sure was on the jury', fx.popularity(s, 4), fx.dignitas(s, 2)); } },
      { label: 'Wait here until dusk, and go in by yourself.', hint: () => 'Stress −8; nobody sees you come', effect: (s) => fx.join('You sit on the milestone. One after another they get cold, and go home. When it is dark you walk in behind a load of cabbages, and nobody asks your name, and you go the long way round, past everything', fx.stress(s, -8)) },
      { label: 'Go to his house first, before your own.', labelFn: (s) => `Go to ${here(left(s)?.b) ? shortName(left(s)!.b!) : 'his'}${here(left(s)?.b) ? '’s' : ''} house first, before your own.`,
        hint: (s) => `${here(left(s)?.b) && left(s)!.b!.gender === 'f' ? 'Her' : 'His'} opinion of you +12${wifeNow(s) ? `, ${wifeNow(s)!.nomen}’s −4` : ''}; stress −3`, hidden: (s) => !here(left(s)?.b), blocked: (s) => (here(left(s)?.b) ? null : 'There is nobody to go to'),
        effect: (s) => { const b = left(s)!.b!, w = wifeNow(s); keepInMind(s, b, 'came to my house before your own when you were let home', 12); if (w && w.id !== b.id) keepInMind(s, w, 'went to another house first when you were let home', -4); return fx.join('The basket is put on the table between you, and it is all eaten. You are asked nothing at all until you begin to tell it. Then you tell it until it is light', fx.stress(s, -3)); } },
      { label: 'Stop at the door across the street, and knock.', labelFn: (s) => `Stop at ${here(left(s)?.w) ? shortName(left(s)!.w!) : 'his'}${here(left(s)?.w) ? '’s' : ''} door, and knock.`,
        hint: () => `${Math.round(DOOR * 100)}%: his opinion of you +25; otherwise it is not opened, and the street has seen it: dignitas −2`, hidden: (s) => !here(left(s)?.w), blocked: (s) => (here(left(s)?.w) ? null : 'There is nobody to answer'),
        effect: (s) => { const w = left(s)!.w!; if (!chance(s, DOOR)) return fx.join('You knock twice. Somebody inside says something, and somebody else says “No.” Behind you the whole street has stopped to look', fx.dignitas(s, -2)); keepInMind(s, w, 'knocked at my door on the day you came home, and asked for nothing', 25); return `He opens it himself. He has got old. You had a sentence ready, and it has gone. “Well,” he says in the end, “you had better come in. You are letting the cold in.” (${shortName(w)}’s opinion +25)`; } },
    ],
    stage: (s) => ({ kind: 'honour', set: 'gatein', title: 'The Way Home', place: 'Rome', step: 1, of: 2, us: here(left(s)?.b) ? [left(s)!.b!.id] : [] }),
  },
};
Object.assign(EVENTS, EV);
const ends = EVENTS.exile_ends, endsText = ends.text, goBack = ends.options[0].effect;
ends.stage = (s, c) => (c.led || homeward(s, c) ? { kind: 'honour', set: 'gatein', title: 'The Way Home', place: 'Rome', step: Number(c.step ?? 1), of: Number(c.of ?? 1), us: here(left(s)?.b) ? [left(s)!.b!.id] : [] } : undefined);
// he is inside the walls already when the scene at the gate has been played: what is left is the paper
ends.text = (s, c) => (!c.led ? endsText(s, c) : imperialNames(s)
  ? 'In the morning Caesar’s letter is read out in the Senate, with your name in it. It takes less time than the letter about the harbour dues that comes after it. You are a citizen again, and may give your opinion when you are asked for it.'
  : 'In the morning the law is read out from the Rostra, with your name in it and the number of tribes that voted for it. A clerk rubs out a line on a white board. You are a citizen again. An old man next to you asks what you had done, and you tell him.');
ends.options[0].labelFn = (_s, c) => (c.led ? 'Tell him, and go home.' : ends.options[0].label);
ends.options[0].effect = (s, c) => { delete s.sflags.exLeft; return goBack(s, c); };
