// The great houses as actors: ancestral expectations on the player's house, and feuds with
// rival houses that scheme against the player month by month.
import { isFreedman } from './libertusState';
import type { Family, GameState, Person } from './types';
import { headHere, headOf } from './rivalState';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, addRelation, age, hasHeld, log, player, shortName, stat, STAT_NAMES, gentes } from './util';
import { byFamily, FEUD_CAP, fmtMoney, signed } from './util';
import { OFFICES, officeship } from '../data/offices';
import * as fx from './effects';
import { isWard } from './childState';
import { absMonth } from './courts';
import { ancestorsMasked } from './station';
import { imperialNames } from './factionNames';
import { ladder, leastAge, senateChooses } from './elections';

const pct = (p: number) => `${Math.round(p * 100)}%`;

// ————————————————— Expectations of the house —————————————————
export interface Expectation {
  office: string;
  byAge: number;
  met: boolean;
  why: string;
}

const LADDER = ['quaestor', 'praetor', 'consul'];
/** Years a house allows past the age men usually hold an office at (data/offices.ts LADDER). */
const GRACE: Record<string, number> = { quaestor: 4, praetor: 4, consul: 5, censor: 12 };

/** What the house expects of its head: to equal his father, and to go one step further if he can. */
export function houseExpectation(s: GameState): Expectation | undefined {
  // no house asks a consulship of the man who gives them out
  if (s.princepsId === s.playerId) return { office: 'consul', byAge: 99, met: true, why: 'No ancestor of yours stood so high.' };
  if (isFreedman(s)) return undefined; // the law shuts every office to him: his house begins with his son
  const pc = player(s);
  const fam = s.families[s.playerFamilyId];
  const father = pc.fatherId ? s.people[pc.fatherId] : undefined;
  let idx = fam.prestige >= 50 ? 2 : fam.prestige >= 25 ? 1 : 0;
  let why = fam.prestige >= 50 ? 'Your house has consuls among its ancestor masks.' : fam.prestige >= 25 ? 'Your house has a name to keep up.' : 'A new house must win its first honours.';
  if (father) {
    const fi = LADDER.reduce((best, o, i) => (hasHeld(father, o) ? i : best), -1);
    if (fi >= idx) {
      idx = Math.min(LADDER.length - 1, fi);
      why = `Your father was ${OFFICES[LADDER[fi]].name}. You are expected to equal him.`;
    }
  }
  // once met, the house raises its sights one rung
  while (idx < LADDER.length && hasHeld(pc, LADDER[idx])) idx++;
  if (idx >= LADDER.length) return { office: 'consul', byAge: 99, met: true, why: 'You have reached the summit your ancestors dreamed of.' };
  const office = LADDER[idx];
  const met = hasHeld(pc, office);
  if (idx > 0 && hasHeld(pc, LADDER[idx - 1])) why = `Having reached the ${officeship(LADDER[idx - 1])}, your house now looks higher.`;
  return { office, byAge: (ladder(s).consulByBirth && office === 'consul' ? leastAge(s, pc, office) : ladder(s).ages[office]) + GRACE[office], met, why };
}

/** January check: honour or shame before the ancestor masks. */
export function expectationsYearly(s: GameState): void {
  const pc = player(s);
  if (pc.exiled || imperialNames(s) || s.princepsId === s.playerId || s.sflags.throneClaim === s.playerId) return; // no mask reproaches a man who is, or claims to be, emperor
  const e = houseExpectation(s);
  if (!e || e.met || (e.office === 'quaestor' && pc.offices.length)) return; // a tribune who was never quaestor has done his house honour
  const a = age(s, pc);
  const key = `shame_${e.office}`;
  if (a > e.byAge && (s.flags.lastShame ?? -9999) <= s.year - 3 && (s.flags[key] ?? 0) < 2) {
    s.flags.lastShame = s.year;
    s.flags[key] = (s.flags[key] ?? 0) + 1;
    s.pending.push({ eventId: 'house_disappointed', ctx: { office: e.office, by: e.byAge } });
  }
}

// ————————————————— Feuds —————————————————
export function nemesis(s: GameState): Family | undefined {
  const id = s.sflags.nemesis;
  return id ? s.families[id] : undefined;
}

/** The house of the man who took him down to the Forum: whatever lies between the families, he is at its door every morning. */
const patronHouse = (s: GameState): string | undefined => (s.sflags.tiroOf === s.playerId ? s.people[s.sflags.tiroPatron ?? '']?.familyId : undefined);

