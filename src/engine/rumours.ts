// Forum rumours: what men say on the steps of the Basilica this month. A pure function of the state
// (no RNG is consumed), so the same month always shows the same talk.
import { toPolls } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { OFFICES } from '../data/offices';
import { festivalOf } from './religionState';
import { bioIn, fateOf } from '../data/contemporaries';
import { contemporaries, figureOf } from './contemporaries';
import { age, shortName } from './util';

const hash = (n: number) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 13; x = Math.imul(x, 1274126177) >>> 0; return (x ^ (x >>> 16)) >>> 0; };

function highest(p: Person): string | undefined {
  const order = ['military_tribune', 'quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul', 'censor', 'dictator', 'princeps'];
  let best: string | undefined;
  for (const o of p.offices) if (order.indexOf(o.office) > order.indexOf(best ?? '')) best = o.office;
  return best;
}

export function rumours(s: GameState, n = 3): string[] {
  const out: string[] = [];
  const w = s.world;
  // the state of things
  if (w.grain < 35) out.push('The bakers on the Aventine are rationing loaves. Men say the grain fleet is held back by speculators — and name a senator.');
  if (w.plebUnrest > 65) out.push('There was stone-throwing at the Rostra yesterday. The shopkeepers have put up their shutters early all week.');
  if (w.stability < 30) out.push('Old men in the Forum say they have never seen the city like this, not since the Gracchi. Some are sending their silver to the country.');
  if (w.corruption > 65) out.push('"Everything in Rome is for sale," a Numidian king said once. In the taverns they are saying it again.');
  if (w.slaveUnrest > 60) out.push('A runaway was crucified on the Esquiline; the bailiffs say the herdsmen of the south are arming.');
  if (w.alliesDiscontent > 70 && !imperialNames(s)) out.push('The Marsi and Samnites in the city have stopped buying at Roman stalls. Something is being sworn in the hill towns.');
  for (const war of w.wars.slice(0, 2)) {
    const foe = `the war against ${/^(Rebel|Rebels) /.test(war.name) ? war.name[0].toLowerCase() + war.name.slice(1) : war.name}`;
    const cmd = war.commanderId ? s.people[war.commanderId] : undefined;
    out.push(war.progress < -30 ? `Bad news from ${foe}: letters speak of a lost camp, and ${cmd ? shortName(cmd) + ' is blamed' : 'no one will say who commands'}.`
      : war.progress > 40 ? `They say ${foe} is all but won${cmd ? `, and ${shortName(cmd)} is already measuring the Sacred Way for his triumph` : ''}.`
      : `Nobody knows how ${foe} goes. The contractors who supply the legions are raising their prices.`);
  }
  const pax = s.religion?.pax ?? 60;
  if (pax < 30) out.push('A calf born with two heads at Reate, blood in the rain at Ostia: the haruspices are busy, and the people are frightened.');
  // the season
  const fest = festivalOf(s.year, s.month);
  if (fest) out.push(`The city is getting ready for the ${fest}.`);
  if (!imperialNames(s) && toPolls(s) >= 0 && toPolls(s) <= 2) out.push('The candidates in their whitened togas are working the Forum from dawn; the bribery agents are seen at the tribal headquarters after dark.');
  // the Palatine
  const pr = imperialNames(s) && s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
  if (pr?.alive) {
    const name = s.sflags.scenario === 'tiberius' && pr.styled ? pr.styled : pr.cognomen ?? pr.nomen;
    const tr = pr.traits;
    // Tiberius kept no company with the Guard, sat at the end of the praetor's bench, and never came back from Capri (Annals 1.75, 4.67)
    if (pr.hist === 'tiberius_c') out.push(s.year >= 27 ? 'Boats go to Capri every day, with letters, and fish. The fish comes back.' : 'Caesar sat in the praetor\'s court again, right at the end of the bench, so as not to turn the praetor out of his chair. Justice was done, and nobody enjoyed it.');
    if (pr.hist === 'tiberius_c' && s.year < 24) { /* the trials had hardly begun */ }
    else if (tr.includes('wrathful') || tr.includes('deceitful')) out.push(`Another senator has been found to have "opened his veins" on a hint from the Palatine. Men are careful what they say about ${name} at dinner.`);
    if (tr.includes('epicurean')) out.push(`${name} gave a banquet that lasted from noon to midnight; the guests went home with gold and very nervous.`);
    if (pr.hist !== 'tiberius_c' && (tr.includes('veteran') || tr.includes('brave'))) out.push(`${name} walks with the Guard like a common soldier, and the legions love him for it.`);
    if (age(s, pr) > 60) out.push(`${name} looks old. Everyone is wondering, quietly, who comes next.`);
    // Galba's spring of 68: Constantine's legions are in Gaul, and his march is told in its own scenes
    if (s.sflags.pretender && s.people[s.sflags.pretender]?.alive && s.people[s.sflags.pretender].hist !== 'constantine') { const g = s.people[s.sflags.pretender]; out.push(`Letters from Spain: the legions there talk of ${g.cognomen ?? g.nomen}. In Gaul, the governor ${['will not answer the Princeps\' letters', 'is minting his own coins', 'has torn down the imperial images'][s.month % 3]}.`); }
  }
  // famous men
  const famous = contemporaries(s).filter((p) => p.alive);
  for (const p of famous) {
    const f = figureOf(p)!;
    const next = fateOf(s, f).find(([, y]) => y > s.year);
    const a = age(s, p);
    if (p.currentOffice && p.currentOffice !== 'princeps' && OFFICES[p.currentOffice]) out.push(`${shortName(p)}, ${OFFICES[p.currentOffice].name.toLowerCase()} this year, was seen ${['dining with the tax-farmers', 'in a temper on the Rostra', 'at the baths with his clients', 'in close talk with the augurs', 'buying a house on the Palatine'][hash(a + s.month) % 5]}.`);
    else if (next && next[1] - s.year <= 2) out.push(`They say ${shortName(p)} means to stand for ${OFFICES[next[0]]?.name.toLowerCase() ?? next[0]} soon.`);
    // a young man's starting biography holds only for the first few years of the game
    else if (highest(p) === undefined && a < 30 && s.stats.monthsPlayed < 72) out.push(`Young ${shortName(p)} is being talked about. ${bioIn(s, f).bio.split('. ').slice(-1)[0]}`);
  }
  for (const p of contemporaries(s).filter((x) => !x.alive && x.deathYear === s.year)) out.push(`The whole city is talking about the death of ${shortName(p)}.`);
  if (!out.length) out.push('Nothing much: the price of fish, a fire in the Subura, a senator\'s son in trouble with an actress.');
  // pick n, rotating by month
  const seed = hash(s.year * 12 + s.month);
  return out.map((r, i) => ({ r, k: hash(seed + i * 977) })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.r);
}
