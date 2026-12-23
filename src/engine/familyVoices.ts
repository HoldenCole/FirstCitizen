// Children with wills of their own. A great house sends a suitor for your daughter, but she has set her heart on
// a younger man of a lesser house. A grown son falls for a freedwoman and wants to marry her. Roman fathers had
// the law on their side (patria potestas); they did not always have their children's love.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, age, gentes, player, playerFamilyMembers, shortName, WED_AGE } from './util';
import { lastHeirInPower, marriageCandidates, marry } from './family';
import { dowryOf } from './rivalDeals';
import * as fx from './effects';
import { isEmancipated } from './decisionState';
import { veiled } from './virgoState';

const daughters = (s: GameState) => playerFamilyMembers(s).filter((p) => p.alive && p.fatherId === s.playerId && p.gender === 'f' && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !veiled(s, p) && age(s, p) >= WED_AGE && age(s, p) <= 26);
const sons = (s: GameState) => playerFamilyMembers(s).filter((p) => p.alive && p.fatherId === s.playerId && p.gender === 'm' && p.id !== s.playerId && !p.spouseId && !isEmancipated(s, p.id) && !s.flags[`loved_${p.id}`] && age(s, p) >= 19 && age(s, p) <= 32);

/** The two men for her: the greatest house that would have her, and the least (the one she chose). */
export function suitors(s: GameState, d: Person): [Person, Person] | undefined {
  // only houses that would truly say yes come asking
  const c = marriageCandidates(s, d.id).filter((m) => age(s, m.person) <= 55 && m.acceptChance >= 0.35);
  if (c.length < 2) return undefined;
  return [c[0].person, c[c.length - 1].person];
}

export function familyVoicesMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || age(s, player(s)) < 30) return;
  if (s.year - (s.flags.voiceAt ?? -99) < 3 || !chance(s, 0.03)) return;
  const ds = daughters(s); const ss = sons(s);
  const d = ds.length ? pick(s, ds) : undefined;
  const pair = d ? suitors(s, d) : undefined;
  if (d && pair) { s.flags.voiceAt = s.year; s.pending.push({ eventId: 'daughter_heart', ctx: { d: d.id, great: pair[0].id, love: pair[1].id } }); return; }
  if (ss.length) { const p = pick(s, ss); s.flags.voiceAt = s.year; s.flags[`loved_${p.id}`] = s.year; s.pending.push({ eventId: 'son_freedwoman', ctx: { pid: p.id } }); } // the actress comes once to each son
}

const EV: Record<string, EventDef> = {
  daughter_heart: {
    id: 'daughter_heart', image: '💌', title: (s, c) => `${shortName(s.people[String(c.d)])} Has Chosen`,
    valid: (s, c) => [c.d, c.great, c.love].every((id) => { const p = s.people[String(id)]; return p?.alive && !p.spouseId; }),
    text: (s, c) => {
      const d = s.people[String(c.d)]; const g = s.people[String(c.great)]; const l = s.people[String(c.love)];
      return `The ${gentes(s.families[g.familyId].nomen)}, one of the greatest houses in Rome, ask for ${shortName(d)} for ${shortName(g)}, who is ${age(s, g)}. It would be a brilliant match.\n\nBut ${shortName(d)} comes to you in tears. She has met ${shortName(l)} of the ${gentes(s.families[l.familyId].nomen)}, ${age(s, l)}, at her cousin's wedding, and will marry no one else. The law says she must obey you. She knows it.`;
    },
    options: [
      { label: 'She marries the great house. That is what daughters are for.', hint: (s) => `A great alliance (their house +30); her opinion of you −40; dowry ${dowryOf(s).toLocaleString()} denarii`,
        effect: (s, c) => { const d = s.people[String(c.d)]; const g = s.people[String(c.great)]; const dw = dowryOf(s); marry(s, d, g, 0); addOpinion(d, -40, 'You married her against her will'); return fx.join(`${shortName(d)} goes to the wedding pale and dry-eyed. ${shortName(g)}'s house is yours to call on`, `dowry −${dw.toLocaleString()} denarii`); } },
      { label: 'Let her marry the man she loves.', hint: (s) => `A lesser alliance (their house +30); her opinion +30; dowry ${dowryOf(s).toLocaleString()} denarii; the great house is offended (−8); dignitas −2`,
        effect: (s, c) => { const d = s.people[String(c.d)]; const g = s.people[String(c.great)]; const l = s.people[String(c.love)]; const dw = dowryOf(s); marry(s, d, l, 0); addOpinion(d, 30, 'You let her marry for love'); s.families[g.familyId].relation -= 8; return fx.join(`${shortName(d)} marries ${shortName(l)}, radiant. Rome thinks you soft`, `dowry −${dw.toLocaleString()} denarii`, fx.dignitas(s, -2), `the ${gentes(s.families[g.familyId].nomen)} −8`); } },
      { label: 'Tell the great house she is too young, and wait.', hint: () => 'No marriage yet; her opinion +5; the great house −3', effect: (s, c) => { const d = s.people[String(c.d)]; const g = s.people[String(c.great)]; addOpinion(d, 5); s.families[g.familyId].relation -= 3; return 'You buy a year. Perhaps her heart will change. Perhaps not.'; } },
    ],
  },
  son_freedwoman: {
    id: 'son_freedwoman', image: '🎭', title: (s, c) => `${shortName(s.people[String(c.pid)])} Is in Love`,
    valid: (s, c) => !!s.people[String(c.pid)]?.alive && !s.people[String(c.pid)].spouseId && !isEmancipated(s, String(c.pid)), // a son set free asks no leave
    text: (s, c) => { const p = s.people[String(c.pid)]; return `${shortName(p)}, ${age(s, p)}, wants to marry a freedwoman: a former actress from the Greek quarter, clever and beautiful. A senator's son may not lawfully marry an actress, and every rival you have will make songs about it.`; },
    options: [
      { label: 'Forbid it. He will marry as his house requires.', hint: () => 'His opinion −30', effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, -30, 'You forbade the woman he loved'); return `${shortName(p)} obeys, and does not speak to you for a month.`; } },
      { label: 'Let him keep her as his concubina, and marry properly later.', hint: () => 'His opinion +15; dignitas −2', effect: (s, c) => { const p = s.people[String(c.pid)]; addOpinion(p, 15, 'You let him keep her'); return fx.join('She moves into a house on the Aventine he rents for her. Rome shrugs; Rome has seen worse', fx.dignitas(s, -2)); } },
      { label: 'Emancipate him: let him live as he likes, outside your power.', hint: (s, c) => { const p = s.people[String(c.pid)]; return `He leaves your potestas, and your line of heirs${p && lastHeirInPower(s, p.id) ? ' (he is your only heir: after this only your will can name him)' : ''}; his opinion +25`; }, effect: (s, c) => { const p = s.people[String(c.pid)]; const only = lastHeirInPower(s, p.id); addOpinion(p, 25, 'You set him free to love whom he would'); s.flags[`emancipated_${p.id}`] = s.year; return `${shortName(p)} is his own man now, and a happy one. He is no longer your heir${only ? ' by law; no one else is left in your power, so only your will can name him' : ''}.`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
