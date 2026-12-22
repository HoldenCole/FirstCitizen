// The quaestor's father. In the Republic a quaestor allotted to a governor stood to him almost as a son to a
// father: the lot itself bound them, and to turn on your governor was held to be impiety. Cicero used the bond
// against Q. Caecilius, Verres' own quaestor in Sicily, who wanted to prosecute him (Divinatio in Caecilium 61-62).
// Verres himself had broken it: quaestor to the consul Cn. Papirius Carbo in 84 BC, he left his general in the civil
// war with the money entrusted to him and went over to Sulla, and Cicero made it the first count against his life
// (In Verrem 2.1.34-40). Under the emperors quaestors still served the proconsuls of the senatorial provinces (Tacitus,
// Agricola 6), so a lighter version runs until AD 284; the war chest and the desertion belong to the Republic.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, log, player, shortName, stat } from './util';
import { scheduleTrial } from './courts';
import { PROVINCES } from '../data/world';
import * as fx from './effects';
import { factionName } from './factionNames';

/** The lighter version under the emperors ends with Diocletian, when the old provinces were broken up. */
export const QP_END = 284;
/** Months between two of these scenes, and the monthly chances. */
export const QP_GAP = 4;
export const BOOKS_CHANCE = 0.12;
export const CHEST_CHANCE = 0.2;
export const OLD_CHANCE = 0.02;
/** Years after an honest term before the old governor comes asking, and the last year he may. */
export const OLD_AFTER = 3;
export const OLD_UNTIL = 30;
/** Evidence of a falsified account when it comes out. */
export const EXPOSE_STRENGTH = 60;
/** What it costs when it comes out but no charge can be brought (another trial is already waiting). */
export const EXPOSE_DIGNITAS = 8;
/** What a deserter's prosecution of his old governor or his house costs him, years later. */
export const DESERT_EDGE = 0.05;
export const DESERT_DIGNITAS = 4;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const republic = (s: GameState) => s.year < -27;
/** Verres left Carbo with the money in 83 BC: only after that can anyone say "as Verres did". */
const verres = (s: GameState) => s.year > -83;
const wealthOf = (s: GameState) => PROVINCES[s.player.staffPost?.province ?? '']?.wealth ?? 5000;

/** Every number of the governor's books: what each way of keeping them gives and costs, and the odds of exposure. */
export function booksTerms(s: GameState) {
  const intrigue = stat(player(s), 'intrigue');
  return {
    honestDignitas: 4, honestOpinion: -10,
    falseMoney: clamp(Math.round(wealthOf(s) * 0.5 / 100) * 100, 1500, 6000), falseOpinion: 15,
    /** the chance it comes out when your term ends, and if he is ever condemned (an intriguer hides it better) */
    exposeEnd: clamp(0.3 - intrigue * 0.015, 0.08, 0.3), exposeTrial: clamp(0.45 - intrigue * 0.015, 0.15, 0.45),
    senateDignitas: 2, senateInfluence: 3, senateOpinion: -25, senateRelation: -10,
  };
}

/** Every number of the war chest: stay with him, or go over with the money. */
export function chestTerms(s: GameState) {
  return {
    stayOpinion: 20, stayDignitas: 4, stayRelation: 8, stayStress: 6,
    desertMoney: clamp(Math.round(wealthOf(s) * 2 / 1000) * 1000, 6000, 20000),
    desertDignitas: -6, desertOpinion: -60, desertRelation: -30, desertFavour: 10,
  };
}

/** Every number of the old governor's request, years on. */
export const OLD_TERMS = { speakDignitas: 5, speakRelation: 12, speakOpinion: 15, speakStress: 4, refuseOpinion: -15, refuseRelation: -6, testifyPopularity: 3, testifyDignitas: -3, testifyRelation: -20, testifyOpinion: -40 };

