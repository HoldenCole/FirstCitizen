// A king's son among the boys of Rome (R424). Rome kept the sons of kings: as hostages for a father's peace, or raised
// in a great house after a father fell. A Roman boy of a good house could grow up beside one, and the boy might come
// into his kingdom: Demetrius, son of Seleucus, a hostage from 178 BC who slipped away to take his throne in 162
// (Polybius 31.2, 31.11–15); Juba, led in Caesar's triumph as a baby and raised in Rome, King of Mauretania from 25 BC
// (Plutarch, Caesar 55; Dio 51.15.6, 53.26.2); Herod's grandson Agrippa, raised in Rome beside Drusus and in Antonia's
// favour, king from AD 41 (Josephus, Antiquities 18.143–146, 19.274–275); the sons of the murdered Cotys of Thrace,
// raised in Antonia's house with Gaius, who gave the eldest his father's kingdom in AD 38 (Tacitus, Annals 2.64–67;
// Dio 59.12.2). And Philip V's younger son Demetrius, a hostage after Cynoscephalae (Livy 33.13.14, 36.35.13), who went
// home Rome's friend and was put to death by his father for it in 180 BC (Livy 40.24). A boy of the house meets him
// once, and the court remembers what the boy did when the prince comes into his own.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import { age, log, player } from './util';
import * as fx from './effects';
import { isWard } from './childState';
import { foreignOf, foreignView, rulerNow } from './foreignState';
import { POWER_DEFS, powerExists } from '../data/powers';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

export interface Prince {
  id: string;
  /** the court he belongs to (data/powers*.ts) */
  power: string;
  /** the years he was a boy or youth in Rome (BC negative) */
  from: number;
  to: number;
  /** the name he reigns under, as data/powers*.ts lists the ruler; none for a prince who never reigned */
  reigns?: string;
  /** a dated end told instead of a reign: the year and the line, for a boy who befriended him */
  dies?: { year: number; line: string };
  /** how he is met */
  text: string;
}

export const PRINCES: Prince[] = [
  { id: 'demetrius_mac', power: 'macedon', from: -196, to: -191,
    dies: { year: -180, line: 'Word comes from Macedon: Demetrius, King Philip\'s younger son, who learned his Latin among the boys of Rome beside you, is dead. Men say his father had him killed on his brother Perseus\' word, for being too much Rome\'s friend.' },
    text: 'Among the boys of the great houses this year is a quiet one with a Macedonian accent: Demetrius, King Philip\'s younger son, given to Rome as a hostage for his father\'s peace after Cynoscephalae. The senators\' sons call him "the Macedonian", and wait to see who will speak to him first.' },
  { id: 'demetrius_sel', power: 'seleucids', from: -178, to: -170, reigns: 'Demetrius I',
    text: 'There is a new boy among the sons of the great houses who reads Homer better than the grammarian: Demetrius, son of King Seleucus, sent to Rome as a hostage in his uncle Antiochus\' place. He has not seen Antioch since he was small, and he says so to no one.' },
  { id: 'juba', power: 'mauri', from: -42, to: -32, reigns: 'Juba II',
    text: 'The boy who sits apart from the others is Juba, whose father, the king of Numidia, killed himself after Thapsus. He was carried in Caesar\'s triumph as a baby and has been raised in Rome ever since. He has more books than the grammarian, and fewer friends.' },
  { id: 'agrippa', power: 'judaea', from: -5, to: 5, reigns: 'Agrippa I',
    text: 'Herod\'s grandson Agrippa has joined the boys of the great houses: a cheerful, open-handed boy with the run of the house of Antonia, who spends money he does not have and makes friends of everyone who might be useful, and of a few who might not.' },
  { id: 'thracians', power: 'thracians', from: 19, to: 25, reigns: 'Rhoemetalces III',
    text: 'Three boys from Thrace have come to live in the house of Antonia, the mother of Germanicus, since their father King Cotys was murdered by his uncle at a feast of friendship: Rhoemetalces, the eldest, Polemon and Cotys. Among the boys of Rome the eldest fights anyone who mentions the feast.' },
];

/** What a boy's choice does to his name at the prince's court, then and when the prince comes into his own. */
export const PUER = { friendRegard: 10, mockRegard: -10, mockStress: -3, friendStress: -2, reignRegard: 10 } as const;

