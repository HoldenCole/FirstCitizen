// The hostile colleague. In 59 BC Caesar's fellow consul Bibulus, his enemy since their aedileship, tried to block
// every law by announcing that he was watching the skies for omens, which made any assembly held that day unlawful.
// Caesar held the votes anyway; a crowd emptied a basket of dung over Bibulus's head, and he shut himself in his house
// for the rest of the year, posting edicts that mocked Caesar ("the consulship of Julius and Caesar", Rome joked).
// His enemies later argued that every law of that year was void. In 63 BC a tribune would not let Cicero make the
// customary speech on leaving office; Cicero swore instead that he alone had saved the Republic, and the crowd swore
// with him. When a man who hates you is elected consul beside you, the year becomes a duel.
import { termLeft, termSpent } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { proposeHooks } from './actions';
import { makeLawMotion } from './senate';
import { LAWS, repealable } from '../data/laws';
import { chance } from './rng';
import { addOpinion, log, player, shortName } from './util';
import { rivals } from './rivalState';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const SHARE_COST = 10;
export const AUGUR_COST = 5_000;
export const AUGUR_CHANCE = 0.6;
export const VOID_PUSH = 0.1;
export const oathChance = (s: GameState) => fx.checkChance(s, 'oratory', 12);

/** Your colleague in the consulship who hates you: a man of a rival house first, else anyone below −10. */
export function hostileColleague(s: GameState): Person | undefined {
  const pc = player(s);
  if (imperialNames(s) || pc.currentOffice !== 'consul') return undefined;
  const rivalFams = new Set(rivals(s).map((r) => r.famId));
  const others = (s.magistrates.consul ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId);
  // a rival house's man, a man who dislikes you, or a man of the other party who is no friend of yours
  return others.find((p) => rivalFams.has(p.familyId)) ?? others.find((p) => p.opinion < -10) ?? others.find((p) => p.faction !== pc.faction && p.opinion < 10);
}
const colleague = (s: GameState): Person | undefined => { const p = s.people[s.sflags.collegaId ?? '']; return p?.alive && player(s).currentOffice === 'consul' ? p : undefined; };

export function collegaMonthly(s: GameState): void {
  if (s.gameOver || player(s).exiled) return;
  // the year after: the man who watched the skies moves, one law at a time, that your laws are void
  const marked = (s.sflags.collegaVoid ?? '').split(',').filter(Boolean); const enemy = s.people[s.sflags.collegaEnemy ?? ''];
  if (marked.length && !s.sflags.collegaId) {
    const live = marked.filter((id) => s.laws.some((x) => x.id === id) && repealable(id, s.year, imperialNames(s)));
    if (!enemy?.alive || !live.length || s.year > (s.flags.collegaVoidYear ?? s.year) + 1) { clearVoid(s); return; }
    if (!s.senate.motion && enemy.senator && chance(s, 0.25)) {
      const v = live[0];
      const m = makeLawMotion(s, v, enemy, 'repeal');
      for (const f of ['optimates', 'moderates', 'populares'] as const) m.support[f] = Math.min(0.99, m.support[f] + VOID_PUSH);
      s.senate.motion = m;
      if (live.length > 1) s.sflags.collegaVoid = live.slice(1).join(','); else clearVoid(s);
      log(s, `${shortName(enemy)} moves that your ${LAWS[v]?.name ?? 'law'} is void: it was carried while he was watching the skies. The motion is before the Senate (each side +${Math.round(VOID_PUSH * 100)}% for repeal, for the auspices).`, 'bad');
    }
    return;
  }
  if (s.sflags.collegaId && !colleague(s)) end(s); // he died, or your year ended another way
  const c = colleague(s);
  if (c) {
    if (s.flags.collegaShut && chance(s, 0.25)) { fx.popularity(s, -1); log(s, `Another edict of ${shortName(c)} is posted in the Forum, mocking you. Crowds gather to read it. (Popularity −1)`, 'bad'); }
    // his last month in office (asked in November, before the calendar turns: in January he is no longer consul)
    if (termLeft(s) <= 2 && !s.pending.some((p) => p.eventId === 'collega_oath')) s.pending.push({ eventId: 'collega_oath', ctx: { cid: c.id } });
    return;
  }
  // the duel starts in the first months of the year; it waits for nothing else in the queue
  if (termSpent(s) > 3 || s.flags.collegaYear === s.year || s.pending.some((p) => p.eventId === 'collega_start')) return;
  const h = hostileColleague(s);
  if (!h) return;
  s.flags.collegaYear = s.year;
  s.pending.push({ eventId: 'collega_start', ctx: { cid: h.id } });
}

