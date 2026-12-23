// The epitaph. Roman tombs lined the roads out of the city, and spoke to the passer-by. The Scipios listed their
// offices and claimed that "most men agree he was the best of good men"; an old soldier listed his campaigns; the
// Epicureans cut a shrug in stone: "I was not; I was; I am not; I do not care" (non fui, fui, non sum, non curo).
// Christians wrote only a name, the chi-rho, and "in peace". Every man who could afford it chose his own words.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, hasHeld, player } from './util';
import { OFFICES } from '../data/offices';
import { PROVINCES } from '../data/world';
import { isChristian } from './religionState';
import * as fx from './effects';
import { POST_BY_ID, postTitle } from './imperial';

export const BOAST_AT = 300; // dignitas at which the boast is believed
export const STONE = 2000;

const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
/** An office named inside a sentence: its words go small, and the places in it keep their capitals ("consularis of Campania"). */
export const officeInLine = (name: string): string => name.toLowerCase().replace(/\b(italy|campania|egypt|africa|asia|vigiles|tiber)\b/g, (w) => w[0].toUpperCase() + w.slice(1));
/** The posts he held under the emperors (engine/imperial.ts), in their order: for a knight or a man of the street they are the career. */
export const postsOf = (s: GameState): string[] => {
  const ids = [...(s.player.postsHeld ?? []), ...(s.player.post ? [s.player.post.id] : [])];
  return [...new Set(ids)].filter((id) => POST_BY_ID[id]).map((id) => officeInLine(postTitle(s, POST_BY_ID[id]).name));
};
/** The provinces he governed, each named once (the map of his life, engine/iterVitae.ts, keeps them). */
const governed = (s: GameState): string[] => [...new Set((s.player.journeys ?? []).filter((j) => j.what === 'command' && PROVINCES[j.place]).map((j) => PROVINCES[j.place].name))].map((n) => `governor of ${n}`);
const TIMES = ['', '', ' twice', ' three times', ' four times', ' five times'];
const career = (s: GameState): string[] => { const n = new Set(player(s).offices.filter((o) => o.office === 'consul').map((o) => o.year)).size; return [...postsOf(s), ...cursus(s).flatMap((x) => (x === 'consul' ? [...governed(s), `consul${TIMES[n] ?? ` ${n} times`}`] : [x])), ...(hasHeld(player(s), 'consul') ? [] : governed(s))]; };
/** The offices he held, highest last, each named once. */
export const cursus = (s: GameState): string[] => {
  const seen = new Set<string>(); const out: string[] = [];
  for (const o of [...player(s).offices].sort((a, b) => (OFFICES[a.office]?.rank ?? 0) - (OFFICES[b.office]?.rank ?? 0))) {
    if (seen.has(o.office) || !OFFICES[o.office]) continue;
    seen.add(o.office); out.push(OFFICES[o.office].name.toLowerCase());
  }
  return out;
};

export function epitaphMonthly(s: GameState): void {
  const pc = player(s);
  // the cutter who asked him in his later years has his answer already (data/anniSeri.ts, 'hiswords')
  if (s.flags.epitaphSeen || / hiswords:[01]:/.test(` ${s.sflags.lateDid ?? ''}`) || s.gameOver || s.pending.length || age(s, pc) < 62 || s.player.money < STONE || !chance(s, 0.015)) return;
  s.flags.epitaphSeen = 1;
  s.pending.push({ eventId: 'epitaph', ctx: {} });
}

function carve(s: GameState, words: string): string {
  s.sflags.epitaph = words;
  s.player.houseHistory.push(`${yl(s)}: ${player(s).praenomen} chose the words for his tomb: "${words}"`);
  return fx.money(s, -STONE);
}

const EV: Record<string, EventDef> = {
  epitaph: {
    id: 'epitaph', image: '🪦', title: () => 'Words for the Stone',
    text: (s) => `A stonecutter comes up from the road outside the gate, where the tombs stand, with wax tablets of drafts. Your tomb is built; the marble is waiting; he needs to know what it should say to the men who walk past it after you are gone.\n\nThe Scipios listed their offices. Old soldiers list their wars. ${career(s).length ? `Yours would read: ${career(s).join(', ')}.` : 'You have no offices to list.'}`,
    options: [
      { label: 'Your offices, one after another, as the Scipios did.', hint: () => `−${STONE.toLocaleString()} denarii; dignitas +3; the words go into your house's history`,
        blocked: (s) => (!career(s).length ? 'You held no office to list' : null),
        effect: (s) => fx.join('He cuts it plain and deep, office after office, so that a man on the road can read your life in the time it takes to pass.', carve(s, `${player(s).praenomen}: ${career(s).join(', ')}.`), fx.dignitas(s, 3)) },
      { label: '"Most men agree he was the best of good men."', hint: (s) => `−${STONE.toLocaleString()} denarii; if Rome thinks so too (dignitas ${BOAST_AT}+, you have ${Math.round(player(s).dignitas)}) dignitas +6; if not, the city laughs (popularity −3)`,
        effect: (s) => {
          const ok = player(s).dignitas >= BOAST_AT;
          return fx.join(ok ? 'People stop to read it, and nod.' : 'Someone has scratched "by whom?" under it before the mortar is dry.', carve(s, 'Most men agree he was the best of good men.'), ok ? fx.dignitas(s, 6) : fx.popularity(s, -3));
        } },
      { label: '"I was not; I was; I am not; I do not care."', hint: () => `−${STONE.toLocaleString()} denarii; stress −8: the Epicurean shrug`,
        hidden: (s) => isChristian(s), blocked: (s) => (isChristian(s) ? 'A Christian expects to rise again' : null),
        effect: (s) => fx.join('The stonecutter has cut it before, many times. You find you sleep better.', carve(s, 'I was not; I was; I am not; I do not care.'), fx.stress(s, -8)) },
      { label: 'Only your name, the sign of Christ, and "in peace".', hint: () => `−${STONE.toLocaleString()} denarii; stress −8`,
        hidden: (s) => !isChristian(s), blocked: (s) => (!isChristian(s) ? 'Only a Christian would ask for the chi-rho' : null),
        effect: (s) => fx.join('He cuts the two letters crossed, and the two words. It is the shortest job he has had all year.', carve(s, `${player(s).praenomen}, in peace. ☧`), fx.stress(s, -8)) },
    ],
  },
};
Object.assign(EVENTS, EV);
