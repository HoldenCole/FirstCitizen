// Moments of the late Republic that history fixes to a month: the player lives through them, and, as a senator, takes part.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import { addYears, applyWorldDeltas, log, player, shortName } from './util';
import { LAWS } from '../data/laws';
import { exilePlayer } from './courts';
import { killPerson } from './family';
import { chance } from './rng';
import * as fx from './effects';
import { freeMen } from './historyLock';
import { fastiOnRails } from './fasti';
import { takeSide } from './arcs';
import { recordFlight, recordReturn, republicStands } from './timeline';

const living = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && p.hist === key && !s.families[p.familyId]?.isPlayer);

function standing(s: GameState, f: 'optimates' | 'populares' | 'moderates', d: number): string {
  s.player.standing[f] = clamp(s.player.standing[f] + d, -100, 100);
  return `${d > 0 ? '+' : '−'}${Math.abs(d)} standing with the ${f[0].toUpperCase()}${f.slice(1)}`;
}

/** Called each month (before the calendar turns: an event pushed now is seen next month). */
export function republicBeats(s: GameState): void {
  if (s.era === 'principate') return;
  sullanBeats(s);
  // 63 BC, Catiline: told as an arc (engine/arcCatiline.ts)
}

/** Enact a law on history's date, if it is not already in force (and was never repealed by the player's Rome). */
function enactHistorical(s: GameState, id: string, proposer?: Person): boolean {
  if (s.laws.some((l) => l.id === id) || s.flags[`repealed_${id}`]) return false;
  s.laws.push({ id, enactedYear: s.year, proposerId: proposer?.id ?? '' });
  applyWorldDeltas(s, LAWS[id].onEnact);
  return true;
}

/** Marius and Cinna name themselves consuls for 86 BC without troubling the tribes (Livy, Summary 80): Marius takes the
 *  place of a man the summer elected, never the player's or Cinna's own. */
function nameThemselves(s: GameState, marius: Person): void {
  const elect = [...(s.electedNext.consul ?? [])];
  if (elect.includes(marius.id)) return;
  const cinna = (id: string) => { const p = s.people[id]; return p?.nomen === 'Cornelius' && p.cognomen === 'Cinna'; };
  const out = elect.length < 2 ? -1 : elect.map((id) => id !== s.playerId && !cinna(id)).lastIndexOf(true);
  if (elect.length >= 2 && out < 0) return;
  const gone = out < 0 ? undefined : s.people[elect[out]];
  if (out < 0) elect.push(marius.id); else elect[out] = marius.id;
  s.electedNext.consul = elect;
  log(s, `${shortName(marius)} will be consul in the new year for the seventh time, as an oracle once promised him. No one has asked the tribes.${gone && !fastiOnRails(s) ? ` ${shortName(gone)}, whom they did elect, has thought it wiser to stand aside.` : ''}`, 'politics');
}

