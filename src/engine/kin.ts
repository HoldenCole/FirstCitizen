// A family that acts: kin who ask for money and places, sons who want a command, a wife's family that drags you
// into its feud, kinsmen on trial, in-laws who canvass for you or turn against you, and the decision to call on
// your kin for help. Helpers are in engine/kinState.ts. Registered into EVENTS and DECISIONS on import.
import { addBond } from './bonds';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';

type Ctx = Parameters<EventDef['text']>[1];
import { DECISIONS, type DecisionDef } from './decisions';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, addRelation, age, fmtMoney, gentes, log, player, rankOf, shortName, stat, vary } from './util';
import { kinTie } from './family';
import { isInLaw, kinName, kinsfolk } from './kinState';
import { remember } from './rivalState';
import { inTheField } from './provstate';
import { isWard } from './childState';
import { viaBusy } from './viaState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const who = (s: GameState, c: Ctx): Person => s.people[String(c.pid)];
const alive = (s: GameState, c: Ctx) => !!s.people[String(c.pid)]?.alive;
const pickOne = (s: GameState, ps: Person[]): Ctx | undefined => (ps.length ? { pid: pick(s, ps).id } : undefined);
/** Kin events are for a grown man in Rome, not a boy or an exile. */
const grown = (s: GameState) => !isWard(s) && age(s, player(s)) >= 18 && !player(s).exiled;

const loanSize = (s: GameState) => Math.round(clamp(s.player.money * 0.08, 500, 20_000) / 100) * 100;
const askers = (s: GameState) => kinsfolk(s, { minAge: 20, maxAge: 70, men: true }).filter((p) => p.opinion > -50 && !p.exiled && !s.flags[`kinloan_${p.id}`]);
/** He has a place already: on your own staff, or on another governor's. */
const placed = (s: GameState, p: Person): boolean => inTheField(s, p.id);
const climbers = (s: GameState) => kinsfolk(s, { minAge: 18, maxAge: 40, men: true }).filter((p) => !p.currentOffice && !p.exiled && !p.senator && !p.offices.length && !viaBusy(p) && !placed(s, p) && p.id !== s.player.heirId && !s.flags[`told_kinPost_${p.id}`]); // each asks once: told_ goes with the man asked (successionKeys.ts)
const sons = (s: GameState) => player(s).childrenIds.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.gender === 'm' && age(s, p) >= 18 && age(s, p) <= 35 && !p.exiled);
/** Sons who have had no post yet: a man who is or was a military tribune, or is on a staff already, does not envy other men's sons theirs. */
const idleSons = (s: GameState) => sons(s).filter((p) => p.ambition > 0.4 && !p.senator && !p.currentOffice && !p.offices.length && !inTheField(s, p.id) && !viaBusy(p));
const inLaws = (s: GameState) => kinsfolk(s, { minAge: 25, men: true, outside: true }).filter((p) => isInLaw(s, p) && !p.exiled);
/** Of what side he is: your wife's people, the man your daughter married, or another tie by marriage. */
const lawKin = (s: GameState, p: Person): 'wife' | 'son' | 'kin' => {
  const w = s.people[player(s).spouseId ?? ''], sp = s.people[p.spouseId ?? ''];
  return w && (p.id === w.fatherId || p.familyId === w.familyId || (!!w.fatherId && p.fatherId === w.fatherId)) ? 'wife' : sp?.fatherId === s.playerId ? 'son' : 'kin';
};
const CLAIM = { wife: '"Your wife\'s people are your people," he says.', son: '"My quarrels are your daughter\'s quarrels," he says.', kin: '"What is a marriage between houses for?" he says.' };
const STAND = { wife: 'Stand with your wife\'s family.', son: 'Stand with your daughter\'s husband.', kin: 'Stand with him, as kin by marriage.' };
const kinSenators = (s: GameState) => kinsfolk(s, { minAge: 25, men: true }).filter((p) => p.senator && !p.exiled);

