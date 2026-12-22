// The summer of 337 (R545d). Constantine died on 22 May; his sons did not take the name of Augustus until 9 September, and
// until then the laws went out in the dead man's name and the great officers reported each day to his coffin (Eusebius,
// Life of Constantine 4.67-68; Consularia Constantinopolitana for 337). Between the two the soldiers at Constantinople
// killed the men of the family who were not his sons: his half-brothers, his nephews Dalmatius the Caesar and
// Hannibalianus, and others, and the patrician Optatus; the prefect Ablabius soon after (Zosimus 2.40; Julian, To the
// Athenians 270c-d; Eutropius 10.9; Socrates 2.25). Two boys were spared, Gallus and Julian. By whose order, no one
// dared to say, and this file does not either. Pure of the throne: engine/era.ts asks noAugustus before it crowns anyone.
import * as fx from './effects';
import { EVENTS, type EventDef } from './events';
import { isWard } from './childState';
import { figure } from './timeline';
import type { GameState, Person } from './types';
import { addOpinion, log, player, rankOf, sgn } from './util';

const CONSTANTINE = new Set(['constantine', 'constantine_y']);
/** Constantine is dead and there is no Augustus yet: from his death in May to the ninth of September 337. */
export const noAugustus = (s: GameState, last: Person): boolean => !last.alive && !!last.hist && CONSTANTINE.has(last.hist) && s.year === 337 && last.deathYear === 337 && s.month < 8;

export const SUMMER = { cousinInf: 3, sonsInf: 1, stress: 6, dig: -12, found: 0.35, burnStress: 8, denyStress: 12, deny: 0.6, constans: -10, frank: 0.45, frankDig: 6 } as const;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** A man the great write to, and who is written to: a senator, or one who has governed or held a high post. */
const ofRank = (s: GameState) => player(s).senator || rankOf(s, player(s)) >= 3 || (s.player.postsHeld ?? []).length >= 2;
const waiting = (s: GameState) => { const p = s.princepsId ? s.people[s.princepsId] : undefined; return !!p && noAugustus(s, p); };

export function summerMonthly(s: GameState): void {
  if (s.year !== 337 || s.gameOver) return;
  const pc = player(s);
  const mine = !isWard(s) && !pc.exiled && !s.player.soldier && ofRank(s);
  if (waiting(s) && s.month >= 5 && !s.flags.an_bier) {
    s.flags.an_bier = 1;
    log(s, 'Constantine is dead at Nicomedia, and there is no Augustus. He lies at Constantinople in a coffin of gold, under a purple cloth, and the generals and the ministers go in to him every morning at the usual hour and kneel and make their reports. The laws still go out in his name. In Rome the people have shut the baths and the markets, and are angry that he is not to be buried here.', 'politics');
    if (mine) { s.pending.push({ eventId: 'an_letter', ctx: {} }); return; }
  }
  if (waiting(s) && s.month >= 7 && !s.flags.an_kin) {
    s.flags.an_kin = 1;
    log(s, 'The soldiers at Constantinople have killed the dead emperor\'s family. They said that they would have no one to rule them but his sons, and went from house to house. His brothers Dalmatius and Julius Constantius are dead, and his nephews: Dalmatius, who was Caesar, and Hannibalianus, who was to have been king of the kings of the East, and others whose names have not come. The patrician Optatus was killed with them. Two boys are left, Gallus, because he was ill, and his brother Julian, who is six.', 'bad');
    if (mine) s.pending.push({ eventId: 'an_soldiers', ctx: { wrote: s.flags.an_wrote ?? 0 } });
  }
}

