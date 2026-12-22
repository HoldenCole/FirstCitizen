// Talking out the day (diem dicendo eximere). A decree of the Senate made after sunset was not valid (Varro, in Gellius
// 14.7.8), and a senator asked for his opinion could first speak on anything he liked, for as long as he liked
// (Gellius 4.10.8). So a man who wanted a motion dead had only to keep talking. Cato talked out Caesar's request in
// 60 BC to stand for the consulship in his absence, and Caesar gave up his triumph to stand in person (Plutarch,
// Caesar 13, Cato the Younger 31; Suetonius, Caesar 18). In 59 BC Caesar, as consul, had a lictor drag Cato from the
// Curia to prison for doing it again, and senators rose and followed Cato out; Marcus Petreius said he would rather be
// in prison with Cato than in the Senate with Caesar (Suetonius, Caesar 20; Gellius 4.10.8; Dio 38.3). Under the
// emperors the Senate did as it was told, and no one talked out the day.
//
// Two scenes. A motion you oppose is about to pass: talk until sunset (oratory and endurance, paid for in health),
// let it go, or sell your silence for a favour. Or an enemy talks out YOUR bill: as consul you can have him taken to
// prison by a lictor and risk the House walking out with him; you can wait for his voice to fail; or you can buy him.
// The Senate's own one-click filibuster (senate.ts) stays; these are the days when it is a scene.
import type { Faction, GameState, Motion, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, rankOf, sgn, shortName, stat } from './util';
import { enemyOf, remember, rivals } from './rivalState';
import { factionName, filibusterChance, motionStance, projectedVotes } from './senate';
import { inHouse } from './curiaDay';
import { proposeHooks } from './actions';

const FACTIONS: Faction[] = ['optimates', 'moderates', 'populares'];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const pts = (x: number) => Math.round(x * 100);

// Scene A: you talk out the day
export const COOLDOWN = 30;
/** a month with a motion you hate before the House */
export const LIVE_CHANCE = 0.08;
/** a month with no motion: an enemy brings a bill of his own */
export const BILL_CHANCE = 0.006;
export const TALK_HEALTH = 3;
export const TALK_STRESS = 8;
export const TOO_ILL = 25;
export const WIN_DIGNITAS = 3;
export const FAIL_DIGNITAS = 2;
/** the House, kept from its dinner for nothing, leans to the motion */
export const HARDEN = 0.03;
export const SPITE = 15;
/** a standing point for every fifth of a bloc's stance, when you kill a motion it cared about */
export const KILL_WEIGHT = 5;
export const BILL_STANDING = 3;
export const BILL_DIGNITAS = 8;
export const BILL_INFLUENCE = 3;
export const YIELD_CALM = 2;
export const BARGAIN_WARM = 5;
export const BARGAIN_SHAME = 3;
export const BARGAIN_COLD = 5;

// Scene B: he talks out yours
export const OBSTRUCT_COOLDOWN = 36;
export const OBSTRUCT_CHANCE = 0.12;
export const LICTOR_SPITE = 25;
export const WALKOUT = 0.06;
export const WALKOUT_DIGNITAS = 6;
export const WALKOUT_STANDING = 6;
export const MARTYR = 10;
export const LICTOR_STANDING = 3;
export const HUMBLED = 5;
export const WAIT_STRESS = 4;
export const BUY_SHAME = 4;

/** The Republic's Senate, sitting: no one talks out the day in civil war or under the emperors. */
export const republic = (s: GameState) => s.year < -27 && s.era !== 'civil_war' && s.era !== 'principate';

