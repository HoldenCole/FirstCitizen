// Rivals as people. Each rival head has a temperament, read from his character: the venal man can be bought, the
// ambitious man wants your votes for his kin, the vindictive man wants you humbled in public, and the proud man
// wants your house joined to his. Halfway through a plan he may send terms. He remembers what you did, and says so.
import type { GameState, Person, Rival } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, addRelation, age, gentes, playerFamilyMembers, shortName, player, WED_AGE } from './util';
import { grievanceText, headOf, planVerb, rivals } from './rivalState';
import { isWard } from './childState';
import { inRomeNow } from './presence';
import { marry } from './family';
import * as fx from './effects';
import { veiled } from './virgoState';

export type Temper = 'venal' | 'ambitious' | 'vindictive' | 'proud';
export const TEMPER_NAME: Record<Temper, string> = { venal: 'Venal: he can be bought', ambitious: 'Ambitious: he wants advancement for his kin', vindictive: 'Vindictive: he wants you humbled', proud: 'Proud: he wants his house raised by yours' };

export function temperOf(p: Person): Temper {
  if (p.traits.includes('greedy')) return 'venal';
  if (p.traits.includes('wrathful') || p.traits.includes('deceitful')) return 'vindictive';
  if (p.traits.includes('ambitious')) return 'ambitious';
  // a man without a telling trait: his temper is his own, fixed for life (read from his id)
  let h = 0;
  for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (['venal', 'ambitious', 'vindictive', 'proud'] as Temper[])[h % 4];
}

/** What a daughter's marriage costs the house (family.ts marry: a twentieth of your money, at least 1,000). */
export const dowryOf = (s: GameState) => Math.round(Math.max(1000, s.player.money * 0.05));
/** The price of a venal man's silence. */
export const bribeFor = (_s: GameState, head: Person) => Math.round((15_000 + head.dignitas * 100) / 1000) * 1000;
/** An unmarried daughter of your house who could seal a peace, and an unmarried man of his to take her. */
export function peaceMatch(s: GameState, famId: string): [Person, Person] | undefined {
  const d = playerFamilyMembers(s).find((p) => p.alive && p.gender === 'f' && !p.spouseId && !p.betrothedTo && p.vestal === undefined && !veiled(s, p) && age(s, p) >= WED_AGE && age(s, p) <= 25);
  const g = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId === famId && !p.spouseId && !p.betrothedTo && age(s, p) >= WED_AGE && age(s, p) <= 40);
  return d && g ? [d, g] : undefined;
}

const rivalOf = (s: GameState, famId: string) => rivals(s).find((r) => r.famId === famId);
/** What he remembers, as he would say it. */
export function grievance(s: GameState, r: Rival): string | undefined {
  const m = r.memory.slice(-1)[0];
  if (!m) return undefined;
  const i = m.indexOf(': ');
  const what = grievanceText(s, m);
  if (/^the two houses had already hated/.test(what)) return 'Nobody has done him a wrong he can name: the two houses had already hated each other for twenty years before either of you spoke for one.';
  // told of your father when it happened in his time (rivalState.ts grievanceText)
  return i > 0 ? `He has not forgotten ${m.slice(0, i)}, when ${what}.` : `He has not forgotten that ${what}.`;
}

/** The head of that house is in Rome, where his plan is laid and his freedmen go to and fro: not Metellus Scipio when he
 *  is with Pompey's army (R601). */
const deals = (s: GameState, famId: string): boolean => inRomeNow(s, headOf(s, s.families[famId]));

/** Monthly: a rival halfway through his plan may send terms, once per plan. */
export function rivalDealsMonthly(s: GameState): void {
  // no house sends terms to a boy under a guardian (rivals.ts holds their plans until he takes the toga)
  if (s.gameOver || isWard(s) || s.pending.some((e) => e.eventId === 'rival_terms')) return;
  for (const r of rivals(s)) {
    const key = `terms_${r.famId}`;
    if ((s.flags[`termsTaken_${r.famId}`] ?? -99) > s.year - 5) continue;
    if (r.progress >= 45 && r.progress <= 85 && s.flags[key] !== r.since) {
      if (!deals(s, r.famId)) continue; // his terms wait until he is home
      s.flags[key] = r.since;
      if (!chance(s, 0.4)) continue; // not every man sends terms: most plans run to the end in silence
      s.pending.push({ eventId: 'rival_terms', ctx: { fam: r.famId } });
      return;
    }
  }
}

