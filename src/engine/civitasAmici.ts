// A friend abroad asks for the citizenship (Round 512). Rome took in the men of the world beyond Italy one by one, and
// a Roman friend was how a man got in:
//  - In the Republic a general in the field gave it for service. Marius made two cohorts of Camerinum citizens on the
//    field and said the din of arms had drowned the laws (Plutarch, Marius 28.2; Valerius Maximus 5.2.8). Pompeius
//    Strabo made the Spanish horsemen of the turma Salluitana citizens at Asculum in 89 BC (ILS 8888), and his son gave
//    it to Theophanes of Mytilene and, under the lex Gellia Cornelia of 72 BC, to Balbus of Gades.
//  - A grant could be challenged in the courts. Balbus was accused in 56 BC and acquitted, with Cicero, Pompey and
//    Crassus speaking for him (Cicero, For Balbus). Archias was accused in 62 BC under the lex Papia of 65 BC, which
//    drove from Rome the foreigners who passed for citizens (Cicero, For Archias 10).
//  - Under the emperors only Caesar made a citizen, and a senator's letter was how most men asked. Pliny asked Trajan
//    for his physician Harpocras and for others (Pliny, Letters 10.5–7, 10.10–11). A governor's letter won it for the
//    family of Julianus, chief of the Zegrenses, from Marcus Aurelius and Lucius Verus (the Banasa tablet, AE 1971, 534).
//  - The new citizen took the name of the man who made him one: Cn. Pompeius Theophanes, L. Cornelius Balbus, and
//    under Claudius a crowd of Tiberii Claudii. Under Claudius the freedmen of the Palace sold it, dear at first and
//    then for broken glass (Dio 60.17.5–7; Acts 22.28).
//  - In AD 212 Caracalla made every free man of the empire a citizen (Dio 78.9.5; engine/edicts.ts), and the asking ended.
// The scene comes to a senator, or to a man in command, from a man of a friendly people whose regard for the house is
// warm. Each man asks once. The answer is his record's (engine/exteri.ts) and the house's clients'.
import { imperialNames } from './factionNames';
import type { Exterus, GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, footingIn } from '../data/powers';
import { atWarWithRome, foreignOf, powersNow } from './foreignState';
import { civisKey, civisName, exterKey, isWoman, moveRegard, noteExterus, regardOf } from './exteri';
import { hostTown } from './hospites';
import { reigningPrinceps } from './court';
import { absMonth } from './courts';
import { player, shortName, yearLabel } from './util';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

/** The numbers of the scene: his regard for a request granted, for the trying, for a refusal; the house's clients; his
 *  people's regard; the odds and costs; the regard a man needs before he asks; how often the house is asked. */
export const CIV = {
  regard: 25, granted: 20, tried: 3, refused: -5, clients: 1, people: 3,
  houseDc: 14, letterBase: 0.35, letterOpinion: 1 / 150, letterMin: 0.1, letterMax: 0.85,
  price: 5000, challenge: 0.35, advocate: 3000, advocateOdds: 0.7, courtDc: 13,
  wonDig: 2, wonRegard: 10, lostDig: -2, lostRegard: -5, droppedRegard: -20, droppedDig: -1,
  monthly: 1 / 48, gap: 72, from: -125, to: 211,
} as const;

const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const ASKERS = new Set<Exterus['role']>(['friend', 'go', 'guest', 'envoy', 'met', 'boy']);
const FRIENDLY = new Set(['ally', 'client', 'friend']);
const key = civisKey;

/** What became of his asking: undefined if he never asked; 'asked' if he was refused or nothing came of it; the Roman
 *  name he took if he is a citizen; 'lost' if the courts took it from him. */
export const civisOf = (s: GameState, x: Exterus): string | undefined => s.sflags[key(x)];
/** He is a Roman citizen by your house's doing. */
export const isCivis = (s: GameState, x: Exterus): boolean => !!civisName(s, x);

const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id) && !s.foreign?.[id]?.gone;
/** The men abroad who may ask: alive, at home, grown, of a people at peace and friendly with Rome, warm to your house,
 *  and never asked before. Kings, princes and hostages do not ask: a crown is not given for a name. */
