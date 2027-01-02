// A prisoner's days (R893). Between the half-yearly scenes of a captivity (engine/captivitas.ts) there was nothing that he could
// do at all, for as long as two years. Now he can win the man who guards him, learn what they say when they think that he does
// not follow, keep his strength, look after the others, talk his price down, and choose his own night to go. What he has made
// ready is added to the odds of an escape, his own or the scene's, until he tries.
import { ACTIONS } from './actions';
import { CAPT, captorOf, comeHome, escapeOdds } from './captivitas';
import { isCaptive } from './captiveState';
import { absMonth } from './courts';
import * as fx from './effects';
import type { Way } from './papilio';
import { clamp } from './rng';
import type { GameState, StatKey } from './types';

/** The most that his preparations are worth, in hundredths; what he must have before he can go by himself; months between two tries. */
export const CELLA = { most: 30, ready: 10, wait: 4, cut: 0.12, least: 0.4 } as const;
const edge = (s: GameState): number => s.flags.captEdge ?? 0;
const sure = (s: GameState, n: number): string => { const was = edge(s); s.flags.captEdge = clamp(was + n, 0, CELLA.most); const d = s.flags.captEdge - was; return d ? `the odds of an escape ${d > 0 ? '+' : '−'}${Math.abs(d)}%` : ''; };
const odds = (s: GameState, k: StatKey, d: number): number => clamp(fx.checkChance(s, k, d), 0.1, 0.95);
const price = (s: GameState): number => s.flags.captPrice ?? 0;
const floor = (s: GameState): number => Math.round(captorOf(s.sflags.capt).price * CELLA.least);

