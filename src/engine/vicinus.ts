// The neighbour across the river. Rome's frontiers were mostly everyday dealings, not wars: markets on the bank, raids by
// young men, hostages, chiefs who came to the governor's tribunal. When the Tencteri across the Rhine demanded free trade
// at Cologne, the Ubii answered: by day, unarmed, under guard, and paying toll (Tacitus, Histories 4.64–65); the
// Hermunduri alone of the Germans traded deep inside the province, unguarded (Germania 41); Marcus Aurelius fixed the
// days and places of the Marcomanni's and the Quadi's markets, and took them away as a punishment (Dio 72.11.3, 72.15,
// 72.19; Caesar, Gallic War 4.2–3, on what the Germans would and would not buy from traders). Among the Germans a raid
// beyond their own borders was no disgrace, done to train the young (Gallic War 6.23); in AD 50 Chattan raiders came
// into Upper Germany and Pomponius sent the auxiliaries after them (Tacitus, Annals 12.27–28); and in AD 47 Claudius
// called Corbulo back across the Rhine with the Chauci on the run ("happy the Roman generals of old": Annals 11.19–20).
// Guest-friends sealed the tie with a token of bronze, two clasped hands, broken between them (tesserae hospitales).
// Once a command, a governor whose province borders a standing power at peace with Rome comes to know one noble of that
// people, the go-between, and has up to three scenes with him: a market, a raid by the young men, and late in the
// command a request of his own; when the command ends, once he has come at least once, a parting, which may make him a
// guest-friend. The state is sflags.vicProv / vicPower / vicName / vicWho and flags.vicStart / vicAt / vicBeats /
// vicHostage / vicEndAt (cleared in the heir's reset).
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { POWER_DEFS, bordersIn, footingIn } from '../data/powers';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from './foreignState';
import { hostNames, hostTown } from './hospites';
import { rulerMid } from './abroad';
import { provState } from './provstate';
import { provinceNameIn } from '../data/world';
import { reigningPrinceps } from './court';
import { chance, clamp, pick, weightedPick } from './rng';
import { addOpinion, log, sgn } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;

/** The monthly chances of his scenes once each is due: the market, the young men's raid, and his own request (that
 *  one only in the second half of the command's last year, after another of his scenes). */
export const MARKET_CHANCE = 1 / 8;
export const RAID_CHANCE = 1 / 10;
export const ASK_CHANCE = 1 / 4;
/** Months into the command before his first scene; months between his scenes; months after any other scene of his
 *  court (envoys, letters, embassies: ForeignPower.lastAt) before one of his. */
export const VIC_FIRST = 2;
export const VIC_GAP = 6;
export const VIC_COURT_GAP = 3;
/** Months the parting waits for a quiet month before it is let go. */
export const VIC_PART_WAIT = 3;
/** Their regard for you at the parting that makes him your guest-friend there, when you have none among them. */
export const VIC_FRIEND = 30;
/** What each answer does (regard for you and attitude to Rome of his people; the province's prosperity and regard). */
export const MARKET = { guardYou: 5, guardAtt: 3, guardProsp: 2, toll: 2000, openYou: 12, openAtt: 6, openProsp: 5, openRisk: 0.25, openRiskRep: -4, openRiskUnrest: 6, shutYou: -8, shutAtt: -4, shutRep: 2 } as const;
export const RAID = { payYou: 6, payAtt: 2, payRep: 3, payProsp: 2, hostYou: -4, hostAtt: 5, hostDig: 2, strikeDc: 12, winDig: 5, winLoyalty: 5, winYou: -10, winAtt: -8, failDig: -4, failLoyalty: -8, failYou: -5, failProsp: -3, recall: 0.3, recallOp: -5, passRep: -5, passYou: 2 } as const;
export const ASK = { grantYou: 10, grantAtt: 5, wordInf: -3, sonCost: 1000, quarrelLoyalty: -3, offYou: -3 } as const;
export const PART = { tokenYou: 5, gift: 500, giftYou: 4 } as const;
/** The odds that a strike across the border catches the raiders: martial against 12. */
export const strikeOdds = (s: GameState): number => fx.checkChance(s, 'martial', RAID.strikeDc);
/** The chance that Caesar calls you back after a strike that succeeds (none under the Republic, or with no Caesar). */
export const recallOdds = (s: GameState): number => (s.era === 'principate' && reigningPrinceps(s) ? RAID.recall : 0);

