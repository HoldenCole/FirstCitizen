// The winter camp besieged. In the autumn of 54 BC the harvest in Gaul had failed, so Caesar spread his legions
// among the Belgae in separate winter camps, no one district being able to feed them all (Caesar, Gallic War 5.24).
// Ambiorix of the Eburones fell on the camp of the legates Sabinus and Cotta at Atuatuca and offered them safe-conduct
// if they would leave it; Sabinus overruled Cotta, marched out at dawn, and fifteen cohorts were destroyed in a wooded
// defile two miles away, Sabinus killed while he parleyed (5.26-37). Then the Nervii and their allies surrounded the
// camp of Quintus Cicero, the orator's brother, and offered him the same. He answered that it was not the custom of the
// Roman people to accept terms from an armed enemy (5.41), raised a hundred and twenty towers in a night (5.40), and
// worked on, ill, until his soldiers made him rest; the Nervii fired his huts with red-hot clay shot from slings (5.43).
// A Nervian in his camp, Vertico, sent a slave through the lines with a letter bound inside his javelin (5.45). Caesar
// marched at once with two weak legions, about seven thousand men (5.46-49), and sent a Gaulish horseman ahead with a
// letter written in Greek letters, tied to the thong of a spear; it stuck in a tower and hung there two days before a
// soldier saw it (5.48). The host, sixty thousand strong, left the siege to meet him. He pitched a small camp, made it
// look smaller still, feigned fear until they came up to his rampart, and broke them with a sally from every gate
// (5.49-51). Barely one man in ten in Cicero's camp was unwounded, and Caesar praised him and the legion before the army
// (5.52). The grass crown, the highest of Roman honours, was woven by a rescued army for the man who raised its siege
// (Pliny, Natural History 22.6-13).
//
// As a general in winter quarters with a legate commanding a camp of his own, you decide who goes to his rescue and how.
// As a legate or quaestor on a governor's staff, the camp is yours, and so is the choice Sabinus and Cicero faced.
import type { GameState, Legion, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { avgVeterans, inWinterQuarters, isWinter } from './campaign';
import { addBond } from './bonds';
import { killPerson } from './family';
import { addOpinion, addRelation, player, shortName, stat, yearLabel } from './util';
import { staffWord } from './station';
import { monthsFor, PROVINCES } from '../data/world';
import * as fx from './effects';
import { neededByHistory } from './historyLock';

type Ctx = Record<string, string | number>;

/** Months between two besieged winter camps, whichever side of the rampart you were on. */
export const HIBERNA_COOLDOWN = 60;
/** The legate's camp holds out alone while you gather the whole army: his martial skill and his legion's experience. */
export const holdOdds = (s: GameState, c: Ctx): number => {
  const l = s.people[String(c.lid)];
  const leg = legionOf(s, c);
  return clamp(0.4 + (l ? stat(l, 'martial') : 5) * 0.03 + ((leg?.veterans ?? 40) - 40) / 200, 0.25, 0.85);
};
export const RUSE_DIFF = 8;
/** Caesar's way: a small camp, a show of fear, and a sally from every gate. */
export const ruseOdds = (s: GameState): number => fx.checkChance(s, 'martial', RUSE_DIFF);
/** Straight at them across the stream: the experience of your legions decides it. */
export const chargeOdds = (s: GameState): number => clamp(0.25 + (s.player.command ? avgVeterans(s.player.command) : 30) / 160, 0.15, 0.8);
/** Gold for their chiefs, by the size of your army. */
export const bribeCost = (s: GameState): number => 8_000 * Math.max(1, s.player.command?.legions ?? 2);
// the legate's or quaestor's side of the rampart
export const STAND_DIFF = 8;
export const standOdds = (s: GameState): number => fx.checkChance(s, 'martial', STAND_DIFF);
export const MESSENGER_COST = 2_000;
export const messengerOdds = (s: GameState): number => Math.min(0.95, standOdds(s) + 0.15);
/** How often an enemy who swore safe-conduct to a Roman column leaving its camp kept his oath. */
export const OATH_KEPT = 0.2;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const fmt = (n: number) => n.toLocaleString('en-US');
const sgn = (d: number) => `${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
/** Wars that do not besiege a legion's camp: a city mob, or raiders from the sea. */
const NO_SIEGE = /rioters|pirates|sea-raiders|brigands|hannibal|carthag|mithridat|pontic|macedon|antioch|seleuc|persian|palmyren|italian allies/i;

const staff = (s: GameState): Person[] => (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled && p.id !== s.playerId);
function legionOf(s: GameState, c: Ctx): Legion | undefined { return s.player.command?.roster?.find((l) => l.id === String(c.leg)); }
const warOf = (s: GameState, c: Ctx) => s.world.wars.find((w) => w.id === String(c.war));
const L = (s: GameState, c: Ctx) => s.people[String(c.lid)];
const Ln = (s: GameState, c: Ctx) => { const l = L(s, c); return l ? shortName(l) : 'your legate'; };
const kin = (s: GameState, c: Ctx) => L(s, c)?.familyId === s.playerFamilyId;
/** The Numantines were some eight thousand men in all (Appian, Spanish Wars 97) */
const host = (s: GameState, c: Ctx) => /numant/i.test(warOf(s, c)?.name ?? '') ? '8,000' : `${[20, 20, 40, 60][warOf(s, c)?.severity ?? 1] ?? 40},000`;
const enemy = (s: GameState, c: Ctx) => warOf(s, c)?.name ?? 'the enemy';
const gov = (s: GameState) => (s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined);
const Gn = (s: GameState) => { const g = gov(s); return g && g.id !== s.playerId ? shortName(g) : 'the governor'; };
/** Cohorts within a day's march of your own camp: five from each other legion, four at the least. */
const cohortsAtHand = (s: GameState) => clamp(((s.player.command?.roster?.length ?? 2) - 1) * 5, 4, 20);

// ——— effects on the army (the command's own numbers, clamped as campaign.ts clamps them) ———
const loyalty = (s: GameState, d: number) => { const c = s.player.command; if (c) c.loyalty = clamp(c.loyalty + d, 0, 100); return `the legions' loyalty ${sgn(d)}`; };
const warBy = (s: GameState, c: Ctx, d: number) => { const w = warOf(s, c); if (w) w.progress += d; return `the war ${sgn(d)}`; };
const everyLegion = (s: GameState, d: number) => { for (const l of s.player.command?.roster ?? []) l.strength = clamp(l.strength + d, 0, 100); return `every legion's strength ${sgn(d)}`; };
const seasoned = (s: GameState, c: Ctx, d: number) => { const l = legionOf(s, c); if (l) l.veterans = clamp(l.veterans + d, 0, 100); return `the ${l?.name ?? 'legion'}'s experience ${sgn(d)}`; };
const allSeasoned = (s: GameState, d: number) => { for (const l of s.player.command?.roster ?? []) l.veterans = clamp(l.veterans + d, 0, 100); return `every legion's experience ${sgn(d)}`; };
const legateOpinion = (s: GameState, c: Ctx, d: number, why: string) => { const l = L(s, c); if (l) addOpinion(l, d, why); return `${Ln(s, c)}'s opinion ${sgn(d)}`; };
const legateHouse = (s: GameState, c: Ctx, d: number) => { const l = L(s, c); if (l) addRelation(s, l.familyId, d); return `his house ${sgn(d)}`; };
const chronicle = (s: GameState, line: string) => { s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${line}.`); };
/** The army's and the legate's numbers, in one bracket after the story (the stat fragments go before it). */
const paren = (...parts: string[]) => { const x = parts.filter(Boolean); return x.length ? `(${x.join(', ')})` : ''; };
/** Atuatuca and Cicero's camp were the winter of 54 BC: a man can only remember them after it. */
const after54 = (s: GameState) => s.year > -54;

export function hibernaMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  if (s.flags.hibernaAt !== undefined && s.stats.monthsPlayed - s.flags.hibernaAt < HIBERNA_COOLDOWN) return;
  if (!isWinter(s)) return;
  const cmd = s.player.command;
  if (cmd) {
    // your army is in winter quarters, spread among separate camps, and one of your legates holds a camp of his own
    const war = cmd.war ? s.world.wars.find((w) => w.id === cmd.war) : undefined;
    if (!war || NO_SIEGE.test(war.name) || cmd.battle || !inWinterQuarters(s, cmd)) return;
    const legions = (cmd.roster ?? []).filter((l) => !l.auxilia && l.strength >= 20);
    const legates = staff(s).filter((p) => !neededByHistory(s, p));
    if ((cmd.roster?.length ?? 0) < 2 || !legions.length || !legates.length || !chance(s, 0.07)) return;
    s.flags.hibernaAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'hiberna_siege', ctx: { lid: pick(s, legates).id, leg: pick(s, legions).id, war: war.id } });
    return;
  }
  const sp = s.player.staffPost;
  if (!sp || sp.role === 'tribune' || s.player.soldier) return;
  const war = s.world.wars.find((w) => w.province === sp.province);
  const g = gov(s);
  if (!war || NO_SIEGE.test(war.name) || !g?.alive || g.id === s.playerId || !chance(s, 0.06)) return;
  s.flags.hibernaAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'hiberna_held', ctx: { war: war.id } });
}

const generalValid = (s: GameState, c: Ctx) => {
  const cmd = s.player.command;
  return !!cmd && cmd.war === String(c.war) && !!warOf(s, c) && !!L(s, c)?.alive && !!legionOf(s, c);
};
const answerText = (s: GameState, c: Ctx) => (L(s, c) && stat(L(s, c), 'martial') >= 8
  ? `Their chiefs offered him safe-conduct if he would leave the camp. He answered${after54(s) ? ', as Quintus Cicero answered the Nervii,' : ''} that it is not the custom of the Roman people to take terms from an armed enemy, and raised towers on his rampart in a single night.`
  : `Their chiefs offered him safe-conduct if he would leave the camp${after54(s) ? ', as Ambiorix offered it to Sabinus before he cut his fifteen cohorts to pieces' : ''}. His council is divided, and he asks for your orders.`);

const EV: Record<string, EventDef> = {
  hiberna_siege: {
    id: 'hiberna_siege', image: '🏕️', title: (s, c) => `${Ln(s, c)}'s Camp Is Surrounded`, valid: generalValid,
    text: (s, c) => {
      const leg = legionOf(s, c);
      return `${monthsFor(s.year)[s.month]}. No one district could feed your army through the winter, so you spread the legions across the country, and gave ${Ln(s, c)}${kin(s, c) ? ', your own kinsman,' : ''} the ${leg?.name ?? 'legion'} and a camp of his own, three days' march from yours.\n\nTonight a native slave is brought to your tent with a letter bound inside the shaft of his javelin. ${upper(enemy(s, c))} have risen, perhaps ${host(s, c)} of them, and surrounded the camp. ${answerText(s, c)} He has corn for a month, and ${(leg?.strength ?? 100) < 60 ? 'too few men for the length of his rampart' : 'men enough for his rampart, if they need no sleep'}.`;
    },
    options: [
      { label: 'March at once, with whatever men are to hand.',
        hint: (s) => `You lead the relief yourself with ${cohortsAtHand(s)} cohorts. Next, the battle on the road: a small camp and a show of fear (martial check ${pct(ruseOdds(s))}; ${fx.crownHint(s)} if it works), or a straight attack (${pct(chargeOdds(s))}, from your legions' experience)`,
        effect: (s, c) => { s.pending.push({ eventId: 'hiberna_march', ctx: c }); return `You give the orders by lamplight. The ${cohortsAtHand(s)} cohorts nearest your camp will march at dawn, and the rest of the army will follow as fast as it can gather`; } },
      { label: 'Send word that he must hold, and gather the whole army first.',
        hint: (s, c) => `${pct(holdOdds(s, c))} he holds, from his martial skill and his legion's experience: relieved without a battle (${Ln(s, c)}'s opinion +15, his house +10, dignitas +5, his legion's experience +10, the war +8). Otherwise the camp falls: ${Ln(s, c)} dies, his legion's strength −50 (no fewer than 5 left), dignitas −10, the legions' loyalty −8${kin(s, c) ? ', stress +10 (he is your kinsman)' : ''}`,
        effect: (s, c) => {
          const l = L(s, c);
          if (chance(s, holdOdds(s, c))) {
            chronicle(s, `relieved ${shortName(l)}'s winter camp, besieged by ${enemy(s, c)}`);
            return fx.join(`Your letter goes in tied to a spear, written in Greek letters so the enemy cannot read it. It sticks in one of ${shortName(l)}'s towers and hangs there two days before a soldier sees it and takes it down, and the cheering carries to the enemy's lines. Three weeks later the whole army comes over the hills, and the besiegers melt away without a battle. Hardly one man in ten in the camp is unwounded.`,
              fx.dignitas(s, 5), paren(legateOpinion(s, c, 15, 'You came for him with the whole army'), legateHouse(s, c, 10), seasoned(s, c, 10), warBy(s, c, 8)));
          }
          const how = stat(l, 'martial') < 6
            ? `His council quarrelled and his nerve went. He took their oath and marched out at dawn, and two miles from the camp, in a wooded defile, they fell on the column from both slopes${after54(s) ? ', as Ambiorix fell on Sabinus' : ''}. ${shortName(l)} died trying to parley. A few hundred men reached your camp by night.`
            : `On the ninth day they fired the huts with red-hot clay shot from slings and came over the rampart in the smoke. ${shortName(l)} died at the gate. A few hundred men got out through the marshes, and reached your camp by night.`;
          const leg = legionOf(s, c);
          if (leg) leg.strength = Math.max(5, leg.strength - 50);
          const cmd = s.player.command!;
          cmd.staff = (cmd.staff ?? []).filter((id) => id !== l.id);
          const wasKin = kin(s, c);
          killPerson(s, l, `, killed when his winter camp fell to ${enemy(s, c)}`);
          return fx.join(how, fx.dignitas(s, -10), wasKin ? fx.stress(s, 10) : '', paren(`the ${leg?.name ?? 'legion'}'s strength −50`, loyalty(s, -8)));
        } },
      { labelFn: (s) => `Send gold to their chiefs to lift the siege (${fmt(bribeCost(s))} denarii).`, label: 'Send gold to their chiefs to lift the siege.',
        hint: (s, c) => `Certain: −${fmt(bribeCost(s))} denarii; ${Ln(s, c)} and his legion come out alive (his opinion +5); dignitas −8, the legions' loyalty −5, the war −5, for an enemy who has been paid once will ask again`,
        blocked: (s) => (s.player.money < bribeCost(s) ? `You need ${fmt(bribeCost(s))} denarii.` : null),
        effect: (s, c) => fx.join(`Your envoys go out with mule-loads of silver. The chiefs take it, the siege lifts, and ${Ln(s, c)} marches his legion into your camp alive. Rome paid gold to an enemy once before, on the Capitol, while Brennus threw his sword into the scales. Your soldiers know the story.`,
          fx.money(s, -bribeCost(s)), fx.dignitas(s, -8), paren(legateOpinion(s, c, 5, 'You bought his life'), loyalty(s, -5), warBy(s, c, -5))) },
    ],
  },
  hiberna_march: {
    id: 'hiberna_march', image: '⚔️', title: () => 'The Relief Column', valid: generalValid,
    text: (s, c) => `You march at dawn with ${cohortsAtHand(s)} cohorts, perhaps ${fmt(cohortsAtHand(s) * 350)} men, and send a horseman ahead with a letter for ${Ln(s, c)} tied to the thong of a spear, written in Greek letters so the enemy cannot read it: hold, help is coming.\n\nOn the second day you see the smoke of their fires. They have left the siege and are coming to meet you, ${host(s, c)} against your handful, and a valley with a stream in it lies between.`,
    options: [
      { label: 'Pitch a small camp, make it smaller still, and look afraid.',
        hint: (s, c) => `Martial check ${pct(ruseOdds(s))}: they come up to your rampart and you sally from every gate. ${upper(fx.crownHint(s))}, the legions' loyalty +8, the war +12, his legion's experience +10, ${Ln(s, c)}'s opinion +25 and his house +10, and he owes you his life (beneficium). Otherwise they will not cross and you must force the stream: every legion's strength −10, health −10, the war +4, ${Ln(s, c)}'s opinion +10`,
        effect: (s, c) => {
          const l = L(s, c);
          if (fx.roll(s, ruseOdds(s))) {
            addBond(s, 'beneficium', l.id, 'you came for him yourself when his winter camp was besieged');
            chronicle(s, `broke the siege of ${shortName(l)}'s winter camp with a handful of cohorts`);
            return fx.join(`You narrow the streets of your camp, block the gates with a single row of turf, and let your horsemen run from their scouts. They come over the stream in a mob and tear at your rampart with their hands. Then every gate opens at once. By noon they are running, and by evening you ride into ${shortName(l)}'s camp. His soldiers pull up grass from the ground they held and weave it into a crown for you.`,
              fx.decorate(s, 'graminea', `when he raised the siege of ${shortName(l)}'s winter camp`),
              paren(loyalty(s, 8), warBy(s, c, 12), seasoned(s, c, 10), legateOpinion(s, c, 25, 'You came for him yourself'), legateHouse(s, c, 10), 'he owes you his life'));
          }
          return fx.join(`They will not cross. For three days they sit on the far bank and watch your little camp, and in the end you must go over the stream at them, and pay for it. They break at last, and you reach ${shortName(l)}'s camp with your column thinned and an arrow-wound in your arm.`,
            fx.health(s, -10), paren(everyLegion(s, -10), warBy(s, c, 4), legateOpinion(s, c, 10, 'You came for him yourself')));
        } },
      { label: 'Cross the stream and attack before they can form.',
        hint: (s, c) => `${pct(chargeOdds(s))}, from your legions' experience: dignitas +15, the legions' loyalty +10, every legion's experience +5, the war +15, ${Ln(s, c)}'s opinion +20 and his house +10. Otherwise you are thrown back and the rest of the army must relieve him: every legion's strength −15, health −15, dignitas −5, ${Ln(s, c)}'s opinion +5`,
        effect: (s, c) => {
          const l = L(s, c);
          if (chance(s, chargeOdds(s))) {
            chronicle(s, `broke the siege of ${shortName(l)}'s winter camp`);
            return fx.join(`You go through the stream at the run, before their chiefs have their men in order. The front of their host breaks on your javelins and the rest goes with it. ${shortName(l)} sees it from his towers and sallies, and the two halves of your army meet in the middle of the field.`,
              fx.dignitas(s, 15), paren(loyalty(s, 10), allSeasoned(s, 5), warBy(s, c, 15), legateOpinion(s, c, 20, 'You broke the siege of his camp'), legateHouse(s, c, 10)));
          }
          return fx.join(`The stream is deeper than it looked. They catch your men coming up the far bank, and it is all you can do to bring the column back to its camp, with a spear-cut across your ribs. Two days later the rest of the army comes up and they melt into the forests. ${shortName(l)} is relieved, but not by you.`,
            fx.health(s, -15), fx.dignitas(s, -5), paren(everyLegion(s, -15), legateOpinion(s, c, 5, 'You tried to reach him')));
        } },
    ],
  },
  hiberna_held: {
    id: 'hiberna_held', image: '🏕️', title: () => 'Your Winter Camp Is Surrounded',
    valid: (s, c) => !!s.player.staffPost && !!warOf(s, c) && warOf(s, c)!.province === s.player.staffPost.province,
    text: (s, c) => {
      const sp = s.player.staffPost;
      return `${monthsFor(s.year)[s.month]}. ${Gn(s)} put the legions into winter quarters scattered across ${PROVINCES[sp?.province ?? '']?.name ?? 'the province'}, and gave you, as his ${staffWord(s, sp?.role ?? 'legate')}, a legion and a camp of your own, three days' march from his.\n\nAt dawn the woods are full of men: ${enemy(s, c)}, perhaps ${host(s, c)} of them, and by noon they have a ditch and rampart of their own round yours. Their chiefs come to your gate under a branch of truce. They will let you march out to ${Gn(s)} unharmed, they say, if you go now.`;
    },
    options: [
      { label: 'Answer that Romans take no terms from an armed enemy, and raise towers by night.',
        hint: (s) => `Martial check ${pct(standOdds(s))}: the camp holds and ${Gn(s)} praises you before the army (dignitas +10, martial +1, health −8 from driving yourself, his opinion +15). Otherwise it holds, barely: dignitas +4, health −15, stress +8, his opinion +5`,
        effect: (s) => stand(s, fx.roll(s, standOdds(s)), '') },
      { label: 'Hold, and send a slave through their lines with a letter in his javelin.',
        hint: (s) => `−${fmt(MESSENGER_COST)} denarii, his freedom and a reward; help comes sooner: ${pct(messengerOdds(s))} the camp holds and ${Gn(s)} praises you (dignitas +10, martial +1, health −8, his opinion +15). Otherwise it holds, barely: dignitas +4, health −15, stress +8, his opinion +5`,
        blocked: (s) => (s.player.money < MESSENGER_COST ? `You need ${fmt(MESSENGER_COST)} denarii to promise him.` : null),
        effect: (s) => { const paid = fx.money(s, -MESSENGER_COST); return stand(s, chance(s, messengerOdds(s)), `A slave of your household who speaks their tongue slips out at midnight with your letter bound inside the shaft of his javelin, and his freedom promised when he comes back (${paid}).`); } },
      { label: 'Take their oath, and march out to the general.',
        hint: (s) => `${pct(OATH_KEPT)} they keep it: you reach ${Gn(s)} with your legion whole, and he asks why you left your post (dignitas −3, his opinion −5). Otherwise they fall on your column on the road: health −25, dignitas −10, stress +10, his opinion −15`,
        effect: (s) => {
          const g = gov(s);
          if (chance(s, OATH_KEPT)) {
            if (g) addOpinion(g, -5, 'You abandoned your winter camp');
            return fx.join(`They keep their word, to everyone's surprise. You march into ${Gn(s)}'s camp with your legion whole, and he looks at you a long time before he asks why you left your post.`, fx.dignitas(s, -3), paren(`${Gn(s)}'s opinion −5`));
          }
          if (g) addOpinion(g, -15, 'You trusted the enemy and lost half a legion');
          return fx.join(`Two miles from the camp, in a wooded defile, the war-cries start on both slopes. ${after54(s) ? 'It is Sabinus at Atuatuca again.' : 'It is the oldest trick in war.'} You form a ring and fight until dark, and lead what is left of your men back to the camp you left, and hold it after all, until ${Gn(s)} comes.`,
            fx.health(s, -25), fx.dignitas(s, -10), fx.stress(s, 10), paren(`${Gn(s)}'s opinion −15`));
        } },
    ],
  },
};

