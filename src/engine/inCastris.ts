// A life that begins with an army (R799): forty years old, praetor last year, and a war in his hands on the first day. For the starts at
// which a war is burning that has a map (engine/conquest/vita.ts): he may fight it on the map at once, or month by month as before.
import { EVENTS, type EventDef } from './events';
import { openWar, PER, terms } from './conquest/vita';
import type { GameState } from './types';
import { ARMIES, army } from './inOffice';
import { battleOdds, commandTitle, giveCommand } from './military';
import { hasHeld, player, yearLabel } from './util';
import { PROVINCES } from '../data/world';

/** He takes over the legions of the province in which the war is. No dice of an older start are touched: only this start comes here. */
/** what the first ordinary battle should be worth to him */
const EVEN = 0.45;
army.take = (s: GameState): void => {
  const prov = ARMIES[s.year]; if (!prov || !s.world.wars.some((w) => w.province === prov)) return;
  const pc = player(s);
  pc.stats.martial = Math.max(pc.stats.martial, 11); // a man is not sent to this war for his speeches
  giveCommand(s, 'praetor', prov, { years: 2, legions: 4 });
  const cmd = s.player.command!;
  // legions that have been out here for years, and an enemy who has been fought before: about an even day (tests/r799.test.ts)
  cmd.loyalty = 65;
  for (const l of cmd.roster ?? []) l.veterans = Math.min(90, l.veterans + 40);
  const w = s.world.wars.find((x) => x.id === cmd.war);
  for (let i = 0; w && i < 60 && battleOdds(s, 'steady') < EVEN; i++) w.enemyStrength--;
  s.pending = s.pending.filter((p) => p.eventId !== 'debt_gate' && p.eventId !== 'governor_arrival'); // he left Rome weeks ago, and has seen the tax-farmers
  s.pending.unshift({ eventId: 'intro_castra', ctx: {} });
};
const CAMP: Record<string, string> = {
  hispania_citerior: 'The town is called Numantia. It is on a hill, it has eight thousand men, and it has beaten everybody whom Rome has sent. Your predecessor has shown you round the camp. He walks fast, and he has already packed.',
  italia: 'Hannibal is coming to Italy. Nobody at your table believes that he will bring elephants. You have asked twice where the bridges are, and you have been given two answers.',
  moesia: 'The Danube is frozen, and Cniva\'s Goths have walked over it. The last governor left you a good stove, a bad map, and an army that has not been paid since the summer.',
};
const castra: EventDef = {
  id: 'intro_castra', image: '⛺', title: (s) => `Your Army: ${PROVINCES[s.player.command?.province ?? 'italia'].name}`, valid: (s) => !!s.player.command?.war,
  text: (s) => { const c = s.player.command!, w = s.world.wars.find((x) => x.id === c.war); return `${CAMP[c.province] ?? `The war is with ${w?.name ?? 'the enemy'}, and it is yours.`}\n\nYou are ${commandTitle(s, c.rank ?? (hasHeld(player(s), 'consul') ? 'consul' : 'praetor'), c.province, { imperial: !!c.imperial, extraordinary: !!c.extraordinary })}, with ${c.legions} legions, until the end of ${yearLabel(c.untilYear)}.`; },
  options: [
    { label: 'Unroll the map.', blocked: (s) => (terms(s) ? null : 'There is no map of this war'), hint: (s) => { const t = terms(s); return t ? `you fight this war yourself, on a map of ${t.places} places; a turn is ${PER} months, and you have ${t.months} months. You can hand it to your officers on any day` : 'There is no map of this war'; },
      effect: (s) => { const v = openWar(s), q = v?.c.first; return v ? `They hold down the corners with a lamp, two daggers and a cup. Everybody looks at you.${q ? ` There are raiders out by ${v.map.places[q].name}, only a few bands of them. Begin there.` : ''}` : 'Nobody can find the map.'; } },
    { label: 'Sit down with the reports first.', hint: () => 'the war goes on month by month, and the map stays open to you until your first victory', effect: () => 'There are forty of them. The last is about mules.' },
  ],
};
Object.assign(EVENTS, { intro_castra: castra });
