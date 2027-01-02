// Playing as a child (see engine/childState.ts for the wardship itself): what a boy can do with his months,
// what happens to him, the few choices that are his, and the day he comes of age and settles accounts with
// his guardian. Registered into ACTIONS, EVENTS and DECISIONS on import (engine/game.ts).
import type { GameState, Person } from './types';
import { ACTIONS, study, growthChance, studyOdds } from './actions';
import type { StatKey } from './types';

/** A boy's months that come to nothing, by what he was doing with them: a line belongs to one place (R587). */
export const CHILD_FAILS = {
  forum: ['You try to copy an orator, and somebody behind you does you.', 'You see the backs of a great many grown men.', 'You lose your voice shouting for the wrong side.'],
  campus: ['You fall off the pony, twice.', 'The bigger boys knock you down and keep your wooden sword.', 'A cut knee keeps you indoors for a week.'],
  market: ['You are sent for oil, and come home with a puppy, and are sent back.', 'You carry the basket, and nobody tells you what anything cost.', 'You count the change three times and get three answers.'],
  accounts: ['The columns of figures swim in front of your eyes.', 'You add the same column three times and get three answers.', 'Somebody explains the olive harvest to you; you understand half of it.'],
  mother: ['She has visitors most of the month, and you are sent out to play.', 'She tells you a thing, and says that you are to forget it, and you do.', 'She asks what you had for breakfast, and whether you are warm enough, and there the talk stops.'],
  nurse: ['She loses the thread of the story and goes on to her knees, which are bad.', 'You want the one about the wolf again, and you know it by heart already.', 'The story has a ghost in it, and you put the blanket over your head and miss the end.'],
  salutation: ['Nobody tells a boy anything worth knowing this month.', 'The clients stop talking whenever you come near.', 'Forty men pat you on the head, and you cannot tell one from another.'],
};
const childStudy = (s: GameState, k: StatKey, flavour: [string, string], where: keyof typeof CHILD_FAILS): string => study(s, k, flavour, CHILD_FAILS[where]);
/** The house library helps a boy who reads in it: up to +15% for a great one (engine/library.ts). */
export const libraryOdds = (s: GameState): number => Math.min(0.9, growthChance(s, 'learning') + Math.min(0.15, (s.flags.libraryVols ?? 0) / 10_000));
import { EVENTS, type EventDef } from './events';
import { DECISIONS, type DecisionDef, type Req } from './decisions';
import { chance, clamp, pick, rand, randInt } from './rng';
import { addOpinion, addRelation, age, fmtMoney, fullName, houseHasMasks, log, player, shortName, stat, STAT_NAMES, gentes } from './util';
import { endWardship, tutorLeft, friendsOf, guardianOf, isWard, pickGuardian, TOGA_AGE, togaScene } from './childState';
import { orphanBoy } from './solusState';
import { isProdigy, studied } from './education';
import { isChristian } from './religionState';
import { homeRitesBanned, homeRitesShut, ritesBanned, ritesShut } from './riteLaw';
import { reigningPrinceps } from './court';
import { pietas } from './religion';
import { remember } from './rivalState';
import { beatDue } from './histwars';
import { inRomeNow } from './presence';
import { dined, meeting, table, tableOf } from './amiciPueri';
import { hasAtrium } from './house';
import { didAsBoy } from './pueritia';
import { AT, WILD, WITH_FRIEND } from '../data/gradus';
import { FAMOUS, FEVERS, PRIZES, READ, READ_FAILS, SHRINE, SHRINE_CHRISTIAN } from '../data/pueritiaVaria';
import type { WarBeat } from '../data/histwars';
import { consulToCome } from './historyLock';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const req = (label: string, ok: boolean): Req => ({ label, ok });
/** The man who asks for the widow: an unmarried senator of the world's own, of an age for her. No famous man, whose wives are
 *  known, and nobody of her own name or the boy's house. Chosen without the dice, so that the scene and its answer name one man. */
const suitorOfMother = (s: GameState): Person | undefined => {
  const m = mother(s);
  if (!m) return undefined;
  return Object.values(s.people)
    .filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && !p.hist && p.familyId !== s.playerFamilyId && p.familyId !== m.familyId && p.id !== s.princepsId
      && !(p.spouseId && s.people[p.spouseId]?.alive) && p.nomen.slice(0, -2) !== m.nomen.slice(0, -1) && age(s, p) >= 28 && age(s, p) <= 62)
    .sort((a, b) => Math.abs(age(s, a) - age(s, m) - 6) - Math.abs(age(s, b) - age(s, m) - 6) || a.id.localeCompare(b.id))[0];
};
/** She goes to his house, as any bride does; her children stay in their father's, under their guardian. */
function wedMother(s: GameState, m: Person, w: Person): void {
  m.spouseId = w.id; w.spouseId = m.id;
  m.familyId = w.familyId;
  s.flags[`wed_${m.id}`] = s.year * 12 + s.month; // no child before nine months are out
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  log(s, `Wedding: ${fullName(w)} and your mother ${m.nomen}.`, 'family');
}
const myAge = (s: GameState) => age(s, player(s));
const mother = (s: GameState): Person | undefined => { const id = player(s).motherId; const m = id ? s.people[id] : undefined; return m?.alive ? m : undefined; };
const wardOnly = (s: GameState) => isWard(s);

// ————— friends —————
/** Boys of other houses near your age: playmates who may become friends for life. */
export function playmates(s: GameState): Person[] {
  const a = myAge(s);
  const mine = new Set(s.player.friends ?? []);
  // no two boys who answer to one name, and at most two of one house, your friends counted; and no boy who bears the
  // full name of a consul still to come, while that man may yet be met himself (engine/fasti.ts frees such names)
  const names = new Set(friendsOf(s).map(shortName)), house: Record<string, number> = {};
  for (const f of friendsOf(s)) house[f.familyId] = (house[f.familyId] ?? 0) + 1;
  const boys = Object.values(s.people)
    .filter((p) => p.alive && p.gender === 'm' && !s.families[p.familyId]?.isPlayer && !mine.has(p.id) && Math.abs(age(s, p) - a) <= 3 && age(s, p) >= 6 && age(s, p) <= 18)
    .sort((x, y) => s.families[y.familyId].prestige - s.families[x.familyId].prestige);
  const out: Person[] = [];
  for (const p of boys) {
    if (out.length >= 24) break;
    if (names.has(shortName(p)) || (house[p.familyId] ?? 0) >= 2 || (!p.hist && consulToCome(s, p))) continue;
    names.add(shortName(p));
    house[p.familyId] = (house[p.familyId] ?? 0) + 1;
    out.push(p);
  }
  return out;
}
export const MAX_FRIENDS = 5;
const friendship = (s: GameState, id: string) => s.flags[`fr_${id}`] ?? 0;

/** He is a friend from now on, if there is room for one more. */
export function friendForLife(s: GameState, p: Person): boolean {
  if ((s.player.friends?.length ?? 0) >= MAX_FRIENDS || (s.player.friends ?? []).includes(p.id)) return false;
  (s.player.friends ??= []).push(p.id);
  delete s.flags[`fr_${p.id}`];
  addRelation(s, p.familyId, 8);
  addOpinion(p, 15, 'Your boyhood friend');
  log(s, `${shortName(p)} is your friend now, the way boys are: for life.`, 'family');
  return true;
}
function befriendBoy(s: GameState, p: Person): string {
  const had = friendship(s, p.id), n = (s.flags[`fr_${p.id}`] = had + 1 + (stat(player(s), 'oratory') >= 8 ? 1 : 0));
  addOpinion(p, 6);
  if (n >= 3 && friendForLife(s, p)) {
    return `${meeting(s, p, 3)}\n\n${shortName(p)} is your friend for life: his house warms to yours (+8), and when you are both men he will remember.`;
  }
  return `${meeting(s, p, had ? 2 : 1)} ${shortName(p)} likes you better (friendship ${Math.min(n, 3)}/3).`;
}

/** Whom he plays with when he does not say: the one he is nearest to making a friend of, or the first there is (R887). */
export function playWith(s: GameState): { value: string; name: string } | undefined {
  const o = ACTIONS.find((a) => a.id === 'child_play')!.arg!.options(s).filter((x) => !x.disabled), best = [...o].sort((a, b) => friendship(s, b.value) - friendship(s, a.value))[0];
  const p = s.people[best?.value ?? '']; return best && { value: best.value, name: p ? `${shortName(p)}${friendship(s, p.id) ? ` (${friendship(s, p.id)} of 3)` : ''}` : '' };
}

const ATRIUM = 'Hoops, nuts, hobby-horses, the slaves\' children and your brothers and sisters, and the pool under the open roof that you are not allowed to fall into. 15%: you fall in (health −2, stress −6); 35%: you lead a war on the kitchen (a point of martial skill, stress −6); 50%: knucklebones (stress −8, health +1).';
/** The next line of a list, in order; after the last it begins again. */
function nextLine(s: GameState, key: 'boyRead' | 'boyReadNot' | 'boyPlay' | 'boyWalk', list: readonly string[]): string { const n = s.flags[key] ?? 0; s.flags[key] = n + 1; return list[n % list.length]; }

