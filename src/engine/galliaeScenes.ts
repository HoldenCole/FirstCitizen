// The Gallic emperors as a man of Rome lived with them (R545d): the news in its months, a letter that comes back with
// another emperor's face on the coin, a client who has chosen Postumus, and what the Senate says aloud. The rising itself
// is one of engine/timeline.ts RISINGS (postumus), with its scene for a man who serves there (eraEvents.ts tl_rising).
import { APART, GALLIC_NEWS } from '../data/imperium';
import * as fx from './effects';
import { EVENTS, type EventDef } from './events';
import { apart, gallicEmperor } from './galliae';
import { isWard } from './childState';
import { noteJourney } from './iterVitae';
import { endCommand } from './military';
import { onThrone } from './timeline';
import type { GameState, Person } from './types';
import { addOpinion, age, log, player, rankOf, shortName } from './util';

const at = (y: number, m: number) => y * 12 + m;
/** Gallienus' answer to the men who had sworn to Postumus, when they came home. */
export const SWORN_OPINION = -20;
export const LETTER = { melt: 25, showStress: 3, showInf: 2 } as const;
export const CLIENT = { inf: -6, clients: 3, tell: 6, dig: -4, burnStress: 4 } as const;
export const HOUSE = { dig: 6, opinion: -8, quietInf: 2, council: 0.5, councilOpinion: 5, councilFail: -4 } as const;

const reigning = (s: GameState): Person | undefined => { const p = s.princepsId ? s.people[s.princepsId] : undefined; return p?.alive && p.id !== s.playerId ? p : undefined; };
const councilOdds = (s: GameState) => Math.min(0.85, HOUSE.council + Math.max(-20, Math.min(40, reigning(s)?.opinion ?? 0)) / 200);
const poss = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** A man of Rome who was in a province when it changed hands, and got away: he does not go on serving there. */
function comeOut(s: GameState): void {
  if (s.sflags.tl_rose_postumus !== 'loyalist' || s.flags.gal_out) return;
  s.flags.gal_out = 1;
  const sol = s.player.soldier;
  if (sol && apart(s, sol.province)) {
    sol.province = 'pannonia';
    noteJourney(s, 'pannonia', 'ranks', 'the army of the Danube');
    log(s, 'You are written into a legion on the Danube, with the other men who came over the Alps without their shields.', 'war');
  } else if (s.player.command && apart(s, s.player.command.province)) endCommand(s);
  else if (s.player.staffPost && apart(s, s.player.staffPost.province)) {
    delete s.player.staffPost;
    s.player.inRome = true;
    log(s, 'You are home from a province that Rome no longer has.', 'info');
  }
}

/** Those who swore to Postumus and came home at the end of their term. */
function comeHome(s: GameState): void {
  if (s.sflags.tl_rose_postumus !== 'rebel' || s.flags.gal_home || !s.player.inRome || s.player.soldier) return;
  s.flags.gal_home = 1;
  const pr = reigning(s);
  if (!pr) return;
  addOpinion(pr, SWORN_OPINION, 'You swore to Postumus in Gaul');
  log(s, `A secretary of ${shortName(pr)} asks you to put in writing where you were in the autumn of 260 and what you swore. He thanks you for it. ${poss(shortName(pr))} opinion of you −${-SWORN_OPINION}.`, 'politics');
}

