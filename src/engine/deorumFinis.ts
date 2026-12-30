// The end of the old religion of the state, piece by piece at its own date, and what a layman may be in the Church after it
// (R709). The dates, the reasons and the scenes are data/deorumFinis.ts; what the laws forbid is engine/riteLaw.ts.
import type { GameState } from './types';
import { ACTIONS } from './actions';
import { ENDINGS, LAST_OF, TWO_BISHOPS, type Ended, type Ending } from '../data/deorumFinis';
import { absMonth } from './courts';
import { churchRank } from './christianEmpire';
import * as fx from './effects';
import { EVENTS } from './events';
import { merit, meritGain } from './faith';
import { fastiOnRails } from './fasti';
import { day } from './hingeDays';
import { keepsOldGods } from './riteLaw';
import { collegeOf, isChristian } from './religionState';
import { told, type Ctx } from './scenae';
import { log, player, sgn, shortName, yearLabel } from './util';

const pct = (p: number): string => `${Math.round(p * 100)}%`;
const past = (s: GameState, e: Ending): number => s.year * 12 + s.month - e.at[0] * 12 - e.at[1];
export const endedNow = (s: GameState, id: string): Ending | undefined => { const e = ENDINGS.find((x) => x.id === id); return e && past(s, e) >= 0 && (!keepsOldGods(s) || s.flags[`fin_${id}`] !== undefined) ? e : undefined; };

