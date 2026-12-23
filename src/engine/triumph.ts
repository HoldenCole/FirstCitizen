// The triumph in three scenes. First the pomerium: a general who wants a triumph keeps his imperium and so must
// wait outside the sacred boundary until the Senate votes, which bars him from canvassing in the city (Caesar in
// 60 BC gave up his triumph to stand for the consulship). Then the vote, which one tribune could veto. Then the day:
// the captive king led before the chariot and, by custom, strangled in the Tullianum when the procession reached
// the Capitol; the soldiers' licensed mockery of their general; the slave with the crown.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { pick } from './rng';
import { addOpinion, log, ownTriumphs, player, shortName, yearLabel } from './util';
import { inRomeNow } from './presence';
import { addBond, bonds } from './bonds';
import * as fx from './effects';
import { stageTriumph } from './triumphState';

export const WAIT = 6;
export const TRIBUNE_PRICE = 20_000;
export { waitingForTriumph } from './triumphState';

/** A senator bound to you who could lean on the tribune. */
const patronOf = (s: GameState): Person | undefined => bonds(s).filter((b) => (b.kind === 'amicitia' || b.kind === 'beneficium') && b.broken === undefined && s.people[b.pid]?.alive && s.people[b.pid].senator)
  .map((b) => s.people[b.pid]).sort((a, b) => b.dignitas - a.dignitas)[0];

export function triumphMonthly(s: GameState): void {
  // sentenced while he waited at the gates: the petition, the villa outside the walls and the promise of January all lapse
  if (player(s)?.exiled && (s.sflags.triumphPetitionId === s.playerId || s.flags.triumphWaitUntil !== undefined || s.flags.triumphDelayed !== undefined || s.flags.triumphVoted !== undefined)) {
    if (s.sflags.triumphPetitionId === s.playerId) { delete s.flags.triumphPetition; delete s.sflags.triumphPetitionId; }
    delete s.flags.triumphWaitUntil; delete s.flags.triumphDelayed; delete s.flags.triumphVoted; delete s.flags.triumphLate;
    log(s, 'Your legions are disbanded without a procession. No man enters Rome in triumph whom Rome has sent away.', 'bad');
  }
  // voted while he was away: the day waits for the man who is to ride in it
  if (s.flags.triumphVoted !== undefined && s.player.inRome && !s.gameOver) stageTriumph(s);
  // a triumph put off until the hostile tribune's year ended
  if (s.flags.triumphDelayed !== undefined && s.year > s.flags.triumphDelayed && (s.month === 0 || s.year > s.flags.triumphDelayed + 1 || s.flags.triumphLate) && !s.gameOver) {
    if (!s.player.inRome) { s.flags.triumphLate = 1; return; }
    delete s.flags.triumphLate;
    delete s.flags.triumphDelayed;
    s.pending.push({ eventId: 'triumph', ctx: { verse: pick(s, VERSES.map((_, i) => i)) } });
  }
}

export const VERSES = [
  'Citizens, lock up your wives: we bring you home the bald adulterer!',
  'He spent the province\'s gold on women, and borrowed more to spend on us!',
  'Our general sleeps in a tent, and lies awake counting the spoils!',
  'He beat the barbarians; now let him beat his creditors!',
  'Give him the laurel: it hides where his hair used to be!',
];

