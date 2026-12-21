// Guest-friendship. Between Roman houses and families of other towns ran ties of hospitium: each host lodged the
// other's people when they travelled, spoke for them before magistrates, and took them in when they fled. The tie
// was sealed with a token broken in half (tessera hospitalis), and it passed from father to son for generations;
// Cicero's letters of recommendation are full of "my guest-friend". When Rome turned murderous it was the guest-
// friends who hid the proscribed, and the exiles who knew where to go.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { freshName } from './acquaintances';
import { rel } from './religionState';
import { exileStart, refugeOpen, refugeTaken, takeRefuge } from './abroadState';
import { exileAt } from './exsiliumState';

const ITALY = new Set(['Arpinum', 'Tusculum', 'Capua', 'Puteoli', 'Ariminum', 'Brundisium']);
/** An exile under interdict was barred from Italy: an Italian host can only send money. */
export const hostInItaly = (s: GameState) => ITALY.has(s.sflags.hospesAt ?? '');
export const TOWNS = ['Arpinum', 'Tusculum', 'Capua', 'Puteoli', 'Ariminum', 'Brundisium', 'Massilia', 'Gades', 'Syracuse', 'Athens', 'Rhodes', 'Ephesus', 'Antioch', 'Carthage', 'Lugdunum'];
/** The years a town stood to lodge a guest-friend (unlisted: every year of the game). Puteoli was the Greek Dicaearchia
 *  until Rome's colony of 194 BC (Livy 34.45); Carthage lay in ruins from 146 BC (Appian, Punic Wars 132–135) until
 *  Caesar's colony of 44 BC (Dio 43.50.3–5), settled under Augustus; Lugdunum was founded in 43 BC (Dio 46.50.4–5). */
const TOWN_YEARS: Record<string, [number, number][]> = {
  Puteoli: [[-194, 9999]],
  Carthage: [[-9999, -147], [-44, 9999]],
  Lugdunum: [[-43, 9999]],
};
/** Does the town stand in this year, to lodge a guest-friend or take in an exile? */
export const townStands = (town: string, year: number): boolean => { const r = TOWN_YEARS[town]; return !r || r.some(([a, b]) => a <= year && year <= b); };
/** Your guest-friend's town stands this year (a house in a razed city sends no son, asks no shelter, offers no roof). */
const hostStands = (s: GameState) => hasHospes(s) && townStands(s.sflags.hospesAt ?? '', s.year);
export const LODGE = 600;
export const hasHospes = (s: GameState) => !!s.sflags.hospes;
const host = (s: GameState) => `${s.sflags.hospes} of ${s.sflags.hospesAt}`;
export const bond = (s: GameState, d: number) => { s.flags.hospesBond = Math.max(0, Math.min(5, (s.flags.hospesBond ?? 1) + d)); return `guest-friendship ${d >= 0 ? '+' : '−'}${Math.abs(d)} (now ${s.flags.hospesBond}/5)`; };
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
function breakTie(s: GameState, why: string): string {
  s.player.houseHistory.push(`${yl(s)}: the guest-friendship with ${host(s)} was broken: ${why}.`);
  delete s.sflags.hospes; delete s.sflags.hospesAt; delete s.flags.hospesBond;
  const r = rel(s); const before = r.pietas; r.pietas = Math.max(0, r.pietas - 5);
  return `The guest-friendship is broken; the half-token goes into the fire, and Jupiter Hospitalis, who guards guests, is offended (pietas −${Math.round(before - r.pietas)})`;
}
const troubled = (s: GameState) => [-88, -87, -82, -81, -49, -48, -43, -42, 69, 193].includes(s.year) || s.world.stability < 20;

