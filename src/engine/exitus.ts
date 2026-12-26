// The end of a tie. A man's life is told by the people who go out of it, and most of them went out as a line in the
// month's news. Here the death of anyone who was close to the head of the house is a scene: the man he followed as a
// youth, the young man he brought forward, the great man whose man he was, the one he owed and the one who owed him, the
// enemy he did not see buried, the wife he had put away, the tentmate of his years in the ranks. Each names what the two
// of them did together in this game (engine/una.ts), and is another scene for a man loved, a man let go cold and a man
// wronged. The kin of the house, a sworn friend and the living master already had scenes (contubernium.ts, coniunx.ts,
// tiroPatronus.ts): they are given the same memory here, and one more thing to do.
// Several deaths in a month do not come as a wall of scenes: the nearest is told, the far ones are named in it, and the
// others follow a month apart (exitusMonthly, the last thing the month does with its scenes).
// State: sflags exi_q (the dead whose scene is due), exi_wait (scenes held a month), exi_mag (the men he followed),
// exi_tent (his old tentmate) and flags exi_bondAt, exi_tentAt: all his own, and gone with him (successionKeys.ts).
import type { GameState, PendingEvent, Person } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import './contubernium';
import './coniunx';
import './rivalFuneral';
import { foesOf } from './tiroPatronus';
import { kinship } from './rivalFuneral';
import { grievanceText } from './rivalState';
import { MORE, listOf, monthsBehind, queue, readList } from './exitusState';
import { addBond, bondsWith, dissolve } from './bonds';
import { keepInMind, nameOf, steady } from './intima';
import { factionName } from './factionNames';
import { hasSlaves, inWords, seatOf } from './house';
import { herDeath } from './matresState';
import { comradeMid } from './soldierState';
import { regardOf, sharedLines, sharedWith, type Regard } from './una';
import { speech as magnusSpeech } from './magnusState';
import { told } from './told';
import { chance } from './rng';
import { inExileCamp } from './exsiliumState';
import * as fx from './effects';
import { addOpinion, addRelation, age, player, shortName, stat, yearLabel, yearsBetween } from './util';

export type Ctx = Record<string, string | number>;
const P = (s: GameState, c: Ctx): Person => s.people[String(c.pid)];
const reg = (c: Ctx): Regard => String(c.reg) as Regard;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const den = (n: number) => n.toLocaleString('en-US');
const inCity = (s: GameState) => s.player.inRome && !player(s).exiled;

// ——— one death at a time ———
const NEAR: Record<string, number> = {
  pater_lectus: 92, amicus_mortuus: 80, tiro_funeral: 70, ex_magister: 69, ex_alumnus: 66, ex_patronus: 62, contub_patron: 60, ex_uxor: 58, aemulus_dies: 51, ex_inimicus: 50, rival_funeral: 49, ex_creditor: 45, ex_debitor: 40, ex_contubernalis: 35, death_in_family: 20,
};
const KIN: Record<string, number> = { wife: 100, son: 96, daughter: 96, father: 91, mother: 91, brother: 86, sister: 86 };
/** How near the dead of this scene stood to him; 0 for a scene that is no death. */
export const nearness = (pe: PendingEvent): number => (pe.eventId === 'contub_kin' ? KIN[String(pe.ctx.rel)] ?? 85 : NEAR[pe.eventId] ?? 0);
/** Scenes held longer than this are let go: by then he has heard it and grown used to it. */
const HOLD = 5;
const deadOf = (pe: PendingEvent): string | undefined => { const id = pe.ctx.pid ?? pe.ctx.dead; return id === undefined ? undefined : String(id); };

/** At the month's end: the men he follows and his tentmate are written down, the deaths that are due take their places, and
 *  of several the nearest is told now, the far ones are named in it, and the others come a month apart. */
export function exitusMonthly(s: GameState): void {
  const me = player(s);
  if (s.gameOver || !me?.alive) return;
  if (s.sflags.tiroPatron && s.sflags.tiroOf === s.playerId) {
    const l = listOf(s, 'exi_mag');
    if (!l.includes(s.sflags.tiroPatron)) s.sflags.exi_mag = `${s.playerId}|${[...l, s.sflags.tiroPatron].join(',')}`;
  }
  tentmate(s);
  const waiting = readList(s.sflags.exi_wait), due = queue(s);
  delete s.sflags.exi_wait; delete s.sflags.exi_q;
  const now = s.stats.monthsPlayed;
  const fresh = s.pending.filter((e) => nearness(e) > 0);
  if (!waiting.length && !due.length && fresh.length < 2) return;
  const seen = new Set<string>();
  const all = [...fresh, ...due, ...waiting].filter((e) => {
    const id = deadOf(e);
    if (!EVENTS[e.eventId] || EVENTS[e.eventId].valid?.(s, e.ctx) === false || now - Number(e.ctx.held ?? now) > HOLD || (id !== undefined && seen.has(id))) return false;
    if (id !== undefined) seen.add(id);
    return true;
  });
  s.pending = s.pending.filter((e) => nearness(e) === 0);
  if (!all.length) return;
  // what waits a month is told before what is fresh, among equals
  all.sort((a, b) => nearness(b) - nearness(a) || Number(a.ctx.held ?? now) - Number(b.ctx.held ?? now));
  const [first, ...rest] = all;
  const far = rest.filter((e) => e.eventId === 'death_in_family'), later = rest.filter((e) => e.eventId !== 'death_in_family');
  const names = far.map((e) => `${String(e.ctx.name ?? '')}${e.ctx.rel ? `, your ${String(e.ctx.rel)}` : ''}`).filter((x) => x.trim());
  if (names.length && first.eventId !== 'death_in_family') first.ctx.also = names.join('; ');
  else if (names.length) later.push(...far); // two far deaths: one now, one after
  delete first.ctx.held;
  s.pending.push(first);
  if (later.length) s.sflags.exi_wait = JSON.stringify(later.map((e) => ({ eventId: e.eventId, ctx: { ...e.ctx, held: Number(e.ctx.held ?? now) } })));
}

