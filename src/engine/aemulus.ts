// The rival of your own stature. Great Romans rose in pairs, each measured against the other: Marius and Sulla,
// Pompey and Crassus, Caesar and Cato, Octavian and Antony. Once Rome begins to speak of you, it speaks of one other
// man in the same breath, and he keeps pace with you. You can outdo him, befriend him, or try to pull him down.
import { imperialNames } from './factionNames';
import { onThrone } from './whoNow'; // nobody is spoken of in one breath with Caesar
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, addRelation, age, log, player, shortName } from './util';
import { fame } from './greatness';
import * as fx from './effects';
import { addBond, bonded } from './bonds';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Rome starts to pair you with a rival at this fame. */
export const AEMULUS_FAME = 180;
/** Nobody measures a subject against the emperor, reigning or retired. */
const reigns = (s: GameState, p: Person): boolean => p.id === s.princepsId || p.offices.some((o) => o.office === 'princeps');
export const aemulus = (s: GameState): Person | undefined => { const p = s.sflags.aemulus ? s.people[s.sflags.aemulus] : undefined; return p?.alive && !p.exiled && !reigns(s, p) ? p : undefined; };
const gamesCost = (s: GameState) => Math.round(Math.max(15_000, s.player.money * 0.1) / 1000) * 1000;
const whisperOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 9);
const witOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);

export function choose(s: GameState): Person | undefined {
  const pc = player(s);
  const mine = age(s, pc);
  return Object.values(s.people)
    .filter((p) => p.alive && !p.exiled && !reigns(s, p) && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.families[p.familyId] && age(s, p) >= 18 && Math.abs(age(s, p) - mine) <= 10)
    .sort((a, b) => (b.id === s.sflags.boyRival ? 5000 : 0) + (b.senator ? 1000 : 0) + b.dignitas - (a.id === s.sflags.boyRival ? 5000 : 0) - (a.senator ? 1000 : 0) - a.dignitas)[0]; // the boy who tormented you at school comes first
}

export function aemulusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.player.soldier) return;
  const r = aemulus(s);
  if (s.sflags.aemulus && !r) {
    const dead = s.people[s.sflags.aemulus];
    delete s.sflags.aemulus;
    s.flags.aemulusGone = s.year;
    if (dead && !dead.alive && s.sflags.amicusDead === dead.id) return; // he was your sworn friend too, and has been buried as one (coniunx.ts amicus_mortuus)
    // the feud of the two houses has brought him to the pyre already (rivalFuneral.ts): one man, one funeral
    if (dead && !dead.alive && s.sflags.funeralOf === dead.id) return;
    if (dead && !dead.alive && !pc.exiled && s.player.inRome) { s.sflags.funeralOf = dead.id; s.pending.push({ eventId: 'aemulus_dies', ctx: { pid: dead.id } }); return; }
    if (dead && !dead.alive) { log(s, `Word reaches you abroad: ${shortName(dead)} is dead, and buried before you could have come. Rome will speak of you alone now.`, 'politics'); return; }
    if (dead && reigns(s, dead)) { log(s, `${shortName(dead)} ${s.year >= -27 ? 'is emperor' : 'is master of Rome'}. For years Rome spoke of the two of you in one breath; nobody will do it again, and you are careful to have forgotten it first.`, 'politics'); return; }
    if (dead) log(s, `${shortName(dead)} is gone from Rome. For years Rome spoke of the two of you in one breath; now it speaks of you alone, and the city feels smaller.`, 'politics');
    return;
  }
  if (!r) {
    if (onThrone(s) || fame(s) < AEMULUS_FAME || s.year - (s.flags.aemulusGone ?? -999) < 10) return;
    const p = choose(s);
    if (!p) return;
    s.sflags.aemulus = p.id;
    delete s.flags.aemulusSworn;
    s.flags.aemulusAt = s.stats.monthsPlayed;
    log(s, `Rome has begun to speak of you and ${shortName(p)} in one breath.${p.id === s.sflags.boyRival ? ' It is the boy who made your schooldays a misery, grown up and remembering.' : ''} Whatever one of you does, the other will be measured by it.`, 'politics');
    return;
  }
  // he keeps pace with you
  if (s.month === 0 && r.dignitas < pc.dignitas) r.dignitas += 10; // January (months are 0-based), while he trails you
  if (s.pending.length || !s.player.inRome || s.stats.monthsPlayed - (s.flags.aemulusAt ?? -99) < 24 || !chance(s, 0.03)) return;
  s.flags.aemulusAt = s.stats.monthsPlayed;
  const kinds = s.flags.aemulusSworn === 1 ? ['aemulus_glory'] : ['aemulus_glory', 'aemulus_slight'];
  if (r.opinion >= -10 && !s.flags.aemulusSworn) kinds.push('aemulus_offer');
  const kind = pick(s, kinds);
  if (kind === 'aemulus_glory') r.dignitas += 10;
  s.pending.push({ eventId: kind, ctx: { pid: r.id, deed: pick(s, r.senator && imperialNames(s) ? ['has read a panegyric in the Senate that people are asking to have copied', 'has won the case of the year in the Basilica, and the crowd carried him home', 'has been asked for by name by a whole province, to plead its case against the last governor', 'has given his native town a library and a bath, and the town has given him a statue on a horse'] : r.senator ? ['has been voted a triumph for his war in Spain', 'has won the case of the year in the Basilica, and the crowd carried him home', 'has given games with three hundred pairs of gladiators', 'has dedicated a temple from his spoils, with his name across the front'] : ['has won the case of the year in the Basilica, and the crowd carried him home', 'has been decorated with the civic crown for saving a citizen in battle', 'has given funeral games for his father that Rome still talks about']) } });
}

