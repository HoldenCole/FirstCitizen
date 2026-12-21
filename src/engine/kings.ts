// Kings for clients. A great Roman had kings in his clientela: the rulers of Cappadocia, Galatia, Numidia and
// Judaea sent gifts to Pompey and Caesar and expected their patron to speak for them in the Senate when their
// thrones were questioned. A king pays every year and brings troops if you march; but he needs you at the worst
// moments, and to abandon him costs your name in every court of his part of the world (Africa, the East, Gaul, ...).
// Each king belongs to one of the powers beyond the frontier (data/powers.ts): the dated list of rulers there decides
// who sits on the throne in a year, his court's regard for you (engine/foreignState.ts) rises when he becomes your
// client and falls if you abandon him, and a client king with no guest-friend of yours at his court is your
// guest-friend himself, as King Deiotarus received Caesar under his roof in 47 BC (Cicero, For King Deiotarus 17),
// until his reign or your patronage ends.
import type { GameState } from './types';
import { EVENTS, fitting, openingText, rollOpening, type EventDef, type Opening } from './events';
import { isGreat } from './greatness';
import { chance, clamp, pick } from './rng';
import { log, player } from './util';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow, sitsStill, withholds } from './foreignState';
import { atSeat, footingIn, POWER_DEFS, seatIn } from '../data/powers';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** Kings who sought a Roman patron, with the years they reigned (BC negative): only a living king can ask, and a
 *  client king's gifts end with his reign. `province`: the kingdom passed to Rome when his reign ended (Attalus left
 *  Pergamum to the Roman people in 133 BC, Nicomedes Bithynia in 74; Syracuse fell to Marcellus in 212 and became part
 *  of the province of Sicily; Numidia became Africa Nova after Thapsus, 46 BC). `power`: the power of data/powers.ts
 *  the kingdom is (Syracuse has none), whose dated rulers name the king who sits on the throne in a year: an entry
 *  whose name is not the ruler's there (Eumenes II between the two Attali) is not offered in that year. Herod was made
 *  king of Judaea by the Senate in 40 BC on the motion of Antony and Octavian, took Jerusalem in 37 and died in 4
 *  (Josephus, Antiquities 14.381–389, 14.465–488, 17.191). Tigranes II was king of Armenia, Pompey's client after 66 BC
 *  (Plutarch, Pompey 33). */
export const KINGS: { name: string; realm: string; from: number; to: number; province?: string; power?: string }[] = [
  { name: 'Hiero', realm: 'Syracuse', from: -270, to: -215, province: 'part of the province of Sicily' }, { name: 'Attalus', realm: 'Pergamum', from: -241, to: -133, province: 'the province of Asia', power: 'pergamon' },
  { name: 'Prusias', realm: 'Bithynia', from: -228, to: -149, power: 'bithynia' }, { name: 'Masinissa', realm: 'Numidia', from: -206, to: -148, power: 'numidia' },
  { name: 'Ptolemy', realm: 'Egypt', from: -205, to: -51, power: 'ptolemies' }, { name: 'Ariarathes', realm: 'Cappadocia', from: -163, to: -96, power: 'cappadocia' },
  { name: 'Micipsa', realm: 'Numidia', from: -148, to: -118, power: 'numidia' }, { name: 'Nicomedes', realm: 'Bithynia', from: -149, to: -74, province: 'a Roman province', power: 'bithynia' },
  { name: 'Bocchus', realm: 'Mauretania', from: -118, to: -80, power: 'mauri' }, { name: 'Ariobarzanes', realm: 'Cappadocia', from: -95, to: -42, power: 'cappadocia' },
  { name: 'Tigranes', realm: 'Armenia', from: -95, to: -55, power: 'armenia' }, { name: 'Hiempsal', realm: 'Numidia', from: -88, to: -60, power: 'numidia' },
  { name: 'Antiochus', realm: 'Commagene', from: -70, to: -38, power: 'commagene' }, { name: 'Deiotarus', realm: 'Galatia', from: -63, to: -41, power: 'galatians' },
  { name: 'Juba', realm: 'Numidia', from: -60, to: -46, province: 'the province of Africa Nova', power: 'numidia' },
  { name: 'Herod', realm: 'Judaea', from: -37, to: -4, power: 'judaea' },
];
/** A court's regard for you: when its king becomes your client, when you keep him on his throne (or fail to), and
 *  when you abandon him (his court's attitude to Rome falls too: Rome's friendship was yours to give). */
