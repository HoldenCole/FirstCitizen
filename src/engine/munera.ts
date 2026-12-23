// Munera, the burdens of the town council. Under the Empire a man of property who was not a senator sat in the
// ordo of his home town as a decurion, and the council's members were personally liable for its duties: collecting
// the tax and making good any shortfall, feeding soldiers on the march, mending roads and baths. By the third century
// the burden ruined families, and men fled it into the army or, after Constantine freed the clergy from it in AD 313,
// into the Church, until he closed that door to men of curial fortune in AD 320 (Theodosian Code 12.1, 16.2.3).
import { onThrone } from './whoNow';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { isChristian } from './religionState';

const DUTIES = [
  { key: 'tax', text: 'collect this year\'s tax from the countryside, and make good from your own purse whatever the peasants cannot pay' },
  { key: 'annona', text: 'feed and lodge a cohort marching through to the frontier' },
  { key: 'baths', text: 'pay for the repair of the public baths, whose furnace has cracked' },
];
/** What a turn of duty costs: heavier as the Empire's needs grow. */
export const muneraCost = (s: GameState) => (s.year >= 235 ? 5000 : s.year >= 193 ? 3000 : 1500);
const clergyOpen = (s: GameState) => s.year >= 313 && s.year < 320 && isChristian(s);
const immunityInfluence = 6;

/** Who is not on a town's roll of councillors: a senator and a senator's children, whose town is Rome; and a man away on the
 *  emperor's service, in a post, on a staff or with the legions, who is excused while it lasts. */
export function exempt(s: GameState): boolean {
  if (onThrone(s)) return true; // nobody's town has a claim on Caesar, and he has nobody to petition
  const pc = player(s);
  const f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !!pc.senator || !!f?.senator || !!f?.offices.some((o) => ['quaestor', 'aedile', 'tribune_plebs', 'praetor', 'consul'].includes(o.office)) || !!s.player.post || !!s.player.staffPost || !!s.player.command || !!s.player.soldier;
}

export function muneraMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !imperialNames(s) || s.year < 100 || exempt(s) || s.flags.muneraFree || age(s, pc) < 25) return;
  if (s.flags.muneraAt !== undefined && s.stats.monthsPlayed - s.flags.muneraAt < 36) return;
  if (!chance(s, 0.05)) return;
  s.flags.muneraAt = s.stats.monthsPlayed;
  const d = pick(s, DUTIES);
  s.pending.push({ eventId: 'munera', ctx: { key: d.key, text: d.text } });
}

const EV: Record<string, EventDef> = {
  munera: {
    id: 'munera', image: '🏛️', title: () => 'Your turn on the council',
    valid: (s) => !exempt(s) && !s.flags.muneraFree,
    text: (s, c) => `${s.player.inRome ? 'The town your house comes from still has you on the roll of its council, and the council' : 'The town council'} has named you, as a decurion of the ordo, to ${String(c.text)}. Senators are exempt; you are not. It will cost about ${muneraCost(s).toLocaleString()} denarii.${s.year >= 193 ? ' Men are selling their land to escape the council, and the governor has orders to drag them back.' : ''}`,
    options: [
      { label: 'Do your duty to your town.', hint: (s) => `−${muneraCost(s).toLocaleString()} denarii; dignitas +1; popularity +1`,
        blocked: (s) => (s.player.money < muneraCost(s) ? `You need ${muneraCost(s).toLocaleString()} denarii` : null),
        effect: (s) => fx.join('Your name goes on the council\'s stone among the benefactors', fx.money(s, -muneraCost(s)), fx.dignitas(s, 1), fx.popularity(s, 1)) },
      { label: 'Petition the emperor for immunity.', hint: (s) => `Influence −${immunityInfluence}; 60% a rescript frees you from the council for life; otherwise you serve after all, at double cost if you can (−${(muneraCost(s) * 2).toLocaleString()} denarii), or dignitas −3`,
        blocked: (s) => (s.player.influence < immunityInfluence ? `You need ${immunityInfluence} influence` : null),
        effect: (s) => {
          const t = fx.influence(s, -immunityInfluence);
          if (chance(s, 0.6)) { s.flags.muneraFree = 1; return fx.join('The rescript comes back from the palace: you are immune from the duties of the council', t); }
          const c = muneraCost(s) * 2;
          return s.player.money >= c ? fx.join('The petition is refused, and the council makes an example of you', t, fx.money(s, -c)) : fx.join('The petition is refused; you cannot pay, and the council posts your name as a defaulter', t, fx.dignitas(s, -3));
        } },
      { label: 'Take orders in the Church, which frees the clergy from the council.', hint: () => 'Freed from the council for life; dignitas −2 among the pagan gentry; the bishop counts you as his',
        hidden: (s) => !clergyOpen(s), blocked: (s) => (!clergyOpen(s) ? 'Only a Christian, between AD 313 and 320' : null),
        effect: (s) => { s.flags.muneraFree = 1; return fx.join('You are ordained a deacon; the council strikes your name with bad grace', fx.dignitas(s, -2)); } },
      { label: 'Refuse, and let them take you to the governor.', hint: (s) => `Dignitas −4; popularity −2; 50% your estate is distrained for the sum anyway (−${muneraCost(s).toLocaleString()} denarii)`, effect: (s) => fx.join('You refuse before the whole ordo', fx.dignitas(s, -4), fx.popularity(s, -2), chance(s, 0.5) ? fx.money(s, -muneraCost(s)) : 'the governor has other things to do this year') },
    ],
  },
};
Object.assign(EVENTS, EV);