/** Your body on its feet from the fourth hour to sunset: health above 60 helps; age past 55 and strain hurt. */
export function endurance(s: GameState): number {
  const pc = player(s);
  return (pc.health - 60) / 200 - Math.max(0, age(s, pc) - 55) * 0.01 - (s.player.stress > 70 ? 0.1 : 0);
}
/** Talking until sunset: the Senate's filibuster odds (oratory and rank) and your endurance. */
export const talkOdds = (s: GameState) => clamp(filibusterChance(s) + endurance(s), 0.05, 0.9);
/** Selling your silence: intrigue, and what he already thinks of you. */
export const bargainOdds = (s: GameState, e: Person) => clamp(fx.checkChance(s, 'intrigue', 8) + e.opinion / 200, 0.05, 0.9);
/** The House walks out behind a man dragged off by a lictor: the more his name weighs, and the less the Optimates like you. */
export const walkoutOdds = (s: GameState, e: Person) => clamp(0.3 + e.dignitas / 400 + rankOf(s, e) * 0.03 - s.player.standing.optimates / 300, 0.1, 0.85);
/** His voice gives out before sunset: a poor speaker, an old man or a sick one tires. */
export const tireOdds = (s: GameState, e: Person) => clamp(0.5 - stat(e, 'oratory') * 0.025 + Math.max(0, age(s, e) - 50) * 0.01 + (60 - e.health) / 200, 0.1, 0.75);
/** A great name costs more, and a strict Optimate may not sell at all. */
export const buyOdds = (_s: GameState, e: Person) => clamp(0.7 - e.dignitas / 400 - (e.faction === 'optimates' ? 0.1 : 0), 0.15, 0.8);
export const bribe = (s: GameState, e: Person) => 3000 + rankOf(s, e) * 1500;

/** Bills an enemy brings when nothing else is before the House (Scene A without a live motion). */
export const BILLS: string[] = [
  'that his friend be allowed to stand for the consulship in his absence, without coming inside the walls to lay down his command',
  'that his brother-in-law be given an extraordinary command, with fifteen legates and the right to draw on the treasury as he pleases',
  'a commission of inquiry, with himself in the chair, into the accounts of the provinces your friends have governed',
  'twenty days of thanksgiving for a victory his cousin has written home about, which no one else seems to have seen',
];

type Ctx = Record<string, unknown>;
const E = (s: GameState, c: Ctx): Person => s.people[String(c.aid)];
const nameOf = (s: GameState, c: Ctx) => (E(s, c) ? shortName(E(s, c)) : 'he');
/** The motion the scene is about, while it is still before the House and not yet blocked. */
const live = (s: GameState, c: Ctx): Motion | undefined => {
  const m = s.senate.motion;
  return c.mid && m && m.id === c.mid && !m.vetoed ? m : undefined;
};
const mine = (s: GameState, m: Motion) => m.proposerId === s.playerId || m.params?.sponsor === s.playerId;
const ok = (p?: Person) => !!p && p.alive && !p.exiled && p.senator;

/** You are against it: you said so, it is your enemy's, or the bloc you stand best with hates it. */
export function opposes(s: GameState, m: Motion): boolean {
  if (m.playerStance) return m.playerStance === 'against';
  const p = s.people[m.proposerId];
  if (p && (p.opinion <= -20 || rivals(s).some((r) => r.famId === p.familyId))) return true;
  const best = FACTIONS.reduce((a, b) => (s.player.standing[b] > s.player.standing[a] ? b : a));
  return s.player.standing[best] > 0 && motionStance(m)[best] <= -0.3;
}
/** It passes the Senate even with your vote and your friends' against it. */
export function passing(s: GameState, m: Motion): boolean {
  const [yes, no] = projectedVotes(s, m, 'against');
  return yes > no;
}
/** A motion that Scene A can be about. */
export const talkable = (s: GameState, m: Motion) =>
  !mine(s, m) && m.route === 'senate' && !m.vetoed && ok(s.people[m.proposerId]) && s.people[m.proposerId].familyId !== s.playerFamilyId && opposes(s, m) && passing(s, m);

