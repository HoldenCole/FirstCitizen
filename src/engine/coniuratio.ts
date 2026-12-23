// A plot against the prince (R545e). It used to be three clicks: a man of twenty-four with no office let some plotters know
// that he was listening, and on the next screen the legions hailed him. Now it is a matter of months. They come to him two
// months after he lets them know; then there is an oath, the question of the guard, a man who loses his nerve, and the day.
// Each answer adds to the chance of the blow or takes from it, and each carries its own risk of being betrayed, and both
// are shown. A prince whom the Senate loves is harder to kill, and his guard costs more.
//
// Who can be hailed: a man who has been praetor or consul, a general with troops, or a man of the dead prince's own house.
// Anyone lower helps to make another man emperor. After the things told of the men around Piso in AD 65: the freedman
// Milichus, set to sharpen a dagger, who took it to the palace; the tribune of the guard who asked for the next place
// (Tacitus, Annals 15.48-59); and of Domitian's steward with his arm in a sling (Suetonius, Domitian 17).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef, type EventOption } from './events';
import { acclaimChance, claimPurple, CROWN, npcTakesPurple, plotChance, reigningPrinceps } from './court';
import { throneClaimant } from './era';
import { killPerson, playerDies } from './family';
import { absMonth, exilePlayer } from './courts';
import { hostisNote } from './heirNote';
import { imperialNames } from './factionNames';
import { awayFromRome, caesarInRome } from './presence';
import { enterPalace } from './palatium';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, addRelation, age, hasHeld, log, player, rankOf, sgn, shortName } from './util';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Months the others will wait, all told, while the player or the prince is away from Rome. */
export const PATIENCE = 12;
/** The chance that it comes out all the same when a man leaves it, or when it falls apart. */
const LEAK = 0.1;
/** The player and the prince are both in Rome: nothing of it is done by a man who is in Gaul. */
const bothInRome = (s: GameState): boolean => { const p = reigningPrinceps(s); return s.player.inRome && !!p && caesarInRome(s, p); };
/** Months from one step of it to the next. */
export const STEP = 2;
const STEPS = ['coni_oath', 'coni_guard', 'coni_nerve', 'coni_day'] as const;
export const GUARD_PRICE = 30_000;
/** What the plot loses against a prince the Senate and people love. */
export const LOVED = 0.2;
const CROWN_TOTAL = 250;
/** What the man they made emperor gives the one who helped. */
export const THANKS = { opinion: 45, dignitas: 20, money: 25_000 } as const;

const BELOVED = new Set(['augustus', 'vespasian', 'titus', 'nerva', 'trajan', 'hadrian', 'antoninus', 'antoninus_pius', 'marcus', 'marcus_aurelius', 'pertinax', 'severus_alexander', 'claudius_ii', 'aurelian']);
/** History's good princes, and a man of the game's own whom his traits speak for. */
export const lovedPrince = (p: Person): boolean => (p.hist ? BELOVED.has(p.hist) : ['generous', 'honest', 'calm', 'charismatic'].filter((t) => p.traits.includes(t)).length >= 2);

/** One of the prince's own house: his son, his brother, his adopted son. */
const ofHisHouse = (s: GameState, pr: Person): boolean => { const pc = player(s); return pc.fatherId === pr.id || pc.familyId === pr.familyId; };
/** Could the legions and the Senate hail this man at all? */
export function hailable(s: GameState): boolean {
  const pr = reigningPrinceps(s), pc = player(s);
  return rankOf(s, pc) >= 3 || hasHeld(pc, 'praetor') || !!s.player.command?.legions || (!!pr && age(s, pc) >= 18 && ofHisHouse(s, pr));
}

/** The man they mean to put in his place when it is not the player. */
export const theirMan = (s: GameState): Person | undefined => { const p = s.people[s.sflags.coniMan ?? '']; return p?.alive && !p.exiled && p.id !== s.princepsId ? p : undefined; };
/** Where he is, if he is not in Rome to be woken or lifted on their shoulders (Germanicus in the East in AD 19). */
const manAt = (s: GameState): string | undefined => { const m = theirMan(s); return m && awayFromRome(s, m); };
function chooseMan(s: GameState): void { const p = theirMan(s) ?? throneClaimant(s); if (p) s.sflags.coniMan = p.id; else delete s.sflags.coniMan; }

