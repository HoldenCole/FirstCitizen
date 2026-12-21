// Send to the kings for men (Round 513). A Roman general at war asked the kings on his frontier for men, and a great
// Roman's own client king sent them wherever his patron marched: they came, or they sent gifts and excuses.
// - Who can be asked: a court that stands, borders the province the war is fought in, is a client, an ally or a friend
//   of Rome this year (engine/paxSenatus.ts footingNow), and is neither the war's enemy nor at war with Rome; and the
//   commander's own client king (engine/kings.ts), wherever he reigns. A King of Kings sends no Roman his men.
// - Once per war for each court (sflags rexAux_<court> = "<war id>|sent" or "|refused", cleared when the war ends). A
//   king who sits still in the war (engine/fidesRegum.ts) sends no man while it lasts, and one who has not yet given Rome
//   his answer is not asked until he has.
// - The odds (auxOdds, shown on every court): the footing's base, the court's mood towards Rome, a king who kept faith in
//   this war, your own client king, your guest-friend at the court, their regard for you, and how the war goes: kings
//   back the winner (Bocchus weighed Jugurtha against Rome for three years: Sallust, Jugurtha 80–113).
// - The men join the army as one more unit (Legion with auxilia: true), counted in battle like any other (engine/
//   military.ts battleOdds counts the units; their numbers and experience move the army's averages), eating its supply
//   (engine/campaign.ts), and broken like any other in a lost battle. They go home when the war ends or the command does,
//   and slip away by night if their king goes over to the enemy (sflags rexAuxL_<unit id> = "<war id>|<court>").
// History behind the table (sources stay here, never in the player's text):
// - Hiero of Syracuse sent a thousand archers and slingers after Trasimene (Livy 22.37).
// - Masinissa's Numidian horse at Zama (Polybius 15.9–14; Livy 30.33–35); Micipsa sent Jugurtha with Numidian horse and
//   foot to Scipio before Numantia (Sallust, Jugurtha 7).
// - The Aetolian horse at Cynoscephalae (Polybius 18.21–22); Eumenes of Pergamum beside Scipio at Magnesia (Livy
//   37.39–43); the Achaean slingers of Aegium and Patrae (Livy 38.29); the Rhodian slingers (Xenophon, Anabasis 3.3.16).
// - Ariarathes V of Cappadocia fell fighting for Rome against Aristonicus (Strabo 14.1.38; Justin 37.1).
// - Artavasdes of Armenia brought Crassus six thousand horse and promised his mailed horse (Plutarch, Crassus 19).
// - Deiotarus' thirty cohorts armed and drilled in the Roman manner (Cicero, Letters to Atticus 6.1.14), his legion at
//   Nicopolis (Alexandrian War 34–40), all his forces offered to Cicero in 51 BC (Letters to Friends 15.4), and his
//   Galatian horse with Pompey (Caesar, Civil War 3.4).
// - Antipater brought three thousand Jewish foot to Caesar's relief at Alexandria (Josephus, Antiquities 14.127–139);
//   Herod sent five hundred picked men with Aelius Gallus (Josephus, Antiquities 15.317; Strabo 16.4.23).
// - Malichus of the Nabataeans sent Vespasian a thousand horse and five thousand foot, and Antiochus of Commagene two
//   thousand archers and a thousand horse (Josephus, Jewish War 3.68).
// - Rhoemetalces' Thracians in the Pannonian revolt of AD 6 (Velleius 2.112); Pharasmanes' Iberian horse against the
//   Parthians in AD 35 (Tacitus, Annals 6.33–35); eight thousand Sarmatian horse given to Marcus Aurelius by the Iazyges
//   (Dio 72.16); Odaenathus of Palmyra and his archers against Shapur (Zosimus 1.39).
import type { GameState, Legion, War } from './types';
import { ACTIONS } from './actions';
import { atSeat, bordersIn, POWER_DEFS, seatIn, type PowerDef } from '../data/powers';
import { atWarWithRome, choiceKey, foreignOf, foreignView, powersNow, rulerNow, sitsStill, warEnemies } from './foreignState';
import { footingNow } from './paxSenatus';
import { kingCourt } from './kings';
import { rulerMid } from './abroad';
import { ensureRoster, raiseRoster, syncLegions } from './campaign';
import { chance, clamp, randInt } from './rng';
import { log, vary } from './util';
import * as fx from './effects';

