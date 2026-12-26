// The ones beside you (R529). A tentmate who dies, a brother, a wife, a child, the general who was your patron: each
// death of a man or woman the player knew is a scene, with how it happened, a choice that matters, and something that
// stays afterwards (a vow, a grudge, a widow's boy fed at your cost, a tomb with words on it). Distant deaths stay in
// the log. Sources:
// - Eight men shared a tent and a mule, the contubernium (Polybius 6.33; Vegetius 2.13). Soldiers paid into a burial
//   fund kept at the standards (Vegetius 2.20), and the men of a unit set up their comrades' tombstones: "his heir had
//   this made", or "his tentmate" (contubernalis, e.g. CIL XIII 7255, Mainz; RIB 158, Bath). The dead of a lost battle
//   were burned where they fell when the army could, and their ashes carried home (Tacitus, Annals 1.62; 2.7).
// - Fever came with the autumn and the camp: "the first figs and the heat bring the undertaker out with his black
//   lictors" (Horace, Epistles 1.7.5–6); Vegetius tells the camp prefect to keep the men off marshes and bad water
//   (3.2).
// - The fustuarium: a man who slept on watch was touched with a cudgel by the tribune, and the whole camp beat and
//   stoned him, most often to death; if he lived he could never go home, for no kinsman would take him in (Polybius
//   6.37). Apronius still used it in AD 20 (Tacitus, Annals 3.21).
// - The next of kin caught the last breath, closed the eyes and called the dead by name (Virgil, Aeneid 4.684–685;
//   Servius ad loc.). A father who lost two sons in the days of his triumph spoke to the people as if it were nothing
//   (Aemilius Paullus, 167 BC: Livy 45.40–41; Plutarch, Aemilius 35–36). A dowry came back to the wife's father when
//   she died in the marriage, less a fifth for each child (Ulpian, Rules 6.4–5). Husbands wrote their wives' praises in
//   stone: "she kept the house, she worked her wool" (CIL VI 15346); the Laudatio Turiae (CIL VI 1527).
import type { GameState, Person } from './types';
import { EVENTS, rollOpening, openingText, type EventDef, type Opening } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, fullName, log, player, playerFamilyMembers, shortName, stat, yearLabel } from './util';
import { isCaptive } from './captiveState';
import { hasAtrium, newToRome } from './house';
import { absMonth } from './courts';
import { dowryOfWife, dowrySettled } from './dowryState';
import { comradeMid, makeComrade } from './soldierState';
import { isChristian } from './religionState';
import type { KinRel } from './contuberniumState';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** A pure pick, seeded by a string (the dead man's id), so text() draws no dice. */
function hashOf(x: string): number { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); h ^= h >>> 15; return h >>> 0; }
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Burned until the second century, buried after it (Macrobius, Saturnalia 7.7.5); a Christian house buries. */
const burns = (s: GameState) => !isChristian(s) && s.year < 150;

// —— numbers, named once so hints and effects agree ——
export const FALLEN = {
  bury: { bond: 6, stress: -4, regard: -2, flogRegard: -5 },
  vow: { stress: -2, bond: 3 },
  avenge: { renown: 3 },
  write: { bond: 3, stress: -6, learning: 2, clients: 1 },
  widow: { cost: 10, months: 60, bond: 8 },
  grudge: { stress: 4 },
} as const;
export const HOME = { give: 150, giveClients: 2, giveStress: -10, rites: -8, leave: 4, lapseYears: 15, lapseStress: 5 } as const;
export const GRUDGE = { lawRegard: 6, lawBond: -8, lawStress: 6, mercyRegard: -3, mercyBond: 6, mercyStress: -6, hideFound: 0.2, hideRegard: -10, hideBond: 4 } as const;
export const KIN = {
  epitaph: 800, epitaphStress: -8,
  dowryRel: 15, keepRel: -10,
  forumDig: 4, forumPop: 2, forumStress: 10, shutStress: -12, shutInf: -4,
  wardsCost: 25, wardsMonths: 60, wardsOpinion: 20, wardsClients: 2,
  eulogyDig: 2, eulogyStress: -6, debts: 1000, debtsDig: 3,
  freedCost: 500, freedClients: 3, pyreDig: 2, pyreStress: -4, willOpinion: 10, willStress: -4,
} as const;
export const PATRON = { wineStress: -3, wineBond: 2, sonOpinion: 15, newRegard: 4 } as const;
/** monthly chances in camp: a tentmate dead of fever (winter quarters), one beaten to death for sleeping on watch */
export const FEVER_P = 0.012;
export const FEVER_GAP = 24;
export const FLOG_P = 0.004;
export const FLOG_GAP = 60;
export const GRUDGE_P = 0.1;

export type FallenHow = 'battle' | 'fever' | 'flogged';
const KIN_LEFT = ['mother', 'father', 'wife'] as const;

// —— a tentmate dies ——
/** Take a tentmate out of the tent (a named one, or one at random), put a recruit in his place, and queue his scene.
 *  Returns his name, or '' if the tent has no one to lose. Throws dice: call it from effects and monthly code only. */
export function loseComrade(s: GameState, how: FallenHow, name?: string, where?: string): string {
  const sol = s.player.soldier;
  if (!sol || !sol.comrades.length) return '';
  const i = name ? Math.max(0, sol.comrades.indexOf(name)) : randInt(s, 0, sol.comrades.length - 1);
  const dead = sol.comrades.splice(i, 1)[0];
  sol.comrades.push(makeComrade(s));
  const ctx: Ctx = { name: dead, how, kin: pick(s, KIN_LEFT), centurion: `${pick(s, ['Sextus', 'Titus', 'Aulus', 'Quintus', 'Lucius'])} ${pick(s, ['Fannius', 'Caesius', 'Marcius', 'Oppius', 'Vettienus', 'Saufeius'])}` };
  if (where) ctx.where = where;
  ctx.o = rollOpening(s, `contub_${how}`, OPEN[how], ctx);
  s.pending.push({ eventId: 'contub_fallen', ctx });
  return dead;
}

