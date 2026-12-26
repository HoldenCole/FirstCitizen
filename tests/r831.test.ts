// R831: the clean-up of 26 December. What the bug hunter and the three buyers met does not come back.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { dated } from '../src/data/datedThings';
import { resultLine } from '../src/engine/brevis';
import { EVENTS } from '../src/engine/events';
import { NAMES } from '../src/engine/fama';
import { createNewGame } from '../src/engine/newgame';
import { byHand } from '../src/engine/quies';
import { forecast } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { circle } from '../src/ui/rail';

const game = (seed: number, scenario = 'gracchi', background = 'nobilis', startAge = 30): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background, seed, scenario, startAge } as never);

describe('what the bug hunt found', () => {
  it('a short telling keeps the end of the matter', () => {
    const t = resultLine('The judge looks at the ceiling for a while, and then at his tablets, and then at a fly that has come in. Everybody waits. Somebody coughs. The farm is no longer yours.');
    expect(t).toMatch(/^The judge looks/); expect(t).toMatch(/The farm is no longer yours\.$/);
  });
  it('a loan is called one before it is taken', () => {
    const s = game(5), him = Object.values(s.people).find((p) => p.senator && p.alive && p.familyId !== s.playerFamilyId)!;
    expect(EVENTS.fo_mn_cheap.options[0].hint!(s, { him: him.id, who: him.id, x: him.id, foe: him.id })).toMatch(/you owe [\d,]+ denarii in three years/);
  });
  it('money is called what it was called that year, in a table too', () => {
    expect(dated('−256 den.', 306)).toBe('−256 nummi'); expect(dated('win 300 den.; or lose 100 den.', -216)).toBe('win 300 quadr.; or lose 100 quadr.'); expect(dated('300 den.', -50)).toBe('300 den.');
  });
  it('a short text fits the man who reads it', () => {
    const wax = (x: string) => byHand('hg_tab_wax', `The Field of Mars, an hour after dawn, and they are choosing the consuls. ${x}`)!;
    expect(wax('The man who owns your stairs is where he always is.')).toMatch(/owns your stairs/);
    expect(wax('Your twelve are coming along it in a row.')).toMatch(/Your twelve clients/);
    expect(byHand('maiden_speech', 'Then, astonishingly, he says your name. The back benches turn to look. Six hundred men are waiting to see')).toMatch(/Six hundred men/);
    const face = 'July, and Constantine has come to keep his twentieth year in Rome.';
    expect(byHand('hg_arc_face', face)).not.toMatch(/ladder/); expect(byHand('hg_arc_face', `${face} "You were on the ladder," he says.`)).toMatch(/ladder/);
  });
  it('a debt costs its interest in the account of the month', () => {
    const s = game(7); s.player.money = -10_000;
    expect(JSON.stringify(forecast(s))).toMatch(/Interest on your debt/);
  });
  it('a man in debt is not given the name of an honest one', () => {
    const s = game(9), n = NAMES.find((x) => x.trait === 'honest')!; s.people[s.playerId].birthYear = s.year - 45; s.player.bribeRisk = 0; s.player.repetundaeRisk = 0; delete s.player.debts;
    s.player.money = -10; expect(n.when(s)).toBe(false); s.player.money = 5000; expect(n.when(s)).toBe(true);
  });
  it('the enemy is not shown before the scene that makes him one', () => {
    const s = game(11); expect(typeof circle).toBe('function');
    s.pending = [{ eventId: 'intro_honos', ctx: {} }]; expect(circle(s).some((x) => /your enemy/.test(JSON.stringify(x)))).toBe(false);
  });
});
