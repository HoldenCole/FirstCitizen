// The temper you were born with, at work in the scenes (the review's change 2). One small layer over the events, laid on
// once they are all registered (engine/game.ts): a choice that goes against your nature costs stress and one that goes with
// it gives a little back; a few are beyond a man of that temper; some are open to him alone; and the scene is told to him in
// a line of its own. The tables are data/natureRules.ts; the acts also tell your wife, your grown child and your sworn
// friend what to think of the great choices of your life (engine/intima.ts).
import { ritesShut } from './riteLaw';
import type { GameState, Person } from './types';
import { TRAITS } from '../data/traits';
import { ACTS, BARS, COLOUR, STANCE, type Act } from '../data/natureRules';
import { CITY_NOTE, TONE_STANCE } from '../data/natureRome';
import { EVENTS, type EventOption } from './events';
import { bestFriend, childrenNow, keepInMind, nameOf, wifeNow } from './intima';
import { age, player, shortName } from './util';
import { isChristian } from './religionState';
import { tellIndex, untold } from './told';
import { GRIEF, GRIEF_SCENE, NATURE_WAYS } from '../data/natureWords';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const has = (s: GameState, t: string) => player(s).traits.includes(t);

/** How the act sits with this temper: the trait at work and the stress it costs (or saves). The heavier wins. */
export function stanceOf(traits: string[], act: Act | undefined): { trait: string; stress: number } | undefined {
  if (!act) return undefined;
  const rows = traits.filter((t) => STANCE[act][t] !== undefined).map((t) => ({ trait: t, stress: STANCE[act][t] }));
  return rows.sort((a, b) => Math.abs(b.stress) - Math.abs(a.stress))[0];
}
/** How a tone of voice sits with him: frank words with an honest man, sly ones with a liar (engine/sermo.ts). */
export function stanceOfTone(s: GameState, tone: string | undefined): { trait: string; name: string; stress: number } | undefined {
  const row = tone ? TONE_STANCE[tone] : undefined;
  const x = row && player(s).traits.filter((t) => row[t] !== undefined).map((t) => ({ trait: t, name: TRAITS[t]?.name ?? t, stress: row[t] })).sort((a, b) => Math.abs(b.stress) - Math.abs(a.stress))[0];
  return x || undefined;
}
/** A few choices already weigh a trait in their own words (events.ts): the layer does not count it twice. */
const OWN: Record<string, string[]> = { 'bribe_offer:1': ['honest'], 'omen:0': ['pious'], 'omen:2': ['pious'], 'vestal_scandal:0': ['pious'] };
const at = (s: GameState, id: string, i: number) => {
  const own = OWN[`${id}:${i}`];
  return stanceOf(own ? player(s).traits.filter((t) => !own.includes(t)) : player(s).traits, ACTS[id]?.[i]);
};

const NOTE: Partial<Record<Act, [against: string, along: string]>> = {
  ...CITY_NOTE,
  gold: ['You keep the money where you will not have to look at it', 'It sits very comfortably in the strongbox'],
  refuseGold: ['You think about that money for a week', 'You sleep well'],
  gift: ['You do the sum again in bed, and it is still gone', 'You have always liked an empty purse better than a full one'],
  stingy: ['You cross the street, for some days, to avoid being thanked for nothing', 'You feel the weight of the purse, and are easy'],
  mercy: ['You have let it go, and it has not let you go', 'It cost you nothing, and you wonder why other men find it hard'],
  cruel: ['You had not known that you had it in you, and wish you still did not', 'It does you good, which you keep to yourself'],
  brave: ['Your hands do not stop shaking until evening', 'You have not felt so well in months'],
  flight: ['You go over it at night, and in the night you stay', 'You are alive, and see nothing wrong in it'],
  lie: ['The words stay in your mouth like a bad oyster', 'You almost believe it yourself'],
  truth: ['You feel undressed', 'It is said, and you are lighter for it'],
  impious: ['You wake before dawn, and listen to the house', 'No thunder comes. You had not expected any'],
  devout: ['You feel a fool with your head covered', 'You come away quiet'],
  climb: ['You never wanted it this much. You are not sure that you want it now', 'It is what you were made for'],
  yield: ['You smile at everyone all day, and break a stool at night', 'You find that you can do without it'],
  toil: ['You are tired in places you had forgotten', 'There is nothing like a long day'],
  idle: ['You find small jobs about the house until it is dark', 'You were always good at letting things be'],
  anger: ['You are ashamed of your own voice', 'It is out, and you feel clean'],
  swallow: ['You have swallowed it, and it sits there', 'It slides off you'],
  faithless: ['You know what you are now, and knew it before', 'He will find someone else. People do'],
  faithful: ['You ask yourself for days what you thought you would gain', 'There was never any question of it'],
};
/** Where the act's own words do not fit the scene: a Christian prays bareheaded, and the man who takes back the child he once
 *  put out cannot say that he never thought of doing otherwise. */