const OPEN: Record<FallenHow, Opening[]> = {
  battle: [
    { text: (_s, c) => `They find ${comradeMid(String(c.name))} in the evening${c.where ? ` ${c.where}` : ''}, where the line broke, under two of the enemy. His shield is split and his face is calm. Someone has already taken his boots.` },
    { text: (_s, c) => `${cap(comradeMid(String(c.name)))} is not at the fire when the roll is called${c.where ? ` ${c.where}` : ''}. At dawn you walk the field with a torch, turning the dead over one by one, and you find him with a spear still in him.` },
    { text: (_s, c) => `${cap(comradeMid(String(c.name)))} lived until the surgeon reached him${c.where ? ` ${c.where}` : ''}. The surgeon looked once and went on to the next man. You held his hand while he talked about his mother's figs, and then he stopped talking.` },
  ],
  fever: [
    { text: (_s, c) => `The fever came into the winter camp with the rain. ${cap(comradeMid(String(c.name)))} lay three days in the corner of the tent, burning and then shaking, and asked for water you could not stop him drinking. On the fourth morning he was cold.` },
    { text: (_s, c) => `The camp is on low ground, the water is bad, and the surgeon has a dozen men in the hospital tent. ${cap(comradeMid(String(c.name)))} is one of them for a week, and then he is one of the three they carry out on a single morning.` },
    { text: (_s, c) => `${cap(comradeMid(String(c.name)))} said it was only the shivers, and stood his watch. By the next night he did not know your face. He died calling you by his brother's name.` },
  ],
  flogged: [
    { text: (_s, c) => `${cap(comradeMid(String(c.name)))} was found asleep at his post on the third watch. The court of tribunes took an hour. In the morning the tribune touches him with a cudgel, as the law of the camp is, and then the whole legion falls on him with clubs and stones, his own tentmates first, because every man there knows the tent shares the shame. You have a club in your hand too.` },
    { text: (_s, c) => `The watchword tablet came back unmarked from the post of ${String(c.name)}: he had slept. There is only one sentence for that. The legion stands in two lines, and he walks between them, and the cudgels come down. He gets as far as your place in the line and looks at you.` },
    { text: (_s, c) => `"He was asleep," the centurion ${String(c.centurion)} tells the tribunes, and ${comradeMid(String(c.name))} does not deny it. At noon the camp beats him to death in the street between the tents. Afterwards no one will look at anyone.` },
  ],
};

const hisKin = (c: Ctx): string => (c.kin === 'wife' ? 'a wife and a small son' : `his ${String(c.kin)}`);
// from Augustus to Septimius Severus a soldier could not marry (Dio 60.24.3; Herodian 3.8.5): his woman was no wife at law
const kinLine = (s: GameState, c: Ctx): string => (c.kin === 'wife'
  ? (s.year >= -13 && s.year < 197 ? 'He leaves a woman and a boy in the village behind the camp, whom the law does not call his wife and his son.' : 'He leaves a wife and a small boy in the village behind the camp.')
  : `He leaves ${hisKin(c)}, in a farmhouse in the hills, who will be waiting for the letter that comes at the end of the season.`);

const FALLEN_EV: EventDef = {
  id: 'contub_fallen', image: '⚱',
  title: (_s, c) => (c.how === 'flogged' ? 'The Cudgels' : c.how === 'fever' ? 'Fever in the Tent' : 'A Tentmate Falls'),
  // a man taken in the same fight has no tent that evening
  valid: (s) => !!s.player.soldier && !isCaptive(s),
  text: (s, c) => {
    const how = (String(c.how) as FallenHow) in OPEN ? (String(c.how) as FallenHow) : 'battle';
    const ending = how === 'flogged'
      ? 'No kinsman would take him in even if he had lived: that is the law of the camp. The body lies by the gate.'
      : `${burns(s) ? 'The pyres are built at dusk' : 'The graves are dug at dusk'}, and a recruit with new boots carries his kit into your tent.`;
    return `${openingText(OPEN[how], s, c)}\n\n${kinLine(s, c)} ${ending}`;
  },
  options: [
    {
      label: 'Bury him yourself.',
      hint: (_s, c) => `Bond with your tentmates +${FALLEN.bury.bond}, stress ${FALLEN.bury.stress}; officers' regard ${c.how === 'flogged' ? FALLEN.bury.flogRegard : FALLEN.bury.regard}${c.how === 'flogged' ? ' (he died condemned)' : ' (a day off the duty roster)'}`,
      effect: (s, c) => {
        const sol = s.player.soldier;
        const r = c.how === 'flogged' ? FALLEN.bury.flogRegard : FALLEN.bury.regard;
        if (sol) { sol.bond = clamp(sol.bond + FALLEN.bury.bond, 0, 100); sol.regard = clamp(sol.regard + r, 0, 100); }
        const rite = c.how === 'flogged'
          ? 'You carry him out of the gate after dark and bury him under a thorn bush, with a coin for the ferryman'
          : burns(s) ? 'You build his pyre with your own hands and gather his bones from the ashes into a jar' : 'You dig his grave yourself and cut his name on a board';
        return fx.join(rite, `bond +${FALLEN.bury.bond}`, fx.stress(s, FALLEN.bury.stress), `officers' regard ${r}`);
      },
    },
    {
      label: 'Promise to carry him home to his family.',
      hint: (_s, c) => `A vow: when you leave the legions you take ${c.how === 'flogged' ? 'his things' : 'his ashes'} to ${hisKin(c)}, a scene of its own; bond +${FALLEN.vow.bond}, stress ${FALLEN.vow.stress}. Only one such vow at a time`,
      blocked: (s) => (s.sflags.contubAshes ? 'You have already promised to carry one man home.' : null),
      effect: (s, c) => {
        const sol = s.player.soldier;
        if (sol) sol.bond = clamp(sol.bond + FALLEN.vow.bond, 0, 100);
        s.sflags.contubAshes = [String(c.name), String(c.kin), String(c.how)].join('|');
        s.flags.contubAshesAt = absMonth(s);
        return fx.join(c.how === 'flogged' ? 'You keep his belt and his little bronze Mercury in your pack' : 'The jar goes into the bottom of your pack, wrapped in his cloak', `bond +${FALLEN.vow.bond}`, fx.stress(s, FALLEN.vow.stress), `You will take him home to ${hisKin(c)}`);
      },
    },
    {
      label: 'Swear to avenge him.',
      hint: () => `A vow: the next time you push forward or lead the line and win, renown +${FALLEN.avenge.renown} more`,
      hidden: (_s, c) => c.how !== 'battle',
      blocked: (_s, c) => (c.how !== 'battle' ? 'There is no enemy to repay for this.' : null),
      effect: (s, c) => {
        s.sflags.contubAvenge = String(c.name);
        return `You say his name over the pyre and swear it. The men of your tent hear you. Next fight: renown +${FALLEN.avenge.renown} if you push forward and win`;
      },
    },
    {
      label: 'Write to his father yourself.',
      hint: (s) => `Bond +${FALLEN.write.bond}, stress ${FALLEN.write.stress}; in a few months an answer may come (clients +${FALLEN.write.clients})${stat(player(s), 'learning') < FALLEN.write.learning ? `; needs Learning ${FALLEN.write.learning}` : ''}`,
      hidden: (_s, c) => c.how !== 'fever',
      blocked: (s, c) => (c.how !== 'fever' ? 'Not this time.' : stat(player(s), 'learning') < FALLEN.write.learning ? `You cannot write well enough (Learning ${FALLEN.write.learning}).` : null),
      effect: (s, c) => {
        const sol = s.player.soldier;
        if (sol) sol.bond = clamp(sol.bond + FALLEN.write.bond, 0, 100);
        s.sflags.contubLetter = String(c.name);
        s.flags.contubLetterAt = absMonth(s) + randInt(s, 3, 6);
        return fx.join('You write it by the lamp, slowly, the whole of it: the fever, the water, that he was not alone. A trader going south takes it', `bond +${FALLEN.write.bond}`, fx.stress(s, FALLEN.write.stress));
      },
    },
    {
      label: 'Remember the name of the centurion who asked for it.',
      hint: (_s, c) => `A grudge against the centurion ${String(c.centurion)}: if you ever carry the vine-staff yourself, a sleeper on watch will be yours to judge (a scene); stress +${FALLEN.grudge.stress}`,
      hidden: (_s, c) => c.how !== 'flogged',
      blocked: (_s, c) => (c.how !== 'flogged' ? 'Not this time.' : null),
      effect: (s, c) => {
        s.sflags.contubGrudge = String(c.centurion);
        s.sflags.contubGrudgeFor = String(c.name);
        return fx.join(`${String(c.centurion)} sleeps sound tonight. You do not`, fx.stress(s, FALLEN.grudge.stress));
      },
    },
    {
      label: 'Take in his woman and his boy.',
      hint: () => `${FALLEN.widow.cost} denarii a month for ${FALLEN.widow.months / 12} years; bond +${FALLEN.widow.bond}; the boy is yours to answer for`,
      hidden: (_s, c) => c.kin !== 'wife' || c.how === 'flogged',
      blocked: (s, c) => (c.kin !== 'wife' || c.how === 'flogged' ? 'He left no wife or child.' : s.sflags.contubOrphan ? 'You already feed one dead man\'s boy.' : null),
      effect: (s, c) => {
        const sol = s.player.soldier;
        if (sol) sol.bond = clamp(sol.bond + FALLEN.widow.bond, 0, 100);
        s.sflags.contubOrphan = String(c.name);
        s.flags.contubOrphanUntil = absMonth(s) + FALLEN.widow.months;
        return fx.join('She moves her loom into the village by the camp where you can see to her, and the boy follows you about like a dog', `${FALLEN.widow.cost} denarii a month for ${FALLEN.widow.months / 12} years`, `bond +${FALLEN.widow.bond}`);
      },
    },
  ],
};

