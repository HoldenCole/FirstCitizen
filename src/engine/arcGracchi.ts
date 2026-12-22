// The Gracchan crisis, 133–132 BC, and its echo in 123: the first arc. Tiberius Gracchus' land bill,
// the veto, the deposition of Octavius, the treasure of Pergamum, the second candidacy and the
// Capitol. History keeps its course; the player chooses where he stands, and is remembered for it.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ARCS, arcState, inTheCity, living, nameOf, takeSide, whereAway, withdraw } from './arcs';
import { age, applyWorldDeltas, log, player } from './util';
import { LAWS } from '../data/laws';
import { killPerson, playerDies } from './family';
import { heirNote } from './heirNote';
import { exilePlayer } from './courts';
import { rand } from './rng';
import * as fx from './effects';
import { gateEvents } from './timeline';

const tib = (s: GameState) => living(s, 'tiberius');
const name = nameOf;
const where = whereAway;
const ARC = 'gracchi';

/** History's part of the Capitol: Tiberius dies, the city shakes. Safe to call twice. */
function killTiberius(s: GameState): void {
  const t = tib(s);
  if (!t) return;
  killPerson(s, t, ', clubbed to death on the Capitol with three hundred of his followers, by senators led by the Pontifex Maximus');
  applyWorldDeltas(s, { stability: -8, plebUnrest: 10 });
}
const OF = 6;
// Odds on the Capitol, for the man who stands by Gracchus
const CAPITOL_DEATH = 0.08;
const CAPITOL_WOUND = 0.3;
const TRIAL_DIFFICULTY = 12;

ARCS[ARC] = {
  id: ARC, title: 'The Gracchan Crisis',
  start: (s) => !!tib(s) && !imperialNames(s),
  scripted: ['tiberius'],
  stages: [
    { year: -133, month: 0, eventId: 'gr_bill', present: inTheCity,
      absent: (s) => `News from Rome: the new tribune ${name(s, 'tiberius', 'Tiberius Gracchus')} has brought a land bill before the people. No citizen may hold more than 500 iugera of the public land; the rest is to be shared among the poor in plots no one may sell.` },
    { year: -133, month: 3, eventId: 'gr_veto', present: inTheCity,
      absent: () => 'News from Rome: the tribune Marcus Octavius vetoed the land bill, and Gracchus had the tribes vote him out of office. A tribune deposed by the people: no one has seen it before.' },
    { year: -133, month: 5, eventId: 'gr_treasure', present: inTheCity,
      absent: () => 'News from Rome: King Attalus of Pergamum has died and left his kingdom to the Roman people. Gracchus means to spend the treasure on the land commission, without asking the Senate.',
      after: (s) => {
        if (s.laws.some((l) => l.id === 'lex_agraria') || s.flags.repealed_lex_agraria || !LAWS.lex_agraria) return;
        s.laws.push({ id: 'lex_agraria', enactedYear: s.year, proposerId: tib(s)?.id ?? '' });
        applyWorldDeltas(s, LAWS.lex_agraria.onEnact);
        log(s, 'The Sempronian land law is in force. Three commissioners, Tiberius Gracchus, his brother Gaius and his father-in-law Appius Claudius, begin to measure the public land.', 'politics');
      } },
    { year: -133, month: 6, eventId: 'gr_again', present: inTheCity,
      absent: () => 'News from Rome: Gracchus is standing for a second year as tribune. His enemies say he wants to be king. A purple robe and a diadem from Pergamum, they say, have been seen at his house.' },
    { year: -133, month: 7, eventId: 'gr_capitol', present: inTheCity,
      absent: () => 'News from Rome: on election day the Pontifex Maximus led the senators up the Capitol with clubs and the legs of benches. Tiberius Gracchus and some three hundred of his followers were killed, and their bodies thrown into the Tiber by night.',
      absentStance: (s) => `${where(s)} when Tiberius Gracchus was killed`,
      // a man who is there sees it happen when he chooses (killTiberius in each option); otherwise it is news
      after: (s) => { if (!s.pending.some((e) => e.eventId === 'gr_capitol')) killTiberius(s); } },
    { year: -132, month: 2, eventId: (s) => (tallyOf(s) > 0 ? 'gr_trials' : 'gr_hissed'),
      present: (s) => { const st = arcState(s, ARC); return !!st && tallyOf(s) !== 0 && player(s).alive && age(s, player(s)) >= 16 && !player(s).exiled; },
      after: killTiberius,
      absent: () => 'The consul Popillius Laenas sits in judgement on the friends of Gracchus. Some are exiled; some are put to death. Nasica, hated in the streets, is sent on an embassy to Asia, from which he will not come back.' },
  ],
};

