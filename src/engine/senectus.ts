// The friend across the frontier grows old (R454). A guest-friendship outlived the men who swore it: the token broken
// between two houses was good in the hands of their sons and grandsons (Plautus, Poenulus 1047–1052, where a
// Carthaginian finds his dead guest-friend's house by matching the halves), and a friend's heir wrote to say that he
// held his father's half, as kings' sons renewed their fathers' friendship with the Roman people (Livy 42.6:
// Antiochus IV's envoy asks that the friendship his father had be renewed with him). Until now the house's friends abroad never
// aged: a guest-friend made under the Gracchi still wrote in Sulla's day.
//  - Every person the house knows abroad (engine/exteri.ts) has a birth year (his record's, or one read from the
//    age he was when your house came to know him) and dies of old age between 62 and 75, read from his name, not rolled.
//  - A year before the house's guest-friend at a court dies, he writes of his old age: send him your own physician
//    (half the time he rallies and lives two to four years more), promise to stand by his heir, or write him a long
//    letter of the old days.
//  - When he dies, his heir writes: the young man who lodged under your roof, if there was one (engine/tieLetter.ts),
//    else his son. Take up the token with a gift for the tomb, or in a letter, and the heir is your house's
//    guest-friend at that court; or let the friendship end with him. If Rome is at war with his people, or his court
//    has fallen, no letter crosses, and the friendship ends with him.
//  - Everyone else the house knows dies in his old age too, and word comes home.
//  - R501 (consultant review 37, L3): a man whose record says he is dead or gone for good never dies again, and a man
//    living under your roof dies there, in Rome, not in the country he left: a king driven out lived on as Rome's guest,
//    as Maroboduus did at Ravenna for eighteen years and grew old there (Tacitus, Annals 2.63).
//  - R518: a king your house knew dies when history says, not never. Herod died in 4 BC and Orodes II in 37 BC, but
//    their records lived on, so the map and the last screen showed them at their courts a generation later. A king of
//    his people's dated list (data/powers*.ts) dies in the last year of his reign when the next reign follows at once or
//    his realm ends with him; in the year his list gives (RulerDef.died) when he outlived it, taken or killed later; and
//    in his old age, but never before his reign is over, when his list says he lived on (RulerDef.livedOn), when it
//    falls silent after him, or when his was a magistrate's year in a Greek city or league. A man of a king's name whom
//    no listed reign fits dies in his old age like anyone else. The record keeps the year he died; word comes home only
//    if he died last year or this one, and a king who was the house's guest-friend takes the friendship with him.
import type { Exterus, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { clamp, randInt } from './rng';
import { age, calledAfter, log, player, yearLabel } from './util';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow, warOwner } from './foreignState';
import { POWER_DEFS, atSeat, civicPower, type RulerDef } from '../data/powers';
import { bareName, exterKey, exterus, guestOnce, isHouseFriend, isWoman, knowExterus, plainName, recordsNamed } from './exteri';
import { hostTown } from './hospites';
import { youngNames } from './tieLetter';
import { deusLine } from './deusHospitis';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** What the old man's letter and his heir's do. `wait`: months a letter waits for a quiet month before it comes anyway. */
export const SENECTUS = {
  wait: 3,
  physician: 600, physicianP: 0.5, rallyMin: 2, rallyMax: 4, physicianRegard: 3,
  pledgeRegard: 2, letterRegard: 1, letterStress: -3,
  tombRegard: 4, writeRegard: 2, pledgedBonus: 2, endRegard: -3, brokenRegard: -6, brokenStress: 3,
  giftMin: 200, giftMax: 2000,
} as const;
/** The span of an old age: he dies between these ages. */
export const DEATH_AGE: readonly [number, number] = [62, 75];
/** A gift for the tomb: a twentieth of the purse, rounded to 50, between 200 and 2,000 denarii. */
export const tombGift = (s: GameState): number => clamp(Math.round(s.player.money / 20 / 50) * 50, SENECTUS.giftMin, SENECTUS.giftMax);

