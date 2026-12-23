// The family council has a quarrel in it (review, change 4). The house sits down under the masks and somebody says what has
// been left unsaid: a wish put off, a child nobody has married, two sons counting each other's shares, the debts, the
// kinsman who is never asked. The matter is drawn from what stands in the house, and each answer costs somebody something.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { childrenNow, innerOf, keepInMind, mindOf, nameOf, steady, wifeNow } from './intima';
import { ofAge, wantOf } from './coniunx';
import { relationLabel } from './family';

import { isFreedman } from './libertusState';
import { addOpinion, age, houseHasMasks, player, playerFamilyMembers, shortName } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
interface Answer { label: string; hint: string; run: (s: GameState, a: Person, b?: Person) => string; cost?: number }
interface Matter { title: string; find: (s: GameState) => [Person, Person?] | undefined; text: (s: GameState, a: Person, b?: Person) => string; answers: (a: Person, b?: Person) => [Answer, Answer, Answer] }
const g = (p: Person, x: string, y: string) => (p.gender === 'f' ? x : y);
const adults = (s: GameState) => playerFamilyMembers(s).filter((p) => p.id !== s.playerId && age(s, p) >= 14 && !p.exiled);
const sonsNow = (s: GameState) => childrenNow(s).filter((p) => p.gender === 'm' && age(s, p) >= 14).sort((x, y) => x.birthYear - y.birthYear);
const motherIn = (s: GameState) => { const m = s.people[player(s).motherId ?? '']; return m?.alive && m.familyId === s.playerFamilyId ? m : undefined; };

