// Named rival candidates: the man nearest you in the race campaigns against you, by name. He wins a
// great house's endorsement (under the emperors, a word from the Palatine), buys votes, spreads stories; you
// answer each move, can prosecute him for bribery, or treat with him to stand down. His campaign shows in the
// race as his own line.
import { caesarInRome } from './presence';
import { dictatorCaesar } from './rulerWords';
import { pollYear, toPolls } from './romanYear';
import { isFreedSon } from './libertusState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { projectRace, senateChooses } from './elections';
import { absMonth, scheduleTrial, trialChance } from './courts';
import { imperialNames } from './factionNames';
import { caesar, caesarsHouse } from './rivalState';
import { figureOf } from '../data/contemporaries';
import { officeship } from '../data/offices';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, fullName, gentes, log, player, seatsFor, shortName } from './util';
import * as fx from './effects';
import { sceneNums } from './sceneRules';
import { neededWhy } from './historyLock';

/** A line chosen for this month without drawing on the RNG: event text is rendered again and again. */
const stableLine = <T,>(s: { stats: { monthsPlayed: number } }, xs: T[]): T => xs[s.stats.monthsPlayed % xs.length];


const pct = (p: number) => `${Math.round(p * 100)}%`;
const EXPOSE_DIFF = 10;
const ANSWER_DIFF = 9;
const COURT_COST = 5;
const TREAT_INFLUENCE = 10;

/**
 * How good the bribery case against a candidate is. Every candidate's agents hand out dinners: proving
 * it in court before the vote is hard, and a man of a great house, with standing of his own, has friends
 * on the jury benches and witnesses who forget.
 */
/** What a rival can say about you: only stories that fit your life. */
function smears(s: GameState): string[] {
  const pc = player(s);
  const wife = pc.spouseId ? s.people[pc.spouseId] : undefined;
  return [
    isFreedSon(s) ? 'that your father was a slave, and what he was sold for' : 'that your grandfather was a freedman who sold fish',
    pc.offices.some((o) => o.office === 'military_tribune') || s.flags.veteran || s.flags.sawBattle || s.flags.italiaRebel || s.player.soldier || s.player.command || s.player.decorations?.length ? 'that you ran from the line in your first campaign' : 'that you have never seen a battle line and never will',
    wife?.alive ? 'that your wife dines with other men' : 'that you keep a Greek flute-girl in a house on the Quirinal',
    'that you owe money to half the bankers of the Forum',
  ];
}

/** The story going round is that he ran in his first campaign (the one the scene shows). */
const ranStory = (s: GameState): boolean => stableLine(s, smears(s)).includes('ran from the line');
/** What he can show for his years at the war: decorations, or the men he served with. */
const warRecord = (s: GameState): boolean => !!s.player.decorations?.length || !!s.flags.veteran || (s.player.soldier?.campaigns ?? 0) > 0;
const recordOdds = (s: GameState): number => Math.min(0.95, 0.7 + 0.08 * (s.player.decorations?.length ?? 0));

export function caseStrength(s: GameState, p: Person): number {
  return clamp(Math.round(42 - (s.families[p.familyId]?.prestige ?? 0) / 5 - p.dignitas / 100), 20, 42);
}

/** The odds of a conviction if you plead it yourself, unprepared (preparing and an advocate raise them). */
export function prosecuteOdds(s: GameState, p: Person): number {
  const keep = s.player.trial;
  s.player.trial = { id: 'est', charge: 'ambitus', prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength: caseStrength(s, p), month: s.month, year: s.year, prepared: 0 };
  const odds = trialChance(s, 'self');
  s.player.trial = keep;
  return odds;
}

export function rivalCandidate(s: GameState): Person | undefined {
  const r = s.player.candidacy?.rival;
  if (!r || r.withdrawn) return undefined;
  const p = s.people[r.id];
  return p?.alive && !p.exiled ? p : undefined;
}

/** The man to beat: the strongest named rival near the line between winning and losing. */
function pickRival(s: GameState): Person | undefined {
  const c = s.player.candidacy!;
  const seats = seatsFor(s, c.office);
  // Caesar himself, standing for a consulship, is no one's rival in the canvass: he does not campaign against a private man
  const rows = projectRace(s, c.office).filter((r) => !r.isPlayer && s.people[r.id] && r.id !== s.princepsId);
  const near = rows.slice(Math.max(0, seats - 1), seats + 2);
  const p = near[0] ?? rows[0];
  return p ? s.people[p.id] : undefined;
}