export function filibusterMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !pc.senator || !s.player.inRome || !republic(s)) return;
  if (s.flags.filibusterAt !== undefined && s.stats.monthsPlayed - s.flags.filibusterAt < COOLDOWN) return;
  const m = s.senate.motion;
  if (m) {
    if (!talkable(s, m) || !chance(s, LIVE_CHANCE)) return;
    s.flags.filibusterAt = s.stats.monthsPlayed;
    if (m.day?.asked === 'never') m.day.asked = 'late'; // the scene says that you will be asked
    s.pending.push({ eventId: 'filibuster_day', ctx: { mid: m.id, aid: m.proposerId, bill: 0 } });
    return;
  }
  if (!chance(s, BILL_CHANCE)) return;
  const e = enemyOf(s);
  if (!e) return;
  s.flags.filibusterAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'filibuster_day', ctx: { mid: '', aid: e.id, bill: randInt(s, 0, BILLS.length - 1) } });
}

/** When you lay a bill before the House, an enemy may rise and talk out the day (Scene B). `p` is the chance. */
export function obstruct(s: GameState, p = OBSTRUCT_CHANCE): void {
  const pc = player(s);
  const m = s.senate.motion;
  if (!m || !mine(s, m) || m.route !== 'senate' || m.vetoed || s.gameOver || s.pending.length || pc.exiled || !pc.senator || !s.player.inRome || !republic(s)) return;
  if (s.flags.obstructAt !== undefined && s.stats.monthsPlayed - s.flags.obstructAt < OBSTRUCT_COOLDOWN) return;
  const [yes, no] = projectedVotes(s, m, 'for');
  if (yes <= no || !chance(s, p)) return; // no one talks out a bill that would fail anyway
  // a consul cannot arrest his colleague, and a tribune's person is sacred: neither is the man for this scene
  const e = enemyOf(s, (x) => x.id !== m.proposerId && x.currentOffice !== 'consul' && x.currentOffice !== 'tribune_plebs');
  if (!e) return;
  s.flags.obstructAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'filibuster_against', ctx: { mid: m.id, aid: e.id } });
}
proposeHooks.push((s) => obstruct(s));

/** The standing a kill earns: each bloc as it felt about the motion (for a bill of his own, his bloc only). */
function kills(s: GameState, c: Ctx): [Faction, number][] {
  const m = live(s, c);
  if (!m) return E(s, c) ? [[E(s, c).faction, -BILL_STANDING]] : [];
  const st = motionStance(m);
  return FACTIONS.map((f): [Faction, number] => [f, Math.round(-st[f] * KILL_WEIGHT)]).filter(([, d]) => d !== 0);
}
const killText = (s: GameState, c: Ctx) => kills(s, c).map(([f, d]) => `the ${factionName(s, f)} ${sgn(d)}`).join(', ');
const passText = `his dignitas +${BILL_DIGNITAS}, your influence −${BILL_INFLUENCE}`;
/** His own bill carries: he gains by it, and the House sees you lose. */
function carried(s: GameState, c: Ctx, cost = true): string {
  const e = E(s, c);
  e.dignitas += BILL_DIGNITAS;
  return fx.join(`His bill passes: ${shortName(e)}'s dignitas +${BILL_DIGNITAS}`, cost ? fx.influence(s, -BILL_INFLUENCE) : '');
}

