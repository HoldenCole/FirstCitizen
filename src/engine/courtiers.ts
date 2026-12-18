// The Princeps' court as people. Five figures stand around the throne, each with an agenda: the freedman who
// keeps your accounts (a Narcissus, a Pallas), the prefect of the Guard, your wife, your heir, and the Stoic who
// speaks for the old Senate. Each month one may petition you. Granting raises his power and offends his rival at
// court; a courtier whose power passes 80 makes a move of his own.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, log, player, shortName } from './util';
import { currentHeir, killPerson } from './family';
import * as fx from './effects';

export type CourtRole = 'freedman' | 'prefect' | 'wife' | 'heir' | 'stoic';
export const ROLES: CourtRole[] = ['freedman', 'prefect', 'wife', 'heir', 'stoic'];
export const ROLE_NAME: Record<CourtRole, string> = { freedman: 'Freedman secretary', prefect: 'Praetorian prefect', wife: 'Your wife', heir: 'Your heir', stoic: 'Voice of the Senate' };
/** Who resents whom: what one gains, the other loses. */
export const RIVAL_OF: Record<CourtRole, CourtRole> = { freedman: 'stoic', stoic: 'freedman', prefect: 'freedman', wife: 'heir', heir: 'wife' };
const FREEDMEN = ['Narcissus', 'Pallas', 'Callistus', 'Polybius', 'Epaphroditus', 'Helius', 'Cleander', 'Parthenius'];

const isPrinceps = (s: GameState) => s.era === 'principate' && s.princepsId === s.playerId && !s.gameOver;
export const power = (s: GameState, r: CourtRole): number => s.flags[`cp_${r}`] ?? 40;
const addPower = (s: GameState, r: CourtRole, d: number) => { s.flags[`cp_${r}`] = clamp(power(s, r) + d, 0, 100); };
const live = (s: GameState, id?: string): Person | undefined => (id && s.people[id]?.alive ? s.people[id] : undefined);

/** The person in a court role, if there is one. The freedman is a name, not a person. */
export function courtier(s: GameState, r: CourtRole): Person | undefined {
  const pc = player(s);
  if (r === 'prefect') return live(s, s.sflags.prefect);
  if (r === 'wife') { const w = live(s, pc.spouseId); return w?.gender === 'f' ? w : undefined; }
  if (r === 'heir') { const h = currentHeir(s); return h && h.id !== pc.id ? h : undefined; }
  if (r === 'stoic') return live(s, s.sflags.courtStoic);
  return undefined;
}
export const freedmanName = (s: GameState) => s.sflags.courtFreedman ?? 'your freedman';
export const courtierName = (s: GameState, r: CourtRole) => (r === 'freedman' ? freedmanName(s) : courtier(s, r) ? shortName(courtier(s, r)!) : '—');
export const presentRoles = (s: GameState): CourtRole[] => ROLES.filter((r) => r === 'freedman' || !!courtier(s, r));

/** Monthly while you are Princeps: fill the court, let power settle, and bring petitions and moves. */
export function courtiersMonthly(s: GameState): void {
  if (!isPrinceps(s)) return;
  if (!s.sflags.courtFreedman) s.sflags.courtFreedman = pick(s, FREEDMEN);
  if (!live(s, s.sflags.courtStoic)) {
    const st = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && age(s, p) >= 40)
      .sort((a, b) => b.dignitas - a.dignitas)[0];
    if (st) s.sflags.courtStoic = st.id; else delete s.sflags.courtStoic;
  }
  for (const r of ROLES) s.flags[`cp_${r}`] = power(s, r) + (40 - power(s, r)) * 0.02; // influence ebbs without favour
  if (s.pending.some((e) => e.eventId.startsWith('ct_'))) return;
  const roles = presentRoles(s);
  const strong = roles.find((r) => power(s, r) >= 80);
  if (strong && s.stats.monthsPlayed - (s.flags.ctMoveAt ?? -99) >= 24 && chance(s, 0.06)) {
    s.flags.ctMoveAt = s.stats.monthsPlayed;
    s.flags[`cp_${strong}`] = Math.min(power(s, strong), 60); // having made his move, he must build his power again
    s.pending.push({ eventId: `ct_move_${strong}`, ctx: { role: strong } });
    return;
  }
  if (chance(s, 0.2)) {
    const r = pick(s, roles);
    s.pending.push({ eventId: 'ct_petition', ctx: { role: r, kind: pick(s, PETITIONS[r]).id } });
  }
}

