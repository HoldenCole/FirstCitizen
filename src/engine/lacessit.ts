// Attacked in the House (R543). In a debate one man goes for the player, or for the motion the player has brought: Cato's
// quarrels with the Scipios, Cicero and Clodius, Helvidius Priscus and Eprius Marcellus were fought across the benches
// in front of everybody. The player answers the point, turns it upon him, lets it pass, or (while there is a free
// Republic) talks out the day. At most twice in one debate, counting the answer to a speech (engine/altercatio.ts).
// What came of it is remembered: by the man, by his house, by somebody who was listening, and at the next attack.
import type { GameState, Motion, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { AGAIN, ANSWER, CHARGES, TURNED, TURNED_ILL, type Charge } from '../data/lacessitLines';
import { bonded } from './bonds';
import { chance, clamp } from './rng';
import { FACTIONS, filibuster, filibusterChance, motionStance } from './senate';
import { SHIFT } from './altercatio';
import { lastClash, lineFor, sideOf } from './curiaDay';
import { republic } from './filibuster';
import { enemyOf, remember } from './rivalState';
import { tellIndex } from './told';
import { addOpinion, age, hasHeld, player, rankOf, shortName, stat, wearsPurple, yearLabel } from './util';
import * as fx from './effects';

const COOLDOWN = 7, CHANCE = 0.22, SECOND = 0.35;
const LOST = SHIFT * 0.8, PASSED = 0.02, TALK_STRESS = 6;
const pct = (p: number) => `${Math.round(p * 100)}%`;
type Ctx = Record<string, unknown>;

const live = (s: GameState, c: Ctx): Motion | undefined => (s.senate.motion?.id === c.mid && !s.senate.motion!.vetoed ? s.senate.motion : undefined);
const him = (s: GameState, c: Ctx): Person => s.people[String(c.aid)];
const mine = (s: GameState, m: Motion) => m.proposerId === s.playerId || m.params?.sponsor === s.playerId;

/** What can truly be said against the player. */
export function chargesOf(s: GameState): Charge[] {
  const pc = player(s), a = age(s, pc), out: Charge[] = [];
  if (s.player.money < 0 || (s.player.debts?.length ?? 0) > 0) out.push('debt');
  if (s.families[s.playerFamilyId].prestige < 20) out.push('newman');
  if (s.player.money > 600_000) out.push('rich');
  if (a < 36) out.push('young');
  if (a >= 68) out.push('old');
  if (s.player.repetundaeRisk > 15) out.push('province');
  if (s.player.trial) out.push('trial');
  if (rankOf(s, pc) <= 2 && !hasHeld(pc, 'aedile') && !hasHeld(pc, 'tribune_plebs') && s.flags.curiaAt === undefined && a >= 36) out.push('silent');
  if (s.player.style === 'splendid') out.push('show');
  return out;
}
const CHARGE_KEYS = Object.keys(CHARGES) as Charge[];
/** Whose turn it is among the true charges: the ones not brought yet in this life, then the plain one. */
function nextCharge(s: GameState, not?: string): Charge {
  const fits = [...chargesOf(s), 'plain' as Charge].filter((x) => x !== not).map((x) => CHARGE_KEYS.indexOf(x));
  return fits.length ? CHARGE_KEYS[tellIndex(s, 'lac_charge', fits)] : 'plain';
}

/** Which way a man is on the motion: what he said in the debate, or what his side thinks. */
const sideHe = (m: Motion, p: Person): 'for' | 'against' => m.debate?.find((d) => d.speakerId === p.id)?.stance ?? (m.proposerId === p.id || motionStance(m)[p.faction] >= 0 ? 'for' : 'against');
const can = (s: GameState, p: Person | undefined): p is Person => !!p && p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !wearsPurple(s, p) && !bonded(s, p.id);

/** One man goes for the player: a man he has quarrelled with before, an enemy, or, over his own motion, whoever is against it. */
export function attackerOf(s: GameState, m: Motion): Person | undefined {
  const old = lastClash(s), p = old && s.people[old.pid];
  const against = (x: Person) => !mine(s, m) || sideHe(m, x) === 'against';
  if (can(s, p) && p.opinion < 0 && against(p)) return p;
  if (mine(s, m)) {
    const foe = (m.debate ?? []).filter((d) => d.stance === 'against' && !d.hedge).map((d) => s.people[d.speakerId]).find((x) => can(s, x) && x.opinion < 25);
    if (foe) return foe;
  }
  return enemyOf(s, (x) => !bonded(s, x.id) && against(x));
}

function scene(s: GameState, m: Motion, p: Person, round: number, not?: string): void {
  const stance = sideHe(m, p);
  const point = mine(s, m) ? lineFor(s, m, sideOf(stance)) : '';
  const charge = point ? '' : nextCharge(s, not);
  const n = charge ? tellIndex(s, `lac_${charge}`, CHARGES[charge as Charge].map((_, i) => i)) : 0;
  const answer = point ? lineFor(s, m, sideOf(stance === 'for' ? 'against' : 'for')) : '';
  m.clash = (m.clash ?? 0) + 1;
  s.pending.push({ eventId: 'curia_lacessit', ctx: { mid: m.id, aid: p.id, stance, point, charge, n, answer, round, again: round > 1 ? tellIndex(s, 'lac_again', AGAIN.map((_, i) => i)) : 0 } });
}

export function lacessitMonthly(s: GameState): void {
  const pc = player(s), m = s.senate.motion;
  if (!m || m.route !== 'senate' || m.vetoed || m.clash || s.gameOver || s.pending.length || !pc.senator || pc.exiled || !s.player.inRome || wearsPurple(s, pc)) return;
  if (s.flags.lacessitAt !== undefined && s.stats.monthsPlayed - s.flags.lacessitAt < COOLDOWN) return;
  if (!chance(s, CHANCE * (mine(s, m) ? 2 : 1))) return;
  const p = attackerOf(s, m);
  if (!p) return;
  s.flags.lacessitAt = s.stats.monthsPlayed;
  scene(s, m, p, 1);
}

/** Answer him on the thing itself: oratory, and what you know. */
export const pointOdds = (s: GameState) => clamp(0.32 + stat(player(s), 'oratory') * 0.025 + stat(player(s), 'learning') * 0.012, 0.08, 0.92);
/** Turn it upon him: intrigue, and a man you have beaten before is easier to beat again. */
export const turnOdds = (s: GameState, p?: Person) => clamp(0.25 + stat(player(s), 'intrigue') * 0.03 + (lastClash(s)?.pid === p?.id ? (lastClash(s)!.won ? 0.08 : -0.08) : 0), 0.08, 0.92);

const move = (m: Motion, d: number) => { for (const f of FACTIONS) m.support[f] = clamp(m.support[f] + d, 0.01, 0.99); };
const moveText = (d: number) => `Every bloc ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)} points for the motion`;
const note = (s: GameState, p: Person, won: 0 | 1, m: Motion) => { s.sflags.curiaClash = `${p.id}|${s.year}|${won}|${m.title.replace(/\|/g, ' ')}`; };

/** He may not have done: once more in the same debate. */
function mayGoOn(s: GameState, c: Ctx, m: Motion, p: Person): string {
  if ((m.clash ?? 0) >= 2 || !chance(s, SECOND)) return '';
  scene(s, m, p, 2, String(c.charge));
  return `${shortName(p)} is still on his feet`;
}
const senior = (s: GameState, m: Motion, p: Person): Person | undefined => (m.debate ?? []).map((d) => s.people[d.speakerId]).find((x) => can(s, x) && x.id !== p.id && x.familyId !== p.familyId);

function answer(s: GameState, c: Ctx): string {
  const m = live(s, c)!, p = him(s, c), dir = c.stance === 'for' ? -1 : 1;
  if (fx.roll(s, pointOdds(s))) {
    move(m, dir * SHIFT);
    addOpinion(p, -4, `You answered him in the House over "${m.title}"`);
    const w = senior(s, m, p);
    if (w) addOpinion(w, 3, `He heard you answer ${shortName(p)} in the House`);
    note(s, p, 1, m);
    const said = c.answer ? `"${c.answer}" You take his points in the order in which he made them, and by the third he has stopped shaking his head.` : ANSWER[c.charge as Charge] ?? ANSWER.plain;
    return fx.join(said, fx.dignitas(s, 2), moveText(dir * SHIFT), `${shortName(p)} −4`, w ? `${shortName(w)}, who was listening, +3` : '', mayGoOn(s, c, m, p));
  }
  move(m, -dir * LOST);
  note(s, p, 0, m);
  return fx.join('You answer the thing that he said first, and he has moved on to the thing that he said last. The House follows him.', fx.dignitas(s, -2), moveText(-dir * LOST), mayGoOn(s, c, m, p));
}

function turn(s: GameState, c: Ctx): string {
  const m = live(s, c)!, p = him(s, c), dir = c.stance === 'for' ? -1 : 1;
  if (fx.roll(s, turnOdds(s, p))) {
    move(m, dir * SHIFT);
    p.dignitas = Math.max(0, p.dignitas - 3);
    addOpinion(p, -12, `You made the House laugh at him over "${m.title}"`);
    remember(s, p.familyId, `you made the House laugh at ${shortName(p)}`, 'insult');
    note(s, p, 1, m);
    return fx.join(TURNED[tellIndex(s, 'lac_turn', TURNED.map((_, i) => i))], fx.dignitas(s, 3), moveText(dir * SHIFT), `his dignitas −3, his opinion −12, and his house will remember it`, mayGoOn(s, c, m, p));
  }
  move(m, -dir * LOST);
  addOpinion(p, -4, 'You tried to make the House laugh at him');
  note(s, p, 0, m);
  return fx.join(TURNED_ILL[tellIndex(s, 'lac_ill', TURNED_ILL.map((_, i) => i))], fx.dignitas(s, -3), moveText(-dir * LOST), `${shortName(p)} −4`);
}

function letPass(s: GameState, c: Ctx): string {
  const m = live(s, c)!, p = him(s, c), dir = c.stance === 'for' ? -1 : 1;
  move(m, -dir * PASSED);
  addOpinion(p, 2, 'You did not answer him in the House');
  return fx.join('You look at the roof until he has done. Some of them take it for contempt, and some for the want of an answer', moveText(-dir * PASSED), `${shortName(p)} +2`, fx.stress(s, 2));
}

/** What the House remembers of the two of them. */
function before(s: GameState, p: Person): string {
  const c = lastClash(s);
  if (c?.pid !== p.id || c.year === s.year) return '';
  return c.won ? ` It is the two of you again. In ${yearLabel(c.year)}, over "${c.about}", you had the better of him, and he has had time to think about it.` : ` It is the two of you again. In ${yearLabel(c.year)}, over "${c.about}", he had the better of you, and several people here saw it.`;
}

const EV: Record<string, EventDef> = {
  curia_lacessit: {
    id: 'curia_lacessit', image: '🏛', title: (s, c) => (Number(c.round) > 1 ? `${shortName(him(s, c))} Goes On` : c.point ? `${shortName(him(s, c))} Attacks Your Motion` : `${shortName(him(s, c))} Names You`),
    valid: (s, c) => !!live(s, c) && !!him(s, c)?.alive && !him(s, c).exiled && s.player.inRome && !player(s).exiled,
    text: (s, c) => {
      const p = him(s, c), m = live(s, c), name = shortName(player(s));
      const said = c.point ? String(c.point) : (CHARGES[c.charge as Charge] ?? CHARGES.plain)[Number(c.n)] ?? CHARGES.plain[0];
      const words = Number(c.round) > 1 ? `${AGAIN[Number(c.again)] ?? AGAIN[0]} ${said}` : said;
      const how = Number(c.round) > 1 ? `${shortName(p)} has not sat down.` : `The debate is on "${m?.title ?? 'the motion'}". ${shortName(p)} is asked, and he speaks to it for as long as it takes to turn round and find you.${before(s, p)}`;
      return `${how}\n\n"${words.replace(/NAME/g, name)}"\n\n${m?.day?.asked === 'never' && Number(c.round) < 2 ? 'You would not have been asked today. But a man who has been named may answer, and the consul is looking at you.' : 'The clerks have stopped writing. The House is looking at you.'}`;
    },
    options: [
      { label: 'Answer the point.',
        hint: (s, c) => `Oratory and learning ${pct(pointOdds(s))}: ${moveText((c.stance === 'for' ? -1 : 1) * SHIFT).toLowerCase()}, dignitas +2, his opinion −4; otherwise ${moveText((c.stance === 'for' ? 1 : -1) * LOST).toLowerCase()}, dignitas −2. He may go on`,
        effect: (s, c) => answer(s, c) },
      { label: 'Turn it upon him.',
        hint: (s, c) => `Intrigue ${pct(turnOdds(s, him(s, c)))}: ${moveText((c.stance === 'for' ? -1 : 1) * SHIFT).toLowerCase()}, dignitas +3, his dignitas −3 and opinion −12, and his house remembers; otherwise ${moveText((c.stance === 'for' ? 1 : -1) * LOST).toLowerCase()}, dignitas −3`,
        effect: (s, c) => turn(s, c) },
      { label: 'Let it pass.',
        hint: (_s, c) => `${moveText((c.stance === 'for' ? 1 : -1) * PASSED)}; his opinion +2, stress +2`,
        effect: (s, c) => letPass(s, c) },
      { label: 'Thank him, take the floor, and keep it until sunset.',
        hint: (s) => `${pct(filibusterChance(s))}: no vote is taken and the motion lapses, dignitas +2, and the blocs remember it by how much they wanted it; otherwise every bloc +4 points for the motion. Stress +${TALK_STRESS} either way`,
        hidden: (s) => !republic(s),
        blocked: (s, c) => { const m = live(s, c); return m && mine(s, m) ? 'It is your own motion that would lapse' : null; },
        effect: (s) => { const r = filibuster(s); return fx.join(r.text, r.ok ? 'dignitas +2' : 'every bloc +4 points for the motion', fx.stress(s, TALK_STRESS)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
