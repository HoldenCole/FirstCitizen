// A plain man's street (R893). Lives played by script showed that a man with no money and no name had almost nothing of his own
// to do: most of what stood open to him was a gentleman's. Now there are days' work, three offered each month and others the
// month after; the street learns his name, and the better it is known the more he may ask, and asking takes nothing from it;
// and there are things that happen only to people who live up four flights. The words are data/plebs.ts.
import { DAYS, STREET, type Day, type StreetCase, type StreetPick } from '../data/plebs';
import { ACTIONS } from './actions';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { lot, NAMES } from './origoState';
import type { Way } from './papilio';
import { clamp } from './rng';
import { told, type Pick } from './scenae';
import type { GameState, StatKey } from './types';
import { age, netWorth, player, rankOf, stat } from './util';

/** He is a plain man of the street while he has less than `worth`, no rank, and a name that only his own street knows. `offered`
 *  days' work a month; `name` for a day well done; `learn` good days of one sort teach a point, up to `to`. */
export const PLB = { worth: 9_000, dignitas: 40, offered: 3, name: 3, learn: 5, to: 12, gap: 3, often: 3, scenes: 9 } as const;
const now = absMonth;
/** What the street thinks of him, 0–100. */
export const streetName = (s: GameState): number => clamp(s.flags.plb_name ?? 0, 0, 100);
const gain = (s: GameState, n: number): string => { const was = streetName(s); s.flags.plb_name = clamp(was + n, 0, 100); const d = streetName(s) - was; return d ? `your name in the street ${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''; };
/** A grown man at home in Rome, in nobody's service, with little money and no rank. */
export function plain(s: GameState): boolean {
  const pc = player(s), p = s.player;
  return !s.gameOver && !!pc?.alive && age(s, pc) >= 16 && !isWard(s) && !p.aide && p.inRome && !pc.exiled && !isCaptive(s) && !p.soldier && !p.post && !p.staffPost && !p.command
    && !pc.senator && !s.flags.equestrian && !pc.currentOffice && rankOf(s, pc) === 0 && s.princepsId !== s.playerId && pc.dignitas < PLB.dignitas && netWorth(s) < PLB.worth;
}
const odds = (s: GameState, k: StatKey, d: number): number => clamp(fx.checkChance(s, k, d), 0.1, 0.95);

// ————————————————— A day's work —————————————————
/** Any man can do it, more or less, and he does it better each time. */
const EASY = 0.2, KNACK = 0.03, KNACKS = 5;
const dayOdds = (s: GameState, d: Day): number => clamp(odds(s, d.k, d.d) + EASY + KNACK * Math.min(KNACKS, s.flags[`plb_n_${d.id}`] ?? 0), 0.2, 0.95);
/** The three offered this month: the same all month, and not those of last month. */
export function daysNow(s: GameState): Day[] {
  const deal = (at: number): Day[] => DAYS.filter((d) => !d.months || d.months.includes(((at % 12) + 12) % 12)).sort((a, b) => lot(s.seed, `${a.id}${at}`) - lot(s.seed, `${b.id}${at}`));
  const at = now(s), old = new Set(deal(at - 1).slice(0, PLB.offered).map((d) => d.id));
  return deal(at).filter((d) => !old.has(d.id)).slice(0, PLB.offered);
}
const payOf = (s: GameState, d: Day): number => Math.round(d.pay * (1 + streetName(s) / 100));
/** The days' work of this month, for his page and for the picker. */
export const dayWays = (s: GameState): Way[] => daysNow(s).map((d) => ({ id: d.id, name: d.name, stat: d.k, p: dayOdds(s, d), gives: `${payOf(s, d)} denarii, name +${PLB.name}`, cost: `${d.hurt ? `health −${d.hurt}; ` : ''}if it goes badly, a quarter of the pay and name +1`, why: s.flags[`plb_d_${d.id}`] === now(s) ? 'Done this month' : undefined }));
ACTIONS.push({
  id: 'plebs_day', name: 'Find a Day\'s Work', category: 'trade',
  desc: 'There is always somebody who wants a thing carried, copied, counted or shouted. It is not the same work every month. It pays, and the street gets to know you, and a man gets better at what he does often.',
  visible: plain,
  blocked: (s) => (dayWays(s).some((w) => !w.why) ? null : 'You have done all the work that there is this month.'),
  arg: { kind: 'route', label: 'What work?', options: (s) => dayWays(s).map((w) => ({ value: w.id, label: w.name, detail: `${Math.round(w.p * 100)}%: ${w.gives}${w.cost ? `; ${w.cost}` : ''}`, disabled: w.why })) },
  odds: (s, id) => dayWays(s).find((w) => w.id === id)?.p ?? dayWays(s)[0]?.p ?? 0.5,
  run: (s, id) => {
    const d = daysNow(s).find((x) => x.id === id) ?? daysNow(s).find((x) => s.flags[`plb_d_${x.id}`] !== now(s)) ?? daysNow(s)[0], n = s.flags[`plb_n_${d.id}`] ?? 0;
    const p = dayOdds(s, d);
    s.flags[`plb_d_${d.id}`] = now(s); s.flags[`plb_n_${d.id}`] = n + 1;
    const hurt = d.hurt ? fx.health(s, -d.hurt) : '', from = lot(s.seed, d.id);
    if (!fx.roll(s, p)) return fx.join(d.bad[(from + n) % d.bad.length], fx.money(s, Math.round(payOf(s, d) / 4)), hurt, gain(s, 1));
    const k = `plb_s_${d.k}`, good = (s.flags[k] = (s.flags[k] ?? 0) + 1);
    return fx.join(d.then[(from + n) % d.then.length], fx.money(s, payOf(s, d)), hurt, gain(s, PLB.name), good % PLB.learn === 0 && stat(player(s), d.k) < PLB.to ? `you have got better at it: ${fx.improve(s, d.k)}` : '');
  },
});

// ————————————————— What the street will do for him —————————————————
interface Ask { id: string; need: number; name: string; gives: (s: GameState) => string; p?: (s: GameState) => number; /** months before it can be asked again; 0 for once in a life */ wait: number; why?: (s: GameState) => string | undefined; run: (s: GameState) => string }
const MASTER = 0.15, HOUSE = 45, SHOP = 'workshop';
const caesars = (s: GameState): boolean => s.era === 'principate' || s.year >= -26;
const voteOdds = (s: GameState): number => clamp(MASTER + streetName(s) / 100 + (stat(player(s), 'oratory') - 6) * 0.02, 0.2, 0.95);
export const ASKS: readonly Ask[] = [
  { id: 'slate', need: 10, name: 'Eat on the slate at the cook-shop', wait: 6, gives: () => 'a month of dinners: +25 denarii saved, stress −4, health +2',
    run: (s) => fx.join('He wipes the slate with his sleeve and writes you at the top. There is a stool that is more or less yours', fx.money(s, 25), fx.stress(s, -4), fx.health(s, 2)) },
  { id: 'lads', need: 20, name: 'Ask the lads to walk with you', wait: 9, gives: () => 'popularity +4, influence +2: a man with eight behind him is somebody',
    run: (s) => fx.join('There are eight of them, and they have combed their hair. You go down to the Forum and back, for no reason at all, and people get out of the way', fx.popularity(s, 4), fx.influence(s, 2)) },
  { id: 'landlord', need: 30, name: 'Speak to the landlord for the whole stair', wait: 12, p: (s) => odds(s, 'oratory', 5), gives: () => '60 denarii off the year\'s rent, and your name +5; if he will not, stress +4',
    run: (s) => (fx.roll(s, odds(s, 'oratory', 5)) ? fx.join('You have a list. He had thought that you would shout, and he has no answer ready for a list', fx.money(s, 60), gain(s, 5)) : fx.join('He hears you to the end. Then he reminds you whose stairs you are standing on', fx.stress(s, 4))) },
  { id: 'master', need: 40, name: 'Stand for master of the guild', wait: 0, p: voteOdds, gives: () => 'dignitas +5, clients +2, and 10 denarii a month from the chest; if they choose another, you may try again in a year',
    run: (s) => { if (!fx.roll(s, voteOdds(s))) { s.flags.plb_a_master = now(s) - 1; s.flags.plb_lost = now(s); return fx.join('They vote with beans in a jar. It is the cobbler, by three', fx.stress(s, 3)); } s.flags.plb_master = now(s); return fx.join('They vote with beans in a jar, and it comes up white, and white, and white. You have the key of the chest, and the good chair, and the first cut of the pig', fx.dignitas(s, 5), fx.clients(s, 2)); } },
  { id: 'crowd', need: 50, name: 'Bring the street to a great man\'s door', wait: 12, gives: () => '150 denarii, influence +4, popularity +2',
    run: (s) => fx.join(caesars(s) ? 'He has a case on, and he would like it to look as if somebody cared. You bring him two hundred people who do. He asks your name, and has it written down' : 'He is standing for something, and he would like to be seen home. You see him home, with two hundred people and torches. He asks your name, and has it written down', fx.money(s, 150), fx.influence(s, 4), fx.popularity(s, 2)) },
  { id: 'house', need: 60, name: 'Be taken on by a great house', wait: 0, gives: () => `${HOUSE} denarii every month while you are a plain man in Rome: you are its eyes in the street`,
    run: (s) => { s.flags.plb_house = now(s); return fx.join(`The steward gives you a cup of something, and explains what they want. They want to know things. You are to come on the first of the month, by the side door. ${HOUSE} denarii a month`, fx.influence(s, 2)); } },
  { id: 'forum', need: 75, name: 'Let them carry you to the Forum', wait: 0, gives: () => 'dignitas +10, popularity +10, clients +5: after this it is not only the street that knows you',
    run: (s) => fx.join('They come up all four flights to fetch you, and they will not hear of your walking. You see the whole city from up there. A man in a litter asks who that is, and is told, and has to be told again, as he had not believed it', fx.dignitas(s, 10), fx.popularity(s, 10), fx.clients(s, 5)) },
  { id: 'shop', need: 90, name: 'Let the street set you up in a shop', wait: 0, gives: () => 'a shop of your own, with a shutter and a sign',
    run: (s) => { s.player.properties.push({ id: `pr${s.nextId++}`, type: SHOP, name: '', condition: 85, boughtYear: s.year }); return fx.join('It is a wide place, and it was the button-seller\'s, and they have all put in something: the fuller, and the baker, and the woman with the hen. The sign is new. Your name is on it, and it is spelled right', 'you have a shop (Estates)', fx.dignitas(s, 2)); } },
];
const left = (s: GameState, a: Ask): string | undefined => {
  const at = s.flags[`plb_a_${a.id}`];
  if (a.id === 'master' && s.flags.plb_master === undefined) { const n = 12 - (now(s) - (s.flags.plb_lost ?? -1e9)); return n > 0 ? `They have just chosen: in ${n} months` : undefined; }
  if (at === undefined) return undefined;
  if (!a.wait) return 'Done';
  const n = a.wait - (now(s) - at); return n > 0 ? `Not for another ${n} month${n === 1 ? '' : 's'}` : undefined;
};
/** What he can ask of his street: what he has had for good is left out, and only the next two that he has not the name for are shown. */
export function askWays(s: GameState): Way[] {
  const all = ASKS.filter((a) => left(s, a) !== 'Done'), have = all.filter((a) => streetName(s) >= a.need), next = all.filter((a) => streetName(s) < a.need).slice(0, 2);
  return [...have, ...next].map((a) => ({ id: a.id, name: a.name, p: a.p?.(s) ?? 1, gives: a.gives(s), cost: '', why: streetName(s) < a.need ? `It wants a name of ${a.need}: you have ${streetName(s)}` : left(s, a) ?? a.why?.(s) }));
}
ACTIONS.push({
  id: 'plebs_ask', name: 'Ask Something of Your Street', category: 'social',
  desc: 'A man whom the street knows can ask things of it. The better it knows him, the more he may ask, and asking takes nothing away.',
  descNow: (s) => `Your name in the street stands at ${streetName(s)} of 100. The better it knows you, the more you may ask, and asking takes nothing away.`,
  visible: plain,
  blocked: (s) => (askWays(s).some((w) => !w.why) ? null : 'There is nothing that you could ask for now.'),
  arg: { kind: 'route', label: 'What will you ask?', options: (s) => askWays(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.why ? `${w.why}. ` : ''}${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${w.gives}`, disabled: w.why })) },
  run: (s, id) => { const a = ASKS.find((x) => x.id === id) ?? ASKS.find((x) => !askWays(s).find((w) => w.id === x.id)?.why) ?? ASKS[0]; s.flags[`plb_a_${a.id}`] = now(s); return a.run(s); },
});

