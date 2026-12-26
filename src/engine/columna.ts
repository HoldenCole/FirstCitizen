// A column of his own (R801): a man on another man's staff, in a province where there is a war with a map, is offered a part of the
// army once, and may ask for it later. The war itself is engine/conquest/vita.ts; what his column is and does, conquest/legatus.ts.
import { ACTIONS } from './actions';
import { columnOffer, offered, openWar, PER, STAFF, STAFF_MOST, terms, warOfStaff, whyNoMap } from './conquest/vita';
import { EVENTS, type EventDef } from './events';
import type { GameState } from './types';
import { army, STAFFS } from './inOffice';
import { joinStaff } from './provinces';
import { figureByKey } from '../data/contemporaries';
import { aside } from './fasti';
import { seatFigure } from './newgame';
import { addYears, age, player, shortName } from './util';

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const chief = (s: GameState): string => { const g = s.people[s.player.staffPost?.governorId ?? '']; return g ? shortName(g) : 'The general'; };
const bands = (s: GameState): string => NUM[terms(s)?.bands ?? 4];
const gains = (): string => `each battle that your column wins: dignitas +${STAFF.win}, ${STAFF_MOST} at the most; each that it loses: −${STAFF.lose}. He will ask you for places: his opinion +${STAFF.thanks} if you take one in time, −${STAFF.cold} if not`;
const open = (s: GameState): boolean => !!warOfStaff(s) && offered(s);
const go = (s: GameState, yes: string): string => (openWar(s) ? yes : 'There is no room for a column this month.');

columnOffer.give = (s: GameState): void => {
  const w = warOfStaff(s); if (!w || !offered(s) || s.sflags[`vita_${w.id}`] || s.pending.some((p) => p.eventId === 'column_offer')) return;
  s.sflags[`vita_${w.id}`] = 'asked'; s.pending.push({ eventId: 'column_offer', ctx: {} });
};
/** Whose war it was at the start of such a life (data/contemporaries.ts). */
const HIS_GENERAL: Record<number, string> = { [-140]: 'pompeius_q', 19: 'apronius_l', 68: 'vespasian', 250: 'gallus' };
/** A life that begins on another man's staff (R802): a praetor of two years ago has the war, and he has asked for this man. */
army.join = (s: GameState): void => {
  const prov = STAFFS[s.year]; if (!prov) return;
  if (!s.world.wars.some((w) => w.province === prov)) s.world.wars.push({ id: `w_${prov}`, name: 'Numidian raiders', province: prov, enemyStrength: 48, startedYear: 17, progress: 0, severity: 2 });
  const known = HIS_GENERAL[s.year], f = known ? figureByKey(known) : undefined, seated = () => Object.values(s.people).find((p) => p.hist === known && p.alive);
  if (f && !seated()) aside(s, s.year * 31 + f.key.length, () => { seatFigure(s, f); });
  // a man of his house with his very name, whom the new game made up, was given another first name
  const him = f && seated(), kin = him ? Object.values(s.people).filter((p) => p.familyId === him.familyId && p.gender === 'm') : [];
  for (const p of kin) if (p !== him && !p.hist && p.praenomen === him!.praenomen) p.praenomen = ['Aulus', 'Sextus', 'Gnaeus', 'Titus', 'Lucius', 'Marcus', 'Publius', 'Gaius', 'Decimus'].find((x) => !kin.some((q) => q.praenomen === x)) ?? p.praenomen;
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.hist && !p.exiled && !p.currentOffice && p.id !== s.princepsId && p.familyId !== s.playerFamilyId && p.familyId !== s.sflags.inheritedFoe && age(s, p) >= 40 && age(s, p) <= 62);
  const g = him || men.sort((a, b) => b.stats.martial - a.stats.martial || (a.id < b.id ? -1 : 1))[0]; if (!g) return;
  if (!g.offices.some((o) => o.office === 'praetor' || o.office === 'consul')) g.offices.push({ office: 'praetor', year: addYears(s.year, -2) });
  g.opinion = Math.max(g.opinion, 30); player(s).stats.martial = Math.max(player(s).stats.martial, 9);
  joinStaff(s, g, prov, 'legate'); s.player.staffPost!.untilYear = addYears(s.year, 1);
  const w = warOfStaff(s); if (w) s.sflags[`vita_${w.id}`] = 'asked';
  s.pending = []; s.pending.push({ eventId: 'column_offer', ctx: { first: 1 } });
};
const CAMP: Record<string, string> = {
  hispania_citerior: 'You have come out to Spain, and you have been shown Numantia, which is on the top of a hill. Four generals have been up there, and all four have written to the Senate about the weather.',
  africa: 'In Africa a man called Tacfarinas is burning farms. He was a soldier of ours, he learned what we could teach him, and he left. That was two years ago. The farms are forty, and nobody has seen him for longer than an hour.',
  syria: 'Judaea has been in revolt for two years. Nero gave the war to Vespasian, who once fell asleep while Nero was singing, and whom nobody has ever been afraid of. He has taken the whole of Galilee. This morning he is selling the mules.',
  moesia: 'The Goths came over the ice in January. The bridge at Novae is still there, and so is the man who was to break it. Nobody in the camp will sit with him.',
};
const offer: EventDef = {
  id: 'column_offer', image: '⚔', title: () => 'A Column of Your Own', valid: open,
  text: (s, c) => `${c.first ? `${CAMP[s.player.staffPost?.province ?? ''] ?? ''}\n\n` : ''}${chief(s)} looks at you across the map for some time.\n\n"You can have ${bands(s)} bands," he says, "and nobody to tell you what to do with them, except me, and I shall be somewhere else."`,
  options: [
    { label: 'I shall take them.', blocked: (s) => whyNoMap(s) ?? null, hint: () => `you lead your column on a map of the war, and he leads the rest; a turn is ${PER} months; ${gains()}`, effect: (s) => go(s, 'He gives you the roll. Two of the men on it are dead, and nobody has told the clerk.') },
    { label: 'I am more use at your table.', hint: () => 'no change; you can ask him for a column later', effect: () => 'He nods, and gives you the letters about the mules.' },
  ],
};
Object.assign(EVENTS, { column_offer: offer });
ACTIONS.push({
  id: 'lead_column', name: 'Ask for a Column', category: 'command',
  desc: 'Lead a part of the army yourself, on the map of the war. The general moves the rest.',
  visible: open, blocked: (s) => whyNoMap(s) ?? null,
  gain: () => `A turn is ${PER} months; ${gains()}.`,
  run: (s) => go(s, `${chief(s)} pushes the map across the table to you.`),
});
