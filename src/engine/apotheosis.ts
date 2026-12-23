// The witness at the pyre. When the Senate made a dead emperor a god (consecratio), someone had to have seen him go.
// An ex-praetor swore that he had seen the form of Augustus, already burned to ashes, on its way to heaven (Suetonius,
// Augustus 100.4); Dio names him, Numerius Atticus, and says Livia paid him a million sesterces for it, after the
// story of Proculus Julius, who swore he saw Romulus taken up (Dio 56.46.2; Livy 1.16). In AD 38 the senator Livius
// Geminus swore the same of Drusilla, calling down ruin on himself and his children if he lied, and was paid the same
// million (Dio 59.11.4). Seneca made the man a joke: ask him, and he will say he saw Claudius go up too, "with unequal
// steps" (Apocolocyntosis 1). At the pyre, from Augustus on, an eagle was loosed from the top storey to carry the soul
// to the sky (Dio 56.42.3; Dio 75.5 on Pertinax, whose funeral Dio attended; Herodian 4.2 on Severus, whose wax image
// lay seven days in state while physicians attended it as a patient). The sworn witness is attested for Augustus and
// Drusilla and mocked for Claudius; the game assumes the palace still liked to have one at later consecrations.
// The deaths: Suetonius, Augustus 99-100 and Vespasian 23-24; Tacitus, Annals 13.2-3 (Agrippina priestess of Claudius,
// the laughter at his funeral speech); Dio 70.1 (Antoninus and Hadrian's acts); Historia Augusta, Marcus 18.
// A Christian senator cannot take the oath. Constantine (337) was the last emperor made a god, and a Christian one:
// the scene stops at 311.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, log, player, rankOf, sgn, shortName, yearLabel } from './util';
import { isChristian, rel } from './religionState';
import { pietas } from './religion';

/** a million sesterces, what Livia paid Numerius Atticus and Caligula paid Livius Geminus */
export const WITNESS_FEE = 250_000;
export const SWORN_OPINION = 12;
export const FREE_OPINION = 15;
export const DECLINE_OPINION = -5;
export const JOKE_FAIL_OPINION = -15;
/** only a man known for his piety could swear it unpaid and be believed */
export const FREE_PIETAS = 50;
/** monthly chance, while the funeral is near, that the palace's freedman knocks at your door */
export const WITNESS_CHANCE = 0.5;
/** a joke about a god at dinner: it needs to be good, and the guests discreet */
export const jokeOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Emperors the Senate made gods soon after death, under the heir who buried them (game keys of data/contemporaries
 * and data/interludes). Not Tiberius, Caligula, Nero, the three of 69, Domitian, Commodus (damned in 193, deified only
 * in 195) or Severus Alexander (deified only in 238, after the man who killed him had fallen). */
export const DEIFIED: Record<string, string> = {
  octavian: 'Augustus', claudius_e: 'Claudius', vespasian: 'Vespasian', titus: 'Titus', nerva: 'Nerva', trajan_f: 'Trajan',
  hadrian: 'Hadrian', antoninus: 'Antoninus', marcus: 'Marcus Aurelius', pertinax: 'Pertinax', severus: 'Septimius Severus',
  caracalla: 'Caracalla', gordian: 'Gordian', decius: 'Decius', gallienus: 'Gallienus', claudius_g: 'Claudius Gothicus', aurelian: 'Aurelian',
  probus: 'Probus', constantius: 'Constantius', galerius: 'Galerius', diocletian: 'Diocletian',
};

/** Will the dead Princeps be made a god? A man of history as history did; any other if his heir is of his own house. */
export function consecrated(dead: Person, heir: Person | undefined): boolean {
  if (dead.hist) return dead.hist in DEIFIED;
  return !!heir && heir.familyId === dead.familyId;
}

/** A senator of praetorian rank (vir praetorius) in Rome, under the emperors, before the last pagan consecration. */
function canWitness(s: GameState): boolean {
  const pc = player(s);
  const r = rankOf(s, pc);
  return s.era === 'principate' && s.year <= 311 && pc.senator && r >= 3 && r < 7 && s.player.inRome && !pc.exiled;
}

