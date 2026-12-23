// The stage. Actors were infames at Rome, shut out of office and of pleading for others, and yet great men kept them as
// friends: Cicero learned how to stand and move from the comic actor Roscius and the tragedian Aesopus (Plutarch, Cicero
// 5), pleaded Roscius' lawsuit (pro Roscio Comoedo), and Sulla gave Roscius the gold ring of a knight (Macrobius,
// Saturnalia 3.14.13). At Caesar's games of 46 BC the knight Decimus Laberius, sixty years old, was made to act in one of
// his own mimes for 500,000 sesterces and his ring back; his prologue said "Romans, we are losing our liberty" and "he
// whom many fear must fear many", and the whole theatre turned to look at Caesar, who gave the prize to Publilius the
// Syrian (Macrobius 2.7.2-9; Suetonius, Julius 39.2; Cicero, Letters to Friends 12.18.2). Pantomime, one masked dancer
// playing every part to a chorus and the flutes, came in under Augustus in 22 BC with Pylades of Cilicia, who danced
// tragedy, and Bathyllus of Alexandria, Maecenas' freedman, who danced comedy (Jerome, Chronicle for 22 BC; Athenaeus
// 1.20; Tacitus, Annals 1.54), and their fans split the city. Augustus banished Pylades for pointing at a man who hissed
// him, then recalled him, and was told "It is to your advantage, Caesar, that the people should be busy with us" (Dio
// 54.17.4-5; Suetonius, Augustus 45.4, where a praetor also has the dancer Hylas flogged). The theatre riots of AD 14-15
// killed soldiers and a centurion, and the Senate forbade senators to enter a dancer's house and knights to escort one in
// the street (Annals 1.54, 1.77). In AD 19 a decree of the Senate, found on bronze at Larinum, forbade the sons,
// grandsons and great-grandsons of senators, and the sons of knights, to appear on the stage or in the arena; Tiberius
// exiled the young men who found a way round it (Suetonius, Tiberius 35.2). Tiberius expelled the pantomimes from Italy
// in AD 23 (Annals 4.14). Caligula kissed Mnester before the whole theatre (Suetonius, Caligula 55), and Mnester died with
// Messalina's lovers in 48 (Annals 11.36; Dio 60.22). Nero took the guard away from the games, then banished the dancers
// and their fans in 56 (Annals 13.24-25; Suetonius, Nero 16.2, 26.2; how long that lasted is not recorded), had men of
// the oldest houses perform at his Juvenalia in 59 (Annals 14.15), sang at Naples in 64 (Annals 15.33-34; Suetonius,
// Nero 20) and in Greece in 66-67, and had the dancer Paris killed as a rival in 67 (Dio 63.18; Suetonius, Nero 54).
// Domitian had another Paris cut down in the street for the empress's love, and killed those who laid flowers where he
// fell (Suetonius, Domitian 3; Dio 67.3.1). Trajan did away with the pantomimes at the people's asking (Pliny, Panegyric
// 46), then brought them back for love of the dancer Pylades (Dio 68.10.2). Lucius Verus brought the dancer Apolaustus
// home from Syria (Historia Augusta, Verus 8.10), and he died when Cleander fell in 190 (HA, Commodus 7.2). Among the
// Greeks it was no disgrace to go on the stage (Nepos, preface 5). The Church held that a Christian who went to the
// theatre went into the devil's own house (Tertullian, On the Shows), and under the Christian emperors an actress was
// bound to the stage, and her daughters after her, unless she was baptised (Codex Theodosianus 15.7).
//
// A star of the age asks for your patronage; his fans riot at the games you preside over, or at his; a ban or a murder
// falls on the man you keep; your son wants to dance; as Princeps you may sing on the stage yourself; and in 46-44 BC
// Caesar may ask a knight to act. Circus factions and betting are leisure.ts; gladiators are games.ts and munera.ts.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, adjustWorld, age, player, playerFamilyMembers, sgn, shortName, yearLabel } from './util';
import { isWard } from './childState';
import { isPrinceps, reigningPrinceps } from './court';
import { living } from './arcs';
import { startAthens } from './athens';
import { favour } from './faith';
import { christianStatus } from './faithState';
import { factionName, imperialNames } from './factionNames';

type Ctx = Record<string, string | number>;
export type Art = 'comic' | 'tragic' | 'pantomime' | 'actress';
export interface Star {
  id: string;
  name: string;
  art: Art;
  /** the years he is the talk of Rome; a star who is killed dies in his last year */
  from: number;
  to: number;
  note: string;
  /** the dancer whose fans fight his */
  rival?: string;
  /** the emperor (data/interludes.ts key) who adores him */
  loved?: string;
  /** killed in his last year by this emperor */
  fall?: { by: string; text: string };
}

/** Months between theatre scenes, and the chance each month once they have passed. */
export const GAP = 30;
export const MONTHLY = 0.025;
/** The chance each month that a ban or a death reaches the man you keep (it does not wait for the gap). */
export const TROUBLE = 0.15;
/** A stage name of no great fame keeps the city's love this many years. */
export const RETIRES = 15;
export const GIFT = 1000;
export const CLAQUE = 1500;
export const PASSAGE = 3000;
export const TOMB = 2000;
export const ATHENS = 5000;
/** 500,000 sesterces: what Caesar paid Laberius. */
export const CAESAR_PAYS = 125_000;
export const patronCost = (s: GameState): number => (imperialNames(s) ? 6000 : 3000);

/** What each answer does. */
export const PATRON = { pop: 4, frown: -5, loved: 5, church: -5 } as const;
export const DINE = { pop: 1 } as const;
export const SNUB = { dig: 1, pop: -1, loved: -5 } as const;
export const RELEASE = { church: 8, dig: 2, fail: -2 } as const;
export const RIOT = { quellDig: 3, quellPop: -2, bloodDig: -4, bloodPop: -3, flogDig: 2, flogPop: -4, flogOpt: 3, letPop: 2, letDig: -3, letUnrest: 2 } as const;
export const CLAQ = { payDig: 1, chantPop: 3, bloodDig: -5, bloodOpt: -3, dropPop: -3, dropDig: 2 } as const;
export const HIDE = { pop: 2, foundDig: -8, foundOp: -15 } as const;
export const SHUT = { dig: 2, pop: -2 } as const;
export const FLOWERS = { pop: 4, seenOp: -25, seenDig: -5, tombPop: 1, homeStress: 3 } as const;
export const SON = { forbid: -20, forbidStress: 2, let: 20, neroOp: 10, neroPop: 2, neroDig: -3, dig: -8, opt: -4, accDig: -6, accOp: -10, athensOp: 5 } as const;
export const STAGE = { naples: { pop: 6, sen: -6, badPop: 2, badSen: -10, badDig: -8 }, rome: { pop: 10, sen: -12, badPop: 3, badSen: -16, badDig: -15 }, refuse: 3 } as const;
export const LABERIUS = { straightOp: 15, straightDig: -10, barbPop: 4, barbOpt: 3, barbDig: -4, barbOp: -5, refuseOp: -20, refuseDig: 4, refuseStress: 5 } as const;