export function civAskers(s: GameState): Exterus[] {
  return Object.values(s.exteri ?? {}).filter((x) => {
    const d = POWER_DEFS[x.power];
    return !!d && ASKERS.has(x.role) && !x.at && !isWoman(x) && civisOf(s, x) === undefined
      && (x.born === undefined || s.year - x.born >= 20)
      && stands(s, x.power) && !atWarWithRome(s, x.power) && FRIENDLY.has(footingIn(d, s.year))
      && regardOf(s, x) >= CIV.regard;
  }).sort((a, b) => regardOf(s, b) - regardOf(s, a) || a.since - b.since);
}

/** Who makes a citizen this year: 'caesar' (a reigning Caesar), 'me' (the head of the house is Caesar), 'rome' (the
 *  Republic: the people by a law, or a general in the field), or none (no Caesar alive, or after AD 211). */
export function grantor(s: GameState): 'caesar' | 'me' | 'rome' | undefined {
  if (s.year < CIV.from || s.year > CIV.to) return undefined;
  if (!imperialNames(s)) return 'rome';
  if (s.princepsId === s.playerId) return 'me';
  return reigningPrinceps(s) ? 'caesar' : undefined;
}

/** The name he takes: the praenomen and nomen of the man who made him a citizen, and his own name after them. */
export function romanName(s: GameState, x: Exterus, by: 'caesar' | 'me' | 'rome'): string {
  const g = by === 'caesar' ? reigningPrinceps(s)! : player(s);
  return `${g.praenomen} ${g.nomen} ${x.name}`;
}

const recOf = (s: GameState, c: Ctx): Exterus | undefined => s.exteri?.[String(c.k)];
/** "He becomes Marcus Tullius Gauda", or, before the scene knows him, "He becomes a citizen". */
const becomes = (s: GameState, c: Ctx, by: 'caesar' | 'me' | 'rome'): string => {
  const x = recOf(s, c);
  return `He becomes ${x && (by !== 'caesar' || reigningPrinceps(s)) ? romanName(s, x, by) : 'a Roman citizen'}`;
};
const gains = `his regard ${sg(CIV.granted)}, +${CIV.clients} Clients, his people's regard +${CIV.people}`;
const people = (x: Exterus) => POWER_DEFS[x.power]?.people ?? 'a people beyond the frontier';
/** "the Numidians' regard", "Pergamon's regard". */
const theirs = (x: Exterus) => { const p = POWER_DEFS[x.power]?.people ?? 'his people'; return `${p.charAt(0).toUpperCase()}${p.slice(1)}${p.endsWith('s') ? '\'' : '\'s'}`; };
const commanding = (s: GameState) => !!s.player.command;
const claudius = (s: GameState) => reigningPrinceps(s)?.hist === 'claudius_e';
/** The house of the Caesars, whose name was a family name until Vespasian's line took it as a title (R524, consultant
 *  review 38 L13). */
const JULII = new Set(['octavian', 'tiberius_c', 'caligula', 'claudius_e', 'nero_f']);
/** Is the man who makes citizens called Caesar? Any emperor from AD 69, and a man of the Caesars' house before that; a
 *  First Citizen of another house before AD 69 (a game's history may give Rome one in 66 BC) goes by his own name. */
const isCaesar = (s: GameState, pr: Person | undefined): boolean => !pr || s.year >= 69 || JULII.has(pr.hist ?? '') || pr.cognomen === 'Caesar' || (pr.praenomen === 'Nero' && pr.nomen === 'Claudius');
/** The ruler as the letters name him: Caesar, or a First Citizen of another house by his own name. */
const ruler = (s: GameState): string => { const pr = reigningPrinceps(s); return isCaesar(s, pr) ? 'Caesar' : shortName(pr!); };
const caesarOdds = (s: GameState): number => {
  const pr = reigningPrinceps(s);
  return clamp(CIV.letterBase + (pr?.opinion ?? 0) * CIV.letterOpinion, CIV.letterMin, CIV.letterMax);
};

