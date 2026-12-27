// Reditus: the man you exiled comes home. A condemned Roman was not always gone for good. The people could vote him
// home: Metellus Numidicus was recalled by a tribune's law in 98 BC, and a whole day was not long enough for the men
// who met him at the gates (Appian, Civil Wars 1.33). A dictator could restore the condemned wholesale: Caesar had the
// praetors and tribunes carry laws in 49 BC bringing back men convicted in the courts under Pompey (Caesar, Civil War
// 3.1). And a new emperor began with mercy: when Nerva succeeded Domitian in AD 96 the exiles came home, the charge
// of treason was set aside, and the informers were hunted in their turn; Pliny rose in the Senate against Publicius
// Certus, who lost his post and the consulship he had been promised (Dio 68.1; Pliny, Letters 9.13). While a man was
// away his goods were sold under the spear to pay what the court had assessed; when Milo was condemned in 52 BC,
// Cicero's own freedman bought some of them (Cicero, Letters to Atticus 5.8).
//
// Which men count: those your own prosecutions sent away. The hook watches the trial record (s.player.trial with you
// as prosecutor) and, when the trial is over and the defendant is in exile, keeps his name. Exiles come home by the
// ordinary recall in npc.ts (unchanged), by Caesar's amnesty, or by a new emperor's recall, both done here.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, log, newId, player, shortName, stat, vary, yearsBetween } from './util';
import { caesarsWar } from './timeline';
import { CHARGES, estimateConviction, evidenceAgainst, immuneFromTrial, isInformer, scheduleTrial, trialIs, trialWhen, trialChance } from './courts';
import { remember } from './rivalState';
import { PROPERTY_TYPES } from '../data/world';
import { neededWhy } from './historyLock';

type Ctx = Record<string, string | number>;
export type ReturnKind = 'lex' | 'venia' | 'princeps';