const BIT = { market: 1, raid: 2, ask: 4 } as const;
type Beat = keyof typeof BIT;
const ASKS = ['word', 'son', 'quarrel'] as const;

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const now = (s: GameState): number => s.stats.monthsPlayed;
const absMonth = (s: GameState): number => s.year * 12 + s.month; // ForeignPower.lastAt counts absolute months
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const pid = (c: Ctx): string => String(c.power);
const people = (c: Ctx): string => POWER_DEFS[pid(c)]?.people ?? 'the people across the border';
const town = (c: Ctx): string => hostTown(pid(c), String(c.name));
const provN = (s: GameState, c: Ctx): string => provinceNameIn(String(c.prov), s.year);
/** The river that is the frontier, where it is one in that year; else none. */
function river(s: GameState, c: Ctx): string | undefined {
  const id = pid(c), prov = String(c.prov);
  if (id === 'germans' && s.year >= -51) return 'the Rhine';
  if (id === 'parthia' && prov === 'syria' && s.year >= -64) return 'the Euphrates';
  if (['dacians', 'sarmatians', 'goths'].includes(id) && ['pannonia', 'dacia'].includes(prov) && s.year >= 9) return 'the Danube';
  return undefined;
}
/** "King Juba of Numidia stands" or "the chiefs of the Gauls stand": the ruler as the subject of a verb. */
const rulerDoes = (s: GameState, c: Ctx, one: string, many: string): string => `${rulerMid(s, pid(c))} ${rulerNow(s, pid(c)) ? one : many}`;
const across = (s: GameState, c: Ctx): string => { const r = river(s, c); return r ? `across ${r}` : 'across the border'; };
const bank = (s: GameState, c: Ctx): string => { const r = river(s, c); return r ? `on the bank of ${r}` : 'at the border'; };

/** The powers beside a province that could send a go-between: standing, at peace with Rome, not on a war footing. */
export function neighbours(s: GameState, prov: string): string[] {
  return powersNow(s).filter((d) => bordersIn(d, s.year).includes(prov) && !atWarWithRome(s, d.id) && footingIn(d, s.year) !== 'war').map((d) => d.id);
}
/** His people still stand and are at peace with Rome. */
const standing = (s: GameState, id: string): boolean => !!POWER_DEFS[id] && powersNow(s).some((d) => d.id === id) && !atWarWithRome(s, id) && footingIn(POWER_DEFS[id], s.year) !== 'war';
/** Rome is fighting in the province. */
const warHere = (s: GameState, prov: string): boolean => !!s.player.command?.war || s.world.wars.some((w) => w.province === prov);
/** The scene's premise still holds: the command in that province, no war in it, his people at peace with Rome. */
const live = (s: GameState, c: Ctx): boolean => s.player.command?.province === String(c.prov) && !warHere(s, String(c.prov)) && standing(s, pid(c));

/** Weighs the neighbours: a people whose young men raid (one with a war name) three times, a court that knows your name twice. */
export const neighbourWeight = (s: GameState, id: string): number => (POWER_DEFS[id]?.warName ? 3 : 1) * (s.foreign?.[id]?.you !== undefined ? 2 : 1);