// —— carried home ——
const ashesParts = (s: GameState) => { const [name, kin, how] = (s.sflags.contubAshes ?? '||').split('|'); return { name, kin, how }; };
/** Two days on foot into the hills: for a man at home, his own master, and no one's prisoner. */
const canWalkThere = (s: GameState): boolean => present(s) && !s.player.staffPost && !player(s).exiled && !isCaptive(s) && age(s, player(s)) >= 16;
const HOME_EV: EventDef = {
  id: 'contub_home', image: '⚱', title: () => 'A Promise Kept',
  valid: (s) => !!s.sflags.contubAshes && player(s).alive && canWalkThere(s),
  text: (s) => {
    const { name, kin, how } = ashesParts(s);
    const who = kin === 'wife' ? 'his woman, with a tall boy beside her' : kin === 'father' ? 'his father, an old man who leans on the door' : 'his mother, who knows before you speak';
    const years = Math.max(1, Math.round((absMonth(s) - (s.flags.contubAshesAt ?? absMonth(s))) / 12));
    const what = how === 'flogged' ? 'his belt and his little bronze Mercury' : 'the jar with his bones, wrapped in his cloak';
    return `It takes you ${years === 1 ? 'a year' : `${years} years`} and two days on foot, the last of them on a goat path, to come to the farm of ${comradeMid(name)} in the hills. The door is opened by ${who}.\n\nYou have carried ${what} all this way.${how === 'flogged' ? ' They do not know how he died.' : ''}`;
  },
  options: [
    { label: 'Give them his share of the spoils, and some of your own.', hint: () => `−${HOME.give} denarii; clients +${HOME.giveClients} (his kin will vote as you tell them); stress ${HOME.giveStress}`,
      effect: (s) => { delete s.sflags.contubAshes; delete s.flags.contubAshesAt; return fx.join('You count the silver out on their table. They do not want to take it, and then they do', fx.money(s, -HOME.give), fx.clients(s, HOME.giveClients), fx.stress(s, HOME.giveStress)); } },
    { label: 'Lay him in the family\'s tomb, and keep the rites with them.', hint: () => `Stress ${HOME.rites}`,
      effect: (s) => { delete s.sflags.contubAshes; delete s.flags.contubAshesAt; return fx.join(burns(s) ? 'You pour the wine and scatter the violets with them at the little tomb by the road, and stay the night' : 'You lay him with his people, and stay the night', fx.stress(s, HOME.rites)); } },
    { label: 'Leave it at the door, and go.', hint: () => `Stress +${HOME.leave}`,
      effect: (s) => { delete s.sflags.contubAshes; delete s.flags.contubAshesAt; return fx.join('You cannot face them. You set it down on the step, knock, and are on the road before the door opens', fx.stress(s, HOME.leave)); } },
  ],
};

