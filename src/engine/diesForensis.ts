// A day in court behind the great man you follow (R580): the first errand he gives you. A woman says that she was born free;
// a man says that she is his slave. Whoever loses goes home, and if it is she, she goes home with him.
// The suit is real: nobody could plead his own freedom, a free man had to claim it for him (the adsertor), and while it was
// open the claimed one was treated as free (the lex of the Twelve Tables, in Livy 3.44-46, where Verginia is the girl).
// Under the Republic a board of ten judged it (decemviri stlitibus iudicandis: Cicero, Pro Caecina 97, where as a young man he
// won the freedom of a woman of Arretium); under the emperors a magistrate did. On equal votes the free side won. The three
// women, their claimant and their witnesses are invented.
// The day is shown on the stage as a trial (engine/stage.ts). What you did there comes back a year or so later.
import { putOff, waits } from './primordiaState';
import type { GameState, Person } from './types';
import { EVENTS, type EventOption } from './events';
import * as fx from './effects';
import { steady } from './intima';
import { inWords } from './house';
import { memToken, remember } from './magnusState';
import { randInt } from './rng';
import { addOpinion, sgn, shortName } from './util';

type Ctx = Record<string, string | number>;
interface Case { she: string; sells: string; place: string; from: string; who: string; whoIs: string; far: string; claim: string; slip: string; proof: string; gift: string }
export const CASES: Case[] = [
  { she: 'Thallusa', sells: 'bread', place: 'by the Porta Capena', from: 'Arretium', who: 'the midwife', whoIs: 'an old woman who says that she caught her when she was born, in a free man\'s house', far: 'beyond the Porta Capena', claim: 'Sextus Fadius', slip: 'He says that she was born in his kitchen in the year of the great flood. Five minutes later he says that he bought the kitchen, and the house with it, two years after the flood', proof: 'She smells of the oven. It is on her sleeves', gift: 'a loaf, still warm, with a cross cut in the top' },
  { she: 'Chreste', sells: 'mended cloaks', place: 'behind the temple of Castor', from: 'Capua', who: 'her father\'s neighbour', whoIs: 'a carter who says that he danced at her naming day', far: 'at the carters\' yard outside the walls', claim: 'Numerius Safinius', slip: 'He says that he would know her anywhere by the scar on her left hand. She holds up her left hand, and then, after a moment, the other', proof: 'She has pins in the front of her dress, in a row, and keeps touching them to see that they are there', gift: 'your old brown cloak, which you had thought was past it, with a new hem' },
  { she: 'Myrine', sells: 'garlands', place: 'on the Sacred Way', from: 'Praeneste', who: 'her aunt', whoIs: 'who has kept a letter with the mother\'s name in it for twenty years', far: 'up five flights in the Subura', claim: 'Gaius Turpilius', slip: 'He says that she ran from him at the Saturnalia, in the snow. His own steward has just said that it was the week of the vintage', proof: 'There is green under her nails, and a leaf in her hair that nobody likes to mention', gift: 'a wreath of late roses, and a small one, which she says is for the dog' },
];
const K = (c: Ctx): Case => CASES[Number(c.k) % CASES.length];
const P = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const him = (s: GameState, c: Ctx): string => { const p = P(s, c); return p ? shortName(p) : 'he'; };
const p = (c: Ctx) => Number(c.p) / 1000;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (x: number) => `${Math.round(x * 100)}%`;
/** The board of ten sat until Augustus gave its men other work (Suetonius, Augustus 36). */
export const tenJudge = (year: number): boolean => year < -20;
const ten = (s: GameState, t: string, one: string): string => (tenJudge(s.year) ? t : one);
/** Her chance before you have done anything. */
const START = 500;
export const PRICE = 600, LATER = 900;

