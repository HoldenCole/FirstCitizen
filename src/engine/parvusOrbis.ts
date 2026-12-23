// The small world of a man who is out of affairs (R555; the words are data/parvusOrbis.ts): his neighbours, who grow old
// with him, a scene every eight months or so; the great days at Rome as they reach him there, each once, with the door
// that some of them open; the house given to his son by letter while he lives; and what is said of those years at the
// end. The letters are engine/exsulEpistulae.ts, the place itself engine/exsilium.ts.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ageWords, ITERUM, ORBIS, UPHEAVALS, type Orbis, type UpheavalPick } from '../data/parvusOrbis';
import { told } from './scenae';
import { condemned } from './exsilium';
import { exileSeat, exileTerm, exileTown, inExileCamp } from './exsiliumState';
import { thereOnIdes, wentWithCicero } from './idesHand';
import { heirsAct } from './triumviri';
import { imperialNames } from './factionNames';
import { atSeat } from '../data/powers';
import { caesarsWar, figure, onThrone, ruler } from './timeline';
import { currentHeir, handBar, handHouse, SEAL_KEPT } from './family';
import { addMemo, clearOldHead, oldHead } from './oldAgeState';
import { absMonth } from './courts';
import { atDeath } from './atDeath';
import { addOpinion, age, fmtMoney, player, shortName, yearLabel } from './util';
import { clamp } from './rng';
import * as fx from './effects';

/** Months before the first neighbour speaks to him, and between one scene and the next. */
export const ORBIS_FIRST = 6, ORBIS_GAP = 8;
/** He may give the house up by letter from this age, when he has been away this many months; asked again after so many. */
export const ANULUS = { age: 50, months: 24, again: 60 } as const;

const away = (s: GameState): boolean => !!player(s).exiled;
const inOrbis = (s: GameState): boolean => (away(s) ? !s.flags.cannaeCaptive && !inExileCamp(s) : !!s.flags.otium);
const placeKey = (s: GameState): string => (away(s) ? exileTown(s) ?? 'villa' : 'villa');
const didOf = (s: GameState, id: string): string => (s.sflags.orbisDid ?? '').split('|').find((x) => x.startsWith(`${id}:`))?.slice(id.length + 1) ?? '';
const note = (s: GameState, id: string, k: string): void => { s.sflags.orbisDid = [s.sflags.orbisDid, `${id}:${k}`].filter(Boolean).join('|'); };

/** The courts at which Greek is the speech of the street; at the others his neighbours have the names of traders from Italy. */
const GREEK = /^(pergamon|seleucids|ptolemies|pontus|bithynia|galatians|cappadocia|commagene|bosporus|judaea|cretans|massilia|syracuse|aetolians|achaeans|rhodes|macedon)$/;
const NOT_A_TOWN: Record<string, string> = { 'the camp of Sertorius': 'Osca', 'the lands beyond the frontier': '' };
const townOf = (s: GameState): string => { const t = away(s) ? exileTown(s) ?? '' : ''; return NOT_A_TOWN[t] ?? t; };
/** The four of the street, by the generation: a son sent to another island does not find his father's neighbours there. */
const neighbours = (gr: boolean, gen: number): Pick<Orbis, 'a' | 'w' | 'b' | 'm'> => {
  const son = (gen ?? 1) % 2 === 0;
  return gr ? (son ? { a: 'Lykon', w: 'Eirene', b: 'Zosimos', m: 'Demeas' } : { a: 'Theron', w: 'Philinna', b: 'Nikias', m: 'Kallias' })
    : son ? { a: 'Mettius', w: 'Fausta', b: 'Lucrio', m: 'Trebonius' } : { a: 'Vettius', w: 'Rufa', b: 'Secundus', m: 'Caesellius' };
};
export function orbisOf(s: GameState): Orbis & { ruler: string; odds: number } {
  const town = townOf(s), isl = away(s) && !s.sflags.refugeCourt && !!exileSeat(s)?.island;
  const gr = !!town && (s.sflags.refugeCourt ? GREEK.test(s.sflags.refugeCourt) : !!exileSeat(s) && exileSeat(s)!.island !== 'tyrrhenian'), months = absMonth(s) - (s.flags.orbisFrom ?? absMonth(s)), years = Math.max(0, Math.floor(months / 12));
  const r = ruler(s), pc = player(s);
  return {
    town, gr, isl, court: !!s.sflags.refugeCourt, exile: condemned(s), ...neighbours(gr, s.player.generation),
    boy: 8 + years, years, me: pc.praenomen, age: age(s, pc), did: (id) => didOf(s, id),
    talk: clamp(fx.checkChance(s, 'oratory', 8), 0.1, 0.9), sly: clamp(fx.checkChance(s, 'intrigue', 8), 0.1, 0.9),
    ruler: r ? shortName(r) : 'nobody', odds: homeOdds(s, r),
  };
}
/** That a new master of Rome lets a condemned man come home: his opinion of him, and how well the letter is written. */
export const homeOdds = (s: GameState, m?: Person): number => clamp(0.2 + (m?.opinion ?? 0) / 300 + player(s).stats.oratory * 0.01, 0.05, 0.6);

