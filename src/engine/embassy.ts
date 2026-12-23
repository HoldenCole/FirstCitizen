// The old consular's embassy. Rome sent its elder statesmen, not its young men, to tell kings what the Senate wanted.
// Popillius Laenas met Antiochus IV outside Alexandria, drew a circle in the sand round the king with his staff, and
// told him to answer before he stepped out of it. Antiochus left Egypt (Polybius 29.27; Livy 45.12). Other envoys
// were laughed at, or worse.
// The king is one of the powers that stand now (data/powers.ts, engine/foreignState.ts), named as the dated list of
// rulers names him: a strong power cool to Rome, or one making war on a friend of the Roman people (engine/
// foreignWars.ts). What you win or lose at his court moves his people's attitude to Rome and his regard for you; a king
// who yields to the circle takes his army home, and his war on Rome's friend ends.
import { onThrone } from './whoNow';
import type { GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp, pick } from './rng';
import { addStanding, age, hasHeld, log, player, stat } from './util';
import { atWarWithRome, foreignOf, foreignView, powersNow, rulerNow } from './foreignState';
import { POWER_DEFS, footingIn, rulerIn } from '../data/powers';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';
import { noteJourney } from './iterVitae';
import { isDated, restKey } from './foreignWars';
import { clearAllies } from './foreignBonds';
import { crossingHint, voyageRaid } from './praedones';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** The old kings, for a year when no power's quarrel fits (and for scenes queued before the powers existed). */
const KINGS: [number, number, string][] = [[-202, -169, 'the king of Syria, whose army is three days from Alexandria'], [-112, -89, 'the king of Pontus, who has crossed into Cappadocia'], [-118, -106, 'the king of Numidia, who is besieging a city of Rome’s allies'], [-88, -70, 'the king of Armenia, who has taken a province of the Parthians and wants another']];
/** The circle in the sand: your oratory and your fame against a king's pride. */
export const circleOdds = (s: GameState) => Math.min(0.85, 0.3 + stat(player(s), 'oratory') * 0.025 + Math.min(0.25, player(s).dignitas / 2000));
/** What the embassy does at the king's court: his people's attitude to Rome, and his regard for you. */
export const EMBASSY = { winAtt: 8, winYou: 10, loseAtt: -8, loseYou: -10, talkAtt: 4, talkYou: 5 } as const;
/** A power strong enough to need an old consular's name: at least this might, and its attitude to Rome below COOL. */
export const STRONG = 50;
export const COOL = 10;

const stands = (s: GameState, id: string) => !!id && powersNow(s).some((d) => d.id === id);
const friendOfRome = (s: GameState, id: string) => { const d = POWER_DEFS[id]; const st = d ? footingIn(d, s.year) : 'neutral'; return st === 'ally' || st === 'client' || st === 'friend'; };

/** The kings whose quarrel fits an embassy now: a power that stands, has a ruler to receive envoys and is not at war
 *  with Rome, and either makes war on a friend of the Roman people (`foe`) or is strong and cool to Rome. */
export function embassyTargets(s: GameState): { pid: string; foe?: string }[] {
  const out: { pid: string; foe?: string }[] = [];
  // while Valerian was a prisoner in Persia, and until Carus marched there, nobody went to tell the King of Kings what to do
  const shut = (id: string) => id === 'persia' && s.year >= 260 && s.year < 283;
  const ok = (id: string) => !shut(id) && !(id === 'goths' && s.year >= 376) && stands(s, id) && !!rulerNow(s, id) && !atWarWithRome(s, id);
  // history's own wars (dated in data/rivalries.ts) are fought to their own end and told in their own words: no embassy
  // of yours is sent to stop one (R465)
  for (const w of s.foreignWars ?? []) if (!isDated(s, w) && ok(w.by) && stands(s, w.on) && friendOfRome(s, w.on) && !out.some((t) => t.pid === w.by)) out.push({ pid: w.by, foe: w.on });
  for (const d of powersNow(s)) {
    if (out.some((t) => t.pid === d.id) || !ok(d.id)) continue;
    const f = foreignView(s, d.id);
    if (f && f.might >= STRONG && f.attitude < COOL) out.push({ pid: d.id });
  }
  return out;
}

const isQueen = (s: GameState, id: string, name: string) => { const d = POWER_DEFS[id]; return !!d && rulerIn(d, s.year, s.month)?.queen === true && rulerIn(d, s.year, s.month)?.name === name; };
/** As the World tab names him (engine/abroad.ts rulerStyle): "King Antiochus IV of the Seleucid Kingdom", "Chief
 *  Ariovistus of Germania"; a title that is a name of its own is left to theRuler: "Orodes II of Parthia". */
