// R455: the friends abroad at the house's great days. A guest-friend in a land of beasts sends them for your games when
// the panthers have not come; and when the head of the house is made consul, triumphs, marries or has one of his first
// two children, the guest-friends at courts at peace with Rome send gifts, named, and the house answers them.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, Person } from '../src/engine/types';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { exterus, knowExterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';
import { BEAST_FRIEND, beastHost, dealerCost, shipCost } from '../src/engine/games';
import { XENIA, giftFriends, returnGift, xeniaMonthly } from '../src/engine/xenia';
import { POWER_DEFS } from '../src/data/powers';

type Ctx = Record<string, string | number>;
const game = (sc = 'catiline', seed = 5): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc, startAge: 25 } as never);
  s.pending = [];
  return s;
};
/** Clear the house's friends abroad and give it one at each court named. */
function friends(s: GameState, list: [string, string][]): void {
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  for (const [pid, name] of list) { foreignOf(s, pid).friend = name; foreignOf(s, pid).you = 10; knowExterus(s, pid, name, 'friend', { born: s.year - 40 }); }
}
const panthers = (): Ctx => ({ hitch: 'panthers', kind: 'ludi', cost: 30_000 });
const beastOpt = () => EVENTS.games_hitch.options.find((o) => o.label.startsWith('Write to your guest-friend abroad'))!;

describe('R455: beasts from a guest-friend abroad', () => {
  it('a friend among the Moors sends lions and leopards for the ship\'s price, and his people like it', () => {
    const s = game('social');
    friends(s, [['mauri', 'Volux']]);
    const b = beastHost(s)!;
    expect(b.pid).toBe('mauri');
    const o = beastOpt();
    const c = panthers();
    expect(o.hidden!(s, c)).toBe(false);
    expect(o.blocked!(s, c)).toBeNull();
    expect(o.labelFn!(s, c)).toContain('Volux');
    expect(o.labelFn!(s, c)).toContain('lions and leopards');
    expect(o.hint!(s, c)).toContain(`−${shipCost(c).toLocaleString()} denarii`);
    expect(shipCost(c)).toBe(Math.round(dealerCost(c) / 3));
    s.player.money = 50_000;
    const pop0 = s.player.popularity;
    o.effect(s, c);
    expect(s.player.money).toBe(50_000 - shipCost(c));
    expect(s.player.popularity).toBeGreaterThan(pop0);
    expect(foreignView(s, 'mauri')!.you).toBe(10 + BEAST_FRIEND.regard);
    expect(exterus(s, 'mauri', 'Volux')!.notes.some((n) => n.t.includes('beasts for your games'))).toBe(true);
  });
  it('no friend in a land of beasts: the choice is hidden and says why; Egypt sends crocodiles only from 58 BC, India a tiger from 11 BC', () => {
    const s = game('gracchi');
    friends(s, [['pergamon', 'Athenaeus']]);
    expect(beastHost(s)).toBeUndefined();
    expect(beastOpt().hidden!(s, panthers())).toBe(true);
    expect(beastOpt().blocked!(s, panthers())).toMatch(/no guest-friend/);
    friends(s, [['ptolemies', 'Sosibius']]);
    expect(beastHost(s)).toBeUndefined();
    s.year = -58;
    expect(beastHost(s)?.beasts).toBe('crocodiles and a hippopotamus');
    const t = game('nero');
    friends(t, [['india', 'Sophon']]);
    expect(beastHost(t)?.beasts).toBe('a tiger');
    t.year = -12;
    expect(beastHost(t)).toBeUndefined();
  });
});