export function galliaeMonthly(s: GameState): void {
  if (s.gameOver || s.year < 260 || s.year > 275 || s.flags.tl_rising_postumus === undefined) return;
  s.flags.fc_galliae ??= s.year; // Rome knows who they are (data/firstContact.ts knownToRome)
  comeOut(s); comeHome(s);
  const t = at(s.year, s.month);
  for (const n of GALLIC_NEWS) {
    if (t < at(...n.at) || t > at(...n.until) || s.flags[`gal_${n.id}`] !== undefined || !n.throne.some((k) => onThrone(s, k))) continue;
    s.flags[`gal_${n.id}`] = s.year;
    log(s, n.text, 'war');
  }
  // the end, in a game whose emperor is not history's
  if (t === at(...APART[0].to) && !onThrone(s, 'aurelian')) log(s, 'The governors in Gaul and Britain have sent their oaths to Rome again. There is no more talk of an emperor beyond the Alps.', 'war');
  const pc = player(s);
  if (s.pending.length || !s.player.inRome || pc.exiled || isWard(s) || age(s, pc) < 20 || s.player.soldier || !reigning(s) || !apart(s, 'gallia_transalpina')) return;
  if (t >= at(261, 4) && !s.flags.gal_letterAt) { s.flags.gal_letterAt = t; s.pending.push({ eventId: 'gal_letter', ctx: {} }); return; }
  if (t >= at(262, 9) && !s.flags.gal_clientAt && onThrone(s, 'gallienus')) { s.flags.gal_clientAt = t; s.pending.push({ eventId: 'gal_client', ctx: {} }); return; }
  if (t >= at(264, 0) && !s.flags.gal_houseAt && onThrone(s, 'gallienus') && pc.senator) { s.flags.gal_houseAt = t; s.pending.push({ eventId: 'gal_house', ctx: {} }); }
}