/** The first errand of all, once in the life of a house; the shape of the month's dice is left alone. */
export function courtDay(s: GameState, patron: Person): boolean {
  const n = s.flags.tiroTasks ?? 0;
  // where the start has kept it for later (R585), it is a later errand
  if (s.flags.dayCourt || patron.exiled || n < 1 || (n > 1 && !putOff(s, 'court')) || waits(s, 'court')) return false;
  s.flags.dayCourt = 1;
  s.pending.push({ eventId: 'day_court', ctx: { pid: patron.id, k: Math.floor(steady(s.seed, s.playerId, 'court') * CASES.length), p: START } });
  return true;
}
const move = (s: GameState, c: Ctx, to: string, d: number): void => { s.pending.unshift({ eventId: to, ctx: { ...c, p: Math.max(80, Math.min(950, Number(c.p) + d)) } }); };
/** The votes: never level in the telling, because level is free. */
function verdict(s: GameState, c: Ctx, d: number): void {
  const at = Math.max(0.08, Math.min(0.95, p(c) + d / 1000)), won = fx.roll(s, at);
  s.pending.unshift({ eventId: 'day_court_urn', ctx: { ...c, p: Math.round(at * 1000), won: won ? 1 : 0, n: won ? randInt(s, at > 0.7 ? 7 : 6, at > 0.7 ? 9 : 7) : randInt(s, 2, 4) } });
}
const step = (label: string, stat: 'martial' | 'learning' | 'intrigue' | 'oratory', hard: number, name: string, up: number, down: number, to: (s: GameState, c: Ctx, d: number) => void, win: (s: GameState, c: Ctx) => string, lose: (s: GameState, c: Ctx) => string, stress = 0): EventOption => ({
  label, labelFn: (_s, c) => label.replace('WHO', K(c).who).replace('CLAIM', K(c).claim.split(' ')[1]),
  hint: (s) => `${name} check ${pct(fx.checkChance(s, stat, hard))}: her chance +${up}%; otherwise her chance −${down}%${stress ? `; stress +${stress}` : ''}`,
  effect: (s, c) => { const ok = fx.roll(s, fx.checkChance(s, stat, hard)); to(s, c, (ok ? up : -down) * 10); return fx.join(ok ? win(s, c) : lose(s, c), stress ? fx.stress(s, stress) : ''); },
});
const op = (s: GameState, c: Ctx, d: number, why: string): string => { const m = P(s, c); if (!m) return ''; addOpinion(m, d, why); return `${shortName(m)}'s opinion ${sgn(d)}`; };
/** He will speak of it later (engine/magnusState.ts). */
const recall = (s: GameState, c: Ctx, i: number, well: boolean): void => { if (P(s, c)) remember(s, String(c.pid), memToken('court', i, well, true)); };
const again = (s: GameState, c: Ctx, how: string): void => { recall(s, c, 0, how === 'free'); (s.player.echoes ??= []).push({ ev: 'day_court_after', at: s.stats.monthsPlayed + 10 + Math.floor(steady(s.seed, 'court', how) * 9), ctx: { k: c.k, how, pid: c.pid } }); };

