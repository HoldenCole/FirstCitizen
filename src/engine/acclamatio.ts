// Taking the throne (R554): the deed itself, on the full-screen stage, and what comes back of it. By war: the field at
// night, the gate of the city, the beaten emperor, the Senate, the first night, and somebody who knew him before. Raised by
// the Guard, by the Senate's envoys, by a conspiracy, by a dead man's bed: each has its shorter road (throneRoad.ts keeps
// the order). What he did on it comes back in the first two years, in the speech over his body and at his grave.
//
// From the sources: the line of the city at which a general changed his cloak for a toga (Vitellius talked into it in 69,
// Tacitus, Histories 2.89; Severus in 193, Dio 75.1); the beaten dead left on the field of Bedriacum (Histories 2.70); the
// ring that would not come off; a hundred and twenty petitions from men who claimed to have killed Galba, and all of them put
// to death by the next emperor (Histories 1.44); the watchword a new emperor is asked for (Nero's "best of mothers", Annals
// 13.2); a rival's letters burnt unread, as Marcus did with those of Avidius Cassius (Dio 72.29).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { onThrone } from './whoNow';
import { isWard } from './childState';
import { about } from './forma';
import { bestFriend, childrenNow, motherNow, motherWidowed, nameOf, steady, wifeNow } from './intima';
import { isFreedman } from './libertusState';
import { fateOf, foeOf, howOf, byWar, takeUp, THRONE_SCENES, throneStage } from './throneRoad';
import { risk, sure, type Ctx } from './weigh';
import { age, player, shortName } from './util';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three', 'Twenty-four', 'Twenty-five', 'Twenty-six', 'Twenty-seven', 'Twenty-eight', 'Twenty-nine', 'Thirty'];
const legions = (s: GameState): string => { const n = Math.max(1, Math.round(s.flags.thr_legions ?? 3)); return `${COUNT[n] ?? n} legion${n === 1 ? '' : 's'}`; };
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
const field = (s: GameState): string => s.sflags.thr_at ?? 'the field';
/** What a man calls him to his face: before the settlement of 27 BC there was no Caesar to be. */
const hail = (s: GameState): string => (s.year < -27 ? 'Imperator' : 'Caesar');
const burns = (s: GameState): boolean => s.year < 200;
/** The senators, those who like him least first. */
const senators = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && !s.families[p.familyId]?.isPlayer && age(s, p) >= 30).sort((a, b) => a.opinion - b.opinion || a.id.localeCompare(b.id));
/** The man who has to move it: he moved the opposite not long ago. */
const mover = (s: GameState): string => { const p = senators(s)[0]; return p ? shortName(p) : 'The oldest of the consulars'; };
const foeNow = (s: GameState): Person | undefined => s.people[s.sflags.thr_foe ?? ''];

