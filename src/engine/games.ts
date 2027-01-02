// The games you give, as a scene and not a receipt. Roman games were religion first: a slip in the rite (the flute
// stopped, a horse stumbled in the procession) meant they had to be held again from the start (instauratio). They
// were logistics: Caelius begged Cicero, governing Cilicia, for panthers. And they were a contract with the crowd,
// which could demand a gladiator's freedom, or weep for Pompey's elephants and curse the man who gave the show.
// (Gladiators fought at a munus, not at the state's Ludi, so the crowd's demand for mercy belongs to the munus.)
// The aedile's Ludi and a private munus push one of these hitches (not every time); this module stages it.
import { tellIndex } from './told';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, shortName } from './util';
import { addBond } from './bonds';
import { rel } from './religionState';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow } from './foreignState';
import { POWER_DEFS, atSeat } from '../data/powers';
import { hostTown } from './hospites';
import { exterus, knowExterus } from './exteri';

export type Hitch = 'flaw' | 'panthers' | 'crowd';
const pietas = (s: GameState, d: number): string => { const r = rel(s); const b = r.pietas; r.pietas = Math.max(0, Math.min(100, r.pietas + d)); const g = Math.round(r.pietas - b); return g ? `Pietas ${g > 0 ? '+' : '−'}${Math.abs(g)}.` : ''; };
const cost = (c: Record<string, unknown>) => Number(c.cost) || 30_000;
export const repeatCost = (c: Record<string, unknown>) => Math.round(cost(c) / 2);
export const dealerCost = (c: Record<string, unknown>) => Math.round(cost(c) * 0.3);
export const PRODIGY_RISK = 0.3;

/** A man who would send you beasts from abroad: a senator outside your house who likes you. */
export function beastFriend(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.opinion >= 15)
    .sort((a, b) => b.opinion - a.opinion)[0];
}
/** The beasts a land beyond the frontier sends for Rome's games, from the year Rome first saw them (R455): the lions and
 *  leopards of Africa (Sulla's friendship with King Bocchus filled his praetor's games with Libyan beasts, a hundred
 *  maned lions among them, and Bocchus sent the spearmen to hunt them: Plutarch, Sulla 5; Pliny, Natural History 8.53;
 *  Seneca, On the Shortness of Life 13.6), the panthers of the Taurus that Caelius begged of Cicero (Letters to
 *  Friends 2.11, 8.9), Scaurus' hippopotamus and crocodiles from Egypt in 58 BC (Pliny 8.96), the first tiger shown in
 *  Rome, in 11 BC (Pliny 8.65), the aurochs of the German forests (Pliny 8.38), a Caledonian bear (Martial, Spectacles
 *  9). The first of these lands where your house has a guest-friend, at peace with Rome, can send them. */
