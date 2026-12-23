// The refugee in your house, and the friend who died for Rome (R501, consultant review 37, proposal 3). A guest-friend
// whom Rome's war drove from his people (engine/belliReditus.ts belli_hospes) did not vanish when he reached Rome: he
// lived on there, and his people did not forget him.
//  - The refugee's son grows up beside your children. Maroboduus, driven out of his kingdom, lived eighteen years at
//    Ravenna, held out as a threat to the Suebi should they grow unruly (Tacitus, Annals 2.63); Vannius' followers were
//    settled in Pannonia when his people threw him out (Annals 12.29–30). Two or three years after he reaches Rome, the
//    boy who came with him speaks Latin like a Roman: have him taught with your own children, or leave him to his father.
//  - His people's new chief asks for him back, once the war is over: send him home with an escort and gifts (the odds
//    stated), keep him in Rome as Maroboduus was kept, or offer them the son raised in Rome instead, as the Cherusci,
//    their nobles killed off in their wars, asked Claudius for Italicus, Arminius' nephew, born and raised in Rome, and
//    took him as king, drove him out and took him back (Annals 11.16–17).
//  - The friend who died for Rome leaves a widow and a son. Her letter comes a few months after his death: send silver
//    for the boy, bring him to Rome and raise him in your house, or only write. Ten years on, the son is a man among
//    his people, Rome's friend as his father was or the avenger of his father's death; the odds were stated in her
//    letter's choice, and the raised son is likelier to go home Rome's friend (Italicus), though not certain to
//    (Arminius had served with the legions and held Roman citizenship, Velleius 2.118).
// A son the house knows already (the boy who went home with his father, a boy of his raised under your roof) is the
// same son whenever his father flees to Rome or dies for it: no second son is made up, and no boyhood scene comes twice.
// The refugee and his son are records at 'house' (engine/exteri.ts); sflags.profugi keeps each refugee's arrival and
// which of his scenes have come, sflags.viduae each fallen friend's widow and son (a few at most), from head of house
// to head of house, as the people the house knows abroad are kept.
// Wire profugiMonthly into turn.ts after belliReditusMonthly; game.ts imports this module for its scenes.
import type { Exterus, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp, pick, randInt } from './rng';
import { log, player, shortName, yearLabel } from './util';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { bareName, exterKey, fateExterus, fateOf, knowExterus, moveRegard as moveOwn, recordsNamed } from './exteri';
import { hostTown, plainHosts } from './hospites';
import { bornOf } from './senectus';
import { hasAtrium } from './house';
import { POWER_DEFS, rulerIn } from '../data/powers';

type Ctx = Record<string, string | number>;

/** The line the refugee's record is written down with when he reaches your house (engine/senectus.ts reads it). */
export const REFUGE_NOTE = 'fled Rome\'s war on his people, and lodged in your house in Rome';

/** What the scenes do. `filiusAfter`: months after he reaches Rome that his son is grown up beside yours;
 *  `reditusAfter`/`reditusP`: months after, and the odds a month once his people are at peace with Rome, that their
 *  envoys ask for him; send: the cost and the odds (45% + their regard for you ÷ 250, between 20% and 80%); son: the
 *  odds his people keep a chief raised in Rome (50%, +15% if he was taught with your children, + their regard ÷ 300,
 *  between 20% and 85%), and his age at least; the widow's letter comes `viduaFrom`–`viduaTo` months after the death,
 *  and her son, a man, `grownFrom`–`grownTo` months after her letter; `friendP`: the odds he is Rome's friend then, by
 *  what your house did for him; `win*`: the odds a letter holds back an avenger. */
export const PROFUGI = {
  filiusAfter: 30, teachCost: 600, teachRegard: 10, fatherRegard: 5,
  reditusAfter: 48, reditusP: 0.08,
  sendCost: 1_500, sendBase: 0.45, sendPerRegard: 250, sendMin: 0.2, sendMax: 0.8, sendRegard: 10, sendFail: -5,
  keepRegard: -5, keepOwn: 5,
  sonBase: 0.5, sonTaught: 0.15, sonPerRegard: 300, sonMin: 0.2, sonMax: 0.85, sonRegard: 10, sonAge: 16,
  viduaFrom: 3, viduaTo: 9, silver: 1_000, raiseCost: 2_000, grownFrom: 108, grownTo: 132,
  friendRaised: 0.8, friendSilver: 0.55, friendWrote: 0.3, friendRegard: 5, giftCost: 500, giftRegard: 5, letterRegard: 2,
  winBase: 0.25, winRaised: 0.2, winSilver: 0.1, winRegard: 5, winFail: -5, warnDignitas: 2,
} as const;
/** The scenes of this module. */
export const SCENES = ['profugus_filius', 'profugus_reditus', 'vidua_litterae', 'vidua_filius'] as const;
const TAUGHT = 'was taught with the children of your house';
const TURNED = 'turned on Rome, to avenge his father';

