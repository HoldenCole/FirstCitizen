// A life that begins with nobody and nothing (R875): a boy of seven or a man of sixteen whose people are all dead, whatever
// their name was. Chosen on the family page (ui/patria.tsx). The words are data/solus.ts; what is taken away, and who pays
// for his lessons, is engine/solusState.ts.
//
// What it does: whoever had him decides what he was taught; as a boy he can make himself be noticed, once a month, until
// somebody asks who he is and offers to pay for his schooling, and then there is a prize to stand up for; he can earn a few
// coins at any age; what became of his people comes back once, and so does the place that took him in, and the boy who was
// there with him; there is a stone to put up; and an ambition of his own, "From Nothing" (engine/ambitions.ts).
import { ARENAS, ASKED_FOR, BOY_FIRST, BOY_TOGA, BOY_TOGA_OPTS, BOY_VOWS, DAY_WORK, FIRST_NIGHT, GROWING, MAN_FIRST, OLD_PLACE, ONE_PLACE, PAL_BACK, PALS, SEEN, STONES, WHO_ARE_YOU, WHY_BACK } from '../data/solus';
import type { HomeBeat, HomePick } from '../data/origines';
import { ACTIONS } from './actions';
import { endWardship, guardianOf, isWard } from './childState';
import { absMonth } from './courts';
import { studied } from './education';
import * as fx from './effects';
import { EVENTS } from './events';
import { makePerson } from './newgame';
import { isChristian } from './religionState';
import { ritesBanned } from './riteLaw';
import { randInt } from './rng';
import { told } from './scenae';
import { lot, NAMES } from './origoState';
import { andList } from './valetudoState';
import { housed } from './alumnusState';
import { orphan, orphanBoy, payerOf, takerOf, toMan, tookOf, whyOf } from './solusState';
import type { GameState, Person, StatKey } from './types';
import { femaleName } from '../data/names';
import { addRelation, age, gentes, log, player, shortName } from './util';

type Ctx = Record<string, string | number>;
type Scene = { title: string; image: string; beat: HomeBeat };
export const palOf = (s: GameState): string => PALS[lot(s.seed, 'pal') % PALS.length];
/** Who is beside him now: his friend, or, when that one has gone off to a trade in his place, the next of them (R878). */
const besideHim = (s: GameState): string => (s.flags.solGave ? PALS[(lot(s.seed, 'pal') + 1) % PALS.length] : palOf(s));
const hostOf = (s: GameState): Person | undefined => { const p = s.people[s.sflags.solHost ?? '']; return p?.alive ? p : undefined; };
const me = (s: GameState): number => age(s, player(s));
const names = (s: GameState): string => gentes(s.families[s.playerFamilyId].nomen);

