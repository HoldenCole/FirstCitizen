// The nundinae. Every eighth day was market day: the country people came into Rome to sell, to have their cases
// heard and to read the notices of new laws, which had to be posted for three market days before a vote. For a man
// with clients in the country, market day brought their troubles to his door. It is a beat in the month that comes
// round whatever else is happening: a petition, a rumour, a dealer, news from the farms.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { isWard } from './childState';
import { age, player } from './util';
import { ofYear, tell, tellIndex, told, untold, type Line } from './told';
import { BOUGHT, GOSSIP, JUDGED, MARKET_MORE, RODE_OUT } from '../data/toldTexts';
import * as fx from './effects';
import { SCENE_NUMBERS, sceneLevel, sceneNums } from './sceneRules';
import { dayInstead } from './cotidieState';
import { marketScene, marketStroll } from './mercatus';

export const EVERY = 4; // months between the market days that bring you something, while they are new
/** The first few market days come unbidden to show what the day is; after that you go down to the market when you
 *  choose (the action below), and it finds you on its own as often as the player's setting says (engine/sceneRules.ts:
 *  every other year, at most ten in a life, at the ordinary setting). R531. */
export const SHOWN = 3;
export const gapAfter = (seen: number) => (seen < SHOWN ? EVERY : SCENE_NUMBERS.market.normal.gap);
/** The months between market days you go looking for. */
export const ACT_GAP = 2;
const LAND = /^(farm|olive|vineyard|latifundium)$/;
const KINDS = ['petition', 'rumour', 'dealer', 'farms'] as const;

/** Months until market day next brings something unbidden, by the player's setting: 0 if it is due, Infinity if it never
 *  will (he has set it to come only when he goes down himself, or has had his life's share). The calendar reads it too. */
export function marketWait(s: GameState): number {
  const life = s.flags[`nundinaeL_${s.playerId}`] ?? 0;
  const set = sceneNums(s, 'market');
  if (sceneLevel(s, 'market') === 'less' || life >= set.life) return Infinity;
  return Math.max(0, (s.flags.nundinaeAt ?? -999) + (life < SHOWN ? EVERY : set.gap) - s.stats.monthsPlayed);
}

export function nundinaeMonthly(s: GameState): void {
  const pc = player(s);
  // the emperor does not walk the stalls: his petitions come by other roads
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 18 || (imperialNames(s) && s.princepsId === s.playerId)) return;
  if (marketWait(s) > 0) return;
  s.flags[`nundinaeL_${s.playerId}`] = (s.flags[`nundinaeL_${s.playerId}`] ?? 0) + 1;
  queueMarket(s);
}

/** The next market day's scene: every second one is a thing that happens once in a life (mercatus.ts), and between them the old
 *  kinds come round in turn, each in words that he has not had. False: he has had it all, and no window opens (R895). */
function queueMarket(s: GameState): boolean {
  const n = s.flags.nundinaeN ?? 0;
  s.flags.nundinaeAt = s.stats.monthsPlayed;
  s.flags.nundinaeN = n + 1;
  const fresh = (k: string): boolean => untold(s, `market_${k}`, ofYear(s, market(k))).length > 0, land = s.player.properties.some((p) => LAND.test(p.type));
  const own = n > SHOWN && n % 2 ? marketScene(s) : ''; if (own) { s.pending.push({ eventId: own, ctx: {} }); return true; }
  const next = KINDS[n % KINDS.length], first = next === 'farms' && !land ? 'petition' : next; // a man without land has no bailiff
  const day = dayInstead(s, 'market'); // the market as this age had it (data/dailyLife.ts)
  if (day) { s.pending.push({ eventId: 'nundinae', ctx: { kind: first, v: n, day } }); return true; }
  const kind = fresh(first) ? first : KINDS.find((k) => (k !== 'farms' || land) && fresh(k));
  if (!kind) { const last = marketScene(s); if (last) s.pending.push({ eventId: last, ctx: {} }); return !!last; }
  // the words of the day: one this life has not had, among those that belong to the age
  const t = tellIndex(s, `market_${kind}`, ofYear(s, market(kind)));
  s.pending.push({ eventId: 'nundinae', ctx: { kind, v: n, t } });
  return true;
}