export function feudMonthly(s: GameState): void {
  if (imperialNames(s) && s.princepsId === s.playerId) return;
  if (s.flags.feudPeace) { delete s.flags.feudPeace; return; } // the month that ends a feud begins no other
  const cur = nemesis(s);
  if (cur) {
    const head = headOf(s, cur);
    if (cur.relation > -15 || !head) {
      delete s.sflags.nemesis;
      log(s, head ? `The feud with the ${gentes(cur.nomen)} is laid to rest.` : (byFamily(s)[cur.id] ?? []).some((p) => p.alive && p.gender === 'm') ? `The ${gentes(cur.nomen)} have nobody left in Rome to carry on their feud with you.` : `The ${gentes(cur.nomen)} are broken; their feud dies with them.`, 'good');
      return;
    }
    // the rival house schemes
    const man = headHere(s, cur.id); // the one who does it is in Rome (R547)
    if (rand(s) < 0.07 && man && !s.pending.length && (s.flags.feudAt === undefined || absMonth(s) - s.flags.feudAt >= 6)) {
      // a boy's enemies poach his clients; the dinner-table and the informer wait until he is a man
      const opts: string[] = isWard(s) ? ['feud_clients'] : ['feud_clients', 'feud_informer', 'feud_dinner'];
      if (s.player.candidacy && s.month < 6) opts.push('feud_candidate', 'feud_candidate');
      if (s.senate.motion?.proposerId === s.playerId) opts.push('feud_bill', 'feud_bill');
      if (player(s).spouseId) opts.push('feud_rumour');
      // not the same trick twice running
      const fresh = opts.filter((o) => o !== s.sflags.feudLast);
      const ev = pick(s, fresh.length ? fresh : opts);
      if (isWard(s) && s.flags.wardFeud === s.player.generation) return; // a boy is told of it once (R609)
      if (isWard(s)) s.flags.wardFeud = s.player.generation;
      s.sflags.feudLast = ev;
      s.flags.feudAt = absMonth(s);
      s.pending.push({ eventId: ev, ctx: { fam: cur.id, head: man.id } });
    }
    return;
  }
  // a new feud when a house's hatred passes the point of no return
  const worst = Object.values(s.families)
    .filter((f) => !f.isPlayer && f.relation < -30 && f.id !== patronHouse(s) && f.id !== s.sflags.soldierPatronFamily && headHere(s, f.id))
    .sort((a, b) => a.relation - b.relation)[0];
  if (worst && chance(s, 0.3)) {
    s.sflags.nemesis = worst.id;
    s.pending.push({ eventId: 'feud_begins', ctx: { fam: worst.id, head: headHere(s, worst.id)!.id } });
  }
}

export function reconcileChance(s: GameState): number {
  const f = nemesis(s);
  if (!f) return 0;
  return clamp(0.25 + stat(player(s), 'oratory') * 0.02 + (f.relation + 60) / 200, 0.05, 0.8);
}

type Terms = 'apology' | 'favour' | 'price';
const APOLOGY_DIGNITAS = 12;
const FAVOUR_INFLUENCE = 15;
const bloodPrice = (f: Family) => 10_000 + f.prestige * 300;
/** Odds a house in feud accepts your terms: the warmer it already feels, the likelier. */
export function termsChance(s: GameState, kind: Terms): number {
  const f = nemesis(s);
  if (!f) return 0;
  const base = 0.3 + (f.relation + 60) / 150 + stat(player(s), 'oratory') * 0.01;
  return clamp(base + (kind === 'price' ? 0.1 : kind === 'favour' ? 0.05 : 0), 0.05, 0.9);
}
/** The feud ends: the house is brought back above the feud's line, and its head's anger cools. */
export function makePeace(s: GameState, famId: string): void {
  const f = s.families[famId];
  if (!f) return;
  f.relation = Math.max(f.relation, -5);
  const h = headOf(s, f);
  if (h) addOpinion(h, 20, 'You made peace');
  // it is over now, not at the end of the month: the terms are not offered twice
  if (s.sflags.nemesis === famId) { delete s.sflags.nemesis; s.flags.feudPeace = 1; log(s, `The feud with the ${gentes(f.nomen)} is laid to rest.`, 'good'); }
}

export function dirtChance(s: GameState): number {
  return clamp(0.2 + stat(player(s), 'intrigue') * 0.035, 0.05, 0.9);
}