// —— the neighbours ——
/** What the house has read of them before, in another town or in his father's time. */
const seen = (s: GameState, k: string): boolean => (s.sflags.orbisSeen ?? '').split(',').includes(k);
Object.assign(EVENTS, Object.fromEntries(ORBIS.map((x) => [`orb_${x.id}`, told({ id: `orb_${x.id}`, image: x.image, title: () => x.title, valid: inOrbis }, {
  beat: (s) => (seen(s, x.id) && ITERUM[x.id] ? ITERUM[x.id] : x.beat)(orbisOf(s)), acts: 1,
  then: (s, _c, i, p) => { note(s, x.id, p.k ?? String(i)); s.sflags.orbisSeen = [s.sflags.orbisSeen, seen(s, x.id) ? `${x.id}2` : x.id].filter(Boolean).join(','); },
})])) satisfies Record<string, EventDef>);

// —— the great days ——
/** The month of each great day. A man who went into exile after it had been at home for it, or had it by letter there: it
 *  is no news to him now (R570). (The Rubicon is dated by the war of this game.) */
const DAY: Record<string, [number, number]> = {
  cannae: [-216, 7], zama: [-202, 9], tiberius: [-133, 7], gaius: [-121, 1], social: [-91, 10], vesperae: [-88, 3], sulla: [-88, 9], marius: [-87, 11],
  tabulae: [-82, 11], cicero: [-58, 2], idus: [-44, 2], tresviri: [-43, 11], actium: [-30, 7],
};
const heardAtHome = (s: GameState, k: string): boolean => {
  // an army's camp hears the great days as they come: what fell while he was in one is no news to him afterwards (R601)
  const from = Math.max(s.flags.exsExileAt ?? -1e9, s.flags.orbisCamp ?? -1e9), d = k === 'caesar' ? absMonth(s) - (s.flags.cwMonths ?? 0) : DAY[k] ? DAY[k][0] * 12 + DAY[k][1] : undefined;
  return d !== undefined && from > d;
};
/** He fled Rome because his own name was on Sulla's list (engine/republicBeats.ts): no copy of it can surprise him. */
const listed = (s: GameState): boolean => s.sflags.proscribed === s.playerId || s.sflags.exsAt === 'town:the camp of Sertorius';
const cicero = (s: GameState) => figure(s, 'cicero');
/** Has it happened, in this game, within the last months? */
const CAME: Record<string, (s: GameState) => boolean> = {
  cannae: (s) => s.year === -216 && s.sflags.hwc_hannibal_cannae === 'lost',
  zama: (s) => s.year >= -202 && s.year <= -201 && s.sflags.hwc_hannibal_zama === 'won',
  tiberius: (s) => s.year >= -133 && s.year <= -132 && figure(s, 'tiberius')?.deathYear === -133,
  gaius: (s) => s.year >= -121 && s.year <= -120 && figure(s, 'gaius_g')?.deathYear === -121,
  social: (s) => s.year >= -91 && s.year <= -89 && s.world.wars.some((w) => w.hist === 'social'),
  vesperae: (s) => s.year === -88 && s.month >= 4 && s.world.wars.some((w) => w.hist === 'mithridates'),
  sulla: (s) => !!s.flags.sb_march && s.year >= -88 && s.year <= -87 && !s.flags.sb_cinna,
  marius: (s) => !!s.flags.sb_cinna && s.year >= -87 && s.year <= -86,
  tabulae: (s) => !!s.flags.sb_colline && s.year >= -82 && s.year <= -81 && !listed(s),
  cicero: (s) => s.flags.hn_cicero_exile !== undefined && s.year === -58 && !!cicero(s)?.alive && !wentWithCicero(s),
  // the crossing itself: news for as long as the war that it began is young, and none to a man who was in that war
  caesar: (s) => s.year >= -49 && s.year <= -48 && s.era === 'civil_war' && caesarsWar(s),
  idus: (s) => s.year === -44 && figure(s, 'caesar')?.deathYear === -44 && !thereOnIdes(s),
  // they met in November 43 BC, and Cicero died on the seventh of December
  tresviri: (s) => s.sflags.triumviri !== undefined && heirsAct(s) && absMonth(s) >= -43 * 12 + 11 && s.year <= -42 && (!cicero(s) || cicero(s)!.alive || cicero(s)!.deathYear === -43),
  actium: (s) => s.year >= -30 && s.year <= -28 && onThrone(s, 'octavian'),
};
const NEW_MEN = ['princeps', 'princeps2', 'princeps3', 'princeps4'];
/** The great day that has just reached him, if one has. Marks a new Caesar as seen. */
export function upheavalDue(s: GameState): string | undefined {
  const id = Object.keys(CAME).find((k) => !didOf(s, k) && !heardAtHome(s, k) && CAME[k](s));
  if (id) { if (id === 'actium' && s.princepsId) s.sflags.orbisCaesar = s.princepsId; return id; }
  if (!imperialNames(s)) return undefined;
  if (s.era === 'civil_war') return didOf(s, 'bellum') ? undefined : 'bellum';
  const r = ruler(s);
  if (!r || r.id === s.playerId || r.id === s.sflags.orbisCaesar) return undefined;
  const first = s.sflags.orbisCaesar === undefined;
  s.sflags.orbisCaesar = r.id;
  return first ? undefined : NEW_MEN.find((k) => !didOf(s, k));
}
const MASTER: Record<string, string> = { tabulae: 'sulla', caesar: 'caesar' };
Object.assign(EVENTS, Object.fromEntries(Object.values(UPHEAVALS).map((u) => {
  const id = `orb_${u.id}`;
  const def = told({ id, image: u.image, title: () => u.title, valid: away }, {
    beat: (s) => {
      const t = orbisOf(s), b = u.beat(MASTER[u.id] ? { ...t, odds: homeOdds(s, figure(s, MASTER[u.id])) } : t);
      return { ...b, opts: b.opts.filter((x) => !x.home || t.exile) };
    }, acts: 1,
    then: (s, _c, i, x, out, ok) => {
      note(s, u.id, x.k ?? String(i));
      if (!(x as UpheavalPick).home || !ok) return;
      // the word of one man is enough now, and it is his: no tribune carries a law
      delete s.flags.refugeStay;
      s.pending.push({ eventId: 'exile_ends', ctx: { by: MASTER[u.id] === 'sulla' ? 'Sulla' : MASTER[u.id] === 'caesar' ? 'Caesar' : shortName(ruler(s)!) } });
      return `${out} You may come home.`;
    },
  });
  for (const [i, o] of def.options.entries()) {
    const plain = o.hint!;
    o.hint = (s, c) => { const b = u.beat(orbisOf(s)).opts.filter((x) => !x.home || condemned(s))[i]; return b?.home ? plain(s, c).replace(': ', ': you may come home; ') : plain(s, c); };
  }
  return [id, def];
})) satisfies Record<string, EventDef>);
const ends = EVENTS.exile_ends, endsText = ends.text;
ends.text = (s, c) => (c.by && !s.flags.withdrawn ? `It is a sheet with ${String(c.by)}'s seal on it, and it says that you may live where you like. There was no vote. You had always thought that there would be a vote, and that Italy would come out to the road. There is a carter at the Capena Gate who asks you to mind the wheel.` : endsText(s, c));

