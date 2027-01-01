// Your province: its condition, your edict and docket, your legates and works, and the army in the field.
import { DUTIES, NAME_IS } from '../data/tabernaculum';
import { armyName, chargeOf } from '../engine/tabernaculumState';
import { MapWay } from './vitaWar';
import { termEnd } from '../engine/romanYear';
import type { GameState } from '../engine/types';
import { Meter } from './common';
import { Sign } from './signs';
import { PROVINCES, provinceNameIn } from '../data/world';
import { provState, prosperityWord } from '../engine/provstate';
import { armyModifier, avgStrength, avgVeterans, inWinterQuarters, isWinter } from '../engine/campaign';
import { hasHeld, minus, player, shortName, signed, yearLabel } from '../engine/util';
import { staffWord } from '../engine/station';
import { taxFarmers } from '../engine/factionNames';
import { CAMPAIGNS_FOR, promotionBlock, rankIn, RENOWN_FOR, SOLDIER_RANKS, unitWord } from '../engine/soldier';
import { generalIn } from '../engine/place';
import { ROLES, setFightDetail, setStance } from '../engine/season';
import { askPost, mayAskPost } from '../engine/quies';
import { store } from './store';
import { HIST_BY_ID } from '../data/histwars';
import type { War } from '../engine/types';
import { namesOf, schooling, tallyOf, wanting } from '../engine/manus';
import { BRONZE_FROM, fortAge, FULL_TERM, served } from '../engine/castellumState';
import { ripaCard, TRADE } from '../engine/ripa';

/** The great war's title and the chapter it has reached. The name of the battle to come is not told: nobody knew in 217 BC that there
 *  would be a Cannae (R840). */
export function warStory(war: War): string {
  if (!war.hist) return '';
  const def = HIST_BY_ID[war.hist];
  return `${def.title}, chapter ${(war.chapter ?? 0) + 1} of ${def.chapters.length}`;
}