/** Each thing at its month: a line for everybody, a scene for the man who still holds the priesthood, and no priest after. */
export function deorumFinisMonthly(s: GameState): void {
  if (s.year < 382 || s.gameOver || keepsOldGods(s)) return; // under an emperor of the old gods nothing of theirs is ended
  for (const e of ENDINGS) {
    const n = past(s, e);
    if (n < 0 || s.flags[`fin_${e.id}`] !== undefined) continue;
    s.flags[`fin_${e.id}`] = 1;
    if (e.line && n <= 12) log(s, e.line, 'politics');
    if (e.id === 'robe' && s.princepsId !== s.playerId) delete s.magistrates.pontifex_maximus;
    if (!e.college) continue;
    const mine = collegeOf(s) === e.college;
    for (const p of Object.values(s.people)) if (p.alive && p.traits.includes(e.college)) p.traits = p.traits.filter((t) => t !== e.college);
    if (!mine) continue;
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} was the last of his house to be a priest of the old gods.`);
    if (!player(s).exiled && s.player.inRome) s.pending.push({ eventId: 'finis_collegii', ctx: { k: e.college } });
  }
}
const lastOf = (c: Ctx) => LAST_OF[String(c.k) as Ended] ?? LAST_OF.epulo;
EVENTS.finis_collegii = told({ id: 'finis_collegii', image: '🏺', title: (_s, c) => lastOf(c).title }, { beat: (_s, c) => lastOf(c), acts: 1,
  // the old Vestal who came to him is the one put out of the temple that winter (engine/romaUltima.ts hg_frig_vesta)
  then: (s, c, i) => { if (c.k === 'pontifex') s.sflags.primigenia = i === 1 ? 'housed' : 'met'; } });

// ————— a layman in the Church —————
const layman = (s: GameState): boolean => isChristian(s) && !s.player.soldier && !churchRank(s) && !player(s).exiled;
const worth = (s: GameState, d: number): string => `standing in the Church ${sgn(meritGain(s, d))}`;
EVENTS.duo_episcopi = told({ id: 'duo_episcopi', image: '⛪', title: () => TWO_BISHOPS.title }, {
  beat: (s) => ({ ...TWO_BISHOPS, opts: TWO_BISHOPS.opts.map((x) => (x.k === 'boni' && isChristian(s) ? { ...x, also: worth(s, 6) } : x.k === 'eula' && isChristian(s) ? { ...x, also: worth(s, -4) } : x)) }),
  acts: 1,
  then: (s, _c, _i, x, out) => { const t = x.k === 'boni' ? merit(s, 6) : x.k === 'eula' ? merit(s, -4) : ''; return t ? `${out} ${t}.` : out; },
});
day({ id: 'duo_episcopi', at: [418, 11], ready: fastiOnRails, scenes: (s) => (s.player.inRome && !player(s).exiled && !s.player.soldier && churchRank(s) !== 5 ? ['duo_episcopi'] : []),
  news: () => 'Rome has two bishops. The deacons have made Eulalius in the Lateran and the priests have made Boniface, on the same Sunday, and the emperor is to say which.' });

export const TITULUS = { church: { cost: 60_000, dig: 6, clients: 6, pop: 2, merit: 15 }, hostel: { cost: 35_000, dig: 3, clients: 2, pop: 6, merit: 12 } } as const;
type Titulus = keyof typeof TITULUS;
const TITULI: Record<Titulus, { from: number; name: string; detail: string }> = {
  church: { from: 380, name: 'A church in your own street', detail: 'You give a hall that you own, and the rent of two houses for the lamps.' },
  hostel: { from: 397, name: 'A guest-house at the harbour', detail: 'Beds, a cook and a doctor, for strangers and the sick.' },
};
const built = (s: GameState): string[] => (s.sflags.titulus ?? '').split(' ').filter(Boolean);
const gainOf = (s: GameState, k: Titulus): string => { const t = TITULUS[k]; return `dignitas +${t.dig}, clients +${t.clients}, popularity +${t.pop}, ${worth(s, t.merit)}`; };
/** The house's foundations and his seat, for the page of the gods. */
export const layPlaces = (s: GameState): string[] => [
  ...(built(s).includes('church') ? ['Your house founded a church, and the street calls it by your name.'] : []),
  ...(built(s).includes('hostel') ? ['Your house keeps a guest-house for strangers at the harbour.'] : []),
  ...(s.flags.defensor ? ['You are Defender of the Church, and plead its cases (Actions: The Gods).'] : []),
];
export const DEFENSOR_FROM = 407;
const PLEAD = { win: { merit: 5, clients: 2, inf: 2 }, dc: 6 } as const;
const CAUSES: [win: string, lose: string][] = [
  ['A slave has run to the altar of Saint Clement, and his master has come with two men and a rope. You talk to the master for an hour about what the law is. He goes home with a promise that the man will not be beaten, and the man goes home with him', 'A slave has run to the altar of Saint Clement. You are still explaining the law to his master when the two men with the rope come in by the side door'],
  ['An heir says that his aunt was out of her mind when she left the vineyard to the Church. You ask him, before the judge, how often he had been to see her', 'An heir says that his aunt was out of her mind when she left the vineyard to the Church. He has brought her doctor, her cook and her parrot, and the judge laughs at the parrot'],
  ['The tax office wants the lamp-oil of nine churches. You show them the law, and then you show them where the date is', 'The tax office wants the lamp-oil of nine churches. You show them the law. They have a later one'],
  ['A bishop from the hills has hit a surveyor. You get it put down as a dispute about a boundary', 'A bishop from the hills has hit a surveyor. You had meant to call it a dispute about a boundary, but the bishop asks to speak, and says that he would do it again'],
];
ACTIONS.push(
  {
    id: 'found_titulus', name: 'Found a Church or a Guest-House', category: 'religion',
    desc: 'The temples are shut, and the rich who used to roof them give the Church a hall, a rent or a row of beds. It keeps the name of whoever gave it. Once each for your house.',
    visible: (s) => s.year >= TITULI.church.from && isChristian(s) && !s.player.soldier && !player(s).exiled,
    blocked: (s) => ((Object.keys(TITULI) as Titulus[]).every((k) => built(s).includes(k) || s.year < TITULI[k].from) ? 'Your house has done what it can.' : s.player.money < TITULUS.hostel.cost ? `The least of them costs ${TITULUS.hostel.cost.toLocaleString('en-US')} denarii.` : null),
    gain: (s) => (Object.keys(TITULI) as Titulus[]).filter((k) => s.year >= TITULI[k].from && !built(s).includes(k)).map((k) => `${TITULI[k].name}: ${gainOf(s, k)}`).join('. '),
    arg: { kind: 'route', label: 'What will you give?', options: (s) => (Object.keys(TITULI) as Titulus[]).filter((k) => s.year >= TITULI[k].from && !built(s).includes(k)).map((k) => ({
      value: k, label: `${TITULI[k].name} (${TITULUS[k].cost.toLocaleString('en-US')} denarii)`, detail: `${TITULI[k].detail} ${gainOf(s, k)}.`, disabled: s.player.money < TITULUS[k].cost ? `You need ${TITULUS[k].cost.toLocaleString('en-US')} denarii.` : undefined })) },
    run: (s, arg) => {
      const k = arg as Titulus, t = TITULUS[k];
      if (!t || built(s).includes(k) || s.player.money < t.cost) return 'Nothing comes of it.';
      s.sflags.titulus = [...built(s), k].join(' ');
      const pc = player(s);
      s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} ${k === 'church' ? 'founded a church in Rome' : 'founded a guest-house for strangers at the harbour'}.`);
      return fx.join(k === 'church' ? 'It was your grandfather\'s dining hall. They have taken down the hunting scene and put up a very large Peter. The deed names every lamp. The old women of the street come in on the first morning and choose their places, and no bishop will ever move them out of them'
        : 'There are twenty beds. On the first night a ship\'s cook from Smyrna has one, and a woman with twins has two, and a man who will not give his name. The man who will not give his name mends the door',
      fx.money(s, -t.cost), fx.dignitas(s, t.dig), fx.clients(s, t.clients), fx.popularity(s, t.pop), merit(s, t.merit));
    },
  },
  {
    id: 'church_defensor', name: 'Ask to Be Defender of the Church', category: 'religion',
    desc: 'The churches have land, tenants, lamps, heirs and enemies, and by the law of 407 their cases go to an advocate and not to a clerk. The clergy choose him, and he stays a layman.',
    visible: (s) => s.year >= DEFENSOR_FROM && layman(s) && !s.flags.defensor,
    blocked: (s) => (!s.player.inRome ? 'It is decided in Rome.' : absMonth(s) - (s.flags.defensorAt ?? -1e6) < 12 ? 'You asked within the year.' : null),
    odds: (s) => defensorChance(s),
    gain: () => 'If they choose you: influence +4, and the action Plead for the Church, for as long as you live. If not: stress +3.',
    run: (s) => {
      s.flags.defensorAt = absMonth(s);
      if (!fx.roll(s, defensorChance(s))) return fx.join('They thank you, and choose a man who has won them a vineyard', fx.stress(s, 3));
      s.flags.defensor = 1;
      return fx.join('You are Defender of the Church. The archdeacon gives you a chest of papers and a chair, and tells you that the chair is the worse of the two', fx.influence(s, 4));
    },
  },
  {
    id: 'plead_church', name: 'Plead for the Church', category: 'religion',
    desc: 'You are its Defender. Somebody has the Church\'s vineyard, or has its slave, or wants its oil, and the judge will see you this month.',
    visible: (s) => !!s.flags.defensor && layman(s),
    blocked: (s) => (!s.player.inRome ? 'The cases are in Rome.' : absMonth(s) - (s.flags.pleadAt ?? -1e6) < 4 ? 'The next case comes up later in the year.' : null),
    odds: (s) => fx.checkChance(s, 'oratory', PLEAD.dc),
    gain: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', PLEAD.dc))}: ${worth(s, PLEAD.win.merit)}, clients +${PLEAD.win.clients}, influence +${PLEAD.win.inf}; otherwise dignitas −1, stress +3.`,
    run: (s) => {
      s.flags.pleadAt = absMonth(s);
      const n = s.flags.pleadN = ((s.flags.pleadN ?? -1) + 1) % CAUSES.length;
      return fx.roll(s, fx.checkChance(s, 'oratory', PLEAD.dc)) ? fx.join(CAUSES[n][0], merit(s, PLEAD.win.merit), fx.clients(s, PLEAD.win.clients), fx.influence(s, PLEAD.win.inf)) : fx.join(CAUSES[n][1], fx.dignitas(s, -1), fx.stress(s, 3));
    },
  },
);
/** The clergy want an advocate who can speak, and whom they have seen before. */
export const defensorChance = (s: GameState): number => Math.min(0.9, 0.15 + player(s).stats.oratory * 0.05 + (s.flags.churchMerit ?? 0) * 0.004 + (built(s).length ? 0.15 : 0));