const here = (s: GameState) => !!gallicEmperor(s) && s.player.inRome && !player(s).exiled;
const poor = (s: GameState) => rankOf(s, player(s)) < 1 && s.player.money < 5_000;
const EV: Record<string, EventDef> = {
  gal_letter: {
    id: 'gal_letter', image: '🪙', title: () => 'Another Face on the Coin', valid: here,
    text: (s) => `${poor(s) ? 'A carter you once stood surety for has died at Lugdunum, and what he owed you has come home at last with a wine merchant' : 'You lent money to a wine merchant of Lugdunum two years ago, and you had written it off. It has come'}: a letter, very correct, and one gold piece sewn into the hem of the carrier's cloak. The letter is dated by two consuls you have never heard of.\n\nThe gold piece is new. The man on it has a long curled beard and looks like Hercules, who is on the other side. Round the edge it says IMP C POSTVMVS P F AVG. It is heavier than any that Rome has struck in your time. The carrier says that beyond the Alps they are all like that, and that people there ask him whether it is true about the money in Rome.`,
    options: [
      { label: 'Have it melted. Gold has no face.', hint: () => `+${LETTER.melt} denarii`, effect: (s) => fx.join('The goldsmith turns it over once, says nothing, and puts it in the fire. He gives you good weight', fx.money(s, LETTER.melt)) },
      { label: 'Keep it in the box with the family papers.', hint: () => 'No cost: the coin stays in the house', effect: () => 'You put it under the wills. When you take the box out to look for something else you sometimes look at that as well.' },
      { label: 'Pass it round at dinner.', hint: () => `Influence +${LETTER.showInf}; stress +${LETTER.showStress}`, effect: (s) => fx.join('It goes from hand to hand, and everyone weighs it and no one says what he is thinking. One guest asks if he may see it again. You count the guests afterwards, and wonder about two of them', fx.influence(s, LETTER.showInf), fx.stress(s, LETTER.showStress)) },
    ],
  },
  gal_client: {
    id: 'gal_client', image: '✉', title: () => 'A Man of Yours in Trier', valid: here,
    text: (s) => {
      const pr = reigning(s)!;
      return `${poor(s) ? 'A boy who grew up in your street' : 'A freedman of your house'}, whom everyone called Sanctus, went north as a young man and did well in cloth. Now he writes from Treveri. He may not sit on the town council, but his patrons there do, and they tell him things. He has sworn to Postumus, "as the whole street did", and he is not sorry: the Franks came as far as his warehouse in the year of the trouble, and it was Postumus who drove them off, when ${shortName(pr)} was a long way away.\n\nHe has a son of sixteen who wants to study law, and there is no law to be studied in Treveri. He asks if the boy may live in your house. He signs himself your client, as he always has. He has dated the letter by the consuls of the Gauls, and scratched it out, and left the place empty.`;
    },
    options: [
      { label: 'Take the boy. A client is a client.', hint: () => `Influence −${-CLIENT.inf} to get him a pass over the Alps; clients +${CLIENT.clients}`, blocked: (s) => (s.player.influence < -CLIENT.inf ? `You need ${-CLIENT.inf} influence` : null),
        effect: (s) => { s.player.clients += CLIENT.clients; return fx.join('He comes in November with a chest of good cloth and a very bad accent. For a month he looks at the coins in the market as if they were a trick. His father\'s people in Rome have heard whose roof he is under', fx.influence(s, CLIENT.inf), `clients +${CLIENT.clients}`); } },
      { label: 'Send the letter to the palace, as an honest man should.', hint: (s) => `${poss(shortName(reigning(s)!))} opinion of you +${CLIENT.tell}; dignitas −${-CLIENT.dig}`,
        effect: (s) => { const pr = reigning(s)!; addOpinion(pr, CLIENT.tell, 'You sent him a letter out of Gaul'); return fx.join(`The secretary reads it and says that they have a chest of these. He will see that it is mentioned. ${poor(s) ? 'The baker, who knew Sanctus as a boy' : 'Your own steward, who was a boy in the kitchen with Sanctus'}, does not speak to you that evening unless he is asked. ${poss(shortName(pr))} opinion of you +${CLIENT.tell}`, fx.dignitas(s, CLIENT.dig)); } },
      { label: 'Burn it, and do not answer.', hint: () => `Stress +${CLIENT.burnStress}`, effect: (s) => fx.join('It burns badly. It is good parchment. A year later there is another letter, shorter, to say that the boy has gone into the army', fx.stress(s, CLIENT.burnStress)) },
    ],
  },
  gal_house: {
    id: 'gal_house', image: '🏛', title: () => 'Nobody Mentions Gaul', valid: (s) => here(s) && player(s).senator && !!reigning(s),
    text: (s) => `The consul reads out the governors for the year. He reads Africa, and Asia, and Sicily. He comes to the place on the list where the Gauls used to be, and Britain, and the Spains, and turns the page. He has a good voice and the pause is very short.\n\nThe House votes its thanks to ${shortName(reigning(s)!)} for the peace of the whole world. In the porch afterwards an old man from Narbo, who has not had a letter from his own estates for three years that was not opened first, says to nobody, "They have a Senate of their own up there, I am told. I wonder if they mention us."`,
    options: [
      { label: 'Stand up and ask when Caesar means to recover the Gauls.', hint: (s) => `Dignitas +${HOUSE.dig}; ${poss(shortName(reigning(s)!))} opinion of you −${-HOUSE.opinion}`,
        effect: (s) => { const pr = reigning(s)!; addOpinion(pr, HOUSE.opinion, 'You asked in the House about the Gauls'); return fx.join(`There is a silence in which you can hear the doorkeeper. The consul says that the matter is in Caesar's hands. Nine men find a way to touch your sleeve before you reach the street, and none of them stops. ${poss(shortName(pr))} opinion of you −${-HOUSE.opinion}`, fx.dignitas(s, HOUSE.dig)); } },
      { label: 'Vote the thanks, with the others.', hint: () => `Influence +${HOUSE.quietInf}`, effect: (s) => fx.join('You shout it with the rest, "Restorer of the World", eleven times by the clerk\'s count. It is entered in the minutes as twenty', fx.influence(s, HOUSE.quietInf)) },
      { label: 'Say it in private, to a man of his council.', hint: (s) => `${pct(councilOdds(s))}: ${poss(shortName(reigning(s)!))} opinion of you +${HOUSE.councilOpinion}; otherwise it reaches him as something else: −${-HOUSE.councilFail}`,
        effect: (s) => { const pr = reigning(s)!; const ok = fx.roll(s, councilOdds(s)); addOpinion(pr, ok ? HOUSE.councilOpinion : HOUSE.councilFail); return ok ? `He listens to the end. "He knows it," he says. "He knows it every night. He has one army, and there are the Goths. But I will tell him that somebody said so without a crowd." ${poss(shortName(pr))} opinion of you +${HOUSE.councilOpinion}` : `He listens to the end, and writes it down, which you had not expected. What he wrote you never learn. ${poss(shortName(pr))} opinion of you −${-HOUSE.councilFail}`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