const constans = (s: GameState, d: number): string => { const p = figure(s, 'constans'); if (!p?.alive) return ''; addOpinion(p, d, 'What was found in the summer of 337'); return `Constans' opinion of you ${sgn(d)}`; };
const EV: Record<string, EventDef> = {
  an_letter: {
    id: 'an_letter', image: '⚱', title: () => 'To Whom It Should Be Addressed', valid: waiting,
    text: () => 'Your secretary has a letter ready to go to the court, about nothing, a cousin\'s lawsuit. He has left the first line empty. He asks to whom he should address it.\n\nIt is a fair question. There are five heirs. Three are the sons, one at Trier, one on the Persian road, and the youngest in Italy, who is fourteen. One is the nephew Dalmatius, who is Caesar on the Danube. One is his brother Hannibalianus, who has been given a kingdom that belongs to the Persians. The dead man arranged it himself, and everyone said at the time how well it would work. At Constantinople the man who opens the letters is the patrician Optatus, who married into the family and is said to favour the nephews.',
    options: [
      { label: 'Address it to Optatus, with a warm word for the nephews.', hint: () => `Influence +${SUMMER.cousinInf}; your letter stays in his box, whoever opens it after him`, effect: (s) => { s.flags.an_wrote = 1; return fx.join('He answers in ten days, by his own hand. The lawsuit is won before you have finished reading', fx.influence(s, SUMMER.cousinInf)); } },
      { label: 'Address it to the youngest son, in Italy.', hint: () => `Influence +${SUMMER.sonsInf}`, effect: (s) => { s.flags.an_wrote = 2; return fx.join('A tutor answers. The prince thanks you, and hopes that your cousin will be patient', fx.influence(s, SUMMER.sonsInf)); } },
      { label: 'Leave the first line empty, and do not send it.', hint: () => `Stress +${SUMMER.stress}`, effect: (s) => { s.flags.an_wrote = 0; return fx.join('Your cousin is offended. The secretary puts the letter in a drawer, on top of three others of the same kind', fx.stress(s, SUMMER.stress)); } },
    ],
  },
  an_soldiers: {
    id: 'an_soldiers', image: '🗡', title: () => 'The Summer Without an Emperor', valid: (s) => s.year === 337 && !player(s).exiled,
    text: (_s, c) => `It is known by the evening, and it is not spoken of. At the baths they are talking about melons. Three men you know have gone to their estates, for their health, and one of them has gone in the middle of a dinner.\n\nNobody says who gave the order. If you ask, you are told that it was the soldiers, and the man who tells you looks at the door. Constantius was in the city. He could not hold them back, it is said, or did not.${Number(c.wrote) === 1 ? '\n\nThe patrician Optatus kept every letter he was sent. Yours is among them, with the warm word in it.' : Number(c.wrote) === 2 ? '\n\nYou wrote to a son. You go back over the letter in your head, all the same, to see if there is anyone else in it.' : '\n\nYou wrote to nobody. You are asked twice, by men who do not usually ask you things, whether you wrote to anybody.'}`,
    options: [
      { label: 'Burn every letter from the last two years that names one of them.', hint: (_s, c) => `Stress +${SUMMER.burnStress}${Number(c.wrote) === 1 ? `; ${pct(SUMMER.found)}: yours is found in Optatus' box all the same (dignitas −${-SUMMER.dig}, Constans' opinion of you −${-SUMMER.constans})` : ''}`,
        effect: (s, c) => { const parts = ['It takes until morning. There were more than you thought: they were pleasant people, and wrote good letters. Your wife\'s keepsake from the wedding of Dalmatius goes in too', fx.stress(s, SUMMER.burnStress)]; if (Number(c.wrote) === 1 && fx.roll(s, SUMMER.found)) parts.push('In October a man brings you your own letter, and asks if it is your hand', fx.dignitas(s, SUMMER.dig), constans(s, SUMMER.constans)); return fx.join(...parts); } },
      { label: 'Be seen at the baths, and talk about melons.', hint: (_s, c) => `${pct(SUMMER.deny)}: no one asks you anything${Number(c.wrote) === 1 ? `; otherwise the letter comes out (dignitas −${-SUMMER.dig}, Constans' opinion of you −${-SUMMER.constans})` : '; otherwise you are asked all evening'}; stress +${SUMMER.denyStress} if you are asked`,
        effect: (s, c) => { if (fx.roll(s, SUMMER.deny)) return 'You hold forth on melons for an hour. It is agreed that the best are from Ostia. You have never been so well listened to.'; return fx.join('A man you do not know sits down beside you in the hot room and says that he hears you were a friend of the family', fx.stress(s, SUMMER.denyStress), Number(c.wrote) === 1 ? fx.dignitas(s, SUMMER.dig) : '', Number(c.wrote) === 1 ? constans(s, SUMMER.constans) : ''); } },
      { label: 'Have the names read in your house, and mourn them.', hint: () => `${pct(SUMMER.frank)}: it stays in the house (dignitas +${SUMMER.frankDig}); otherwise it is reported (Constans' opinion of you −${-SUMMER.constans})`,
        effect: (s) => (fx.roll(s, SUMMER.frank) ? fx.join('You read them yourself, after the lamps are lit: the ones you have been told, and then "and the others". The cook weeps, who never saw any of them. No one speaks of it outside, and you are thought better of for it by the people who do not speak of it', fx.dignitas(s, SUMMER.frankDig)) : fx.join('You read them yourself, after the lamps are lit. In a week it is known that you did, and in two it is known in Milan', constans(s, SUMMER.constans))) },
    ],
  },
};
Object.assign(EVENTS, EV);