const NOTE_AT: Record<string, [string, string]> = {
  'expositio_reditus:0': ['You ask yourself for days what you thought you would gain', 'You sleep that night, which you have not always done'],
};
const ways = (s: GameState, id: string, i: number, act: Act, against: boolean): string[] => {
  const n = against ? 0 : 1, first = NOTE_AT[`${id}:${i}`] ?? (act === 'devout' && isChristian(s) ? ['You feel a fool on your knees', NOTE.devout![1]] : NOTE[act]!);
  return [first[n], ...(NOTE_AT[`${id}:${i}`] || (act === 'devout' && isChristian(s)) ? [] : NATURE_WAYS[act]?.[against ? 'against' : 'along'] ?? [])].filter((x, k, l) => l.indexOf(x) === k);
};
/** Months between two remarks of this kind: a man does not take his own pulse at every step. The number is always given. */
export const NOTE_EVERY = 12;
/** Somebody of his has died within the season: no remarks. */
const bereaved = (s: GameState): boolean => (s.flags.natureGrief ?? 0) > s.stats.monthsPlayed || s.pending.some((p) => /^(death_|succession|exitus|last_words)/.test(p.eventId));
/** The line he says to himself about it, or '' when he has said one this year or the scene has the dead in it. */
function words(s: GameState, id: string, i: number, act: Act, stress: number, scene: string, out: string): string {
  if (GRIEF_SCENE.test(scene) || GRIEF.test(out)) { s.flags.natureGrief = s.stats.monthsPlayed + 3; return ''; }
  if (bereaved(s) || s.flags.natureSaid !== undefined && s.stats.monthsPlayed - s.flags.natureSaid < NOTE_EVERY) return '';
  s.flags.natureSaid = s.stats.monthsPlayed;
  const key = `n_${act}${stress > 0 ? 'X' : ''}`, list = ways(s, id, i, act, stress > 0);
  // the first wording first, to a reader who has not met it in this game or another
  const l = list[tellIndex(s, key, untold(s, key, [0]).length && !((s.heard?.[key] ?? 0) & 1) ? [0] : list.map((_x, n) => n))];
  return l;
}
const traitName = (t: string) => TRAITS[t]?.name ?? t;
/** The hint's own words for it: "against your nature (Honest): stress +7". */
export const natureHint = (x: { trait: string; stress: number }): string => (x.stress > 0 ? `against your nature (${traitName(x.trait)}): stress +${x.stress}` : `in your nature (${traitName(x.trait)}): stress −${-x.stress}`);

