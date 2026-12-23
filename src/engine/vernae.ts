// The household grows old (R711): the steward, the secretary, the doctor and the others who were bought by name. At about sixty
// one of them can no longer do it; in his time he dies; and the place is taken by somebody else, with another tongue. The old slave put out
// to sell is Cato's advice (On Farming 2.7), and Plutarch was ashamed of it (Cato the Elder 5); a burial for the slaves and
// freedmen of a house in the family's own tomb is common on the tombstones ("libertis libertabusque"); clubs of poor men paid for
// the pyre from a box (Lanuvium, AD 133, ILS 7212). The nurse is as Pliny's (Letters 6.3), to whom he gave a small farm. The
// people and their words are invented. No dice but those a choice shows.
import type { GameState, Servant, ServantRole } from './types';
import { EVENTS } from './events';
import { ROLES, SERVANT_NAMES, household, namesTaken } from './householdState';
import { steady } from './intima';
import { arcOf } from './sui';
import { isWard } from './childState';
import { hasSlaves } from './house';
import { told, type Beat, type Ctx } from './scenae';
import { age, log, newId, player, yearLabel } from './util';
import { ageOf, lastYear, yearsHere } from './vernaState';

const GAP = 6, TIRED = 60, TIRED_GAP = 36;
const now = (s: GameState): number => s.year * 12 + s.month;
const by = (s: GameState, c: Ctx): Servant | undefined => household(s).find((x) => x.id === c.id);
const mine = (s: GameState, x: Servant): boolean => !x.id.startsWith('foster_') && x.id !== arcOf(s, 'servus')?.w && x.id !== s.sflags.foster;
const role = (r: ServantRole): string => ROLES[r].name.toLowerCase().replace('greek', 'Greek');
/** The boys in training, each with the old servant whose place he is to have: `id|name;id|name`. */
const boys = (s: GameState): string[][] => (s.sflags.vernaBoy ?? '').split(';').filter(Boolean).map((x) => x.split('|'));
const keepBoys = (s: GameState, l: string[][]): void => { if (l.length) s.sflags.vernaBoy = l.map((x) => x.join('|')).join(';'); else delete s.sflags.vernaBoy; };
const apprentice = (s: GameState, x: Servant): string | undefined => boys(s).find(([id]) => id === x.id)?.[1];
/** A name that nobody in the house has. */
const freshName = (s: GameState, k: string): string => { const used = new Set([...namesTaken(s), ...boys(s).map(([, n]) => n)]), l = SERVANT_NAMES.filter((n) => !used.has(n)); return l[Math.floor(steady(k, s.year, 'name') * l.length)]; };
const others = (s: GameState, not: string, d: number): void => { for (const y of household(s)) if (y.id !== not) y.loyalty = Math.max(0, Math.min(100, y.loyalty + d)); };
const gone = (s: GameState, x: Servant): void => { keepBoys(s, boys(s).filter(([id]) => id !== x.id)); s.player.household = household(s).filter((y) => y !== x); };
function hire(s: GameState, r: ServantRole, name: string, skill: number, loyalty: number, came: number, freed = false): Servant {
  const x: Servant = { id: newId(s, 'sv'), name, role: r, skill, loyalty, freed, since: now(s), came };
  (s.player.household ??= []).push(x);
  return x;
}