interface Petition { id: string; ask: string; grant: (s: GameState) => string; grantHint: string }
const sf = (s: GameState, d: number) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `Senate's favour ${d >= 0 ? '+' : ''}${d}`; };
const ll = (s: GameState, d: number) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `legions' loyalty ${d >= 0 ? '+' : ''}${d}`; };

export const PETITIONS: Record<CourtRole, Petition[]> = {
  freedman: [
    { id: 'sell_post', ask: 'leave to sell the governorship of a quiet province to the highest bidder, with a share for the treasury of your house', grantHint: '+50,000 denarii; Senate\'s favour −4',
      grant: (s) => fx.join(fx.money(s, 50_000), sf(s, -4)) },
    { id: 'audit', ask: 'leave to audit the accounts of the senators who farm the taxes of Asia', grantHint: '+30,000 denarii; Senate\'s favour −3; Stoic −8',
      grant: (s) => { const st = courtier(s, 'stoic'); if (st) addOpinion(st, -8, 'Your freedman audited his friends'); return fx.join(fx.money(s, 30_000), sf(s, -3)); } },
  ],
  prefect: [
    { id: 'donative', ask: 'a donative for the Guard: 500 denarii a man, to remind them whom they serve', grantHint: '−60,000 denarii; legions\' loyalty +6',
      grant: (s) => fx.join(fx.money(s, -60_000), ll(s, 6)) },
    { id: 'police', ask: 'leave for the Guard to patrol the city and arrest whom it pleases', grantHint: 'Plots caught more often for about 3 years; popularity −3',
      grant: (s) => { s.flags.plotSuppressed = s.year + 1; return fx.join('The cohorts march through the Forum by day.', fx.popularity(s, -3)); } },
  ],
  wife: [
    { id: 'kin_consul', ask: 'a consulship for her brother', grantHint: 'Her house +15; Senate\'s favour −3',
      grant: (s) => { const w = courtier(s, 'wife'); if (w) addRelation(s, w.familyId, 15); return fx.join('Her brother takes the fasces.', sf(s, -3)); } },
    { id: 'banish', ask: 'the banishment of a senator\'s wife who mocked her at the games', grantHint: 'Senate\'s favour −4; stress −3',
      grant: (s) => fx.join('The woman sails for an island.', sf(s, -4), fx.stress(s, -3)) },
  ],
  heir: [
    { id: 'command', ask: 'a command on the frontier, to make his name with the legions', grantHint: 'Your heir gains auctoritas (+12); legions\' loyalty +2',
      grant: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 12; return fx.join('He rides north with your blessing.', ll(s, 2)); } },
    { id: 'games', ask: 'games in his name, so the people learn to cheer him', grantHint: '−40,000 denarii; heir auctoritas +6; popularity +3',
      grant: (s) => { const h = courtier(s, 'heir'); if (h && s.sflags.groomedHeir !== h.id) { s.sflags.groomedHeir = h.id; s.flags.heirAuct = 0; } s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 6; return fx.join(fx.money(s, -40_000), fx.popularity(s, 3)); } },
  ],
  stoic: [
    { id: 'trials', ask: 'that the Senate again try its own members, not your freedmen', grantHint: 'Senate\'s favour +8; any police powers you gave the Guard end',
      grant: (s) => { s.flags.plotSuppressed = s.year - 5; return fx.join('The Curia rings with something like the old voice.', sf(s, 8)); } },
    { id: 'recall', ask: 'the recall of the exiles you banished', grantHint: 'Senate\'s favour +6; dignitas +3',
      grant: (s) => fx.join('Old men come home to Rome and weep at the gates.', sf(s, 6), fx.dignitas(s, 3)) },
  ],
};

const petitionOf = (c: Record<string, unknown>) => PETITIONS[c.role as CourtRole]?.find((p) => p.id === c.kind);
const pname = (s: GameState, c: Record<string, unknown>) => courtierName(s, c.role as CourtRole);