// —— the house, given up by letter ——
export const anulusBar = (s: GameState): string | null => {
  const pc = player(s), t = exileTerm(s);
  if (!pc.exiled || s.flags.cannaeCaptive || age(s, pc) < ANULUS.age) return 'Not yet.';
  if (t !== undefined && t - s.year <= 2) return 'You will be at home before the answer.';
  return handBar(s, true);
};
const heirName = (s: GameState): string => { const h = currentHeir(s); return h ? shortName(h) : 'your heir'; };
const FATHER = [
  (t: { gr: boolean }) => `"You need not write to me about the accounts," he writes. "I have an account of my own here. It is with a man called ${t.gr ? 'Theron' : 'Vettius'}, and it is about figs. I am eleven behind.\n\n"I see that I have written four lines, and have not told you what to do about anything. You may show it to your mother."`,
  () => '"I dreamed," he writes, "that I was at home, and that I could not find the door to my own study. You were in there. I could hear you. You were dealing with somebody quite as I should have done, only shorter. I stood there for a time. Then I woke up, and there was the boat."',
  () => '"They tell me here that I have got old. I had thought that it was the stairs. I send you the good knife. It was my father\'s, and I had carried it off with me by mistake; or that is what I have been saying. It wants a stone. You will find that the handle has gone to the shape of a hand."',
];
Object.assign(EVENTS, {
  exs_anulus: {
    id: 'exs_anulus', image: '💍', title: () => 'The Ring, by Sea', valid: (s) => anulusBar(s) === null,
    text: (s) => `The papers come to you, and you put your ring to them, and they go back. It is seven weeks, in good weather. ${heirName(s)} has written that he had to decide about the mill, and that by the time you said no the mill had been standing since the spring.\n\nHe does not complain of it. He is ${ageWords(age(s, currentHeir(s) ?? player(s)))}. "I open the door in the morning," he writes, "and they look past me to see who is coming." The ring is loose on you here. It must be the heat.`,
    options: [
      { label: 'Put the ring in the letter, and give him the house.', hint: (s) => `The house is ${heirName(s)}'s, and you play on as him; he starts with 60% of your influence and popularity, 90% of your clients and 70% of your standing. The old man stays where he is, and writes`, effect: (s) => handHouse(s, false, true) },
      { label: 'Give him the house, and keep the ring.', hint: (s) => `The house is ${heirName(s)}'s, and you play on as him; he starts with ${Math.round(SEAL_KEPT * 100)}% of your influence, since the old man still seals the letters`, effect: (s) => handHouse(s, true, true) },
      { label: 'Write to him about the mill.', hint: () => 'You keep it all; stress +3', effect: (s) => { s.flags.anulusAt = absMonth(s); return fx.join('It is a good letter. It is quite right about the mill. It will be there in seven weeks', fx.stress(s, 3)); } },
    ],
  },
  pater_sigillum: {
    id: 'pater_sigillum', image: '💍', title: () => 'What Was in the Letter', valid: (s, c) => oldHead(s)?.id === String(c.pid),
    text: (s, c) => {
      const me = player(s), ar = (a: unknown, b: unknown) => (Number(a) === Number(b) ? `${Number(b)}` : `${Number(a)} → ${Number(b)}`);
      return `You are ${shortName(me)}, ${ageWords(age(s, me))}, and the man who brought it is waiting to be paid. ${Number(c.seal) ? `It is short. The house is yours, writes ${String(c.name)}, the running of it, and the people, and the noise in the mornings. He is keeping the ring. "There are letters which I have not finished," he says.` : 'It rattles. You break the wax, and it falls out, and rolls under the bench, and four slaves are on their knees before you can say what it is. "It wants a bit of thread round the inside," he has written. "It did for me, at first."'}\n\nYour ${String(c.rel)} is alive, ${String(c.where)}, and may not come home. In law it is all still his. There is nobody in the hall who does not know by noon; and in the morning, when you open the door, they look at you.\n\nWhat passes to you: ${fmtMoney(Number(c.inherit) || 0)} denarii; clients ${ar(c.cliB ?? 0, c.cliA ?? 0)}; influence ${ar(c.infB ?? 0, c.infA ?? 0)}; popularity ${ar(c.popB ?? 0, c.popA ?? 0)}. His name, his honours and his sentence stay with him.`;
    },
    options: [
      { label: 'Write to him that it fits.', hint: () => 'His opinion of you +15; stress −3', effect: (s) => { addMemo(s, 'dinner'); return fx.join('It does not fit. You have got a thread round it. You write that it fits', fatherOp(s, 15, 'You wrote that it fitted'), fx.stress(s, -3)); } },
      { label: 'Read it out to the whole house.', hint: () => 'Clients +4, popularity +2', effect: (s) => fx.join('You had meant to read all of it. You get as far as the thread. The steward reads the rest', fx.clients(s, 4), fx.popularity(s, 2)) },
      { label: 'Pay the man, and send for the accounts.', hint: () => 'Influence +4; his opinion −5', effect: (s) => { addMemo(s, 'accounts'); return fx.join('It was the mill first. You have it going by the Ides. You put that in your answer, at the top', fx.influence(s, 4), fatherOp(s, -5, 'You wrote to him about the mill')); } },
    ],
  },
  pater_epistula: {
    id: 'pater_epistula', image: '✉', title: () => 'From the Old Man', valid: (s) => !!oldHead(s)?.exiled,
    text: (s, c) => `There is a letter from your ${String(c.rel ?? 'father')}, with sand in it. He is ${ageWords(oldHead(s) ? age(s, oldHead(s)!) : 60)}.\n\n${FATHER[Number(c.n ?? 0) % FATHER.length]({ gr: !!Number(c.gr) })}`,
    options: [
      { label: 'Write to him what you had for dinner.', labelFn: (_s, c) => ['Write to him what you had for dinner.', 'Write that you leave the study door open.', 'Have it sharpened, and use it.'][Number(c.n ?? 0) % 3], hint: () => 'His opinion of you +10; stress −3',
        effect: (s, c) => fx.join(['You put in everything, down to the salt. He answers by return, for the first time, and it is about the salt', 'You do leave it open, for some days. It bangs', 'You cut your bread with it. There is a place on the handle for each of your fingers'][Number(c.n ?? 0) % 3], fatherOp(s, 10, 'You wrote to him kindly'), fx.stress(s, -3)) },
      { label: 'Tell him how the house stands.', labelFn: (_s, c) => ['Tell him how the house stands.', 'Ask him what he would have said to the man.', 'Put it away for your own son.'][Number(c.n ?? 0) % 3], hint: () => 'His opinion +4; influence +2',
        effect: (s, c) => fx.join(['You had meant to do it in a page. There is more to say for yourself than you had thought', 'He tells you. It is what you had said, and shorter still', 'You wrap it in wool. You write inside the lid whose it was, and whose before that'][Number(c.n ?? 0) % 3], fatherOp(s, 4, 'You wrote to him about the house'), fx.influence(s, 2)) },
      { label: 'Let it lie. There are forty people in the hall.', labelFn: (_s, c) => ['Let it lie. There are forty people in the hall.', 'Do not tell anybody.', 'Send it back to him. He will be wanting it.'][Number(c.n ?? 0) % 3], hint: () => 'Clients +1, stress +2',
        effect: (s, c) => fx.join(['There were forty people in the hall. You find it in the spring, among the leases, and it has been answered in your head so often that you are not sure', 'You have the hinge of the study oiled. You could not have said why', 'It comes back to you by the next boat. "It was not by mistake," he has written'][Number(c.n ?? 0) % 3], fx.clients(s, 1), fx.stress(s, 2)) },
    ],
  },
  pater_procul: {
    id: 'pater_procul', image: '⚱', title: (_s, c) => `${String(c.name)}, ${String(c.where)}`,
    text: (_s, c) => `He is dead. It is six weeks old. Your ${String(c.rel ?? 'father')}, ${String(c.name)}, was ${ageWords(Number(c.age ?? 60))}, and he was sitting against a wall in the sun, and a boy had come to ask him something about a goat.\n\nThey have burned him there, as the law says that they may, and have sent you what there was: a jar, with the lid waxed down, and a bill from the baker for four loaves. On the back of the bill somebody has written, in large careful letters, by a person who does not write much: "He owed nothing. This was for the birds."`,
    options: [
      { label: 'Bring the jar into the city by the Capena Gate, in daylight.', hint: () => 'Dignitas +4, popularity +3, stress +3: he comes home', effect: (s) => endFather(s, fx.join('Nobody stops you. There is a guard on the gate who has been told to look out for exiles, and he looks at the jar, and at you, and lifts the bar', fx.dignitas(s, 4), fx.popularity(s, 3), fx.stress(s, 3))) },
      { label: 'Send a stone out to them, to be put by the wall.', hint: () => '−150 denarii; stress −4', blocked: (s) => (s.player.money < 150 ? 'You need 150 denarii.' : null), effect: (s) => endFather(s, fx.join('You had asked for his offices to be cut on it. They write back that there was not room, and that they have put: "Good to his neighbours." They hope that it will do', fx.money(s, -150), fx.stress(s, -4))) },
      { label: 'Pay the baker.', hint: () => '−1 denarius; stress −2', effect: (s) => endFather(s, fx.join('She sends it back. She has kept the hat, she says, if you do not mind; there is a boy whom it fits. You had not known that there was a hat', fx.money(s, -1), fx.stress(s, -2))) },
    ],
  },
} satisfies Record<string, EventDef>);
const fatherOp = (s: GameState, d: number, why: string): string => { const o = oldHead(s); if (!o) return ''; addOpinion(o, d, why); return `His opinion of you ${d < 0 ? '−' : '+'}${Math.abs(d)}`; };
const endFather = (s: GameState, out: string): string => { clearOldHead(s); return out; };