// ————— the stars, and the years the dancers were banished —————
export const STARS: readonly Star[] = [
  { id: 'pellio', name: 'Publilius Pellio', art: 'comic', from: -205, to: -185, note: 'whose company plays the comedies of Plautus' },
  { id: 'turpio', name: 'Ambivius Turpio', art: 'comic', from: -170, to: -155, note: 'whose company plays the comedies of Terence' },
  { id: 'roscius', name: 'Roscius', art: 'comic', from: -95, to: -63, note: 'the greatest comic actor Rome has ever seen, from whom young advocates learn how to stand and how to move their hands' },
  { id: 'aesopus', name: 'Aesopus', art: 'tragic', from: -90, to: -55, note: 'the great tragedian, who once lost himself so far in the part of Atreus that he struck a stagehand dead with his sceptre' },
  { id: 'pylades', name: 'Pylades', art: 'pantomime', from: -22, to: -2, rival: 'Bathyllus', note: 'a Cilician who dances tragedy, every part in turn, in a mask with its mouth closed, to a chorus and the flutes' },
  { id: 'bathyllus', name: 'Bathyllus', art: 'pantomime', from: -22, to: -9, rival: 'Pylades', note: 'an Alexandrian, the freedman and darling of Maecenas, who dances comedy as no one has danced it' },
  { id: 'mnester', name: 'Mnester', art: 'pantomime', from: 37, to: 48, loved: 'caligula', note: 'the finest dancer in Rome, whom Gaius Caesar kissed before the whole theatre',
    fall: { by: 'claudius_e', text: 'Messalina is dead, and the men who shared her bed are dying after her. Mnester tore open his tunic before Claudius to show the scars of the whip, and swore he had only obeyed the empress because Claudius himself had told him to; the freedmen had him killed anyway.' } },
  { id: 'paris', name: 'Paris', art: 'pantomime', from: 54, to: 67, loved: 'nero_f', note: 'a freedman of Domitia, the Princeps\' aunt, and the finest dancer of the age',
    fall: { by: 'nero_f', text: 'Nero wanted to dance as Paris danced, and could not learn. Now Paris is dead, on Caesar\'s orders, and the theatre is dark.' } },
  { id: 'paris2', name: 'Paris', art: 'pantomime', from: 81, to: 83, note: 'who has taken the name of Nero\'s Paris and dances as well as he did; they say the empress herself cannot take her eyes off him',
    fall: { by: 'domitian', text: 'Domitian\'s men caught Paris in the middle of the street and cut him down, for the empress\'s love of him. All morning people have been laying flowers and pouring perfume where he fell, and all morning Domitian\'s men have been taking their names.' } },
  { id: 'pylades2', name: 'Pylades', art: 'pantomime', from: 103, to: 117, loved: 'trajan_f', note: 'who has taken the name of the first Pylades; Caesar himself brought the dancers back to the stage for love of him' },
  { id: 'apolaustus', name: 'Apolaustus', art: 'pantomime', from: 166, to: 190, note: 'a Syrian whom Lucius Verus brought home among the spoils of his war in the East and named "the Delightful"',
    fall: { by: 'commodus', text: 'Cleander has fallen, and his head has been carried through the city on a pole; the freedmen of the court are dying after him, and Apolaustus is among them.' } },
];
/** Stage names of the kind, for the years between the famous ones. */
const GENERIC: Record<Art, readonly string[]> = {
  comic: ['Eros', 'Antiochus', 'Hermon'],
  tragic: ['Philotimus', 'Antiphon', 'Menecrates'],
  pantomime: ['Hylas', 'Pierus', 'Septentrio', 'Tyrannus'],
  actress: ['Thymele', 'Chione', 'Leontia', 'Pelagia'],
};
const NOTE: Record<Art, string> = {
  comic: 'the comic actor the whole city is laughing at this season',
  tragic: 'the tragic actor who has had the benches in tears all season',
  pantomime: 'the dancer the whole city is talking about this season',
  actress: 'the mime actress the whole city goes to see',
};
/** Tiberius' expulsion; Nero's (its end is not recorded: the dancers were back in the sixties); Trajan's, until he brought them back. */
export const BANS: readonly { from: number; to: number; by: string; text: string }[] = [
  { from: 23, to: 37, by: 'tiberius_c', text: 'Tiberius has laid the licence of the actors before the Senate: the brawls in the theatre, the plotting against public order, the debauchery in private houses. The Fathers have voted, and the dancers are to leave Italy.' },
  { from: 56, to: 59, by: 'nero_f', text: 'After a year of brawls in the theatre (they say the young Caesar himself threw benches from the upper tiers), the dancers and the leaders of their fans are banished from Italy, and the soldiers are back on guard at the games.' },
  { from: 100, to: 102, by: 'trajan_f', text: 'The people themselves have asked Caesar to do away with the pantomimes and their soft Greek arts, and he has done it, to loud applause.' },
];

const FALLBACK: Star = { id: 'g:pantomime:Hylas', name: 'Hylas', art: 'pantomime', from: -22, to: 9999, note: NOTE.pantomime };
/** A named star, or one of the stage names of the day (id `g:art:name`). */
export function starById(id: string): Star | undefined {
  const named = STARS.find((x) => x.id === id);
  if (named) return named;
  const m = /^g:(comic|tragic|pantomime|actress):(.+)$/.exec(id);
  return m ? { id, name: m[2], art: m[1] as Art, from: -999, to: 9999, note: NOTE[m[1] as Art] } : undefined;
}
const STAR = (c: Ctx): Star => starById(String(c.star ?? '')) ?? FALLBACK;
const she = (st: Star) => st.art === 'actress';
const his = (st: Star) => (she(st) ? 'her' : 'his');
/** Pylades', Paris', Septentrio's. */
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

const pct = (p: number) => `${Math.round(p * 100)}%`;
const fmt = (n: number) => n.toLocaleString('en-US');

// ————— who is where —————
/** In Rome and free to go to the theatre: not a ward, an exile, a soldier, or away with an army or on a governor's staff. */
export function atLeisure(s: GameState): boolean {
  const pc = player(s);
  return !!pc?.alive && s.player.inRome && !pc.exiled && !isWard(s) && !s.player.soldier && !s.player.command && !s.player.staffPost;
}
/** The star you keep: yours (not a dead father's), and still dancing. */
export function protege(s: GameState): Star | undefined {
  if (s.sflags.scaenaOf !== s.playerId || !s.sflags.scaenaStar) return undefined;
  const st = starById(s.sflags.scaenaStar);
  if (!st) return undefined;
  const until = st.id.startsWith('g:') ? (s.flags.scaenaSince ?? s.year) + RETIRES : st.to;
  return s.year <= until ? st : undefined;
}
export function takeOn(s: GameState, st: Star): void { s.sflags.scaenaStar = st.id; s.sflags.scaenaOf = s.playerId; s.flags.scaenaSince = s.year; }
function letGo(s: GameState): void { delete s.sflags.scaenaStar; delete s.sflags.scaenaOf; delete s.flags.scaenaSince; }