/** The choice's own stress and its nature's, said once with the sum: "+5 Stress" and "+6 Stress" in one line read as a slip. */
const OWN_STRESS = /(^|, |; |\. )([+−])(\d+) Stress(?=[,.;]|$)/g;
export function oneStress(out: string, more: string): [string, string] {
  const b = /^([+−])(\d+) Stress$/.exec(more), own = [...out.matchAll(OWN_STRESS)];
  if (!b || own.length !== 1) return [out, more];
  const a = own[0], sum = Number(a[3]) * (a[2] === '+' ? 1 : -1) + Number(b[2]) * (b[1] === '+' ? 1 : -1), i = a.index!, rest = out.slice(i + a[0].length);
  const left = `${out.slice(0, i)}${a[1] === '. ' ? '.' : ''}${i || a[1] === '. ' ? rest : rest.replace(/^[,;.]\s*/, '')}`;
  return [left.trim(), sum ? `${sum > 0 ? '+' : '−'}${Math.abs(sum)} Stress` : 'Stress unchanged'];
}
/** The same in the hint, before the choice: "stress +11, more because it is against your nature (Ambitious)". */
export function oneStressHint(hint: string, x: { trait: string; stress: number }): string {
  const own = [...hint.matchAll(/(^|[;,] )stress ([+−])(\d+)(?=[;,.]|$)/gi)];
  if (own.length !== 1 || /otherwise|%|\bif\b|\bor\b/i.test(hint)) return [hint, natureHint(x)].filter(Boolean).join('; ');
  const a = own[0], had = Number(a[3]) * (a[2] === '+' ? 1 : -1), sum = had + x.stress, i = a.index!;
  const left = (hint.slice(0, i) + (i ? hint.slice(i + a[0].length) : hint.slice(a[0].length).replace(/^[;,.]\s*/, ''))).trim();
  const kind = x.stress > 0 ? 'against' : 'in';
  return [left, `${sum ? `stress ${sum > 0 ? '+' : '−'}${Math.abs(sum)}` : 'stress unchanged'}, ${Math.sign(had) === Math.sign(x.stress) ? 'more ' : had > 0 ? 'less ' : ''}because it is ${kind} your nature (${traitName(x.trait)})`].filter(Boolean).join('; ');
}

/** The trait at work on an option, for the mark beside it: which, and whether for you, against you, a door shut or one opened. */
export interface TraitMark { trait: string; name: string; way: 'for' | 'against' | 'bar' | 'own' }
export function traitMark(s: GameState, id: string, i: number): TraitMark | undefined {
  const mark = (trait: string, way: TraitMark['way']): TraitMark => ({ trait, name: traitName(trait), way });
  const extra = EXTRAS.find((x) => x.id === id && EVENTS[id]?.options[i]?.label === x.label);
  if (extra) { const t = extra.traits.find((y) => has(s, y)); return t ? mark(t, 'own') : undefined; }
  const bar = BARS.find((b) => b.id === id && b.i === i && has(s, b.trait));
  if (bar) return mark(bar.trait, 'bar');
  const own = OWN[`${id}:${i}`]?.find((t) => has(s, t));
  if (own) return mark(own, id === 'omen' && i === 2 ? 'against' : 'for');
  const x = s.pending[0]?.eventId === id && s.pending[0].ctx.day ? undefined : at(s, id, i);
  return x && mark(x.trait, x.stress > 0 ? 'against' : 'for');
}