// ——— he can no longer do it ———
const SLIP: Record<ServantRole, (n: string) => string> = {
  vilicus: (n) => `${n} has fallen off the hay wagon. He got up at once, and looked about to see who had been watching. "I got down," says your bailiff. "I got down quickly." It is the third time since the vintage. He has started counting the goats twice, and he does not always come to the same number.`,
  dispensator: (n) => `There are eleven Marcuses in the accounts for March, and you know of four. You have ${n} in. He holds the page close, and then a long way off. "I may have written some of them more than once," says your steward. "I know what I meant, sir. I always know what I meant. It's only the lamps. They're making the oil thinner."`,
  medicus: (n) => `${n} has let blood from the cook, who had only come to ask what he wanted for supper. "The arm was there!" says your doctor. He is upset. The cook is very pale, and rather proud. "I thought, that is the man with the fever. I had my knife out. And it is true that he is better for it. But I ought to have asked."`,
  scriba: (n) => `${n} drops his pen. He picks it up, and his fingers open by themselves, and he drops it again. He holds that hand in the other one, under the table, as if it had been rude. "Would you go a little slower," says your secretary. In all these years he has never said it. You were not going fast.`,
  nomenclator: (n) => `"Quintus Tillius," ${n} says in your ear, outside the Basilica, "two sons, and the mother has the dropsy." You ask the man how his mother is. He stares at you. She died nine years ago; and he is not Quintus Tillius. Your name-caller stands with his mouth a little open. "It was there," he says. "It was there when I started the sentence."`,
  paedagogus: (n) => `The children are very quiet, and so you look in. ${n} is asleep, with his chin on Homer. They have put a wreath of parsley on him. "He does it every day," says the smallest. "We don't mind. We just go on without him." Your tutor opens one eye. "Line four hundred," he says, "and you left out the ships."`,
};
/** A tutor in a house where nobody is young enough to be taught. */
const noPupils = (s: GameState, x: Servant): boolean => x.role === 'paedagogus' && !Object.values(s.people).some((p) => p.alive && p.familyId === s.playerFamilyId && age(s, p) >= 5 && age(s, p) < 17);
function tired(s: GameState, c: Ctx): Beat | undefined {
  const x = by(s, c);
  if (!x) return undefined;
  const n = x.name, y = yearsHere(s, x), price = Math.round(ROLES[x.role].price * 0.06), boy = String(c.boy);
  return { text: `${noPupils(s, x) ? `${n} is asleep over Homer, with nobody in front of him. There has been no child in the room for years, and he has gone on setting the lines. He opens one eye. "Line four hundred," he says.` : SLIP[x.role](n)}\n\nHe is ${ageOf(s, x)}. He has been here ${y > 1 ? `${y} years` : 'a year'}${x.freed ? ', and he has your name' : ''}.`, opts: [
    { say: `Give him a boy to train: ${boy}, the baker's son, who asks questions.`, k: 'boy', also: `${n} teaches him, and the place will be his`,
      then: `"What is he for?" says ${n}. He is to carry things, you say. They both know what he is for. The boy wants to know why the lamp is on that side, and who the man was with the ear, and what happens if one spills it. "Does he stop?" says ${n}. But he has moved up on the bench`, g: { money: -300 } },
    ...(x.freed ? [{ say: 'Give him a room on the garden side, and nothing to do.', k: 'rest', also: 'you lose his work; the others think the better of you (loyalty +6)',
      then: `He thanks you. He sits in the sun for three days. On the fourth he is found in the storeroom, putting the jars in order of size, and he says that he had only come in for a moment. Nobody ever tells him to go away` }]
      : [{ say: 'Take him before the praetor, and set him free.', k: 'free', also: 'he stays, and works as he can; his loyalty +25, the others +4',
        then: `The praetor's man touches him on the head with the rod. It takes no longer than having one's hair cut. "Is that all of it?" says ${n}. He walks home behind you, as he always has. At the door he stops, and he does not know which of you ought to go in first`, g: { money: -Math.round(ROLES[x.role].price * 0.05) } }]),
    ...(x.freed ? [] : [{ say: 'Sell him while somebody will still have him.', k: 'sold', also: 'you lose him; everyone else in the house sees it (loyalty −10)',
      then: `A dealer in the Subura takes him, for a household that is not particular. ${n} has packed before you send for him. He has left the keys on the table, and a list of what each of them is for, and there is a line under it. The house is very well behaved that evening. The plates come and go, and nobody drops one`, g: { money: price, dignitas: -1 } }]),
    { say: 'Say nothing, and check his work yourself.', k: 'covered', also: 'his loyalty +8', then: `You do it at night, when he has gone to bed. It is quite easy work, and very dull. After a month you find that he has begun to leave you little marks in the margin, where he was not sure`, g: { stress: 4 } },
  ] };
}
EVENTS.verna_tired = told({ id: 'verna_tired', image: '🗝', title: (s, c) => `${by(s, c)?.name ?? 'He'} Grows Old`, valid: (s, c) => !!by(s, c) }, {
  beat: tired, most: 4, acts: 1,
  then: (s, c, _i, k) => {
    const x = by(s, c)!;
    if (k.k === 'boy') { keepBoys(s, [...boys(s).filter(([id]) => id !== x.id), [x.id, String(c.boy)]]); x.loyalty = Math.min(100, x.loyalty + 4); }
    if (k.k === 'rest') { gone(s, x); others(s, x.id, 6); log(s, `${x.name}, your ${role(x.role)}, has given up his keys, and sits in the garden.`, 'family'); leaves(s, x, 'rest'); }
    if (k.k === 'free') { x.freed = true; x.loyalty = Math.min(100, x.loyalty + 25); others(s, x.id, 4); log(s, `You free ${x.name}, your ${role(x.role)}, after ${yearsHere(s, x)} years.`, 'family'); }
    if (k.k === 'sold') { gone(s, x); others(s, x.id, -10); leaves(s, x, 'sold'); }
    if (k.k === 'covered') x.loyalty = Math.min(100, x.loyalty + 8);
  },
});

