// The boy on the throne (R554). A child who inherits the empire was played as an ordinary ward, with an estate, a guardian
// who might steal from it and boys who would canvass for him. Here he has a regent, a council, soldiers in the passage, a
// cousin whom they like better, his first signature and his first order; what he did comes back to him when he is grown.
//
// After such courts as they are told of, and no one of them: the feet that did not reach the floor and the mother who sat
// behind a curtain in the council (Tacitus, Annals 13.5); a boy who wished he had never learned to write when his first
// death warrant was put before him (Suetonius, Nero 10; Seneca, On Clemency 2.1); a prince's playmate dead at a dinner while
// the table was told that it was nothing (Annals 13.16); a mother's head beside her son's on the coins; a council of
// sixteen senators about a boy of thirteen; guards who came into the palace by night and were met on the stairs.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, type ActionDef } from './actions';
import { isWard, endWardship, TOGA_AGE } from './childState';
import { onThrone } from './whoNow';
import { boyPrinceps, danger, endBoyhood, grip, gripWord, herRule, regent, regentKind, regentName, regents, setRegent } from './puerState';
import { killPerson } from './family';
import { npcTakesPurple } from './court';
import { throneClaimant } from './era';
import { player, age, log, playerFamilyMembers, shortName, stat, yearLabel, addOpinion } from './util';
import { steady } from './intima';
import { reservedName } from './puerNames';
import { risk, sure, weigh, type Weight } from './weigh';
import { tell } from './told';
import { throneStage } from './throneRoad';
import { clamp } from './rng';
import * as fx from './effects';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const myAge = (s: GameState): number => age(s, player(s));
const R = regentName;
const RC = (s: GameState): string => cap(R(s));
const sheHe = (s: GameState): string => (regentKind(s) === 'council' ? 'they' : herRule(s) ? 'she' : 'he');
const herHis = (s: GameState): string => (regentKind(s) === 'council' ? 'their' : herRule(s) ? 'her' : 'his');
const reg = { who: (s: GameState): Person | undefined => regent(s) };
const boy = (s: GameState): boolean => boyPrinceps(s);
const elder = (s: GameState): string => { const p = Object.values(s.people).filter((x) => x.alive && x.senator && !x.exiled && x.gender === 'm' && !s.families[x.familyId]?.isPlayer && x.id !== regent(s)?.id).sort((a, b) => a.birthYear - b.birthYear || a.id.localeCompare(b.id))[0]; return p ? shortName(p) : 'The oldest of the consulars'; };
/** The other boy: a kinsman of the house if it has one, or the son of another. He is chosen once, and kept. */
function pickCousin(s: GameState): Person | undefined {
  const me = player(s), ok = (p: Person): boolean => p.alive && !p.exiled && p.gender === 'm' && p.id !== me.id && age(s, p) >= Math.max(5, myAge(s) - 4) && age(s, p) <= myAge(s) + 9;
  const kin = playerFamilyMembers(s).filter((p) => ok(p) && p.id !== me.fatherId);
  const others = Object.values(s.people).filter((p) => ok(p) && !p.hist && !s.families[p.familyId]?.isPlayer && !p.offices.length);
  const l = kin.length ? kin : others.sort((a, b) => s.families[b.familyId].prestige - s.families[a.familyId].prestige || a.id.localeCompare(b.id)).slice(0, 6);
  return l.length ? l[Math.floor(steady(s.seed, s.playerId, 'cousin') * l.length)] : undefined;
}
const cousin = (s: GameState): Person | undefined => s.people[s.sflags.puer_cousin ?? ''];
const CO = (s: GameState): string => { const p = cousin(s); return p ? p.praenomen || shortName(p) : 'your cousin'; };
const kinOf = (s: GameState): boolean => cousin(s)?.familyId === s.playerFamilyId;
const note = (k: string, v: string) => (s: GameState): void => { s.sflags[`puer_${k}`] = v; };
/** The odds that the boy is obeyed: how much he has done himself, how he speaks, and how the soldiers are. */
export const obeyed = (s: GameState, base = 0.35): number => clamp(base + grip(s) / 200 + (stat(player(s), 'oratory') - 6) * 0.03, 0.1, 0.9);
const onStairs = (s: GameState): number => clamp(0.55 + ((s.flags.legionLoyalty ?? 60) - 50) / 150 + grip(s) / 300 - danger(s) / 250, 0.15, 0.9);
const deposed = (s: GameState): string => {
  const next = throneClaimant(s, false);
  if (!next) return 'By the morning they have thought it over, and nobody can agree upon another man. You are put back to bed.';
  delete player(s).currentOffice;
  npcTakesPurple(s, next, `${shortName(next)} is hailed by the Guard in the night. The boy ${shortName(player(s))} is sent home alive, which is more than most men had expected.`);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))}, a boy of ${myAge(s)}, lost the throne in one night and kept his life.`);
  for (const k of Object.keys(s.sflags)) if (k.startsWith('thr_')) delete s.sflags[k];
  endBoyhood(s, true);
  return `In the morning ${shortName(next)} is emperor. You are carried home in a closed litter, and your old bed is still too long for you.`;
};
const st = (set: Parameters<typeof throneStage>[0], place: string): EventDef['stage'] => (s) => ({ kind: 'throne', set, place, title: 'The boy on the throne', step: 1, of: 1, them: [regent(s)?.id ?? ''] });

const RING: Record<string, { say: string; w: Weight; t: (s: GameState) => string }> = {
  mother: { say: 'your mother\'s', w: { gd: -2, sen: -2, str: -4 }, t: () => 'It is colder than usual. She says the word to the tribune over your head, quite quietly, and he looks for a moment as if he might ask the boy; and then he salutes her' },
  tutor: { say: '', w: { sen: 4 }, t: () => 'He bends down and says in your ear what you are to say, and you say it, and the tribune says it. It is a long word in Greek. In the passage you hear them asking one another how it goes' },
  prefect: { say: '', w: { gd: 6, danger: 5 }, t: () => 'It is a very hard hand, with a ridge along it from the sword. He does not bend down. "Tell him, sir," he says; and when you have told him he says to the tribune, "You heard," and that is how it is done from then on' },
  council: { say: '', w: { grip: 10, danger: 10, str: 5 }, t: () => 'You put your hands behind your back. You say the only word that you can think of, and it is the name of your dog. The tribune says it after you. That night every sentry in Rome is saying it, and the old senators, who are to be your council, look at each other over your head' },
};
/** An heir in the cradle (R571): he cannot stand, look round or say a word, so other people do it over him. The weights are RING's. */
const babe = (s: GameState): boolean => myAge(s) < 4;
const CRADLE: Record<string, string> = {
  mother: 'She lifts you out, and says the word to the tribune over your head, quite quietly. He looks for a moment as if he might ask the emperor; and then he salutes her',
  tutor: 'He lets you keep the finger while he gives the tribune the word himself, in Greek. In the passage you can hear them asking one another how it goes',
  prefect: 'It is a very hard finger, with a ridge along it from the sword. He says the word over the cradle, and the tribune does not look at you at all; and that is how it is done from then on',
  council: 'You make a good deal of noise. Nobody can agree what it means, and nobody will let another man say, so the old senators are to be your council, and the word that night is given by all of them, one after the other',
};
const EV: Record<string, EventDef> = {
  puer_ring: {
    id: 'puer_ring', image: '👑', title: () => 'Whose Hand', valid: boy, stage: throneStage('chamber', 'The palace'),
    text: (s) => babe(s) ? `You are ${myAge(s) < 1 ? 'not a year old' : myAge(s) === 1 ? 'one year old' : `${myAge(s)} years old`}, and you are the emperor. They have hung the ring on a ribbon over your cradle, where you can look at it. The tribune of the watch has gone down on one knee on the nursery floor, and one can smell the leather. He would like the word for tonight.\n\nThere is a good deal of breathing round the cradle. They are all there, everyone who would be so glad to give the word for you, and each of them is holding out a finger.` : `You are ${myAge(s)}, and you are the emperor. They have wound wool round the ring to keep it on. The tribune of the watch has gone down on one knee, so that his face is level with yours, and one can smell the leather. He would like the word for tonight.\n\nNobody has told you a word. Behind you there is a good deal of breathing. When you look round they are all there, everyone who would be so glad to hold your hand, and each of them has it out.`,
    options: [0, 1, 2, 3].map((i) => {
      const of = (s: GameState) => regents(s)[i], word = (s: GameState): string => { const r = of(s); return !r ? '' : babe(s) ? (r.kind === 'mother' ? 'Put up your arms to your mother.' : r.kind === 'council' ? 'Take nobody\'s finger, and cry.' : `Take hold of ${shortName(r.p!)}'s finger: ${r.kind === 'tutor' ? 'he is your guardian by law' : 'he commands the Guard'}.`) : r.kind === 'mother' ? 'Take your mother\'s.' : r.kind === 'council' ? 'Take nobody\'s, and say something yourself.' : `Take ${shortName(r.p!)}'s: ${r.kind === 'tutor' ? 'he is your guardian by law' : 'he commands the Guard'}.`; };
      return {
        label: '', labelFn: word, hidden: (s: GameState) => !of(s), blocked: (s: GameState) => (of(s) ? null : 'There is no one else.'),
        hint: (s: GameState) => { const r = of(s); return !r ? '' : `${r.kind === 'council' ? 'A council of old senators rules in your name' : `${r.kind === 'mother' ? 'She' : 'He'} rules in your name until you are grown`}; ${lowHint(RING[r.kind].w)}`; },
        effect: (s: GameState) => { const r = of(s)!; s.flags.puer_grip = 10; s.flags.puer_danger = 20; s.flags.puer_n = 0; s.flags.puer_last = s.stats.monthsPlayed; setRegent(s, r.kind, r.p); const p = pickCousin(s); if (p) s.sflags.puer_cousin = p.id; return fx.join(babe(s) ? CRADLE[r.kind] : RING[r.kind].t(s), weigh(s, RING[r.kind].w)); },
      };
    }),
  },
  puer_curia: {
    id: 'puer_curia', image: '🏛', title: () => 'The Box Under Your Feet', valid: boy, stage: st('curia', 'The Senate house'),
    text: (s) => `Your chair is the right size for an emperor. Your feet ${myAge(s) < 11 ? 'do not come anywhere near' : 'come nearly, but not quite, to'} the floor, and somebody has put a box under them, with the laws of the Twelve Tables in it.\n\n${elder(s)} is speaking about arrears. He has been speaking about them for an hour. There are six hundred men in the room, and all of them are looking at you to see what you think of it, and there is a fly on the end of his nose.`,
    options: [
      sure('Sit quite still until the end.', { sen: 3, dig: 3, str: 4 }, 'It takes until the lamps are lit. As you go out you hear one of them say that it is a very good sign, and another ask of what'),
      sure('Ask him what "arrears" are.', { sen: 1, grip: 5, pop: 1 }, (s) => `Nobody in the Senate has ever asked that. ${elder(s)} explains it, and a second man corrects him, and a third corrects the second; and by the time that you go home to supper it has come out that a good part of the arrears are ${elder(s)}'s own`),
      sure('Go to sleep.', { str: -4, sen: -3, danger: 2 }, (s) => `Somebody behind you puts two fingers in the small of your back, and you wake, and say "Yes". It appears that you have given a man Bithynia. ${RC(s)} says afterwards that it was quite the right man`),
    ],
  },
  puer_order: {
    id: 'puer_order', image: '📚', title: () => 'The First Order', valid: boy, stage: st('chamber', 'The palace'),
    text: (s) => `The slave who takes you to your lessons is called Xeno. He taught you to tie your shoes, and he knows what you are afraid of, and has never told anyone. This morning he is putting his other tunic into a bag. ${RC(s)} ${regentKind(s) === 'council' ? 'think' : 'thinks'} that he talks to you too much.\n\nThere are two men at the door to see him out. You have been the emperor for some time now, and it comes to you that you have never yet told anybody to do anything, except the pony.`,
    options: [
      risk('"He is to stay."', (s) => obeyed(s), [{ grip: 8, op: -5 }, 'It comes out rather high. Nobody moves. Then one of the men at the door takes the bag out of Xeno\'s hand, and puts it back on the bed, and bows, to you', 'he stays'], [{ grip: -3, str: 6 }, (s) => `"Of course," says ${R(s)}. And Xeno unpacks, and sits by your bed until you are asleep; and in the morning there is another man there, who knows a great deal about geometry`, 'he is gone by the morning'], { ...reg, then: (s, _c, won) => note('master', won ? 'kept' : 'gone')(s) }),
      sure('Ask what he did.', { grip: 3, inf: 3, str: 2 }, 'You are told. He had been writing down what you said, every night, and there was a senator who paid for it by the page. You ask Xeno whether it is true. He says that the senator only wanted the funny ones', { then: note('master', 'sold') }),
      sure('Let him go, and give him your silver cup.', { op: 4, str: 4 }, (s) => `He holds it as if it were hot. "They will say that I stole it," he says; so you have to write on a tablet that he did not, and sign it, with all your names. ${RC(s)} ${regentKind(s) === 'council' ? 'are' : 'is'} pleased with the handwriting`, { ...reg, then: note('master', 'cup') }),
    ],
  },
  puer_cousin: {
    id: 'puer_cousin', image: '👦', title: () => 'The Other Boy', valid: (s) => boy(s) && !!cousin(s)?.alive, stage: st('guards', 'The Circus'),
    text: (s) => `At the games the soldiers have a way of throwing an apple up into the box, and today they have thrown it to ${kinOf(s) ? 'your cousin ' : ''}${CO(s)}. He caught it with one hand. They have taught him the sword drill, and he does it very well, and laughs when he drops it. They are shouting for him now: his name, and then his name again, and then, after a moment, as people remember their manners, yours.\n\n${RC(s)} ${regentKind(s) === 'council' ? 'have' : 'has'} not said anything. ${cap(sheHe(s))} ${regentKind(s) === 'council' ? 'are' : 'is'} looking at you to see whether you have noticed.`,
    options: [
      sure((s) => `Ask ${CO(s)} for half of the apple.`, { danger: -6, grip: 2, op: 20, gd: 2 }, 'He breaks it on the rail and gives you the bigger piece, and the soldiers roar. After that you are always seen together. It is a little like having a friend, and it is a little like holding a wolf by the collar', { who: cousin, then: note('rival', 'friend') }),
      sure('Say that he ought to go and study at Athens.', { danger: -4, inf: 2, op: -15 }, (s) => `Within the month he has gone, with two tutors and a trunk. He shakes hands with you. "Did you ask for it," he says, "or did ${sheHe(s)}?" You say that you did. He seems to think better of you for it, and worse`, { who: cousin, then: note('rival', 'sent') }),
      sure((s) => `Tell ${R(s)} that you do not like him.`, { danger: -12, sen: -5, str: 12, grip: -2 }, 'Nobody says anything about it. Before the year is out he is taken ill at dinner, between the eggs and the fish, two places away from you, and somebody tells the table that he has had it from a child, and that it will pass. Everyone goes on eating, because you do', { note: 'he will not live out the year', then: (s) => { note('rival', 'dead')(s); const p = cousin(s); if (p?.alive) killPerson(s, p, ', taken ill at the emperor\'s table'); } }),
    ],
  },
  puer_signa: {
    id: 'puer_signa', image: '📜', title: () => 'Two Names on a Paper', valid: boy, stage: st('council', 'The palace'),
    text: (s) => `It has come up with the others, between a bridge and a present of cheese: a sheet with two names on it, and a space at the bottom. The pen has been filled for you. You sign everything. You have a very good signature by now, with a tail to it.\n\nToday nobody has gone on talking while you did it. "What have they done?" you ask, and ${R(s)} ${regentKind(s) === 'council' ? 'tell' : 'tells'} you. The one with the short name robbed people on the road to Ostia, and killed one. The other is a knight, ${KNIGHT}, and said something at a dinner.`,
    options: [
      sure('Sign it.', { gd: 2, str: 5, grip: -2 }, 'It dries quite quickly. The next paper is the cheese. All the rest of that day you are given whatever you ask for, and you cannot think of anything', { then: note('names', 'both') }),
      sure('Say that you have not learned to write yet.', { sen: 4, pop: 3, grip: -3 }, 'They all know that you have; there is a poem of yours about a dog. But nobody can think of what to say. The paper goes back, and is lost, and it is told all over Rome, and women whom you do not know cry when they see you', { then: note('names', 'none') }),
      sure('Strike out the longer name, and sign.', { grip: 6, sen: 3, danger: 2 }, 'It is the first time that you have made a line through anything. It is a little crooked. They have to ask you afterwards whether you are sure, and you are not sure, and say that you are', { then: note('names', 'one') }),
    ],
  },
  puer_night: {
    id: 'puer_night', image: '🌙', title: () => 'Feet in the Passage', valid: boy, stage: st('chamber', 'The palace'),
    text: (s) => `It is the noise of a great many people trying to be quiet. There are lights under the door. The Guard have come in by the garden, about two hundred of them. They have not had their money, they say; or else it is that they want a man; or else it is about ${regentKind(s) === 'council' ? 'the old men' : R(s)}. It depends on which of them is speaking.\n\n${RC(s)} ${regentKind(s) === 'council' ? 'are' : 'is'} in your room, in ${regentKind(s) === 'council' ? 'their' : herRule(s) ? 'her' : 'his'} night-clothes, with a hand over your mouth. You had not been going to say anything.`,
    options: [
      risk('Go out to them.', onStairs, [{ gd: 10, grip: 12, danger: -15, str: 4 }, 'You go down as far as the fourth stair, because from there you are as tall as they are. You have no shoes on. "What do you want?" you say. And it turns out that they had not thought that it would be you who asked. A big man in the front takes his helmet off. After that they all do', 'they go back to their camp'], [{ str: 15 }, 'You say what you had meant to say. Nobody hears it. Someone picks you up, quite kindly, as one moves a child from a doorway, and hands you to someone else', 'you lose the throne, and keep your life'], { then: (s, _c, won) => (won ? note('night', 'stairs')(s) : deposed(s)) }),
      risk((s) => `Let ${R(s)} go out to them.`, (s) => clamp(onStairs(s) + 0.1, 0.15, 0.92), [{ tre: -150_000, gd: 4, grip: -6, danger: -8 }, (s) => `You hear ${herHis(s)} voice, and then theirs, and then figures. It is a very long time. When ${sheHe(s)} ${regentKind(s) === 'council' ? 'come' : 'comes'} back in ${sheHe(s)} ${regentKind(s) === 'council' ? 'tell' : 'tells'} you to go to sleep, and you see that ${herHis(s)} teeth are knocking together`, 'they are bought off'], [{ gd: 3, str: 15, danger: -6, grip: 8 }, (s) => (regent(s) ? `There is one shout, and it is not a soldier's. After some time a centurion comes in and lights the lamp for you. "That is all right now, sir," he says. In the morning the passage has been washed` : 'There is a good deal of shouting, in old men\'s voices, and then feet running, in sandals. In the morning there is no council. A centurion brings you your breakfast'), 'they kill, and are satisfied'], { then: (s, _c, won) => { note('night', won ? 'paid' : 'blood')(s); if (!won) regentFalls(s, ', killed by the soldiers on the palace stairs'); } }),
      sure('Get behind the curtain.', { tre: -200_000, dig: -6, grip: -5, danger: -5, str: 6 }, 'They find you, of course. One sees your feet. There is a silence, and then somebody laughs, and you are carried round the court on a man\'s shoulders, with your eyes shut, while they shout that you are to have a long life and they are to have a hundred apiece', { note: 'they will have their money', then: note('night', 'curtain') }),
    ],
  },
  puer_regent: {
    id: 'puer_regent', image: '🪙', title: (s) => (herRule(s) ? 'Whose Head Is in Front' : 'Somebody Is in Your Chair'), valid: boy, stage: st('council', 'The palace'),
    text: (s) => `${herRule(s)
      ? 'The new coins have come from the mint, in a dish, still warm. There are two heads on them now. One of them is yours. The other one is your mother\'s, and it is in front.\n\nYou turn one over, to see whether it is different on the other side. She is telling the envoys of the Parthians to sit down.'
      : regentKind(s) === 'council' ? 'You have come in early. The sixteen are there already, all round the table, and they have begun. They have been beginning without you, it seems, for a good while. The oldest is in your chair, because of his back.\n\n"Go on, go on," they say to you, quite kindly. "It is only Africa."'
        : `You have come in early. ${R(s)} is sitting in your chair with his feet on the box that used to be under yours, and is telling the governor of Africa what the emperor wishes. He does it very well. He even does your voice, a little.\n\nIt is the governor who sees you first.`}\n\nYou are ${myAge(s)}. When did it begin to matter?`,
    options: [
      risk('Have it put right, now, in front of everybody.', (s) => obeyed(s, 0.4), [{ grip: 15, op: -15, sen: 4, danger: 3 }, (s) => (herRule(s) ? '"There is a mistake," you say, and hold it up. The envoys look with great interest at the ceiling. She takes the coin out of your fingers and looks at it for a long time, and at you. "So there is," she says' : 'You walk to the chair, and stand there. It is surprising how long a man can take to get out of a chair. The seat is warm, and you do not like it, and you stay on it until the lamps are lit'), 'it is put right'], [{ grip: -5, danger: 8, str: 6 }, (s) => `Your voice goes, in the middle of it, as it has begun to do. There are no smiles at all, and that is worse. "He is tired," says ${regentKind(s) === 'council' ? 'one of the sixteen' : R(s)}, and you are taken out to rest`, 'you are sent to rest'], { ...reg, then: (s, _c, won) => note('regent_was', won ? 'open' : 'open')(s) }),
      sure('Say nothing, and begin to keep a list.', { inf: 5, grip: 4, str: 3 }, 'You write down who was in the room, and who looked at whom. You keep it in the box, under the Twelve Tables, where nobody has looked for a thousand years. By the summer it is quite a long list', { then: note('regent_was', 'list') }),
      sure((s) => `Thank ${R(s)}. It is a great deal of work.`, { op: 10, grip: -6, sen: -3, str: -4 }, (s) => `${cap(sheHe(s))} ${regentKind(s) === 'council' ? 'look' : 'looks'} at you quite sharply; but you mean it. You have a new horse, and the afternoon is fine, and Africa is a long way off`, { ...reg, then: note('regent_was', 'thanked') }),
    ],
  },
  puer_toga: {
    id: 'puer_toga', image: '👦', title: () => 'The Second Set of Keys', valid: boy, stage: st('council', 'The palace'),
    text: (s) => `This morning you put on a plain white toga, and hung the gold charm of your childhood on the household shrine, and were carried round the Forum so that it could be seen. You are ${myAge(s)}. In law you have been able, since about the third hour, to rule the world.\n\n${RC(s)} ${regentKind(s) === 'council' ? 'have' : 'has'} been waiting for you to come back. The keys are on the table: the treasury, the archive, the Guard's chest. ${regentKind(s) === 'council' ? 'The old men are' : `${cap(sheHe(s))} is`} standing very straight behind them. You know, because you once kept count, that there are two sets.`,
    options: [
      risk((s) => `Thank ${R(s)}, and ask for the other set as well.`, (s) => obeyed(s, 0.45), [{ sen: 5, gd: 2, op: 4, dig: 4 }, (s) => `There is a pause. Then ${regentKind(s) === 'council' ? 'the oldest of them feels inside his toga' : herRule(s) ? 'her hand goes into her dress' : 'his hand goes inside his toga'}, and comes out, and there they are, quite warm. "I wondered whether you would," ${regentKind(s) === 'council' ? 'he' : sheHe(s)} says`, 'you have both'], [{ sen: 2, gd: -4, op: -6, str: 4 }, (s) => `"There is only the one set," ${regentKind(s) === 'council' ? 'they say, all together' : `says ${R(s)}`}, and ${regentKind(s) === 'council' ? 'look' : 'looks'} you full in the face. For years after that you find that things have been moved a little in the night`, 'you have one'], { ...reg, then: (s, _c, won) => comesOfAge(s, won ? 'thanked' : 'keys') }),
      sure((s) => `Give them back, and ask ${R(s)} to stay.`, { inf: 6, op: 15, dig: -4, sen: -2 }, (s) => `${cap(sheHe(s))} ${regentKind(s) === 'council' ? 'pick' : 'picks'} them up slowly, as if they might be snatched away. The Senate hears that you are a man now, and goes on writing to ${regentKind(s) === 'council' ? 'the council' : R(s)}`, { ...reg, then: (s) => comesOfAge(s, 'stays') }),
      sure((s) => (herRule(s) ? 'Give her a villa by the sea, with a view of ships.' : regentKind(s) === 'council' ? 'Send them all home to their farms.' : 'Send him to govern something a long way off.'), { dig: 5, op: -35, gd: -4, str: 5 }, (s) => (regentKind(s) === 'council' ? 'They go down the stairs one at a time, holding the rail. It takes the whole of the afternoon. The table is much too large for you' : `The litter is at the door; it had been at the door, in fact, since before you spoke. "Who thought of the litter?" ${sheHe(s)} says; and you find that you do not want to tell ${herRule(s) ? 'her' : 'him'} that you did`), { ...reg, then: (s) => comesOfAge(s, 'sent') }),
      { ...sure('Have him dead before the lamps are out.', { sen: -6, gd: 3, str: 12, danger: 0 }, (s) => `He has time to say one thing. "I taught you that," says ${R(s)}. It is not true. You had thought that it might be`, { note: 'the regent is killed', then: (s) => { regentFalls(s, ', killed on the orders of the boy he had governed', true); return comesOfAge(s, 'dead'); }, hidden: (s) => herRule(s) || !regent(s) }), blocked: (s) => (herRule(s) || !regent(s) ? 'There is nobody to kill.' : null) },
    ],
  },
};
const KNIGHT = reservedName;
const lowHint = (w: Weight): string => { const h = sure('', w, '').hint!({ people: {} } as GameState, {}); return h.charAt(0).toLowerCase() + h.slice(1); };
/** The regent is dead: the next of those who would hold his hand takes it. */
function regentFalls(s: GameState, how: string, last = false): void {
  const p = regent(s);
  if (p) { s.sflags.puer_lost = shortName(p); killPerson(s, p, how); }
  if (last) return;
  const next = regents(s).filter((r) => r.p?.id !== p?.id)[0];
  setRegent(s, next.kind, next.p);
  log(s, `${cap(regentName(s))} ${next.kind === 'council' ? 'rule' : 'rules'} in the boy emperor's name from now on.`, 'politics');
}
function comesOfAge(s: GameState, how: string): string {
  s.sflags.puer_end = how;
  s.sflags.puer_who = regentName(s);
  s.flags.puer_grown = s.stats.monthsPlayed; s.flags.puer_back = 0;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))}, emperor since he was a boy, put on the toga of a man at ${myAge(s)}, and ruled for himself.`);
  endWardship(s);
  for (const k of ['guardian']) delete s.sflags[k];
  for (const k of ['guardianHonesty', 'guardianSkim', 'guardianFound']) delete s.flags[k];
  endBoyhood(s);
  return '';
}

// ————————————————— what comes back when he is grown —————————————————
const was = (s: GameState, k: string): string => s.sflags[`puer_${k}`] ?? '';
const oldRegent = (s: GameState): Person | undefined => { const p = s.people[s.sflags.puer_regent ?? '']; return p?.alive ? p : undefined; };
const BACK: Record<string, EventDef> = {
  puer_re_master: {
    id: 'puer_re_master', image: '📚', title: () => 'A Book About a Boy', valid: (s) => onThrone(s) && !!was(s, 'master'),
    text: (s) => `${was(s, 'master') === 'kept' ? 'Xeno, who used to take you to your lessons, has died in his bed, in the small room next to yours, and left you what he had. It is a tunic and a book.' : was(s, 'master') === 'cup' ? 'There is a schoolmaster at Capua who drinks out of a silver cup, and it was taken from him as stolen, and he produced a tablet, with all your names on it, in very large letters. The governor has sent on the tablet and the man. It is Xeno. He has a book with him.' : 'A bookseller in the Argiletum has something new, and there was a crowd round it. Your people have bought up every copy, and here is one. It has no name on it. But there was only ever one man who could have written it, and it is Xeno, who took you to your lessons.'}\n\nIt is called *Sayings of a Boy*. You are afraid of the cellar in it. You ask who wound the sun up. It is all quite true, and there is nothing in it that could do you any harm, and you read it standing, with your face burning.`.replace(/\*/g, ''),
    options: [
      sure('Let it be sold.', { pop: 6, dig: -3 }, 'They quote it at you in the Circus for a year. When you come in late the whole of the upper rows ask you, all together, whether you have been in the cellar. It is the best year that you ever have there'),
      sure('Burn all of them but one.', { dig: 2, inf: 1, str: 3 }, 'The one goes into the box, under the Twelve Tables. You have not opened that box for years. Your feet reach the floor now, and you had wondered what to do with it'),
      sure((s) => (was(s, 'master') === 'kept' ? 'Give him a stone, and put on it what he was.' : 'Send for him, and ask him to go on with it.'), { str: -6, pop: 2 }, (s) => (was(s, 'master') === 'kept' ? 'The mason does not know what to put. "He took me to school", you tell him; and so it says that, on the Appian Way, between a consul and a corn dealer' : 'He comes, and stands about, and looks at your shoes, to see how they are tied. He says that he does not think there is any more. After a certain age, he says, people only say the usual things')),
    ],
  },
  puer_re_names: {
    id: 'puer_re_names', image: '📜', title: () => 'The Longer Name', valid: (s) => onThrone(s) && !!was(s, 'names'),
    text: (s) => (was(s, 'names') === 'both'
      ? `A young man called ${KNIGHT} has done well as a soldier, and is to have a crown from your hand. It is a long name. You know that you know it, all the way along the line, and you have the crown up in the air before it comes to you where you wrote under it.\n\nHe is looking straight in front of him. He must have been a boy himself.`
      : `An old knight has asked every year to see you, and every year it has been put off. ${KNIGHT}. You remember the name before you remember why: ${was(s, 'names') === 'one' ? 'you drew a line through it once, a crooked one' : 'you could not write, that day'}.\n\nHe has a speech. He gets as far as "Caesar", and takes out of his cloak the thing that he said at that dinner. He has written it down for you. He thought that you might like to know what it was.`),
    options: [
      sure((s) => (was(s, 'names') === 'both' ? 'Put the crown on him, and say his father\'s name out loud.' : 'Read it.'), (s) => (was(s, 'names') === 'both' ? { sen: 5, gd: 3, str: 5 } : { str: -5, pop: 2 }), (s) => (was(s, 'names') === 'both' ? 'He looks at you then. "You were a boy," he says at last, very low, with the trumpets going. It is a long time since anybody forgave you anything, and you are not sure that he has' : 'It was about the price of fish. It is a rather good joke. "And it was not even about you," the old man says. "It was about the one before"')),
      sure((s) => (was(s, 'names') === 'both' ? 'Give him back his father\'s estate.' : 'Give him a place at your table.'), (s) => (was(s, 'names') === 'both' ? { tre: -80_000, sen: 6 } : { inf: 3, sen: 2 }), (s) => (was(s, 'names') === 'both' ? 'It has to be got out of three people who had bought it in good faith, and one who had not. He thanks you by letter. He has planted the whole of it with trees, he says, so that he need not look at it' : 'He is there every ninth day for the rest of his life, and is a great bore. But whenever a paper comes up with a name on it you find that you look down the table first')),
      sure('Say the usual words, and go on to the next man.', { dig: 2, str: 6 }, 'You say them. You have said them to two hundred men, and they come by themselves. The next man has a very short name'),
    ],
  },
  puer_re_cousin: {
    id: 'puer_re_cousin', image: '👦', title: (s) => (was(s, 'rival') === 'dead' ? 'Two Places Away' : 'Half of an Apple'), valid: (s) => onThrone(s) && (was(s, 'rival') === 'dead' || (!!was(s, 'rival') && !!cousin(s)?.alive)),
    text: (s) => (was(s, 'rival') === 'dead'
      ? `An old woman has been let in by mistake. She was ${CO(s)}'s nurse. She does not want anything. She has been clearing out a chest, and there was this, and she did not know whom else to bring it to; you were always so much together.\n\nIt is a wooden sword, with a name cut in it, badly. It is not his name. It is yours. He must have been going to give it to you.`
      : was(s, 'rival') === 'friend' ? `${CO(s)} has the legions on the Danube now, and they love him, as soldiers always did. He has come to Rome without being sent for, and has walked straight in, and there is dust on him. He has an apple in his hand.\n\n"They have asked me to be emperor," he says. "Four of the legates. I thought that you ought to have their names." He breaks it on the edge of your table.`
        : `${CO(s)} is back from Athens. He has a beard, and a very pleasant voice, and he goes about on foot. When he came into the theatre last night people stood up. He had stopped to help an old man with the steps, and did not see it; or he saw it, and went on helping the old man.\n\nHe has asked for nothing whatever. That is what they all keep on telling you.`),
    options: [
      sure((s) => (was(s, 'rival') === 'dead' ? 'Take it, and ask her about him.' : was(s, 'rival') === 'friend' ? 'Take the bigger half.' : 'Go to his house for supper, on foot.'), (s) => (was(s, 'rival') === 'dead' ? { str: 4, sen: 2 } : { gd: 5, op: 10, str: -3 }), (s) => (was(s, 'rival') === 'dead' ? 'She stays for the whole afternoon. He was afraid of geese. He used to say that you were the funniest person he had ever met. When she has gone you have to be alone for a time, and it is given out that it is your stomach' : was(s, 'rival') === 'friend' ? 'You eat it, the two of you, looking at the list. "What do we do about them?" he says; and it is the "we", you think, that they had not reckoned with' : 'There are beans. He is glad to see you, or does it so well that there is no difference. "I used to wonder," he says over the nuts, "which of us they would have thrown it to if you had put out your hand"'), { who: cousin }),
      sure((s) => (was(s, 'rival') === 'dead' ? 'Have a statue put up to him.' : 'Make him your partner in the empire, before somebody else does.'), (s) => (was(s, 'rival') === 'dead' ? { sen: 3, pop: 2, tre: -20_000 } : { gd: 6, sen: 4, dig: -8, op: 25 }), (s) => (was(s, 'rival') === 'dead' ? 'It is of marble, and has him older than he ever was. The Senate thanks you, and does not look at the inscription. Somebody puts an apple at the foot of it every year, on the day; and it is not you' : 'Two chairs are not much wider than one, as it turns out. He never sits down before you, and he never lets you forget by the least sign that he has noticed it'), { who: cousin }),
      sure((s) => (was(s, 'rival') === 'dead' ? 'Give her money, and keep the door better.' : 'Give him an island to look at, for his health.'), (s) => (was(s, 'rival') === 'dead' ? { money: -500, str: 7 } : { gd: -6, sen: -4, op: -45, str: 5 }), (s) => (was(s, 'rival') === 'dead' ? 'She looks at the money, and at you, and does not take either. The sword is on your table. All that evening you go round by the other side' : 'He goes, and is polite about it. He takes hold of your arm on the quay. "It was only an apple," he says'), { who: cousin, then: (s) => { const p = cousin(s); if (was(s, 'rival') !== 'dead' && p) p.exiled = true; } }),
    ],
  },
  puer_re_regent: {
    id: 'puer_re_regent', image: '🗝', title: (s) => (was(s, 'end') === 'dead' ? 'What You Taught Yourself' : 'The One Who Held Your Hand'), valid: (s) => onThrone(s) && !!was(s, 'end') && (was(s, 'end') === 'dead' || was(s, 'kind') === 'council' || !!oldRegent(s)),
    text: (s) => {
      const p = oldRegent(s), f = p?.gender === 'f', n = was(s, 'who') === 'your mother' ? 'Your mother' : was(s, 'kind') === 'council' ? 'The last of the sixteen' : cap(was(s, 'who') || 'Your old regent'), he = f ? 'she' : 'he';
      return was(s, 'end') === 'dead' ? `A boy of twelve has been left at the palace by an aunt. He is ${was(s, 'who') || 'the old regent'}'s son, and there is nowhere else for him to be. He has been told to be very polite.\n\nHe asks whether it was here. You say that it was in the next room. He nods, and looks at the door, and then at you, and then for some time at your hands.`
        : was(s, 'end') === 'keys' ? `The second set of keys has come to you at last, by a slave, in a little bag. ${n} is ill, and does not think that ${he} will want them any more. There is a note.\n\n"You asked for these once," it says, "and I lied to you, and you knew it, and did not do anything. I have never been able to make out whether that was weakness. I used to go in at night, and look at how you had left things. You kept it all very tidily."`
          : was(s, 'end') === 'stays' ? `${n} has fallen asleep in the council, in the middle of Egypt. It is the third time this month. Everyone has stopped talking. They are all looking at you, and it is so quiet that one can hear the pen roll off the table.\n\nThe chair is too large for ${f ? 'her' : 'him'}, you see. The feet are not quite on the floor.`
            : `${n} has written to you from ${f ? 'the villa' : 'where you sent him'} on the first of every month, for years, and you have had it all filed. Today there is no letter. You find that you have asked twice.\n\nIt comes in the evening. The hand is not so steady. "I have been counting ships," it says. "There were eleven. I suppose that you know what is in them. I used to."`;
    },
    options: [
      sure((s) => (was(s, 'end') === 'dead' ? 'Have him brought up here, with the others.' : was(s, 'end') === 'stays' ? 'Have a box brought, and put it under them.' : 'Go, yourself, today.'), (s) => (was(s, 'end') === 'dead' ? { str: 5, sen: 4 } : { str: -5, op: 25, pop: 2 }), (s) => (was(s, 'end') === 'dead' ? 'He is quick, and well liked, and gives no trouble. Every morning he wishes you good day. You have never in your life been watched so closely, or by anyone whom you minded so little' : was(s, 'end') === 'stays' ? 'It is the same box. You do it yourself, on one knee, and nobody in the room looks at anybody else. "Go on about Egypt," you say, quite quietly; and they go on, in whispers' : 'It is a small room, for someone who once told the Parthians to sit down. You hold hands. It was always such a cold hand, and now it is yours that is cold'), { who: oldRegent }),
      sure((s) => (was(s, 'end') === 'dead' ? 'Find him an uncle in Spain.' : 'Send your own physician, and a letter.'), (s) => (was(s, 'end') === 'dead' ? { money: -5_000, inf: 1 } : { op: 10, str: 2 }), (s) => (was(s, 'end') === 'dead' ? 'He thanks you very politely. He will be sixteen in four years, and Spain has three legions near it; and you find that you have worked that out before he is down the stairs' : 'The physician comes back in a week. "I was told to say thank you," he says, "and to ask whether you are sleeping"'), { who: oldRegent }),
      sure((s) => (was(s, 'end') === 'dead' ? 'Tell him that he may ask you one question.' : 'Do nothing. It was all a long time ago.'), (s) => (was(s, 'end') === 'dead' ? { str: 8, dig: 3 } : { str: 4, dig: 2 }), (s) => (was(s, 'end') === 'dead' ? 'He thinks about it for a long time, as one ought to with a thing like that. "Was he any good at it?" he says. "Yes," you tell him. "He was very good." It seems to be what he had wanted to know' : 'So nothing is done, and it is done very well, by a great many people, for the whole of that day. At night you go down by yourself and try the door of the archive, to see whether it is locked'), { who: oldRegent }),
    ],
  },
};
Object.assign(EVENTS, EV, BACK);
const cpr = EVENTS.puer_ring;
for (const o of cpr.options) { const did = o.effect; o.effect = (s, c) => { const out = did(s, c); s.flags.puer_ringed = 1; delete s.flags.thr_seen; return out; }; }