export const BEAST_LANDS: { power: string; beasts: string; from: number }[] = [
  { power: 'mauri', beasts: 'lions and leopards', from: -227 },
  { power: 'numidia', beasts: 'lions and leopards', from: -227 },
  { power: 'ptolemies', beasts: 'crocodiles and a hippopotamus', from: -58 },
  { power: 'india', beasts: 'a tiger', from: -11 },
  { power: 'cappadocia', beasts: 'panthers from the Taurus', from: -227 },
  { power: 'commagene', beasts: 'panthers from the Taurus', from: -227 },
  { power: 'germans', beasts: 'aurochs and bears', from: -227 },
  { power: 'caledonians', beasts: 'a Caledonian bear', from: 79 },
];
/** Your guest-friend in a land of beasts, if there is one this year. Rolls no dice. */
export function beastHost(s: GameState): { pid: string; name: string; town: string; beasts: string; people: string } | undefined {
  for (const b of BEAST_LANDS) {
    const name = foreignView(s, b.power)?.friend;
    const x = name ? exterus(s, b.power, name) : undefined;
    if (!name || s.year < b.from || x?.at === 'dead' || x?.at === 'gone' || !powersNow(s).some((d) => d.id === b.power) || atWarWithRome(s, b.power)) continue;
    return { pid: b.power, name, town: hostTown(b.power, name, s.year), beasts: b.beasts, people: POWER_DEFS[b.power]?.people ?? 'his people' };
  }
  return undefined;
}
/** The ship that brings them: a third of the dealer's price. */
export const shipCost = (c: Record<string, unknown>) => Math.round(dealerCost(c) / 3);
export const BEAST_FRIEND = { popularity: 3, regard: 2 } as const;
/** How often games go wrong: the state's Ludi more often (a rite can be flawed), a private munus less. */
export const HITCH_CHANCE = { ludi: 0.6, munus: 0.4 } as const;
/** Roll whether the games you just paid for go wrong, and how. Ludi (state festivals) can suffer a ritual flaw. */
export function maybeHitch(s: GameState, kind: 'ludi' | 'munus', paid: number): void {
  if (s.pending.some((e) => e.eventId === 'games_hitch') || !chance(s, HITCH_CHANCE[kind])) return;
  // the same thing does not go wrong twice running: not within four years
  const could = (kind === 'ludi' ? ['flaw', 'panthers'] : s.year > 404 ? ['panthers'] : ['panthers', 'crowd'] as Hitch[]).filter((h) => s.stats.monthsPlayed - (s.flags[`hitch_${h}`] ?? -999) >= 48) as Hitch[];
  if (!could.length) return;
  const hitch = pick(s, could);
  s.flags[`hitch_${hitch}`] = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'games_hitch', ctx: { hitch, kind, cost: paid, v: tellIndex(s, `hitch_${hitch}`, [0, 1, 2]) } });
}

const TITLE: Record<Hitch, string> = { flaw: 'A Flaw in the Rite', panthers: 'The Panthers Have Not Come', crowd: 'The Crowd Demands Mercy' };
/** What goes wrong, told another way each time in a life; the first is an old save's (R894). */
const TEXT: Record<Hitch, string[]> = {
  flaw: ['On the first morning, as the procession enters the Circus, the flute-player stops for breath in the middle of the prayer. The pontiffs confer. A rite broken is a rite not done: the gods have had nothing. By law and custom the games must be held again, from the beginning (instauratio). The crowd does not object to more games. Your steward does.', 'The images of the gods go by in their wagons, and one of the boys who leads the horses lets go of the rein to scratch his nose. Somebody has seen it. Somebody always does. It means that none of it has happened, and that by law and custom all of it must be held again, from the beginning (instauratio). Your steward sits down on the steps.', 'The old priest has said the wrong month. He says it again, rightly, and much louder, and the pontiffs look at one another. By law and custom the games must be held again, from the beginning (instauratio). Four pastry-sellers near the gate have begun to cheer.'],
  panthers: ['The beast hunts were to be the glory of the programme: panthers from Africa. The ship has not come. A dealer at Ostia has animals, at a price that would shame a pirate, and there are senators with friends in Africa who could find you beasts if you asked them.', 'You were to have had panthers from Africa. You have a letter about them. They were put aboard in good health, it says, and there was a wind, and the captain wishes it known that he himself is safe. A dealer at Ostia has some, at his own price; and there are senators with friends in Africa, if one cared to ask them.', 'The cages are here. They are lined up behind the theatre with your name on them, and there is nothing in them but straw: the panthers are still in Africa, over a matter of a tax. A dealer at Ostia has heard already, and has put up his price. There are senators with friends in Africa who would only have to write.'],
  crowd: ['The last pair of the day: a Thracian the crowd adores, beaten to his knees, his finger raised for mercy. Forty thousand people are on their feet shouting for him to be given the wooden sword (the rudis) and his freedom. His owner, the lanista, is watching you. A freed gladiator is a gladiator you pay for.', 'He has lost his shield, and then his sword, and he has gone on for a while with his fists. Now he kneels, and puts up one finger. It begins at the top, among the poor seats, and it comes down to you like a wall of water: let him go! They want the wooden sword for him (the rudis), and his freedom. His owner has taken out a tablet, and is doing a sum. A freed gladiator is a gladiator you pay for.', 'They are both on their knees. They have fought for so long that neither of them can lift his arm, and the referee has put down his stick. Everybody is standing, and they all want the same thing, which is the wooden sword (the rudis) for the older one, whom their fathers used to shout for. His owner does not look pleased, and then he looks at you, and does. A freed gladiator is a gladiator you pay for.'],
};

