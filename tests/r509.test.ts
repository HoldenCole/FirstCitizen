// R509: history's season for three battles the sources tell without a day. Zama is fought in the autumn of 202 BC
// (October), Beroe in the summer of 250 (July) and Abritus in June 251, where the dice put them in the spring before;
// the Goths still cross the frozen Danube in January 250, half a year before Beroe (data/histwars.ts `breaks`). And an
// imperial post abroad names its province, and the odds of its crossing, before he takes it (engine/imperial.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { HIST_BY_ID } from '../src/data/histwars';
import { dueByDate, histWarsMonthly, outbreak } from '../src/engine/histwars';
import { addYears } from '../src/engine/util';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { POST_BY_ID, frontierOf, takePost } from '../src/engine/imperial';

const start = (scenario: string, seed = 7): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y = addYears(y, 1)) out.push(y); return out; };
/** The great wars alone, month by month, as engine/turn.ts runs them. */
function wars(s: GameState, from: number, to: number): void {
  for (const y of years(from, to)) for (let m = 0; m < 12; m++) {
    if (y === from && m < s.month && s.year === from) continue;
    s.year = y; s.month = m;
    histWarsMonthly(s);
    s.pending = [];
  }
}
const toldAt = (s: GameState, prefix: string): [number, number] | undefined => {
  const l = s.log.find((x) => x.text.startsWith(prefix));
  return l ? [l.year, l.month] : undefined;
};
const chapter = (war: string, id: string) => HIST_BY_ID[war].chapters.find((c) => c.id === id)!;