export const SALE_PRICE = 5000; // a third of a farm's worth: nobody bids against the accuser
export const SALE = { house: -10, pop: -2, leave: 1 };
export const PEACE = { opinion: 40, house: 20, snub: -4 };
export const AGAIN = { house: -15, pop: -3, evidence: 15 };
export const GIVE = { opinion: 50, house: 25, dignitas: 5, pop: 2 };
export const SHUN = { house: -10 };
export const PARDON = { opinion: 30, house: 15, dignitas: -5, fail: -8 };
export const ANSWER = { win: 4, his: 20 };
export const SILENT = { dignitas: -5, stress: 5 };
/** Losing to him in the Senate: worse for an informer when a new reign is hunting informers. */
export const answerLoss = (c: Ctx) => (c.hard ? { dignitas: 12, influence: 8 } : { dignitas: 8, influence: 5 });
const COOLDOWN = 12;
const MAX_KEPT = 6;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const sgn = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n)}`;
const farmCost = PROPERTY_TYPES.farm.cost;
const P = (s: GameState, c: Ctx): Person => s.people[String(c.pid)];
const chargeName = (k: string | number | undefined) => (CHARGES[String(k ?? '')]?.name ?? 'Extortion').toLowerCase();
const isPrinceps = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId;

// ————— the record: men your prosecutions sent into exile ("id:charge:year", comma-separated) —————
interface Kept { id: string; charge: string; year: number }
export function exilesOf(s: GameState): Kept[] {
  return (s.sflags.reditusExiles ?? '').split(',').filter(Boolean).map((e) => { const [id, charge, y] = e.split(':'); return { id, charge, year: Number(y) }; });
}
function keep(s: GameState, list: Kept[]): void {
  const out = list.slice(-MAX_KEPT).map((k) => `${k.id}:${k.charge}:${k.year}`).join(',');
  if (out) s.sflags.reditusExiles = out; else delete s.sflags.reditusExiles;
}
/** Remember that your prosecution sent this man away. */
export function markExiled(s: GameState, id: string, charge: string, year = s.year): void {
  keep(s, [...exilesOf(s).filter((k) => k.id !== id), { id, charge, year }]);
}

/** The farm you bought at the auction of his goods, if you still hold it. */
export function estateOf(s: GameState, pid: string) {
  const [who, prop] = (s.sflags.reditusEstate ?? '').split('|');
  return who === pid ? s.player.properties.find((x) => x.id === prop) : undefined;
}

/** How a man comes home in this age: by a law of the people, by Caesar's pardon, or by the emperor's leave. */
export function returnKind(s: GameState): ReturnKind {
  if (imperialNames(s)) return 'princeps';
  return s.year >= -49 && s.year <= -44 && caesarsWar(s) ? 'venia' : 'lex';
}
/** A new reign began within the last year: the exiles are recalled and the informers are falling. */
export const newReign = (s: GameState) => s.era === 'principate' && s.flags.reditusNewReign !== undefined && yearsBetween(s.flags.reditusNewReign, s.year) <= 1;

// ————— odds (each effect rolls with the same helper its hint shows) —————
/** He takes your hand at the gate: his feeling for you and your tongue; Caesar's clemency is the fashion (+10%), an
 *  informer in a reign that hunts informers is believed by nobody (−20%). */
export function peaceOdds(s: GameState, c: Ctx): number {
  const p = P(s, c);
  return clamp(0.3 + (p.opinion + 100) / 400 + (stat(player(s), 'oratory') - 8) * 0.02 + (c.kind === 'venia' ? 0.1 : 0) - (c.hard ? 0.2 : 0), 0.1, 0.85);
}
/** Begging him to drop a charge he has already laid is harder than meeting him at the gate. */
export const pardonOdds = (s: GameState, c: Ctx) => clamp(peaceOdds(s, c) - 0.15, 0.05, 0.85);
/** Left alone, he moves against you: the more he hates you the likelier, and a wrathful or crooked man more so. */
export function strikeOdds(s: GameState, c: Ctx): number {
  const p = P(s, c);
  return clamp(0.35 + Math.max(0, -p.opinion) / 250 + (c.hard ? 0.3 : 0) + (p.traits.includes('wrathful') || p.traits.includes('deceitful') ? 0.1 : 0), 0.1, 0.9);
}
/** A second case against a man the people or Caesar sent home: the old evidence is spent (−15). */
export const againStrength = (s: GameState, p: Person) => Math.max(5, evidenceAgainst(s, p) - AGAIN.evidence);
export const againOdds = (s: GameState, p: Person) => estimateConviction(s, p, againStrength(s, p));
/** Your chance of acquittal if you plead his charge yourself, unprepared (the court's own sum). */
export function defenceOdds(s: GameState, c: Ctx): number {
  const keepTrial = s.player.trial;
  s.player.trial = { id: 'est', charge: String(c.charge), prosecutorId: String(c.pid), defendantId: s.playerId, playerRole: 'defendant', strength: Number(c.str), month: s.month, year: s.year, prepared: 0 };
  try { return trialChance(s, 'self'); } finally { s.player.trial = keepTrial; }
}
export const answerOdds = (s: GameState, c: Ctx) => fx.checkChance(s, 'oratory', c.hard ? 11 : 9);
const peaceDignitas = (c: Ctx) => (c.hard ? -4 : c.kind === 'lex' ? 3 : 2);

// ————— the monthly hook —————
export function reditusMonthly(s: GameState): void {
  if (s.gameOver) return;
  watchDock(s);
  watchReign(s);
  amnesty(s);
  settledBack(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled) return;
  if (saleScene(s)) return;
  if (!s.player.inRome) return;
  if (s.flags.reditusAt !== undefined && s.stats.monthsPlayed - s.flags.reditusAt < COOLDOWN) return;
  if (homeScene(s)) return;
  strikeScene(s);
}

/** Watch your prosecutions: while one is pending remember the accused; once it is over, if he is in exile, keep him. */
function watchDock(s: GameState): void {
  const t = s.player.trial;
  const dock = s.sflags.reditusDock;
  if (dock) {
    const [id, charge] = dock.split('|');
    if (t && t.playerRole === 'prosecutor' && t.defendantId === id) return; // not yet heard
    delete s.sflags.reditusDock;
    const p = s.people[id];
    // condemned this year or last (exileNpc sets his earliest recall ten years on)
    if (p?.alive && p.exiled && p.exiledUntil !== undefined && yearsBetween(s.year, p.exiledUntil) >= 8) {
      markExiled(s, id, charge);
      s.sflags.reditusSale = id;
      s.flags.reditusSaleBy = s.stats.monthsPlayed + 2;
    }
  }
  if (t && t.playerRole === 'prosecutor' && t.prosecutorId === s.playerId && t.charge !== 'civil') s.sflags.reditusDock = `${t.defendantId}|${t.charge}`;
}

function restore(p: Person): void { p.exiled = false; delete p.exiledUntil; }
const away = (s: GameState) => exilesOf(s).map((k) => s.people[k.id]).filter((p): p is Person => !!p?.alive && !!p.exiled);

/** A new Caesar recalls the exiles (Nerva in AD 96, Dio 68.1): every man you sent away comes home at once. */
function watchReign(s: GameState): void {
  if (s.era !== 'principate' || !s.princepsId) return;
  const before = s.sflags.reditusReign;
  if (before === s.princepsId) return;
  s.sflags.reditusReign = s.princepsId;
  if (!before || s.princepsId === s.playerId) return;
  s.flags.reditusNewReign = s.year;
  const back = away(s);
  for (const p of back) restore(p);
  if (back.length) log(s, `The new Caesar recalls the exiles. Among those coming home: ${back.map(shortName).join(', ')}, whom you accused.`, 'politics');
}

/** Caesar as dictator restores the condemned (Caesar, Civil War 3.1): December 49 BC, or during 48. */
function amnesty(s: GameState): void {
  if (s.flags.reditusAmnesty || imperialNames(s) || !((s.year === -49 && s.month >= 11) || s.year === -48)) return;
  if (!caesarsWar(s)) return; // no war of Caesar's, no pardons of his
  s.flags.reditusAmnesty = 1;
  if (player(s).currentOffice === 'dictator') return; // you are the dictator: nobody restores them over your head
  const back = away(s);
  for (const p of back) restore(p);
  if (back.length) log(s, `Caesar restores the men condemned in the courts. Among them: ${back.map(shortName).join(', ')}, whom you accused.`, 'politics');
}

/** The month after the verdict: his goods go under the spear. */
function saleScene(s: GameState): boolean {
  const id = s.sflags.reditusSale;
  if (!id) return false;
  const p = s.people[id];
  if (!p?.alive || !p.exiled || s.stats.monthsPlayed > (s.flags.reditusSaleBy ?? 0)) { delete s.sflags.reditusSale; delete s.flags.reditusSaleBy; return false; }
  if (!s.player.inRome || s.player.money < SALE_PRICE || !chance(s, 0.4)) return false;
  delete s.sflags.reditusSale; delete s.flags.reditusSaleBy;
  s.pending.push({ eventId: 'reditus_sale', ctx: { pid: id } });
  return true;
}

/** Months from his recall in which he may still be on the road home. After that he has been back for some time, and stands
 *  for office and pleads like anyone else: nobody meets him at the gate. */
const ROAD_HOME = 4;
function settledBack(s: GameState): void {
  const list = exilesOf(s);
  const stay = list.filter((k) => {
    const p = s.people[k.id], key = `reditusBack_${k.id}`;
    if (!p?.alive || p.exiled) { delete s.flags[key]; return true; }
    s.flags[key] ??= s.stats.monthsPlayed;
    if (s.stats.monthsPlayed - s.flags[key] < ROAD_HOME) return true;
    delete s.flags[key];
    return false;
  });
  if (stay.length !== list.length) keep(s, stay);
}

/** One of your exiles is home again: the scene at the gate. */
function homeScene(s: GameState): boolean {
  const list = exilesOf(s);
  const live = list.filter((k) => s.people[k.id]?.alive);
  if (live.length !== list.length) keep(s, live);
  const back = live.find((k) => !s.people[k.id].exiled);
  if (!back) return false;
  if (isPrinceps(s)) { keep(s, live.filter((k) => k !== back)); return false; } // you are Caesar: you let him home yourself
  // (the last month of his road home it comes without the dice)
  if (!chance(s, 0.5) && s.stats.monthsPlayed - (s.flags[`reditusBack_${back.id}`] ?? 0) < ROAD_HOME - 1) return false;
  keep(s, live.filter((k) => k !== back));
  delete s.flags[`reditusBack_${back.id}`];
  s.flags.reditusAt = s.stats.monthsPlayed;
  const kind = returnKind(s);
  const nova = kind === 'princeps' && newReign(s) ? 1 : 0;
  s.pending.push({ eventId: 'reditus_home', ctx: { pid: back.id, kind, charge: back.charge || 'repetundae', yrs: Number.isFinite(back.year) ? Math.max(1, yearsBetween(back.year, s.year)) : 0, nova, hard: nova && isInformer(s) ? 1 : 0 } });
  return true;
}

/** Arm the man you turned your back on: he strikes when he is ready. */
function arm(s: GameState, c: Ctx): void {
  s.sflags.reditusFoe = `${c.pid}|${c.hard ? 1 : 0}|${c.kind}`;
  s.flags.reditusFoeAt = s.stats.monthsPlayed + randInt(s, 6, 18);
}

/** He strikes first: a charge in the courts under the Republic, an attack in the Senate under the emperors. */
function strikeScene(s: GameState): boolean {
  const foe = s.sflags.reditusFoe;
  if (!foe) return false;
  const [pid, hard, kind] = foe.split('|');
  const p = s.people[pid];
  const at = s.flags.reditusFoeAt ?? 0;
  const drop = () => { delete s.sflags.reditusFoe; delete s.flags.reditusFoeAt; };
  if (!p?.alive || p.exiled || p.opinion >= 20 || s.stats.monthsPlayed > at + 36) { drop(); return false; }
  if (s.stats.monthsPlayed < at || !chance(s, 0.3)) return false;
  const pc = player(s);
  const ctx: Ctx = { pid, hard: Number(hard) || 0, kind: kind || returnKind(s) };
  if (!imperialNames(s) && !s.player.trial && !immuneFromTrial(s)) {
    const risk = Math.max(s.player.repetundaeRisk, s.player.bribeRisk);
    // with years to find witnesses: a crime if there is one, else a suit for the farm you bought, else for anything
    if (risk >= 15) { ctx.charge = s.player.repetundaeRisk > s.player.bribeRisk ? 'repetundae' : 'ambitus'; ctx.str = clamp(Math.round(45 + risk / 2), 20, 90); }
    else { ctx.charge = 'civil'; ctx.str = estateOf(s, pid) ? 60 : 45; }
    ctx.mode = 'charge';
  } else if (pc.senator) ctx.mode = 'senate';
  else return false;
  drop();
  s.flags.reditusAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'reditus_strike', ctx });
  return true;
}

// ————— the scenes —————
const ISLANDS = [
  'The new Caesar has opened the islands. The exiles are coming home, no one may now be charged with treason, and in the Senate the men who informed against them are being named one by one.',
  'There is a new Caesar, and the first thing he has signed is a list. The ships have gone out to the islands with it. Men whom nobody has spoken of aloud for years are being spoken of at dinner.',
  'The new reign has begun with a pardon, as new reigns do. The harbours are full of men with grey beards and one box, asking whether their houses are still standing.',
];
const GATE = [
  'He reaches the gate tomorrow, with his kin and his clients along the road to meet him. Rome is waiting to see where you will stand.',
  'He slept last night at the tenth milestone, and will be at the gate by noon. His sons went out to him on foot. More than one man has asked you today whether you have plans for tomorrow.',
  'He is expected tomorrow. They have hung a wreath on his door, which has not been painted since he left. You will have to be somewhere when he comes in, and it will be noticed where.',
];
function homeText(s: GameState, c: Ctx): string {
  const p = P(s, c), n = shortName(p), salt = Number(p.id.replace(/\D/g, '')) || 0;
  const yrs = Number(c.yrs);
  const when = yrs ? `${yrs} year${yrs === 1 ? '' : 's'} ago` : 'years ago';
  let how: string;
  if (c.kind === 'venia') how = `Caesar is restoring the condemned: men convicted, he says, in a single day, by juries that sat with soldiers around the court. He has had the praetors and tribunes carry the laws, and ${n} is on the list.`;
  else if (c.kind === 'princeps' && c.nova) how = `${vary(s, ISLANDS, salt)}${s.year >= 98 && vary(s, ISLANDS, salt) === ISLANDS[0] ? ' It was done in the same way when Nerva succeeded Domitian.' : ''} ${n} is coming home${c.hard ? ', and everyone in the Curia knows who accused him' : ''}.`;
  else if (c.kind === 'princeps') how = vary(s, [`Caesar, at the prayers of his family, has given ${n} leave to come home.`, `His mother and his sisters have stood in Caesar's way every morning since the autumn, in black. ${n} may come home.`, `Caesar was asked for something at dinner, and was in a good temper, and gave it. ${n} may come home.`], salt);
  else how = `A tribune's bill has passed the tribes: the Roman people have voted ${n} home.${s.year >= -98 ? ' When they recalled Metellus Numidicus in 98 BC, a whole day was not long enough for the men who met him at the gate.' : ''}`;
  const farm = estateOf(s, p.id) ? ` His farm in the Alban hills is yours: you bought it at the auction of his goods.` : '';
  return `${how}\n\nYou accused him of ${chargeName(c.charge)} ${when}, and the jury sent him away.${farm} ${vary(s, GATE, salt + 1)}`;
}