/** A number read from a name (FNV-1a), so a man's years are the same in every reading and roll no dice. */
const hash = (t: string): number => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const hashOf = (x: Exterus) => hash(exterKey(x.power, x.name));
/** How old he was when your house came to know him, by how it did: a boy raised in the house or a hostage was a child,
 *  a guest a young man, a friend, an envoy or a go-between a grown man. */
function ageMet(x: Exterus): number {
  const h = hashOf(x);
  if (x.role === 'prince' || x.role === 'boy' || x.role === 'hostage') return 8 + (h % 8);
  if (x.role === 'guest') return 17 + (h % 8);
  return 30 + (h % 16);
}
/** His birth year: his record's, else read from the year your house came to know him. */
export const bornOf = (x: Exterus): number => x.born ?? x.since - ageMet(x);
/** The year he dies of old age (a physician's rally moves it: Exterus.senex). */
export const diesOf = (x: Exterus): number => x.senex?.dies ?? bornOf(x) + DEATH_AGE[0] + ((hashOf(x) >>> 8) % (DEATH_AGE[1] - DEATH_AGE[0] + 1));
/** The month of the year in which his letter comes (0–11), and his heir's. */
const monthOld = (x: Exterus) => hashOf(x) % 12;
const monthDies = (x: Exterus) => (hashOf(x) >>> 4) % 12;

/** A name as a ruler's list writes it, for telling one man from another. */
const nameKey = (n: string) => plainName(n).replace(/ of .*$/, '').replace(/\s+[IVXL]+$/, '').toLowerCase();
/** He reigns now, or reigns over his people in their dated list at some time: a king dies when his list says. */
function reigns(s: GameState, x: Exterus): boolean {
  if (x.role === 'king') return true;
  const k = nameKey(x.name);
  const now = rulerNow(s, x.power);
  if (now && nameKey(now) === k) return true;
  return !!POWER_DEFS[x.power]?.rulers.some((r) => nameKey(r.name) === k);
}
/** His reign in his people's dated list (R518): the first reign of his own name that reaches the year your house came
 *  to know him or lies after it (else of his name with the number dropped: "Juba" is Juba I), run on through the same
 *  man's later reigns that follow within twenty years (Tiridates I of Armenia, 53–58 and 63–72). Undefined when no
 *  listed reign fits him. */
export function reignOf(x: Exterus): { first: RulerDef; last: RulerDef } | undefined {
  const list = POWER_DEFS[x.power]?.rulers ?? [];
  const fits = (r: RulerDef) => r.to >= x.since;
  const exact = list.filter((r) => fits(r) && plainName(r.name) === plainName(x.name));
  const loose = list.filter((r) => fits(r) && nameKey(r.name) === nameKey(x.name));
  const first = (exact.length ? exact : loose).sort((a, b) => a.from - b.from)[0];
  if (!first) return undefined;
  let last = first;
  for (const r of list.filter((o) => o.name === first.name && o.from > first.from).sort((a, b) => a.from - b.from)) {
    if (r.from - last.to > 20) break;
    last = r;
  }
  return { first, last };
}
/** The year a king of a dated list dies (R518): his list's year where it gives one; the last year of his reign when the
 *  next reign follows at once or his realm ends with him; else (he lived on, the list falls silent after him, or his
 *  was a magistrate's year) in his old age, never before his reign is over. Never before your house knew him. */
export function kingDies(x: Exterus): number {
  const d = POWER_DEFS[x.power];
  const reign = d ? reignOf(x) : undefined;
  if (!d || !reign) return diesOf(x);
  const r = reign.last;
  const next = d.rulers.filter((o) => o !== r && o.from >= r.to).sort((a, b) => a.from - b.from)[0];
  const ended = !r.livedOn && !civicPower(d) && ((!!next && next.from - r.to <= 1) || (d.to !== undefined && r.to >= d.to));
  const y = r.died ?? (ended ? r.to : Math.max(diesOf(x), r.to + 1));
  return Math.max(y, x.since);
}
const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
const nowAbs = (s: GameState) => s.year * 12 + s.month;

/** Wire into turn.ts, after the tie letter: a guest-friend's old age and death (one scene a month at most), and once a
 *  year, the quiet deaths of the other people the house knows abroad. */