/** The dancers are banished now, by the emperor history gives the ban to. */
export function banNow(s: GameState): (typeof BANS)[number] | undefined {
  const pr = reigningPrinceps(s);
  return pr ? BANS.find((b) => s.year >= b.from && s.year <= b.to && pr.hist === b.by) : undefined;
}
/** The decree of AD 15: no senator in a dancer's house, no knight at his side in the street. */
const decree15 = (s: GameState) => s.year >= 15 && s.year <= 37 && reigningPrinceps(s)?.hist === 'tiberius_c';
/** Nero, from his Juvenalia to his death, wants the noble young on the stage. */
const neroLoves = (s: GameState) => s.year >= 59 && s.year <= 68 && reigningPrinceps(s)?.hist === 'nero_f';
/** The bishops preach against the theatre once the emperors favour the Church. */
const bishops = (s: GameState) => s.year >= 33 && christianStatus(s) >= 3;
const lover = (s: GameState, st: Star): Person | undefined => { const pr = reigningPrinceps(s); return pr && st.loved && pr.hist === st.loved ? pr : undefined; };
const emperorName = (s: GameState) => { const pr = reigningPrinceps(s); return pr ? shortName(pr) : 'Caesar'; };
const presiding = (s: GameState) => ['praetor', 'aedile'].includes(player(s).currentOffice ?? '');
/** The sons, grandsons and great-grandsons of senators, and the sons of knights, are bound by the decree of AD 19. */
export function senatorLine(s: GameState): boolean {
  const pc = player(s);
  const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  const g = f?.fatherId ? s.people[f.fatherId] : undefined;
  return pc.senator || !!s.flags.equestrian || !!f?.senator || !!g?.senator || (s.families[s.playerFamilyId]?.prestige ?? 0) >= 20;
}

// ————— the odds, one helper for every hint and every roll —————
export type OddsKind = 'frown' | 'quell' | 'blood' | 'hide' | 'flowers' | 'accuser' | 'naples' | 'rome' | 'release';
const ODDS: Record<OddsKind, (s: GameState) => number> = {
  // the Senate thinks a dancer's patron beneath his rank: less in the Republic, where Cicero and Sulla kept actors as
  // friends; more for a senator or knight under the decree of AD 15
  frown: (s) => clamp((imperialNames(s) ? 0.3 : 0.15) + (decree15(s) && (player(s).senator || !!s.flags.equestrian) ? 0.25 : 0), 0, 1),
  quell: (s) => fx.checkChance(s, 'martial', 8),
  blood: () => 0.3,
  hide: (s) => (reigningPrinceps(s)?.hist === 'tiberius_c' ? 0.35 : 0.25),
  flowers: (s) => (reigningPrinceps(s)?.hist === 'domitian' ? 0.5 : 0.3),
  accuser: () => 0.4,
  naples: (s) => fx.checkChance(s, 'oratory', 9),
  rome: (s) => fx.checkChance(s, 'oratory', 12),
  release: (s) => fx.checkChance(s, 'oratory', 9),
};
export const scaenaOdds = (s: GameState, k: OddsKind): number => ODDS[k](s);

// ————— the monthly hook —————
type Made = { eventId: string; ctx: Ctx };
const asked = (s: GameState, key: string) => (s.sflags.scaenaAsked ?? '').split(',').includes(`${s.playerId}:${key}`);
function markAsked(s: GameState, key: string): void {
  const mine = (s.sflags.scaenaAsked ?? '').split(',').filter((x) => x.startsWith(`${s.playerId}:`));
  s.sflags.scaenaAsked = [...mine, `${s.playerId}:${key}`].join(',');
}

/** A ban or a death reaching the man you keep. */
function trouble(s: GameState): (() => Made) | undefined {
  const st = protege(s);
  if (!st) return undefined;
  if (st.fall && s.year === st.to && reigningPrinceps(s)?.hist === st.fall.by) return () => ({ eventId: 'scaena_ban', ctx: { kind: 'fall', star: st.id } });
  const ban = st.art === 'pantomime' ? banNow(s) : undefined;
  if (ban && s.flags.scaenaBanSeen !== ban.from) return () => { s.flags.scaenaBanSeen = ban.from; return { eventId: 'scaena_ban', ctx: { kind: 'ban', star: st.id, ban: ban.from } }; };
  return undefined;
}

/** A star of the day comes asking: the famous ones once each, else one stage name a decade. Never during a ban. */
function asker(s: GameState): (() => Made) | undefined {
  if (protege(s) || banNow(s) || isPrinceps(s) || age(s, player(s)) < 20) return undefined;
  const live = STARS.filter((x) => s.year >= x.from && s.year <= x.to);
  if (live.length) {
    const open = live.filter((x) => (x.fall ? s.year < x.to : true) && !asked(s, x.id));
    return open.length ? () => { const st = pick(s, open); markAsked(s, st.id); return { eventId: 'scaena_star', ctx: { star: st.id } }; } : undefined;
  }
  const key = `g${Math.floor(s.year / 10)}`;
  if (asked(s, key)) return undefined;
  return () => {
    const art: Art = s.year < -22 ? pick(s, ['comic', 'tragic'] as const) : s.year >= 371 && christianStatus(s) >= 3 ? 'actress' : 'pantomime';
    markAsked(s, key);
    return { eventId: 'scaena_star', ctx: { star: `g:${art}:${pick(s, GENERIC[art])}` } };
  };
}

/** Two dancers whose fans fight: yours and his rival, or the stars of the day, or the stage names of the day. */
function quarrel(s: GameState, st?: Star): [string, string] {
  const now = STARS.filter((x) => x.art === 'pantomime' && s.year >= x.from && s.year <= x.to).map((x) => x.name);
  if (st) return [st.name, st.rival && now.includes(st.rival) ? st.rival : pick(s, GENERIC.pantomime.filter((n) => n !== st.name))];
  const rest = GENERIC.pantomime.filter((n) => !now.includes(n));
  const a = now[0] ?? pick(s, rest);
  return [a, now[1] ?? pick(s, rest.filter((n) => n !== a))];
}

/** The theatre riots from the coming of the pantomime, never during a ban: at your games as aedile or praetor, or round your dancer. */
function riotRole(s: GameState): 'magistrate' | 'patron' | undefined {
  if (s.year < -22 || banNow(s)) return undefined;
  if (presiding(s)) return 'magistrate';
  return protege(s)?.art === 'pantomime' ? 'patron' : undefined;
}

/** Sons of fourteen to twenty-five still in your power, once each, from the decree of AD 19 until the stage became a caste. */
function dancingSons(s: GameState): Person[] {
  if (s.year < 19 || s.year >= 300 || isPrinceps(s) || !senatorLine(s)) return [];
  return playerFamilyMembers(s).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.fatherId === s.playerId && p.id !== s.playerId
    && age(s, p) >= 14 && age(s, p) <= 25 && !s.flags[`emancipated_${p.id}`] && s.flags[`scaenaSon_${p.id}`] === undefined);
}