type C = Record<string, unknown>;
const gov = (s: GameState): Person | undefined => { const sp = s.player.staffPost; const g = sp?.role === 'quaestor' ? s.people[sp.governorId] : undefined; return g && g.id !== s.playerId ? g : undefined; };
const G = (s: GameState, c: C): Person | undefined => s.people[String(c.gid)];
const gName = (s: GameState, c: C) => { const g = G(s, c); return g ? shortName(g) : 'the governor'; };
const provName = (s: GameState) => PROVINCES[s.player.staffPost?.province ?? '']?.name ?? 'the province';
/** The side a deserter goes over to: the other party in the war. */
const otherSide = (g: Person | undefined) => (g?.faction === 'populares' ? 'optimates' : 'populares');
/** An opening for a scene, never the one it had last time. */
function opening(s: GameState, key: string, n: number): number {
  const last = s.flags[key];
  const pool = Array.from({ length: n }, (_, i) => i).filter((i) => i !== last);
  const v = pick(s, pool);
  s.flags[key] = v;
  return v;
}
const absMonth = (s: GameState) => s.year * 12 + s.month;

/** Years later: prosecuting the governor you deserted, or a man of his house, reads as impiety (once a trial). */
function desertEcho(s: GameState): void {
  const t = s.player.trial;
  if (!t || t.playerRole !== 'prosecutor' || !s.sflags.qpDesertFam || s.sflags.qpEchoTrial === t.id) return;
  const d = s.people[t.defendantId];
  if (!d || (d.familyId !== s.sflags.qpDesertFam && d.id !== s.sflags.qpDesertGov)) return;
  s.sflags.qpEchoTrial = t.id;
  t.edge = (t.edge ?? 0) - DESERT_EDGE;
  const dig = fx.dignitas(s, -DESERT_DIGNITAS);
  log(s, `The Forum remembers that you were once quaestor to ${d.id === s.sflags.qpDesertGov ? shortName(d) : `a man of ${shortName(d)}'s house`}, and left him with the war chest. Your prosecution reads as impiety. (Jury −${Math.round(DESERT_EDGE * 100)}% for you, ${dig})`, 'bad');
}

/** A falsified account comes out: a charge of extortion against you, if no other trial is waiting. */
function expose(s: GameState, when: string): void {
  const g = s.people[s.sflags.qpFalseGov ?? ''];
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && p.id !== g?.id && p.familyId !== s.playerFamilyId);
  if (!s.player.trial && pool.length) {
    const pr = pick(s, pool);
    scheduleTrial(s, { charge: 'repetundae', prosecutorId: pr.id, defendantId: s.playerId, playerRole: 'defendant', strength: EXPOSE_STRENGTH });
    log(s, `${when}, the books you balanced for ${g ? shortName(g) : 'your governor'} are read against the provincials' own accounts, and the sums do not meet. ${shortName(pr)} charges you with extortion (evidence ${EXPOSE_STRENGTH}).`, 'bad');
  } else {
    log(s, `${when}, the books you balanced for ${g ? shortName(g) : 'your governor'} are read against the provincials' own accounts, and the sums do not meet. No one brings a charge, but men talk. (${fx.dignitas(s, -EXPOSE_DIGNITAS)})`, 'bad');
  }
}

