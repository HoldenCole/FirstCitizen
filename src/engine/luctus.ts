// Mourning, the year after. The funeral (events.ts death_in_family) is over in nine days; grief is not. Rome set terms to
// it: Numa ruled that a child under three was not mourned at all, an older child a month for each year it had lived,
// ten months at most, and a widow ten months for her husband (Plutarch, Numa 12); the jurists later wrote a year for a
// parent and eight months for a brother or sister (Paulus, Sententiae 1.21.13). For a man, Seneca says, the ancestors
// set no lawful time at all, because none is honourable (Letters 63.13). He wore the dark toga, let his beard and hair
// grow, kept from dinners and the baths, and was expected back at work. The model of what else he might do is Cicero
// after Tullia died in February 45 BC: he fled to his villa at Astura, hid in the woods from morning to evening (To
// Atticus 12.15), read everything ever written on grief and wrote a Consolation to himself, "which no one had done
// before me" (12.14); he wanted a shrine for her, a fanum and not a tomb, so that she would be counted among the gods,
// and noted that a tomb costing more than the law allowed owed as much again to the treasury (12.35, 12.36); and
// Servius Sulpicius wrote from Athens that sailing past Aegina, Megara, the Piraeus and Corinth he had thought, "so many
// corpses of cities lie cast down before my eyes, and we little men are indignant if one of us dies?", and told him to
// remember who he was (To His Friends 4.5). The Church answered differently: "do not grieve as others do who have no
// hope" (1 Thessalonians 4.13); "we should not put on black garments here when they have already put on white ones
// there" (Cyprian, On Mortality 20, AD 252); and when Paula fainted at her daughter Blesilla's funeral in 384 and the
// crowd cursed the monks for the girl's fasting, Jerome rebuked her: "Are you angry, Paula, that your daughter has become
// my daughter?" (Jerome, Letter 39). Each February, at the Parentalia, the dead were fed at their tombs: a tile wreathed
// with garlands, a scattering of grain, a few grains of salt, bread soaked in wine and loose violets, for "the dead ask
// little" (Ovid, Fasti 2.533-570); the temples were shut and no one married. Theodosius forbade such offerings in 392
// (Codex Theodosianus 16.10.12). engine/religion.ts keeps the festival every year (fest_parentalia), engine/officia.ts the
// rites for friends whose wills named you; this module adds only the first Parentalia after a death in the house.
//
// What it keeps: the deaths it has seen (sflags.luctusSeen, pruned after a year) and the head it saw them for
// (sflags.luctusOf). It notices a succession itself: when the head changes it starts afresh, and the heir mourns the
// father who has just died. So no key needs clearing at succession (do not clear luctusOf or luctusSeen there).
// The rest: sflags.luctusPid and flags.luctusDied (the death the year-after scene is for), sflags.luctusParPid and
// flags.luctusParDied (the first Parentalia), flags.luctusAt (the last scene, for the cooldown), flags.luctusFanum and
// flags.luctusVilla (months left of the shrine's comfort and of the villa's absence).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { age, fmtMoney, player, playerHouseAll, shortName, yearsBetween } from './util';
import { isWard } from './childState';
import { isChristian } from './religionState';
import { pietas } from './religion';
import { merit } from './faith';
import { patron } from './faithState';

type Ctx = Record<string, string | number>;

/** The year-after scene comes between these months after the death. */
export const WINDOW_FROM = 2;
export const WINDOW_TO = 11;
/** Monthly chance within that window, and months between two such scenes. */
export const ANNUS_CHANCE = 0.2;
export const GAP = 24;
/** The head's age for the scenes. */
export const MIN_AGE = 16;
/** Numa: a child under three is not mourned. */
export const NO_MOURNING_UNDER = 3;
/** Theodosius forbids offerings to the dead (and every private rite of the old gods). */
export const NO_RITES_FROM = 392;
/** Cicero's year: Tullia died in February 45 BC. */
const TULLIA = -45;

// what each choice does, named once so that the hints and the effects cannot drift apart
export const FORUM = { influence: 4, dignitas: 2, stress: 6 };
export const CONSOL = { learning: 1, stress: -8 };
export const FANUM = { cost: 8000, pietas: 4, dignitas: -2, months: 12, stress: -1 };
export const REBUKE = { merit: 3, stress: -6 };
export const VILLA = { stress: -12, popularity: -2, months: 3, influence: -2 };
export const PAR_GO = { pietas: 3, stress: -4 };
export const PAR_SEND = { pietas: 1, stress: 2 };

