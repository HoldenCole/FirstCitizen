// Digging for what a man hides (R729): what is found is kept in indicia.ts. A month that finds nothing shows where to look.
import type { GameState, Person } from './types';
import * as fx from './effects';
import { list, stillAbout } from './acquaintances';
import { absMonth } from './courts';
import { projectRace } from './elections';
import { rivals } from './rivalState';
import { dirtW, hold, holdName, holdOn, indiciaOf, spendHold, type Hold } from './indicia';
import { chance, clamp, rand } from './rng';
import { addOpinion, addRelation, age, isPrinceps, player, sgn, shortName, stat, wearsPurple } from './util';

export type Source = 'clerk' | 'slaves' | 'wronged' | 'informer';
export const CLERK_COST = 800;
export const informer = (s: GameState) => list(s).find((a) => a.kind === 'informer' && a.owed > 0 && !a.after && stillAbout(s, a));
/** Whom anybody could want to know more about: a grown man of another house, in Rome, who is not Caesar. */
export const canDig = (s: GameState, p: Person): boolean => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && !!s.families[p.familyId] && age(s, p) >= 18 && !wearsPurple(s, p) && !isPrinceps(s);
export function digBar(s: GameState, p: Person): string | null {
  if (dirtW(s, p) >= 3) return `You hold all there is: ${holdName(s, p)}.`;
  if (s.indicia?.dug[p.id]?.at === absMonth(s)) return 'You have asked enough this month.';
  return null;
}
export const missed = (s: GameState, p: Person): boolean => !!s.indicia?.dug[p.id]?.miss;
export interface Dig { k: Source; name: string; odds: number; seen: number; cost: number; say: string }
export function sources(s: GameState, p: Person): Dig[] {
  const pc = player(s), sure = missed(s, p), sly = stat(pc, 'intrigue'), his = stat(p, 'intrigue') * 0.008, inf = informer(s), f = (x: number): number => (sure ? 1 : clamp(x - his, 0.1, 0.92));
  const list0: Dig[] = [
    { k: 'clerk', name: 'His clerk, for silver', odds: f(0.52 + sly * 0.02), seen: 0.08, cost: CLERK_COST, say: 'Clerks see everything and are paid little.' },
    { k: 'slaves', name: 'His slaves, over wine', odds: f(0.3 + sly * 0.035), seen: 0.3, cost: 0, say: 'It costs nothing, and slaves talk to both sides.' },
    { k: 'wronged', name: 'Men he has wronged', odds: f(0.26 + stat(pc, 'oratory') * 0.025 + (p.traits.some((t) => t === 'greedy' || t === 'wrathful' || t === 'deceitful') ? 0.2 : 0)), seen: 0.15, cost: 0, say: p.traits.includes('greedy') ? 'He is greedy: there are many.' : p.traits.includes('honest') ? 'He is honest: there are few.' : 'They want to be asked.' },
  ];
  if (inf) list0.push({ k: 'informer', name: `${inf.name}, who owes you`, odds: f(0.85), seen: 0.03, cost: 0, say: 'It uses up one favour he owes you.' });
  return list0;
}
/** One month's digging: something is found; or nothing is, and you know where to look; or your man is caught at it. */
export function dig(s: GameState, p: Person, k: Source, odds?: number): string {
  const d = sources(s, p).find((x) => x.k === k) ?? sources(s, p)[1], n = shortName(p), paid = d.cost ? fx.money(s, -d.cost) : '';
  if (d.k === 'informer') informer(s)!.owed--;
  const x = indiciaOf(s), ok = rand(s) < (odds ?? d.odds);
  x.dug[p.id] = { at: absMonth(s), ...(ok ? {} : { miss: 1 as const }) };
  if (ok) {
    const had = holdOn(s, p.id), h = had ?? hold(s, p, 1);
    if (had) had.w = Math.min(3, had.w + 1) as Hold['w'];
    return fx.join(`You hold ${holdName(s, p)}${h.w === 3 ? '. No court would laugh at that' : h.w === 2 ? '. One more push and you have the thing itself' : '. It is a beginning'}`, paid);
  }
  if (chance(s, d.seen)) {
    const f = s.families[p.familyId], was = f?.relation ?? 0; addOpinion(p, -8, 'Your man was caught asking questions in his house'); if (f) addRelation(s, p.familyId, -8);
    return fx.join(`Your man is caught at it, and ${n} knows who sent him`, 'his opinion −8', f ? `his house ${sgn(Math.round(f.relation - was))}` : '', paid);
  }
  return fx.join(`Nothing you could use; but you know now where ${n} keeps it. Next time you find it`, paid);
}