// ————————————————— What happens on the stairs —————————————————
const also = (n?: number): string | undefined => (n ? `your name in the street ${n > 0 ? '+' : '−'}${Math.abs(n)}` : undefined);
const picks = (s: GameState, w: StreetCase): Pick[] => w.opts.map((o: StreetPick) => ({
  say: o.say, then: o.then, g: o.g, also: also(o.name), ...(o.k ? { p: odds(s, o.k, o.d ?? 5), bad: o.bad ?? '', bg: o.bg, alsoBad: also(o.bname) } : {}),
}));
for (const w of STREET) {
  const id = `plb_${w.id}`;
  EVENTS[id] = told({ id, image: w.image, title: () => w.title, valid: plain }, {
    beat: (s) => ({ text: w.text, opts: picks(s, w) }), acts: 1,
    then: (s, _c, i, _x, out, ok) => { const o = w.opts[i], n = ok ? o.name : o.bname, t = n ? gain(s, n) : ''; return t ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${t.replace(/^./, (x) => x.toUpperCase())}.` : out; },
  });
}
const fits = (s: GameState, w: StreetCase): boolean => s.flags[`plb_c_${w.id}`] === undefined
  && (!w.when || (w.when === 'winter' ? s.month >= 10 || s.month <= 1 : w.when === 'summer' ? s.month >= 5 && s.month <= 8 : w.when === 'wife' ? !!player(s).spouseId : w.when === 'empire' ? caesars(s) : !caesars(s)));
/** The street's own months: a scene now and then (nine of the sixteen in a life, so that no two lives have the same), and what he is paid. */
export function plebsMonthly(s: GameState): void {
  if (!plain(s)) return;
  if (s.flags.plb_house !== undefined) fx.money(s, HOUSE);
  if (s.flags.plb_master !== undefined) fx.money(s, 10);
  if (streetName(s) > 0 && s.month === 0) s.flags.plb_name = Math.max(0, streetName(s) - 2);
  const at = now(s);
  if (s.flags.plb_at === undefined) { s.flags.plb_at = at - 1; return; }
  if (s.pending.length || (s.flags.plb_told ?? 0) >= PLB.scenes || at - s.flags.plb_at < PLB.gap + (lot(s.seed, `plb${s.flags.plb_at}`) % PLB.often)) return;
  const w = STREET.filter((x) => fits(s, x)).sort((a, b) => lot(s.seed, a.id) - lot(s.seed, b.id))[0];
  if (!w) return;
  s.flags.plb_at = at; s.flags.plb_told = (s.flags.plb_told ?? 0) + 1; s.flags[`plb_c_${w.id}`] = at;
  s.pending.push({ eventId: `plb_${w.id}`, ctx: {} });
}
/** What he is good at by now, for his page: the work that will teach him a point next. */
export const nearly = (s: GameState): string | undefined => {
  const k = (Object.keys(NAMES) as StatKey[]).filter((x) => (s.flags[`plb_s_${x}`] ?? 0) % PLB.learn === PLB.learn - 1 && stat(player(s), x) < PLB.to)[0];
  return k ? NAMES[k] : undefined;
};
