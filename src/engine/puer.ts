// More to decide for a boy (R892). From seven until his toga there is a day, about every other month, on which he has to
// choose something that matters: which ones a life holds is cast by lot, and no day comes twice. A king of a street has days of
// his own. A boy of whom people talk, in a house that is not rich, finds a man who will pay for his school. And when he is
// grown, the boys who ran with him are still there to be called on. The words are data/puer.ts.
import { REGIONS } from '../data/vicus';
import { BOY_DAYS, KNOWN, OLD_BAND, PAYS, type BoyDay } from '../data/puer';
import { ACTIONS } from './actions';
import { among, scene } from './alumnus';
import { isWard } from './childState';
import * as fx from './effects';
import { EVENTS } from './events';
import { lot, NAMES } from './origoState';
import { chance, clamp } from './rng';
import { told, type Ctx, type Pick } from './scenae';
import { asker } from './solus';
import { orphan, payerOf } from './solusState';
import type { GameState, StatKey } from './types';
import { addOpinion, addRelation, age, player, shortName } from './util';
import { onStreet } from './vicusState';

const now = (s: GameState): number => s.stats.monthsPlayed;
const me = (s: GameState): number => age(s, player(s));
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
function put(s: GameState, t: string): string {
  const v = onStreet(s), who: Record<string, string> = { mate: v?.band[0]?.n ?? 'the coppersmith\'s boy', foe: v?.foe.n ?? 'the tanner\'s son', crown: v?.crowns.length ? REGIONS[Math.max(...v.crowns)].crown : 'the king of the street' };
  return t.replace(/\{(mate|foe|crown)\}/g, (_m, k: string, at: number) => (at === 0 || /(^|\n|[.?!:]"? |")$/.test(t.slice(0, at)) ? upper(who[k]) : who[k]));
}
/** The same thing is harder for him at fourteen than it was at eight, since he is given more of it. */
const odds = (s: GameState, k: StatKey, d: number): number => clamp(fx.checkChance(s, k, d + (me(s) - 9) * 0.35), 0.1, 0.95);
for (const d of BOY_DAYS) EVENTS[`pur_${d.id}`] = told({ id: `pur_${d.id}`, image: d.image, title: (s) => put(s, d.title), valid: (s) => isWard(s) }, {
  beat: (s: GameState, _c: Ctx) => ({ text: put(s, d.text), opts: d.opts.map((o): Pick => ({ say: put(s, o.say), then: put(s, o.then), g: o.g, also: o.up ? `${NAMES[o.up]} +1` : undefined, ...(o.k ? { p: odds(s, o.k, o.d ?? 4), bad: put(s, o.bad ?? ''), bg: o.bg } : {}) })) }),
  acts: 1,
  then: (s, _c, i, _x, out, ok) => { const up = d.opts[i]?.up; return up && ok ? `${out.replace(/\.$/, '')}; ${fx.improve(s, up)}.` : out; },
});

// ————————————————— The man who pays for his school —————————————————
const POOR = 4000;
scene('al_stips', '📚', (s, c) => {
  const h = s.people[String(c.pid ?? '')]; if (!h?.alive) return undefined; const k = (String(c.k) in KNOWN ? String(c.k) : 'learning') as StatKey;
  return { title: 'Who Pays Your Schoolmaster?', beat: { text: PAYS(shortName(h), KNOWN[k]), opts: [
    { say: 'Say that nobody does, or not for much longer.', then: 'He nods to the man with the purse. "Letters, and then the grammarian, and then a rhetor, if you get so far," says he. "I shall come and ask you things"', also: 'Letters, Grammar and Rhetoric cost you nothing from now on', g: { stress: -5 }, k: 'yes' },
    { say: 'Say that you would rather have the money.', then: 'He laughs until the litter shakes. He gives it to you. He does not come back', g: { money: 120 }, k: 'money' },
    { say: 'Say that you want nobody\'s charity.', then: 'He looks at you for a moment longer, and then he takes off his cap to you, which he had not done for the consul. He tells it at dinner', g: { dignitas: 1, popularity: 1 }, k: 'no' }] } };
}, (s, c) => s.people[String(c.pid ?? '')], (s, k, _ok, c) => {
  const h = s.people[String(c.pid ?? '')]; if (k !== 'yes' || !h) return;
  s.sflags.solPays = h.id; addRelation(s, h.familyId, 8); addOpinion(h, 15, 'He pays for your school'); return `The ${h.nomen} +8.`;
});

