// The challenge (R791). A man comes out in front of their line and asks whether Rome has anybody. It happened to the Romans
// often enough for them to have rules about it: Titus Manlius asked for leave, killed his Gaul on the bridge over the Anio and took the
// torque from his neck (Livy 7.10); his son did not ask, killed his man as well, and his own father had him beheaded for it
// (Livy 8.7); Scipio Aemilianus, a young officer, went out to a Spaniard at Intercatia (Polybius 35.5, Appian, Iberica 53).
//
// A soldier or a young officer in the field is asked once soon after his war begins, and seldom again. If he goes, it is
// the single combat of Conquest (conquest/duel.ts), played or settled as he has chosen for the front rank (engine/pugna.ts).
import { EVENTS, type EventDef } from './events';
import type { FoeLook } from './stage';
import { foeLook } from './stage';
import type { GameState, War } from './types';
import { absMonth } from './courts';
import { chanceIn, newDuel, type Certamen } from './conquest/duel';
import { FOREIGN } from './conquest/duxNames';
import { loseComrade } from './contubernium';
import { playerDies } from './family';
import { chance, clamp } from './rng';
import { edge, noteFight } from './manus'; // what fighting has taught him (R885)
import { atWar, comrade, comradeOdds, noticed } from './soldier';
import { comradeMid, enemyHere, nickOf } from './soldierState';
import { addOpinion, player, shortName, yearLabel } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
/** Peoples whose best men came out before the line. Carthage, the Greeks, a revolt of slaves and other Romans did not fight so. */
const THEIRS: ReadonlySet<FoeLook> = new Set(['tribes', 'dacians', 'hillmen', 'riders', 'mailed']);
const PEOPLE: Partial<Record<FoeLook, [what: string, wears: string]>> = {
  tribes: ['a head taller than anybody you have met', 'a gold torque as thick as a thumb'], dacians: ['in a nobleman\'s cap, with a sword as long as his arm', 'a gold ring on his arm, up by the shoulder'],
  hillmen: ['small and broad, off a horse that he has let go', 'a silver collar with a wolf on it'], riders: ['off a horse on which he has been up and down twice to be looked at', 'a string of gold beads in his hair'],
  mailed: ['in scales down to the ankles', 'a gold buckle that you can see from here'],
};
const JEWS = /jew|judae/i;
/** Jonathan, who came out before the Temple and called for the best of the Romans, was a small man, and nothing to look at (Josephus, Jewish War 6.169). */
const lookOf = (war: string): [what: string, wears: string] => (JEWS.test(war) ? ['small, in a coat of mail that was made for somebody else', 'a silver ring with one word on it, which nobody here can read'] : PEOPLE[foeLook(war)] ?? PEOPLE.tribes!);
/** the war that he stands in the field for, as a soldier or on a general's staff */
export function warOfHis(s: GameState): War | undefined {
  const sol = s.player.soldier, w = sol ? atWar(s, sol) : s.player.staffPost ? s.world.wars.find((x) => x.province === s.player.staffPost!.province) : undefined;
  return w && enemyHere(s, w) && THEIRS.has(foeLook(w.name)) ? w : undefined;
}
/** A Goth has a Goth's name and a Sarmatian a Sarmatian's, though they are drawn as the Gauls and the Palmyrenes are (Ammianus 17.12, 31.3–6; Tacitus, Annals 2.62, 11.18). */
export function championNames(war: string): string[] {
  if (/sarmat|roxolan|iazyg|\balan/i.test(war)) return ['Zizais', 'Rumo', 'Zinafer', 'Fragiledus', 'Usafer', 'Zanticus', 'Babai', 'Beuca'];
  if (/persian|parthia/i.test(war)) return ['Surena', 'Mithrenes', 'Vologases', 'Artabanus', 'Narseus', 'Merena', 'Phraates', 'Sinnaces'];
  if (/cniva|goth|vandal|german|marcoman|quadi|aleman|frank|cimbri|teuton|cherusc|arminius|chatti|sueb|ariovist|jut|saxon/i.test(war)) return ['Respa', 'Veduco', 'Vadomar', 'Hortarius', 'Catualda', 'Gannascus', 'Malorix', 'Saphrax', 'Alatheus', 'Segimer'];
  if (JEWS.test(war)) return ['Jonathan', 'Eleazar', 'Simon', 'Judas', 'Malachias', 'Netiras', 'Tephthaeus', 'Silas', 'Alexas', 'Gyphthaeus']; // Josephus, Jewish War 3.11, 3.233, 5.474, 6.92, 6.148
  return FOREIGN[foeLook(war) as Exclude<FoeLook, 'romans'>];
}
const camp = (s: GameState): boolean => s.month >= 10 || s.month <= 1;
/** He goes out as a man with his skill goes, and a fight by hand can be better than that. */
export const DEATH = 0.15, WOUND = 20, LATE = 8, GREEN = 24;
/** Nobody loses the man that he has only just made to a fight that comes in his first spring: for two years his friends are in time (R798). */
export const deathOdds = (s: GameState): number => (s.stats.monthsPlayed < GREEN ? 0 : DEATH);
const downHint = (s: GameState, of: string): string => { const d = deathOdds(s); return `Health −${WOUND}${d ? `, and ${p100(d)} that you ${of}` : ''}`; };
export const winOdds = (s: GameState): number => clamp(fx.checkChance(s, 'martial', 8) + edge(s) - (100 - player(s).health) / 250, 0.15, 0.85);
export const leaveOdds = (s: GameState): number => { const sol = s.player.soldier, g = s.people[s.player.staffPost?.governorId ?? '']; return clamp(sol ? 0.45 + sol.regard / 200 : 0.6 + (g?.opinion ?? 0) / 250, 0.3, 0.9); };
const p100 = (p: number): string => `${Math.round(p * 100)}%`;
const general = (s: GameState): string => { const g = s.people[s.player.staffPost?.governorId ?? '']; return g ? shortName(g) : 'the general'; };
const thinks = (s: GameState, n: number, why: string): string => { const sol = s.player.soldier, g = s.people[s.player.staffPost?.governorId ?? '']; if (sol) { sol.regard = clamp(sol.regard + n, 0, 100); return `officers' regard ${n > 0 ? '+' : '−'}${Math.abs(n)}`; } if (!g) return ''; addOpinion(g, n, why); return `${shortName(g)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}`; };
const thinksHint = (s: GameState, n: number): string => (s.player.soldier ? `officers' regard ${n > 0 ? '+' : '−'}${Math.abs(n)}` : `${general(s)}'s opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}`);
const fightHint = (s: GameState): string => `you fight him yourself (settled, ${p100(winOdds(s))}) for Dignitas +6, ${PRIZE} denarii and the war +3; if you go down, ${downHint(s, 'die of it')}`;
const out = (s: GameState, c: Ctx, leave: 0 | 1): void => { s.pending.unshift({ eventId: 'prov_single', ctx: { war: c.war, foe: c.foe, leave } }); };
/** The gold is worth more to a soldier than to a senator's son. */
const PRIZE = 250;

