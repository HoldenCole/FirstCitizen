// Kin with their own ambitions: a son or brother who stands for office and asks for your backing, a brother
// who resents what you inherited, and a wife whose salon makes moves of its own. Registered into EVENTS on import.
import { pollYear, sincePolls, toPolls, votedYear, winterPolls } from './romanYear';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { OFFICES } from '../data/offices';
import { collegeBarred, eligibility, threeHold } from './elections';
import { kinTie } from './family';
import { electionNews } from './historyLock';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { imperialNames } from './factionNames';
import { isChristian } from './religionState';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, fmtMoney, gentes, log, player, shortName, stat, yearLabel } from './util';
import * as fx from './effects';

type Ctx = Parameters<EventDef['text']>[1];
const pct = (p: number) => `${Math.round(p * 100)}%`;
const who = (s: GameState, c: Ctx): Person => s.people[String(c.pid)];
const alive = (s: GameState, c: Ctx) => !!s.people[String(c.pid)]?.alive;
const grown = (s: GameState) => !isWard(s) && age(s, player(s)) >= 18 && !player(s).exiled && !isCaptive(s);
const tie = (s: GameState, p: Person) => kinTie(s, p) ?? 'kinsman';

// ——— A kinsman stands for office ———

/** The offices a kinsman of yours may seek, highest first. */
const LADDER = ['consul', 'praetor', 'aedile', 'quaestor', 'military_tribune'];
const BASE: Record<string, number> = { consul: 0.2, praetor: 0.3, aedile: 0.35, quaestor: 0.45, military_tribune: 0.6 };
/** How much your backing adds. */
export const BACK_FULL = 0.25;
export const BACK_NAME = 0.1;

/** The men of your own house who could stand this year, with the office each would seek. */
export function kinCandidates(s: GameState): { p: Person; office: string }[] {
  const pc = player(s);
  const out: { p: Person; office: string }[] = [];
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.id === pc.id || p.gender !== 'm' || p.familyId !== s.playerFamilyId || p.exiled || p.currentOffice) continue;
    if (p.id === s.sflags.oldHead) continue; // he gave the house over: he stands for nothing more (family.ts handHouse)
    // the next step up: never a junior post he has already held (the consulship and praetorship may come round again)
    const office = LADDER.find((o) => eligibility(s, p, o).ok && !(['military_tribune', 'quaestor', 'aedile', 'tribune_plebs'].includes(o) && p.offices.some((x) => x.office === o)));
    if (office && !(s.player.candidacy?.year === pollYear(s) && s.player.candidacy.office === office)) out.push({ p, office });
  }
  return out;
}

/** His odds with a given backing: the office, his oratory, your name. */
export function kinOdds(s: GameState, p: Person, office: string, backing: 'full' | 'name' | 'bought' | 'clients'): number {
  const yours = clamp(player(s).dignitas / 2000, 0, 0.1);
  return clamp((BASE[office] ?? 0.3) + stat(p, 'oratory') * 0.01 + yours + ({ full: BACK_FULL, name: BACK_NAME, bought: BACK_FULL + 0.15, clients: BACK_FULL + 0.05 }[backing]), 0.05, 0.9);
}

export const kinBackCost = (s: GameState) => Math.round(clamp(s.player.money * 0.04, 3000, 25_000) / 100) * 100;
export const kinBuyCost = (s: GameState) => kinBackCost(s) * 2 + 10_000;

/** The herald's names for a consulship or a censorship decided a month after the vote. The player is not among them here
 *  (his own poll is told in its month), and once a kinsman has a seat the names are this game's own. */
function toldElected(s: GameState, office: string, seats: string[]): string | undefined {
  if (office !== 'consul' && office !== 'censor') return undefined;
  return electionNews(s, office, seats.map((id) => shortName(s.people[id])), seats.some((id) => s.people[id]?.familyId === s.playerFamilyId), votedYear(s));
}