export type Kin = 'wife' | 'son' | 'daughter' | 'father' | 'mother' | 'brother' | 'sister';
/** Which grief comes first when two deaths fall in one year. */
const RANK: Record<Kin, number> = { wife: 0, son: 0, daughter: 0, father: 1, mother: 1, brother: 2, sister: 2 };

const now = (s: GameState) => s.stats.monthsPlayed;
/** He can still be mourning: not a man with a new wife in the dead one's place, nor one who sits in office or is asking for
 *  votes, whom the city has seen every day in white. */
const inBlack = (s: GameState, kin: Kin | undefined): boolean => { const pc = player(s); return !!kin && !pc.currentOffice && !s.player.candidacy && !(kin === 'wife' && !!pc.spouseId && !!s.people[pc.spouseId]?.alive); };
const P = (s: GameState, id: unknown): Person | undefined => (id ? s.people[String(id)] : undefined);
const her = (p: Person | undefined) => (p?.gender === 'f' ? 'her' : 'him');
const ageAtDeath = (s: GameState, p: Person) => yearsBetween(p.birthYear, p.deathYear ?? s.year);
/** faith.ts#merit, as it will count: Saint Peter's patronage adds a quarter to a gain. */
const churchGain = (s: GameState, d: number) => (patron(s) === 'peter' && d > 0 ? Math.round(d * 1.25) : d);

/** How a dead man or woman was kin to the head of the house, if close enough for a year's mourning. */
export function closeKin(s: GameState, p: Person): Kin | undefined {
  const pc = player(s);
  if (p.id === pc.id) return undefined;
  if (p.gender === 'f' && p.spouseId === pc.id) return 'wife'; // the dead keep their husband (engine/family.ts#killPerson)
  if (pc.childrenIds.includes(p.id)) return ageAtDeath(s, p) < NO_MOURNING_UNDER ? undefined : p.gender === 'f' ? 'daughter' : 'son';
  if (p.id === pc.fatherId || (p.gender === 'm' && p.childrenIds.includes(pc.id))) return 'father'; // or the man who adopted him
  if (p.id === pc.motherId) return 'mother';
  if ((pc.fatherId && p.fatherId === pc.fatherId) || (pc.motherId && p.motherId === pc.motherId)) return p.gender === 'f' ? 'sister' : 'brother';
  return undefined;
}

/** Died this year, or last year if the year has only just turned. */
const fresh = (s: GameState, p: Person) => !p.alive && p.deathYear !== undefined && (p.deathYear === s.year || (yearsBetween(p.deathYear, s.year) === 1 && s.month <= 1));

/** Everyone who might be mourned: children, parents and their children, dead wives, and (at a succession) the old head, last so that he wins a tie. */
function kinIds(s: GameState, extra?: string): string[] {
  const pc = player(s);
  const ids = new Set<string>(pc.childrenIds);
  for (const pid of [pc.fatherId, pc.motherId]) {
    const q = P(s, pid);
    if (!q) continue;
    ids.add(q.id);
    for (const c of q.childrenIds) ids.add(c);
  }
  for (const p of playerHouseAll(s)) if (!p.alive && p.gender === 'f' && p.spouseId === pc.id) ids.add(p.id);
  if (extra) { ids.delete(extra); ids.add(extra); }
  ids.delete(pc.id);
  return [...ids];
}

/** Follow one death: a nearer grief, or an equal one that came later, takes the place of the one followed. */
function track(s: GameState, pidKey: string, atKey: string, p: Person, kin: Kin): void {
  const cur = P(s, s.sflags[pidKey]);
  const curKin = cur ? closeKin(s, cur) : undefined;
  if (curKin && RANK[curKin] < RANK[kin]) return;
  s.sflags[pidKey] = p.id;
  s.flags[atKey] = now(s);
}
function untrack(s: GameState, pidKey: string, atKey: string): void { delete s.sflags[pidKey]; delete s.flags[atKey]; }

/** Each month, whatever else is happening: see who has died, and keep up the shrine's comfort and the villa's absence.
 *  Returns the dead whose first Parentalia falls this month, if any. */