export function quaestorPaterMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  desertEcho(s); // a log line, not a scene: it waits on nothing
  // a quaestor's term is short: his scenes wait for no empty month, only for one of their own or a crowded one
  if (s.pending.length > 1 || s.pending.some((p) => p.eventId.startsWith('qp_'))) return;
  const sp = s.player.staffPost;
  const g = gov(s);
  // the term is over (or he is gone): the falsified books are tested once, and again if he is ever condemned
  if (s.flags.qpFalse === 1 && !(sp && sp.governorId === s.sflags.qpFalseGov)) {
    s.flags.qpFalse = 2;
    if (chance(s, (s.flags.qpExposeEnd ?? 0) / 100)) { s.flags.qpFalse = 3; expose(s, 'When your term ends'); }
    return;
  }
  if (s.flags.qpFalse === 2) {
    const fg = s.people[s.sflags.qpFalseGov ?? ''];
    if (!fg || !fg.alive) s.flags.qpFalse = 3;
    else if (fg.exiled) { s.flags.qpFalse = 3; if (chance(s, (s.flags.qpExposeTrial ?? 0) / 100)) { expose(s, `At ${shortName(fg)}'s trial`); return; } }
  }
  if (s.sflags.qpHonestGov && !s.flags.qpHonestYear && !(sp && sp.governorId === s.sflags.qpHonestGov)) s.flags.qpHonestYear = s.year;
  if (absMonth(s) - (s.flags.qpAt ?? -1e9) < QP_GAP) return;
  // in the province, with your governor
  if (sp && g && s.year < QP_END) {
    if (s.flags.qpTerm !== sp.untilYear) { s.flags.qpTerm = sp.untilYear; s.flags.qpBooks = 0; s.flags.qpChest = 0; }
    const cause = republic(s) && (s.era === 'civil_war' || g.exiled) ? (g.exiled ? 'condemned' : 'war') : '';
    if (cause && !s.flags.qpChest && g.alive && chance(s, CHEST_CHANCE)) {
      s.flags.qpChest = 1; s.flags.qpAt = absMonth(s);
      s.pending.push({ eventId: 'qp_chest', ctx: { gid: g.id, why: cause, o: opening(s, 'qpChestOpen', 3) } });
      return;
    }
    const most = republic(s) ? 2 : 1; // once or twice a term in the Republic, once under the emperors
    if ((s.flags.qpBooks ?? 0) < most && g.alive && !g.exiled && chance(s, BOOKS_CHANCE)) {
      s.flags.qpBooks = (s.flags.qpBooks ?? 0) + 1; s.flags.qpAt = absMonth(s);
      s.pending.push({ eventId: 'qp_books', ctx: { gid: g.id, o: opening(s, 'qpBooksOpen', 4) } });
    }
    return;
  }
  // years on, in Rome: the old governor of an honest term asks you to speak for him
  const og = s.people[s.sflags.qpHonestGov ?? ''];
  const since = s.flags.qpHonestYear !== undefined ? s.year - s.flags.qpHonestYear : -1;
  if (og && !s.flags.qpOldDone && since >= OLD_AFTER && since <= OLD_UNTIL && og.alive && !og.exiled && s.player.inRome && !sp && !s.player.command && age(s, player(s)) >= 25 && chance(s, OLD_CHANCE)) {
    s.flags.qpOldDone = 1; s.flags.qpAt = absMonth(s);
    s.pending.push({ eventId: 'qp_old_governor', ctx: { gid: og.id, o: opening(s, 'qpOldOpen', 3) } });
  }
}

/** His quaestor's year in Italy itself: no harbour, no ship. */
const inItaly = (s: GameState): boolean => (s.player.staffPost?.province ?? s.player.command?.province) === 'italia';
const BOOKS_OPEN = [
  (s: GameState, c: C) => `${gName(s, c)} sends for you after dinner, alone. The year's accounts of ${provName(s)} are short, he says, by a sum he does not name: the grain bought for the army, the gifts to the cities, the costs of his escort. He would like the books to balance before they go to Rome, and he would like you to balance them.`,
  (s: GameState, c: C) => `The accounts of ${provName(s)} lie open on your table, and they do not add up. Your clerk, a careful man, shows you where: money drawn for corn that never reached the granaries. That evening ${gName(s, c)} asks, as a father asks a son, whether the books are ready.`,
  (s: GameState, c: C) => `A freedman of ${gName(s, c)}'s brings you a fresh set of tablets, already written, and asks you to copy them into the public accounts under your own seal. The sums in them are not the sums in your strongbox.`,
  (s: GameState, c: C) => `${gName(s, c)} walks with you ${inItaly(s) ? 'along the river below the camp' : `on the harbour wall in ${provName(s)}`} and speaks of the bond between a governor and his quaestor, older than any law, which makes the one a father to the other. Then he speaks of the accounts, which are short, and of how a son helps his father.`,
];