/** Called each month: in the spring a kinsman may ask for your backing; the month after the elections, his result. */
export function kinAmbitionsMonthly(s: GameState): void {
  // no tribes choose after AD 14, nor while two men fight for the throne (imperialNames covers both)
  if (s.gameOver) return;
  if ((imperialNames(s) && s.year >= 14) || threeHold(s)) { delete s.player.kinRun; return; }
  const run = s.player.kinRun;
  // the month after the comitia: did he win?
  if (run && run.year === votedYear(s) && sincePolls(s) === 1) {
    s.player.kinRun = undefined;
    const p = s.people[run.pid];
    const seats = s.electedNext[run.office];
    const names = () => { const t = seats?.length ? toldElected(s, run.office, seats) : undefined; if (t) log(s, t, 'politics'); };
    if (!p?.alive || p.exiled || !seats?.length) { names(); return; }
    let won = chance(s, run.odds);
    let barred = false;
    let out: Person | undefined;
    if (won) {
      // he takes the last seat from a man of no house of yours (never from you); the college rules (collegeBarred) can still
      // pass him over: no two of one gens in a college of two, no second consulship inside ten years
      const fits = (k: number) => !collegeBarred(s, run.office, run.year, p.id, seats.filter((_, j) => j !== k));
      const i = [...seats].reverse().findIndex((id, k) => id !== s.playerId && !s.people[id]?.hist && fits(seats.length - 1 - k));
      const at = i >= 0 ? seats.length - 1 - i : seats.findIndex((id, k) => id !== s.playerId && fits(k));
      if (at < 0) { won = false; barred = true; } else { out = s.people[seats[at]]; seats[at] = p.id; }
    }
    // the names were kept back in the month of the vote: they are told now, as the poll left them
    names();
    if (out && run.office === 'consul') log(s, `${shortName(p)} took the last place from ${shortName(out)}, who had counted on it, and goes home without the office.`, 'politics');
    s.pending.push({ eventId: 'kin_stands_result', ctx: { pid: p.id, office: run.office, won: won ? 1 : 0, backed: run.backed, barred: barred ? 1 : 0 } });
    return;
  }
  // the spring: one of your house asks to stand, at most every other year
  if (toPolls(s) !== 3 || run || !grown(s) || s.pending.length) return;
  if (s.flags.kinRunYear !== undefined && s.year - s.flags.kinRunYear < 2) return;
  const cands = kinCandidates(s);
  if (!cands.length || !chance(s, 0.6)) return;
  const c = pick(s, cands);
  s.flags.kinRunYear = s.year;
  s.pending.push({ eventId: 'kin_stands', ctx: { pid: c.p.id, office: c.office } });
}

const officeName = (c: Ctx) => OFFICES[String(c.office)]?.name ?? String(c.office);

// ——— A brother who resents you ———

const brothers = (s: GameState) => {
  const pc = player(s);
  return Object.values(s.people).filter((p) => p.alive && p.id !== pc.id && p.gender === 'm' && !p.exiled && age(s, p) >= 20
    && ((pc.fatherId && p.fatherId === pc.fatherId) || (pc.motherId && p.motherId === pc.motherId)));
};
const isHead = (s: GameState) => s.families[s.playerFamilyId]?.headId === s.playerId;
const shareCost = (s: GameState) => Math.round(clamp(s.player.money * 0.15, 2000, 60_000) / 100) * 100;
/** The quarrel is over what the father left: with a brother by the same father, once that father is dead. */
const coheirs = (s: GameState) => { const f = player(s).fatherId; return f && !s.people[f]?.alive ? brothers(s).filter((p) => p.fatherId === f) : []; };
const sorePoint = (s: GameState) => coheirs(s).filter((p) => p.opinion < 15 && !s.flags[`brShare_${p.id}`]);
const sore = (s: GameState) => coheirs(s).filter((p) => s.flags[`brShare_${p.id}`] === 2 && p.opinion < -20 && !s.flags[`brTurned_${p.id}`]);

// ——— A wife whose salon makes its own moves ———

const wife = (s: GameState): Person | undefined => { const id = player(s).spouseId; const w = id ? s.people[id] : undefined; return w?.alive && w.gender === 'f' ? w : undefined; };
const salonHouses = (s: GameState) => Object.values(s.families).filter((f) => !f.isPlayer && f.prestige >= 15 && f.id !== s.sflags.nemesis);