ACTIONS.push({
  id: 'market_day', name: 'Go Down on Market Day', category: 'social',
  desc: 'The country people are in Rome for the nundinae: walk the stalls, hear your country clients\' troubles, the rumours under the notices, a dealer\'s wares, news from your farms.',
  visible: (s) => !isWard(s) && age(s, player(s)) >= 18 && !(imperialNames(s) && s.princepsId === s.playerId),
  blocked: (s) => {
    if (!s.player.inRome) return 'Market day is in Rome.';
    return s.stats.monthsPlayed - (s.flags.nundinaeAt ?? -999) < ACT_GAP ? 'You were at the market last month; nothing much will have changed.' : null;
  },
  gain: () => 'A petition, a rumour, a dealer or news from the farms',
  run: (s) => (queueMarket(s) ? 'You go down into the Forum with the market crowd.' : marketStroll(s)),
});

const TEXT: Record<string, string[]> = {
  petition: ['A farmer from your tribe has walked in from the hills for market day, with his neighbour, and a quarrel over a boundary stone that has gone on since their grandfathers. They want you to settle it.', 'Two of your country clients are waiting with a dispute over a mule that was sold lame, or went lame after it was sold; they are agreed only that you must judge it.', 'A widow from your tribe has come in with the market carts: her husband\'s brother has taken the oxen, and says the will gave them to him. She has the will. She cannot read it.', 'A knot of veterans who farm near your estates want you to speak to the magistrate about a road that the floods took, and that nobody will mend.', 'Two brothers from the hills have divided their father\'s farm, and the spring has turned out to be on the line between them. Each has brought his wife, and the wives do the talking.', 'A shepherd of your tribe says his neighbour\'s dog killed eleven ewes. The neighbour, who has come too, says it was a wolf, and has brought the dog to show you what a mild creature it is.', 'A potter who votes with your tribe sold four hundred jars to a man who says that half were cracked. Both have carried a jar to your door as evidence.'],
  rumour: ['Among the stalls of the Forum Boarium a wine-seller, who hears everything, lets it be known that he has heard something about you, and about who is saying it.', 'A barber by the Porta Fontinalis tells your freedman, as barbers do, what the senators he shaves have been saying this week. Some of it concerns you.', 'Under the notices of the new laws, posted for three market days as the law requires, a knot of men is reading aloud and arguing. One of them falls silent when he sees you, which is interesting.', 'A fortune-teller at the Circus end of the market, who sells the same prophecy to everyone, takes your freedman aside and sells him something better: who in the Senate has been asking about your debts.', 'A cook you once dismissed is buying lamb for another house, and is telling the butcher, loudly, what is said there at dinner. Your name comes into it.', 'The porters at the river have a new song, and it is about a senator. Your slave stops humming it when he sees your face.', 'An old woman selling herbs by the temple of Castor asks if you are the one they were quarrelling about yesterday, under the colonnade, two gentlemen with slaves behind them.'],
  dealer: ['A Greek dealer has set up his table under the colonnade for market day: little bronzes from Corinth, a silver cup, a bust of a philosopher he swears is Zeno. He has noticed you noticing.', 'A dealer from Capua is selling Campanian bronzes off a cart by the Temple of Saturn, and asks if your atrium has room for a little Hercules.', 'An Alexandrian bookseller has unpacked his crates by the Temple of Castor: a fine copy of Ennius, a Greek history of Rome, and a book of recipes for which he will not name a price aloud.', 'A Syrian merchant has a bolt of Tyrian purple, a little faded, which he swears was cut for a king of Pontus.', 'A man from Praeneste has a bronze casket, engraved with heroes washing at a fountain. His grandmother\'s, he says, and looks away when you ask her name.', 'A sailor is selling an ostrich egg mounted in silver, and will tell anyone who stops what he had to do to get it.', 'A freedman with ink on his fingers is selling off a dead man\'s library by the basket. On top is a treatise on farming, with quarrelsome notes in the margin.'],
  farms: ['Your bailiff has come in from the country for market day with news of the farms: the vines, the olives, a quarrel among the slaves, and a field he thinks should go to pasture.', 'Your country steward rides in with the market crowd. The rain came late; the harvest will be middling; he wants to know whether you will come out and see for yourself.', 'Your bailiff sends word with a neighbour coming in for market day: a slave has run off, the well is low, and the vintage looks the best in ten years.', 'News from the farms comes in with the market crowd: a neighbour has moved a boundary stone, wolves have taken two lambs, and the olives are heavy on the trees.', 'Your bailiff comes in with a cartload of cabbages and a long face: the oil press has cracked, the smith wants paying, and the new ox will not pull beside the old one.', 'The bailiff\'s wife has come in his place, because he has broken his leg falling out of a pear tree. The accounts, you notice, are clearer than usual.', 'Your shepherd has walked in with the wool carts to say the flocks are down from the hills, fat, and that he has counted them twice and there are nine too many.'],
};