interface Deed { id: string; name: string; k?: StatKey; d?: number; gives: (s: GameState) => string; cost?: string; shown?: (s: GameState) => boolean; why?: (s: GameState) => string | undefined; yes: readonly string[]; no?: readonly string[]; run: (s: GameState, ok: boolean) => string[] }
const DEEDS: readonly Deed[] = [
  { id: 'guard', name: 'Make a friend of the guard', k: 'oratory', d: 5, gives: () => 'the odds of an escape +5%', cost: 'if he will not have it, stress +2',
    yes: ['He shows you a bone with some marks on it. It is his son, he says: that is how tall he was. He leaves the door to the yard on the latch in the evenings after that', 'You teach him the game with the three stones. He cheats, and you let him', 'He has a bad tooth, and you sit up with him. In the morning he tells you which of the others is the one to look out for'],
    no: ['He puts his spear through your dinner', 'He talks for an hour. You do not know about what, and you have nodded in the wrong place'], run: (s, ok) => (ok ? [sure(s, 5)] : [fx.stress(s, 2)]) },
  { id: 'tongue', name: 'Learn what they are saying', k: 'learning', d: 5, gives: () => 'the odds of an escape +4%, stress −1',
    yes: ['It is the word for "water" that you had been calling the cook', 'You have "horse", and "tomorrow", and "the fat one". The fat one is you', 'They talk about the road to the coast, and who has it on which night. You go on scraping your bowl'],
    no: ['They all stop when you come near', 'There are four words for "come here", and you get the wrong one'], run: (s, ok) => (ok ? [sure(s, 4), fx.stress(s, -1)] : []) },
  { id: 'strength', name: 'Keep your strength up', gives: () => 'health +3, the odds of an escape +1%',
    yes: ['You walk up and down, in six paces, a thousand times a day. They come to watch, and after a week they stop', 'You lift the water-trough in the mornings, when nobody is about. You put it down again very gently', 'You eat what there is, and do not look at it'], run: (s) => [fx.health(s, 3), sure(s, 1)] },
  { id: 'others', name: 'Look after the others', k: 'stewardship', d: 4, gives: () => 'stress −5, dignitas +1: they will speak of it at home', cost: 'if it goes badly, health −2',
    yes: ['There are eleven of you, and nine blankets. You work it out, by nights, with a knotted string', 'The boy from Capua has stopped eating. You tell him that it is an order, and he salutes, and eats', 'You have them shave. It is done with a piece of pot. It makes a great difference'],
    no: ['There is a fight over a blanket, and you are in the middle of it'], run: (s, ok) => (ok ? [fx.stress(s, -5), fx.dignitas(s, 1)] : [fx.health(s, -2)]) },
  { id: 'price', name: 'Talk your price down', k: 'intrigue', d: 6, gives: (s) => `your ransom falls by ${Math.round(price(s) * CELLA.cut).toLocaleString('en-US')} denarii, from ${price(s).toLocaleString('en-US')}`, cost: 'if they do not believe you, stress +3',
    shown: (s) => price(s) > floor(s), yes: ['You have a bad cough whenever they come to look at you. They come down a little, in case', 'You tell them about your debts. You have a gift for it', 'You ask to be taken back to the other camp, where they had valued you properly'],
    no: ['They ask why a poor man has such good teeth', 'They have been talking to your servant'], run: (s, ok) => { if (!ok) return [fx.stress(s, 3)]; const was = price(s); s.flags.captPrice = Math.max(floor(s), Math.round(was * (1 - CELLA.cut))); return [`your ransom is ${s.flags.captPrice.toLocaleString('en-US')} denarii now`]; } },
];
/** What he may do with the month, for his page and for the picker. */
export function cellaWays(s: GameState): Way[] {
  if (!isCaptive(s)) return [];
  const at = absMonth(s), last = CELLA.wait - (at - (s.flags.captTryAt ?? -1e9)), list: Way[] = DEEDS.filter((d) => d.shown?.(s) ?? true).map((d) => ({
    id: d.id, name: d.name, p: d.k ? odds(s, d.k, d.d ?? 5) : 1, stat: d.k, gives: d.gives(s), cost: d.cost ?? '', why: s.flags[`captD_${d.id}`] === at ? 'Done this month' : d.why?.(s) }));
  // a man of Cannae in Hannibal's camp has his own story (engine/arcCannae.ts), and it has its own way out
  if (s.sflags.capt) list.push({ id: 'go', name: 'Go tonight', p: escapeOdds(s), gives: `you are on Roman ground, and free: dignitas +${CAPT.escapeDig}, popularity +${CAPT.escapePop}`, cost: `if you are caught, health −${Math.abs(CAPT.escapeFailHealth)}, stress +${Math.abs(CAPT.escapeFailStress)}, and all that you had made ready is lost`,
    why: edge(s) < CELLA.ready ? `You are not ready: what you have done is worth ${edge(s)}%, and you want ${CELLA.ready}%` : last > 0 ? `They are watching you: in ${last} month${last === 1 ? '' : 's'}` : undefined });
  return list;
}
export const cellaEdge = edge;
ACTIONS.push({
  id: 'capt_day', name: 'A Prisoner\'s Day', category: 'self',
  desc: 'You are somebody\'s prisoner, and the days are long. There are things that a man can do with them: win the guard, learn the language, keep his strength, and choose his night.',
  visible: isCaptive,
  blocked: (s) => (cellaWays(s).some((w) => !w.why) ? null : 'There is nothing more that you can do this month.'),
  arg: { kind: 'route', label: 'What will you do?', options: (s) => cellaWays(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.why ? `${w.why}. ` : ''}${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${w.gives}${w.cost ? `; ${w.cost}` : ''}`, disabled: w.why })) },
  odds: (s, id) => cellaWays(s).find((w) => w.id === id)?.p ?? 1,
  run: (s, id) => {
    const at = absMonth(s);
    if (id === 'go') {
      const p = escapeOdds(s); s.flags.captTryAt = at; delete s.flags.captEdge;
      if (fx.roll(s, p)) return fx.join('You have chosen the night, and it is a good one: there is a wedding. You walk by the stars, and lie up by day, and one morning there is a milestone, and you can read it', comeHome(s, 'escape'));
      s.flags.captTries = (s.flags.captTries ?? 0) + 1;
      return fx.join('You get as far as the river. They have been there before you, and they have a fire going, and are quite friendly until you are back inside', fx.health(s, CAPT.escapeFailHealth), fx.stress(s, CAPT.escapeFailStress));
    }
    const d = DEEDS.find((x) => x.id === id && (x.shown?.(s) ?? true)) ?? DEEDS.find((x) => s.flags[`captD_${x.id}`] !== at && (x.shown?.(s) ?? true)) ?? DEEDS[2], n = s.flags[`captN_${d.id}`] ?? 0;
    s.flags[`captD_${d.id}`] = at; s.flags[`captN_${d.id}`] = n + 1;
    const ok = !d.k || fx.roll(s, odds(s, d.k, d.d ?? 5)), words = ok || !d.no ? d.yes : d.no;
    return fx.join(words[n % words.length], ...d.run(s, ok).filter(Boolean));
  },
});
