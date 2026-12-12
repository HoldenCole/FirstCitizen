import { expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { DECISIONS, availableDecisions, takeDecision, visibleDecisions, otherLives, decisionReqs, gateFails } from '../src/engine/decisions';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import type { GameState } from '../src/engine/types';

const SCEN = ['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan', 'decius', 'diocletian', 'constantine'];
const BGS = ['patrician', 'novus', 'miles', 'provincial', 'heir'] as const;
const problems = new Map<string, number>();
const note = (k: string) => problems.set(k, (problems.get(k) ?? 0) + 1);

function checkNums(s: GameState, where: string) {
  const pc = s.people[s.playerId];
  const nums: [string, number][] = [['money', s.player.money], ['influence', s.player.influence], ['popularity', s.player.popularity], ['stress', s.player.stress], ['clients', s.player.clients], ['dignitas', pc?.dignitas], ['health', pc?.health], ['stability', s.world.stability], ['treasury', s.world.treasury]];
  for (const [k, v] of nums) if (typeof v !== 'number' || !Number.isFinite(v)) note(`NaN ${k} after ${where}`);
  for (const [k, v] of Object.entries(s.flags)) if (typeof v !== 'number' || !Number.isFinite(v)) note(`NaN flag ${k} after ${where}`);
}

// Plays every start date with several backgrounds, taking open decisions and actions every month, and fails on
// any exception or non-finite number. ('no options' notes are informational: the UI blocks those choices.)
it('fuzz: every decision and action across scenarios', () => {
  let games = 0, decisionsTaken = 0, actionsTaken = 0;
  for (const sc of SCEN) for (const bg of BGS) for (const faith of ['pagan', 'christian'] as const) {
    if (faith === 'christian' && !['decius', 'diocletian', 'constantine', 'trajan'].includes(sc)) continue;
    let s: GameState;
    try { s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed: games * 7 + 1, scenario: sc, faith }); } catch (e) { note(`newgame ${sc}/${bg}: ${(e as Error).message}`); continue; }
    games++;
    let i = 0;
    for (let m = 0; m < 12 * 12 && !s.gameOver; m++) {
      for (let k = 0; k < 12 && s.pending.length; k++) {
        const ev = s.pending[0]; const n = s.pending.length;
        const def = EVENTS[ev.eventId];
        if (!def) { note(`unknown event ${ev.eventId}`); s.pending.shift(); continue; }
        try {
          const opts = def.options;
          resolveEvent(s, (i++) % Math.max(1, opts.length));
        } catch (e) { note(`event ${ev.eventId}: ${(e as Error).message.slice(0, 80)}`); s.pending.shift(); }
        if (s.pending.length === n && s.pending[0] === ev) s.pending.shift();
      }
      if (s.gameOver) break;
      // listing must never throw
      try { for (const d of visibleDecisions(s)) decisionReqs(s, d); for (const d of otherLives(s)) gateFails(s, d.gate); } catch (e) { note(`listing ${sc}: ${(e as Error).message.slice(0, 80)}`); }
      // take up to 2 open decisions
      const open = availableDecisions(s);
      for (const d of open.slice((m * 3) % Math.max(1, open.length)).slice(0, 2)) {
        if (/roman_death|restore_republic|cross_rubicon|voluntary_exile/.test(d.id) && m % 37 !== 0) continue;
        let arg: string | undefined;
        if (d.arg) { const o = d.arg.options(s).filter((x) => !x.disabled); if (!o.length) { note(`no options: ${d.id}`); continue; } arg = o[m % o.length].value; }
        try { takeDecision(s, d.id, arg); decisionsTaken++; } catch (e) { note(`decision ${d.id}: ${(e as Error).message.slice(0, 80)}`); }
        checkNums(s, `decision ${d.id}`);
        if (s.pending.length) break;
      }
      // actions
      for (let a = 0; a < 3 && !s.pending.length; a++) {
        const acts = ACTIONS.filter((x) => (!x.visible || x.visible(s)) && !actionBlocked(s, x));
        if (!acts.length) break;
        const x = acts[(m * 5 + a * 3) % acts.length];
        let arg: string | undefined;
        if (x.arg) { const o = x.arg.options(s).filter((y) => !y.disabled); if (!o.length) { note(`action no options: ${x.id}`); continue; } arg = o[(m + a) % o.length].value; }
        try { performAction(s, x.id, arg); actionsTaken++; } catch (e) { note(`action ${x.id}: ${(e as Error).message.slice(0, 80)}`); }
        checkNums(s, `action ${x.id}`);
      }
      try { if (!s.pending.length) endMonth(s); else { s.pending = []; endMonth(s); } } catch (e) { note(`endMonth ${sc}/${bg} ${s.year}: ${(e as Error).message.slice(0, 100)}`); break; }
      checkNums(s, `endMonth ${sc}`);
    }
  }
  console.log(`games ${games}, decisions ${decisionsTaken}, actions ${actionsTaken}`);
  const used = new Set<string>();
  const serious = [...problems.entries()].filter(([k]) => !/no options/.test(k));
  if (serious.length) console.log('PROBLEMS', JSON.stringify(serious, null, 1));
  expect(serious).toEqual([]);
  void used; void DECISIONS;
}, 600_000);
