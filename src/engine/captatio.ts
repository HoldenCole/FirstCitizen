// Captatio, the hunt for legacies. A rich, childless old Roman was courted like a bride: gifts, visits, praise of his
// verses, in the hope of a line in his will (Horace and Juvenal mocked the heredipetae; Pliny was named in dozens of
// wills). Rival houses hunt the same old men. And when you are old yourself, the hunters come to your door.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { ACTIONS } from './actions';
import { EVENTS, type EventDef } from './events';
import { chance, randInt } from './rng';
import { addOpinion, addRelation, age, gentes, log, player, shortName, stat } from './util';
import { rivals, remember } from './rivalState';
import { freshName } from './acquaintances';
import * as fx from './effects';
import { caduca, caducaHint } from './iusLiberorum';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const GIFT = 3_000;
const legacy = (s: GameState) => randInt(s, 15, 50) * 1000;
/** Your chance of the main legacy: charm, and your standing. */
export const willOdds = (s: GameState, rival: boolean) => Math.min(0.7, 0.15 + stat(player(s), 'oratory') * 0.025 + stat(player(s), 'intrigue') * 0.015 - (rival ? 0.15 : 0));

/** A real old man of the Senate with no living child: the best quarry. */
function quarry(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && age(s, p) >= 63
    && !p.childrenIds.some((id) => s.people[id]?.alive)
    // "no son and no nephew" must be true: no younger man of his house living, and not a man history gave sons to
    && !p.hist && !Object.values(s.people).some((x) => x.id !== p.id && x.alive && x.gender === 'm' && x.familyId === p.familyId && x.birthYear > p.birthYear + 12)).sort((a, b) => age(s, b) - age(s, a))[0];
}
export const odds = (s: GameState) => s.flags.captatioOdds ?? 0;
const MAX_ODDS = 0.85;
function endHunt(s: GameState): void {
  delete s.sflags.captatioOf; delete s.sflags.captatioPid; delete s.flags.captatioDue; delete s.flags.captatioSum; delete s.sflags.captatioRival; delete s.flags.captatioOdds; delete s.flags.captatioVisit; delete s.flags.captatioVisits;
}

export function captatioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  const now = s.stats.monthsPlayed;
  if (s.sflags.captatioOf) {
    const old = s.sflags.captatioPid ? s.people[s.sflags.captatioPid] : undefined;
    // the rival hunters keep at him: your place slips unless you keep visiting
    if (s.sflags.captatioRival && chance(s, 0.25)) s.flags.captatioOdds = Math.max(0.05, odds(s) - 0.03);
    if (s.pending.length) return;
    const dead = old ? !old.alive : now >= (s.flags.captatioDue ?? 1e9);
    if (dead) {
      s.pending.push({ eventId: 'captatio_will', ctx: { old: s.sflags.captatioOf, sum: s.flags.captatioSum ?? 40_000, rival: s.sflags.captatioRival ?? '', odds: odds(s), pid: s.sflags.captatioPid ?? '' } });
      endHunt(s);
    } else if (old && now >= (s.flags.captatioDue ?? 1e9)) {
      log(s, `${shortName(old)} has outlived your hunt for his legacy, and seems likely to outlive you. You stop calling.`, 'event');
      endHunt(s);
    }
    return;
  }
  if (s.pending.length || !s.player.inRome || now - (s.flags.captatioAt ?? -99) < 36 || !chance(s, 0.025)) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // no legacy-hunter courts Caesar, and Caesar hunts no legacies
  const a = age(s, pc);
  if (a >= 62) { s.flags.captatioAt = now; s.pending.push({ eventId: 'captatores', ctx: { gift: Math.round(Math.max(2_000, s.player.money * 0.03) / 500) * 500 } }); return; }
  if (a < 28) return;
  s.flags.captatioAt = now;
  const r = rivals(s)[0];
  const q = quarry(s);
  const sum = q ? Math.round(Math.min(80_000, Math.max(15_000, (s.families[q.familyId]?.wealth ?? 0) * 0.15)) / 1000) * 1000 : legacy(s);
  s.pending.push({ eventId: 'captatio_offer', ctx: { old: q ? shortName(q) : freshName(s), pid: q?.id ?? '', sum, rival: r && chance(s, 0.5) ? r.famId : '' } });
}