describe('R455: gifts from abroad at the house\'s great days', () => {
  const setup = (sc = 'catiline') => {
    const s = game(sc);
    friends(s, [['ptolemies', 'Dioscurides'], ['galatians', 'Ateporix']]);
    xeniaMonthly(s); // the first look takes the house as it is
    expect(s.pending).toEqual([]);
    return s;
  };
  const gifts = (s: GameState) => s.pending.find((p) => p.eventId === 'xenia');

  it('a consulship: each friend sends a named gift, and the gifts can go up to the Capitol', () => {
    const s = setup();
    const pc = player(s);
    pc.offices.push({ office: 'consul', year: s.year });
    xeniaMonthly(s);
    const g = gifts(s)!;
    expect(g).toBeTruthy();
    const c = g.ctx as Ctx;
    expect(c.kind).toBe('consul');
    const text = EVENTS.xenia.text(s, c);
    expect(text).toContain('Dioscurides');
    expect(text).toContain('Ateporix');
    expect(text).toMatch(/gold torque|war-horse|shield/); // the Galatians are a people of chiefs
    const ded = EVENTS.xenia.options[2];
    expect(ded.hidden!(s, c)).toBe(false);
    const d0 = player(s).dignitas;
    const y0 = foreignView(s, 'ptolemies')!.you ?? 0;
    ded.effect(s, c);
    expect(player(s).dignitas).toBe(d0 + XENIA.dedicateDig);
    expect(foreignView(s, 'ptolemies')!.you).toBe(y0 + XENIA.dedicateRegard);
    // once for each consulship, not every month
    s.pending = [];
    xeniaMonthly(s);
    expect(gifts(s)).toBeUndefined();
  });

  it('a triumph, and gifts in return at a stated price', () => {
    const s = setup();
    s.player.triumphs++;
    xeniaMonthly(s);
    const c = gifts(s)!.ctx as Ctx;
    expect(c.kind).toBe('triumph');
    expect(Number(c.ret)).toBe(returnGift(s) * 2);
    s.player.money = 100_000;
    const m0 = s.player.money;
    const y0 = foreignView(s, 'galatians')!.you ?? 0;
    expect(EVENTS.xenia.options[0].hint!(s, c)).toContain(`${Number(c.ret).toLocaleString('en-US')} denarii`);
    EVENTS.xenia.options[0].effect(s, c);
    expect(s.player.money).toBe(m0 - Number(c.ret));
    expect(foreignView(s, 'galatians')!.you).toBe(y0 + XENIA.returnRegard);
  });

  it('a wedding: gifts for the bride, and nothing to dedicate on the Capitol', () => {
    const s = setup();
    const pc = player(s);
    const bride = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && p.id !== pc.spouseId)!;
    pc.spouseId = bride.id;
    xeniaMonthly(s);
    const c = gifts(s)!.ctx as Ctx;
    expect(c.kind).toBe('wedding');
    expect(EVENTS.xenia.options[2].hidden!(s, c)).toBe(true);
    expect(EVENTS.xenia.options[2].blocked!(s, c)).toBeTruthy();
  });

  it('the first two children bring gifts, the third does not', () => {
    const s = setup();
    const pc = player(s);
    const kid = (n: number): Person => {
      const k = JSON.parse(JSON.stringify(pc)) as Person;
      k.id = `kid${n}`; k.praenomen = ['Lucius', 'Publius', 'Quintus'][n]; k.birthYear = s.year; k.birthMonth = s.month; k.childrenIds = []; k.offices = []; k.spouseId = undefined;
      s.people[k.id] = k;
      pc.childrenIds.push(k.id);
      return k;
    };
    for (let n = 0; n < 3; n++) {
      s.pending = [];
      kid(n);
      xeniaMonthly(s);
      const g = gifts(s);
      if (n < XENIA.kidsPerHead) {
        expect(g, `child ${n}`).toBeTruthy();
        expect((g!.ctx as Ctx).kind).toBe('birth');
        expect(EVENTS.xenia.text(s, g!.ctx as Ctx)).toContain(['Lucius', 'Publius'][n]);
      } else expect(g).toBeUndefined();
    }
  });

  it('no gifts from a court at war with Rome, nor when the house has no friends abroad; an heir starts afresh', () => {
    const s = setup();
    expect(giftFriends(s).map((f) => f.pid).sort()).toEqual(['galatians', 'ptolemies']);
    friends(s, []);
    player(s).offices.push({ office: 'consul', year: s.year });
    xeniaMonthly(s);
    expect(gifts(s)).toBeUndefined();
    // a new head of the house: the first look takes him as he is
    const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!;
    friends(s, [['ptolemies', 'Dioscurides']]);
    heir.offices.push({ office: 'consul', year: s.year });
    s.playerId = heir.id;
    xeniaMonthly(s);
    expect(gifts(s)).toBeUndefined();
    expect(POWER_DEFS.ptolemies).toBeTruthy();
  });
});
