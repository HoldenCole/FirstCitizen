// Your province: its condition, your edict and docket, your legates and works, and the army in the field.
import type { GameState } from '../engine/types';
import { Meter } from './common';
import { PROVINCES } from '../data/world';
import { provState, prosperityWord } from '../engine/provstate';
import { armyModifier, avgStrength, avgVeterans, inWinterQuarters, isWinter } from '../engine/campaign';
import { shortName, signed, yearLabel } from '../engine/util';

const EDICTS: Record<string, string> = {
  publicani: 'Friendly to the publicani (gifts monthly; the province suffers)',
  provincials: 'Protects the provincials (their regard grows; the knights are cool)',
  balanced: 'Your predecessor’s edict',
};

export function ProvincePanel({ s }: { s: GameState }) {
  const cmd = s.player.command;
  const sp = s.player.staffPost;
  if (sp) {
    const g = s.people[sp.governorId];
    const ps = provState(s, sp.province);
    return (
      <div class="card hl">
        <h3>{sp.role === 'quaestor' ? 'Quaestor' : 'Legate'} in {PROVINCES[sp.province]?.name}</h3>
        <p class="small">You serve {g ? <b>{shortName(g)}</b> : 'the governor'} (his opinion of you: {g?.opinion ?? '—'}) until the end of {yearLabel(sp.untilYear)}. The province is {prosperityWord(ps.prosperity)}; {s.world.wars.some((w) => w.province === sp.province) ? <span class="bad">it is at war</span> : 'it is at peace'}.</p>
        <p class="small muted">Use “Serve the Governor” to learn and earn his friendship. You cannot attend the Senate or stand for office while abroad.</p>
      </div>
    );
  }
  if (!cmd) return null;
  const def = PROVINCES[cmd.province];
  const ps = provState(s, cmd.province);
  const war = s.world.wars.find((w) => w.id === cmd.war);
  const title = cmd.imperial ? 'Legate of the Princeps' : cmd.extraordinary ? 'Extraordinary command' : cmd.legions >= 4 ? 'Proconsul' : 'Propraetor';
  const staff = (cmd.staff ?? []).map((id) => s.people[id]).filter((p) => p?.alive);
  const c = cmd.campaign;
  const mod = armyModifier(s, cmd);
  return (
    <details class="card hl province-panel" open>
      <summary class="spread"><h3 style={{ display: 'inline' }}>{def?.name} <span class="small muted">· {title}</span></h3><span class="small muted">imperium until the end of {yearLabel(cmd.untilYear)}{cmd.prorogued ? ' (prorogued)' : ''} · {cmd.months ?? 0} months served</span></summary>
      <div class="grid2">
        <div>
          <Meter label="Prosperity" value={ps.prosperity} tip="Raises tax yield and what a governor can take. Works raise it for good; war, unrest and extortion lower it." />
          <Meter label="Unrest" value={ps.unrest} invert tip="Above 80 the province may revolt. The assizes, works and just government calm it." />
          <Meter label="Tax-farmers' grip" value={ps.publicani} invert tip="The publicani's hold over the province. High grip breeds unrest." />
          <Meter label="Regard for your house" value={(ps.rep + 100) / 2} shown={signed(Math.round(ps.rep))} tip={`From −100 to +100 (now ${Math.round(ps.rep)}). At +45 when you leave, the province makes you its patron; at −30 its envoys follow you to Rome to accuse you.`} />
        </div>
        <div class="small">
          <div><b>Edict:</b> {cmd.edict ? EDICTS[cmd.edict] : '—'}</div>
          <div><b>Cases waiting:</b> <span class={(cmd.docket ?? 0) > 6 ? 'bad' : ''}>{cmd.docket ?? 0}</span>{(cmd.docket ?? 0) > 6 ? ' — justice delayed angers the province' : ''}</div>
          <div><b>Legates:</b> {staff.length ? staff.map((p) => `${shortName(p!)} (martial ${p!.stats.martial})`).join(', ') : 'none'}</div>
          <div><b>Works:</b> {ps.works.length ? ps.works.map((w) => `${w.name} (${yearLabel(w.year)})`).join(', ') : 'none yet'}</div>
          {ps.patron && <div class="good"><b>Your house is patron of this province.</b></div>}
        </div>
      </div>
      {(war || (cmd.roster && cmd.roster.length > 0)) && (
        <div style={{ marginTop: 8 }}>
          <h4 style={{ margin: '4px 0' }}>The army {war ? <span class="small bad">· at war with {war.name} (war {Math.round(war.progress)}/100)</span> : <span class="small muted">· at peace</span>}</h4>
          {c && war && (
            <div class="grid2">
              <div>
                <Meter label="Supply" value={c.supply} tip="Falls each month in the field, faster in winter. Hungry armies fight badly and mutiny." />
                <Meter label="Advance" value={c.advance} tip="How deep into enemy country. Below 20 the enemy chooses the battlefield; from 50 you can besiege his strongholds." />
                {c.siege && <Meter label={`Siege of ${c.siege.town}`} value={c.siege.progress} />}
              </div>
              <div class="small">
                <div><b>Loyalty:</b> {Math.round(cmd.loyalty)} · <b>Veterans:</b> {Math.round(avgVeterans(cmd))} · <b>Strength:</b> {Math.round(avgStrength(cmd))}</div>
                <div>{isWinter(s) ? (inWinterQuarters(s, cmd) ? '❄ In winter quarters.' : <span class="bad">❄ Campaigning in winter: supply falls fast. Go into winter quarters.</span>) : 'The campaigning season.'}</div>
                <div><b>Battle modifiers:</b> {mod.parts.length ? mod.parts.map(([k, v]) => `${k} ${signed(v)}`).join(' · ') : 'none'}</div>
              </div>
            </div>
          )}
          <table class="small" style={{ marginTop: 6 }}><thead><tr><th>Legion</th><th>Strength</th><th>Veterans</th><th>Eagle</th></tr></thead><tbody>
            {(cmd.roster ?? []).map((l) => (
              <tr key={l.id}><td>{l.auxilia ? '🏹 ' : '🦅 '}{l.name}</td><td class={l.strength < 40 ? 'bad' : ''}>{Math.round(l.strength)}</td><td>{Math.round(l.veterans)}</td><td>{l.auxilia ? '—' : l.eagle ? '✓' : <span class="bad">lost</span>}</td></tr>
            ))}
          </tbody></table>
        </div>
      )}
    </details>
  );
}