const famName = (s: GameState, c: Record<string, string | number>) => { const n = s.families[String(c.fam)]?.nomen; return n ? gentes(n) : 'rivals'; };
const headName = (s: GameState, c: Record<string, string | number>) => (s.people[String(c.head)] ? shortName(s.people[String(c.head)]) : 'their head');
const alive = (s: GameState, c: Record<string, string | number>) => s.sflags.nemesis === c.fam;

const HOUSE_EVENTS: Record<string, EventDef> = {
  house_disappointed: {
    id: 'house_disappointed', image: '🎭', title: (s) => (ancestorsMasked(s) ? 'The Masks in the Atrium' : 'What She Does Not Say'),
    text: (s, c) => `${(() => { const m = s.people[player(s).motherId ?? '']; return m?.alive && !m.exiled ? 'Your mother' : 'The oldest woman of your house'; })()} stands before ${ancestorsMasked(s) ? 'the wax masks of your ancestors' : 'the household gods'} and says nothing, which is worse than anything she could say. You are past ${c.by} and not yet ${OFFICES[String(c.office)].name}.\n\n${houseExpectation(s)?.why ?? ''}`,
    options: [
      { label: 'Swear before the masks to do better.', labelFn: (s) => (ancestorsMasked(s) ? 'Swear before the masks to do better.' : 'Swear before the gods of the house to do better.'), hint: () => 'Stress +8; influence +3', effect: (s) => fx.join(fx.stress(s, 8), fx.influence(s, 3)) },
      { label: '“The Republic is not what it was. Honours mean nothing now.”', labelFn: (s) => (imperialNames(s) ? '“Honours are Caesar\'s to give now. They mean nothing.”' : '“The Republic is not what it was. Honours mean nothing now.”'), hint: (s) => `Learning check ${Math.round(fx.checkChance(s, 'learning', 9) * 100)}%: stress −3; otherwise house prestige −2, stress +4`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'learning', 9))) return `A philosopher's answer, and a fair one. ${fx.stress(s, -3)}`;
        s.families[s.playerFamilyId].prestige = Math.max(0, s.families[s.playerFamilyId].prestige - 2);
        return `Word gets around that the head of the house has given up. House prestige −2. ${fx.stress(s, 4)}`;
      } },
    ],
  },
  feud_begins: {
    id: 'feud_begins', image: '🗡', title: (s, c) => `Feud with the ${famName(s, c)}`,
    text: (s, c) => `${headName(s, c)} has sworn, before witnesses, to ruin you. Whatever began it, it is now a blood feud between your houses. The ${famName(s, c)} will use every weapon Rome allows — courts, elections, slander — and a few it does not.\n\nThey will scheme against you until the feud is reconciled or one house is broken.`,
    options: [
      { label: 'Let them come.', hint: () => 'Stress +5; dignitas +2', effect: (s) => fx.join(fx.stress(s, 5), fx.dignitas(s, 2)) },
      { label: 'Send an olive branch at once.', hint: (s) => `Reconciliation: ${pct(reconcileChance(s))}: the feud ends before it begins; otherwise your messenger comes back shaved (dignitas −3, their house −5)`, effect: (s, c) => {
        if (rand(s) < reconcileChance(s)) {
          makePeace(s, String(c.fam));
          return `To everyone's surprise, ${headName(s, c)} accepts. The feud is ended before it began.`;
        }
        addRelation(s, String(c.fam), -5);
        return `Your messenger is sent back with his beard shaved off. ${fx.dignitas(s, -3)}`;
      } },
    ],
  },
  feud_candidate: {
    id: 'feud_candidate', image: '🗳', valid: (s, c) => alive(s, c) && !!s.player.candidacy, title: (s, c) => `The ${famName(s, c)} Back Your Opponent`,
    text: (s, c) => `The ${famName(s, c)} have opened their purses for the man running against you. Their clients are telling every ${senateChooses(s) ? 'senator who will stop to listen' : 'tribe'} that you are a bankrupt, a coward and worse.`,
    options: [
      { label: 'Out-canvass them: more handshakes, more promises.', hint: (s) => `${STAT_NAMES.oratory} check ${pct(fx.checkChance(s, 'oratory', 10))}: campaign +2, stress +5; otherwise election score −6 this year, stress +6`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', 10))) { s.player.candidacy!.effort += 2; return `You answer every slander in person. Campaign +2. ${fx.stress(s, 5)}`; }
        s.flags.rivalOpposed = s.year;
        return `Their money talks louder. Your election score suffers (−6). ${fx.stress(s, 6)}`;
      } },
      { label: 'Match their silver (8,000 denarii).', hint: () => '−8,000 denarii; their silver is cancelled out, but it counts as 8,000 more spent on largesse (prosecution risk)', blocked: (s) => (s.player.money < 8000 ? 'Not enough money' : null), effect: (s) => { s.player.candidacy!.spent += 8000; return `${fx.money(s, -8000)}. Silver meets silver; the effect is cancelled out — but you have spent more on largesse (prosecution risk).`; } },
      { label: 'Ignore it.', hint: () => 'Election score −6 this year', effect: (s) => { s.flags.rivalOpposed = s.year; return 'Your election score suffers (−6).'; } },
    ],
  },
  feud_bill: {
    id: 'feud_bill', image: '📜', valid: (s, c) => alive(s, c) && s.senate.motion?.proposerId === s.playerId, title: (s, c) => `The ${famName(s, c)} Oppose Your Bill`,
    text: (s, c) => `${headName(s, c)} is going from house to house the night before the debate, telling senators your bill is a trick. Some of them believe him.`,
    options: [
      { label: 'Answer him in the Curia tomorrow.', hint: (s) => `${STAT_NAMES.oratory} check ${pct(fx.checkChance(s, 'oratory', 10))}: Silent Benches’ support for your bill +4%; otherwise Silent Benches −7% and Optimates −4%`, effect: (s) => {
        const m = s.senate.motion!;
        if (fx.roll(s, fx.checkChance(s, 'oratory', 10))) { m.support.moderates = clamp(m.support.moderates + 0.04, 0, 1); return 'You turn his whispers against him. The Silent Benches warm to your bill.'; }
        m.support.moderates = clamp(m.support.moderates - 0.07, 0, 1); m.support.optimates = clamp(m.support.optimates - 0.04, 0, 1);
        return 'He has done his work well. Support for your bill falls.';
      } },
      { label: 'Let it go.', hint: () => 'Silent Benches’ support for your bill −7%', effect: (s) => { const m = s.senate.motion!; m.support.moderates = clamp(m.support.moderates - 0.07, 0, 1); return 'Support for your bill falls among the Silent Benches.'; } },
    ],
  },
  feud_clients: {
    id: 'feud_clients', image: '🏛', valid: alive, title: (s, c) => `The ${famName(s, c)} Poach Your Clients`,
    text: (s, c) => `Some of your clients have been seen in the atrium of the ${famName(s, c)} at the morning salutatio. Better gifts, they say. Better prospects.`,
    options: [
      { label: 'Match their gifts.', hint: (s) => `Costs ${fmtMoney(s.player.clients * 8)} denarii`, blocked: (s) => (s.player.money < s.player.clients * 8 ? 'Not enough money' : null), effect: (s) => fx.money(s, -Math.round(s.player.clients * 8)) },
      { label: 'Let the faithless go.', hint: (s) => `Clients −${Math.round(s.player.clients * 0.12)}`, effect: (s) => fx.join('Their places at the morning salutation stand empty, and are filled in time', fx.clients(s, -Math.round(s.player.clients * 0.12))) },
    ],
  },
  feud_informer: {
    id: 'feud_informer', image: '👁', valid: alive, title: (s, c) => `A Spy of the ${famName(s, c)}`,
    text: (s, c) => `Your steward has caught a household slave copying your letters. Under questioning he admits the ${famName(s, c)} paid him.`,
    options: [
      { label: 'Feed him false letters and send him back.', hint: (s) => `${STAT_NAMES.intrigue} check ${pct(fx.checkChance(s, 'intrigue', 10))}: evidence for a prosecution of their head, influence +4; otherwise he runs with your secrets (bribery and extortion exposure +10 each)`, effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'intrigue', 10))) { s.sflags.dirtOn = String(c.fam); return `They swallow every word. And his report back tells you a great deal about THEM: you have evidence for a prosecution. ${fx.influence(s, 4)}`; }
        s.player.bribeRisk += 10; s.player.repetundaeRisk += 10;
        return 'He sees through it, and runs. Your enemies now know your secrets (prosecution risk up).';
      } },
      { label: 'Sell him in Delos and say nothing.', hint: () => 'Bribery exposure +5', effect: (s) => { s.player.bribeRisk += 5; return 'He is gone. But how much did he already tell them? (prosecution risk up)'; } },
    ],
  },
  feud_dinner: {
    id: 'feud_dinner', image: '🍷', valid: alive, title: (s, c) => `Mockery at the Table of the ${famName(s, c)}`,
    text: (s, c) => `At a great dinner, ${headName(s, c)} performs an imitation of your walk, your voice and your speeches. The guests laugh until they weep. By morning the whole city has heard.`,
    options: [
      { label: 'Laugh it off publicly.', hint: (s) => `${STAT_NAMES.oratory} check ${pct(fx.checkChance(s, 'oratory', 8))}: popularity +3; otherwise dignitas −4, stress +4`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? `Your good humour wins the city over. ${fx.popularity(s, 3)}` : `Your laugh sounds forced. ${fx.join(fx.dignitas(s, -4), fx.stress(s, 4))}`) },
      { label: 'Write a scathing pamphlet in reply.', hint: (s) => `Their house −5; ${STAT_NAMES.learning} check ${pct(fx.checkChance(s, 'learning', 9))}: dignitas +4, popularity +2; otherwise dignitas −3`, effect: (s, c) => { addRelation(s, String(c.fam), -5); return fx.roll(s, fx.checkChance(s, 'learning', 9)) ? `The pamphlet is copied all over Rome. ${fx.join(fx.dignitas(s, 4), fx.popularity(s, 2))}` : `It is clumsy and bitter. ${fx.dignitas(s, -3)}`; } },
    ],
  },
  feud_rumour: {
    id: 'feud_rumour', image: '🐍', valid: (s, c) => alive(s, c) && !!player(s).spouseId, title: (s, c) => `The ${famName(s, c)} Whisper About Your Wife`,
    text: (s, c) => `A story is going round the baths: your wife was seen leaving a young man's house at dawn. Everyone knows where it began: with the ${famName(s, c)}.`,
    options: [
      { label: 'Stand by her, loudly and publicly.', hint: () => 'Her opinion +10; dignitas −2; stress +4', effect: (s) => { const sp = s.people[player(s).spouseId!]; addOpinion(sp, 10); return fx.join(fx.dignitas(s, -2), fx.stress(s, 4)); } },
      { label: 'Have the rumour traced back and exposed.', hint: (s) => `${STAT_NAMES.intrigue} check ${pct(fx.checkChance(s, 'intrigue', 9))}: the gossips name their patron (his dignitas −30); otherwise the story spreads (dignitas −4, stress +6)`, effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'intrigue', 9))) { const h = s.people[String(c.head)]; if (h) h.dignitas = Math.max(0, h.dignitas - 30); return `The paid gossips confess, naming their patron. It is ${headName(s, c)} who looks small now.`; }
        return `The trail goes cold, and asking questions only spreads the story further. ${fx.join(fx.dignitas(s, -4), fx.stress(s, 6))}`;
      } },
    ],
  },
};