/** How a rival's terms reach you, chosen by the date (no dice in text): not always a freedman at dusk (consultant review 28). */
const MESSENGER: ((head: string) => string)[] = [
  (h) => `A freedman of ${h} comes to your door at dusk.`,
  (h) => `A letter under the seal of ${h} is put into your hand in the Forum by a man who will not wait for an answer in public.`,
  (h) => `At the baths a friend of ${h} takes the bench beside yours and speaks without looking at you.`,
  (h) => `The steward of ${h} finds you at a dinner and asks, very politely, for a word in the garden.`,
  (h) => `A kinsman of ${h} calls at your house in the morning crowd, and waits until the others have gone.`,
];
/** A man who is away from Rome gets a letter, and answers by one. */
const AWAY_LETTER: ((head: string) => string)[] = [
  (h) => `A letter under the seal of ${h} has found you here, weeks old and much handled.`,
  (h) => `Among the letters from Rome is one from ${h}, who has never written to you before.`,
];
const here = (s: GameState): boolean => s.player.inRome && !s.player.soldier && !player(s).exiled;
/** What a man who wants to see you humbled asks: a senator in Rome, in the House; another man in Rome, before his callers; a
 *  man abroad, in a letter to be read aloud. */
const amends = (s: GameState): { ask: string; label: string; done: string } => (!here(s)
  ? { ask: 'He will drop it if you send him a letter, to be read aloud to his friends, that says you wronged him.', label: 'Write the letter he wants.', done: 'You write it four times, and send the shortest. He has it read out at dinner, twice' }
  : player(s).senator
    ? { ask: 'He will drop it if you rise in the Senate and say, before everyone, that you wronged him.', label: 'Apologise in the Senate.', done: 'You rise and say it. The words taste of ashes; he smiles for the first time in years' }
    : { ask: 'He will drop it if you come to his house in the morning and say, before all his callers, that you wronged him.', label: 'Go to his house and apologise.', done: 'You stand in his hall among his clients and say it. The words taste of ashes; he smiles for the first time in years' });

/** What his terms ask for: a proud man asks for a marriage, or, where neither house has the pair for one, for amends. */
const termsOf = (s: GameState, famId: string, head: Person) => { const t = temperOf(head); return t === 'proud' && !peaceMatch(s, famId) ? 'vindictive' : t; };