const EV: Record<string, EventDef> = {
  kin_stands: {
    id: 'kin_stands', image: '🗳', title: (s, c) => `${shortName(who(s, c))} Will Stand`,
    valid: (s, c) => alive(s, c) && String(c.pid) !== s.sflags.oldHead && !(imperialNames(s) && s.year >= 14),
    text: (s, c) => { const p = who(s, c); return `Your ${tie(s, p)} ${shortName(p)} has made up his mind: this ${winterPolls(s) ? 'winter' : 'summer'} he stands for ${officeName(c)}. He has the age and the right, and he has been canvassing quietly since the ${winterPolls(s) ? 'summer' : 'winter'}. Now he asks for what only you can give him: your name, your clients in the Forum each morning, and your purse.`; },
    options: [
      { label: 'Back him with everything you have.', hint: (s, c) => `−${fmtMoney(kinBackCost(s))} denarii, influence −8; his odds ${pct(kinOdds(s, who(s, c), String(c.office), 'full'))}; his opinion +15`,
        effect: (s, c) => { const p = who(s, c); const odds = kinOdds(s, p, String(c.office), 'full'); s.player.kinRun = { pid: p.id, office: String(c.office), year: pollYear(s), odds, backed: 'full' }; addOpinion(p, 15, 'You backed his candidacy with everything you had'); return fx.join(`Your clients walk the Forum for him every morning (his odds ${pct(odds)})`, fx.money(s, -kinBackCost(s)), fx.influence(s, -8)); } },
      { label: 'Lend him your name, and no more.', hint: (s, c) => `Influence −3; his odds ${pct(kinOdds(s, who(s, c), String(c.office), 'name'))}`,
        effect: (s, c) => { const p = who(s, c); const odds = kinOdds(s, p, String(c.office), 'name'); s.player.kinRun = { pid: p.id, office: String(c.office), year: pollYear(s), odds, backed: 'name' }; return fx.join(`He stands as a man of your house (his odds ${pct(odds)})`, fx.influence(s, -3)); } },
      { label: 'Buy the tribes for him.', hint: (s, c) => `−${fmtMoney(kinBuyCost(s))} denarii; his odds ${pct(kinOdds(s, who(s, c), String(c.office), 'bought'))}; his opinion +15. If he wins, 25% the bribery comes out: your bribery exposure +10, dignitas −5`,
        blocked: (s) => (s.player.money < kinBuyCost(s) ? `You need ${fmtMoney(kinBuyCost(s))} denarii.` : null),
        effect: (s, c) => { const p = who(s, c); const odds = kinOdds(s, p, String(c.office), 'bought'); s.player.kinRun = { pid: p.id, office: String(c.office), year: pollYear(s), odds, backed: 'bought' }; addOpinion(p, 15, 'You bought the tribes for him'); return fx.join(`Your agents carry purses to the heads of the tribes (his odds ${pct(odds)})`, fx.money(s, -kinBuyCost(s))); } },
      { label: 'Give him your own clients, and go without them yourself.', hint: (s, c) => `Free; his odds ${pct(kinOdds(s, who(s, c), String(c.office), 'clients'))}; his opinion +20. Your own elections this year and next −5`,
        effect: (s, c) => { const p = who(s, c); const odds = kinOdds(s, p, String(c.office), 'clients'); s.player.kinRun = { pid: p.id, office: String(c.office), year: pollYear(s), odds, backed: 'clients' }; s.flags.kinClientsUntil = s.year + 1; addOpinion(p, 20, 'You gave him your own clients'); return `Every man who greets you in the morning now walks the Forum for ${shortName(p)} instead (his odds ${pct(odds)}; your own elections −5 until ${yearLabel(s.year + 1)})`; } },
      { label: 'Tell him to wait a year.', hint: () => 'He does not stand; his opinion −15',
        effect: (s, c) => { addOpinion(who(s, c), -15, 'You told him to wait his turn'); const p = who(s, c); return `${p.id === player(s).fatherId ? 'He is your father, and he hears it from his son. He gets up, and looks for his cloak himself, and goes out without a word' : age(s, p) > age(s, player(s)) ? 'He says that he has waited longer than you have lived in this house as a man. But he does not stand' : 'He bows to the head of the house, and goes out without a word'} (opinion −15).`; } },
    ],
  },
  kin_stands_result: {
    id: 'kin_stands_result', image: '🗳', title: (s, c) => (c.won ? `${shortName(who(s, c))} Is Elected` : `${shortName(who(s, c))} Is Beaten`),
    text: (s, c) => (c.won
      ? `The tribes have spoken, and among the names the herald reads is ${shortName(who(s, c))}'s. He will be ${officeName(c)} next year: another man of your house in the Fasti.`
      : c.barred
        ? `The centuries gave ${shortName(who(s, c))} the votes, but the presiding magistrate refused to return him: the law will not seat two men of one gens in a college of two, nor make a man consul twice inside ten years. He took it well in the Forum, and badly at home.`
        : `The herald reads the names, and ${shortName(who(s, c))}'s is not among them. He took it well in the Forum, and badly at home.`),
    options: [{ label: 'So it goes.', hint: (_s, c) => (c.won ? `Dignitas +3; his opinion +10${c.backed === 'bought' ? '; 25% the bribery comes out (bribery exposure +10, dignitas −5)' : ''}` : c.backed !== 'name' ? 'His opinion −3' : 'His opinion −8: he thinks your purse would have made the difference'), effect: (s, c) => {
      const p = who(s, c);
      if (c.won) {
        addOpinion(p, 10, 'He won office as a man of your house');
        s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(p)} was elected ${officeName(c)}.`);
        log(s, `${shortName(p)}, your ${tie(s, p)}, is elected ${officeName(c)}.`, 'good');
        if (c.backed === 'bought' && chance(s, 0.25)) {
          s.player.bribeRisk += 10;
          return fx.join(`Your house's name is on the lists again, and so is the price: the tribes talk about who paid them`, fx.dignitas(s, 3), fx.dignitas(s, -5), 'bribery exposure +10');
        }
        return fx.join(`Your house's name is on the lists again`, fx.dignitas(s, 3));
      }
      addOpinion(p, c.backed !== 'name' ? -3 : -8, 'He lost an election as a man of your house');
      return `He will try again (opinion ${c.backed !== 'name' ? '−3' : '−8'}).`;
    } }],
  },
  kin_brother_share: {
    id: 'kin_brother_share', image: '⚖️', title: (s, c) => `${shortName(who(s, c))} Wants His Share`,
    weight: (s) => (grown(s) && isHead(s) && sorePoint(s).length ? 0.8 : 0), cooldown: 36,
    ctx: (s) => { const b = sorePoint(s); return b.length ? { pid: pick(s, b).id } : undefined; },
    valid: alive,
    text: (s, c) => { const p = who(s, c); return `Your brother ${shortName(p)} has had too much wine, or just enough. Your father left you the house, the land and the name, he says, and him a younger son's portion and a lifetime of being introduced as your brother. He wants a share: ${fmtMoney(shareCost(s))} denarii, or a place worthy of the blood you share.`; },
    options: [
      { label: 'Give him his share.', hint: (s) => `−${fmtMoney(shareCost(s))} denarii; his opinion +30`, effect: (s, c) => { const p = who(s, c); s.flags[`brShare_${p.id}`] = 1; addOpinion(p, 30, 'You gave him a share of the inheritance'); return fx.join(`${shortName(p)} embraces you, and means it (opinion +30)`, fx.money(s, -shareCost(s))); } },
      { label: 'Find him a place instead.', hint: () => 'Influence −6; his opinion +15', effect: (s, c) => { const p = who(s, c); s.flags[`brShare_${p.id}`] = 1; addOpinion(p, 15, 'You found him a place'); p.dignitas += 8; return fx.join(`A post on a governor's staff: not what he asked, but something (opinion +15)`, fx.influence(s, -6)); } },
      { label: 'Refuse. The law is the law.', hint: () => 'His opinion −25. A brother refused may become a brother who talks', effect: (s, c) => { const p = who(s, c); s.flags[`brShare_${p.id}`] = 2; addOpinion(p, -25, 'You refused him a share of the inheritance'); return `He leaves your house, and does not come to dinner again (opinion −25).`; } },
    ],
  },
  kin_brother_turns: {
    id: 'kin_brother_turns', image: '🐍', title: (s, c) => `${shortName(who(s, c))} Goes to Your Enemies`,
    weight: (s) => (grown(s) && sore(s).length ? 1 : 0), cooldown: 24,
    ctx: (s) => { const b = sore(s); return b.length ? { pid: pick(s, b).id } : undefined; },
    valid: alive,
    text: (s, c) => { const p = who(s, c); const f = s.sflags.nemesis ? s.families[s.sflags.nemesis] : undefined; return `Your steward hears it in the baths: your brother ${shortName(p)} has been dining with ${f ? `the ${gentes(f.nomen)}` : 'your enemies'}, and talking. About your accounts, your father's will, and what you paid for the votes in your last campaign. He knows a great deal. He is your brother.`; },
    options: [
      { label: 'Buy his silence.', hint: (s) => `−${fmtMoney(shareCost(s))} denarii; his opinion +20`, effect: (s, c) => { const p = who(s, c); s.flags[`brTurned_${p.id}`] = 1; addOpinion(p, 20, 'You paid what he asked at last'); return fx.join('He stops talking. For now', fx.money(s, -shareCost(s))); } },
      { label: 'Go to him yourself, and make peace before the household gods.', labelFn: (s) => (isChristian(s) ? 'Go to him yourself, and make peace.' : 'Go to him yourself, and make peace before the household gods.'), hint: (s) => `Dignitas −4; ${pct(clamp(0.4 + stat(player(s), 'oratory') * 0.02, 0.4, 0.85))} he is won back (opinion +35); if not, bribery exposure +6`,
        effect: (s, c) => { const p = who(s, c); s.flags[`brTurned_${p.id}`] = 1; const odds = clamp(0.4 + stat(player(s), 'oratory') * 0.02, 0.4, 0.85); if (chance(s, odds)) { addOpinion(p, 35, isChristian(s) ? 'You came to him and made peace' : 'You made peace with him before the household gods'); return fx.join('You weep, both of you, and it is over', fx.dignitas(s, -4)); } s.player.bribeRisk += 6; return fx.join('He hears you out, and goes back to them', fx.dignitas(s, -4), 'Bribery exposure +6'); } },
      { label: 'Cut him off. He is no brother of yours.', hint: () => 'Bribery exposure +6; his opinion −30; men respect a hard head of house (dignitas +2)', effect: (s, c) => { const p = who(s, c); s.flags[`brTurned_${p.id}`] = 1; addOpinion(p, -30, 'You disowned him'); s.player.bribeRisk += 6; s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} cast off his brother ${shortName(p)}.`); return fx.join('What he knows goes to your enemies', 'Bribery exposure +6', fx.dignitas(s, 2)); } },
    ],
  },
  wife_salon_move: {
    id: 'wife_salon_move', image: '🍯', title: (s) => `${shortName(wife(s)!)} Has Been Busy`,
    weight: (s) => { const w = wife(s); return grown(s) && w && s.player.inRome && stat(w, 'intrigue') >= 5 && salonHouses(s).length ? 0.7 : 0; }, cooldown: 30,
    ctx: (s) => { const fs = salonHouses(s); return fs.length ? { fam: pick(s, fs).id, kind: chance(s, 0.6) ? 'court' : 'quarrel' } : undefined; },
    valid: (s, c) => !!wife(s) && !!s.families[String(c.fam)],
    text: (s, c) => { const w = wife(s)!; const f = s.families[String(c.fam)]; return c.kind === 'court'
      ? `${shortName(w)} did not ask you. Over three months of dinners she has made a friend of the mother of the ${gentes(f.nomen)}, and now the ${gentes(f.nomen)} expect something: ${player(s).senator ? 'your vote with theirs when the Senate next divides' : 'your clients behind their man at the next elections'}, and a word for their son. It was well done. It was also done in your name.`
      : `${shortName(w)} has quarrelled with the wife of the head of the ${gentes(f.nomen)}, in front of half the matrons of the Palatine, over a seat at a dinner. It is the talk of the city. The ${gentes(f.nomen)} want an apology, from her or from you.`; },
    options: [
      { label: 'Stand by her.', labelFn: (_s, c) => (c.kind === 'court' ? 'Honour what she promised.' : 'Stand by her.'), hint: (_s, c) => (c.kind === 'court' ? 'Relation with the house +10, influence −4; her opinion +10' : 'Relation with the house −8; her opinion +15'),
        effect: (s, c) => { const w = wife(s)!; const f = s.families[String(c.fam)]; if (c.kind === 'court') { addRelation(s, f.id, 10); addOpinion(w, 10, 'You honoured what she promised'); return fx.join(`The ${gentes(f.nomen)} count you a friend (relation +10)`, fx.influence(s, -4)); } addRelation(s, f.id, -8); addOpinion(w, 15, 'You stood by her in her quarrel'); return `The ${gentes(f.nomen)} are cold to you now (relation −8), and your wife will not forget it (opinion +15).`; } },
      { label: 'Undo it.', labelFn: (_s, c) => (c.kind === 'court' ? 'Tell the house she spoke out of turn.' : 'Have her apologise.'), hint: (_s, c) => (c.kind === 'court' ? 'Relation with the house −4; her opinion −15' : 'Relation with the house +4; her opinion −12'),
        effect: (s, c) => { const w = wife(s)!; const f = s.families[String(c.fam)]; if (c.kind === 'court') { addRelation(s, f.id, -4); addOpinion(w, -15, 'You disowned what she had arranged'); return `The ${gentes(f.nomen)} are puzzled, and your wife is furious (relation −4, her opinion −15).`; } addRelation(s, f.id, 4); addOpinion(w, -12, 'You made her apologise'); return `She apologises, beautifully, and does not speak to you for a week (relation +4, her opinion −12).`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