// —— the grudge, when the vine-staff is yours ——
const GRUDGE_EV: EventDef = {
  id: 'contub_grudge', image: '⚔', title: () => 'Asleep on Watch',
  valid: (s) => !!s.player.soldier && (s.player.soldier.rank ?? 0) >= 3 && !!s.sflags.contubGrudge,
  text: (s) => `A boy of your century is found asleep at his post on the third watch, his spear across his knees. The tribune sends him to you: "Your man, centurion. The law is the law."\n\nYou remember ${comradeMid(s.sflags.contubGrudgeFor ?? 'your tentmate')} walking between the two lines, and the centurion ${s.sflags.contubGrudge ?? ''} who asked for it. The boy is shaking.`,
  options: [
    { label: 'The law of the camp: the cudgels.', hint: () => `Officers' regard +${GRUDGE.lawRegard}; bond with your men ${GRUDGE.lawBond}; stress +${GRUDGE.lawStress}`,
      effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + GRUDGE.lawRegard, 0, 100); sol.bond = clamp(sol.bond + GRUDGE.lawBond, 0, 100); delete s.sflags.contubGrudge; delete s.sflags.contubGrudgeFor; return fx.join('You touch him with the cudgel yourself, as the tribune did once. The century does the rest. You understand the centurion now, and you wish you did not', `officers' regard +${GRUDGE.lawRegard}`, `bond ${GRUDGE.lawBond}`, fx.stress(s, GRUDGE.lawStress)); } },
    { label: 'Flog him with your own vine-staff, and keep him alive.', hint: () => `Officers' regard ${GRUDGE.mercyRegard}; bond +${GRUDGE.mercyBond}; stress ${GRUDGE.mercyStress}`,
      effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + GRUDGE.mercyRegard, 0, 100); sol.bond = clamp(sol.bond + GRUDGE.mercyBond, 0, 100); delete s.sflags.contubGrudge; delete s.sflags.contubGrudgeFor; s.player.houseHistory.push(`${yearLabel(s.year)}: as centurion, ${shortName(player(s))} spared a sleeper on watch from the cudgels.`); return fx.join('You flog him until your arm aches and the tribune is satisfied, and he lives. He will die for you one day, if you ask', `officers' regard ${GRUDGE.mercyRegard}`, `bond +${GRUDGE.mercyBond}`, fx.stress(s, GRUDGE.mercyStress)); } },
    { label: 'Tell the tribune the watch was kept.', hint: () => `${pct(GRUDGE.hideFound)} the lie is found out (officers' regard ${GRUDGE.hideRegard}); otherwise bond +${GRUDGE.hideBond}`,
      effect: (s) => {
        const sol = s.player.soldier!;
        delete s.sflags.contubGrudge; delete s.sflags.contubGrudgeFor;
        if (chance(s, GRUDGE.hideFound)) { sol.regard = clamp(sol.regard + GRUDGE.hideRegard, 0, 100); return `The man who found him talks. The tribune looks at you a long while and says nothing, which is worse. Officers' regard ${GRUDGE.hideRegard}`; }
        sol.bond = clamp(sol.bond + GRUDGE.hideBond, 0, 100);
        return `The tribune shrugs and lets it go. The boy brings you water every morning for a year. Bond +${GRUDGE.hideBond}`;
      } },
  ],
};

// —— a death in the house ——
type Group = 'spouse' | 'child' | 'sibling' | 'parent';
const groupOf = (rel: string): Group => (rel === 'wife' ? 'spouse' : rel === 'son' || rel === 'daughter' ? 'child' : rel === 'brother' || rel === 'sister' ? 'sibling' : 'parent');
const kinPerson = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const sheOf = (rel: string) => (['wife', 'daughter', 'sister', 'mother'].includes(rel) ? 'she' : 'he');
const herOf = (rel: string) => (['wife', 'daughter', 'sister', 'mother'].includes(rel) ? 'her' : 'his');
const himOf = (rel: string) => (['wife', 'daughter', 'sister', 'mother'].includes(rel) ? 'her' : 'him');

/** How the death came, from the dead's age: pure, seeded by the dead's id. */
function howDied(s: GameState, c: Ctx, p: Person | undefined): string {
  const rel = String(c.rel);
  const she = sheOf(rel), her = herOf(rel);
  const there = present(s) && !inExile(p) && !isCaptive(s);
  if (c.how === 'childbirth') return !there ? `The labour went on through a day and a night. The midwife did all that midwives know. ${cap(she)} asked for you at the end.` : `The labour went on through a day and a night. The midwife did all that midwives know, and then she sent for you. ${cap(she)} knew you at the end.`;
  const a = Number(c.age ?? (p ? age(s, p) : 30));
  const seed = String(c.pid ?? c.name);
  // the deaths of a house are told in turn (ctx.dn), so a mother and a sister do not go the same way
  const seeded = (list: string[], sd: string): string => list[(c.dn !== undefined ? Number(c.dn) : hashOf(sd)) % list.length];
  // the death fell in the month before this one: a fever or a cough of its own season
  const m = (s.month + 11) % 12;
  const summer = m >= 5 && m <= 8, autumn = m >= 8 && m <= 10, winter = m >= 10 || m <= 2;
  const now = (...xs: (string | false)[]) => xs.filter((x): x is string => !!x);
  const small = !hasAtrium(s), village = newToRome(s) && !s.player.inRome;
  if (a < 16 && small) return seeded(now(
    summer && `It was the summer fever. ${cap(she)} was playing ${village ? 'by the well' : 'on the stairs'} on the Kalends and was burning by the Nones, and the woman who knows about herbs came twice, and then would take no money.`,
    winter && `A cold that went to the chest. ${cap(she)} had been running about in the rain, and nobody thought anything of it until the breathing changed.`,
    `It began as a sore throat. On the third day ${she} could not swallow, and on the fifth ${she} could not breathe.`,
    village ? `A fall from the roof of the barn, where the children are told never to climb. ${cap(she)} lived through the night.` : `A fall from the fourth-floor landing, where there has been no rail since the spring. ${cap(she)} lived through the night.`,
  ), seed);
  if (a < 16) return seeded(now(
    summer && `It was the summer fever, the one that comes up from the river in the dog days. ${cap(she)} was playing in the peristyle on the Kalends and was burning by the Nones, and nothing the doctor did made any difference.`,
    winter && `A cold that went to the chest. ${cap(she)} had been running about the garden in the rain, and nobody thought anything of it until the breathing changed.`,
    `It began as a sore throat. On the third day ${she} could not swallow, and on the fifth ${she} could not breathe.`,
    `A fall from the roof of the portico, where the children are told never to climb. ${cap(she)} lived through the night.`,
  ), seed);
  if (a < 55) return seeded(now(
    autumn && `The autumn fever, ${s.year >= -19 ? 'the one Horace said the first figs bring' : 'that comes in every year with the first figs'}. Three weeks of it, worse every third day, and then a morning when ${she} did not wake.`,
    `A cough that would not go, all one winter, and blood on the cloth by spring. The doctors sent ${himOf(rel)} to the sea air, and ${she} came home to die.`,
    `It was very quick: a pain in the head at dinner, a fall, and ${her} hand cold ${there ? 'in yours ' : ''}before the doctor came.`,
    `A cut on the hand from a pruning hook, nothing at all, that went black in a week.`,
  ), seed);
  return seeded([
    `Old age, the doctors say, as if that were an illness. ${cap(she)} grew smaller ${winter ? 'all winter' : 'every month'}, and went in ${her} sleep${m === 1 ? ' in the month of the Parentalia' : ''}.`,
    `A stroke at the baths. ${cap(she)} could not speak afterwards, only look${there ? ' at you' : ''}, for nine days.`,
    `The old cough, which ${she} always said was nothing, took ${himOf(rel)} in a week of cold rain.`,
    `${cap(she)} fell on the stair and broke the hip, and lay two months, and was not cross with anyone, which is how the house knew.`,
    `${cap(she)} ate nothing after the Ides, and turned the doctor out, and asked for the window to be opened. That was all.`,
  ], seed);
}