describe('R509: Zama, Beroe and Abritus in their seasons', () => {
  it('the three chapters carry their months, and the Goths still break out in January 250', () => {
    expect(chapter('hannibal', 'zama').month).toBe(9);
    expect(chapter('goths', 'beroe').month).toBe(6);
    expect(chapter('goths', 'abritus').month).toBe(5);
    expect(outbreak(HIST_BY_ID.goths)).toEqual({ year: 250, month: 0 });
    expect(outbreak(HIST_BY_ID.hannibal)).toEqual({ year: -218, month: 3 }); // April, for a life begun before it (R879); at the 218 BC start it burns already
  });

  it('Zama is fought in October 202 BC, not in the spring, every seed', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = start('hannibal', seed);
      const war = s.world.wars.find((w) => w.hist === 'hannibal')!;
      for (const c of ['trebia', 'trasimene', 'cannae', 'delay', 'metaurus']) s.sflags[`hwc_hannibal_${c}`] = ['delay', 'metaurus'].includes(c) ? 'won' : 'lost';
      war.chapter = HIST_BY_ID.hannibal.chapters.findIndex((c) => c.id === 'zama');
      war.chapterAt = -207 * 12 + 5;
      war.progress = 80; // past its gate (75): before, the dice could bring it from March
      s.pending = [];
      wars(s, -203, -202);
      expect(toldAt(s, 'Zama: '), `seed ${seed}`).toEqual([-202, 9]);
    }
  });

  it('a commander of his own war meets Zama in October too: not before, and without waiting on the dice', () => {
    const s = start('hannibal', 3);
    const war = s.world.wars.find((w) => w.hist === 'hannibal')!;
    war.chapter = HIST_BY_ID.hannibal.chapters.findIndex((c) => c.id === 'zama');
    s.year = -202;
    s.month = 8;
    expect(dueByDate(s, war, HIST_BY_ID.hannibal, false)).toBe(false);
    s.month = 9;
    expect(dueByDate(s, war, HIST_BY_ID.hannibal, false)).toBe(true);
  });

  it('the Gothic War: Cniva crosses in January 250, Beroe in July, Abritus in June 251, every seed', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      // the AD 250 start finds the war raging in its first month
      const s = start('decius', seed);
      s.pending = [];
      expect(toldAt(s, 'WAR: The Gothic War rages'), `seed ${seed}`).toEqual([250, 0]);
      wars(s, 250, 251);
      expect(toldAt(s, 'Surprise at Beroe: '), `seed ${seed}`).toEqual([250, 6]);
      expect(toldAt(s, 'The Marsh at Abritus: '), `seed ${seed}`).toEqual([251, 5]);
      // a game that comes to 250 without it sees the Goths cross in January, not with Beroe in July
      const g = start('decius', seed);
      g.world.wars = []; g.pending = []; g.log = [];
      delete g.sflags.hw_goths;
      g.year = 249; g.month = 0;
      wars(g, 249, 251);
      expect(g.sflags.hw_goths, `seed ${seed}`).toBe('250');
      expect(toldAt(g, 'WAR: The Gothic War begins'), `seed ${seed}`).toEqual([250, 0]);
      expect(toldAt(g, 'Surprise at Beroe: '), `seed ${seed}`).toEqual([250, 6]);
      expect(toldAt(g, 'The Marsh at Abritus: '), `seed ${seed}`).toEqual([251, 5]);
    }
  });

  it('an imperial post abroad names its province and the crossing\'s odds, and he is sent where it said', () => {
    const s = start('decius', 3);
    s.world.wars = []; s.pending = [];
    s.year = 290; // the Saxons are out in the Ocean strait, AD 285–296
    const offer = EVENTS.post_offer.options[0];
    const ask = ACTIONS.find((a) => a.id === 'petition_post')!;
    const seen = new Set<string>();
    for (let m = 0; m < 12; m++) {
      s.month = m;
      const prov = frontierOf(s);
      seen.add(prov);
      const hint = String(typeof offer.hint === 'function' ? offer.hint(s, { id: 'trib_lat' }) : offer.hint);
      const detail = ask.arg!.options!(s).find((o) => o.value === 'trib_lat')!.detail!;
      if (prov === 'britannia') {
        expect(hint).toContain('Broad-Stripe Tribune in Britannia for 2 years');
        expect(hint).toContain('; Saxon raiders are out in the Ocean strait: 5% that the crossing falls to them; his opinion +3');
        expect(detail).toContain(', in Britannia; Saxon raiders are out in the Ocean strait: 5% that the crossing falls to them. Odds ');
      } else if (prov === 'pannonia') {
        expect(hint).toContain('Broad-Stripe Tribune in Pannonia for 2 years');
        expect(hint).not.toContain('falls to them'); // by road
      }
      const t2 = JSON.parse(JSON.stringify(s)) as GameState;
      takePost(t2, 'trib_lat');
      expect(t2.player.post!.province, `month ${m}`).toBe(prov);
    }
    expect(seen.has('britannia') && seen.has('pannonia')).toBe(true);
    expect(seen.has('dacia')).toBe(false); // given up about AD 271
    expect(POST_BY_ID.trib_lat.abroad).toBe(true);
  });
});

describe('R509: the student\'s crossing, one throw at its years\' odds, stated before he enrols', () => {
  it('the course abroad states the crossing\'s odds in the pirates\' years, and says nothing once he has crossed or after them', async () => {
    const { ACTIONS } = await import('../src/engine/actions');
    const s = start('gracchi', 4);
    s.year = -70; s.month = 3;
    const act = ACTIONS.find((a) => a.arg?.kind === 'route' && a.arg.options!(s).some((o) => o.value === 'rhodes'))!;
    const detail = (g: GameState) => act.arg!.options!(g).find((o) => o.value === 'rhodes')!.detail!;
    expect(detail(s)).toContain('The pirates own the sea: 35% that your crossing to Rhodes falls to them.');
    s.year = -90;
    expect(detail(s)).toContain('The Cilician pirates hunt the eastern seas: 16% that your crossing to Rhodes falls to them.');
    s.sflags.peregDone = `x${s.playerId}`; // his crossing to school is behind him
    expect(detail(s)).not.toContain('falls to them');
    delete s.sflags.peregDone;
    s.year = -60;
    expect(detail(s)).not.toContain('falls to them');
  });
});