const VIC_SFLAGS = ['vicProv', 'vicPower', 'vicName', 'vicWho'];
const VIC_FLAGS = ['vicStart', 'vicAt', 'vicBeats', 'vicHostage', 'vicEndAt'];
function forget(s: GameState): void {
  for (const k of VIC_SFLAGS) delete s.sflags[k];
  for (const k of VIC_FLAGS) delete s.flags[k];
}

/** Each month: notice the command, name the neighbour and his go-between once, queue his scenes, and part at the end. */
export function vicinusMonthly(s: GameState): void {
  if (s.gameOver) return;
  const cmd = s.player.command;
  const prov = s.sflags.vicProv;
  if (prov && (!cmd || cmd.province !== prov)) {
    if (!parting(s)) return; // the parting waits for a quiet month
  }
  if (!cmd || s.player.inRome || warHere(s, cmd.province)) return;
  if (!s.sflags.vicProv) {
    const ids = neighbours(s, cmd.province);
    if (!ids.length) return;
    const id = weightedPick(s, ids, (x) => neighbourWeight(s, x)) ?? ids[0];
    const names = hostNames(s, id);
    s.sflags.vicProv = cmd.province;
    s.sflags.vicPower = id;
    s.sflags.vicName = names.length ? pick(s, names) : 'Cotuatus';
    s.sflags.vicWho = s.playerId;
    s.flags.vicStart = now(s);
    s.flags.vicBeats = 0;
    return;
  }
  const id = String(s.sflags.vicPower);
  if (s.pending.length || !standing(s, id)) return;
  // a ruler of the game's making may come to bear his name: the go-between is never the man who reigns
  if (rulerNow(s, id) === s.sflags.vicName) { const alt = hostNames(s, id).filter((n) => n !== rulerNow(s, id)); if (!alt.length) return; s.sflags.vicName = alt[0]; }
  const t = now(s);
  if (t - (s.flags.vicStart ?? t) < VIC_FIRST) return;
  if (s.flags.vicAt !== undefined && t - s.flags.vicAt < VIC_GAP) return;
  if (absMonth(s) - (s.foreign?.[id]?.lastAt ?? -1e9) < VIC_COURT_GAP) return;
  const done = s.flags.vicBeats ?? 0;
  const late = s.year >= cmd.untilYear && s.month >= 6;
  let beat: Beat | undefined;
  if (late && done && !(done & BIT.ask) && chance(s, ASK_CHANCE)) beat = 'ask';
  else if (!(done & BIT.market) && chance(s, MARKET_CHANCE)) beat = 'market';
  else if (!(done & BIT.raid) && chance(s, RAID_CHANCE)) beat = 'raid';
  if (!beat) return;
  const c: Ctx = { power: id, name: String(s.sflags.vicName), prov: cmd.province };
  if (beat === 'ask') c.ask = pick(s, ASKS.filter((a) => a !== 'son' || !s.flags.vicHostage));
  c.o = rollOpening(s, `vic_${beat}`, OPENS[beat], c);
  s.flags.vicBeats = done | BIT[beat];
  s.flags.vicAt = t;
  foreignOf(s, id).lastAt = absMonth(s);
  s.pending.push({ eventId: `vicinus_${beat}`, ctx: c });
}

/** The command is over: queue the parting if he ever came and his people stand at peace (true when the state is
 *  cleared, false while the parting waits for a quiet month). */
function parting(s: GameState): boolean {
  const id = String(s.sflags.vicPower ?? '');
  const met = (s.flags.vicBeats ?? 0) > 0;
  // an heir does not take his father's leave of a man he never met
  if (!met || !POWER_DEFS[id] || !standing(s, id) || s.sflags.vicWho !== s.playerId) { forget(s); return true; }
  s.flags.vicEndAt ??= now(s);
  if (s.pending.length) {
    if (now(s) - s.flags.vicEndAt >= VIC_PART_WAIT) { forget(s); return true; }
    return false;
  }
  const c: Ctx = { power: id, name: String(s.sflags.vicName), prov: String(s.sflags.vicProv), hostage: s.flags.vicHostage ? 1 : 0 };
  c.o = rollOpening(s, 'vic_part', PART_OPEN, c);
  s.pending.push({ eventId: 'vicinus_farewell', ctx: c });
  forget(s);
  return true;
}