// ————————————————— the months —————————————————
/** His scenes in their order, and how old he must be for each. */
const SCENES: [string, number][] = [['puer_curia', 5], ['puer_order', 6], ['puer_cousin', 7], ['puer_signa', 8], ['puer_night', 9], ['puer_regent', 12]];
export function puerMonthly(s: GameState): void {
  if (s.gameOver || !onThrone(s)) return;
  if (!isWard(s)) { grown(s); return; }
  // a save from before he had a regent, or one who came to it by another road: he is asked whose hand he takes
  if (!s.flags.puer_ringed) { if (!s.pending.some((e) => e.eventId === 'puer_ring')) s.pending.push({ eventId: 'puer_ring', ctx: {} }); return; }
  if (regentKind(s) !== 'council' && !regent(s)) {
    const next = regents(s)[0];
    setRegent(s, next.kind, next.p);
    log(s, `The one who ruled for you is gone, and ${regentName(s)} ${next.kind === 'council' ? 'rule' : 'rules'} in your name from now on.`, 'politics');
  }
  s.flags.puer_danger = clamp((s.flags.puer_danger ?? 20) + ((s.flags.legionLoyalty ?? 60) < 45 ? 0.8 : -0.1) + (cousin(s)?.alive && !was(s, 'rival') ? 0.3 : 0), 0, 100);
  if (s.pending.length) return;
  const n = s.flags.puer_n ?? 0, next = SCENES[n];
  if (!next || myAge(s) < next[1]) return;
  // the scenes are spread over the years that are left to him: a boy of fourteen has them closer together
  const left = Math.max(1, (TOGA_AGE - myAge(s)) * 12 + 2 - s.month), gap = clamp(Math.floor(left / (SCENES.length - n + 1)), 2, 9);
  if (s.stats.monthsPlayed - (s.flags.puer_last ?? 0) < gap) return;
  s.flags.puer_n = n + 1;
  if (EVENTS[next[0]].valid?.(s, {}) === false) return;
  s.flags.puer_last = s.stats.monthsPlayed;
  s.pending.push({ eventId: next[0], ctx: {} });
}
const LATE: [string, number][] = [['puer_re_names', 14], ['puer_re_cousin', 30], ['puer_re_master', 44], ['puer_re_regent', 62]];
function grown(s: GameState): void {
  if (s.flags.puer_grown === undefined || s.pending.length) return;
  const n = s.flags.puer_back ?? 0, next = LATE[n];
  if (!next || s.stats.monthsPlayed - s.flags.puer_grown < next[1]) return;
  s.flags.puer_back = n + 1;
  if (EVENTS[next[0]].valid?.(s, {}) !== false) s.pending.push({ eventId: next[0], ctx: {} });
}