const CHEST_OPEN = [
  (s: GameState, c: C) => `${c.why === 'war' ? 'The civil war has come to the province.' : `Word comes from Rome that ${gName(s, c)} has been condemned and is to be outlawed.`} The army's pay is in your keeping: the chest is in your tent, under your seal. A rider from the other side has found his way to you at night, and he says ${verres(s) ? 'what Verres did as Carbo\'s quaestor can be done again' : 'a quaestor who brings the money brings his own welcome'}.`,
  (s: GameState, c: C) => `${c.why === 'war' ? `The legions in ${provName(s)} are wavering between ${gName(s, c)} and his enemies.` : `${gName(s, c)} has been condemned at Rome, and his own officers are slipping away.`} You hold the war chest. A quaestor who carries it over to the winning side will be welcome there, and rich.`,
  (s: GameState, c: C) => `${gName(s, c)} has trusted you with everything: his accounts, his letters, the money for the legions. ${c.why === 'war' ? 'Now the civil war has split the province, and his cause looks like losing.' : 'Now the news from Rome is that he is condemned, and the men around him are making their own peace.'} Your freedman has packed the strongboxes without being told, and waits to hear which road you take.`,
];

const OLD_OPEN = [
  (s: GameState, c: C) => `${gName(s, c)}, whose quaestor you were, has been charged with extortion for his years in the province. He comes to your door himself, older than you remember, and asks you to speak for him: a quaestor's word for his governor carries weight with a jury. His accuser, too, has sent to ask whether you kept copies of the books.`,
  (s: GameState, c: C) => `A letter in ${gName(s, c)}'s own hand: he is accused of extortion, and he reminds you that you once served him as a son serves a father. Will you stand up for him at his trial? The same week a young prosecutor waits in your atrium, hoping you will give evidence against him.`,
  (s: GameState, c: C) => `${gName(s, c)} is to be tried for extortion, and the whole Forum is waiting to see what his old quaestor will do. His friends ask you to speak in his defence; his accuser would like your honest accounts of that year read to the jury.`,
];

const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];