/** He is a citizen: his name, his regard, your clients, his people's regard, his record and the house's chronicle. */
function makeCivis(s: GameState, x: Exterus, roman: string): string {
  s.sflags[key(x)] = roman;
  const d = moveRegard(s, x, CIV.granted);
  noteExterus(s, x, `became a Roman citizen at your house's request: ${roman}`, { regard: false });
  const f = foreignOf(s, x.power);
  const before = f.you ?? 0;
  f.you = clamp(before + CIV.people, -100, 100);
  const pc = player(s);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${x.name}, of ${people(x)}, became a Roman citizen, ${roman}, at the request of ${shortName(pc)}.`);
  return fx.join(`${x.name} is ${roman} now, a Roman citizen and your client. He writes that he will teach his sons the name`, `his regard for you ${sg(d)}`, fx.clients(s, CIV.clients), `${theirs(x)} regard for you ${sg(f.you - before)}`);
}
/** It came to nothing: he knows you tried. */
function tried(s: GameState, x: Exterus, why: string): string {
  s.sflags[key(x)] = 'asked';
  return fx.join(why, `${x.name}'s regard for you ${sg(moveRegard(s, x, CIV.tried))}: he knows you tried`);
}

const ASK: EventDef = {
  id: 'civ_ask', image: '📜', title: (s, c) => `${recOf(s, c)?.name ?? 'A Friend'} Asks to Be a Roman`,
  valid: (s, c) => { const x = recOf(s, c); return !!x && !x.at && civisOf(s, x) === undefined && !!grantor(s) && stands(s, x.power) && !atWarWithRome(s, x.power); },
  text: (s, c) => {
    const x = recOf(s, c)!;
    const g = grantor(s);
    const town = hostTown(x.power, x.name, s.year);
    const pr = reigningPrinceps(s);
    const how = g === 'me'
      ? `You are ${isCaesar(s, player(s)) ? 'Caesar' : 'the First Citizen'}. A word from you, and a clerk writes his name on the bronze.`
      : g === 'caesar'
        ? (isCaesar(s, pr)
          ? `Only Caesar makes a citizen now, and most men get it by a letter from a senator Caesar trusts.${claudius(s) ? ' Under this Caesar the freedmen of the Palace sell it too, and everyone knows the price.' : ''}`
          : `Only the First Citizen, ${pr ? shortName(pr) : 'the man who rules Rome'}, makes a citizen now, and most men get it by a letter from a senator he trusts.`)
        : commanding(s)
          ? 'You hold a command, and a general in the field may give the citizenship to a man who has served Rome. Your enemies may ask the courts by what law.'
          : 'In the Republic the people make a citizen by a law, or a general in the field does it for service. A senator can carry it in the House and before the people.';
    return `A letter comes from ${town}. ${x.name}, of ${people(x)}, has been your house's friend since ${yearLabel(x.since)}. He has served Rome's friends all his life, he writes, and he would like to die a Roman. Will you win him the citizenship?\n\n${how}`;
  },
  options: [
    {
      label: 'Make him a citizen yourself.',
      hint: (s, c) => `${becomes(s, c, grantor(s) === 'me' ? 'me' : 'rome')}: ${gains}${grantor(s) === 'me' ? '' : `; a ${pct(CIV.challenge)} chance your enemies challenge it in the courts within three years`}`,
      hidden: (s) => !(grantor(s) === 'me' || (grantor(s) === 'rome' && commanding(s))),
      blocked: (s) => (grantor(s) === 'me' || (grantor(s) === 'rome' && commanding(s)) ? null : `Only ${grantor(s) === 'caesar' ? ruler(s) : 'Caesar'}, or a general in the field, can.`),
      effect: (s, c) => {
        const x = recOf(s, c)!;
        const by = grantor(s) === 'me' ? 'me' : 'rome';
        const out = makeCivis(s, x, romanName(s, x, by));
        // the Republic's grant can be questioned in the courts (Balbus, 56 BC): the scene comes in one to three years
        if (by === 'rome' && chance(s, CIV.challenge)) s.sflags.civDue = `${absMonth(s) + randInt(s, 12, 36)}|${String(c.k)}`;
        return out;
      },
    },
    {
      label: 'Carry it in the House and before the people.',
      hint: (s, c) => `Oratory check: ${pct(fx.checkChance(s, 'oratory', CIV.houseDc))}. ${becomes(s, c, 'rome')}: ${gains}. If the people vote it down: Dignitas −1, his regard ${sg(CIV.tried)}`,
      hidden: (s) => grantor(s) !== 'rome' || commanding(s),
      blocked: (s) => (grantor(s) !== 'rome' || commanding(s) ? 'Only in the Republic, and not from a command.' : !player(s).senator ? 'Only a senator can bring it to the House.' : !s.player.inRome ? 'You are away from Rome.' : null),
      effect: (s, c) => {
        const x = recOf(s, c)!;
        if (chance(s, fx.checkChance(s, 'oratory', CIV.houseDc))) return fx.join('The House sends it to the people, and the tribes vote him in without a murmur', makeCivis(s, x, romanName(s, x, 'rome')));
        return fx.join(tried(s, x, 'A tribune talks of foreigners stealing the vote, and the tribes vote it down'), fx.dignitas(s, -1));
      },
    },
    {
      label: 'Write to Caesar for him.',
      labelFn: (s) => `Write to ${ruler(s)} for him.`,
      hint: (s, c) => `${pct(caesarOdds(s))} (${ruler(s)}'s opinion of you ${reigningPrinceps(s)?.opinion ?? 0}): ${becomes(s, c, 'caesar').replace(/^He/, 'he')}; ${gains}. If no answer comes, his regard ${sg(CIV.tried)}`,
      hidden: (s) => grantor(s) !== 'caesar',
      blocked: (s) => (grantor(s) === 'caesar' ? null : 'Only while a Caesar reigns.'),
      effect: (s, c) => {
        const x = recOf(s, c)!;
        if (chance(s, caesarOdds(s))) return fx.join(`${ruler(s)}'s answer comes in a month, two lines in a secretary's hand: granted`, makeCivis(s, x, romanName(s, x, 'caesar')));
        return tried(s, x, `No answer comes from ${isCaesar(s, reigningPrinceps(s)) ? 'the Palace' : 'his house'}. ${ruler(s)} has a thousand letters, and yours was not the one he read`);
      },
    },
    {
      label: 'Pay the freedmen of the Palace for it.',
      hint: (s, c) => `−${den(CIV.price)}, and it is certain: ${becomes(s, c, 'caesar').replace(/^He/, 'he')}; ${gains}`,
      hidden: (s) => !claudius(s),
      blocked: (s) => (!claudius(s) ? 'Only under Claudius, whose freedmen sold it.' : s.player.money < CIV.price ? `Needs ${den(CIV.price)}.` : null),
      effect: (s, c) => {
        const x = recOf(s, c)!;
        return fx.join('A freedman of the Palace counts the money without looking at it, and the name is on the bronze in a week', fx.money(s, -CIV.price), makeCivis(s, x, romanName(s, x, 'caesar')));
      },
    },
    {
      label: 'Tell him it is not yours to give.',
      labelFn: (s) => (grantor(s) === 'me' ? 'Tell him no: the name of Roman is not given for friendship.' : 'Tell him it is not yours to give.'),
      hint: (s, c) => `${recOf(s, c)?.name ?? 'His'}'s regard for you ${sg(CIV.refused)}`,
      effect: (s, c) => {
        const x = recOf(s, c)!;
        s.sflags[key(x)] = 'asked';
        return `You write kindly and promise nothing. ${x.name}'s regard for you ${sg(moveRegard(s, x, CIV.refused))}`;
      },
    },
  ],
};