function styled(s: GameState, id: string, name: string): string {
  const d = POWER_DEFS[id];
  if (d.title === 'king') return `${isQueen(s, id, name) ? 'Queen' : 'King'} ${name} of ${d.name}`;
  return /^[A-Z]/.test(d.title) ? `${name} of ${d.name}` : `${d.title.charAt(0).toUpperCase() + d.title.slice(1)} ${name} of ${d.name}`;
}
/** Whom the embassy goes to, as the scene names him; an old scene: the old words. */
const who = (s: GameState, c: Ctx) => (c.pid ? styled(s, String(c.pid), String(c.ruler)) : String(c.king));
const his = (s: GameState, c: Ctx) => (c.pid && isQueen(s, String(c.pid), String(c.ruler)) ? 'her' : 'his');
/** What he is to be told to do. */
const demand = (s: GameState, c: Ctx) => (c.foe ? `take ${his(s, c)} army out of ${POWER_DEFS[String(c.foe)]?.name ?? 'the lands of Rome’s friends'}` : c.pid ? `keep ${his(s, c)} armies back from the lands of Rome’s friends` : 'withdraw');
/** "the king", "the queen", "the King of Kings", "the chief". */
const theRuler = (s: GameState, c: Ctx) => { const d = c.pid ? POWER_DEFS[String(c.pid)] : undefined; return !d ? 'the king' : d.title === 'king' ? (his(s, c) === 'her' ? 'the queen' : 'the king') : `the ${d.title}`; };
/** Who sends you: the Senate, or from 27 BC a living Caesar who is not you. */
const sender = (s: GameState) => (s.year >= -27 && !!s.princepsId && s.princepsId !== s.playerId && !!s.people[s.princepsId]?.alive ? 'Caesar' : 'the Senate');

const OPEN: Opening[] = [
  { text: (s, c) => `${sender(s) === 'Caesar' ? 'Caesar wants' : 'The Senate wants'} ${who(s, c)} told to ${demand(s, c)}, and wants it told by a man whose name kings know. The fathers look at you.` },
  { text: (s, c) => `${c.foe ? `Envoys of ${POWER_DEFS[String(c.foe)]?.people ?? 'Rome’s friends'}, in mourning,` : 'Envoys from Rome’s friends in the East, in mourning,'} have sat on the steps of the Senate house for a month. Now it is decided: a consular of the first rank is to go to ${who(s, c)} and tell him to ${demand(s, c)}. Every head on the benches turns to you.` },
  { text: (s, c) => `The consul calls on you before dawn. ${sender(s) === 'Caesar' ? 'Caesar is sending' : 'The Senate will decree'} an embassy to ${who(s, c)} today, to tell him to ${demand(s, c)}; ${sender(s) === 'Caesar' ? 'he wants' : 'the consul wants'} a man whose name kings know at its head, and has come to ask if it can be you.` },
];

export function embassyMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || s.player.command || onThrone(s)) return; // kings send to Caesar, and Caesar sends other men
  if (!aetasQuiet(s) || age(s, pc) < 55 || !hasHeld(pc, 'consul')) return;
  if (s.stats.monthsPlayed - (s.flags.embassyAt ?? -99) < 60 || !chance(s, 0.02)) return;
  const targets = embassyTargets(s), kings = KINGS.filter(([a, b]) => s.year >= a && s.year <= b).map((x) => x[2]);
  if (!targets.length && !kings.length) return; // no king is on the march this year
  s.flags.embassyAt = s.stats.monthsPlayed;
  const t = targets.length ? pick(s, targets) : undefined;
  const ctx: Ctx = t ? { pid: t.pid, ruler: rulerNow(s, t.pid)!, ...(t.foe ? { foe: t.foe } : {}) } : { king: pick(s, kings) };
  ctx.o = rollOpening(s, 'elder_embassy', OPEN, ctx);
  s.pending.push({ eventId: 'elder_embassy', ctx });
}

/** His court's attitude to Rome and regard for you move; "" for an old scene with no power. */
function court(s: GameState, c: Ctx, att: number, you: number): string {
  const id = c.pid ? String(c.pid) : '';
  if (!id || !stands(s, id)) return '';
  noteJourney(s, id, 'embassy', rulerNow(s, id) ?? POWER_DEFS[id].people); // he went (both 'Go' answers come here): the map of a life (engine/iterVitae.ts, R463)
  const f = foreignOf(s, id);
  const a0 = f.attitude, y0 = f.you ?? 0;
  f.attitude = clamp(a0 + att, -100, 100);
  f.you = clamp(y0 + you, -100, 100);
  const d = POWER_DEFS[id];
  return fx.join(`attitude of ${d.people} to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`);
}
/** The waters of his voyage: the king's people, or for an old scene the old king's. */
const watersOf = (c: Ctx): string => {
  if (c.pid) return String(c.pid);
  const k = String(c.king ?? '');
  return k.includes('Pontus') ? 'pontus' : k.includes('Numidia') ? 'numidia' : k.includes('Armenia') ? 'armenia' : 'seleucids';
};
/** In the raiders' years the voyage home can fall to them (engine/praedones.ts, R502): thrown when he has been, and the
 *  capture scene comes after this one. The way out is not thrown: he reached the king. */
