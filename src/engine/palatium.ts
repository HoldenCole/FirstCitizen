// The first night in the palace (R545e). A man hailed emperor after a murder used to go straight on to his next dinner. Now
// there are five scenes: the bed that is still warm, the guard and its price, the dead man's widow and household, the Senate
// in the morning, and the news to his own family. engine/coniuratio.ts brings them after a plot, engine/purple.ts (which has
// a guard, a fallen emperor and a Senate of its own) the night and the family. What a man leaves behind him when he takes
// the throne is cleared here too: nobody tries Caesar, votes for him, or sends him to govern.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { onThrone } from './whoNow';
import { hasWife, player, sgn, shortName } from './util';
import { clamp } from './rng';
import * as fx from './effects';

export const FIRST_GIFT = 400_000;
const senate = (s: GameState, d: number): string => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + d, 0, 100); return `The Senate's favour ${sgn(d)}`; };
const guard = (s: GameState, d: number): string => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + d, 0, 100); return `The soldiers' loyalty ${sgn(d)}`; };
const treasury = (s: GameState, d: number): string => { s.world.treasury += d; return `Treasury ${d < 0 ? '−' : '+'}${Math.abs(d).toLocaleString('en-US')}`; };

/** A private man's business ends at the door of the palace. */
export function leavePrivateLife(s: GameState): void {
  const p = s.player;
  delete p.trial; delete p.candidacy; delete p.staffPost; delete p.post; delete p.board; delete p.soldier;
  p.command = undefined; // an emperor governs through his legates
  if (!player(s).exiled) p.inRome = true;
}
/** The scenes of the first night and morning, in their order. dead: the man who had the throne. */
export function enterPalace(s: GameState, dead?: string): void {
  const ctx: Record<string, string> = dead ? { dead } : {};
  s.pending.unshift(...['palat_night', 'palat_guard', ...(dead ? ['palat_widow'] : []), 'palat_senate', 'palat_family'].map((eventId) => ({ eventId, ctx: { ...ctx } })));
}
const late = (s: GameState, c: Record<string, string | number>): Person | undefined => s.people[String(c.dead ?? '')];
/** The wives of these Caesars were living when their husbands died, and history knows their names. */
const EMPRESS: Record<string, string> = { vitellius: 'Galeria Fundana', domitian: 'Domitia Longina', trajan_f: 'Pompeia Plotina', decius: 'Herennia Etruscilla', gallienus: 'Cornelia Salonina', aurelian: 'Ulpia Severina', maxentius: 'Valeria Maximilla' };
const his = (s: GameState, c: Record<string, string | number>): string => { const p = late(s, c); return p ? shortName(p) : 'the dead man'; };
function mother(s: GameState): Person | undefined { const m = s.people[player(s).motherId ?? '']; return m?.alive ? m : undefined; }
function wife(s: GameState): Person | undefined { return hasWife(s) ? s.people[player(s).spouseId!] : undefined; }

