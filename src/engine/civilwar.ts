// Civil war beyond the battlefield: defections bought and sold, towns that must choose, neutrals
// squeezed by both sides — and after victory, proscription or clemency.
import type { GameState, Person } from './types';
import { tooYoung } from './heirAge';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, log, player, shortName } from './util';
import { killPerson } from './family';
import * as fx from './effects';
import { told, tellIndex } from './told';
import { dynastCivilHint, dynastCivilWar } from './dynastState';
import { imperialNames } from './factionNames';
import { rebelProvinces } from './timeline';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** +1 when progress favours the player's side */
const mySign = (s: GameState) => (s.sflags.cwSide === 'rebel' ? 1 : s.sflags.cwSide === 'loyalist' ? -1 : 0);
const push = (s: GameState, d: number) => { s.flags.cwProgress = (s.flags.cwProgress ?? 0) + d * mySign(s); return `(War ${d >= 0 ? 'in your favour' : 'against you'} ${Math.abs(d)})`; };

/** The towns that had to choose in each age's civil war: Sulla's (Praeneste, Norba), Caesar's (Corfinium, Ariminum),
 *  the Perusine war, the year of the four emperors (Cremona, Narnia) and the wars of the third century (Aquileia). */
/** How a legion is offered for sale. */
const DEFECTORS = [
  'A legate of the other side sends a freedman by night: his legion will come over to you, for a price, and his debts paid.',
  'A pedlar with a tray of lamps asks to see you alone. He is a centurion. His legion has had no pay since the spring, he says, and its commander would sooner be owed money by you than by the other side.',
  'A letter is found in a loaf from the sutlers. It is not signed, but it names a legion, a crossroads and a sum, and the hand is one you know from the Senate.',
  'Your outposts bring in a tribune who rode at them with his sword held out by the blade. His general is tired of losing friends, he says. Six thousand men will change their standards for you, and the price is written on the inside of his belt.',
  'An old friend of your house, now a legate on the other side, asks to meet you between the lines to talk of burying the dead. When the dead have been settled he looks at his hands, and says what his legion would cost.',
  'A woman comes to your tent with a ring you gave her husband years ago. He commands a legion across the river. He will bring it over, she says, if his debts are paid and his name is kept off your lists.',
];

/** Those of them that need a camp and an outpost: only for a man with an army of his own. */
const IN_CAMP = new Set([3, 4, 5]);
const offersTo = (s: GameState): number[] => DEFECTORS.map((_l, i) => i).filter((i) => !!s.player.command || !IN_CAMP.has(i));

/** What a legion costs, and the months between two of them for sale. */
const LEGION_PRICE = 120_000, SALE_GAP = 12;
/** Who is asked to buy a legion: a man with an army of his own, the man on the throne, or a senator at large who has the
 *  money and can pay for his side. Not a volunteer in another man's camp, with nine hundred denarii (cycle 6). */
export const soldTo = (s: GameState): boolean => (s.player.command?.legions ?? 0) > 0 || s.princepsId === s.playerId
  || (player(s).senator && !player(s).exiled && s.player.money >= LEGION_PRICE);

export function cwTowns(year: number): string[] {
  if (year < -70) return ['Praeneste', 'Norba', 'Capua', 'Volaterrae', 'Aesernia'];
  if (year < -45) return ['Ariminum', 'Corfinium', 'Brundisium', 'Arretium', 'Auximum', 'Iguvium'];
  if (year < 0) return ['Perusia', 'Sentinum', 'Nursia', 'Mutina'];
  if (year < 100) return ['Cremona', 'Placentia', 'Ticinum', 'Narnia', 'Interamna'];
  return ['Aquileia', 'Ravenna', 'Verona', 'Mediolanum', 'Cremona'];
}