/** The grant questioned in the courts (Republic only): the accuser, the day, and what the court decides. */
const CHALLENGE: EventDef = {
  id: 'civ_challenge', image: '⚖', title: (_s, c) => `${String(c.roman || 'Your Friend')} in the Dock`,
  valid: (s, c) => { const x = recOf(s, c); return !!x && x.at !== 'dead' && x.at !== 'gone' && isCivis(s, x) && !imperialNames(s); },
  text: (s, c) => {
    const x = recOf(s, c)!;
    const papia = s.year >= -65 ? ' Since the lex Papia the courts have been clearing Rome of foreigners who pass for citizens, and juries are quick to believe it.' : '';
    return `Your enemies have found a man to accuse ${String(c.roman)}. The citizenship you gave ${x.name} in the field was never lawful, the accuser says: no law gave you the power to make citizens.${papia}\n\n${x.name} has come to Rome to answer it, and he looks to you.`;
  },
  options: [
    {
      label: 'Speak for him yourself.',
      hint: (s) => `Oratory check: ${pct(fx.checkChance(s, 'oratory', CIV.courtDc))}. Acquitted: Dignitas +${CIV.wonDig}, his regard +${CIV.wonRegard}. Condemned: he loses the citizenship, Dignitas ${sg(CIV.lostDig)}, clients ${sg(-CIV.clients)}, his regard ${sg(CIV.lostRegard)}`,
      effect: (s, c) => verdict(s, c, chance(s, fx.checkChance(s, 'oratory', CIV.courtDc)), true),
    },
    {
      label: 'Hire the best advocate in Rome.',
      hint: () => `−${den(CIV.advocate)}; ${pct(CIV.advocateOdds)} he is acquitted: his regard +${Math.round(CIV.wonRegard / 2)}. Condemned: he loses the citizenship, clients ${sg(-CIV.clients)}, his regard ${sg(CIV.lostRegard)}`,
      blocked: (s) => (s.player.money < CIV.advocate ? `Needs ${den(CIV.advocate)}.` : null),
      effect: (s, c) => fx.join(fx.money(s, -CIV.advocate), verdict(s, c, chance(s, CIV.advocateOdds), false)),
    },
    {
      label: 'Let the case go.',
      hint: () => `He loses the citizenship: his regard ${sg(CIV.droppedRegard)}, clients ${sg(-CIV.clients)}, Dignitas ${sg(CIV.droppedDig)}`,
      effect: (s, c) => {
        const x = recOf(s, c)!;
        return fx.join(lose(s, x, 'He is condemned without a defender and goes home a foreigner'), `his regard for you ${sg(moveRegard(s, x, CIV.droppedRegard))}`, fx.dignitas(s, CIV.droppedDig));
      },
    },
  ],
};