const now = (s: GameState) => s.year * 12 + s.month;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const alive = (s: GameState) => !!player(s)?.alive;
const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
const peopleOf = (id: string) => POWER_DEFS[id]?.people ?? 'his people';
const ageOf = (s: GameState, x: Exterus | undefined) => (x?.born !== undefined ? s.year - x.born : 0);

// —— the lists ——
interface Refuge { fk: string; sk: string; since: number; done: number }
function refuges(s: GameState): Refuge[] {
  return (s.sflags.profugi ?? '').split(';').filter(Boolean).map((e) => {
    const [fk, sk, since, done] = e.split('~');
    return { fk, sk, since: Number(since), done: Number(done) || 0 };
  });
}
function saveRefuges(s: GameState, l: Refuge[]): void {
  if (l.length) s.sflags.profugi = l.map((r) => [r.fk, r.sk, r.since, r.done].join('~')).join(';');
  else delete s.sflags.profugi;
}
type How = 'raised' | 'silver' | 'wrote';
/** A fallen friend's widow and son: `born` is the son's birth year, drawn from his father's (an older entry has none). */
interface Vidua { pid: string; fk: string; son: string; due: number; how: How | ''; born?: number }
function viduae(s: GameState): Vidua[] {
  return (s.sflags.viduae ?? '').split(';').filter(Boolean).map((e) => {
    const [pid, fk, son, due, how, born] = e.split('~');
    return { pid, fk, son, due: Number(due), how: (how || '') as How | '', ...(born ? { born: Number(born) } : {}) };
  });
}
function saveViduae(s: GameState, l: Vidua[]): void {
  if (l.length) s.sflags.viduae = l.slice(-4).map((v) => [v.pid, v.fk, v.son, v.due, v.how, v.born ?? ''].join('~')).join(';');
  else delete s.sflags.viduae;
}

/** A son's birth year read from his father's (R524, consultant review 38 L6): the father was 20–45 when the boy was
 *  born (`FATHER_AT`), and the boy is `lo`–`hi` years old now; none when no such son can be his. A father with no
 *  record keeps the old draw. */
export const FATHER_AT = [20, 45] as const;
function sonBorn(s: GameState, f: Exterus | undefined, lo: number, hi: number): number | undefined {
  if (!f) return s.year - randInt(s, lo, hi);
  const fb = bornOf(f);
  const from = Math.max(fb + FATHER_AT[0], s.year - hi), to = Math.min(fb + FATHER_AT[1], s.year - lo);
  return from <= to ? randInt(s, from, to) : undefined;
}
/** A boy's years as his mother's letter gives them. */
const yearsOld = (n: number) => (n <= 0 ? 'not yet a year old' : n === 1 ? 'a year old' : `${n} years old`);

/** A son for a man of that people: a plain name of theirs (never a man history names), not his own and not a name your
 *  house knows there already under any label. */
function sonName(s: GameState, pid: string, father: string): string | undefined {
  const fb = bareName(father);
  const free = plainHosts(s, pid).filter((n) => bareName(n) !== fb && !recordsNamed(s, pid, n).length);
  return free.length ? pick(s, free) : undefined;
}

/** A record that belongs to his (`of`) as a son, not a nephew, a kinsman or an heir: a boy raised under your roof, a
 *  young man met at his father's table, a guest lodged at his father's asking. */