const EV: Record<string, EventDef> = {
  games_hitch: {
    id: 'games_hitch', image: '🏟', title: (_s, c) => TITLE[c.hitch as Hitch] ?? TITLE.crowd,
    text: (_s, c) => { const t = TEXT[c.hitch as Hitch] ?? TEXT.crowd; return t[Number(c.v ?? 0) % t.length]; },
    options: [
      // —— the flaw in the rite ——
      { label: 'Hold the games again, in full.', hidden: (_s, c) => c.hitch !== 'flaw', blocked: (s, c) => (c.hitch !== 'flaw' ? 'Not this time' : s.player.money < repeatCost(c) ? 'Not enough money' : null),
        hint: (_s, c) => `−${repeatCost(c).toLocaleString()} denarii; pietas +4, popularity +3`,
        effect: (s, c) => fx.join(fx.money(s, -repeatCost(c)), 'Seven more days. The pontiffs are satisfied and the crowd is delighted.', pietas(s, 4), fx.popularity(s, 3)) },
      { label: 'Repeat only the procession and the first day.', hidden: (_s, c) => c.hitch !== 'flaw', blocked: (s, c) => (c.hitch !== 'flaw' ? 'Not this time' : s.player.money < cost(c) / 10 ? 'Not enough money' : null),
        hint: (_s, c) => `−${Math.round(cost(c) / 10).toLocaleString()} denarii; pietas −1 (the pontiffs call it thrift)`,
        effect: (s, c) => fx.join(fx.money(s, -Math.round(cost(c) / 10)), 'A careful lawyer\'s instauratio. The pontiffs accept it with their mouths.', pietas(s, -1)) },
      { label: 'Go on as if nothing happened.', hidden: (_s, c) => c.hitch !== 'flaw', blocked: (_s, c) => (c.hitch !== 'flaw' ? 'Not this time' : null),
        hint: (s) => (s.flags.prodigyAt === undefined ? `Pietas −5; ${Math.round(PRODIGY_RISK * 100)}% the gods send a sign against your house` : 'Pietas −5 (the gods are already angry with your house)'),
        effect: (s) => {
          let sign = '';
          if (s.flags.prodigyAt === undefined && chance(s, PRODIGY_RISK)) { s.flags.prodigyOwed = Math.max(s.flags.prodigyOwed ?? 0, 3_000); s.flags.prodigyAt = s.stats.monthsPlayed + 3; sign = 'Old women in the Forum say the gods were cheated. Your household waits for a sign.'; }
          return fx.join('The games go on. The pontiffs say nothing in public.', pietas(s, -5), sign);
        } },
      // —— the panthers ——
      { label: 'Pay the dealer at Ostia.', hidden: (_s, c) => c.hitch !== 'panthers', blocked: (s, c) => (c.hitch !== 'panthers' ? 'Not this time' : s.player.money < dealerCost(c) ? 'Not enough money' : null),
        hint: (_s, c) => `−${dealerCost(c).toLocaleString()} denarii; the hunts go ahead (popularity +2)`,
        effect: (s, c) => fx.join(fx.money(s, -dealerCost(c)), 'The panthers are thin and bad-tempered, which suits a beast hunt.', fx.popularity(s, 2)) },
      { label: 'Write to a friend with connections in Africa.', hidden: (s, c) => c.hitch !== 'panthers' || !beastFriend(s), blocked: (s, c) => (c.hitch !== 'panthers' ? 'Not this time' : !beastFriend(s) ? 'No senator likes you well enough to ask' : null),
        hint: (s) => { const f = beastFriend(s); return f ? `${shortName(f)} sends them; you owe him (gratia); popularity +2` : ''; },
        effect: (s) => {
          const f = beastFriend(s)!;
          addBond(s, 'gratia', f.id, 'panthers for your games');
          addOpinion(f, 3, 'you asked him a favour');
          return fx.join(`Twenty panthers arrive at Ostia, bought through ${shortName(f)}'s friends in Africa, with a letter that says he hopes you will remember it. You owe him (gratia).`, fx.popularity(s, 2));
        } },
      { label: 'Write to your guest-friend abroad for beasts.',
        labelFn: (s) => { const b = beastHost(s); return b ? `Write to ${b.name} ${atSeat(b.town)}, your guest-friend, for ${b.beasts}.` : 'Write to your guest-friend abroad for beasts.'; },
        hidden: (s, c) => c.hitch !== 'panthers' || !beastHost(s),
        blocked: (s, c) => (c.hitch !== 'panthers' ? 'Not this time' : !beastHost(s) ? 'Your house has no guest-friend in a land of beasts' : s.player.money < shipCost(c) ? 'Not enough money for the ship' : null),
        hint: (s, c) => { const b = beastHost(s); const y = b ? foreignView(s, b.pid)?.you ?? 0 : 0; return b ? `−${shipCost(c).toLocaleString()} denarii for the ship; popularity +${BEAST_FRIEND.popularity}; their regard for you +${BEAST_FRIEND.regard} (${y < 0 ? `−${-y}` : y} → ${Math.min(100, y + BEAST_FRIEND.regard)}): ${b.people} like to see their beasts in Rome` : `−${shipCost(c).toLocaleString()} denarii for the ship; popularity +${BEAST_FRIEND.popularity}; their regard for you +${BEAST_FRIEND.regard}`; },
        effect: (s, c) => {
          const b = beastHost(s)!;
          const f = foreignOf(s, b.pid);
          const y0 = f.you ?? 0;
          f.you = Math.min(100, y0 + BEAST_FRIEND.regard);
          knowExterus(s, b.pid, b.name, exterus(s, b.pid, b.name)?.role ?? 'friend', { note: 'sent beasts for your games' });
          return fx.join(fx.money(s, -shipCost(c)), `A ship from ${b.town} puts in at Ostia with ${b.beasts} in cages, and a letter from ${b.name} wishing your games the luck of the gods. The crowd has never seen finer.`, fx.popularity(s, BEAST_FRIEND.popularity), `Their regard for you +${f.you - y0} (now ${f.you}).`);
        } },
      { label: 'Make do with bears from the Apennines.', hidden: (_s, c) => c.hitch !== 'panthers', blocked: (_s, c) => (c.hitch !== 'panthers' ? 'Not this time' : null),
        hint: () => 'Popularity −4, dignitas −2',
        effect: (s) => fx.join('The crowd has seen bears. It whistles.', fx.popularity(s, -4), fx.dignitas(s, -2)) },
      // —— the crowd ——
      { label: 'Give him the wooden sword.', hidden: (_s, c) => c.hitch !== 'crowd', blocked: (s, c) => (c.hitch !== 'crowd' ? 'Not this time' : s.player.money < 5_000 ? 'Not enough money' : null),
        hint: () => '−5,000 denarii to the lanista; popularity +5',
        effect: (s) => fx.join(fx.money(s, -5_000), 'The roar can be heard on the Aventine. Tomorrow the Thracian will drink in every tavern in Rome on your name.', fx.popularity(s, 5)) },
      { label: 'Let the fight go on.', hidden: (_s, c) => c.hitch !== 'crowd', blocked: (_s, c) => (c.hitch !== 'crowd' ? 'Not this time' : null),
        hint: () => 'Dignitas +2 (the editor is not ruled by the mob); popularity −4',
        effect: (s) => fx.join('You turn your thumb. The crowd hisses you all the way home.', fx.dignitas(s, 2), fx.popularity(s, -4)) },
    ],
  },
};
Object.assign(EVENTS, EV);