/** The law against buying votes had nothing left to punish in the city once the emperor made the magistrates, says a jurist who
 *  died about AD 240 (Modestinus, Digest 48.14.1). Under Trajan it was still alive (Pliny, Letters 6.19). */
export const AMBITUS_ENDS = 220;
/** Each month of a campaign: name the rival, and let him move. */
export function rivalCandidatesMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== pollYear(s) || toPolls(s) <= 1 || s.gameOver) return;
  if (!c.rival) {
    const p = pickRival(s);
    if (!p) return;
    c.rival = { id: p.id, push: 0, moves: 0 };
    log(s, `Your chief rival for the ${officeship(c.office)} is ${shortName(p)}${s.families[p.familyId] ? `, of the ${gentes(s.families[p.familyId].nomen)}` : ''}. He means to beat you.`, 'politics');
    return;
  }
  const p = rivalCandidate(s);
  // his moves come as scenes twice in a campaign at most, and in about a third of its months (R531)
  const set = sceneNums(s, 'rivals'); // the player's setting (engine/sceneRules.ts)
  if (!p || s.pending.length || c.rival.moves >= set.scenes || rand(s) > set.chance) return;
  c.rival.moves++;
  const kind = pick(s, c.rival.bribing || s.year >= AMBITUS_ENDS ? ['endorse', 'slander'] : ['endorse', 'bribe', 'slander']);
  s.pending.push({ eventId: `rc_${kind}`, ctx: kind === 'endorse' ? endorsement(s, p, c.office) : { rival: p.id } });
}

/** The great houses that might back a rival under the Republic: never yours, his own, or Caesar's. */
const backers = (s: GameState, p: Person) => Object.values(s.families).filter((f) => !f.isPlayer && f.id !== p.familyId && f.id !== caesarsHouse(s)).sort((a, b) => b.prestige - a.prestige);
/** Who has backed this man in a canvass against you before: house ids, or 'palatine' for a word from Caesar's house. */
const backedBy = (s: GameState, id: string): string[] => (s.sflags[`rcBack_${id}`] ?? '').split(',').filter(Boolean);
const PALATINE = 'palatine';
/** Who casts the votes he is courting: the centuries elect consuls, praetors and censors; the tribes the lesser
 *  magistrates; the plebs alone its own tribunes; and from AD 14 the Senate chooses (elections.ts senateChooses). */