export const plotting = (s: GameState): boolean => s.flags.coniStep !== undefined;
export function endPlot(s: GameState): void {
  for (const k of ['coniStep', 'coniAt', 'coniEdge', 'coniCall', 'coniWait']) delete s.flags[k];
  for (const k of ['coniOf', 'coniMan']) delete s.sflags[k];
}
/** The chance that the blow kills him, as things stand. */
export function blowChance(s: GameState): number {
  const pr = reigningPrinceps(s);
  return clamp(plotChance(s) + (s.flags.coniEdge ?? 0) / 100 - (pr && lovedPrince(pr) ? LOVED : 0), 0.05, 0.8);
}
const doom = (s: GameState): string => `50% you are executed${hostisNote(s)}, and in the other half exile for 10 years (a fine of 35% of your money, dignitas −40%, popularity −15) and his opinion −40`;

/** It has come out. */
function betrayed(s: GameState, how: string): string {
  const pr = reigningPrinceps(s);
  endPlot(s);
  s.pending = s.pending.filter((e) => !(STEPS as readonly string[]).includes(e.eventId));
  if (chance(s, 0.5)) { playerDies(s, 'executed for conspiracy', true); return ''; }
  if (pr) addOpinion(pr, -40);
  return fx.join(how, 'You are let live. The names were read out in the order in which they had been given, and yours came late.', exilePlayer(s, 10, { fled: true }));
}
/** An answer that moves the plot on: so much on the chance, and so much risk that somebody talks. */
function step(label: string, say: string, edge: number, risk: number, more: { hint?: string; blocked?: EventOption['blocked']; cost?: (s: GameState) => string } = {}): EventOption {
  return {
    label, blocked: more.blocked,
    hint: (s) => `${more.hint ? `${more.hint}; ` : ''}the blow ${edge ? `${sgn(edge)}%` : 'unchanged'} (${pct(clamp(blowChance(s) + edge / 100, 0.05, 0.8))}); ${risk}% that it is betrayed now: ${doom(s)}`,
    effect: (s) => {
      const paid = more.cost?.(s) ?? '';
      if (rand(s) < risk / 100) return betrayed(s, 'Before the week is out there are soldiers in the street, at both ends of it.');
      s.flags.coniEdge = (s.flags.coniEdge ?? 0) + edge;
      s.flags.coniStep = (s.flags.coniStep ?? 0) + 1;
      s.flags.coniAt = absMonth(s) + STEP;
      return fx.join(say, paid, `The chance of the blow is now ${pct(blowChance(s))}`);
    },
  };
}
const leave = (say: string): EventOption => ({
  label: 'Get out of it, now, and go home.', hint: (s) => `Stress +6, and it goes on without you or not at all; but ${pct(LEAK)} that it is betrayed all the same: ${doom(s)}`,
  effect: (s) => {
    if (rand(s) < LEAK) return betrayed(s, 'You have been seen with them too often. They come for you with the rest.');
    endPlot(s);
    return fx.join(say, fx.stress(s, 6));
  },
});

const running = (s: GameState, i: number): boolean => s.flags.coniStep === i && s.sflags.coniOf === s.princepsId && bothInRome(s);
const prince = (s: GameState): string => { const p = reigningPrinceps(s); return p ? shortName(p) : 'the Princeps'; };
const manWord = (s: GameState): string => { const m = theirMan(s); return m ? shortName(m) : 'the man they have in mind'; };

