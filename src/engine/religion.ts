import { addBond } from './bonds';
// The gods of Rome. Religion here is politics and texture, as it was for a Roman senator: the peace
// with the gods (pax deorum) is a public matter the Senate must keep; priesthoods are offices held for
// life with real powers (an augur can stop an assembly); a general takes the auspices and vows temples;
// the household keeps its festivals; private men seek salvation in the mysteries. Under the Principate
// come the emperor's cult and, slowly, the Christians.
import { priestBonus } from './education';
import { isWard } from './childState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, clamp, pick, rand, randInt } from './rng';
import { addOpinion, addRelation, age, houseHasMasks, log, player, rankOf, shortName, stat, gentes, vary } from './util';
import { absMonth } from './courts';
import { playerDies } from './family';
import { PROVINCES } from '../data/world';
import { CULTS, COLLEGES, christianShare, collegeOf, collegeTitle, isChristian, sibylKeepers, rel, type College } from './religionState';
import { GROWTH, christianStatus, readmit, readmitHint } from './faithState';
import * as fx from './effects';

const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);

export function pietas(s: GameState, d: number): string {
  const r = rel(s);
  const before = r.pietas;
  r.pietas = clamp(r.pietas + d, 0, 100);
  const got = Math.round(r.pietas - before);
  return got ? `Pietas ${got > 0 ? '+' : ''}${got}` : '';
}
export function pax(s: GameState, d: number): string {
  const r = rel(s);
  const before = r.pax;
  r.pax = clamp(r.pax + d, 0, 100);
  const got = Math.round(r.pax - before);
  return got ? `Peace with the gods ${got > 0 ? '+' : ''}${got}` : '';
}

const PRODIGIES = [
  'Lightning has struck the temple of Jupiter on the Capitol and melted the hand of the god\'s statue.',
  'At Reate a mule has foaled. In Picenum it rained blood for two days.',
  'The sacred shields of Mars in the Regia were heard to clash in the night.',
  'A wolf ran through the city at dawn and escaped by the Esquiline gate.',
  'Statues of the gods in the Forum were seen to sweat. A child was born at Frusino with the head of an elephant.',
  'Three suns were seen in the sky over Ariminum. Swarms of bees settled on the standards in the camp of a legion.',
  'The earth opened at Privernum. A cow spoke in the market of Arretium, people swear.',
];
const GODS = ['Jupiter Stator', 'Mars Gradivus', 'Bellona', 'Fortuna Huiusce Diei', 'Hercules Victor', 'Victoria', 'Juno Sospita'];

/** what an initiation looks like, so the result says what you joined */
const INITIATION: Record<string, string> = {
  bacchus: 'By torchlight in a grove outside the city you are initiated into the Bacchic mysteries: wine, drums, and a secret you swear never to tell.',
  isis: 'Shaven priests in white linen lead you through ten days of fasting to the night of initiation in the temple of Isis. You come out a new man, they say.',
  magna_mater: 'You join the brotherhood of the Great Mother, and walk in her procession at the Megalesia.',
  mithras: 'In a cave lit by lamps, under the image of the god slaying the bull, you are made a Raven, the first of the seven grades of Mithras.',
};

// ————————————————— Monthly —————————————————

