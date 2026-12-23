// Courts as places with people (R492). A court the house lives at (a season as a guest there, an exile's refuge, an
// embassy waiting on the king; engine/abroad.ts courtHere) has the named people of data/aulici.ts around its king in
// their years. The first time the house comes to that court its guest-friend (or, without one, the king's chamberlain)
// names them, and each joins the house's list of people abroad (engine/exteri.ts); a later stay meets the new faces in
// a line. In a stay, one scene a month at most while little else waits: a match between two courts when history put
// one there (speak for it, against it, or keep out: history makes or breaks it whatever the house says, the dice
// decide its part; a match that begins a kin bond is the wedding engine/nuptiaeRegum.ts tells, and its gift is that
// module's), then whom to back at court (his own regard, his rival's, the king's view of the house by the man's
// standing, the court's regard by whether he has the king's ear, influence at Rome for backing Rome's friend), then a
// letter one of them asks the house to carry, to another of them or to Rome (sealed, read first at the stated odds,
// handed to the king, or refused). The man the house backs is the friend who writes when the king is dying
// (engine/regisMors.ts, by aulaState.backedWriter). Each one's end, as history records it, is told in its year to a
// house that met him, and his record follows (dead, gone; the guest-friend tie and the house's backing go with him).
// State: GameState.aula (aulaState.ts): met (court → year), backs (power → courtier), heard (courtier or "m:<match>"
// → year), stay (the stay in hand and its scenes done). It belongs to the house and outlives the man.
import type { Exterus, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { AULAE, AULA_OF, AULICI, MATCHES, endYear, recOf, whoOf, type Aula, type AulaMatch, type Aulicus } from '../data/aulici';
import { BONDS } from '../data/alliances';
import { POWER_DEFS } from '../data/powers';
import { courtHere } from './abroad';
import { AULA_STATE, aulaOf, backedNow, courtNow, recordOf } from './aulaState';
import { DEATHBEDS, planOf } from './regisMors';
import { foreignOf, foreignView, rulerNow } from './foreignState';
import { knowExterus, moveRegard, noteExterus, plainName, regardOf } from './exteri';
import { WEDDINGS, weddingGift, weddingTie } from './nuptiaeRegum';
import { chance, clamp } from './rng';
import { log, player } from './util';
import { caesarLost, caesarsWar } from './timeline';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

export const AULA = {
  /** a courtier's own regard for your house when the guest-friend names him */
  first: 10,
  /** backing a man: gifts to his friends, his own regard, the man backed before (turned from), his rival's */
  gift: 500,
  back: 15,
  turned: -10,
  rival: -10,
  /** the king's own regard for your house, up at the man's standing (sway) or down; the court's, by his ear */
  king: 6,
  ear: 0.5,
  court: 4,
  cold: -2,
  /** a friend of Rome (stance at least this): backing him is marked at Rome */
  romeStance: 50,
  romeInf: 2,
  /** his letter carried sealed: his own regard, the courtier it goes to, influence for one carried to Rome */
  carry: 10,
  carryTo: 5,
  letterInf: 3,
  /** read first: the intrigue check's difficulty, what it teaches at Rome, and the price of the broken seal */
  readDiff: 12,
  readInf: 4,
  caught: -25,
  caughtKing: -6,
  /** handed to the king: his regard, the court's, the writer's */
  betrayKing: 10,
  betrayCourt: 5,
  betrayWriter: -30,
  decline: -5,
  /** a match: the gift to each court where no wedding of R474 prices it, the odds the courts credit your house (base,
   *  with a guest-friend at either court, with the courtier whose match it is warm to you), and what follows */
  matchGift: 1_000,
  matchP: 0.5,
  matchFriend: 0.2,
  matchOwn: 0.1,
  matchCourt: 8,
  matchKing: 6,
  matchRome: 3,
  matchSlight: 2,
  matchWho: 5,
  againstKing: 6,
  againstCourt: -4,
  againstWho: -10,
};

const BIT = { intro: 1, back: 2, letter: 4, match: 8 } as const;
const SLOTS = 5;
const now = (s: GameState) => s.stats.monthsPlayed;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const he = (m: Aulicus) => (m.she ? 'she' : 'he');
const his = (m: Aulicus) => (m.she ? 'her' : 'his');

// —— where the house is, and who is there ——
/** The court the house lives at now and its people there, or undefined. Pure. */
function hereNow(s: GameState): { pid: string; a: Aula; men: Aulicus[]; since: number } | undefined {
  const h = courtHere(s);
  const c = h ? courtNow(s, h.pid) : undefined;
  return h && c ? { pid: h.pid, a: c.a, men: c.men, since: h.since } : undefined;
}
/** The scene's court is still the one the house is at. */
const stillAt = (s: GameState, c: Ctx): boolean => { const h = hereNow(s); return !!h && h.pid === String(c.pid) && h.a.id === String(c.court) && !!player(s)?.alive; };
/** The people of the court the house knows by name, of those there. Pure. */
const metOf = (s: GameState, men: Aulicus[]): Aulicus[] => men.filter((m) => !!recordOf(s, m));
/** His own regard for your house (a man the house has not met reads as the welcome he would give). Pure. */
const ownOf = (s: GameState, m: Aulicus): number => { const x = recordOf(s, m); return x ? regardOf(s, x) : AULA.first; };
/** The ruler's word and style: "King Herod", "Queen Cleopatra VII". Pure. */
const queenRules = (s: GameState, pid: string): boolean => { const n = rulerNow(s, pid); return !!POWER_DEFS[pid]?.rulers.some((r) => r.name === n && r.queen); };
const kingWord = (s: GameState, pid: string): string => (queenRules(s, pid) ? 'queen' : 'king');
const kingName = (s: GameState, pid: string): string => `${cap(kingWord(s, pid))} ${rulerNow(s, pid) ?? ''}`.trim();
/** The ruler's own regard for your house, and the court's. Pure. */
const kingOwn = (s: GameState, pid: string): number => { const n = rulerNow(s, pid); const x = n ? s.exteri?.[`${pid}|${plainName(n)}`] : undefined; return x ? regardOf(s, x) : 0; };
const courtYou = (s: GameState, pid: string): number => foreignView(s, pid)?.you ?? 0;
/** About when he was born, late enough that old age (engine/senectus.ts) cannot bury him before history does. */
const bornFor = (m: Aulicus): number => Math.max(m.born, m.till - 62);

/** Know him: his record, made warm to the house's name the first time. */
function meet(s: GameState, m: Aulicus, note: string): Exterus {
  const x = knowExterus(s, m.power, recOf(m), 'met', { born: bornFor(m), ...(m.she ? { she: true } : {}) });
  if (x.regard === undefined) x.regard = Math.max(regardOf(s, x), AULA.first);
  noteExterus(s, x, note, { regard: false });
  return x;
}
/** Move his own regard, and say it. */
function ownMove(s: GameState, m: Aulicus, d: number): string {
  const x = recordOf(s, m) ?? meet(s, m, 'met your house at court');
  const dd = moveRegard(s, x, d);
  return `${poss(m.name)} own regard for your house ${sg(dd)} (now ${num(x.regard ?? 0)})`;
}
function kingMove(s: GameState, pid: string, d: number): string {
  const n = rulerNow(s, pid);
  if (!n) return '';
  const x = knowExterus(s, pid, n, 'king');
  const dd = moveRegard(s, x, d);
  return `${poss(kingName(s, pid))} own regard for your house ${sg(dd)} (now ${num(x.regard ?? 0)})`;
}
function courtMove(s: GameState, pid: string, d: number): string {
  const f = foreignOf(s, pid);
  const b = f.you ?? 0;
  f.you = clamp(b + d, -100, 100);
  return `the court's regard for you ${sg(f.you - b)} (now ${num(f.you)})`;
}
const after = (r: number, d: number) => `${num(r)} → ${num(clamp(r + d, -100, 100))}`;
/** "Salome, Antipater and Nicolaus". */
const andList = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.join(''));
/** The dying king whose letter this man would write (engine/regisMors.ts), if one falls in his years at this court and
 *  history keeps him there until the new reign. Pure. */
