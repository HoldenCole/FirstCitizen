import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { hintLine } from '../src/engine/effects';
import { rulerWords } from '../src/engine/rulerWords';
import { forHim, mayMeet } from '../src/engine/whoNow';
import { shutToFreed } from '../src/engine/libertusState';
import { hasAtrium, houseHolds, newToRome } from '../src/engine/house';
import { dated } from '../src/data/datedThings';
import { recordHomecoming } from '../src/engine/provstate';
import { offerPatronage } from '../src/engine/patronCity';
import { aemulusMonthly } from '../src/engine/aemulus';
import { rivalFuneralMonthly } from '../src/engine/rivalFuneral';
import { schoolStage } from '../src/engine/householdState';
import { atriumCrowd } from '../src/engine/salutatio';
import { createNewGame } from '../src/engine/newgame';
import { age } from '../src/engine/util';
import { nextOffice, ranksOf } from '../src/ui/panels';
import type { Command, GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

// Shared scenes against the life they are laid over (R611). Every event of the game, in the state its recipe makes, is
// given to men of the nine births, and every word that would be shown (title, text, labels, hints, results) is read for
// a thing that this man has not got: an atrium up a tenement stair, a grandfather for a man born a slave.
const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const BIRTHS = ['plebs', 'libertus', 'provincial', 'patrician', 'novus', 'miles', 'socius', 'heir', 'nobilis'];

interface Rule { what: string; who: (s: GameState) => boolean; re: RegExp; ok?: Record<string, string> }
const RULES: Rule[] = [
  { what: 'a hall where there is a room', who: (s) => !hasAtrium(s) && s.player.inRome,
    re: /\byour (?:own )?(?:atrium|study|library|porch|peristyle|garden|hall)\b|\bthe (?:peristyle|study)\b|\bin the atrium\b|\bmasks of your ancestors\b/i,
    ok: OK_HOUSE() },
  { what: 'a tenement stair where there is a house', who: (s) => hasAtrium(s) && s.player.inRome, re: /\byour (?:own )?room is on the third floor\b|\bup four flights to your\b/i },
  { what: 'forefathers for a man born a slave', who: (s) => newToRome(s) && s.sflags.background === 'libertus' && age(s, s.people[s.playerId]) >= 16, // a boy's scenes are never his: that life begins at the freeing
    re: /\byour (?:great-)?grandfather\b|\byour ancestors\b|\byour (?:father|uncle|aunt)(?:'s)?\b(?! (?:in|of) the)/i, ok: OK_KIN() },
  { what: 'one of a thing, counted as many', who: () => true, re: /(?<![\d.,+−-])\b1 (?:clients|men|years|months|points|legions|friends|votes)\b/ },
];
/** Judged, and true of the man in the scene all the same. */
function OK_HOUSE(): Record<string, string> {
  return {
    library_bequest: 'the rolls he owns', library_offer: 'the rolls he owns', library_sale: 'the rolls he owns',
    orb_ludus: 'the house he has rented abroad', orb_ephebus: 'the house he has rented abroad',
    feud_clients: 'another man\'s hall', youth_surety_grudge: 'another man\'s hall', infra_nobilis: 'another man\'s hall',
    intro_heir: 'the first day of that birth', heir_inherits: 'that birth',
  };
}
function OK_KIN(): Record<string, string> {
  const father = 'comes only to a man whose father is in the game', child = 'began when he was a boy with a guardian or a nurse', office = 'asks an office that no freedman may hold', later = 'comes when his house is generations old';
  return {
    father_match: father, father_line: father, father_debts: father, pater_procul: father, pater_epistula: father, pater_sigillum: father, senex_will: father, senex_querela: father, heir_inherits: father, soror_sponsalia: father,
    intro: 'another birth\'s first day', intro_heir: 'another birth\'s first day', intro_child: 'another birth\'s first day', socius_rising: 'an ally\'s',
    mater_name: 'suiMater.ts bars a freedman', mater_basket: 'suiMater.ts bars a freedman', mater_fever: 'suiMater.ts bars a freedman', mater_end: 'suiMater.ts bars a freedman',
    foster_brother: child, foster_heir: child, tutor_lanx: child, inim_causa: 'a feud he inherited',
    mask_titulus: office, infra_caesar: office, infra_lectio: office, qp_chest: office, rc_slander: office, hg_cat_letters: office,
    arcanum: 'arcana.ts bars a new house from his father\'s secrets', witness_theirs: 'courts.ts does not give a freedman this claim',
    hg_liber_august: later, hg_tet_vicennalia: 'true of any man', hg_med_ferry: 'a prisoner of the Goths, who was with the army', nuptiae_deductio: 'the bride\'s father, in the wedding song',
  };
}

const meets = (s: GameState, r: Recipe): boolean => {
  const ev = EVENTS[r.id], c = s.pending[0].ctx;
  if ((ev.weight && !mayMeet(s, r.id)) || !forHim(s, r.id) || shutToFreed(s, r.id) || !houseHolds(s, s.pending[0])) return false;
  return !(ev.valid && !ev.valid(s, c)) && !(ev.weight && !(ev.weight(s) > 0));
};
/** Everything the scene can show this man, each result once. */
function shown(r: Recipe, birth: string): { s: GameState; words: [string, string][] } | undefined {
  const s = build(r, birth), ev = EVENTS[r.id], c = s.pending[0].ctx;
  if (!meets(s, r)) return undefined;
  const words: [string, string][] = [['title', rulerWords(s, ev.title(s, c))], ['text', rulerWords(s, ev.text(s, c))]];
  ev.options.forEach((o, i) => {
    if (o.hidden?.(s, c)) return;
    words.push([`label ${i}`, optionLabel(s, o, c)], [`hint ${i}`, rulerWords(s, hintLine(o.hint?.(s, c) ?? ''))]);
    if (o.blocked?.(s, c)) return;
    const t = build(r, birth);
    t.rng = 3;
    words.push([`result ${i}`, resolveEvent(t, i)]);
  });
  return { s, words };
}

describe.each([0, 1, 2])('every scene, laid over the nine births (part %i)', (part) => {
  it('names nothing that this man has not got', () => {
    const bad: string[] = [];
    let read = 0;
    RECIPES.forEach((r, n) => {
      if (n % 3 !== part || !EVENTS[r.id]) return;
      // the two who lack most, and one of the other seven in turn
      for (const birth of ['plebs', 'libertus', BIRTHS[2 + (Math.floor(n / 3) % 7)]]) {
        let got: ReturnType<typeof shown>;
        try { got = shown(r, birth); } catch { continue; } // the recipe wants the state of another life
        if (!got) continue;
        read++;
        for (const rule of RULES) if (rule.who(got.s) && !rule.ok?.[r.id]) for (const [where, t] of got.words) { const m = rule.re.exec(t); if (m) bad.push(`${rule.what}: ${r.id} [${birth}, ${r.y}] ${where}: ${t.slice(Math.max(0, m.index - 70), m.index + 60).replace(/\n/g, ' ')}`); }
      }
    });
    expect(read).toBeGreaterThan(1200);
    if (process.env.OUT) console.log(bad.join('\n'));
    expect([...new Set(bad)]).toEqual([]);
  }, 60_000);
});

const game = (background: string, scenario = 'gracchi'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed: 5, scenario } as Parameters<typeof createNewGame>[0]);
const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;

describe('things in their own years', () => {
  it('has no Lent before Nicaea, and no cross after Constantine', () => {
    expect(dated('After the fast of Lent and the vigil, the Eucharist', 250)).toContain('After two days without food');
    expect(dated('After the fast of Lent and the vigil, the Eucharist', 340)).toContain('fast of Lent');
    expect(dated('The robbers are crucified along the road.', 100)).toContain('crucified');
    expect(dated('The robbers are crucified along the road.', 333)).toBe('The robbers are hanged on the fork along the road.');
  });
  it('gives the Lupercal to the knights only from Augustus, and the bath-house to Seneca only from Nero', () => {
    const text = (id: string, y: number, c: Record<string, number>) => { const r = recipe(id), s = build(r); s.year = y; return rulerWords(s, EVENTS[id].text(s, { ...s.pending[0].ctx, ...c })); };
    for (const o of [0, 1, 2, 3, 4, 5]) expect(text('fest_lupercalia', -120, { v: o })).not.toMatch(/knights/);
    const noise = (y: number) => text('balneae_strepitus', y, {});
    expect(noise(-63)).not.toMatch(/hair-plucker|weightlifters/);
    expect(noise(65)).toMatch(/hair-plucker/);
  });
  it('has no worshippers of Isis painting walls in Hannibal\'s day, and no Republic in Constantine\'s Senate', () => {
    expect(dated('the goldsmiths and the worshippers of Isis', -217)).not.toMatch(/Isis/);
    expect(dated('a voice in the counsels of the Republic', 315)).not.toMatch(/Republic/);
    expect(dated('a voice in the counsels of the Republic', -80)).toMatch(/Republic/);
  });
});

describe('the man and his house', () => {
  it('lays out the dead where he lives', () => {
    for (const [birth, not, yes] of [['plebs', /atrium|seven days/, /stairs/], ['provincial', /atrium|seven days/, /neighbours|landing/]] as const) {
      const s = build(recipe('contub_kin'), birth);
      expect(hasAtrium(s)).toBe(false);
      const t = rulerWords(s, EVENTS.contub_kin.text(s, s.pending[0].ctx));
      expect(t).not.toMatch(not); expect(t).toMatch(yes);
    }
  });
  it('sends no auxiliary\'s child to the grammarian', () => {
    const s = game('provincial'), p = { ...s.people[s.playerId], id: 'kid', birthYear: s.year - 13 };
    expect(schoolStage(s, p)).not.toMatch(/grammat|Homer/);
    expect(schoolStage(game('nobilis'), p)).toMatch(/grammat|Greek/);
  });
  it('calls an ally an ally, and offers him no quaestorship', () => {
    expect(ranksOf(game('socius'))[0].name).toBe('Italian Ally');
    expect(ranksOf(game('provincial'))[0].name).toBe('Provincial');
    expect(ranksOf(game('plebs'))[0].name).toBe('Private Citizen');
    expect(nextOffice(game('socius'))).toBeUndefined();
    expect(nextOffice(game('nobilis'))).toBeDefined();
  });
  it('counts one client as one', () => {
    const s = game('plebs');
    for (const n of [0, 1, 2]) { s.player.clients = n; expect(JSON.stringify(atriumCrowd(s))).not.toMatch(/\b[01] clients/); }
  });
});

describe('a wife who was freed with him', () => {
  it('has no uncle with a clay pit, no wedding nurse and no slaves to send to bed', () => {
    for (const id of ['near_asks', 'near_talk', 'uxor_clay', 'uxor_pit', 'uxor_stamp', 'uxor_sold']) {
      const r = recipe(id);
      if (!r) continue;
      for (let seed = 1; seed < 6; seed++) {
        const s = build(r, 'libertus'), wife = s.people[s.playerId].spouseId;
        if (!wife) continue;
        s.flags[`freed_${wife}`] = 1; s.rng = seed;
        const ev = EVENTS[id], c = s.pending[0].ctx;
        const all = [ev.text(s, c), ...ev.options.map((o) => optionLabel(s, o, c))].map((t) => rulerWords(s, t)).join('\n');
        expect(all, id).not.toMatch(/came with me at the wedding|her uncle|has sent the slaves/i);
      }
    }
  });
});

describe('one event, one scene', () => {
  it('a province that votes him its patron does not also send the tablet', () => {
    let both = 0;
    for (let seed = 1; seed < 30; seed++) {
      const s = game('nobilis'); s.rng = seed; s.pending = [];
      s.provinces ??= {};
      offerPatronage(s, 'sicilia', 0);
      const sent = s.pending.length;
      s.provinces.sicilia = { ...s.provinces.sicilia, rep: 60, patron: false };
      recordHomecoming(s, { province: 'sicilia' } as Command);
      expect(s.pending.map((e) => e.eventId)).toEqual(['province_patron']);
      if (sent) { both++; expect(s.sflags.patronOf).toBe('sicilia'); }
    }
    expect(both).toBeGreaterThan(3);
  });
  it('a rival is buried once', () => {
    const s = game('nobilis'); s.pending = [];
    const him = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    him.alive = false; him.deathYear = s.year;
    s.sflags.aemulus = him.id;
    aemulusMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['aemulus_dies']);
    s.pending = []; s.families[him.familyId].relation = -90; s.sflags[`rivalHead_${him.familyId}`] = him.id;
    for (let i = 0; i < 3; i++) rivalFuneralMonthly(s);
    expect(s.pending).toEqual([]);
    s.sflags.aemulus = him.id;
    aemulusMonthly(s);
    expect(s.pending).toEqual([]);
  });
});