function sailHome(s: GameState, c: Ctx): void {
  const sc = voyageRaid(s, 'home', watersOf(c), 'Italy', 'embassy');
  if (sc) s.pending.push(sc);
}
const seaHint = (s: GameState, c: Ctx) => crossingHint(s, watersOf(c), 'the voyage home');
const courtHint = (s: GameState, c: Ctx, att: number, you: number) => (c.pid && stands(s, String(c.pid)) ? `; ${POWER_DEFS[String(c.pid)].people}: attitude to Rome ${sg(att)}, their regard for you ${sg(you)}` : '');
/** His war on Rome's friend that an embassy can end: not one of history's own (foreignWars.ts isDated), which keeps its
 *  dates and its own last line whatever an embassy of yours does (R465). */
const warToEnd = (s: GameState, c: Ctx) => (c.foe && c.pid ? (s.foreignWars ?? []).find((w) => w.by === String(c.pid) && w.on === String(c.foe) && !isDated(s, w)) : undefined);
/** A king who yields takes his army home: his war on Rome's friend ends as any ordered peace does (its partners go
 *  home and the two peoples rest from each other: foreignWars.ts restKey). */
function withdraw(s: GameState, c: Ctx): string {
  const w = warToEnd(s, c);
  if (!w) return '';
  s.foreignWars = (s.foreignWars ?? []).filter((x) => x !== w);
  clearAllies(s, w);
  s.flags[restKey(w.id)] = s.year;
  return `his army leaves ${POWER_DEFS[String(c.foe)]?.name ?? 'the land he invaded'}, and the war ends`;
}

/** Popilius drew it round a king of Syria who feared Rome (Livy 45.12); the King of Kings feared nobody. */
const kingOfKings = (c: Ctx): boolean => c.pid === 'parthia' || c.pid === 'persia';
const EV: Record<string, EventDef> = {
  elder_embassy: {
    id: 'elder_embassy', image: '🏺', title: () => 'An Embassy to a King',
    // the king must still reign, and his people still stand apart from Rome's wars, when you answer
    valid: (s, c) => !c.pid || (stands(s, String(c.pid)) && rulerNow(s, String(c.pid)) === String(c.ruler) && !atWarWithRome(s, String(c.pid))),
    text: (s, c) => `${openingText(OPEN, s, c)} It is a long voyage for an old man, and ${theRuler(s, c)} may answer with an army.`,
    options: [
      { label: 'Go, and draw the circle in the sand.', blocked: (_s, c) => (kingOfKings(c) ? 'Nobody draws a circle round the King of Kings.' : null), hint: (s, c) => `Health −5 for the voyage${seaHint(s, c)}. ${pct(circleOdds(s))} he yields: dignitas +15, the Optimates +5${courtHint(s, c, EMBASSY.winAtt, EMBASSY.winYou)}${warToEnd(s, c) ? ', and his war on Rome’s friend ends' : ''}. If he laughs at you: dignitas −8${courtHint(s, c, EMBASSY.loseAtt, EMBASSY.loseYou)}`,
        effect: (s, c) => {
          const h = fx.health(s, -5);
          sailHome(s, c);
          if (chance(s, circleOdds(s))) { addStanding(s, 'optimates', 5); log(s, 'A king stood in your circle in the sand, and yielded.', 'good'); return fx.join('You draw the circle round his feet with your staff, and tell him to answer before he steps out of it. He looks at his generals, and then at you, and says he will do what Rome asks', h, fx.dignitas(s, 15), 'Optimates +5', court(s, c, EMBASSY.winAtt, EMBASSY.winYou), withdraw(s, c)); }
          return fx.join('He steps out of the circle, smiling, and his courtiers laugh. You sail home with nothing', h, fx.dignitas(s, -8), court(s, c, EMBASSY.loseAtt, EMBASSY.loseYou));
        } },
      { label: 'Go, and negotiate as old men do.', hint: (s, c) => `Health −5; certain: dignitas +5, influence +5${courtHint(s, c, EMBASSY.talkAtt, EMBASSY.talkYou)}${seaHint(s, c)}`, effect: (s, c) => { s.player.influence += 5; sailHome(s, c); return fx.join('A month of dinners and long letters. He withdraws a little, and calls it his own idea', fx.health(s, -5), fx.dignitas(s, 5), 'influence +5', court(s, c, EMBASSY.talkAtt, EMBASSY.talkYou)); } },
      { label: 'Plead your years, and let a younger man go.', hint: () => 'Dignitas −2', effect: (s) => fx.join('The fathers nod; a younger consular goes, and comes home with your glory', fx.dignitas(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