// ——— choices open to one temper only: always last in the list, so that every older choice keeps its number ———
interface Extra { id: string; traits: string[]; label: string; hint: (s: GameState, c: Ctx) => string; effect: (s: GameState, c: Ctx) => string; cost?: number; bar?: (s: GameState) => string | null }
const person = (s: GameState, id: unknown): Person | undefined => s.people[String(id)];
export const EXTRAS: Extra[] = [
  { id: 'bribe_offer', traits: ['honest'], label: 'Carry the purse into the Curia, and ask whose it is.', hint: () => 'Dignitas +4, popularity +2; influence −3: some of those present have purses of their own',
    effect: (s) => fx.join('You set it down on the floor of the House and ask whose it is. Nobody has lost anything. It goes to the treasury', fx.dignitas(s, 4), fx.popularity(s, 2), fx.influence(s, -3)) },
  { id: 'treasure', traits: ['greedy', 'shrewd'], label: 'Keep it, and have the whole field dug over.', hint: () => '+6,000 denarii, −500 denarii for the digging; 30% there is a second jar (+3,000)',
    effect: (s) => fx.roll(s, 0.3) ? fx.join('A cubit from the first, the spade rings on a second', fx.money(s, 8500)) : fx.join('You have the best-dug field in Latium, and nothing else in it', fx.money(s, 5500)) },
  { id: 'friend_loan', traits: ['generous'], label: 'Give him half of it, and ask for nothing back.', cost: 10_000, hint: () => '−10,000 denarii; his opinion +35, his house +10',
    effect: (s, c) => { const p = person(s, c.pid)!; keepInMind(s, p, 'gave him the money when he asked for a loan', 35); s.families[p.familyId].relation = Math.min(100, s.families[p.familyId].relation + 10); return fx.join(`"A loan is a rope between two men," you tell him. ${shortName(p)} cannot answer`, fx.money(s, -10_000), 'his opinion +35, his house +10'); } },
  { id: 'client_in_trouble', traits: ['deceitful'], label: 'Find three men who dined with him that night.', cost: 300, hint: (s) => `−300 denarii; Intrigue check ${pct(fx.checkChance(s, 'intrigue', 6))}: he walks free (clients +5); otherwise one of the three is recognised (dignitas −4, clients −2)`,
    effect: (s) => { const paid = fx.money(s, -300); return fx.roll(s, fx.checkChance(s, 'intrigue', 6)) ? fx.join('All three remember what they ate, and it is the same dinner', paid, fx.clients(s, 5)) : fx.join('The second of them is asked what there was to eat, and says fish. The first had said pork', paid, fx.dignitas(s, -4), fx.clients(s, -2)); } },
  { id: 'street_gang', traits: ['charismatic'], label: 'Ask the big one his name, and walk along with him.', hint: () => '75% they see you home, and tell the quarter (popularity +3); otherwise you pay like anyone else (−200 denarii)',
    effect: (s) => fx.roll(s, 0.75) ? fx.join('By your own door you know the names of all their children', fx.popularity(s, 3)) : fx.join('He tells you his name. Then he holds out his hand', fx.money(s, -200)) },
  { id: 'veterans', traits: ['veteran', 'scarred'], label: 'Pull down your tunic, and show them your own scars.', hint: () => 'Popularity +4, clients +3; stress −3',
    effect: (s) => fx.join('One of them puts a finger on the longest and names the kind of sword. You stay until the wine is gone', fx.popularity(s, 4), fx.clients(s, 3), fx.stress(s, -3)) },
  { id: 'omen', traits: ['scholarly'], label: 'Tell them what the Greeks have written about such things.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 8))}: dignitas +3, stress −3; otherwise they think you are mocking the gods (popularity −3)`,
    effect: (s) => fx.roll(s, fx.checkChance(s, 'learning', 8)) ? fx.join('They listen to the whole of it, and go home less afraid', fx.dignitas(s, 3), fx.stress(s, -3)) : fx.join('"A Greek," someone says, as if that explained it', fx.popularity(s, -3)) },
  { id: 'fire_insula', traits: ['brave'], label: 'Go up the stairs yourself.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 7))}: you bring people down alive (popularity +9, dignitas +3); otherwise the stairs go first (health −15, popularity +4). The block burns to a shell either way (condition 5)`,
    effect: (s) => { const pr = s.player.properties.filter((p) => p.type === 'insula').sort((a, b) => b.condition - a.condition)[0]; if (pr) pr.condition = Math.min(pr.condition, 5); return fx.roll(s, fx.checkChance(s, 'martial', 7)) ? fx.join('You come down with a child under each arm and your hair alight, and the street carries you home', fx.popularity(s, 9), fx.dignitas(s, 3)) : fx.join('The third flight goes from under you. They dig you out, and say afterwards that at least you went', fx.health(s, -15), fx.popularity(s, 4)); } },
  { id: 'plague', traits: ['pious'], label: 'Walk barefoot with the god\'s image through the sick quarter.', bar: (s) => (isChristian(s) ? 'You are a Christian.' : ritesShut(s)), hint: () => 'Popularity +5; stress −6; 20%: you catch it (health −30)',
    effect: (s) => fx.join('They put their hands out from the doorways to touch it', fx.popularity(s, 5), fx.stress(s, -6), fx.roll(s, 0.2) ? fx.health(s, -30) : '') },
  { id: 'matrons_appeal', traits: ['generous'], label: 'Give twice what they ask.', cost: 6000, hint: () => 'Costs 6,000; popularity +5, dignitas +1, your wife\'s opinion +16',
    effect: (s) => { const w = wifeNow(s); if (w) keepInMind(s, w, 'gave twice what the matrons asked', 16); return fx.join('The committee does not know where to look. She does', fx.money(s, -6000), fx.popularity(s, 5), fx.dignitas(s, 1), w ? 'her opinion +16' : ''); } },
  { id: 'election_lost', traits: ['ambitious'], label: 'Announce, on the steps, that you will stand again.', hint: () => 'Influence +3, popularity +1; stress +8',
    effect: (s) => fx.join('Some laugh. Some write it down', fx.influence(s, 3), fx.popularity(s, 1), fx.stress(s, 8)) },
  { id: 'rival_smear', traits: ['wrathful'], label: 'Find the painter, and put his brushes through his teeth.', hint: () => 'Stress −6; their house −15; dignitas −2',
    effect: (s, c) => { const f = s.families[String(c.fam)]; if (f) f.relation = Math.max(-100, f.relation - 15); return fx.join('He says he was only paid by the letter', fx.stress(s, -6), 'their house −15', fx.dignitas(s, -2)); } },
  { id: 'old_friend', traits: ['charismatic'], label: 'Bring him in, and introduce him to the senators one by one.', hint: () => 'His opinion +18; 60% they are charmed (clients +1), otherwise they are not (dignitas −3)',
    effect: (s, c) => { const p = person(s, c.fid ?? c.pid); if (p) keepInMind(s, p, 'brought him in before the senators as a friend', 18); return fx.join(p ? 'his opinion +18' : '', fx.roll(s, 0.6) ? fx.join('By the third introduction he is telling them what you were like at eight', fx.clients(s, 1)) : fx.join('They are polite to him. It is worse than if they were rude', fx.dignitas(s, -3))); } },
  { id: 'slave_unrest', traits: ['calm'], label: 'Go down alone, sit in the yard, and hear them out.', hint: () => '70% it ends there (slave unrest −4, stress −2); otherwise they take it for weakness (slave unrest +4)',
    effect: (s) => { const ok = fx.roll(s, 0.7); s.world.slaveUnrest = Math.max(0, Math.min(100, s.world.slaveUnrest + (ok ? -4 : 4))); return ok ? fx.join('It takes until midnight, and half of it is about the bread', 'slave unrest −4', fx.stress(s, -2)) : 'They look at one another over your head. Slave unrest +4'; } },
];