export const MATTERS: Record<string, Matter> = {
  feud: { title: 'It Comes Out at the Council', find: (s) => { const p = adults(s).find((x) => mindOf(s, x).feud); return p && [p]; },
    text: (s, a) => `You have asked whether anyone has anything to say, in the voice in which one asks it. ${nameOf(a)} has. It is about ${mindOf(s, a).feud!.about}, and it is said to the whole room: ${isFreedman(s) ? 'the neighbours who were asked in, the boy with the lamp, the Lares' : houseHasMasks(s) ? 'the aunts, the freedmen by the door, the masks' : 'the aunts, the freedmen by the door, the Lares'}. Nobody looks at you, and so you know that they had all heard it already.`,
    answers: (a) => [
      { label: `Say before them all that ${g(a, 'she', 'he')} is right.`, hint: `The quarrel ends; ${g(a, 'her', 'his')} opinion +10; dignitas −1; stress +3`, run: (s) => { delete innerOf(s, a).feud; keepInMind(s, a, `said before the whole house that ${g(a, 'she', 'he')} was right`, 10); return fx.join('There is a silence of the kind that follows a dropped dish. Then ' + (isFreedman(s) ? 'somebody by the door nods' : 'your oldest aunt nods'), `${g(a, 'her', 'his')} opinion +10`, fx.dignitas(s, -1), fx.stress(s, 3)); } },
      { label: 'Say that it will be spoken of afterwards, and not here.', hint: `${g(a, 'Her', 'His')} opinion −3; the quarrel goes on`, run: () => { addOpinion(a, -3, 'You would not hear it at the council'); return `"Afterwards," ${g(a, 'she', 'he')} says. "Yes. It generally is." ${g(a, 'Her', 'His')} opinion −3`; } },
      { label: 'Remind them all whose house this is.', hint: `${g(a, 'Her', 'His')} opinion −8; stress −3; dignitas +1`, run: (s) => { keepInMind(s, a, `silenced ${g(a, 'her', 'him')} before the whole house`, -8); return fx.join('They remember. Nobody has anything further to say, about anything', `${g(a, 'her', 'his')} opinion −8`, fx.stress(s, -3), fx.dignitas(s, 1)); } },
    ] },
  wish: { title: 'Something Asked for Twice', find: (s) => { const p = adults(s).find((x) => mindOf(s, x).told && wantOf(s, x)); return p && [p]; },
    text: (s, a) => `The accounts are read, and the marriages of other people's children. Then ${nameOf(a)} says that there is one thing which is not on the list, and that ${g(a, 'she', 'he')} has asked for it once in private and is asking now in public: ${wantOf(s, a)!.page(s, a)}. ${isFreedman(s) ? 'The cook has stopped in the doorway with a pan in his hand' : 'Your uncle\'s widow stops her spindle'} in order to listen better.`,
    answers: (a) => [
      { label: 'Say when it will be done, before witnesses.', hint: `${g(a, 'Her', 'His')} opinion +7; it is a promise, with two years to keep it (a word not kept: −14, and a quarrel)`, run: (s) => { innerOf(s, a).by = s.stats.monthsPlayed + 24; addOpinion(a, 7, 'You promised before the whole house'); return `Eleven people heard it. ${g(a, 'She', 'He')} looks round to make sure (${g(a, 'her', 'his')} opinion +7)`; } },
      { label: 'Say that the house cannot afford wishes this year.', hint: `${g(a, 'Her', 'His')} opinion −5; stress −1`, run: (s) => { keepInMind(s, a, 'said before everyone that the house could not afford it', -5); return fx.join('It is not true, and most of them have seen the accounts', `${g(a, 'her', 'his')} opinion −5`, fx.stress(s, -1)); } },
      { label: 'Ask the others what they think.', hint: `${g(a, 'Her', 'His')} opinion +2; stress +4: they will tell you`, run: (s) => { addOpinion(a, 2, 'You let the house speak of it'); return fx.join('They think a great many things, and it is dark before they have finished', `${g(a, 'her', 'his')} opinion +2`, fx.stress(s, 4)); } },
    ] },
  sons: { title: 'Two Brothers and One Table', find: (s) => { const l = sonsNow(s); return l.length > 1 ? [l[0], l[1]] : undefined; },
    text: (s, a, b) => `${a.praenomen} says that ${b!.praenomen} has had the better horse, the better tutor and the room over the garden. ${b!.praenomen} says that ${a.praenomen} has had the name. It starts as a joke, and at a certain point you see that neither of them is smiling. They are ${age(s, a)} and ${age(s, b!)}, and each has the figures ready. They have plainly had them ready for years.`,
    answers: (a, b) => [
      { label: `Take ${a.praenomen}'s part: the elder has the burden.`, hint: 'His opinion +8; his brother\'s −8', run: (s) => { keepInMind(s, a, 'took his part against his brother', 8); keepInMind(s, b!, 'took his brother\'s part against him', -8); return `${b!.praenomen} gets up and goes to look at a horse that is, he says, not his (${a.praenomen} +8, ${b!.praenomen} −8)`; } },
      { label: `Take ${b!.praenomen}'s part: the younger has had what was left.`, hint: 'His opinion +8; his brother\'s −8', run: (s) => { keepInMind(s, b!, 'took his part against his brother', 8); keepInMind(s, a, 'took his brother\'s part against him', -8); return `${a.praenomen} says that he is glad to know how things stand (${b!.praenomen} +8, ${a.praenomen} −8)`; } },
      { label: 'Give each a tablet, and have each write out the other\'s half of it.', hint: 'Both +3; stress +3', run: (s) => { for (const x of [a, b!]) addOpinion(x, 3, 'You made peace between the brothers'); return fx.join('It takes the whole afternoon. They come back with one tablet, and it says that the dog got the best of everything', 'both +3', fx.stress(s, 3)); } },
    ] },
  unwed: { title: 'The Aunts Raise a Question', find: (s) => { if (isFreedman(s)) return undefined; const k = childrenNow(s).find((x) => ofAge(s, x) && age(s, x) >= (x.gender === 'f' ? 17 : 23)); return k && [k]; },
    text: (s, a) => `Your aunt has let the accounts go by without a word, and that should have warned you. "${nameOf(a)} is ${age(s, a)}," she says now. Everyone looks at ${nameOf(a)}, who looks at the ceiling. "At ${age(s, a)} I had buried a husband. I only mention it." ${g(a, 'She', 'He')} says that ${g(a, 'she', 'he')} is in the room and can hear. "I know that you can hear, dear," says your aunt.`,
    answers: (a) => [
      { label: `Let ${nameOf(a)} answer for ${g(a, 'herself', 'himself')}.`, hint: `${g(a, 'Her', 'His')} opinion +7; stress +2`, run: (s) => { keepInMind(s, a, `let ${g(a, 'her', 'him')} answer the aunts`, 7); return fx.join(`${g(a, 'She', 'He')} does, for some time, and with examples from the family. Your aunt is delighted`, `${g(a, 'her', 'his')} opinion +7`, fx.stress(s, 2)); } },
      { label: 'Tell your aunt that it is in hand.', hint: `${g(a, 'Her', 'His')} opinion −4; you will be asked again within the year`, run: (s) => { addOpinion(a, -4, 'You spoke of the match as settled'); delete innerOf(s, a).matchAt; return `"In whose hand?" ${nameOf(a)} asks you afterwards, on the stairs (${g(a, 'her', 'his')} opinion −4)`; } },
      { label: 'Say that nobody in this house is to be hurried.', hint: `${g(a, 'Her', 'His')} opinion +4; dignitas −1: the aunts have friends`, run: (s) => { keepInMind(s, a, `would not have ${g(a, 'her', 'him')} hurried`, 4); return fx.join('It is all over the Palatine by the evening that you are soft', `${g(a, 'her', 'his')} opinion +4`, fx.dignitas(s, -1)); } },
    ] },
  debts: { title: 'Somebody Has Read the Accounts', find: (s) => { const p = wifeNow(s) ?? adults(s)[0]; return s.player.money < 0 && p ? [p] : undefined; },
    text: (s, a) => `The steward reads the sum very fast and very low. ${nameOf(a)} asks him to read it again. "We owe that?" ${g(a, 'she', 'he')} says. "We? I should like to know when we did that. I should like to have been asked." ${isFreedman(s) ? 'An old neighbour says that where he comes from' : 'An uncle says that in his father\'s time'} a man in debt did not give dinners. You gave one on the Ides. He was at it.`,
    answers: (a) => [
      { label: 'Read them the whole of it, creditor by creditor.', hint: `${g(a, 'Her', 'His')} opinion +7; stress +4`, run: (s) => { keepInMind(s, a, 'read out what you owed, all of it', 7); return fx.join('When it is over nobody shouts. It is almost worse', `${g(a, 'her', 'his')} opinion +7`, fx.stress(s, 4)); } },
      { label: 'Say that every great man of the age is in debt.', hint: `${g(a, 'Her', 'His')} opinion −5; stress −2`, run: (s) => { keepInMind(s, a, 'made light of the debts', -5); return fx.join(`"Then we are in good company," ${isFreedman(s) ? 'the neighbour' : 'your uncle'} says, "and shall all be sold up together"`, `${g(a, 'her', 'his')} opinion −5`, fx.stress(s, -2)); } },
      { label: 'Blame the steward.', hint: 'Stress −3; your household\'s loyalty −3; no one believes it', run: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.max(0, x.loyalty - 3); return fx.join('He takes it with his eyes on the floor. He has been blamed before, by better men', 'household loyalty −3', fx.stress(s, -3)); } },
    ] },
  keys: { title: 'Whose Keys Are They?', find: (s) => { const w = wifeNow(s), m = motherIn(s); return w && m ? [w, m] : undefined; },
    text: (_s, a, b) => `It is about the keys to the storeroom. Your mother ${nameOf(b!)} has had them since she came here as a bride. Your wife ${nameOf(a)} was handed a set at her wedding, and one of them does not turn. She has found out why. "I changed that lock," says your mother. "I meant to say." Each of them turns to you, with exactly the same expression.`,
    answers: (a, b) => [
      { label: 'Give your wife the key.', hint: 'Her opinion +8; your mother\'s −8', run: (s) => { keepInMind(s, a, 'gave her the key to the storeroom', 8); addOpinion(b!, -8, 'You gave your wife the key'); return 'Your mother unhooks it without a word. She is ill for a week, and lets it be known (your wife +8, your mother −8)'; } },
      { label: 'Leave the key with your mother.', hint: 'Her opinion +5; your wife\'s −8', run: (s) => { keepInMind(s, a, 'left your mother the key', -8); addOpinion(b!, 5, 'You left her the keys'); return `${nameOf(a)} says that it is of no importance, and it goes on being of no importance until the spring (your mother +5, your wife −8)`; } },
      { label: 'Have a second key cut.', hint: '−20 denarii; both +1; stress +2: neither of them wanted a second key', cost: 20, run: (s) => { for (const x of [a, b!]) addOpinion(x, 1, 'You had a second key cut'); return fx.join('It was never about the key', fx.money(s, -20), 'both +1', fx.stress(s, 2)); } },
    ] },
  cold: { title: 'The Kinsman Whom Nobody Asks', find: (s) => { const p = adults(s).sort((x, y) => x.opinion - y.opinion || x.id.localeCompare(y.id))[0]; return p && [p]; },
    text: (s, a) => { const r = relationLabel(s, a); return `When everything has been settled, ${shortName(a)}${r ? `, your ${r},` : ''} is still standing there. "Nobody has asked me," ${g(a, 'she', 'he')} says. "I am not complaining. I have sat here ${age(s, a) >= 30 && !isFreedman(s) ? 'at every one of these for ten years' : 'since the morning'}, and we have done the roof, and the mules, and I wondered whether anyone would." ${steady(a.id, s.year) < 0.5 ? 'A child laughs, and is taken out.' : 'Somebody\'s bracelet slides down an arm, and it is quite loud.'}`; },
    answers: (a) => [
      { label: 'Ask now, and let the dinner spoil.', hint: `${g(a, 'Her', 'His')} opinion +10; stress +2`, run: (s) => { keepInMind(s, a, `asked ${g(a, 'her', 'him')}, at last, and listened`, 10); return fx.join(`It is nothing much. It is a loan made to ${isFreedman(s) ? 'you, in your first year in the cap' : 'your father'}, never mentioned since; and ${g(a, 'she', 'he')} does not want it back`, `${g(a, 'her', 'his')} opinion +10`, fx.stress(s, 2)); } },
      { label: 'Give something to do: the roof, and the mules.', hint: `−300 denarii; ${g(a, 'her', 'his')} opinion +5`, cost: 300, run: (s) => { keepInMind(s, a, `put ${g(a, 'her', 'him')} in charge of the roof`, 5); return fx.join('The roof is mended by the Kalends. The mules are another matter', fx.money(s, -300), `${g(a, 'her', 'his')} opinion +5`); } },
      { label: 'Say that it is late.', hint: `${g(a, 'Her', 'His')} opinion −7`, run: (s) => { keepInMind(s, a, `told ${g(a, 'her', 'him')} that it was late`, -7); return `"It is," ${g(a, 'she', 'he')} says (${g(a, 'her', 'his')} opinion −7)`; } },
    ] },
};