function talk(s: GameState, c: Ctx): string {
  const p = talkOdds(s); // rolled on the odds the hint showed, before the day wears on you
  const e = E(s, c);
  const m = live(s, c);
  const k = kills(s, c);
  const cost = fx.join(fx.health(s, -TALK_HEALTH), fx.stress(s, TALK_STRESS));
  if (m) { m.playerSpoke = true; m.playerStance = 'against'; }
  if (chance(s, p)) {
    if (m) m.vetoed = true;
    addOpinion(e, -SPITE, m ? 'You talked out my motion' : 'You talked out my bill');
    return fx.join(
      `You begin with Romulus, and go on to Numa, the Twelve Tables, the war with Pyrrhus and the price of fish. At the ninth hour your throat is raw; at the tenth the consul looks at the sky. The sun sets with you still on your feet, and no vote can be taken: ${m ? 'the motion lapses' : 'his bill dies'}`,
      cost, fx.dignitas(s, WIN_DIGNITAS), ...k.map(([f, d]) => fx.standing(s, f, d)), `${shortName(e)} −${SPITE}`);
  }
  if (m) for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + HARDEN, 0.01, 0.99);
  return fx.join(
    'An hour before sunset your voice gives out. You sit down to jeers, the consul puts the question while there is still light, and men who were kept from their dinner for nothing vote against your side',
    cost, fx.dignitas(s, -FAIL_DIGNITAS), m ? `every bloc +${pts(HARDEN)} points for the motion` : carried(s, c));
}

function bargain(s: GameState, c: Ctx): string {
  const e = E(s, c);
  const m = live(s, c);
  if (chance(s, bargainOdds(s, e))) {
    s.player.favours.push({ personId: e.id, dir: 'due', year: s.year, reason: m ? `you let "${m.title}" through` : 'you let his bill through' });
    addOpinion(e, BARGAIN_WARM, 'He sold me his silence');
    return fx.join(`A freedman carries your message across the Comitium and comes back with a nod. You give your opinion in a single sentence, and ${shortName(e)} owes you a vote, and he knows you know it`,
      `${shortName(e)} +${BARGAIN_WARM}`, m ? '' : carried(s, c, false));
  }
  addOpinion(e, -BARGAIN_COLD, 'He tried to sell me his silence');
  return fx.join(`${shortName(e)} reads your message aloud to the men around him and laughs. Everyone on the benches hears that your silence was for sale`,
    fx.dignitas(s, -BARGAIN_SHAME), `${shortName(e)} −${BARGAIN_COLD}`, m ? '' : carried(s, c));
}

/** Scene B: what the House does when the consul's lictors take a senator away. */
function lictor(s: GameState, c: Ctx): string {
  const e = E(s, c);
  const m = live(s, c)!;
  const p = walkoutOdds(s, e);
  addOpinion(e, -LICTOR_SPITE, 'You had me dragged to prison');
  remember(s, e.familyId, `you had ${shortName(e)} dragged from the Curia to prison by a lictor`, 'insult');
  if (chance(s, p)) {
    for (const f of FACTIONS) m.support[f] = clamp(m.support[f] - WALKOUT, 0.01, 0.99);
    e.dignitas += MARTYR;
    return fx.join(
      `"Lictor, take him." ${shortName(e)} goes out between the fasces without another word. Then a senator rises, and another, and half the benches follow him out. "I would rather be in prison with him than here with you," one says at the door. You have a tribune let him out before dark`,
      fx.dignitas(s, -WALKOUT_DIGNITAS), fx.standing(s, 'optimates', -WALKOUT_STANDING), `every bloc −${pts(WALKOUT)} points for your motion`, `${shortName(e)}'s dignitas +${MARTYR}`, `${shortName(e)} −${LICTOR_SPITE}`);
  }
  e.dignitas = Math.max(0, e.dignitas - HUMBLED);
  return fx.join(
    `"Lictor, take him." ${shortName(e)} is led out between the fasces, and the House sits in a silence you could cut. Nobody follows him. The debate goes on, and your bill comes to the vote`,
    fx.standing(s, 'optimates', -LICTOR_STANDING), `${shortName(e)}'s dignitas −${HUMBLED}`, `${shortName(e)} −${LICTOR_SPITE}`);
}