// ————————————————— what a boy who is emperor can do with a month —————————————————
const COUNCIL = ['It is about a road. You learn that a road is not where it is needed, but where the man lives who voted for it.', 'It is about the corn. A man says a number, and another man says the same number and is thanked for it.', 'It is about a king who wants a crown. He is to have it, and to pay for it, and to be told that it is a present.', 'They have a map out. You ask what is off the edge, and it is some time before anybody will say that he does not know.', 'It is about who shall be consul. You notice that they stop when the name is a good one.', 'It is about the soldiers\' boots. It is the only thing all day that anyone has lowered his voice for.'];
const GAMES = ['You drop the napkin for the race. You drop it a little too soon, and the crowd loves you for it.', 'A bear will not come out. You are seen to laugh, and forty thousand people laugh after you.', 'You ask for a gladiator\'s life before anybody has told you which way your thumb goes.', 'They sing to you. It is not a respectful song, but it is a friendly one, and you know the words.', 'It rains, and you will not have the awning, because they have none.'];
const CAMP = ['They let you hold the eagle. It takes two of them to help, and they pretend that it does not.', 'A centurion shows you how to sleep standing up. You practise it at the next reception.', 'You eat what they eat, and ask for more, and it is told in every tent.', 'You know eleven of them by name now. The eleventh is so pleased that he forgets to salute.', 'They have made you boots, the right size, with nails in them. You are not allowed to wear them on the marble, and you do.'];
const PLAY = ['He has been told to lose, and does it very badly.', 'He asks you whether it is true that you can have anybody killed. You say that you have never tried. Then you both go and look at the fish.', 'You build a dam in the fountain, and an envoy steps in it.', 'He hits you by accident, and goes white. You hit him back, quite hard, so that it will be all right.', 'You play at soldiers. He wants to be the emperor. "You cannot," you say; and then you let him.'];
const KITCHEN = ['You go out by the kitchens in the scullion\'s tunic. A woman sells you a sausage, and gives you a cuff for fingering the others. It is the best sausage in the world.', 'Two porters are saying what they think of the emperor. They think that he is a poor little devil. You go home rather slowly.', 'You see the wrong side of a triumphal arch. There is washing on it.', 'You get as far as the river. Boys are jumping off the bridge, and they shout to you to come in, and you nearly do.'];
const mine = (s: GameState): boolean => boyPrinceps(s) && !!s.flags.puer_ringed;
const from = (n: number) => (s: GameState): string | null => (myAge(s) < n ? `From the age of ${n}.` : null);
const listen = (s: GameState): number => clamp(0.3 + stat(player(s), 'intrigue') * 0.03 + (myAge(s) - 7) * 0.03, 0.15, 0.85);
const PUER: ActionDef[] = [
  { id: 'puer_council', name: 'Sit in the Council', category: 'boyhood', desc: 'They will go on without you if you let them. Sit in your chair, and listen, and now and then ask what a word means.', visible: mine, blocked: from(6), odds: listen, gain: () => 'Your own hand on affairs +4 and a point of Intrigue; otherwise +1',
    run: (s) => { const won = fx.roll(s, listen(s)), t = tell(s, 'puerCouncil', COUNCIL); return fx.join(t, weigh(s, { grip: won ? 4 : 1, str: 3 }), won ? fx.improve(s, 'intrigue') : ''); } },
  { id: 'puer_games', name: 'Show Yourself at the Games', category: 'boyhood', desc: 'The city has seen you on coins. Let it see you eat a pear. (Popularity +3, stress −4)', visible: mine, blocked: from(4), run: (s) => fx.join(tell(s, 'puerGames', GAMES), weigh(s, { pop: 3, str: -4 })) },
  { id: 'puer_camp', name: 'Visit the Guard in Its Camp', category: 'boyhood', desc: 'They swore to your father, and to you after him. It is as well that they should know what you look like. (The soldiers\' loyalty +3, the danger at court −3)', visible: mine, blocked: from(6), run: (s) => fx.join(tell(s, 'puerCamp', CAMP), weigh(s, { gd: 3, danger: -3 })) },
  { id: 'puer_sit', name: 'Sit With the One Who Rules for You', category: 'boyhood', desc: 'Whoever holds your hand holds the empire. Find out what it is like, and be liked. (Their opinion +6, stress −3)', visible: (s) => mine(s) && !!regent(s), run: (s) => { const p = regent(s)!; addOpinion(p, 6, 'The boy came and sat with you'); return fx.join(tell(s, 'puerSit', herRule(s) ? ['She does your hair, although there are four people whose work it is, and tells you which of the envoys is lying.', 'She lets you hold the seal while she reads. You are not to press it on anything. You press it on your knee.', 'She tells you what your father said the first time that he saw you. He said, "Is it finished?"'] : ['He shows you how a letter is folded so that one can tell if it has been opened. He folds one, and you open it, and he can tell.', 'He asks what you would do. You tell him. He writes it down, and you see him look at it again before he puts it with the others.', 'He is adding something up. You sit on the floor with your back against the table, and it is quite like having a father, for as long as neither of you speaks.']), `${herRule(s) ? 'Her' : 'His'} opinion +6`, weigh(s, { str: -3 })); } },
  { id: 'puer_play', name: 'Have a Boy Brought to Play', category: 'boyhood', desc: 'They choose him with care, and tell him to lose. Sometimes one of them forgets. (Stress −9)', visible: mine, blocked: from(4), run: (s) => fx.join(tell(s, 'puerPlay', PLAY), fx.stress(s, -9)) },
  { id: 'puer_out', name: 'Go Out by the Kitchens', category: 'boyhood', desc: 'There is a door which nobody has thought of. 80%: you see Rome as it is (stress −10, your own hand on affairs +2); 20%: you are caught, and somebody is whipped for it (stress +6, the danger at court +3).', visible: mine, blocked: from(8), odds: () => 0.8,
    run: (s) => (fx.roll(s, 0.8) ? fx.join(tell(s, 'puerOut', KITCHEN), weigh(s, { grip: 2, str: -10 })) : fx.join('You are missed before you are over the wall. It is the scullion who is whipped for it. They make you sit in the next room', weigh(s, { danger: 3, str: 6 }))) },
];
ACTIONS.push(...PUER);