/** The man who had the next place in the tent: written down while he serves, and dead some years after they parted. */
function tentmate(s: GameState): void {
  const sol = s.player.soldier;
  if (sol) {
    if (sol.comrades.length) { s.sflags.exi_tent = `${s.playerId}|${sol.bond >= 55 ? 1 : 0}|${sol.comrades[0]}|${sol.enlistedYear}|${s.year}`; delete s.flags.exi_tentAt; } else delete s.sflags.exi_tent;
    return;
  }
  const [me, warm, name, from, to] = (s.sflags.exi_tent ?? '').split('|');
  if (me !== s.playerId || !name) return;
  // from six to twenty years after, always the same for the same man
  s.flags.exi_tentAt ??= s.stats.monthsPlayed + 72 + Math.floor(steady(name, s.playerId, 'tent') * 168);
  if (s.stats.monthsPlayed < s.flags.exi_tentAt || !inCity(s) || s.player.command || s.pending.length) return;
  const years = Math.max(1, Math.round((72 + Math.floor(steady(name, s.playerId, 'tent') * 168) + s.stats.monthsPlayed - s.flags.exi_tentAt) / 12));
  delete s.sflags.exi_tent; delete s.flags.exi_tentAt;
  const kept = s.player.mates?.find((m) => m.n === name);
  if (kept?.gone) return; // he died with you beside him (engine/contubernales.ts): his belt does not come as news
  if (kept) kept.gone = true; // and a dead man writes no more letters
  s.pending.push({ eventId: 'ex_contubernalis', ctx: { to: s.playerId, name, years, served: from && to ? yearsBetween(Number(from), Number(to)) : 0, reg: Number(warm) ? 'loved' : 'neglected' } });
}

// ——— the words they share ———
function news(s: GameState, c: Ctx): string {
  const p = P(s, c), dead = `${shortName(p)} is dead${String(c.cause ?? '')}`;
  if (inExileCamp(s)) return `It comes up to the camp with the grain carts, a month old: ${dead}.`;
  if (player(s).exiled) return `People write to you less than they did, but somebody has written this: ${dead}.`;
  switch (seatOf(s)) {
    case 'camp': return `It comes up to the camp with the grain carts, a month old: ${dead}.`;
    case 'quarters': return `It is the third letter in the bundle from Rome, under two about money: ${dead}.`;
    case 'lodging': return `A Roman who has come by the same road brings it with him: ${dead}.`;
    default: return `${dead}.`;
  }
}
const alsoLine = (c: Ctx): string => (c.also ? ` The same month took ${String(c.also)}.` : '');
/** Paragraphs, the empty ones left out. */
export const para = (...x: string[]): string => x.map((t) => t.replace(/ {2,}/g, ' ').trim()).filter(Boolean).join('\n\n');
/** The one of his house who answers for him now: a grown son, a brother or other man who leads the house, or his widow. */
function heirOf(s: GameState, p: Person): Person | undefined {
  const kids = p.childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive && age(s, k) >= 14);
  const head = s.people[s.families[p.familyId]?.headId ?? ''];
  return kids.find((k) => k.gender === 'm' && k.id !== s.playerId) ?? (head?.alive && head.id !== p.id && head.id !== s.playerId ? head : undefined);
}
const heirWord = (s: GameState, p: Person): string => { const h = heirOf(s, p); const k = h && kinship(s, h, p)?.[0]; return h ? `his ${k ?? 'kinsman'} ${shortName(h)}` : 'his house'; };
/** His house and the man who leads it think better of him, or worse. */
function house(s: GameState, c: Ctx, rel: number, op = 0, why = ''): string {
  const p = P(s, c), h = heirOf(s, p);
  if (rel) addRelation(s, p.familyId, rel);
  if (op && h) addOpinion(h, op, why);
  return [rel ? `his house ${rel > 0 ? '+' : '−'}${Math.abs(rel)}` : '', op && h ? `${shortName(h)}'s opinion ${op > 0 ? '+' : '−'}${Math.abs(op)}` : ''].filter(Boolean).join(', ');
}
const speech = (s: GameState) => fx.checkChance(s, 'oratory', 8);
type When = (s: GameState, c: Ctx) => boolean;
interface Opt { label: string; labelFn?: (s: GameState, c: Ctx) => string; when?: When; need?: (s: GameState, c: Ctx) => string | null; hint: (s: GameState, c: Ctx) => string; effect: (s: GameState, c: Ctx) => string }
export const opt = (o: Opt): EventOption => ({
  label: o.label, hint: o.hint, effect: o.effect, ...(o.labelFn ? { labelFn: o.labelFn } : {}),
  ...(o.when ? { hidden: (s: GameState, c: Ctx) => !o.when!(s, c) } : {}),
  ...(o.when || o.need ? { blocked: (s: GameState, c: Ctx) => (o.when && !o.when(s, c) ? 'Not for this death.' : o.need?.(s, c) ?? null) } : {}),
});
const buried: When = (s, c) => inCity(s) && !Number(c.low);
const shamed: When = (s, c) => inCity(s) && !!Number(c.low);
const away: When = (s) => !inCity(s);
const is = (r: Regard): When => (_s, c) => reg(c) === r;
const live = (s: GameState, c: Ctx) => c.to === s.playerId && !!P(s, c) && !P(s, c).alive && player(s).alive;

