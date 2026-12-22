// A year abroad on a governor's staff (or with the legions as military tribune): its own work and its own
// troubles. Rome's actions are closed while you are away (actions.ts notInRome); these open instead.
import { entryMonth } from './romanYear';
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS } from './actions';
import { clamp, pick, rand, randInt } from './rng';
import { addOpinion, age, gentes, player, shortName } from './util';
import { taxFarmers } from './factionNames';
import { PROVINCES } from '../data/world';
import { provState } from './provstate';
import { joinStaff } from './provinces';
import { tribuneChoiceCtx } from './season';
import * as fx from './effects';
import { crossingHint } from './praedones';
import { heldByRising } from './provstate';
import { monthsSinceToga } from './station';

const provName = (id: string) => PROVINCES[id]?.name ?? id;
const onPost = (s: GameState) => !!s.player.staffPost && player(s).alive;
/** ...in a province: Italy has no governor and no tax-farmers for its cities to complain of. */
const abroadOnPost = (s: GameState) => onPost(s) && s.player.staffPost!.province !== 'italia';
const atWar = (s: GameState) => !!s.player.staffPost && s.world.wars.some((w) => w.province === s.player.staffPost!.province);
const gov = (s: GameState) => (s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined);
/** He is in the province to fall ill in it: Vespasian left Judaea for Syria and Egypt when his men hailed him in July 69
 *  (Tacitus, Histories 2.79-82, 3.48); a man kept under guard is handed no province. */
const govThere = (s: GameState): boolean => !heldByRising(s) && !(gov(s)?.hist === 'vespasian' && (s.year > 69 || (s.year === 69 && s.month >= 6)));
const govName = (s: GameState) => { const g = gov(s); return g && g.id !== s.playerId ? shortName(g) : 'the governor'; };
const here = (s: GameState) => provName(s.player.staffPost?.province ?? '');
/** Where the ambush on a staff officer's road comes (post_ambush): every one ends with men in the way and the road home behind. */
const AMBUSH_OPENINGS: Opening[] = [
  { text: (s) => `Riding between two towns of ${here(s)} with a dozen horsemen, you are caught in a wooded defile. Stones come down from above, then men with spears.` },
  { text: (s) => `Your escort is watering the horses at a ford in ${here(s)} when the reeds on the far bank stand up and become men with spears and slings, and more of them wade out between you and the road ahead.` },
  { text: (s) => `A shepherd on the road in ${here(s)} swore the pass was clear. Halfway up it a tree comes down across the track ahead of your dozen horsemen, and the slopes fill with men.` },
  { text: (s) => `The road through the hills of ${here(s)} narrows between two crags, and your guide has fallen behind. A whistle, and armed men step out on the track ahead of your horsemen.` },
  { ok: atWar, text: (s) => `Enemy raiders are loose behind the lines in ${here(s)}, and they find your little column on the road before your scouts find them: a war-band of fifty, drawn up across the way ahead.` },
];

const FRONTIER_DIFF = 10;
const FRONTIER_WOUND = 0.15;
export const PATRON_REP = 45;