// ——— what those nearest to you make of the great choices ———
/** Said of you afterwards: event and option, after "you ...". Only these are great enough to be brought home. */
const DEEDS: Record<string, string> = {
  'bribe_offer:0': 'sold your vote', 'bribe_offer:1': 'threw a bribe out of the door', 'jugurtha_gold:1': 'took Jugurtha\'s gold and spoke for him', 'jugurtha_gold:2': 'took Jugurtha\'s gold and sat silent', 'jugurtha_gold:3': 'told the House what Jugurtha had offered',
  'publicani:0': 'took a share from the tax farmers', 'staff_extortion:0': 'took your share of what was squeezed from the province', 'staff_extortion:1': 'would not touch the province\'s money',
  'fideicommissum:0': 'gave a dead friend\'s daughter all that was hers', 'fideicommissum:2': 'kept what a dead friend left for his daughter', 'usura_ask:0': 'lent to a ruined city at forty-eight in the hundred', 'usura_default:0': 'sent cavalry to collect a debt',
  'proscription_sale:0': 'bought a dead man\'s farm while his widow watched', 'proscription_sale:1': 'bought back a widow\'s farm for her', 'su_auction:1': 'put a man\'s name on the list', 'proscriptions:0': 'posted the lists', 'proscriptions:1': 'pardoned the men who had fought you',
  'su_terror:0': 'hid a hunted man', 'su_terror:1': 'walked in Marius\' train', 'hospitium_shelter:0': 'hid a guest whom the soldiers wanted', 'silanian:0': 'spoke for the death of the whole household', 'silanian:1': 'spoke for the slaves who had done nothing',
  'slave_unrest:0': 'had the slaves flogged into quiet', 'urbs_capta:0': 'gave a town to the soldiers', 'urbs_capta:1': 'spared a town', 'urbs_capta:2': 'sold a whole town', 'decimatio_camp:0': 'had one man in ten beaten to death', 'pirates_caught:0': 'crucified the pirates',
  'plague:0': 'left the city to its sickness', 'plague:1': 'stayed in the city through the sickness', 'grain_riot:0': 'opened your granary', 'scu_threat:0': 'hid until the storm had passed', 'scu_threat:1': 'stood up to the men who wanted your head',
  'client_in_trouble:2': 'left a client to the court', 'tiro_exile:0': 'stood by your old teacher', 'tiro_exile:1': 'stepped away from your old teacher', 'captatio_offer:0': 'courted an old man for his will', 'seianus_offer:0': 'went to Sejanus\' door', 'seianus_offer:1': 'kept away from Sejanus\' door',
  'imp_informer:2': 'paid the informers', 'maiestas_sententia:0': 'voted for a man\'s death', 'maiestas_sententia:2': 'walked out of the House without a word', 'legate_trapped:0': 'rode out for a man who was cut off', 'legate_trapped:2': 'left two cohorts to die',
  'triumph_request:2': 'gave up a triumph', 'qp_chest:1': 'deserted your chief and took the chest', 'praevaricatio:2': 'sold a case that you were pleading',
};
/** The same as a list: in each of them "him" is a third man, and not the one who remembers it. */
export const DEED_WORDS: ReadonlySet<string> = new Set(Object.values(DEEDS));
interface View { who: Person; v: number; role: string }
/** Who at your hearth will feel this choice, by their own temper: your wife, a grown child, a sworn friend. */
export function views(s: GameState, id: string, i: number): View[] {
  const act = ACTS[id]?.[i];
  if (!act || !DEEDS[`${id}:${i}`]) return [];
  const wife = wifeNow(s), child = childrenNow(s).find((p) => age(s, p) >= 14 && stanceOf(p.traits, act)), friend = bestFriend(s);
  const near: [Person | undefined, string, number][] = [[wife, 'your wife', 1], [child, child?.gender === 'f' ? 'your daughter' : 'your son', 0.7], [friend, 'your friend', 0.7]];
  return near.flatMap(([who, role, k]) => {
    const x = who && stanceOf(who.traits, act);
    return who && x ? [{ who, role, v: Math.round((x.stress > 0 ? -x.stress - 1 : 3) * k) }] : [];
  }).filter((x) => x.v);
}
const LOOK = {
  bad: ['says nothing at dinner, and goes on saying it', 'asks you only whether it is true', 'will not look at you for some days'],
  good: ['puts a hand on your arm in passing', 'says that it was well done, and never says it twice', 'has heard of it already, and is proud'],
};
function hearth(s: GameState, id: string, i: number): string {
  return fx.join(...views(s, id, i).map(({ who, v }, n) => {
    keepInMind(s, who, DEEDS[`${id}:${i}`], v);
    const list = v < 0 ? LOOK.bad : LOOK.good;
    return `${nameOf(who)} ${list[(id.length + i + n) % list.length]} (${who.gender === 'f' ? 'her' : 'his'} opinion ${v > 0 ? '+' : '−'}${Math.abs(v)})`;
  }));
}