/** Once a reign, keyed to the man reigning, so an heir who succeeds is asked again. */
export const stageKey = (s: GameState) => `scaenaStage_${s.playerId}`;
const stageOpen = (s: GameState) => isPrinceps(s) && s.year >= -22 && s.year < 312 && age(s, player(s)) >= 18 && s.flags[stageKey(s)] === undefined;

/** Caesar dictator, from his triumphs of 46 BC to the Ides of March, and the player a knight. */
function laberiusCaesar(s: GameState): Person | undefined {
  if (s.flags.scaenaLaberius || s.year < -46 || s.year > -44 || (s.year === -44 && s.month >= 2)) return undefined;
  const pc = player(s);
  if (!s.flags.equestrian || pc.senator || age(s, pc) < 25) return undefined;
  const c = living(s, 'caesar');
  return c && c.offices.some((o) => o.office === 'dictator') ? c : undefined;
}

export function scaenaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || !pc || pc.exiled || !atLeisure(s) || age(s, pc) < 18) return;
  // what happens to the man you keep comes on its own clock
  const due = trouble(s);
  if (due) {
    if (chance(s, TROUBLE)) { s.flags.scaenaAt = s.stats.monthsPlayed; s.pending.push(due()); }
    return;
  }
  if (s.stats.monthsPlayed - (s.flags.scaenaAt ?? -999) < GAP || !chance(s, MONTHLY)) return;
  const open: { w: number; make: () => Made }[] = [];
  const caesar = laberiusCaesar(s);
  if (caesar) open.push({ w: 5, make: () => { s.flags.scaenaLaberius = 1; return { eventId: 'scaena_laberius', ctx: { cid: caesar.id } }; } });
  if (stageOpen(s)) open.push({ w: 3, make: () => { s.flags[stageKey(s)] = s.year; return { eventId: 'scaena_stage', ctx: {} }; } });
  const sons = dancingSons(s);
  if (sons.length) open.push({ w: 3, make: () => { const p = pick(s, sons); s.flags[`scaenaSon_${p.id}`] = s.year; return { eventId: 'scaena_son', ctx: { pid: p.id } }; } });
  const riot = riotRole(s);
  if (riot) open.push({ w: 2, make: () => {
    const st = riot === 'patron' ? protege(s) : undefined;
    const [a, b] = quarrel(s, st);
    const ctx: Ctx = { role: riot, a, b };
    if (st) ctx.star = st.id;
    return { eventId: 'scaena_riot', ctx };
  } });
  const ask = asker(s);
  if (ask) open.push({ w: 2, make: ask });
  const sc = weightedPick(s, open, (x) => x.w);
  if (!sc) return;
  s.flags.scaenaAt = s.stats.monthsPlayed;
  s.pending.push(sc.make());
}

// ————— what the choices do —————
const senate = (s: GameState, d: number) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `the Senate's favour ${sgn(d)}`; };
const optName = (s: GameState) => factionName(s, 'optimates');

function starText(s: GameState, st: Star): string {
  if (she(st)) return `${st.name}, ${st.note}, comes to your house veiled, with her mother. She was born to the stage, as her mother was, and the law binds her to it for life: an actress may leave the theatre only by the emperor's grace, or if she is baptised, and her daughters are actresses after her. She asks for a patron, or for a petition to the governor to set her free.\n\nEvery Sunday the bishop preaches that the theatre is the devil's own house, and that a Christian who goes there has left the Church at its door.`;
  const pr = lover(s, st);
  if (st.art !== 'pantomime') {
    const ring = s.year < -81 ? '' : st.id === 'roscius' ? ' Sulla gave him the gold ring of a knight.' : ' Sulla gave Roscius the gold ring of a knight, and the best advocates in Rome call him their friend.';
    return `${st.name}, ${st.note}, calls at your morning salutation with a slave carrying a gift. Actors are infames in law, shut out of office and of pleading for others, and every one of them needs a great man behind him: to see that the aediles hire his company for the games, to speak for him when he is sued, and to applaud from the front seats.${ring}\n\nHe asks you to be that man.`;
  }
  return `${st.name}, ${st.note}, comes to your morning salutation in person, with two flute-players and a slave carrying a gift. He wants a patron: a man of rank to pay for his masks and his chorus, to applaud from the front seats, and to take his side.${st.rival ? ` All Rome is split between him and ${st.rival}, and their fans fight in the theatre; whichever you choose, half the city will hiss you.` : ''}${decree15(s) ? ' Since the riots of AD 15 a decree of the Senate forbids any senator to enter a dancer\'s house, and any knight to walk with one in the street.' : ''}${pr ? ` ${shortName(pr)} himself adores him.` : ''}${bishops(s) ? ' The bishops preach that the theatre is the devil\'s own house.' : ''}`;
}

function patronise(s: GameState, st: Star): string {
  takeOn(s, st);
  const pr = lover(s, st);
  if (pr) addOpinion(pr, PATRON.loved, `you became ${poss(st.name)} patron`);
  const frowned = chance(s, scaenaOdds(s, 'frown'));
  const how = she(st) ? `${st.name} goes back to the stage with your name behind her, and the theatre fills whenever she is billed`
    : st.art === 'pantomime' ? `You pay for new masks and silks for ${st.name}, and sit in the front rows when he dances; when the house rises for him, it rises for you`
    : `You see that the aediles hire ${poss(st.name)} company, and sit in the front rows when he plays; when the house laughs and cheers, it cheers you too`;
  return fx.join(how, fx.money(s, -patronCost(s)), fx.popularity(s, PATRON.pop), pr ? `${poss(shortName(pr))} opinion ${sgn(PATRON.loved)}` : '',
    bishops(s) ? favour(s, PATRON.church) : '',
    frowned ? fx.join('Old senators remark that you keep company with players now', fx.dignitas(s, PATRON.frown)) : '');
}

const role = (c: Ctx): 'magistrate' | 'patron' => (c.role === 'magistrate' ? 'magistrate' : 'patron');
function riotText(s: GameState, c: Ctx): string {
  const a = String(c.a ?? 'your dancer'); const b = String(c.b ?? 'his rival');
  if (role(c) === 'patron') return `${b} is dancing today, and ${poss(a)} fans have come to hiss him: the claque of long-haired young men who chant your name with ${poss(a)} now that you pay for his masks. ${poss(b)} men answer them; the cushions fly, then fists, then pieces of the benches. Somebody has sent for the soldiers, and the whole theatre knows whose men started it.`;
  const office = player(s).currentOffice === 'aedile' ? 'aedile' : 'praetor';
  const nero = s.year >= 55 && s.year <= 56 && reigningPrinceps(s)?.hist === 'nero_f' ? ' Somewhere in the upper tiers, they say, the young Caesar himself sits in disguise, throwing pieces of bench with the rest.' : '';
  const past = s.year > 15 ? ' In the riots of AD 15 soldiers and a centurion were killed in the theatre, and a tribune of the Guard was wounded trying to stop the crowd insulting the magistrates.' : '';
  return `You preside over the games as ${office}. In the afternoon the dancers come on, and so do their fans, in two blocks of seats with their own leaders and their own chants: the men of ${a} and the men of ${b}. ${a} is applauded too long; ${poss(b)} men begin to whistle; then the cushions fly, then fists, then the benches come up.${nero}${past}\n\nThe whole theatre is looking at your chair.`;
}