const EV: Record<string, EventDef> = {
  reditus_sale: {
    id: 'reditus_sale', image: '🔱', title: (s, c) => `The Goods of ${shortName(P(s, c))}`,
    valid: (s, c) => !!P(s, c)?.alive && P(s, c).exiled === true,
    text: (s, c) => `${shortName(P(s, c))} has gone into exile, and a spear is planted in the Forum: his goods are being sold to pay what the court assessed. His silver, his slaves, his books, lot after lot. Now the crier calls his farm in the Alban hills, worth ${farmCost.toLocaleString('en-US')} denarii. Nobody in the crowd will bid against the man who accused him, and the bidding has stopped at ${SALE_PRICE.toLocaleString('en-US')} denarii.${s.year > -52 ? ' When Milo was condemned his goods went the same way, and Cicero\'s own freedman bought some of them.' : ''}`,
    options: [
      { label: `Bid, and take it for ${SALE_PRICE.toLocaleString('en-US')} denarii.`, hint: () => `−${SALE_PRICE.toLocaleString('en-US')} denarii; a farm worth ${farmCost.toLocaleString('en-US')} denarii is yours; popularity ${sgn(SALE.pop)}; his house ${sgn(SALE.house)}, and he will know whose it is if he ever comes home`,
        blocked: (s) => (s.player.money < SALE_PRICE ? `You need ${SALE_PRICE.toLocaleString('en-US')} denarii` : null),
        effect: (s, c) => {
          const p = P(s, c);
          const id = newId(s, 'pr');
          s.player.properties.push({ id, type: 'farm', name: `farm once ${shortName(p)}'s`, condition: 70, boughtYear: s.year });
          s.sflags.reditusEstate = `${p.id}|${id}`;
          addRelation(s, p.familyId, SALE.house);
          return fx.join('The hammer falls. A clerk writes your name in the ledger of the sale', fx.money(s, -SALE_PRICE), `a farm worth ${farmCost.toLocaleString('en-US')} denarii is yours`, fx.popularity(s, SALE.pop), `his house ${sgn(SALE.house)}`);
        } },
      { label: 'Leave his bones to others.', hint: () => `Dignitas ${sgn(SALE.leave)}: men notice you did not pick over what the verdict left`,
        effect: (s) => fx.join('You walk out of the Forum. Behind you the bidding starts again, lower.', fx.dignitas(s, SALE.leave)) },
    ],
  },

  reditus_home: {
    id: 'reditus_home', image: '🚪', title: (s, c) => `${shortName(P(s, c))} Comes Home`,
    valid: (s, c) => !!P(s, c)?.alive && !P(s, c).exiled,
    text: homeText,
    options: [
      { label: 'Meet him at the gate and offer your hand.', hint: (s, c) => `${pct(peaceOdds(s, c))} he takes it: his opinion +${PEACE.opinion}, his house +${PEACE.house}, dignitas ${sgn(peaceDignitas(c))}${c.hard ? ' (an informer making up to the man he ruined fools nobody)' : ''}. Otherwise he walks past you: dignitas ${sgn(PEACE.snub)}, and ${pct(strikeOdds(s, c))} he moves against you within a year or two`,
        effect: (s, c) => {
          const p = P(s, c), po = peaceOdds(s, c), so = strikeOdds(s, c);
          if (fx.roll(s, po)) {
            addOpinion(p, PEACE.opinion, 'You met him at the gate when he came home');
            addRelation(s, p.familyId, PEACE.house);
            return fx.join(`You stand at the gate in a plain toga. ${shortName(p)} looks at you a long moment, then gets down and takes your hand. The crowd cheers you both`, `his opinion +${PEACE.opinion}`, `his house +${PEACE.house}`, fx.dignitas(s, peaceDignitas(c)));
          }
          const struck = fx.roll(s, so);
          if (struck) arm(s, c);
          return fx.join(`You hold out your hand. ${shortName(p)} rides past as if you were a milestone, and the whole road sees it`, fx.dignitas(s, PEACE.snub), struck ? 'He has not come home to forget.' : 'He seems content to let you be.');
        } },
      { label: 'Charge him again.', hint: (s, c) => `Popularity ${sgn(AGAIN.pop)} (the city does not love a man who hounds the recalled), his house ${sgn(AGAIN.house)} and remembers it. Trial next month for ${chargeName(c.charge)} on thinner evidence (${againStrength(s, P(s, c))}/100): ${pct(againOdds(s, P(s, c)))} the jury convicts if you plead it yourself, unprepared, and he goes back into exile. It counts toward an informer's name`,
        blocked: (s, c) => (s.player.trial ? 'You already have a case before the courts.' : c.kind === 'princeps' && c.nova ? 'The new Caesar has forbidden charges of treason and is putting the accusers on trial: no court will hear you.' : neededWhy(s, P(s, c)) ?? null),
        effect: (s, c) => {
          const p = P(s, c);
          const str = againStrength(s, p);
          addRelation(s, p.familyId, AGAIN.house);
          remember(s, p.familyId, `you charged ${shortName(p)} again the week he came home from exile`, 'court');
          const broke = scheduleTrial(s, { charge: String(c.charge), prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength: str });
          return fx.join(`You lay the charge before the praetor before ${shortName(p)} has unpacked`, fx.popularity(s, AGAIN.pop), `his house ${sgn(AGAIN.house)}`, 'The trial is next month (Actions, The Courts: prepare your case).', broke);
        } },
      { label: 'Give him back his farm.', hint: () => `The farm (worth ${farmCost.toLocaleString('en-US')} denarii) goes back to him: his opinion +${GIVE.opinion}, his house +${GIVE.house}, dignitas +${GIVE.dignitas}, popularity +${GIVE.pop}`,
        hidden: (s, c) => !estateOf(s, String(c.pid)),
        blocked: (s, c) => (estateOf(s, String(c.pid)) ? null : 'You hold nothing of his.'),
        effect: (s, c) => {
          const p = P(s, c), prop = estateOf(s, p.id)!;
          s.player.properties = s.player.properties.filter((x) => x.id !== prop.id);
          delete s.sflags.reditusEstate;
          addOpinion(p, GIVE.opinion, 'You gave him back his farm');
          addRelation(s, p.familyId, GIVE.house);
          return fx.join(`You meet him at the gate with the deed in your hand. ${shortName(p)} reads it twice, and weeps`, `the farm (worth ${farmCost.toLocaleString('en-US')} denarii) is his again`, `his opinion +${GIVE.opinion}`, `his house +${GIVE.house}`, fx.dignitas(s, GIVE.dignitas), fx.popularity(s, GIVE.pop));
        } },
      { label: 'Stay away from the gate.', hint: (s, c) => `His house ${sgn(SHUN.house)}, and remembers it; ${pct(strikeOdds(s, c))} he moves against you within a year or two (a charge in the courts, or an attack in the Senate)`,
        effect: (s, c) => {
          const p = P(s, c), so = strikeOdds(s, c);
          addRelation(s, p.familyId, SHUN.house);
          remember(s, p.familyId, `${shortName(p)}, whom you had condemned, came home from exile and you stayed away`, 'court');
          const struck = fx.roll(s, so);
          if (struck) arm(s, c);
          return fx.join(`You spend the day at your desk. From the window you can hear the cheering at the gate`, `his house ${sgn(SHUN.house)}`, struck ? 'His friends are already asking who has your accounts.' : 'He has had enough of courts, it seems.');
        } },
    ],
  },

  reditus_strike: {
    id: 'reditus_strike', image: '🗡', title: (s, c) => `${shortName(P(s, c))} Strikes`,
    valid: (s, c) => !!P(s, c)?.alive && !P(s, c).exiled && (c.mode === 'charge' ? !s.player.trial : player(s).senator),
    text: (s, c) => {
      const n = shortName(P(s, c));
      if (c.mode === 'charge') {
        const what = c.charge === 'civil' ? (estateOf(s, String(c.pid)) ? 'he is suing you for the farm you bought at the auction of his goods' : 'he has gone to the praetor: he could find no crime to charge you with, and is suing you over money and land') : `he has laid a charge of ${chargeName(c.charge)} against you before the praetor`;
        return `${n} has not forgotten the years in exile, and he spent them collecting witnesses. This morning ${what}. Half the Forum is delighted: a man who was ruined by an accusation has turned accuser.`;
      }
      return `In the Curia ${n}, grey from his years away, asks leave to speak about the informers. Then he turns and names you, and tells the Senate what his exile cost him.${s.year >= 98 ? ' The fathers remember what Pliny did to Publicius Certus.' : ''}${c.hard ? ' Nobody moves to stop him.' : ''}`;
    },
    options: [
      { label: 'Answer the charge in court.', hint: (s, c) => (c.mode === 'charge' ? `Trial ${trialWhen(s)} for ${chargeName(c.charge)} (his evidence ${c.str}/100): ${pct(defenceOdds(s, c))} you win if you plead it yourself, unprepared (Actions, The Courts: prepare your case). ${c.charge === 'civil' ? 'Lose and you pay damages' : 'Lose and you go into exile'}` : 'He has spoken in the Senate, not in the courts'),
        hidden: (_s, c) => c.mode !== 'charge', blocked: (_s, c) => (c.mode === 'charge' ? null : 'He has spoken in the Senate, not in the courts.'),
        effect: (s, c) => {
          scheduleTrial(s, { charge: String(c.charge), prosecutorId: String(c.pid), defendantId: s.playerId, playerRole: 'defendant', strength: Number(c.str) });
          return `You send for your advocates. The trial ${trialIs(s)} (Actions, The Courts: prepare your case).`;
        } },
      { label: 'Go to his house and ask him to drop it.', hint: (s, c) => `${pct(pardonOdds(s, c))}: he drops it (his opinion +${PARDON.opinion}, his house +${PARDON.house}, dignitas ${sgn(PARDON.dignitas)}); otherwise the trial goes ahead and you begged for nothing (dignitas ${sgn(PARDON.fail)})`,
        hidden: (_s, c) => c.mode !== 'charge', blocked: (_s, c) => (c.mode === 'charge' ? null : 'He has spoken in the Senate, not in the courts.'),
        effect: (s, c) => {
          const p = P(s, c);
          if (fx.roll(s, pardonOdds(s, c))) {
            addOpinion(p, PARDON.opinion, 'You came to his house and asked his pardon');
            addRelation(s, p.familyId, PARDON.house);
            return fx.join(`You wait in his atrium among his clients until he sees you. At the end he lets the charge drop`, `his opinion +${PARDON.opinion}`, `his house +${PARDON.house}`, fx.dignitas(s, PARDON.dignitas));
          }
          scheduleTrial(s, { charge: String(c.charge), prosecutorId: p.id, defendantId: s.playerId, playerRole: 'defendant', strength: Number(c.str) });
          return fx.join(`He keeps you waiting an hour and then sends a slave to say he is not at home. The trial ${trialIs(s)} (Actions, The Courts: prepare your case)`, fx.dignitas(s, PARDON.fail));
        } },
      { label: 'Rise and answer him.', hint: (s, c) => `Oratory check ${pct(answerOdds(s, c))}: dignitas +${ANSWER.win}, and his −${ANSWER.his}; otherwise dignitas −${answerLoss(c).dignitas}, influence −${answerLoss(c).influence}`,
        hidden: (_s, c) => c.mode !== 'senate', blocked: (_s, c) => (c.mode === 'senate' ? null : 'He has gone to the courts, not the Senate.'),
        effect: (s, c) => {
          const p = P(s, c);
          if (fx.roll(s, answerOdds(s, c))) {
            p.dignitas = Math.max(0, p.dignitas - ANSWER.his);
            return fx.join(`You answer him point by point, and end by asking who paid for his journey home. The benches laugh`, fx.dignitas(s, ANSWER.win), `his dignitas −${ANSWER.his}`);
          }
          const l = answerLoss(c);
          return fx.join(`You stand and the words do not come. He waits, politely, until you sit down`, fx.dignitas(s, -l.dignitas), fx.influence(s, -l.influence));
        } },
      { label: 'Sit still and let it pass.', hint: () => `Dignitas ${sgn(SILENT.dignitas)}, stress +${SILENT.stress}`,
        hidden: (_s, c) => c.mode !== 'senate', blocked: (_s, c) => (c.mode === 'senate' ? null : 'He has gone to the courts, not the Senate.'),
        effect: (s) => fx.join('You look at the floor until he has finished. Nobody sits next to you on the way out', fx.dignitas(s, SILENT.dignitas), fx.stress(s, SILENT.stress)) },
    ],
  },
};
Object.assign(EVENTS, EV);