function SoldierPanel({ s }: { s: GameState }) {
  const sol = s.player.soldier!;
  const pc = s.people[s.playerId];
  const war = s.world.wars.find((w) => w.province === sol.province);
  const next = sol.rank < 5 ? rankIn(sol, sol.rank + 1) : undefined;
  const block = promotionBlock(s);
  return (
    <div class="card hl province-panel soldier-panel">
      <div class="spread"><h3 style={{ margin: 0 }}>{rankIn(sol).name} <span class="small muted">· {provinceNameIn(sol.province, s.year)}</span></h3><span class="small muted">enlisted {yearLabel(sol.enlistedYear)} · {sol.campaigns} campaign{sol.campaigns === 1 ? '' : 's'} · pay {SOLDIER_RANKS[sol.rank].pay} denarii a month</span></div>
      {sol.unit && <div class="small"><b>{sol.unit === 'ala' ? 'Allied cohort' : 'Auxiliary cohort'}</b> <span class="muted">· {s.flags.peregrinus ? `you are not a Roman citizen${sol.unit === 'auxilia' && s.year >= BRONZE_FROM ? `; ${Math.min(served(s), FULL_TERM)} of ${FULL_TERM} years served towards the bronze diploma` : ''}` : 'a Roman citizen now'}</span></div>}
      <div class="soldier-controls small">
        <span><b>Post:</b> {ROLES[sol.role ?? 'line']?.name ?? 'With your century'} {mayAskPost(s) ? <button class="linkish" onClick={() => { askPost(s); store.commit(); }}>Ask for another</button> : <span class="muted">(chosen at the spring muster)</span>}</span>
        <span class="seg" data-tip="How you fight when small fights resolve on their own. A careful soldier holds the line; a bold one presses forward. Your stance never takes a deadly risk by itself: when you are badly hurt, you hold.">
          <b>Stance:</b>{(['careful', 'steady', 'bold'] as const).map((st) => <button key={st} class={`btn small ${(sol.stance ?? 'steady') === st ? 'primary' : ''}`} onClick={() => { setStance(s, st); store.commit(); }}>{st}</button>)}
        </span>
        <label data-tip="Off: every fight of your first summer asks you what to do, and one in each summer after it; the rest are fought by your stance and reported in the log. The war's great battles always come to you. On: every fight asks you."><input type="checkbox" checked={!!s.flags.fightDetail} onChange={(e) => { setFightDetail(s, (e.target as HTMLInputElement).checked); store.commit(); }} /> Detailed fights</label>
      </div>
      <div class="ranks">{SOLDIER_RANKS.map((_, i) => rankIn(sol, i)).map((r, i) => <span key={r.name} class={i < sol.rank ? 'done' : i === sol.rank ? 'now' : ''} title={r.title}>{r.name}</span>)}</div>
      <div class="grid2">
        <div>
          {next && <Meter label={`Renown (next: ${next.name} at ${RENOWN_FOR[sol.rank + 1]})`} value={Math.min(100, (sol.renown / RENOWN_FOR[sol.rank + 1]) * 100)} shown={`${sol.renown}`} tip="Deeds your officers have noticed. Pressing forward and volunteering earn it fastest." />}
          <Meter label="Officers' regard" value={sol.regard} tip={`Your centurion's and the general's opinion. Promotion needs ${sol.rank + 1 >= 3 ? 50 : 35}. Drill raises it.`} />
          <Meter label={fortAge(s) ? 'Bond with your messmates' : 'Bond with your tentmates'} value={sol.bond} tip="Your comrades cover your back in battle, and become clients and canvassers when you go home." />
          <Meter label="Health" value={pc.health} tip="Wounds heal in camp, 2 a month. Below 35, pressing forward can kill you: the odds will say so." />
        </div>
        <div class="small">
          <div><b>Promotion:</b> {next ? (block ? <span class="muted">{block}</span> : <span class="good">your name is before the officers</span>) : unitWord(sol) === 'cohort' ? 'you are first of the cohort\'s centurions' : 'you are first spear of the legion'}</div>
          {next && <div class="muted">Seniority for {next.name}: {CAMPAIGNS_FOR[sol.rank + 1]} campaign{CAMPAIGNS_FOR[sol.rank + 1] === 1 ? '' : 's'}</div>}
          <div><b>{fortAge(s) ? 'Messmates' : 'Tentmates'}:</b> {sol.comrades.join('; ')}</div>
          <div><b>The war:</b> {war ? <><span class="bad">{war.name}</span>{war.hist ? ` · ${warStory(war)}` : ''}</> : <span class="muted">none here; the {unitWord(sol)} waits for orders</span>}</div>
          <InTheLine s={s} />
          <Schooling s={s} />
          <div><b>Wounds taken:</b> {sol.wounds}{sol.crack ? ' · serving in a veteran legion' : ''}</div>
          {sol.season?.year === s.year && sol.season.fights > 0 && <div><b>This season:</b> {sol.season.fights} {sol.season.fights === 1 ? 'fight' : 'fights'}, {sol.season.won} won, renown +{sol.season.renown}</div>}
{generalIn(s, sol.province) && <div><b>Your general:</b> {generalIn(s, sol.province)}</div>}
          {sol.patronId && s.people[sol.patronId]?.alive && shortName(s.people[sol.patronId]) !== generalIn(s, sol.province) && <div><b>Your patron:</b> {shortName(s.people[sol.patronId])} (his opinion of you {s.people[sol.patronId].opinion})</div>}
          <div class="muted">After 6 campaigns, or as first spear, you may take your discharge: money, land, your comrades as clients, and equestrian rank for a primus pilus.</div>
        </div>
      </div>
    </div>
  );
}

/** What he has done with his own hands, and what the men call him for it (R884). `brief`: the page of his life, where nothing is still wanting. */
export function InTheLine({ s, brief }: { s: GameState; brief?: boolean }) {
  const d = s.player.deeds, names = namesOf(s), more = wanting(s);
  if (brief && !(d && tallyOf(d))) return null;
  return <div class={brief ? 'small' : undefined}><b>In the line:</b> {(d && tallyOf(d)) || 'nobody killed yet, and nobody saved'}.{names.map((n) => <span key={n.name}> The men call you <b>{n.name}</b>. <span class="muted">{n.why}</span></span>)}{!brief && more && <span class="muted"> The next name: {more}.</span>}</div>;
}