function writesWhen(s: GameState, m: Aulicus): string | undefined {
  const n = plainName(recOf(m));
  for (const e of DEATHBEDS) {
    const p = e.power === m.power ? planOf(e) : undefined;
    if (!p || p.L < s.year || p.L < m.from || p.L > m.to) continue;
    if ((m.end && m.end.how !== 'keeps' && endYear(m) <= p.T) || n === plainName(e.king) || n === plainName(e.heir)) continue;
    return e.king;
  }
  return undefined;
}

// —— the monthly step ——
/** Wire into turn.ts after abroadMonthly (the stay is the abroad chapter's): each one's end in its year, then the
 *  court's next scene while the house is there and little else waits. */
export function aulaMonthly(s: GameState): void {
  if (s.gameOver) return;
  tellEnds(s);
  if (!player(s)?.alive) return;
  const h = hereNow(s);
  if (!h) { if (s.aula?.stay) delete s.aula.stay; return; }
  const st = aulaOf(s);
  if (!st.stay || st.stay.c !== h.a.id || st.stay.at !== h.since) st.stay = { c: h.a.id, at: h.since, did: 0 };
  const stay = st.stay;
  const t = now(s) - h.since;
  if (t < 1 || s.pending.length > 1 || s.pending.some((p) => p.eventId.startsWith('aula_'))) return;
  const base: Ctx = { pid: h.pid, court: h.a.id };
  if (!(stay.did & BIT.intro)) { stay.did |= BIT.intro; introduce(s, h.a, h.men, base); return; }
  if (t < 2) return;
  const match = MATCHES.find((m) => m.court === h.a.id && s.year >= m.from && s.year <= m.to && st.heard[`m:${m.id}`] === undefined);
  if (match && !(stay.did & BIT.match)) {
    stay.did |= BIT.match;
    s.pending.push({ eventId: 'aula_nuptiae', ctx: { ...base, m: match.id } });
    return;
  }
  const known = metOf(s, h.men);
  if (!(stay.did & BIT.back) && known.length >= 2) {
    stay.did |= BIT.back;
    const c: Ctx = { ...base, ks: known.slice(0, SLOTS).map((m) => m.key).join(',') };
    c.o = rollOpening(s, 'aula_partes', OPEN_BACK, c);
    s.pending.push({ eventId: 'aula_partes', ctx: c });
    return;
  }
  if (t < 3 || stay.did & BIT.letter) return;
  const w = known.find((m) => !!letterTo(s, m, h.men));
  if (w) {
    stay.did |= BIT.letter;
    const c: Ctx = { ...base, w: w.key, to: letterTo(s, w, h.men) ?? 'rome' };
    c.o = rollOpening(s, 'aula_litterae', OPEN_LETTER, c);
    s.pending.push({ eventId: 'aula_litterae', ctx: c });
  }
}