// ——— he is dead ———
const LAST: Record<ServantRole, (n: string) => string> = {
  vilicus: (n) => `They have sent a boy down from the farm, on the mule. "He's dead," says the boy, "and he said I was to say that the north gate wants a hinge." Your bailiff ${n} died in the night. He had walked round the whole of it in the evening, and shut everything.`,
  dispensator: (n) => `${n} did not come with the keys this morning. Your steward had gone to bed with a cold. By the bed is the account for the month, made up to yesterday, and at the bottom he has put: carried over.`,
  medicus: (n) => `Your doctor ${n} has been ill for six days, and has told everyone what it was. He gave it a Greek name. He told them which day it would be, too, and he was out by one. "He was so cross about it," says the girl who had sat with him.`,
  scriba: (n) => `${n} is dead. He was sitting at the table in the small room with his back to the door, and people had gone in and out all morning, and nobody liked to disturb him. Your secretary had been cutting pens. There were thirty, in a row, enough for a year.`,
  nomenclator: (n) => `${n} died this morning. Your name-caller had been in a fever, and he talked, and it was all names: hundreds of them, and the tribe, and the wife, and what they had wanted. He got as far as a man called Volumnius. The women who were with him say that it was like listening to a street.`,
  paedagogus: (n) => `The tutor is dead. Old ${n} had set the children two hundred lines to learn, and gone to lie down. They have learned them. They are standing in a line outside his door, with their hands behind them, and nobody has known how to tell them that they can stop.`,
};
function dies(s: GameState, c: Ctx): Beat | undefined {
  const x = by(s, c);
  if (!x) return undefined;
  const n = x.name, r = role(x.role), boy = apprentice(s, x), y = yearsHere(s, x), kept = 200 + x.skill * 90;
  return { text: `${noPupils(s, x) ? `The tutor is dead. Old ${n} was found at his desk in the schoolroom, where nobody has been taught for years, with two hundred lines marked for the morning.` : LAST[x.role](n)}\n\nHe was ${ageOf(s, x)}, and had been in the house ${y} years. ${boy ? `${boy}, whom he had been teaching, has put on a clean tunic. He has ${n}'s keys, and he is holding them so that they should not make a noise.` : `Somebody has put a coin in his mouth. It is not a very good coin, and you suspect the porter.`}`, opts: [
    { say: 'Put him in the family tomb, on the lower shelf.', k: 'tomb', also: `the others +8 loyalty`, then: `There is some talk about it. An aunt of yours says that she had been hoping for that shelf. The whole household walks behind him, and the ${x.role === 'vilicus' ? 'oxen have been left in the stall' : 'supper is late'}, and it is the only time that you have ever seen all of them out of doors together`, g: { money: -700, dignitas: 1 } },
    { say: 'Let his burial club see to it.', k: 'club', then: `He had paid in every month, and never told you. They come for him in the evening: a fuller, two porters, a man who sells hot chickpeas. They have a banner. They are not sorry to have a ${r} out of a good house, and they do it very well, and afterwards they argue over the wine about what is left in the box` },
    { say: 'Find out what he had put by, and keep it.', k: 'purse', also: 'the others −8 loyalty', then: `It was in an old shoe, behind the third brick. He had been saving it for a stone. It would have had his name on it, and yours. You knew nothing about the stone. The one who tells you is the cook, and he tells you some days later, while he is taking away the plates`, g: { money: kept } },
  ] };
}
EVENTS.verna_dies = told({ id: 'verna_dies', image: '⚱', title: (s, c) => { const x = by(s, c); return x ? `${x.name}, Your ${ROLES[x.role].name}` : 'A Death in the House'; }, valid: (s, c) => !!by(s, c) }, {
  beat: dies, acts: 1,
  then: (s, c, _i, k, out) => {
    const x = by(s, c)!, boy = apprentice(s, x);
    gone(s, x); others(s, x.id, k.k === 'tomb' ? 8 : k.k === 'purse' ? -8 : 0);
    log(s, `${x.name}, your ${role(x.role)}, is dead at ${ageOf(s, x)}.${k.k === 'tomb' ? ' He lies in the family tomb.' : ''}`, 'family');
    if (k.k === 'tomb') s.player.houseHistory.push(`${yearLabel(s.year)}: ${x.name}, ${role(x.role)} of the house for ${yearsHere(s, x)} years, was laid in the family tomb.`);
    if (boy) {
      const y = hire(s, x.role, boy, Math.max(3, x.skill - 1), 78, 19);
      log(s, `${boy} has ${x.name}'s place, and his keys. He is nineteen, and your ${role(x.role)}.`, 'family');
      return `${out} ${boy} is your ${role(x.role)} now (skill ${y.skill}, loyalty 78).`;
    }
    leaves(s, x, 'dead');
  },
});