/** Wired into turn.ts after exsiliumMonthly. No dice. */
export function orbisMonthly(s: GameState): void {
  const pc = player(s);
  if (!s.gameOver && inExileCamp(s)) s.flags.orbisCamp = absMonth(s);
  if (s.gameOver || !pc.alive || s.pending.length) return;
  const now = absMonth(s), old = oldHead(s);
  if (old?.exiled && now - (s.flags.paterEpistAt ?? now) >= 20 && (s.flags.paterEpistN ?? 0) < FATHER.length) {
    const n = s.flags.paterEpistN ?? 0;
    s.flags.paterEpistN = n + 1; s.flags.paterEpistAt = now;
    s.pending.push({ eventId: 'pater_epistula', ctx: { n, gr: s.flags.paterGraece ?? 1, rel: s.sflags.paterRel ?? 'father' } });
    return;
  }
  if (!inOrbis(s)) {
    if (s.sflags.orbisAt) leave(s);
    return;
  }
  const key = placeKey(s);
  if (s.sflags.orbisAt !== key) { // he has come here, or moved to another town: other neighbours
    if (s.sflags.orbisAt) leave(s);
    s.sflags.orbisAt = key; s.sflags.orbisPuer = orbisOf(s).b; s.flags.orbisFrom = now; s.flags.orbisLast = now - ORBIS_GAP + ORBIS_FIRST;
  }
  if (away(s)) {
    const up = upheavalDue(s);
    if (up) { s.pending.push({ eventId: `orb_${up}`, ctx: {} }); return; }
    if (now - (s.flags.orbisFrom ?? now) >= ANULUS.months && now - (s.flags.anulusAt ?? -1e6) >= ANULUS.again && anulusBar(s) === null) {
      s.flags.anulusAt = now;
      s.pending.push({ eventId: 'exs_anulus', ctx: {} });
      return;
    }
  }
  const next = ORBIS.find((x) => !didOf(s, x.id) && !(ITERUM[x.id] ? seen(s, `${x.id}2`) : seen(s, x.id)));
  if (!next || now - (s.flags.orbisLast ?? now) < ORBIS_GAP || !ready(s, next.id, now)) return;
  s.flags.orbisLast = now;
  s.pending.push({ eventId: `orb_${next.id}`, ctx: {} });
}
/** The scenes that wait for people to have grown: the boy to be a man, and a man to come home. */
const YEARS: Record<string, number> = { quaestio: 4, heredes: 5, ephebus: 9, reditus: 13, fructus: 14, arbiter: 15 };
const ready = (s: GameState, id: string, now: number): boolean => now - (s.flags.orbisFrom ?? now) >= (YEARS[id] ?? 0) * 12;
/** He goes away from there: what he did in that place stays in the chronicle, and the great days that he has been told. */
function leave(s: GameState): void {
  const line = orbisLine(s);
  if (line) s.player.houseHistory.push(`${yearLabel(s.year)}: ${line}`);
  s.sflags.orbisDid = (s.sflags.orbisDid ?? '').split('|').filter((x) => !ORBIS.some((o) => x.startsWith(`${o.id}:`))).join('|');
  delete s.sflags.orbisAt; delete s.flags.orbisFrom; delete s.flags.orbisLast; delete s.sflags.orbisCaesar;
}
/** Those years in a line, for the chronicle and the last screen. */
export function orbisLine(s: GameState): string {
  const key = s.sflags.orbisAt, from = s.flags.orbisFrom;
  if (!key || from === undefined) return '';
  const years = Math.floor((absMonth(s) - from) / 12), t = orbisOf(s), b = s.sflags.orbisPuer ?? t.b;
  if (years < 2) return '';
  const deeds = [
    didOf(s, 'murus') === 'taught' ? `a boy called ${b} had his letters from him` : '',
    didOf(s, 'ludus') === 'roof' ? 'the school had a roof from him' : didOf(s, 'ludus') === 'porch' ? 'the school sat in his porch' : '',
    didOf(s, 'hortus') === 'olive' ? 'there is an olive tree of his planting' : didOf(s, 'hortus') === 'roses' ? 'there are roses of his planting' : '',
    didOf(s, 'arbiter') ? 'they came to him to settle what was inside a goat' : '',
  ].filter(Boolean);
  const where = key === 'villa' ? 'in the country' : exileSeat(s)?.island && !s.sflags.refugeCourt ? `on ${key}` : atSeat(key);
  return `${player(s).praenomen} lived ${years} years ${where}, ${key === 'villa' ? 'out of affairs' : 'in exile'}.${deeds.length ? ` ${deeds.join('; ').replace(/^./, (x) => x.toUpperCase())}.` : ''}`;
}
// he dies there, or gives the house up: his years in the place go into the chronicle in his own name
atDeath.push((s) => { const l = orbisLine(s); if (l) s.player.houseHistory.push(`${yearLabel(s.year)}: ${l}`); });