export const AUX = {
  base: { client: 0.55, ally: 0.5, friend: 0.3 } as Record<string, number>,
  /** per point of the court's attitude to Rome (−100..100) */
  attitude: 1 / 250,
  /** the king kept faith in this war (engine/fidesRegum.ts) */
  kept: 0.1,
  /** your own client king */
  myClient: 0.2,
  /** your guest-friend lives at the court */
  guest: 0.1,
  /** per point of the court's regard for you (0..100) */
  regard: 1 / 400,
  /** per point of the war's progress (−100..100) */
  progress: 1 / 400,
  min: 0.1, max: 0.9,
  /** the most units an army can feed (as Raise Auxiliaries has it) */
  cap: 8,
  /** the court's regard for you: men sent, a refusal, the men home with your thanks */
  sent: 2, refused: -3, home: 2,
  dignitas: 1,
} as const;

/** What each court sends: the unit's name, and how drilled they come (added to their experience). A king named in
 *  `kings` sends his own unit while he reigns. */
interface Contingent { unit: string; drill?: number; kings?: { ruler: string; unit: string; drill: number }[] }
export const CONTINGENT: Record<string, Contingent> = {
  numidia: { unit: 'Numidian horse', drill: 5 },
  mauri: { unit: 'Moorish horse' },
  syracuse: { unit: 'Syracusan archers and slingers' },
  aetolians: { unit: 'Aetolian horse' },
  achaeans: { unit: 'Achaean slingers' },
  rhodes: { unit: 'Rhodian slingers' },
  pergamon: { unit: 'Pergamene horse and foot', drill: 5 },
  bithynia: { unit: 'Bithynian foot' },
  cappadocia: { unit: 'Cappadocian horse' },
  galatians: { unit: 'Galatian horse', kings: [{ ruler: 'Deiotarus', unit: 'Legion of King Deiotarus', drill: 20 }] },
  armenia: { unit: 'Armenian mailed horse' },
  commagene: { unit: 'Commagenian archers' },
  judaea: { unit: 'Jewish foot', kings: [{ ruler: 'Herod', unit: 'Picked men of King Herod', drill: 10 }] },
  nabataeans: { unit: 'Nabataean archers' },
  ptolemies: { unit: 'Egyptian horse' },
  seleucids: { unit: 'Syrian foot' },
  thracians: { unit: 'Thracian horse' },
  caucasus: { unit: 'Iberian horse' },
  // the Albanians put 60,000 foot and 22,000 horse in the field against Pompey, with javelins and bows (Strabo 11.4.5)
  albania: { unit: 'Albanian horse' },
  bosporus: { unit: 'Bosporan horse' },
  sarmatians: { unit: 'Sarmatian lancers' },
  goths: { unit: 'Gothic warriors' },
  palmyra: { unit: 'Palmyrene archers', drill: 5 },
  kush: { unit: 'Aethiopian archers' },
  massilia: { unit: 'Massiliot foot' },
  iberians: { unit: 'Spanish foot' },
  germans: { unit: 'German horse' },
  illyrians: { unit: 'Illyrian foot' },
  dacians: { unit: 'Dacian foot' },
  britons: { unit: 'British spearmen' },
};

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const FRIENDLY = ['client', 'ally', 'friend'];
const askKey = (pid: string) => `rexAux_${pid}`;
/** A unit's name inside a sentence: "the legion of King Deiotarus", but "the Numidian horse of Masinissa". */
const inText = (name: string) => (/^(Legion|Picked|Men) /.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name);
const unitKey = (lid: string) => `rexAuxL_${lid}`;

/** The war the player commands in now. */
function warNow(s: GameState): War | undefined {
  const id = s.player.command?.war;
  return id ? s.world.wars.find((w) => w.id === id) : undefined;
}
/** Your client king's court, while you have a client king. */
const myKing = (s: GameState): string | undefined => (s.sflags.kingClient ? kingCourt(s) : undefined);
const standsNow = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);