const EV: Record<string, EventDef> = {
  court_plot: {
    id: 'court_plot', image: '🗡', title: () => 'The Ides Come Again',
    text: (s) => {
      const pr = reigningPrinceps(s)!;
      const who = hailable(s)
        ? rankOf(s, player(s)) >= 4 ? 'They want a man who has been consul to stand at their head when he falls, so that there is somebody to cheer for.' : hasHeld(player(s), 'praetor') ? 'They want a man who has held the fasces to stand at their head when he falls. The consulars whom they asked had colds.' : s.player.command?.legions ? 'They want a man with soldiers behind him when he falls.' : 'They want one of his own house at their head when he falls, so that the guard can go on swearing by the same name.'
        : 'They do not want you at their head: nobody would cheer for a man who has not been praetor. They have a man for that. They want somebody whom nobody watches, to carry what cannot be written and to stand near a certain door.';
      return `Senators meet you in a bathhouse, in the steam, where a man can see that the others have brought nothing with them. They mean to kill ${shortName(pr)}, not now, but before the year is out, at the games. ${who}${lovedPrince(pr) ? '\n\nHe is a good prince. The people love him, and the Senate says so without being asked. Two of the men in the room begin sentences about this, and do not finish them.' : ''}`;
    },
    valid: (s) => !plotting(s) && bothInRome(s),
    options: [
      { label: 'Join them, and lead.', labelFn: (s) => (hailable(s) ? 'Join them, and lead.' : 'Join them, and carry what you are given.'),
        hint: (s) => `It takes about ${STEP * STEPS.length} months, and each step can be betrayed; if you or he are away from Rome for more than ${PATIENCE} months of it, the others give it up (${pct(LEAK)} that it is betrayed then). As things stand the blow succeeds ${pct(blowChance(s))}: he dies (dignitas +20)${hailable(s) ? `, then ${pct(acclaimChance(s))} that you are acclaimed Princeps (dignitas +${CROWN_TOTAL} instead)` : ', and another man is made emperor, who owes it to you'}; otherwise it is betrayed: ${doom(s)}`,
        effect: (s) => {
          delete s.flags.coniWait;
          s.flags.coniStep = 0; s.flags.coniEdge = 0; s.flags.coniAt = absMonth(s) + STEP; s.sflags.coniOf = s.princepsId!;
          delete s.flags.coniCall;
          chooseMan(s);
          return fx.join('You all put your hands on it, wet as you are. Then nobody can think of anything to say, and you go out one at a time, with a long while between, like men who have only been bathing', fx.stress(s, 4));
        } },
      { label: 'Betray them to the Princeps.', hint: (s) => `His opinion +40; dignitas +20, ${imperialNames(s) ? 'Traditionalists' : 'Optimates'} −10; a senator who dislikes you, if there is one, is executed (his house −40)`, effect: (s) => {
        const pr = reigningPrinceps(s)!;
        delete s.flags.coniCall;
        addOpinion(pr, 40);
        // a man within his reach, and never himself: he is still cool to you, even now (before, he could be put to death for the plot against him)
        const victims = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.id !== pr.id && p.familyId !== pr.familyId && p.familyId !== s.playerFamilyId && p.opinion < 0 && !neededByHistory(s, p));
        const v = victims.length ? pick(s, victims) : undefined;
        if (v) { killPerson(s, v, ', executed for conspiracy'); addRelation(s, v.familyId, -40); }
        return fx.join('You are in the palace before your hair is dry. He listens to the whole of it, and asks you to begin again from the beginning, while somebody writes', fx.dignitas(s, 20), fx.standing(s, 'optimates', -10), v ? `${shortName(v)} dies; his house will never forgive you.` : '');
      } },
      { label: 'Hear nothing. Say nothing.', hint: () => 'Nothing', effect: (s) => { delete s.flags.coniCall; return 'You go home and burn your letters.'; } },
    ],
  },
  coni_oath: {
    id: 'coni_oath', image: '🤫', title: () => 'Who Else',
    text: (s) => `There were six of you in the bath. Now there are nine, and nobody quite knows who asked the last two. They have met at a horse-breeder's outside the walls, among the mares, and they are talking about whom to bring in. Everyone has a friend who feels as they do.\n\n"Nobody is to write anything down," says one of them. He has it on a list of things to say.${hailable(s) ? '' : ` It is ${manWord(s)} who is to have the throne. ${manAt(s) ? 'He is not in Rome, and nobody has told him.' : 'He has not come. He has sent word that he had a dinner.'}`}`,
    valid: (s) => running(s, 0),
    options: [
      step('"Nine is enough. Nobody else, and nobody\'s brother."', 'It is agreed. Going home, one of the nine tells you that his brother knows already, but that he does not count', 3, 4),
      step('Bring in the men you can answer for.', 'They come, and they give their hands on it. That makes fourteen. You lie awake and go through them, face by face, and always stop at the same one', 10, 12),
      leave('You say that you have a family to think of, or a cough, you hardly know which. They are very kind about it, and nobody meets your eye. You do not sleep for a month'),
    ],
  },
  coni_guard: {
    id: 'coni_guard', image: '🛡', title: () => 'A Tribune of the Guard',
    text: (s) => `Between any prince and any knife there is a soldier. One of yours knows a tribune who is tired of saluting, and he has come tonight, in a cloak, with his boots showing under it. He says that a door can be left. He says that men can be looking the other way, and that it takes a good deal of money to make a man look the other way.${reigningPrinceps(s) && lovedPrince(reigningPrinceps(s)!) ? `\n\n"They like him, you understand," he says. "I like him. It is dearer when we like them."` : ''}`,
    valid: (s) => running(s, 1),
    options: [
      { ...step('Pay him.', 'He counts it by feel, under the cloak. The door is a small one, he says, behind the box, where they bring in the water for the sand', 12, 6, { hint: 'the price of the guard', cost: (s) => fx.money(s, -priceOf(s)), blocked: (s) => (s.player.money < priceOf(s) ? `You need ${priceOf(s).toLocaleString('en-US')} denarii.` : null) }), labelFn: (s) => `Pay him ${priceOf(s).toLocaleString('en-US')} denarii.` },
      step('Promise him the prefect\'s place when it is done.', 'He says that he has been promised it once already, by one of the others. But he will come', 6, 9),
      step('Do without the guard. One man with a dagger is enough.', 'He puts up his hood. "Then you had better be quick," he says, and he seems to be saying it as a friend', -8, 3),
      leave('You go out by the back, past the horses. Behind you the tribune asks who that was'),
    ],
  },
  coni_nerve: {
    id: 'coni_nerve', image: '👂', title: () => 'One of Them Is Not Well',
    text: () => 'He has made his will, freed two of his slaves, and given a dinner at which he wept. Then he handed his freedman an old dagger from the wall and told him to put an edge on it, and to buy bandages, a good many, and not to say anything to anyone.\n\nThe freedman has a wife. You have it from the woman who sells you your bread, who had it from her.',
    valid: (s) => running(s, 2),
    options: [
      step('Bring the day forward.', 'Everyone says at once that it is too soon. Nobody says that it is too late, though that is in their faces', -8, 5),
      step('Send him to the country, and his freedman with him.', 'He goes like a child who is let off school. You have a man with him day and night. The dagger is a very fine one, and somebody else takes it', -4, 9),
      step('Leave it. Nobody listens to a freedman\'s wife.', 'Three weeks go by. You find that you listen for the street door, even when you are nowhere near it', 0, 20),
      leave('You burn a cloak, some letters, and a glove that you cannot account for. When you look up your cook is standing there with the lamp'),
    ],
  },
  coni_day: {
    id: 'coni_day', image: '🏟', title: () => 'The Day of the Games',
    text: (s) => `It is quite an ordinary day. The awning is up. ${prince(s)} is in his place, eating something out of a bowl, and now and then he laughs and hits the arm of his chair.\n\n${hailable(s) ? 'You are eleven steps from him. You have counted them. The others are where they said they would be, all but one, and you do not turn your head to look for him.' : `You have the small door open the width of a hand, and your back against it. ${manAt(s) ? `${cap1(manWord(s))} is a long way off, and knows nothing. Somebody has a horse ready.` : `${cap1(manWord(s))} is at home, with a headache, waiting to be told.`}`}\n\nWhen he gets up to give the prize, that is the time.`,
    valid: (s) => running(s, 3),
    options: [
      { label: 'Now.', hint: (s) => `${pct(blowChance(s))}: he dies (dignitas +20)${hailable(s) ? `, then ${pct(acclaimChance(s))} that you are acclaimed Princeps (dignitas +${CROWN_TOTAL} instead)` : `, and ${manWord(s)} is emperor: his opinion of you +${THANKS.opinion}, +${THANKS.money.toLocaleString('en-US')} denarii`}; otherwise it is betrayed: ${doom(s)}`,
        effect: (s) => strike(s) },
      { label: 'Let him give the prize, and go home.', hint: () => 'It is over, and nobody dies: stress +10, dignitas −3', effect: (s) => {
        endPlot(s);
        return fx.join('He gives it to a boy from Lusitania, and says something to him, and the boy laughs. The others are looking at you. You look at the sand until everybody has gone. It is never spoken of again, by any of you, and you are none of you quite able to be in a room together', fx.stress(s, 10), fx.dignitas(s, -3));
      } },
    ],
  },
  coni_thanks: {
    id: 'coni_thanks', image: '👑', title: () => 'The Man You Made',
    text: (s) => `${prince(s)} has you in by a side door, at night, when the noise has died down. He gets up when you come in. He has the dead man's lamps and the dead man's doorkeeper, and he thanks you, with both your hands in his, for something that he does not name.\n\nThen he sits down again and looks at you for rather a long time, as one looks at a dog that has bitten somebody else.`,
    valid: (s) => !!reigningPrinceps(s) && s.sflags.coniMade === s.princepsId,
    options: [
      { label: '"I did it for the Republic, Caesar."', hint: () => 'Dignitas +4, his opinion −4', effect: (s) => fx.join('"They all say that," he says, "and I believe every one of them." You are shown out by the same door, and hear it bolted', fx.dignitas(s, 4), op(s, -4)) },
      { label: '"I should like to live in the country."', hint: () => 'His opinion +8, influence −8, stress −8', effect: (s) => fx.join('You can see him become fond of you. He offers you a carriage. He asks which road you will be taking, and then he laughs, and says that he only wondered', op(s, 8), fx.influence(s, -8), fx.stress(s, -8)) },
      { label: 'Ask for something.', hint: () => '+15,000 denarii, his opinion −6', effect: (s) => fx.join('That he understands. His shoulders come down. A man who wants money is a man like another, and he has the bag ready, as it turns out, on the floor beside him', fx.money(s, 15_000), op(s, -6)) },
    ],
  },
};
const op = (s: GameState, d: number): string => { const p = reigningPrinceps(s); if (!p) return ''; addOpinion(p, d); return `${shortName(p)}'s opinion ${sgn(d)}`; };
function priceOf(s: GameState): number { const p = reigningPrinceps(s); return p && lovedPrince(p) ? GUARD_PRICE * 2 : GUARD_PRICE; }