/** The first stay at a court: its people named in a scene. A later stay: the new faces in a line. */
function introduce(s: GameState, a: Aula, men: Aulicus[], base: Ctx): void {
  const st = aulaOf(s);
  const f = s.foreign?.[a.power]?.friend;
  const by = f && !/^(King|Queen) /.test(f) && !['dead', 'gone'].includes(s.exteri?.[`${a.power}|${plainName(f)}`]?.at ?? '') ? f : '';
  if (st.met[a.id] === undefined) {
    s.pending.push({ eventId: 'aula_intro', ctx: { ...base, by, ks: men.map((m) => m.key).join(',') } });
    return;
  }
  const fresh = men.filter((m) => !recordOf(s, m));
  if (!fresh.length) return;
  for (const m of fresh) meet(s, m, `was named to your house at ${a.at}`);
  log(s, `At ${a.at}, new faces at court since your house was last there: ${fresh.map((m) => `${m.name}, ${whoOf(m, s.year)}`).join('; ')}. Each knows your name now (their regard for your house ${AULA.first}).`, 'world');
}

/** Whom his letter goes to, this year: another of the court's people who is there and known to him, or Rome. Pure. */
function letterTo(s: GameState, m: Aulicus, men: Aulicus[]): string | undefined {
  const l = m.letter;
  if (!l || s.year < (l.from ?? m.from) || s.year > (l.till ?? m.to)) return undefined;
  if (l.to === 'rome') return 'rome';
  return men.some((x) => x.key === l.to) ? l.to : undefined;
}

/** Each one's end in its year, told to a house that met his court and him; his record, the guest-friend tie and the
 *  house's backing follow. A man a succession already marked dead or gone is not told twice. */
function tellEnds(s: GameState): void {
  const st = s.aula;
  if (!st || !s.exteri) return;
  for (const m of Object.values(AULICI)) {
    if (!m.end || s.year < endYear(m) || st.heard[m.key] !== undefined) continue;
    const court = AULA_OF[m.key];
    const x = recordOf(s, m);
    if (st.met[court.id] === undefined || !x) continue;
    st.heard[m.key] = s.year;
    if (x.at === 'dead' || x.at === 'gone') continue;
    // the ends that Caesar made at Alexandria, in a game where he never came there
    const other = !!m.end.caesar && (caesarLost(s) || !caesarsWar(s)), how = other ? 'leaves' : m.end.how;
    let extra = '';
    if (how !== 'keeps') {
      x.at = how === 'dies' ? 'dead' : 'gone';
      const f = s.foreign?.[m.power];
      if (f?.friend && plainName(f.friend) === x.name) { delete f.friend; extra += ' Your house has lost its guest-friend at that court.'; }
      if (st.backs[m.power] === m.key) { delete st.backs[m.power]; extra += ` Your house has lost the ${m.she ? 'woman' : 'man'} it backed there.`; }
    }
    noteExterus(s, x, how === 'dies' ? 'died as the news from court told it' : how === 'keeps' ? 'kept a place when the king died' : 'left the court, as the news from it told', { regard: false });
    log(s, `News from ${court.at}: ${other ? `${m.name}, ${m.who}, is not seen at court any more, and nobody there will say why` : m.end.t}.${extra}`, 'world');
  }
}