/** The emperor's young son whom nobody asked (engine/court.ts courtMonthly). He was told of it in one line of the day-book.
 *  After Britannicus, kept in his room while another was carried to the camp (Tacitus, Annals 12.68-69). */
const he = (s: GameState, c: Record<string, string | number>): Person => s.people[String(c.rival)];
EVENTS.throne_passed = {
  id: 'throne_passed', image: '👑', title: () => 'Nobody Has Asked You',
  valid: (s, c) => !!he(s, c)?.alive && s.princepsId === String(c.rival),
  text: (s, c) => `They have kept you in your room since the morning. Your tutor says that it is because of the crowd. He has read you the same page of Homer three times, and has not noticed.\n\nThen there is shouting from the direction of the Guard's camp, and it goes on for a long time, and it is a name, and it is not yours. The door opens in the end. ${shortName(he(s, c))} has come himself, which nobody had expected, with his cloak still on. He looks at you as a man looks at a dog that he has been told is friendly. "Well," he says. "What are we to do about you?"`,
  options: [
    { label: 'Kneel, and be the first in the palace to call him Caesar.', hint: () => 'His opinion +15; dignitas −4', effect: (s, c) => { addOpinion(he(s, c), 15, 'You knelt to him first'); return fx.join('He is so much relieved that he laughs. He picks you up off the floor himself and calls you his son, and tells them to bring you something to eat. You notice that the man who brings it tastes it first, and that he had not been told to', '(his opinion +15)', fx.dignitas(s, -4)); } },
    { label: 'Tell him that he is wearing your house\'s ring.', hint: () => 'Dignitas +6; his opinion −15; stress +5', effect: (s, c) => { addOpinion(he(s, c), -15, 'You asked for the ring back'); return fx.join('Nobody in the doorway breathes. He turns it round on his finger once or twice. "So I am," he says, and goes on wearing it. By the evening all Rome has heard of it, and somebody has moved your bed to a room without a window', '(his opinion −15)', fx.dignitas(s, 6), fx.stress(s, 5)); } },
    { label: 'Ask if you may finish the page.', hint: () => 'His opinion +5; stress −3', effect: (s, c) => { addOpinion(he(s, c), 5, 'You asked for nothing'); return fx.join('He thinks about it for longer than it deserves. "Yes," he says. "I should do that." The door is left open, after that, and there is a soldier in it. Your tutor finds the place. Achilles is still in his tent', '(his opinion +5)', fx.stress(s, -3)); } },
  ],
};

/** The line for the page: how things stand with him. */
export const puerGoals = (s: GameState): string[] => {
  const n = SCENES[s.flags.puer_n ?? 0], out: string[] = [];
  if (!s.flags.puer_ringed) return ['You are the emperor. Before anything else, somebody has to hold your hand.'];
  out.push(`${cap(regentName(s))} ${regentKind(s) === 'council' ? 'rule' : 'rules'} in your name. Of what is decided, ${gripWord(grip(s))} is decided by you (${grip(s)} of 100). Sit in the Council, and ask what words mean.`);
  if (danger(s) >= 30) out.push(`The danger at court stands at ${danger(s)} of 100. Go down to the Guard's camp and let them see you.`);
  if ((s.flags.legionLoyalty ?? 60) < 45) out.push('The soldiers are not sure of a boy. They have come up the stairs for less.');
  if (n) out.push(`You put on the toga of a man at ${TOGA_AGE}, in March. Until then keep the soldiers, the Senate and ${regentName(s)} from finding that they can do without you.`);
  else out.push(`In March of the year in which you are ${TOGA_AGE} the keys are yours.`);
  return out;
};