function stand(s: GameState, held: boolean, lead: string): string {
  const g = gov(s);
  if (held) {
    if (g) addOpinion(g, 15, 'You held your winter camp');
    chronicle(s, `held a winter camp against ${s.world.wars.find((w) => w.province === s.player.staffPost?.province)?.name ?? 'the enemy'} until it was relieved`);
    return fx.join(lead, `You raise a hundred and twenty towers in a night from the camp's timber, and strip the thatch from the huts before their red-hot sling-shot can fire them. You drive yourself until your soldiers carry you to your tent. When ${Gn(s)} comes over the hills three weeks later your camp is still standing, and he praises you before the whole army.`,
      fx.dignitas(s, 10), fx.improve(s, 'martial'), fx.health(s, -8), paren(`${Gn(s)}'s opinion +15`));
  }
  if (g) addOpinion(g, 5, 'You held your winter camp');
  return fx.join(lead, `It holds, barely. They fire the huts, they come over the rampart twice in the smoke and are thrown back twice. When ${Gn(s)} comes at last there is not a man in the camp unwounded, yourself among them.`,
    fx.dignitas(s, 4), fx.health(s, -15), fx.stress(s, 8), paren(`${Gn(s)}'s opinion +5`));
}

/** The scenes are told of Gaul. In a province of river, rock and sand there are no woods, no thatch and no turf (R571). */
const BARE = new Set(['aegyptus', 'africa', 'syria']);
const DRY: [RegExp, string][] = [
  [/At dawn the woods are full of men/g, 'At dawn the low ground all round you is full of men'], [/in a wooded defile/g, 'where the road goes down between two ridges'],
  [/melt into the forests/g, 'are gone into the empty country'], [/strip the thatch from the huts/g, 'strip the reed roofs from the huts'],
  [/a single row of turf/g, 'a single row of mud brick'], [/pull up grass from the ground/g, 'pull up what grass there is from the ground'],
];
for (const d of Object.values(EV)) {
  const land = (s: GameState, c: Ctx): string => String(warOf(s, c)?.province ?? s.player.staffPost?.province ?? s.player.command?.province ?? '');
  const say = (where: string, t: string): string => (BARE.has(where) ? DRY.reduce((x, [a, b]) => x.replace(a, b), t) : t);
  const text = d.text;
  d.text = (s, c) => say(land(s, c as Ctx), text(s, c));
  for (const o of d.options) { const did = o.effect; o.effect = (s, c) => { const where = land(s, c as Ctx), out = did(s, c); return typeof out === 'string' ? say(where, out) : out; }; }
}
Object.assign(EVENTS, EV);