const EV: Record<string, EventDef> = {
  qp_books: {
    id: 'qp_books', image: '📜', title: () => 'The Governor\'s Books',
    valid: (s, c) => gov(s)?.id === String(c.gid) && !!G(s, c)?.alive,
    text: (s, c) => `${at(BOOKS_OPEN, c.o)(s, c)}\n\nA quaestor is bound to his governor, men say, almost as a son to his father. He is also bound to the treasury of the Roman people, whose books these are.`,
    options: [
      { label: 'Keep the books honestly.', hint: (s) => { const t = booksTerms(s); return `Dignitas +${t.honestDignitas}; his opinion ${t.honestOpinion}. He will not forget who kept them, and nor will his enemies`; },
        effect: (s, c) => {
          const t = booksTerms(s); const g = G(s, c);
          if (g) addOpinion(g, t.honestOpinion, 'you would not balance his books');
          if (!s.flags.qpFalse || s.sflags.qpFalseGov !== g?.id) { s.sflags.qpHonestGov = g?.id ?? ''; delete s.flags.qpHonestYear; delete s.flags.qpOldDone; }
          return fx.join(`You enter every sum as it was spent, and seal the books. ${gName(s, c)} says nothing, which is worse than shouting`, fx.dignitas(s, t.honestDignitas), `his opinion ${t.honestOpinion}`);
        } },
      { label: 'Make them balance.', hint: (s) => { const t = booksTerms(s); return `+${t.falseMoney.toLocaleString('en-US')} denarii; his opinion +${t.falseOpinion}; ${pct(t.exposeEnd)} it comes out when your term ends, ${pct(t.exposeTrial)} if he is ever condemned: then a charge of extortion against you (evidence ${EXPOSE_STRENGTH}), or dignitas −${EXPOSE_DIGNITAS} if another trial is already waiting`; },
        effect: (s, c) => {
          const t = booksTerms(s); const g = G(s, c);
          if (g) addOpinion(g, t.falseOpinion, 'you balanced his books');
          s.flags.qpFalse = 1; s.sflags.qpFalseGov = g?.id ?? '';
          s.flags.qpExposeEnd = Math.round(t.exposeEnd * 100); s.flags.qpExposeTrial = Math.round(t.exposeTrial * 100);
          if (s.sflags.qpHonestGov === g?.id) { delete s.sflags.qpHonestGov; delete s.flags.qpHonestYear; }
          return fx.join(`The corn was bought dearer, the gifts were larger, the escort cost more. The books balance, and a purse comes to your lodging`, fx.money(s, t.falseMoney), `his opinion +${t.falseOpinion}`);
        } },
      { label: 'Write to the Senate.', hint: (s) => { const t = booksTerms(s); return `Dignitas +${t.senateDignitas}, influence +${t.senateInfluence}; his opinion ${t.senateOpinion}; relation with his house ${t.senateRelation}`; },
        effect: (s, c) => {
          const t = booksTerms(s); const g = G(s, c);
          if (g) { addOpinion(g, t.senateOpinion, 'you wrote to the Senate about his accounts'); addRelation(s, g.familyId, t.senateRelation); }
          if (s.sflags.qpHonestGov === g?.id) { delete s.sflags.qpHonestGov; delete s.flags.qpHonestYear; }
          return fx.join(`Your letter goes by ${inItaly(s) ? 'a rider' : 'the next ship'}, with the true accounts. Some senators will call it duty; ${gName(s, c)}'s friends call it a son informing on his father`, fx.dignitas(s, t.senateDignitas), fx.influence(s, t.senateInfluence), `his opinion ${t.senateOpinion}`, `relation with his house ${t.senateRelation}`);
        } },
    ],
  },
  qp_chest: {
    id: 'qp_chest', image: '💰', title: () => 'The War Chest',
    valid: (s, c) => gov(s)?.id === String(c.gid) && !!G(s, c)?.alive,
    text: (s, c) => at(CHEST_OPEN, c.o)(s, c),
    options: [
      { label: 'Stay with him.', hint: (s) => { const t = chestTerms(s); return `His opinion +${t.stayOpinion}; dignitas +${t.stayDignitas}; relation with his house +${t.stayRelation}; stress +${t.stayStress}`; },
        effect: (s, c) => {
          const t = chestTerms(s); const g = G(s, c);
          if (g) { addOpinion(g, t.stayOpinion, 'you stood by him with the war chest'); addRelation(s, g.familyId, t.stayRelation); }
          return fx.join(`You send the rider away and sleep beside the chest. ${gName(s, c)} hears of it, and embraces you in front of the officers`, `his opinion +${t.stayOpinion}`, fx.dignitas(s, t.stayDignitas), `relation with his house +${t.stayRelation}`, fx.stress(s, t.stayStress));
        } },
      { label: 'Desert him, and take the chest.', hint: (s, c) => { const t = chestTerms(s); return `+${t.desertMoney.toLocaleString('en-US')} denarii; dignitas ${t.desertDignitas}; his opinion ${t.desertOpinion}; relation with his house ${t.desertRelation}${c.why === 'condemned' ? '' : `; the other side's favour (standing with the ${factionName(s, otherSide(G(s, c)))} +${t.desertFavour})`}; you leave the province; for good: prosecuting him or his house reads as impiety (jury −${Math.round(DESERT_EDGE * 100)}% for you, dignitas −${DESERT_DIGNITAS})`; },
        effect: (s, c) => {
          const t = chestTerms(s); const g = G(s, c);
          if (g) { addOpinion(g, t.desertOpinion, 'you deserted him with the war chest'); addRelation(s, g.familyId, t.desertRelation); s.sflags.qpDesertGov = g.id; s.sflags.qpDesertFam = g.familyId; }
          s.flags.qpDeserted = s.year;
          if (s.sflags.qpHonestGov === g?.id) { delete s.sflags.qpHonestGov; delete s.flags.qpHonestYear; }
          const favour = c.why === 'condemned' ? '' : fx.standing(s, otherSide(g), t.desertFavour);
          delete s.player.staffPost; delete s.flags.staffExtortionAsked; s.player.inRome = true;
          return fx.join(`You ride out before dawn with the strongboxes on mules, and do not look back. ${c.why === 'condemned' ? 'Rome asks no questions of the money you bring home.' : 'The other side receives you, and the money, with open arms.'} ${verres(s) ? 'Men will remember what Verres did, and say it of you' : 'Men will say you sold your father for a chest of silver'}`, fx.money(s, t.desertMoney), fx.dignitas(s, t.desertDignitas), `his opinion ${t.desertOpinion}`, `relation with his house ${t.desertRelation}`, favour);
        } },
    ],
  },
  qp_old_governor: {
    id: 'qp_old_governor', image: '⚖', title: () => 'Your Old Governor',
    valid: (s, c) => !!G(s, c)?.alive && !G(s, c)!.exiled,
    text: (s, c) => `${at(OLD_OPEN, c.o)(s, c)}\n\nYou kept his books honestly, and he knows it: the bond between you was never broken.`,
    options: [
      { label: 'Speak for him.', hint: () => { const t = OLD_TERMS; return `Dignitas +${t.speakDignitas}; relation with his house +${t.speakRelation}; his opinion +${t.speakOpinion}; stress +${t.speakStress}`; },
        effect: (s, c) => {
          const t = OLD_TERMS; const g = G(s, c)!;
          addOpinion(g, t.speakOpinion, 'you spoke for him at his trial'); addRelation(s, g.familyId, t.speakRelation);
          return fx.join(`You tell the jury what kind of governor he was, and what kind of father to his quaestor. Whatever they decide, the Forum sees a man who keeps faith`, fx.dignitas(s, t.speakDignitas), `relation with his house +${t.speakRelation}`, `his opinion +${t.speakOpinion}`, fx.stress(s, t.speakStress));
        } },
      { label: 'Refuse him, gently.', hint: () => `His opinion ${OLD_TERMS.refuseOpinion}; relation with his house ${OLD_TERMS.refuseRelation}`,
        effect: (s, c) => {
          const g = G(s, c)!;
          addOpinion(g, OLD_TERMS.refuseOpinion, 'you would not speak for him'); addRelation(s, g.familyId, OLD_TERMS.refuseRelation);
          return fx.join('You plead other business. He does not argue; he only looks at you a long moment before he goes', `his opinion ${OLD_TERMS.refuseOpinion}`, `relation with his house ${OLD_TERMS.refuseRelation}`);
        } },
      { label: 'Give the accuser your honest books.', hint: () => { const t = OLD_TERMS; return `Popularity +${t.testifyPopularity}; dignitas ${t.testifyDignitas} (a quaestor against his governor); relation with his house ${t.testifyRelation}; his opinion ${t.testifyOpinion}`; },
        effect: (s, c) => {
          const t = OLD_TERMS; const g = G(s, c)!;
          addOpinion(g, t.testifyOpinion, 'you gave evidence against him'); addRelation(s, g.familyId, t.testifyRelation);
          return fx.join('Your accounts are read to the jury, sum by sum. The provincials bless your name; the senators remember that a quaestor is not supposed to do this', fx.popularity(s, t.testifyPopularity), fx.dignitas(s, t.testifyDignitas), `relation with his house ${t.testifyRelation}`, `his opinion ${t.testifyOpinion}`);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