export const KING_REGARD = { accept: 15, kept: 5, failed: -5, abandon: -25, abandonAttitude: -3 } as const;

const stands = (s: GameState, id: string) => !!id && powersNow(s).some((d) => d.id === id);
/** The KINGS entry of your client (by its key: an old save keeps the key itself as the client's name). */
const entry = (s: GameState) => KINGS.find((k) => k.name === (s.sflags.kingKey ?? s.sflags.kingClient));
/** The king on the power's throne this year is the entry's man (Ptolemy XII is a Ptolemy; Eumenes II is no Attalus). */
const isHis = (name: string, ruler: string | undefined) => !!ruler && (ruler === name || ruler.startsWith(`${name} `));
/** A KINGS entry that may seek a patron this year: his reign, his kingdom standing, not at war with Rome and not
 *  sitting still in Rome's war (engine/fidesRegum.ts), and the powers' list of rulers agreeing that he is the king. */
export function kingCanAsk(s: GameState, k: (typeof KINGS)[number]): boolean {
  if (s.year < k.from || s.year > k.to) return false;
  if (!k.power) return true;
  const d = POWER_DEFS[k.power];
  if (!d || !stands(s, k.power) || withholds(s, k.power) || footingIn(d, s.year) === 'war' || footingIn(d, s.year) === 'hostile') return false;
  return isHis(k.name, rulerNow(s, k.power));
}

/** Clear the clientship, and the guest-friendship he held at his court as your client. */
function endClient(s: GameState): void {
  const pid = s.sflags.kingPid;
  if (pid && s.sflags.kingFriend && s.foreign?.[pid]?.friend === s.sflags.kingFriend) delete s.foreign[pid].friend;
  delete s.sflags.kingClient; delete s.sflags.kingRealm; delete s.sflags.kingKey; delete s.sflags.kingPid; delete s.sflags.kingFriend;
}
/** A client king's reign has ended (or his kingdom has become a province): the clientship ends, and with it the gifts
 *  and the cavalry. Returns the line for the log, or ''. */
export function endedReign(s: GameState): string {
  const name = s.sflags.kingClient;
  if (!name) return '';
  const pid = s.sflags.kingPid;
  if (s.sflags.kingRealm) {
    // a king of your own making (the hostage you raised) has no end written for him, unless his people are swallowed
    if (!pid || stands(s, pid)) return '';
    const realm = s.sflags.kingRealm;
    endClient(s);
    return `King ${name} of ${realm} rules no longer: ${POWER_DEFS[pid]?.people ?? 'his people'} are no power of their own now. His gifts end, and his cavalry rides for Rome's governors.`;
  }
  const k = entry(s);
  if (!k) return '';
  if (!pid) {
    // an old save: the king of history whose reign is over by this year
    if (s.year <= k.to) return '';
    endClient(s);
    return k.province
      ? `King ${k.name} of ${k.realm} is dead, and ${k.realm} is ${k.province} now: its gifts go to the treasury, not to you, and its cavalry rides for the governor.`
      : `King ${k.name} of ${k.realm} is dead. The man who holds his throne owes you nothing: no more gifts each January, and no cavalry.`;
  }
  if (!stands(s, pid)) {
    endClient(s);
    return k.province
      ? `King ${name} of ${k.realm} is dead, and ${k.realm} is ${k.province} now: its gifts go to the treasury, not to you, and its cavalry rides for the governor.`
      : `King ${name} of ${k.realm} reigns no longer, and ${k.realm} is no kingdom of its own now: no more gifts each January, and no cavalry.`;
  }
  const heir = rulerNow(s, pid);
  if (heir === name) return '';
  endClient(s);
  return `King ${name} of ${k.realm} reigns no longer. ${heir ? `${heir} holds his throne, and owes` : 'Whoever holds his throne owes'} you nothing: no more gifts each January, and no cavalry.`;
}
export const TRIBUTE = 15_000;
/** The court of your client king: the power his people are (an old save: the KINGS entry's). */
export const kingCourt = (s: GameState): string | undefined => s.sflags.kingPid || entry(s)?.power;
/** His people are at war with Rome now (a war under their name, a great war they have joined, or his going over to
 *  Rome's enemy: engine/foreignState.ts atWarWithRome); the Senate neither confirms nor honours him while it lasts. */