const fallen = (c: Ctx) => c.kind === 'fall';
function banText(s: GameState, c: Ctx): string {
  const st = STAR(c);
  if (fallen(c)) return `${st.fall?.text ?? `${st.name} is dead.`}\n\nYou were ${poss(st.name)} patron, and everyone knows it.`;
  const b = BANS.find((x) => x.from === Number(c.ban)) ?? banNow(s) ?? BANS[0];
  return `${b.text}\n\nThat night ${st.name} comes to your back door with one slave and a bundle. He has nowhere to go. Your land in the hills is a long way from Rome, and nobody need know he is there.`;
}

const boy = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const boyName = (s: GameState, c: Ctx) => boy(s, c)?.praenomen ?? 'Your son';

function sing(s: GameState, where: 'naples' | 'rome'): string {
  const n = STAGE[where];
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))}, Princeps, sang to the lyre on the public stage ${where === 'naples' ? 'at Naples' : 'in Rome'}.`);
  if (chance(s, scaenaOdds(s, where))) {
    return fx.join(where === 'naples'
      ? 'You sing for hours, and the Greeks know what they are hearing. Sailors from an Alexandrian ship in the harbour come up to applaud in their rhythmic way, and you have them taught to the young men of your court'
      : 'Forty thousand people hear the Princeps sing, and roar for more. The senators in the front rows applaud loudest of all, and watch each other applauding', fx.popularity(s, n.pop), senate(s, n.sen));
  }
  return fx.join(where === 'naples'
    ? 'Halfway through the second song the voice goes. The Greeks applaud anyway, very politely; in the front row a senator of your suite has fallen asleep, and is seen'
    : 'Your voice cracks on the high notes before forty thousand people. They cheer you all the same; the Senate will tell the story for years', fx.popularity(s, n.badPop), senate(s, n.badSen), fx.dignitas(s, n.badDig));
}

const caesarOf = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.cid)]; return p?.alive ? p : undefined; };

const EV: Record<string, EventDef> = {
  scaena_star: {
    id: 'scaena_star', image: '🎭', title: (_s, c) => `${STAR(c).name} Seeks a Patron`,
    valid: (s) => atLeisure(s) && !protege(s) && !banNow(s),
    text: (s, c) => starText(s, STAR(c)),
    options: [
      { label: 'Become his patron.', labelFn: (_s, c) => (she(STAR(c)) ? `Become ${poss(STAR(c).name)} patron, and keep her on the stage.` : `Become ${poss(STAR(c).name)} patron.`),
        hint: (s, c) => { const pr = lover(s, STAR(c)); return `−${fmt(patronCost(s))} denarii; popularity ${sgn(PATRON.pop)}${pr ? `; ${poss(shortName(pr))} opinion ${sgn(PATRON.loved)}` : ''}${bishops(s) ? `; the Christians' regard ${sgn(PATRON.church)}` : ''}; ${pct(scaenaOdds(s, 'frown'))} the Senate thinks it beneath your rank (dignitas ${sgn(PATRON.frown)})`; },
        blocked: (s) => (s.player.money < patronCost(s) ? `You need ${fmt(patronCost(s))} denarii` : null),
        effect: (s, c) => patronise(s, STAR(c)) },
      { label: 'Have him to dinner once, and send him away with a present.',
        labelFn: (_s, c) => (she(STAR(c)) ? `Petition the governor to free ${STAR(c).name} from the stage.` : `Have ${STAR(c).name} to dinner once, and send him away with a present.`),
        hint: (s, c) => (she(STAR(c))
          ? `Oratory check ${pct(scaenaOdds(s, 'release'))}: she is struck from the theatre's roll and goes to be baptised (the Christians' regard ${sgn(RELEASE.church)}, dignitas ${sgn(RELEASE.dig)}); otherwise the governor will not hear of it (influence ${sgn(RELEASE.fail)})`
          : `−${fmt(GIFT)} denarii; popularity ${sgn(DINE.pop)}`),
        blocked: (s, c) => (!she(STAR(c)) && s.player.money < GIFT ? `You need ${fmt(GIFT)} denarii` : null),
        effect: (s, c) => {
          const st = STAR(c);
          if (she(st)) {
            if (chance(s, scaenaOdds(s, 'release'))) return fx.join(`The governor signs. ${st.name} is struck from the roll of the theatre and goes to the bishop to be baptised, and the city has one actress fewer`, favour(s, RELEASE.church), fx.dignitas(s, RELEASE.dig));
            return fx.join('The governor reminds you that the city must have its shows, and that the law is the emperor\'s, not yours', fx.influence(s, RELEASE.fail));
          }
          return fx.join(`${st.name} ${st.art === 'pantomime' ? 'dances' : 'recites'} for your guests after dinner, and leaves with a silver cup. Word gets about that you know talent when you see it`, fx.money(s, -GIFT), fx.popularity(s, DINE.pop));
        } },
      { label: 'Have the porter say you are not at home.',
        hint: (s, c) => { const pr = lover(s, STAR(c)); return `Dignitas ${sgn(SNUB.dig)}; popularity ${sgn(SNUB.pop)}${pr ? `; ${poss(shortName(pr))} opinion ${sgn(SNUB.loved)}` : ''}`; },
        effect: (s, c) => {
          const st = STAR(c); const pr = lover(s, st);
          if (pr) addOpinion(pr, SNUB.loved, `you turned ${st.name} away`);
          return fx.join(`${st.name} waits an hour in the street, and goes away. ${player(s).senator ? 'The old men of the Senate approve' : 'The old men on the steps approve'}; ${his(st)} fans do not`, fx.dignitas(s, SNUB.dig), fx.popularity(s, SNUB.pop), pr ? `${poss(shortName(pr))} opinion ${sgn(SNUB.loved)}` : '');
        } },
    ],
  },
  scaena_riot: {
    id: 'scaena_riot', image: '🪑', title: (_s, c) => (role(c) === 'magistrate' ? 'A Riot at Your Games' : `${poss(String(c.a ?? 'your dancer'))} Fans Riot`),
    valid: (s, c) => atLeisure(s) && !banNow(s) && (role(c) === 'magistrate' ? presiding(s) : protege(s)?.id === String(c.star)),
    text: (s, c) => riotText(s, c),
    options: [
      { label: 'Send in the soldiers.', labelFn: (_s, c) => (role(c) === 'magistrate' ? 'Send in the soldiers on guard at the theatre.' : `Pay his claque ${fmt(CLAQUE)} denarii to sit down and keep quiet.`),
        hint: (s, c) => (role(c) === 'magistrate'
          ? `Martial check ${pct(scaenaOdds(s, 'quell'))}: order without blood (dignitas ${sgn(RIOT.quellDig)}, popularity ${sgn(RIOT.quellPop)}); otherwise men die on the benches (dignitas ${sgn(RIOT.bloodDig)}, popularity ${sgn(RIOT.bloodPop)})`
          : `−${fmt(CLAQUE)} denarii; dignitas ${sgn(CLAQ.payDig)}`),
        blocked: (s, c) => (role(c) === 'patron' && s.player.money < CLAQUE ? `You need ${fmt(CLAQUE)} denarii` : null),
        effect: (s, c) => {
          if (role(c) === 'patron') return fx.join(`Your steward finds the claque's leader under the stage and pays him off. The long-haired young men sit down, still chanting, but only ${poss(String(c.a))} name`, fx.money(s, -CLAQUE), fx.dignitas(s, CLAQ.payDig));
          if (chance(s, scaenaOdds(s, 'quell'))) return fx.join('The soldiers go up the gangways in a solid block, and the fighting stops before anyone is killed', fx.dignitas(s, RIOT.quellDig), fx.popularity(s, RIOT.quellPop));
          return fx.join('The soldiers go in with clubs and the crowd turns on them; when it is over, men lie dead on the benches, and a soldier with them', fx.dignitas(s, RIOT.bloodDig), fx.popularity(s, RIOT.bloodPop));
        } },
      { label: 'Flog the ringleaders.', labelFn: (_s, c) => (role(c) === 'magistrate' ? 'Have the ringleaders flogged, and bar both dancers from your games.' : 'Let them chant your name.'),
        hint: (s, c) => (role(c) === 'magistrate'
          ? `Dignitas ${sgn(RIOT.flogDig)}; popularity ${sgn(RIOT.flogPop)}; standing with the ${optName(s)} ${sgn(RIOT.flogOpt)}`
          : `Popularity ${sgn(CLAQ.chantPop)}; ${pct(scaenaOdds(s, 'blood'))} men are killed and the Senate blames you (dignitas ${sgn(CLAQ.bloodDig)}, standing with the ${optName(s)} ${sgn(CLAQ.bloodOpt)})`),
        effect: (s, c) => {
          if (role(c) === 'magistrate') return fx.join(`The ringleaders of both sides are flogged at the stage door, and neither ${String(c.a)} nor ${String(c.b)} will dance at your games again. The upper tiers whistle at you for the rest of the day`, fx.dignitas(s, RIOT.flogDig), fx.popularity(s, RIOT.flogPop), fx.standing(s, 'optimates', RIOT.flogOpt));
          const blood = chance(s, scaenaOdds(s, 'blood'));
          return fx.join(`Your name goes round the theatre with ${poss(String(c.a))}, louder and louder, and the young men fight under it`, fx.popularity(s, CLAQ.chantPop),
            blood ? fx.join('Two men are trampled to death on the gangways. In the Curia next day nobody says your name, and everybody means it', fx.dignitas(s, CLAQ.bloodDig), fx.standing(s, 'optimates', CLAQ.bloodOpt)) : '');
        } },
      { label: 'Let it be.', labelFn: (_s, c) => (role(c) === 'magistrate' ? 'Let them fight it out, and keep your seat.' : `Let ${String(c.a ?? 'him')} go: no man of rank keeps a dancer's quarrel.`),
        hint: (_s, c) => (role(c) === 'magistrate'
          ? `Popularity ${sgn(RIOT.letPop)}; dignitas ${sgn(RIOT.letDig)}; unrest in the city ${sgn(RIOT.letUnrest)}`
          : `Popularity ${sgn(CLAQ.dropPop)}; dignitas ${sgn(CLAQ.dropDig)}; he is no longer your dancer`),
        effect: (s, c) => {
          if (role(c) === 'magistrate') { adjustWorld(s, 'plebUnrest', RIOT.letUnrest); return fx.join('You sit through it like a man watching rain. The crowd loves a president who lets it have its quarrel; the Senate does not', fx.popularity(s, RIOT.letPop), fx.dignitas(s, RIOT.letDig), `unrest in the city ${sgn(RIOT.letUnrest)}`); }
          letGo(s);
          return fx.join(`You let it be known that you have no more to do with ${String(c.a)} or his fans. They tear your name off the walls of the theatre district`, fx.popularity(s, CLAQ.dropPop), fx.dignitas(s, CLAQ.dropDig));
        } },
    ],
  },
  scaena_ban: {
    id: 'scaena_ban', image: '🚢', title: (_s, c) => (fallen(c) ? `${STAR(c).name} Is Dead` : `${STAR(c).name} Must Leave Italy`),
    valid: (s, c) => atLeisure(s) && protege(s)?.id === String(c.star),
    text: (s, c) => banText(s, c),
    options: [
      { label: 'Hide him on your land in the hills.', labelFn: (_s, c) => (fallen(c) ? 'Go and lay flowers where he died.' : `Hide ${STAR(c).name} on your land in the hills.`),
        hint: (s, c) => (fallen(c)
          ? `Popularity ${sgn(FLOWERS.pop)}; ${pct(scaenaOdds(s, 'flowers'))} ${poss(emperorName(s))} men take your name (${poss(emperorName(s))} opinion ${sgn(FLOWERS.seenOp)}, dignitas ${sgn(FLOWERS.seenDig)})`
          : `${pct(scaenaOdds(s, 'hide'))} he is found (dignitas ${sgn(HIDE.foundDig)}, ${poss(emperorName(s))} opinion ${sgn(HIDE.foundOp)}, and he is put on a ship); otherwise he stays your dancer, and his fans hear who kept him (popularity ${sgn(HIDE.pop)})`),
        effect: (s, c) => {
          const st = STAR(c); const pr = reigningPrinceps(s);
          if (fallen(c)) {
            letGo(s);
            const seen = chance(s, scaenaOdds(s, 'flowers'));
            if (seen && pr) addOpinion(pr, FLOWERS.seenOp, `you laid flowers for ${st.name}`);
            return fx.join(`You lay a wreath where ${st.name} died, in front of everyone`, fx.popularity(s, FLOWERS.pop),
              seen ? fx.join('One of Caesar\'s men writes down your name', pr ? `${poss(shortName(pr))} opinion ${sgn(FLOWERS.seenOp)}` : '', fx.dignitas(s, FLOWERS.seenDig)) : '');
          }
          if (chance(s, scaenaOdds(s, 'hide'))) {
            letGo(s);
            if (pr) addOpinion(pr, HIDE.foundOp, 'you hid a banished dancer');
            return fx.join(`A neighbour talks. Soldiers come up the valley at dawn, and ${st.name} goes down to the coast in chains`, fx.dignitas(s, HIDE.foundDig), pr ? `${poss(shortName(pr))} opinion ${sgn(HIDE.foundOp)}` : '');
          }
          return fx.join(`${st.name} waits out the ban among your vines, dancing for your guests behind closed doors; in the city his fans hear who kept him`, fx.popularity(s, HIDE.pop));
        } },
      { label: 'Pay his passage to Alexandria, and an allowance.', labelFn: (_s, c) => (fallen(c) ? `Pay quietly for ${poss(STAR(c).name)} tomb.` : `Pay ${poss(STAR(c).name)} passage to Alexandria, and an allowance.`),
        hint: (_s, c) => (fallen(c) ? `−${fmt(TOMB)} denarii; popularity ${sgn(FLOWERS.tombPop)}` : `−${fmt(PASSAGE)} denarii; he stays your dancer, and will come back when the ban is lifted`),
        blocked: (s, c) => { const cost = fallen(c) ? TOMB : PASSAGE; return s.player.money < cost ? `You need ${fmt(cost)} denarii` : null; },
        effect: (s, c) => {
          const st = STAR(c);
          if (fallen(c)) { letGo(s); return fx.join('A tomb of good marble goes up on the Flaminian Way, paid for by a friend who does not give his name. The theatre people know whose it is', fx.money(s, -TOMB), fx.popularity(s, FLOWERS.tombPop)); }
          return fx.join(`${st.name} sails for Alexandria with your letter of credit. He will dance for the Greeks until Italy wants him back`, fx.money(s, -PASSAGE));
        } },
      { label: 'Shut your door on him.', labelFn: (_s, c) => (fallen(c) ? 'Stay at home, and say nothing.' : 'Shut your door on him.'),
        hint: (_s, c) => (fallen(c) ? `Stress ${sgn(FLOWERS.homeStress)}` : `Dignitas ${sgn(SHUT.dig)}; popularity ${sgn(SHUT.pop)}; he is no longer your dancer`),
        effect: (s, c) => {
          const st = STAR(c);
          letGo(s);
          if (fallen(c)) return fx.join('You stay indoors for three days and see no one. The flowers in the street wither, and so does the talk of you and him', fx.stress(s, FLOWERS.homeStress));
          return fx.join(`Your porter tells ${st.name} you are not at home, and he goes out of the gate into the dark. Nobody in the Curia can say you kept a banished man`, fx.dignitas(s, SHUT.dig), fx.popularity(s, SHUT.pop));
        } },
    ],
  },
  scaena_son: {
    id: 'scaena_son', image: '🎭', title: (s, c) => `${boyName(s, c)} Wants to Dance`,
    valid: (s, c) => { const p = boy(s, c); return !!p?.alive && !p.exiled && atLeisure(s); },
    text: (s, c) => {
      const p = boy(s, c);
      const law = 'The law says no. A decree of the Senate of AD 19 forbids the sons, grandsons and great-grandsons of senators, and the sons of knights, to appear on the stage or in the arena.';
      const tail = neroLoves(s)
        ? ' But Caesar himself sings to the lyre on the stage, and at his Juvenalia men of the oldest houses danced and sang before the whole city. Nobody was prosecuted, and Caesar was delighted.'
        : ' Tiberius sent into exile the young men who tried to get round it. A player is infamis: no office, no seat among the knights, no pleading for others. Your son would be one, and yours would be the house that bred a dancer.';
      return `${p ? `${shortName(p)}, ${age(s, p)},` : 'Your son'} has been slipping off to the theatre for a year, and to the house of a dancing-master on the Aventine. Now he stands in front of you, white-faced and determined, and says he wants to dance in public: masked, to the flutes, before the whole city.\n\n${law}${tail}`;
    },
    options: [
      { label: 'Forbid it.', hint: (s, c) => `${poss(boyName(s, c))} opinion ${sgn(SON.forbid)}; stress ${sgn(SON.forbidStress)}`,
        effect: (s, c) => { const p = boy(s, c); if (p) addOpinion(p, SON.forbid, 'you forbade him the stage'); return fx.join(`${boyName(s, c)} hears you out in silence and goes to his room. The dancing-master on the Aventine is paid to forget him`, `${poss(boyName(s, c))} opinion ${sgn(SON.forbid)}`, fx.stress(s, SON.forbidStress)); } },
      { label: 'Let him dance.',
        hint: (s, c) => {
          const n = boyName(s, c);
          if (neroLoves(s)) return `${poss(emperorName(s))} opinion ${sgn(SON.neroOp)}; ${poss(n)} opinion ${sgn(SON.let)}; popularity ${sgn(SON.neroPop)}; dignitas ${sgn(SON.neroDig)} (the old houses sneer)`;
          const pr = reigningPrinceps(s);
          return `${poss(n)} opinion ${sgn(SON.let)}; dignitas ${sgn(SON.dig)}; standing with the ${optName(s)} ${sgn(SON.opt)}; ${pct(scaenaOdds(s, 'accuser'))} an accuser takes the decree to the Senate (dignitas ${sgn(SON.accDig)}${pr ? `, ${poss(shortName(pr))} opinion ${sgn(SON.accOp)}` : ''})`;
        },
        effect: (s, c) => {
          const p = boy(s, c); const n = boyName(s, c); const pr = reigningPrinceps(s);
          if (p) addOpinion(p, SON.let, 'you let him dance');
          if (neroLoves(s) && pr) {
            addOpinion(pr, SON.neroOp, 'your son danced at his games');
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${p ? shortName(p) : n} danced on the stage at Nero's games.`);
            return fx.join(`${n} dances at Caesar's games, and Nero embraces him afterwards before the whole theatre`, `${poss(n)} opinion ${sgn(SON.let)}`, `${poss(shortName(pr))} opinion ${sgn(SON.neroOp)}`, fx.popularity(s, SON.neroPop), fx.dignitas(s, SON.neroDig));
          }
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${p ? shortName(p) : n} danced on the public stage, against the decree of the Senate.`);
          const accused = chance(s, scaenaOdds(s, 'accuser'));
          if (accused && pr) addOpinion(pr, SON.accOp, 'your son broke the decree on the stage');
          return fx.join(`${n} dances, masked, and dances well; the house rises for him, and by evening every senator in Rome knows whose son was under the mask`, `${poss(n)} opinion ${sgn(SON.let)}`,
            fx.dignitas(s, SON.dig), fx.standing(s, 'optimates', SON.opt),
            accused ? fx.join('An accuser reads the decree aloud in the Senate, clause by clause, looking at you', fx.dignitas(s, SON.accDig), pr ? `${poss(shortName(pr))} opinion ${sgn(SON.accOp)}` : '') : '');
        } },
      { label: 'Send him to Athens, where dancing is no disgrace.',
        hint: (s, c) => `−${fmt(ATHENS)} denarii; ${poss(boyName(s, c))} learning +1, opinion ${sgn(SON.athensOp)}${s.sflags.athensSon ? '' : '; his letters will come home'}`,
        blocked: (s) => (s.player.money < ATHENS ? `You need ${fmt(ATHENS)} denarii` : null),
        effect: (s, c) => {
          const p = boy(s, c); const n = boyName(s, c);
          const letters = !!p && !s.sflags.athensSon;
          if (p) { p.stats.learning = clamp(p.stats.learning + 1, 0, 25); addOpinion(p, SON.athensOp, 'you sent him to Athens'); }
          if (p && letters) startAthens(s, p); // letters home follow (engine/athens.ts)
          return fx.join(`${n} sails for Athens, where young men dance at the festivals of Dionysus and nobody thinks the worse of them. He promises to study as well`, fx.money(s, -ATHENS), `${poss(n)} learning +1, opinion ${sgn(SON.athensOp)}`, letters ? 'His letters will come home' : '');
        } },
    ],
  },
  scaena_stage: {
    id: 'scaena_stage', image: '🎶', title: () => 'The Princeps on the Stage',
    valid: (s) => isPrinceps(s) && atLeisure(s),
    text: (s) => `Your singing-master, a Greek who has trained the voices of kings, says you are ready. For months you have done as the masters prescribe: lain on your back with a plate of lead on your chest, gone without fruit, taken purges for the voice. At Naples, a Greek city, they hold games in the Greek way, where a man may sing to the lyre before judges and nobody thinks it a disgrace. In Rome you could give games in your own name and sing in the theatre of Pompey before forty thousand.\n\nThe people would adore it. The Senate would sit in the front rows and applaud, and hate you.${s.year > 68 ? ' Nero sang at Naples, and four years later the Senate declared him a public enemy.' : ''}`,
    options: [
      { label: 'Sing at Naples, among the Greeks.',
        hint: (s) => `Oratory check ${pct(scaenaOdds(s, 'naples'))}: the Greeks applaud (popularity ${sgn(STAGE.naples.pop)}, the Senate's favour ${sgn(STAGE.naples.sen)}); otherwise your voice fails you on the stage (popularity ${sgn(STAGE.naples.badPop)}, the Senate's favour ${sgn(STAGE.naples.badSen)}, dignitas ${sgn(STAGE.naples.badDig)})`,
        effect: (s) => sing(s, 'naples') },
      { label: 'Sing in Rome, at games in your own name.',
        hint: (s) => `Oratory check ${pct(scaenaOdds(s, 'rome'))}: the city roars for you (popularity ${sgn(STAGE.rome.pop)}, the Senate's favour ${sgn(STAGE.rome.sen)}); otherwise your voice cracks before forty thousand (popularity ${sgn(STAGE.rome.badPop)}, the Senate's favour ${sgn(STAGE.rome.badSen)}, dignitas ${sgn(STAGE.rome.badDig)})`,
        effect: (s) => sing(s, 'rome') },
      { label: 'Refuse. The Princeps does not perform.', hint: () => `The Senate's favour ${sgn(STAGE.refuse)}`,
        effect: (s) => fx.join('You pay the singing-master and send him home to Greece. The Senate hears of it, and is grateful', senate(s, STAGE.refuse)) },
    ],
  },
  scaena_laberius: {
    id: 'scaena_laberius', image: '🎭', title: () => 'Caesar Asks a Favour',
    valid: (s, c) => !!caesarOf(s, c) && !player(s).senator && atLeisure(s),
    text: () => `Caesar's games for his triumphs: feasting for the whole people, a sea-fight on a lake dug in the Campus, beast hunts, plays in every quarter of the city in every language. A freedman of the dictator comes to your house with a request. Caesar wants Roman knights on the stage: old Decimus Laberius, who writes the mimes, has been asked to act in one of his own against Publilius the Syrian, and has not dared to refuse. Now Caesar asks you, who turn a neat verse yourself, to do the same.\n\nHe will pay ${fmt(CAESAR_PAYS * 4)} sesterces, and give you back your gold ring afterwards, for a knight who appears on the stage loses his seat among the knights. A request from the master of the world is a command, and everyone knows what a refusal looks like.`,
    options: [
      { label: 'Act, and play it as he wants.', hint: () => `+${fmt(CAESAR_PAYS)} denarii (${fmt(CAESAR_PAYS * 4)} sesterces); Caesar's opinion ${sgn(LABERIUS.straightOp)}; dignitas ${sgn(LABERIUS.straightDig)}`,
        effect: (s, c) => {
          const cz = caesarOf(s, c);
          if (cz) addOpinion(cz, LABERIUS.straightOp, 'you acted at his games');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))}, a Roman knight, acted in a mime at Caesar's games.`);
          return fx.join('You play the fool in a mask before the whole city, and Caesar laughs. Afterwards he hands you the gold ring himself, and you walk from the stage to your seat among the knights, who do not make room for you', fx.money(s, CAESAR_PAYS), `Caesar's opinion ${sgn(LABERIUS.straightOp)}`, fx.dignitas(s, LABERIUS.straightDig));
        } },
      { label: 'Act, and give them a prologue they will remember.', hint: (s) => `+${fmt(CAESAR_PAYS)} denarii; popularity ${sgn(LABERIUS.barbPop)}; standing with the ${optName(s)} ${sgn(LABERIUS.barbOpt)}; dignitas ${sgn(LABERIUS.barbDig)}; Caesar's opinion ${sgn(LABERIUS.barbOp)}`,
        effect: (s, c) => {
          const cz = caesarOf(s, c);
          if (cz) addOpinion(cz, LABERIUS.barbOp, 'your prologue at his games');
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))}, a Roman knight, acted in a mime at Caesar's games, and told the theatre that Rome was losing her liberty.`);
          return fx.join('"I left my house this morning a Roman knight," you begin, "and I shall go home a mime." Then: "Romans, we are losing our liberty," and "He whom many fear must fear many." Forty thousand heads turn to look at Caesar. He gives the prize to the Syrian, and pays you all the same', fx.money(s, CAESAR_PAYS), fx.popularity(s, LABERIUS.barbPop), fx.standing(s, 'optimates', LABERIUS.barbOpt), fx.dignitas(s, LABERIUS.barbDig), `Caesar's opinion ${sgn(LABERIUS.barbOp)}`);
        } },
      { label: 'Refuse him.', hint: () => `Caesar's opinion ${sgn(LABERIUS.refuseOp)}; dignitas ${sgn(LABERIUS.refuseDig)}; stress ${sgn(LABERIUS.refuseStress)}`,
        effect: (s, c) => {
          const cz = caesarOf(s, c);
          if (cz) addOpinion(cz, LABERIUS.refuseOp, 'you would not act at his games');
          return fx.join('You send back word that a Roman knight does not go on the stage, not even for Caesar. The old senators shake your hand in the Forum, quietly. Caesar says nothing at all, and remembers', `Caesar's opinion ${sgn(LABERIUS.refuseOp)}`, fx.dignitas(s, LABERIUS.refuseDig), fx.stress(s, LABERIUS.refuseStress));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