function feudFoe(s: GameState, p: Person) {
  const fams = Object.values(s.families).filter((f) => !f.isPlayer && f.id !== p.familyId && f.prestige >= 20 && f.headId && s.people[f.headId]?.alive);
  return fams.length ? pick(s, fams) : undefined;
}

/** What has brought a kinsman to ask for money: a different trouble from one asking to the next, so that a brother who
 *  comes back in a later year does not tell the same story (tests/repetition.test.ts). */
const LOAN_TROUBLES = [
  'A ship lost, a bad harvest, a debt to a moneylender on the Via Sacra who will not wait.',
  'His steward has robbed him for years, and the farm at Tusculum is mortgaged for more than it is worth.',
  'His daughter is to be married, and the dowry he promised in a good year falls due in a bad one.',
  'Fire took the block of flats he owns on the Aventine, and with it a year\'s rents and half his tenants.',
  'He stood surety for a friend, and the friend has left Rome with the money and his creditors.',
  'The partners in a building contract have quarrelled, the work has stopped, and the men who lent on it want their money now.',
] as const;

/** A son under his father's hand has no farm, no steward and no flats of his own to lose. */
const SON_TROUBLES = [
  LOAN_TROUBLES[4],
  'It was dice, he says, when you have asked him twice. It was one night, and he thought that the next would mend it.',
  'He has lent what you gave him for the year to a man who was going to sell horses, and there were no horses.',
] as const;

/** How a kinsman asks for a start: one man's way is not another's. */
const POST_WISHES = [
  'wants a start: a place on a governor\'s staff, a clerkship at the Treasury, a word in the right ear. Every great man in Rome finds places for his kin. It is expected.',
  'has been sent to you by the women of the family, and says so at once. They would like him to be somewhere where he has to get up in the morning. He would like it to be somewhere with horses.',
  'has written out what he can do on a tablet: he can keep accounts, he can ride, he has some Greek. He puts it down in front of you, and moves it a little nearer. There must be a governor, he says, who needs a man like that.',
  'has waited until your other callers have gone. All the friends he had at school are on somebody\'s staff by now. He does not say whose fault that is. He asks if you have ever thought of him.',
  'does not ask for anything. He tells you that a place has fallen vacant with a governor you know, that it will be given away before the Ides, and that he only mentions it.',
  'came home from the country in the spring, and has been sitting in your atrium ever since. He is willing to go anywhere. He is willing to copy letters. It would take one line in your own hand.',
] as const;

