// The prodigy's path. A man of rare talent is noticed young, wins a crown before his beard, raises legions of his
// own in a crisis (Pompey at 23), is given a command before his age (Scipio at 25), takes a name from the land he
// conquered (Africanus, Macedonicus, Magnus), and has the people set aside the age laws for him. Every one of
// these makes enemies among the men who climbed the ladder rung by rung.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { giveCommand } from './military';
import { PROVINCES } from '../data/world';
import { chance } from './rng';
import { addOpinion, age, hasHeld, lawEnacted, log, ownTriumphs, player, shortName, stat, servedUnder, wearsPurple } from './util';
import { staffWord } from './station';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** His greater gift: arms or speech. */
export const talent = (s: GameState): number => Math.max(stat(player(s), 'martial'), stat(player(s), 'oratory'));
const isPrincepsNow = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId;
/** In Rome and his own master: no command, no service abroad, no exile. The doors below open in the Forum and on the
 *  Campus Martius, so a scene that waited while he sailed away (to Brutus in Macedonia, say) is dropped (`valid`). */
export const atLiberty = (s: GameState) => s.player.inRome && !s.player.command && !s.player.soldier && !player(s).exiled && !s.player.staffPost;
/** Free to take an army: no magistracy to serve out first (a quaestor or an aedile has his year). */
const mayCommand = (s: GameState) => atLiberty(s) && (!player(s).currentOffice || player(s).currentOffice === 'military_tribune');
const free = (s: GameState) => atLiberty(s) && !s.pending.some((e) => PRODIGY_EVENTS.includes(e.eventId));
const PRODIGY_EVENTS = ['prodigy_noticed', 'young_crown', 'private_legion', 'young_imperium', 'agnomen', 'dispensation'];
/** The nobilitas (ancestor masks: data in Family.prestige) of a house that raises legions or wins a command before its
 *  year: a plebeian noble house starts at 40, an old patrician house at 55. */
export const NOBLE_HOUSE = 40;

/** The greatest man of the day who is not of your house: a living consular, the most honoured. */
/** He has served under him, or stands at his heels already: such a man does not ask who the youth is. */
const knowsYou = (s: GameState, id: string): boolean => servedUnder(s, id) || s.sflags.tiroPatron === id || s.player.soldier?.patronId === id;
/** A consular to take notice of a gifted youth he does not know. */
export function greatMan(s: GameState): Person | undefined {
  return Object.values(s.people)
    .filter((p) => !knowsYou(s, p.id) && !wearsPurple(s, p) && p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.offices.some((o) => o.office === 'consul') && age(s, p) < 70)
    .sort((a, b) => b.dignitas - a.dignitas)[0];
}


/** One man has this war by a law of the people, and nobody else is looked for: Pompey has every shore of the sea under the
 *  Gabinian law (January 67 BC, Plutarch, Pompey 25-26), and the war with Pontus under the Manilian (66 BC, ibid. 30). */
function givenByLaw(s: GameState, name: string): boolean {
  if (name === 'Cilician pirates') return lawEnacted(s, 'lex_gabinia') || (s.year >= -67 && s.year < 0);
  return name === 'Pontic armies' && s.year >= -66 && s.year < 0;
}
/** A war Rome is losing: years old and getting nowhere, or a civil war. */
export function failingWar(s: GameState) {
  return s.world.wars.find((w) => !w.hist && !givenByLaw(s, w.name) && w.progress <= 20 && s.year - w.startedYear >= 2 && !!PROVINCES[w.province]);
}

/** The name the land you conquered gives you. */
const AGNOMEN: Record<string, string> = {
  africa: 'Africanus', numidia: 'Numidicus', macedonia: 'Macedonicus', achaea: 'Achaicus', asia: 'Asiaticus', creta: 'Creticus', cilicia: 'Isauricus',
  hispania_citerior: 'Hispanicus', hispania_ulterior: 'Hispanicus', gallia_transalpina: 'Allobrogicus', gallia_cisalpina: 'Gallicus', gallia: 'Gallicus', illyricum: 'Dalmaticus',
  syria: 'Parthicus', germania: 'Germanicus', britannia: 'Britannicus', sardinia: 'Sardus', sicilia: 'Siculus', pontus: 'Ponticus', aegyptus: 'Aegyptiacus', thracia: 'Thracicus',
};
export const agnomenFor = (s: GameState): string => (ownTriumphs(s) >= 2 && !s.flags.magnusRefused ? 'Magnus' : AGNOMEN[s.sflags.lastWarProv ?? ''] ?? 'Magnus');