function strike(s: GameState): string {
  const pr = reigningPrinceps(s)!, name = shortName(pr), lead = hailable(s), p = blowChance(s);
  if (rand(s) >= p) return betrayed(s, `The first man slips on the step. ${name} takes the blow on his arm, and shouts, and then there are soldiers everywhere, and you find that you have sat down.`);
  chooseMan(s);
  const m = theirMan(s);
  if (!s.player.achievements.includes('tyrannicide')) s.player.achievements.push('tyrannicide');
  const hailed = lead && rand(s) < acclaimChance(s) || !m, far = !!manAt(s);
  endPlot(s);
  killPerson(s, pr, ', stabbed at the games');
  if (hailed && lead) {
    claimPurple(s, pr);
    for (const a of ['princeps']) if (!s.player.achievements.includes(a)) s.player.achievements.push(a);
    s.flags.legionLoyalty = lovedPrince(pr) ? 40 : 50; s.flags.senateFavour = lovedPrince(pr) ? 35 : 55;
    enterPalace(s, pr.id);
    return fx.join(`${name} is dead. It took longer than anybody had said. For a moment there is no sound at all in that whole great place; and then a soldier near the box, a big man, who is as frightened as you are, shouts your name, and with it a word that he has only ever shouted for him.`, fx.dignitas(s, CROWN_TOTAL - CROWN).replace(/^\D*\d+/, `+${CROWN_TOTAL}`));
  }
  if (!m) return fx.join(`${name} is dead, and nobody has thought about tomorrow.`, fx.dignitas(s, 20));
  npcTakesPurple(s, m, lead ? `${name} is stabbed at the games. The guard will not have the men who did it, and hails ${shortName(m)}.` : `${name} is stabbed at the games, and the men who did it make ${shortName(m)} emperor.`);
  s.player.houseHistory.push(`${yearOf(s)}: ${shortName(player(s))} was among the men who killed ${name}, and ${shortName(m)} was made emperor.`);
  if (lead) { m.opinion = Math.min(m.opinion, -10); return fx.join(`${name} is dead. You hold up your hand, and nobody looks at it. ${far ? `The guard are shouting for ${shortName(m)}, who is not in Rome, and there is a rider on the road to him before the blood is dry.` : `The guard have found ${shortName(m)}, and have him up on their shoulders.`}`, fx.dignitas(s, THANKS.dignitas)); }
  addOpinion(m, THANKS.opinion, 'He held the door for you');
  s.sflags.coniMade = m.id;
  s.flags.coniThanks = absMonth(s) + 1;
  return fx.join(`He goes past you, laughing at something, and through the door; and then you hear it. When it is over somebody has to ${far ? `write and tell ${shortName(m)}, and it is you. You spoil two sheets. The rider wants to know whether it is urgent.` : `go and tell ${shortName(m)}, and it is you. He is sitting up in bed. "Is it done?" he says. "Am I to get dressed?"`}`, fx.dignitas(s, THANKS.dignitas), fx.money(s, THANKS.money), `${shortName(m)}'s opinion +${THANKS.opinion}`);
}
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const yearOf = (s: GameState): string => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
Object.assign(EVENTS, EV);