/** 91–79 BC: the Social War, Sulla, Marius and Cinna, on history's dates (while those men live). */
function sullanBeats(s: GameState): void {
  if (s.year < -91 || s.year > -79) return;
  const beat = (key: string, year: number, month: number) => s.year === year && s.month >= month && !s.flags[`sb_${key}`] && (s.flags[`sb_${key}`] = 1);
  const sulla = living(s, 'sulla'), marius = living(s, 'marius');
  // December 90: the Lex Julia gives the citizenship to the allies who stayed loyal (and in 89 to all who lay down their arms)
  if (beat('julia', -90, 10)) {
    if (enactHistorical(s, 'lex_civitate')) {
      s.world.alliesDiscontent = Math.min(s.world.alliesDiscontent, 30);
      log(s, 'The consul Lucius Julius Caesar carries a law giving the citizenship to every Italian community that stayed loyal. Next year the Lex Plautia Papiria opens it to any man who lays down his arms. The war has given the allies what the Senate would not.', 'politics');
    }
  }
  if (!sulla || s.playerId === sulla.id) return;
  // these are the deeds of a Republic at war with itself: with one man over Rome already, or the player's own civil war in
  // the field, the game's history is its own, and what follows the march is told only if the march was
  if (!republicStands(s) || s.era === 'civil_war') return;
  // 88: the tribune Sulpicius transfers Sulla's eastern command to Marius; Sulla marches on Rome with six legions
  if (beat('march', -88, 9)) {
    applyWorldDeltas(s, { stability: -10 });
    log(s, `The tribune Sulpicius has the eastern command taken from ${shortName(sulla)} and given to ${marius ? 'old Marius' : 'another'}. ${shortName(sulla)} marches on Rome with six legions, the first Roman ever to take the city with a Roman army. Sulpicius is killed; ${marius ? 'Marius escapes to Africa' : 'his friends flee'}. Then ${shortName(sulla)} sails east to fight Mithridates.`, 'war');
    // Marius is declared a public enemy and flees to Africa: he is out of Rome's affairs (no censor names an outlaw
    // first man of the Senate) until he comes back with Cinna (Plutarch, Marius 35–41; Appian, Civil Wars 1.60–62)
    if (marius) recordFlight(s, marius, addYears(s.year, 2), true);
  }
  // 87: Cinna and Marius take Rome while Sulla is away, and kill his friends
  if (s.flags.sb_march && marius && beat('cinna', -87, 10)) {
    recordReturn(s, marius);
    applyWorldDeltas(s, { stability: -8 });
    const victims = freeMen(s, Object.values(s.people)).filter((p) => p.alive && p.senator && p.faction === 'optimates' && !p.hist && !s.families[p.familyId].isPlayer).slice(0, 4);
    for (const v of victims) killPerson(s, v, ', killed by Marius\' slave-guard when Marius and Cinna took Rome');
    log(s, `The consul Cinna, driven out of Rome, comes back with an army, and old ${shortName(marius)} with him. For five days Marius' guards kill whoever he does not greet in the street. ${victims.length ? `Among the dead: ${victims.map((v) => shortName(v)).join(', ')}.` : ''}`, 'war');
    nameThemselves(s, marius);
  }
  // November 82: the Colline Gate; Sulla is master of Rome. The proscriptions.
  if (s.flags.sb_march && beat('colline', -82, 10)) {
    applyWorldDeltas(s, { stability: -6 });
    const victims = freeMen(s, Object.values(s.people)).filter((p) => p.alive && p.senator && p.faction === 'populares' && !p.hist && !s.families[p.familyId].isPlayer).slice(0, 6);
    for (const v of victims) killPerson(s, v, ', proscribed by Sulla; his head was nailed up in the Forum');
    log(s, `${shortName(sulla)} beats the Samnites and the last Marians at the Colline Gate, under the walls of Rome. He has himself named dictator "for writing laws and setting the Republic in order". Then lists go up in the Forum: whoever kills a man on them is paid, and his goods are sold. ${victims.length ? `${victims.map((v) => shortName(v)).join(', ')} ${victims.length > 1 ? 'are' : 'is'} among the first.` : ''}`, 'politics');
    const pc = player(s);
    if (pc.senator && pc.faction === 'populares' && s.player.standing.optimates < 20 && !pc.exiled) s.pending.push({ eventId: 'sulla_proscription', ctx: {} });
  }
  // 81: the dictator's laws
  if (s.flags.sb_colline && beat('laws', -81, 2)) {
    const a = enactHistorical(s, 'lex_cornelia_magistratibus', sulla);
    const b = enactHistorical(s, 'lex_tribunicia_limit', sulla);
    if (a || b) log(s, `The dictator ${shortName(sulla)}'s laws: ${[a ? 'a fixed ladder of offices with minimum ages' : '', b ? 'tribunes who may no longer bring laws, and who are barred from any higher office' : ''].filter(Boolean).join('; ')}. The Senate is doubled to six hundred, and the juries are senators again.`, 'politics');
  }
  // 79: he lays down the dictatorship and walks home through the Forum without his lictors
  if (s.flags.sb_colline && beat('abdicate', -79, 0)) log(s, `${shortName(sulla)} lays down the dictatorship, dismisses his lictors and walks home through the Forum, daring anyone to call him to account. No one does.`, 'politics');
}

/** He goes because his name is on Sulla's list, and the scenes of his exile know it (engine/parvusOrbis.ts). */
const proscribed = (s: GameState): string => { s.sflags.proscribed = s.playerId; return ''; };