/** Monthly: does the prodigy's path open a door this month? Each door opens at most once in a life. */
export function prodigyMonthly(s: GameState): void {
  if (s.gameOver || isPrincepsNow(s)) return;
  const pc = player(s);
  const a = age(s, pc);
  const t = talent(s);
  const once = (k: string) => s.flags[`pd_${k}_${pc.id}`] === undefined;
  const mark = (k: string) => { s.flags[`pd_${k}_${pc.id}`] = s.year; };
  const push = (id: string, ctx: Record<string, string | number> = {}) => { s.pending.push({ eventId: id, ctx }); mark(id); };
  if (s.pending.some((e) => PRODIGY_EVENTS.includes(e.eventId))) return;
  // the agnomen comes after a triumph, whoever you are
  if (ownTriumphs(s) > 0 && !s.sflags[`agnomen_${pc.id}`] && s.sflags.lastWarProv && once('agnomen')) return push('agnomen');
  if (!free(s)) {
    // a military tribune at war may win a crown
    if (pc.currentOffice === 'military_tribune' || s.player.staffPost) {
      const prov = s.player.staffPost?.province;
      const war = s.world.wars.find((w) => !prov || w.province === prov);
      if (war && stat(pc, 'martial') >= 12 && once('young_crown') && chance(s, 0.12)) push('young_crown', { war: war.name });
    }
    return;
  }
  const gm = greatMan(s);
  if (a >= 17 && a <= 27 && t >= 13 && gm && once('prodigy_noticed') && chance(s, 0.06)) return push('prodigy_noticed', { pid: gm.id, kind: stat(pc, 'martial') >= stat(pc, 'oratory') ? 'arms' : 'speech' });
  if (imperialNames(s)) return; // under the emperors there are no private armies and no laws for one man
  const war = mayCommand(s) ? failingWar(s) : undefined;
  const neverPraetor = !hasHeld(pc, 'praetor') && !hasHeld(pc, 'consul');
  // Only a great house raises legions or is handed a command before its year. Pompey had his father's veterans in
  // Picenum (Plutarch, Pompey 6), Crassus his own fortune and name (Plutarch, Crassus 6), and Scipio in 210 BC had
  // already been curule aedile (Livy 25.2, 26.18). A ranker who has just left the legion as first spear, or a new man
  // with money and nothing else, is not offered either. A senator of any house may be offered the people's command.
  const noble = (s.families[s.playerFamilyId]?.prestige ?? 0) >= NOBLE_HOUSE;
  if (war && noble && a >= 21 && a <= 34 && neverPraetor && stat(pc, 'martial') >= 14 && (s.player.clients >= 60 || s.player.money >= 150_000) && once('private_legion') && chance(s, 0.08)) return push('private_legion', { war: war.id });
  if (war && (noble || hasHeld(pc, 'quaestor')) && a >= 24 && a <= 37 && neverPraetor && stat(pc, 'martial') >= 15 && pc.dignitas >= 50 && once('young_imperium') && chance(s, 0.06)) return push('young_imperium', { war: war.id });
  if (a >= 30 && a < 41 && ownTriumphs(s) > 0 && s.player.popularity >= 45 && !hasHeld(pc, 'consul') && once('dispensation') && chance(s, 0.1)) return push('dispensation');
}


function warCommand(s: GameState, warId: string, legions: number, years: number, how: string): string {
  const war = s.world.wars.find((w) => w.id === warId);
  if (!war) return 'The war is over before you can reach it.';
  giveCommand(s, 'praetor', war.province, { legions, years, extraordinary: true });
  s.player.inRome = false;
  log(s, `${how} You take command against ${war.name} in ${PROVINCES[war.province].name}.`, 'war');
  return `${how} You command ${legions} legions against ${war.name} in ${PROVINCES[war.province].name}, for ${years} years`;
}