/** How each petition ends when you judge it: one for each text of TEXT.petition, in the same order. */
const JUDGED_ITS = [
  'You hear both men, walk the boundary in your head, and split the difference. Both go home grumbling about you to everyone they know, which is a kind of fame.',
  'You have the mule walked up and down the street. It is lame, and has been for years, and the seller takes half the price back. They leave together, still arguing, with the mule behind them.',
  'You read her the will, slowly. The oxen are hers. The brother has walked in with her to hear it said, and he goes home to unyoke them.',
  'You go with them to the magistrate and stand there until he has written it down. The road will be mended before the winter, he says, and they believe it because you were standing there.',
  'You give them the spring by turns, a day and a day, and make both wives swear to it. It is a poor judgment, and it is the only one that all four of them can remember.',
  'You look into the dog\'s mouth and at the shepherd\'s ewe-skins, and find for the shepherd: six ewes, not eleven, and the dog to be chained. The dog licks your hand.',
  'You have both jars filled at your own well. One weeps. You find that a third of the four hundred were bad, which nobody claimed, and both of them pay something.',
];
/** The lines of one kind of day: those of any age, then those of this one. */
const market = (kind: string): Line[] => [...TEXT[kind], ...(MARKET_MORE[kind] ?? [])];
/** The petition told, by its place in the list. */
const toldAt = (c: Record<string, string | number>): number => (Number(c.t ?? -1) >= 0 ? Number(c.t) : Math.floor(Number(c.v ?? 0) / KINDS.length) % TEXT.petition.length);

/** The words of the day. The porters' song is about a senator only when he is one. */
const wordsOf = (s: GameState, c: Record<string, string | number>): string => {
  const k = TEXT[String(c.kind)] ? String(c.kind) : 'petition', t = TEXT[k];
  const text = told(t[Math.floor(Number(c.v ?? 0) / KINDS.length) % t.length], market(k), Number(c.t ?? -1) + 1);
  return player(s).senator ? text : text.replace('and it is about a senator.', 'and it is about somebody in your street.');
};
/** Who has come in from the farm: the bailiff, his wife, his boy, or only word of them. */
const comer = (s: GameState, c: Record<string, string | number>): 'he' | 'she' | 'boy' | 'word' => {
  const t = wordsOf(s, c);
  return t.includes('The bailiff\'s wife has come') ? 'she' : t.includes('bailiff\'s boy') ? 'boy' : /sends word with a neighbour|^News from the farms/.test(t) ? 'word' : 'he';
};