export function religionMonthly(s: GameState): void {
  const r = rel(s);
  const pc = player(s);
  // the peace with the gods drifts back toward an uneasy calm; a just Pontifex Maximus keeps it
  r.pax = clamp(r.pax + (55 - r.pax) * 0.02 + (pc.currentOffice === 'pontifex_maximus' || !!s.magistrates.pontifex_maximus?.includes(pc.id) ? 0.4 : 0), 0, 100);
  // piety fades unless renewed
  r.pietas = clamp(r.pietas - 0.35, 0, 100);
  // the Church grows about 3.4% a year, faster or slower with the law (history's curve when nothing changes)
  if ((s.era === 'principate' || s.era === 'civil_war') && s.year >= 33) {
    if (r.christians <= 0) r.christians = christianShare(s.year);
    const st = christianStatus(s);
    // an emperor's favour brings converts of convenience on top: office-seekers, courtiers, whole households
    r.christians = Math.min(92, r.christians * Math.pow(1 + 0.034 * GROWTH[st], 1 / 12) + (st === 3 ? 0.06 : st === 4 ? 0.2 : 0) / 12);
  }
  if (r.pietas < 15 && !isChristian(s)) r.pietas = 15; // a baseline of household rites

  // prodigies
  if (absMonth(s) - r.prodigyAt >= 4 && chance(s, 0.035 + (r.pax < 40 ? 0.03 : 0))) {
    r.prodigyAt = absMonth(s);
    const text = pick(s, PRODIGIES);
    if (pc.senator && s.player.inRome && !pending(s, 'prodigy')) s.pending.push({ eventId: 'prodigy', ctx: { text } });
    else {
      log(s, `PRODIGIES: ${text} The Senate orders sacrifices to expiate them.`, 'event');
      r.pax = clamp(r.pax - 3, 0, 100);
    }
  }
  // the gods' anger shows
  if (r.pax < 25 && chance(s, 0.04) && !pending(s, 'pestilence')) s.pending.push({ eventId: 'pestilence', ctx: {} });

  // festivals of the year
  const a = age(s, pc);
  // quiet months passed at your focus (engine/passtime.ts) skip them
  const quiet = s.player.quietUntil !== undefined && absMonth(s) < s.player.quietUntil;
  if (!s.player.soldier && !s.gameOver && s.player.inRome && !quiet && !isWard(s)) {
    // this runs before the calendar turns, and the festival is shown in the month that begins (Lupercalia in February...)
    if (s.month === 0 && !isChristian(s) && !s.pending.some((e) => e.eventId === 'parentalia_friends') && chance(s, 0.4)) s.pending.push({ eventId: a >= 16 && a <= 30 ? 'fest_lupercalia' : 'fest_parentalia', ctx: {} }); // the Luperci are young men, not boys
    if (s.month === 10 && chance(s, 0.4)) s.pending.push({ eventId: 'fest_saturnalia', ctx: {} });
    if (s.month === 2 && s.year >= -204 && chance(s, 0.3)) s.pending.push({ eventId: 'fest_megalesia', ctx: {} });
  }
  // a vowed temple falls due
  if (r.vow?.won && r.vow.dueBy !== undefined && absMonth(s) >= r.vow.dueBy && !pending(s, 'vow_due')) s.pending.push({ eventId: 'vow_due', ctx: { late: 1 } });

  // cult crises
  if (r.cults.includes('bacchus') && s.year >= -186 && s.year <= -185 && !s.flags.bacchanaliaHit) { s.flags.bacchanaliaHit = 1; s.pending.push({ eventId: 'bacchanalia', ctx: {} }); }
  if (r.cults.includes('isis') && s.year >= -58 && s.year <= -48 && !s.flags.isisHit && chance(s, 0.08)) { s.flags.isisHit = 1; s.pending.push({ eventId: 'isis_banned', ctx: {} }); }

  // the Principate: the emperor's cult and the deified dead
  if (s.era === 'principate' && s.princepsId) {
    if (r.lastPrinceps && r.lastPrinceps !== s.princepsId) {
      const dead = s.people[r.lastPrinceps];
      if (dead && !dead.alive && dead.id !== s.playerId && pc.senator && !pending(s, 'deification')) s.pending.push({ eventId: 'deification', ctx: { pid: dead.id } });
    }
    r.lastPrinceps = s.princepsId;
    if (s.month === 11 && s.princepsId !== s.playerId && rankOf(s, pc) >= 1 && (s.year + 1) % 3 === 0 && !s.player.soldier && !isWard(s) && christianStatus(s) < 3) s.pending.push({ eventId: 'imperial_vows', ctx: {} }); // a Christian emperor's vows are prayers in church, not sacrifice; a boy makes none // December's hook: shown on the 3rd of January
  } else r.lastPrinceps = undefined;

  // Christians in the Empire
  if (r.christians > 0 && s.era === 'principate') {
    const cmd = s.player.command;
    const east = cmd && ['asia', 'syria', 'cilicia', 'aegyptus', 'macedonia', 'africa'].includes(cmd.province);
    // once the Church is tolerated (311) no governor hears charges of being a Christian, and no informer denounces one
    const hunted = christianStatus(s) < 2;
    if (hunted && east && chance(s, 0.02 + r.christians / 200) && !s.flags.plinyAt && !pending(s, 'christians_accused')) { s.flags.plinyAt = s.year; s.pending.push({ eventId: 'christians_accused', ctx: { province: cmd.province } }); }
    if (!isChristian(s) && !s.flags.christianHouse && chance(s, 0.002 + r.christians / 3000)) { s.flags.christianHouse = 1; s.pending.push({ eventId: 'christian_household', ctx: {} }); }
    if (hunted && isChristian(s) && chance(s, 0.006 * (s.flags.persecution ? 4 : 1) * (rankOf(s, pc) >= 3 ? 2 : 1)) && !pending(s, 'christian_denounced')) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
  }
}

// ————————————————— Events —————————————————

