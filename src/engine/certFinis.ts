// The day a long contest is over (R814): its last scene, with him in it and something still to be done. engine/certamen.ts
// sends it when a contest has been won or lost; the scenes themselves are in data/certFines.ts. Every answer is sure.
import { FINES, type Dues, type Fine, type FineOpt } from '../data/certFines';
import type { CertKey } from '../data/certamina';
import { priceNow } from './certamen';
import * as fx from './effects';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import type { GameState, Person } from './types';
import { addOpinion, player } from './util';

type Ctx = Record<string, string | number>;

const fineOf = (c: Ctx): Fine | undefined => FINES[String(c.k) as CertKey]?.[Number(c.won) ? 'won' : 'lost'];
const optOf = (c: Ctx, i: number): FineOpt | undefined => fineOf(c)?.opts(String(c.f), String(c.x))[i];
/** a man of the lists, whose opinion is kept; a rival out of the street has none */
const known = (s: GameState, id: unknown): Person | undefined => (id ? s.people[String(id)] : undefined);
const sgn = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const sum = (s: GameState, part: number): number => Math.max(40, priceNow(s, part)); // six mules are not six denarii, however poor the man who buys them (R837)

/** What an answer brings, in the words of the hint: a thing that this man cannot have is left out. */
function hintOf(s: GameState, c: Ctx, d: Dues): string {
  const out: string[] = [], add = (n: number | undefined, w: string): void => { if (n) out.push(`${w} ${sgn(n)}`); };
  if (d.pay) out.push(`−${sum(s, d.pay).toLocaleString('en-US')} denarii`);
  if (d.get) out.push(`+${sum(s, d.get).toLocaleString('en-US')} denarii`);
  add(d.dig, 'dignitas'); add(d.pop, 'popularity'); add(d.inf, 'influence'); add(d.cl, 'clients'); add(d.loy, 'loyalty'); add(d.str, 'stress'); add(d.hp, 'health');
  if (known(s, c.foe)?.alive) add(d.foe, `${String(c.f)}'s opinion`);
  if (known(s, c.aim)?.alive) add(d.aim, `${String(c.x)}'s opinion`);
  const t = out.join('; '); return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Nothing changes';
}
function pays(s: GameState, c: Ctx, d: Dues): string[] {
  const out: string[] = [], foe = known(s, c.foe), aim = known(s, c.aim), money = d.pay ? -sum(s, d.pay) : d.get ? sum(s, d.get) : 0;
  if (money) out.push(fx.money(s, money));
  if (d.dig) out.push(fx.dignitas(s, d.dig)); if (d.pop) out.push(fx.popularity(s, d.pop)); if (d.inf) out.push(fx.influence(s, d.inf)); if (d.cl) out.push(fx.clients(s, d.cl));
  if (d.loy && s.player.command) { const cmd = s.player.command; cmd.loyalty = clamp(cmd.loyalty + d.loy, 0, 100); out.push(`loyalty ${sgn(d.loy)}`); }
  if (d.str) out.push(fx.stress(s, d.str)); if (d.hp) out.push(fx.health(s, d.hp));
  const of = Number(c.won) ? 'How you took your victory over him' : 'How you took your defeat';
  if (d.foe && foe?.alive) { addOpinion(foe, d.foe, of); out.push(`${String(c.f)}'s opinion ${sgn(d.foe)}`); }
  if (d.aim && aim?.alive) { addOpinion(aim, d.aim, 'What you asked him for, or did not'); out.push(`${String(c.x)}'s opinion ${sgn(d.aim)}`); }
  return out;
}
/** Is the man still where the scene is? */
export function there(s: GameState, f: Fine): boolean {
  const pc = player(s);
  return f.at === 'camp' ? !!s.player.command : f.at === 'away' ? !s.player.inRome : s.player.inRome && !pc.exiled;
}

const EV: EventDef = {
  id: 'cert_finis', image: '🕯',
  title: (_s, c) => fineOf(c)?.title ?? 'It Is Over',
  valid: (s, c) => { const f = fineOf(c); return !!f && there(s, f); },
  text: (_s, c) => fineOf(c)?.text(String(c.f), String(c.x)) ?? 'It is over.',
  options: [0, 1, 2].map((i) => ({
    label: `Choice ${i + 1}`,
    labelFn: (_s: GameState, c: Ctx) => optOf(c, i)?.say ?? '',
    hint: (s: GameState, c: Ctx) => { const o = optOf(c, i); return o ? hintOf(s, c, o.dues) : ''; },
    blocked: (s: GameState, c: Ctx) => { const o = optOf(c, i); return !o ? 'There is no such choice now.' : o.dues.pay && s.player.money < sum(s, o.dues.pay) ? 'Not enough money.' : null; },
    hidden: (_s: GameState, c: Ctx) => !optOf(c, i),
    effect: (s: GameState, c: Ctx) => { const o = optOf(c, i); return o ? fx.join(o.then, ...pays(s, c, o.dues)) : ''; },
  })),
};
Object.assign(EVENTS, { cert_finis: EV });