export function senectusMonthly(s: GameState): void {
  if (s.gameOver || !s.exteri) return;
  const pc = player(s);
  if (!pc?.alive) return;
  const now = nowAbs(s);
  // once a year, first, so that a guest-friend's letter this month never puts off the year's quiet deaths (R518)
  if (s.month === 0) quietDeaths(s);
  for (const [pid, f] of Object.entries(s.foreign ?? {})) {
    if (!f.friend || f.gone) continue;
    const x = exterus(s, pid, f.friend);
    if (!x || reigns(s, x)) continue;
    if (x.at === 'dead') {
      // a friend this module buried whose heir's letter never came (war broke out while it waited): the tie ends
      if (x.senex && !s.pending.some((p) => p.eventId === 'amicus_obit' && p.ctx?.pid === pid)) delete f.friend;
      continue;
    }
    if (x.at === 'gone') continue;
    const dies = diesOf(x);
    const dieAt = dies * 12 + monthDies(x);
    if (now >= dieAt) {
      if (s.pending.length && now < dieAt + SENECTUS.wait) continue;
      obit(s, pid, x);
      return;
    }
    const oldAt = (dies - 1) * 12 + monthOld(x);
    if (!x.senex?.wrote && now >= oldAt) {
      if (s.pending.length && now < oldAt + SENECTUS.wait) continue;
      if (oldLetter(s, pid, x, age(s, pc) >= 16)) return;
    }
  }
}

/** The old man's letter, once (Exterus.senex.wrote): none to a boy, none across a war, none from a fallen court. */
function oldLetter(s: GameState, pid: string, x: Exterus, grown: boolean): boolean {
  const sx = (x.senex ??= { dies: diesOf(x) });
  sx.wrote = 1;
  if (!grown || !stands(s, pid) || atWarWithRome(s, pid)) return false;
  const c: Ctx = { pid, key: exterKey(pid, x.name), name: x.name, age: s.year - bornOf(x), old: x.by !== s.playerId ? 1 : 0 };
  c.o = rollOpening(s, 'amicus_senex', SENEX_OPEN, c);
  s.pending.push({ eventId: 'amicus_senex', ctx: c });
  return true;
}

/** His death: the record marked, and his heir's letter, or (across a war, or from a fallen court) word that the
 *  friendship ends with him. */
function obit(s: GameState, pid: string, x: Exterus): void {
  const years = s.year - bornOf(x);
  const key = exterKey(pid, x.name);
  x.senex ??= { dies: s.year };
  const pledged = x.senex.pledged ? 1 : 0;
  knowExterus(s, pid, x.name, x.role, { at: 'dead', note: `died, ${years} years old` });
  const d = POWER_DEFS[pid];
  const town = hostTown(pid, x.name, s.year);
  const p = pro(x);
  if (!stands(s, pid) || atWarWithRome(s, pid)) {
    delete foreignOf(s, pid).friend;
    log(s, atWarWithRome(s, pid)
      ? `Word comes late, by a prisoner sent back across the lines: ${x.name} of ${town}, your house's guest-friend, is dead, ${years} years old. With Rome at war with ${d?.people ?? 'his people'}, no letter can pass between ${p.his} heir and your house, and the friendship ends with ${p.him}.`
      : `Word comes by a trader that ${x.name}, your house's guest-friend ${atSeat(town)}, has died, ${years} years old. ${d?.kind === 'tribes' ? `${cap(d.people)} are free no longer` : `The court ${p.he} served is gone`}, and the friendship ends with ${p.him}.`, 'world');
    return;
  }
  const h = heirOf(s, pid, x);
  const c: Ctx = { pid, key, name: x.name, age: years, heir: h.name, known: h.known ? 1 : 0,
    exile: player(s)?.exiled && s.sflags.refugeCourt === pid ? 1 : 0, pledged, gift: tombGift(s), she: isWoman(x) ? 1 : 0 };
  c.o = rollOpening(s, 'amicus_obit', OBIT_OPEN, c);
  s.pending.push({ eventId: 'amicus_obit', ctx: c });
}