/** He has let them know that he is listening: they come when they are sure of him. */
export function callPlotters(s: GameState): void { s.flags.coniCall = absMonth(s) + STEP; }

/** The next thing is due, and he or the prince is not there for it. They wait a year of it at most: then they lose heart,
 *  at the odds of a man who gets out. */
function waiting(s: GameState): void {
  const n = s.flags.coniWait = (s.flags.coniWait ?? 0) + 1, mine = !s.player.inRome;
  if (n === 1) log(s, mine ? `A letter reaches you about a horse. The men at the baths will do nothing without you, it says, and they will not keep the horse for more than a year.` : `${prince(s)} is away from Rome, and there is nothing to be done until he is back. The others meet, and talk of other things. None of them thinks that it will keep for more than a year.`, 'politics');
  if (n <= PATIENCE) return;
  if (rand(s) < LEAK) { const said = betrayed(s, mine ? 'They grew tired of waiting for you, and one of them went to the palace. There are soldiers at your door, and they have come a long way.' : 'They grew tired of waiting, and one of them went to the palace. There are soldiers in the street, at both ends of it.'); if (said) log(s, said, 'bad'); return; }
  endPlot(s);
  log(s, fx.join(mine ? 'Another letter about the horse. They could not wait for you any longer, and it has been sold. You burn it, and the first one with it' : 'It has gone on too long. One of them has married, and one has gone to his estates, and the rest have stopped coming to the horse-breeder\'s. Nobody says that it is over', fx.stress(s, 6)), 'politics');
}