const EV: Record<string, EventDef> = {
  captatio_offer: {
    id: 'captatio_offer', image: '📜', title: () => 'An Old Man Without Heirs',
    text: (s, c) => `${String(c.old)} is old and rich, with no son and no nephew, and a cough the doctors shake their heads at. His fortune is said to be ${Number(c.sum).toLocaleString()} denarii. Every morning his atrium is full of men who have suddenly discovered his genius for verse.${c.rival ? ` The ${gentes(s.families[String(c.rival)]?.nomen ?? '')} are among them.` : ''}`,
    options: [
      { label: 'Join the hunt: gifts, visits, praise of his verses.', hint: (s, c) => `−${GIFT.toLocaleString()} denarii now; when the will is read${c.pid ? ' (when he dies)' : ' (6–24 months)'}, ${pct(willOdds(s, !!c.rival))} you are the heir to start with; visits raise it; named heir, you take ${Number(c.sum).toLocaleString()} denarii${caducaHint(s)}, otherwise a token. Dignitas −1 for the chase`,
        blocked: (s) => (s.player.money < GIFT ? `You need ${GIFT.toLocaleString()} denarii for the gifts` : null),
        effect: (s, c) => {
          s.sflags.captatioOf = String(c.old); s.flags.captatioSum = Number(c.sum); s.flags.captatioOdds = willOdds(s, !!c.rival);
          if (c.pid) { s.sflags.captatioPid = String(c.pid); s.flags.captatioDue = s.stats.monthsPlayed + 48; } else s.flags.captatioDue = s.stats.monthsPlayed + randInt(s, 6, 24);
          if (c.rival) s.sflags.captatioRival = String(c.rival);
          return fx.join(`You bring him a cup of Corinthian bronze, and listen to his epic on the Argonauts for two hours`, fx.money(s, -GIFT), fx.dignitas(s, -1));
        } },
      { label: 'A Roman does not hunt legacies.', hint: () => 'Dignitas +2', effect: (s) => fx.join('You let the others stand in line for him', fx.dignitas(s, 2)) },
    ],
  },
  captatio_will: {
    id: 'captatio_will', image: '⚱️', title: () => 'The Will Is Read',
    text: (_s, c) => `${String(c.old)} is dead, and his will is opened before the witnesses who sealed it. The atrium is full of men in mourning who did not know him two years ago.`,
    options: [
      { label: 'Listen for your name.', hint: (s, c) => `${pct(Number(c.odds ?? 0.3))} you are the heir (+${caduca(s, Number(c.sum)).kept.toLocaleString()} denarii${caducaHint(s)}); otherwise a token of 1,000 denarii and the Forum laughs at a hunter who came away with a spoon (dignitas −2)`,
        effect: (s, c) => {
          const rf = c.rival ? s.families[String(c.rival)] : undefined;
          if (chance(s, Number(c.odds ?? 0.3))) {
            if (rf) remember(s, rf.id, 'you took the legacy they hunted', 'insult');
            const of = c.pid ? s.families[s.people[String(c.pid)]?.familyId ?? ''] : undefined;
            if (of) of.wealth = Math.max(0, of.wealth - Number(c.sum));
            const cd = caduca(s, Number(c.sum));
            return fx.join('"Let my heir be..." and the name is yours. The other hunters leave without speaking', fx.money(s, cd.kept), cd.note, rf ? `the ${gentes(rf.nomen)} will not forget it` : '');
          }
          return fx.join(rf ? `The heir is one of the ${gentes(rf.nomen)}. You are left a silver spoon and a line of verse` : 'The heir is a freedman who nursed him. You are left a silver spoon and a line of verse', fx.money(s, 1_000), fx.dignitas(s, -2));
        } },
    ],
  },
  captatores: {
    id: 'captatores', image: '🎁', title: () => 'The Hunters at Your Door',
    text: () => 'You are old, and Rome has noticed. Men you barely know send you thrushes and Chian wine, ask after your cough, and praise the speeches you gave thirty years ago. Each of them hopes to be in your will.',
    options: [
      { label: 'Accept their gifts, and promise nothing.', hint: (_s, c) => `+${Number(c.gift).toLocaleString()} denarii; dignitas −2`, effect: (s, c) => fx.join('Let them pay for the hope', fx.money(s, Number(c.gift)), fx.dignitas(s, -2)) },
      { label: 'Play them against each other for sport.', hint: (s, c) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', 8))}: +${(Number(c.gift) * 2).toLocaleString()} denarii and stress −4; if they see through you, dignitas −4`,
        effect: (s, c) => (chance(s, fx.checkChance(s, 'intrigue', 8)) ? fx.join('Each believes he is the favourite, and the gifts double', fx.money(s, Number(c.gift) * 2), fx.stress(s, -4)) : fx.join('They compare notes, and the story goes round the baths', fx.dignitas(s, -4))) },
      { label: 'Drive them off. Your will is for your house.', hint: () => 'Dignitas +2; stress −3', effect: (s) => fx.join('Your porter has orders, and enjoys them', fx.dignitas(s, 2), fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);

const slanderOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 8);
/** A gift worth bringing is about a hundredth of what you hope to inherit; each call counts for a little less. */
export const visitCost = (s: GameState) => Math.max(500, Math.round((s.flags.captatioSum ?? 40_000) / 100 / 100) * 100);
export const visitGain = (s: GameState) => Math.max(0.01, 0.05 - 0.005 * (s.flags.captatioVisits ?? 0));
ACTIONS.push({
  id: 'court_legacy', name: 'Court the Old Man', category: 'social',
  desc: 'Keep your place in the line at his door: a visit and a gift, or a story about the other hunters.',
  visible: (s) => !!s.sflags.captatioOf,
  blocked: (s) => (!s.player.inRome ? 'You must be in Rome.' : s.flags.captatioVisit === s.stats.monthsPlayed ? 'You have called on him this month.' : null),
  arg: {
    kind: 'route', label: 'How?',
    options: (s) => [
      { value: 'visit', label: 'Call on him with a gift', detail: `−${visitCost(s).toLocaleString()} denarii; your chance of the legacy +${pct(visitGain(s))} (now ${pct(odds(s))}, at most ${pct(MAX_ODDS)}; each visit counts for less)`, disabled: s.player.money < visitCost(s) ? `You need ${visitCost(s).toLocaleString()} denarii.` : undefined },
      { value: 'slander', label: 'Tell him what the other hunters say about him', detail: `Intrigue check ${pct(slanderOdds(s))}: your chance in his will +10%, and the rival house learns who spoke (relation −10). If he sees through it: your chance in his will −5%`, disabled: s.sflags.captatioRival ? undefined : 'No rival house is hunting him.' },
    ],
  },
  odds: (s, arg) => (arg === 'visit' ? 1 : slanderOdds(s)),
  run: (s, arg) => {
    s.flags.captatioVisit = s.stats.monthsPlayed;
    const old = s.sflags.captatioPid ? s.people[s.sflags.captatioPid] : undefined;
    const set = (d: number) => { s.flags.captatioOdds = Math.max(0.05, Math.min(MAX_ODDS, odds(s) + d)); return `your chance of the legacy is now ${pct(odds(s))}`; };
    if (arg === 'slander') {
      if (chance(s, slanderOdds(s))) { const rf = s.sflags.captatioRival; if (rf && s.families[rf]) addRelation(s, rf, -10); return fx.join('He listens, and the next morning the other hunters find his door shut', set(0.1), rf && s.families[rf] ? `the ${gentes(s.families[rf].nomen)} learn who spoke (relation −10)` : ''); }
      return fx.join('He has heard that story before, from them, about you', set(-0.05));
    }
    if (old) addOpinion(old, 3, 'You called on him faithfully');
    const cost = visitCost(s), gain = visitGain(s);
    s.flags.captatioVisits = (s.flags.captatioVisits ?? 0) + 1;
    return fx.join(`You sit with ${s.sflags.captatioOf} through a long recital`, fx.money(s, -cost), set(gain));
  },
});
