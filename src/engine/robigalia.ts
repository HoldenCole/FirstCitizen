// The Robigalia. On 25 April, when the young wheat stands green, the flamen of Quirinus went out to the fifth
// milestone of the Via Claudia and sacrificed a red dog and a sheep to Robigus, the god of the rust that turns the ears
// red and empty (Ovid, Fasti 4.905). A landowner whose own fields showed the rust had his own choices to make.
// The rust comes every few years at most; the news of it opens one of several ways, from one of his estates. The other
// Aprils his bailiff's word that the wheat is clean is a line in the log.
import type { GameState, Property } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import { PROPERTY_TYPES } from '../data/world';
import { churchAge, isChristian, queueRite, riteLine, riteLog, riteOpening, type Opening } from './religionState';
import { servant } from './householdState';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const RITE_SAVES = 0.55;
export const LEAVE_SPREADS = 0.5;
const present = (s: GameState): boolean => s.player.inRome && !s.player.soldier && !s.player.command;
/** Years after the rust before it can come again, and the odds each April after that. */
export const RUST_GAP = 6;
export const RUST_CHANCE = 0.35;
export const farmsOf = (s: GameState) => s.player.properties.filter((p) => PROPERTY_TYPES[p.type]?.rural).length;
/** What the rust costs if it takes the crop: a year's grain off every estate, capped. */
export const rustLoss = (s: GameState) => Math.min(6000, 1500 * farmsOf(s));
export const burnCost = (s: GameState) => Math.round(rustLoss(s) / 3 / 100) * 100;

/** How each kind of estate is called at home. */
const PLACES: Record<string, string> = {
  farm: 'the farm in Latium',
  olive: 'the olive estate in the Sabine hills',
  vineyard: 'the vineyard estate in Campania',
  latifundium: 'the great estate in the south',
};
const rural = (s: GameState) => s.player.properties.filter((p) => PROPERTY_TYPES[p.type]?.rural);
const placeOf = (p: Property | undefined) => (p ? PLACES[p.type] ?? `the ${PROPERTY_TYPES[p.type]?.name.toLowerCase() ?? 'estate'}` : 'your land');
const grain = (p: Property) => (p.crop ?? PROPERTY_TYPES[p.type]?.commodity) === 'grain';
/** The estate the rust shows on first: one that grows wheat, the biggest first. */
const firstEstate = (s: GameState): Property | undefined => rural(s)
  .sort((a, b) => Number(grain(b)) - Number(grain(a)) || (PROPERTY_TYPES[b.type]?.cost ?? 0) - (PROPERTY_TYPES[a.type]?.cost ?? 0))[0];
const where = (s: GameState, c: Record<string, string | number>) => (c.estate ? String(c.estate) : placeOf(firstEstate(s)));
const more = (s: GameState) => (farmsOf(s) > 1 ? ', and the other estates will not be far behind' : '');
const bailiff = (s: GameState) => servant(s, 'vilicus');
const tenanted = (s: GameState) => rural(s).find((p) => p.labour === 'tenants');

const REPORTS: Opening[] = [
  { ok: (s) => s.player.inRome, text: (s, c) => `Your bailiff rides in from the country with a stalk of wheat in his fist. The young ears are spotted red: the rust has come to the wheat on ${where(s, c)}${more(s)}, and if the weather stays warm and wet it will take the whole crop.` },
  // a letter from your own bailiff
  { ok: (s) => !!bailiff(s), ctx: (s) => ({ who: bailiff(s)?.name ?? '' }),
    text: (s, c) => `A letter from ${c.who || 'your bailiff'}, in his careful capitals, with a red-spotted ear of wheat folded into the tablets: "The rust is in the wheat on ${where(s, c)}. I have had the slaves pull what they could, but the mornings are warm and the dew lies late. If it does not turn dry within the month we lose the crop. What does my master order?"` },
  // the tenant walks in
  { ok: (s) => s.player.inRome && !!tenanted(s), ctx: (s) => ({ estate: placeOf(tenanted(s)) }),
    text: (s, c) => `One of your tenants from ${where(s, c)} walks into the city, dusty from the road, to stand in your atrium with his cloak over his arm and a sheaf of wheat under his arm. The ears are red with rust. If the crop goes he cannot pay his rent, and he would rather you heard it from him now than from your steward at harvest.` },
  // abroad: the news comes by letter
  { ok: (s) => !s.player.inRome,
    text: (s, c) => `A letter catches up with you away from Rome: among the news of the city, a short note from your steward. The rust has come to the wheat on ${where(s, c)}${more(s)}. He has done what can be done from a distance; the rest he leaves to you, though by the time your answer reaches him the weather will have decided most of it.` },
  // a great landowner's agent
  { ok: (s) => s.player.properties.some((p) => p.type === 'latifundium'), ctx: () => ({ estate: PLACES.latifundium }),
    text: (s, c) => `Your agent's report from ${where(s, c)} comes in the usual tidy columns: so many measures sown, so many slaves at work, so many acres under rust, the last figure written in red and underlined twice. The ears are spotted, the weather is warm and wet, and the agent would like to know, in writing, whether he is to burn the sick fields or trust the gods.` },
  // a dry spring gone wrong
  { text: (s, c) => `It was a good spring until the rain came. Now your steward brings word that the wheat on ${where(s, c)} stands green and tall with its ears turning rust-red from the stalk upward, and every warm wet morning makes it worse.` },
];
const sequel = (s: GameState) => {
  if (s.year >= 390) return 'The old men in the villages still talk of the red dog that used to be killed for Robigus at the fifth milestone.';
  if (isChristian(s)) {
    return churchAge(s)
      ? 'It is the week of the Robigalia, which the bishops call a feast of demons. The flamen still kills his red dog for the god of the rust at the fifth milestone; you will not go out to watch him.'
      : 'It is the week of the Robigalia, when the flamen goes out to the fifth milestone to kill a red dog for the god of the rust. A Christian cannot go with him.';
  }
  return churchAge(s)
    ? 'It is the week of the Robigalia. The flamen still goes out to the fifth milestone to kill a red dog for the god of the rust, though fewer of the farmers go with him every year, and the priest in the village church says a litany against blight instead.'
    : 'It is the week of the Robigalia, when the flamen goes out to the fifth milestone to kill a red dog for the god of the rust.';
};