// ————————————————— Actions —————————————————
ACTIONS.push(
  {
    id: 'ride_frontier', name: 'Ride the Frontier', category: 'command',
    desc: 'Take a squadron of horse along the edge of the province: burn a raiders\' village, show the flag to the hill tribes, map a pass.',
    visible: onPost,
    odds: (s) => fx.checkChance(s, 'martial', FRONTIER_DIFF + (atWar(s) ? 2 : 0)),
    gain: () => `Success: dignitas +3, the governor's regard. Failure: nothing. Either way ${Math.round(FRONTIER_WOUND * 100)}% you take a wound (health −15)`,
    run: (s) => {
      const ok = fx.roll(s, fx.checkChance(s, 'martial', FRONTIER_DIFF + (atWar(s) ? 2 : 0)));
      const hurt = rand(s) < FRONTIER_WOUND ? fx.health(s, -15) : '';
      const g = gov(s);
      if (ok && g?.alive && g.id !== s.playerId) addOpinion(g, 3, 'your service on the frontier');
      const line = ok
        ? pick(s, [`You come back with forty head of cattle taken back from the raiders. ${govName(s)} mentions you in his dispatch to the Senate.`, 'You catch the raiders at a ford at first light. Not one of them gets across.', 'You chart a pass no Roman map shows, and the governor has it copied for the Senate.'])
        : pick(s, ['A week in the saddle, and the hill-men melt away in front of you like mist.', 'The guide leads you in circles for four days. You suspect he was paid to.', 'Rain, mud and a lame horse. You see no enemy at all.']);
      return fx.join(line, ok ? fx.dignitas(s, 3) : '', hurt, ok && rand(s) < 0.3 ? fx.improve(s, 'martial') : '');
    },
  },
  {
    id: 'court_provincials', name: 'Court the Provincials', category: 'command',
    desc: 'Dine with the leading men of the cities, hear their troubles, take their sons into your household. A province that likes you may one day call your house its patron.',
    visible: onPost,
    gain: (s) => `Clients +2 to +4; the province's regard for your house +4 to +7 (now ${Math.round(provState(s, s.player.staffPost?.province ?? '').rep)}; at ${PATRON_REP} it asks you to be its patron)`,
    run: (s) => {
      const sp = s.player.staffPost!;
      const ps = provState(s, sp.province);
      ps.rep = clamp(ps.rep + randInt(s, 4, 7), -100, 100);
      const line = pick(s, [
        `The magistrates of a hill town in ${here(s)} feast you for three days and send their sons to Rome with you as clients.`,
        'A Greek merchant prince shows you his library and asks you, delicately, how a man becomes a Roman citizen.',
        'You settle a boundary quarrel between two towns, and both of them thank you, which is rare.',
        'The local priests make you guest at their festival. You understand one word in ten, and smile at all of them.',
      ]);
      return fx.join(line, fx.clients(s, randInt(s, 2, 4)), `${here(s)}'s regard for your house ${Math.round(ps.rep)}`);
    },
  },
  {
    id: 'write_to_rome', name: 'Write to Rome', category: 'command',
    desc: 'Letters to your friends in the city: the news from the province, a word for their clients, a jar of the local wine. Out of sight is out of mind in the Forum.',
    visible: onPost,
    arg: {
      kind: 'family', label: 'To which house will you write?',
      options: (s) => Object.values(s.families).filter((f) => !f.isPlayer).sort((a, b) => b.relation - a.relation).slice(0, 12)
        .map((f) => ({ value: f.id, label: `${f.nomen}${f.cognomen ? ` ${f.cognomen}` : ''}`, detail: `Relation ${f.relation}` })),
    },
    gain: () => 'Popularity +1, influence +1, relation with the house +3',
    run: (s, fid) => {
      const f = fid ? s.families[fid] : undefined;
      if (f) f.relation = clamp(f.relation + 3, -100, 100);
      return fx.join(`You write to Rome${f ? `, the longest letter to the head of the ${gentes(f.nomen)}` : ''}. Your friends read your news aloud at dinner`, fx.popularity(s, 1), fx.influence(s, 1), f ? `relation with the ${gentes(f.nomen)} +3` : '');
    },
  },
);