// ————— actions —————
ACTIONS.push(
  {
    id: 'child_play', name: 'Play with Other Boys', category: 'boyhood', desc: 'Knucklebones, hoops, war on the Aventine steps. The boys you play with now will sit beside you in the Senate.',
    visible: wardOnly,
    arg: {
      kind: 'person', label: 'Whom will you play with?',
      options: (s) => {
        // the friends he has already are always there to go about with; when he has as many as he can keep, nobody new is offered (R878)
        const mine = friendsOf(s).filter((p) => !p.exiled && age(s, p) < 20), full = (s.player.friends?.length ?? 0) >= MAX_FRIENDS, ps = full ? [] : playmates(s);
        const old = mine.map((p) => ({ value: p.id, label: `${shortName(p)} · ${age(s, p)}`, detail: 'Your friend. Stress −8, his opinion +2.' }));
        if (!ps.length && old.length) return old;
        if (!ps.length) return [{ value: 'street', label: 'The boys of the street', detail: 'No sons of good houses near your age: the street will do.' }];
        return [...ps.map((p) => ({
          value: p.id, label: `${shortName(p)} · ${age(s, p)}`,
          detail: `of the ${gentes(s.families[p.familyId].nomen)}, a house of ${s.families[p.familyId].prestige >= 50 ? 'consuls' : s.families[p.familyId].prestige >= 20 ? 'some name' : 'no name'} · friendship ${friendship(s, p.id)}/3`,
        })), ...old];
      },
    },
    run: (s, id) => {
      const p = id && id !== 'street' ? s.people[id] : undefined;
      if (!p) return `You run with the boys of the street until dark. ${fx.stress(s, -8)}.`;
      if ((s.player.friends ?? []).includes(p.id)) {
        addOpinion(p, 2);
        const big = myAge(s) >= AT.big, line = nextLine(s, big ? 'boyWalk' : 'boyPlay', big ? WITH_FRIEND.big : WITH_FRIEND.small);
        return `${line.replace(/\{n\}/g, p.praenomen || shortName(p))} ${fx.stress(s, -8)}.`;
      }
      return `${befriendBoy(s, p)} ${fx.stress(s, -6)}.`;
    },
  },
  {
    id: 'child_forum', name: 'Watch the Forum', category: 'boyhood', desc: 'Sit on the steps of the basilica and watch the advocates, the candidates and the crowds. Boys learn oratory by listening.',
    visible: wardOnly, odds: (s) => studyOdds(s, 'oratory'),
    gain: () => '25% chance you also learn intrigue from senators bargaining',
    run: (s) => {
      const g = childStudy(s, 'oratory', ['You copy the gestures of the best advocate in Rome, and say his peroration under your breath.', 'The speeches go over your head today.'], 'forum');
      const gossip = chance(s, 0.25) ? ` You overhear two senators bargaining for votes: ${fx.improve(s, 'intrigue')}.` : '';
      return `${g}${gossip}`;
    },
  },
  {
    id: 'child_campus', name: 'Games on the Campus Martius', category: 'boyhood', desc: 'Riding, running, swimming the Tiber, the wooden sword against a post. A boy of your class is expected to be hard.',
    visible: wardOnly, odds: (s) => studyOdds(s, 'martial'),
    run: (s) => {
      const hurt = chance(s, 0.06);
      const g = childStudy(s, 'martial', ['You stay on the horse when it bolts, and the veterans watching laugh and clap.', 'You spend more time in the Tiber than on the horse.'], 'campus');
      return `${g} ${hurt ? `A fall from the horse: ${fx.health(s, -5)}.` : fx.health(s, 1) + '.'}`;
    },
  },
  {
    id: 'child_mischief', name: 'Run Wild in the City', category: 'boyhood', desc: 'Slip away and see Rome: the markets, the river, the wrong streets. 70% it goes well; you may be caught, or hurt.',
    visible: wardOnly, odds: () => 0.7,
    run: (s) => {
      const r = rand(s);
      const caught = r >= 0.7 && r < 0.9, base = fx.stress(s, caught ? -9 : -15); // to be dragged home by the ear takes the best of it away
      if (r < 0.55) return `${pick(s, WILD)} ${base}.`;
      if (r < 0.7) { const coin = randInt(s, 5, 60); return `You find a purse in the gutter of the Argiletum. ${base}, ${fx.money(s, coin)}.`; }
      if (caught) { const g = guardianOf(s); if (g) addOpinion(g, -5); return `Caught. You are dragged home by the ear${g ? `, and your guardian ${shortName(g)} is not pleased (opinion −5)` : ''}. ${base}.`; }
      return `A cart in a narrow street. ${base}, ${fx.health(s, -6)}.`;
    },
  },
  {
    id: 'child_foster', name: 'Errands with Your Foster-Brother', category: 'boyhood', desc: 'The nurse\'s son knows every slave, stall and back door in the quarter. Go with him to the market for the cook, and learn how a house is really run.',
    visible: (s) => wardOnly(s) && s.flags.fosterMet === 2 && !s.flags.fosterFreed, odds: (s) => studyOdds(s, 'stewardship'),
    gain: () => '25% chance you also learn intrigue from the market talk',
    run: (s) => {
      const who = s.sflags.fosterName ?? 'your foster-brother';
      const g = childStudy(s, 'stewardship', [`${who} shows you how the cook is cheated on the oil, and how to haggle him back.`, 'The market is too loud to learn anything in.'], 'market');
      const gossip = chance(s, 0.25) ? ` The stallholders talk freely in front of two boys: ${fx.improve(s, 'intrigue')}.` : '';
      return `${g}${gossip}`;
    },
  },
  {
    id: 'child_shrine', name: 'Tend the Household Shrine', category: 'boyhood', blocked: (s) => (isChristian(s) ? null : homeRitesShut(s)), desc: 'Garland the Lares, pour the wine, keep the hearth. The head of the house is its priest, even at your age.',
    visible: (s) => wardOnly(s) && !orphanBoy(s), // there is no hearth
    run: (s) => (isChristian(s) ? `${at(SHRINE_CHRISTIAN, s.stats.monthsPlayed)} ${fx.stress(s, -4)}.` : fx.join(at(SHRINE, s.stats.monthsPlayed).replace('your father\'s genius', (m) => (s.people[player(s).fatherId ?? '']?.alive ? m : 'your father\'s shade')), pietas(s, 2), fx.stress(s, -3))),
  },
  {
    id: 'child_accounts', name: 'Look into the Accounts', category: 'boyhood', desc: 'Ask the old steward for the ledgers your guardian keeps. A boy who can read and count may find where the money goes.',
    visible: (s) => wardOnly(s) && !!guardianOf(s) && !orphanBoy(s),
    blocked: (s) => (!studied(s, 'letters') ? 'You cannot read yet (finish Letters).' : null),
    odds: (s) => accountsOdds(s),
    run: (s) => {
      const g = guardianOf(s)!;
      const skim = s.flags.guardianSkim ?? 0;
      const lesson = childStudy(s, 'stewardship', ['The columns of figures begin to make sense.', 'The ledgers defeat you.'], 'accounts');
      if (skim > (s.flags.guardianFound ?? 0) && rand(s) < accountsOdds(s)) {
        s.flags.guardianFound = skim;
        log(s, `You find that your guardian ${shortName(g)} has taken ${fmtMoney(skim)} denarii from your estate.`, 'bad');
        return `${lesson} The sums do not add up. Sold silver, rents never entered, a farm "repaired" three times: ${shortName(g)} has taken ${fmtMoney(skim)} denarii. You can prove it when you come of age.`;
      }
      if (s.flags.guardianFound) return `${lesson} You already have the proof you need: ${fmtMoney(s.flags.guardianFound)} denarii, and the old steward adds to the tally every month.`;
      return `${lesson} ${skim > 0 ? 'The ledgers look in order, which may only mean they were written carefully.' : 'Every denarius is where it should be.'}`;
    },
  },
  {
    id: 'child_mother', name: 'Sit with Your Mother', category: 'boyhood', desc: 'She tells you about your father, your ancestors and the great houses: who is a friend, who is not, and why.',
    descNow: (s) => (hasAtrium(s) ? 'She tells you about your father, your ancestors and the great houses: who is a friend, who is not, and why.' : 'She tells you about your father, and the people of the street: who is a friend, who is not, and why.'),
    visible: (s) => wardOnly(s) && !!mother(s), odds: (s) => studyOdds(s, 'intrigue'),
    run: (s) => {
      const m = mother(s)!;
      addOpinion(m, 5);
      const g = childStudy(s, 'intrigue', [hasAtrium(s) ? 'She explains which senators owed your father favours, and which hated him.' : 'She explains who in the street owed your father money, and who crossed over when he came out.', 'She talks about her own family, at length.'], 'mother');
      return fx.join(g, fx.stress(s, -5), `${m.praenomen || 'Your mother'} likes your company (opinion +5).`);
    },
  },
  {
    id: 'child_library', name: 'Read in Your Father\'s Library', category: 'boyhood', desc: 'Ennius, Cato\'s Origins, a Greek Homer with your father\'s notes in the margins.',
    // no library in one room up a stair: a bookseller lets him read what hangs on the doorposts
    nameNow: (s) => (hasAtrium(s) ? 'Read in Your Father\'s Library' : 'Read at the Bookseller\'s'), descNow: (s) => (hasAtrium(s) ? 'Ennius, Cato\'s Origins, a Greek Homer with your father\'s notes in the margins.' : 'He hangs up the first sheet of a book outside, to sell it. He lets a boy read, if his hands are clean, and if he stands where the customers can get by.'),
    visible: wardOnly, blocked: (s) => (!studied(s, 'letters') ? 'You cannot read yet (finish Letters).' : null), odds: (s) => libraryOdds(s),
    run: (s) => {
      const n = s.flags.libraryVols ?? 0;
      const shelf = !hasAtrium(s) ? '' : n >= 1500 ? `Your father's ${n.toLocaleString()} rolls fill three rooms; you will never reach the end of them.` : n > 0 ? `The house has ${n.toLocaleString()} rolls now, and you have read the labels on all of them.` : '';
      const p = libraryOdds(s); // roll at the odds shown, before this month's study is marked
      s.player.lastStudy.learning = s.stats.monthsPlayed;
      const ok = rand(s) < p;
      return [shelf, ok ? `${nextLine(s, 'boyRead', READ)} ${fx.improve(s, 'learning')}.` : `${nextLine(s, 'boyReadNot', READ_FAILS).slice(0, -1)} (no improvement this time)`].filter(Boolean).join(' ');
    },
  },
);
ACTIONS.push(
  {
    id: 'child_nurse', name: 'Your Nurse\'s Stories', category: 'boyhood', desc: 'Romulus and the wolf, Horatius at the bridge, the geese on the Capitol, and the Greek tales your nurse half remembers. The first things a Roman learns.',
    nameNow: (s) => (hasAtrium(s) ? 'Your Nurse\'s Stories' : 'The Old Woman\'s Stories'), descNow: (s) => (hasAtrium(s) ? 'Romulus and the wolf, Horatius at the bridge, the geese on the Capitol, and the Greek tales your nurse half remembers. The first things a Roman learns.' : 'The old woman next door has minded you since you could walk. Romulus and the wolf, Horatius at the bridge, the geese on the Capitol, and what the butcher\'s wife did.'),
    visible: (s) => wardOnly(s) && !orphanBoy(s) && s.sflags.nurseDead !== s.playerId, odds: (s) => studyOdds(s, 'learning'),
    run: (s) => {
      const g = childStudy(s, 'learning', [pick(s, ['You make her tell Horatius at the bridge three times, and then hold the bridge yourself against the cat.', 'She teaches you the names of the gods on the household shrine, and which ones to be afraid of.', 'She tells you about Cloelia swimming the Tiber, and you decide to be braver than a girl.']), 'You fall asleep before Romulus kills Remus.'], 'nurse');
      return `${g} ${fx.stress(s, -4)}.`;
    },
  },
  {
    id: 'child_atrium', name: 'Games in the Atrium', category: 'boyhood', nameNow: (s) => (hasAtrium(s) ? 'Games in the Atrium' : 'Games in the Courtyard'), descNow: (s) => (hasAtrium(s) ? ATRIUM : ATRIUM.replace('the slaves\' children and your brothers and sisters, and the pool under the open roof that you are not allowed to fall into', 'the children of all the other stairs, and the water trough that you are not allowed to fall into').replace('a war on the kitchen', 'a war on the next courtyard')), desc: ATRIUM,
    visible: wardOnly,
    run: (s) => {
      const r = rand(s);
      if (r < 0.15) return `You fall into the ${hasAtrium(s) ? 'pool' : 'trough'}. ${fx.health(s, -2)}, ${fx.stress(s, -6)}.`;
      if (r < 0.5) return `You lead ${hasAtrium(s) ? 'the slaves\' children in a war against the kitchen' : 'your stair in a war against the next one'}. ${fx.improve(s, 'martial')}, ${fx.stress(s, -6)}.`;
      return `A whole afternoon of knucklebones and nuts. ${fx.stress(s, -8)}, ${fx.health(s, 1)}.`;
    },
  },
  {
    id: 'child_salutatio', name: 'Stand at the Morning Salutation', category: 'boyhood', desc: 'At dawn your father\'s clients still come to the house. Stand beside your guardian in a little toga, learn their names, and let them see the boy they will follow.',
    visible: (s) => wardOnly(s) && hasAtrium(s) && s.player.clients > 0, odds: (s) => studyOdds(s, 'intrigue'),
    run: (s) => {
      const g = childStudy(s, chance(s, 0.5) ? 'intrigue' : 'oratory', ['An old freedman of your father\'s weeps to see you, and tells you who is loyal and who is not.', 'You yawn through it.'], 'salutation');
      const keep = chance(s, 0.4) ? ` The clients like the boy: ${fx.clients(s, 1)}.` : '';
      return `${g}${keep}`;
    },
  },
);

