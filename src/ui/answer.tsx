// What came of a thing you did, on the page where you did it: a small picture of the place, what happened, and the figures,
// which go up to their own places in the bar at the head of the window.
import { Always } from './mos';
import { coins } from './coins';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState, Person } from '../engine/types';
import { age, player, shortName } from '../engine/util';
import { resultLine } from '../engine/brevis';
import { Face, facesShown } from './common';
import { Facts } from './factList';
import { readResult } from './facts';
import { Lexed } from './lexicon';
import { firstSentence } from './logFold';
import { pageView } from './pageBand';
import { INDOORS, placePlate, type PlaceId, type PlaceView } from './placeArt';
import { awayScene } from './places';
import { useStore, type Deed, type Figures } from './store';

/** Where a thing is done in Rome; what is not here is done at home. */
const AT: Partial<Record<PlaceId, string>> = {
  rostra: 'senex_docet speech_rostra rouse_plebs lib_salutat fund_cause', basilica: 'take_work plead_case prosecute', library: 'senex_ordinat study_philosophy write_memoirs', desk: 'firm_found firm_day firm_seek firm_rival side_begin side_work senex_tradit manage_estates prepare_case feud_dirt study_rhetoric estate_orders lend_to_senator call_loan borrow household_style ext_letter ext_news ext_secret near_letter exs_recall_letter exs_foe_letter write_to_rome',
  campus: 'canvass', mars: 'train_arms child_campus drill', school: 'enrol_course attend_course child_library', forum: 'market_day call_favour call_in_favour ask_favour largitio tirocinium solus_shine finance_venture practise_calling take_calling sell_partes donative child_forum board_streets quaestor_grain grain_supply imperial_grain lib_sevir',
  dinner: 'banquet spouse_salon contubernium patronage sacred_feast', study: 'befriend dux_visit dux_ask feud_reconcile feud_terms court_legacy near_talk near_counsel near_peace near_promise counter_rival treat_rival endorsement lend_senators rally_cause carry_bill father_help', morning: 'senex_iudex receive_callers child_salutatio court_salutatio', garden: 'rest child_play child_nurse', tavern: 'cultivate_informants buy_servant',
  temple: 'sacrifice consult_haruspex seek_priesthood pontifical_ruling sibylline_oracle incubation watch_skies vow_temple raise_temple endow_building great_work keep_lupercalia keep_megalesia keep_october keep_saturnalia keep_compitalia join_cult choose_patron state_cult child_shrine', church: 'attend_instruction serve_church aid_christians', tomb: 'solus_stone keep_parentalia lib_monumentum',
  baths: 'go_baths', circus: 'go_races aedile_games', arena: 'private_games', court: 'hold_court praetor_quaestio praetor_edict', curia: 'senex_sententia consul_agenda flatter_senate propose_law petition_post seek_staff_post seek_command_senate commend_candidate censor_lectio censor_princeps speech', docks: 'solus_work mercator_go institor_send', camp: 'serve_legions enlist_ranks consul_levy tent_home tent_learn', tent: 'tent_serve tent_ask tent_work tent_knot tent_role', porch: 'near_grant near_gift',
  comitium: 'seek_command_people seek_board board_freedom', street: 'board_watch child_mischief', atrium: 'child_bird',
};
const BY_ID = new Map(Object.entries(AT).flatMap(([p, ids]) => ids.split(' ').filter(Boolean).map((id): [string, PlaceId] => [id, p as PlaceId])));
/** a place the year does not have yet, or has no longer, gives way to its neighbour (as in ui/places.ts) */
const inYear = (p: PlaceId, y: number): PlaceId => (p === 'church' && y < 313 ? 'temple' : p === 'temple' && y >= 392 ? 'church' : p === 'basilica' && y < -184 ? 'court' : p === 'library' && y < -168 ? 'study' : p === 'campus' && y >= 14 ? 'forum' : p === 'arena' && y > 438 ? 'circus' : p);
export const placeOfDeed = (id: string, year: number): PlaceId => inYear(BY_ID.get(id) ?? 'atrium', year);
function deedView(s: GameState, id: string): PlaceView {
  const far = awayScene(s); if (far) return far;
  const v = pageView(s, 'overview')!;
  return { place: placeOfDeed(id, s.year), land: 'italy', season: v.season, night: false, home: v.home, border: v.border, year: v.year };
}