const EV: Record<string, EventDef> = {
  // —— the field ——
  throne_field: {
    id: 'throne_field', image: '🌙', title: () => 'The Field at Night', stage: throneStage('field', (s) => s.sflags.thr_at ?? 'In the field'),
    text: (s) => `They have stopped cheering you, because they are hungry. ${legions(s)} ${(s.flags.thr_legions ?? 3) === 1 ? 'is' : 'are'} lighting fires on the field${s.sflags.thr_at ? ` of ${field(s)}` : ''}, and between the fires the dead lie as they fell, and nobody can tell you which of them were yours. It is the same tunic. The men go about with torches, reading the numbers on the shields.\n\nThe prisoners sit in rows with their belts off, very quiet, like people waiting for a boat. The camp prefect has come with his tablet. It is about the bodies, he says, before the dogs hear of it; and he says "${hail(s)}", and goes a little red.`,
    valid: onThrone,
    options: [
      sure((s) => `${burns(s) ? 'Burn' : 'Bury'} them all together, his and yours.`, { gd: -2, dig: 3, str: 2 }, (s) => `It takes four days, and ${burns(s) ? 'all the timber of three farms' : 'every spade in the baggage'}. On the second day the prisoners ask to help. Nobody has ordered it and nobody stops them, and by the evening they are carrying two to a man, one of his at the head and one of yours at the feet`, { note: 'both armies will remember it', then: (s) => { s.sflags.thr_field = 'one'; } }),
      sure('Yours tonight, by name. His can lie where they are.', { gd: 3, str: 3 }, 'It is done by torchlight, legion by legion, with a centurion calling the roll of the dead as if one of them might answer. The others are left. In the morning you ride past them for two miles, and your horse, which has been in four battles, does not like it', { note: 'his legions will remember it', then: (s) => { s.sflags.thr_field = 'ours'; } }),
      sure('Take a lamp, and walk over it yourself.', { gd: 2, dig: 4, str: 6 }, 'A man sitting against a dead mule asks you for water. You hold the cup for him. "Who won?" he says. You tell him. "Ah," he says. "And are we the ones who won?" You have not looked at his shield, and now you do not', { note: 'you will remember it', then: (s) => { s.sflags.thr_field = 'lamp'; } }),
    ],
  },
  // —— raised by the Guard ——
  throne_ring: {
    id: 'throne_ring', image: '💍', title: () => 'Something in a Napkin', stage: throneStage('camp', 'Your camp'),
    text: (s) => `The tribune has come by himself, and has ridden all night. He asks whether he may put something on your table. He pushes the bread to one side, and unfolds a napkin with the palace mark on it, and there is the ring with which ${foeOf(s)} sealed his letters.\n\n"It would not come off," he says. He thinks about that. "But it has come off." He stands and waits, with his hands at his sides, very clean.`,
    valid: onThrone,
    options: [
      sure('Put it on.', { dig: 4, str: 4 }, 'It is a little large. You turn it with your thumb the whole way to Rome, and by the time you are there you have the habit, and will have it all your life', { then: (s) => { s.sflags.thr_ring = 'worn'; } }),
      sure('Send it back, to be buried on his hand.', { sen: 4, gd: -3 }, 'He folds the napkin up again, in four, along the same creases. "As Caesar wishes," he says. It is the first time that he has said it, and he has not enjoyed it', { then: (s) => { s.sflags.thr_ring = 'back'; } }),
      sure('Ask him who struck first, and write down the name.', { sen: 2, gd: -2 }, 'He tells you at once. He tells you two names, and the second is his own. You write down both, and he watches the point of the pen as a man watches somebody sign for a debt', { note: 'you have it in writing', then: (s) => { s.sflags.thr_ring = 'named'; } }),
    ],
  },
  // —— asked by the Senate ——
  throne_envoys: {
    id: 'throne_envoys', image: '🌧', title: () => 'Eleven Senators in the Rain', stage: throneStage('camp', 'Your camp'),
    text: (s) => `There are eleven of them, in two carriages, and one of the carriages has lost a wheel. They stand before your tent in the mud in their good shoes. ${mover(s)}, who not long ago moved that you be declared an enemy of the state, has a decree in a leather case, and it says the opposite. ${foeOf(s)} is dead, and it has been hard to find anybody who wished to be next.\n\n"The Senate," he begins, and a mule brays, and he waits for it, and begins again.`,
    valid: onThrone,
    options: [
      sure('Come out to him, and take him by the hand.', { sen: 5, pop: 1 }, 'His hand is very cold. He has the next sentence ready and does not need it now, and one can see it stay in his mouth all through dinner'),
      sure('Let them stand there until you have finished eating.', { gd: 4, sen: -6 }, 'You are not a slow eater. That evening you are. The soldiers come by, first a few and then a great many, on one errand and another, to look at eleven senators getting wet'),
      sure('Ask him to read you the other decree first.', { dig: 4, sen: -2 }, 'He has not brought it. But he remembers it pretty well, as it turns out, having written it. He says it to the end in a small voice, and you thank him; and then he reads you the new one, and that goes better'),
    ],
  },
  // —— the entry ——
  throne_gate: {
    id: 'throne_gate', image: '🏛', title: () => 'The Gate', stage: throneStage('city', 'The gate of the city'),
    text: (s) => `${legions(s)} ${(s.flags.thr_legions ?? 3) === 1 ? 'has' : 'have'} stopped in the road behind you because you have stopped, and you have stopped because of a line. There is nothing to see: the stones of the road go on as before. But no man may cross it at the head of soldiers with swords on them. You learned that at school, with everybody here. A man who sells lamp oil has put his stall exactly on it.\n\nThe consuls are under the arch in their striped togas, and the priests, and as much of the Senate as could be got together. They are not looking at your face. They are looking at your cloak.`,
    valid: onThrone,
    options: [
      sure('Change into a toga, walk in, and leave the legions here.', { sen: 6, gd: -4, pop: 2 }, 'You have not worn one for so long that a baker has to be asked how the last fold goes. Then you walk. It is further than you remembered. Somewhere in the second street people begin to clap, a little at a time, like people who are not sure that the play is over', { then: (s) => { s.sflags.thr_gate = 'toga'; } }),
      sure('Change into a toga, and have the legions march in behind you.', { dig: 4, sen: -1, pop: 1 }, (s) => `You go in as a citizen, with ${low(legions(s))} to say so. Flowers come down out of the windows, on you and then on them, and it is noticed that none of the soldiers looks up`, { then: (s) => { s.sflags.thr_gate = 'both'; } }),
      sure('Ride in as you are, in the cloak, at the head of them.', { gd: 5, dig: 3, sen: -6 }, 'The oil seller gets his stall out of the way in time, all but one leg of it. Nobody claps. They have gone up on the roofs, whole families, and it takes you some time to understand that they are counting', { then: (s) => { s.sflags.thr_gate = 'cloak'; } }),
    ],
  },
  // —— the box: a rival's letters in his tent, or the one under a dead man's bed ——
  throne_box: {
    id: 'throne_box', image: '📦', title: (s) => (howOf(s) === 'held' ? 'The Letters in His Tent' : 'The Box Under the Bed'), stage: (s, c) => throneStage(howOf(s) === 'held' ? 'camp' : 'chamber', howOf(s) === 'held' ? 'His tent' : 'The palace')(s, c),
    text: (s) => (howOf(s) === 'held'
      ? `${foeOf(s)} kept his letters in a box that had been made for figs. It still smells of them. Your secretary has it on his knees, and has not opened it, and has told you twice that he has not opened it.\n\nIt is full to the lid. Half of it must be from men who are at this moment on their way to congratulate you.`
      : `The old man of the bedchamber has something to show you, now that the others have gone. It was under the bed, where another man would keep a pot. ${foeOf(s)} looked into it at night, he says, and used to sleep badly afterwards, and look into it again.\n\nIt is a box of letters. They are what one senator had written about another, for years and years, in every sort of hand, and none of them were ever answered.`),
    valid: onThrone,
    options: [
      sure('Burn it, unopened, where they can all see.', { sen: 6, inf: -2 }, 'It burns badly, being so full. A good many people have found some reason to be crossing the court. They watch the smoke, and then, quickly, they watch each other', { then: (s) => { s.sflags.thr_fate = 'burnt'; } }),
      sure('Read it, by yourself, with the door shut.', { inf: 6, str: 6 }, 'You are there until it is light. It is not the hatred that you mind. It is how well they all write. In the morning you go out to them and say good morning, by name, to every one', { note: 'you will know who wrote', then: (s) => { s.sflags.thr_fate = 'read'; } }),
      sure('Give it to the Senate, and let the Senate read it.', { dig: 3, sen: -4 }, 'It is carried in and set down in the middle of the floor. Nobody goes near it. At last somebody moves that it be sealed and put in the treasury, and never was anything voted so fast', { then: (s) => { s.sflags.thr_fate = 'handed'; } }),
    ],
  },
  // —— somebody who knew him before ——
  throne_known: {
    id: 'throne_known', image: '🚪', title: (_s, c) => ({ friend: 'A Man With a Cheese', mother: 'Your Mother Looks at the Ceiling', wife: 'The Size of the Bed', slave: 'Two Denarii of Oil' })[String(c.who)] ?? 'Two Denarii of Oil', stage: (s, c) => ({ ...throneStage('chamber', s.year < -27 ? 'Your house' : 'The palace')(s, c), them: [String(c.pid ?? '')] }),
    text: (s, c) => KNOWN[known(c)].text(s, c),
    valid: (s, c) => onThrone(s) && (!c.who || c.who === 'slave' || !!s.people[String(c.pid)]?.alive),
    options: [0, 1, 2].map((i) => {
      const of = (c: Ctx) => KNOWN[known(c)].opts[i];
      return { label: '', labelFn: (s: GameState, c: Ctx) => { const o = of(c); return o.labelFn?.(s, c) ?? o.label; }, hint: (s: GameState, c: Ctx) => of(c).hint!(s, c), effect: (s: GameState, c: Ctx) => { s.sflags.thr_who = `${known(c)}|${c.pid ?? ''}|${i}`; return of(c).effect(s, c); } };
    }),
  },
};
type Who = 'friend' | 'mother' | 'wife' | 'slave';
const known = (c: Ctx): Who => (['friend', 'mother', 'wife'].includes(String(c.who)) ? (String(c.who) as Who) : 'slave');
const him = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid ?? '')];
const name = (s: GameState, c: Ctx): string => { const p = him(s, c); return p ? (known(c) === 'friend' ? shortName(p) : nameOf(p)) : about(s).steward; };
const who = { who: him };
const KNOWN: Record<Who, { text: (s: GameState, c: Ctx) => string; opts: EventDef['options'] }> = {
  friend: {
    text: (s, c) => `${name(s, c)} has been sitting in the second hall since the morning, with a parcel on his knees. He has known you since before you were anybody. He gets up too fast when you come in, and the parcel goes on the floor, and it is a cheese.\n\n"I did not know what one brings," he says. And then, because somebody outside has told him to: "${hail(s)}."`,
    opts: [
      sure('"Say my name."', { str: -8, op: 6 }, 'He says it. He has to try twice. It sounds like the name of somebody you both used to know, and liked', who),
      sure('Pick up the cheese, and send for a knife.', { str: -6, op: 4 }, 'You eat it standing at the window, the two of you, while a man you have never seen before holds the plate. He says that he ought to be going. "Stay," you say; and you hear how that sounds now, and he has already sat down', who),
      sure('Give him your hand, and let the chamberlain find him a day.', { dig: 3, inf: 2, op: -6 }, 'They write him down for the ninth. Later, from above, you see him in the court asking a guard which way the street is. He has left the cheese', who),
    ],
  },
  mother: {
    text: (s) => `Your mother would not come in the litter you sent. She has walked, with her maid, and been stopped at two doors, and at each of them she has said whose mother she is, and heard how it sounded.${motherWidowed(s) ? ' She has put on her widow\'s grey, as if for the bank.' : ''}\n\nShe stands in the middle of the big room and turns right round, once, looking at the ceiling. "Who dusts it?" she says.`,
    opts: [
      sure('"Are you proud?"', { str: -4, op: 4 }, '"I was proud when you were seven, and owned up about the jug," she says. "This is something else." She looks at you for some time. "Are you eating?"', who),
      sure('Give her the rooms on the garden.', { inf: 2, op: 6 }, 'She moves in with two chests and her own broom. Within the month the kitchens are afraid of her, and there are envoys who go to see her before they come to see you', who),
      sure('Tell her that there was no other way.', { str: 4, op: -3 }, (s) => `She does not ask what there was no other way to. She puts your cloak straight on your shoulder, as if you were going to a party, and her hand stops at the brooch. It was ${foeOf(s)}'s. She had seen it on him`, who),
    ],
  },
  wife: {
    text: (s, c) => `By the time you find ${name(s, c)} she has been through all the rooms. She is sitting on the end of a bed the size of a hay cart. "There are forty people in the passage," she says, "and one of them has asked me how I should like to be addressed."\n\nShe has your old sandals in her lap. She has carried them across Rome herself, because she was not sure that anyone here would know which they were.${childrenNow(s).some((k) => age(s, k) < 10) ? ' From somewhere far off there is the sound of a child running, and running, to find out where the floor stops.' : ''}`,
    opts: [
      sure('Sit down beside her.', { str: -8, op: 6 }, 'It is too high. There you both are, the first two people in the world, with your feet off the ground. She laughs first', who),
      sure('"And how would you?"', { inf: 2, op: 3 }, '"By my name," she says. She thinks. "But I told them that they had better wait and see what you were going to be called; and then I should be the same, with an a"', who),
      sure('Ask her what they are saying about you at the baths.', { inf: 4, op: -2 }, 'She tells you, and does the voices. The fishmonger\'s wife gives you until the vintage. She does not say who it was that laughed; and then, after a moment, looking at the sandals, she does', who),
    ],
  },
  slave: {
    text: (s, c) => `Nobody has sent for ${name(s, c)}. He has kept your accounts since you had any, and it is the first of the month, and so he has come in by the kitchens with the tablets under his arm. He looks at the soldiers in the hall, and then he looks for somewhere to put the tablets down.\n\n"It is the oil," he says. "We are two denarii short."`,
    opts: [
      sure('Go through the accounts with him.', { str: -7 }, 'It takes an hour, and it is the best hour since it began. The two denarii are found: they were in the wrong column. Outside a general has been waiting, and can be heard not coughing'),
      sure('Give him the accounts of this house as well.', { inf: 2, tre: 20_000 }, (s) => `He asks for the books, and is very quiet for three days. On the fourth he comes to you. "Sir," he says, "they have been buying the same peacock ${howOf(s) === 'republic' ? 'for eleven years' : `since before ${foeOf(s)}`}"`),
      sure('Tell him that there are people for that now.', { dig: 2, str: 3 }, 'He shuts the tablets. "Yes," he says. "I saw them." He goes back the way he came, by the kitchens, and somebody there gives him something to eat'),
    ],
  },
};
/** Who comes: one of those the save holds, the same however often it is asked. */
function pickKnown(s: GameState): Ctx {
  const f = bestFriend(s), m = motherNow(s), w = wifeNow(s), how = howOf(s);
  const l: Ctx[] = [
    ...(f ? [{ who: 'friend', pid: f.id }] : []),
    // under the Republic, and for an heir, they have lived in that house for years: it is nothing new to them
    ...(m && how !== 'republic' && how !== 'heir' && !isFreedman(s) ? [{ who: 'mother', pid: m.id }] : []),
    ...(w && how !== 'republic' && how !== 'heir' ? [{ who: 'wife', pid: w.id }] : []),
  ];
  return l.length ? l[Math.floor(steady(s.seed, s.playerId, 'known') * l.length)] : { who: 'slave' };
}
/** The steps of the road answered so far, for the numerals over the stage; and who is coming, once he is next. */
function walked(s: GameState): void {
  if (s.gameOver) return;
  s.flags.thr_seen = (s.flags.thr_seen ?? 0) + 1;
  const left = s.pending.filter((e) => THRONE_SCENES.has(e.eventId));
  if (!left.length) delete s.flags.thr_seen;
  for (const e of left) if (e.eventId === 'throne_known' && !e.ctx.who) e.ctx = { ...e.ctx, ...pickKnown(s) };
}