const EV: Record<string, EventDef> = {
  ct_petition: {
    id: 'ct_petition', image: '🏛', title: (s, c) => `${pname(s, c)} Asks a Favour`,
    valid: (s, c) => isPrinceps(s) && presentRoles(s).includes(c.role as CourtRole),
    text: (s, c) => {
      const r = c.role as CourtRole; const rv = RIVAL_OF[r];
      return `${pname(s, c)} (${ROLE_NAME[r].toLowerCase()}, power ${Math.round(power(s, r))}) asks ${petitionOf(c)?.ask ?? 'a favour'}.\n\nAt court nothing is given that is not taken from someone: ${courtierName(s, rv)} (${ROLE_NAME[rv].toLowerCase()}, power ${Math.round(power(s, rv))}) will see it as a defeat.`;
    },
    options: [
      { label: 'Grant it.', hint: (s, c) => `${petitionOf(c)?.grantHint ?? ''}. Their power +15; ${ROLE_NAME[RIVAL_OF[c.role as CourtRole]]}'s power −10${power(s, c.role as CourtRole) >= 65 ? '. Past 80 power a courtier makes moves of his own' : ''}`,
        effect: (s, c) => {
          const r = c.role as CourtRole; const rv = RIVAL_OF[r];
          addPower(s, r, 15); addPower(s, rv, -10);
          const p = courtier(s, r); if (p) addOpinion(p, 10, 'You granted his petition');
          const q = courtier(s, rv); if (q) addOpinion(q, -8, `You favoured ${pname(s, c)}`);
          return fx.join(petitionOf(c)?.grant(s) ?? '', `${pname(s, c)}'s power +15`, `${courtierName(s, rv)}'s power −10`);
        } },
      { label: 'Refuse.', hint: () => 'Their power −10 and their opinion −12',
        effect: (s, c) => { const r = c.role as CourtRole; addPower(s, r, -10); const p = courtier(s, r); if (p) addOpinion(p, -12, 'You refused his petition'); return `${pname(s, c)} bows and withdraws. ${pname(s, c)}'s power −10.`; } },
      { label: 'Refer it to the Senate.', hint: () => 'Senate\'s favour +2; nobody gains power; their opinion −4',
        effect: (s, c) => { const p = courtier(s, c.role as CourtRole); if (p) addOpinion(p, -4); return fx.join('The Senate debates for a month and decides nothing, as you intended.', sf(s, 2)); } },
    ],
  },
  ct_move_freedman: {
    id: 'ct_move_freedman', image: '💰', title: (s) => `${freedmanName(s)} Sells Rome`,
    valid: (s) => isPrinceps(s),
    text: (s) => `${freedmanName(s)}, once a slave in your household, now sells consulships, citizenship and pardons from a room on the Palatine. Senators wait on him at dawn. They hate you for it, and he has grown richer than any of them.`,
    options: [
      { label: 'Let him. The money flows to you.', hint: () => '+100,000 denarii; Senate\'s favour −10', effect: (s) => fx.join('He bows lower than ever, and pays.', fx.money(s, 100_000), sf(s, -10)) },
      { label: 'Bring him down and take his fortune.', hint: () => '+40,000 denarii (most of his fortune is hidden); Senate\'s favour +8; a new freedman, who knows nothing yet, takes his place', effect: (s) => {
        const old = freedmanName(s);
        s.sflags.courtFreedman = pick(s, FREEDMEN.filter((n) => n !== old));
        s.flags.cp_freedman = 20;
        log(s, `${old} is strangled in his room on the Palatine. ${s.sflags.courtFreedman} keeps your accounts now.`, 'politics');
        return fx.join(`${old} is strangled, and his chests opened.`, fx.money(s, 40_000), sf(s, 8));
      } },
    ],
  },
  ct_move_prefect: {
    id: 'ct_move_prefect', image: '🛡', title: () => 'The Prefect Holds the Keys',
    valid: (s) => isPrinceps(s) && !!courtier(s, 'prefect'),
    text: (s) => `${courtierName(s, 'prefect')} decides who sees you and who does not. The Guard answers to him first. Men begin to say that the prefect, not the Princeps, rules Rome.`,
    options: [
      { label: 'Make him your partner in all things.', hint: () => 'Plots caught far more often; legions\' loyalty +4; he grows dangerous if he ever turns', effect: (s) => { s.flags.prefectTrusted = 1; s.flags.plotSuppressed = s.year + 2; return fx.join('You give him your seal.', ll(s, 4)); } },
      { label: 'Split the command between two prefects.', hint: () => 'His power falls to 40; his opinion −20', effect: (s) => { s.flags.cp_prefect = 40; const p = courtier(s, 'prefect'); if (p) addOpinion(p, -20, 'You halved his command'); delete s.flags.prefectTrusted; return 'You name a colleague to share his command. He smiles thinly.'; } },
    ],
  },
  ct_move_wife: {
    id: 'ct_move_wife', image: '🍷', title: () => 'The Mushrooms',
    valid: (s) => isPrinceps(s) && !!courtier(s, 'wife'),
    text: (s) => {
      const h = courtier(s, 'heir');
      return `${courtierName(s, 'wife')} has gathered half the court around her. ${h ? `She does not love ${shortName(h)}, your heir, and she has been seen with a woman named Locusta, who knows herbs.` : 'She wants the succession settled on her own kin.'} Your taster has fallen sick twice this month.`;
    },
    options: [
      { label: 'Confront her, and send her from the Palatine.', hint: () => 'Her power falls to 10; her opinion −40; stress +6', effect: (s) => { s.flags.cp_wife = 10; const w = courtier(s, 'wife'); if (w) addOpinion(w, -40, 'You sent her from court'); return fx.join('She leaves for a villa in Campania, in silence.', fx.stress(s, 6)); } },
      { label: 'Give her what she wants: her kin at the head of the succession.', hint: () => 'Your heir loses his auctoritas; heir\'s opinion −30; her power stays high', effect: (s) => { s.flags.heirAuct = 0; const h = courtier(s, 'heir'); if (h) addOpinion(h, -30, 'You set him aside'); return 'Your heir is passed over at the next games. He notices.'; } },
      { label: 'Say nothing, and eat only what your taster eats first.', hint: () => '30% chance of poison: health −25', effect: (s) => (chance(s, 0.3) ? fx.join('The mushrooms are bitter. You live, barely.', fx.health(s, -25)) : 'Your taster lives. So do you, this month.') },
    ],
  },
  ct_move_heir: {
    id: 'ct_move_heir', image: '👑', title: (s) => `${courtierName(s, 'heir')} Is Impatient`,
    valid: (s) => isPrinceps(s) && !!courtier(s, 'heir'),
    text: (s) => `${courtierName(s, 'heir')} has the legions' love and a court of his own. He asks to share your powers, the tribunicia potestas and an imperium equal to yours. Some say he is tired of waiting.`,
    options: [
      { label: 'Make him your colleague.', hint: () => 'Heir\'s auctoritas +30: the succession is much surer; Senate\'s favour −3', effect: (s) => { const h = courtier(s, 'heir')!; s.sflags.groomedHeir = h.id; s.flags.heirAuct = (s.flags.heirAuct ?? 0) + 30; addOpinion(h, 20, 'You made him your colleague'); return fx.join(`${shortName(h)} shares your powers.`, sf(s, -3)); } },
      { label: 'Remind him who rules.', hint: () => 'His power falls to 30; his opinion −30; he may plot', effect: (s) => { s.flags.cp_heir = 30; const h = courtier(s, 'heir'); if (h) addOpinion(h, -30, 'You humiliated him'); return 'You speak to him before the whole court. He goes white, and says nothing.'; } },
    ],
  },
  ct_move_stoic: {
    id: 'ct_move_stoic', image: '📜', title: (s) => `${courtierName(s, 'stoic')} Speaks of Liberty`,
    valid: (s) => isPrinceps(s) && !!courtier(s, 'stoic'),
    text: (s) => `${courtierName(s, 'stoic')} rose in the Curia and spoke of Cato and Brutus, and of the days when the Senate ruled. The young senators cheered. He has not called you a tyrant. He did not need to.`,
    options: [
      { label: 'Honour him: a second consulship.', hint: () => 'Senate\'s favour +6; your freedman loses face (power −15)', effect: (s) => { addPower(s, 'freedman', -15); return fx.join('He takes the fasces with dignity.', sf(s, 6), `${freedmanName(s)}'s power −15`); } },
      { label: 'Send him the order to open his veins.', hint: () => 'He dies; Senate\'s favour −15; plots caught more often for a year', effect: (s) => {
        const p = courtier(s, 'stoic');
        if (p) killPerson(s, p, 'by his own hand, on the order of the Princeps');
        delete s.sflags.courtStoic; s.flags.cp_stoic = 30; s.flags.plotSuppressed = s.year;
        return fx.join('He dies like Seneca, with his friends around him.', sf(s, -15));
      } },
    ],
  },
};
Object.assign(EVENTS, EV);