const EV: Record<string, EventDef> = {
  rival_terms: {
    id: 'rival_terms', image: '📨', title: (s, c) => `Terms from the ${gentes(s.families[String(c.fam)].nomen)}`,
    valid: (s, c) => !!rivalOf(s, String(c.fam)) && deals(s, String(c.fam)),
    text: (s, c) => {
      const r = rivalOf(s, String(c.fam))!;
      const head = headOf(s, s.families[r.famId])!;
      const t = termsOf(s, r.famId, head);
      const offer = t === 'venal' ? `For ${bribeFor(s, head).toLocaleString()} denarii, he says, the matter can be forgotten.`
        : t === 'ambitious' ? 'He will drop the matter if you swing your clients behind his house at the next elections.'
          : t === 'vindictive' ? amends(s).ask
            : 'He will drop it if your houses are joined: a daughter of yours for a man of his.';
      const how = here(s) ? MESSENGER : AWAY_LETTER;
      const opened = how[(Math.abs(s.year) * 12 + s.month) % how.length];
      return `${opened(shortName(head))} The word is that ${shortName(head)} is ${planVerb(s, r.plan)}, and is ${Math.round(r.progress)}% of the way there. ${grievance(s, r) ?? ''}\n\n${offer}\n\nThis man is ${TEMPER_NAME[temperOf(head)].toLowerCase()}.`;
    },
    options: [
      { label: 'Accept his terms.', labelFn: (s, c) => {
        const head = headOf(s, s.families[String(c.fam)]); if (!head) return 'Accept his terms.';
        const t = termsOf(s, String(c.fam), head);
        return t === 'venal' ? `Pay him ${bribeFor(s, head).toLocaleString()} denarii.` : t === 'ambitious' ? 'Promise your clients to his house.' : t === 'vindictive' ? amends(s).label : 'Join your houses by marriage.';
      },
      hint: (s, c) => {
        const head = headOf(s, s.families[String(c.fam)]); if (!head) return '';
        const t = termsOf(s, String(c.fam), head);
        const cost = t === 'venal' ? `−${bribeFor(s, head).toLocaleString()} denarii` : t === 'ambitious' ? 'Influence −10; he gains +12 at consular elections for 2 years; clients −10%' : t === 'vindictive' ? 'Dignitas −10' : `Your daughter marries into his house (dowry ${dowryOf(s).toLocaleString()} denarii); they stop being your rivals`;
        return `${cost}. ${t === 'proud' ? 'The feud ends' : 'His plan is set aside for 18 months, and he will send no more terms for 5 years'} (relation +15)`;
      },
      blocked: (s, c) => {
        const head = headOf(s, s.families[String(c.fam)]); if (!head) return 'He is gone.';
        const t = termsOf(s, String(c.fam), head);
        if (t === 'venal' && s.player.money < bribeFor(s, head)) return `You need ${bribeFor(s, head).toLocaleString()} denarii.`;
        if (t === 'ambitious' && s.player.influence < 10) return 'You need 10 influence.';
        if (t === 'proud' && !peaceMatch(s, String(c.fam))) return 'You need an unmarried daughter of 18–25, and an unmarried man in his house.';
        return null;
      },
      effect: (s, c) => {
        const famId = String(c.fam);
        const r = rivalOf(s, famId)!;
        const head = headOf(s, s.families[famId])!;
        const t = termsOf(s, String(c.fam), head);
        let out = '';
        if (t === 'venal') out = fx.join(here(s) ? 'The money changes hands in a bath-house. The matter is forgotten' : 'Your banker in Rome pays it over. The matter is forgotten', fx.money(s, -bribeFor(s, head)));
        else if (t === 'ambitious') { s.flags[`rivalConsul_${head.id}`] = s.year; s.player.clients = Math.round(s.player.clients * 0.9); out = fx.join('Your clients will vote as he wishes', fx.influence(s, -10), 'clients −10%'); }
        else if (t === 'vindictive') out = fx.join(amends(s).done, fx.dignitas(s, -10));
        else {
          const [d, g] = peaceMatch(s, famId)!;
          const dowry = dowryOf(s);
          marry(s, d, g, 0);
          s.rivals = (s.rivals ?? []).filter((x) => x.famId !== famId);
          out = fx.join(`${shortName(d)} marries ${shortName(g)}. Two houses that hated each other share a hearth`, `dowry −${dowry.toLocaleString()} denarii`);
        }
        r.progress = 0; r.since = s.year * 12 + s.month + 18;
        s.flags[`termsTaken_${famId}`] = s.year;
        addRelation(s, famId, 15);
        addOpinion(head, 15, 'You accepted his terms');
        return fx.join(out, 'relation +15');
      } },
      { label: 'Refuse. You do not bargain with him.', hint: () => 'His plan speeds up (+10%); dignitas +2',
        effect: (s, c) => { const r = rivalOf(s, String(c.fam)); if (r) { r.progress = Math.min(99, r.progress + 10); r.memory = [...r.memory, `${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: you refused his terms`].slice(-5); } return fx.join('You send his man away without an answer, which is an answer', fx.dignitas(s, 2)); } },
      { label: 'Play for time with a counter-offer.', hint: () => 'Influence −4; his plan is set back 15% while the messengers ride',
        blocked: (s) => (s.player.influence < 4 ? 'You need 4 influence.' : null),
        effect: (s, c) => { const r = rivalOf(s, String(c.fam)); if (r) r.progress = Math.max(0, r.progress - 15); return fx.join('Letters go back and forth for months. Nothing is agreed', fx.influence(s, -4)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