// —— effects ——
/** Move his people's regard for you and attitude to Rome; the text gives the change that really happened. */
function court(s: GameState, c: Ctx, you: number, att = 0): string {
  const f = foreignOf(s, pid(c));
  const y0 = f.you ?? 0, a0 = f.attitude;
  f.you = clamp(y0 + you, -100, 100);
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  return fx.join(`their regard for you ${sgn(f.you - y0)}`, att ? `their attitude to Rome ${sgn(f.attitude - a0)}` : '');
}
const courtHint = (you: number, att = 0): string => fx.join(`their regard for you ${sgn(you)}`, att ? `their attitude to Rome ${sgn(att)}` : '');
/** The province you govern: its prosperity, its regard for your house, its unrest. */
function province(s: GameState, c: Ctx, k: 'prosperity' | 'rep' | 'unrest', d: number): string {
  const ps = provState(s, String(c.prov));
  ps[k] = clamp(ps[k] + d, k === 'rep' ? -100 : 0, 100);
  return `${k === 'rep' ? 'the province\'s regard' : k === 'prosperity' ? 'the province\'s prosperity' : 'the province\'s unrest'} ${sgn(d)}`;
}
function loyalty(s: GameState, d: number): string {
  const cmd = s.player.command;
  if (!cmd) return '';
  const before = cmd.loyalty;
  cmd.loyalty = clamp(before + d, 0, 100);
  return `the legions' loyalty ${sgn(cmd.loyalty - before)}`;
}

// —— openings ——
const MARKET_OPEN: Opening[] = [
  { text: (s, c) => `${String(c.name)} of ${town(c)}, a noble of ${people(c)}, comes to your tribunal with a dozen kinsmen in their best cloaks. They ask for what their fathers had: a market ${bank(s, c)}, where they can sell what they have and buy wine and iron. ${cap1(rulerDoes(s, c, 'stands', 'stand'))} behind the request, he says.` },
  { text: (s, c) => `A rider comes ${across(s, c)} under a green branch: ${String(c.name)} of ${town(c)}, who speaks for ${rulerMid(s, pid(c))}. ${cap1(people(c))} want a market on your side, with days and a place, as between neighbours who mean to stay neighbours.` },
  { text: (s, c) => `Your quaestor reports that traders of ${people(c)} have been selling ${bank(s, c)} in ${provN(s, c)} without leave, and the customs men want them flogged. The next morning ${String(c.name)} of ${town(c)} is at your door: let there be a market, he says, and let it be lawful.` },
];
const RAID_OPEN: Opening[] = [
  { text: (s, c) => `Smoke on the skyline: young men of ${people(c)} have come ${across(s, c)}, burned two farms in ${provN(s, c)} and driven off the cattle. Before your horsemen can saddle, ${String(c.name)} of ${town(c)} rides in under a green branch. The elders did not send them, he swears; among his people a raid beyond their own borders is no disgrace, only a young man's schooling, and he has come to settle it.` },
  { text: (s, c) => `${String(c.name)} of ${town(c)} is waiting in your courtyard at dawn, mud to the knees. Thirty of his people's young men crossed in the night against the elders' word and are out among the farms of ${provN(s, c)}; he has come to make amends before you make war, and ${rulerDoes(s, c, 'wants', 'want')} no war with Rome.` },
  { text: (s, c) => `The village headmen of ${provN(s, c)} come to you in a body: raiders from ${across(s, c)} have taken their cattle and burned a granary. That afternoon ${String(c.name)} of ${town(c)} follows them into your tribunal with an offer. The young men are hot-headed, he says, and the elders ashamed.` },
];
const ASK_OPEN: Opening[] = [
  { text: (_s, c) => `Your command is nearly over, and ${String(c.name)} of ${town(c)} knows it. He comes one last time, on business of his own.` },
  { text: (_s, c) => `${String(c.name)} of ${town(c)} asks to see you alone, without the interpreters, which means it matters to him.` },
  { text: (_s, c) => `A letter in careful, bad Greek, and then the man himself: ${String(c.name)} of ${town(c)} has a favour to ask before Rome sends a governor who does not know him.` },
];
const PART_OPEN: Opening[] = [
  { text: (s, c) => `Your command in ${provN(s, c)} is over, and the baggage is packed.` },
  { text: (s, c) => `Your successor has his lictors and his edict, and you are no longer the governor of ${provN(s, c)}.` },
  { text: (s, c) => `The last of your accounts for ${provN(s, c)} are sealed and the road home is open.` },
];
const OPENS: Record<Beat, Opening[]> = { market: MARKET_OPEN, raid: RAID_OPEN, ask: ASK_OPEN };