/** What a brother remembers, by the dead's sex and age: nobody speaks of the wedding of a girl of nine. */
function kept(s: GameState, c: Ctx): string {
  const p = kinPerson(s, c);
  const a = Number(c.age ?? (p ? age(s, p) : 30));
  if (c.rel === 'brother') return a < 17 ? 'the boy who stole figs, and swore on his amulet that he had not' : 'the boy who stole figs, the young man on his first campaign';
  return a < 15 ? 'the girl who stole figs and blamed the dog, and would not go to sleep without her doll' : p?.spouseId || p?.childrenIds.length ? 'the girl who stole figs, the bride who laughed at the wrong moment' : 'the girl who stole figs, and grew up to manage the whole house';
}

/** The last night at home where there is no atrium to lie in: a farm in the hills, or a room up a stair. */
function homeRite(s: GameState, there: boolean, rel: string): string {
  const him = himOf(rel);
  if (newToRome(s) && !there) return `They put ${him} in the front room with the door open, and the neighbours came in from the fields as they were. In the morning six of them carried ${him} up to where your people lie.`;
  if (newToRome(s)) return `There is nobody of your people in the city to send for. The woman from across the landing washes ${him} with you, and sits with you until it is light.`;
  return there ? `You wash ${him} yourselves, with water from the fountain. ${cap(sheOf(rel))} lies on the bed for a night, with a lamp, and people come up the stairs one at a time, because of the stairs. The men of the burial club carry ${him} out before it is light.`
    : `${cap(sheOf(rel))} lay on the bed for a night, with a lamp, and people came up the stairs one at a time, because of the stairs. The men of the burial club carried ${him} out before it was light.`;
}

/** Dead in exile: nobody of the house was at the bedside, and the body does not lie in the atrium. */
const inExile = (p: Person | undefined): boolean => !!p?.exiled;
function present(s: GameState): boolean { return s.player.inRome && !s.player.soldier && !s.player.command; }

/** her whole dowry, as it stands everywhere else (engine/dowryState.ts) */
const dowryAt = (s: GameState, c: Ctx): number => { const p = kinPerson(s, c); return p && c.rel === 'wife' ? dowryOfWife(s, p) : 0; };

/** A brother or sister who died a child: nobody lends money to a girl of nine. */
const deadChild = (s: GameState, c: Ctx): boolean => { const p = kinPerson(s, c); return groupOf(String(c.rel)) === 'sibling' && Number(c.age ?? (p ? age(s, p) : 30)) < 16; };
/** The dead for whom he writes the stone himself. */
const stoneFor = (s: GameState, c: Ctx): boolean => ['spouse', 'child'].includes(groupOf(String(c.rel))) || deadChild(s, c);