/** The figures that have a place in the bar, and what a result calls them. */
const BAR: [string, RegExp][] = [['money', /\b(money|denarii|nummi|solidi|solidus|den\.)/i], ['dignitas', /\bdignitas\b/i], ['influence', /\binfluence\b/i], ['popularity', /\bpopularity\b/i], ['health', /\bhealth\b/i], ['stress', /\bstress\b/i]];
export const barOf = (words: string): string | undefined => BAR.find(([, re]) => re.test(words))?.[0];
const still = (): boolean => document.documentElement.hasAttribute('data-still') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** where in the answer a figure is spoken of: its own line, or the word for it in the telling */
function spokenOf(box: HTMLElement, key: string): DOMRect {
  const line = [...box.querySelectorAll<HTMLElement>('.fx-i')].find((x) => barOf(x.querySelector('.fx-l')?.textContent ?? '') === key)?.querySelector('.fx-v');
  if (line) return line.getBoundingClientRect();
  const re = BAR.find(([k]) => k === key)![1], told = box.querySelector('.act-told') ?? box, walk = document.createTreeWalker(told, NodeFilter.SHOW_TEXT);
  for (let x = walk.nextNode(); x; x = walk.nextNode()) { const m = re.exec(x.textContent ?? ''); if (m) { const r = document.createRange(); r.setStart(x, m.index); r.setEnd(x, m.index + m[0].length); return r.getBoundingClientRect(); } }
  return told.getBoundingClientRect();
}
const FLY = 850;
/** What changed goes from the answer up to its place in the bar, where the change is written when it arrives. */
export function send(box: HTMLElement, moved: Figures): void {
  if (still() || !box.animate || !Object.keys(moved).length) return;
  const items = [...document.querySelectorAll<HTMLElement>('.res-item[data-res]')], hold = (ms?: number) => items.forEach((x) => (ms ? x.style.setProperty('--res-wait', `${ms}ms`) : x.style.removeProperty('--res-wait')));
  hold(FLY); setTimeout(() => hold(), FLY + 5100);
  // the bar works out its changes in the same moment: they are there to be read a little after
  setTimeout(() => {
    if (!box.isConnected) return;
    for (const to of items) {
      const key = to.dataset.res as keyof Figures, by = to.querySelector<HTMLElement>('.res-by') ?? to, d = moved[key]; if (!d) continue;
      const a = spokenOf(box, key), b = by.getBoundingClientRect(), g = document.createElement('span');
      if (!a.width || !b.width || a.top > window.innerHeight || a.bottom < 0) continue;
      g.className = `fly ${(d > 0) === (key !== 'stress') ? 'up' : 'down'}`; g.textContent = `${d > 0 ? '+' : '−'}${coins(Math.abs(d))}`; g.setAttribute('aria-hidden', 'true'); g.style.left = `${a.left}px`; g.style.top = `${a.top}px`; document.body.append(g);
      const dx = b.left - a.left, dy = b.top - a.top;
      const run = g.animate([{ transform: 'none', opacity: 0 }, { transform: 'translateY(-8px)', opacity: 1, offset: 0.15 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: 0.92 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }], { duration: FLY, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' });
      run.onfinish = run.oncancel = () => g.remove();
    }
  }, 60);
}

/** Whose face goes with it: the one it was done to, or the first who is named in what came of it. */
function facedIn(s: GameState, d: Deed): Person | undefined {
  const own = d.who ? s.people[d.who] : undefined; if (own) return own;
  let best: Person | undefined, at = Infinity;
  for (const p of Object.values(s.people)) { if (!p.alive || p.id === s.playerId) continue; const i = d.text.indexOf(shortName(p)); if (i >= 0 && i < at) { best = p; at = i; } }
  return best;
}
/** the last one shown, so that coming back to the page does not play it again */
let shown: Deed | undefined;
export function Answer({ s, d }: { s: GameState; d: Deed }) {
  const box = useRef<HTMLDivElement>(null), o = useMemo(() => readResult(d.text), [d]), seen = new Set<string>();
  const store = useStore(), [wholeOf, setWhole] = useState<Deed>(), brief = wholeOf === d || store.prefs.longTellings ? o.prose : resultLine(o.prose);
  const who = useMemo(() => facedIn(s, d), [d]);
  const [head, ...paras] = brief.split('\n\n'), lead = firstSentence(head), rest = [head.slice(lead.length).trim(), ...paras].filter(Boolean);
  const v = useMemo(() => deedView(s, d.id), [d]), young = age(s, player(s)) < 15, waits = store.notesWait;
  useEffect(() => {
    // a scene that came of it is played first
    if (waits || shown === d) return; shown = d;
    box.current?.scrollIntoView({ block: 'nearest' }); if (box.current) send(box.current, d.moved ?? {});
  }, [d, waits]);
  return (
    <div class="act-said" role="status" ref={box}>
      {who && facesShown() ? <div class="act-face"><Face p={who} s={s} w={96} close /><b>{who.id === s.playerId ? '' : shortName(who)}</b></div> : !young && <div class={`act-pic ${v.night && !INDOORS.has(v.place) ? 'pl-night' : ''}`} data-place={v.place} aria-hidden="true" dangerouslySetInnerHTML={{ __html: placePlate(v) }} />}
      <div class="act-told">
        {lead && <p class="act-lead"><Lexed text={lead} year={s.year} seen={seen} marked /></p>}
        {rest.map((p, i) => <p key={i}><Lexed text={p} year={s.year} seen={seen} marked /></p>)}
        {o.facts.length > 0 && <Facts facts={o.facts} />}
        {brief !== o.prose && brief.length < o.prose.trim().length && <button class="linkish" onClick={() => setWhole(d)}>All of it</button>}
        <p class="act-always"><Always s={s} id={d.id} arg={d.arg} plain /></p>
      </div>
    </div>
  );
}