// ——— who comes after him ———
const leaves = (s: GameState, x: Servant, how: string): void => { s.sflags.vernaNext = [x.role, x.name, how, now(s) + 1, x.skill].join('|'); };
function next(_s: GameState, c: Ctx): Beat | undefined {
  const r = String(c.role) as ServantRole, n = String(c.name), a = String(c.a), b = String(c.b);
  if (!ROLES[r]) return undefined;
  const cost = Math.round(ROLES[r].price * 0.9), was = c.how === 'sold' ? `since ${n} was sold` : c.how === 'rest' ? `now that ${n} has his room on the garden side` : `since ${n} died`;
  return { text: `There has been nobody to do it ${was}. Two people have come to see you about the place, and each of them has seen the other in the passage.\n\n${a} was born in this house. He is twenty-four, and is so frightened that he has his tunic on back to front. "I used to hold things," he says. "For ${n}. I used to hold the end of it. I know where it all is. I know where it is in the dark." That seems to be the whole of his case.\n\n${b} is a freedman of a banker who has failed. He has a letter, and a ring, and he sits down. "Naturally one would make changes," says ${b}. "I make no criticism of the late man. I have looked at his system. I say nothing. I only ask what you are paying for lamp oil, and I ask you not to answer until you have had something to eat."`, opts: [
    { say: `Take ${a}.`, k: 'a', also: `skill ${Math.max(3, Number(c.skill) - 3)}, loyalty 85`, then: `He says thank you, and goes out, and walks into the door. You hear him tell somebody in the kitchen. Then a good many people are shouting, and someone has begun to bang on a pan. He will be slow. He goes round that night and touches everything once` },
    { say: `Take ${b}.`, k: 'b', also: `skill 8, loyalty 45`, then: `He begins at dawn. By noon there is a new lock on the oil. The house works like a mill, and nobody sings in it. He calls you "my dear patron", which you do not remember having agreed to`, g: { money: -cost } },
    { say: 'Leave it empty. The house will manage.', k: 'none', then: `It does manage. Everybody does a piece of it, and nobody knows who did the piece that has gone wrong. ${a} still gets up, before it is light, and stands by the door for a little with nothing to hold` },
  ] };
}
EVENTS.verna_next = told({ id: 'verna_next', image: '🗝', title: () => 'Two Men in the Passage', valid: (_s, c) => !!ROLES[String(c.role) as ServantRole] }, {
  beat: next, acts: 1,
  then: (s, c, _i, k) => { const r = String(c.role) as ServantRole; if (k.k === 'a') hire(s, r, String(c.a), Math.max(3, Number(c.skill) - 3), 85, 24); if (k.k === 'b') hire(s, r, String(c.b), 8, 45, 41, true); },
});

