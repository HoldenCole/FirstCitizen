// Rival houses with plans of their own. Up to three houses set themselves against you, each with a
// visible ambition that ripens month by month: the consulship, a prosecution, a marriage against you,
// a coalition in the Senate. They remember what you did to them, and what they remember shapes what
// they plan. You can see the plan coming, and spend influence to spoil it.
import type { Family, GameState, Person, Rival, RivalPlan } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addRelation, age, hasHeld, log, player, shortName, stat } from './util';
import { absMonth, scheduleTrial } from './courts';
import { nemesis } from './houses';
import * as fx from './effects';

export interface PlanDef { name: string; verb: string; months: number; done: string }

export const PLANS: Record<RivalPlan, PlanDef> = {
  consulship: { name: 'The consulship', verb: 'canvassing the centuries for the consulship', months: 24, done: 'He stands with every client and every debtor in Rome behind him' },
  prosecution: { name: 'Revenge in the courts', verb: 'collecting witnesses against you', months: 14, done: 'He lays a charge against you' },
  marriage: { name: 'A marriage against you', verb: 'arranging a marriage with a great house', months: 12, done: 'A great house is bound to him, and turns against you' },
  coalition: { name: 'A coalition in the Senate', verb: 'gathering senators to vote down whatever you propose', months: 10, done: 'His bloc will vote against your motions for a year' },
};

export const rivals = (s: GameState): Rival[] => (s.rivals ?? []).filter((r) => s.families[r.famId] && headOf(s, s.families[r.famId]));

export function headOf(s: GameState, f: Family): Person | undefined {
  return Object.values(s.people)
    .filter((p) => p.familyId === f.id && p.alive && p.gender === 'm' && !p.exiled && age(s, p) >= 20)
    .sort((a, b) => b.dignitas - a.dignitas)[0];
}

/** Record a grievance: a house remembers what you did. */
export function remember(s: GameState, famId: string, what: string, tag: 'election' | 'court' | 'law' | 'insult'): void {
  const f = s.families[famId];
  if (!f || f.isPlayer) return;
  const r = (s.rivals ?? []).find((x) => x.famId === famId);
  const entry = `${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${what}`;
  if (r) { r.memory = [...r.memory, entry].slice(-5); r.tags = [...r.tags, tag].slice(-5); }
  else (s.sflags[`grudge_${famId}`] = `${s.sflags[`grudge_${famId}`] ? s.sflags[`grudge_${famId}`] + '|' : ''}${tag}:${entry}`.split('|').slice(-4).join('|'));
}

function choosePlan(s: GameState, r: Rival): RivalPlan {
  const head = headOf(s, s.families[r.famId])!;
  const w: Record<RivalPlan, number> = { consulship: 1, prosecution: 1, marriage: 1, coalition: 1 };
  for (const t of r.tags) { if (t === 'court') w.prosecution += 3; if (t === 'election') { w.consulship += 2; w.coalition += 1; } if (t === 'law') w.coalition += 3; if (t === 'insult') { w.prosecution += 1; w.marriage += 2; } }
  if (head.traits.includes('ambitious')) w.consulship += 2;
  if (head.traits.includes('deceitful') || head.traits.includes('wrathful')) w.prosecution += 2;
  if (!hasHeld(head, 'praetor') || hasHeld(head, 'consul') || age(s, head) < 38) w.consulship = 0;
  if (!player(s).senator) { w.prosecution *= 0.3; w.coalition = 0; }
  if (r.plan) w[r.plan] *= 0.3; // not the same plan twice running
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  let x = rand(s) * total;
  for (const k of Object.keys(w) as RivalPlan[]) { x -= w[k]; if (x <= 0) return k; }
  return 'coalition';
}

function newRival(s: GameState, f: Family): Rival {
  const grudge = (s.sflags[`grudge_${f.id}`] ?? '').split('|').filter(Boolean);
  delete s.sflags[`grudge_${f.id}`];
  const r: Rival = { famId: f.id, plan: 'coalition', progress: 0, since: absMonth(s), memory: grudge.map((g) => g.slice(g.indexOf(':') + 1)), tags: grudge.map((g) => g.split(':')[0] as Rival['tags'][number]) };
  r.plan = choosePlan(s, r);
  return r;
}

export function rivalsMonthly(s: GameState): void {
  if (s.gameOver || (s.era === 'principate' && s.princepsId === s.playerId) || s.player.soldier) return;
  const list = (s.rivals ??= []);
  // houses that have made peace, or died out, drop away
  s.rivals = list.filter((r) => { const f = s.families[r.famId]; return f && f.relation < -5 && headOf(s, f); });
  // up to three houses that hate you, the nemesis first
  if (s.rivals.length < 3 && s.month % 3 === 0) {
    const nem = nemesis(s);
    const cands = Object.values(s.families)
      .filter((f) => !f.isPlayer && f.relation < -15 && !s.rivals!.some((r) => r.famId === f.id) && headOf(s, f))
      .sort((a, b) => (b.id === nem?.id ? 1 : 0) - (a.id === nem?.id ? 1 : 0) || a.relation - b.relation);
    if (cands[0]) {
      const r = newRival(s, cands[0]);
      s.rivals.push(r);
      log(s, `The ${cands[0].nomen} set themselves against you. Their plan: ${PLANS[r.plan].name.toLowerCase()}.`, 'politics');
    }
  }
  for (const r of s.rivals) {
    const f = s.families[r.famId];
    const head = headOf(s, f)!;
    const pace = 100 / PLANS[r.plan].months * (0.7 + stat(head, 'intrigue') / 25 + Math.min(0.4, -f.relation / 150));
    r.progress = clamp(r.progress + pace, 0, 100);
    if (r.progress >= 100 && !s.pending.some((e) => e.eventId === 'rival_plan_done')) {
      s.pending.push({ eventId: 'rival_plan_done', ctx: { fam: r.famId, plan: r.plan } });
      r.progress = 0;
    }
  }
}