/** The courts a commander can send to in this war: on its frontier and friendly to Rome, or his own client king's. */
export function auxCourts(s: GameState): PowerDef[] {
  const war = warNow(s);
  if (!war) return [];
  const foes = warEnemies(s, war);
  const mine = myKing(s);
  return powersNow(s).filter((d) => d.kind !== 'empire' && !foes.includes(d.id) && !atWarWithRome(s, d.id)
    && (d.id === mine || (bordersIn(d, s.year).includes(war.province) && FRIENDLY.includes(footingNow(s, d)))));
}

/** "King Deiotarus of Galatia", or "the chiefs of the Germans" where a people has no ruler this year. */
const who = (s: GameState, id: string) => rulerMid(s, id);
const plural = (s: GameState, id: string) => !rulerNow(s, id);

/** Why a court cannot be asked now (empty when it can). */
export function auxBar(s: GameState, id: string): string {
  const war = warNow(s);
  if (!war) return 'You command in no war.';
  const v = s.sflags[askKey(id)];
  const W = cap(who(s, id));
  if (v && v.split('|')[0] === war.id) return v.endsWith('|sent') ? `${W} ${plural(s, id) ? 'have' : 'has'} sent you men already in this war.` : `${W} ${plural(s, id) ? 'have' : 'has'} refused you once in this war.`;
  if (sitsStill(s, id)) return `${W} ${plural(s, id) ? 'sit' : 'sits'} still in this war, and ${plural(s, id) ? 'send' : 'sends'} no man to any Roman while it lasts.`;
  if (s.sflags[choiceKey(war.id, id)] === 'asked') return `${W} ${plural(s, id) ? 'have' : 'has'} not yet given Rome an answer in this war.`;
  return '';
}

/** The parts of a court's odds, each as its share: the footing's base first. */
export function auxParts(s: GameState, id: string): [string, number][] {
  const d = POWER_DEFS[id];
  const war = warNow(s);
  if (!d || !war) return [];
  const st = footingNow(s, d);
  const f = foreignView(s, id);
  const parts: [string, number][] = [[`${st === 'client' ? 'a client of Rome' : st === 'ally' ? 'an ally of Rome' : st === 'friend' ? 'a friend of Rome' : 'owes Rome nothing'}`, AUX.base[st] ?? 0.1]];
  parts.push(['their mood towards Rome', (f?.attitude ?? 0) * AUX.attitude]);
  if (s.sflags[choiceKey(war.id, id)] === 'keep') parts.push(['kept faith with Rome in this war', AUX.kept]);
  if (myKing(s) === id) parts.push(['your own client king', AUX.myClient]);
  if (f?.friend) parts.push([`your guest-friend ${f.friend} is there`, AUX.guest]);
  if (f?.you) parts.push(['their regard for you', f.you * AUX.regard]);
  parts.push([war.progress >= 0 ? 'the war goes your way' : 'the war goes against you', war.progress * AUX.progress]);
  return parts.filter(([, v], i) => i === 0 || Math.round(v * 100) !== 0);
}

/** The chance the court sends men. */
export function auxOdds(s: GameState, id: string): number {
  return clamp(auxParts(s, id).reduce((a, [, v]) => a + v, 0), AUX.min, AUX.max);
}

/** The askable court with the best odds (the bots' choice). */
export function bestAuxCourt(s: GameState): string | undefined {
  if ((s.player.command?.roster?.length ?? 0) >= AUX.cap) return undefined;
  return auxCourts(s).filter((d) => !auxBar(s, d.id)).sort((a, b) => auxOdds(s, b.id) - auxOdds(s, a.id))[0]?.id;
}

/** The unit a court sends: its king's own while he reigns, else the people's, under the ruler's name when it has one.
 *  `name` is the unit as the army's roster lists it ("Armenian mailed horse of Artavasdes II"); `noun` is what a line
 *  that has already named the king calls it ("the Armenian mailed horse", "the legion of King Deiotarus"). */