// ————— the men it was not theirs to choose (Round 503) —————
// A soldier in the ranks did not choose his side in a civil war: his legion did, as its general chose. Galba's legion in
// Spain hailed him with its general in April AD 68 (Suetonius, Galba 10; Plutarch, Galba 5); the army in Judaea swore
// to Galba, then to Otho, then to Vitellius, as each was proclaimed, before it hailed Vespasian (Josephus, Jewish War
// 4.498; Tacitus, Histories 2.1, 2.73–74, 2.79). And the new master's anger fell on men of rank: Galba put to death
// Cingonius Varro, consul-elect, and Petronius Turpilianus, a consular, and spared the rest (Tacitus, Histories 1.6). So
// a soldier's side is his legion's, and what he does in the first hour is only his own part in it; and a man under 25 or
// outside the Senate is neither relegated nor fined when his side loses, nor made rich when it wins: a small mark either
// way (engine/eraEvents.ts civil_war, npc_princeps, republic_saved). Before, a recruit in Syria was relegated to an island
// for four years in AD 68, and a sixteen-year-old in the ranks was given 50,000 denarii for "choosing the winning side".

/** The small mark a man beneath the victor's notice takes from a civil war's end, and the age he is spared below. */
export const SPARED = { age: 25, winDig: 3, winOpinion: 20, loseDig: -3, loseOpinion: -10 } as const;

/** A man the victor of a civil war neither punishes nor rewards beyond a small mark: under 25, or not of the Senate, or
 *  in the ranks. Read-only. */
export function beneathNotice(s: GameState): boolean {
  const pc = player(s);
  return !!s.player.soldier || !pc || age(s, pc) < SPARED.age || !pc.senator;
}
/** Why, in a word for the scene: "a man of your years", "a man outside the Senate". */
export const beneathWhy = (s: GameState): string => {
  const pc = player(s);
  return pc && age(s, pc) < SPARED.age ? 'a man of your years' : 'a man outside the Senate';
};

/** The Caesar whose land the soldier's camp is in while Constantine is master of the West, or marching to be: Licinius on the
 *  Danube from November 308 to the peace of 1 March 317 (Thrace and lower Moesia to 324), and in the East Maximinus from 310
 *  to the summer of 313, then Licinius until September 324. That legion swears to its own emperor and not to the winner at
 *  Rome (Origo Constantini 13-29; Zosimus 2.17-28). Undefined anywhere else. Read-only. */
export function campCaesar(s: GameState): 'Licinius' | 'Maximinus' | undefined {
  const sol = s.player.soldier; if (!sol) return undefined;
  const t = s.year * 12 + s.month, at = (y: number, m: number) => y * 12 + m;
  if (t < at(308, 10) || t >= at(324, 8)) return undefined;
  const west = s.people[s.era === 'civil_war' ? s.sflags.cwRebel ?? '' : s.princepsId ?? ''];
  if (west?.hist !== 'constantine') return undefined;
  const own = Object.values(s.people).find((p) => p.hist === 'licinius');
  if (own && (!own.alive || own.id === s.princepsId)) return undefined;
  if (['pannonia', 'dacia', 'macedonia'].includes(sol.province)) return t < at(317, 2) ? 'Licinius' : undefined;
  if (sol.province === 'moesia') return 'Licinius';
  if (['asia', 'syria', 'cilicia', 'aegyptus'].includes(sol.province)) return t < at(313, 7) ? 'Maximinus' : 'Licinius';
  return undefined;
}
/** The camp's land passes from one of them to another: told once, the month it happens. */
export function campCaesarMonthly(s: GameState): void {
  const sol = s.player.soldier, now = campCaesar(s), was = s.sflags.campCaesar;
  if (!sol) { delete s.sflags.campCaesar; return; }
  if (now) s.sflags.campCaesar = `${sol.province}:${now}`; else delete s.sflags.campCaesar;
  if (!was?.startsWith(`${sol.province}:`)) return;
  const old = was.slice(sol.province.length + 1);
  if (now === old) return;
  if (now) log(s, `Maximinus is dead at Tarsus, and the East has a new master. Your legion swears to ${now}, and you swear with it.`, 'politics');
  else if (s.princepsId && s.people[s.princepsId]?.hist === 'constantine') log(s, s.year >= 324
    ? 'Licinius has laid down the purple at Nicomedia. Your legion takes his name off the standards and swears to Constantine, and you swear with it.'
    : 'There is peace between the two emperors, and this side of the river goes to Constantine under it. Your legion takes Licinius\' name off the standards and swears to the new one, and you swear with it.', 'politics');
}

/** The side a soldier in the ranks is on: his legion's. The rebel's where the rebel governs his province or raised his
 *  standard there; with those who hold Rome in Italy; anywhere else the legion waits on the news and swears to the
 *  winner ('neutral'). Undefined for a man not in the ranks. Read-only. */