/** The matter before this council: the sharpest first; one heard at the last council waits its turn. */
export function councilMatter(s: GameState): { kind: string; a: Person; b?: Person } | undefined {
  const last = s.sflags.councilLast;
  const open = Object.entries(MATTERS).flatMap(([kind, m]) => { const x = m.find(s); return x ? [{ kind, a: x[0], b: x[1] }] : []; });
  return open.find((x) => x.kind !== last) ?? open[0];
}
/** Called when the council sits (engine/decisions.ts family_council). */
export function councilQuarrel(s: GameState): void {
  const m = councilMatter(s);
  if (!m) return;
  s.sflags.councilLast = m.kind;
  s.pending.push({ eventId: 'council_quarrel', ctx: { kind: m.kind, a: m.a.id, ...(m.b ? { b: m.b.id } : {}) } });
}
const of = (s: GameState, c: Ctx) => { const m = MATTERS[String(c.kind)], a = s.people[String(c.a)], b = c.b ? s.people[String(c.b)] : undefined; return m && a ? { m, a, b } : undefined; };
const answer = (i: 0 | 1 | 2): EventDef['options'][number] => ({
  label: ['Give way.', 'Put it off.', 'Rule on it.'][i],
  labelFn: (s, c) => { const x = of(s, c); return x ? x.m.answers(x.a, x.b)[i].label : 'It has passed.'; },
  hint: (s, c) => { const x = of(s, c); return x ? x.m.answers(x.a, x.b)[i].hint : 'Nothing'; },
  blocked: (s, c) => { const x = of(s, c); const cost = x?.m.answers(x.a, x.b)[i].cost ?? 0; return cost > 0 && s.player.money < cost ? `You need ${cost} denarii` : null; },
  effect: (s, c) => { const x = of(s, c)!; return x.m.answers(x.a, x.b)[i].run(s, x.a, x.b); },
});
const EV: Record<string, EventDef> = {
  council_quarrel: {
    id: 'council_quarrel', image: '🏺', title: (s, c) => of(s, c)?.m.title ?? 'The Family Council',
    valid: (s, c) => { const x = of(s, c); return !!x?.a.alive && (!c.b || !!x.b?.alive) && (c.kind !== 'feud' || !!mindOf(s, x.a).feud) && (c.kind !== 'wish' || !!wantOf(s, x.a)); },
    text: (s, c) => { const x = of(s, c)!; return x.m.text(s, x.a, x.b); },
    options: [answer(0), answer(1), answer(2)],
  },
};
Object.assign(EVENTS, EV);