const him = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const valid = (s: GameState, c: Record<string, unknown>) => aemulus(s)?.id === c.pid;
const EV: Record<string, EventDef> = {
  aemulus_dies: {
    id: 'aemulus_dies', image: '⚱️', title: (s, c) => `${shortName(him(s, c))} Is Dead`,
    text: (s, c) => `${shortName(him(s, c))} is dead. For years Rome spoke of the two of you in one breath; now it will speak of you alone. His family asks, through a freedman, whether you will come to the funeral.${s.flags.aemulusSworn === 1 ? ' He was your sworn friend.' : ''}`,
    options: [
      { label: 'Give the funeral oration yourself, from the Rostra.', hint: (s) => `Oratory check ${pct(witOdds(s))}: dignitas +6 and his house +20. If it rings false: dignitas −2, his house +10`,
        effect: (s, c) => {
          const p = him(s, c);
          if (chance(s, witOdds(s))) { addRelation(s, p.familyId, 20); return fx.join(`You speak of him as the only man in Rome who made you better. Men weep who never liked either of you`, fx.dignitas(s, 6), 'his house +20'); }
          addRelation(s, p.familyId, 10); return fx.join('The crowd hears a rival praising a rival, and wonders what you want', fx.dignitas(s, -2), 'his house +10');
        } },
      { label: 'Go, stand among the mourners, and say nothing.', hint: () => 'His house +10; dignitas +1', effect: (s, c) => { addRelation(s, him(s, c).familyId, 10); return fx.join('You stand in grey at the back. His sons see you there', 'his house +10', fx.dignitas(s, 1)); } },
      { label: 'Stay away, and let your friends drink to it.', hint: (s) => `Popularity +2; his house −25; dignitas ${s.flags.aemulusSworn === 1 ? '−6, for he was your sworn friend and Rome notices' : '−3'}`,
        effect: (s, c) => { addRelation(s, him(s, c).familyId, -25); return fx.join('Your friends drink to the vacancy. His sons hear about it by morning', fx.popularity(s, 2), fx.dignitas(s, s.flags.aemulusSworn === 1 ? -6 : -3), 'his house −25'); } },
    ],
  },
  aemulus_glory: {
    id: 'aemulus_glory', image: '🏆', title: (s, c) => `The Name of ${shortName(him(s, c))}`, valid,
    text: (s, c) => `${shortName(him(s, c))} ${String(c.deed)} (his dignitas +10). In the Forum men ask what you have done lately, and your clients do not know what to answer.`,
    options: [
      { label: 'Outdo him: give games of your own.', hint: (s) => `−${gamesCost(s).toLocaleString()} denarii; popularity +6; dignitas +4`,
        blocked: (s) => (s.player.money < gamesCost(s) ? `You need ${gamesCost(s).toLocaleString()} denarii` : null),
        effect: (s) => fx.join('Your games run two days longer than his, and the crowd counts', fx.money(s, -gamesCost(s)), fx.popularity(s, 6), fx.dignitas(s, 4)) },
      { label: 'Praise him in the Senate, generously.', hint: () => 'His opinion +15; dignitas −1', effect: (s, c) => { addOpinion(him(s, c), 15, 'You praised him in the Senate'); return fx.join(`${shortName(him(s, c))} looks across the Curia at you and nods`, `his opinion +15`, fx.dignitas(s, -1)); } },
      { label: 'Let it be known his glory was bought.', blocked: (s, c) => (s.flags.aemulusSworn === 1 || bonded(s, String(c.pid)) ? 'You swore friendship with him' : null), hidden: (s, c) => s.flags.aemulusSworn === 1 || bonded(s, String(c.pid)), hint: (s) => `Intrigue check ${pct(whisperOdds(s))}: his dignitas −15. If it fails: your dignitas −4 and his opinion −20`,
        effect: (s, c) => {
          const p = him(s, c);
          if (chance(s, whisperOdds(s))) { p.dignitas = Math.max(0, p.dignitas - 15); return fx.join('By the end of the month the jokes about his triumph are better known than his triumph', `${shortName(p)}'s dignitas −15`); }
          addOpinion(p, -20, 'You spread lies about his glory');
          return fx.join('The whisper is traced to your house, and it is you men laugh at', fx.dignitas(s, -4), 'his opinion −20');
        } },
    ],
  },
  aemulus_offer: {
    id: 'aemulus_offer', image: '🤝', title: (s, c) => `${shortName(him(s, c))} Proposes Friendship`, valid,
    text: (s, c) => `${shortName(him(s, c))} invites you to dine, alone. Over the wine he says what both of you know: while you fight each other, smaller men divide what should be yours. He offers amicitia: an end to the war between you, and his word that he will stand at your side.`,
    options: [
      { label: 'Take his hand.', hint: () => 'His opinion +25; his house +20; amicitia: a bond, and breaking faith with him later costs you with every man bound to you', effect: (s, c) => { s.flags.aemulusSworn = 1; addBond(s, 'amicitia', him(s, c).id, 'sworn at his table'); addOpinion(him(s, c), 25, 'You swore friendship with him'); addRelation(s, him(s, c).familyId, 20); return fx.join('You clasp hands across the table. Rome will be surprised', 'his opinion +25', 'his house +20'); } },
      { label: 'Refuse him. Rome has room for one first man.', hint: () => 'His opinion −15; dignitas +2', effect: (s, c) => { s.flags.aemulusSworn = -1; addOpinion(him(s, c), -15, 'You refused his friendship'); return fx.join('He smiles and pours more wine, and you both understand each other perfectly', 'his opinion −15', fx.dignitas(s, 2)); } },
    ],
  },
  aemulus_slight: {
    id: 'aemulus_slight', image: '🍷', title: (s, c) => `${shortName(him(s, c))}'s Joke`, valid,
    text: (s, c) => `At a dinner of forty guests ${shortName(him(s, c))} tells a story about you: your grandfather, a mule, and an election. The couches roar. Every face turns to see what you will do.`,
    options: [
      { label: 'Answer with a better story about him.', hint: (s) => `Oratory check ${pct(witOdds(s))}: dignitas +3, his −5. If it falls flat: dignitas −3`,
        effect: (s, c) => {
          const p = him(s, c);
          if (chance(s, witOdds(s))) { p.dignitas = Math.max(0, p.dignitas - 5); return fx.join('Your story is shorter and crueller, and the next morning all Rome is telling it', fx.dignitas(s, 3), `${shortName(p)}'s dignitas −5`); }
          return fx.join('Your answer arrives a beat too late. He raises his cup to you', fx.dignitas(s, -3));
        } },
      { label: 'Laugh along with the room.', hint: () => 'Stress +4; nothing else changes', effect: (s) => fx.join('You laugh, and it costs you more than anyone sees', fx.stress(s, 4)) },
      { label: 'Send friends the next morning to demand an apology.', hint: () => 'Influence −5; dignitas +1; his opinion −10', effect: (s, c) => { addOpinion(him(s, c), -10, 'You demanded an apology'); s.player.influence = Math.max(0, s.player.influence - 5); return fx.join('He apologizes, in words that make it worse, but he apologizes', 'influence −5', fx.dignitas(s, 1), 'his opinion −10'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