const EV: Record<string, EventDef> = {
  sulla_proscription: {
    id: 'sulla_proscription', image: '📜', title: () => 'Your Name on the List',
    text: () => 'A friend comes at night, out of breath. Your name is on the new list posted in the Forum this morning: a Marian, he says, and a rich one. The reward for your head is two talents. Sulla\'s freedman Chrysogonus is buying the estates of the proscribed for nothing.',
    options: [
      { label: 'Buy your name off the list through Chrysogonus.', hint: (s) => `Half your money (${Math.max(0, Math.round(s.player.money / 2)).toLocaleString()} denarii), stress +10; you are safe`, blocked: (s) => (s.player.money < 20_000 ? 'You do not have enough to interest him.' : null), effect: (s) => fx.join('Chrysogonus takes the money and a farm besides. Your name is quietly struck off', fx.money(s, -Math.round(s.player.money / 2)), fx.stress(s, 10)) },
      { label: 'Flee to Spain, to Sertorius.', hint: () => 'Exile for 4 years (a fine of 35% of your money, dignitas −40%, popularity −15, any office lost); your house survives', effect: (s) => proscribed(s) + exilePlayer(s, 4, { town: { name: 'the camp of Sertorius', what: 'the outlawed Marian who holds Spain against Sulla\'s men' } }) },
      { label: 'Hide in Rome and trust your friends.', hint: () => '65%: you are hidden until the lists close (stress +20); otherwise exile for 4 years (a fine of 35% of your money, dignitas −40%, popularity −15, any office lost)', effect: (s) => (chance(s, 0.65) ? fx.join('A client hides you in a fuller\'s shop for three months. The lists close on the Kalends of June', fx.stress(s, 20)) : `You are betrayed and barely escape the city. ${proscribed(s)}${exilePlayer(s, 4)}`) },
    ],
  },
  catiline_debate: {
    id: 'catiline_debate', image: '🗡', arc: { id: 'catiline', stage: 4, of: 5 }, title: () => 'The Nones of December',
    valid: (s) => player(s).senator && s.player.inRome && !player(s).exiled,
    text: (s) => {
      const cic = living(s, 'cicero'), caesar = living(s, 'caesar'), cato = living(s, 'cato');
      return `The Senate meets in the temple of Concord, ringed by armed knights. Five of Catiline's men sit under guard: a praetor among them. The consul${cic ? `, ${shortName(cic)},` : ''} asks what is to be done with them.\n\n${caesar ? `${shortName(caesar)}, praetor-elect, rises to speak against death without trial: imprison them in the towns of Italy for life, confiscate their goods, and let no one say the Senate murdered citizens.` : 'One senator argues for life imprisonment in the towns of Italy: no citizen may be put to death without trial.'} The benches waver. ${cato ? `Then ${shortName(cato)}, tribune-elect, answers him: they confessed, they are traitors, and pity now is cowardice.` : 'Then a young tribune-elect answers: they confessed, and pity now is cowardice.'}\n\nYour turn comes. The knights at the door are watching who speaks for mercy.`;
    },
    options: [
      { label: 'Speak for death.', hint: () => '+10 standing with the Optimates, −8 with the Populares, dignitas +5. One day a tribune may call it murder', effect: (s) => {
        s.flags.catilineVote = 1;
        return fx.join('The Senate votes death. It is still light outside, and the consul does not mean to wait for morning', standing(s, 'optimates', 10), standing(s, 'populares', -8), fx.dignitas(s, 5), takeSide(s, 'catiline', -2, 'Spoke for the death of Catiline\'s men in the Senate'));
      } },
      { label: 'Speak for imprisonment, as the law demands.', hint: () => '+10 standing with the Populares, −8 with the Optimates, stress +8. The knights at the door draw their swords at you as you leave', effect: (s) => {
        s.flags.catilineVote = 2;
        return fx.join('You speak for the law. The Senate votes death all the same. On the steps the knights crowd you with drawn swords until friends hustle you away', standing(s, 'populares', 10), standing(s, 'optimates', -8), fx.stress(s, 8), takeSide(s, 'catiline', 2, 'Spoke for the law and against death without trial'));
      } },
      { label: 'Say nothing. Vote with the majority.', hint: () => 'No change', effect: (s) => fx.join('You keep your seat and your counsel. The Senate votes death, and it is to be tonight', takeSide(s, 'catiline', 0, 'Kept silent in the debate on Catiline\'s men')) },
    ],
  },
};
Object.assign(EVENTS, EV);