/** Speak over him: his odds, and what it does either way. */
const speakOver = (label: string, good: string, bad: string, win: { dig: number; rel: number }): EventOption => opt({
  label, when: buried,
  hint: (s) => `Oratory check ${pct(speech(s))}: Dignitas +${win.dig}, his house +${win.rel}; otherwise Stress +3, his house +3`,
  effect: (s, c) => (chance(s, speech(s)) ? fx.join(good, fx.dignitas(s, win.dig), house(s, c, win.rel)) : fx.join(bad, fx.stress(s, 3), house(s, c, 3))),
});
const writeHome = (label: string, text: string, rel = 6): EventOption => opt({
  label, when: away, hint: () => `Stress −2; his house +${rel}`,
  effect: (s, c) => fx.join(text, fx.stress(s, -2), house(s, c, rel)),
});
/** A man who died under a sentence has no funeral; his house has a door. */
const knock: EventOption = opt({
  label: 'Go to his house by daylight, and knock.', when: shamed,
  hint: (s, c) => `His house +12, Dignitas +1; ${factionName(s, foesOf(s, P(s, c).faction))} −3`,
  effect: (s, c) => fx.join('There is no bier and no branch over the door. They look at you through the grating for some time before they draw the bolt. Two men across the street write something down', house(s, c, 12, 10, 'You came to our door when nobody came'), fx.dignitas(s, 1), fx.standing(s, foesOf(s, P(s, c).faction), -3)),
});
const pass = (label: string, text: string, rel: number): EventOption => opt({ label, hint: () => (rel ? `His house −${-rel}` : 'Nothing gained or lost'), effect: (s, c) => fx.join(text, house(s, c, rel)) });
const ownUp = (label: string): EventOption => opt({
  label, labelFn: (s, c) => (inCity(s) ? `Go to ${heirWord(s, P(s, c))}, and say that you wronged him.` : `Write to ${heirWord(s, P(s, c))}, and say that you wronged him.`), when: is('wronged'),
  need: (s, c) => (heirOf(s, P(s, c)) ? null : 'There is nobody of his house left to hear it.'),
  hint: (s, c) => `Stress −4, Dignitas −1; his house +8${heirOf(s, P(s, c)) ? `, ${shortName(heirOf(s, P(s, c))!)}'s opinion +12` : ''}`,
  effect: (s, c) => fx.join(inCity(s) ? 'You say it standing. It takes less time than you had thought, and there is nothing to do with your hands afterwards' : 'The letter goes through four drafts, and gets shorter each time', fx.stress(s, -4), fx.dignitas(s, -1), house(s, c, 8, 12, 'You owned to the wrong you did him')),
});

// ——— the master ———
const LESSON: Record<string, string> = {
  oratory: 'What you know about holding a crowd you learned from standing behind him, looking at the back of his head.',
  martial: 'He taught you to look at the feet of a line of men, and not at their faces.',
  learning: 'He taught you to read the statute to the end before you opened your mouth.',
  stewardship: 'He taught you to ask for the accounts before the wine.',
  intrigue: 'He taught you to notice who had left the room.',
};
const lesson = (p: Person): string => LESSON[(['oratory', 'martial', 'learning', 'stewardship', 'intrigue'] as const).map((k) => [k, stat(p, k)] as const).sort((a, b) => b[1] - a[1])[0][0]];
function masterRegard(s: GameState, r: Regard): string {
  const a = age(s, player(s));
  if (r === 'loved') return a >= 40 ? 'He went on calling you "my young man" when there was grey in your hair, and you never minded it.' : 'He had got into the way of turning round to see whether you were there.';
  if (r === 'wronged') return 'Men who dined with him say that he never spoke against you. When you were named, he asked for the salt.';
  return a >= 26 ? `You had been meaning to call on him. You had been meaning it for ${inWords(Math.min(30, a - 24)) } years.` : inCity(s) ? 'You had been meaning to call on him this month.' : 'You had been meaning to write to him this month.';
}
const followed = (s: GameState, p: Person): string => {
  const n = monthsBehind(s, p.id);
  return listOf(s, 'exi_mag').includes(p.id) || !n ? 'He is the man who took you down to the Forum, when your toga still had the creases of the chest in it.' : `For ${n} months, when you were young, you walked behind him to the Forum and carried whatever he handed back.`;
};
const magister: EventDef = {
  id: 'ex_magister', image: '⚱', title: () => 'The Man You Followed', valid: live,
  text: (s, c) => { const p = P(s, c); return para(news(s, c), `${followed(s, p)} ${magnusSpeech(s, p, 'taught') ?? lesson(p)}`, `${sharedLines(s, p, 2)} ${masterRegard(s, reg(c))}${alsoLine(c)}`); },
  options: [
    speakOver('Say over him what he taught you.', 'You speak after his own people, and shortly. You use one of his pauses, on purpose, in the place where he would have used it, and an old senator laughs aloud and then puts up his hand to his eyes', 'You had it by heart this morning. You say some of it. He would have made you do it again', { dig: 2, rel: 8 }),
    knock,
    writeHome('Write down what he taught you, and send it to his house.', 'It comes to a page and a half. You had thought that it would be longer, and then you see that he would have liked it so'),
    opt({ label: 'Take what he left you: his writing case.', when: (_s, c) => reg(c) === 'loved' && !Number(c.low), hint: () => 'Stress −4, Influence +1',
      effect: (s) => fx.join('It smells of cedar and lamp smoke, and one corner is worn hollow where his thumb went. You put it where you can reach it', fx.stress(s, -4), fx.influence(s, 1)) }),
    opt({ label: 'Go home by the street where he lived.', when: (s, c) => reg(c) === 'neglected' && inCity(s), hint: () => 'Stress +1; his house +3',
      effect: (s, c) => fx.join('The same doorkeeper is at the door. He knows you, after all this time, and stands up', fx.stress(s, 1), house(s, c, 3)) }),
    ownUp('Go to his son, and say that you wronged him.'),
    pass('Let the day go by like another.', 'You do a full day\'s business. Nobody says anything about it', -3),
  ],
};