/** When you lay a law before the people, he announces that he is watching the skies. */
function skyWatch(s: GameState): void {
  const c = colleague(s); const m = s.senate.motion;
  if (!c || !m || m.kind !== 'law' || m.proposerId !== s.playerId || !m.lawId) return;
  // he watches the skies against each law once, and twice in a year at most: after that he sulks in his house, as Bibulus did
  if (s.flags.collegaSkyYear !== s.year) { s.flags.collegaSkyYear = s.year; s.flags.collegaSkyN = 0; s.sflags.collegaSkyLaws = ''; }
  const watched = (s.sflags.collegaSkyLaws ?? '').split(',').filter(Boolean);
  if (watched.includes(m.lawId) || (s.flags.collegaSkyN ?? 0) >= 2) return;
  s.flags.collegaSkyN = (s.flags.collegaSkyN ?? 0) + 1;
  s.sflags.collegaSkyLaws = [...watched, m.lawId].join(',');
  s.pending.push({ eventId: 'collega_sky', ctx: { cid: c.id, lid: m.lawId } });
}
proposeHooks.push(skyWatch);

const end = (s: GameState) => { delete s.sflags.collegaId; delete s.flags.collegaShut; };
const voided = (s: GameState, c: Person, lid: string) => { const l = (s.sflags.collegaVoid ?? '').split(',').filter(Boolean); if (!l.includes(lid)) l.push(lid); s.sflags.collegaVoid = l.join(','); s.sflags.collegaEnemy = c.id; s.flags.collegaVoidYear = s.year; };
function clearVoid(s: GameState): void { delete s.sflags.collegaVoid; delete s.sflags.collegaEnemy; delete s.flags.collegaVoidYear; }