function notice(s: GameState): string | undefined {
  const pc = player(s);
  let extra: string | undefined;
  if (s.sflags.luctusOf !== pc.id) {
    // a new head: his father's griefs are not his, but his father is
    if (s.sflags.luctusOf) extra = s.sflags.luctusOf;
    untrack(s, 'luctusPid', 'luctusDied');
    untrack(s, 'luctusParPid', 'luctusParDied');
    delete s.flags.luctusAt;
    delete s.flags.luctusFanum;
    delete s.flags.luctusVilla;
    delete s.sflags.luctusSeen;
    s.sflags.luctusOf = pc.id;
  }
  const seen = (s.sflags.luctusSeen ?? '').split(',').filter((id) => { const p = P(s, id); return !!p && p.deathYear !== undefined && yearsBetween(p.deathYear, s.year) <= 1; });
  for (const id of kinIds(s, extra)) {
    const p = P(s, id);
    if (!p || !fresh(s, p) || seen.includes(id)) continue;
    seen.push(id);
    const kin = closeKin(s, p);
    if (!kin) continue;
    track(s, 'luctusPid', 'luctusDied', p, kin);
    track(s, 'luctusParPid', 'luctusParDied', p, kin);
  }
  if (seen.length) s.sflags.luctusSeen = seen.join(','); else delete s.sflags.luctusSeen;
  // the lasting effects of the choices
  if ((s.flags.luctusFanum ?? 0) > 0) { fx.stress(s, FANUM.stress); if (--s.flags.luctusFanum <= 0) delete s.flags.luctusFanum; }
  if ((s.flags.luctusVilla ?? 0) > 0) { fx.influence(s, VILLA.influence); if (--s.flags.luctusVilla <= 0) delete s.flags.luctusVilla; }
  // the year-after scene has its window
  if (s.sflags.luctusPid && now(s) - (s.flags.luctusDied ?? 0) > WINDOW_TO) untrack(s, 'luctusPid', 'luctusDied');
  // the Parentalia comes in February (asked in January, before the calendar turns, like engine/religion.ts' festivals),
  // and every death seen by then came before it. This is the first since the death, kept or not: after it there is no
  // first one to keep, whether or not the head could keep it.
  if (s.month !== 0 || !s.sflags.luctusParPid) return undefined;
  const par = s.sflags.luctusParPid;
  untrack(s, 'luctusParPid', 'luctusParDied');
  return par;
}

/** The first Parentalia since the death. One scene at a time: when the year's own Parentalia (engine/religion.ts) or
 *  the friends' rites (engine/officia.ts) already came this month, they carry the day. */
function parentalia(s: GameState, pid: string): boolean {
  const p = P(s, pid);
  const kin = p && !p.alive ? closeKin(s, p) : undefined;
  if (!p || !kin || s.pending.length || isChristian(s) || s.year >= NO_RITES_FROM || !s.player.inRome || s.player.soldier) return false;
  s.pending.push({ eventId: 'luctus_parentalia', ctx: { pid: p.id, rel: kin } });
  return true;
}

export function luctusMonthly(s: GameState): void {
  if (s.gameOver) return;
  const par = notice(s);
  const pc = player(s);
  if (pc.exiled || isWard(s) || age(s, pc) < MIN_AGE) return;
  if ((par && parentalia(s, par)) || s.pending.length) return;
  const pid = s.sflags.luctusPid;
  if (!pid) return;
  const p = P(s, pid);
  const kin = p && !p.alive ? closeKin(s, p) : undefined;
  if (!p || !kin || !inBlack(s, kin)) { untrack(s, 'luctusPid', 'luctusDied'); return; }
  const since = now(s) - (s.flags.luctusDied ?? 0);
  if (since < WINDOW_FROM || !s.player.inRome || s.player.soldier) return;
  if (s.flags.luctusAt !== undefined && now(s) - s.flags.luctusAt < GAP) return;
  if (!chance(s, ANNUS_CHANCE)) return;
  s.flags.luctusAt = now(s);
  untrack(s, 'luctusPid', 'luctusDied');
  s.pending.push({ eventId: 'luctus_annus', ctx: { pid: p.id, rel: kin, months: since } });
}