// ——— the pupil ———
const alumnus: EventDef = {
  id: 'ex_alumnus', image: '⚱', title: () => 'Out of Order', valid: live,
  text: (s, c) => {
    const p = P(s, c), young = age(s, p) < age(s, player(s));
    const what = { loved: 'He had begun to use your pauses when he spoke. Other men laughed about it, and you let it be thought that you had not noticed.', neglected: 'He wrote to you every New Year. You answered some of them.', wronged: 'There was one thing that he learned from you without your meaning to teach it, and he learned it by being at the wrong end of it.' }[reg(c)];
    return para(news(s, c), young ? told('It is out of order. He was to have walked behind your bier, and here you are thinking about his.', MORE.alumnus!, c.n) : 'You taught him, though he was the older man, and neither of you ever remarked on it.', `${sharedLines(s, p, 2)} ${what}${alsoLine(c)}`);
  },
  options: [
    speakOver('Speak over him yourself.', 'You tell them the story of his first case, and how he lost it, and what he said to you on the steps. It is the right story. You can hear it being passed back to those who could not hear', 'You begin as you began his first lesson, with the voice low, and find that you cannot get it up again', { dig: 1, rel: 10 }),
    knock,
    writeHome('Write to his father, or whoever is left, and say what he was.', 'You write that he was better than his teacher at the same age. You do not write how long it took you to see it', 8),
    opt({ label: 'Pay for the stone, and have your name cut under his.', need: (s) => (s.player.money < 400 ? 'You need 400 denarii.' : null), when: (_s, c) => reg(c) !== 'wronged' && !Number(c.low), hint: () => '−400 denarii; his house +6, Dignitas +1',
      effect: (s, c) => { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} set up a stone to ${shortName(P(s, c))}, whom he had taught.`); return fx.join('The mason asks what you were to him. There is a short word for it, and it fits the line', fx.money(s, -400), house(s, c, 6), fx.dignitas(s, 1)); } }),
    opt({ label: 'Find his last letter, and answer it.', when: is('neglected'), hint: () => 'Stress −3',
      effect: (s) => fx.join('He asks whether you are well, and whether you still walk by the river in the mornings. You answer both questions, and seal it, and put it back in the box with his', fx.stress(s, -3)) }),
    ownUp('Go to his father, and say that you wronged him.'),
    pass('Say that you were sorry to hear it.', 'You say it four times that day, in the same words', -4),
  ],
};

// ——— the great man ———
const accountLine = (c: Ctx): string => (Number(c.led) > 0 ? `By the last count he owed you ${c.led}, and nobody pays the debts of a great man's friendship once he is dead.` : Number(c.led) < 0 ? `By the last count you owed him ${-Number(c.led)}, and there are other men who have seen the tablets.` : 'By the last count you and he stood even.');
const patronus: EventDef = {
  id: 'ex_patronus', image: '⚱', title: () => 'The Great Man Is Dead', valid: live,
  text: (s, c) => {
    const p = P(s, c);
    const what = { loved: 'He had a great many men, and a way of making each of them feel that he had been picked out. You knew how it was done. It worked on you all the same.', neglected: 'You were one of some hundreds. It is possible that he could not have told your face from your brother\'s, if he had not had a slave at his elbow to say the names.', wronged: 'You had let him down, and he was too large a man to say so. He had somebody else say it.' }[reg(c)];
    return para(news(s, c), `You were one of his men. ${accountLine(c)}`, `${sharedLines(s, p, 2)} ${what}`, `This morning every man who stood in his hall is working out where to stand now, and looking to see where the others do.${alsoLine(c)}`);
  },
  options: [
    opt({ label: 'Stand with his men, where you can be counted.', when: inCity, hint: (s, c) => `Dignitas +2; ${factionName(s, P(s, c).faction)} +4, ${factionName(s, foesOf(s, P(s, c).faction))} −4`,
      effect: (s, c) => fx.join('There are fewer of you than there were at any of his mornings. Those who have come look at each other with surprise, and then with something better', fx.dignitas(s, 2), fx.standing(s, P(s, c).faction, 4), fx.standing(s, foesOf(s, P(s, c).faction), -4)) }),
    opt({ label: 'Go to his heir, and ask what is still owing.', labelFn: (s, c) => (inCity(s) ? `Go to ${heirWord(s, P(s, c))}, and ask what is still owing.` : `Write to ${heirWord(s, P(s, c))}, and ask what is still owing.`), need: (s, c) => (heirOf(s, P(s, c)) ? null : 'He has left nobody to ask.'), hint: () => 'Influence −3; his house +10, and his heir\'s opinion +15',
      effect: (s, c) => fx.join('You are the only one who has come to ask that. The rest came to ask the opposite', fx.influence(s, -3), house(s, c, 10, 15, 'You came to ask what you owed, when others came to be paid')) }),
    opt({ label: 'Be ill, and hear how it went from others.', when: inCity, hint: (s, c) => `${factionName(s, P(s, c).faction)} −3, ${factionName(s, foesOf(s, P(s, c).faction))} +2`,
      effect: (s, c) => fx.join('Your doctor finds something. There is a good deal of it about among his friends, he tells you', fx.standing(s, P(s, c).faction, -3), fx.standing(s, foesOf(s, P(s, c).faction), 2)) }),
    writeHome('Write to his house, and to nobody else.', 'It is a plain letter, with nothing in it that could be read aloud against you or for you'),
    ownUp('Go to his heir, and say that you wronged him.'),
  ],
};

// ——— a debt, either way ———
const debtOf = (s: GameState, c: Ctx, k: 'gratia' | 'beneficium') => bondsWith(s, String(c.pid), k)[0];
const whyOf = (s: GameState, c: Ctx, k: 'gratia' | 'beneficium') => String(c.why ?? debtOf(s, c, k)?.why ?? '');
const silver = (s: GameState, c: Ctx): number => debtOf(s, c, 'gratia')?.sum ?? 1_500;
const creditor: EventDef = {
  id: 'ex_creditor', image: '⚱', title: () => 'What You Owed Him', valid: (s, c) => live(s, c) && !!debtOf(s, c, 'gratia'),
  text: (s, c) => {
    const p = P(s, c);
    const what = { loved: 'He never once mentioned it, and he took care that you should see him not mentioning it.', neglected: 'He had stopped waiting for you to remember it.', wronged: 'He mentioned it to other people.' }[reg(c)];
    return para(news(s, c), `You were in his debt: ${whyOf(s, c, 'gratia')}. ${what}`, `${sharedLines(s, p, 2)} ${told('A debt of that kind is in no ledger.', MORE.creditor!, c.n)} ${cap(heirWord(s, p))} may know of it, and may not.${alsoLine(c)}`);
  },
  options: [
    opt({ label: 'Go to his heir, and tell him what you owed.', labelFn: (s, c) => `${inCity(s) ? 'Go' : 'Write'} to ${heirWord(s, P(s, c))}, and tell him what you owed.`, need: (s, c) => (heirOf(s, P(s, c)) ? null : 'He has left nobody to tell.'), hint: () => 'You owe it to the heir from now on (gratia); his opinion +12, the house +8, Dignitas +1',
      effect: (s, c) => { const h = heirOf(s, P(s, c))!, b = debtOf(s, c, 'gratia'), sum = b?.sum; dissolve(s, String(c.pid), 'gratia'); addBond(s, 'gratia', h.id, 'what you owed the dead man of his house, and told him of yourself'); const n = bondsWith(s, h.id, 'gratia')[0]; if (n && sum) n.sum = (n.sum ?? 0) + sum;
        return fx.join('He had not known. You watch him learn something about his own house from a stranger, and like it', house(s, c, 8, 12, 'You told me of a debt I had never heard of'), fx.dignitas(s, 1)); } }),
    opt({ label: 'Settle it now, in silver.', need: (s, c) => (s.player.money < silver(s, c) ? `You need ${den(silver(s, c))} denarii.` : null), hint: (s, c) => `−${den(silver(s, c))} denarii; the debt is closed; his house +6`,
      effect: (s, c) => { const n = silver(s, c); dissolve(s, String(c.pid), 'gratia'); return fx.join('It is counted out on his own table. The steward writes a receipt, and does not know what to write that it is for', fx.money(s, -n), house(s, c, 6)); } }),
    opt({ label: 'Say nothing. The only other man who knew is dead.', when: (s, c) => !debtOf(s, c, 'gratia')?.sum, hint: () => '35% it is known after all: Dignitas −4, his house −10; otherwise the debt is gone, and Stress +2',
      effect: (s, c) => { dissolve(s, String(c.pid), 'gratia'); return chance(s, 0.35) ? fx.join('He had written it down, with the date. His will is read aloud, and that is read with it', fx.dignitas(s, -4), house(s, c, -10)) : fx.join('Nobody ever says a word about it. You notice that you have begun to listen for it', fx.stress(s, 2)); } }),
  ],
};
const debitor: EventDef = {
  id: 'ex_debitor', image: '⚱', title: () => 'What He Owed You', valid: (s, c) => live(s, c) && !!debtOf(s, c, 'beneficium'),
  text: (s, c) => {
    const p = P(s, c);
    const what = { loved: 'He used to tell strangers about it, and gave it a better ending than it had.', neglected: 'He paid it back for years in small things, a basket of pears, a place kept at the games, and you never told him that it was enough.', wronged: 'He had ceased to be grateful, and he had his reasons.' }[reg(c)];
    return para(news(s, c), `He was in your debt: ${whyOf(s, c, 'beneficium')}. ${what}`, `${sharedLines(s, p, 2, whyOf(s, c, 'beneficium'))} ${told('You had never thought of calling it in, or not in earnest.', MORE.debitor!, c.n)}${alsoLine(c)}`);
  },
  options: [
    opt({ label: 'Say before his house that the account is closed.', labelFn: (s) => (inCity(s) ? 'Say before his house that the account is closed.' : 'Write to his house that the account is closed.'), hint: () => 'The debt is forgiven; his house +12, Dignitas +1',
      effect: (s, c) => { dissolve(s, String(c.pid), 'beneficium'); return fx.join('There is a silence, and then one of them says that he had always been afraid of leaving it to those who came after him', house(s, c, 12, 10, 'You forgave what my house owed you'), fx.dignitas(s, 1)); } }),
    opt({ label: 'Let his heir know what he has inherited.', labelFn: (s, c) => `Let ${heirWord(s, P(s, c))} know what he has inherited.`, need: (s, c) => (heirOf(s, P(s, c)) ? null : 'He has left nobody to carry it.'), hint: () => 'The heir owes you in his place (beneficium); his opinion −5',
      effect: (s, c) => { const h = heirOf(s, P(s, c))!; dissolve(s, String(c.pid), 'beneficium'); addBond(s, 'beneficium', h.id, 'what the dead man of his house owed you'); return fx.join('He hears you out, and thanks you for telling him, and looks at the wall behind you', house(s, c, 0, -5, 'You came for what we owed before the ashes were cold')); } }),
    opt({ label: 'Go, and stand with the rest, and say nothing about it.', when: buried, hint: () => 'His house +5, Stress −1. These things find their own way to the heir', effect: (s, c) => fx.join('Someone moves up to make room for you, near the front', house(s, c, 5), fx.stress(s, -1)) }),
    ownUp('Go to his heir, and say that you wronged him.'),
  ],
};

// ——— the enemy ———
const quarrel = (s: GameState, p: Person): string => { const m = (s.rivals ?? []).find((r) => r.famId === p.familyId)?.memory.slice(-1)[0]; return m ? cap(grievanceText(s, m)) : ''; };
const inimicus: EventDef = {
  id: 'ex_inimicus', image: '⚱', title: () => 'Your Enemy Is Dead', valid: live,
  text: (s, c) => {
    const p = P(s, c), q = quarrel(s, p);
    const same = q ? sharedWith(s, p).find((x) => q.toLowerCase().includes(x.t.slice(0, 18).toLowerCase()))?.t : undefined; // the quarrel has named it
    const here = player(s).exiled ? 'He is dead at home, and you are alive here. You turn it over several times to see which of you has won.' : away(s, c) ? 'They will be carrying him out about now, and there is one man whom his people will look for in the crowd, and not find.' : Number(c.low) ? 'There will be no procession. You had always thought of a procession.' : 'You had always supposed that you would be there for it.';
    return para(news(s, c), told('For years you have known exactly what you would feel when somebody told you this. It is not that.', MORE.inimicus!, c.n), `${q ? `${q.replace(/\.$/, '')}. ` : ''}${sharedLines(s, p, 2, same)} ${here}${alsoLine(c)}`);
  },
  options: [
    opt({ label: 'Write to his house that he was worth the trouble.', labelFn: (s) => (inCity(s) ? 'Tell his house that he was worth the trouble.' : 'Write to his house that he was worth the trouble.'), hint: () => 'His house +12, and his heir\'s opinion +10',
      effect: (s, c) => fx.join('You put it very nearly in those words. It is the only praise that he would have believed from you', house(s, c, 12, 10, 'You honoured an enemy when he was dead')) }),
    opt({ label: 'Pour a good wine, and drink it by yourself.', hint: () => 'Stress −3; his house −4',
      effect: (s, c) => fx.join('It is one of the good years. Half way down the cup you catch yourself arguing with him', fx.stress(s, -3), house(s, c, -4)) }),
    opt({ label: 'Have his name struck out of your tablets, and go on.', hint: () => 'Nothing gained or lost',
      effect: () => 'It was at the head of three lists. The lists look odd without it.' }),
    ownUp('Go to his heir, and say that you wronged him.'),
  ],
};

// ——— the wife that was ———
const kidsOf = (s: GameState, p: Person): Person[] => player(s).childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive && k.motherId === p.id);
const uxor: EventDef = {
  id: 'ex_uxor', image: '⚱', title: () => 'She Was Your Wife', valid: live,
  text: (s, c) => {
    const p = P(s, c), kids = kidsOf(s, p);
    const what = { loved: 'When it was over you had gone on asking after each other, through other people, and the other people had stopped pretending not to know why.', neglected: 'You have not spoken since she took her keys off the ring. You passed her once in the street, in a litter, and each of you saw the other look away.', wronged: 'She told it to no one. You know that because no one ever told it to you.' }[reg(c)];
    return para(news(s, c), `You were married to her once${kids.length ? `, and she was the mother of ${kids.map(nameOf).join(' and ')}` : ''}. ${sharedLines(s, p, 2)}`, `${what}${alsoLine(c)}`);
  },
  options: [
    opt({ label: 'Go with the children, and walk behind her.', when: (s, c) => buried(s, c) && kidsOf(s, P(s, c)).length > 0, hint: () => 'Each of her children: opinion +8; Stress +2',
      effect: (s, c) => { const k = kidsOf(s, P(s, c)); for (const x of k) keepInMind(s, x, `walked behind ${x.gender === 'f' ? 'her' : 'his'} mother with ${x.gender === 'f' ? 'her' : 'him'}`, 8); return fx.join('Her people see you, and there is some whispering, and then her brother steps aside and lets you into the line', `${k.map(nameOf).join(' and ')}: opinion +8`, fx.stress(s, 2)); } }),
    opt({ label: 'Tell the children yourself.', labelFn: (s) => (inCity(s) ? 'Tell the children yourself, before anyone else does.' : 'Write to the children yourself, before anyone else does.'), when: (s, c) => kidsOf(s, P(s, c)).length > 0, hint: () => 'Each of her children: opinion +5; Stress +3',
      effect: (s, c) => { const k = kidsOf(s, P(s, c)); for (const x of k) keepInMind(s, x, `told ${x.gender === 'f' ? 'her' : 'him'} of ${x.gender === 'f' ? 'her' : 'his'} mother's death`, 5); return fx.join('You had meant to explain how it was between you and her. Nobody asks', `${k.map(nameOf).join(' and ')}: opinion +5`, fx.stress(s, 3)); } }),
    opt({ label: 'Send back the one thing of hers that you kept.', hint: () => 'Her house +8, Stress −2',
      effect: (s, c) => { addRelation(s, P(s, c).familyId, 8); return fx.join('It is a bronze mirror, not a good one. Her maid had asked for it at the time, and you had said that it could not be found', 'her house +8', fx.stress(s, -2)); } }),
    opt({ label: 'Say nothing, and be short with people for a week.', hint: () => 'Stress +2', effect: (s) => fx.join('The household keeps out of your way, and does not ask what it has done', fx.stress(s, 2)) }),
  ],
};

// ——— the tentmate ———
const contubernalis: EventDef = {
  id: 'ex_contubernalis', image: '⚱', title: () => 'A Soldier\'s Belt', valid: (s, c) => c.to === s.playerId && inCity(s) && !!c.name,
  text: (_s, c) => {
    const y = Number(c.years), n = String(c.name);
    const what = reg(c) === 'loved' ? 'He had told the boy that you would know what to do with it. He had told him a good many things about you, it turns out, and nearly all of them happened to somebody else in the tent.' : 'He had told the boy that you would very likely not remember him. "But he said to try," the boy says.';
    return para(`There is a boy at your door with something wrapped in sacking. It is a soldier's belt, cleaned for the occasion. ${comradeMid(n)} is dead: ${steady(n, 'how') < 0.5 ? 'the old cough, at the turn of the year' : 'he went out to see to the goats in the snow, and sat down'}.`, `He had the place next to yours in the tent. It is ${inWords(Math.min(40, y))} year${y === 1 ? '' : 's'} since you carried your own shield. ${Number(c.served) >= 2 ? 'For all the years before that' : 'While you did'} you knew the sound of his breathing better than any other sound in the world. ${what}`);
  },
  options: [
    opt({ label: 'Hang the belt in your own house, where it can be seen.', hint: () => 'Stress −3, Popularity +1', effect: (s) => fx.join('It looks like nothing at all on the wall. Every old soldier who comes to the house stops in front of it', fx.stress(s, -3), fx.popularity(s, 1)) }),
    opt({ label: 'Find the boy a place, and give him the belt to wear in it.', need: (s) => (s.player.money < 300 ? 'You need 300 denarii.' : null), hint: () => '−300 denarii; clients +2', effect: (s) => fx.join('He puts it on over his tunic there and then. It goes round him nearly twice', fx.money(s, -300), fx.clients(s, 2)) }),
    opt({ label: 'Sit the boy down, and tell him what his father was like at twenty.', hint: () => 'Stress −2, clients +1', effect: (s) => fx.join('You leave out the winter that you had meant to leave out. The boy knows about it already, and waits to see whether you will say so', fx.stress(s, -2), fx.clients(s, 1)) }),
    opt({ label: 'Thank him, and give him something for the road.', hint: () => 'Up to −10 denarii', effect: (s) => { const m = Math.min(10, Math.max(0, Math.round(s.player.money))); return m ? fx.join('He says that he did not come for that. He takes it', fx.money(s, -m)) : 'He says that he did not come for that, and that he can see how it is'; } }),
  ],
};

for (const e of [magister, alumnus, patronus, creditor, debitor, inimicus, uxor, contubernalis]) EVENTS[e.id] = e;

// ——— the scenes that were there before: the same memory, and one more thing to do ———
const she = (p: Person) => (p.gender === 'f' ? 'she' : 'he'), herp = (p: Person) => (p.gender === 'f' ? 'her' : 'his'), him = (p: Person) => (p.gender === 'f' ? 'her' : 'him');
/** What lies between him and one of his own house, as the body lies in the hall: '' for a small child. */
export function kinStory(s: GameState, p: Person, n?: number): string {
  if (age(s, p) < 7) return '';
  const r = regardOf(s, p), told = sharedLines(s, p, 2);
  const say: Record<Regard, string[]> = {
    loved: told ? [`Nobody else in the house knows what that was between the two of you.`, `${cap(she(p))} told it often, and never the same way twice.`, `You had thought that there would be more of it.`]
      : ['There was never anything between you that needed forgiving. You go through the years to make sure.', `${cap(she(p))} used to know your step on the stair, and stop what ${she(p)} was saying.`, `You find that you have been keeping things to tell ${him(p)}.`],
    neglected: [`You try to remember the last thing that you said to ${him(p)}. It was about the drains.`, `You were going to sit down with ${him(p)} when the business of the year was over.`, `It comes to you that you do not know how ${she(p)} spent ${herp(p)} afternoons.`],
    wronged: ['Neither of you ever spoke of it again, and each of you knew that the other had noticed.', `You had an answer ready for the day when ${she(p)} would bring it up.`, `${cap(she(p))} forgave it, the others tell you. They do not say when ${she(p)} told them so.`],
  };
  const l = say[r];
  return `${told} ${l[(n ?? Math.floor(steady(p.id, s.playerId, 'kin') * 3)) % l.length]}`.trim();
}
const kinOf = (s: GameState, c: Ctx): Person | undefined => { const p = P(s, c); return p && !p.exiled && age(s, p) >= 7 ? p : undefined; };
const kinRegard = (r: Regard): When => (s, c) => { const p = kinOf(s, c); return !!p && regardOf(s, p) === r; };
const houseOpinion = (s: GameState, n: number, why: string): string => {
  const near = Object.values(s.people).filter((x) => x.alive && x.familyId === s.playerFamilyId && x.id !== s.playerId && age(s, x) >= 7);
  for (const x of near) addOpinion(x, n, why);
  return near.length ? `the family: opinion +${n}` : '';
};
const KEPT = (p: Person, a: number, rel: string): string => (a < 14 ? 'a wooden horse with three legs' : rel === 'wife' ? 'the comb with the broken tooth, which she would not let you replace' : rel === 'mother' ? 'the ring of keys, which open nothing now' : rel === 'father' ? 'the stick by the door' : p.gender === 'f' ? 'a green glass bead on a string' : 'a boy\'s knife, with your initial on it as well as his');
const add = (id: string, story: (s: GameState, c: Ctx) => string, ...more: EventOption[]): void => {
  const ev = EVENTS[id], was = ev.text;
  ev.text = (s, c) => para(was(s, c), story(s, c), alsoLine(c));
  ev.options.push(...more);
};
add('contub_kin', (s, c) => { const p = kinOf(s, c); return p ? para(kinStory(s, p, c.dn === undefined ? undefined : Number(c.dn)), herDeath(s, p.id)) : ''; },
  opt({ label: 'Keep the one thing that nobody else would want.', when: kinRegard('loved'), hint: () => 'Stress −4',
    effect: (s, c) => fx.join(`It is ${KEPT(P(s, c), age(s, P(s, c)), String(c.rel))}. You carry it about for some days, and then you find a place for it`, fx.stress(s, -4)) }),
  opt({ label: 'Ask the old slaves what was said of you.', when: (s, c) => kinRegard('neglected')(s, c) && hasSlaves(s), hint: () => 'Stress +3; the living of the house: opinion +3',
    effect: (s, c) => fx.join(`They look at each other. "That you were busy," one of them says. "${cap(she(P(s, c)))} always said that you were busy." The rest of the family hear that you asked`, fx.stress(s, 3), houseOpinion(s, 3, 'You asked after the dead')) }),
  opt({ label: 'Say it aloud, before they carry the body out.', when: (s, c) => kinRegard('wronged')(s, c) && s.player.inRome, hint: () => 'Dignitas −1, Stress −5; the living of the house: opinion +4',
    effect: (s) => fx.join('You say what you did, and that it was wrong, to someone who cannot answer, in front of several who can. None of them does', fx.dignitas(s, -1), fx.stress(s, -5), houseOpinion(s, 4, 'You owned to a wrong before the dead')) }));
add('amicus_mortuus', (s, c) => {
  const p = P(s, c);
  if (!p) return '';
  // what the scene has told already is not told again
  const told = sharedLines(s, p, 3).split(/(?<=\.) /).filter((x) => !/friend|oath|sworn/i.test(x) && !String(c.kept ?? '').split(': you ')[1]?.split(' ').slice(0, 4).every((w) => x.includes(w))).slice(0, 2).join(' ');
  return `${told} ${{ loved: 'His people say that he had told them, if anything happened, to send to you first.', neglected: 'The last two times that he asked you to dinner you had something else to do, or said so.', wronged: 'There was a thing between you that was never put right. Each of you had been leaving it to the other.' }[regardOf(s, p)]}`;
}, opt({ label: 'Tell his widow that the fault was yours.', labelFn: (s) => (inCity(s) ? 'Tell his people that the fault was yours.' : 'Write to his people that the fault was yours.'), when: (s, c) => !!P(s, c) && regardOf(s, P(s, c)) === 'wronged', hint: () => 'Stress −4, Dignitas −1; his house +8',
  effect: (s, c) => fx.join('They know. He had told them that it was his', fx.stress(s, -4), fx.dignitas(s, -1), house(s, c, 8)) }));
/** What one notices beside the bier of such a man (data/magni.ts); Flaminius had none. */
const atBier = (s: GameState, p: Person): string | undefined => (regardOf(s, p) === 'wronged' || (p.nomen === 'Flaminius' && p.deathYear === -217) ? undefined : magnusSpeech(s, p, 'grave'));
add('tiro_funeral', (s, c) => { const p = P(s, c); return p ? `${magnusSpeech(s, p, 'taught') ?? lesson(p)} ${sharedLines(s, p, 1)} ${atBier(s, p) ?? masterRegard(s, regardOf(s, p))}` : ''; });
add('death_in_family', (s, c) => (c.rel === 'mother' ? herDeath(s, String(c.dead ?? '')) : ''));
add('rival_funeral', () => '');