function accountsOdds(s: GameState): number {
  const pc = player(s);
  return clamp(0.15 + stat(pc, 'stewardship') * 0.035 + stat(pc, 'intrigue') * 0.02 + (mother(s) ? 0.05 : 0), 0.05, 0.85);
}

// ————— events —————
const childWeight = (min: number, max: number, w: number) => (s: GameState) => (isWard(s) && myAge(s) >= min && myAge(s) <= max ? w : 0);
const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];
/** one of the indices `ok` allows, avoiding the last `keep` remembered under `key` in s.flags (key_1 the latest) */
function freshIndex(s: GameState, key: string, n: number, keep: number, ok: (i: number) => boolean = () => true): number {
  const recent: number[] = [];
  for (let k = 1; k <= keep; k++) { const v = s.flags[`${key}_${k}`]; if (v !== undefined) recent.push(v); }
  const all = Array.from({ length: n }, (_, i) => i).filter(ok);
  const left = all.filter((i) => !recent.includes(i));
  const pool = left.length ? left : all.length ? all : [0];
  const v = pool[Math.floor(rand(s) * pool.length)];
  for (let k = keep; k > 1; k--) { const prev = s.flags[`${key}_${k - 1}`]; if (prev !== undefined) s.flags[`${key}_${k}`] = prev; }
  s.flags[`${key}_1`] = v;
  return v;
}

/** What the master caned you for this time (child_schoolmaster): rolled when the scene is queued (ctx.v), never one of
 *  the last two, and only what fits the course you are taking (ctx.course). Answering back tests the stat it is about. */
interface SchoolScene { courses?: string[]; text: string; label: string; k: StatKey; diff: number; win: string; lose: string }
export const SCHOOL_SCENES: SchoolScene[] = [
  { courses: ['letters', 'agronomy'], text: 'Your schoolmaster believes, like every schoolmaster in Rome, that learning goes in through the back. Today it was your turn, for a mistake in your sums that was not, in fact, a mistake.',
    label: 'Show him that you were right.', k: 'learning', diff: 7, win: 'He checks the sum twice, and says nothing, and does not cane you again', lose: 'He canes you again, for insolence' },
  { courses: ['letters', 'grammar'], text: 'Asked for the next line of the Iliad, you give him the next line of the Odyssey. The rod comes down before the class has finished laughing.',
    label: 'Recite the line he wanted, and the twenty after it.', k: 'learning', diff: 7, win: 'You reach the twentieth line without a slip. He puts the rod away', lose: 'You lose your place at the ninth line, and the rod finds its own' },
  { text: 'Someone has drawn the master on the schoolroom wall as a donkey in a toga, and he has decided that the someone is you.',
    label: 'Deny it with a straight face.', k: 'intrigue', diff: 6, win: 'You look so wounded that he canes the boy beside you instead', lose: 'You smirk at the wrong moment. He canes you for the donkey, and again for the smirk' },
  { text: 'The crowd carried you off on the way to school, and the master does not want to hear why you are late.',
    label: 'Talk your way out of it.', k: 'oratory', diff: 6, win: 'By the end of your story the master is laughing despite himself, and the cane stays on its hook', lose: 'He lets you finish, and then canes you for the story as well' },
  { courses: ['letters', 'grammar', 'rhetoric'], text: 'Your Greek, the master announces, sounds like a sailor\'s in a tavern at the Piraeus, and he means to beat a better accent into you.',
    label: 'Answer him in his own Greek, faultlessly.', k: 'learning', diff: 8, win: 'You answer in Greek so pure that he asks, a little stiffly, who taught you', lose: 'Your Greek fails you halfway through a sentence, and the strap finishes it' },
  { courses: ['rhetoric'], text: 'Your declamation (should Agamemnon sacrifice his daughter?) ran long, wandered, and ended nowhere, and the rhetor\'s strap is quicker than his patience.',
    label: 'Give it again, shorter and better.', k: 'oratory', diff: 7, win: 'The second time Agamemnon spares the girl, and the class applauds. The strap stays where it is', lose: 'The second time is longer than the first. So is the strapping' },
  { courses: ['law', 'sacred_law'], text: 'Asked for the old jurists\' ruling on an ox that strays into a neighbour\'s field, you give the opinion of the wrong jurist, and your teacher, who rarely raises his voice, raises his cane.',
    label: 'Cite the right jurist, and the case.', k: 'learning', diff: 8, win: 'You cite the case and the jurist. He writes it down, and does not cane you again', lose: 'You cite a case that does not exist, and are caned for inventing law' },
  { text: 'You fell asleep in the warm hour after lunch with your head on your wax tablet, and woke to the cane and the laughter of the whole class.',
    label: 'Swear you were only thinking with your eyes shut.', k: 'intrigue', diff: 7, win: 'He does not believe you, but he admires the nerve', lose: 'There is wax on your cheek in the shape of your letters. He canes you again' },
  { courses: ['war'], text: 'The old centurion your guardian hired to teach you the sword finds your arm lazy at the practice post, and he uses his vine staff the way he did in the legions.',
    label: 'Ask for another round at the post.', k: 'martial', diff: 6, win: 'You hack at the post until your arm shakes, and he grunts, which from him is praise', lose: 'You drop the wooden sword, and the vine staff comes down again' },
  { courses: ['medicine'], text: 'Asked which humour rules the spleen, you say blood, and your Greek physician, who believes in balance, applies the cane to restore it.',
    label: 'Name the four humours and their seats.', k: 'learning', diff: 7, win: 'Blood, phlegm, yellow bile and black bile: you name them all, and their seats. He nods', lose: 'You put the phlegm in the heart, and are caned for it' },
];
const SCHOOL_TITLE: Record<string, string> = { letters: 'The Schoolmaster\'s Cane', grammar: 'The Grammarian\'s Rod', rhetoric: 'The Rhetor\'s Strap', war: 'The Centurion\'s Vine Staff' };
const schoolScene = (c: Record<string, unknown>) => at(SCHOOL_SCENES, c.v);
/** The canings of this course that he has not had yet: none is told twice in a boyhood (R609). */
const unseenLessons = (s: GameState, course: string): number[] => schoolScenesFor(course).filter((i) => s.flags[`schoolScene_s${i}`] === undefined);
export const schoolScenesFor = (course: string): number[] => SCHOOL_SCENES.map((x, i) => (!x.courses || x.courses.includes(course) ? i : -1)).filter((i) => i >= 0);