// ——— the nurse who brought him up ———
const NURSES = ['Hilara', 'Eutychis', 'Philematium', 'Arbuscula'];
function nurse(s: GameState, c: Ctx): Beat | undefined {
  const n = String(c.n), small = player(s).praenomen;
  return { text: `There is an old woman in the kitchen, and she has made the cook cry. "He was a sickly child," she is telling them. "I had him from the hour. He'd only sleep on this side. Look at the size of him now, and not a word to anybody, I walked, I walked all the way from the Porta Capena on these feet." It is ${n}, your nurse. She must be near seventy. She takes you by the ear.\n\nThe woman she had lodged with is dead, and the room is let. She does not say so for an hour. She tells you about your teeth first, and about a dog, and what your mother said to the fishmonger, and whom you bit. Then she says, "${small}, I've got nowhere to go. I thought that I'd better come and mention it. I'm not asking."`, opts: [
    { say: 'Buy her a small farm, with a man to work it.', k: 'farm', also: 'she sends you things, for as long as she lives', then: `"What do I want with a farm?" says ${n}. She has it a week, and knows the business of everyone for a mile round. The man who works it writes to you in secret, to ask if she could be told that the pigs do not need talking to. You are sent a cheese. It is a dreadful cheese. There will be one every spring`, g: { money: -1500, dignitas: 2, stress: -4 } },
    { say: 'Give her the room by the kitchen.', k: 'room', also: 'she will say what she thinks', then: `She is in it before you have finished the sentence. By the end of the month she has moved the hens, dismissed a boy who was not hers to dismiss, and told your visitors, one at a time, about your teeth. The soup has improved. You find that you go in to be told that you look thin`, g: { stress: -6, dignitas: -1 } },
    { say: 'Give her money for a room of her own.', k: 'coin', then: `She counts it, in front of you, twice. "It's very handsome," she says. She ties it up in the end of her shawl. She had had hold of your sleeve all the time, and when she lets go of it there is a crease. You tell yourself that you will go and see her. It is not far`, g: { money: -200, stress: 2 } },
  ] };
}
EVENTS.verna_nurse = told({ id: 'verna_nurse', image: '🧺', title: () => 'She Has Walked from the Porta Capena', valid: (s) => !!s.people[s.playerId]?.alive }, {
  beat: nurse, acts: 1, then: (s, c, _i, k) => { if (k.k !== 'coin') s.sflags.vernaNurse = `${c.n}|${k.k}|${now(s)}`; },
});
/** Eight or ten years after: the cheese does not come, or the room by the kitchen is quiet. */
function nurseLast(_s: GameState, c: Ctx): Beat | undefined {
  const n = String(c.n), farm = c.how === 'farm';
  return { text: farm
    ? `There has been no cheese this spring. In its place there is a man at the door, turning his hat round. It is the one who worked the farm. "She's gone, sir," he says. "Old ${n}. She'd a lot to say up to the last. She told me to tell you to sleep on the other side sometimes." He puts down a basket. There is one hen in it. "And the hen's yours. She said you'd know."`
    : `It is the quiet that wakes you. The hens have not been let out. ${n} is in the room by the kitchen, on her side, with her shoes set ready. The cook is sitting on the floor, with his back to the bed. She had made him cry once a week for years. "Who's going to tell me it wants salt?" says the cook.`, opts: [
    { say: 'Close her eyes yourself.', k: 'eyes', then: `It ought to be a son who does it, and she had none. One of them will not stay shut. You hold it with your thumb for some time. She had held your head, they say, a whole night through, in the year of the fever; and you had thought all this time that you remembered it`, g: { stress: 2, dignitas: 1 } },
    { say: 'Give her a stone, with your own name on it.', k: 'stone', then: `The mason wants to know what she was to you. "Nurse," you say. He has a pattern for that. It has a ready-made verse, about light earth. You have him leave out the verse, and put that she walked from the Porta Capena`, g: { money: -250, popularity: 1, stress: -3 } },
    { say: farm ? 'Give the farm to the man who told you.' : 'Give the room to the cook.', k: 'left', then: farm ? 'He looks behind him, to see whom you mean. He has nine children, as it turns out. Next spring there is a cheese. It is a good cheese, and you cannot finish it' : 'He does not move his things in for a month. He goes and sits there, when the plates are done. You are told that he talks', g: farm ? { popularity: 2, stress: -2 } : { stress: -2 } },
  ] };
}
EVENTS.verna_nurse_last = told({ id: 'verna_nurse_last', image: '🌙', title: () => 'On Her Side', valid: (_s, c) => !!c.n }, { beat: nurseLast, acts: 1 });