// ————————————————— Month by month —————————————————
const REST = 4;
/** Which of them this boy will have: three in four, by lot. */
const his = (s: GameState, d: BoyDay): boolean => lot(s.seed, `pur_${d.id}`) % 4 !== 0;
export function boyDecides(s: GameState): void {
  if (!among(s) || s.pending.length) return;
  const at = now(s), a = me(s), st = player(s).stats;
  const first = (s.flags.pur_in ??= at);
  if (!orphan(s) && !payerOf(s) && !s.flags.pur_paid && a >= 8 && s.player.money < POOR && at - first >= 4 + lot(s.seed, 'stips') % 8) {
    const k = (Object.keys(KNOWN) as StatKey[]).sort((x, y) => st[y] - st[x])[0], h = st[k] >= 5 ? asker(s, k) : undefined;
    if (h) { s.flags.pur_paid = 1; s.flags.pur_at = at; s.pending.push({ eventId: 'al_stips', ctx: { pid: h.id, k } }); return; }
  }
  if (at - (s.flags.pur_at ?? first) < REST || !chance(s, 0.6)) return;
  const king = !!onStreet(s)?.crowns.length, fits = BOY_DAYS.filter((d) => !s.flags[`pur_did_${d.id}`] && a >= d.from && a <= (d.to ?? 15) && (!d.king || king) && s.year >= (d.since ?? -1e6) && s.year <= (d.till ?? 1e6) && his(s, d));
  // a king's own days come first, turn and turn about with the others
  const kings = fits.filter((d) => d.king), l = kings.length && (s.flags.pur_n ?? 0) % 2 === 0 ? kings : fits.filter((d) => !d.king);
  const next = l.sort((x, y) => lot(s.seed, `ord_${x.id}`) - lot(s.seed, `ord_${y.id}`))[0] ?? kings[0]; if (!next) return;
  s.flags.pur_at = at; s.flags.pur_n = (s.flags.pur_n ?? 0) + 1; s.flags[`pur_did_${next.id}`] = 1;
  s.pending.push({ eventId: `pur_${next.id}`, ctx: {} });
}

// ————————————————— When he is a man —————————————————
const AGAIN = 6;
const menOf = (s: GameState): string[] => (s.sflags.vicusMen ?? '').split('|').filter(Boolean);
const worth = (s: GameState, id: string): number => { const n = menOf(s).length, c = s.flags.vicusCrowns ?? 0; return id === 'crowd' ? 2 + c : id === 'ears' ? 2 + Math.floor(c / 2) : id === 'work' ? 20 + n * 10 + c * 15 : -10 - c; };
ACTIONS.push({
  id: 'vicus_men', name: 'The Boys of Your Street', category: 'social', desc: 'They ran with you when you were ten. They are men now, and they have trades, and they still come when you whistle.',
  descNow: (s) => `${menOf(s).join(', ').replace(/, ([^,]*)$/, ' and $1')}: they ran with you when you were ten. They have trades now, and they still come when you whistle. Once in ${AGAIN} months.`,
  visible: (s) => menOf(s).length > 0 && !isWard(s) && s.player.inRome && !player(s).exiled,
  blocked: (s) => { const left = AGAIN - (now(s) - (s.flags.vicusCall ?? -1e6)); return left > 0 ? `They have done you a turn lately. Ask again in ${left} month${left === 1 ? '' : 's'}.` : null; },
  arg: { kind: 'route', label: 'What do you want of them?', options: (s) => OLD_BAND.map((o) => { const n = worth(s, o.id); return { value: o.id, label: o.name, detail: `${upper(o.gives)} ${n > 0 ? '+' : '−'}${Math.abs(n)}` }; }) },
  run: (s, id) => { const o = OLD_BAND.find((x) => x.id === id) ?? OLD_BAND[0], n = worth(s, o.id); s.flags.vicusCall = now(s); return fx.join(o.says, o.id === 'crowd' ? fx.popularity(s, n) : o.id === 'ears' ? fx.influence(s, n) : o.id === 'work' ? fx.money(s, n) : fx.stress(s, n)); },
});