/** His heir: the young man of his house who lodged under your roof (a record "of" his), else a young name of his court
 *  the house does not know yet. Rolls the dice for the name. */
function heirOf(s: GameState, pid: string, x: Exterus): { name: string; known: boolean } {
  const key = exterKey(pid, x.name);
  const kin = Object.values(s.exteri ?? {}).find((y) => y.power === pid && y.of === key && y.at !== 'dead' && y.at !== 'gone' && !reigns(s, y));
  if (kin) return { name: kin.name, known: true };
  const fresh = youngNames(s, pid, x.name).filter((n) => !exterus(s, pid, n));
  const list = fresh; // with every name of his people used, he is called after the old man: a Greek name is not for a German
  return { name: list.length ? list[randInt(s, 0, list.length - 1)] : calledAfter(x.name), known: false };
}

/** Once a year: the people your house knows abroad who are not its guest-friends and not kings die in their old age,
 *  and word comes home; a refugee who lives under your roof dies in your house in Rome (R501). The dead and the gone
 *  are past dying, and the other men under your roof (a guest, a hostage, a boy) are their own modules' to send home. */
function quietDeaths(s: GameState): void {
  for (const x of Object.values(s.exteri ?? {})) {
    if (x.at === 'dead' || x.at === 'gone' || (x.at === 'house' && !refugee(x))) continue;
    // a guest-friend at a court that still stands has his own letters (senectusMonthly); one at a fallen court does not.
    // R518: a king dies when his dated reign says, guest-friend or not
    const king = reigns(s, x);
    const friend = isHouseFriend(s, x.power, x.name) && !s.foreign?.[x.power]?.gone;
    if ((friend && !king) || s.year < (king ? kingDies(x) + (reignOf(x)?.last.late ? 1 : 0) : diesOf(x))) continue;
    if (king && x.at !== 'house') {
      // a king at war with Rome in the year of his death falls in that war, not in January: his end waits for its news
      if (s.year === kingDies(x) && warsOn(s, x)) continue;
      if (POWER_DEFS[x.power]?.rulers.some((o) => o.from === s.year && (o.month ?? 0) > s.month) && kingDies(x) === s.year) continue; // his city has not fallen yet
      kingDeath(s, x);
      continue;
    }
    const years = s.year - bornOf(x);
    if (x.at === 'house') {
      knowExterus(s, x.power, x.name, x.role, { at: 'dead', note: `died in ${pro(x).his} old age in your house in Rome, ${years} years old` });
      log(s, `${bareName(x.name)} of ${POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier'}, ${underRoof(x)}, dies in your house in Rome, ${years} years old. Your household walks behind ${pro(x).his} bier as behind one of its own.`, 'world');
      continue;
    }
    knowExterus(s, x.power, x.name, x.role, { at: 'dead', note: `died in ${pro(x).his} old age, ${years} years old` });
    log(s, `Word comes from ${hostTown(x.power, x.name, s.year)} that ${bareName(x.name)}, ${whoTo(x)}, has died in ${pro(x).his} old age, ${years} years old.`, 'world');
  }
}

/** Rome is fighting this king now, in a war under his name or his people's. */
const warsOn = (s: GameState, x: Exterus): boolean => s.world.wars.some((w) => w.name.includes(bareName(x.name)) || warOwner(s, w.id) === x.power);
/** The news of the last two years has told his end already (Decebalus' throat cut at Sarmizegetusa). */
const endTold = (s: GameState, x: Exterus): boolean => {
  for (let i = s.log.length - 1; i >= 0 && s.year - s.log[i].year <= 1; i--) {
    const t = s.log[i].text;
    if (t.split(/(?<=[.!?]) /).some((q) => q.includes(bareName(x.name)) && /\b(is dead|dies|died|killed|kills himself|own throat|own hand|head is carried)\b/.test(q))) return true;
  }
  return false;
};

/** A king your house knew is dead (R518): his record marked, with the year he died; the court's guest-friendship ends
 *  with him if it was his; and word comes home if he died last year or this one (an old save puts right a king long
 *  dead without a word). */