// —— the scenes that were there already ——
const dadIs = (s: GameState): boolean => { const id = s.sflags.thr_foe; return !!id && (player(s).fatherId === id || player(s).adoptedBy === id); };
takeUp(EVENTS, 'purple_passes', () => { Object.assign(EVENTS.purple_passes, {
  title: () => 'The Watchword', stage: throneStage('chamber', 'The palace'),
  valid: onThrone,
  text: (s: GameState, c: Ctx) => `The tribune of the night watch has come for the word. He has asked for it at this hour, at this door, of the same man, every evening for as long as he has had the post, and tonight he stands to attention and asks you. He looks over your head.\n\nIt goes from here to every sentry in Rome. The soldiers have sworn to you, and the Senate has voted you everything that ${foeOf(s)} had: you are Princeps, it seems, and this is what one does. (That it would pass to you in peace was ${c.p}% likely. The soldiers' loyalty ${Math.round(s.flags.legionLoyalty ?? 60)}, the Senate's favour ${Math.round(s.flags.senateFavour ?? 40)}.)`,
  options: [
    sure((s) => (dadIs(s) ? '"The best of fathers."' : s.sflags.thr_name ? `"${foeOf(s)}."` : 'His name, once more.'), { gd: 4, str: 3 }, 'He says it after you, and goes; and you hear it go away down the passage from man to man, smaller each time, until it is out of doors, and in the street', { then: (s) => { s.sflags.thr_word = 'father'; } }),
    sure('"Concord."', { sen: 4 }, 'By the morning every senator in Rome has been told by somebody\'s porter what the word was. They are pleased. It is not a word that commits one to anything', { then: (s) => { s.sflags.thr_word = 'concord'; } }),
    sure('"Discipline."', { dig: 5, gd: -2 }, 'For the first time he looks at you. Then he looks over your head again, and says it after you. In the guardroom they say it over several times that night, in several different voices', { then: (s) => { s.sflags.thr_word = 'discipline'; } }),
    sure('"What was it last night?"', { str: -4, inf: 2 }, '"\'Until tomorrow\', Caesar," he says. He was there when it was given. You tell him that it will do for tonight too, and he goes out rather quickly', { then: (s) => { s.sflags.thr_word = 'same'; } }),
  ],
} satisfies Partial<EventDef>); });