/** What is due in the household this month (turn.ts), in place of the chance scene; seldom more than two in a year. */
export function vernaScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (s.gameOver || !s.player.inRome || player(s).exiled || s.player.soldier || isWard(s) || s.player.trial || s.pending.length) return undefined;
  const t = s.stats.monthsPlayed, go = (eventId: string, ctx: Ctx) => { s.flags.vernaAt = t; return { eventId, ctx }; };
  const nx = (s.sflags.vernaNext ?? '').split('|');
  if (nx.length === 5 && now(s) >= Number(nx[3])) {
    delete s.sflags.vernaNext;
    const a = freshName(s, `a${nx[1]}`), b = freshName(s, `b${nx[1]}`);
    if (now(s) <= Number(nx[3]) + 12 && household(s).length < 8 && !household(s).some((x) => x.role === nx[0]) && a !== b) return go('verna_next', { role: nx[0], name: nx[1], how: nx[2], a, b, skill: Number(nx[4]) });
  }
  if (t - (s.flags.vernaAt ?? -99) < GAP) return undefined;
  const list = household(s).filter((x) => mine(s, x));
  const dead = list.find((x) => ageOf(s, x) >= lastYear(x));
  if (dead) return go('verna_dies', { id: dead.id });
  const lately = household(s).some((x) => (s.flags[`vernaOld_${x.id}`] ?? -99) > t - TIRED_GAP);
  const old = lately ? undefined : list.find((x) => ageOf(s, x) >= TIRED && s.flags[`vernaOld_${x.id}`] === undefined);
  if (old) { s.flags[`vernaOld_${old.id}`] = t; return go('verna_tired', { id: old.id, boy: freshName(s, `c${old.name}`) }); }
  const me = age(s, player(s)), n = (s.sflags.vernaNurse ?? '').split('|');
  if (n.length === 3 && now(s) - Number(n[2]) >= 84 + Math.floor(steady(s.seed, n[0], 'end') * 48)) { delete s.sflags.vernaNurse; return go('verna_nurse_last', { n: n[0], how: n[1] }); }
  if (me >= 31 + Math.floor(steady(s.seed, s.playerId, 'nurse') * 12) && me <= 46 && !s.flags.vernaNursed && s.sflags.nurseDead !== s.playerId && player(s).senator && hasSlaves(s)) { s.flags.vernaNursed = 1; return go('verna_nurse', { n: NURSES[Math.floor(steady(s.playerId, 'nurse') * NURSES.length)] }); }
  return undefined;
}