/** Monthly: watch the throne; when a Princeps dies and is to be made a god, the palace may want you as its witness. */
export function apotheosisMonthly(s: GameState): void {
  if (s.gameOver) return;
  // the throne is watched every month, even when other business fills the month (a death always brings some)
  const last = s.sflags.apoLast;
  const cur = s.princepsId;
  if (cur !== last) {
    if (cur) s.sflags.apoLast = cur;
    else delete s.sflags.apoLast;
    const dead = last ? s.people[last] : undefined;
    const heir = cur ? s.people[cur] : undefined;
    if (dead && !dead.alive && dead.id !== s.playerId && cur !== s.playerId && dead.familyId !== s.playerFamilyId && consecrated(dead, heir)) {
      s.sflags.apoDivus = dead.id;
      s.sflags.apoName = (dead.hist && DEIFIED[dead.hist]) || shortName(dead);
      s.sflags.apoHist = dead.hist ?? '';
      s.flags.apoDue = s.stats.monthsPlayed + 6; // the funeral and the decree follow within weeks, or months (Pertinax's waited for Severus)
    }
  }
  if (!s.sflags.apoDivus) return;
  if (s.stats.monthsPlayed > (s.flags.apoDue ?? 0) || s.sflags.apoLast !== cur || !cur) { clearPending(s); return; }
  if (s.pending.length || player(s).exiled) return;
  if (s.flags.apoAt !== undefined && s.stats.monthsPlayed - s.flags.apoAt < 12) return;
  if (!canWitness(s) || !chance(s, WITNESS_CHANCE)) return;
  s.flags.apoAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'apotheosis_witness', ctx: { name: s.sflags.apoName, hist: s.sflags.apoHist, heir: cur } });
  clearPending(s);
}

function clearPending(s: GameState): void {
  delete s.sflags.apoDivus; delete s.sflags.apoName; delete s.sflags.apoHist; delete s.flags.apoDue;
}

type Ctx = Record<string, string | number>;
const N = (c: Ctx) => String(c.name ?? 'the dead Princeps');
const H = (c: Ctx) => String(c.hist ?? '');
const reigning = (s: GameState): Person | undefined => (s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined);
const christianBar = (s: GameState) => (isChristian(s) ? 'You are a Christian: you will not swear by the gods that a man has become one.' : null);

/** The man who buried him, by name when he is still on the throne. */
const heirName = (s: GameState, c: Ctx) => { const h = s.people[String(c.heir)]; return h ? shortName(h) : 'his heir'; };

/** Who he was, and how he died: a line for the famous ones. */
function intro(s: GameState, c: Ctx): string {
  switch (H(c)) {
    case 'octavian': return 'Augustus is dead at Nola, in the room where his father died, after asking his friends whether he had played his part well in the comedy of life. Livia kept watch five days by the pyre on the Campus Martius, and gathered his bones with her own hands.';
    case 'claudius_e': return `Claudius is dead, of a dish of mushrooms men say, and his widow Agrippina is to be the priestess of his cult. When ${heirName(s, c)}, giving the funeral speech, came to the dead man's foresight and wisdom, nobody could keep from laughing.`;
    case 'vespasian': return `Vespasian died as he said an emperor should, on his feet, and joking to the end: "Dear me, I think I am becoming a god." ${heirName(s, c)} means to see that he does.`;
    case 'hadrian': return `Hadrian died hated by the Senate, which wanted his acts annulled. ${heirName(s, c)} begged the senators to make him a god instead: annul his acts, he said, and you annul my adoption with them. They gave way.`;
    case 'marcus': return 'Marcus Aurelius is dead of the plague in camp on the Danube. No emperor since Augustus has been so mourned: men say the gods lent him to Rome, and have taken him back.';
    case 'pertinax': return 'Pertinax was cut down by his own guards after eighty-seven days. The man who means to be his avenger and his heir has given him a funeral fit for a god, with an image of wax on the bier in place of his body.';
    case 'severus': return 'Septimius Severus died at Eboracum in Britain. His ashes came home in a purple urn, and his image in wax lay seven days in state on the Palatine while physicians came each morning to feel its pulse.';
    default: return `${N(c)} is dead, and ${heirName(s, c)} means him to be a god.`;
  }
}