function voters(s: GameState, office: string): string {
  if (senateChooses(s)) return 'the senators who choose the magistrates now';
  if (office === 'consul' || office === 'praetor' || office === 'censor') return 'the centuries';
  return office === 'tribune_plebs' ? 'the tribes of the plebs' : 'the tribes';
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** The First Citizen as the scene names him, with his court. "Caesar" and the Palatine from Augustus' settlement
 *  (27 BC), for a Caesar by name or an emperor of history, and for any Princeps from AD 69, when every emperor took
 *  the name; before 27 BC, or for a First Citizen of another line, he is named for himself and his house: a warlord
 *  who made himself First Citizen in 84 BC has no Palatine and is no emperor (era.ts). Read from the state, no dice. */
interface Court { name: string; of: string; door: string; favour: string; at: string; letters: string; anteroom: string }
function courtOf(s: GameState): Court {
  const p = caesar(s);
  const f = p ? figureOf(p) : undefined;
  const caesarean = s.year >= -27 && (!p || s.year >= 69 || /\b(Caesar|Iulius|Julius)\b/.test(fullName(p)) || f?.reign !== undefined || !!f?.ruler);
  // a court that travels: his word comes to Rome by letter (engine/presence.ts)
  if (caesarean && p && !caesarInRome(s, p)) return { name: 'Caesar', of: "Caesar's", door: "the emperor's door", favour: 'the court', at: 'at the court', letters: "the emperor's letters", anteroom: 'an anteroom of the court' };
  if (caesarean) return { name: 'Caesar', of: "Caesar's", door: "the emperor's door", favour: 'the Palatine', at: 'on the Palatine', letters: "the emperor's letters", anteroom: 'an anteroom on the Palatine' };
  const name = p ? shortName(p) : 'the First Citizen';
  const house = p && s.families[p.familyId] ? `the house of the ${gentes(s.families[p.familyId].nomen)}` : "the First Citizen's house";
  if (dictatorCaesar(s)) return { name: 'Caesar', of: "Caesar's", door: "Caesar's door", favour: "Caesar's house", at: "in Caesar's house", letters: "Caesar's letters", anteroom: "an anteroom in Caesar's house" };
  return { name, of: `${name}'s`, door: p ? "the First Citizen's door" : "his patron's door", favour: house, at: `in ${house}`, letters: "the First Citizen's letters", anteroom: `an anteroom in ${house}` };
}
type Opening = (n: string, h: string, v: string, again: boolean, w: Court) => string;
/** How a great house lets the Forum know it backs him (h: "the Cornelii"); `again`: it backed him at a canvass before. */
const HOUSE_OPENINGS: Opening[] = [
  (n, h, v, again) => `${n} was seen walking down from the Palatine with the head of ${h}, arm in arm. By evening the whole Forum knows: ${again ? 'that house has come out for him again, as it did before, and' : 'that house and'} its clients will vote for him in ${v}.`,
  (n, h, v, again) => `The head of ${h} spent the morning at the elbow of ${n} in the Forum, greeting voters by name and steering them to shake his hand.${again ? ' He did as much at an earlier canvass.' : ''} The clients of the house in ${v} will vote as their patron does.`,
  (n, h, v, again) => `At the morning greeting in the atrium of ${h}, the clients were told whom to vote for, and the name was ${n}.${again ? ' The same name as before: that house does not change its friends.' : ''} Their votes in ${v} are his.`,
  (n, h, v, again) => `${cap(h)} gave a dinner for the leading men of ${v}, and ${n} lay on the couch of honour beside the head of the house.${again ? ' He has lain there before.' : ''} No one needed the meaning explained.`,
  (n, h, v, again) => `An old consular of ${h}, who has not spoken in public for years, had himself carried down to the Forum to stand beside ${n} and tell the crowd he had known the man's grandfather.${again ? ' The house backed him before, and means to see him through.' : ''} Its clients in ${v} took note.`,
];
/** Under a First Citizen the word that matters comes from him: Caesar's own, or a freedman of his, on the Palatine
 *  (w: courtOf, which names a First Citizen of another age or line, and his house, instead). */
const PALATINE_OPENINGS: Opening[] = [
  (n, _h, v, again, w) => `A freedman of ${w.of}, a man who keeps ${w.door} and is richer than most consulars, came to the morning greeting at the house of ${n} and stayed to be seen.${again ? ' He came at an earlier canvass too.' : ''} By noon ${v} know that ${w.favour} looks kindly on him.`,
  (n, _h, v, again, w) => `Asked in passing about ${n}, ${w.name} said that he had served well and that he had known his father. Nothing more, and it was enough.${again ? ` It is not the first time ${w.name} has said it.` : ''} ${cap(v)} had heard it by evening.`,
  (n, _h, v, again, w) => `${n} dined ${w.at} last night among ${w.of} friends, on the couch beside the freedman who answers ${w.letters}.${again ? ' Not for the first time.' : ''} ${cap(v)} are already making room for him.`,
  (n, _h, v, again, w) => `A letter in ${w.of} name, commending ${n} to ${v} for his industry and his loyalty, has been read out in the Forum.${again ? ` ${cap(w.name)} has commended him once before.` : ''} No one who hopes for a province one day will vote against ${w.of} man.`,
];
/** The endorsement scene's details, settled when it is queued (the text rolls no dice): the house (or the Palatine),
 *  which opening (never the one this player saw last), the office, and whether that house has backed him before. */
export function endorsement(s: GameState, p: Person, office: string): Record<string, string | number> {
  const imp = imperialNames(s) ? 1 : 0;
  const before = backedBy(s, p.id);
  let fam = PALATINE;
  if (!imp) {
    // a house that has played its part in this canvass does not play it twice in the same year
    const [y, ids = ''] = (s.sflags.rcSpoken ?? '').split('|'), spoken = s.player.candidacy && y === String(pollYear(s)) ? ids.split(',') : [];
    const top = backers(s, p).filter((f) => !spoken.includes(f.id)).slice(0, 4);
    const old = top.filter((f) => before.includes(f.id));
    fam = (old.length && chance(s, 0.5) ? pick(s, old) : top.length ? pick(s, top) : undefined)?.id ?? '';
    s.sflags.rcSpoken = `${pollYear(s)}|${[...spoken, fam].filter(Boolean).join(',')}`;
  }
  const again = fam && before.includes(fam) ? 1 : 0;
  if (fam && !again) s.sflags[`rcBack_${p.id}`] = [...before, fam].join(',');
  const n = (imp ? PALATINE_OPENINGS : HOUSE_OPENINGS).length;
  const v = pick(s, [...Array(n).keys()].filter((i) => imp * 10 + i !== s.flags.rcEndorseLast));
  s.flags.rcEndorseLast = imp * 10 + v;
  return { rival: p.id, fam, v, imp, office, again };
}
type Ctx = Record<string, string | number>;
/** Read back what endorsement() settled (a scene queued without it, as by an old save, reads the greatest house). */
const isImp = (s: GameState, c: Ctx) => (c.imp !== undefined ? Number(c.imp) === 1 : imperialNames(s));
const houseOf = (s: GameState, c: Ctx) => (c.fam !== undefined ? s.families[String(c.fam)] : (him(s, c) ? backers(s, him(s, c))[0] : undefined));
const houseName = (s: GameState, c: Ctx) => { const f = houseOf(s, c); return f ? `the ${gentes(f.nomen)}` : 'a great house'; };
function endorseText(s: GameState, c: Ctx): string {
  const list = isImp(s, c) ? PALATINE_OPENINGS : HOUSE_OPENINGS;
  const office = String(c.office ?? s.player.candidacy?.office ?? 'quaestor');
  const v = isImp(s, c) && courtOf(s).favour === 'the court' ? 3 : (Number(c.v) || 0) % list.length;
  return list[v](hisName(s, c), houseName(s, c), voters(s, office), Number(c.again) === 1, courtOf(s));
}

const him = (s: GameState, c: Record<string, string | number>) => s.people[String(c.rival)];
const hisName = (s: GameState, c: Record<string, string | number>) => (him(s, c) ? shortName(him(s, c)) : 'your rival');
const live = (s: GameState, c: Record<string, string | number>) => rivalCandidate(s)?.id === String(c.rival);
const push = (s: GameState, d: number) => { const r = s.player.candidacy?.rival; if (r) r.push = Math.max(0, r.push + d); };

const EV: Record<string, EventDef> = {
  rc_endorse: {
    id: 'rc_endorse', image: '🤝', title: (s, c) => (!isImp(s, c) ? `${hisName(s, c)} Wins a Great Name` : courtOf(s).favour === 'the court' ? `${hisName(s, c)} Has a Friend at Court` : courtOf(s).favour === 'the Palatine' ? `${hisName(s, c)} Has a Friend on the Palatine` : dictatorCaesar(s) ? `${hisName(s, c)} Has Caesar's Ear` : `${hisName(s, c)} Has the First Citizen's Ear`),
    valid: live,
    text: (s, c) => `${endorseText(s, c)} His campaign gains +4.`,
    options: [
      { label: 'Call on the house yourself.', labelFn: (s, c) => (!isImp(s, c) ? 'Call on the house yourself.' : courtOf(s).favour === 'the court' ? 'Write to the court yourself.' : courtOf(s).favour === 'the Palatine' ? 'Pay your own call on the Palatine.' : `Pay your own call on ${courtOf(s).name}.`),
        hint: () => `Influence −${COURT_COST}; 50% they split their votes (his gain halved)`, blocked: (s) => (s.player.influence < COURT_COST ? `Needs ${COURT_COST} influence.` : null),
        effect: (s, c) => {
          const spent = fx.influence(s, -COURT_COST); const ok = rand(s) < 0.5; push(s, ok ? 2 : 4);
          const w = courtOf(s);
          const said = isImp(s, c)
            ? w.favour === 'the court' ? (ok ? `The answer is back in three weeks: ${w.name} does not choose the magistrates for the voters. His gain is halved` : 'The answer is back in three weeks, and is two lines long, and thanks you for your good wishes. His gain stands')
            : (ok ? `The freedman lets it be known that ${w.name} does not choose the magistrates for the voters. His gain is halved` : `You wait half a day in ${w.anteroom} and are sent away with compliments. His gain stands`)
            : (ok ? `${cap(houseName(s, c))} agree to let their clients vote as they please. His gain is halved` : 'You are received politely and told nothing. His gain stands');
          return fx.join(said, spent);
        } },
      { label: 'Let him have them.', labelFn: (s, c) => (!isImp(s, c) ? 'Let him have them.' : courtOf(s).name === 'Caesar' ? 'Let it go: one does not quarrel with the Palatine.' : `Let it go: one does not quarrel with ${courtOf(s).name}.`), hint: () => 'His campaign +4',
        effect: (s, c) => { push(s, 4); return isImp(s, c) ? `${cap(courtOf(s).name)} has many friends. You will need to be one of them.` : 'There are other houses.'; } },
    ],
  },
  rc_bribe: {
    id: 'rc_bribe', image: '💰', title: (s, c) => `${hisName(s, c)}'s ${senateChooses(s) ? 'Purses' : 'Divisores'}`,
    valid: live,
    text: (s, c) => (senateChooses(s)
      ? `Your freedmen report that the agents of ${hisName(s, c)} are going from one senator's house to the next with purses: a dinner here, a "gift" there, a loan that nobody will be asked to repay. It is illegal. It also works: his campaign gains +6 if nothing is done.`
      : `Your freedmen report that the agents of ${hisName(s, c)} are going tribe by tribe with purses: a dinner here, a "gift" there, money left with the divisores who deliver the votes. It is illegal. It also works: his campaign gains +6 if nothing is done.`),
    options: [
      { label: 'Prosecute him for bribery.', blocked: (s, c) => (s.player.trial ? 'You already have a case in the courts: it must be heard before you can lay another.' : neededWhy(s, him(s, c)) ?? null), hint: (s, c) => `The praetors try no candidate in the middle of his campaign: the trial comes the month after the vote, and his money keeps working until then (his campaign +6). ${him(s, c) ? `About ${pct(prosecuteOdds(s, him(s, c)))} to convict if you plead it yourself unprepared (more with preparation or an advocate). ` : ''}If he wins a seat and is convicted, he loses it to the next man in the poll, perhaps you; lose, and his house hates you`, effect: (s, c) => {
        push(s, 6);
        const r = s.player.candidacy?.rival;
        if (r) r.bribing = true;
        if (s.player.trial) return 'You already have a case before the courts. It will have to wait.';
        const broke = scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: String(c.rival), playerRole: 'prosecutor', strength: him(s, c) ? caseStrength(s, him(s, c)) : 35 });
        // after the vote, as the law required: the charge cannot take him out of the race
        const due = absMonth(s) + Math.max(0, toPolls(s)) + 1;
        s.player.trial!.year = Math.floor(due / 12); s.player.trial!.month = due - s.player.trial!.year * 12;
        return fx.join('You lay the charge before the praetor. He sets the trial for the month after the elections (Actions: Law to prepare). Until then his money keeps working: his campaign +6', broke);
      } },
      { label: 'Expose him in the Forum.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', EXPOSE_DIFF))}: his campaign −4 and popularity +3; failure: his campaign +6`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', EXPOSE_DIFF))) { push(s, -4); return fx.join(senateChooses(s) ? 'You name the agents in the Forum, one by one, and the houses where they were seen. The crowd hoots them all the way home' : 'You name the divisores from the Rostra, one by one. The crowd hoots his agents out of the Forum', fx.popularity(s, 3)); }
        push(s, 6);
        return 'He has friends in the crowd, and they shout you down. His money keeps working.';
      } },
      { label: 'Outspend him.', hint: () => '−6,000 denarii into your own largesse; his campaign +6 all the same', blocked: (s) => (s.player.money < 6000 ? 'Needs 6,000 denarii.' : null), effect: (s) => {
        push(s, 6);
        const c2 = s.player.candidacy;
        if (c2) c2.spent += 6000;
        s.player.bribeRisk += 8;
        return fx.join('Two can play at dinners', fx.money(s, -6000), 'Bribery exposure +8');
      } },
    ],
  },
  rc_slander: {
    id: 'rc_slander', image: '🗣', title: (s, c) => `What ${hisName(s, c)} Is Saying`,
    valid: live,
    text: (s, c) => `${hisName(s, c)} has a story about you, and he tells it well: ${stableLine(s, smears(s))}. It is going round the barbers' shops.`,
    options: [
      { label: 'Answer him from the Rostra.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', ANSWER_DIFF))}: popularity +3 and his campaign −3; failure: popularity −4`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', ANSWER_DIFF))) { push(s, -3); return fx.join('You turn the story on him so neatly that the crowd repeats your joke instead of his', fx.popularity(s, 3)); }
        return fx.join('Denying it only spreads it further', fx.popularity(s, -4));
      } },
      { label: 'Let your record at the war answer him.', labelFn: (s) => (s.player.decorations?.length ? 'Come down to the Forum with your decorations on.' : 'Bring the men who stood in the line with you.'),
        hidden: (s) => !ranStory(s) || !warRecord(s), blocked: (s) => (!ranStory(s) ? 'That is not what he says of you.' : !warRecord(s) ? 'You have no record at the war to show.' : null),
        hint: (s) => `${pct(recordOdds(s))}: popularity +3 and his campaign −3; otherwise popularity −1`, effect: (s) => {
          if (fx.roll(s, recordOdds(s))) { push(s, -3); return fx.join(s.player.decorations?.length ? 'You do not say a word about it. People look at the silver, and then they look at him, and ask where his is' : 'Your old tent-mates sit in the barbers\' shops for three days, and tell it as it was. Somebody asks what he was doing that summer', fx.popularity(s, 3)); }
          return fx.join('People say that anybody can buy such things, and laugh, though not for long', fx.popularity(s, -1));
        } },
      { label: 'Say nothing.', hint: () => 'Popularity −2', effect: (s) => fx.join('A dignified silence. Some take it for guilt', fx.popularity(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Odds he stands down when you treat with him: the further behind he is, and the warmer his house, the likelier. */
export function treatChance(s: GameState): number {
  const p = rivalCandidate(s);
  if (!p) return 0;
  const rows = projectRace(s, s.player.candidacy!.office);
  const mine = rows.find((r) => r.isPlayer)?.score ?? 0;
  const his = rows.find((r) => r.id === p.id)?.score ?? mine;
  const rel = s.families[p.familyId]?.relation ?? 0;
  return clamp(0.2 + (mine - his) / 60 + rel / 200, 0.05, 0.75);
}
const treatPrice = (s: GameState) => Math.max(5000, Math.round(s.player.money * 0.05));

ACTIONS.push({
  id: 'treat_rival', name: 'Treat with Your Rival', category: 'politics',
  desc: 'Meet your chief rival privately and ask him to stand down this year: a sum for his debts, your support next time, a word to his creditors.',
  visible: (s) => !!rivalCandidate(s),
  blocked: (s) => (s.player.influence < TREAT_INFLUENCE ? `Needs ${TREAT_INFLUENCE} influence.` : s.player.money < treatPrice(s) ? `Needs ${treatPrice(s).toLocaleString()} denarii.` : s.flags.treatYear === s.year ? 'He has heard your offer once this year.' : null),
  odds: treatChance,
  gain: (s) => `Influence −${TREAT_INFLUENCE} and ${treatPrice(s).toLocaleString()} denarii, whether he accepts or not. If he accepts, he leaves the race. One try a year.`,
  run: (s) => {
    const p = rivalCandidate(s)!;
    s.flags.treatYear = s.year;
    const spent = fx.influence(s, -TREAT_INFLUENCE);
    const cost = treatPrice(s);
    const paid = fx.money(s, -cost);
    if (rand(s) < treatChance(s)) {
      s.player.candidacy!.rival!.withdrawn = true;
      addOpinion(p, 10, 'You paid his debts');
      log(s, `${shortName(p)} withdraws from the race.`, 'politics');
      return fx.join(`${shortName(p)} takes your money and announces, with regret, that his health will not allow him to stand this year`, paid, spent);
    }
    addOpinion(p, -5, 'You tried to buy him off');
    push(s, 2);
    return fx.join(`${shortName(p)} keeps your gift and tells everyone you tried to buy him. His campaign +2`, paid, spent);
  },
});