const EV: Record<string, EventDef> = {
  prodigy: {
    id: 'prodigy', image: '⚡', title: () => 'Prodigies Reported to the Senate',
    text: (s, c) => `The consul reads the list to the Senate: ${c.text}\n\nThe peace between Rome and her gods (${Math.round(rel(s).pax)}) is a matter of state. The pontiffs propose a full expiation: forty days of sacrifices, a lectisternium, a public supplication. The treasury would bear it.${collegeOf(s) === 'xvvir' ? `\n\nAs one of ${sibylKeepers(s.year).few}, you could propose that the Sibylline Books be consulted, and read the oracle yourself.` : ''}`,
    options: [
      { label: 'Speak for the full expiation.', hint: () => 'Treasury −300,000; peace with the gods +12; pietas +4; optimates +2', effect: (s) => { s.world.treasury -= 300_000; return fx.join('Treasury −300,000', pax(s, 12), pietas(s, 4), fx.standing(s, 'optimates', 2)); } },
      { label: 'A modest sacrifice will do.', hint: () => 'Treasury −60,000; peace with the gods +4', effect: (s) => { s.world.treasury -= 60_000; return fx.join('Treasury −60,000', pax(s, 4)); } },
      {
        label: 'Consult the Sibylline Books, and read them yourself.', hint: (s) => `${sibylKeepers(s.year).member}s only. Peace with the gods +8; influence +8; pietas +3; for six months you may produce an oracle on any motion (The Gods actions)`, blocked: (s) => (collegeOf(s) === 'xvvir' ? null : `Only one of ${sibylKeepers(s.year).few} may open the Books.`),
        effect: (s) => { s.flags.sibylAt = absMonth(s); return fx.join(pax(s, 8), fx.influence(s, 8), pietas(s, 3), 'The Books say what Rome needs to hear, in verses only you can construe'); },
      },
      { label: 'Call it superstition for old women.', hint: (s) => (player(s).traits.includes('cynical') ? 'Peace with the gods −6; pietas −8; the populares like plain speaking' : 'Peace with the gods −6; pietas −10'), effect: (s) => fx.join(pax(s, -6), pietas(s, player(s).traits.includes('cynical') ? -8 : -10), fx.standing(s, 'populares', 1)) },
    ],
  },
  pestilence: {
    id: 'pestilence', image: '☠', title: () => 'Pestilence',
    text: (s) => `A sickness is in the city. The pyres burn day and night on the Esquiline; the courts are closed; men say the gods have turned their faces from Rome (peace with the gods ${Math.round(rel(s).pax)}).`,
    options: [
      { label: 'Flee to the country with your household.', hint: () => 'Safe; popularity −3, stress +5', effect: (s) => fx.join(fx.popularity(s, -3), fx.stress(s, 5)) },
      { label: 'Stay, pay for physicians and sacrifices for your district.', hint: () => '−3,000 denarii; popularity +5; pietas +5; peace with the gods +3; 25%: you fall ill (health −20)', effect: (s) => { const parts = [fx.money(s, -3000), fx.popularity(s, 5), pietas(s, 5), pax(s, 3)]; if (rand(s) < 0.25) parts.push(fx.health(s, -20)); return fx.join(...parts); } },
      { label: 'Call for a dictator to drive the nail into the temple wall, as in the old days.', hint: () => 'Peace with the gods +10; pietas +3; stability +2', effect: (s) => { s.world.stability = clamp(s.world.stability + 2, 0, 100); return fx.join(pax(s, 10), pietas(s, 3), 'Stability +2'); } },
    ],
  },
  fest_lupercalia: {
    id: 'fest_lupercalia', image: '🐺', title: () => 'The Lupercalia',
    text: (s) => `The fifteenth of February. At the cave below the Palatine where the she-wolf nursed the twins, goats and a dog are sacrificed, and young men of good family, naked but for goatskins, run round the hill striking everyone they meet with strips of hide. Women hold out their hands: a blow brings children.${vary(s, ['', ' This year the crowd is thick, and the runners are in a mood to use their whips.', ' Rain this year: the runners are muddy to the knees, and nobody minds.', ' A consul\'s son is among the runners, which brings out half the Senate to watch.'])} You have been asked to run.`,
    options: [
      { label: 'Run with the Luperci.', hint: () => 'Popularity +4; pietas +3; stress −5', effect: (s) => fx.join(fx.popularity(s, 4), pietas(s, 3), fx.stress(s, -5)) },
      { label: 'Watch from the steps with your friends.', hint: () => 'Influence +2; stress −3', effect: (s) => fx.join(fx.influence(s, 2), fx.stress(s, -3)) },
    ],
  },
  fest_parentalia: {
    id: 'fest_parentalia', image: '🕯', title: () => 'The Parentalia',
    text: (s) => `Nine days in February belong to the dead. The temples are shut, no marriages are made, and every family goes out to its tombs along the roads with wine, milk, bread and violets.${houseHasMasks(s) ? ` The masks of the ${gentes(s.families[s.playerFamilyId].nomen)} look down from the atrium.` : ''}${vary(s, ['', player(s).motherId && s.people[player(s).motherId!]?.alive ? ' Your mother reminds you which tombs were neglected last year.' : ' You find your mother\'s tomb swept, and fresh violets on it: an old nurse of the house has been before you.', ' On the Appian Way the road is crowded with families and their baskets, and the beggars do well.', ' An old freedman of the house has walked in from the country to pour milk on your grandfather\'s tomb.'])}`,
    options: [
      { label: 'Honour the ancestors with a family feast at the tombs.', hint: () => '−300 denarii; pietas +5; prestige of the house +1', blocked: (s) => (s.player.money < 300 ? 'You need 300 denarii.' : null), effect: (s) => { s.families[s.playerFamilyId].prestige += 1; return fx.join(fx.money(s, -300), pietas(s, 5), 'Prestige of the house +1'); } },
      { label: 'Leave a cake and violets, and get back to work.', hint: () => 'Pietas +1', effect: (s) => pietas(s, 1) || 'The dead are content, more or less.' },
    ],
  },
  fest_saturnalia: {
    id: 'fest_saturnalia', image: '🎲', title: () => 'Io Saturnalia!',
    text: (s) => `December, and the best of days. The schools and courts close, the togas come off, everyone wears the felt cap of a freed slave, dice are legal, and masters serve their slaves at table. ${vary(s, ['A king of misrule is chosen by lot in every house.', 'In your house the lot for king of misrule falls on the kitchen boy, who orders you to sing.', 'The streets are loud with "Io Saturnalia!" all night, and the shops sell wax candles and little clay dolls for gifts.', 'Friends send you gifts: candles, a book of verses, a pair of figs wrapped in gold leaf. You owe as many in return.'])}`,
    options: [
      { label: 'Throw open your house: feast your clients and your household.', hint: () => '−1,500 denarii; clients +6; stress −12; your household\'s loyalty +5', blocked: (s) => (s.player.money < 1500 ? 'You need 1,500 denarii.' : null), effect: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 5); return fx.join(fx.money(s, -1500), fx.clients(s, 6), fx.stress(s, -12), (s.player.household ?? []).length ? 'your household\'s loyalty +5' : ''); } },
      { label: 'Gamble through the holiday.', hint: () => '50%: +1,000; 50%: −1,000; stress −8 either way', blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii to stake.' : null), effect: (s) => fx.join(fx.money(s, rand(s) < 0.5 ? 1000 : -1000), fx.stress(s, -8)) },
      { label: 'Retire to your study, away from the noise.', hint: () => 'Learning +1; stress −4', effect: (s) => fx.join(fx.improve(s, 'learning'), fx.stress(s, -4)) },
    ],
  },
  fest_megalesia: {
    id: 'fest_megalesia', image: '🥁', title: () => 'The Megalesia',
    text: (s) => `April, and the Great Mother's week. Her eunuch priests dance through the streets to drums and cymbals, the noble houses give dinners for one another, and there are plays in front of her temple on the Palatine.${vary(s, ['', ' This year the aediles have put on a new comedy, and the whole city is quoting it.', ' The Phrygian priests cut their arms in the procession, and the blood spatters the front rows.'])}`,
    options: [
      { label: 'Give the customary dinner for your friends.', hint: () => '−800 denarii; influence +4; pietas +1', blocked: (s) => (s.player.money < 800 ? 'You need 800 denarii.' : null), effect: (s) => fx.join(fx.money(s, -800), fx.influence(s, 4), pietas(s, 1)) },
      { label: 'Go to the plays.', hint: () => 'Popularity +1; stress −5', effect: (s) => fx.join(fx.popularity(s, 1), fx.stress(s, -5)) },
    ],
  },
  chickens: {
    id: 'chickens', image: '🐔', title: () => 'The Sacred Chickens Will Not Eat',
    text: () => 'At dawn before the battle the keeper of the sacred chickens opens their cage and scatters the grain. They will not eat. They will not even come out. The men are watching. Every soldier knows what it means.',
    options: [
      { label: 'Wait for better omens.', hint: () => 'No battle bonus; your men approve your piety (loyalty +3)', effect: (s) => { if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + 3, 0, 100); return fx.join(pietas(s, 3), 'Loyalty +3'); } },
      { label: 'Fight anyway.', hint: () => 'Battle odds −5% for two months; pietas −4', effect: (s) => { rel(s).auspices = { at: absMonth(s), good: false }; return fx.join(pietas(s, -4), 'You will fight against the auspices'); } },
      {
        label: '"If they will not eat, let them drink." Throw them in the sea.', hint: () => 'No penalty in battle; peace with the gods −8, pietas −12. If you then lose a battle, Rome will blame you (dignitas −25)',
        effect: (s) => { rel(s).auspices = undefined; s.flags.drownedChickens = absMonth(s); return fx.join(pax(s, -8), pietas(s, -12), 'The men laugh, nervously'); },
      },
    ],
  },
  vow_due: {
    id: 'vow_due', image: '🏛', title: () => 'Your Vow Falls Due',
    text: (s, c) => { const v = rel(s).vow!; return `In the battle line you vowed a temple to ${v.god} if Rome won. Rome won. The god has kept his side of the bargain; the priests ask, politely${Number(c.late) ? ' and now less politely' : ''}, when you will keep yours. A temple costs ${v.cost.toLocaleString()} denarii.`; },
    options: [
      {
        label: 'Build the temple, in your name.', hint: (s) => `−${rel(s).vow!.cost.toLocaleString()} denarii; dignitas +25; pietas +15; peace with the gods +5`, blocked: (s) => (s.player.money < (rel(s).vow?.cost ?? 0) ? 'You cannot afford it yet.' : null),
        effect: (s) => { const v = rel(s).vow!; rel(s).vow = undefined; delete s.flags.vowDelays; s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} dedicated a temple to ${v.god}, vowed in battle.`); return fx.join(fx.money(s, -v.cost), fx.dignitas(s, 25), pietas(s, 15), pax(s, 5)); },
      },
      { label: 'Ask for more time.', hint: (s) => `A year more; pietas −3 (${2 - (s.flags.vowDelays ?? 0)} delay${2 - (s.flags.vowDelays ?? 0) === 1 ? '' : 's'} left)`, blocked: (s) => ((s.flags.vowDelays ?? 0) >= 2 ? 'The priests will wait no longer.' : null), effect: (s) => { const v = rel(s).vow!; v.dueBy = absMonth(s) + 12; s.flags.vowDelays = (s.flags.vowDelays ?? 0) + 1; return pietas(s, -3) || 'A year more.'; } },
      { label: 'Forget the vow.', hint: () => 'Pietas −25; peace with the gods −8; dignitas −10. Rome remembers men who cheat the gods', effect: (s) => { rel(s).vow = undefined; delete s.flags.vowDelays; return fx.join(pietas(s, -25), pax(s, -8), fx.dignitas(s, -10)); } },
    ],
  },
  bacchanalia: {
    id: 'bacchanalia', image: '🍇', title: () => 'The Bacchanalia Scandal',
    text: () => 'A freedwoman has told the consul everything about the night rites of Bacchus: the oaths, the crimes said to be committed in the dark, the thousands sworn in. The Senate has decreed that the cult be hunted down across Italy. Lists are being drawn up. Your name is known to the priestess.',
    options: [
      { label: 'Denounce the cult first, and name others.', hint: () => 'Safe; your fellow initiates are ruined; pietas +5; stress +10', effect: (s) => { const r = rel(s); r.cults = r.cults.filter((x) => x !== 'bacchus'); return fx.join(pietas(s, 5), fx.stress(s, 10), fx.standing(s, 'optimates', 4), fx.popularity(s, -3)); } },
      { label: 'Burn your tokens and keep silent.', hint: (s) => `${pct(0.55 + stat(player(s), 'intrigue') * 0.02)}: no one names you; otherwise dignitas −30 and a heavy fine (−${Math.round(Math.max(2000, s.player.money * 0.2)).toLocaleString()} denarii)`, effect: (s) => { const r = rel(s); r.cults = r.cults.filter((x) => x !== 'bacchus'); if (rand(s) < 0.55 + stat(player(s), 'intrigue') * 0.02) return 'No one names you.'; return fx.join(fx.dignitas(s, -30), fx.money(s, -Math.round(Math.max(2000, s.player.money * 0.2))), 'Named before the consul'); } },
    ],
  },
  isis_banned: {
    id: 'isis_banned', image: '𓋹', title: () => 'The Altars of Isis Torn Down',
    text: () => 'The Senate has ordered the altars of Isis on the Capitol destroyed. No workman would touch them; the consul took an axe to the temple door himself. Those known to be her devotees are being watched.',
    options: [
      { label: 'Keep your devotion private.', hint: () => 'Stress +4', effect: (s) => fx.stress(s, 4) },
      { label: 'Speak in the goddess\'s defence.', hint: () => 'Populares +4; optimates −5', effect: (s) => fx.join(fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -5)) },
    ],
  },
  imperial_vows: {
    id: 'imperial_vows', image: '🏺', title: () => 'Vows for the Emperor\'s Safety',
    valid: (s) => !isWard(s),
    text: (s) => `The third of January: across the Empire, magistrates, priests and soldiers renew their vows to the gods for the safety of ${s.princepsId ? shortName(s.people[s.princepsId]) : 'the Princeps'}, and pour incense before his image. Who attends, and who is generous, is noted.${isChristian(s) ? '\n\nYou are a Christian. You cannot burn incense to his genius.' : ''}`,
    options: [
      { label: 'Sacrifice generously and be seen to do it.', hint: () => '−1,000 denarii; his opinion +5; pietas +3', blocked: (s) => (isChristian(s) ? 'Your faith forbids it.' : null), effect: (s) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; if (pr) addOpinion(pr, 5); return fx.join(fx.money(s, -1000), pietas(s, 3), 'The Princeps\' opinion +5'); } },
      { label: 'Attend, as everyone does.', hint: () => 'Nothing', blocked: (s) => (isChristian(s) ? 'Your faith forbids it.' : null), effect: () => 'You pour the incense with the rest.' },
      { label: 'Find a reason to be away from Rome.', hint: (s) => `His opinion −4; ${isChristian(s) ? '30%' : '10%'}: an informer notices`, effect: (s) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; if (pr) addOpinion(pr, -4); if (rand(s) < (isChristian(s) ? 0.3 : 0.1)) { s.pending.push({ eventId: isChristian(s) ? 'christian_denounced' : 'court_suspicion', ctx: {} }); return 'The Princeps\' opinion −4. Someone noticed.'; } return 'The Princeps\' opinion −4.'; } },
    ],
  },
  deification: {
    id: 'deification', image: '🦅', title: () => 'Shall He Be a God?',
    text: (s, c) => { const d = s.people[String(c.pid)]; return `${shortName(d)} is dead, and the Senate must decide what he was. His successor wants him declared a god, Divus, with a temple and a priest of his own. Some senators remember things about him that gods should not have done. Others propose that his memory be damned, his name chiselled off every monument.`; },
    options: [
      { label: 'Vote him among the gods.', hint: () => 'The new Princeps\' opinion +8; pietas +2', effect: (s, c) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; if (pr) addOpinion(pr, 8); log(s, `The Senate declares ${shortName(s.people[String(c.pid)])} a god.`, 'politics'); return fx.join(pietas(s, 2), 'The Princeps\' opinion +8'); } },
      { label: 'Abstain, and say nothing.', hint: () => 'Nothing', effect: () => 'The vote passes without you.' },
      { label: 'Move that his memory be damned.', hint: (s, c) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; const kin = pr && pr.familyId === s.people[String(c.pid)].familyId; return kin ? 'He was the new Princeps\' own kin: his opinion −30. Traditionalists +6' : 'The new Princeps\' opinion −5 (he may agree in private); Traditionalists +6'; }, effect: (s, c) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; const kin = pr && pr.familyId === s.people[String(c.pid)].familyId; if (pr) addOpinion(pr, kin ? -30 : -5); return fx.join(fx.standing(s, 'optimates', 6), kin ? 'The Princeps\' opinion −30' : 'The Princeps\' opinion −5'); } },
    ],
  },
  christians_accused: {
    id: 'christians_accused', image: '✝', title: () => 'Christians Before Your Tribunal',
    text: (_s, c) => `In ${PROVINCES[String(c.province)].name}, an anonymous pamphlet has been nailed up naming dozens of people as Christians: tradesmen, slaves, two of the town council, and a widow of good family. The temple priests say the sacrifices go unbought and the gods are neglected. The law is unclear. Those who admit it and persist are, in principle, to be executed for their obstinacy.`,
    options: [
      { label: 'Follow the emperor\'s line: do not hunt them; punish only those accused openly who refuse to sacrifice.', hint: () => 'Provincial stability; pietas +2; some executions', effect: (s) => fx.join(pietas(s, 2), fx.dignitas(s, 2), 'A few die. Most sacrifice and go home. The pamphlet is ignored.') },
      { label: 'Make an example of them.', hint: () => 'Pietas +5 with the temples; the Christians remember you; 20%: riots in the city (your legions\' loyalty −5, if you hold a command)', effect: (s) => { s.flags.persecutor = 1; const parts = [pietas(s, 5)]; if (rand(s) < 0.2 && s.player.command) { s.player.command.loyalty = clamp(s.player.command.loyalty - 5, 0, 100); parts.push('Riots: loyalty −5'); } return fx.join(...parts, 'The arena has its victims.'); } },
      { label: 'Throw out anonymous accusations: they have no place in our age.', hint: () => 'Pietas −2; a reputation for justice (dignitas +4)', effect: (s) => fx.join(pietas(s, -2), fx.dignitas(s, 4)) },
    ],
  },
  christian_household: {
    id: 'christian_household', image: '🕊', title: () => 'A Christian in Your House',
    text: (s) => { const sp = player(s).spouseId ? s.people[player(s).spouseId!] : undefined; return `${sp ? `Your wife, ${sp.nomen},` : 'Your steward, a freedman you trust with everything,'} has begun to slip out before dawn on certain days, and no longer joins the household at the shrine of the Lares. When you ask, the answer is honest: ${sp ? 'she has' : 'he has'} become a Christian.`; },
    options: [
      { label: 'Tolerate it quietly.', hint: () => '15%: the household is talked about (dignitas −5)', effect: (s) => (rand(s) < 0.15 ? fx.dignitas(s, -5) : 'The house keeps its secret.') },
      { label: 'Forbid it.', hint: () => 'Pietas +2; stress +5', effect: (s) => fx.join(pietas(s, 2), fx.stress(s, 5)) },
      { label: 'Ask to hear what these people believe.', hint: () => 'Learning; a door opens (you may join the Christians later)', effect: (s) => { s.flags.heardGospel = 1; return fx.join(fx.improve(s, 'learning'), 'You listen through a long evening.'); } },
    ],
  },
  christian_denounced: {
    id: 'christian_denounced', image: '⚖', title: () => 'Denounced as a Christian',
    valid: (s) => isChristian(s) && christianStatus(s) < 2,
    text: () => 'An informer has laid a charge: you are a Christian. You are summoned before the magistrate, who is not a cruel man. He has an altar and a pinch of incense ready. Sacrifice to the gods and the emperor\'s genius, curse Christ, and you go free. Many have.',
    options: [
      { label: 'Burn the incense. God will understand, or will not.', hint: () => 'You go free and leave the Church; stress +20', effect: (s) => { const r = rel(s); r.cults = r.cults.filter((x) => x !== 'christ'); return fx.join(fx.stress(s, 20), 'You are free. The brethren will not look at you.'); } },
      { label: 'Buy off the informer and the magistrate\'s clerks.', hint: (s) => `−${Math.max(5000, Math.round(s.player.money * 0.25)).toLocaleString()} denarii; 70%: the charge is dropped, otherwise you must choose again`, effect: (s) => { const cost = Math.max(5000, Math.round(s.player.money * 0.25)); const parts = [fx.money(s, -cost)]; if (rand(s) < 0.7) return fx.join(...parts, 'The charge is dropped.'); s.pending.unshift({ eventId: 'christian_denounced', ctx: {} }); return fx.join(...parts, 'The magistrate is not for sale.'); } },
      { label: 'Flee to a distant province.', hint: () => 'Five years in exile; you lose your office; dignitas −40', effect: (s) => { const pc = player(s); pc.exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 5; delete pc.currentOffice; return fx.join(fx.dignitas(s, -40), 'You slip away by night with your family.'); } },
      { label: '"Christianus sum." Confess, and die.', hint: () => 'You will be executed. Your heir inherits; the Church will remember you as a martyr', effect: (s) => { s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} died a martyr for the Christian faith.`); playerDies(s, 'a martyr for the faith of Christ'); return 'You are led away.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————————————————— Actions —————————————————

const sacrificeCost = (s: GameState) => Math.min(3000, 150 + Math.round(Math.max(0, s.player.money) * 0.01));
const notChristian = (s: GameState) => (isChristian(s) ? 'Your faith forbids sacrifice.' : null);
const inRome = (s: GameState) => (s.player.inRome ? null : 'You must be in Rome.');

ACTIONS.push(
  {
    id: 'sacrifice', name: 'Sacrifice at the Temples', category: 'religion',
    desc: 'A white bull to Jupiter on the Capitol, incense for the Lares at home, a lamb at the shrine of your family\'s god. Piety fades if it is not renewed, and Rome notices who keeps the old ways. Costs a share of your wealth.',
    visible: (s) => !isChristian(s) && !s.player.soldier,
    cost: sacrificeCost,
    blocked: (s) => notChristian(s) ?? notInRome(s) ?? (s.player.money < sacrificeCost(s) ? 'You cannot afford the victims.' : null),
    run: (s) => fx.join(fx.money(s, -sacrificeCost(s)), pietas(s, 8), pax(s, 0.6), fx.stress(s, player(s).traits.includes('pious') ? -8 : -3)),
  },
  {
    id: 'consult_haruspex', name: 'Consult a Haruspex', category: 'religion',
    desc: 'An Etruscan diviner reads the liver of a sheep for the year ahead. Good omens are worth votes; bad ones are best kept quiet, and can be sacrificed away.',
    visible: (s) => !isChristian(s) && !s.player.soldier,
    cost: () => 400,
    blocked: (s) => notChristian(s) ?? (rel(s).omen?.year === s.year ? 'You already know this year\'s omens.' : s.player.money < 400 ? 'You need 400 denarii.' : null),
    odds: (s) => clamp(0.55 + rel(s).pietas / 400, 0.4, 0.8),
    run: (s) => {
      const good = rand(s) < clamp(0.55 + rel(s).pietas / 400, 0.4, 0.8);
      rel(s).omen = { year: s.year, good };
      return fx.join(fx.money(s, -400), good ? 'The liver is perfect: favourable omens for the year (+3 in elections)' : 'The liver is diseased at the head: dark omens for the year (−3 in elections, unless you sacrifice them away)');
    },
  },
  {
    id: 'seek_priesthood', name: 'Seek a Priesthood', category: 'religion',
    desc: 'Win co-optation into one of the great colleges of priests: a seat for life, dignitas, and a power to use in politics.',
    visible: (s) => player(s).senator && !collegeOf(s) && !isChristian(s),
    blocked: (s) => inRome(s) ?? (s.flags.devotusVivit ? 'You devoted yourself to the gods below and lived: you may never sacrifice for Rome again.' : player(s).dignitas < 60 ? 'Requires 60 Dignitas.' : null),
    arg: { kind: 'route', label: 'Which college?', options: (s) => (Object.keys(COLLEGES) as College[]).map((c) => ({ value: c, label: collegeTitle(s.year, c).name, detail: `${COLLEGES[c].power}${priestSponsor(s) ? ` ${shortName(priestSponsor(s)!)} will nominate you (+8%), and you will owe him.` : ' No friend in the Senate thinks well enough of you to nominate you (opinion 30).'}` })) },
    odds: (s, arg) => priestOdds(s, (arg as College) ?? 'pontifex'),
    run: (s, arg) => {
      const c = ((arg as College) ?? 'pontifex');
      const sp = priestSponsor(s);
      if (rand(s) < priestOdds(s, c)) {
        if (sp) addBond(s, 'gratia', sp.id, 'he nominated you to the college');
        return fx.join(`The ${collegeTitle(s.year, c).name} co-opts you`, sp ? `${shortName(sp)} put your name forward, and you owe him for it (gratia)` : '', fx.addTrait(s, c), fx.dignitas(s, 15), pietas(s, 10));
      }
      return fx.join('The college chooses another man', fx.stress(s, 3));
    },
  },
  {
    id: 'watch_skies', name: 'Watch the Skies', category: 'religion',
    desc: 'As an augur, announce that you are watching the heavens for omens. No assembly may vote while an augur reports unfavourable signs: the law before the people lapses. Legal, sacred, and infuriating to its proposer.',
    visible: (s) => collegeOf(s) === 'augur',
    blocked: (s) => {
      const m = s.senate.motion;
      if (!m || m.kind === 'decree' || !m.lawId) return 'There is no law before the assemblies.';
      if (m.vetoed) return 'The motion is already blocked.';
      if (m.proposerId === s.playerId) return 'It is your own law.';
      if (absMonth(s) - (s.flags.skiesAt ?? -1e6) < 12) return 'Twice in a year and no one will believe your omens.';
      return null;
    },
    run: (s) => {
      const m = s.senate.motion!;
      m.vetoed = true;
      s.flags.skiesAt = absMonth(s);
      const prop = s.people[m.proposerId];
      if (prop) { addRelation(s, prop.familyId, -15); addOpinion(prop, -20); }
      return fx.join(`"Alio die!" You report lightning in the west: "${m.title}" cannot be voted on`, prop ? `The ${gentes(s.families[prop.familyId].nomen)}: relation −15` : '', fx.standing(s, 'optimates', 3), fx.popularity(s, -3), pietas(s, -2));
    },
  },
  {
    id: 'pontifical_ruling', name: 'Rule on Sacred Law', category: 'religion',
    desc: 'The pontiffs decide on adoptions, wills, burials and whether a house\'s land is consecrated. A favourable ruling for a great family puts it in your debt.',
    visible: (s) => collegeOf(s) === 'pontifex' || player(s).currentOffice === 'pontifex_maximus' || !!s.magistrates.pontifex_maximus?.includes(s.playerId),
    blocked: (s) => (absMonth(s) - (s.flags.rulingAt ?? -1e6) < 12 ? 'The college sits on such matters once a year.' : null),
    arg: { kind: 'family', label: 'Which house brings a case?', options: (s) => Object.values(s.families).filter((f) => !f.isPlayer && f.prestige >= 25).sort((a, b) => b.prestige - a.prestige).slice(0, 12).map((f) => ({ value: f.id, label: `${f.nomen}${f.cognomen ? ' ' + f.cognomen : ''}`, detail: `relation ${Math.round(f.relation)}` })) },
    run: (s, arg) => {
      const f = arg ? s.families[arg] : undefined;
      if (!f) return 'No case.';
      s.flags.rulingAt = absMonth(s);
      addRelation(s, f.id, 15);
      return fx.join(`You rule for the ${gentes(f.nomen)} on a disputed adoption`, `The ${gentes(f.nomen)}: relation +15`, fx.influence(s, 5), fx.dignitas(s, 2));
    },
  },
  {
    id: 'sibylline_oracle', name: 'Produce an Oracle', category: 'religion',
    desc: 'After a prodigy, the keepers of the Books consult the Sibylline Books. The verses are obscure; you decide what they mean. Swing the Senate for or against the motion before it.',
    visible: (s) => collegeOf(s) === 'xvvir',
    blocked: (s) => (!s.senate.motion ? 'There is no motion before the Senate.' : absMonth(s) - rel(s).prodigyAt > 6 && absMonth(s) - (s.flags.sibylAt ?? -1e6) > 6 ? 'The Books are opened only after a prodigy (within six months).' : absMonth(s) - (s.flags.oracleAt ?? -1e6) < 12 ? 'You produced an oracle this year already.' : null),
    arg: { kind: 'route', label: 'What do the Books say?', options: () => [{ value: 'for', label: 'The gods favour the motion' }, { value: 'against', label: 'The gods forbid it' }] },
    run: (s, arg) => {
      const m = s.senate.motion!;
      const d = arg === 'against' ? -0.1 : 0.1;
      for (const k of Object.keys(m.support) as (keyof typeof m.support)[]) m.support[k] = clamp(m.support[k] + d, 0, 1);
      s.flags.oracleAt = absMonth(s);
      return fx.join(`The Books are read: the gods ${arg === 'against' ? 'forbid' : 'favour'} "${m.title}". Support in every bloc ${arg === 'against' ? '−10' : '+10'} points`, pietas(s, -1));
    },
  },
  {
    id: 'sacred_feast', name: 'Lay the Feast of Jupiter', category: 'religion',
    desc: 'At the Roman and Plebeian Games the epulones lay a banquet for Jupiter, Juno and Minerva on the Capitol, and feast the Senate. You may add to it from your own purse.',
    visible: (s) => collegeOf(s) === 'epulo',
    blocked: (s) => (s.month !== 8 && s.month !== 10 ? 'Only at the Ludi Romani (September) or Plebeii (November).' : s.player.money < 3000 ? 'You need 3,000 denarii.' : (s.flags.feastYear ?? -1e6) === s.year * 12 + s.month ? 'Done this festival.' : null),
    run: (s) => { s.flags.feastYear = s.year * 12 + s.month; return fx.join(fx.money(s, -3000), fx.popularity(s, 6), fx.influence(s, 4), pietas(s, 4)); },
  },
  {
    id: 'take_auspices', name: 'Take the Auspices', category: 'command',
    desc: 'Before battle, a general watches the sacred chickens feed. If they eat greedily, the gods approve: the men fight with a will. If they refuse, every soldier knows.',
    visible: (s) => !!s.player.command?.war && !isChristian(s),
    blocked: (s) => (rel(s).auspices && absMonth(s) - rel(s).auspices!.at <= 2 ? 'You have taken the auspices for this campaign.' : null),
    odds: (s) => clamp(0.6 + rel(s).pietas / 300, 0.5, 0.9),
    run: (s) => {
      if (rand(s) < clamp(0.6 + rel(s).pietas / 300, 0.5, 0.9)) { rel(s).auspices = { at: absMonth(s), good: true }; return 'The chickens fall on the grain, scattering it from their beaks: the best of omens. Battle odds +6% for two months.'; }
      s.pending.push({ eventId: 'chickens', ctx: {} });
      return 'The keeper opens the cage. Nothing comes out.';
    },
  },
  {
    id: 'vow_temple', name: 'Vow a Temple', category: 'command',
    desc: 'Promise a god a temple in Rome if he gives you victory in this war. The men fight better under a general with a god in his debt (+4% battle odds), and pietas +4. Then you must pay: the god is chosen by lot, the temple 40,000 to 100,000 denarii.',
    visible: (s) => !!s.player.command?.war && !isChristian(s),
    blocked: (s) => (rel(s).vow ? `You have already vowed a temple to ${rel(s).vow!.god}.` : null),
    run: (s) => {
      const god = pick(s, GODS);
      const cost = 40_000 + randInt(s, 0, 6) * 10_000;
      rel(s).vow = { god, cost, at: absMonth(s) };
      return fx.join(`Before the army you vow a temple to ${god}, costing ${cost.toLocaleString()} denarii, if Rome wins this war`, pietas(s, 4), 'Battle odds +4% until the war ends');
    },
  },
  {
    id: 'join_cult', name: 'Seek Initiation', category: 'religion',
    desc: 'The public gods keep Rome safe; the mysteries promise something for you. Each cult brings comfort and friends, and risks of its own.',
    visible: (s) => !s.player.soldier && availableCults(s).length > 0,
    arg: { kind: 'route', label: 'Which mysteries?', options: (s) => availableCults(s).map((c) => ({ value: c.id, label: c.name, detail: c.id === 'christ' && s.flags.lapsed ? `${readmitHint(s)}.` : `${c.desc} Risk: ${c.risk}`, disabled: c.id === 'christ' && !s.flags.heardGospel && rel(s).christians < 2 ? 'You know no Christians who would trust you yet.' : undefined })) },
    run: (s, arg) => {
      const c = CULTS[arg ?? ''];
      if (!c) return 'Nothing happens.';
      const r = rel(s);
      r.cults.push(c.id);
      s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was initiated into ${c.name.toLowerCase()}.`);
      if (c.id === 'christ') {
        // not yet baptised: first the catechumenate, then the font at Easter
        r.cults = r.cults.filter((x) => x !== 'christ');
        s.player.houseHistory.pop();
        // baptised once and lapsed: not a catechumen again, but readmitted after penance
        if (s.flags.lapsed) { readmit(s); return fx.join('Through Lent you stand at the church door in sackcloth among the penitents, and at Easter the bishop gives you back communion', fx.stress(s, 10), fx.dignitas(s, -5)); }
        s.flags.heardGospel = 1; s.flags.catechumen = 1; s.flags.instruction = 0;
        return fx.join('A priest signs your forehead with the cross and enrols you among the catechumens', 'Attend instruction (Actions → The Gods); you can be baptised at the Easter vigil after four lessons');
      }
      const rite = INITIATION[c.id] ?? `You are initiated into ${c.name.toLowerCase()}.`;
      if (c.id === 'bacchus') return fx.join(rite, fx.stress(s, -15), fx.popularity(s, 3), fx.standing(s, 'optimates', -2));
      if (c.id === 'isis') return fx.join(rite, fx.stress(s, -15), fx.health(s, 5), pietas(s, 3));
      if (c.id === 'magna_mater') return fx.join(rite, pietas(s, 6), fx.influence(s, 3));
      return fx.join(rite, fx.stress(s, -10), pietas(s, 3));
    },
  },
  {
    id: 'mithraeum', name: 'Rites in the Mithraeum', category: 'camp',
    desc: 'Descend with your brothers into the cave of the bull-slayer. The mysteries of Mithras bind soldiers of every rank: a raven may sit beside a centurion.',
    visible: (s) => !!s.player.soldier && s.year >= 70,
    blocked: (s) => (s.player.soldier && absMonth(s) - (s.flags.mithrasAt ?? -1e6) < 3 ? 'The rites come round every few months.' : null),
    run: (s) => {
      const sol = s.player.soldier!;
      const r = rel(s);
      s.flags.mithrasAt = absMonth(s);
      const first = !r.cults.includes('mithras');
      if (first) r.cults.push('mithras');
      sol.bond = clamp(sol.bond + 6, 0, 100);
      sol.regard = clamp(sol.regard + 3, 0, 100);
      const grades = ['Raven', 'Bridegroom', 'Soldier', 'Lion', 'Persian', 'Courier of the Sun', 'Father'];
      return fx.join(first ? 'You are initiated as a Raven of Mithras' : `You keep the rites as a ${grades[Math.min(6, sol.rank + 1)]}`, 'Bond +6', 'Officers\' regard +3', fx.stress(s, -6));
    },
  },
);

/** A friend in the Senate who will nominate you to the college: the senator who thinks best of you, if he thinks well enough (opinion 30+). */
export function priestSponsor(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= 30)
    .sort((a, b) => b.opinion - a.opinion)[0];
}
function priestOdds(s: GameState, c: College): number {
  const pc = player(s);
  const base = 0.1 + pc.dignitas / 600 + stat(pc, 'learning') * 0.02 + (pc.traits.includes('pious') ? 0.15 : 0) + s.families[s.playerFamilyId].prestige / 400 + rel(s).pietas / 400;
  const mod = c === 'pontifex' ? -0.05 : c === 'augur' ? -0.05 : c === 'epulo' ? 0.1 : 0;
  return clamp(base + mod + priestBonus(s) + (priestSponsor(s) ? 0.08 : 0), 0.05, 0.85);
}

function availableCults(s: GameState) {
  const r = rel(s);
  return Object.values(CULTS).filter((c) => !c.soldier && s.year >= c.from && (c.to === undefined || s.year <= c.to) && !r.cults.includes(c.id) && !isChristian(s) && !(c.id === 'christ' && s.flags.catechumen) && (!c.empire || s.era === 'principate' || s.year > 0));
}