function triumphed(s: GameState): string {
  s.flags[`triumphs_${s.playerId}`] = ownTriumphs(s) + 1; // his own, before the chronicle line below is written
  s.player.triumphs++;
  s.families[s.playerFamilyId].prestige += 8;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} celebrated a triumph.`);
  if (!s.player.achievements.includes('triumph')) s.player.achievements.push('triumph');
  return fx.join(fx.popularity(s, 20), fx.dignitas(s, 40), fx.stress(s, -20));
}

const EV: Record<string, EventDef> = {
  triumph_veto: {
    id: 'triumph_veto', image: '✋', title: () => 'A Tribune Says No',
    // a tribune dead or gone from Rome vetoes nothing: the day comes without him
    valid: (s, c) => !player(s).exiled && (!s.people[String(c.tid)] || inRomeNow(s, s.people[String(c.tid)])),
    orElse: (s) => (player(s).exiled ? undefined : { eventId: 'triumph', ctx: { verse: Math.abs(s.year) % VERSES.length } }),
    text: (s, c) => { const t = s.people[String(c.tid)]; if (!t?.alive) return 'The tribune who swore to veto your triumph is dead, and none of his colleagues will take up his quarrel. The law passes the people without a voice raised against it.'; return `The Senate voted your triumph, but the law that lets you keep your command inside the city on the day must pass the people, and ${t ? shortName(t) : 'a tribune'} has said he will veto it. Your legions are camped on the Campus Martius, waiting to march. They are not patient men.`; },
    // if the tribune dies while this waits, the veto dies with him: the triumph is never lost for that
    options: [
      { label: 'Ride in triumph.', hidden: (s, c) => !!s.people[String(c.tid)]?.alive, blocked: (s, c) => (s.people[String(c.tid)]?.alive ? 'The tribune lives' : null), hint: () => 'The triumph goes ahead',
        effect: (s) => { s.pending.push({ eventId: 'triumph', ctx: { verse: pick(s, VERSES.map((_, i) => i)) } }); return 'The legions form up on the Campus.'; } },
      { label: 'Pay him to withdraw his veto.', hint: () => `−${TRIBUNE_PRICE.toLocaleString()} denarii; the triumph goes ahead`, blocked: (s, c) => (!s.people[String(c.tid)]?.alive ? 'He is dead' : s.player.money < TRIBUNE_PRICE ? 'Not enough money' : null),
        effect: (s, c) => { const t = s.people[String(c.tid)]; addOpinion(t, 10, 'you paid him'); s.pending.push({ eventId: 'triumph', ctx: { verse: pick(s, VERSES.map((_, i) => i)) } }); return fx.join(fx.money(s, -TRIBUNE_PRICE), `${shortName(t)} discovers that he was misinformed about the law.`); } },
      { label: 'Ask a friend in the Senate to lean on him.', hidden: (s) => !patronOf(s), blocked: (s, c) => (!s.people[String(c.tid)]?.alive ? 'He is dead' : patronOf(s) ? null : 'No senator bound to you'),
        hint: (s) => { const p = patronOf(s); return p ? `${shortName(p)} talks to him; you owe ${shortName(p)} for it (gratia); the triumph goes ahead` : ''; },
        effect: (s, c) => { const p = patronOf(s)!; const t = s.people[String(c.tid)]; addBond(s, 'gratia', p.id, 'he cleared the way for your triumph'); s.pending.push({ eventId: 'triumph', ctx: { verse: pick(s, VERSES.map((_, i) => i)) } }); return `${shortName(p)} has a quiet word with ${shortName(t)} about his own career. The veto is withdrawn. You owe ${shortName(p)} (gratia).`; } },
      { label: 'Wait until his year ends.', hint: () => 'The triumph next January; you stay outside the walls until then (no canvassing); popularity −3 (the camp grows restless)', blocked: (s, c) => (!s.people[String(c.tid)]?.alive ? 'He is dead' : null), effect: (s) => { s.flags.triumphWaitUntil = s.stats.monthsPlayed + (12 - s.month); s.flags.triumphDelayed = s.year; return fx.join('You wait in a villa outside the walls through the winter, receiving visitors at the gate.', fx.popularity(s, -3)); } },
      { label: 'March your veterans into the Campus to vote it through.', hint: () => 'The triumph goes ahead; popularity +5, Optimates −8, the tribune −20', blocked: (s, c) => (!s.people[String(c.tid)]?.alive ? 'He is dead' : null),
        effect: (s, c) => { const t = s.people[String(c.tid)]; addOpinion(t, -20, 'your soldiers voted him down'); s.pending.push({ eventId: 'triumph', ctx: { verse: pick(s, VERSES.map((_, i) => i)) } }); return fx.join('Ten thousand men on leave fill the voting pens. The tribune does not dare to speak.', fx.popularity(s, 5), fx.standing(s, 'optimates', -8)); } },
    ],
  },
  triumph: {
    id: 'triumph', image: '🏆', title: () => 'TRIUMPH', valid: (s) => !player(s).exiled, // a condemned man has no triumph
    text: (_s, c) => c.led ? 'At the foot of the Capitol the procession halts, and for the first time since dawn it is quiet enough to hear the horses. By custom, the captive leader is now led aside to the prison below, and strangled, before you climb to sacrifice to Jupiter.\n\nHe is looking at you. Everyone else is looking at you too.' : `You ride through the city in a four-horse chariot, face painted red like Jupiter's, crowned with laurel. Before you march the spoils, painted pictures of your battles, and the captives in chains, with their leader at their head. Behind you the legions sing the verses a triumph allows them: "${VERSES[Number(c.verse) || 0]}" A slave holds the golden crown above your head and whispers: "Remember you are mortal."\n\nAt the foot of the Capitol the procession halts. By custom, the captive leader is now led aside to the prison below, and strangled, before you climb to sacrifice to Jupiter.`,
    options: [
      { label: 'Let custom take its course.', hint: () => 'Triumph (dignitas +40, popularity +20, stress −20); Optimates +2', effect: (s) => fx.join('The executioner comes up the steps and nods. You climb to the temple.', triumphed(s), fx.standing(s, 'optimates', 2)) },
      { label: 'Spare him, and let him live in comfort at Alba.', hint: () => 'Triumph (dignitas +40, popularity +20, stress −20); dignitas +5 more for clemency; popularity −2 (the crowd wanted blood)', effect: (s) => fx.join(`${s.year > -167 ? 'Like Aemilius Paullus with Perseus, you' : 'You'} send him to live out his days in a house at Alba.`, triumphed(s), fx.dignitas(s, 5), fx.popularity(s, -2)) },
      { label: 'Send him home to rule his people, bound to you as a client.', hint: () => 'Triumph (dignitas +40, popularity +20, stress −20); influence +5; Optimates −3 (an enemy of Rome set free)', effect: (s) => fx.join('He swears by his own gods and by yours to be the friend of the Roman people, and of you.', triumphed(s), fx.influence(s, 5), fx.standing(s, 'optimates', -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