const KIN_EV: EventDef = {
  id: 'contub_kin', image: '⚱',
  title: (_s, c) => ({ wife: 'Your Wife', son: 'Your Son', daughter: 'Your Daughter', brother: 'Your Brother', sister: 'Your Sister', father: 'Your Father', mother: 'Your Mother' } as Record<KinRel, string>)[String(c.rel) as KinRel] ?? 'Mourning',
  valid: (s, c) => !!kinPerson(s, c) && !kinPerson(s, c)!.alive && player(s).alive,
  text: (s, c) => {
    const p = kinPerson(s, c);
    const rel = String(c.rel);
    const name = p ? fullName(p) : String(c.name ?? '');
    if (inExile(p)) return `${name}, your ${rel}, is dead in exile.\n\n${Number(c.age ?? 60) >= 55 ? `The letter is from the freedman who went with ${himOf(rel)}. ${cap(sheOf(rel))} had been failing since the winter, he writes, and at the end talked of nothing but the house.` : `The letter is from the freedman who went with ${himOf(rel)}. It was a fever, he writes, and it was quick.`}\n\nA stranger's town gave ${himOf(rel)} a tomb. The freedman asks whether he may bring ${herOf(rel)} ${burns(s) ? 'ashes' : 'body'} home to the tomb of the house.`;
    // he fell in a battle (engine/family.ts killPerson): not at home, and not of a fever
    if (c.fell) return `${name}, your ${rel}, is dead: ${String(c.fell)}.\n\n${s.player.command || s.player.soldier ? `They find him when the field is searched, and bring him in on a shield. ${burns(s) ? 'The fire is lit that night, before the tents, and somebody sweeps up what is left for you to take home' : 'He is buried that night on the high ground, and the men heap stones on it'}. You call him by name three times, as the next of kin must.` : `The letter is from an officer who was there. ${burns(s) ? 'The ashes come home behind it, in a soldier\'s cooking pot, because there was nothing else' : 'He is buried where he fell, and somebody has drawn you the place'}. You call him by name three times, in an empty hall.`}`;
    if (c.house && present(s)) return `${name}, your ${rel}, is dead.\n\n${howDied(s, c, p)}\n\nIt was in ${c.house}'s house, and a boy came running from there. By the time you had found your shoes it was over. ${cap(sheOf(rel))} lies in ${c.house}'s atrium with ${himOf(rel) === 'him' ? 'his' : 'her'} feet to the door, among another family's lamps, and they make room for you at the head.`;
    const held = isCaptive(s), there = present(s) && !held;
    const where = there
      ? `You catch the last breath with a kiss, as the next of kin must, close the eyes, and call ${himOf(rel)} by name three times. ${hasAtrium(s) ? 'The house takes' : 'The women on the stairs take'} up the cry.`
      : held ? `The news is a month old when a guard lets it in to you${s.sflags.captWho ? `, a prisoner of ${s.sflags.captWho}` : ''}. Someone else closed the eyes.` : `The letter finds you ${s.player.soldier ? 'in camp' : 'far from Rome'}, a month late. Someone else closed the eyes.`;
    const rite = !hasAtrium(s) ? homeRite(s, there, rel) : !there ? (burns(s) ? 'The body lay seven days in the atrium with its feet to the door, and the cypress branch hung outside.' : 'The body lay in the atrium with its feet to the door, and the house was quiet.') : burns(s) ? 'The body lies seven days in the atrium with its feet to the door, and the cypress branch hangs outside.' : 'The body lies in the atrium with its feet to the door, and the house is quiet.';
    const kid = c.kid ? s.people[String(c.kid)] : undefined;
    const after = c.how === 'childbirth' && kid ? ` The child lives: ${fullName(kid)}.` : '';
    return `${name}, your ${rel}, is dead.\n\n${howDied(s, c, p)}${after}\n\n${where} ${rite}`;
  },
  options: [
    // —— a wife ——
    { label: 'Write her epitaph yourself, and set it up by the road.', labelFn: (s, c) => `Write ${herOf(String(c.rel))} epitaph yourself, and ${present(s) ? 'set it up by the road' : 'send it home for the stone'}.`,
      hint: () => `−${KIN.epitaph} denarii; stress ${KIN.epitaphStress}; the words go into the house's history`,
      hidden: (s, c) => isCaptive(s) || !stoneFor(s, c),
      blocked: (s, c) => (!stoneFor(s, c) ? 'Not for this death.' : s.player.money < KIN.epitaph ? `You need ${KIN.epitaph} denarii.` : null),
      effect: (s, c) => {
        const p = kinPerson(s, c);
        const rel = String(c.rel);
        const words = rel === 'wife' ? 'She kept the house. She worked her wool. She was dear to her husband' : `${cap(sheOf(rel))} lived ${Number(c.age ?? (p ? age(s, p) : 5))} years. ${cap(herOf(rel))} ${groupOf(rel) === 'sibling' ? `${player(s).gender === 'f' ? 'sister' : 'brother'} set this up to a most dear ${rel}` : 'father set this up to a most dutiful child'}`;
        s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} set up a stone to ${p ? fullName(p) : 'his ' + rel}: "${words}."`);
        return fx.join(`The mason cuts it as you wrote it: "${words}."`, fx.money(s, -KIN.epitaph), fx.stress(s, KIN.epitaphStress));
      } },
    { label: 'Send her dowry back to her father\'s house.',
      hint: (s, c) => `−${dowryAt(s, c).toLocaleString()} denarii, all of it; her house: relation +${KIN.dowryRel}`,
      hidden: (s, c) => isCaptive(s) || c.rel !== 'wife',
      blocked: (s, c) => (c.rel !== 'wife' ? 'Not for this death.' : s.player.money < dowryAt(s, c) ? `You need ${dowryAt(s, c).toLocaleString()} denarii.` : null),
      effect: (s, c) => {
        const p = kinPerson(s, c);
        const fam = p ? birthHouse(s, p) : undefined;
        const sum = dowryAt(s, c);
        if (fam) addRelation(s, fam, KIN.dowryRel);
        if (p) dowrySettled(s, p.id);
        return fx.join('Her father\'s steward counts it twice and goes away surprised. The law would have let you keep a part for the children', fx.money(s, -sum), fam ? `her house: relation +${KIN.dowryRel}` : '');
      } },
    { label: 'Keep the dowry, as the law allows a man with children.',
      hint: () => `You keep the dowry; her house: relation ${KIN.keepRel}`,
      hidden: (s, c) => isCaptive(s) || c.rel !== 'wife',
      blocked: (_s, c) => (c.rel !== 'wife' ? 'Not for this death.' : null),
      effect: (s, c) => {
        const p = kinPerson(s, c);
        const fam = p ? birthHouse(s, p) : undefined;
        if (fam) addRelation(s, fam, KIN.keepRel);
        return fx.join('Your steward cites the jurists to her father\'s steward. It is all quite lawful.', fam ? `Her house: relation ${KIN.keepRel}` : '');
      } },
    // —— a child ——
    { label: 'Go down to the Forum the next day.',
      hint: () => `Dignitas +${KIN.forumDig}, popularity +${KIN.forumPop}; stress +${KIN.forumStress}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'child',
      blocked: (s, c) => (groupOf(String(c.rel)) !== 'child' ? 'Not for this death.' : !present(s) ? 'You are far from Rome.' : null),
      effect: (s) => fx.join(s.year > -167 ? 'You take your place in the Forum with a dry face, as Aemilius Paullus did when his sons died in the days of his triumph. Men stop talking when you pass' : 'You take your place in the Forum with a dry face. Men stop talking when you pass', fx.dignitas(s, KIN.forumDig), fx.popularity(s, KIN.forumPop), fx.stress(s, KIN.forumStress)) },
    { label: 'Shut the doors and grieve.', labelFn: (s) => (present(s) ? 'Shut the doors and grieve.' : 'Keep to yourself, and grieve.'),
      hint: () => `Stress ${KIN.shutStress}; influence ${KIN.shutInf} (you are not seen for a month)`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'child',
      blocked: (_s, c) => (groupOf(String(c.rel)) !== 'child' ? 'Not for this death.' : null),
      effect: (s, c) => fx.join(present(s) ? `For a month the door is shut to clients and callers, and you sit ${Number(c.age ?? 5) < 14 ? 'with the little toys on the shelf' : `in the room that was ${himOf(String(c.rel)) === 'him' ? 'his' : 'hers'}, where nothing has been moved`}` : 'For a month you do your work and speak to nobody, and the letters from Rome lie unopened', fx.stress(s, KIN.shutStress), fx.influence(s, KIN.shutInf)) },
    // —— a brother or sister ——
    { label: 'Take the widow and children into your house.', labelFn: (_s, c) => (c.rel === 'brother' ? 'Take the widow and children into your house.' : 'Take her family into your house.'),
      hint: () => `${KIN.wardsCost} denarii a month for ${KIN.wardsMonths / 12} years; each of them: opinion +${KIN.wardsOpinion}; clients +${KIN.wardsClients} when the eldest is grown`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'sibling' || !leftBehind(s, c).length,
      blocked: (s, c) => (groupOf(String(c.rel)) !== 'sibling' || !leftBehind(s, c).length ? 'There is no one left to take in.' : s.flags.contubWardsUntil !== undefined ? 'Your house already keeps the family of one of your dead.' : null),
      effect: (s, c) => {
        const ws = leftBehind(s, c);
        for (const w of ws) addOpinion(w, KIN.wardsOpinion, `you took us in when ${sheOf(String(c.rel))} died`);
        const p = kinPerson(s, c);
        s.flags.contubWardsUntil = absMonth(s) + KIN.wardsMonths;
        s.sflags.contubWardsOf = p ? shortName(p) : String(c.name ?? '');
        return fx.join(`${ws.map((w) => w.praenomen || shortName(w)).join(', ')} come to live under your roof`, `${KIN.wardsCost} denarii a month for ${KIN.wardsMonths / 12} years`, `their opinion +${KIN.wardsOpinion}`);
      } },
    { label: 'Pay the debts, so the name stays clean.',
      hint: () => `−${KIN.debts.toLocaleString()} denarii; dignitas +${KIN.debtsDig}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'sibling' || deadChild(s, c),
      blocked: (s, c) => (groupOf(String(c.rel)) !== 'sibling' ? 'Not for this death.' : deadChild(s, c) ? `${cap(sheOf(String(c.rel)))} was a child, and owed nobody anything.` : s.player.money < KIN.debts ? `You need ${KIN.debts.toLocaleString()} denarii.` : null),
      effect: (s, c) => fx.join(`The moneylenders who came to the funeral to count the mourners go away paid. No one will say ${herOf(String(c.rel))} name with a sneer`, fx.money(s, -KIN.debts), fx.dignitas(s, KIN.debtsDig)) },
    { label: 'Speak the eulogy yourself, at the tomb.', labelFn: (s) => (present(s) ? 'Speak the eulogy yourself, at the tomb.' : 'Write the eulogy yourself, for another to read at the tomb.'),
      hint: () => `Dignitas +${KIN.eulogyDig}, stress ${KIN.eulogyStress}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'sibling',
      blocked: (_s, c) => (groupOf(String(c.rel)) !== 'sibling' ? 'Not for this death.' : null),
      effect: (s, c) => fx.join(`${present(s) ? 'You tell them' : 'You write down'} the things only ${player(s).gender === 'f' ? 'a sister' : 'a brother'} knows: ${kept(s, c)}. ${present(s) ? 'Half of them weep' : 'They tell you in a letter that it was read well, and that half of them wept'}`, fx.dignitas(s, KIN.eulogyDig), fx.stress(s, KIN.eulogyStress)) },
    // —— a father or mother ——
    { label: 'Free the old slaves, as the will asks.',
      hint: () => `−${KIN.freedCost} denarii (the tax of a twentieth); clients +${KIN.freedClients}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'parent',
      blocked: (s, c) => (groupOf(String(c.rel)) !== 'parent' ? 'Not for this death.' : s.player.money < KIN.freedCost ? `You need ${KIN.freedCost} denarii.` : null),
      effect: (s) => fx.join('The old nurse and the steward walk behind the bier in the felt caps of freedmen, and weep louder than anyone', fx.money(s, -KIN.freedCost), fx.clients(s, KIN.freedClients)) },
    { label: 'Read the will before the family, and keep every word.', labelFn: (s) => (present(s) ? 'Read the will before the family, and keep every word.' : 'Write home that every word of the will is to be kept.'),
      hint: () => `opinion +${KIN.willOpinion} from every living member of the house; stress ${KIN.willStress}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'parent',
      blocked: (_s, c) => (groupOf(String(c.rel)) !== 'parent' ? 'Not for this death.' : null),
      effect: (s) => { const fam = playerFamilyMembers(s).filter((x) => x.alive && x.id !== s.playerId); for (const x of fam) addOpinion(x, KIN.willOpinion); return fx.join('Nothing is changed, not the smallest legacy to a freedman. The family sees it', fam.length ? `opinion of you at home +${KIN.willOpinion}` : '', fx.stress(s, KIN.willStress)); } },
    { label: 'Light the pyre yourself, with your face turned away.',
      labelFn: (s) => (burns(s) ? 'Light the pyre yourself, with your face turned away.' : 'Walk behind the bier yourself, bareheaded.'),
      hint: () => `Dignitas +${KIN.pyreDig}, stress ${KIN.pyreStress}`,
      hidden: (s, c) => isCaptive(s) || groupOf(String(c.rel)) !== 'parent',
      blocked: (s, c) => (groupOf(String(c.rel)) !== 'parent' ? 'Not for this death.' : !present(s) ? 'You are far from Rome, and it is done.' : null),
      effect: (s) => fx.join(burns(s) ? 'You put the torch to the pyre with your face turned away, as the custom is, and the flute-players stop' : 'You walk behind the bier bareheaded all the way to the tomb', fx.dignitas(s, KIN.pyreDig), fx.stress(s, KIN.pyreStress)) },
    // —— a prisoner, who can do nothing at home ——
    { label: 'Call the name three times, where you are.',
      hint: () => `Stress ${KIN.eulogyStress}`,
      hidden: (s) => !isCaptive(s), blocked: (s) => (isCaptive(s) ? null : 'You are your own master.'),
      effect: (s) => fx.join('You say it to the wall, three times, as it is said over the bed at home. Nobody asks you what it means', fx.stress(s, KIN.eulogyStress)) },
    { label: 'Let the guards see nothing.',
      hint: () => `Dignitas +${KIN.eulogyDig}; stress +${KIN.forumStress}`,
      hidden: (s) => !isCaptive(s), blocked: (s) => (isCaptive(s) ? null : 'You are your own master.'),
      effect: (s) => fx.join('You eat what they bring you and give back the bowl. The other prisoners know, and make room for you by the fire', fx.dignitas(s, KIN.eulogyDig), fx.stress(s, KIN.forumStress)) },
  ],
};
/** The house a married woman was born into, if it is not the player's. */
function birthHouse(s: GameState, p: Person): string | undefined {
  const f = p.fatherId ? s.people[p.fatherId]?.familyId : undefined;
  const id = f ?? Object.values(s.families).find((x) => !x.isPlayer && x.nomen === p.nomen)?.id;
  return id && id !== s.playerFamilyId && s.families[id] ? id : undefined;
}
/** What only a brother knows of the dead, told at the tomb, or written for it when he is abroad. */
/** A dead brother's or sister's living wife (or husband) and children under 16. */
function leftBehind(s: GameState, c: Ctx): Person[] {
  const p = kinPerson(s, c);
  if (!p) return [];
  const out = p.childrenIds.map((id) => s.people[id]).filter((k): k is Person => !!k?.alive && age(s, k) < 16);
  const widow = Object.values(s.people).find((x) => x.alive && x.id !== s.playerId && x.spouseId === undefined && x.gender !== p.gender && p.childrenIds.some((k) => s.people[k]?.motherId === x.id || s.people[k]?.fatherId === x.id));
  return widow ? [widow, ...out] : out;
}