/** The plot's own clock, once a month. */
export function coniuratioMonthly(s: GameState): void {
  const pr = reigningPrinceps(s), now = absMonth(s);
  if (s.flags.coniThanks !== undefined && now >= s.flags.coniThanks) {
    // he waits until they are both in Rome: the new man may have to come home from Syria for his throne
    if (!pr || s.sflags.coniMade !== pr.id) delete s.flags.coniThanks;
    else if (bothInRome(s)) { delete s.flags.coniThanks; s.pending.push({ eventId: 'coni_thanks', ctx: {} }); }
  }
  if (s.flags.coniCall !== undefined && now >= s.flags.coniCall && (!pr || player(s).exiled)) delete s.flags.coniCall;
  // they wait until he is in Rome, and the player with him, but not for ever
  if (s.flags.coniCall !== undefined && now - s.flags.coniCall > PATIENCE) { delete s.flags.coniCall; log(s, 'The men who wanted to know if you were listening have stopped asking. One of them has taken a place in the grain supply.', 'politics'); }
  if (s.flags.coniCall !== undefined && now >= s.flags.coniCall && bothInRome(s)) { // the call stands until he has answered them: orders for Gaul may come in the same month
    if ( !s.pending.some((e) => e.eventId === 'court_plot')) s.pending.push({ eventId: 'court_plot', ctx: {} });
  }
  if (!plotting(s)) return;
  if (!pr || s.sflags.coniOf !== pr.id) { const left = s.people[s.sflags.coniOf ?? '']?.alive; endPlot(s); log(s, left ? 'The man you had all sworn to kill has given up the throne without you. The others nod to you in the street, a little too heartily.' : 'The man you had all sworn to kill is dead without you. The others nod to you in the street, a little too heartily.', 'politics'); return; }
  if (player(s).exiled) { endPlot(s); return; }
  if (now < (s.flags.coniAt ?? 0)) return;
  if (!bothInRome(s)) { waiting(s); return; }
  const id = STEPS[s.flags.coniStep!];
  if (id && !s.pending.some((e) => e.eventId === id)) s.pending.push({ eventId: id, ctx: {} });
}