function wait(s: GameState, c: Ctx): string {
  const e = E(s, c);
  const m = live(s, c)!;
  const p = tireOdds(s, e);
  const st = fx.stress(s, WAIT_STRESS);
  if (chance(s, p)) return fx.join(`An hour before sunset ${shortName(e)}'s voice cracks on the name of a consul of two hundred years ago. He sits, and the question is put while there is still light`, st);
  m.vetoed = true;
  return fx.join(`The shadows reach across the floor of the Curia, and ${shortName(e)} is still on the Gauls. The sun sets. No vote can be taken: your motion lapses, and you may bring it again another month`, st);
}

function buy(s: GameState, c: Ctx): string {
  const e = E(s, c);
  const m = live(s, c)!;
  const p = buyOdds(s, e);
  const paid = fx.money(s, -bribe(s, e));
  if (chance(s, p)) return fx.join(paid, `A note is passed along the benches. ${shortName(e)} reads it, finishes his sentence about Romulus, says he agrees with the consul, and sits down`);
  m.vetoed = true;
  return fx.join(paid, `${shortName(e)} unfolds your note and reads it to the House, slowly, twice. Then he goes on talking until sunset: your motion lapses`, fx.dignitas(s, -BUY_SHAME));
}

const sunset = 'No decree of the Senate made after sunset is valid, and a senator asked for his opinion may first speak on anything he likes, for as long as he likes.';