// —— the scenes ——
/** A court by its id, and the scene's court. */
const courtById = (id: string): Aula | undefined => AULAE.find((a) => a.id === id);
const aulaOf_ = (c: Ctx): Aula | undefined => courtById(String(c.court));
const keysOf = (c: Ctx): Aulicus[] => String(c.ks ?? '').split(',').map((k) => AULICI[k]).filter((m): m is Aulicus => !!m);
const slotOf = (c: Ctx, i: number): Aulicus | undefined => keysOf(c)[i];
const matchOf = (c: Ctx): AulaMatch | undefined => MATCHES.find((m) => m.id === String(c.m));
const writerOf = (c: Ctx): Aulicus | undefined => AULICI[String(c.w)];
const targetOf = (c: Ctx): Aulicus | undefined => (String(c.to) === 'rome' ? undefined : AULICI[String(c.to)]);
/** The first of his rivals at court this year whom the house knows. */
function rivalOf(s: GameState, m: Aulicus): Aulicus | undefined {
  const h = courtNow(s, m.power);
  return (m.rival ?? []).map((k) => AULICI[k]).find((r) => !!r && !!h?.men.includes(r) && !!recordOf(s, r));
}
/** The one your house backs at that court now, if another than this man. */
const formerOf = (s: GameState, m: Aulicus): Aulicus | undefined => { const b = backedNow(s, m.power); return b && b.key !== m.key ? b : undefined; };

/** The intro's words for the one who names them. */
function introducer(s: GameState, c: Ctx, a: Aula): { line: string; self?: string } {
  const by = String(c.by ?? '');
  const own = by ? a.men.find((m) => plainName(recOf(m)) === plainName(by)) : undefined;
  if (own) return { line: `Your guest-friend ${own.name} is one of the court's own people, and names the others to you`, self: own.key };
  if (by) return { line: `Your guest-friend ${by} takes you through the court at ${a.at} and names the people who matter there` };
  return { line: `The ${kingWord(s, a.power)}'s chamberlain takes you through the court at ${a.at} and names the people who matter there` };
}

const OPEN_BACK: Opening[] = [
  { text: (_s, c) => `At ${aulaOf_(c)?.at ?? 'court'} every one of the court's people has a party, and each would like a Roman house behind it` },
  { text: (_s, c) => `It does not take long at ${aulaOf_(c)?.at ?? 'court'} to see that the court is a field of parties, and that a Roman guest is a prize in it` },
];
const OPEN_LETTER: Opening[] = [
  { text: (_s, c) => `${writerOf(c)?.name ?? 'A courtier'} draws you aside after the king's table` },
  { text: (_s, c) => `${writerOf(c)?.name ?? 'A courtier'} sends a slave to your lodging at night, and then comes in person` },
];

/** The odds the courts credit your house for its part in a match. Pure. */
export function matchOdds(s: GameState, m: AulaMatch): number {
  const a = courtById(m.court);
  const friendAt = (pid: string) => { const f = s.foreign?.[pid]?.friend; return !!f && !/^(King|Queen) /.test(f); };
  const who = m.who ? AULICI[m.who] : undefined;
  let p = AULA.matchP;
  if ((a && friendAt(a.power)) || friendAt(m.other)) p += AULA.matchFriend;
  if (who && ownOf(s, who) >= 20) p += AULA.matchOwn;
  return clamp(p, 0.2, 0.9);
}
/** What speaking for the match costs: the wedding gift engine/nuptiaeRegum.ts prices, or a plain one. Pure. */
export const matchCost = (s: GameState, m: AulaMatch): number => (m.bond && WEDDINGS[m.bond] ? weddingGift(s, { b: m.bond }) : AULA.matchGift);
const otherName = (m: AulaMatch): string => POWER_DEFS[m.other]?.name ?? m.other;