// ————————————————— Events —————————————————
const EV: Record<string, EventDef> = {
  post_embassy: {
    id: 'post_embassy', image: '🏺', title: () => 'An Embassy from the Cities',
    weight: (s) => (abroadOnPost(s) ? 2 : 0), cooldown: 14,
    valid: abroadOnPost,
    text: (s) => `Envoys from three cities of ${here(s)} wait on you, not on ${govName(s)}: they have heard you are a fair man. The ${taxFarmers(s)} are charging them interest of four in a hundred a month, and the governor will not see them.`,
    options: [
      { label: 'Take their case to the governor.', hint: () => 'The province\'s regard +10; the governor\'s opinion −5; the men who gather the taxes will remember', effect: (s) => { const g = gov(s); if (g && g.id !== s.playerId) addOpinion(g, -5, 'you took the provincials\' side'); const ps = provState(s, s.player.staffPost!.province); ps.rep = clamp(ps.rep + 10, -100, 100); ps.publicani = clamp(ps.publicani - 4, 0, 100); return fx.join(`${govName(s)} listens with a frozen face, and orders the rate cut to one in a hundred`, `${here(s)}'s regard for your house ${Math.round(ps.rep)}`); } },
      { label: 'Send them to the governor, politely.', hint: () => 'No change', effect: () => 'They go away. You hear later that the governor did not see them either.' },
      { label: 'Let the tax-farmers know who complained, for a consideration.', labelFn: (s) => `Let the ${taxFarmers(s)} know who complained, for a consideration.`, hint: () => '+8,000 denarii; the province\'s regard −12; prosecution risk', effect: (s) => { const ps = provState(s, s.player.staffPost!.province); ps.rep = clamp(ps.rep - 12, -100, 100); s.player.repetundaeRisk += 6; return fx.join(fx.money(s, 8000), 'The envoys are not seen in the city again'); } },
    ],
  },
  post_governor_ill: {
    id: 'post_governor_ill', image: '🤒', title: () => 'The Governor Is Ill',
    weight: (s) => (onPost(s) && gov(s)?.alive && govThere(s) && gov(s)!.id !== s.playerId && s.player.staffPost!.role !== 'quaestor' ? 1.5 : 0), cooldown: 24,
    valid: (s) => onPost(s) && !!gov(s)?.alive && govThere(s),
    text: (s) => `${govName(s)} is down with a marsh fever and cannot sit a horse. For a month the province is yours to keep. ${atWar(s) ? 'The enemy will hear of it within days.' : 'The bandits in the hills will hear of it within days.'}`,
    options: [
      { label: 'Take the field and strike first.', hint: (s) => `Martial check: ${Math.round(fx.checkChance(s, 'martial', 12) * 100)}%. Success: dignitas +8, martial +1; failure: dignitas −4 and a wound (health −12)`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', 12))) return fx.join('You march by night and catch them in their camp. When the governor is on his feet again there is a victory to report, and your name in it', fx.dignitas(s, 8), fx.improve(s, 'martial'));
        return fx.join('They were waiting for you. You bring most of the men home', fx.dignitas(s, -4), fx.health(s, -12));
      } },
      { label: 'Hold the towns and wait.', hint: () => 'Dignitas +2; the governor\'s opinion +4', effect: (s) => { const g = gov(s); if (g) addOpinion(g, 4, 'you kept his province safe'); return fx.join('Nothing is lost while he sweats in his bed. He thanks you, a little surprised', fx.dignitas(s, 2)); } },
    ],
  },
  // A chief's son given for the peace on the frontier is engine/hostage.ts' now (R484): he comes only on a land frontier
  // with a free people at peace beyond it, has a name of his people and his age, and lives the ward's life after.
  post_ambush: {
    id: 'post_ambush', image: '🗡', title: () => 'Ambush on the Road',
    weight: (s) => (onPost(s) ? (atWar(s) ? 2 : 0.8) : 0), cooldown: 18,
    valid: onPost,
    // a staff officer rides the province's roads for years: the ambush comes in more than one place
    ctx: (s) => ({ o: rollOpening(s, 'postAmbush', AMBUSH_OPENINGS, {}) }),
    text: (s, c) => openingText(AMBUSH_OPENINGS, s, c),
    options: [
      { label: 'Charge through them.', hint: (s) => `Martial check: ${Math.round(fx.checkChance(s, 'martial', 9) * 100)}%. Success: you break through (dignitas +3); failure: a spear in the thigh (health −20, stress +5)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'martial', 9)) ? fx.join('You break through with the loss of two men and a horse. The story grows each time it is told at dinner', fx.dignitas(s, 3)) : fx.join('You get through, but a spear takes you in the thigh', fx.health(s, -20), fx.stress(s, 5))) },
      { label: 'Turn back the way you came.', hint: () => 'Stress +4; you lose the baggage (−1,500 denarii)', effect: (s) => fx.join('You lose the baggage, and keep your skin', fx.stress(s, 4), fx.money(s, -1500)) },
    ],
  },
  tribune_vespasian: {
    id: 'tribune_vespasian', image: '⚔', title: () => 'A Tribune for Judaea',
    valid: (s, c) => vespasianMayAsk(s) && vespasianOf(s)?.id === String(c.gov),
    text: (s, c) => {
      const v = shortName(s.people[String(c.gov)]);
      // the letter, sent from March to September, is read the month after; a man of sixteen has only just put on the
      // toga of manhood
      const ships = s.month <= 4 ? ' with the first ships of spring' : ' on a grain ship';
      const toga = age(s, player(s)) <= 16 && monthsSinceToga(s) <= 9 ? ', and you put on yours this winter' : '';
      return `A letter comes up from Ostia${ships}. ${v}, who has been fighting the Jews with three legions since last year, is choosing young officers for his staff, and an old friend of your family has put your name forward. A young man of a good house may serve as a legion's tribune from the day he puts on the toga of manhood${toga}.\n\nThe war is in Judaea, which answers to the legate of Syria. The rebels hold Jerusalem and the fortresses of the desert, and ${v} means to take Jerusalem.`;
    },
    options: [
      { label: 'Go out to Judaea as a tribune.',
        hint: (s, c) => `On ${shortName(s.people[String(c.gov)])}'s staff in Syria and Judaea until the end of AD ${VESPASIAN_TRIBUNE.until}, with battles in the campaigning season; his opinion +${VESPASIAN_TRIBUNE.favour + STAFF_FAVOUR}. Rome's actions close until you come home`,
        effect: (s, c) => {
          const v = s.people[String(c.gov)];
          const before = v.opinion;
          joinStaff(s, v, 'syria', 'tribune');
          s.player.staffPost!.untilYear = VESPASIAN_TRIBUNE.until;
          addOpinion(v, VESPASIAN_TRIBUNE.favour, 'you came out to his war as a tribune');
          s.player.houseHistory.push(`AD ${s.year}: ${player(s).praenomen} ${player(s).nomen} went out to the Jewish War as a military tribune under ${shortName(v)}.`);
          const d = v.opinion - before;
          return `You sail for ${provName('syria')} as military tribune under ${shortName(v)}, until the end of AD ${VESPASIAN_TRIBUNE.until}. His opinion ${d < 0 ? '−' : '+'}${Math.abs(d)}.`;
        } },
      { label: 'Stay in Rome.', hint: () => 'No change', effect: () => 'You thank him and stay in Rome. The war will be fought without you.' },
    ],
  },
  tribune_posting: {
    id: 'tribune_posting', image: '⚔', title: () => 'A Tribune\'s Posting',
    valid: (s, c) => player(s).currentOffice === 'military_tribune' && !s.player.staffPost && !s.player.command && !!s.people[String(c.gov)]?.alive,
    text: (s, c) => `You are one of the twenty-four tribunes of the people's legions. ${shortName(s.people[String(c.gov)])} is taking two legions to ${provName(String(c.province))}, where there is a war. He has asked for you.`,
    options: [
      { label: 'Go with the legions.', hint: (s, c) => `A year in the province: frontier work, battles, the governor's favour. Rome's actions close until you come home${crossingHint(s, String(c.province), 'the crossing')}`, effect: (s, c) => joinStaff(s, s.people[String(c.gov)], String(c.province), 'tribune') },
      { label: 'Serve with the legion kept in Italy.', hint: () => 'You stay in Rome; no posting', effect: () => 'You drill recruits on the Campus Martius and sleep in your own bed.' },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————————————————— Vespasian's tribunes, AD 68 (Round 451) —————————————————
// Vespasian took the field again from Caesarea in the spring of AD 68 with his three legions, the fifth, the tenth and
// the fifteenth, and took Gadara in March and Jericho by June (Josephus, Jewish War 3.64–69, 4.413–439, 4.450–451). A
// senator's son served as a legion's tribune from the start of his service (Suetonius, Augustus 38.2); Agricola served
// his on the staff of the governor of Britain (Tacitus, Agricola 5). At the AD 68 start a young man of a senatorial or
// equestrian house is offered a tribune's place on Vespasian's staff once, in the first campaigning season, for the
// war's next three years: Judaea answers to the legate of Syria in the game, and at eighteen, in Caesar's favour, he
// can stand among Vespasian's officers at Alexandria in February AD 70 (engine/colloquia.ts colq_alexandria).
export const VESPASIAN_TRIBUNE = { from: 2, to: 8, until: 70, favour: 10 } as const;
/** what provinces.ts joinStaff adds to the general's opinion of a man who joins his staff */
const STAFF_FAVOUR = 5;

/** Vespasian, alive and not the player. */
const vespasianOf = (s: GameState): Person | undefined => Object.values(s.people).find((p) => p.hist === 'vespasian' && p.alive && p.id !== s.playerId);

/** The offer stands: the Jewish War burns in Syria with Vespasian alive, and the player is a young man of sixteen to
 *  twenty-six of a senatorial or equestrian house, free, in no other service. */
export function vespasianMayAsk(s: GameState): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId || age(s, pc) < 16 || age(s, pc) > 26) return false;
  if (s.player.staffPost || s.player.command || s.player.soldier || s.player.post || pc.currentOffice || s.player.candidacy) return false;
  if (s.sflags.studyAt) return false; // at his studies abroad until the course is done (engine/education.ts, R483)
  if (s.families[s.playerFamilyId].prestige < 25 && !s.flags.equestrian) return false;
  return !!vespasianOf(s) && s.world.wars.some((w) => w.hist === 'jewish' && w.province === 'syria');
}

/** At the AD 68 start, in its first campaigning season, Vespasian's offer (once). */
function vespasianTribune(s: GameState): void {
  if (s.flags.vespasianTribune !== undefined || s.sflags.scenario !== 'nero' || s.year !== 68) return;
  if (s.month < VESPASIAN_TRIBUNE.from || s.month > VESPASIAN_TRIBUNE.to || !vespasianMayAsk(s)) return;
  s.flags.vespasianTribune = s.year;
  s.pending.push({ eventId: 'tribune_vespasian', ctx: { gov: vespasianOf(s)!.id } });
}

/** January: a military tribune in a war year may be posted abroad with the legions. */
export function postingsMonthly(s: GameState): void {
  vespasianTribune(s);
  const pc = player(s);
  // an exile serves in no army (R449): a man who withdrew in his tribune's year is not posted to one
  if (s.month !== entryMonth(s.year) || pc.currentOffice !== 'military_tribune' || pc.exiled || s.player.staffPost || s.player.command || s.player.soldier || age(s, pc) < 16) return;
  if (s.flags.tribunePostYear === s.year) return;
  // the young noble chooses whose army to serve in, and goes with it (engine/season.ts)
  const ctx = tribuneChoiceCtx(s);
  if (!ctx) return;
  s.flags.tribunePostYear = s.year;
  s.flags.tribuneChoice = s.year;
  s.pending.push({ eventId: 'tribune_general', ctx });
}