/** The prince a boy of the house could meet this year, if any: the boy is a ward of 8–15 and the court stands. */
export function princeNow(s: GameState): Prince | undefined {
  if (!isWard(s)) return undefined;
  const a = age(s, player(s));
  if (a < 8 || a > 15) return undefined;
  return PRINCES.find((p) => p.from <= s.year && s.year <= p.to && !s.flags[`puer_${p.id}`] && !!POWER_DEFS[p.power] && powerExists(POWER_DEFS[p.power], s.year));
}
const princeOf = (c: Ctx): Prince | undefined => PRINCES.find((p) => p.id === String(c.id));
const youNow = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;
const youAfter = (s: GameState, id: string, d: number) => clamp(youNow(s, id) + d, -100, 100);
function moveRegard(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `the court's regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
/** Remember the boy's choice for the prince's reign or end (sflags.puerRegius: "id|friend or mock|generation"). */
function remember(s: GameState, p: Prince, how: 'friend' | 'mock'): void {
  s.sflags.puerRegius = `${p.id}|${how}|${s.player.generation}`;
}

/** Wire into turn.ts: when the prince a boy of the house knew comes into his kingdom (or meets his end), the court
 *  remembers the boy, once, in the same life. */
export function puerRegiusMonthly(s: GameState): void {
  const v = s.sflags.puerRegius;
  if (!v || s.gameOver) return;
  const [id, how, gen] = v.split('|');
  const p = PRINCES.find((x) => x.id === id);
  if (!p || Number(gen) !== s.player.generation || !player(s)?.alive) { delete s.sflags.puerRegius; return; }
  if (p.dies && s.year >= p.dies.year) {
    delete s.sflags.puerRegius;
    if (how === 'friend') log(s, p.dies.line, 'world');
    return;
  }
  if (!p.reigns || rulerNow(s, p.power) !== p.reigns) return;
  delete s.sflags.puerRegius;
  const d = POWER_DEFS[p.power];
  const where = d ? d.name : 'his kingdom';
  const name = p.reigns.replace(/ [IVX]+$/, '');
  if (how === 'friend') {
    const out = moveRegard(s, p.power, PUER.reignRegard);
    log(s, `${name}, whom you befriended as a boy in Rome, reigns in ${where} now, and he has not forgotten the Roman boy who stood by him: ${out}.`, 'world');
  } else {
    const out = moveRegard(s, p.power, -PUER.reignRegard);
    log(s, `${name}, whom you mocked as a boy in Rome, reigns in ${where} now, and he has not forgotten that either: ${out}.`, 'world');
  }
}

const EV: Record<string, EventDef> = {
  child_prince: {
    id: 'child_prince', image: '👑', title: () => 'A King\'s Son among the Boys of Rome',
    weight: (s) => (princeNow(s) ? 6 : 0), cooldown: 24,
    ctx: (s) => { const p = princeNow(s); if (p) s.flags[`puer_${p.id}`] = s.year; return { id: p?.id ?? '' }; },
    valid: (s, c) => !!princeOf(c) && isWard(s),
    text: (s, c) => `${princeOf(c)?.text ?? ''} His court's regard for you stands at ${num(youNow(s, princeOf(c)?.power ?? ''))}.`,
    options: [
      { label: 'Make a friend of him.',
        hint: (s, c) => { const p = princeOf(c); const id = p?.power ?? ''; return `Stress ${sg(PUER.friendStress)}; his court's regard for you ${sg(PUER.friendRegard)} (${num(youNow(s, id))} → ${num(youAfter(s, id, PUER.friendRegard))}). He is a boy a long way from home, and notices everything`; },
        effect: (s, c) => { const p = princeOf(c); if (!p) return ''; remember(s, p, 'friend'); return fx.join('You share your tablet, your bread and the best places to swim in the Tiber, and he teaches you to curse in a language your grammarian does not know', fx.stress(s, PUER.friendStress), moveRegard(s, p.power, PUER.friendRegard)); } },
      { label: 'Join the boys who mock the hostage.',
        hint: (s, c) => { const p = princeOf(c); const id = p?.power ?? ''; return `Stress ${sg(PUER.mockStress)}; his court's regard for you ${sg(PUER.mockRegard)} (${num(youNow(s, id))} → ${num(youAfter(s, id, PUER.mockRegard))}). He is a boy a long way from home, and notices everything`; },
        effect: (s, c) => { const p = princeOf(c); if (!p) return ''; remember(s, p, 'mock'); return fx.join('You copy his accent and laugh at his clothes with the others. He says nothing, and looks at each of you in turn as if writing your names down', fx.stress(s, PUER.mockStress), moveRegard(s, p.power, PUER.mockRegard)); } },
      { label: 'Leave him to himself.',
        hint: () => 'Nothing changes',
        effect: () => 'He finds his own way among the boys of Rome, and you find yours' },
    ],
  },
};
Object.assign(EVENTS, EV);