export function auxUnit(s: GameState, id: string): { name: string; noun: string; drill: number } {
  const c = CONTINGENT[id];
  const d = POWER_DEFS[id];
  const r = rulerNow(s, id);
  const own = c?.kings?.find((k) => k.ruler === r);
  if (own) return { name: own.unit, noun: inText(own.unit), drill: own.drill };
  const unit = c?.unit ?? `Men of ${d?.name ?? id}`;
  return { name: r ? `${unit} of ${r}` : unit, noun: inText(unit), drill: c?.drill ?? 0 };
}

const describeParts = (s: GameState, id: string) => auxParts(s, id).map(([k, v], i) => (i === 0 ? `${k} ${pct(v)}` : `${k} ${sg(Math.round(v * 100))}%`)).join(', ');

const COME: ((w: string, pl: boolean, unit: string, seat: string) => string)[] = [
  (w, pl, unit) => `${cap(w)} ${pl ? 'send' : 'sends'} you the ${unit}, and they reach your camp before the month is out`,
  (w, _pl, unit, seat) => `Your envoys find ${w} ${seat}, and come back with the ${unit} behind them`,
  (w, pl, unit) => `${cap(w)} ${pl ? 'answer as friends' : 'answers as a friend'} of the Roman people should: the ${unit} march into your camp under captains of their own`,
  (w, _pl, unit) => `A letter sealed by ${w} comes back with your envoys, and the ${unit} come with it`,
];
const REFUSE: ((w: string, pl: boolean, seat: string) => string)[] = [
  (w, pl) => `${cap(w)} ${pl ? 'write' : 'writes'} that ${pl ? 'their' : 'his'} own frontier is restless and not a man can be spared this season`,
  (w, pl) => `${cap(w)} ${pl ? 'send' : 'sends'} gifts and fair words, and no men`,
  (w, pl, seat) => `Your envoys wait a month ${seat}; ${w} ${pl ? 'want' : 'wants'} to see how the war goes first, and ${pl ? 'send' : 'sends'} them back with nothing`,
  (w, pl) => `${cap(w)} ${pl ? 'plead' : 'pleads'} that the horses are at grass and the men at the harvest, and ${pl ? 'promise' : 'promises'} to think again in the spring`,
];
const salt = (id: string) => [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0);