const call: EventDef = {
  id: 'prov_call', image: '🗡', arc: { id: 'provocatio', stage: 1, of: 2 }, title: () => 'Is There Nobody?', valid: (s) => !!warOfHis(s),
  text: (s, c) => { const w = s.world.wars.find((x) => x.id === c.war), [what, wears] = lookOf(w?.name ?? ''); return `Both lines have been standing for an hour, and nobody has thrown anything. Then a man comes out of theirs, ${what}. He walks halfway, stops, and shouts something. He is called ${c.foe}, says the man behind you who knows a little of it, and he would like to know whether Rome has anybody.\n\nHe wears ${wears}. ${s.player.soldier ? 'The whole rank is looking at its feet.' : `Behind you ${general(s)}'s staff has begun to talk about the weather.`} He laughs, and puts his tongue out.`; },
  options: [
    { label: 'Ask the general\'s leave, and go.', hint: (s) => `${p100(leaveOdds(s))} he gives it: ${fightHint(s)}; otherwise another man is sent, and you stand and watch (stress +3)`,
      effect: (s, c) => { if (fx.roll(s, leaveOdds(s))) { out(s, c, 1); return 'He looks at you for some time. "Take a shorter sword," he says.'; } return fx.join('"Not you," he says. He sends an old hand with grey hair, who takes his time, and comes back with something gold in his hand', fx.stress(s, 3)); } },
    { label: 'Go, before anybody can forbid it.', hint: (s) => `${thinksHint(s, -LATE)} in any case; ${fightHint(s)}`, effect: (s, c) => { out(s, c, 0); return fx.join('Somebody calls your name, and then somebody with a louder voice does. You are already past the front rank', thinks(s, -LATE, 'went out to fight without leave')); } },
    { label: 'Tell him who the biggest man in the tent is.', labelFn: (s) => `"${cap(nickOf(comrade(s)))} is bigger than I am."`, hidden: (s) => !s.player.soldier?.comrades.length, blocked: (s) => (s.player.soldier?.comrades.length ? null : 'Nobody near you is bigger than you are.'), hint: (s) => `${p100(comradeOdds(s))} he comes back: bond +6; otherwise he is dead, and bond −8`,
      effect: (s) => { const sol = s.player.soldier; if (!sol?.comrades.length) return 'Nobody near you is bigger than you are.'; const who = comrade(s), ok = fx.roll(s, comradeOdds(s)); sol.bond = clamp(sol.bond + (ok ? 6 : -8), 0, 100); if (ok) return `${cap(nickOf(who))} looks at you, spits, and goes. He is back before the horns have stopped, out of breath, with gold round his neck, and he will not let you forget who sent him. Bond with your tentmates +6.`; loseComrade(s, 'battle', who); return `${cap(comradeMid(who))} looks at you, spits, and goes. He does not come back. Nobody in the tent says anything about it, and they go on not saying it. Bond with your tentmates −8.`; } },
    { label: 'Look at your feet.', hint: () => 'stress +2', effect: (s) => fx.join('He waits a little longer. Then he turns his back on eight thousand Romans, slowly, and walks home', fx.stress(s, 2)) },
  ],
};
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
/** What it was worth, and what it cost: the same for a fight by hand and for one that is settled. */
function came(s: GameState, c: Ctx, how: NonNullable<Certamen['over']>, wounds: number): string {
  const sol = s.player.soldier, w = s.world.wars.find((x) => x.id === c.war), pc = player(s), foe = String(c.foe), leave = !!Number(c.leave), hurt = how === 'lost' ? WOUND : wounds * 6, parts: string[] = [];
  if (sol) { sol.lastFight = absMonth(s); if (hurt) { sol.wounds++; if (sol.season) sol.season.wounds++; } }
  if (how === 'won') {
    parts.push(`${foe} is down. For a moment there is no sound at all, and then there is a great deal of it. You take the gold from him yourself: it is still warm`, fx.dignitas(s, 6), fx.money(s, PRIZE));
    if (sol) parts.push(noticed(s, sol, 7, leave ? 5 : 0)); else parts.push(fx.popularity(s, 3), leave ? thinks(s, 8, 'killed their champion before both armies') : '');
    if (w) { w.progress = Math.min(w.hist ? 90 : 100, w.progress + 3); parts.push('the war +3'); }
    if (!leave) parts.push('The general gives you a crown for it in the morning, and in the afternoon he tells you what Titus Manlius did with his son');
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} killed ${foe} between the two armies, and took his gold.`);
  } else if (how === 'drawn') { parts.push('The horns call you both back. He points at you with his sword, which may be a compliment', fx.dignitas(s, 2)); if (sol) parts.push(noticed(s, sol, 2, leave ? 1 : 0)); }
  else if (how === 'fled') { parts.push('You are back among your own men, and they make room for you, a little more than you need', fx.dignitas(s, -3), fx.stress(s, 5)); if (sol) parts.push(noticed(s, sol, -2, -2)); }
  else {
    if (chance(s, deathOdds(s))) { playerDies(s, `at the hands of ${foe}, between the two armies`); return 'They carry you back on your shield. He let them come and fetch you.'; }
    parts.push('You are lying down, and he is standing over you, and then there are Roman legs all round you. They have run out and dragged you in', fx.stress(s, 4));
  }
  if (hurt) parts.push(fx.health(s, -hurt));
  parts.push(noteFight(s, how === 'won'));
  return fx.join(...parts.filter(Boolean));
}
const single: EventDef = {
  id: 'prov_single', image: '🗡', arc: { id: 'provocatio', stage: 2, of: 2 }, title: (_s, c) => `Between the Lines: ${c.foe}`, valid: (s) => !!s.player.soldier || !!s.player.staffPost,
  text: (_s, c) => `It is farther than it looked. When you stop you can hear his breath, and the flies. ${c.foe} looks at your shield, and at you, and is no longer laughing.`,
  options: [{ label: 'Fight him.', hint: (s) => `${p100(winOdds(s))} he goes down: Dignitas +6, ${PRIZE} denarii${s.player.soldier ? ', renown +7' : ''}, the war +3; otherwise ${downHint(s, 'die')}`, effect: (s, c) => came(s, c, fx.roll(s, winOdds(s)) ? 'won' : 'lost', 0) }],
};
Object.assign(EVENTS, { prov_call: call, prov_single: single });

/** The fight by hand: the same man, and a little better for whoever reads him. */
export const beginSingle = (s: GameState, c: Ctx): Certamen => newDuel(s, { name: String(c.foe), p: clamp(winOdds(s) + 0.1, 0.2, 0.85), health: player(s).health });
export const endSingle = (s: GameState, c: Ctx, d: Certamen): string => came(s, c, d.over!, 3 - d.me.hp);
export const singleOdds = (d: Certamen): number => chanceIn(d, 120);

/** the first of them comes soon; after it there are years between, and three are enough for one man */
const FIRST = 1, YEARS = 5, MOST = 3;
export function provocatioMonthly(s: GameState): void {
  if (s.gameOver || camp(s) || player(s).health < 60) return; const w = warOfHis(s); if (!w) return;
  const n = s.flags.provN ?? 0, now = absMonth(s);
  // the first of them is worth more than a quiet table: it comes beside whatever else the month brought, if that is no fight
  if (s.pending.length > (n ? 0 : 2) || s.pending.some((p) => /fight|battle|siege|storm|hwc_|clades_/.test(p.eventId))) return;
  if (n >= MOST || (n > 0 && now - (s.flags.provAt ?? -1e6) < YEARS * 12) || s.stats.monthsPlayed < FIRST) return;
  s.flags.provN = n + 1; s.flags.provAt = now;
  const names = championNames(w.name); s.pending.push({ eventId: 'prov_call', ctx: { war: w.id, foe: names[Math.abs(now * 7 + s.seed) % names.length] } });
}