// the echo, ten years on, is its own arc: Gaius Gracchus (engine/arcGaius.ts)

/** kill Tiberius and return '' (for fx.join) */
const capitolDone = (s: GameState): string => { killTiberius(s); return ''; };
const tag = (stage: number) => ({ id: ARC, stage, of: OF });
const senator = (s: GameState) => player(s).senator;
/** how you are remembered from 133: above 0 with Tiberius, below 0 behind Nasica on the Capitol, 0 for neither */
const tallyOf = (s: GameState) => {
  const st = arcState(s, ARC);
  if (!st?.stances) return st?.tally ?? 0;
  const did = (w: string) => st.stances.some((x) => x.includes(w));
  // what he did on the Capitol is what is remembered of him, whatever he had said before it: a man who barred his door, or
  // was not in Rome, did not go up behind Nasica, however he had voted
  if (did('up the Capitol against Tiberius Gracchus')) return -1;
  if (did('Recanted before Popillius')) return 0;
  if (did('Stood by Tiberius Gracchus on the Capitol')) return 1;
  return Math.max(0, st.tally);
};

const EV: Record<string, EventDef> = {
  gr_bill: {
    id: 'gr_bill', image: '🌾', arc: tag(1), title: () => 'The Land Bill',
    valid: inTheCity,
    text: (s) => `The new tribune ${name(s, 'tiberius', 'Tiberius Gracchus')} speaks from the Rostra to a Forum packed to the temple steps: "The wild beasts of Italy have their dens. The men who fight and die for Italy have nothing but the air and the light. They are called masters of the world, and they have not a clod of earth to call their own."\n\nHis bill would take back public land held above 500 iugera and share it among the poor. Half the Senate holds such land. Your friends are watching to see where you stand.`,
    options: [
      { label: 'Speak for the bill.', hint: () => '+10 standing with the Populares, −8 with the Optimates, popularity +6', effect: (s) => fx.join(`You climb the Rostra after ${name(s, 'tiberius', 'Gracchus')} and the crowd roars your name`, fx.standing(s, 'populares', 10), fx.standing(s, 'optimates', -8), fx.popularity(s, 6), takeSide(s, ARC, 2, 'Spoke for the land bill of Tiberius Gracchus')) },
      { label: 'Speak against it, for the men who hold the land.', hint: () => '+10 standing with the Optimates, −8 with the Populares, popularity −4', effect: (s) => fx.join('The great landholders send you their thanks; the crowd sends you a shower of pebbles', fx.standing(s, 'optimates', 10), fx.standing(s, 'populares', -8), fx.popularity(s, -4), takeSide(s, ARC, -2, 'Spoke against the land bill of Tiberius Gracchus')) },
      { label: 'Keep your own counsel.', hint: () => 'No change', effect: (s) => fx.join('You listen, and say nothing. Both sides note it', takeSide(s, ARC, 0)) },
    ],
  },
  gr_veto: {
    id: 'gr_veto', image: '✋', arc: tag(2), title: () => 'The Veto',
    valid: inTheCity,
    text: (s) => `On the day of the vote the tribune Marcus Octavius, Gracchus' friend, stands up and forbids the clerk to read the bill. He does it again the next day, and the next. Then ${name(s, 'tiberius', 'Gracchus')} does what no one has done in four hundred years: he asks the tribes to vote Octavius out of office.\n\nA tribune is sacred. But a tribune who vetoes the people, Gracchus says, is no tribune of the people. The first tribes are already voting.`,
    options: [
      { label: 'Back the deposition: the people\'s will comes first.', hint: () => '+8 standing with the Populares, −10 with the Optimates; dignitas −2 among the old families', effect: (s) => fx.join('Seventeen tribes vote, then the eighteenth. Octavius is dragged from the benches; a slave of his loses an eye in the crush', fx.standing(s, 'populares', 8), fx.standing(s, 'optimates', -10), fx.dignitas(s, -2), takeSide(s, ARC, 2, 'Backed the deposition of the tribune Octavius')) },
      { label: 'Defend the veto: a tribune\'s person is sacred.', hint: () => '+8 standing with the Optimates, −8 with the Populares, dignitas +3', effect: (s) => fx.join('You speak for the sanctity of the office. Octavius is deposed all the same, but the old men remember who stood by the law', fx.standing(s, 'optimates', 8), fx.standing(s, 'populares', -8), fx.dignitas(s, 3), takeSide(s, ARC, -2, 'Defended the tribune Octavius\' veto')) },
      { label: 'Stay out of it.', hint: () => 'No change', effect: (s) => fx.join('You find business at your estates that week', takeSide(s, ARC, 0)) },
    ],
  },
  gr_treasure: {
    id: 'gr_treasure', image: '💰', arc: tag(3), title: () => 'The Treasure of Pergamum',
    valid: inTheCity,
    text: (s) => `King Attalus of Pergamum is dead, and his will leaves his kingdom and his treasury to the Roman people. ${name(s, 'tiberius', 'Gracchus')} has told the people, not the Senate, that the gold will stock the new farms with seed and oxen. The Senate has always held the purse; Gracchus means to take it from them.\n\nThe land commission is measuring the public land, and needs men who can read a boundary-stone and stand up to an angry landholder.${senator(s) ? ' In the Senate, the old consulars are looking for someone to say it plainly.' : ''}`,
    options: [
      { label: 'Offer to serve under the commissioners.', hint: () => '+6 standing with the Populares, clients +6, stewardship practice; the landholders will not forget', effect: (s) => fx.join('You spend the summer walking boundaries with surveyors and angry farmers', fx.standing(s, 'populares', 6), fx.clients(s, 6), rand(s) < 0.5 ? fx.improve(s, 'stewardship') : '', takeSide(s, ARC, 1, 'Served under the Gracchan land commission')) },
      { label: 'Denounce the seizure of the treasury.', labelFn: (s) => (senator(s) ? 'Denounce the seizure of the treasury in the Senate.' : 'Denounce the seizure of the treasury in the Forum.'), hint: () => '+8 standing with the Optimates, −6 with the Populares, influence +3', effect: (s) => fx.join('"The Senate has kept the treasury for four hundred years. Is a tribune to spend a king\'s inheritance as he pleases?" The benches thunder agreement', fx.standing(s, 'optimates', 8), fx.standing(s, 'populares', -6), fx.influence(s, 3), takeSide(s, ARC, -1, 'Denounced Gracchus\' seizure of the Pergamene treasure')) },
      { label: 'Keep clear of both.', hint: () => 'No change', effect: () => 'Pergamum is far away, and so, you hope, is trouble.' },
    ],
  },
  gr_again: {
    id: 'gr_again', image: '🗳', arc: tag(4), title: () => 'A Second Year',
    valid: inTheCity,
    text: (s) => `${name(s, 'tiberius', 'Gracchus')} will stand for the tribunate again. It is not forbidden, but no one has done it in living memory, and his enemies have promised to prosecute him the day his sacred office ends. He goes about with three or four thousand men at his back.\n\nIn the Senate they say he wants a crown. His friends say he wants to live.`,
    options: [
      { label: 'Canvass for him in the tribes.', hint: () => '+6 standing with the Populares, −6 with the Optimates, popularity +4, stress +4', effect: (s) => fx.join('You walk the rural tribes with his men; the harvest keeps the farmers away, and the city crowd is not enough', fx.standing(s, 'populares', 6), fx.standing(s, 'optimates', -6), fx.popularity(s, 4), fx.stress(s, 4), takeSide(s, ARC, 1, 'Canvassed for Gracchus\' second tribunate')) },
      { label: 'Denounce it as tyranny.', hint: () => '+6 standing with the Optimates, −6 with the Populares, dignitas +2', effect: (s) => fx.join('"First the veto, then the treasury, now the tribunate for life. What is left but the diadem?"', fx.standing(s, 'optimates', 6), fx.standing(s, 'populares', -6), fx.dignitas(s, 2), takeSide(s, ARC, -1, 'Denounced Gracchus\' second candidacy as tyranny')) },
      { label: 'Stay home on election day.', hint: () => 'No change, but you will not be on the Capitol', effect: (s) => { s.flags.grStayHome = 1; return 'You tell your steward you are unwell. It may be true.'; } },
    ],
  },
  gr_capitol: {
    id: 'gr_capitol', image: '🏛', arc: tag(5), title: () => 'The Capitol',
    valid: (s) => inTheCity(s),
    text: (s) => {
      const nas = name(s, 'nasica', 'Scipio Nasica');
      const cons = name(s, 'scaevola', 'the consul Scaevola');
      const opening = 'Election day. Gracchus\' men have held the Capitol since before dawn. A hand is raised to the head, a sign; someone shouts that he is asking for a crown.';
      return senator(s)
        ? `${opening}\n\nIn the temple of Fides the Senate is sitting. ${cons} refuses to use force against a citizen without a trial. Then the Pontifex Maximus, ${nas}, stands, pulls the hem of his toga over his head like a priest at a sacrifice, and cries: "Let those who would save the Republic follow me!" Senators are breaking up the benches for clubs.`
        : `${opening}\n\nFrom the crowd you see the senators coming out of the temple of Fides, ${nas} in front with his toga drawn over his head, their slaves behind with clubs and the legs of benches. Gracchus' men begin to give way. In a moment you will have to be somewhere.`;
    },
    options: [
      { label: 'Stand by Gracchus.', hint: (s) => `${Math.round(CAPITOL_DEATH * 100)}% you are killed${heirNote(s)}; ${Math.round(CAPITOL_WOUND * 100)}% badly hurt (health −25). +12 standing with the Populares, −15 with the Optimates; stress +15`, effect: (s) => {
        const tname = name(s, 'tiberius', 'Gracchus');
        killTiberius(s);
        takeSide(s, ARC, 3, 'Stood by Tiberius Gracchus on the Capitol');
        const r = rand(s);
        if (r < CAPITOL_DEATH) { playerDies(s, 'clubbed to death on the Capitol beside Tiberius Gracchus'); return ''; }
        const hurt = r < CAPITOL_DEATH + CAPITOL_WOUND ? fx.health(s, -25) : '';
        return fx.join(`You are by the temple doors when the clubs reach ${tname}. He trips over a fallen man, and a fellow tribune strikes the first blow with a bench leg. You get out alive${hurt ? ', just' : ''}`, hurt, fx.standing(s, 'populares', 12), fx.standing(s, 'optimates', -15), fx.stress(s, 15));
      } },
      { label: 'Follow Nasica.', labelFn: (s) => (senator(s) ? `Follow ${name(s, 'nasica', 'Nasica')}.` : 'Fall in behind the senators.'), hint: () => '+12 standing with the Optimates, −15 with the Populares, popularity −10, stress +10. The city will remember whose hands were red', effect: (s) => fx.join(capitolDone(s), 'You go up the Capitol with the club in your hand. Afterwards the bodies are thrown into the Tiber, and the river runs past the Forum all night', fx.standing(s, 'optimates', 12), fx.standing(s, 'populares', -15), fx.popularity(s, -10), fx.stress(s, 10), takeSide(s, ARC, -3, `Followed ${name(s, 'nasica', 'Nasica')} up the Capitol against Tiberius Gracchus`)) },
      { label: 'Bar your door and wait.', hint: () => 'Stress +6', effect: (s) => fx.join(capitolDone(s), 'You hear it from your atrium: the shouting, then the silence. By evening three hundred men are dead, and Rome has learned that a Roman may be killed in the Forum', fx.stress(s, 6), takeSide(s, ARC, 0, 'Barred the door the day Tiberius Gracchus was killed')) },
    ],
  },
  gr_trials: {
    id: 'gr_trials', image: '⚖', arc: tag(6), title: () => 'The Reckoning',
    valid: (s) => { const st = arcState(s, ARC); return !!st && tallyOf(s) > 0 && player(s).alive && !player(s).exiled; },
    text: () => 'The consul Popillius Laenas has been given a court to try "the friends of Gracchus". There is no jury, and no appeal to the people. Your name is on the list. Some of the accused have already been sewn into a sack with snakes and thrown into the river.',
    options: [
      { label: 'Withdraw to your estates until the storm passes.', hint: () => 'A year away from Rome; dignitas −4', effect: (s) => { withdraw(s, 1); return fx.join('You leave Rome by night. Your bailiff is surprised to see you', fx.dignitas(s, -4), takeSide(s, ARC, 0, 'Left Rome for a year when Popillius tried the Gracchans')); } },
      { label: 'Stand trial and defend yourself.', hint: (s) => `Oratory check ${Math.round(fx.checkChance(s, 'oratory', TRIAL_DIFFICULTY) * 100)}%: acquitted (dignitas +6, +6 standing with the Populares). Failure: exile for five years (a fine of 35% of your money, dignitas −40%, popularity −15, any office lost)`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', TRIAL_DIFFICULTY))) return fx.join('You speak for three hours, and name the senators who held public land above the limit. Popillius lets you go', fx.dignitas(s, 6), fx.standing(s, 'populares', 6), takeSide(s, ARC, 0, 'Defended himself before Popillius\' court and was acquitted'));
        takeSide(s, ARC, 0, 'Was condemned by Popillius\' court as a friend of Gracchus');
        return fx.join('Popillius hardly listens.', exilePlayer(s, 5));
      } },
      { label: 'Recant, and swear you were misled.', hint: () => '−15 standing with the Populares; +5 with the Optimates; dignitas −3', effect: (s) => fx.join('You swear before the court that Gracchus deceived you. You are let go. His friends do not look at you again', fx.standing(s, 'populares', -15), fx.standing(s, 'optimates', 5), fx.dignitas(s, -3), takeSide(s, ARC, -2, 'Recanted before Popillius\' court')) },
    ],
  },
  gr_hissed: {
    id: 'gr_hissed', image: '⚖', arc: tag(6), title: () => 'Murderer!',
    valid: (s) => { const st = arcState(s, ARC); return !!st && tallyOf(s) < 0 && player(s).alive && !player(s).exiled; },
    text: (s) => `The city has not forgotten the Capitol. When ${name(s, 'nasica', 'Nasica')} walks in the Forum the crowd calls him "tyrant" and "murderer" to his face; the Senate is about to send him to Asia to save his life. Men who were with him are being hissed in the street, and you are one of them.`,
    options: [
      { label: 'Keep out of the Forum for a while.', hint: () => 'Popularity −6', effect: (s) => fx.join('You let your clients do your business and stay off the streets', fx.popularity(s, -6)) },
      { label: 'Face them: the Republic was saved.', hint: () => 'Popularity −10; +6 standing with the Optimates; dignitas +3', effect: (s) => fx.join('You walk the Forum as usual and answer the jeers. The old families admire it', fx.popularity(s, -10), fx.standing(s, 'optimates', 6), fx.dignitas(s, 3)) },
    ],
  },
  gr_gaius: {
    id: 'gr_gaius', image: '🔥', arc: { id: 'gracchi_echo', stage: 1, of: 6 }, title: () => 'The Brother',
    valid: (s) => player(s).alive && !player(s).exiled,
    text: (s) => {
      const g = name(s, 'gaius_g', 'Gaius Gracchus');
      const tally = tallyOf(s);
      if (tally === 0) return `Ten years after his brother died on the Capitol, ${g} is tribune of the plebs, and the Forum has not seen a speaker like him. He paces the Rostra as he speaks, and a slave behind him sounds a note on a pipe when his voice rises too high. He has laws for everyone: cheap grain for the poor, the juries for the knights, colonies for the landless. He is counting his friends in the Senate, and he has not counted you yet.`;
      return tally > 0
        ? `Ten years after the Capitol, ${g} is tribune, the better speaker of the two brothers and the angrier. He paces the Rostra as he speaks, and a slave behind him sounds a note on a pipe when his voice rises too high. He has a long memory. He sends for the men who stood by his brother.`
        : `Ten years after the Capitol, ${g} is tribune, and he has a long memory. His first law outlaws any magistrate who has put a citizen to death without trial. His friends are going through the names of the men who went up the Capitol behind Nasica, and yours is on the list.`;
    },
    options: [
      { label: 'Stand with him.', hint: (s) => (tallyOf(s) > 0 ? '+10 standing with the Populares, popularity +6, his friendship (his opinion +25)' : tallyOf(s) === 0 ? '+8 standing with the Populares, popularity +3, his friendship (his opinion +25)' : '+8 standing with the Populares, −12 with the Optimates, his opinion +25: he will want proof you have changed'), effect: (s) => {
        const g = living(s, 'gaius_g');
        if (g) g.opinion = Math.min(100, (g.opinion ?? 0) + 25);
        const t = tallyOf(s);
        const line = t > 0 ? 'He embraces you in front of the Rostra: "My brother spoke of you."' : t === 0 ? `He takes your hand on the Rostra steps: ${player(s).senator ? 'one more friend in the Senate, and he does not have many' : 'one more voice in the crowd, and he counts them'}.` : 'He hears you out, coldly, and takes your hand.';
        return fx.join(line, fx.standing(s, 'populares', t > 0 ? 10 : 8), t > 0 ? fx.popularity(s, 6) : t === 0 ? fx.popularity(s, 3) : fx.standing(s, 'optimates', -12), takeSide(s, 'gracchi_echo', 1, `Stood with Gaius Gracchus, as tribune`));
      } },
      { label: 'Oppose him in the Senate.', labelFn: (s) => (player(s).senator ? 'Oppose him in the Senate.' : 'Speak against him in the Forum.'), hint: (s) => (tallyOf(s) > 0 ? '+8 standing with the Optimates, −12 with the Populares: his brother\'s friends call you a turncoat' : tallyOf(s) === 0 ? '+6 standing with the Optimates, −6 with the Populares' : `Oratory check: ${Math.round(fx.checkChance(s, 'oratory', 13) * 100)}% to turn his law aside (+8 standing with the Optimates, dignitas +4); failure means a year in the courts (dignitas −10, stress +12, −15% of your money)`), effect: (s) => {
        const t = tallyOf(s);
        if (t > 0) return fx.join('You speak against him. Old friends cross the street to avoid you', fx.standing(s, 'optimates', 8), fx.standing(s, 'populares', -12), takeSide(s, 'gracchi_echo', -1, 'Opposed Gaius Gracchus, his brother\'s friend'));
        if (t === 0) return fx.join(player(s).senator ? 'You speak against his laws in the Senate, and the old men nod' : 'You speak against his laws under the Rostra, and an old man in a broad stripe stops to nod', fx.standing(s, 'optimates', 6), fx.standing(s, 'populares', -6), takeSide(s, 'gracchi_echo', -1, player(s).senator ? 'Opposed Gaius Gracchus in the Senate' : 'Spoke against Gaius Gracchus'));
        if (fx.roll(s, fx.checkChance(s, 'oratory', 13))) return fx.join('You argue that the law cannot reach back ten years, and enough of the tribes agree', fx.standing(s, 'optimates', 8), fx.dignitas(s, 4), takeSide(s, 'gracchi_echo', -1, 'Fought off Gaius Gracchus\' law against the men of the Capitol'));
        return fx.join('The tribes cheer every name he reads, yours among them. You are dragged through the courts for a year', fx.dignitas(s, -10), fx.stress(s, 12), fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.15)), takeSide(s, 'gracchi_echo', -1, 'Was hounded by Gaius Gracchus for the Capitol'));
      } },
      { label: 'Keep your head down.', hint: () => 'No change', effect: () => 'You let the brothers\' quarrel with the Senate run on without you. It will end, as the first did, in blood.' },
    ],
  },
};
Object.assign(EVENTS, EV);

// The premises of Tiberius' year (R526, engine/timeline.ts): Tiberius alive and free, and the Republic standing.
gateEvents(EVENTS, ['gr_bill', 'gr_veto', 'gr_treasure', 'gr_again', 'gr_capitol'], { present: ['tiberius'], republic: true });