/** Triumphs under the emperors that a boy in Rome could have watched, by year and month (0 = January), as history
 *  has them: the day happens in a game only if `under` reigns and every man in `alive` lives. */
/** An imperial triumph a boy may be shown, on its day while its Caesar reigns; `after`, the great war's beat it
 *  celebrates (data/histwars.ts): in a game where that war runs late or ends without it, there is no such day (R417). */
export const IMPERIAL_TRIUMPHS: { y: number; m: number; name: string; over: string; sight: string; under: string; alive?: string[]; two?: boolean; after?: WarBeat }[] = [
  { y: -29, m: 7, name: 'Octavian', over: 'Illyricum, Actium and Egypt', sight: 'On one of the wagons lies a figure of Cleopatra with the asp at her arm, and her children by Antony walk behind it.', under: 'octavian' },
  { y: -19, m: 2, name: 'Lucius Cornelius Balbus', over: 'the Garamantes of the desert', sight: 'The placards name desert towns and mountains no one in the crowd has ever heard of. Men say that no one outside Caesar\'s family will ride like this again.', under: 'octavian' },
  { y: -7, m: 0, name: 'Tiberius', over: 'the Germans', sight: 'German chiefs walk in chains, taller than the soldiers who guard them.', under: 'octavian', alive: ['tiberius_c'] },
  { y: 12, m: 9, name: 'Tiberius', over: 'Pannonia and Dalmatia', sight: 'Before he climbs the Capitol he steps down from his chariot and kneels at the feet of old Augustus.', under: 'octavian', alive: ['tiberius_c'] },
  { y: 17, m: 4, name: 'Germanicus', over: 'the Cherusci, the Chatti and the tribes of Germany', sight: 'Thusnelda, the wife of Arminius, walks in the procession with the little son she bore in captivity; her husband is still free.', under: 'tiberius_c', alive: ['germanicus'] },
  { y: 44, m: 2, name: 'Claudius', over: 'Britain', sight: 'At the foot of the Capitol the Princeps gets down and climbs the steps on his knees, his sons-in-law holding him up on either side.', under: 'claudius_e' },
  { y: 71, m: 5, name: 'Vespasian and his son Titus', over: 'Judaea', sight: 'The soldiers carry the golden table and the seven-branched lampstand from the Temple at Jerusalem.', under: 'vespasian', alive: ['titus'], two: true, after: { war: 'jewish', chapter: 'jerusalem' } },
  { y: 83, m: 9, name: 'Domitian', over: 'the Chatti', sight: 'People in the crowd whisper that half the captives are slaves bought in the market, their hair dyed and dressed up as Germans.', under: 'domitian' },
  { y: 89, m: 10, name: 'Domitian', over: 'the Chatti and the Dacians', sight: 'A placard shows the king of the Dacians kneeling, though everyone knows he is still on his throne.', under: 'domitian' },
  { y: 102, m: 11, name: 'Trajan', over: 'the Dacians', sight: 'Dacian nobles in their felt caps walk behind the wagons, and the Senate has voted him the name Dacicus.', under: 'trajan_f', after: { war: 'dacia', chapter: 'winter_raid' } },
  { y: 107, m: 5, name: 'Trajan', over: 'Dacia', sight: 'Cartload after cartload of King Decebalus\' gold rolls past, and the games that follow are to last a hundred and twenty-three days.', under: 'trajan_f', after: { war: 'dacia', chapter: 'sarmizegetusa' } },
  { y: 166, m: 9, name: 'Marcus Aurelius and Lucius Verus', over: 'Parthia', sight: 'The emperors\' children ride in the procession, Marcus\' little sons among them.', under: 'marcus', two: true },
  { y: 176, m: 11, name: 'Marcus Aurelius and his son Commodus', over: 'the Germans and the Sarmatians', sight: 'Commodus, fifteen years old, runs beside his father\'s chariot in the Circus.', under: 'marcus', alive: ['commodus'], two: true },
  { y: 180, m: 9, name: 'Commodus', over: 'the Germans', sight: 'His favourite Saoterus rides in the chariot behind him, and the young emperor keeps turning round to kiss him in front of the whole city.', under: 'commodus' },
  { y: 274, m: 4, name: 'Aurelian', over: 'Zenobia of Palmyra and Tetricus of Gaul', sight: 'Zenobia walks in golden chains so heavy that a jester must carry them for her, and Tetricus wears Gallic trousers under a scarlet cloak.', under: 'aurelian' },
  { y: 281, m: 5, name: 'Probus', over: 'the Germans and the Blemmyes', sight: 'Captive Blemmyes from beyond Egypt walk in the procession, and the crowd stares at them.', under: 'probus' },
  { y: 303, m: 10, name: 'Diocletian and Maximian', over: 'the Persians and the tribes of the north', sight: 'Painted images of the Persian king\'s wives, sisters and children, taken in the last war, are carried before the chariots.', under: 'diocletian', two: true },
];
/** How long after the day a boy can still be shown it (months). */
const TRIUMPH_WINDOW = 3;
const TRIUMPH_LOG = /^(.+) rides in triumph through the streets of Rome\.$/; // senate.ts, when a general's triumph is decreed
const VICTORY_LOG = /^The war against (.+) in .+ ends in Roman victory\.$/; // military.ts, endWar
/** The newest triumph this boy has not been shown, within TRIUMPH_WINDOW months: one this game recorded, or one from
 *  history under the emperors. Each is shown once (s.flags.childTriumphSeen holds the month of the last one shown). */
export function unseenTriumph(s: GameState): { at: number; name: string; over: string; sight: string; two: boolean } | undefined {
  const now = s.year * 12 + s.month;
  const seen = s.flags.childTriumphSeen ?? -1e9;
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    const when = e.year * 12 + e.month;
    if (now - when > TRIUMPH_WINDOW || when <= seen) break;
    const m = TRIUMPH_LOG.exec(e.text);
    if (!m) continue;
    let over = '';
    for (let j = i - 1; j >= 0 && when - (s.log[j].year * 12 + s.log[j].month) <= 36; j--) { const v = VICTORY_LOG.exec(s.log[j].text); if (v) { over = v[1]; break; } }
    return { at: when, name: m[1], over, sight: '', two: false };
  }
  // the rising Diocletian of the earlier starts is the Diocletian of the triumph (data/interludes.ts 'diocletian_r')
  const ruler = reigningPrinceps(s)?.hist === 'diocletian_r' ? 'diocletian' : reigningPrinceps(s)?.hist;
  const t = IMPERIAL_TRIUMPHS.find((x) => { const when = x.y * 12 + x.m; return when <= now && now - when <= TRIUMPH_WINDOW && when > seen && ruler === x.under && (x.alive ?? []).every((k) => Object.values(s.people).some((p) => p.alive && p.hist === k)) && beatDue(s, x.after) === 'due'; });
  return t ? { at: t.y * 12 + t.m, name: t.name, over: t.over, sight: t.sight, two: !!t.two } : undefined;
}