EVENTS.day_court = {
  id: 'day_court', image: '⚖', title: (_s, c) => `Whether ${K(c).she} Is Free`, stage: (_s, c) => ({ kind: 'trial', step: 1, of: 3, title: 'A Day in Court', tide: p(c) }),
  text: (s, c) => `Your first errand for ${him(s, c)} is to carry a box. It has the tablets in it, and it is heavier than it looks.\n\nThe case is a woman called ${K(c).she}, who sells ${K(c).sells} ${K(c).place}. A man called ${K(c).claim} says that she is his slave, and ran. She says that she was born free at ${K(c).from}. The law does not let her speak for herself, so he will do it. ${ten(s, 'Ten men will vote', 'The praetor will decide')}, and by noon she goes home, or goes home with ${K(c).claim.split(' ')[1]}.\n\n${K(c).proof}.\n\n"Where is ${K(c).who}?" he says. That is ${K(c).whoIs}. Nobody has seen ${K(c).who === 'her father\'s neighbour' ? 'him' : 'her'}. He looks round, and then at you.`,
  options: [
    step('Put down the box, and run for WHO.', 'martial', 6, 'Martial', 18, 4, (s, c, d) => { recall(s, c, 1, d > 0); move(s, { ...c, did: 'ran' }, 'day_court_claim', d); },
      (_s, c) => `It is ${K(c).far}, and you do it in your good toga, with half of it over your arm. You come back with ${K(c).who} on a borrowed mule`, (_s, c) => `It is ${K(c).far}. The door is shut. By the time that you are back, with nobody, and a stitch in your side, they have begun`, 2),
    step('Stay, and write down every word CLAIM says.', 'learning', 6, 'Learning', 14, 2, (s, c, d) => move(s, { ...c, did: 'wrote' }, 'day_court_claim', d),
      () => 'You get it all, the dates as well, and the place where he stopped to think', () => 'He talks faster than you write. You have the beginning of a great many sentences'),
    { label: 'Ask her what she remembers of the house where she was born.', hint: () => 'Certain: her chance +6%; stress +1',
      effect: (s, c) => { move(s, { ...c, did: 'asked' }, 'day_court_claim', 60); return fx.join(`Nobody had asked her. A blue door, she says, and a dog called Bear, and her father's boots. You tell ${him(s, c)}, who says "Bear," and nods, and puts it in`, fx.stress(s, 1)); } },
  ],
};
EVENTS.day_court_claim = {
  id: 'day_court_claim', image: '🗣', title: (_s, c) => `${K(c).claim} Speaks`, stage: (_s, c) => ({ kind: 'trial', step: 2, of: 3, title: 'A Day in Court', tide: p(c) }),
  text: (s, c) => `He does it well. He has brought his steward, and a bill of sale, and he is sorry for her; he says so twice. ${K(c).she} looks at the ground in front of her feet. ${c.did === 'ran' ? 'There is dust on your toga up to the knee, and people are looking at it.' : c.did === 'wrote' ? 'The wax is full, and you have started on the back of the lid.' : 'Once she looks up, at you, and down again.'}\n\nThen you hear it. ${K(c).slip}.\n\nNobody else has moved. ${him(s, c)} is reading the bill of sale. As it stands, her chance is ${pct(p(c))}.`,
  options: [
    step('Write it on a tablet, and slide it under his hand.', 'intrigue', 6, 'Intrigue', 16, 5, verdict,
      (s, c) => `${him(s, c)} goes on reading for as long as it takes to breathe in. Then he puts the bill down, and asks ${K(c).claim.split(' ')[1]}, quite kindly, to say that again`, (s, c) => `${him(s, c)} moves the tablet aside to see what is under it. When he does read it the moment has gone by`),
    step('Laugh, so that everyone hears it.', 'oratory', 7, 'Oratory', 22, 12, (s, c, d) => { recall(s, c, 2, d > 0); verdict(s, c, d); },
      () => 'It is a good laugh, and it is the right place for it. The back benches have it before the front ones, and it comes forward like water', () => 'It comes out as a bark. The usher takes a step toward you. Everyone has forgotten what the man had said'),
    { label: 'Go and stand beside her.', hint: () => 'Certain: her chance +5%; dignitas −1, popularity +2',
      effect: (s, c) => { verdict(s, c, 50); return fx.join(`You are a citizen, in a toga, and there was nobody on that side of her. ${ten(s, 'Two of the ten', 'The praetor')} ${ten(s, 'look', 'looks')} at you, and then at her, as if she had just come in`, fx.dignitas(s, -1), fx.popularity(s, 2)); } },
  ],
};
const lost = (c: Ctx) => !Number(c.won);
EVENTS.day_court_urn = {
  id: 'day_court_urn', image: '🗳', title: (_s, c) => (lost(c) ? `${K(c).she} Goes Home with Him` : `${K(c).she} Is Free`), stage: (_s, c) => ({ kind: 'trial', step: 3, of: 3, title: 'A Day in Court', tide: lost(c) ? 0.12 : 0.9 }),
  text: (s, c) => {
    const n = Number(c.n), count = ten(s, `They write, and get up one after another, and each drops a tablet into the jar. The clerk takes them out and reads them aloud. You find that you are counting on your fingers, inside your sleeve. ${cap(inWords(n))} for her, and ${inWords(10 - n)} for him.`, 'The praetor talks with the men on either side of him, behind his hand. It goes on for a long time. Then he looks for his place on the tablet, and reads it out in the voice in which he read out everything else that morning.');
    return lost(c)
      ? `${count}\n\nShe is his. It takes a moment to reach her. Then she asks whether she may go back and see to the fire first, and ${K(c).claim.split(' ')[1]} says no.\n\n"Well," says ${him(s, c)}, and shuts the box himself.`
      : `${count}\n\nShe is free. She was free this morning, the law says; it had only not been noticed. She asks ${him(s, c)} what she has to do now, and he says that she does not have to do anything, and it seems to frighten her more than all the rest.`;
  },
  options: [
    { label: 'Walk with her as far as her street.', hint: () => 'Stress −4; popularity +2', hidden: (_s, c) => lost(c), blocked: (_s, c) => (lost(c) ? 'She has gone.' : null),
      effect: (s, c) => { again(s, c, 'free'); return fx.join('She does not say a word until the corner. Then she says that you have ink on your ear', fx.stress(s, -4), fx.popularity(s, 2)); } },
    { label: 'Go back to his house, where they will be telling it over dinner.', hint: () => 'His opinion +5; influence +1', hidden: (_s, c) => lost(c), blocked: (_s, c) => (lost(c) ? 'Nobody is telling it.' : null),
      effect: (s, c) => { again(s, c, 'free'); return fx.join(`It is told four times. In the last telling ${him(s, c)} gives you your part of it, and people turn round on their couches to see which one you are`, op(s, c, 5, 'You were useful to him on your first day in court'), fx.influence(s, 1)); } },
    { label: 'Buy her from him, before they reach the corner.', hint: () => `−${PRICE} denarii; popularity +3, stress −4: she is free tonight`, hidden: (_s, c) => !lost(c), blocked: (s, c) => (!lost(c) ? 'She is free.' : s.player.money < PRICE ? `You need ${PRICE} denarii.` : null),
      effect: (s, c) => { again(s, c, 'bought'); return fx.join(`${K(c).claim.split(' ')[1]} had expected to be asked. He counts it twice. ${K(c).she} stands between you, looking from one to the other, and it is you who has to tell her that she can go`, fx.money(s, -PRICE), fx.popularity(s, 3), fx.stress(s, -4)); } },
    { label: 'Carry the box home.', hint: () => 'His opinion +3; stress +4', hidden: (_s, c) => !lost(c), blocked: (_s, c) => (!lost(c) ? 'Nobody wants to go home.' : null),
      effect: (s, c) => { again(s, c, 'lost'); return fx.join(`"One loses them," says ${him(s, c)} at the door. "One goes on thinking about it for a day or so." He takes the box from you, which he has never done with anybody`, op(s, c, 3, 'You carried his box home on a bad day'), fx.stress(s, 4)); } },
  ],
};
EVENTS.day_court_after = {
  id: 'day_court_after', image: '🍞', title: (_s, c) => (c.how === 'lost' ? `${K(c).she}, with a Water-jar` : `${K(c).she} Has Not Forgotten`),
  text: (_s, c) => (c.how === 'lost'
    ? `It is at the fountain. She has a jar on each arm, and she has seen you first. "I was in the right," says ${K(c).she}. She does not say it as a reproach. She says it as if you might have been wondering.\n\n${K(c).claim} is thinking of moving to the country, she says, and of selling up. She is on the list, between the mule and the good table.`
    : `There is somebody at the back door who will not come in. It is ${K(c).she}, with ${K(c).gift}.\n\nShe ${c.how === 'bought' ? 'has begun to pay you back, she says, and holds out eleven denarii in a cloth, and it is plain that she has counted it many times' : 'sells to the whole street now, she says, and one hears things, over a counter'}. There is a man who comes in the mornings and is asking about you: which way you walk, and with whom. She thought that you would like to know what he looks like.`),
  options: [
    { label: 'Buy her, and let her go.', hint: () => `−${LATER} denarii; popularity +3, stress −6`, hidden: (_s, c) => c.how !== 'lost', blocked: (s, c) => (c.how !== 'lost' ? 'She is free.' : s.player.money < LATER ? `You need ${LATER} denarii.` : null),
      effect: (s, c) => fx.join(`The price has gone up. ${K(c).she} puts down the two jars by the fountain, side by side, full, and walks off without them`, fx.money(s, -LATER), fx.popularity(s, 3), fx.stress(s, -6)) },
    { label: 'Say that you are sorry, and that you have to go.', hint: () => 'Stress +4', hidden: (_s, c) => c.how !== 'lost', blocked: (_s, c) => (c.how !== 'lost' ? 'You have nothing to be sorry for.' : null),
      effect: (s) => fx.join('"Everybody has," she says, and moves aside to let you by', fx.stress(s, 4)) },
    { label: 'Ask her to tell you when he comes again.', hint: () => 'Influence +4', hidden: (_s, c) => c.how === 'lost', blocked: (_s, c) => (c.how === 'lost' ? 'She has nothing to tell.' : null),
      effect: (s) => fx.join('She does better. By the end of the week you have his name, and whose freedman he is, and what he owes', fx.influence(s, 4)) },
    { label: 'Ask her to sit down and eat it with you.', hint: () => 'Stress −6; popularity +1', hidden: (_s, c) => c.how === 'lost', blocked: (_s, c) => (c.how === 'lost' ? 'She cannot stay.' : null),
      effect: (s) => fx.join('She sits on the edge of the bench, in case it should be wanted. After a while she sits further back', fx.stress(s, -6), fx.popularity(s, 1)) },
  ],
};
