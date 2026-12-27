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
import { caesar, caesarsHouse, headOf } from './rivalState';
import { figureOf } from '../data/contemporaries';
import { officeship } from '../data/offices';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, fullName, gentes, log, player, seatsFor, shortName } from './util';
import * as fx from './effects';
import { HOUSE_BACKS, PALACE_BACKS, PURSES, PURSES_HOUSE, STORIES } from '../data/petitio';
import { tellIndex, untold } from './told';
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
export function pickRival(s: GameState): Person | undefined {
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
  if (!c || c.play || c.year !== pollYear(s) || toPolls(s) <= 1 || s.gameOver) return; // c.play: his rivals move on the board (engine/comitia.ts)
  if (!c.rival) {
    const p = pickRival(s);
    if (!p) return;
    c.rival = { id: p.id, push: 0, moves: 0 };
    log(s, `Your chief rival for the ${officeship(c.office)} is ${shortName(p)}${s.families[p.familyId] ? `, of the ${gentes(s.families[p.familyId].nomen)}` : ''}. He means to beat you.`, 'politics');
    return;
  }
  const p = rivalCandidate(s);
  // his moves come as scenes once in a campaign at most, and in about a third of its months (R531, R711)
  const set = sceneNums(s, 'rivals'); // the player's setting (engine/sceneRules.ts)
  if (!p || s.pending.length || c.rival.moves >= set.scenes || rand(s) > set.chance) return;
  c.rival.moves++;
  const kind = pick(s, c.rival.bribing || s.year >= AMBITUS_ENDS ? ['endorse', 'slander'] : ['endorse', 'bribe', 'slander']);
  const tellings = [...(kind === 'slander' ? STORIES : senateChooses(s) ? PURSES_HOUSE : PURSES).keys()], heard = `rc_${kind}${kind === 'bribe' && senateChooses(s) ? 'H' : ''}`;
  // a man who has stood ten times has heard it all: the same purse is not opened at his door again (more of them, if he asks for them in the settings)
  if (kind !== 'endorse' && set.scenes < 99 && !untold(s, heard, tellings).length) return;
  // who brings the news of it is settled now, and never the same twice in a life (data/petitio.ts)
  const line = kind === 'endorse' ? 0 : tellIndex(s, heard, tellings);
  s.pending.push({ eventId: `rc_${kind}`, ctx: kind === 'endorse' ? endorsement(s, p, c.office) : { rival: p.id, v: line } });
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
  const n = (imp ? PALACE_BACKS : HOUSE_BACKS).length;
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
  const office = String(c.office ?? s.player.candidacy?.office ?? 'quaestor'), n = hisName(s, c), v = voters(s, office), again = Number(c.again) === 1;
  if (isImp(s, c)) {
    const w = courtOf(s);
    return PALACE_BACKS[w.favour === 'the court' ? 3 : (Number(c.v) || 0) % PALACE_BACKS.length]({ n, v, again, ...w });
  }
  const f = houseOf(s, c), e = f && headOf(s, f);
  return HOUSE_BACKS[(Number(c.v) || 0) % HOUSE_BACKS.length]({ n, h: houseName(s, c), v, again, e: e ? shortName(e) : 'their old man' });
}

const him = (s: GameState, c: Record<string, string | number>) => s.people[String(c.rival)];
const hisName = (s: GameState, c: Record<string, string | number>) => (him(s, c) ? shortName(him(s, c)) : 'your rival');
const live = (s: GameState, c: Record<string, string | number>) => rivalCandidate(s)?.id === String(c.rival);
const push = (s: GameState, d: number) => { const r = s.player.candidacy?.rival; if (r) r.push = Math.max(0, r.push + d); };