// ——— laying it on ———
/** The wrapper keeps the source of what it wraps, for the tests that read an option's source. */
const keep = <F extends (...a: never[]) => unknown>(f: F, from: unknown): F => { const src = String(from); f.toString = () => src; return f; };
let laid = false;
/** Lay the rules over the registered events. Once: called when the game's modules have all been read. */
export function layNature(): void {
  if (laid) return;
  laid = true;
  for (const [id, acts] of Object.entries(ACTS)) for (const [k, act] of Object.entries(acts)) {
    const i = Number(k), o: EventOption | undefined = EVENTS[id]?.options[i];
    if (!o) throw new Error(`natureRules: no option ${i} in ${id}`);
    const { hint, effect } = o;
    if (hint) o.hint = keep((s, c) => { const x = c.day ? undefined : at(s, id, i), who = c.day ? [] : views(s, id, i); return [x ? oneStressHint(hint(s, c), x) : hint(s, c), who.length ? `${who.map((y) => nameOf(y.who)).join(' and ')} will care` : ''].filter(Boolean).join('; '); }, hint);
    o.effect = keep((s, c) => {
      if (c.day) return effect(s, c); // the scene in the dress of its age (engine/cotidie.ts) has choices of its own under these numbers
      const x = at(s, id, i);
      const scene = x ? EVENTS[id].text(s, c) : '';
      const home = hearth(s, id, i); // felt by those who are there now: the choice may take one of them away
      // the hint gives one sum: what ease the choice had no room to give a calm man comes off what his nature costs him
      const own = x && hint ? [...String(typeof hint === 'function' ? hint(s, c) : hint).matchAll(/(?:^|[;,] )stress −(\d+)(?=[;,.]|$)/gi)] : [];
      const before = s.player.stress, did = effect(s, c);
      const spare = x && x.stress > 0 && own.length === 1 && s.player.stress === 0 ? Math.max(0, Number(own[0][1]) - before) : 0;
      const [out, felt] = oneStress(did, x && x.stress !== spare ? fx.stress(s, x.stress - spare) : '');
      return fx.join(out, x ? words(s, id, i, act, x.stress, scene, out) : '', felt, home);
    }, effect);
  }
  for (const b of BARS) {
    const o = EVENTS[b.id].options[b.i], was = o.blocked;
    o.blocked = keep((s, c) => was?.(s, c) ?? (has(s, b.trait) ? b.why : null), was ?? '');
  }
  for (const x of EXTRAS) {
    const mine = (s: GameState) => x.traits.some((t) => has(s, t));
    EVENTS[x.id].options.push({
      label: x.label, hint: x.hint, effect: x.effect,
      hidden: (s) => !mine(s),
      blocked: (s) => (!mine(s) ? 'It is not in your nature' : x.bar?.(s) ? x.bar(s) : x.cost && s.player.money < x.cost ? `You need ${x.cost.toLocaleString()} denarii` : null),
    });
  }
  for (const [id, lines] of Object.entries(COLOUR)) {
    const ev = EVENTS[id];
    if (!ev) throw new Error(`natureRules: no event ${id}`);
    const { text } = ev;
    ev.text = keep((s, c) => {
      const t = player(s).traits.find((y) => lines[y]);
      const l = t ? lines[t] : '';
      // of several, the one for the month: the same as long as the scene is open
      const line = typeof l === 'string' ? l : l[(Math.imul((s.seed ^ s.stats.monthsPlayed) >>> 0, 0x9e3779b1) >>> 8) % l.length];
      return line ? `${text(s, c)}\n\n${line}` : text(s, c);
    }, text);
  }
}
