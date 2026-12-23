// The Julian law on adultery (18 BC). Augustus made a married woman's adultery a public crime, tried in a standing
// court: the guilty were relegated to an island and lost half the dowry. A husband who kept an adulterous wife could
// himself be prosecuted as her pander (lenocinium), and informers took a share of the fines. Augustus applied it to
// his own daughter Julia in 2 BC and sent her to Pandateria. This module brings the law to your daughter's door.
import type { GameState, Person } from './types';
import { enemyOf } from './rivalState';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, age, player, shortName, WED_AGE } from './util';
import { exileNpc } from './courts';
import { reigningPrinceps } from './court';
import { inRomeNow } from './presence';
import * as fx from './effects';

const caesar = (s: GameState) => (s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined);
const daughters = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.fatherId === s.playerId && p.alive && !p.exiled && p.gender === 'f' && age(s, p) >= WED_AGE && !!p.spouseId);
const husbandHere = (s: GameState, d: Person): boolean => { const h = s.people[d.spouseId ?? '']; return !!h?.alive && h.id !== s.princepsId && inRomeNow(s, h); };
const accuser = (s: GameState): Person | undefined => enemyOf(s);
export const defendChance = (s: GameState) => clamp(fx.checkChance(s, 'oratory', 10), 0.1, 0.85);
export const pleaChance = (s: GameState) => clamp(0.2 + (caesar(s)?.opinion ?? 0) / 100 + (s.flags.amicus ? 0.15 : 0), 0.05, 0.85);
const wifeOf = (s: GameState): Person | undefined => { const w = s.people[player(s).spouseId ?? '']; return w?.alive && w.gender === 'f' ? w : undefined; };

export function adulteryMonthly(s: GameState): void {
  if (s.gameOver || s.flags.adulterySeen || s.era !== 'principate' || s.year < -18 || !caesar(s) || player(s).exiled || s.pending.length || !chance(s, 0.004)) return;
  // Constantine left the charge to the husband and the near kin (25 April 326: Codex Theodosianus 9.7.2)
  const own = s.year >= 326;
  const ds = daughters(s).filter((d) => !own || husbandHere(s, d)); const acc = own ? undefined : accuser(s);
  if (!ds.length || (!own && !acc)) return;
  s.flags.adulterySeen = 1;
  const d = pick(s, ds);
  s.pending.push({ eventId: 'lex_julia', ctx: { did: d.id, aid: acc?.id ?? d.spouseId! } });
}

const relegate = (s: GameState, d: Person): string => { exileNpc(s, d, 10); return `${shortName(d)} is relegated to an island for ten years, and loses half her dowry.`; };

const EV: Record<string, EventDef> = {
  lex_julia: {
    id: 'lex_julia', image: '🏝', title: (s, c) => `${shortName(s.people[String(c.did)])} Is Accused`,
    text: (s, c) => { const d = s.people[String(c.did)]; const a = s.people[String(c.aid)]; if (a && a.id === d.spouseId) return `${shortName(a)} has laid the charge himself. Your daughter ${shortName(d)}, his wife, has taken a lover, he says, a young man of the bureaux who sings at dinner parties. By Constantine's law no stranger may bring this charge any more, only the husband and the nearest kin; so nobody can say that it is done for the reward. If she is convicted she goes to an island. Whether it is true, you do not know; she says that it is not, and that he wants to be rid of her and keep the dowry.`; return `${shortName(a)} has laid a charge under Augustus's law: your daughter ${shortName(d)}, he says, has taken a lover, a young knight who sings at dinner parties. Her husband has not divorced her, which makes him liable as her pander, and his family is already talking of divorce to save itself. If she is convicted she goes to an island, and ${shortName(a)} takes a share of what she loses. Whether it is true, you do not know. ${shortName(d)} swears it is not.`; },
    valid: (s, c) => !!s.people[String(c.did)]?.alive && !s.people[String(c.did)].exiled && !!s.people[String(c.aid)]?.alive,
    options: [
      { label: 'Defend her yourself in the court.', hint: (s) => `Oratory check ${Math.round(defendChance(s) * 100)}%: acquitted (dignitas +4), and her accuser disgraced (his dignitas −15); otherwise she is relegated and you are mocked (dignitas −8)`,
        effect: (s, c) => {
          const d = s.people[String(c.did)]; const a = s.people[String(c.aid)];
          if (fx.roll(s, defendChance(s))) { a.dignitas = Math.max(0, a.dignitas - 15); addOpinion(a, -15, 'you shamed him in court'); addOpinion(d, 20, 'you defended her'); return fx.join(`You take the slaves' evidence apart: the "lover" was in Capua that month. ${shortName(d)} is acquitted, and ${shortName(a)} leaves the court to jeers (his dignitas −15).`, fx.dignitas(s, 4)); }
          return fx.join('The jury believes the slaves.', relegate(s, d), fx.dignitas(s, -8));
        } },
      { label: 'Plead with Caesar to quash the charge.', hint: (s) => `${Math.round(pleaChance(s) * 100)}%: the charge is dropped (Caesar's opinion −5: he dislikes the favour); otherwise she is relegated and Caesar's opinion −10`,
        effect: (s, c) => {
          const d = s.people[String(c.did)]; const pr = caesar(s)!;
          if (chance(s, pleaChance(s))) { addOpinion(pr, -5, 'a favour for an adulteress'); addOpinion(d, 15, 'you saved her'); return `Caesar hears you out, and lets you wait a long moment. ${s.flags.amicus ? '"For an old friend, then."' : '"This once."'} The charge is dropped. Caesar's opinion −5, now ${pr.opinion}.`; }
          addOpinion(pr, -10, 'asked him to bend his own law'); return fx.join(`"The law is the law, and I made it." Caesar's opinion −10, now ${pr.opinion}.`, relegate(s, d));
        } },
      { label: 'Denounce her yourself, as the law expects of a Roman father.', labelFn: (s) => (s.year >= -2 ? 'Denounce her yourself, as Augustus did his Julia.' : 'Denounce her yourself, as the law expects of a Roman father.'), hint: () => "She is relegated; dignitas +4, Caesar's opinion +8; her opinion −60, your wife's −20; her husband's house +5",
        effect: (s, c) => {
          const d = s.people[String(c.did)]; const pr = caesar(s)!; const w = wifeOf(s);
          addOpinion(pr, 8, 'you upheld his law'); addOpinion(d, -60, 'you denounced her'); if (w) addOpinion(w, -20, 'you denounced your daughter');
          if (d.spouseId && s.people[d.spouseId]) addRelation(s, s.people[d.spouseId].familyId, 5);
          return fx.join('You write to the praetor in your own hand. Rome calls it Roman; your house calls it something else.', relegate(s, d), fx.dignitas(s, 4), `Caesar's opinion +8, now ${pr.opinion}.`, w ? `${shortName(w)} will not forgive you (her opinion −20).` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