const CHILD_EVENTS: Record<string, EventDef> = {
  child_schoolmaster: {
    id: 'child_schoolmaster', image: '🪵', title: (_s, c) => SCHOOL_TITLE[String(c.course ?? 'letters')] ?? 'The Teacher\'s Cane',
    weight: (s) => (isWard(s) && s.player.schooling && unseenLessons(s, s.player.schooling.course).length ? 2 : 0), cooldown: 24,
    ctx: (s) => { const course = s.player.schooling?.course ?? ''; const left = unseenLessons(s, course), ok = left.length ? left : schoolScenesFor(course); const v = freshIndex(s, 'schoolScene', SCHOOL_SCENES.length, 2, (i) => ok.includes(i)); s.flags[`schoolScene_s${v}`] = 1; return { v, course }; },
    text: (_s, c) => schoolScene(c).text,
    options: [
      { label: 'Take it without a sound.', hint: () => 'Stress +4; a 30% chance to become stoic', effect: (s) => fx.join('The other boys look at you differently afterwards', fx.stress(s, 4), chance(s, 0.3) && !player(s).traits.includes('stoic') ? fx.addTrait(s, 'stoic') : '') },
      { label: 'Show him that you were right.', labelFn: (_s, c) => schoolScene(c).label,
        hint: (s, c) => { const sc = schoolScene(c); return `${STAT_NAMES[sc.k]} check ${pct(fx.checkChance(s, sc.k, sc.diff))}: he does not cane you again (${STAT_NAMES[sc.k].toLowerCase()} +1, dignitas +1); otherwise he canes you again (stress +8)`; },
        effect: (s, c) => { const sc = schoolScene(c); return fx.roll(s, fx.checkChance(s, sc.k, sc.diff)) ? fx.join(sc.win, fx.improve(s, sc.k), fx.dignitas(s, 1)) : fx.join(sc.lose, fx.stress(s, 8)); } },
      { label: 'Play truant for a week.', hint: () => 'Stress −8; a month of your course is lost', effect: (s) => { if (s.player.schooling) s.player.schooling.months = Math.max(0, s.player.schooling.months - 1); return fx.join('You spend the week at the river', fx.stress(s, -8), 'a month of study lost'); } },
    ],
  },
  child_prize: {
    id: 'child_prize', image: '🏆', title: () => 'A Prize for Declamation',
    weight: (s) => (isWard(s) && myAge(s) >= 11 && (studied(s, 'grammar') || s.player.schooling?.course === 'rhetoric') && (s.flags.boyPrize ?? 0) < PRIZES.length ? 2 : 0), cooldown: 18,
    ctx: (s) => { const v = s.flags.boyPrize ?? 0; s.flags.boyPrize = v + 1; return { v }; },
    text: (_s, c) => at(PRIZES, c.v).text,
    options: [
      { label: 'Give it everything.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: oratory +1, popularity +2; or stress +5`, effect: (s, c) => (fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? fx.join(at(PRIZES, c.v).win, fx.improve(s, 'oratory'), fx.popularity(s, 2)) : fx.join(at(PRIZES, c.v).lose, fx.stress(s, 5))) },
      { label: 'Speak plainly, as a Roman.', hint: () => 'Dignitas +1', effect: (s, c) => fx.join(at(PRIZES, c.v).plain, fx.dignitas(s, 1)) },
    ],
  },
  child_bully: {
    id: 'child_bully', image: '👊', title: (s, c) => `${shortName(s.people[String(c.pid)])}`,
    // one enemy to a boyhood: not beside the one of engine/pueritia.ts (R609)
    weight: (s) => (didAsBoy(s, 'foe1') || didAsBoy(s, 'foe1s') || s.sflags.boyRival ? 0 : childWeight(8, 15, 2)(s)), once: true,
    ctx: (s) => { const p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && !s.families[x.familyId]?.isPlayer && age(s, x) >= myAge(s) + 1 && age(s, x) <= myAge(s) + 4 && !(s.player.friends ?? []).includes(x.id) && !s.flags[`fr_${x.id}`] && x.opinion < 30); return p ? { pid: p.id } : undefined; },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive && !(s.player.friends ?? []).includes(String(c.pid)),
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${shortName(p)}, a bigger boy of the ${gentes(s.families[p.familyId].nomen)}, has decided you are his to torment: your father's name, your clothes, the way you talk. Boys like this grow into men who remember.`; },
    options: [
      { label: 'Fight him.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 6))}: win: martial +1 and he respects you (+15); lose: health −5, stress +6. Either way he will not forget you`, effect: (s, c) => { const p = s.people[String(c.pid)]; s.sflags.boyRival = p.id; if (fx.roll(s, fx.checkChance(s, 'martial', 6))) { addOpinion(p, 15); return fx.join(`You bloody his nose in front of everyone. ${shortName(p)} leaves you alone after that, and almost likes you (opinion +15)`, fx.improve(s, 'martial')); } return fx.join('He is bigger. You go home with a black eye and a torn tunic', fx.health(s, -5), fx.stress(s, 6)); } },
      { label: 'Tell your guardian.', hint: () => 'The trouble stops (stress −3); his house is offended (−8), and the boys call you a tattler', effect: (s, c) => { const p = s.people[String(c.pid)]; s.sflags.boyRival = p.id; addRelation(s, p.familyId, -8); return fx.join('A word between grown men, and it stops', fx.stress(s, -3), 'his house −8'); } },
      { label: 'Win him over with a joke.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: friendship +2 and he warms to you (+10); or stress +5 and his house takes it as an insult`, effect: (s, c) => { const p = s.people[String(c.pid)]; if (fx.roll(s, fx.checkChance(s, 'oratory', 7))) { s.flags[`fr_${p.id}`] = (s.flags[`fr_${p.id}`] ?? 0) + 2; addOpinion(p, 10); return `He laughs despite himself. By the end of the month you are almost friends (friendship +2).`; } remember(s, p.familyId, 'their boy and yours fought as children', 'insult'); s.sflags.boyRival = p.id; return fx.join('The joke falls flat, and he hates you a little more. His house remembers', fx.stress(s, 5)); } },
    ],
  },
  child_fever: {
    id: 'child_fever', image: '🤒', title: () => 'A Childhood Fever',
    weight: (s) => (s.flags.pue_fever ? 0 : childWeight(3, 15, 1.5)(s)), cooldown: 24, // once to a boy
    ctx: (s) => { s.flags.pue_fever = 1; return { v: s.player.generation - 1 }; },
    text: (s, c) => `${at(FEVERS, c.v)[0]} ${s.sflags.nurseDead === s.playerId || !hasAtrium(s) ? (mother(s) ? 'Your mother' : hasAtrium(s) ? 'One of the kitchen women' : 'The woman next door') : 'Your old nurse'} sits by you with wet cloths. ${at(FEVERS, c.v)[1]}`,
    options: [
      { label: 'Send for a Greek doctor.', hint: () => '−300 denarii; health −4', blocked: (s) => (s.player.money < 300 ? 'Not enough money' : null), effect: (s) => fx.join('He bleeds you, starves you and prescribes cabbage, and you recover', fx.money(s, -300), fx.health(s, -4)) },
      { label: 'Trust the old remedies.', hint: () => 'Health −4 to −15', effect: (s) => fx.join(`${!hasAtrium(s) ? 'The women of the stair dose' : s.sflags.nurseDead === s.playerId ? 'The kitchen women dose' : 'Your nurse doses'} you with herbs and old charms`, fx.health(s, -randInt(s, 4, 15))) },
      { label: 'Vow a gift to Febris.', hint: () => 'Health −8; piety +3', blocked: (s) => (isChristian(s) ? 'You are a Christian.' : ritesShut(s)), effect: (s) => fx.join(`${mother(s) ? 'Your mother' : 'Your guardian'} makes the vow at the shrine of Febris on the Palatine`, fx.health(s, -8), pietas(s, 3)) },
    ],
  },
  child_whisper: {
    id: 'child_whisper', image: '🤫', title: () => 'The Old Steward Whispers',
    weight: (s) => (isWard(s) && hasAtrium(s) && !s.flags.guardianFound && (s.flags.guardianSkim ?? 0) > 1000 && myAge(s) >= 9 ? 3 : 0), once: true, // once you have proof, the steward keeps the tally for you (childState.ts)
    text: (s) => `Your father's old steward finds you alone. "Young master, the silver from the dining room went to a dealer in the Velabrum last month. ${guardianOf(s) ? shortName(guardianOf(s)!) : 'Your guardian'} sold it. I have seen the bill of sale."`,
    options: [
      { label: 'Get the bill of sale from him.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 6))}: proof of what has been taken, to use when you come of age; otherwise the bill of sale vanishes`, effect: (s) => { if (fx.roll(s, fx.checkChance(s, 'intrigue', 6))) { s.flags.guardianFound = s.flags.guardianSkim ?? 0; return `He brings it at night. With it, you can prove ${fmtMoney(s.flags.guardianFound)} denarii taken from your estate.`; } return 'The bill of sale has vanished by the time he goes to fetch it.'; } },
      { label: 'Tell your mother.', hint: () => '60%: she finds out what has been taken, and can prove it; otherwise the guardian becomes very careful', blocked: (s) => (mother(s) ? null : 'Your mother is dead.'), effect: (s) => { if (chance(s, 0.6)) { s.flags.guardianFound = s.flags.guardianSkim ?? 0; return `Your mother goes through the accounts herself. ${fmtMoney(s.flags.guardianFound)} denarii, and she can prove it.`; } return 'Your mother asks questions, and the guardian becomes very careful.'; } },
      { label: 'Say nothing: he is a powerful man.', hint: () => 'Stress +4', effect: (s) => fx.stress(s, 4) },
    ],
  },
  child_triumph: {
    id: 'child_triumph', image: '🦅', title: (_s, c) => (c.name ? `The Triumph of ${String(c.name)}` : 'You Watch a Triumph'),
    // only a real triumph, and each one once: one this game recorded in the last few months, or one from history
    weight: (s) => (childWeight(6, 15, 8)(s) && s.player.inRome && unseenTriumph(s) ? 8 : 0), cooldown: 6,
    ctx: (s) => { const t = unseenTriumph(s); if (!t) return undefined; s.flags.childTriumphSeen = t.at; return { name: t.name, over: t.over, sight: t.sight, two: t.two ? 1 : 0, at: t.at }; },
    text: (_s, c) => {
      if (!c.name) return 'The whole city is in the streets. Wagons of gold, captive kings in chains, placards of conquered towns, the legions singing filthy songs about their general, and the general himself, painted red like Jupiter, in a gilded chariot. Behind him a slave holds the golden crown, and whispers.';
      const two = Number(c.two) === 1;
      return `The whole city is in the streets for the triumph of ${String(c.name)}${c.over ? ` over ${String(c.over)}` : ''}. Wagons of gold, captives in chains, placards of conquered towns, the legions singing filthy songs about ${two ? 'their generals' : 'their general'}, and ${two ? 'the generals themselves, painted red like Jupiter, in gilded chariots' : `${String(c.name)} himself, painted red like Jupiter, in a gilded chariot`}.${c.sight ? ` ${String(c.sight)}` : ''} Behind ${two ? 'each of them' : 'him'} a slave holds the golden crown, and whispers.`;
    },
    options: [
      { label: 'One day that will be me.', hint: () => 'Martial +1; 30% chance to become ambitious', effect: (s) => fx.join('You do not sleep for a week', fx.improve(s, 'martial'), chance(s, 0.3) && !player(s).traits.includes('ambitious') ? fx.addTrait(s, 'ambitious') : '') },
      { label: 'Ask what the slave is whispering.', hint: () => 'Learning +1', effect: (s) => fx.join('"Remember you are mortal," an old man behind you says. You think about that for a long time', fx.improve(s, 'learning')) },
      { label: 'Count the gold.', hint: () => 'Stewardship +1', effect: (s) => fx.improve(s, 'stewardship') },
    ],
  },
  child_famous: {
    id: 'child_famous', image: '🏛', title: (s, c) => `${shortName(s.people[String(c.pid)])} Notices You`,
    weight: (s) => ((s.flags.boyFamous ?? 0) < FAMOUS.length ? childWeight(8, 15, 2)(s) : 0), cooldown: 24,
    ctx: (s) => { const ps = Object.values(s.people).filter((p) => p.alive && p.hist && p.gender === 'm' && age(s, p) >= 25 && !s.families[p.familyId]?.isPlayer && inRomeNow(s, p)); const left = ps.filter((p) => !s.flags[`pue_met_${p.id}`]); if (!left.length) return undefined; const p = pick(s, left), v = s.flags.boyFamous ?? 0; s.flags.boyFamous = v + 1; s.flags[`pue_met_${p.id}`] = 1; return { pid: p.id, v }; },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    text: (s, c) => at(FAMOUS, c.v).text(shortName(s.people[String(c.pid)])),
    options: [
      { label: 'Answer boldly, with your father\'s name and your own.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 6))}: his opinion +20, or +5`, effect: (s, c) => { const p = s.people[String(c.pid)]; const ok = fx.roll(s, fx.checkChance(s, 'oratory', 6)); addOpinion(p, ok ? 20 : 5); return ok ? `${at(FAMOUS, c.v).win} His opinion +20; he will remember you.` : `${at(FAMOUS, c.v).lose} Opinion +5.`; } },
      { label: 'Bow and say nothing.', hint: () => 'His opinion +8', effect: (s, c) => { addOpinion(s.people[String(c.pid)], 8); return `${at(FAMOUS, c.v).bow} Opinion +8.`; } },
    ],
  },
  child_friend_dinner: {
    // once with each friend, at a table that no other friend of this boyhood has (engine/amiciPueri.ts, R609)
    id: 'child_friend_dinner', image: '🍇', title: (s, c) => `Dinner at ${shortName(s.people[String(c.pid)])}'s House`,
    weight: (s) => (isWard(s) && friendsOf(s).some((f) => !dined(s, f.id)) ? 2 : 0), cooldown: 8,
    ctx: (s) => { const f = friendsOf(s).filter((x) => !dined(s, x.id)); if (!f.length) return undefined; const p = pick(s, f); return { pid: p.id, v: tableOf(s, p.id) }; },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    text: (s, c) => { const p = s.people[String(c.pid)]; return p ? table(s, p, c.v).text() : ''; },
    options: [
      { label: 'Impress his father.', labelFn: (s, c) => { const p = s.people[String(c.pid)]; return p ? table(s, p, c.v).say : 'Impress his father.'; },
        hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: his house +10; otherwise his house +2`, effect: (s, c) => { const p = s.people[String(c.pid)], t = table(s, p, c.v); if (fx.roll(s, fx.checkChance(s, 'oratory', 7))) { addRelation(s, p.familyId, 10); return `${t.win} His house +10.`; } addRelation(s, p.familyId, 2); return `${t.lose} His house +2.`; } },
      { label: 'Spend the evening with your friend.', labelFn: (s, c) => { const p = s.people[String(c.pid)]; return p ? table(s, p, c.v).other : 'Spend the evening with your friend.'; },
        hint: () => 'Stress −8', effect: (s, c) => { const p = s.people[String(c.pid)]; return `${p ? table(s, p, c.v).then : 'The two of you talk until somebody comes for you with a lantern.'} ${fx.stress(s, -8) || 'Nothing weighed on you before, and nothing does now'}.`; } },
    ],
  },
  child_lost: {
    id: 'child_lost', image: '🌙', title: (s) => (hasAtrium(s) ? 'Lost in the Subura' : 'Lost Across the River'),
    weight: childWeight(7, 12, 1.5), once: true,
    // a boy of the Subura cannot be lost in it
    text: (s) => `You chased a runaway goat ${hasAtrium(s) ? 'into the Subura' : 'over the river'} and now it is dark: no lamps, upper storeys leaning together overhead, men in doorways watching you.`,
    options: [
      { label: 'Ask a shopkeeper the way.', hint: () => '75%: he takes you home, and becomes a client of the house (clients +1); 25%: he wants paying first (up to −20 denarii)', effect: (s) => (chance(s, 0.75) ? fx.join('A cobbler walks you home and will not take a coin. He comes to the morning salutation ever after', fx.clients(s, 1)) : fx.join('He wants paying first', fx.money(s, -Math.min(20, Math.max(0, s.player.money))))) },
      { label: 'Climb onto a roof and wait for morning.', hint: () => 'Stress +8; martial +1', effect: (s) => fx.join('A long cold night among the roof tiles', fx.stress(s, 8), fx.improve(s, 'martial')) },
    ],
  },
  child_dog: {
    id: 'child_dog', image: '🐕', title: () => 'A Puppy',
    weight: childWeight(4, 13, 1), once: true,
    text: (s) => `The ${hasAtrium(s) ? 'doorkeeper' : 'baker'}'s bitch has had puppies, and one of them follows you everywhere.`,
    options: [
      { label: 'Keep him. Call him Ferox.', hint: () => 'Stress −10; he stays at your side for 10 to 14 years (each month a 50% chance of stress −1)', effect: (s) => { s.flags.childDog = 1; return fx.join('Ferox sleeps on your bed and bites your schoolmaster', fx.stress(s, -10)); } },
      { label: 'A dog is for the door, not the bed.', hint: () => 'Dignitas +1', effect: (s) => fx.dignitas(s, 1) },
    ],
  },
  child_nurse: {
    id: 'child_nurse', image: '🕯', title: () => 'Your Old Nurse',
    weight: (s) => (hasAtrium(s) ? childWeight(9, 15, 1)(s) : 0), once: true,
    text: () => 'Your nurse, the slave woman who raised you, is old and ill. She asks for one thing before she dies: her freedom, so she may die a freedwoman with her name on a stone.',
    options: [
      { label: 'Free her, and pay for the stone.', hint: () => '−200 denarii; dignitas +1, stress −5', blocked: (s) => (s.player.money < 200 ? 'Not enough money' : null), effect: (s) => { s.sflags.nurseDead = s.playerId; return fx.join('She dies a week later, free. The stone reads: "To the best of nurses, from her foster-son"', fx.money(s, -200), fx.dignitas(s, 1), fx.stress(s, -5)); } },
      { label: 'Your guardian will not allow it.', hint: () => 'Stress +6', effect: (s) => { s.sflags.nurseDead = s.playerId; return fx.join('She dies before the month is out, a slave, and there is no stone', fx.stress(s, 6)); } },
    ],
  },
  child_omen: {
    id: 'child_omen', image: '🦅', title: () => 'A Portent',
    weight: childWeight(7, 15, 0.5), once: true,
    text: () => 'You are eating bread out of doors when an eagle drops out of the sky, takes it from your hand, circles the roof, and gives it back. The whole household saw it. By evening half the street has heard.',
    options: [
      { label: 'Let them talk.', hint: () => 'Popularity +3, dignitas +2; 40% chance to become ambitious', effect: (s) => fx.join('The augurs say it means rule. Your mother tells no one, and everyone', fx.popularity(s, 3), fx.dignitas(s, 2), chance(s, 0.4) && !player(s).traits.includes('ambitious') ? fx.addTrait(s, 'ambitious') : '') },
      { label: 'Offer the bread to the gods.', hint: () => 'Piety +4', blocked: (s) => (isChristian(s) ? 'You are a Christian.' : homeRitesShut(s)), effect: (s) => fx.join('It burns on the hearth, before the Lares. Nobody in the house speaks until it is gone', pietas(s, 4)) },
    ],
  },
  child_stepfather: {
    id: 'child_stepfather', image: '💍', title: () => 'Your Mother Has a Suitor',
    weight: (s) => { const m = mother(s); return isWard(s) && m && !m.spouseId && age(s, m) < 42 && suitorOfMother(s) ? 1 : 0; }, once: true,
    text: (s) => `${((w) => (w ? `${fullName(w)}, a senator,` : 'A senator'))(suitorOfMother(s))} has asked for your mother ${mother(s)?.nomen ?? ''}'s hand. She will not marry against your wishes, she says, though the law does not require her to ask.`,
    options: [
      { label: 'Give her your blessing.', hint: () => 'Her opinion +15; a powerful stepfather helps the house (+5 influence)', effect: (s) => { const m = mother(s), w = suitorOfMother(s); if (m) { addOpinion(m, 15); s.sflags.materNupta = m.id; } if (m && w) wedMother(s, m, w); return fx.join(w ? `She marries ${shortName(w)} within the month, and goes to live in his house. You stay in your father\'s, and your stepfather takes an interest in you` : 'She marries within the month, and your stepfather takes an interest in you', fx.influence(s, 5)); } },
      { label: '"My father\'s widow should stay his widow."', hint: () => 'Her opinion −10; dignitas +1', effect: (s) => { const m = mother(s); if (m) addOpinion(m, -10); return fx.join('She sends the senator away, and does not speak to you for a week', fx.dignitas(s, 1)); } },
    ],
  },
  intro_child: {
    id: 'intro_child', image: '🧒', title: () => 'A Boy at the Head of the House',
    text: (s) => {
      const g = guardianOf(s);
      const m = mother(s);
      return `Your father is dead, and ${houseHasMasks(s) ? 'the masks of your ancestors look down on' : 'his house is left to'} a boy of ${myAge(s)}. By law you are head of the house, but until you take the toga of manhood at ${TOGA_AGE} a guardian manages everything: ${g ? `${shortName(g)}, ${g.familyId === s.playerFamilyId ? 'your kinsman' : 'your father\'s old friend'}` : 'whoever the praetor names'}. ${m ? `Your mother ${m.nomen} keeps the house. ` : ''}The estate stands at ${fmtMoney(s.player.money)} denarii${s.player.properties.length ? '' : ', and what the shop makes pays for bread and rent'}.\n\n${myAge(s) < 5 ? 'For now you are small: your nurse\'s stories, games in the atrium, your mother\'s knee. Letters begin at seven, or at five for a quick child. ' : ''}Your months are your own: lessons (enrol in a course: Letters first), the Forum steps, the Campus, the boys who will one day be your colleagues in the Senate. Guardians have been known to help themselves to a ward's estate: if you can read the accounts, you may find out. Most boys come of age at ${TOGA_AGE}; a prodigy may be given the toga at 14 or 15.`;
    },
    options: [
      { label: 'Your father wanted an orator.', hint: () => 'Oratory +1', effect: (s) => fx.improve(s, 'oratory') },
      { label: 'Your father wanted a soldier.', hint: () => 'Martial +1', effect: (s) => fx.improve(s, 'martial') },
      { label: 'Your father wanted a scholar.', hint: () => 'Learning +1', effect: (s) => fx.improve(s, 'learning') },
    ],
  },
  child_masks: {
    id: 'child_masks', image: '🎭', title: () => 'The Masks in the Atrium',
    weight: (s) => (houseHasMasks(s) ? childWeight(3, 6, 2)(s) : 0), once: true,
    text: () => 'In the cupboards of the atrium hang the wax masks of your ancestors, each with a painted label of his offices. At night, by lamplight, they look alive. You cannot sleep.',
    options: [
      { label: 'Ask your mother who they were.', hint: () => 'Learning +1; 30% chance to become ambitious', effect: (s) => fx.join('She tells you about each one: who was consul, who triumphed, who disgraced the house', fx.improve(s, 'learning'), chance(s, 0.3) && !player(s).traits.includes('ambitious') ? fx.addTrait(s, 'ambitious') : '') },
      { label: 'Hide under the blankets.', hint: () => 'Stress +3', effect: (s) => fx.stress(s, 3) },
    ],
  },
  child_tablet: {
    id: 'child_tablet', image: '✍️', title: () => 'Letters on a Wax Tablet',
    weight: (s) => (isWard(s) && myAge(s) >= 4 && myAge(s) <= 6 && !studied(s, 'letters') ? 2 : 0), once: true,
    // Quintilian's book on the orator's schooling came out about AD 95
    text: (s) => `Your mother (or the old Greek who keeps the accounts) cuts the letters into a wax tablet and lets you trace them with a stylus${s.year >= 95 ? ', as Quintilian says every good parent should' : ''}, long before school.`,
    options: [
      { label: 'Trace them until you know them.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 4))}: you can read before school (Letters done, learning +1); otherwise stress +2`, effect: (s) => { if (fx.roll(s, fx.checkChance(s, 'learning', 4))) { (s.player.diplomas ??= []).push('letters'); log(s, 'You learned to read at your mother\'s knee.', 'family'); return fx.join(`At ${myAge(s)} you can read. The household is astonished; Letters is done without school`, fx.improve(s, 'learning')); } return fx.join('The letters swim. You will learn them at school', fx.stress(s, 2)); } },
      { label: 'Draw horses instead.', hint: () => 'Stress −4', effect: (s) => fx.join('The wax is soon a cavalry charge, and nobody has the heart to smooth it out', fx.stress(s, -4)) },
    ],
  },
  child_prodigy: {
    id: 'child_prodigy', image: '✨', title: () => 'They Call You a Prodigy',
    weight: (s) => (isWard(s) && myAge(s) >= 8 && myAge(s) <= 14 && (stat(player(s), 'learning') >= 8 || stat(player(s), 'oratory') >= 8) ? 2 : 0), once: true,
    text: (s) => `Your teacher comes to the house to speak to your ${mother(s) ? 'mother' : 'guardian'}. He has taught a hundred boys; you are something else. You recite Ennius from memory and argue the other side of every set theme. "Push him," he says, "and he will be in the Forum before his beard grows."`,
    options: [
      { label: 'Push me.', hint: () => 'Learning +1, oratory +1, stress +10', effect: (s) => fx.join('Lessons at dawn, lessons by lamplight', fx.improve(s, 'learning'), fx.improve(s, 'oratory'), fx.stress(s, 10)) },
      { label: 'Let me be a boy a little longer.', hint: () => 'Stress −8; popularity +1 among the boys', effect: (s) => fx.join(fx.stress(s, -8), fx.popularity(s, 1)) },
    ],
  },
  // ——— coming of age ———
  child_toga: {
    id: 'child_toga', image: '👦', title: () => 'The Toga of Manhood',
    text: (s) => {
      const g = guardianOf(s);
      const found = s.flags.guardianFound ?? 0;
      const early = myAge(s) < TOGA_AGE;
      return `${ritesBanned(s) || isChristian(s) ? early ? 'Your family does not wait for the spring' : 'In March, when it was always done,' : early ? 'Your family does not wait for the Liberalia: on a day the augurs call lucky' : 'At the Liberalia in March'}${(ritesBanned(s) || isChristian(s)) && early ? ':' : ''} you set aside the purple-bordered toga of boyhood${isChristian(s) || homeRitesBanned(s) ? ', and your bulla is put away in a drawer' : ' and dedicate your bulla to the household gods'}. You are ${myAge(s)}, and a man${early ? ', younger than most: the Forum has heard about you' : ''}. ${g?.alive ? `Your guardian ${shortName(g)} hands back the estate: ${s.player.money < 0 ? `a debt of ${fmtMoney(-s.player.money)} denarii` : `${fmtMoney(s.player.money)} denarii`}${s.player.properties.length ? ` and ${s.player.properties.length === 1 ? 'one property' : `${s.player.properties.length} properties`}` : s.player.money < 0 ? ', and nothing else' : ''}.` : 'Your guardianship is over.'}${found ? ` You know he took ${fmtMoney(found)} denarii from it.` : ''}${friendsOf(s).length ? ` Your boyhood friends walk with you to the Forum: ${friendsOf(s).map(shortName).join(', ')}.` : ''}`;
    },
    options: [
      {
        label: 'Sue your guardian for what he took (the action on guardianship).',
        hint: (s) => `${pct(suitOdds(s))} to recover ${fmtMoney(s.flags.guardianFound ?? 0)} denarii and disgrace him (his dignitas −40, his house −25; dignitas +5, popularity +3); if you lose, up to −2,000 denarii in costs, stress +10 and his house −20. Your boyhood friends' houses +5`,
        blocked: (s) => (!(s.flags.guardianFound ?? 0) ? 'You have no proof of anything.' : !guardianOf(s)?.alive ? 'He is dead.' : null),
        effect: (s) => settle(s, 'sue'),
      },
      {
        label: 'Make him repay half, quietly.',
        hint: (s) => `${(s.flags.guardianFound ?? 0) > 1 ? `+${fmtMoney(Math.round((s.flags.guardianFound ?? 0) / 2))} denarii; ` : ''}he stays a friend of the house (his house +5). Your boyhood friends' houses +5`,
        blocked: (s) => (!(s.flags.guardianFound ?? 0) ? 'You have no proof of anything.' : !guardianOf(s)?.alive ? 'He is dead.' : null),
        effect: (s) => settle(s, 'half'),
      },
      {
        label: 'Demand to see the accounts.',
        hint: (s) => `${pct(accountsOdds(s))} you find what he took (he repays 60% to avoid court; his house −5); otherwise his house −5, or −10 if he was honest. Your boyhood friends' houses +5`,
        blocked: (s) => ((s.flags.guardianFound ?? 0) ? 'You already know.' : !guardianOf(s)?.alive ? 'He is dead.' : null),
        effect: (s) => settle(s, 'audit'),
      },
      { label: 'Thank him for his care.', hint: () => 'His house +15, his opinion +10. Your boyhood friends\' houses +5', effect: (s) => settle(s, 'thank') },
    ],
  },
};

function suitOdds(s: GameState): number {
  const g = guardianOf(s);
  const theirs = g ? stat(g, 'oratory') + Math.log10(1 + Math.max(0, g.dignitas)) * 2 : 5;
  return clamp(0.55 + (stat(player(s), 'oratory') - theirs) * 0.03 + (studied(s, 'law') ? 0.08 : 0), 0.15, 0.9);
}

function settle(s: GameState, how: 'sue' | 'half' | 'audit' | 'thank'): string {
  const g = guardianOf(s);
  const found = s.flags.guardianFound ?? 0;
  const skim = s.flags.guardianSkim ?? 0;
  let out = '';
  if (g?.alive) {
    if (how === 'sue') {
      if (rand(s) < suitOdds(s)) {
        g.dignitas = Math.max(0, g.dignitas - 40);
        addRelation(s, g.familyId, -25);
        remember(s, g.familyId, 'you sued him for robbing you as a boy, and won', 'insult');
        out = fx.join(`The praetor finds for you. ${shortName(g)} must repay everything, and the verdict brands him: a guardian who robbed his ward`, fx.money(s, found), fx.dignitas(s, 5), fx.popularity(s, 3));
      } else {
        addRelation(s, g.familyId, -20);
        remember(s, g.familyId, 'you sued him as a boy, and lost', 'insult');
        out = fx.join('His advocates are better than yours. You lose, and pay the costs', fx.money(s, -Math.min(2000, Math.max(0, s.player.money))), fx.stress(s, 10));
      }
    } else if (how === 'half') {
      addRelation(s, g.familyId, 5);
      out = fx.join(`${shortName(g)} pays without argument, and is grateful`, fx.money(s, Math.round(found / 2)));
    } else if (how === 'audit') {
      if (skim > 0 && rand(s) < accountsOdds(s)) {
        addRelation(s, g.familyId, -5);
        out = fx.join(`Your freedmen go through the ledgers and find ${fmtMoney(skim)} denarii missing. ${shortName(g)} repays 60% rather than face a court`, fx.money(s, Math.round(skim * 0.6)));
      } else {
        addRelation(s, g.familyId, skim > 0 ? -5 : -10);
        out = skim > 0 ? 'The ledgers are a fog. Whatever he took stays taken, and he knows you suspected him' : `Every denarius is accounted for, and ${shortName(g)} is hurt that you asked (his house −10)`;
      }
    } else {
      addRelation(s, g.familyId, 15);
      addOpinion(g, 10);
      out = `${shortName(g)} embraces you. His house +15${skim > found ? '' : ''}`;
    }
  } else out = 'There is no one to settle with';
  if (g?.alive) tutorLeft(s, g.id, how === 'sue' ? (out.startsWith('The praetor') ? 'won' : 'lost') : how === 'audit' ? (out.includes('60%') ? 'paid' : 'fog') : how, skim);
  // boyhood friends' houses remember the day
  for (const f of friendsOf(s)) addRelation(s, f.familyId, 5);
  endWardship(s);
  delete s.sflags.guardian;
  delete s.flags.guardianHonesty;
  delete s.flags.guardianSkim;
  delete s.flags.guardianFound;
  s.pending.push({ eventId: 'own_toga', ctx: { after: 1 } });
  return out;
}

Object.assign(EVENTS, CHILD_EVENTS);

// ————— decisions —————
const earlyTogaOdds = (s: GameState): number => {
  if (!guardianOf(s)?.alive) return 0.9;
  if ((s.flags.guardianFound ?? 0) > 0) return 0.9; // he dare not refuse a boy who can prove what he took
  return (s.flags.guardianHonesty ?? 60) >= 50 ? 0.8 : 0.35; // a guardian with his hand in the till wants more time
};

/** The famous boys who took the toga early, as far as a Roman of the year could know them: Octavian at fifteen in
 *  48 BC, Marcus Aurelius at fifteen in AD 136 (DecisionDef.desc is one fixed string, so the names go in the lines
 *  that are written for the year: the requirement and the result). */
export const earlyTogaFamous = (year: number): string => (year >= 136 ? 'Octavian and Marcus Aurelius' : year >= -48 ? 'Octavian' : '');

const CHILD_DECISIONS: DecisionDef[] = [
  {
    id: 'child_early_toga', name: 'Take the Toga Early', group: 'major', cooldown: 12,
    gate: { paths: ['child'], minAge: 14, maxAge: 15 },
    desc: `Most boys come of age at ${TOGA_AGE}, but the day was the family's to choose, and a prodigy might be given the toga at fourteen or fifteen. Your guardian must agree to hand back the estate.`,
    reqs: (s) => [
      req(`A prodigy${earlyTogaFamous(s.year) ? `, as ${earlyTogaFamous(s.year)} ${earlyTogaFamous(s.year).includes(' and ') ? 'were' : 'was'}` : ''}: Grammar finished, and learning or oratory 9+`, isProdigy(s)),
      req('At fourteen, Rhetoric finished as well', myAge(s) >= 15 || studied(s, 'rhetoric')),
    ],
    odds: earlyTogaOdds,
    run: (s) => {
      if (rand(s) < earlyTogaOdds(s)) {
        s.flags[`toga_${s.playerId}`] = 1;
        s.pending.push({ eventId: togaScene(s), ctx: {} });
        return `${guardianOf(s)?.alive ? `${shortName(guardianOf(s)!)} agrees` : orphanBoy(s) ? 'There is nobody to say no' : 'Your family agrees'}: you will put on the toga of manhood at ${myAge(s)}${earlyTogaFamous(s.year) ? `, as ${earlyTogaFamous(s.year)} did` : ''}.`;
      }
      return fx.join(`${guardianOf(s) ? shortName(guardianOf(s)!) : 'Your family'} says you are too young, and that is that, for now`, fx.stress(s, 6));
    },
  },
  {
    id: 'child_new_guardian', name: 'Petition the Praetor for a New Guardian', group: 'personal', once: 'life',
    gate: { paths: ['child'] },
    desc: 'A guardian who robs his ward can be removed: the law calls him "suspect". Your mother\'s kin will bring the case before the praetor.',
    reqs: (s) => [req('Proof that your guardian has taken from the estate', (s.flags.guardianFound ?? 0) > 0), req('A guardian to remove', !!guardianOf(s)?.alive)],
    odds: () => 0.7,
    run: (s) => {
      const old = guardianOf(s)!;
      if (rand(s) < 0.7) {
        addRelation(s, old.familyId, -15);
        const back = Math.round((s.flags.guardianFound ?? 0) * 0.5);
        delete s.sflags.guardian;
        const g = pickGuardianExcept(s, old.id);
        if (g) { s.sflags.guardian = g.id; s.flags.guardianHonesty = randInt(s, 65, 90); }
        s.flags.guardianSkim = Math.max(0, (s.flags.guardianSkim ?? 0) - (s.flags.guardianFound ?? 0));
        delete s.flags.guardianFound;
        return fx.join(`The praetor removes ${shortName(old)} as suspect and makes him repay half of what he took${g ? `; ${shortName(g)} is your guardian now` : ''}`, fx.money(s, back), `his house −15`);
      }
      addRelation(s, old.familyId, -10);
      return fx.join(`The praetor is ${shortName(old)}'s friend. The petition fails, and your guardian knows you tried`, fx.stress(s, 8));
    },
  },
  {
    id: 'child_greek_tutor', name: 'Beg for a Greek Tutor', group: 'personal', once: 'life',
    gate: { paths: ['child'] },
    desc: 'The sons of the best houses have a learned Greek slave at their elbow all day. Ask your guardian to buy you one from the estate.',
    reqs: (s) => [req('4,000 denarii in the estate', s.player.money >= 4000), req('No tutor in the household', !(s.player.household ?? []).some((x) => x.role === 'paedagogus'))],
    odds: (s) => ((s.flags.guardianHonesty ?? 60) >= 40 ? 0.9 : 0.4),
    run: (s) => {
      if (rand(s) < ((s.flags.guardianHonesty ?? 60) >= 40 ? 0.9 : 0.4)) {
        (s.player.household ??= []).push({ id: `sv${s.nextId++}`, name: pick(s, ['Diodotus', 'Antiochus', 'Philemon', 'Menander']), role: 'paedagogus', skill: 7, loyalty: 60, freed: false, since: s.year });
        return fx.join('Your guardian buys a learned Greek from Rhodes, who corrects your accent and your manners. Your courses go half as fast again', fx.money(s, -4000));
      }
      return fx.join('"A waste of money," says your guardian', fx.stress(s, 4));
    },
  },
  {
    id: 'child_troy', name: 'Ride in the Troy Game', group: 'personal', once: 'life',
    gate: { paths: ['child'], from: -29, minAge: 9, maxAge: 14, family: ['noble'] },
    desc: 'Boys of the best families ride intricate manoeuvres in the Circus before the Princeps and all Rome, as Aeneas\' Trojans did at the games in Sicily. A boy who falls may be honoured for it: Augustus gave one a gold torque (after a fall, 40% the Princeps does the same for you).',
    odds: (s) => fx.checkChance(s, 'martial', 5),
    run: (s) => {
      if (rand(s) < fx.checkChance(s, 'martial', 5)) {
        const pr = reigningPrinceps(s);
        if (pr) addOpinion(pr, 10);
        return fx.join('Your squadron wheels and turns without a mistake, and the Circus roars', fx.dignitas(s, 4), fx.popularity(s, 4), pr ? `the Princeps notices you (opinion +10)` : '');
      }
      // Nonius Asprenas was lamed in a fall at the Troy Game, and Augustus gave him a gold torque and the name Torquatus (Suetonius, Augustus 43)
      const pr = reigningPrinceps(s);
      if (pr && rand(s) < 0.4) { addOpinion(pr, 15); s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${player(s).praenomen}, fallen in the Troy Game, was given a gold torque by ${shortName(pr)}.`); return fx.join(`Your horse goes down at the turn, and you are carried off with a broken leg. ${shortName(pr)} comes down from his box himself, and puts a gold torque round your neck in front of all Rome (opinion +15)`, fx.health(s, -15), fx.dignitas(s, 5), fx.popularity(s, 3)); }
      return fx.join('Your horse goes down at the turn. You are carried off; the crowd is kind', fx.health(s, -10), fx.popularity(s, 1));
    },
  },
  {
    id: 'child_page', name: 'Serve as a Page at the Palace', group: 'personal', once: 'life',
    gate: { paths: ['child'], eras: ['principate'], minAge: 12, maxAge: 15 },
    desc: 'The Princeps keeps the sons of good houses at court, to be educated with his own and to learn how power is really done.',
    reqs: (s) => [req('A house of some name (prestige 20+), or a knight\'s fortune', s.families[s.playerFamilyId].prestige >= 20 || !!s.flags.equestrian)],
    run: (s) => {
      const pr = s.princepsId ? s.people[s.princepsId] : undefined;
      if (pr) addOpinion(pr, 15);
      return fx.join('A year among the pages on the Palatine: lessons with the princes, errands for freedmen more powerful than consuls', fx.improve(s, 'intrigue'), fx.improve(s, 'learning'), fx.influence(s, 3), pr ? 'the Princeps knows your face (opinion +15)' : '');
    },
  },
];

function pickGuardianExcept(s: GameState, not: string): Person | undefined {
  const g = pickGuardian(s);
  if (g && g.id !== not) return g;
  return Object.values(s.people).filter((p) => p.alive && p.id !== not && p.gender === 'm' && p.senator && !s.families[p.familyId]?.isPlayer && age(s, p) < 70).sort((a, b) => b.opinion - a.opinion)[0];
}

DECISIONS.push(...CHILD_DECISIONS);