// —— the scenes ——
const KIN_NAME: Record<Kin, string> = { wife: 'your wife', son: 'your son', daughter: 'your daughter', father: 'your father', mother: 'your mother', brother: 'your brother', sister: 'your sister' };
const NO_TERM = 'for a man the ancestors set no lawful time at all, because none is honourable';
function lawText(s: GameState, p: Person, kin: Kin): string {
  if (kin === 'wife') return `The law gives a widow ten months to mourn her husband; ${NO_TERM}.`;
  if (kin === 'son' || kin === 'daughter') {
    const n = Math.min(10, ageAtDeath(s, p));
    return `By Numa's old rule a child is mourned a month for each year it lived, ten at most: for ${shortName(p)}, ${n === 1 ? 'one month' : `${n} months`}. But ${NO_TERM}.`;
  }
  if (kin === 'father' || kin === 'mother') return `The women of the house will mourn a year, as custom allows for a parent; ${NO_TERM}, and a son with a career is expected back in the Forum long before.`;
  return `Custom allows eight months for a brother or a sister; ${NO_TERM}.`;
}
const kinOf = (c: Ctx) => String(c.rel) as Kin;

const EV: Record<string, EventDef> = {
  luctus_annus: {
    id: 'luctus_annus', image: '🕯', title: () => 'The Year of Mourning',
    valid: (s, c) => { const p = P(s, c.pid); return !!p && !p.alive && inBlack(s, closeKin(s, p)); },
    text: (s, c) => {
      const p = P(s, c.pid)!;
      const n = Number(c.months);
      const cicero = s.year >= TULLIA
        ? 'Everyone knows how Cicero bore the death of Tullia: he fled to his villa at Astura and hid in the woods, read everything ever written on grief and wrote a Consolation to himself, and wanted to build her a shrine, until Servius Sulpicius wrote from Athens to remind him who he was.'
        : 'The philosophers have written whole books on how a man should bear such a loss; your friends have read them, and quote them to you.';
      return `${n} months since ${KIN_NAME[kinOf(c)]} ${shortName(p)} died, and you still wear the dark toga. You have let your beard grow, and gone to no dinner that you could decently refuse, and the house has been quiet. ${lawText(s, p, kinOf(c))}\n\nYour friends write. Some say grief is a debt the living owe; others that it is a weakness a man indulges. ${cicero}`;
    },
    options: [
      { label: 'Go back to the Forum, as your friends urge.',
        hint: () => `Influence +${FORUM.influence}; dignitas +${FORUM.dignitas}; stress +${FORUM.stress}: the grief goes with you`,
        effect: (s) => fx.join(s.year >= TULLIA
          ? 'You reread the letter Servius Sulpicius sent Cicero: sailing past Aegina and Megara, the Piraeus and Corinth, towns that once flourished and now lie in ruins, he thought, "So many corpses of cities lie cast down before my eyes, and we little men are indignant if one of us dies?" You put away the dark toga and go down to the Forum.'
          : 'Your friends tell you that there is no grief time does not lessen, and that a man shows what he is by bearing what he cannot change. You put away the dark toga and go down to the Forum.',
        fx.influence(s, FORUM.influence), fx.dignitas(s, FORUM.dignitas), fx.stress(s, FORUM.stress)) },
      { label: 'Write a Consolation to yourself.',
        hint: () => `Learning +${CONSOL.learning}; stress ${CONSOL.stress}`,
        effect: (s) => fx.join(s.year >= TULLIA
          ? 'You do what Cicero did at Astura: read everything ever written on grief, Crantor first, and then write a Consolation addressed to yourself, as he claimed no one had done before him. It helps, a little.'
          : 'You read what the philosophers have written on grief, Crantor first, and then write a consolation addressed to yourself. It helps, a little.',
        fx.improve(s, 'learning', CONSOL.learning), fx.stress(s, CONSOL.stress)) },
      { label: 'Build a shrine, a place among the gods.',
        labelFn: (s, c) => (isChristian(s) ? 'Hear what the Church says of your tears.' : `Build ${her(P(s, c.pid))} a shrine, not a tomb: a place among the gods.`),
        hint: (s) => (isChristian(s)
          ? `Standing in the Church +${churchGain(s, REBUKE.merit)}; stress ${REBUKE.stress}: the words sting, and then they help`
          : `−${fmtMoney(FANUM.cost)} denarii; pietas +${FANUM.pietas}; dignitas ${FANUM.dignitas}: Rome thinks it excessive; then stress ${FANUM.stress} a month for ${FANUM.months} months`),
        blocked: (s) => {
          if (isChristian(s)) return null;
          if (s.year >= NO_RITES_FROM) return 'Theodosius\' law forbids shrines and offerings to the spirits of the dead.';
          return s.player.money < FANUM.cost ? `You need ${fmtMoney(FANUM.cost)} denarii.` : null;
        },
        effect: (s, c) => {
          const p = P(s, c.pid);
          const name = p ? shortName(p) : 'the dead';
          if (isChristian(s)) {
            const words = s.year >= 384
              ? `The priest reads you what Jerome wrote to Paula, who fainted at her daughter Blesilla's funeral while the crowd cursed the monks for the girl's fasting: "Are you angry, Paula, that your daughter has become my daughter?" Christ has ${name}; your tears are for yourself.`
              : s.year >= 252
                ? `The priest reads you what Cyprian wrote in the plague: those the Lord has called are not lost but sent ahead, and we should not put on black here when they have already put on white robes there. ${name} is in white.`
                : `The elders read you what Paul wrote to the Thessalonians: do not grieve as others do, who have no hope. ${name} sleeps, and will wake.`;
            return fx.join(words, merit(s, REBUKE.merit), fx.stress(s, REBUKE.stress));
          }
          s.flags.luctusFanum = FANUM.months;
          return fx.join(s.year >= TULLIA
            ? `You buy a garden by the road and commission a shrine for ${name}, a fanum and not a tomb, as Cicero meant to do for Tullia: a tomb that cost more than the law allows would owe as much again to the treasury, and a tomb is for the dead. The masons come, and the city talks.`
            : `You buy a garden by the road and commission a small shrine where ${name}'s spirit may be honoured among the gods. The masons come, and the city talks.`,
          fx.money(s, -FANUM.cost), pietas(s, FANUM.pietas), fx.dignitas(s, FANUM.dignitas));
        } },
      { label: 'Withdraw to the country, alone, for a season.',
        hint: () => `Stress ${VILLA.stress}; popularity ${VILLA.popularity}: the Forum notices you are gone; then influence ${VILLA.influence} a month for ${VILLA.months} months`,
        effect: (s) => {
          s.flags.luctusVilla = VILLA.months;
          return fx.join(s.year >= TULLIA
            ? 'You go where Cicero went after Tullia: out of the city to a villa, where you bury yourself in the woods from morning until evening and speak to no one.'
            : 'You go out to the country and speak to no one. In the mornings you walk into the woods and do not come out until evening.',
          fx.stress(s, VILLA.stress), fx.popularity(s, VILLA.popularity), 'Rome remarks on your absence.');
        } },
    ],
  },
  luctus_parentalia: {
    id: 'luctus_parentalia', image: '🌸', title: () => 'The First Parentalia',
    valid: (s, c) => { const p = P(s, c.pid); return !!p && !p.alive && !!closeKin(s, p) && !isChristian(s); },
    text: (s, c) => {
      const p = P(s, c.pid)!;
      return `It is the Parentalia, the nine days of February when the temples are shut, no one marries, and the dead are fed at their tombs along the roads; and this year ${KIN_NAME[kinOf(c)]} ${shortName(p)} is among them for the first time.\n\nThe dead ask little: a tile wreathed with garlands, a scattering of grain and a few grains of salt, bread soaked in wine, and loose violets.`;
    },
    options: [
      { label: 'Carry the gifts out to the tomb yourself, with the household.',
        hint: () => `Pietas +${PAR_GO.pietas}; stress ${PAR_GO.stress}`,
        effect: (s, c) => { const p = P(s, c.pid); return fx.join(`You walk out along the road with the household behind you and set the tile, the salt and the violets on ${p ? `${shortName(p)}'s` : 'the'} tomb with your own hands.`, pietas(s, PAR_GO.pietas), fx.stress(s, PAR_GO.stress)); } },
      { label: 'Send a freedman with the offerings.',
        hint: () => `Pietas +${PAR_SEND.pietas}; stress +${PAR_SEND.stress}: you were not there, and you know it`,
        effect: (s) => fx.join('The rites are done, correctly, by someone else.', pietas(s, PAR_SEND.pietas), fx.stress(s, PAR_SEND.stress)) },
    ],
  },
};
Object.assign(EVENTS, EV);