const EV: Record<string, EventDef> = {
  filibuster_day: {
    id: 'filibuster_day', image: '🌇', title: () => 'Until Sunset',
    valid: (s, c) => s.player.inRome && !player(s).exiled && ok(E(s, c)) && (c.mid ? !!live(s, c) : true),
    text: (s, c) => {
      const m = live(s, c);
      const cato = s.year > -60 ? ' Cato killed a request of Caesar\'s this way, and men still talk of it.' : '';
      if (m) {
        const [yes, no] = inHouse(m, projectedVotes(s, m, 'against'));
        return `${nameOf(s, c)} has moved "${m.title}", and the House is with him: ${yes} for and ${no} against by the count of heads, even with your vote and your friends'.\n\nBut ${sunset.charAt(0).toLowerCase()}${sunset.slice(1)}${cato} It is the fourth hour of the day, and you will be asked for your opinion before noon.`;
      }
      return `${nameOf(s, c)} rises to move ${BILLS[Number(c.bill) % BILLS.length]}. He has counted his votes, and he has them.\n\nBut ${sunset.charAt(0).toLowerCase()}${sunset.slice(1)}${cato} It is the fourth hour of the day, and you will be asked for your opinion before noon.`;
    },
    options: [
      { label: 'Rise, and talk until the sun goes down.',
        hint: (s, c) => `Health −${TALK_HEALTH}, stress +${TALK_STRESS}. Oratory and endurance ${pct(talkOdds(s))}: ${live(s, c) ? 'the motion lapses' : 'his bill dies'} (dignitas +${WIN_DIGNITAS}${killText(s, c) ? `, ${killText(s, c)}` : ''}, ${nameOf(s, c)} −${SPITE}); otherwise your voice fails before sunset (dignitas −${FAIL_DIGNITAS}, ${c.mid ? `every bloc +${pts(HARDEN)} points for the motion` : passText})`,
        blocked: (s) => (player(s).health < TOO_ILL ? `You are too ill to stand from the fourth hour to sunset (health under ${TOO_ILL})` : null),
        effect: (s, c) => talk(s, c) },
      { label: 'Let it go to the vote.',
        hint: (_s, c) => (c.mid ? `Stress −${YIELD_CALM}; the motion is voted on as it stands` : `Stress −${YIELD_CALM}; his bill passes (${passText})`),
        effect: (s, c) => fx.join('You give your opinion in a sentence and sit down. There will be other days', fx.stress(s, -YIELD_CALM), c.mid ? '' : carried(s, c)) },
      { label: 'Send him word: you will sit down, for a price.',
        hint: (s, c) => `Intrigue ${pct(E(s, c) ? bargainOdds(s, E(s, c)) : fx.checkChance(s, 'intrigue', 8))}: he owes you a favour, a vote you can call in (${nameOf(s, c)} +${BARGAIN_WARM}${c.mid ? '' : `; his bill passes, his dignitas +${BILL_DIGNITAS}`}); otherwise he tells the House your silence was for sale (dignitas −${BARGAIN_SHAME}, ${nameOf(s, c)} −${BARGAIN_COLD}${c.mid ? '' : `; ${passText}`})`,
        blocked: (s, c) => (s.player.favours.some((f) => f.personId === String(c.aid) && f.dir === 'due') ? 'He already owes you a favour' : null),
        effect: (s, c) => bargain(s, c) },
    ],
  },
  filibuster_against: {
    id: 'filibuster_against', image: '🌇', title: (s, c) => `${nameOf(s, c)} Talks Out the Day`,
    valid: (s, c) => { const m = live(s, c); return !!m && mine(s, m) && s.player.inRome && !player(s).exiled && ok(E(s, c)); },
    text: (s, c) => {
      const m = live(s, c);
      const [yes, no] = m ? inHouse(m, projectedVotes(s, m, 'for')) : [0, 0];
      const consul = player(s).currentOffice === 'consul';
      return `Your bill is before the House${m ? `: "${m.title}"` : ''}. By your count it has ${yes} votes for and ${no} against. Then ${nameOf(s, c)} is asked for his opinion, stands, and begins with Romulus. By noon he has reached the kings; by the ninth hour, the war with Pyrrhus. ${sunset} He can do this at every sitting.${consul ? '\n\nYou are presiding, and your lictors stand at the door with the fasces.' : ''}${s.year > -59 ? ' Caesar, as consul, had Cato dragged off to prison for this, and senators walked out behind him.' : ''}`;
    },
    options: [
      { label: 'Order your lictors to take him to prison.',
        hint: (s, c) => `${pct(E(s, c) ? walkoutOdds(s, E(s, c)) : 0.3)} the senators rise and follow him out (dignitas −${WALKOUT_DIGNITAS}, the Optimates −${WALKOUT_STANDING}, every bloc −${pts(WALKOUT)} points for your motion, his dignitas +${MARTYR}); otherwise the House sits in silence and your bill comes to the vote (the Optimates −${LICTOR_STANDING}, his dignitas −${HUMBLED}). Either way ${nameOf(s, c)} −${LICTOR_SPITE}, and his house remembers`,
        blocked: (s) => (player(s).currentOffice === 'consul' ? null : 'Only the consul presiding can have a senator taken away'),
        effect: (s, c) => lictor(s, c) },
      { label: 'Sit, and wait for his voice to fail.',
        hint: (s, c) => `Stress +${WAIT_STRESS}; ${pct(E(s, c) ? tireOdds(s, E(s, c)) : 0.3)} he tires before sunset and the vote is taken; otherwise the sun sets on him still talking and your motion lapses (you may bring it again another month)`,
        effect: (s, c) => wait(s, c) },
      { label: 'Pass him a note with a price in it.',
        labelFn: (s, c) => (E(s, c) ? `Pass him a note offering ${bribe(s, E(s, c)).toLocaleString('en-US')} denarii.` : 'Pass him a note with a price in it.'),
        hint: (s, c) => { const price = E(s, c) ? bribe(s, E(s, c)) : 3000; return `−${price.toLocaleString('en-US')} denarii; ${pct(E(s, c) ? buyOdds(s, E(s, c)) : 0.5)} he sits down and the vote is taken; otherwise he reads your note to the House (dignitas −${BUY_SHAME}) and talks until sunset: your motion lapses`; },
        blocked: (s, c) => { const e = E(s, c); return e && s.player.money < bribe(s, e) ? `You need ${bribe(s, e).toLocaleString('en-US')} denarii` : null; },
        effect: (s, c) => buy(s, c) },
    ],
  },
};
Object.assign(EVENTS, EV);