const rivalOf = (s: GameState, famId: string) => (s.rivals ?? []).find((r) => r.famId === famId);

function nextPlan(s: GameState, famId: string): void {
  const r = rivalOf(s, famId);
  if (r) { r.plan = choosePlan(s, r); r.progress = 0; r.since = absMonth(s); }
}

const EV: Record<string, EventDef> = {
  rival_plan_done: {
    id: 'rival_plan_done', image: '🦂', title: (s, c) => `The ${s.families[String(c.fam)]?.nomen ?? 'rival'} Move`,
    valid: (s, c) => !!rivalOf(s, String(c.fam)),
    text: (s, c) => {
      const f = s.families[String(c.fam)];
      const head = headOf(s, f)!;
      const plan = PLANS[c.plan as RivalPlan];
      const why = rivalOf(s, f.id)!.memory.slice(-1)[0];
      return `${shortName(head)} of the ${f.nomen} has finished what he started. ${plan.done}.${why ? `\n\nThey have not forgotten: ${why.replace(/^[^:]*: /, '').replace(/\.$/, '')}.` : ''}`;
    },
    options: [
      { label: 'So be it.', effect: (s, c) => {
        const famId = String(c.fam);
        const f = s.families[famId];
        const head = headOf(s, f)!;
        const plan = c.plan as RivalPlan;
        let out = '';
        if (plan === 'consulship') { s.flags[`rivalConsul_${head.id}`] = s.year; head.dignitas += 40; out = `${shortName(head)} gains +12 at the next consular election (dignitas +40)`; }
        else if (plan === 'prosecution') {
          if (!s.player.trial && player(s).senator) {
            const charge = s.player.repetundaeRisk > s.player.bribeRisk ? 'repetundae' : 'ambitus';
            scheduleTrial(s, { charge, prosecutorId: head.id, defendantId: s.playerId, playerRole: 'defendant', strength: clamp(35 + Math.max(s.player.repetundaeRisk, s.player.bribeRisk) / 2, 20, 90) });
            out = `You are charged with ${charge === 'repetundae' ? 'extortion' : 'electoral bribery'}. The trial is next month (Actions → Law to prepare)`;
          } else out = 'He finds no charge that will stick, this time. Your influence −6' + (s.player.influence -= 6, '');
        } else if (plan === 'marriage') {
          const allies = Object.values(s.families).filter((x) => x.alliance && !x.isPlayer);
          const target = allies.length ? pick(s, allies) : Object.values(s.families).filter((x) => !x.isPlayer && x.id !== famId).sort((a, b) => b.prestige - a.prestige)[0];
          if (target) { addRelation(s, target.id, -20); if (target.alliance) { target.alliance = false; delete s.flags[`alliance_${target.id}`]; } out = `The ${target.nomen} marry into the ${f.nomen}: relation −20${allies.includes(target) ? '; your alliance with them is broken' : ''}`; }
        } else { s.flags[`rivalBloc_${famId}`] = absMonth(s) + 12; out = 'Your motions in the Senate lose support for a year (−8% in every bloc)'; }
        nextPlan(s, famId);
        return out;
      } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Odds of spoiling a rival's plan. */
export function counterChance(s: GameState, r: Rival): number {
  const head = headOf(s, s.families[r.famId])!;
  return clamp(0.4 + (stat(player(s), 'intrigue') - stat(head, 'intrigue')) * 0.04, 0.1, 0.85);
}

/** Senate support lost to rival blocs organised against the player. */
export function rivalBlocPenalty(s: GameState): number {
  return Object.keys(s.flags).filter((k) => k.startsWith('rivalBloc_') && s.flags[k] > absMonth(s)).length * 0.08;
}

/** Election bonus for a rival head who finished canvassing for the consulship. */
export function rivalCanvass(s: GameState, p: Person, office: string): number {
  const y = s.flags[`rivalConsul_${p.id}`];
  return office === 'consul' && y !== undefined && s.year - y <= 2 ? 12 : 0;
}

ACTIONS.push({
  id: 'counter_rival', name: 'Spoil a Rival\'s Plan', category: 'social',
  desc: 'Bribe his agents, warn the house he courts, buy back his witnesses, or simply make sure everyone hears what he is up to. Costs 10 influence.',
  visible: (s) => rivals(s).length > 0,
  blocked: (s) => (s.player.influence < 10 ? 'You need 10 influence.' : null),
  arg: { kind: 'route', label: 'Whose plan?', options: (s) => rivals(s).map((r) => ({ value: r.famId, label: `The ${s.families[r.famId].nomen}: ${PLANS[r.plan].name.toLowerCase()}`, detail: `${Math.round(r.progress)}% ready. Odds ${Math.round(counterChance(s, r) * 100)}%: success sets it back by 40 points; failure angers them (relation −5).` })) },
  odds: (s, arg) => { const r = arg ? rivalOf(s, arg) : undefined; return r ? counterChance(s, r) : 0; },
  run: (s, arg) => {
    const r = rivalOf(s, arg!)!;
    const f = s.families[r.famId];
    s.player.influence -= 10;
    if (chance(s, counterChance(s, r))) { r.progress = Math.max(0, r.progress - 40); return fx.join(`The ${f.nomen}'s plan is set back (now ${Math.round(r.progress)}%)`, 'Influence −10'); }
    addRelation(s, f.id, -5);
    remember(s, f.id, 'you tried to sabotage them', 'insult');
    return fx.join(`They catch your agent. The ${f.nomen}: relation −5`, 'Influence −10');
  },
});