ACTIONS.push({
  id: 'rex_auxilia', name: 'Send to the Kings for Men', category: 'command',
  desc: 'Ask a king on your frontier who is Rome\'s client, ally or friend, or your own client king wherever he reigns, for a contingent: his horse or his archers join your army until the war ends. Once in each war for each court; a refusal costs you their regard.',
  visible: (s) => !!warNow(s) && auxCourts(s).length > 0,
  blocked: (s) => {
    if ((s.player.command?.roster?.length ?? 0) >= AUX.cap) return 'Your army is as large as you can feed.';
    const open = auxCourts(s).filter((d) => !auxBar(s, d.id));
    return open.length ? null : auxBar(s, auxCourts(s)[0]?.id ?? '') || 'No king on this frontier can be asked now.';
  },
  odds: (s, arg) => (arg ? auxOdds(s, arg) : Math.max(0, ...auxCourts(s).filter((d) => !auxBar(s, d.id)).map((d) => auxOdds(s, d.id)))),
  gain: () => `If they come: one more unit in your army until the war ends (it fights and eats like the rest), their regard for you +${AUX.sent} and dignitas +${AUX.dignitas}; when they go home after the war, their regard +${AUX.home}. If they refuse: their regard for you ${sg(AUX.refused)}.`,
  arg: {
    kind: 'route', label: 'To which court?',
    options: (s) => auxCourts(s).map((d) => ({
      value: d.id,
      label: `${cap(who(s, d.id))}: ${auxUnit(s, d.id).name} (${pct(auxOdds(s, d.id))})`,
      detail: describeParts(s, d.id),
      disabled: auxBar(s, d.id) || undefined,
    })),
  },
  run: (s, arg) => {
    const war = warNow(s);
    const cmd = s.player.command;
    const d = arg ? POWER_DEFS[arg] : undefined;
    if (!war || !cmd || !d || !auxCourts(s).some((x) => x.id === d.id)) return 'That court cannot be asked now.';
    const bar = auxBar(s, d.id);
    if (bar) return bar;
    if ((cmd.roster?.length ?? 0) >= AUX.cap) return 'Your army is as large as you can feed.';
    const p = auxOdds(s, d.id);
    const f = foreignOf(s, d.id);
    const w = who(s, d.id), pl = plural(s, d.id);
    const seat = atSeat(seatIn(d, s.year).name);
    const k = salt(d.id) + war.progress;
    if (!chance(s, p)) {
      s.sflags[askKey(d.id)] = `${war.id}|refused`;
      const before = f.you ?? 0;
      f.you = clamp(before + AUX.refused, -100, 100);
      return fx.join(`${vary(s, REFUSE, k)(w, pl, seat)} (${pct(p)} chance they would come)`, `their regard for you ${sg(f.you - before)} (now ${f.you})`);
    }
    s.sflags[askKey(d.id)] = `${war.id}|sent`;
    ensureRoster(s, cmd);
    const u = auxUnit(s, d.id);
    const might = f.might ?? 40;
    const unit: Legion = { ...raiseRoster(s, 1, 30)[0], name: u.name, auxilia: true, eagle: false };
    unit.strength = clamp(Math.round(50 + might / 2), 50, 100);
    unit.veterans = clamp(Math.round(25 + might / 4 + u.drill + randInt(s, 0, 15)), 15, 85);
    cmd.roster!.push(unit);
    syncLegions(cmd);
    s.sflags[unitKey(unit.id)] = `${war.id}|${d.id}`;
    const before = f.you ?? 0;
    f.you = clamp(before + AUX.sent, -100, 100);
    return fx.join(vary(s, COME, k)(w, pl, u.noun, seat), `(${u.name}: ${unit.strength} men in a hundred under the standards, experience ${unit.veterans}; your army now ${cmd.roster!.length} units)`,
      fx.dignitas(s, AUX.dignitas), `their regard for you ${sg(f.you - before)} (now ${f.you})`);
  },
});

/** Each month: the kings' men go home when the war ends or the command does (with your thanks), and slip away by night
 *  if their king goes over to the enemy; the record of who was asked is forgotten with the war. */
export function auxiliaRegumMonthly(s: GameState): void {
  const keys = Object.keys(s.sflags).filter((k) => k.startsWith('rexAux'));
  if (!keys.length) return;
  const cmd = s.player.command;
  const burning = (id: string) => s.world.wars.some((w) => w.id === id);
  for (const k of keys) {
    const [warId, pid] = s.sflags[k].split('|');
    if (k.startsWith('rexAuxL_')) {
      const lid = k.slice('rexAuxL_'.length);
      const l = cmd?.roster?.find((x) => x.id === lid);
      if (!cmd || !l) { delete s.sflags[k]; continue; }
      const gone = !standsNow(s, pid);
      const over = !gone && atWarWithRome(s, pid);
      if (!gone && !over && burning(warId) && cmd.war === warId) continue;
      cmd.roster = cmd.roster!.filter((x) => x.id !== lid);
      syncLegions(cmd);
      delete s.sflags[k];
      const them = inText(l.name);
      if (over) log(s, `The ${them} slip out of your camp by night: ${who(s, pid)} ${plural(s, pid) ? 'have' : 'has'} gone over to Rome's enemy. (Your army now ${cmd.roster.length} units)`, 'war');
      else if (gone) log(s, `The ${them} go home: the kingdom that sent them is no more. (Your army now ${cmd.roster.length} units)`, 'war');
      else {
        const f = foreignOf(s, pid);
        const before = f.you ?? 0;
        f.you = clamp(before + AUX.home, -100, 100);
        log(s, `The ${them} go home with your thanks now the war is over. (Your army now ${cmd.roster.length} units; the regard of ${who(s, pid)} for you ${sg(f.you - before)})`, 'war');
      }
    } else if (!burning(warId)) delete s.sflags[k];
  }
}