const EV: Record<string, EventDef> = {
  collega_start: {
    id: 'collega_start', image: '⚡', title: (s, c) => `${shortName(s.people[String(c.cid)])}, Your Colleague`,
    text: (s, c) => { const o = s.people[String(c.cid)]; return `You and ${shortName(o)} take the fasces on the same morning, and sacrifice side by side on the Capitol. He does not look at you. His friends are saying in the Forum that he will spend the year in the sky: on every day you call an assembly, he will be watching for omens, and any law passed on such a day is void.\n\nOne consul can stop the other. The question is what it will cost each of you.`; },
    valid: (s, c) => !!s.people[String(c.cid)]?.alive,
    options: [
      { label: 'Offer him a share of the credit for your laws.', hint: () => `Influence −${SHARE_COST}; his opinion +25; he will not obstruct you`, blocked: (s) => (s.player.influence < SHARE_COST ? `Requires ${SHARE_COST} Influence` : null),
        effect: (s, c) => { const o = s.people[String(c.cid)]; addOpinion(o, 25, 'you shared the credit'); s.player.influence -= SHARE_COST; return fx.join(`Your laws will bear both your names. ${shortName(o)} accepts, stiffly, as if doing you a favour.`, `Influence −${SHARE_COST}.`, `His opinion +25, now ${o.opinion}.`); } },
      { label: 'Let him do his worst.', hint: () => 'He will watch the skies against every law you propose this year', effect: (s, c) => { s.sflags.collegaId = String(c.cid); return 'You have the people. Let him have the sky.'; } },
      { label: 'Let the crowd teach him his place.', hint: () => 'Popularity +4, Optimates −6; his opinion −25 and dignitas −10. He shuts himself in, watches the skies from his roof, and posts edicts against you',
        effect: (s, c) => { const o = s.people[String(c.cid)]; s.sflags.collegaId = o.id; s.flags.collegaShut = 1; addOpinion(o, -25, 'the dung on the Forum steps'); o.dignitas = Math.max(0, o.dignitas - 10); return fx.join(`When ${shortName(o)} tries to speak against you on the temple steps, someone empties a basket of dung over his head, and his lictors' fasces are broken. He goes home and does not come out again. From his roof he watches the skies; from his door his edicts go up.`, fx.popularity(s, 4), fx.standing(s, 'optimates', -6)); } },
    ],
  },
  collega_sky: {
    id: 'collega_sky', image: '🌩', title: () => 'He Is Watching the Skies',
    text: (s, c) => { const o = s.people[String(c.cid)]; return `A messenger from ${shortName(o)} comes to the Rostra as you lay out your ${LAWS[String(c.lid)]?.name ?? 'law'}: your colleague has announced that he is watching the heavens today, and on such a day no assembly may lawfully meet. The augurs look at their feet. The crowd looks at you.`; },
    valid: (s, c) => !!s.people[String(c.cid)]?.alive && s.senate.motion?.lawId === String(c.lid),
    options: [
      { label: 'Hold the vote anyway.', hint: () => 'The vote goes ahead; Optimates −4. When your year ends, he can move that the law is void (a repeal motion with +10% on each side)',
        effect: (s, c) => { voided(s, s.people[String(c.cid)], String(c.lid)); return fx.join('"Let him watch," you say. "The people are here, and so am I."', fx.standing(s, 'optimates', -4)); } },
      { label: 'Pay an augur to read the sky differently.', hint: () => `−${AUGUR_COST.toLocaleString()} denarii, pietas −3; ${pct(AUGUR_CHANCE)}: the augurs rule the sky clear and the law is safe; otherwise as if you held the vote anyway, and dignitas −3`,
        blocked: (s) => (s.player.money < AUGUR_COST ? 'Not enough money' : null),
        effect: (s, c) => {
          const paid = fx.join(fx.money(s, -AUGUR_COST), pietas(s, -3));
          if (chance(s, AUGUR_CHANCE)) return fx.join(paid, 'The college meets and finds that a man in his own house cannot properly watch the sky. The vote goes ahead, and it will stand.');
          voided(s, s.people[String(c.cid)], String(c.lid));
          return fx.join(paid, 'The augur takes your money and then loses his nerve. You hold the vote anyway.', fx.dignitas(s, -3));
        } },
      { label: 'Withdraw the bill until he relents.', hint: () => 'The motion is withdrawn; influence +5 back', effect: (s) => { s.senate.motion = undefined; s.player.influence += 5; return 'You take the bill back. Your friends say it is prudence; his friends say it is fear. Influence +5.'; } },
    ],
  },
  collega_oath: {
    id: 'collega_oath', image: '🏛', title: () => 'The Last Day of Your Year',
    text: (s, c) => { const o = s.people[String(c.cid)]; return `On the last day of the year a consul lays down his office with a speech to the people. ${shortName(o)} has arranged with a tribune that you will not be allowed to make one: you may swear the customary oath that you have kept the laws, and nothing more. The Forum is full.`; },
    options: [
      { label: 'Swear instead that you alone saved the Republic.', hint: (s) => `Oratory check ${pct(oathChance(s))}: the crowd swears it with you (popularity +6, dignitas +6); otherwise it sounds like vanity (dignitas −3)`,
        effect: (s) => { end(s); if (fx.roll(s, oathChance(s))) return fx.join('"I swear that I have saved the Republic." A roar goes up, and the whole Forum swears it after you.', fx.popularity(s, 6), fx.dignitas(s, 6)); return fx.join('The words come out shriller than you meant. Somebody laughs.', fx.dignitas(s, -3)); } },
      { label: 'Swear the plain oath, and step down.', hint: () => 'Stress +5', effect: (s) => { end(s); return fx.join('You swear that you have kept the laws, and go home through a crowd that cannot hear you.', fx.stress(s, 5)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
