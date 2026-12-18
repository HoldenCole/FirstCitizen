// The poet. Catullus, a young man from Verona in the circle of Caesar's enemies, wrote verses calling Caesar and his
// engineer Mamurra a pair of perfectly matched perverts. Suetonius says Caesar knew he had been branded for ever by
// them, and when Catullus apologised, invited him to dinner that same day, and went on staying with his father as
// before. The Twelve Tables had punished evil songs with death; Romans of the late Republic sued, or laughed, or
// bought the poet. A good poem outlives a consul. So does a bad one about him.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { age, log, player, shortName } from './util';
import { rivals, headOf } from './rivalState';
import { owed } from './creditors';
import * as fx from './effects';

const POETS = ['Gaius Helvius Rufo', 'Lucius Cornificius Nepos', 'Aulus Sextilius Laetus', 'Quintus Petronius Flaccinus', 'Marcus Vettius Celer'];
export const DINNER = 1_500;
const pct = (p: number) => `${Math.round(p * 100)}%`;
export const sueChance = (s: GameState) => fx.checkChance(s, 'oratory', 13);
export const dinnerChance = (s: GameState) => fx.checkChance(s, 'learning', 11);

/** The man whose dinners the poet eats: the head of a rival house, else a senator who hates you. */
function patronOfPoet(s: GameState): Person | undefined {
  for (const r of rivals(s)) { const h = headOf(s, s.families[r.famId]); if (h?.alive) return h; }
  return Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.opinion < -20).sort((a, b) => a.opinion - b.opinion)[0];
}

/** What the verses say: your weak spot, as the taverns see it. */
function verse(s: GameState): string {
  const pc = player(s);
  if (owed(s) > 0 || s.player.money < 0) return '"He owes the whole Forum, and the Forum owes him nothing: / his creditors walk behind him like his clients."';
  if (s.families[s.playerFamilyId].prestige < 25) return '"Who is this new man, whose father nobody knew? / Ask his barber; the barber shaved his father too."';
  if (pc.spouseId && s.people[pc.spouseId]?.alive) return '"He governs Rome all day, and well, they say. / At home, who governs his wife while he\'s away?"';
  return '"He combs three hairs across the top with care, / and votes in the Senate as if he combed them there."';
}

export function poetMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled) return;
  // years later: a poet you won over dedicates his book to you
  if (s.sflags.poetFriend && !s.flags.poetBook && s.stats.monthsPlayed - (s.flags.poetAt ?? 0) >= 60 && chance(s, 0.03)) {
    s.flags.poetBook = 1; s.pending.push({ eventId: 'poet_book', ctx: { name: s.sflags.poetFriend } }); return;
  }
  if (s.flags.poetSeen || !pc.senator || age(s, pc) < 30 || pc.dignitas < 150 || !chance(s, 0.006)) return;
  const pat = patronOfPoet(s);
  if (!pat) return;
  s.flags.poetSeen = 1; s.flags.poetAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'poet_verses', ctx: { name: pick(s, POETS), pid: pat.id, verse: verse(s) } });
}

const EV: Record<string, EventDef> = {
  poet_verses: {
    id: 'poet_verses', image: '🪶', title: () => 'Verses in the Taverns',
    text: (s, c) => { const p = s.people[String(c.pid)]; return `There is a young poet from the north, ${c.name}, who dines at ${p ? shortName(p) + '\'s' : 'your enemies\''} table and writes very short poems that everyone in Rome learns by heart. This week's is about you:\n\n${c.verse}\n\nThey are singing it in the taverns of the Subura. A boy sang it under your window this morning.`; },
    options: [
      { label: 'Sue him: the Twelve Tables punish evil songs.', hint: (s) => `Oratory check ${pct(sueChance(s))}: he is fined and silenced (dignitas +2, popularity −3: the crowd loves a poet); otherwise the court laughs with him (dignitas −6)`,
        effect: (s, c) => { if (fx.roll(s, sueChance(s))) return fx.join(`The praetor fines ${c.name} and binds him to silence. The poem is sung all the same, more quietly.`, fx.dignitas(s, 2), fx.popularity(s, -3)); return fx.join(`${c.name} defends himself in verse. The jury laughs until the praetor has to adjourn. There is a new poem by evening.`, fx.dignitas(s, -6)); } },
      { label: 'Ask him to dinner, today.', hint: (s) => `−${DINNER.toLocaleString()} denarii; learning check ${pct(dinnerChance(s))}: he is charmed and becomes your friend (and one day, your poet); otherwise he eats your dinner and writes about that (dignitas −2)`,
        blocked: (s) => (s.player.money < DINNER ? 'Not enough money' : null),
        effect: (s, c) => {
          const paid = fx.money(s, -DINNER);
          if (fx.roll(s, dinnerChance(s))) { s.sflags.poetFriend = String(c.name); s.flags.poetAt = s.stats.monthsPlayed; return fx.join(paid, `You talk about Callimachus until the lamps gutter. ${c.name} leaves a little drunk and a little ashamed. He does not dine at ${shortName(s.people[String(c.pid)])}'s again.`, fx.dignitas(s, 2)); }
          return fx.join(paid, 'He praises your fish and your cook, and three days later the taverns are singing about your fish and your cook.', fx.dignitas(s, -2));
        } },
      { label: 'Laugh it off, and let it fade.', hint: () => 'Dignitas −3, stress +3', effect: (s) => fx.join('You let it be known you rather liked it. Nobody believes you.', fx.dignitas(s, -3), fx.stress(s, 3)) },
    ],
  },
  poet_book: {
    id: 'poet_book', image: '📜', title: () => 'A Book Dedicated to You',
    text: (_s, c) => `${c.name}'s new book comes from the copyists today, rolled and labelled, with a poem at its head: "To whom shall I give this new little book, just smoothed with dry pumice? To you, my friend..." Your name is the first word Rome will read in it, for as long as Rome reads.`,
    options: [
      { label: 'Thank him, and send him a farm.', hint: () => '−10,000 denarii; dignitas +8; your name lives in the book', blocked: (s) => (s.player.money < 10_000 ? 'Not enough money' : null),
        effect: (s, c) => { s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${c.name} dedicated his book of poems to ${shortName(player(s))}.`); log(s, `${c.name} has dedicated his book to you.`, 'good'); return fx.join(fx.money(s, -10_000), 'A small farm in the Sabine hills, with a spring. He writes a poem about the spring.', fx.dignitas(s, 8)); } },
      { label: 'Ask him for an epic of your deeds instead.', hint: () => 'Dignitas +3; he is hurt (he writes short poems, not epics)', effect: (s, c) => fx.join(`${c.name} says he will think about it. He never writes it, and the dedication in the next book is to someone else.`, fx.dignitas(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