const manner = (p: Person, a: number): string => {
  const has = (l: string[]): boolean => l.some((t) => p.traits.includes(t));
  if (a < 18) return `He is ${a}. There is a dog with him, which nobody has been able to get hold of. He asks whether it may stay with him until afterwards. He does not say after what.`;
  if (has(['brave', 'calm', 'stoic', 'honest'])) return '"You came by the lower road, then," he says, looking at the mud on your boots. "I should have come by the upper." It is a professional opinion. He holds out his wrists before anyone has asked for them.';
  if (has(['deceitful', 'greedy', 'ambitious'])) return 'He begins at once, and fast: there is a house by the sea, there are letters, there are names. Then he sees that you are only listening, and stops, and his hands go on for a moment without him.';
  if (a >= 65) return 'He is an old man, and has lost a shoe. One of your centurions has picked it up, and does not know whether one gives it back.';
  return '"Is it still raining?" he says. It has not rained for a week. He only wanted to say something in an ordinary voice, and it came out quite well.';
};
takeUp(EVENTS, 'purple_fallen', () => { Object.assign(EVENTS.purple_fallen, {
  stage: (s, c) => ({ ...throneStage('fallen', 'The palace')(s, c), them: [s.sflags.thr_foe ?? s.sflags.purpleFallen ?? ''] }),
  text: (s: GameState) => {
    const f = foeNow(s) ?? s.people[s.sflags.purpleFallen ?? ''], reign = f ? reigned(s, f) : 0;
    return `They have found ${f ? shortName(f) : 'the fallen emperor'}${reign >= 1 ? `, who reigned ${reign} year${reign === 1 ? '' : 's'}` : ''}. He was in the porter's lodge of the palace with a bed pushed against the door. He has somebody else's cloak on, and a belt under it with gold sewn in, which clinks. The soldiers stand him in the middle of the floor, and step back, so that you can see him.\n\n${f ? manner(f, age(s, f)) : ''}\n\nThey are all waiting for your word, and he is waiting with them.`;
  },
} satisfies Partial<EventDef>); });
/** Whole years since he put it on. */
function reigned(s: GameState, f: Person): number {
  const l = f.offices.filter((o) => o.office === 'princeps').map((o) => o.year);
  if (!l.length) return 0;
  const y = Math.min(...l);
  return Math.max(0, s.year - y - (y < 0 && s.year > 0 ? 1 : 0));
}
const END: Record<number, [string, string]> = {
  0: ['hand', 'He asks for a pen as well. Through the door they hear him walking about, and later a chair being put back where it belongs'],
  1: ['soldiers', 'It is soon over. It does not take as long as you had been told'],
  2: ['stairs', ''],
  3: ['spared', 'He wants to know whether the cook is any good'],
};
takeUp(EVENTS, 'purple_fallen', () => EVENTS.purple_fallen.options.forEach((o, i) => {
  const did = o.effect;
  o.effect = (s, c) => { s.sflags.thr_fate = END[i][0]; const out = did(s, c); return END[i][1] ? out.replace(/^([^.(]*\.)/, (m) => `${m} ${END[i][1]}.`) : out; };
}));
takeUp(EVENTS, 'purple_senate', () => {
  const S = EVENTS.purple_senate, powers = S.text;
  Object.assign(S, {
    stage: throneStage('curia', 'The Senate house'),
    text: (s: GameState, c: Ctx) => `${['battle', 'decree', 'vacant', 'guard'].includes(howOf(s) ?? '') ? `${mover(s)} is on his feet first. Not long ago he moved that you be declared an enemy of the state. He has kept the same opening, and nobody smiles.\n\n` : ''}${powers(s, c)}`,
  } satisfies Partial<EventDef>);
  for (const o of S.options) {
    const vote = o.effect;
    o.effect = (s, c) => {
      const out = vote(s, c);
      // the scenes of the first night are in the queue already, but for a save made before they were
      if (onThrone(s) && !s.gameOver && !s.pending.some((e) => e.eventId === 'palat_night')) s.pending.push({ eventId: 'palat_night', ctx: {} }, { eventId: 'palat_family', ctx: {} });
      return `Then they get up, and shout. It has been practised: "Augustus! May the gods keep you for us!" A clerk by the door makes a stroke for every time, and has soon filled his tablet, and turns it over. ${out}`;
    };
  }
});
takeUp(EVENTS, 'purple_guard', () => { EVENTS.purple_guard.stage = throneStage('guards', (s) => (s.year >= 312 ? 'The palace' : 'The camp of the Guard')); });
takeUp(EVENTS, 'purple_memory', () => { EVENTS.purple_memory.stage = throneStage('curia', 'The Senate house'); });
takeUp(EVENTS, 'palat_night', () => { EVENTS.palat_night.stage = throneStage('chamber', 'The palace'); });
takeUp(EVENTS, 'palat_guard', () => { EVENTS.palat_guard.stage = throneStage('guards', 'The court of the palace'); });
takeUp(EVENTS, 'palat_widow', () => { EVENTS.palat_widow.stage = throneStage('chamber', 'The palace'); });
takeUp(EVENTS, 'palat_senate', () => { EVENTS.palat_senate.stage = throneStage('curia', 'The Senate house'); });
takeUp(EVENTS, 'palat_family', () => { EVENTS.palat_family.stage = throneStage('chamber', 'Your own house'); });
takeUp(EVENTS, 'palat_widow', () => { EVENTS.palat_widow.options.forEach((o, i) => { const did = o.effect; o.effect = (s, c) => { s.sflags.thr_fate = ['given', 'night', 'kept', 'river'][i]; return did(s, c); }; }); });

Object.assign(EVENTS, EV);
for (const id of THRONE_SCENES) takeUp(EVENTS, id, () => { for (const o of EVENTS[id].options) { const did = o.effect; o.effect = (s, c) => { const out = did(s, c); walked(s); return out; }; } });

// ————————————————— what comes back of it —————————————————
const soldier = (s: GameState): string => { const n = ['Gaius Longinus', 'Titus Flaminius', 'Lucius Sertorius', 'Marcus Petronius', 'Quintus Attius']; return n[Math.floor(steady(s.seed, 'soldier') * n.length)]; };
const suspect = (s: GameState, c: Ctx): string => { const p = him(s, c); return p ? shortName(p) : 'One of the senators'; };
const LATER: Record<string, EventDef> = {
  throne_dagger: {
    id: 'throne_dagger', image: '🗡', title: () => 'What He Wrote in the Hour', valid: onThrone,
    text: (s) => `An old freedman of ${foeOf(s)}'s has asked to see you, and has two things in a cloth. One is the dagger. It has been cleaned. The other is a sheet of paper, folded small.\n\n"He had an hour," the old man says, "and he was writing for most of it. It is to you." He has kept it all these months. He thought, he says, that it would be better when it was not so hot.`,
    options: [
      sure('Read it.', { inf: 5, str: 4 }, 'It is about the drains at Ostia, and which of the prefects drinks, and where the second key of the treasury is kept. There is nothing else until the last line. "It is easier to get in," he has written, "than you will find it afterwards"'),
      sure('Burn it as it is.', { dig: 2, str: -2 }, '"He said you might," says the old man. "He said, then tell him that it was about the drains." He bows, and takes the cloth away with him'),
      sure('Send it to his family, and keep the dagger.', { sen: 4, str: 2 }, 'They thank you in four lines. The dagger goes in a drawer with some seals and a broken pen, and when you want the pen, there it is'),
    ],
  },
  throne_reward: {
    id: 'throne_reward', image: '📜', title: () => 'Eleven Men Killed Him', valid: onThrone,
    text: (s) => `A soldier, ${soldier(s)}, of the third cohort, asks for the usual reward, being the man who struck ${foeOf(s)} down. It is quite well written. He mentions his knees.\n\nThat would be in order, but it is the eleventh. The clerk has put them all in a pile, and squared the edges, and there they are, eleven men who each did it alone.${s.year > 70 ? ' There is a precedent. When Galba had been killed a hundred and twenty such petitions were found; and the next emperor but one, who had not loved Galba, put every man of them to death.' : ''}`,
    options: [
      sure('Pay all eleven.', { tre: -110_000, gd: 5, sen: -3 }, 'They come for it one by one, and each of them is told that he is the only one. They must have met on the stairs. By the next month there are fourteen'),
      sure('Put all eleven to death. No man shall make a living at it.', { sen: 5, gd: -8, str: 5 }, 'They are very much surprised. The Senate praises you for it, and goes home, and thinks it over, and is a little less pleased. The clerk would like to know under what heading to file the pile'),
      sure('Send the eleven to a fort at the end of the world.', { inf: 2, gd: -2 }, 'There is such a fort. It rains there, and the men who hold it are waiting for somebody else to come. For a year you have letters from them, about the roof'),
    ],
  },
  throne_tribune: {
    id: 'throne_tribune', image: '🛡', title: () => 'The Man With the Napkin', valid: onThrone,
    text: (s) => `The tribune who brought you the ring would like to command the Guard. He does not say why he thinks that he should have it. He only rests one hand on your table, on the place where the napkin was, and moves the bread a little to one side.${s.sflags.thr_ring === 'named' ? '\n\nYou have his name on a tablet, in your own writing, beside another man\'s. He knows which drawer it is in.' : ''}`,
    options: [
      risk('Give it to him.', () => 0.5, [{ gd: 6 }, 'He is good at it. He is there before anyone, he knows every man, and he never again puts his hand on your table. You think of him, sometimes, when you cannot sleep', 'he serves you well'], [{ gd: -6, sen: -4, str: 5 }, 'He is good at it for a year. Then he sells three places in the palace guard to three men who have never been soldiers, and when you send for him he comes in smiling, and looks at the bread', 'he sells what he guards']),
      sure('Give him a legion in Britain, and a horse to ride there.', { gd: -2, inf: 2 }, '"Britain," he says. He nods slowly, as one does when the price is a fair one. The horse is a very good horse'),
      sure((s) => (s.sflags.thr_ring === 'named' ? 'Take the tablet out of the drawer, and send it to the Senate.' : 'Have him tried for killing an emperor.'), { sen: 8, gd: -7, str: 4 }, 'He makes no defence. He says only that he had thought it was what you wanted, and the senators look at their hands, and find him guilty. The Guard salutes you after that as if somebody were giving the orders for it from a long way off'),
    ],
  },
  throne_bones: {
    id: 'throne_bones', image: '⚱', title: () => 'A Woman on the Steps', valid: onThrone,
    text: (s) => `A woman in brown has been sitting on the steps of the palace for nine days. She does not call out. The guards have got used to her and walk round. She is ${foeOf(s)}'s old nurse, or his aunt: there are two accounts of it.\n\n${['given', 'night', 'kept'].includes(fateOf(s)) ? 'She wants to put up a stone. It is to say his name, and his years, and who put it up. The mason has the stone, but he will not cut it without a word from you.' : 'She wants what the river gave back. A fisherman below the bridge has it in his shed, under a sail. He is not a hard man, but he has had the expense of the sail.'}`,
    options: [
      sure('Give her what she asks for, and pay for it.', { sen: 4, pop: 3, gd: -2 }, 'She thanks you as one thanks somebody for a chair. She is gone from the steps by the evening. For some days the guards, when they come to that place, still walk round it'),
      sure('Let her have it by night, without the name.', { sen: 1, str: 2 }, 'So there is a stone by the Latin road with a wreath cut on it, and two dates. Everybody knows whose it is. It is the only one on that road that people stop to read'),
      sure('Have her moved from the steps.', { gd: 1, pop: -4, str: 4 }, 'Two men lift her, very gently, one at each elbow. She weighs nothing, they say. In the morning she is sitting on the steps of the temple across the way, where one can see her better'),
    ],
  },
  throne_exile: {
    id: 'throne_exile', image: '🏝', title: () => 'A Letter From the Island', valid: (s) => onThrone(s) && !!foeNow(s)?.alive,
    text: (s) => `It has been opened by the centurion, and sealed again, badly. ${foeOf(s)} asks for three things: something to read, a pair of thick socks, and any other cook.\n\nOn the back, small, as if he could not help it, he has written what he would do about ${s.world.treasury < 0 ? 'the treasury' : s.world.grain < 40 ? 'the corn' : 'the Danube'}. It is very much to the point.`,
    options: [
      sure('Send all three, and answer the back of the letter.', { inf: 4, sen: 2, str: -3 }, 'It is the beginning of a correspondence. He is short with you, and you with him. There is nobody else alive to whom you can write "you know how it is"'),
      sure('Send the cook.', { sen: 2, str: -2 }, 'In the spring you hear that the new one is worse, and that he is grateful for the change'),
      sure('Send nothing, and double the guard.', { gd: 2, sen: -3 }, 'No more letters come. Someone who has been there says that he walks round the island every day, always the same way, and has worn a path that one can see from the sea'),
    ],
  },
  throne_papers: {
    id: 'throne_papers', image: '✉', title: (s) => (fateOf(s) === 'burnt' ? 'One of Them Comes to Thank You' : fateOf(s) === 'read' ? 'A Man You Have Read' : 'Somebody Has Opened the Box'), valid: (s, c) => onThrone(s) && !!him(s, c)?.alive,
    text: (s, c) => { const n = suspect(s, c); return fateOf(s) === 'burnt'
      ? `${n} has asked for a word alone. He would like to say, he says, that he admired it: the fire. He admired it more than he can well express. He has not been sleeping, and since that day he sleeps.\n\nThen he sees what he has told you, and stands there with his mouth a little open.`
      : fateOf(s) === 'read' ? `${n} has given eleven dinners since you came to the throne, and you have been asked to all of them. He has sold his house at Baiae. He laughs before you have finished. He knows that you know, and has nobody to ask whether you do.\n\nIt was a very well written letter. Tonight he has sent you a pair of silver cups.`
        : `The seal on the box in the treasury was broken in the night. This morning ${n} was accused by four people at once, out of his own letters, and has come to you with the back of his toga dirty from the crowd. He does not deny them. "You could have burnt it," he says.`; },
    options: [
      sure((s) => (fateOf(s) === 'handed' ? 'Stop the case: it was all long ago.' : '"I never saw a letter of yours."'), { sen: 4, op: 25 }, (s, c) => `${suspect(s, c)} looks at you for a good while. Then he takes hold of your sleeve, and lets go of it at once. He is of no particular use to you afterwards, but he always gets up when your name is said, even when he is by himself`, { who: him }),
      sure('Tell him that you have a post for him, a long way off.', { inf: 3, op: 5 }, 'It is a good post, and there are olives. He packs with such speed that he leaves a dog behind, and you find that you have a dog', { who: him }),
      sure((s) => (fateOf(s) === 'handed' ? 'Let the law take its course.' : 'Say nothing, and go on looking at him.'), { sen: -4, gd: 2, op: -30, str: 2 }, (s, c) => `Within the month ${suspect(s, c)} has made his will, and asked his friends to dinner, and gone down to the country. He writes to you from there that he has never been so well. It is a very well written letter`, { who: him }),
    ],
  },
  throne_day: {
    id: 'throne_day', image: '🔥', title: () => 'It Is a Year', valid: onThrone,
    text: (s) => `It is a year since you took the throne, and the Senate has put the day in the calendar, between a market and the feast of a goddess whom nobody can place. ${s.year < 324 ? 'There is an ox with gilded horns.' : 'There are candles.'} Every legion has sent six men.\n\n${byWar(s)
      ? s.sflags.thr_field === 'one' ? `So has the one that was beaten${s.sflags.thr_at ? ` at ${field(s)}` : ''}. They have brought a turf from the mound, in wet sacking. Both lots are under it, they say, and it has come up very green.`
        : s.sflags.thr_field === 'ours' ? 'So has the one that was beaten. They stand at the end of the line. When the toast comes they drink it, and turn their cups over, all six, and set them down. Somebody asks them about the country there. "There are a great many crows," one of them says.'
          : 'So has the one that was beaten. One of the six is lame, and keeps on looking at you, and at last says something to the man beside him. "He says you are the one who had the water," the man tells you.'
      : howOf(s) === 'guard' ? 'The Guard has sent more than six. They drink to the day as men drink to a horse on which they won.'
        : howOf(s) === 'plot' ? 'It is also the day on which he died, of course, and everybody has thought of that, and nobody knows whether to wear dark or light. A good many of them have come in grey.'
          : howOf(s) === 'heir' ? `It is also the day after ${foeOf(s)}'s. In the palace the old servants have been at his tomb since the morning, and come back into the feast with their shoes dirty.`
            : 'The senators who came to you in the mud have come again, all eleven, and have had their shoes copied in silver, as a joke, for you to put pens in.'}`,
    options: [
      sure((s) => (byWar(s) ? 'Drink to the dead, by the numbers of their legions, his and yours.' : 'Drink to the man who was here before you.'), (s) => (byWar(s) ? { gd: 3, sen: 2, str: 2 } : { sen: 3, dig: 2 }), (s) => (byWar(s) ? 'It is a long toast. At the ninth number a man at the end of the line begins to cry, quite loudly, like a boy; and nobody can remember afterwards which side he was on' : 'There is a pause, about as long as it takes to be sure that one has heard. Then they drink, and one or two of them are really drinking to him')),
      sure('Give the city a holiday, with games.', { tre: -40_000, pop: 4 }, 'By noon nobody in the Circus could say what the day was for. They have a very happy time. That, you think, going home, is probably how it is done'),
      sure('Have the day taken out of the calendar.', { sen: 3, gd: -4, dig: 2 }, 'It goes back to being the day after the market. The six from each legion stay to dinner all the same, and are sent home with a cloak apiece'),
    ],
  },
  throne_again: {
    id: 'throne_again', image: '🧺', title: (s) => ({ friend: 'What It Is Worth to Know You', mother: 'Your Mother Has Given Away a Bridge', wife: 'A String of Pearls', slave: 'The Peacock' })[again(s).who], valid: (s) => onThrone(s) && (again(s).who === 'slave' || !!s.people[again(s).pid]?.alive),
    text: (s) => AGAIN[again(s).who].text(s, { pid: again(s).pid, who: again(s).who }),
    options: [0, 1, 2].map((i) => {
      const of = (s: GameState) => AGAIN[again(s).who].opts[i], c = (s: GameState): Ctx => ({ pid: again(s).pid, who: again(s).who });
      return { label: '', labelFn: (s: GameState) => { const o = of(s); return o.labelFn?.(s, c(s)) ?? o.label; }, hint: (s: GameState) => of(s).hint!(s, c(s)), blocked: (s: GameState) => of(s).blocked?.(s, c(s)) ?? null, effect: (s: GameState) => of(s).effect(s, c(s)) };
    }),
  },
};
const again = (s: GameState): { who: Who; pid: string; n: number } => { const [w, pid, n] = (s.sflags.thr_who ?? 'slave||0').split('|'); return { who: known({ who: w }), pid, n: Number(n) }; };
const purse = (n: number) => (s: GameState): string | null => (s.player.money < n ? `You need ${n.toLocaleString('en-US')} denarii in your own purse` : null);
const AGAIN: typeof KNOWN = {
  friend: {
    text: (s, c) => (again(s).n === 2
      ? `${name(s, c)} did not come on the ninth, nor since. Today a boy has brought a cheese from his farm at Nomentum. There is no letter with it. The chamberlain wishes to know whether it is a petition.`
      : `${name(s, c)} writes. He has been offered a good deal of money to ask you for something, by people who have heard how he talks to you. He does not want to ask. He does not even want to say what it was. He only thinks that you ought to know what it is worth now, to have shared a cheese with you: sixty thousand.`),
    opts: [
      sure((s) => (again(s).n === 2 ? 'Go out to the farm, with two men and no trumpets.' : 'Tell him to take the money, and to ask.'), (s) => (again(s).n === 2 ? { str: -8, op: 14, dig: -2 } : { op: 8, sen: -3 }), (s) => (again(s).n === 2 ? 'He is mending a wall. He does not stop, and presently you are handing him the stones. It is not said on either side that it is a long time. You get them in the wrong order, as you always did' : 'He takes it. He is quite open about it. What they wanted was a contract for tiles, and they get it, and he builds a room on to his house and calls it by your name')),
      sure((s) => (again(s).n === 2 ? 'Write to him, in your own hand.' : 'Pay him the sixty thousand yourself, not to.'), (s) => (again(s).n === 2 ? { op: 6, str: -2 } : { money: -60_000, op: -4 }), (s) => (again(s).n === 2 ? 'You spoil three sheets. In the end you ask him about the goats. He answers by return, about the goats, on both sides of the paper' : 'He sends it back. It comes in the same bag, with the same knot. "You have been there too long already," he has written, "if you thought that that was a price"'), { ...who, blocked: (s) => (again(s).n === 2 ? null : purse(60_000)(s)) }),
      sure((s) => (again(s).n === 2 ? 'Eat it.' : 'Ask him who they were.'), (s) => (again(s).n === 2 ? { str: -3 } : { inf: 5, op: -4 }), (s) => (again(s).n === 2 ? 'The taster has to have some first, and then the taster\'s boy. What is left is about the size of a coin. It is the same cheese' : 'He tells you, since you ask. Four names, and you had dined with three of them. There is no greeting at the end. He has never told you a name before')),
    ],
  },
  mother: {
    text: (s) => (again(s).n === 1
      ? 'The envoys of Smyrna have thanked you for the bridge. You had not heard of a bridge. It turns out that they had waited first upon your mother, in the rooms on the garden, with a crate of figs, and that she had thought it a very sensible bridge.'
      : 'The envoys of Smyrna have thanked you for the bridge. You had not heard of a bridge. It turns out that they had called on your mother, in the old house, and that she had told them that you were a good boy and would certainly see to it.'),
    opts: [
      sure('Build it.', { tre: -50_000, op: 5 }, 'It has nine arches, and her name on it, spelled wrong. She goes about for a week saying that it was nothing. After that there is somebody on her stairs every morning, with a crate'),
      sure('Tell the envoys that she is not Caesar.', { sen: 4, op: -10 }, 'It is quite true, and somebody carries it to her within the hour. She does not mention it. She only gets up, the next time that you come in, and remains standing'),
      sure('Put a chair for her behind the curtain, when the council sits.', { inf: 5, op: 6, sen: -5 }, 'Everyone knows, and speaks a little towards the curtain. Once, in the middle of the corn, it says quite clearly: "But that is the same man as last year"'),
    ],
  },
  wife: {
    text: (s, c) => `A governor whom you have been meaning to recall has sent ${name(s, c)} a string of pearls. She has laid them out on your papers, all along the edge, like a fence.\n\n"He writes that they are only small," she says. "I have been counting them. I think that it is one for each village." She has kept on wearing the old sandals, indoors. You had noticed that, and had not known how to say so.`,
    opts: [
      sure('Recall him, and send the pearls to the treasury.', { tre: 90_000, sen: 3, op: 6 }, 'He is home by the autumn, with a great many boxes. At his trial they ask her whether the pearls were large. "They were only small," she says'),
      sure('Send them back, and leave him where he is.', { dig: 2, op: 2, inf: 1 }, 'They come back to him by the ordinary post. You hear that he sat for a day with the parcel in front of him, and that the next year\'s accounts from there were a pleasure to read'),
      sure('"Keep them. They will suit you."', { inf: 2, sen: -3, op: -6 }, 'She puts them on, all of them, there and then, without a glass. She wears them to dinner that night, and every night. It is some time before you understand that she is not going to take them off'),
    ],
  },
  slave: {
    text: (s, c) => `${name(s, c)} has found out who was buying the peacock. He tells you standing, with his eyes on the wall. It is the old chamberlain, who has served ${s.year > 60 ? 'four emperors' : 'the house for forty years'}, and it is not only the peacock. It comes to four hundred thousand.\n\n"He was kind to me," he says, "the first day. In the kitchen. He gave me something to eat."`,
    opts: [
      sure('Make the old man pay it back, and pension him off.', { tre: 200_000, sen: 1 }, 'He pays back half, which is what there is. The rest went on a niece. He takes his leave of each room, one after another, and in each of them he puts something straight'),
      sure('Have him tried like anybody else.', { tre: 400_000, sen: 5, str: 3 }, 'He pleads that he had thought it was expected. Several of the jury seem to know what he means. Afterwards the food in the palace is worse, and a good deal cheaper'),
      sure('Leave him where he is, and let him know that you know.', { inf: 5 }, 'You say one word to him, across the table: "peacock". He goes the colour of the cloth. From that day there is nothing in the house which you do not hear within the hour, and he never once raises his eyes above your belt'),
    ],
  },
};
Object.assign(EVENTS, LATER);

/** The things that come back, each in its month after the day, in a month with nothing else in it. No dice. */
function due(s: GameState): { id: string; at: number; ctx?: Ctx }[] {
  const how = howOf(s), f = fateOf(s), j = (k: string, from: number, wide: number): number => from + Math.floor(steady(s.seed, s.playerId, k) * wide);
  const first = f === 'hand' ? 'throne_dagger' : ['soldiers', 'given', 'kept'].includes(f) ? 'throne_reward' /* a body buried with honour wants no second stone */ : how === 'guard' ? 'throne_tribune' : f === 'spared' ? 'throne_exile' : ['burnt', 'read', 'handed'].includes(f) ? 'throne_papers' : f ? 'throne_bones' : '';
  return [...(first ? [{ id: first, at: j('fate', 6, 5) }] : []), { id: 'throne_day', at: 12 }, ...(s.sflags.thr_who ? [{ id: 'throne_again', at: j('again', 15, 8) }] : [])];
}
export function throneMonthly(s: GameState): void {
  if (s.gameOver || !onThrone(s) || isWard(s) || !s.sflags.thr_how || s.pending.length) return;
  const n = s.flags.thr_next ?? 0, list = due(s), next = list[n];
  if (!next || s.stats.monthsPlayed - (s.flags.thr_month ?? 0) < next.at) return;
  s.flags.thr_next = n + 1;
  const ctx: Ctx = {};
  if (next.id === 'throne_papers') { const l = senators(s); if (!l.length) return; ctx.pid = l[Math.floor(steady(s.seed, 'papers') * Math.min(4, l.length))].id; }
  if (EVENTS[next.id].valid?.(s, ctx) === false) return;
  s.pending.push({ eventId: next.id, ctx });
}