const EV: Record<string, EventDef> = {
  nundinae: {
    id: 'nundinae', image: '🧺', title: () => 'Market Day',
    text: wordsOf,
    options: [
      // petition
      { label: 'Hear them out, and judge it.', hint: () => 'Clients +1; stress +2', hidden: (_s, c) => c.kind !== 'petition', blocked: (_s, c) => (c.kind !== 'petition' ? 'Not today' : null),
        effect: (s, c) => fx.join(JUDGED_ITS[toldAt(c)] ?? tell(s, 'judged', JUDGED), fx.clients(s, 1), fx.stress(s, 2)) },
      { label: 'Send them to your freedman.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'petition', blocked: (_s, c) => (c.kind !== 'petition' ? 'Not today' : null),
        effect: () => 'Your freedman settles it, more or less, in your name.' },
      // rumour
      { label: 'Pay for the rest of it.', hint: () => 'Money −100; influence +1 (you know who is talking)', hidden: (_s, c) => c.kind !== 'rumour', blocked: (s, c) => (c.kind !== 'rumour' ? 'Not today' : s.player.money < 100 ? 'Not enough money' : null),
        effect: (s) => fx.join(tell(s, 'gossip', GOSSIP), fx.money(s, -100), fx.influence(s, 1)) },
      { label: 'Walk on: you do not buy gossip.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'rumour', blocked: (_s, c) => (c.kind !== 'rumour' ? 'Not today' : null),
        effect: () => 'You walk on. Whatever it was, you will hear it soon enough for free.' },
      // dealer
      { label: 'Buy it for your house.', hint: (s) => `Money −400${(s.flags.nundBought ?? 0) < 3 ? '; dignitas +1' : ' (your atrium is full of such things: no more dignitas from them)'}`, hidden: (_s, c) => c.kind !== 'dealer', blocked: (s, c) => (c.kind !== 'dealer' ? 'Not today' : s.player.money < 400 ? 'Not enough money' : null),
        effect: (s) => { const n = s.flags.nundBought ?? 0; s.flags.nundBought = n + 1; return fx.join(tell(s, 'bought', BOUGHT), fx.money(s, -400), n < 3 ? fx.dignitas(s, 1) : ''); } },
      { label: 'Pass it by.', hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'dealer', blocked: (_s, c) => (c.kind !== 'dealer' ? 'Not today' : null),
        effect: () => 'He calls after you with a lower price, then a lower one. You keep walking.' },
      // farms
      { label: 'Ride out with him and see the farms.', labelFn: (s, c) => ({ he: 'Ride out with him and see the farms.', she: 'Ride out with her and see the farms.', boy: 'Ride out with him and see the farms.', word: 'Ride out and see the farms.' })[comer(s, c)], hint: () => 'Stress −3', hidden: (_s, c) => c.kind !== 'farms', blocked: (_s, c) => (c.kind !== 'farms' ? 'Not today' : null),
        effect: (s, c) => { const who = comer(s, c); return fx.join(tell(s, 'rodeOut', RODE_OUT).replace('the ditches with him', who === 'she' ? 'the ditches with her' : 'the ditches with the bailiff'), fx.stress(s, -3)); } },
      { label: 'Tell him to do as he thinks best.', labelFn: (s, c) => ({ he: 'Tell him to do as he thinks best.', she: 'Tell her to do as she thinks best.', boy: 'Send him home: his father is to do as he thinks best.', word: 'Send word that the bailiff is to do as he thinks best.' })[comer(s, c)], hint: () => 'Nothing gained or lost', hidden: (_s, c) => c.kind !== 'farms', blocked: (_s, c) => (c.kind !== 'farms' ? 'Not today' : null),
        effect: (s, c) => ({ he: 'He goes back with the market crowd, pleased to be trusted.', she: 'She goes back with the market crowd, and does not say that she had been doing so already.', boy: 'The boy goes back with the market crowd, saying it over to himself so as to have it right.', word: 'Your answer goes back with the market crowd.' })[comer(s, c)] },
    ],
  },
};
Object.assign(EVENTS, EV);