const EV: Record<string, EventDef> = {
  apotheosis_witness: {
    id: 'apotheosis_witness', image: '🦅', title: (_s, c) => `Did You See ${N(c)} Rise?`,
    valid: (s, c) => s.era === 'principate' && !!c.heir && s.princepsId === String(c.heir) && !!s.people[String(c.heir)]?.alive && !player(s).exiled,
    text: (s, c) => {
      const augustus = H(c) === 'octavian';
      const precedent = augustus || s.year < 14
        ? 'No one has sworn such a thing since Proculus Julius swore that he saw Romulus taken up into the sky.'
        : `Numerius Atticus swore it for Augustus${s.year > 38 ? ', and Livius Geminus for Drusilla, calling down ruin on himself and his children if he lied' : ''}.`;
      return `${intro(s, c)}\n\nYou stood on the Campus Martius when the pyre was lit, a tower of storeys hung with gold and ivory. When the flames reached the top, an eagle was loosed from it and climbed into the smoke, to carry his soul to the sky. Tomorrow the Senate decrees that ${N(c)} is a god, and a god needs a witness: a senator of praetorian rank who will swear, by the gods and on his own head, that he saw the dead man rise. ${precedent}\n\nAfter dark a freedman of the palace is shown into your study. ${augustus ? 'Livia' : 'The palace'} will be grateful, he says: a million sesterces, ${WITNESS_FEE.toLocaleString('en-US')} denarii.${isChristian(s) ? '\n\nYou are a Christian. You will not swear by the gods that a man has become one.' : ''}`;
    },
    options: [
      { label: 'Swear that you saw him rise, and take the money.',
        hint: () => `+${WITNESS_FEE.toLocaleString('en-US')} denarii; the Princeps' opinion ${sgn(SWORN_OPINION)}; Dignitas −5 (all Rome knows the price); Pietas −6 and Stress +5: a false oath, sworn on your children's heads`,
        blocked: christianBar,
        effect: (s, c) => {
          const pr = reigning(s); if (pr) addOpinion(pr, SWORN_OPINION, `You swore you saw Divus ${N(c)} rise`);
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} swore before the Senate that he had seen Divus ${N(c)} rise to heaven.`);
          log(s, `You swear before the Senate that you saw ${N(c)} go up to heaven. The palace pays.`, 'politics');
          return fx.join(`In the Curia you raise your hand to the sky and swear it. The decree passes. Two days later the money comes, in sealed bags`, fx.money(s, WITNESS_FEE), `the Princeps' opinion ${sgn(SWORN_OPINION)}`, fx.dignitas(s, -5), pietas(s, -6), fx.stress(s, 5));
        } },
      { label: 'Swear it, and take nothing: you did see the eagle climb.',
        hint: (s) => `Needs Pietas ${FREE_PIETAS} (yours ${Math.round(rel(s).pietas)}). The Princeps' opinion ${sgn(FREE_OPINION)}; Pietas +3; standing with the Courtiers +3`,
        blocked: (s) => christianBar(s) ?? (rel(s).pietas < FREE_PIETAS ? `Only a man known for his piety (Pietas ${FREE_PIETAS}) could swear it unpaid and be believed. Yours is ${Math.round(rel(s).pietas)}.` : null),
        effect: (s, c) => {
          const pr = reigning(s); if (pr) addOpinion(pr, FREE_OPINION, `You swore unpaid that you saw Divus ${N(c)} rise`);
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} swore before the Senate, and would take nothing for it, that he had seen Divus ${N(c)} rise to heaven.`);
          return fx.join(`You send the freedman away with his bags unopened, and in the Curia you swear to what you saw in the smoke. The palace has never had a witness it did not pay`, `the Princeps' opinion ${sgn(FREE_OPINION)}`, pietas(s, 3), fx.standing(s, 'populares', 3));
        } },
      { label: 'Say you saw smoke and an eagle, and no more.',
        hint: () => `The Princeps' opinion ${sgn(DECLINE_OPINION)}; standing with the Traditionalists +2`,
        effect: (s, c) => {
          const pr = reigning(s); if (pr) addOpinion(pr, DECLINE_OPINION, `You would not swear for Divus ${N(c)}`);
          const other = H(c) === 'octavian' ? 'Numerius Atticus, an ex-praetor, swears it instead, and Livia pays him the million'
            : H(c) === 'claudius_e' ? 'Another ex-praetor swears it. The wits say he is the man who once saw Drusilla go up, and will see anyone go up for a million'
            : 'Another ex-praetor swears it, and is paid';
          log(s, `${other}.`, 'politics');
          return fx.join(other, `the Princeps' opinion ${sgn(DECLINE_OPINION)}`, fx.standing(s, 'optimates', 2));
        } },
      { label: 'Decline, and tell your friends at dinner what you really saw.',
        hint: (s) => `The Princeps' opinion ${sgn(DECLINE_OPINION)}. Learning check ${pct(jokeOdds(s))}: the line goes round every dinner in Rome (Influence +3, standing with the Traditionalists +2); otherwise an informer carries it to the Palatine (his opinion ${sgn(JOKE_FAIL_OPINION)} more, Stress +6)`,
        effect: (s, c) => {
          const pr = reigning(s);
          if (pr) addOpinion(pr, DECLINE_OPINION, `You would not swear for Divus ${N(c)}`);
          const line = H(c) === 'claudius_e' ? '"He went up," you say, "with unequal steps."' : '"I saw the eagle," you say. "It did not look as if it were carrying anything."';
          if (chance(s, jokeOdds(s))) return fx.join(`${line} By morning it is all over Rome, and nobody can say who said it first`, `the Princeps' opinion ${sgn(DECLINE_OPINION)}`, fx.influence(s, 3), fx.standing(s, 'optimates', 2));
          if (pr) addOpinion(pr, JOKE_FAIL_OPINION, `Your joke about Divus ${N(c)}`);
          return fx.join(`${line} One of your guests laughs a little too long, and leaves early. By morning the Palatine has your words`, `the Princeps' opinion ${sgn(DECLINE_OPINION + JOKE_FAIL_OPINION)}`, fx.stress(s, 6));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