const EV: Record<string, EventDef> = {
  palat_night: {
    id: 'palat_night', image: '🌙', title: () => 'The First Night in the Palace',
    text: (s, c) => `They have shown you to his room. There is a cup of water by the bed with a saucer over it, and ${c.dead ? `a pair of slippers, side by side, turned so that a man can step into them. The household of ${his(s, c)} is standing along the wall, some forty of them, in the order in which they always stand` : 'a lamp that somebody has trimmed. The household is standing along the wall, some forty of them, in the order in which they always stand'}.\n\nAn old man in a grey tunic asks at what hour Caesar will be woken. It is a moment before you see that he is asking you.`,
    valid: (s) => onThrone(s),
    options: [
      { label: 'Sleep in the chair, with the lamp lit.', hint: () => 'Stress +4', effect: (s) => fx.join('You do not sleep. All night there are feet going by outside, in step, and every time they come to your door they stop, and then go on. It is the guard. You suppose that it is the guard', fx.stress(s, 4)) },
      { label: 'Lie down in the bed.', hint: () => 'Stress +8, dignitas +3', effect: (s) => fx.join('There is a hollow in it, and it is not yours. You lie on the edge of the hollow until it is light. In the morning the whole house knows that you lay down, and looks at you differently', fx.stress(s, 8), fx.dignitas(s, 3)) },
      { label: 'Ask the old man his name, and how it is all done here.', hint: () => 'Influence +3', effect: (s) => fx.join('He is called Philo. This is his fourth. He tells you which stair creaks, who is to be let in without asking, and that the figs are not to be eaten, no, not for that reason, they are only for show. By the time he has finished it is morning', fx.influence(s, 3)) },
    ],
  },
  palat_guard: {
    id: 'palat_guard', image: '🛡', title: () => 'The Price of the Guard',
    text: (s, c) => `They are drawn up in the court before breakfast. They cheered you yesterday, and they have been awake all night working it out. The tribune who comes up the steps to you has a figure, for each man, and the number of the men, and he has already done the multiplication.\n\n${c.dead ? `"${his(s, c)} gave as much," he says. "The day he came in."` : '"It is usual," he says.'} He does not say anything about the day that he went out.`,
    valid: (s) => onThrone(s),
    options: [
      { label: 'Pay it out of the treasury, all of it, today.', hint: () => `Treasury −${FIRST_GIFT.toLocaleString('en-US')}; the soldiers' loyalty +15, the Senate's favour −3`, effect: (s) => fx.join('It takes until dark, at eleven tables. Each man puts his mark, and looks at the silver, and then up at you, quite kindly, as one looks at something one has bought', treasury(s, -FIRST_GIFT), guard(s, 15), senate(s, -3)) },
      { label: 'Half now, and half when the year is out.', hint: () => `Treasury −${(FIRST_GIFT / 2).toLocaleString('en-US')}; the soldiers' loyalty +4`, effect: (s) => fx.join('He does the sum again on the step. "So that they will want to keep you till then," he says at last. "I see." He seems to think better of you', treasury(s, -FIRST_GIFT / 2), guard(s, 4)) },
      { label: '"I choose my soldiers. I do not buy them."', hint: () => 'The soldiers\' loyalty −15, the Senate\'s favour +8, dignitas +10', effect: (s) => fx.join('It is a fine sentence, and it is all over Rome by noon. The court empties without a sound. You had not known that four thousand men could go away so quietly', guard(s, -15), senate(s, 8), fx.dignitas(s, 10)) },
    ],
  },
  palat_widow: {
    id: 'palat_widow', image: '⚱', title: () => 'The People Who Lived Here',
    text: (s, c) => { const p = late(s, c), w = p?.spouseId ? s.people[p.spouseId] : undefined; const lady = EMPRESS[p?.hist ?? ''] ?? (w?.alive ? shortName(w) : 'His sister'); return `${lady} is in the room at the end of the passage, with a chest half packed. She has been told that she has until noon, and nobody can say who told her. His nurse is there, who is ninety, and a cook, and a boy with a monkey.\n\nShe knows what you did. She saw the cloak come in. "I should like his body," she says. "After that you may do as you like with the curtains."`; },
    valid: (s, c) => onThrone(s) && !!late(s, c) && !late(s, c)!.alive,
    options: [
      { label: 'Give her his body, and a guard of honour for it.', hint: () => 'The Senate\'s favour +5, the soldiers\' loyalty +3, stress +6', effect: (s, c) => fx.join(`You walk behind it yourself. There is nothing else you can do, once you have said it. ${his(s, c)} goes by, very small, and the people look at him, and then at you, and then at him again`, senate(s, 5), guard(s, 3), fx.stress(s, 6)) },
      { label: 'Let her have it by night, without a crowd.', hint: () => 'The Senate\'s favour +1, popularity −2', effect: (s) => fx.join('Four men carry him, and the nurse holds the lamp. In the morning there are flowers all the same, on the bare ground, and nobody knows whose', senate(s, 1), fx.popularity(s, -2)) },
      { label: 'Keep the whole household on, and ask her to stay.', hint: () => 'Influence +5, dignitas +2, stress +3', effect: (s) => fx.join('"With you?" she says. She goes on packing. But the others stay, all forty, and the monkey; and from then on you are dressed, fed and put to bed by people who loved him', fx.influence(s, 5), fx.dignitas(s, 2), fx.stress(s, 3)) },
      { label: 'Throw him in the river. He was a tyrant.', hint: () => 'The Senate\'s favour −6, popularity −3, dignitas −8', effect: (s) => fx.join('She does not cry out. She only looks at your hands. It is done from the bridge, in the rain, by some men from the kitchens, and nobody in the street cheers', senate(s, -6), fx.popularity(s, -3), fx.dignitas(s, -8)) },
    ],
  },
  palat_senate: {
    id: 'palat_senate', image: '🏛', title: () => 'The Senate in the Morning',
    text: (s, c) => `Every seat is taken. You have never seen every seat taken. They get up when you come in, all at once, with a noise like birds, and there are men there who voted a golden statue ${c.dead ? `to ${his(s, c)}` : 'to the last man'} in the spring.\n\nThe consul reads the powers. It has been written out in a great hurry on the back of something else. When he comes to the place for the name he stops, and one can see that he is making quite sure.`,
    valid: (s) => onThrone(s),
    options: [
      { label: 'Swear that no senator will be put to death without a trial here.', hint: () => 'The Senate\'s favour +12', effect: (s) => fx.join('They cheer until the dust comes down from the beams. Several of them are in tears. The oldest, by the door, does not cheer. He has heard four men swear it', senate(s, 12)) },
      { label: 'Tell them that you will need their help, and mean it.', hint: () => 'The Senate\'s favour +6, influence +4', effect: (s) => fx.join('There is a silence. Then a man in the third row stands up, and says that in that case there is the matter of the drains on the Aventine, and you could kiss him', senate(s, 6), fx.influence(s, 4)) },
      { label: 'Say as little as you can, and look at each of them.', hint: () => 'Dignitas +6, the Senate\'s favour −6', effect: (s) => fx.join('It takes a long time to look at so many men. They vote you everything, without one voice against, and a month to be named after you, and go home by twos and threes, not talking', fx.dignitas(s, 6), senate(s, -6)) },
    ],
  },
  palat_family: {
    id: 'palat_family', image: '🚪', title: () => 'The News at Home',
    text: (s) => {
      const w = wife(s), m = mother(s), kids = player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive);
      const small = kids.find((p) => s.year - p.birthYear < 12);
      const who = w ? `${shortName(w)} has had it from the neighbours` : m ? `Your mother has had it from the neighbours` : 'Your own people have had it from the neighbours';
      return `There are soldiers at the door of your house, and your old doorkeeper is explaining to them that nobody comes in without being announced. ${who}. The dinner of two days ago is still on the table, with your place laid.\n\n${w ? 'She looks at you, and then behind you, to see who else has come in.' : m ? 'She looks at your shoes, which are red now, and then at your face.' : 'They stand up. They have never stood up for you in that room.'}${small ? ` ${small.praenomen || small.nomen} wants to know whether it is true that you have a lion.` : ''}`;
    },
    valid: (s) => onThrone(s),
    options: [
      { label: 'Tell them what you did.', hint: () => 'Stress −8; those at home +6', effect: (s) => fx.join('You tell it standing up. When you have finished somebody takes your cloak from you, and looks at the hem of it, and goes and puts it in water', fx.stress(s, -8), home(s, 6)) },
      { label: 'Tell them to pack.', hint: () => 'Influence +2; those at home −4', effect: (s) => fx.join('What does one take? They take the bedding, and the bird. The household gods go in a basket on somebody\'s knees. As the litter turns the corner you see that nobody has shut the door', fx.influence(s, 2), home(s, -4)) },
      { label: 'Sit down, and finish the dinner.', hint: () => 'Stress −5; those at home +3', effect: (s) => fx.join('The lentils have a skin on them. Nobody says "Caesar", all through it. It is the last time that you eat anything which nobody has tasted', fx.stress(s, -5), home(s, 3)) },
    ],
  },
};
/** What it does to those at home. */
function home(s: GameState, d: number): string {
  const l = [wife(s), mother(s), ...player(s).childrenIds.map((id) => s.people[id])].filter((p): p is Person => !!p?.alive);
  for (const p of l) p.opinion = clamp(p.opinion + d, -100, 100);
  return l.length ? `Your family's opinion ${sgn(d)}` : '';
}
Object.assign(EVENTS, EV);

// the emperor who won his throne in the field has met the guard and the Senate already (engine/purple.ts): the night and the
// family come after them
for (const o of EVENTS.purple_senate.options) {
  const vote = o.effect;
  o.effect = (s, c) => { const out = vote(s, c); if (onThrone(s) && !s.gameOver) s.pending.push(...['palat_night', 'palat_family'].map((eventId) => ({ eventId, ctx: {} }))); return out; };
}
