// The aedile's year in the streets. Besides the games, the aediles policed the markets, the streets and the public
// land, and prosecuted before the people the graziers who ran their herds on it and the usurers who broke the laws:
// the fines paid for bronze doors, statues and gilded shields on the Capitol (Livy 10.23, 10.47, 33.42, 35.10).
// As aedile in 65 BC Caesar had the trophies of Marius, pulled down by Sulla, set up again on the Capitol by night,
// and Catulus denounced him in the Senate for laying siege to the Republic (Plutarch, Caesar 6; Suetonius, Julius 11).
// Rome had no public fire brigade until Augustus founded the vigiles in AD 6; as aedile in 26 BC Egnatius Rufus ran
// one of his own slaves, was loved for it, and was executed in 19 BC (Velleius 2.91-92; Dio 53.24).
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, player, shortName, yearLabel } from './util';
import { imperialNames } from './factionNames';
import { enemyOf, remember } from './rivalState';
import { reigningPrinceps } from './court';

/** a quiet payment from the graziers to forget the case */
export const GRAZE_BRIBE = 3000;
/** the chance a quiet payment comes out */
export const GRAZE_LEAK = 0.25;
/** what a private fire brigade of your slaves costs for the year */
export const BRIGADE = 3000;
/** the chance of answering, in the Senate, the charge that restoring the trophies lays siege to the Republic: oratory */
export const trophyOdds = (s: GameState) => fx.checkChance(s, 'oratory', 11);
const SCENES = ['aedile_graziers', 'aedile_weights', 'aedile_trophies', 'aedile_brigade'] as const;

/** the trials before the people had died out by the death of Augustus */
const byPeople = (s: GameState) => !(imperialNames(s) && s.year >= 14);
const aedile = (s: GameState) => player(s).currentOffice === 'aedile' && s.player.inRome && !player(s).exiled;
const other = (s: GameState): Person | undefined => {
  const e = enemyOf(s);
  if (e) return e;
  const pool = Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId);
  return pool.length ? pick(s, pool) : undefined;
};
const eligible = (s: GameState, id: (typeof SCENES)[number]): boolean => {
  if (id === 'aedile_trophies') return s.year >= -81 && s.year <= -65 && !s.flags.mariusTrophies;
  if (id === 'aedile_brigade') return s.year < 6;
  return true;
};

export function aedilitasMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !aedile(s)) return;
  if (s.flags.aedYear !== s.year) { s.flags.aedYear = s.year; s.sflags.aedDone = ''; }
  if (s.stats.monthsPlayed - (s.flags.aedAt ?? -99) < 3 || !chance(s, 0.12)) return;
  const done = (s.sflags.aedDone ?? '').split(',');
  const open = SCENES.filter((id) => !done.includes(id) && eligible(s, id));
  if (!open.length) return;
  const id = pick(s, open);
  const ctx: Record<string, string | number> = {};
  if (id === 'aedile_graziers' || id === 'aedile_weights') { const p = other(s); if (!p) return; ctx.pid = p.id; }
  s.flags.aedAt = s.stats.monthsPlayed;
  s.sflags.aedDone = [...done.filter(Boolean), id].join(',');
  s.pending.push({ eventId: id, ctx });
}