// ————————————————— Spending it on the man himself —————————————————
export type Use = 'silver' | 'favour' | 'peace' | 'stand' | 'back';
export interface UseChoice { k: Use; name: string; odds?: number; say: string }
const rivalOf = (s: GameState, p: Person) => rivals(s).find((r) => r.famId === p.familyId);
/** what he pays to have it back: more for the thing itself, and never more than such a house has */
export const priceOf = (s: GameState, p: Person): number => Math.round(Math.min((s.families[p.familyId]?.wealth ?? 0) * 0.15, (1500 + p.dignitas * 25) * dirtW(s, p)) / 100) * 100;
const yields = (s: GameState, p: Person, x = 0): number => clamp(0.22 + dirtW(s, p) * 0.2 + x + (p.traits.includes('craven') ? 0.15 : 0) - (p.traits.includes('brave') ? 0.12 : 0) + (stat(player(s), 'intrigue') - stat(p, 'intrigue')) * 0.012, 0.08, 0.95);
/** What can be asked of him for it. */
export function usesOf(s: GameState, p: Person): UseChoice[] {
  if (!dirtW(s, p)) return [];
  const out: UseChoice[] = [], r = rivalOf(s, p), silver = priceOf(s, p), c = s.player.candidacy, bad = 'If he laughs: his opinion −20, and it is worth less';
  if (r) out.push({ k: 'peace', name: 'Leave me alone', odds: yields(s, p), say: `His plan against you is dropped for a year. ${bad}` });
  if (c && !p.hist && projectRace(s, c.office).some((x) => x.id === p.id)) out.push({ k: 'stand', name: 'Stand down this year', odds: yields(s, p, -0.1), say: `He leaves the race. ${bad}` });
  out.push({ k: 'favour', name: 'You owe me a favour', odds: yields(s, p, 0.08), say: `A favour due, to call in when you like. ${bad}` });
  if (silver >= 500) out.push({ k: 'silver', name: `${silver.toLocaleString('en-US')} denarii`, odds: yields(s, p, -0.05), say: `Extortion exposure +6. ${bad}` });
  out.push({ k: 'back', name: 'Nothing. Give it back', say: `His opinion ${sgn(8 * dirtW(s, p) + 6)}, dignitas +1` });
  return out;
}
export const useBar = (s: GameState): string | null => (s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : null);
/** The letter goes, or you call on him with it. */
export function useHold(s: GameState, p: Person, k: Use): string {
  const u = usesOf(s, p).find((x) => x.k === k), n = shortName(p), what = holdName(s, p), w = dirtW(s, p); if (!u || useBar(s)) return '';
  s.player.actionsLeft--;
  if (k === 'back') { spendHold(s, p); addOpinion(p, 8 * w + 6, 'You gave him back what would have ruined him'); return fx.join(`You put it in his hand: ${what}. ${n} burns it, and then sits down`, `his opinion ${sgn(8 * w + 6)}`, fx.dignitas(s, 1)); }
  if (rand(s) >= u.odds!) {
    addOpinion(p, -20, 'You tried to frighten him'); const h = holdOn(s, p.id);
    if (h && h.w > 1) h.w = (h.w - 1) as Hold['w']; else spendHold(s, p);
    const left = holdName(s, p);
    return fx.join(`${n} laughs, and that night there is a fire in his study. ${left ? `You still hold ${left}` : 'You hold nothing now'}`, 'his opinion −20');
  }
  const silver = priceOf(s, p); spendHold(s, p); addOpinion(p, -12, 'You had something of his, and used it');
  if (k === 'silver') { const f = s.families[p.familyId]; if (f) f.wealth = Math.max(0, f.wealth - silver); s.player.repetundaeRisk += 6; return fx.join(`${n} pays, and does not ask for a receipt`, fx.money(s, silver), 'his opinion −12', 'extortion exposure +6'); }
  if (k === 'favour') { s.player.favours.push({ personId: p.id, dir: 'due', year: s.year, reason: 'you kept quiet about him' }); return fx.join(`${n} understands you perfectly. He owes you a favour`, 'his opinion −12'); }
  if (k === 'stand') { ((s.machinae ??= {}).out ??= {})[p.id] = s.year; if (s.player.candidacy?.rival?.id === p.id) s.player.candidacy.rival.withdrawn = true; return fx.join(`${n} finds that his health will not bear an election`, 'his opinion −12'); }
  const r = rivalOf(s, p); if (r) { r.progress = 0; r.since = absMonth(s) + 12; }
  return fx.join(`${n} has no more plans about you, for a year at least`, 'his opinion −12');
}