// ————————————————— The scenes —————————————————
function scene(id: string, get: (s: GameState, c: Ctx) => Scene | undefined, who: (s: GameState, c: Ctx) => Person | undefined, more?: (s: GameState, k: string | undefined, ok: boolean) => string | void): void {
  const put = (s: GameState, c: Ctx, t: string): string => t.replace(/\{pal\}/g, palOf(s)).replace(/\{who\}/g, () => { const p = who(s, c); return p ? shortName(p) : 'the master of the house'; });
  const full = (s: GameState, c: Ctx): Scene | undefined => {
    const x = get(s, c); if (!x) return undefined;
    const pick = (o: HomePick): HomePick => ({ ...o, say: put(s, c, o.say), then: put(s, c, o.then), ...(o.bad ? { bad: put(s, c, o.bad) } : {}), also: [o.also, o.up ? `${NAMES[o.up]} +1` : ''].filter(Boolean).join(', ') || undefined });
    return { ...x, beat: { text: put(s, c, x.beat.text).replace(/(^|\n|[.?!"] )the master of/g, '$1The master of'), opts: x.beat.opts.map(pick) } };
  };
  EVENTS[id] = told({ id, image: '🏠', title: (s, c) => full(s, c)?.title ?? '' }, {
    beat: (s, c) => full(s, c)?.beat, who, acts: 1, most: 4,
    then: (s, c, i, x, out, ok) => {
      const up = full(s, c)?.beat.opts[i].up, plus = up && ok ? fx.improve(s, up) : '', extra = more?.(s, x.k, ok);
      return [plus ? `${out}${/\n\n[^\n]*\.$/.test(out) ? ` ${plus}.` : `\n\n${plus}.`}` : out, extra || ''].filter(Boolean).join('\n\n');
    },
  });
}
const nobody = (): undefined => undefined;

scene('intro_orbus', (s) => ({ title: 'Nobody Left', image: '🧒', beat: { text: BOY_FIRST(whyOf(s), tookOf(s), names(s), s.year, hostOf(s) && shortName(hostOf(s)!), ['seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'][me(s) - 7]), opts: BOY_VOWS.map(([say, then, up]) => ({ say, then, up })) } }), nobody);
scene('intro_solus', (s) => ({ title: 'The Toga of Manhood', image: '🏛', beat: { text: MAN_FIRST(tookOf(s), whyOf(s), names(s), s.families[s.playerFamilyId].prestige >= 25, palOf(s), hostOf(s) && shortName(hostOf(s)!)), opts: FIRST_NIGHT(palOf(s)) } }), hostOf);
scene('sol_domi', (s, c) => GROWING[tookOf(s)][Number(c.n) ? 1 : 0], hostOf, (s, k) => { if (k === 'gave') s.flags.solGave = 1; });

/** The man who has asked: a senator of the city who is known for the thing himself. Rolls no dice. */
export function asker(s: GameState, k: StatKey): Person | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && !p.exiled && !p.hist && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && p.id !== s.sflags.solFoe && p.id !== s.princepsId && age(s, p) >= 36 && age(s, p) <= 60)
    .sort((a, b) => b.stats[k] - a.stats[k] || a.id.localeCompare(b.id)).slice(0, 8);
  return men[lot(s.seed, 'asker') % Math.max(1, men.length)];
}
const bySeen = (s: GameState): StatKey => { const l = ARENAS.map((a): [StatKey, number] => [a.k, s.flags[`solIn_${a.id}`] ?? 0]).sort((a, b) => b[1] - a[1]); return l[0][0]; };
const ask = (_s: GameState, c: Ctx): Person | undefined => _s.people[String(c.pid)];
scene('sol_quis', (s, c) => { const p = ask(s, c); return p?.alive ? WHO_ARE_YOU(shortName(p), (c.k as StatKey) in ASKED_FOR ? c.k as StatKey : 'learning', besideHim(s), studied(s, 'grammar')) : undefined; }, ask);
/** The lessons that he has still before him: what he has learned already is not paid for again (R878). */
const lessonsLeft = (s: GameState): string => andList([['letters', 'Letters'], ['grammar', 'Grammar'], ['rhetoric', 'Rhetoric']].filter(([k]) => !studied(s, k)).map(([, n]) => n)) || 'whatever you study next';
{ const line = (s: GameState): string => `he pays for ${lessonsLeft(s)}`; // whoever says yes to him has his lessons paid from that day: Letters, Grammar and Rhetoric
  const ev = EVENTS.sol_quis;
  ev.options.forEach((o, i) => {
    if (i > 1) return;
    const was = o.effect, hint = o.hint!, det = o.details!;
    o.hint = (s, c) => (i ? hint(s, c).replace(': ', `: ${line(s)}, `) : `${hint(s, c)}, ${line(s)}`);
    o.details = (s, c) => (i ? det(s, c).replace(': ', `: ${line(s)}, `) : `${det(s, c)}, ${line(s)}`);
    o.effect = (s, c) => {
      const p = ask(s, c), op = p?.opinion ?? 0, out = was(s, c);
      if (!p || (i && p.opinion < op)) return out; // asked for two, and was given a book
      s.sflags.solPays = p.id; addRelation(s, p.familyId, 8);
      log(s, `${shortName(p)} pays for your schooling.`, 'family');
      return `${out} ${shortName(p)} pays for ${lessonsLeft(s)} from today.`;
    };
  });
}
scene('sol_praemium', (s) => ONE_PLACE(palOf(s), !!s.player.schooling || studied(s, 'letters'), (k) => fx.checkChance(s, k, 6), !!s.flags.solGave), payerOf);

/** Who has the right to stand there: the man who pays, or the one who had him. */
const stands = (s: GameState): Person | undefined => payerOf(s) ?? (tookOf(s) === 'friend' ? guardianOf(s) ?? hostOf(s) : undefined);
scene('sol_toga', (s) => {
  const own = housed(s), pay = own ? undefined : payerOf(s), host = tookOf(s) === 'friend' ? guardianOf(s) ?? hostOf(s) : undefined, early = me(s) < 16;
  const spring = early ? 'You are young for it, but there is nobody to say so. On a lucky day' : isChristian(s) || ritesBanned(s) ? 'In March, when it was always done,' : 'At the Liberalia, in March,';
  return { title: 'The Toga of Manhood', image: '👦', beat: { text: BOY_TOGA(tookOf(s), besideHim(s), pay && shortName(pay), host?.alive ? shortName(host) : undefined, spring, own), opts: BOY_TOGA_OPTS(besideHim(s), pay && shortName(pay), host?.alive ? shortName(host) : undefined) } };
}, stands, (s) => {
  endWardship(s);
  delete s.sflags.guardian; for (const k of ['guardianHonesty', 'guardianSkim', 'guardianFound']) delete s.flags[k];
  toMan(s);
  s.pending.push({ eventId: 'own_toga', ctx: { after: 1 } });
});
scene('sol_par', (s) => PAL_BACK(palOf(s), !!s.flags.solGave), nobody);
scene('sol_olim', (s) => { const t = tookOf(s), h = hostOf(s); return t === 'friend' && !h ? undefined : OLD_PLACE(t, h ? shortName(h) : '', s.year); }, (s) => (tookOf(s) === 'friend' ? hostOf(s) : undefined));
const great = (s: GameState): boolean => s.families[s.playerFamilyId].prestige >= 25;
scene('sol_causa', (s) => {
  const why = whyOf(s);
  if (why === 'fever') return WHY_BACK.fever(great(s));
  if (why === 'sea') return WHY_BACK.sea(femaleName(s.sflags.alNomen ?? s.families[s.playerFamilyId].nomen), 120);
  const f = takerOf(s); if (!f) return WHY_BACK.fever(great(s));
  return WHY_BACK.taker(why, shortName(f), !!s.flags.solHeir, great(s) ? 6_000 : 1_500, fx.checkChance(s, 'oratory', 10), fx.checkChance(s, 'intrigue', 9));
}, (s) => { const f = whyOf(s) === 'fire' || whyOf(s) === 'man' ? takerOf(s) : undefined; return f?.alive ? f : undefined; }, (s, k) => {
  if (k !== 'found') return;
  // the sister: she was in the house all along, among the dead, or was too young to be put in the list of them
  const pc = player(s), mother = s.people[pc.motherId ?? ''], lost = mother?.childrenIds.map((id) => s.people[id]).find((x) => x && x.id !== pc.id && x.gender === 'f' && !x.alive);
  const she = lost ?? makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: pc.birthYear + 2, nomen: femaleName(s.sflags.alNomen ?? pc.nomen), motherId: pc.motherId, opinion: 60 });
  if (!lost) mother?.childrenIds.push(she.id);
  she.alive = true; delete she.deathYear; delete she.diedMonth; she.opinion = 85;
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  log(s, `Your sister ${she.nomen} is found, alive.`, 'family');
  return `Your sister ${she.nomen} is of your house again.`;
});
for (const [id, image] of [['intro_orbus', '🧒'], ['intro_solus', '🏛'], ['sol_quis', '🏛'], ['sol_praemium', '🏆'], ['sol_toga', '👦'], ['sol_par', '🍞'], ['sol_olim', '🚪'], ['sol_causa', '🕯']]) EVENTS[id].image = image;

export function solusMonthly(s: GameState): void {
  if (!orphan(s) || s.gameOver || !player(s).alive || s.pending.length > 1 || !s.player.inRome || player(s).exiled || s.player.soldier) return;
  const n = s.stats.monthsPlayed, now = absMonth(s), at = (word: string, from: number, span: number): number => from + (lot(s.seed, word) % span);
  if (s.flags.solAt !== undefined && now - s.flags.solAt < 5) return;
  const say = (eventId: string, ctx: Ctx = {}): void => { s.flags.solAt = now; s.pending.push({ eventId, ctx }); };
  if (isWard(s)) {
    const seen = s.flags.solSeen ?? 0, done = s.flags.solDomi ?? 0;
    if (!s.flags.solAsked && seen >= SEEN.asks) { const k = bySeen(s), p = asker(s, k); if (p) { s.flags.solAsked = 1; say('sol_quis', { pid: p.id, k }); return; } }
    if (done === 0 && n >= at('domi', 5, 6)) { s.flags.solDomi = 1; say('sol_domi', { n: 0 }); return; }
    if (done === 1 && me(s) >= 10 && n >= at('domi2', 38, 14)) { s.flags.solDomi = 2; say('sol_domi', { n: 1 }); return; }
    if (s.flags.solAsked && !s.flags.solPrize && seen >= SEEN.prize && me(s) >= 10) { s.flags.solPrize = 1; say('sol_praemium'); }
    return;
  }
  const m = now - (s.flags.solMan ?? now);
  if (!s.flags.solPar && m >= at('par', 14, 16)) { s.flags.solPar = 1; say('sol_par'); return; }
  if (!s.flags.solCausa && m >= at('causa', 40, 36)) {
    const f = takerOf(s);
    if (f && !f.alive && !s.flags.solHeir) { const h = s.people[s.families[f.familyId]?.headId ?? '']; if (h?.alive && h.gender === 'm' && !s.families[h.familyId]?.isPlayer && age(s, h) >= 18) { s.sflags.solFoe = h.id; s.flags.solHeir = 1; } }
    s.flags.solCausa = 1; say('sol_causa'); return;
  }
  if (!s.flags.solOlim && m >= at('olim', 84, 48) && s.player.money >= 400) { s.flags.solOlim = 1; if (EVENTS.sol_olim.valid!(s, {})) say('sol_olim'); }
}

// ————————————————— What he can do —————————————————
const arenaOdds = (s: GameState, k: StatKey): number => fx.checkChance(s, k, 3 + (me(s) - 7) * 0.6);
const lineOf = (s: GameState, key: string, list: readonly string[]): string => { const n = s.flags[key] ?? 0; s.flags[key] = n + 1; return list[n % list.length]; };
const shone = (s: GameState): number => Math.min(100, s.flags.solSeen ?? 0);
const inOffice = (s: GameState): boolean => !!player(s).senator || !!player(s).currentOffice || !!s.player.command || !!s.player.post;
/** A day's wages are not worth a man's while when he has three thousand denarii: he hires. */
const WORKS_UNTIL = 3_000;
ACTIONS.push(
  {
    id: 'solus_shine', name: 'Make Yourself Stand Out', category: 'boyhood',
    desc: 'Nobody is going to ask after you unless you give them a reason. Be seen at something, once a month, until somebody wants to know who you are.',
    descNow: (s) => `${s.flags.solAsked ? 'There is a prize at the school, once a year, for whoever has been noticed enough to be let stand up for it.' : 'Nobody is going to ask after you unless you give them a reason. Somebody who likes what he sees may pay for your schooling.'} You have been noticed: ${shone(s)} of 100${s.flags.solAsked ? `; at ${SEEN.prize}, from ten years old, you will be called to stand up for the prize` : `; at ${SEEN.asks} somebody will ask who you are`}.`,
    visible: (s) => orphanBoy(s) && !s.flags.solPrize,
    // enough is enough: what is left to win by it waits for his tenth birthday
    blocked: (s) => (s.flags.solAsked && shone(s) >= SEEN.prize ? (me(s) < 10 ? 'Everybody who matters has seen you. You can stand up for the prize when you are ten.' : 'Everybody who matters has seen you. You will be called to stand up for the prize any month now.') : s.flags.solShone === absMonth(s) ? 'You have been looked at enough for one month.' : null),
    arg: { kind: 'route', label: 'Where will you be seen?', options: (s) => ARENAS.map((a) => ({ value: a.id, label: a.name, detail: `${a.say} ${NAMES[a.k]} ${Math.round(arenaOdds(s, a.k) * 100)}%: noticed +${SEEN.good}, popularity +1; otherwise noticed +${SEEN.bad}, stress +2` })) },
    run: (s, id) => {
      const a = ARENAS.find((x) => x.id === id) ?? ARENAS[0], ok = fx.roll(s, arenaOdds(s, a.k)), was = shone(s);
      s.flags.solShone = absMonth(s);
      s.flags.solSeen = Math.min(100, was + (ok ? SEEN.good : SEEN.bad));
      if (ok) s.flags[`solIn_${a.id}`] = (s.flags[`solIn_${a.id}`] ?? 0) + 1;
      return `${lineOf(s, `solLine_${a.id}_${ok ? 'y' : 'n'}`, ok ? a.yes : a.no)} Noticed +${s.flags.solSeen - was} (${s.flags.solSeen} of 100); ${ok ? fx.popularity(s, 1) : fx.stress(s, 2)}.`;
    },
  },
  {
    id: 'solus_work', name: 'A Day\'s Work', category: 'trade', nameNow: (s) => (isWard(s) ? 'Earn a Few Coins' : 'Hire Yourself Out'),
    desc: 'Carry, sweep, hold, pull or shout: whatever is wanted. It does not last, and it does not lead anywhere, and it is bread.',
    descNow: (s) => (isWard(s) ? `Carry, sweep, hold or shout: whatever is wanted of a boy. ${pay(s).join('–')} denarii, stress +1.` : `Carry, dig, pull or shout: whatever is wanted. ${pay(s).join('–')} denarii, stress +2. A calling pays better, in time.`),
    visible: (s) => orphan(s) && !s.player.soldier && !inOffice(s) && s.player.money < WORKS_UNTIL && me(s) >= 7,
    blocked: (s) => (s.player.inRome && !player(s).exiled ? null : 'There is no work for you here.'),
    run: (s) => { const [a, b] = pay(s), boy = isWard(s); return `${lineOf(s, boy ? 'solDayBoy' : 'solDay', boy ? DAY_WORK.boy : DAY_WORK.man)} ${fx.money(s, randInt(s, a, b))}, ${fx.stress(s, boy ? 1 : 2)}.`; },
  },
  {
    id: 'solus_stone', name: 'Give Them a Stone', category: 'self',
    desc: 'They were buried with nobody\'s name on them. There ought to be somewhere to go.',
    visible: (s) => orphan(s) && !isWard(s) && !s.flags.solStone,
    blocked: (s) => (s.player.inRome && !player(s).exiled ? null : 'It is in Rome that they would be.'),
    arg: { kind: 'route', label: 'What will you put up?', options: (s) => STONES.map((x) => ({ value: x.id, label: x.name, detail: `${x.cost.toLocaleString('en-US')} denarii: stress ${String(x.stress).replace('-', '−')}${x.dignitas ? `, dignitas +${x.dignitas}, popularity +${x.popularity}` : ''}`, disabled: s.player.money < x.cost ? `You need ${x.cost.toLocaleString('en-US')} denarii` : undefined })) },
    run: (s, id) => {
      const x = STONES.find((q) => q.id === id) ?? STONES[0];
      if (s.flags.solStone) return 'They have one.';
      if (s.player.money < x.cost) return `You need ${x.cost.toLocaleString('en-US')} denarii.`;
      s.flags.solStone = s.year;
      return fx.join(x.then, fx.money(s, -x.cost), fx.stress(s, x.stress), x.dignitas ? fx.dignitas(s, x.dignitas) : '', x.popularity ? fx.popularity(s, x.popularity) : '');
    },
  },
);
function pay(s: GameState): [number, number] { return isWard(s) ? (tookOf(s) === 'shop' ? [8, 16] : [4, 12]) : [18, 38]; }