export function legionSide(s: GameState): 'rebel' | 'loyalist' | 'neutral' | undefined {
  const sol = s.player.soldier;
  if (!sol) return undefined;
  // the rising came to his own province and he answered it there (engine/eraEvents.ts tl_rising, R526)
  const own = s.sflags.tl_side;
  if (own === 'rebel' || own === 'loyalist' || own === 'neutral') return own;
  if (rebelProvinces(s, s.sflags.cwRebel ?? '').includes(sol.province)) return 'rebel';
  return sol.province === 'italia' ? 'loyalist' : 'neutral'; // under another Caesar (campCaesar) it takes no part, and swears to nobody new
}

/** The men who hold Rome against the march, as a scene names them: the emperor by name, else the consuls (or, under
 *  the emperors, "the men who hold Rome"). */
function holders(s: GameState): string {
  const pr = s.princepsId && s.princepsId !== s.sflags.cwRebel ? s.people[s.princepsId] : undefined;
  if (pr?.alive) return shortName(pr);
  return imperialNames(s) ? 'the men who hold Rome' : 'the consuls';
}

export function civilWarMonthly(s: GameState): void {
  // a bid for the purple has its own scenes (engine/purple.ts): no war-progress events beside them
  if (s.era !== 'civil_war' || s.sflags.purple || s.pending.some((e) => e.eventId.startsWith('cw_'))) return;
  // a man in the ranks is pressed by no side's agents and sold no legion: his legion has chosen (Round 503)
  if (s.player.soldier) return;
  // nor a boy at the head of his house: no agent presses him and no legate sells him a legion (R528)
  if (tooYoung(s)) return;
  const side = s.sflags.cwSide;
  // no man is pressed before he has answered the war's first hour (eraEvents.ts civil_war): before, the agents came the
  // same month, while he was still undecided, and the scene was shown after he had chosen
  if (side === 'undecided') return;
  if (side === 'neutral') {
    if (chance(s, 0.08)) s.pending.push({ eventId: 'cw_pressure', ctx: {} });
    return;
  }
  if (chance(s, 0.07)) {
    const staff = (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.opinion < 20);
    const losing = (s.flags.cwProgress ?? 0) * mySign(s) < -20;
    if (staff.length && losing && chance(s, 0.5)) s.pending.push({ eventId: 'cw_legate_wavers', ctx: { pid: pick(s, staff).id } });
    else if (!player(s).exiled && soldTo(s) && s.stats.monthsPlayed - (s.flags.cwSoldAt ?? -SALE_GAP) >= SALE_GAP) {
      s.flags.cwSoldAt = s.stats.monthsPlayed;
      s.pending.push({ eventId: 'cw_defector', ctx: { say: tellIndex(s, 'cwDefector', offersTo(s)) } });
    }
  } else if (chance(s, 0.05)) {
    // a town on your line of march needs an army of yours on the march (consultant review 28)
    const town = pick(s, cwTowns(s.year));
    if (s.player.command) s.pending.push({ eventId: 'cw_town', ctx: { town } });
  }
}

/** The man you fought for: he did not fight against you, whatever he thinks of you. */
const yourChief = (s: GameState, p: Person): boolean => p.id === s.princepsId || (s.sflags.cwSide === 'rebel' && p.id === s.sflags.cwRebel);
/** The senators who fought against the winner. */
function vanquished(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.alive && p.senator && p.id !== s.playerId && !yourChief(s, p) && p.familyId !== s.playerFamilyId && p.opinion < 0)
    .sort((a, b) => a.opinion - b.opinion).slice(0, 6);
}