const KIN_EVENTS: Record<string, EventDef> = {
  kin_loan: {
    id: 'kin_loan', image: '👛', title: (s, c) => `${shortName(who(s, c))} Needs Money`,
    weight: (s) => (grown(s) && s.player.money >= 3000 && askers(s).length ? 1.4 : 0), cooldown: 18,
    ctx: (s) => pickOne(s, askers(s)),
    valid: alive,
    text: (s, c) => `${kinName(s, who(s, c)).replace(/^./, (x) => x.toUpperCase())} comes to you privately. ${vary(s, who(s, c).fatherId === s.playerId ? SON_TROUBLES : LOAN_TROUBLES, Number(String(c.pid).replace(/\D/g, '')) || 0)} He needs ${fmtMoney(loanSize(s))} denarii, and he would rather ask family than a banker.`,
    options: [
      { label: 'Give it to him: what is family for?', hint: (s) => `−${fmtMoney(loanSize(s))} denarii; his opinion +20`, effect: (s, c) => { const amt = loanSize(s); addOpinion(who(s, c), 20, 'You gave him money when he needed it'); return fx.join(fx.money(s, -amt), `${shortName(who(s, c))} will not forget it (opinion +20)`); } },
      { label: 'Lend it, to be repaid next year with interest.', hint: (s) => `−${fmtMoney(loanSize(s))} denarii now; 80% he repays 110% in January; his opinion +8`, effect: (s, c) => { const p = who(s, c); const amt = loanSize(s); s.flags[`kinloan_${p.id}`] = amt; s.player.favours.push({ personId: p.id, dir: 'due', year: s.year, reason: 'a loan from you' }); addOpinion(p, 8, 'You lent him money when he needed it'); return fx.join(fx.money(s, -amt), `a note in your ledger: due in January (opinion +8)`); } },
      { label: 'Refuse. You are not a bank.', hint: () => 'His opinion −15', effect: (s, c) => { addOpinion(who(s, c), -15, 'You refused him money'); return `He leaves without another word (opinion −15).`; } },
    ],
  },
  kin_post: {
    id: 'kin_post', image: '📜', title: (s, c) => `A Place for ${shortName(who(s, c))}`,
    weight: (s) => (grown(s) && (player(s).senator || !!s.player.command || !!s.player.post) && climbers(s).length ? 1.2 : 0), cooldown: 30,
    ctx: (s) => pickOne(s, climbers(s)),
    valid: alive,
    text: (s, c) => `${kinName(s, who(s, c)).replace(/^./, (x) => x.toUpperCase())} ${vary(s, POST_WISHES, Number(String(c.pid).replace(/\D/g, '')) || 0)}`,
    options: [
      { label: 'Find him a place.', labelFn: (s) => (s.player.command ? 'Take him onto your own staff.' : 'Write to a friend on his behalf.'), hint: () => 'Influence −4; his opinion +20; he gains experience and standing', effect: (s, c) => { const p = who(s, c); s.flags[`told_kinPost_${p.id}`] = 1; addOpinion(p, 20, 'You found him a place'); p.dignitas += 10; p.stats.stewardship = Math.min(25, p.stats.stewardship + 1); return fx.join(fx.influence(s, -4), `${shortName(p)} has his start (opinion +20)`); } },
      { label: 'Tell him to make his own way, as you did.', hint: () => 'His opinion −12', effect: (s, c) => { s.flags[`told_kinPost_${who(s, c).id}`] = 1; addOpinion(who(s, c), -12, 'You would not help his career'); return 'He thinks you could have done more (opinion −12).'; } },
    ],
  },
  kin_son_command: {
    id: 'kin_son_command', image: '⚔️', title: (s, c) => `${shortName(who(s, c))} Wants His Chance`,
    weight: (s) => (grown(s) && idleSons(s).length ? 1.5 : 0), cooldown: 24,
    ctx: (s) => pickOne(s, idleSons(s)),
    valid: alive,
    text: (s, c) => `Your son ${shortName(who(s, c))} is ${age(s, who(s, c))} and tired of waiting. Other men's sons are military tribunes, on a general's staff, hailed in the Forum. He wants a command, or at least the road to one, and he wants you to pay for it.`,
    options: [
      { label: 'Buy him a place on a general\'s staff.', hint: (s) => `−${fmtMoney(sonCost(s))} denarii; his martial +2, dignitas +15, opinion +20; 10% he is wounded (his health −20)`, blocked: (s) => (s.player.money < sonCost(s) ? 'Not enough money' : null), effect: (s, c) => { const p = who(s, c); const cost = sonCost(s); p.stats.martial = Math.min(25, p.stats.martial + 2); p.dignitas += 15; addOpinion(p, 20, 'You gave him his chance'); const hurt = chance(s, 0.1); if (hurt) p.health = Math.max(5, p.health - 20); return fx.join(fx.money(s, -cost), `${shortName(p)} rides off to the legions (martial +2, dignitas +15, opinion +20)`, hurt ? 'He comes back with a scar and a limp (health −20)' : ''); } },
      { label: '"The Forum first. Learn the law, then the sword."', hint: () => 'His oratory +1; his opinion −10', effect: (s, c) => { const p = who(s, c); p.stats.oratory = Math.min(25, p.stats.oratory + 1); addOpinion(p, -10, 'You held him back'); return `He sulks, and learns (oratory +1, opinion −10).`; } },
      { label: 'Forbid it. He will go when you say.', hint: () => 'His opinion −25; dignitas +1', effect: (s, c) => { addOpinion(who(s, c), -25, 'You forbade him a command'); return fx.join(`The door slams (opinion −25)`, fx.dignitas(s, 1)); } },
    ],
  },
  kin_feud: {
    id: 'kin_feud', image: '🗡', title: (s, c) => `The ${gentes(s.families[who(s, c).familyId]?.nomen ?? '')} and the ${gentes(s.families[String(c.fam)]?.nomen ?? '')}`,
    weight: (s) => (grown(s) && inLaws(s).length ? 1.1 : 0), cooldown: 48,
    ctx: (s) => { const ps = inLaws(s); if (!ps.length) return undefined; const p = pick(s, ps); const f = feudFoe(s, p); return f ? { pid: p.id, fam: f.id } : undefined; },
    valid: (s, c) => alive(s, c) && !!s.families[String(c.fam)],
    text: (s, c) => { const p = who(s, c); const f = s.families[String(c.fam)]; return `${kinName(s, p).replace(/^./, (x) => x.toUpperCase())} has quarrelled with the ${gentes(f.nomen)}: an insult at a dinner, a boundary stone moved, a lawsuit. Now his whole house expects yours to stand with it. ${CLAIM[lawKin(s, p)]}`; },
    options: [
      { label: 'Stand with your wife\'s family.', labelFn: (s, c) => STAND[lawKin(s, who(s, c))], hint: (s, c) => `His opinion +20, his house +10; the ${gentes(s.families[String(c.fam)]?.nomen ?? '')} −20 and remember it`, effect: (s, c) => { const p = who(s, c); const f = s.families[String(c.fam)]; addOpinion(p, 20, 'You stood with his house in its feud'); addRelation(s, p.familyId, 10); addRelation(s, f.id, -20); remember(s, f.id, 'you took sides against them in a feud', 'insult'); return `You make it known whose side you are on. ${shortName(p)}'s house +10; the ${gentes(f.nomen)} −20.`; } },
      { label: 'Offer to mediate.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: both houses +8, his opinion +5 and dignitas +3; or both houses −5`, effect: (s, c) => { const p = who(s, c); const f = s.families[String(c.fam)]; if (fx.roll(s, fx.checkChance(s, 'oratory', 7))) { addRelation(s, p.familyId, 8); addRelation(s, f.id, 8); addOpinion(p, 5, 'You made peace in his feud'); return fx.join('A dinner, a compromise, a handshake. Both houses are grateful (+8 each)', fx.dignitas(s, 3)); } addRelation(s, p.familyId, -5); addRelation(s, f.id, -5); return 'Each side thinks you favoured the other (both −5).'; } },
      { label: 'Stay out of it.', hint: () => 'His opinion −12', effect: (s, c) => { addOpinion(who(s, c), -12, 'You would not stand with his house'); return `${{ wife: 'He expected more of the man who married into his house', son: 'He expected more of his wife\'s father', kin: 'He expected more of a kinsman' }[lawKin(s, who(s, c))]} (opinion −12).`; } },
    ],
  },
  kin_trial: {
    id: 'kin_trial', image: '⚖️', title: (s, c) => `${shortName(who(s, c))} on Trial`,
    weight: (s) => (grown(s) && kinSenators(s).length ? 0.9 : 0), cooldown: 72,
    ctx: (s) => pickOne(s, kinSenators(s)),
    valid: alive,
    text: (s, c) => `${kinName(s, who(s, c)).replace(/^./, (x) => x.toUpperCase())} has been charged with extortion in his province. The trial is in a month. A man is judged by who stands beside him on the benches, and he has asked for you.`,
    options: [
      { label: 'Defend him yourself.', hint: (s, c) => `${pct(defendOdds(s))} he is acquitted: his opinion +30${who(s, c).familyId === s.playerFamilyId ? '' : ', his house +10, and he owes you (beneficium)'}, dignitas +6. If he is condemned: exile for him, dignitas −3 (his opinion +10, grateful you tried)`, effect: (s, c) => { const p = who(s, c); if (rand(s) < defendOdds(s)) { addOpinion(p, 30, 'You defended him in court'); addRelation(s, p.familyId, 10); const owes = p.familyId !== s.playerFamilyId; if (owes) addBond(s, 'beneficium', p.id, 'you defended him on a capital charge'); return fx.join(`Absolvo. ${shortName(p)} walks free, and tells everyone who saved him (opinion +30)`, fx.dignitas(s, 6), owes ? 'he owes you (beneficium)' : ''); } addOpinion(p, 10, 'You defended him in court'); p.exiled = true; p.currentOffice = undefined; log(s, `${shortName(p)} is condemned and goes into exile despite your defence.`, 'bad'); return fx.join(`Condemno. ${shortName(p)} goes into exile, grateful you tried (opinion +10)`, fx.dignitas(s, -3)); } },
      { label: 'Pay for the best advocate in Rome.', hint: () => '−3,000; 55% he is acquitted (his opinion +15)', blocked: (s) => (s.player.money < 3000 ? 'Not enough money' : null), effect: (s, c) => { const p = who(s, c); const won = rand(s) < 0.55; addOpinion(p, won ? 15 : 5, 'You paid for his defence'); if (!won) { p.exiled = true; p.currentOffice = undefined; } return fx.join(fx.money(s, -3000), won ? `${shortName(p)} is acquitted (opinion +15)` : `${shortName(p)} is condemned and goes into exile (opinion +5)`); } },
      { label: 'Keep your distance. His guilt is not yours.', hint: () => 'His opinion −30; his house −10 and remembers', effect: (s, c) => { const p = who(s, c); addOpinion(p, -30, 'You abandoned him at his trial'); addRelation(s, p.familyId, -10); if (p.familyId !== s.playerFamilyId) remember(s, p.familyId, 'you abandoned their man at his trial', 'court'); return `You are out of Rome on the day. He notices (opinion −30).`; } },
    ],
  },
  kin_canvass: {
    id: 'kin_canvass', image: '🗳', title: (s, c) => `${shortName(who(s, c))} Offers His Clients`,
    weight: (s) => (grown(s) && s.player.candidacy && kinSenators(s).some((p) => p.opinion >= 40 && p.familyId !== s.playerFamilyId && !s.player.candidacy!.endorsements.includes(p.familyId)) ? 3 : 0), cooldown: 12,
    ctx: (s) => pickOne(s, kinSenators(s).filter((p) => p.opinion >= 40 && p.familyId !== s.playerFamilyId && !s.player.candidacy?.endorsements.includes(p.familyId))),
    valid: (s, c) => alive(s, c) && !!s.player.candidacy,
    text: (s, c) => `${kinName(s, who(s, c)).replace(/^./, (x) => x.toUpperCase())} sends word: his clients and his house will canvass for you in the ${s.player.candidacy ? 'coming election' : 'election'}. Family helps family. He will, of course, remember it.`,
    options: [
      { label: 'Accept, with thanks.', hint: () => 'His house endorses your candidacy; you owe him a favour', effect: (s, c) => { const p = who(s, c); s.player.candidacy?.endorsements.push(p.familyId); s.player.favours.push({ personId: p.id, dir: 'owed', year: s.year, reason: 'his canvassing for your election' }); addOpinion(p, 5, 'You accepted his help'); return `The ${gentes(s.families[p.familyId].nomen)} canvass the tribes for you. You owe ${shortName(p)} a favour.`; } },
      { label: 'Decline politely: you will win on your own.', hint: () => 'His opinion −3', effect: (s, c) => { addOpinion(who(s, c), -3, 'You declined his help'); return 'He shrugs (opinion −3).'; } },
    ],
  },
  kin_turns: {
    id: 'kin_turns', image: '🐍', title: (s, c) => `${shortName(who(s, c))} Speaks Against You`,
    weight: (s) => (grown(s) && inLaws(s).some((p) => p.opinion <= -30) ? 2 : 0), cooldown: 24,
    ctx: (s) => pickOne(s, inLaws(s).filter((p) => p.opinion <= -30)),
    valid: alive,
    text: (s, c) => `Word reaches you that ${kinName(s, who(s, c))} is telling every dinner table in Rome what ${who(s, c).gender === 'f' ? 'she' : 'he'} thinks of you. Coming from your own ${who(s, c).familyId === s.people[player(s).spouseId ?? '']?.bornIn ? 'wife\'s family' : 'kin'}, it is believed.`,
    options: [
      { label: 'Send him a generous gift.', hint: (s) => `−${fmtMoney(giftCost(s))} denarii; his opinion +25`, blocked: (s) => (s.player.money < giftCost(s) ? 'Not enough money' : null), effect: (s, c) => { addOpinion(who(s, c), 25, 'A gift to make peace'); return fx.join(fx.money(s, -giftCost(s)), `Silver cups, and a warm letter. He goes quiet (opinion +25)`); } },
      { label: 'Confront him.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 6))}: he backs down (his dignitas −5); or dignitas −3 and his opinion −10`, effect: (s, c) => { const p = who(s, c); if (fx.roll(s, fx.checkChance(s, 'intrigue', 6))) { p.dignitas = Math.max(0, p.dignitas - 5); return `You remind him of a few things about his own past. He stops talking.`; } addOpinion(p, -10, 'You confronted him'); return fx.join('He tells the story of the confrontation too', fx.dignitas(s, -3)); } },
      { label: 'Ignore it.', hint: () => 'Dignitas −2', effect: (s) => fx.join('Let him talk', fx.dignitas(s, -2)) },
    ],
  },
};

function sonCost(s: GameState): number { return Math.round(clamp(s.player.money * 0.05, 1500, 8000) / 100) * 100; }
function giftCost(s: GameState): number { return 500 + rankOf(s, player(s)) * 500; }
function defendOdds(s: GameState): number { return clamp(0.35 + stat(player(s), 'oratory') * 0.025, 0.2, 0.85); }

Object.assign(EVENTS, KIN_EVENTS);

// ————— calling on your kin —————
function callOdds(s: GameState, id?: string): number {
  const p = id ? s.people[id] : undefined;
  if (!p) return 0;
  return clamp(0.2 + p.opinion / 100, 0.05, 0.95);
}
function callGift(s: GameState, p: Person): number {
  const wealth = s.families[p.familyId]?.wealth ?? 20_000;
  return Math.round(clamp(wealth * 0.01, 1000, 15_000) / 100) * 100;
}

const KIN_DECISIONS: DecisionDef[] = [
  {
    id: 'call_on_kin', name: 'Call on Your Kin', group: 'regular', cooldown: 12,
    desc: 'Ask a kinsman or an in-law for help: money from his house, or his friends\' support in the Senate. The warmer he feels, the likelier he says yes, and asking cools him a little either way.',
    gate: { minAge: 18 },
    shown: (s) => !isWard(s),
    arg: {
      kind: 'person', label: 'Whom will you ask?',
      options: (s) => kinsfolk(s, { minAge: 20, men: true }).filter((p) => !p.exiled).sort((a, b) => b.opinion - a.opinion).slice(0, 20).map((p) => ({
        value: p.id, label: `${shortName(p)} · your ${kinTie(s, p)}`,
        detail: `opinion ${p.opinion > 0 ? '+' : p.opinion < 0 ? '−' : ''}${Math.abs(p.opinion)} · ${pct(callOdds(s, p.id))} he helps · ${p.senator ? `a senator: money or votes` : `money (up to ${fmtMoney(callGift(s, p))} denarii)`}`,
      })),
    },
    odds: callOdds,
    run: (s, id) => {
      const p = id ? s.people[id] : undefined;
      if (!p) return 'He is gone.';
      if (rand(s) < callOdds(s, id)) {
        addOpinion(p, -8, 'You called on his help');
        if (p.senator && chance(s, 0.5)) return fx.join(`${shortName(p)} brings his friends in the Senate to your side`, fx.influence(s, 6), `his opinion −8`);
        const g = callGift(s, p);
        return fx.join(`${shortName(p)} opens his strongbox for family`, fx.money(s, g), `his opinion −8`);
      }
      addOpinion(p, -5, 'You asked too much of him');
      return `${shortName(p)} has troubles of his own, he says (opinion −5).`;
    },
  },
];
DECISIONS.push(...KIN_DECISIONS);