// —— a patron ——
const PATRON_EV: EventDef = {
  id: 'contub_patron', image: '⚱', title: () => 'The General Is Dead',
  valid: (s, c) => !!s.player.soldier && !!s.people[String(c.pid)],
  text: (s, c) => {
    const p = s.people[String(c.pid)];
    return `A dispatch rider brings it to the camp: ${shortName(p)} is dead, the general under whom you served best, who knew your name and asked after your wounds. The standards are draped, and the legion is paraded to hear it.\n\nYou were his man. Now you are no one's.`;
  },
  options: [
    { label: 'Pour wine for him before the standards.', hint: () => `Stress ${PATRON.wineStress}, bond +${PATRON.wineBond}`,
      effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond + PATRON.wineBond, 0, 100); return fx.join('The men of his old guard stand with you at the shrine of the standards while you pour it', fx.stress(s, PATRON.wineStress), `bond +${PATRON.wineBond}`); } },
    { label: 'Write to his son, and offer him what you gave the father.', hint: () => `His son becomes your patron: his opinion +${PATRON.sonOpinion}`,
      blocked: (s, c) => (s.people[String(c.son)]?.alive ? null : 'He left no grown son.'),
      effect: (s, c) => { const son = s.people[String(c.son)]; s.player.soldier!.patronId = son.id; addOpinion(son, PATRON.sonOpinion, 'you served my father and offered to serve me'); return `${shortName(son)} writes back in his own hand. His opinion +${PATRON.sonOpinion}`; } },
    { label: 'Go to the legate the next morning.', hint: () => `Officers' regard +${PATRON.newRegard}`,
      effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + PATRON.newRegard, 0, 100); return `The legate notes your name and your record. The living have to be served too. Officers' regard +${PATRON.newRegard}`; } },
  ],
};