export const kingAtWar = (s: GameState): boolean => { const p = kingCourt(s); return !!p && atWarWithRome(s, p); };
const republican = (s: GameState) => s.era === 'republic' || s.era === 'crisis';
const king = (s: GameState): { name: string; realm: string } | undefined => {
  const n = s.sflags.kingClient;
  if (!n) return undefined;
  if (s.sflags.kingRealm) return { name: n, realm: s.sflags.kingRealm };
  const k = entry(s);
  return k ? { name: n, realm: k.realm } : undefined;
};
/** A king of your own making (the hostage you raised, engine/hostage.ts): he becomes your client if you have none. `pid`:
 *  the power his people belong to, whose court then cares what becomes of him. */
export function makeClientKing(s: GameState, name: string, realm: string, pid?: string): boolean {
  if (s.sflags.kingClient || !republican(s)) return false;
  s.sflags.kingClient = name; s.sflags.kingRealm = realm; s.flags.kingNeedAt = s.stats.monthsPlayed;
  if (pid) s.sflags.kingPid = pid;
  return true;
}
const speakOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);

/** His court's regard for you moves (the power must stand); "" when he has no court we know. */
function regard(s: GameState, pid: string | undefined, d: number): string {
  if (!pid || !stands(s, pid)) return '';
  const f = foreignOf(s, pid);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `the regard of ${POWER_DEFS[pid].people} for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
const regardHint = (s: GameState, pid: string | undefined, d: number) => (pid && stands(s, pid) ? `; the regard of ${POWER_DEFS[pid].people} for you ${sg(d)}` : '');

/** The part of the world that hears how you kept faith with a king: his own (Bocchus of Mauretania is a king of Africa,
 *  not of the East). By his court's power; a king with none by his realm (Hiero's Syracuse is Sicily). */
const LANDS: Record<string, string> = {
  carthage: 'Africa', mauri: 'Africa', numidia: 'Africa', gauls: 'Gaul', celts: 'Gaul', iberians: 'Spain', britons: 'Britain', caledonians: 'Britain',
  germans: 'Germany', dacians: 'the Danube', sarmatians: 'the Danube', goths: 'the Danube', thracians: 'Thrace', illyrians: 'Illyricum', macedon: 'Greece', cretans: 'Greece',
};
const REALM_LANDS: Record<string, string> = { Syracuse: 'Sicily', Mauretania: 'Africa', Numidia: 'Africa' };
export function landOf(s: GameState): string {
  const pid = s.sflags.kingPid;
  if (pid) return LANDS[pid] ?? 'the East';
  return REALM_LANDS[king(s)?.realm ?? ''] ?? 'the East';
}

/** The three troubles a client king brings you, chosen when the scene is queued and never the same twice running. */
const NEED_KINDS = ['brother', 'debt', 'border'] as const;
const NEEDS: Record<string, string> = {
  // an old save's brother, from before the claims were dated (BROTHERS)
  brother: 'a kinsman of his has come to Rome with a rival claim to the throne, and a purse for the senators who will hear it',
  debt: 'the Roman bankers he owes have asked the Senate to send a legate to collect, with soldiers',
  border: 'his neighbour accuses him before the Senate of seizing three frontier towns, and wants Rome to judge',
};
/** The rival claims to a client king's throne that history brought before the Senate, by court and years: no other
 *  king has a brother to send. The younger Ptolemy came to Rome in 162 BC and again in 154 to claim Cyprus from his
 *  brother Ptolemy VI, and the Senate heard him (Polybius 31.10, 31.18–20, 33.11); Orophernes, who called himself a son
 *  of Ariarathes IV, set his claim against Ariarathes V before the Senate in 158 BC (Polybius 32.10; Diodorus 31.32);
 *  Socrates the Good drove his brother Nicomedes IV out of Bithynia with Mithridates' soldiers in 90 BC, and the Senate
 *  sent Aquillius to put Nicomedes back (Appian, Mithridatic Wars 10–11; Justin 38.3.4). */
const BROTHERS: { power: string; from: number; to: number; text: string }[] = [
  { power: 'ptolemies', from: -163, to: -154, text: 'his brother, the younger Ptolemy, has come to Rome again to claim Cyprus, and has a purse for the senators who will hear him' },
  { power: 'cappadocia', from: -158, to: -157, text: 'Orophernes, who calls himself his brother, has sent envoys to Rome with a rival claim to the throne and a purse for the senators who will hear them' },
  { power: 'bithynia', from: -90, to: -89, text: 'his brother Socrates, whom they call the Good, has driven him from his throne with soldiers lent by Mithridates, and he begs the Senate to set him back on it' },
];
/** The rival claim your client faces this year, if history gives him one (a king of your own making has none). */
const brotherNow = (s: GameState): string | undefined => {
  const k = s.sflags.kingRealm ? undefined : entry(s);
  return k?.power ? BROTHERS.find((b) => b.power === k.power && s.year >= b.from && s.year <= b.to)?.text : undefined;
};
const needText = (s: GameState, kind: string): string => (kind === 'brother' ? brotherNow(s) ?? NEEDS.brother : NEEDS[kind] ?? NEEDS.debt);
const NEED_OPEN: Opening[] = NEED_KINDS.map((k) => ({ ok: k === 'brother' ? (s: GameState) => !!brotherNow(s) : undefined, text: (s: GameState) => needText(s, k) }));
/** The troubles that fit your client this year: the rival brother only in his years (for the tests). */
export const needKinds = (s: GameState): string[] => fitting(NEED_OPEN, s, {}).map((i) => NEED_KINDS[i]);

export function kingsMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a reign that has ended ends the clientship, in any age and wherever you are
  const ended = endedReign(s);
  if (ended) log(s, ended, 'politics');
  if (!republican(s) || player(s).exiled) return;
  const k = king(s);
  // the tribute comes whatever else the month holds, unless his people fight Rome or he sits still in Rome's war
  // (engine/foreignState.ts withholds; engine/fidesRegum.ts): then nothing comes, and a line says why
  if (k && s.month === 0 && s.flags.kingPaidYear !== s.year) {
    s.flags.kingPaidYear = s.year;
    const pid = kingCourt(s);
    if (pid && withholds(s, pid)) log(s, `No gifts come from King ${k.name} of ${k.realm} this January: ${sitsStill(s, pid) && !atWarWithRome(s, pid) ? 'he sits still in Rome\'s war, and sends nothing to a Roman until it ends' : 'his people are at war with Rome'}.`, 'politics');
    else log(s, fx.join(`Gifts arrive from King ${k.name} of ${k.realm}`, fx.money(s, TRIBUTE)), 'good');
  }
  if (s.pending.length) return;
  if (k) {
    // a king whose people fight Rome brings no case to the Senate for his patron to speak to
    if (!kingAtWar(s) && s.stats.monthsPlayed - (s.flags.kingNeedAt ?? s.stats.monthsPlayed) >= 30 && chance(s, 0.05)) {
      s.flags.kingNeedAt = s.stats.monthsPlayed;
      const ctx: Ctx = {};
      ctx.kind = NEED_KINDS[rollOpening(s, 'king_needs', NEED_OPEN, ctx)];
      s.pending.push({ eventId: 'king_needs', ctx });
    }
    return;
  }
  if (!isGreat(s) || s.flags.kingOffered !== undefined && s.year - s.flags.kingOffered < 10 || !chance(s, 0.02)) return;
  s.flags.kingOffered = s.year;
  const used = (s.sflags.kingsLost ?? '').split(',');
  const fresh = KINGS.filter((x) => !used.includes(x.name) && kingCanAsk(s, x));
  if (!fresh.length) return;
  const x = pick(s, fresh);
  s.pending.push({ eventId: 'king_offer', ctx: { king: x.name, style: (x.power && rulerNow(s, x.power)) || x.name, pid: x.power ?? '' } });
}

const kOf = (c: Ctx) => KINGS.find((k) => k.name === c.king)!;
/** The king who asks, as the powers' list names him this year ("Ariobarzanes I"); an old scene: the entry's name. */
const styleOf = (c: Ctx) => String(c.style || c.king);
const pidOf = (c: Ctx) => (c.pid ? String(c.pid) : undefined);
/** Your client at his court, if the court has no guest-friend of yours already. */
const wouldHost = (s: GameState, c: Ctx) => { const p = pidOf(c); return !!p && stands(s, p) && !foreignView(s, p)?.friend; };

const EV: Record<string, EventDef> = {
  king_offer: {
    id: 'king_offer', image: '👑', title: (_s, c) => `Envoys from ${kOf(c).realm}`,
    // the king who sent them must still reign when you answer: a death or a fall while the envoys wait ends the offer
    valid: (s, c) => { const k = KINGS.find((x) => x.name === c.king); if (!k) return false; const p = pidOf(c); return p ? stands(s, p) && rulerNow(s, p) === styleOf(c) && !atWarWithRome(s, p) : s.year <= k.to; },
    text: (s, c) => `Envoys in purple and gold wait in your atrium with gifts: a cup of rock crystal, horses from his own herds, a chest of coin. King ${styleOf(c)} of ${kOf(c).realm} has heard of your victories. He asks to be counted among your clients. He will remember you every year, and if you ever need men he has cavalry. In return, when the Senate debates his throne, he will expect his patron to speak.${wouldHost(s, c) ? ' His envoys say he would count you his guest-friend, as kings have counted Roman patrons before.' : ''}`,
    options: [
      { label: 'Accept him as your client.', hint: (s, c) => `+${TRIBUTE.toLocaleString()} denarii every January; his cavalry adds to your army’s strength if you march; every few years he will need you in the Senate; dignitas +4; Optimates −3${regardHint(s, pidOf(c), KING_REGARD.accept)}${wouldHost(s, c) ? '; he becomes your guest-friend at his court while he reigns' : ''}`,
        effect: (s, c) => {
          const k = kOf(c), name = styleOf(c), pid = pidOf(c);
          const host = wouldHost(s, c);
          s.sflags.kingClient = name; s.sflags.kingKey = k.name; s.flags.kingSince = s.year; s.flags.kingNeedAt = s.stats.monthsPlayed;
          if (pid) s.sflags.kingPid = pid;
          const r = regard(s, pid, KING_REGARD.accept);
          if (host && pid) { const tie = `King ${name}`; foreignOf(s, pid).friend = tie; s.sflags.kingFriend = tie; }
          return fx.join(`King ${name} is your client now. The Senate notices the horses in your stable`, fx.dignitas(s, 4), fx.standing(s, 'optimates', -3), r, host ? `he is your guest-friend ${atSeat(seatIn(POWER_DEFS[pid!], s.year).name)}` : '');
        } },
      { label: 'Decline, politely. A Roman takes no gifts from kings.', hint: () => 'Dignitas +2; Optimates +3',
        effect: (s) => fx.join('You send the gifts back with your thanks. The strict old senators hear of it and nod', fx.dignitas(s, 2), fx.standing(s, 'optimates', 3)) },
    ],
  },
  king_needs: {
    id: 'king_needs', image: '👑', title: (s) => `King ${king(s)?.name ?? ''} Needs You`,
    // the Senate does not confirm a king while his people fight Rome: the case waits for no war
    valid: (s) => !!king(s) && !kingAtWar(s),
    text: (s, c) => { const k = king(s)!; return `An urgent letter from ${k.realm}: ${c.kind ? needText(s, String(c.kind)) : openingText(NEED_OPEN, s, c)}. King ${k.name} reminds you, delicately, of ${Math.max(1, s.year - (s.flags.kingSince ?? s.year))} year${s.year - (s.flags.kingSince ?? s.year) > 1 ? 's' : ''} of horses and gold.`; },
    options: [
      { label: 'Speak for him in the Senate.', hint: (s) => `Oratory check ${pct(speakOdds(s))}: he keeps his throne and dignitas +3${regardHint(s, s.sflags.kingPid, KING_REGARD.kept)}; if you fail, dignitas −3 and Optimates −5${regardHint(s, s.sflags.kingPid, KING_REGARD.failed)}, and he wonders what he paid for`,
        effect: (s) => (chance(s, speakOdds(s)) ? fx.join('You speak for an hour of Rome’s friends and Rome’s honour. The Senate confirms him', fx.dignitas(s, 3), regard(s, s.sflags.kingPid, KING_REGARD.kept)) : fx.join('Your speech is heard in silence and voted down. He keeps his throne by luck, not by you', fx.dignitas(s, -3), fx.standing(s, 'optimates', -5), regard(s, s.sflags.kingPid, KING_REGARD.failed))) },
      { label: 'Buy the senators who matter.', hint: (s) => `Costs 25,000 denarii. Certain: he keeps his throne${regardHint(s, s.sflags.kingPid, KING_REGARD.kept)}. Bribery exposure +5`,
        blocked: (s) => (s.player.money < 25_000 ? 'You need 25,000 denarii.' : null),
        effect: (s) => { s.player.bribeRisk += 5; return fx.join('Twenty senators find the king’s cause just', fx.money(s, -25_000), regard(s, s.sflags.kingPid, KING_REGARD.kept), 'bribery exposure +5'); } },
      { label: 'Abandon him. Kings come and go.', hint: (s) => `He is no longer your client: no more gifts, no cavalry. Dignitas −5: ${landOf(s)} hears what your friendship is worth${s.sflags.kingPid && stands(s, s.sflags.kingPid) ? `; the regard of ${POWER_DEFS[s.sflags.kingPid].people} for you ${sg(KING_REGARD.abandon)}, their attitude to Rome ${sg(KING_REGARD.abandonAttitude)}` : ''}`,
        effect: (s) => {
          const k = king(s)!, pid = s.sflags.kingPid;
          s.sflags.kingsLost = [...(s.sflags.kingsLost ?? '').split(',').filter(Boolean), s.sflags.kingKey ?? k.name].join(',');
          const r = regard(s, pid, KING_REGARD.abandon);
          let att = '';
          if (r && pid) { const f = foreignOf(s, pid); const a0 = f.attitude; f.attitude = clamp(a0 + KING_REGARD.abandonAttitude, -100, 100); att = `their attitude to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`; }
          const land = landOf(s);
          endClient(s);
          return fx.join(`King ${k.name} loses his case and his throne, and ${land} hears what your friendship is worth. Every king from the Euphrates to the Ocean takes note`, fx.dignitas(s, -5), r, att);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