/** What all his fights have taught him, and how far it is to the next step (engine/usus.ts, R885). `brief`: on the page of his life. */
export function Schooling({ s, brief }: { s: GameState; brief?: boolean }) {
  const x = schooling(s); if (!x) return null;
  return <div class={brief ? 'muted' : undefined} title={brief ? `${x.worth} ${x.next}`.trim() : undefined}>{brief ? <>In war: <b>{x.name}</b></> : <><b>In war:</b> {x.name}</>}, after {x.tally}.{!brief && <>{x.worth && ` ${x.worth}`}{x.next && <span class="muted"> {x.next}</span>}</>}</div>;
}

/** Beyond the river (R491): the peoples across a frontier post's river or wall this year, their chiefs, the market, the
 *  ford and the grievance, the post's raid odds and trade. The engine builds it (engine/ripa.ts ripaCard); this renders. */
export function BeyondRiverCard({ s }: { s: GameState }) {
  const c = ripaCard(s);
  if (!c) return null;
  const raid = Math.round(c.raid * 100);
  return (
    <div class="card ripa-card">
      <div class="spread"><h3 style={{ margin: 0 }}>{c.title} <span class="small muted">· {c.post} in {c.province}</span></h3><span class="small muted">raiders in {raid}% of seasons · trade {c.trade}/100</span></div>
      <div class="grid2">
        <div class="small">
          <div><b>The men beyond {c.line}:</b></div>
          {c.chiefs.length
            ? c.chiefs.map((ch) => <div key={`${ch.power}|${ch.name}`}>{ch.name}, {ch.king ? (ch.she ? 'queen' : 'king') : 'a chief'} of {ch.people}{ch.ruler ? ` (${ch.she ? 'she' : 'he'} reigns)` : ''} <span class="muted">· {ch.met && ch.regard ? `known to your house: ${ch.regard}` : 'not yet met'}</span></div>)
            : <div class="muted">No chief of theirs comes to {c.bank} this year.</div>}
          {c.war.length > 0 && <div class="bad">At war with Rome: {c.war.join(', ')}. Their chiefs do not come to {c.bank}.</div>}
          {/* only when it names a man who is not in the list above */}
          {c.memory && (c.memory.match(/\(/g)?.length ?? 0) > c.chiefs.filter((ch) => c.memory!.includes(ch.name)).length && <div class="muted" style={{ marginTop: 4 }}>{c.memory}</div>}
        </div>
        <div class="small">
          <div><b>The market:</b> {c.market}</div>
          <div><b>{c.crossing}:</b> {c.ford}</div>
          <div><b>Their grievance:</b> {c.grievance}</div>
          <div data-tip="The chance each season that raiders come over to your stretch. What you answer the peoples beyond moves it; it drifts back a point a season."><b>Raids:</b> {raid}% a season</div>
          <div data-tip={`Trade at ${c.bank}, 0–100. From ${TRADE.brisk} the province's prosperity rises 2 a season, from ${TRADE.steady} by 1; under ${TRADE.thin} it falls 1.`}><b>Trade:</b> {c.trade}/100, {c.tradeNote}</div>
        </div>
      </div>
    </div>
  );
}

/** What he said on his first day, when there are no publicani and no knights to mind it. */
const EDICTS_LATE: Record<string, string> = {
  publicani: 'The office keeps its fees, and you have your part (gifts monthly; the province suffers)',
  provincials: 'The door stands open (the province\'s regard grows)',
  balanced: 'As it was under the last man',
};
const EDICTS: Record<string, string> = {
  publicani: 'Friendly to the men who gather its taxes (gifts monthly; the province suffers)',
  provincials: 'Protects the provincials (their regard grows; the knights are cool)',
  balanced: 'Your predecessor’s edict',
};

export function ProvincePanel({ s }: { s: GameState }) {
  const cmd = s.player.command;
  const sp = s.player.staffPost;
  if (s.player.soldier) return <><SoldierPanel s={s} /><BeyondRiverCard s={s} /></>;
  const aide = s.player.aide;
  if (aide) {
    const g = s.people[aide.general], n = armyName(s), at = provinceNameIn(aide.province, s.year), boy = s.sflags.ward === s.playerId;
    return (
      <>
      <div class="card hl">
        <h3>In the general’s tent in {at}</h3>
        <p class="small">You are {boy ? 'the boy' : 'an aide'} in the tent of {g ? <b>{shortName(g)}</b> : 'the general'} (his opinion of you: {g ? minus(g.opinion) : '—'}). {s.world.wars.some((w) => w.province === aide.province) ? 'There is a war here.' : 'There is no war here.'}{chargeOf(s) ? ` ${DUTIES.find((d) => d.charge === chargeOf(s))?.name}: that is your charge, for ${NAME_IS.pay} denarii a month.` : ''}</p>
        <Meter label="Your name in the army" value={n} tip={`At ${NAME_IS.charge} you are given a charge of your own. From ${NAME_IS.ask} you may ask for a real post, once you are a man. At ${NAME_IS.offer} he asks you himself what it shall be. You keep it if you go home, or if another general comes.`} />
        <MapWay s={s} />
      </div>
      <BeyondRiverCard s={s} />
      </>
    );
  }
  if (sp) {
    const g = s.people[sp.governorId];
    const ps = provState(s, sp.province);
    return (
      <>
      <div class="card hl">
        <h3>{sp.role === 'quaestor' ? 'Quaestor' : sp.role === 'tribune' ? 'Military tribune' : staffWord(s, 'legate').replace(/^./, (x) => x.toUpperCase())} in {provinceNameIn(sp.province, s.year)}</h3>
        <p class="small">You serve {g ? <b>{shortName(g)}</b> : sp.province === 'italia' ? 'the general' : 'the governor'}{sp.province === 'italia' ? ', who commands the army here' : ''} (his opinion of you: {g ? minus(g.opinion) : '—'}) until {termEnd(sp.untilYear)}. {sp.province === 'italia' ? 'The country' : 'The province'} is {prosperityWord(ps.prosperity)}; {s.world.wars.some((w) => w.province === sp.province) ? <span class="bad">it is at war</span> : 'it is at peace'}.</p>
        <p class="small muted">Serve {sp.province === 'italia' ? 'your general' : 'the governor'} to learn and earn his friendship; ride the frontier for glory; court the {sp.province === 'italia' ? 'towns, and they may one day call your house their patron' : 'provincials, and the province may one day call your house its patron'}; write to Rome so the city does not forget you. You cannot attend the Senate or stand for office while abroad.</p>
        <MapWay s={s} />
      </div>
      <BeyondRiverCard s={s} />
      </>
    );
  }
  if (!cmd) return <BeyondRiverCard s={s} />;
  const def = PROVINCES[cmd.province];
  const ps = provState(s, cmd.province);
  const war = s.world.wars.find((w) => w.id === cmd.war);
  const title = cmd.imperial ? 'Legate of the Princeps' : cmd.extraordinary ? 'Extraordinary command' : s.year >= -27 || (cmd.rank ? cmd.rank === 'consul' : hasHeld(player(s), 'consul')) ? 'Proconsul' : 'Propraetor';
  const staff = (cmd.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive);
  const c = cmd.campaign;
  const mod = armyModifier(s, cmd);
  return (
    <>
    <details class="card hl province-panel" open>
      <summary class="spread"><h3 style={{ display: 'inline' }}>{def?.name} <span class="small muted">· {title}</span></h3><span class="small muted">imperium until {termEnd(cmd.untilYear)}{cmd.prorogued ? ' (prorogued)' : ''} · {cmd.months ?? 0} month{cmd.months === 1 ? '' : 's'} served</span></summary>
      <div class="grid2">
        <div>
          <Meter label="Prosperity" value={ps.prosperity} tip="Raises tax yield and what a governor can take. Works raise it for good; war, unrest and extortion lower it." />
          <Meter label="Unrest" value={ps.unrest} invert tip="Above 80 the province may revolt. The assizes, works and just government calm it." />
          <Meter label={`${taxFarmers(s)[0].toUpperCase()}${taxFarmers(s).slice(1)}' grip`} value={ps.publicani} invert tip={`The ${taxFarmers(s)}' hold over the province. High grip breeds unrest.`} />
          <Meter label="Regard for your house" value={(ps.rep + 100) / 2} shown={signed(Math.round(ps.rep))} tip={`From −100 to +100 (now ${Math.round(ps.rep)}). At +45 when you leave, the province makes you its patron; at −30 its envoys follow you to Rome to accuse you.`} />
        </div>
        <div class="small">
          <div><b>Edict:</b> {cmd.edict ? (s.year < 284 ? EDICTS : EDICTS_LATE)[cmd.edict] : '—'}</div>
          <div><b>Cases waiting:</b> <span class={(cmd.docket ?? 0) > 6 ? 'bad' : ''}>{cmd.docket ?? 0}</span>{(cmd.docket ?? 0) > 6 ? ' — justice delayed angers the province' : ''}</div>
          <div><b>Legates:</b> {staff.length ? staff.map((p) => `${shortName(p!)} (martial ${p!.stats.martial})`).join(', ') : 'none'}</div>
          <div><b>Works:</b> {ps.works.length ? ps.works.map((w) => `${w.name} (${yearLabel(w.year)})`).join(', ') : 'none yet'}</div>
          {ps.patron && <div class="good"><b>Your house is patron of this province.</b></div>}
        </div>
      </div>
      {!war && !cmd.roster?.length && !cmd.legions && <p class="small muted" style={{ margin: '8px 0 0' }}>No legion stands in this province. You have your lictors, a few soldiers to carry letters, and the law.</p>}
      {(war || (cmd.roster && cmd.roster.length > 0)) && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: '4px 0' }}>The army {war ? <span class="small bad">· at war with {war.name} (war {String(Math.min(100, Math.round(war.progress))).replace('-', '\u2212')}/100){war.hist ? ` · ${warStory(war)}` : ''}</span> : <span class="small muted">· at peace</span>}</h4>
          {war && <MapWay s={s} />}
          {c && war && !s.vita && (
            <div class="grid2">
              <div>
                <Meter label="Supply" value={c.supply} tip="Falls each month in the field, faster in winter. Hungry armies fight badly and mutiny." />
                <Meter label="Advance" value={c.advance} tip="How deep into enemy country. Below 20 the enemy chooses the battlefield; from 50 you can besiege his strongholds." />
                {c.siege && <Meter label={`Siege of ${c.siege.town}`} value={c.siege.progress} />}
              </div>
              <div class="small">
                <div><b>Loyalty:</b> {Math.round(cmd.loyalty)} · <b>Veterans:</b> {Math.round(avgVeterans(cmd))} · <b>Strength:</b> {Math.round(avgStrength(cmd))}</div>
                <div>{isWinter(s) ? (inWinterQuarters(s, cmd) ? <><Sign name="snow" size={14} /> In winter quarters.</> : <span class="bad"><Sign name="snow" size={14} /> Campaigning in winter: supply falls fast. Go into winter quarters.</span>) : 'The campaigning season.'}</div>
                <div><b>Battle modifiers:</b> {mod.parts.length ? mod.parts.map(([k, v]) => `${k} ${signed(v)}`).join(' · ') : 'none'}</div>
              </div>
            </div>
          )}
          <table class="small" style={{ marginTop: 6 }}><thead><tr><th>Legion</th><th>Strength</th><th>Veterans</th><th>Eagle</th></tr></thead><tbody>
            {(cmd.roster ?? []).map((l) => (
              <tr key={l.id}><td><Sign name={l.auxilia ? 'bow' : 'eagle'} /> {l.name}</td><td class={l.strength < 40 ? 'bad' : ''}>{Math.round(l.strength)}</td><td>{Math.round(l.veterans)}</td><td>{l.auxilia ? '—' : l.eagle ? '✓' : <span class="bad">lost</span>}</td></tr>
            ))}
          </tbody></table>
        </div>
      )}
    </details>
    <BeyondRiverCard s={s} />
    </>
  );
}