function crown(s: GameState, history: string, text: string, dig: number, pop: number): string {
  s.flags[`crown_${s.playerId}`] = 1;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} ${history}.`);
  return fx.join(text, fx.dignitas(s, dig), fx.popularity(s, pop), 'it helps you at every election (+4)');
}

const EV: Record<string, EventDef> = {
  prodigy_noticed: {
    id: 'prodigy_noticed', image: '🦅', title: (s, c) => `${shortName(s.people[String(c.pid)])} Notices You`,
    valid: (s, c) => atLiberty(s) && !!s.people[String(c.pid)]?.alive,
    text: (s, c) => { const g = s.people[String(c.pid)]; return c.kind === 'arms'
      ? `On the Campus Martius the young men of Rome ride, run, swim the Tiber in armour and fight with wooden swords. Today ${age(s, g) >= 60 ? 'an old man' : 'a man'} with two attendants stands at the rail watching one of them, and asks his name. It is ${shortName(g)}, who has been consul, and the one he is watching is you. Afterwards a freedman finds you: his master dines at the ninth hour, and you are expected.`
      : `You speak for a client in the Basilica, a small case about a boundary wall, and the crowd at the back grows as you go on. When you sit down, ${shortName(g)}, who has been consul and fills a bench just by sitting on it, sends his secretary across the floor: would the young man call on him tomorrow?`; },
    options: [
      { label: 'Become his man: go to dinner, and go where he sends you.', hint: () => 'His opinion +25; dignitas +6, influence +5; his name helps you at elections while he lives (+5); he will call in a favour one day', effect: (s, c) => { const g = s.people[String(c.pid)]; s.sflags.prodigyPatron = g.id; addOpinion(g, 25, 'He took you under his wing'); s.player.favours.push({ personId: g.id, dir: 'owed', year: s.year, reason: 'he raised you up when you were young' }); return fx.join(`${shortName(g)} talks to you for three hours about ${g.birthYear <= -210 ? 'Hannibal, ' : ''}the Senate, the men who sat in it when he was young, and what he would do again, and at the end says: "You will do."`, fx.dignitas(s, 6), fx.influence(s, 5), 'his opinion +25; his name will help you at elections'); } },
      { label: 'Thank him, and stay your own man.', hint: () => 'Dignitas +3; his opinion +5; you owe nothing', effect: (s, c) => { addOpinion(s.people[String(c.pid)], 5, 'A proud young man, but a talented one'); return fx.join('You dine with him, and are charming, and accept nothing. He laughs: "Your own man. Good. I was too."', fx.dignitas(s, 3)); } },
    ],
  },
  young_crown: {
    id: 'young_crown', image: '🌿', title: () => 'The Wall',
    // the storming happens where he serves: gone if he came home while it waited
    valid: (s) => !!s.player.staffPost || player(s).currentOffice === 'military_tribune',
    text: (s, c) => { const r = s.player.staffPost?.role; return `The army is storming a town of ${c.war}. Ladders go up; the first wave is thrown back, and a Roman citizen lies wounded under the wall with the enemy coming out to finish him. The men around you hesitate. You are ${r === 'legate' ? `the general's ${staffWord(s, r)}` : r === 'quaestor' ? 'the quaestor' : 'a military tribune'}, and ${age(s, player(s))} years old, and everyone is looking at you.`; },
    options: [
      { label: 'Go over the wall first.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 10))}: the corona muralis (dignitas +20, popularity +6, +4 at every election); otherwise a spear through the shoulder (health −20, dignitas +4)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 10)) ? crown(s, 'was first over the wall, and won the mural crown', 'You are on the wall before you have decided to be. The men come up behind you shouting your name, and the town falls by evening. The general crowns you before the army with the golden corona muralis: when you enter the theatre in Rome, people will stand', 20, 6) : fx.join('You are first up the ladder and first off it, with a spear through the shoulder. The men carry you back; the town falls a week later without you', fx.health(s, -20), fx.dignitas(s, 4))) },
      { label: 'Drag the wounded man back under your shield.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 7))}: the corona civica, the crown of oak for saving a citizen (dignitas +16, popularity +8, +4 at every election); otherwise you reach him too late`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 7)) ? crown(s, 'saved a citizen under the walls and won the civic crown', 'You get him back. The man you saved must by law crown you with oak, and does, weeping. Senators will rise when you enter', 16, 8) : 'You reach him too late. Nobody blames you; you blame yourself.') },
      { label: 'Hold your men back for the general\'s order.', hint: () => 'No risk', effect: () => 'The general orders a second wave an hour later. The town falls; the crown goes to a centurion.' },
    ],
  },
  private_legion: {
    id: 'private_legion', image: '⚔', title: () => 'Legions of Your Own',
    valid: (s, c) => mayCommand(s) && s.world.wars.some((w) => w.id === c.war),
    text: (s, c) => { const w = s.world.wars.find((x) => x.id === c.war)!; return `The war against ${w.name} has gone on for ${s.year - w.startedYear} years and Rome is losing it. The Senate has no general it trusts. Your father's veterans and your clients in the country towns send word: say the word, and they will march under your eagle.\n\nYou hold no office. You have never commanded more than a cohort. ${s.year >= -82 ? 'Pompey was twenty-three when he raised three legions in Picenum.' : 'No law gives a private man the right to raise soldiers, and no law has ever stopped a man who had them.'}`; },
    options: [
      { label: 'Raise three legions and offer them to the Republic.', blocked: (s) => (s.player.money < 60_000 ? 'You need 60,000 denarii for arms and pay.' : null), hint: () => '−60,000; a command of 3 legions for two years by special decree; dignitas +15, popularity +6; Optimates −10: they will never forgive it', effect: (s, c) => fx.join(fx.money(s, -60_000), warCommand(s, String(c.war), 3, 2, 'The Senate, with a sword at its throat, legalises your army.'), fx.dignitas(s, 15), fx.popularity(s, 6), fx.standing(s, 'optimates', -10)) },
      { label: 'Not yet. A Roman waits for his year.', hint: () => 'Dignitas +2; the chance will not come again', effect: (s) => fx.join('You thank them and send them home. Some of them will remember that you could have.', fx.dignitas(s, 2)) },
    ],
  },
  young_imperium: {
    id: 'young_imperium', image: '🦅', title: () => 'No One Else Will Go',
    valid: (s, c) => mayCommand(s) && s.world.wars.some((w) => w.id === c.war),
    text: (s, c) => { const w = s.world.wars.find((x) => x.id === c.war)!; return `The war against ${w.name} goes badly, and at the assembly to choose a commander no man of consular rank puts his name forward. Then someone calls yours. You are ${age(s, player(s))} and have held no office that carries imperium. The crowd takes it up. Scipio was twenty-five when the people gave him Spain.`; },
    options: [
      { label: 'Step forward and accept.', hint: () => 'A command of 2 legions for three years with proconsular power; dignitas +12; the senior men −1 opinion each, and Optimates −6', effect: (s, c) => fx.join(warCommand(s, String(c.war), 2, 3, 'The people give you proconsular imperium by a special law.'), fx.dignitas(s, 12), fx.standing(s, 'optimates', -6)) },
      { label: 'Decline: it is not your turn.', hint: () => 'Dignitas +3', effect: (s) => fx.join('An older man goes. The Senate notes your modesty; the people note your lack of nerve.', fx.dignitas(s, 3)) },
    ],
  },
  agnomen: {
    id: 'agnomen', image: '🏛', title: () => 'A Name Won in War',
    text: (s) => `After your triumph the soldiers, and then the city, begin to call you by a new name: ${agnomenFor(s)}. Your grandsons would carry it. The old houses say that a name like that belongs to a Scipio, and that a man who takes one forgets he is only a citizen.`,
    options: [
      { label: 'Take the name.', hint: (s) => `You are ${shortName(player(s))} ${agnomenFor(s)}; dignitas +10, popularity +4; Optimates −3`, effect: (s) => { const pc = player(s); const n = agnomenFor(s); s.sflags[`agnomen_${pc.id}`] = n; pc.cognomen = pc.cognomen ? `${pc.cognomen} ${n}` : n; s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(pc)} took the name ${n}.`); return fx.join(`From now on you are ${shortName(pc)}`, fx.dignitas(s, 10), fx.popularity(s, 4), fx.standing(s, 'optimates', -3)); } },
      { label: 'Refuse it, with a smile.', hint: () => 'Dignitas +5; Optimates +2', effect: (s) => { s.sflags[`agnomen_${s.playerId}`] = '-'; if (agnomenFor(s) === 'Magnus') s.flags.magnusRefused = 1; return fx.join('"My name is enough." Even your enemies like that.', fx.dignitas(s, 5), fx.standing(s, 'optimates', 2)); } },
    ],
  },
  dispensation: {
    id: 'dispensation', image: '📜', title: () => 'Exempt from the Laws',
    // the bill is voted in the Forum: gone if he left Rome (or was exiled) while it waited
    valid: (s) => atLiberty(s),
    text: (s) => `A tribune puts a bill to the people: that you, ${shortName(player(s))}, may stand for the consulship though you have not reached the lawful age${hasHeld(player(s), 'praetor') ? '' : ' nor held the praetorship'}. The Forum is packed with your veterans. ${s.year >= -69 ? 'It happened for Scipio Aemilianus and it happened for Pompey; the Senate says that is exactly the problem.' : s.year >= -146 ? 'It happened for Scipio Aemilianus; the Senate says that is exactly the problem.' : 'The older senators say that if the rule bends for you it will bend for every man with soldiers at his back.'}`,
    options: [
      { label: 'Let the bill go forward.', hint: () => 'You may stand for praetor and consul eight years early, and for consul without the praetorship; popularity +4; Optimates −8; your enemies will say you think yourself above the law', effect: (s) => { s.flags[`dispensation_${s.playerId}`] = s.year; return fx.join('The tribes vote it in a morning. The age laws no longer bind you', fx.popularity(s, 4), fx.standing(s, 'optimates', -8)); } },
      { label: 'Ask the tribune to withdraw it.', hint: () => 'Dignitas +6; Optimates +4', effect: (s) => fx.join('"I will be consul in my year, or not at all." The old men in the Curia are impressed despite themselves.', fx.dignitas(s, 6), fx.standing(s, 'optimates', 4)) },
    ],
  },
};
Object.assign(EVENTS, EV);