function kingDeath(s: GameState, x: Exterus): void {
  const y = kingDies(x);
  const note = `died in ${yearLabel(y)}`;
  const friend = isHouseFriend(s, x.power, x.name);
  const rec = knowExterus(s, x.power, x.name, x.role, { at: 'dead', note });
  const last = rec.notes[rec.notes.length - 1];
  if (last?.t === note) last.y = y;
  if (friend) delete foreignOf(s, x.power).friend;
  if (s.year - y > 1 || endTold(s, x)) return;
  const d = POWER_DEFS[x.power];
  const r = reignOf(x)?.last;
  const p = pro(x);
  const title = r?.title ?? d?.title ?? 'king';
  // "King Juba II of Mauretania", "Orodes II, King of Kings,", "Hormizd-Ardashir, the great king of Armenia,"
  const realm = d?.kind === 'tribes' ? d.people : d?.name ?? 'his people';
  const who = /^(king|queen)$/i.test(title) ? `${isWoman(x) ? 'Queen' : 'King'} ${bareName(x.name)} of ${realm}`
    : /^[A-Z]/.test(title) ? `${bareName(x.name)}, ${title},` : `${bareName(x.name)}, the ${title} of ${realm},`;
  const known = `Your house knew ${p.him} from ${yearLabel(x.since)}`;
  log(s, `Word comes from ${hostTown(x.power, x.name, s.year)} that ${who} ${y < s.year ? 'died last year' : 'is dead'}. ${friend ? `${known}, and the guest-friendship was with ${p.him}: your house has no friend at that court now.` : `${known}.`}`, 'world');
}

/** He fled Rome's war on his people to your house (engine/belliReditus.ts, engine/profugi.ts REFUGE_NOTE): his record
 *  says so, or (the line pushed out by later ones) he is a guest-friend living under your roof, as only a refugee is. */
const FLED = /^fled Rome's war on his people/;
const refugee = (x: Exterus): boolean => x.role === 'friend' || x.notes.some((n) => FLED.test(n.t));
/** How a man came to live and grow old under your roof, for the word of his death there. */
function underRoof(x: Exterus): string {
  const fled = x.notes.find((n) => FLED.test(n.t));
  return fled ? `who fled to your house from Rome's war on ${pro(x).his} people in ${yearLabel(fled.y)}` : `who has lived under your roof since ${yearLabel(x.since)}`;
}

/** Who he was to your house, for the word of his death. */
function whoTo(x: Exterus): string {
  const people = POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier';
  switch (x.role) {
    case 'prince': case 'boy': return `of ${people}, whom your house raised`;
    case 'hostage': return `of ${people}, once a hostage in your house`;
    case 'guest': return `of ${people}, ${guestOnce(x)}`;
    case 'envoy': return `who came to your door among the envoys of ${people}`;
    case 'go': return `the go-between your house knew among ${people}`;
    default: return `whom your house knew among ${people}`;
  }
}