const askOf = (c: Ctx): (typeof ASKS)[number] => (ASKS as readonly string[]).includes(String(c.ask)) ? (c.ask as (typeof ASKS)[number]) : 'word';
const whoseHouse = (s: GameState): string => (s.era === 'principate' ? 'Caesar' : 'the Senate');
const askText = (s: GameState, c: Ctx): string => {
  const a = askOf(c);
  if (a === 'son') return `He asks you to take his son, a boy of twelve, into your house, to learn Latin and Roman ways and come home a man Rome knows. The boy's keep and tutors will cost you ${den(ASK.sonCost)}.`;
  if (a === 'quarrel') return `His lord's house is at feud with a neighbouring house that steals horses and men across the valleys. He asks you to send a centurion and a cohort to sit on the border for a season and show whose friend his lord is. The soldiers will grumble at the duty.`;
  return `He asks you to speak for ${people(c)} in Rome: that ${whoseHouse(s)} hear their envoys and count them friends of the Roman people. It will cost you credit with men who think every one of ${people(c)} a raider.`;
};
const grantHint = (c: Ctx): string => {
  const a = askOf(c);
  const cost = a === 'son' ? `−${den(ASK.sonCost)}` : a === 'quarrel' ? `the legions' loyalty ${sgn(ASK.quarrelLoyalty)}` : `influence ${sgn(ASK.wordInf)}`;
  return fx.join(cost, courtHint(ASK.grantYou, ASK.grantAtt));
};

/** Their regard for you now (0 while they do not know your name). */
const regard = (s: GameState, c: Ctx): number => s.foreign?.[pid(c)]?.you ?? 0;
/** He may become your guest-friend at the parting: regard high enough, and no guest-friend among them yet. */
export const tokenDue = (s: GameState, c: Ctx): boolean => regard(s, c) >= VIC_FRIEND && !s.foreign?.[pid(c)]?.friend;
const partBody = (s: GameState, c: Ctx): string => {
  const y = regard(s, c);
  const boy = Number(c.hostage) ? (y < 0 ? ' The boy you took as a hostage goes home with the messenger.' : ' The boy you took as a hostage rides home beside him.') : '';
  const f = s.foreign?.[pid(c)];
  if (y >= 0 && f?.friend === String(c.name)) return `${String(c.name)} of ${town(c)}, your guest-friend, rides with you to the last milestone and embraces you at the parting: the next governor, he says, will have to earn what you were given.${boy}`;
  if (y >= VIC_FRIEND && f?.friend) return `${String(c.name)} of ${town(c)} rides with you to the last milestone, and asks to be remembered to your guest-friend among ${people(c)}, ${f.friend}.${boy}`;
  if (y >= VIC_FRIEND) return `${String(c.name)} of ${town(c)} rides with you to the last milestone. At the parting he takes from his belt a little bronze token, two hands clasped, the sign of guest-friendship that his people and yours both know, and holds it out to be broken between you.${boy}`;
  if (y >= 0) return `${String(c.name)} of ${town(c)} comes to see you off, correct and cool. You were a fair neighbour, he says; the next governor may be worse.${boy}`;
  return `${String(c.name)} of ${town(c)} does not come himself. A boy brings his message: the young men of ${people(c)} remember the governor of ${provN(s, c)}, and the border is not wide.${boy}`;
};