function lose(s: GameState, x: Exterus, line: string): string {
  s.sflags[key(x)] = 'lost';
  noteExterus(s, x, 'lost the citizenship your house gave him, in the courts', { regard: false });
  return fx.join(line, fx.clients(s, -CIV.clients));
}
function verdict(s: GameState, c: Ctx, won: boolean, you: boolean): string {
  const x = recOf(s, c)!;
  if (won) {
    noteExterus(s, x, 'kept his citizenship in the courts, with your house beside him', { regard: false });
    const d = moveRegard(s, x, you ? CIV.wonRegard : Math.round(CIV.wonRegard / 2));
    return fx.join(you ? 'You speak for an hour on what Rome owes the men who fought for her, and the jury acquits' : 'The advocate earns his fee, and the jury acquits', `${x.name}'s regard for you ${sg(d)}`, you ? fx.dignitas(s, CIV.wonDig) : '');
  }
  return fx.join(lose(s, x, 'The jury condemns. He keeps his life and loses his name'), `his regard for you ${sg(moveRegard(s, x, CIV.lostRegard))}`, you ? fx.dignitas(s, CIV.lostDig) : '');
}

EVENTS.civ_ask = ASK;
EVENTS.civ_challenge = CHALLENGE;

/** Wire into turn.ts with the story hooks: the court day when it is due, else, now and then, a friend's request. */
export function civitasMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.sflags.capt) return;
  // the court day: "<month>|<his record's key>"; it waits for him to be in Rome, and lapses with the Republic
  const due = s.sflags.civDue;
  if (due) {
    const i = due.indexOf('|');
    const k = due.slice(i + 1);
    const x = s.exteri?.[k];
    if (!x || !isCivis(s, x) || x.at === 'dead' || x.at === 'gone' || imperialNames(s)) delete s.sflags.civDue;
    else if (absMonth(s) >= Number(due.slice(0, i))) {
      if (s.pending.length || !s.player.inRome) return;
      delete s.sflags.civDue;
      s.pending.push({ eventId: 'civ_challenge', ctx: { k, roman: civisOf(s, x)! } });
      return;
    }
  }
  if (s.pending.length || !grantor(s)) return;
  if (!pc.senator && !commanding(s) && grantor(s) !== 'me') return;
  const last = s.flags.civLast;
  if (last !== undefined && absMonth(s) - last < CIV.gap) return;
  const who = civAskers(s)[0];
  if (!who || !chance(s, CIV.monthly)) return;
  s.flags.civLast = absMonth(s);
  s.pending.push({ eventId: 'civ_ask', ctx: { k: exterKey(who.power, who.name) } });
}