export function robigaliaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 3 || s.gameOver || pc.exiled || age(s, pc) < 18 || !farmsOf(s)) return;
  if (s.year - (s.flags.robigoAt ?? -9999) >= RUST_GAP && !s.pending.length && chance(s, RUST_CHANCE)) {
    s.flags.robigoAt = s.year;
    queueRite(s, 'robigalia', 'robigalia', REPORTS, { estate: placeOf(firstEstate(s)) });
    return;
  }
  // a clean year: the bailiff's word, once an April
  if (s.flags.robigoLine === s.year) return;
  s.flags.robigoLine = s.year;
  const est = placeOf(firstEstate(s));
  const b = bailiff(s);
  const pagan = !isChristian(s) && s.year < 390;
  riteLog(s, 'robigalia', riteLine(s, 'robigalia', [
    pagan ? `The Robigalia: the flamen kills a red dog for Robigus at the fifth milestone, and the wheat on ${est} stands green and clean.` : `April: the wheat on ${est} stands green and clean.`,
    `${pagan ? 'The Robigalia' : 'April'}: ${b ? `${b.name} writes` : 'your bailiff writes'} that there is no rust on ${est} this year.`,
    `${pagan ? 'The Robigalia' : 'April'}: a dry spring, and the wheat on ${est} clean to the last field.`,
    !pagan && churchAge(s) ? 'April: the priest walks the boundaries of your fields with the tenants behind him, singing, and the wheat stands clean.' : null,
  ]));
}

function rust(s: GameState, p: number, saved: string): string {
  if (!chance(s, p)) return saved;
  return fx.join('By June the ears stand red and empty, field after field.', fx.money(s, -rustLoss(s)));
}

const EV: Record<string, EventDef> = {
  robigalia: {
    id: 'robigalia', image: '🌾', title: () => 'Rust in the wheat',
    text: (s, c) => `${riteOpening(s, REPORTS, c)}\n\n${sequel(s)}`,
    options: [
      { label: 'Go out to the grove of Robigus, and make your own offering.', labelFn: (s) => (present(s) ? 'Go out to the grove of Robigus, and make your own offering.' : 'Make your own offering to Robigus where you are, and write home to have one made at the grove.'), hint: (s) => `Pietas +1; ${pct(RITE_SAVES)} the weather turns dry and the crop is saved; otherwise money −${rustLoss(s).toLocaleString()}`,
        hidden: (s) => isChristian(s), blocked: (s) => (isChristian(s) ? 'A Christian will not sacrifice to Robigus' : null),
        effect: (s) => fx.join(present(s) ? 'You pour wine and incense into the flame at the grove, and say the old prayer: "Rough Robigus, spare the young wheat."' : 'You pour wine and incense on a camp brazier, a long way from the grove, and say the old prayer: "Rough Robigus, spare the young wheat."', pietas(s, 1), rust(s, 1 - RITE_SAVES, 'A dry wind comes down from the hills. The rust stops where it is.')) },
      { label: 'Have the priest bless the fields.', hint: (s) => `${pct(RITE_SAVES)} the weather turns dry and the crop is saved; otherwise money −${rustLoss(s).toLocaleString()}`,
        hidden: (s) => !isChristian(s), blocked: (s) => (!isChristian(s) ? 'There is no priest of Christ to ask' : null),
        effect: (s) => fx.join('The priest walks the field boundaries with a cross and holy water, and your tenants follow him singing.', rust(s, 1 - RITE_SAVES, 'A dry wind comes down from the hills. The rust stops where it is.')) },
      { label: 'Burn the sick fields before it spreads.', hint: (s) => `Money −${burnCost(s).toLocaleString()} for certain: a third of what the rust would take`,
        blocked: (s) => (s.player.money < burnCost(s) ? 'You could not pay the tenants for it.' : null),
        effect: (s) => fx.join('The smoke from your fields can be seen from the road for two days. The rest of the crop is clean.', fx.money(s, -burnCost(s))) },
      { label: 'Leave it to the weather.', hint: (s) => `${pct(LEAVE_SPREADS)} it spreads: money −${rustLoss(s).toLocaleString()}`,
        effect: (s) => rust(s, LEAVE_SPREADS, 'The weather turns dry on its own. You were lucky, and your bailiff tells you so.') },
    ],
  },
};
Object.assign(EVENTS, EV);
