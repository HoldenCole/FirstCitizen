// Memoirs. An old Roman wrote the story of his life for those who came after (Sulla's twenty-two books, Augustus's
// Res Gestae on bronze before his mausoleum), and how he told it shaped what his house inherited: the plain truth,
// which only a learned man can make readable; a tale of glory, which his enemies may answer; or a defence of a
// stained name. What you write is read at your funeral.
import type { GameState } from './types';
import { ACTIONS } from './actions';
import { chance } from './rng';
import { age, player } from './util';
import { rivals } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const honestOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
const stained = (s: GameState) => s.player.houseHistory.some((h) => /struck from the Senate|exile|condemned/i.test(h)) || !!player(s).exiled;
const isPrinceps = (s: GameState) => s.princepsId === s.playerId;

ACTIONS.push({
  id: 'write_memoirs', name: 'Write Your Memoirs', category: 'self', ap: 2,
  desc: 'Tell the story of your life for those who come after. How you tell it is read at your funeral, and your house inherits it.',
  visible: (s) => age(s, player(s)) >= 55 && !s.flags[`memoir_${s.playerId}`],
  arg: {
    kind: 'route', label: 'How will you tell it?',
    options: (s) => [
      { value: 'honest', label: 'The plain truth, failures and all', detail: `Learning check ${pct(honestOdds(s))}: read for generations, house prestige +8 when you die; otherwise few read it (+2)` },
      { value: 'glory', label: 'A tale of glory', detail: `Certain: house prestige +5 when you die.${rivals(s).length ? ' 50% a rival house publishes an answer now: dignitas −5, and the prestige falls to +2' : ''}` },
      { value: 'defence', label: 'A defence of your name', detail: stained(s) ? 'Your heir begins with dignitas +15, his father\'s name restored; house prestige +3' : 'Only a man whose name has been stained needs a defence.', disabled: stained(s) ? undefined : 'Your name needs no defence.' },
      { value: 'resgestae', label: 'The deeds of the Divine: on bronze, before your tomb', detail: 'Senate\'s favour +8 (more likely to be declared a god); house prestige +6', disabled: isPrinceps(s) ? undefined : 'Only the Princeps writes on bronze.' },
    ],
  },
  run: (s, arg) => {
    s.flags[`memoir_${s.playerId}`] = 1;
    const set = (n: number, what: string, heirDig = 0) => { s.flags.memoirPrestige = n; s.sflags.memoirKind = what; if (heirDig) s.flags.memoirHeirDig = heirDig; };
    if (arg === 'honest') {
      if (chance(s, honestOdds(s))) { set(8, 'an honest memoir, still read'); return fx.join('You write every evening for a year, and do not spare yourself. Your secretary weeps at the chapter on your first defeat', fx.stress(s, -5)); }
      set(2, 'a memoir few read'); return 'The book is honest, and dull. Your freedmen copy it, and few others do';
    }
    if (arg === 'glory') {
      if (rivals(s).length && chance(s, 0.5)) { set(2, 'a memoir of glory, and its answer'); return fx.join('Your enemies publish an answer within the month, chapter by chapter', fx.dignitas(s, -5)); }
      set(5, 'a memoir of glory'); return 'Twenty-two books of victories. The booksellers of the Argiletum cannot copy it fast enough';
    }
    if (arg === 'defence') { set(3, 'a defence of his name', 15); return 'You answer every charge ever brought against you, with documents. The book is angry, and convincing'; }
    s.flags.senateFavour = Math.min(100, (s.flags.senateFavour ?? 40) + 8);
    set(6, 'the record of his deeds, on bronze');
    return 'Your deeds are cut into bronze pillars before the mausoleum: the wars, the temples, the money given to the people, and not one word about how you came to power. Senate\'s favour +8';
  },
});