// —— the scenes ——
interface Pro { he: string; him: string; his: string; He: string; His: string; man: string }
const MAN: Pro = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His', man: 'man' };
const WOMAN: Pro = { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', man: 'woman' };
const pro = (x: Exterus): Pro => (isWoman(x) ? WOMAN : MAN);
const proC = (c: Ctx): Pro => (Number(c.she) ? WOMAN : MAN);
const pidOf = (c: Ctx) => String(c.pid);
const nameOf = (c: Ctx) => String(c.name);
const heirOfC = (c: Ctx) => String(c.heir || 'his heir');
const townOf = (s: GameState, c: Ctx) => hostTown(pidOf(c), nameOf(c), s.year);
const tribal = (c: Ctx) => POWER_DEFS[pidOf(c)]?.kind === 'tribes';
const peopleOf = (c: Ctx) => POWER_DEFS[pidOf(c)]?.people ?? 'his people';
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const regardHint = (s: GameState, c: Ctx, d: number) => `their regard for you ${sg(d)} (${num(youNow(s, c))} → ${num(clamp(youNow(s, c) + d, -100, 100))})`;
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
const recOf = (s: GameState, c: Ctx): Exterus | undefined => s.exteri?.[String(c.key)];
const season = (s: GameState) => (s.month <= 1 || s.month === 11 ? 'this winter' : s.month <= 4 ? 'this spring' : s.month <= 7 ? 'this summer' : 'this autumn');
const funeral = (c: Ctx) => {
  const p = proC(c);
  return tribal(c) ? `and ${peopleOf(c)} burned ${p.him} on a great pyre with ${p.his} horse and ${p.his} arms` : `and the court mourned ${p.him} for thirty days`;
};
const heirDesc = (s: GameState, c: Ctx) => (Number(c.known) ? `${heirOfC(c)}, ${guestOnce(recordsNamed(s, pidOf(c), heirOfC(c))[0])}` : `${heirOfC(c)}, ${proC(c).his} heir`);
const pledged = (c: Ctx) => !!Number(c.pledged);

const SENEX_OPEN: Opening[] = [
  { ok: (_s, c) => !Number(c.old), text: (s, c) => { const p = proC(c); return `A letter from ${nameOf(c)} ${atSeat(townOf(s, c))}, in a hand shakier than you remember. ${p.He} is ${Number(c.age)} now, ${p.he} writes, and the winters are long; ${p.his} physicians shake their heads and say nothing. "I have outlived most of the men I swore friendship with. I would not go without a word to the house I kept faith with longest."`; } },
  { text: (s, c) => { const p = proC(c); return `${nameOf(c)} writes from ${townOf(s, c)}, and for once there is no news of ${tribal(c) ? p.his + ' people' : 'the court'} in the letter, only of ${p.him}self: ${p.he} is ${Number(c.age)} years old, and has begun to give away ${p.his} horses. "My heir will keep what I kept," ${p.he} writes, "if your house will let him. I should like to know it before I go."`; } },
  { ok: (_s, c) => !!Number(c.old), text: (s, c) => { const p = proC(c); return `A letter comes from ${nameOf(c)} of ${townOf(s, c)}, who was a friend of your house before your time. ${p.He} is ${Number(c.age)}, ${p.he} writes, and has buried most of ${p.his} own generation; ${p.he} asks whether the tombs of your house are kept, and whether the son keeps the token as the father did.`; } },
];

const OBIT_OPEN: Opening[] = [
  { ok: (_s, c) => !Number(c.exile), text: (s, c) => { const p = proC(c); return `The letter is sealed in black wax: ${nameOf(c)} of ${townOf(s, c)} is dead, ${Number(c.age)} years old. It is from ${heirDesc(s, c)}, and it is short. The old ${p.man} spoke of your house at the end, and asked that ${p.his} half of the guest-token go to ${heirOfC(c)}. "I hold it now," ${heirOfC(c)} writes. "Is it still good at your door?"`; } },
  { ok: (_s, c) => !Number(c.exile), text: (s, c) => `A rider from ${townOf(s, c)} brings news that will not wait for the ships: ${nameOf(c)} died ${season(s)}, ${Number(c.age)} years old, ${funeral(c)}. ${cap(heirDesc(s, c))}, has the half of the guest-token ${nameOf(c)} kept, and asks whether it is still good at your door.` },
  { ok: (_s, c) => !!Number(c.exile), text: (s, c) => { const p = proC(c); return `${nameOf(c)} died in the night, ${Number(c.age)} years old, in the house ${atSeat(townOf(s, c))} where ${p.he} took you in when Rome cast you out. You walked behind ${p.his} bier with ${heirOfC(c)}, and afterwards ${heirOfC(c)} took you aside: the half of the token was ${nameOf(c)}'s, and now it is ${p.his} heir's. Will your house hold to it?`; } },
];

/** Make the heir your house's guest-friend at his court, with the half of the token. */
function takeUp(s: GameState, c: Ctx, note: string): void {
  const pid = pidOf(c), heir = heirOfC(c);
  foreignOf(s, pid).friend = heir;
  knowExterus(s, pid, heir, 'friend', { token: true, of: String(c.key), at: 'home', note, born: s.year - 25 - (hash(heir) % 11) });
}

const EV: Record<string, EventDef> = {
  amicus_senex: {
    id: 'amicus_senex', image: '✉', title: (_s, c) => `A Letter from ${nameOf(c)}`,
    valid: (s, c) => { const x = recOf(s, c); return !!player(s)?.alive && !!x && !x.at && stands(s, pidOf(c)) && !atWarWithRome(s, pidOf(c)); },
    text: (s, c) => `${openingText(SENEX_OPEN, s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Send him your own physician, with the best drugs in the Roman market.',
        labelFn: (_s, c) => `Send ${proC(c).him} your own physician, with the best drugs in the Roman market.`,
        hint: (s, c) => `Costs ${den(SENECTUS.physician)}. ${pct(SENECTUS.physicianP)}: ${proC(c).he} rallies, and lives ${SENECTUS.rallyMin}–${SENECTUS.rallyMax} years longer. Either way ${regardHint(s, c, SENECTUS.physicianRegard)}: the court hears that a Roman house sent its own doctor`,
        blocked: (s) => (s.player.money < SENECTUS.physician ? `You need ${den(SENECTUS.physician)} for the physician's journey and his fee.` : null),
        effect: (s, c) => {
          const x = recOf(s, c);
          const p = proC(c);
          const cost = fx.money(s, -SENECTUS.physician);
          const won = fx.roll(s, SENECTUS.physicianP);
          if (won && x) {
            const more = randInt(s, SENECTUS.rallyMin, SENECTUS.rallyMax);
            x.senex = { ...(x.senex ?? { dies: diesOf(x) }), dies: diesOf(x) + more };
            knowExterus(s, x.power, x.name, x.role, { note: 'your house sent its own physician in his old age' });
            return fx.join(`Your physician writes from ${townOf(s, c)} before the summer: the fever has broken, and the old ${p.man} is on ${p.his} horse again. ${p.He} has perhaps ${more} more years`, cost, moveRegard(s, c, SENECTUS.physicianRegard));
          }
          if (x) knowExterus(s, x.power, x.name, x.role, { note: 'your house sent its own physician in his old age' });
          return fx.join(`Your physician writes from ${townOf(s, c)} that he can ease the pain and do no more. The old ${p.man} thanks your house for him all the same`, cost, moveRegard(s, c, SENECTUS.physicianRegard));
        } },
      { label: 'Promise him that his heir will be your house\'s friend, as he has been.',
        labelFn: (_s, c) => `Promise ${proC(c).him} that ${proC(c).his} heir will be your house's friend, as ${proC(c).he} has been.`,
        hint: (s, c) => `Free. ${cap(regardHint(s, c, SENECTUS.pledgeRegard))}. When ${proC(c).he} dies, taking up the token with ${proC(c).his} heir will count ${sg(SENECTUS.pledgedBonus)} more, and letting it end will count ${sg(SENECTUS.brokenRegard)} and stress +${SENECTUS.brokenStress}`,
        effect: (s, c) => {
          const x = recOf(s, c);
          if (x) { x.senex = { ...(x.senex ?? { dies: diesOf(x) }), pledged: 1 }; knowExterus(s, x.power, x.name, x.role, { note: 'your house promised to stand by his heir' }); }
          return fx.join(`You write that while your house stands, ${proC(c).his} heir will have a friend in Rome, and you put your seal to it`, moveRegard(s, c, SENECTUS.pledgeRegard));
        } },
      { label: 'Write him a long letter of the old days.',
        labelFn: (_s, c) => `Write ${proC(c).him} a long letter of the old days.`,
        hint: (s, c) => `Free. Stress ${sg(SENECTUS.letterStress)}: writing it does you good too. ${cap(regardHint(s, c, SENECTUS.letterRegard))}`,
        effect: (s, c) => {
          const x = recOf(s, c);
          if (x) knowExterus(s, x.power, x.name, x.role, { note: 'your house wrote to him of the old days in his old age' });
          return fx.join('You write late into the night, of the men both houses have buried and the things they did, and you feel better for it than you expected', fx.stress(s, SENECTUS.letterStress), moveRegard(s, c, SENECTUS.letterRegard));
        } },
    ],
  },
  amicus_obit: {
    id: 'amicus_obit', image: '⚱', title: (_s, c) => `${nameOf(c)} Is Dead`,
    valid: (s, c) => !!player(s)?.alive && stands(s, pidOf(c)) && !atWarWithRome(s, pidOf(c)),
    text: (s, c) => { const g = deusLine(recOf(s, c)); return `${openingText(OBIT_OPEN, s, c)}${g ? ` ${g}` : ''} Their regard for your house stands at ${num(youNow(s, c))}.`; },
    options: [
      { label: 'Send a gift for the tomb, and take up the token with the heir.',
        labelFn: (_s, c) => `Send a gift for the tomb, and take up the token with ${heirOfC(c)}.`,
        hint: (s, c) => { const d = SENECTUS.tombRegard + (pledged(c) ? SENECTUS.pledgedBonus : 0); return `Costs ${den(Number(c.gift) || SENECTUS.giftMin)}. ${cap(regardHint(s, c, d))}${pledged(c) ? ', as you promised' : ''}. ${heirOfC(c)} becomes your house's guest-friend at that court, with the half of the token`; },
        blocked: (s, c) => (s.player.money < (Number(c.gift) || SENECTUS.giftMin) ? `You need ${den(Number(c.gift) || SENECTUS.giftMin)} for a gift worthy of the tomb.` : null),
        effect: (s, c) => {
          const d = SENECTUS.tombRegard + (pledged(c) ? SENECTUS.pledgedBonus : 0);
          takeUp(s, c, `took up ${nameOf(c)}'s half of the guest-token, and your house sent a gift for the tomb`);
          return fx.join(`Your gift goes into the tomb with ${nameOf(c)}, and ${heirOfC(c)} writes back as to an elder of ${proC(c).his} own house: the token holds`, fx.money(s, -(Number(c.gift) || SENECTUS.giftMin)), moveRegard(s, c, d), `${heirOfC(c)} is your house's guest-friend ${atSeat(townOf(s, c))}`);
        } },
      { label: 'Write to the heir that the token holds.',
        labelFn: (_s, c) => `Write to ${heirOfC(c)} that the token holds.`,
        hint: (s, c) => { const d = SENECTUS.writeRegard + (pledged(c) ? SENECTUS.pledgedBonus : 0); return `Free. ${cap(regardHint(s, c, d))}${pledged(c) ? ', as you promised' : ''}. ${heirOfC(c)} becomes your house's guest-friend at that court, with the half of the token`; },
        effect: (s, c) => {
          const d = SENECTUS.writeRegard + (pledged(c) ? SENECTUS.pledgedBonus : 0);
          takeUp(s, c, `took up ${nameOf(c)}'s half of the guest-token`);
          return fx.join(`You write that the house which kept faith with ${nameOf(c)} will keep it with ${heirOfC(c)}`, moveRegard(s, c, d), `${heirOfC(c)} is your house's guest-friend ${atSeat(townOf(s, c))}`);
        } },
      { label: 'Let the friendship end with him.',
        labelFn: (_s, c) => `Let the friendship end with ${proC(c).him}.`,
        hint: (s, c) => (pledged(c)
          ? `You promised ${proC(c).him}. ${cap(regardHint(s, c, SENECTUS.brokenRegard))}, stress +${SENECTUS.brokenStress}; your house has no friend at that court`
          : `Free. ${cap(regardHint(s, c, SENECTUS.endRegard))}; your house has no friend at that court`),
        blocked: (_s, c) => (Number(c.exile) ? 'You are living under that roof: you cannot turn the heir away.' : null),
        effect: (s, c) => {
          delete foreignOf(s, pidOf(c)).friend;
          knowExterus(s, pidOf(c), heirOfC(c), 'met', { note: `wrote that ${nameOf(c)} was dead; your house let the friendship end` });
          if (pledged(c)) return fx.join(`You send a cool letter of condolence and no more, and in ${townOf(s, c)} they remember what your house promised a dying ${proC(c).man}`, fx.stress(s, SENECTUS.brokenStress), moveRegard(s, c, SENECTUS.brokenRegard));
          return fx.join(`You send a letter of condolence and no more. The token lies in its box`, moveRegard(s, c, SENECTUS.endRegard));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