const CW_EVENTS: Record<string, EventDef> = {
  cw_defector: {
    id: 'cw_defector', image: '🤝', title: () => 'A Legion for Sale',
    text: (s, c) => told('', DEFECTORS, 1 + (offersTo(s).includes(Number(c.say ?? 0)) ? Number(c.say ?? 0) : 0)), // an army given up since the offer was queued
    valid: (s) => s.era === 'civil_war' && !s.player.soldier && !player(s).exiled && !tooYoung(s), // no legate sells his legion to a man in the ranks (Round 503), or to a boy (R528)
    options: [
      { label: 'Pay him.', hint: () => '−120,000 · war +12', blocked: (s) => (s.player.money < LEGION_PRICE ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -LEGION_PRICE), s.player.command ? 'The legion marches into your camp with its eagle.' : 'The money goes out under a load of oil jars. Before the month is over the legion has changed its standards, and the men who lead your side have been told whom to thank.', push(s, 12)) },
      { label: 'Promise him everything after the victory.', hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: he believes you (war +8); otherwise the legion stays where it is`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'intrigue', 8)) ? fx.join('He believes you.', push(s, 8)) : 'He wanted gold, not promises. The legion stays where it is.') },
      { label: 'Refuse: a man who betrays once will betray twice.', hint: () => 'Dignitas +3', effect: (s) => fx.dignitas(s, 3) },
    ],
  },
  cw_legate_wavers: {
    id: 'cw_legate_wavers', image: '🗡', title: (s, c) => `${shortName(s.people[String(c.pid)])} Wavers`,
    text: (s, c) => `Your legate ${shortName(s.people[String(c.pid)])} has been writing to the enemy. The war is going badly, and he is thinking of his own neck.`,
    valid: (s, c) => s.era === 'civil_war' && !!s.people[String(c.pid)]?.alive,
    options: [
      { label: 'Confront him and appeal to his honour.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: he swears himself to you again (his opinion +20); otherwise he rides off to the enemy (war −10, his opinion −30)`, effect: (s, c) => {
        const p = s.people[String(c.pid)];
        if (fx.roll(s, fx.checkChance(s, 'oratory', 8))) { addOpinion(p, 20); return `${shortName(p)} weeps and swears himself to you again.`; }
        const cmd = s.player.command;
        if (cmd) cmd.staff = (cmd.staff ?? []).filter((x) => x !== p.id);
        addOpinion(p, -30);
        return fx.join(`${shortName(p)} rides off to the enemy with his cohorts.`, push(s, -10));
      } },
      { label: 'Have him arrested.', hint: () => 'Loyalty −5; his house −20', effect: (s, c) => { const cmd = s.player.command; if (cmd) { cmd.staff = (cmd.staff ?? []).filter((x) => x !== String(c.pid)); cmd.loyalty = clamp(cmd.loyalty - 5, 0, 100); } addRelation(s, s.people[String(c.pid)].familyId, -20); return 'He goes to Rome in chains. His house will not forget.'; } },
      { label: 'Let him go, and save your breath.', hint: () => 'War −6', effect: (s) => push(s, -6) },
    ],
  },
  cw_town: {
    id: 'cw_town', image: '🏰', title: (_s, c) => `${c.town} Shuts Its Gates`,
    text: (_s, c) => `The council of ${c.town} has closed its gates against both armies and says it will wait to see who wins. It sits on your line of march.`,
    valid: (s) => s.era === 'civil_war' && !!s.player.command,
    options: [
      { label: 'Storm it as a warning to others.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 7))}: the town falls and others open their gates (war +8, popularity −3); otherwise the assault fails (war −5)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 7)) ? fx.join('The town falls; others open their gates in a hurry.', fx.popularity(s, -3), push(s, 8)) : fx.join('The assault fails under the walls.', push(s, -5))) },
      { label: 'Offer the town your protection.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 7))}: the gates open and the town feeds your men (dignitas +5, war +5); otherwise they keep the gates shut`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? fx.join('The gates open, and the town feeds your men.', fx.dignitas(s, 5), push(s, 5)) : 'They thank you politely and keep the gates shut.') },
      { label: 'March round it.', hint: () => 'Nothing', effect: () => 'You lose a few days.' },
    ],
  },
  cw_pressure: {
    id: 'cw_pressure', image: '⚖', title: () => 'No Neutrals',
    text: (s) => `Agents of both ${shortName(s.people[s.sflags.cwRebel])} and ${holders(s)} ${s.player.inRome ? 'visit your house' : 'come to you where you are'}. "He who is not with us," says one, "is against us." The other only ${s.player.inRome ? 'looks at your strongroom' : 'asks what your strongroom at home holds'}.`,
    // only a man who has sat the war out is pressed, and the scene asks again when it is shown (Round 503): one who has
    // chosen a side since it was queued, or gone into the ranks, is not asked to choose again
    valid: (s) => s.era === 'civil_war' && s.sflags.cwSide === 'neutral' && !s.player.soldier,
    options: [
      { label: 'Declare for the Senate.', labelFn: (s) => (imperialNames(s) ? `Declare for ${holders(s)}.` : 'Declare for the Senate.'), hint: (s) => `Optimates +8; ${shortName(s.people[s.sflags.cwRebel])} −30${dynastCivilHint(s, 'loyalist')}`, effect: (s) => { const dl = dynastCivilWar(s, 'loyalist'); s.sflags.cwSide = 'loyalist'; addOpinion(s.people[s.sflags.cwRebel], -30); return fx.join(imperialNames(s) ? `Your name goes on the list of those who are for ${holders(s)}. That night there is a mark in chalk on your door, and you do not know which side made it` : '', fx.standing(s, 'optimates', 8), dl); } },
      { label: `Declare for the march on Rome.`, hint: (s) => `Optimates −10; populares +5; ${shortName(s.people[s.sflags.cwRebel])} +30${dynastCivilHint(s, 'rebel')}`, effect: (s) => { const dl = dynastCivilWar(s, 'rebel'); s.sflags.cwSide = 'rebel'; addOpinion(s.people[s.sflags.cwRebel], 30); return fx.join(fx.standing(s, 'optimates', -10), fx.standing(s, 'populares', 5), dl); } },
      { label: 'Pay both, and stay home.', hint: () => '−10% of your money', effect: (s) => fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.1)) },
    ],
  },
  proscriptions: {
    id: 'proscriptions', image: '📜', title: () => 'The Lists',
    text: (s) => `Victory. Now the question every victor in a civil war must answer: what to do with the men who fought against you? Your friends are drawing up lists. ${vanquished(s).length} leading senators are within your reach.`,
    options: [
      { label: 'Post the lists: proscribe your enemies.', hint: (s) => `${vanquished(s).length} men die; a quarter of each house's wealth is yours; their houses −60; optimates −20; stress +8; stability −6; the Senate's favour −15`, effect: (s) => {
        const vs = vanquished(s);
        let take = 0;
        for (const p of vs) { const f = s.families[p.familyId]; const t = Math.round(f.wealth * 0.25); f.wealth -= t; take += t; addRelation(s, p.familyId, -60); killPerson(s, p, ', proscribed'); }
        s.world.stability = clamp(s.world.stability - 6, 0, 100);
        if (s.flags.senateFavour !== undefined) s.flags.senateFavour = clamp(s.flags.senateFavour - 15, 0, 100);
        return fx.join(`${vs.length} men die; their estates are sold at auction to your friends.`, fx.money(s, take), fx.standing(s, 'optimates', -20), fx.stress(s, 8), '(Stability −6)');
      } },
      { label: 'Clemency: pardon them all.', hint: (s) => `Dignitas +30; optimates +8; ${vanquished(s).length} pardoned men +25 each; the Senate's favour +10; pardoned men may plot`, effect: (s) => {
        for (const p of vanquished(s)) addOpinion(p, 25);
        s.flags.clemency = 1;
        if (s.flags.senateFavour !== undefined) s.flags.senateFavour = clamp(s.flags.senateFavour + 10, 0, 100);
        return fx.join('You raise your enemies from their knees. Rome marvels.', fx.dignitas(s, 30), fx.standing(s, 'optimates', 8));
      } },
      { label: 'Punish only the ringleaders.', hint: (s) => { const vs = vanquished(s).slice(0, 2); return `${vs.length ? `${vs.map((p) => shortName(p)).join(' and ')} executed (their houses −40); ` : ''}dignitas +8`; }, effect: (s) => {
        const vs = vanquished(s).slice(0, 2);
        for (const p of vs) { addRelation(s, p.familyId, -40); killPerson(s, p, ', executed after the civil war'); }
        return fx.join(`${vs.map((p) => shortName(p)).join(' and ') || 'No one'} pay${vs.length === 1 ? 's' : ''} with their lives; the rest are spared.`, fx.dignitas(s, 8));
      } },
    ],
  },
};

Object.assign(EVENTS, CW_EVENTS);