const EV: Record<string, EventDef> = {
  aula_intro: {
    id: 'aula_intro', image: '🏛',
    title: (_s, c) => `The Court at ${aulaOf_(c)?.at ?? 'Court'}`,
    valid: (s, c) => stillAt(s, c),
    text: (s, c) => {
      const a = aulaOf_(c);
      if (!a) return '';
      const intro = introducer(s, c, a);
      const lines = keysOf(c).filter((m) => m.key !== intro.self).map((m) => `${m.name}, ${whoOf(m, s.year)}: ${he(m)} ${m.wants}.`);
      return `${intro.line}. ${lines.join(' ')} Each of them knows your name now; whom your house befriends at this court is its own affair.`;
    },
    options: [
      { label: 'Take note of them all.',
        effect: (s, c) => {
          const a = aulaOf_(c);
          if (!a) return 'The court has moved on.';
          const intro = introducer(s, c, a);
          const by = String(c.by ?? '');
          const men = keysOf(c).filter((m) => m.key !== intro.self);
          for (const m of men) meet(s, m, `was named to your house at the court of ${kingName(s, a.power)}${by ? ` by ${by}` : ''}`);
          aulaOf(s).met[a.id] = s.year;
          return `You will know them again: ${men.map((m) => m.name).join(', ')} join your house's list of people abroad, each with a regard of ${AULA.first} for your house, and the court will watch which of them you favour`;
        } },
    ],
  },

  aula_partes: {
    id: 'aula_partes', image: '🤝',
    title: (s, c) => `Parties at the Court of ${kingName(s, String(c.pid))}`,
    valid: (s, c) => stillAt(s, c) && keysOf(c).length >= 2,
    text: (s, c) => {
      const b = backedNow(s, String(c.pid));
      const ear = keysOf(c).filter((m) => m.sway >= AULA.ear).map((m) => m.name);
      return `${openingText(OPEN_BACK, s, c)}. ${ear.length ? `${andList(ear)} ${ear.length > 1 ? 'have' : 'has'} the ${kingWord(s, String(c.pid))}'s ear. ` : ''}${b ? `Your house has stood with ${b.name} until now. ` : ''}Their regard for your house stands at ${num(courtYou(s, String(c.pid)))}.`;
    },
    options: [
      ...Array.from({ length: SLOTS }, (_, i) => ({
        label: 'Back one of the court\'s people.',
        labelFn: (_s: GameState, c: Ctx) => { const m = slotOf(c, i); return m ? `Back ${m.name}.` : 'Back one of the court\'s people.'; },
        hidden: (_s: GameState, c: Ctx) => !slotOf(c, i),
        blocked: (s: GameState, c: Ctx) => (!slotOf(c, i) ? 'No one else at court asks it.' : backedNow(s, String(c.pid))?.key === slotOf(c, i)?.key ? 'Your house stands with them already.' : s.player.money < AULA.gift ? `You need ${den(AULA.gift)} for gifts to their friends.` : null),
        hint: (s: GameState, c: Ctx) => {
          const m = slotOf(c, i);
          if (!m) return `Costs ${den(AULA.gift)}`;
          const r = rivalOf(s, m), was = formerOf(s, m), pid = String(c.pid);
          const k = kingOwn(s, pid), y = courtYou(s, pid);
          const parts = [
            `Costs ${den(AULA.gift)} in gifts to ${his(m)} friends. ${poss(m.name)} own regard for your house ${sg(AULA.back)} (${after(ownOf(s, m), AULA.back)})`,
            r ? `${poss(r.name)} ${sg(AULA.rival)} (${after(ownOf(s, r), AULA.rival)})` : '',
            was ? `${poss(was.name)}, whom your house backed until now, ${sg(AULA.turned)} (${after(ownOf(s, was), AULA.turned)})` : '',
          ].filter(Boolean).join('; ');
          const court = m.sway >= AULA.ear ? `the court's regard ${sg(AULA.court)} (${after(y, AULA.court)}): ${he(m)} has the ${kingWord(s, pid)}'s ear` : `the court's regard ${sg(AULA.cold)} (${after(y, AULA.cold)}): ${he(m)} has not the ${kingWord(s, pid)}'s ear`;
          const rome = m.stance >= AULA.romeStance ? `. Influence ${sg(AULA.romeInf)} at Rome: ${he(m)} is Rome's friend at that court` : '';
          const dying = writesWhen(s, m);
          const writes = dying ? `. When ${dying} is dying, ${he(m)} is the friend who writes to your house, while ${his(m)} own regard is ${AULA_STATE.writes} or more` : '';
          return `${parts}. ${pct(m.sway)}: the ${kingWord(s, pid)} takes it well (${poss(kingName(s, pid))} own regard ${sg(AULA.king)}, ${after(k, AULA.king)}), otherwise ill (${sg(-AULA.king)}); ${court}${rome}${writes}`;
        },
        effect: (s: GameState, c: Ctx) => {
          const m = slotOf(c, i);
          if (!m) return 'No one else at court asks it.';
          const pid = String(c.pid), r = rivalOf(s, m), was = formerOf(s, m);
          const out: string[] = [`You let the court know that your house stands with ${m.name}, and send gifts to ${his(m)} friends`];
          out.push(fx.money(s, -AULA.gift));
          out.push(ownMove(s, m, AULA.back));
          if (r) out.push(ownMove(s, r, AULA.rival));
          if (was) out.push(ownMove(s, was, AULA.turned));
          const good = chance(s, m.sway);
          out.push(`${good ? `the ${kingWord(s, pid)} takes it well` : `the ${kingWord(s, pid)} takes it ill`}: ${kingMove(s, pid, good ? AULA.king : -AULA.king)}`);
          out.push(courtMove(s, pid, m.sway >= AULA.ear ? AULA.court : AULA.cold));
          if (m.stance >= AULA.romeStance) out.push(fx.influence(s, AULA.romeInf));
          aulaOf(s).backs[pid] = m.key;
          const x = recordOf(s, m);
          if (x) noteExterus(s, x, `was backed by your house at the court of ${kingName(s, pid)}`, { regard: false });
          return fx.join(...out);
        },
      })),
      { label: 'Stay out of the court\'s quarrels.',
        hint: (s, c) => `Free (0 denarii): no one at court counts on your house, and no one holds it against you${backedNow(s, String(c.pid)) ? `; your house still stands with ${backedNow(s, String(c.pid))?.name}` : ''}`,
        effect: (s, c) => { const b = backedNow(s, String(c.pid)); return `You keep your own counsel and dine with every party alike${b ? `; ${b.name} still counts on your house` : ''}`; } },
    ],
  },

  aula_litterae: {
    id: 'aula_litterae', image: '✉',
    title: (_s, c) => `A Letter from ${writerOf(c)?.name ?? 'Court'}`,
    valid: (s, c) => {
      const w = writerOf(c), h = hereNow(s);
      if (!w || !stillAt(s, c) || !h?.men.includes(w)) return false;
      const t = targetOf(c);
      return !t || h.men.includes(t);
    },
    text: (s, c) => {
      const w = writerOf(c);
      if (!w?.letter) return '';
      return `${openingText(OPEN_LETTER, s, c)}: ${w.name} asks you to carry a letter ${w.letter.t}. ${cap(he(w))} trusts a Roman guest's baggage more than the ${kingWord(s, String(c.pid))}'s couriers. ${poss(w.name)} own regard for your house stands at ${num(ownOf(s, w))}.`;
    },
    options: [
      { label: 'Carry it sealed.',
        hint: (s, c) => {
          const w = writerOf(c), t = targetOf(c);
          if (!w) return `Free. Their regard ${sg(AULA.carry)}`;
          return `Free. ${poss(w.name)} own regard for your house ${sg(AULA.carry)} (${after(ownOf(s, w), AULA.carry)})${t ? `; ${poss(t.name)} ${sg(AULA.carryTo)} (${after(ownOf(s, t), AULA.carryTo)})` : `. Influence ${sg(AULA.letterInf)} at Rome: the people it goes to will remember who carried it`}`;
        },
        effect: (s, c) => {
          const w = writerOf(c), t = targetOf(c);
          if (!w) return 'The letter is no longer asked of you.';
          return fx.join(`You carry ${poss(w.name)} letter with its seal unbroken${t ? ` and put it into ${poss(t.name)} own hands` : ' and see it delivered at Rome'}`,
            ownMove(s, w, AULA.carry), t ? ownMove(s, t, AULA.carryTo) : fx.influence(s, AULA.letterInf));
        } },
      { label: 'Read it before you deliver it.',
        hint: (s, c) => {
          const w = writerOf(c);
          const p = fx.checkChance(s, 'intrigue', AULA.readDiff);
          const n = w?.name ?? 'the writer';
          return `${pct(p)} (your intrigue): no one sees the seal lifted, and what it says is worth knowing at Rome: influence ${sg(AULA.readInf)}, and ${poss(n)} own regard ${sg(AULA.carry)} as if you had not looked. Otherwise the seal betrays you: ${poss(n)} own regard ${sg(AULA.caught)} (${after(w ? ownOf(s, w) : 0, AULA.caught)}) and ${poss(kingName(s, String(c.pid)))} own regard for your house ${sg(AULA.caughtKing)}`;
        },
        effect: (s, c) => {
          const w = writerOf(c), t = targetOf(c);
          if (!w) return 'The letter is no longer asked of you.';
          if (chance(s, fx.checkChance(s, 'intrigue', AULA.readDiff))) {
            return fx.join(`You lift the seal with a hot blade, read, and close it again: no one is the wiser, and you know now what ${w.name} is about`,
              fx.influence(s, AULA.readInf), ownMove(s, w, AULA.carry), t ? ownMove(s, t, AULA.carryTo) : '');
          }
          return fx.join(`The seal comes back crooked, and ${w.name} knows the hand that lifted it; the story is round the court within days`,
            ownMove(s, w, AULA.caught), kingMove(s, String(c.pid), AULA.caughtKing));
        } },
      { label: 'Give it to the king instead.',
        labelFn: (s, c) => `Give it to the ${kingWord(s, String(c.pid))} instead.`,
        hint: (s, c) => {
          const w = writerOf(c), pid = String(c.pid);
          return `${poss(kingName(s, pid))} own regard for your house ${sg(AULA.betrayKing)} (${after(kingOwn(s, pid), AULA.betrayKing)}), and the court's regard ${sg(AULA.betrayCourt)} (${after(courtYou(s, pid), AULA.betrayCourt)}); ${poss(w?.name ?? 'the writer')} own regard ${sg(AULA.betrayWriter)} (${after(w ? ownOf(s, w) : 0, AULA.betrayWriter)}), and ${w ? he(w) : 'he'} will not forget it`;
        },
        effect: (s, c) => {
          const w = writerOf(c), pid = String(c.pid);
          if (!w) return 'The letter is no longer asked of you.';
          return fx.join(`You put ${poss(w.name)} letter, seal unbroken, into the ${kingWord(s, pid)}'s hands, and the ${kingWord(s, pid)} thanks you for it`,
            kingMove(s, pid, AULA.betrayKing), courtMove(s, pid, AULA.betrayCourt), ownMove(s, w, AULA.betrayWriter));
        } },
      { label: 'Refuse: a guest does not carry letters.',
        hint: (s, c) => { const w = writerOf(c); return `Free. ${poss(w?.name ?? 'The writer')} own regard for your house ${sg(AULA.decline)} (${after(w ? ownOf(s, w) : 0, AULA.decline)})`; },
        effect: (s, c) => { const w = writerOf(c); return w ? fx.join(`You tell ${w.name}, politely, that a guest at the ${kingWord(s, String(c.pid))}'s table does not carry letters behind the ${kingWord(s, String(c.pid))}'s back`, ownMove(s, w, AULA.decline)) : 'The letter is no longer asked of you.'; } },
    ],
  },

  aula_nuptiae: {
    id: 'aula_nuptiae', image: '💍',
    title: () => 'A Match Between Two Courts',
    valid: (s, c) => stillAt(s, c) && !!matchOf(c) && s.aula?.heard[`m:${String(c.m)}`] === undefined,
    text: (s, c) => {
      const m = matchOf(c);
      if (!m) return '';
      const who = m.who ? AULICI[m.who] : undefined;
      return `${m.t}. ${who ? `${who.name} asks` : 'The court asks'} whether your house will speak for the match, here and at the court of ${otherName(m)}. Their regard for your house stands at ${num(courtYou(s, String(c.pid)))}, and the regard of ${otherName(m)} at ${num(courtYou(s, m.other))}.`;
    },
    options: [
      { label: 'Speak for the match at both courts, with a gift to each.',
        hint: (s, c) => {
          const m = matchOf(c);
          if (!m) return `Costs ${den(AULA.matchGift)}`;
          const cost = matchCost(s, m), p = matchOdds(s, m), pid = String(c.pid), who = m.who ? AULICI[m.who] : undefined;
          const b = m.bond ? BONDS.find((x) => x.id === m.bond) : undefined;
          const tie = b && m.holds ? weddingTie(s, b) : undefined;
          return `Costs ${den(cost)} a court (${den(cost * 2)}). History will ${m.holds ? 'make' : 'break'} the match as it did; your words decide only your house's part. ${pct(p)}: both courts credit your house: their regard ${sg(AULA.matchCourt)} at each (here ${after(courtYou(s, pid), AULA.matchCourt)}), and ${poss(kingName(s, pid))} own regard ${sg(AULA.matchKing)}${m.rome && m.holds ? `, and influence ${sg(AULA.matchRome)} at Rome, where the match serves the peace` : ''}. Otherwise the gifts are remembered and little more: their regard ${sg(AULA.matchSlight)} at each${who ? `. ${poss(who.name)} own regard ${sg(AULA.matchWho)} either way` : ''}${tie?.w ? `. When the wedding comes, ${tie.w} will write to your house of it` : ''}`;
        },
        blocked: (s, c) => { const m = matchOf(c); const cost = m ? matchCost(s, m) * 2 : 0; return s.player.money < cost ? `You need ${den(cost)} for gifts to both courts.` : null; },
        effect: (s, c) => {
          const m = matchOf(c);
          if (!m) return 'The match is no longer asked of you.';
          const pid = String(c.pid), cost = matchCost(s, m), who = m.who ? AULICI[m.who] : undefined;
          const good = chance(s, matchOdds(s, m));
          aulaOf(s).heard[`m:${m.id}`] = s.year;
          knowExterus(s, m.other, m.them, 'met', { note: `was the subject of a match your house took part in at ${courtById(m.court)?.at ?? 'court'}`, ...(m.she ? { she: true } : {}) });
          const out: string[] = [`${m.then}. ${good ? (m.holds ? 'Both courts credit your house for its part' : 'Neither side blames your house: both thank it for trying') : 'Your gifts are remembered, and little more'}`];
          out.push(fx.money(s, -cost * 2));
          out.push(courtMove(s, pid, good ? AULA.matchCourt : AULA.matchSlight));
          out.push(`the regard of ${otherName(m)} for you ${sg(moveCourt(s, m.other, good ? AULA.matchCourt : AULA.matchSlight))} (now ${num(courtYou(s, m.other))})`);
          if (good) out.push(kingMove(s, pid, AULA.matchKing));
          if (good && m.rome && m.holds) out.push(fx.influence(s, AULA.matchRome));
          if (who) out.push(ownMove(s, who, AULA.matchWho));
          return fx.join(...out);
        } },
      { label: 'Speak against it.',
        hint: (s, c) => {
          const m = matchOf(c), pid = String(c.pid);
          if (!m) return `Free. Their regard ${sg(AULA.againstCourt)}`;
          const who = m.who ? AULICI[m.who] : undefined;
          if (m.holds) return `Free. History makes the match all the same, and the ${kingWord(s, pid)} remembers who spoke against it: ${poss(kingName(s, pid))} own regard ${sg(-AULA.againstKing)} (${after(kingOwn(s, pid), -AULA.againstKing)}), their regard ${sg(AULA.againstCourt)} (${after(courtYou(s, pid), AULA.againstCourt)})${who ? `, ${poss(who.name)} own regard ${sg(AULA.againstWho)}` : ''}`;
          return `Free. History breaks the match all the same, and the ${kingWord(s, pid)} is glad of a Roman who saw it his way: ${poss(kingName(s, pid))} own regard ${sg(AULA.againstKing)} (${after(kingOwn(s, pid), AULA.againstKing)})${who ? `; ${poss(who.name)} own regard ${sg(AULA.againstWho)} (${after(ownOf(s, who), AULA.againstWho)})` : ''}`;
        },
        effect: (s, c) => {
          const m = matchOf(c), pid = String(c.pid);
          if (!m) return 'The match is no longer asked of you.';
          const who = m.who ? AULICI[m.who] : undefined;
          aulaOf(s).heard[`m:${m.id}`] = s.year;
          if (m.holds) return fx.join(`${m.then}, and the ${kingWord(s, pid)} has not forgotten the Roman who spoke against it`, kingMove(s, pid, -AULA.againstKing), courtMove(s, pid, AULA.againstCourt), who ? ownMove(s, who, AULA.againstWho) : '');
          return fx.join(`${m.then}. The ${kingWord(s, pid)} is glad of a Roman who saw it his way`, kingMove(s, pid, AULA.againstKing), who ? ownMove(s, who, AULA.againstWho) : '');
        } },
      { label: 'Keep out of it: a guest has no say in a king\'s family.',
        hint: (_s, c) => { const m = matchOf(c); return `Free (0 denarii). No one at either court thanks your house or blames it; history ${m?.holds ? 'makes' : 'breaks'} the match as it did`; },
        effect: (s, c) => { const m = matchOf(c); if (m) aulaOf(s).heard[`m:${m.id}`] = s.year; return m ? `You say nothing either way. ${m.then}` : 'You say nothing either way.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Move another court's regard for you; returns the change that really happened. */
function moveCourt(s: GameState, pid: string, d: number): number {
  const f = foreignOf(s, pid);
  const b = f.you ?? 0;
  f.you = clamp(b + d, -100, 100);
  return f.you - b;
}