const asSon = (x: Exterus): boolean => x.role === 'boy' || x.role === 'met' || (x.role === 'guest' && x.notes.some((n) => /at his father's asking/.test(n.t)));
/** A son of his whom your house knows already and who lives (the boy who came to Rome with him once and went home with
 *  him, a boy of his raised under your roof): his son is that son, never a second one made up for the scene. */
function sonKnown(s: GameState, pid: string, name: string): Exterus | undefined {
  const fk = exterKey(pid, name), fb = bareName(name);
  return Object.values(s.exteri ?? {}).find((x) => {
    if (x.power !== pid || !x.of || x.at === 'dead' || x.at === 'gone' || !asSon(x)) return false;
    const f = s.exteri?.[x.of];
    return x.of === fk || (!!f && bareName(f.name) === fb);
  });
}
/** Called by belli_hospes when the friend reaches Rome: his son comes with him, a record under your roof too, and the
 *  refugee's scenes are set going. A son the house knows already comes again (or is under your roof already: `here`),
 *  and has no boyhood scene a second time. Returns the son's name (none when his people have no name free). */
export function refugeeCame(s: GameState, pid: string, name: string): { son?: string; here?: boolean } {
  const fk = exterKey(pid, name);
  const known = sonKnown(s, pid, name);
  if (known) {
    const here = known.at === 'house';
    if (!here) knowExterus(s, pid, known.name, known.role, { at: 'house', note: 'came to Rome again with his father, who fled Rome\'s war on his people' });
    const sk = exterKey(pid, known.name);
    saveRefuges(s, [...refuges(s).filter((r) => r.fk !== fk && r.sk !== sk), { fk, sk, since: now(s), done: 1 }]);
    return { son: known.name, here };
  }
  // the boy who comes with him is of an age to be his son (8–13, or 5–7 for a young father); an old man comes alone
  const born = sonBorn(s, s.exteri?.[fk], 8, 13) ?? sonBorn(s, s.exteri?.[fk], 5, 7);
  if (born === undefined) return {};
  const son = sonName(s, pid, name);
  if (!son) return {};
  knowExterus(s, pid, son, 'boy', { at: 'house', of: fk, born, note: 'came to Rome a boy with his father, who fled Rome\'s war on his people' });
  saveRefuges(s, [...refuges(s).filter((r) => r.fk !== fk), { fk, sk: exterKey(pid, son), since: now(s), done: 0 }]);
  return { son };
}
/** Called when the friend dies for Rome (taken on the road, or put to death by his own people): his widow's letter
 *  comes a few months later, for the son your house knows if it knows one, a boy still. None comes for a son who is a
 *  man already or lives under your roof. */
export function friendFell(s: GameState, pid: string, name: string): void {
  const known = sonKnown(s, pid, name);
  if (known && (known.at === 'house' || ageOf(s, known) >= PROFUGI.sonAge)) return;
  // a son made up for her letter is of an age to be his: 6–11 if his father's years allow it, a baby (0–5) for a young
  // father; a father too old to leave a boy leaves sons who are men, and no letter comes
  const f = s.exteri?.[exterKey(pid, name)];
  const born = known ? known.born : sonBorn(s, f, 6, 11) ?? sonBorn(s, f, 0, 5);
  if (!known && born === undefined) return;
  const son = known?.name ?? sonName(s, pid, name);
  if (!son) return;
  saveViduae(s, [...viduae(s), { pid, fk: exterKey(pid, name), son, due: now(s) + randInt(s, PROFUGI.viduaFrom, PROFUGI.viduaTo), how: '', ...(born !== undefined ? { born } : {}) }]);
}

/** Wire into turn.ts after belliReditusMonthly: one of these scenes a month at most, none while another waits. */
export function profugiMonthly(s: GameState): void {
  if (s.gameOver || !alive(s)) return;
  if (s.pending.some((p) => (SCENES as readonly string[]).includes(p.eventId))) return;
  const here = (k: string) => s.exteri?.[k]?.at === 'house';
  // a refugee whose scenes are done, or who is no longer under your roof with his son, drops from the list
  const l = refuges(s).filter((r) => r.done !== 3 && (here(r.fk) || here(r.sk)));
  saveRefuges(s, l);
  if (s.pending.length > 1) return;
  if (s.player.inRome) for (const r of l) { // the boy at his knee and the envoys at the door are in the house in Rome
    const f = s.exteri?.[r.fk], b = s.exteri?.[r.sk];
    const pid = (f ?? b)!.power;
    const base: Ctx = { pid, fk: r.fk, sk: r.sk, name: bareName(f?.name ?? ''), son: bareName(b?.name ?? '') };
    if (!(r.done & 1) && here(r.sk) && now(s) - r.since >= PROFUGI.filiusAfter) {
      r.done |= 1;
      saveRefuges(s, l);
      queue(s, 'profugus_filius', { ...base, ago: Math.floor((now(s) - r.since) / 12) });
      return;
    }
    const sonGrown = here(r.sk) && ageOf(s, b) >= PROFUGI.sonAge;
    if (!(r.done & 2) && (here(r.fk) || sonGrown) && now(s) - r.since >= PROFUGI.reditusAfter && stands(s, pid) && !atWarWithRome(s, pid) && chance(s, PROFUGI.reditusP)) {
      r.done |= 2;
      saveRefuges(s, l);
      const ruler = rulerNow(s, pid);
      queue(s, 'profugus_reditus', { ...base, years: Math.floor((now(s) - r.since) / 12), ...(ruler ? { ruler, fresh: newlyRules(s, pid, ruler) ? 1 : 0 } : {}) });
      return;
    }
  }
  const v = viduae(s);
  const i = v.findIndex((w) => now(s) >= w.due);
  if (i < 0) return;
  const w = v[i];
  v.splice(i, 1);
  saveViduae(s, v);
  const f = s.exteri?.[w.fk];
  const c: Ctx = { pid: w.pid, fk: w.fk, name: bareName(f?.name ?? w.son), son: w.son, ...(w.born !== undefined ? { born: w.born } : {}) };
  // the son his widow writes of: a boy the house knows keeps his own age, and a son dead or gone meanwhile has no scene
  const sonRec = recordsNamed(s, w.pid, w.son)[0];
  const fate = fateOf(s, w.pid, w.son);
  if (fate === 'dead' || fate === 'gone') return;
  if (!w.how) { queue(s, 'vidua_litterae', { ...c, age: sonRec?.born !== undefined ? ageOf(s, sonRec) : w.born !== undefined ? Math.max(0, s.year - w.born) : randInt(s, 6, 11) }); return; }
  sonGrownUp(s, w, c);
}
function queue(s: GameState, id: string, c: Ctx): void {
  c.o = rollOpening(s, id, OPENS[id] ?? [], c);
  s.pending.push({ eventId: id, ctx: c });
}
/** Ten years on: the widow's son is a man among his people, Rome's friend or his father's avenger, at the odds her
 *  letter's answer stated. The son raised in your house goes home now. */
function sonGrownUp(s: GameState, w: Vidua, c: Ctx): void {
  const raisedRec = w.how === 'raised' ? recordsNamed(s, w.pid, w.son).find((x) => x.at === 'house') : undefined;
  // a son under your roof by another road is not a man among his people
  if (!raisedRec && fateOf(s, w.pid, w.son) === 'house') return;
  // his people are no more: there is no father's place to go home to, and the son raised in Rome stays there
  if (!stands(s, w.pid)) {
    if (raisedRec) knowExterus(s, w.pid, raisedRec.name, raisedRec.role, { at: 'gone', note: 'stayed in Rome, for his people were no more' });
    return;
  }
  const p = w.how === 'raised' ? PROFUGI.friendRaised : w.how === 'silver' ? PROFUGI.friendSilver : PROFUGI.friendWrote;
  const friend = chance(s, p);
  const born = w.born ?? s.year - randInt(s, 19, 23);
  if (raisedRec) fateExterus(s, w.pid, w.son, 'boy', 'home', friend ? 'went home from your house Rome\'s friend' : 'went home from your house a man');
  else knowExterus(s, w.pid, w.son, 'met', { born, of: w.fk });
  const x = recordsNamed(s, w.pid, w.son)[0];
  queue(s, 'vidua_filius', { ...c, how: w.how, friend: friend ? 1 : 0, age: ageOf(s, x) || s.year - born });
}

// —— the scenes ——
const pidOf = (c: Ctx) => String(c.pid);
const nameOf = (c: Ctx) => String(c.name || 'your guest-friend');
const sonOf = (c: Ctx) => String(c.son || 'his son');
const rec = (s: GameState, k: unknown): Exterus | undefined => s.exteri?.[String(k ?? '')];
const fatherHere = (s: GameState, c: Ctx) => rec(s, c.fk)?.at === 'house';
const sonHere = (s: GameState, c: Ctx) => rec(s, c.sk)?.at === 'house';
const sonGrown = (s: GameState, c: Ctx) => sonHere(s, c) && ageOf(s, rec(s, c.sk)) >= PROFUGI.sonAge;
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const regardHint = (s: GameState, c: Ctx, d: number) => `their regard for you ${sg(d)} (${num(youNow(s, c))} → ${num(clamp(youNow(s, c) + d, -100, 100))})`;
function court(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
function own(s: GameState, x: Exterus | undefined, d: number, who: string): string {
  if (!x) return '';
  const got = moveOwn(s, x, d);
  return got ? `${who}'s regard for your house ${sg(got)}` : '';
}
const town = (s: GameState, c: Ctx) => hostTown(pidOf(c), undefined, s.year);
const kids = (s: GameState) => (player(s)?.childrenIds.length ?? 0) > 0;
const sendOdds = (s: GameState, c: Ctx) => clamp(PROFUGI.sendBase + youNow(s, c) / PROFUGI.sendPerRegard, PROFUGI.sendMin, PROFUGI.sendMax);
const taught = (s: GameState, c: Ctx) => !!rec(s, c.sk)?.notes.some((n) => n.t.includes(TAUGHT));
const sonOdds = (s: GameState, c: Ctx) => clamp(PROFUGI.sonBase + (taught(s, c) ? PROFUGI.sonTaught : 0) + youNow(s, c) / PROFUGI.sonPerRegard, PROFUGI.sonMin, PROFUGI.sonMax);
const noFriend = (s: GameState, c: Ctx) => !foreignView(s, pidOf(c))?.friend;
/** Make him the house's guest-friend at his court, if it has none. */
function befriend(s: GameState, c: Ctx, x: Exterus): boolean {
  if (!noFriend(s, c) || !stands(s, pidOf(c)) || atWarWithRome(s, pidOf(c))) return false;
  foreignOf(s, pidOf(c)).friend = x.name;
  x.token = true;
  return true;
}
/** History's ruler of the power came to it in the last three years. */
const newlyRules = (s: GameState, pid: string, ruler: string): boolean => { const d = POWER_DEFS[pid], r = d && rulerIn(d, s.year, s.month); return !!r && r.name === ruler && s.year - r.from <= 3; };
const howOf = (c: Ctx) => String(c.how || 'wrote') as How;
const winOdds = (c: Ctx) => clamp(PROFUGI.winBase + (howOf(c) === 'raised' ? PROFUGI.winRaised : howOf(c) === 'silver' ? PROFUGI.winSilver : 0), 0.1, 0.6);
/** Her letter's answer: the son comes back into the list, due ten years or so on, with what your house did. */
function answered(s: GameState, c: Ctx, how: How): void {
  const born = c.born !== undefined ? Number(c.born) : s.year - (Number(c.age) || 0);
  // ten years or so on, and never before he is a man of seventeen
  const due = Math.max(now(s) + randInt(s, PROFUGI.grownFrom, PROFUGI.grownTo), (born + PROFUGI.sonAge + 1) * 12 + randInt(s, 0, 11));
  saveViduae(s, [...viduae(s), { pid: pidOf(c), fk: String(c.fk), son: sonOf(c), due, how, born }]);
}
const friendOddsLine = (how: How) => `${pct(how === 'raised' ? PROFUGI.friendRaised : how === 'silver' ? PROFUGI.friendSilver : PROFUGI.friendWrote)} that he is Rome's friend then, as his father was; otherwise he grows up to hate the Rome that let his father die`;

const OPENS: Record<string, Opening[]> = {
  profugus_filius: [
    { ok: (s, c) => fatherHere(s, c), text: (s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, came to Rome ${Math.max(2, Number(c.ago) || 2)} years ago when his father fled Rome's war on his people. He is ${ageOf(s, rec(s, c.sk))} now, and he has grown up ${kids(s) ? 'beside your own children' : 'among the boys of your household'}: he speaks Latin like a Roman, swims in the Tiber and laughs in the right places at the theatre. His father listens to him with a face you cannot read. "He is becoming one of you," ${nameOf(c)} says.` },
    { ok: (s, c) => !fatherHere(s, c), text: (s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, came to Rome a boy when his father fled Rome's war on his people. His father is gone now, and the boy has no one in Rome but your house. He is ${ageOf(s, rec(s, c.sk))}, he speaks Latin like a Roman, and he has begun to forget the words of his own tongue.` },
  ],
  profugus_reditus: [
    { ok: (s, c) => fatherHere(s, c), text: (s, c) => `Envoys of ${peopleOf(pidOf(c))} come to your door. Their ${c.ruler && !Number(c.fresh) ? 'ruler' : 'new ruler'}${c.ruler ? `, ${String(c.ruler)},` : ''} asks for ${nameOf(c)} back: the war with Rome is over, they say, and he would have ${nameOf(c)} home, with his lands given back and the old quarrel buried with the dead. ${nameOf(c)} has lived ${Math.max(1, Number(c.years))} years under your roof. He hears them out in silence, and afterwards asks you what you will do.${sonGrown(s, c) ? ` His son ${sonOf(c)} is ${ageOf(s, rec(s, c.sk))} now, and the envoys look at the son as much as at the father.` : ''}` },
    { ok: (s, c) => !fatherHere(s, c), text: (_s, c) => `Envoys of ${peopleOf(pidOf(c))} come to your door with a strange request. Their great men have killed each other off in the war, and they ask for ${sonOf(c)}, the son of ${nameOf(c)}, who has grown up under your roof: a man of a good house who knows Rome, to be their chief.` },
  ],
  vidua_litterae: [
    { text: (_s, c) => `A letter comes by a trader's hand from the widow of ${nameOf(c)}, your house's guest-friend among ${peopleOf(pidOf(c))}, who was put to death as a friend of Rome. Someone who writes Greek badly has written it for her. Her son ${sonOf(c)} is ${yearsOld(Number(c.age))}; his father's lands are taken, and his father's kinsmen will not look at him. "He was your friend," she writes. "I have no one else to ask."` },
    { text: (s, c) => `A letter sealed with ${nameOf(c)}'s own ring: his widow writes from ${town(s, c)}. Her husband died a friend of Rome, she writes, and his son ${sonOf(c)}, who is ${Number(c.age) > 1 ? Number(c.age) : yearsOld(Number(c.age))}, is a traitor's son among his own people now. She asks for nothing in so many words. She only tells you what his father would have wanted for him.` },
  ],
  vidua_filius: [
    { ok: (_s, c) => !!Number(c.friend) && howOf(c) === 'raised', text: (_s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, who grew up in your house, has gone home to ${peopleOf(pidOf(c))} a man of ${Number(c.age)}, and they have given him his father's place. He writes in good Latin: he holds his father's lands again, and he holds them as his father did, a friend of Rome and of your house.` },
    { ok: (_s, c) => !!Number(c.friend) && howOf(c) !== 'raised', text: (_s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, is a man of ${Number(c.age)} now among ${peopleOf(pidOf(c))}, and he has won back his father's place. ${howOf(c) === 'silver' ? 'He has not forgotten whose silver fed him when his father\'s kinsmen would not.' : 'His mother kept your letter, and he has read it.'} He writes that he holds his father's lands as his father did, a friend of Rome, and would hold your house's friendship too.` },
    { ok: (_s, c) => !Number(c.friend) && howOf(c) === 'raised', text: (_s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, grew up in your house and has gone home to ${peopleOf(pidOf(c))} a man of ${Number(c.age)}. The traders who come from there speak of him: he rides with the men who hate Rome most, and he has sworn at his father's grave that Rome will pay for his father's death. He learned in your house how Rome makes war.` },
    { ok: (_s, c) => !Number(c.friend) && howOf(c) !== 'raised', text: (_s, c) => `${sonOf(c)}, the son of ${nameOf(c)}, is a man of ${Number(c.age)} now, and the traders who come from ${peopleOf(pidOf(c))} speak of him: he rides with the men who hate Rome most, and he has sworn at his father's grave that the Romans who let his father die will pay for it.` },
  ],
};

const EV: Record<string, EventDef> = {
  profugus_filius: {
    id: 'profugus_filius', image: '👦', title: (_s, c) => `${sonOf(c)} in Your House`,
    valid: (s, c) => alive(s) && sonHere(s, c),
    text: (s, c) => openingText(OPENS.profugus_filius, s, c),
    options: [
      { label: 'Have him taught by your own tutors.',
        labelFn: (s, c) => `Have ${sonOf(c)} taught by your own tutors${kids(s) ? ', with your children' : ''}.`,
        hint: (_s, c) => `Costs ${den(PROFUGI.teachCost)}. ${sonOf(c)}'s regard for your house +${PROFUGI.teachRegard}; and if his people ever ask for him, the odds they keep a chief raised in Rome rise by ${pct(PROFUGI.sonTaught)}`,
        blocked: (s) => (s.player.money < PROFUGI.teachCost ? `You need ${den(PROFUGI.teachCost)}.` : null),
        effect: (s, c) => {
          const b = rec(s, c.sk);
          if (b) knowExterus(s, b.power, b.name, b.role, { note: TAUGHT });
          return fx.join(hasAtrium(s) ? `${sonOf(c)} sits with your tutors over Homer and the Twelve Tables, and the grammarian says he has the quickest ear in the house` : `${sonOf(c)} goes every morning to the man who teaches letters under the awning at the corner. He comes back in the first week with a black eye, and in the second with a friend`, fx.money(s, -PROFUGI.teachCost), own(s, b, PROFUGI.teachRegard, sonOf(c)));
        } },
      { label: 'Leave his upbringing to his own people.',
        labelFn: (s, c) => (fatherHere(s, c) ? `Leave ${sonOf(c)}'s upbringing to his father.` : `Leave ${sonOf(c)} to the slaves who came with him.`),
        hint: (s, c) => (fatherHere(s, c) ? `Free. ${nameOf(c)}'s regard for your house +${PROFUGI.fatherRegard}: he keeps his son's tongue and his gods` : 'Free. He grows up among your household as he is, and nothing changes'),
        effect: (s, c) => {
          const f = rec(s, c.fk);
          if (fatherHere(s, c) && f) {
            knowExterus(s, f.power, f.name, f.role, { note: 'kept his son in his own tongue, under your roof' });
            return fx.join(`${nameOf(c)} teaches the boy himself, in their own tongue, in a corner of your garden`, own(s, f, PROFUGI.fatherRegard, nameOf(c)));
          }
          return `${sonOf(c)} grows up among your household as he is, half Roman and half not`;
        } },
    ],
  },
  profugus_reditus: {
    id: 'profugus_reditus', image: '🏛️', title: (_s, c) => `Envoys from ${peopleOf(pidOf(c))}`,
    valid: (s, c) => alive(s) && (fatherHere(s, c) || sonGrown(s, c)) && stands(s, pidOf(c)) && !atWarWithRome(s, pidOf(c)),
    text: (s, c) => openingText(OPENS.profugus_reditus, s, c),
    options: [
      { label: 'Send him home with an escort and gifts.',
        labelFn: (_s, c) => `Send ${nameOf(c)} home with an escort and gifts.`,
        hidden: (s, c) => !fatherHere(s, c),
        blocked: (s, c) => (!fatherHere(s, c) ? `${nameOf(c)} is not under your roof.` : s.player.money < PROFUGI.sendCost ? `You need ${den(PROFUGI.sendCost)}.` : null),
        hint: (s, c) => { const p = sendOdds(s, c); return `Costs ${den(PROFUGI.sendCost)} for the escort and the gifts. ${pct(p)} (their regard for you): he is received home with honour and is your house's friend among them again, ${regardHint(s, c, PROFUGI.sendRegard)}${sonHere(s, c) ? `, and his son follows him` : ''}. Otherwise (${pct(1 - p)}) the welcome is a trap and he is put to death, ${regardHint(s, c, PROFUGI.sendFail)}`; },
        effect: (s, c) => {
          const p = sendOdds(s, c); // the odds the player was shown
          const pid = pidOf(c), f = rec(s, c.fk)!;
          const paid = fx.money(s, -PROFUGI.sendCost);
          if (chance(s, p)) {
            fateExterus(s, pid, f.name, f.role, 'home', 'went home from your house Rome\'s friend');
            const b = rec(s, c.sk);
            if (b?.at === 'house') fateExterus(s, pid, b.name, b.role, 'home', 'went home with his father');
            const fr = befriend(s, c, f);
            log(s, `${nameOf(c)} goes home to ${peopleOf(pid)} from your house, and is received with honour.`, 'good');
            return fx.join(`${nameOf(c)} rides home with your escort and your gifts, and a letter comes in the autumn: his lands are his again, and he sat at the chief's right hand at the feast${fr ? '. He is your house\'s guest-friend among them, as he was' : ''}`, paid, court(s, c, PROFUGI.sendRegard));
          }
          fateExterus(s, pid, f.name, f.role, 'dead', 'went home at his people\'s asking, and was put to death');
          log(s, `${nameOf(c)} goes home to ${peopleOf(pid)} at their chief's asking, and is put to death within the month.`, 'bad');
          return fx.join(`Your escort comes back without him. The chief's welcome was a trap, and ${nameOf(c)} was killed at the feast held in his honour${sonHere(s, c) ? `. His son ${sonOf(c)}, who stayed behind with you, hears it from your own mouth` : ''}`, paid, court(s, c, PROFUGI.sendFail));
        } },
      { label: 'Offer them his son, raised in Rome.',
        labelFn: (_s, c) => `Offer them ${sonOf(c)}, raised in Rome.`,
        hidden: (s, c) => !sonGrown(s, c),
        blocked: (s, c) => (!sonGrown(s, c) ? `${sonOf(c)} is too young.` : null),
        hint: (s, c) => { const p = sonOdds(s, c); return `Free. ${pct(p)} (how he was raised, and their regard for you): they keep ${sonOf(c)} as their chief, Rome's friend and your house's, ${regardHint(s, c, PROFUGI.sonRegard)}. Otherwise (${pct(1 - p)}) they turn him out within the year, and he comes back to your door`; },
        effect: (s, c) => {
          const p = sonOdds(s, c);
          const pid = pidOf(c), b = rec(s, c.sk)!;
          if (chance(s, p)) {
            fateExterus(s, pid, b.name, b.role, 'home', 'went home from your house Rome\'s friend, to be chief of his people');
            const fr = befriend(s, c, b);
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${sonOf(c)}, raised in the house of ${shortName(player(s))}, went home to be chief of ${peopleOf(pid)}.`);
            log(s, `${sonOf(c)}, raised in your house, goes home to be chief of ${peopleOf(pid)}.`, 'good');
            return fx.join(`${sonOf(c)} goes home with the envoys in a Roman cloak. They make him their chief at a great feast, and he keeps his seat${fr ? '. He is your house\'s guest-friend among them' : ''}`, court(s, c, PROFUGI.sonRegard));
          }
          knowExterus(s, pid, b.name, b.role, { note: 'was taken as chief by his people, and turned out within the year' });
          log(s, `${sonOf(c)} goes home to be chief of ${peopleOf(pid)}, and is turned out within the year.`, 'bad');
          return `${sonOf(c)} goes home with the envoys, and within the year he is back at your door. Half of them wanted a chief who knew Rome; the other half did not, and they had more spears`;
        } },
      { label: 'Keep him in Rome.',
        labelFn: (s, c) => `Keep ${fatherHere(s, c) ? nameOf(c) : sonOf(c)} in Rome.`,
        hint: (s, c) => `Free. He lives on under your roof (his own regard for your house +${PROFUGI.keepOwn}); ${regardHint(s, c, PROFUGI.keepRegard)}`,
        effect: (s, c) => {
          const x = fatherHere(s, c) ? rec(s, c.fk) : rec(s, c.sk);
          const who = fatherHere(s, c) ? nameOf(c) : sonOf(c);
          if (x) knowExterus(s, x.power, x.name, x.role, { note: 'your house would not give him up to his people' });
          return fx.join(`You send the envoys away with gifts and no answer, and ${who} stays in Rome`, own(s, x, PROFUGI.keepOwn, who), court(s, c, PROFUGI.keepRegard));
        } },
    ],
  },
  vidua_litterae: {
    id: 'vidua_litterae', image: '✉️', title: (_s, c) => `${nameOf(c)}'s Widow`,
    valid: (s) => alive(s),
    text: (s, c) => openingText(OPENS.vidua_litterae, s, c),
    options: [
      { label: 'Send silver for the boy\'s keep.',
        hint: (_s, c) => `Costs ${den(PROFUGI.silver)}. In ten years or so ${sonOf(c)} will be a man among ${peopleOf(pidOf(c))}: ${friendOddsLine('silver')}`,
        blocked: (s) => (s.player.money < PROFUGI.silver ? `You need ${den(PROFUGI.silver)}.` : null),
        effect: (s, c) => {
          answered(s, c, 'silver');
          return fx.join(`Your silver goes back with the trader, sewn into his belt, and a few lines with it for ${sonOf(c)}'s mother`, fx.money(s, -PROFUGI.silver));
        } },
      { label: 'Bring the boy to Rome, and raise him in your house.',
        labelFn: (_s, c) => `Bring ${sonOf(c)} to Rome, and raise him in your house.`,
        hint: () => `Costs ${den(PROFUGI.raiseCost)} for the passage and his keep. He grows up under your roof and goes home a man: ${friendOddsLine('raised')}`,
        blocked: (s) => (s.player.money < PROFUGI.raiseCost ? `You need ${den(PROFUGI.raiseCost)}.` : null),
        effect: (s, c) => {
          const born = c.born !== undefined ? Number(c.born) : s.year - (c.age !== undefined ? Number(c.age) : 8);
          knowExterus(s, pidOf(c), sonOf(c), 'boy', { at: 'house', of: String(c.fk), born, note: 'came to your house to raise when his father died a friend of Rome' });
          answered(s, c, 'raised');
          return fx.join(s.year - born < 5
            ? `${sonOf(c)} comes off the ship in the spring in his nurse's arms, with his father's knife wrapped in her bundle against the day he is old enough for it, and your house takes him in`
            : `${sonOf(c)} comes off the ship in the spring with one slave and his father's knife, and your house takes him in`, fx.money(s, -PROFUGI.raiseCost));
        } },
      { label: 'Write to her, with your sympathy.',
        hint: (_s, c) => `Free. In ten years or so ${sonOf(c)} will be a man: ${friendOddsLine('wrote')}`,
        effect: (s, c) => {
          answered(s, c, 'wrote');
          return `You write to her of her husband as warmly as you can, and send the letter back with the trader`;
        } },
    ],
  },
  vidua_filius: {
    id: 'vidua_filius', image: '🐎', title: (_s, c) => (Number(c.friend) ? `${sonOf(c)}, Son of ${nameOf(c)}` : `${sonOf(c)} Remembers His Father`),
    valid: (s) => alive(s),
    text: (s, c) => openingText(OPENS.vidua_filius, s, c),
    options: [
      { label: 'Take up his father\'s friendship with him.',
        hidden: (_s, c) => !Number(c.friend),
        blocked: (s, c) => (!Number(c.friend) ? 'He is no friend of Rome.' : !noFriend(s, c) ? 'Your house has a guest-friend among them already.' : !stands(s, pidOf(c)) || atWarWithRome(s, pidOf(c)) ? 'No letter passes between Rome and his people now.' : null),
        hint: (s, c) => `Free. He is your house's guest-friend among ${peopleOf(pidOf(c))}, with half of a guest-token; ${regardHint(s, c, PROFUGI.friendRegard)}`,
        effect: (s, c) => {
          const x = recordsNamed(s, pidOf(c), sonOf(c))[0];
          if (x) { befriend(s, c, x); knowExterus(s, x.power, x.name, x.role, { note: 'swore guest-friendship with your house, as his father had' }); }
          return fx.join(`You break a guest-token with ${sonOf(c)}'s messenger and send him back with one half`, court(s, c, PROFUGI.friendRegard));
        } },
      { label: 'Send him a gift worthy of his father.',
        hidden: (_s, c) => !Number(c.friend),
        blocked: (s, c) => (!Number(c.friend) ? 'He is no friend of Rome.' : s.player.money < PROFUGI.giftCost ? `You need ${den(PROFUGI.giftCost)}.` : null),
        hint: (s, c) => `Costs ${den(PROFUGI.giftCost)}. ${regardHint(s, c, PROFUGI.giftRegard).replace(/^t/, 'T')}`,
        effect: (s, c) => fx.join(`You send ${sonOf(c)} a silver cup with his father's name cut on it`, fx.money(s, -PROFUGI.giftCost), court(s, c, PROFUGI.giftRegard)) },
      { label: 'Write to him of his father.',
        labelFn: (_s, c) => (Number(c.friend) ? 'Write him a few lines, and leave it there.' : 'Write to him of his father, who died Rome\'s friend.'),
        hint: (s, c) => (Number(c.friend)
          ? `Free. ${regardHint(s, c, PROFUGI.letterRegard).replace(/^t/, 'T')}`
          : `Free. ${pct(winOdds(c))} (what your house did for him): he reads it and holds his hand, ${regardHint(s, c, PROFUGI.winRegard)}. Otherwise (${pct(1 - winOdds(c))}) his council hears it read out and laughs, ${regardHint(s, c, PROFUGI.winFail)}, and he is Rome's enemy`),
        effect: (s, c) => {
          const x = recordsNamed(s, pidOf(c), sonOf(c))[0];
          if (Number(c.friend)) return fx.join(`You write to ${sonOf(c)} of his father, and of the house that remembers him`, court(s, c, PROFUGI.letterRegard));
          const p = winOdds(c);
          if (chance(s, p)) {
            if (x) knowExterus(s, x.power, x.name, x.role, { note: 'read your letter of his father, and held his hand' });
            return fx.join(`An answer comes after many months, in a few hard lines: he has read what you wrote of his father, and he will not ride against Rome while you live`, court(s, c, PROFUGI.winRegard));
          }
          if (x) knowExterus(s, x.power, x.name, x.role, { note: TURNED });
          return fx.join('A trader tells you later that your letter was read out at their council, and that they laughed', court(s, c, PROFUGI.winFail));
        } },
      { label: 'Warn the Senate of him.',
        hidden: (_s, c) => !!Number(c.friend),
        blocked: (_s, c) => (Number(c.friend) ? 'He is Rome\'s friend.' : null),
        hint: () => `Free. Dignitas +${PROFUGI.warnDignitas}: the Senate hears that you know the frontier. He is Rome's enemy from now on`,
        effect: (s, c) => {
          const x = recordsNamed(s, pidOf(c), sonOf(c))[0];
          if (x) knowExterus(s, x.power, x.name, x.role, { note: TURNED });
          return fx.join(`You tell the Senate what the traders say of ${sonOf(c)}, and the commanders on the frontier are warned`, fx.dignitas(s, PROFUGI.warnDignitas));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