export function hospitiumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  // the exile in hand, keyed to its start (read before any return, so the end of one exile is seen before the next)
  const exile = exileStart(s, 'hospesExile');
  if (s.pending.length || age(s, pc) < 20) return;
  if (!hasHospes(s)) {
    if (pc.exiled || (s.flags.hospesOffered && s.year - s.flags.hospesOffered < 25) || !chance(s, 0.004)) return;
    s.flags.hospesOffered = s.year;
    s.pending.push({ eventId: 'hospitium_offer', ctx: { name: freshName(s), town: pick(s, TOWNS.filter((t) => townStands(t, s.year))) } });
    return;
  }
  if (!hostStands(s)) return;
  if (pc.exiled) {
    // once in each exile: a recall that shortens it does not bring a second offer
    if (exile !== undefined && s.flags.hospesRefuge !== exile && (hostInItaly(s) || refugeOpen(s))) { s.flags.hospesRefuge = exile; s.pending.push({ eventId: 'hospitium_refuge', ctx: {} }); }
    return;
  }
  if (troubled(s) && s.player.inRome && (s.flags.hospesShelter === undefined || s.year - s.flags.hospesShelter >= 10) && chance(s, 0.05)) {
    s.flags.hospesShelter = s.year;
    s.pending.push({ eventId: 'hospitium_shelter', ctx: {} });
    return;
  }
  if (s.player.inRome && s.stats.monthsPlayed - (s.flags.hospesVisitAt ?? 0) >= 60 && chance(s, 0.02)) {
    s.flags.hospesVisitAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'hospitium_visit', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  hospitium_offer: {
    id: 'hospitium_offer', image: '🤝', title: () => 'A token broken in half',
    text: (_s, c) => `${String(c.name)}, a leading man of ${String(c.town)}, has been your guest for a week on business in Rome, and on the morning he leaves he brings out a little bronze tablet shaped like two clasped hands and breaks it cleanly in two. He offers you one half. "My house to yours, and yours to mine, and our sons' to our sons'." If you take it, his people will lodge with you in Rome and yours with him, and either of you may one day need the other more than either can now imagine.`,
    options: [
      { label: 'Take the half-token, and give him your hand.', hint: () => 'Clients +2; hospitium with his house, passing to your heirs: his son will come to stay, and in bad years he may ask for shelter, or give it',
        effect: (s, c) => { s.sflags.hospes = String(c.name); s.sflags.hospesAt = String(c.town); s.flags.hospesBond = 2; s.player.houseHistory.push(`${yl(s)}: hospitium was sworn with ${String(c.name)} of ${String(c.town)}.`); return fx.join(`The half-token goes into the box by the household gods. You are guest-friends with ${String(c.name)} of ${String(c.town)}.`, fx.clients(s, 2)); } },
      { label: 'Thank him warmly, and keep your house to yourself.', hint: () => 'Nothing is sworn', effect: (_s, c) => `${String(c.name)} puts the halves back in his purse with a good grace and goes home to ${String(c.town)}.` },
    ],
  },
  hospitium_visit: {
    id: 'hospitium_visit', image: '🧳', title: () => 'Your guest-friend\'s son',
    valid: hostStands,
    text: (s) => `A young man arrives at your door with a letter and the other half of a bronze token: the son of your guest-friend ${host(s)}, come to Rome to study rhetoric and see the city. He needs a room, an introduction or two, and someone to keep him out of the Subura.`,
    options: [
      { label: `Lodge him as a son of the house (${LODGE}).`, hint: (s) => `−${LODGE}; ${s.flags.hospesBond !== undefined && s.flags.hospesBond >= 5 ? 'the tie is as strong as it can be' : 'guest-friendship +1'}; clients +1`,
        blocked: (s) => (s.player.money < LODGE ? `You need ${LODGE} denarii.` : null),
        effect: (s) => fx.join('He stays a season, eats like a legion, falls in love twice, and goes home with letters of yours that open doors across his province.', fx.money(s, -LODGE), bond(s, 1), fx.clients(s, 1)) },
      { label: 'Find him decent lodgings elsewhere, and dine with him once.', hint: () => 'Guest-friendship −1', effect: (s) => fx.join('He is polite about it. His father, when he hears, is less so.', bond(s, -1)) },
      { label: 'Send him away: you never wanted the tie.', hint: () => 'The hospitium is broken; pietas −5 (Jupiter Hospitalis)', effect: (s) => breakTie(s, 'his son was turned away at the door') },
    ],
  },
  hospitium_shelter: {
    id: 'hospitium_shelter', image: '🕯', title: () => 'A knock after dark',
    valid: hostStands,
    text: (s) => `It is ${host(s)} himself, in a slave's cloak, with dust to the knees. His name is on a list, or soon will be; men with swords have been to his house. He holds out his half of the token, and his hand is shaking. "You said: my house to yours."`,
    options: [
      { label: 'Hide him in the house until it is safe.', hint: () => '30% you are found out: dignitas −6, stress +12, guest-friendship +1; otherwise guest-friendship +2 and dignitas +2 among those who hear of it later',
        effect: (s) => {
          if (fx.roll(s, 0.3)) return fx.join('Someone talks. Soldiers search the house while you stand in the atrium; he is out over the roofs before they reach him, but everyone knows whose roof it was.', fx.dignitas(s, -6), fx.stress(s, 12), bond(s, 1));
          return fx.join('He lives a month in your storeroom behind the amphorae, and leaves for the coast on a cart of firewood. Years later the story is told in his town, with your name in it.', bond(s, 2), fx.dignitas(s, 2));
        } },
      { label: 'Give him money and a horse, and send him on.', hint: () => '−1,000; guest-friendship holds', blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii.' : null),
        effect: (s) => fx.join('A purse, a good horse and the name of a ship\'s master at Ostia who asks no questions. He goes before dawn.', fx.money(s, -1000)) },
      { label: 'Shut the door on him.', hint: () => 'Safe; the hospitium is broken (pietas −5, Jupiter Hospitalis), and stress +6', effect: (s) => fx.join(breakTie(s, 'he was turned away in his hour of need'), fx.stress(s, 6)) },
    ],
  },
  hospitium_refuge: {
    id: 'hospitium_refuge', image: '🏡', title: () => 'A house that remembers',
    // an Italian host can only send a purse under the interdict; a roof outside Italy is the exile's one refuge
    valid: (s) => hostStands(s) && (hostInItaly(s) || !refugeTaken(s)),
    text: (s) => hostInItaly(s)
      ? `In exile, barred by the interdict from fire and water anywhere in Italy, you cannot go to ${s.sflags.hospesAt}. But a letter finds you ${exileAt(s) || 'on the road'}, with your guest-friend's seal and his half of the token pressed into the wax. ${(s.flags.hospesBond ?? 1) >= 3 ? 'A heavy purse comes with it.' : 'A small purse comes with it.'}`
      : `In exile, with Rome closed to you, you take the road to ${s.sflags.hospesAt}. At the door of your guest-friend's house you hold up your half of the token. ${(s.flags.hospesBond ?? 1) >= 3 ? 'He is in the doorway before the slave has finished announcing you, and weeping.' : 'There is a long wait in the vestibule before he comes out.'}`,
    options: [
      { label: 'Accept his help.', labelFn: (s) => (hostInItaly(s) ? 'Accept his purse.' : 'Accept his roof.'),
        hint: (s) => (hostInItaly(s) ? ((s.flags.hospesBond ?? 1) >= 3 ? '+3,000 denarii; stress −6' : '+800 denarii; stress −2') : (s.flags.hospesBond ?? 1) >= 3 ? 'A warm welcome: stress −15, +2,000 from his purse' : 'A cool one: stress −6'),
        effect: (s) => {
          const warm = (s.flags.hospesBond ?? 1) >= 3;
          if (hostInItaly(s)) return warm ? fx.join(`${host(s)} writes that his house is yours the day the interdict is lifted.`, fx.money(s, 3000), fx.stress(s, -6)) : fx.join('He has done his duty, and says so.', fx.money(s, 800), fx.stress(s, -2));
          takeRefuge(s);
          return warm
            ? fx.join(`${host(s)} gives you the best rooms, a purse, and his name in every house of the town. Exile is easier than you feared.`, fx.stress(s, -15), fx.money(s, 2000))
            : fx.join('He does his duty: a room, a place at table, and the clear sense that you should not stay too long.', fx.stress(s, -6));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