const EV: Record<string, EventDef> = {
  vicinus_market: {
    id: 'vicinus_market', image: '⚖',
    title: (s, c) => (river(s, c) ? 'A Market on the River' : 'A Market on the Border'),
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(MARKET_OPEN, s, c)}\n\nSome governors let their neighbours in by day, unarmed, under guard and paying toll; some trust a friendly people to trade deep in the province with no guard at all. A market feeds a province and binds a people, and it also shows them where the forts are.`,
    options: [
      { label: 'A market under guard, by day, with a toll.',
        hint: () => fx.join(`The treasury +${den(MARKET.toll)}`, `the province's prosperity ${sgn(MARKET.guardProsp)}`, courtHint(MARKET.guardYou, MARKET.guardAtt)),
        effect: (s, c) => {
          s.world.treasury += MARKET.toll;
          log(s, `${cap1(people(c))} come to trade ${bank(s, c)} in ${provN(s, c)} on fixed days, unarmed and under guard, and pay the toll.`, 'world');
          return fx.join('The market opens on the day you fix, with your soldiers at the gate and the customs men at their tables. They grumble at the toll and pay it', `the treasury +${den(MARKET.toll)}`, province(s, c, 'prosperity', MARKET.guardProsp), court(s, c, MARKET.guardYou, MARKET.guardAtt));
        } },
      { label: 'Open the border to their traders freely.',
        hint: () => fx.join(`The province's prosperity ${sgn(MARKET.openProsp)}`, courtHint(MARKET.openYou, MARKET.openAtt), `but a ${pct(MARKET.openRisk)} chance raiders come in with the traders (the province's regard ${sgn(MARKET.openRiskRep)}, its unrest ${sgn(MARKET.openRiskUnrest)})`),
        effect: (s, c) => {
          const bad = fx.roll(s, MARKET.openRisk);
          log(s, `${cap1(people(c))} trade freely in ${provN(s, c)}, by the governor's leave.`, 'world');
          const head = fx.join('Their traders come and go as they please, and the towns of the province fill with cattle, hides and strangers', province(s, c, 'prosperity', MARKET.openProsp), court(s, c, MARKET.openYou, MARKET.openAtt));
          return bad
            ? fx.join(head, 'Some of the strangers were not traders: a farm is robbed by men who knew the road', province(s, c, 'rep', MARKET.openRiskRep), province(s, c, 'unrest', MARKET.openRiskUnrest))
            : fx.join(head, 'No one comes with them who should not');
        } },
      { label: 'Refuse: the border is the border.',
        hint: () => fx.join(courtHint(MARKET.shutYou, MARKET.shutAtt), `the province's regard ${sgn(MARKET.shutRep)} (its towns want no strangers)`),
        effect: (s, c) => {
          log(s, `The governor of ${provN(s, c)} refuses ${people(c)} a market.`, 'world');
          return fx.join('You tell him the border stays shut. The townsmen of the province are glad of it; his kinsmen ride home in silence', court(s, c, MARKET.shutYou, MARKET.shutAtt), province(s, c, 'rep', MARKET.shutRep));
        } },
    ],
  },
  vicinus_raid: {
    id: 'vicinus_raid', image: '🔥',
    title: () => 'The Young Men',
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(RAID_OPEN, s, c)}\n\nHe offers cattle for the farms that were burned. A governor may take them, ask for a hostage to keep the peace, or go after the raiders himself${s.year >= 47 ? '; Claudius called Corbulo back across the Rhine for that, and Corbulo said only: "Happy the Roman generals of old."' : '.'}`,
    options: [
      { label: 'Take his cattle for the burned farms.',
        hint: () => fx.join(`The province's regard ${sgn(RAID.payRep)}`, `its prosperity ${sgn(RAID.payProsp)}`, courtHint(RAID.payYou, RAID.payAtt)),
        effect: (s, c) => {
          log(s, `${cap1(people(c))} pay for a raid on ${provN(s, c)} in cattle, as the governor asked.`, 'world');
          return fx.join('The cattle are driven in and shared among the burned farms, and the young men are beaten by their own fathers', province(s, c, 'rep', RAID.payRep), province(s, c, 'prosperity', RAID.payProsp), court(s, c, RAID.payYou, RAID.payAtt));
        } },
      { label: 'Demand a boy of a noble house as a hostage.',
        hint: () => fx.join(`Dignitas +${RAID.hostDig}`, courtHint(RAID.hostYou, RAID.hostAtt), 'a boy of their nobles lives in your household until the command ends'),
        effect: (s, c) => {
          s.flags.vicHostage = 1;
          log(s, `${cap1(people(c))} give a boy of a noble house to the governor of ${provN(s, c)} as a hostage.`, 'world');
          return fx.join('A boy of twelve comes in with his tutor and a pony, and lives in your household; the raids stop. His people resent it, and fear Rome a little more', fx.dignitas(s, RAID.hostDig), court(s, c, RAID.hostYou, RAID.hostAtt));
        } },
      { label: 'Cross the border after the raiders.',
        hint: (s) => fx.join(`Martial check (${pct(strikeOdds(s))}): you catch them (dignitas +${RAID.winDig}, the legions' loyalty ${sgn(RAID.winLoyalty)}, ${courtHint(RAID.winYou, RAID.winAtt)}${recallOdds(s) ? `; then a ${pct(recallOdds(s))} chance Caesar calls you back across the border${s.year >= 47 ? ', as Claudius called Corbulo' : ''}: Caesar's opinion ${sgn(RAID.recallOp)}` : ''})`, `or they lead you into the woods (dignitas ${sgn(RAID.failDig)}, the legions' loyalty ${sgn(RAID.failLoyalty)}, the province's prosperity ${sgn(RAID.failProsp)}, ${courtHint(RAID.failYou)})`),
        effect: (s, c) => {
          if (fx.roll(s, strikeOdds(s))) {
            const pr = recallOdds(s) ? reigningPrinceps(s) : undefined;
            const back = !!pr && fx.roll(s, RAID.recall);
            if (back && pr) addOpinion(pr, RAID.recallOp, 'a raid across the border');
            log(s, `The governor of ${provN(s, c)} crosses the border and catches the young men of ${people(c)} who raided his province.`, 'world');
            const head = fx.join('Your horsemen cross at first light and catch the raiders at their fires with the cattle still lowing. The survivors are sold, and the elders send to ask for peace', fx.dignitas(s, RAID.winDig), loyalty(s, RAID.winLoyalty), court(s, c, RAID.winYou, RAID.winAtt));
            return back ? fx.join(head, `A letter from Caesar overtakes you: come back across the border and leave his frontier as you found it. You obey${s.year >= 47 ? ', and say what Corbulo said' : ', and say nothing'}`, `Caesar's opinion ${sgn(RAID.recallOp)}`) : head;
          }
          log(s, `Young men of ${people(c)} lead the governor of ${provN(s, c)}'s men into an ambush beyond the border.`, 'world');
          return fx.join('The raiders know the woods and you do not. Your column is ambushed at a ford and comes home with its wounded and without the cattle', fx.dignitas(s, RAID.failDig), loyalty(s, RAID.failLoyalty), province(s, c, 'prosperity', RAID.failProsp), court(s, c, RAID.failYou));
        } },
      { label: 'Let it pass.',
        hint: () => fx.join(`The province's regard ${sgn(RAID.passRep)} (the farms burned unanswered)`, courtHint(RAID.passYou)),
        effect: (s, c) => fx.join('You send him away with a warning and nothing else. The elders think you a reasonable man; the burned farms think otherwise', province(s, c, 'rep', RAID.passRep), court(s, c, RAID.passYou)) },
    ],
  },
  vicinus_ask: {
    id: 'vicinus_ask', image: '🤝',
    title: () => 'His Own Hour',
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(ASK_OPEN, s, c)}\n\n${askText(s, c)}`,
    options: [
      { label: 'Grant what he asks.',
        blocked: (s, c) => (askOf(c) === 'son' && s.player.money < ASK.sonCost ? 'You cannot afford the boy\'s keep.' : null),
        hint: (_s, c) => grantHint(c),
        effect: (s, c) => {
          const a = askOf(c);
          const cost = a === 'son' ? fx.money(s, -ASK.sonCost) : a === 'quarrel' ? loyalty(s, ASK.quarrelLoyalty) : fx.influence(s, ASK.wordInf);
          const what = a === 'son' ? 'The boy comes to your house with a bundle and a hunting knife, and is set to his Latin' : a === 'quarrel' ? 'A centurion and his cohort camp on the border for a season, and the horse-thieves find other valleys' : `You write to Rome for ${people(c)}, and men who owe you favours are asked to remember them`;
          log(s, `The governor of ${provN(s, c)} does a favour for ${String(c.name)} of ${people(c)}.`, 'world');
          return fx.join(what, cost, court(s, c, ASK.grantYou, ASK.grantAtt));
        } },
      { label: 'Put him off: that is for the next governor.',
        hint: () => courtHint(ASK.offYou),
        effect: (s, c) => fx.join('He hears you out, bows, and does not ask again', court(s, c, ASK.offYou)) },
    ],
  },
  vicinus_farewell: {
    id: 'vicinus_farewell', image: '🤝',
    title: () => 'The Parting',
    valid: (s, c) => !!POWER_DEFS[pid(c)] && powersNow(s).some((d) => d.id === pid(c)) && !atWarWithRome(s, pid(c)),
    text: (s, c) => `${openingText(PART_OPEN, s, c)} ${partBody(s, c)}`,
    options: [
      { label: 'Break the bronze token with him.',
        hidden: (s, c) => !tokenDue(s, c),
        blocked: (s, c) => (tokenDue(s, c) ? null : 'He offers no token.'),
        hint: () => fx.join('He becomes your guest-friend among his people', courtHint(PART.tokenYou)),
        effect: (s, c) => {
          const f = foreignOf(s, pid(c));
          if (!f.friend) f.friend = String(c.name);
          log(s, `${String(c.name)} of ${town(c)}, a noble of ${people(c)}, is your guest-friend: you broke a bronze token of clasped hands between you when your command in ${provN(s, c)} ended.`, 'world');
          return fx.join(`You break the token and each keep a hand. ${String(c.name)} is your guest-friend among ${people(c)}, and his sons will be your sons' guest-friends`, court(s, c, PART.tokenYou));
        } },
      { label: 'Leave him a parting gift.',
        blocked: (s) => (s.player.money < PART.gift ? 'You cannot spare it.' : null),
        hint: () => fx.join(`−${den(PART.gift)}`, courtHint(PART.giftYou)),
        effect: (s, c) => { return fx.join('You send him a silver cup and a good sword, and he sends back his thanks', fx.money(s, -PART.gift), court(s, c, PART.giftYou)); } },
      { label: 'Ride on.',
        hint: () => 'Nothing changes',
        effect: (s, c) => { log(s, `The governor of ${provN(s, c)} leaves his province; ${people(c)} watch him go.`, 'world'); return 'You ride on, and the frontier is someone else\'s now.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
