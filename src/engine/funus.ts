// Who of his own speaks when the head of the house is buried (R710), read on the day he dies, while the marriage and the
// house are still his: the widow, the mother of the heir whom he had put away, his own mother, his brother, the heir's brother
// or sister, a daughter, his freedman. What passed between them is the game's own record (the wish she had, the quarrel, the
// deed); the words are data/exsequiaeSui.ts. No events here: engine/vitaeState.ts packs the voices into the funeral's ctx.
import type { GameState, Person } from './types';
import { SUI, type KinRel, type KinTold } from '../data/exsequiaeSui';
import { marks, saidBy } from './forma';
import { household } from './householdState';
import { mindOf, nameOf, wifeNow } from './intima';
import { houseLine } from './domusMemoria';
import { age, player } from './util';

/** A voice of the house, as it is kept in a ctx (JSON): who, which speech, and the facts it may use. */
export interface KinVoice { pid: string; rel: KinRel; v: number; name: string; f: boolean; own?: 1; met?: string; lost?: string; feud?: string; deed?: string }
export const readKin = (x: unknown): KinVoice | undefined => { try { const v = JSON.parse(String(x ?? '')) as KinVoice; return SUI[v.rel]?.[v.v] ? v : undefined; } catch { return undefined; } };

/** "her brother" and "the year you never gave her", as she says them to his face. */
const herOwn = (t: string): string => t.replace(/\bgave her\b/g, 'gave me').replace(/\bsold her\b/g, 'sold me').replace(/\bshe was\b/g, 'I was').replace(/\bshe\b/g, 'I').replace(/\bher\b(?= \w)/g, 'my').replace(/\bher\b/g, 'me').replace(/\bhers\b/g, 'mine');
/** The wishes of a wife, in words: engine/coniunx.ts, which registers events and so may not be read from here, puts them in. */
export const wantWords: Record<string, { tie: string; met?: string; about: string }> = {};
type One = { p?: Person; name: string; f: boolean; rel: KinRel };

/** Everybody of his own who could speak, those nearest to him first. */
function people(s: GameState, heir: Person): One[] {
  const pc = player(s), here = (p?: Person): p is Person => !!p?.alive && !p.exiled && p.id !== heir.id && p.id !== pc.id;
  const all = Object.values(s.people), out: One[] = [], his = heir.fatherId === pc.id;
  const add = (p: Person | undefined, rel: KinRel) => { if (here(p) && !out.some((x) => x.p?.id === p.id)) out.push({ p, name: nameOf(p), f: p.gender === 'f', rel }); };
  const wife = wifeNow(s), mum = s.people[heir.motherId ?? ''];
  if (wife && wife.gender === 'f') add(wife, 'widow');
  if (his && mum && s.flags[`divorced_${pc.id}_${mum.id}`]) add(mum, 'exwife');
  add(s.people[pc.motherId ?? ''], 'mother');
  add(all.filter((p) => here(p) && p.gender === 'm' && age(s, p) >= 18 && !pc.childrenIds.includes(p.id) && ((!!pc.fatherId && p.fatherId === pc.fatherId) || (!!pc.motherId && p.motherId === pc.motherId))).sort((a, b) => a.birthYear - b.birthYear)[0], 'brother');
  const kids = pc.childrenIds.map((id) => s.people[id]).filter(here).sort((a, b) => a.birthYear - b.birthYear), girl = kids.find((p) => p.gender === 'f' && age(s, p) >= 16);
  if (his && age(s, heir) >= 14) add(kids.find((p) => p !== girl && age(s, p) >= 14), 'sib');
  add(girl, his && age(s, heir) >= 14 && s.player.generation % 2 === 0 ? 'sib' : 'daughter');
  const freed = household(s).find((x) => x.freed);
  if (freed) out.push({ name: freed.name.split(' ').pop()!, f: false, rel: 'freed' });
  return out;
}
/** What is true between the two of them, and the speech that is made of it. */
function voice(s: GameState, x: One, heir: Person): KinVoice {
  const pc = player(s), mind = x.p ? mindOf(s, x.p) : undefined, facts: Partial<KinVoice> = {};
  if (x.rel === 'widow' && mind) {
    const met = (mind.had ?? []).map((k) => wantWords[k]).find((w) => w?.tie === 'wife' && !!w.met), lost = (mind.lost ?? []).map((k) => wantWords[k]).find((w) => w?.tie === 'wife');
    if (met) facts.met = saidBy({ t: `you ${met.met}`, f: true });
    if (lost) facts.lost = saidBy({ t: `you never spoke of ${lost.about}`, f: true });
    if (mind.feud) facts.feud = herOwn(mind.feud.about);
  }
  const deed = x.p ? marks(s).best.find((m) => m.pid === x.p!.id && m.v >= 12) : undefined;
  if (deed && saidBy(deed) !== facts.met) facts.deed = saidBy(deed);
  const own = x.rel === 'widow' && heir.motherId === x.p?.id, step = x.rel === 'widow' && !own && heir.fatherId === pc.id;
  const wed = !!x.p?.spouseId && x.p.childrenIds.some((c) => s.people[c]?.alive && age(s, s.people[c]) < 3);
  const fits = (w?: string): boolean => (w === 'own' ? own : w === 'step' ? step : w === 'wed' ? wed : !!facts[w as 'met']);
  const list = SUI[x.rel], used = (s.sflags[`dom_sui_${x.rel}`] ?? '').split(',');
  const at = (ok: (w?: string) => boolean) => list.map((l, i) => (ok(l.when) ? i : -1)).filter((i) => i >= 0);
  // what is true of these two comes before what could be said of anybody, as long as the house has not heard it
  const mine = at((w) => !!w && fits(w)), fresh = mine.filter((i) => !used.includes(String(i))), any = at((w) => !w);
  return { pid: x.p?.id ?? '', rel: x.rel, v: houseLine(s, `sui_${x.rel}`, fresh.length ? fresh : any.length ? [...any, ...mine] : mine), name: x.name, f: x.f, ...(own ? { own: 1 as const } : {}), ...facts };
}
/** Two of them at the most: the nearest, and one other whom the house has not lately heard. `wronged` speaks for herself. */
export function kinVoices(s: GameState, heirId: string | undefined, wronged?: string): KinVoice[] {
  const heir = s.people[heirId ?? ''];
  if (!heir || age(s, heir) < 7) return [];
  const list = people(s, heir).filter((x) => x.p?.id !== wronged || !wronged), one = list[0];
  if (!one) return [];
  const RELS: KinRel[] = ['widow', 'exwife', 'mother', 'brother', 'sib', 'daughter', 'freed'];
  const rest = list.slice(1), two = rest.length ? rest.find((x) => x.rel === RELS[houseLine(s, 'sui_two', rest.map((y) => RELS.indexOf(y.rel)))]) : undefined;
  return [one, ...(two ? [two] : [])].map((x) => voice(s, x, heir));
}
/** What the speech is told, at the grave: the heir is the player now. */
export function kinTold(v: KinVoice, g: { dead: string; heir: string; son: boolean; young: boolean; pyre: boolean; quiet: boolean; steward: string }): KinTold {
  return { name: v.name, dead: g.dead, old: g.son ? 'your father' : g.dead, heir: g.heir, young: g.young, pyre: g.pyre, quiet: g.quiet, f: v.f, steward: g.steward, met: v.met ?? '', lost: v.lost ?? '', feud: v.feud ?? '', deed: v.deed ?? '' };
}