Object.assign(EVENTS, HOUSE_EVENTS);

export function nemesisHead(s: GameState): Person | undefined {
  const f = nemesis(s);
  return f ? headOf(s, f) : undefined;
}

/** Applied in candidateScore: a rival house throwing its weight behind your opponent this year. */
export function rivalOpposition(s: GameState): number {
  return s.flags.rivalOpposed === s.year ? -6 : 0;
}


ACTIONS.push(
  {
    id: 'feud_reconcile', name: 'Seek Reconciliation', category: 'social',
    desc: 'Send gifts and go-betweens to the head of the house that hates you. Gifts soften a feud, but do not end it: for that, they must accept your terms.',
    visible: (s) => !!nemesis(s),
    cost: (s) => 3000 + (nemesis(s)?.prestige ?? 0) * 100,
    blocked: (s) => notInRome(s) ?? (s.player.money < 3000 + (nemesis(s)?.prestige ?? 0) * 100 ? 'Not enough money for the gifts.' : null),
    odds: (s) => reconcileChance(s),
    run: (s) => {
      const f = nemesis(s)!;
      const paid = fx.money(s, -(3000 + f.prestige * 100));
      if (rand(s) < reconcileChance(s)) {
        const before = f.relation;
        addRelation(s, f.id, 25);
        const h = headOf(s, f);
        if (h) addOpinion(h, 20);
        return `${h ? shortName(h) : 'Their head'} receives your gifts with cold courtesy. ${paid}. (Relation with the ${gentes(f.nomen)} ${signed(f.relation - before)})${f.relation <= FEUD_CAP ? ' Gifts will soften them no further: to end the feud, offer terms.' : ''}`;
      }
      addRelation(s, f.id, 4);
      return `The gifts are accepted; the hatred is not. ${paid}. (Relation with the ${gentes(f.nomen)} +4)`;
    },
  },
  {
    id: 'feud_terms', name: 'Offer Terms of Peace', category: 'social',
    desc: 'End the feud the Roman way: give the other house something it values. A public apology costs your pride, a favour costs your influence, a blood price costs your purse. If they refuse, you have paid all the same.',
    visible: (s) => !!nemesis(s),
    blocked: (s) => notInRome(s) ?? (s.flags.feudTermsAt !== undefined && absMonth(s) - s.flags.feudTermsAt < 6 ? 'They refused your last terms: wait six months before you ask again.' : null),
    odds: (s) => termsChance(s, 'apology'),
    gain: (s) => `Odds: apology ${pct(termsChance(s, 'apology'))}, favour ${pct(termsChance(s, 'favour'))}, blood price ${pct(termsChance(s, 'price'))}. Warmer relations (gifts, calls) raise them all.`,
    arg: {
      kind: 'stat', label: 'What do you offer?',
      options: (s) => {
        const f = nemesis(s);
        const price = f ? bloodPrice(f) : 0;
        return [
          { value: 'apology', label: 'A public apology', detail: `In the Forum, before witnesses. Dignitas −${APOLOGY_DIGNITAS}. ${pct(termsChance(s, 'apology'))} they accept.` },
          { value: 'favour', label: 'A favour', detail: `Your votes and your friends for their next man in the elections. Influence −${FAVOUR_INFLUENCE}. ${pct(termsChance(s, 'favour'))} they accept.`, disabled: s.player.influence < FAVOUR_INFLUENCE ? `Needs ${FAVOUR_INFLUENCE} influence.` : undefined },
          { value: 'price', label: 'A blood price', detail: `${price.toLocaleString()} denarii, paid to the head of the house. ${pct(termsChance(s, 'price'))} they accept.`, disabled: s.player.money < price ? `Needs ${price.toLocaleString()} denarii.` : undefined },
        ];
      },
    },
    run: (s, arg) => {
      const f = nemesis(s)!;
      const kind = String(arg) as Terms;
      const paid = kind === 'apology' ? fx.dignitas(s, -APOLOGY_DIGNITAS) : kind === 'favour' ? fx.influence(s, -FAVOUR_INFLUENCE) : fx.money(s, -bloodPrice(f));
      const p = termsChance(s, kind);
      if (rand(s) < p) {
        makePeace(s, f.id);
        return fx.join(`${headOf(s, f) ? shortName(headOf(s, f)!) : 'The head of the house'} accepts, and gives you his hand in front of the Rostra. The feud with the ${gentes(f.nomen)} is over`, paid);
      }
      s.flags.feudTermsAt = absMonth(s);
      addRelation(s, f.id, -3);
      return fx.join(`The ${gentes(f.nomen)} take what you offer and laugh at it. The feud goes on`, paid, 'Relation −3');
    },
  },
  {
    id: 'feud_dirt', name: 'Dig for Dirt', category: 'law',
    desc: 'Set your informants on the rival house: bribed freedmen, old account books, angry provincials. Evidence makes a prosecution of one of them far likelier to succeed.',
    visible: (s) => !!nemesis(s),
    blocked: (s) => (s.sflags.dirtOn === s.sflags.nemesis ? 'You already have evidence against them.' : null),
    odds: (s) => dirtChance(s),
    run: (s) => {
      const f = nemesis(s)!;
      if (rand(s) < dirtChance(s)) {
        s.sflags.dirtOn = f.id;
        return `Your informants come back with a ledger of bribes taken. Prosecute any of the ${gentes(f.nomen)} ${age(s, player(s)) < 20 ? 'when you are 20 and may bring a charge' : 'now'} and the court will listen.`;
      }
      if (chance(s, 0.3)) {
        addRelation(s, f.id, -8);
        return `Your man is caught bribing their steward. The ${gentes(f.nomen)} are enraged. (Relation −8)`;
      }
      return 'Nothing useful this month.';
    },
  },
);