const EV: Record<string, EventDef> = {
  rc_endorse: {
    id: 'rc_endorse', image: '🤝', title: (s, c) => (!isImp(s, c) ? `${hisName(s, c)} Wins a Great Name` : courtOf(s).favour === 'the court' ? `${hisName(s, c)} Has a Friend at Court` : courtOf(s).favour === 'the Palatine' ? `${hisName(s, c)} Has a Friend on the Palatine` : dictatorCaesar(s) ? `${hisName(s, c)} Has Caesar's Ear` : `${hisName(s, c)} Has the First Citizen's Ear`),
    valid: live,
    text: (s, c) => endorseText(s, c),
    options: [
      { label: 'Call on the house yourself.', labelFn: (s, c) => (!isImp(s, c) ? 'Call on the house yourself.' : courtOf(s).favour === 'the court' ? 'Write to the court yourself.' : courtOf(s).favour === 'the Palatine' ? 'Pay your own call on the Palatine.' : `Pay your own call on ${courtOf(s).name}.`),
        hint: () => `Influence −${COURT_COST}; 50% they split their votes (his gain halved)`, blocked: (s) => (s.player.influence < COURT_COST ? `Needs ${COURT_COST} influence.` : null),
        effect: (s, c) => {
          const spent = fx.influence(s, -COURT_COST); const ok = rand(s) < 0.5; push(s, ok ? 2 : 4);
          const w = courtOf(s);
          const said = isImp(s, c)
            ? w.favour === 'the court' ? (ok ? `The answer is back in three weeks: ${w.name} does not choose the magistrates for the voters. You leave it lying where people can read it. His campaign +2` : 'The answer is back in three weeks, and is two lines long, and thanks you for your good wishes. His campaign +4')
            : (ok ? `You see a clerk, and then a better clerk. "${w.name} does not choose the magistrates for the voters," says the better one, and has it repeated where it will be heard. His campaign +2` : `You wait half a day in ${w.anteroom}, beside a man who has been coming for a year and has brought his lunch. You are sent away with compliments. His campaign +4`)
            : (ok ? `The old man hears you out. "I promised him my hand on his arm," he says. "I didn't promise him the kitchen boys." His people may vote as they please. His campaign +2` : 'They give you honey wine and a comfortable chair, and somebody asks about your mother. It is an hour before you are back in the street. You have been told nothing at all. His campaign +4');
          return fx.join(said, spent);
        } },
      { label: 'Let him have them.', labelFn: (s, c) => (!isImp(s, c) ? 'Let him have them.' : courtOf(s).name === 'Caesar' ? 'Let it go: one does not quarrel with the Palatine.' : `Let it go: one does not quarrel with ${courtOf(s).name}.`), hint: () => 'His campaign +4',
        effect: (s, c) => { push(s, 4); return isImp(s, c) ? `${cap(courtOf(s).name)} has many friends. You send your rival a note to say how glad you are, and it takes you four attempts. His campaign +4` : 'You bow to them both as you go by, and they bow to you. There are other houses. His campaign +4'; } },
    ],
  },
  rc_bribe: {
    id: 'rc_bribe', image: '💰', title: (s, c) => `${hisName(s, c)}'s ${senateChooses(s) ? 'Purses' : 'Divisores'}`,
    valid: live,
    text: (s, c) => { const list = senateChooses(s) ? PURSES_HOUSE : PURSES; return list[(Number(c.v) || 0) % list.length](hisName(s, c)); },
    options: [
      { label: 'Prosecute him for bribery.', blocked: (s, c) => (s.player.trial ? 'You already have a case in the courts: it must be heard before you can lay another.' : neededWhy(s, him(s, c)) ?? null), hint: (_s, c) => `His campaign +6 meanwhile; the trial comes the month after the vote${him(_s, c) ? `, about ${pct(prosecuteOdds(_s, him(_s, c)))} to convict if you plead it unprepared` : ''}; if he has won a seat he loses it to the next man; lose, and his house hates you`, effect: (s, c) => {
        push(s, 6);
        const r = s.player.candidacy?.rival;
        if (r) r.bribing = true;
        if (s.player.trial) return 'You already have a case before the courts. It will have to wait.';
        const broke = scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: String(c.rival), playerRole: 'prosecutor', strength: him(s, c) ? caseStrength(s, him(s, c)) : 35 });
        // after the vote, as the law required: the charge cannot take him out of the race
        const due = absMonth(s) + Math.max(0, toPolls(s)) + 1;
        s.player.trial!.year = Math.floor(due / 12); s.player.trial!.month = due - s.player.trial!.year * 12;
        return fx.join('You lay the charge before the praetor. He sets the trial for the month after the elections (Actions, The Courts: prepare your case). Until then his money keeps working: his campaign +6', broke);
      } },
      { label: 'Expose him in the Forum.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', EXPOSE_DIFF))}: his campaign −4 and popularity +3; failure: his campaign +6`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', EXPOSE_DIFF))) { push(s, -4); return fx.join(senateChooses(s) ? 'You read out the names in the Forum, and the houses where they were seen, and at what hour. One of the men is there. He is hooted all the way home, with the bag under his arm' : 'You name them from the Rostra, one by one, and what each of them was paid. "I only got thirty!" shouts somebody at the back. They are hooted out of the Forum, and the man at the back is hooted out after them', fx.popularity(s, 3)); }
        push(s, 6);
        return '"And who paid for the beef?" you shout. "He did!" they shout back. "It was very good!" They have had it too, a good many of them. You cannot make yourself heard after that. His campaign +6';
      } },
      { label: 'Outspend him.', hint: () => '−6,000 denarii into your own largesse; his campaign +6 all the same', blocked: (s) => (s.player.money < 6000 ? 'Needs 6,000 denarii.' : null), effect: (s) => {
        push(s, 6);
        const c2 = s.player.candidacy;
        if (c2) c2.spent += 6000;
        s.player.bribeRisk += 8;
        return fx.join('You give them beef. You give them beef and a fish. Your cook asks for two more men, and by the third night they are coming to you from his tables with their napkins still on', fx.money(s, -6000), 'Bribery exposure +8');
      } },
    ],
  },
  rc_slander: {
    id: 'rc_slander', image: '🗣', title: (s, c) => `What ${hisName(s, c)} Is Saying`,
    valid: live,
    text: (s, c) => STORIES[(Number(c.v) || 0) % STORIES.length](hisName(s, c), stableLine(s, smears(s))),
    options: [
      { label: 'Answer him from the Rostra.', hint: (s) => `Oratory check, ${pct(fx.checkChance(s, 'oratory', ANSWER_DIFF))}: popularity +3 and his campaign −3; failure: popularity −4`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', ANSWER_DIFF))) { push(s, -3); return fx.join('You tell it yourself, from the Rostra, and better than he does. You put him into it, holding the horse. By dinner time it is your story that is going round, and he has been asked about the horse twice', fx.popularity(s, 3)); }
        return fx.join('You say that there is no truth in it. "In what?" says somebody in front, who had not heard. He is told. You watch it go back through the crowd, row by row', fx.popularity(s, -4));
      } },
      { label: 'Say nothing.', hint: () => 'Popularity −2', effect: (s) => fx.join('You say nothing. People look at you a moment longer than they used to, when you come in. "He didn\'t deny it," they say', fx.popularity(s, -2)) },
      { label: 'Let your record at the war answer him.', labelFn: (s) => (s.player.decorations?.length ? 'Come down to the Forum with your decorations on.' : 'Bring the men who stood in the line with you.'),
        hidden: (s) => !ranStory(s) || !warRecord(s), blocked: (s) => (!ranStory(s) ? 'That is not what he says of you.' : !warRecord(s) ? 'You have no record at the war to show.' : null),
        hint: (s) => `${pct(recordOdds(s))}: popularity +3 and his campaign −3; otherwise popularity −1`, effect: (s) => {
          if (fx.roll(s, recordOdds(s))) { push(s, -3); return fx.join(s.player.decorations?.length ? 'You do not say a word about it. People look at the silver, and then they look at him, and ask where his is' : 'Your old tent-mates sit in the barbers\' shops for three days, and tell it as it was. Somebody asks what he was doing that summer', fx.popularity(s, 3)); }
          return fx.join('People say that anybody can buy such things, and laugh, though not for long', fx.popularity(s, -1));
        } },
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
  visible: (s) => !!rivalCandidate(s) && !s.player.candidacy?.play,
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