Object.assign(EVENTS, { contub_fallen: FALLEN_EV, contub_home: HOME_EV, contub_grudge: GRUDGE_EV, contub_kin: KIN_EV, contub_patron: PATRON_EV });

// —— vows that come due in a fight ——
/** The vow of vengeance, paid in a fight won going forward: the extra renown and its words, or nothing. */
export function avengeIn(s: GameState): string {
  const name = s.sflags.contubAvenge;
  const sol = s.player.soldier;
  if (!name || !sol) return '';
  delete s.sflags.contubAvenge;
  sol.renown += FALLEN.avenge.renown;
  return `You shout the name of ${comradeMid(name)} as you go in, and the men of your tent shout it with you. Renown +${FALLEN.avenge.renown}`;
}

const pendingAny = (s: GameState, ids: string[]) => s.pending.some((p) => ids.includes(p.eventId));

/** Each month: deaths in camp, vows and debts coming due, a patron's death. Called from engine/soldier.ts soldierMonthly
 *  before its own early return, so it runs for every player. */
export function contuberniumMonthly(s: GameState): void {
  const pc = player(s);
  if (!pc?.alive || s.gameOver) return;
  const now = absMonth(s);
  const sol = s.player.soldier;
  // the costs of the dead man's boy and the dead brother's family
  if (s.flags.contubOrphanUntil !== undefined) {
    if (now >= s.flags.contubOrphanUntil) {
      const father = s.sflags.contubOrphan ?? 'your tentmate';
      delete s.flags.contubOrphanUntil; delete s.sflags.contubOrphan;
      s.player.houseHistory.push(`${yearLabel(s.year)}: the son of ${father}, raised at ${shortName(pc)}'s cost, came of age.`);
      log(s, fx.join(`The boy of ${comradeMid(father)} is grown. He comes to you in a new tunic to say that he has signed on in your old legion, under his father's name, and that he is your man`, fx.clients(s, 1)), 'family');
    } else s.player.money -= FALLEN.widow.cost;
  }
  if (s.flags.contubWardsUntil !== undefined) {
    if (now >= s.flags.contubWardsUntil) {
      const of = s.sflags.contubWardsOf ?? 'your brother';
      delete s.flags.contubWardsUntil; delete s.sflags.contubWardsOf;
      log(s, fx.join(`The eldest of ${of}'s children is grown, and goes out from your house into the world remembering who fed him`, fx.clients(s, KIN.wardsClients)), 'family');
    } else s.player.money -= KIN.wardsCost;
  }
  // a letter back from a dead tentmate's father
  if (s.sflags.contubLetter && now >= (s.flags.contubLetterAt ?? now)) {
    const name = s.sflags.contubLetter;
    delete s.sflags.contubLetter; delete s.flags.contubLetterAt;
    log(s, fx.join(`An answer comes, in another man's hand, from the father of ${name}: he thanks you for the truth, and if you ever pass his way his house is yours`, fx.clients(s, FALLEN.write.clients), fx.stress(s, -3)), 'family');
  }
  // the promise to carry a man home: kept once the legions are behind you, or it lapses
  if (s.sflags.contubAshes) {
    if (now - (s.flags.contubAshesAt ?? now) > HOME.lapseYears * 12) {
      const { name } = ashesParts(s);
      delete s.sflags.contubAshes; delete s.flags.contubAshesAt;
      log(s, fx.join(`You never took ${comradeMid(name)} home. Some nights you still think of the farm in the hills`, fx.stress(s, HOME.lapseStress)), 'bad');
    } else if (canWalkThere(s) && !s.pending.length) s.pending.push({ eventId: 'contub_home', ctx: {} });
  }
  if (!sol) { delete s.sflags.contubAvenge; return; }
  // the general who was your patron, dead
  const pat = sol.patronId ? s.people[sol.patronId] : undefined;
  if (pat && !pat.alive) {
    const son = Object.values(s.people).find((q) => q.alive && q.fatherId === pat.id && q.gender === 'm' && age(s, q) >= 16);
    delete sol.patronId;
    s.pending.push({ eventId: 'contub_patron', ctx: { pid: pat.id, son: son?.id ?? '' } });
  }
  if (pendingAny(s, ['contub_fallen'])) return;
  // the grudge comes due once the vine-staff is yours
  if (s.sflags.contubGrudge && sol.rank >= 3 && !pendingAny(s, ['contub_grudge']) && chance(s, GRUDGE_P)) s.pending.push({ eventId: 'contub_grudge', ctx: {} });
  if (sol.comrades.length < 2) return;
  const winter = s.month >= 10 || s.month <= 1;
  if (winter && now - (s.flags.contubFeverAt ?? -1e6) >= FEVER_GAP && chance(s, FEVER_P)) {
    s.flags.contubFeverAt = now;
    loseComrade(s, 'fever');
    return;
  }
  if (sol.rank < 3 && now - (s.flags.contubFlogAt ?? -1e6) >= FLOG_GAP && chance(s, FLOG_P)) {
    s.flags.contubFlogAt = now;
    loseComrade(s, 'flogged');
  }
}