const man = (s: GameState, c: Record<string, unknown>) => s.people[String(c.pid)];
const EV: Record<string, EventDef> = {
  aedile_graziers: {
    id: 'aedile_graziers', image: '🐄', title: () => 'Herds on the Public Land',
    valid: (s, c) => aedile(s) && !!man(s, c)?.alive,
    text: (s, c) => `Your clerks have walked the public pastures and counted the cattle: thousands of head, grazing land that belongs to the Roman people, and paying nothing for it. The herds belong to the stewards of ${shortName(man(s, c))}. ${byPeople(s) ? 'The law lets an aedile prosecute graziers before the people, and the fines are his to spend on the gods; aediles have paid for bronze doors on the Capitol that way.' : 'The people try nobody now, but an aedile may still lay a fine, within the limit the Senate has set him, and spend it on the gods; there are bronze doors on the Capitol that were paid for that way.'}`,
    options: [
      { label: 'Prosecute them before the people.', labelFn: (s) => (byPeople(s) ? 'Prosecute them before the people.' : 'Fine them, the full sum the law allows.'), hint: (s, c) => `Dignitas +3 and popularity +2 (a gilded shield for Jupiter from the fines); ${man(s, c) ? `${shortName(man(s, c))}'s house −10, and they remember` : 'his house −10'}`,
        effect: (s, c) => { const p = man(s, c); addRelation(s, p.familyId, -10); remember(s, p.familyId, 'you fined their stewards for grazing on public land', 'court'); return fx.join(`${byPeople(s) ? 'The people convict, the fines are paid,' : 'The fines are cried in the Forum and paid,'} and a gilded shield goes up on the temple of Jupiter with your name under it`, fx.dignitas(s, 3), fx.popularity(s, 2), `${shortName(p)}'s house −10`); } },
      { label: 'Take a quiet payment to forget the count.', hint: () => `+${GRAZE_BRIBE.toLocaleString('en-US')} denarii; ${Math.round(GRAZE_LEAK * 100)}% it comes out (dignitas −4, bribery risk +10)`,
        effect: (s, c) => { const p = man(s, c); addOpinion(p, 5, 'You were reasonable about the pastures'); if (fx.roll(s, GRAZE_LEAK)) { s.player.bribeRisk += 10; return fx.join('A herdsman talks in a tavern', fx.money(s, GRAZE_BRIBE), fx.dignitas(s, -4), 'Bribery risk +10'); } return fx.join('A purse arrives, and the count is lost', fx.money(s, GRAZE_BRIBE), `${shortName(p)} +5`); } },
      { label: 'Let it go: every great house grazes the public land.', hint: () => 'Dignitas −1', effect: (s) => fx.join('Your clerks are told to count something else', fx.dignitas(s, -1)) },
    ],
  },
  aedile_weights: {
    id: 'aedile_weights', image: '⚖', title: () => 'False Measures',
    valid: (s, c) => aedile(s) && !!man(s, c)?.alive,
    text: (s, c) => `Your attendants have tested the grain measures in the market by the river against the standard ones on the Capitol. A whole row of them are short: a customer pays for a modius and carries home seven-eighths of one. The stalls belong to a freedman whose patron is ${shortName(man(s, c))}.`,
    options: [
      { label: 'Smash the measures in the market, in front of the crowd.', hint: (s, c) => `Popularity +3; standing with the populares +2; ${man(s, c) ? shortName(man(s, c)) : 'his patron'} −10`,
        effect: (s, c) => { const p = man(s, c); addOpinion(p, -10, 'You shamed my freedman in the market'); return fx.join('Your lictors break the short measures on the paving stones and the crowd cheers each one', fx.popularity(s, 3), fx.standing(s, 'populares', 2), `${shortName(p)} −10`); } },
      { label: 'Fine the freedman quietly and send word to his patron.', hint: (s, c) => `Dignitas +1; ${man(s, c) ? shortName(man(s, c)) : 'his patron'} +5`,
        effect: (s, c) => { const p = man(s, c); addOpinion(p, 5, 'You were discreet about my freedman'); return fx.join('The measures are quietly replaced, and a note of thanks comes from the patron', fx.dignitas(s, 1), `${shortName(p)} +5`); } },
      { label: 'Overlook it.', hint: () => 'Popularity −2 when it comes out, as it will', effect: (s) => fx.join('The market talks', fx.popularity(s, -2)) },
    ],
  },
  aedile_trophies: {
    id: 'aedile_trophies', image: '🏆', title: () => 'The Trophies of Marius',
    valid: (s) => aedile(s),
    text: () => `In a storeroom on the Capitol lie the gilded trophies of Gaius Marius, the victories over Jugurtha and the Cimbri, which Sulla had pulled down. The veterans of those wars are old men now, and the people still love the name. An aedile could have them set up again in a single night, and all Rome would wake to see them shining.`,
    options: [
      { label: 'Set them up by night.', hint: (s) => `Popularity +5; standing with the populares +5, with the optimates −5; in the Senate, oratory ${Math.round(trophyOdds(s) * 100)}% to answer the charge that you are laying siege to the Republic (dignitas +3); otherwise dignitas −3`,
        effect: (s) => { s.flags.mariusTrophies = 1; s.player.houseHistory.push(`${yearLabel(s.year)}: as aedile, ${shortName(player(s))} set up the trophies of Marius again on the Capitol, by night.`); const won = fx.roll(s, trophyOdds(s)); return fx.join('At dawn the trophies blaze on the Capitol, and old soldiers weep in the street', fx.popularity(s, 5), fx.standing(s, 'populares', 5), fx.standing(s, 'optimates', -5), won ? 'You answer the old consular in the Senate, and the House laughs with you' : 'The old consular\'s attack stings, and the House enjoys it', fx.dignitas(s, won ? 3 : -3)); } },
      { label: 'Leave them where Sulla put them.', hint: () => 'Standing with the optimates +2', effect: (s) => fx.join('The storeroom stays locked', fx.standing(s, 'optimates', 2)) },
    ],
  },
  aedile_brigade: {
    id: 'aedile_brigade', image: '🔥', title: () => 'Fire in the Night',
    valid: (s) => aedile(s),
    text: (s) => `Three tenements burned in the Subura last night; the night watchmen of the tresviri came late and with too few buckets. Rome has no fire brigade but slaves and luck. An aedile with money could buy and train one of his own, a few hundred slaves with hooks, axes, ladders and pumps.${reigningPrinceps(s) ? ' The Princeps is said to dislike magistrates who make the people love them too much.' : ''}`,
    options: [
      { label: 'Raise a brigade of your own slaves.', hint: (s) => `−${BRIGADE.toLocaleString('en-US')} denarii; popularity +6${reigningPrinceps(s) ? `; ${shortName(reigningPrinceps(s)!)} −8` : ''}`,
        blocked: (s) => (s.player.money < BRIGADE ? `You need ${BRIGADE.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, -8, 'He made the people love him with his fire brigade'); s.player.houseHistory.push(`${yearLabel(s.year)}: as aedile, ${shortName(player(s))} kept a fire brigade of his own slaves.`); return fx.join('Your men put out the next fire in an hour, and the crowd carries you home', fx.money(s, -BRIGADE), fx.popularity(s, 6), pr ? `${shortName(pr)} −8` : ''); } },
      { label: 'Give your slaves to the state, to serve under the magistrates.', hint: () => `−${Math.round(BRIGADE / 2).toLocaleString('en-US')} denarii; dignitas +2; popularity +2`,
        blocked: (s) => (s.player.money < BRIGADE / 2 ? `You need ${Math.round(BRIGADE / 2).toLocaleString('en-US')} denarii` : null),
        effect: (s) => fx.join('Your slaves go to the night watch in the state\'s name, not yours', fx.money(s, -Math.round(BRIGADE / 2)), fx.dignitas(s, 2), fx.popularity(s, 2)) },
      { label: 'Leave it to the night watch.', hint: () => 'No cost and no risk (0%)', effect: () => 'The city burns as it always has.' },
    ],
  },
};
Object.assign(EVENTS, EV);
