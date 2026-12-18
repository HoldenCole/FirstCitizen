import type { GameState } from '../engine/types';
import { BOND_NAME } from '../engine/bonds';
import { aemulus } from '../engine/aemulus';
import { shortName, yearLabel } from '../engine/util';

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The open threads of your life: whom you are bound to, what you owe, what is coming. Read-only: built from engine state. */
export function Threads({ s }: { s: GameState }) {
  const now = s.stats.monthsPlayed;
  const items: { text: string; cls?: string; tip?: string }[] = [];
  const t = s.player.trial;
  if (t) items.push({ text: `A trial in ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][t.month]} ${yearLabel(t.year)}: you are the ${t.playerRole}.`, cls: 'bad' });
  if (s.flags.vowDebt) {
    const left = (s.flags.vowDueAt ?? 0) >= 1e9 ? 0 : Math.max(0, (s.flags.vowDueAt ?? now) - now);
    items.push({ text: `You owe ${s.flags.vowDebt.toLocaleString()} denarii to ${s.sflags.vowGod ?? 'the god'}${left ? `, due in ${left} month${left === 1 ? '' : 's'}` : ', due now'}.`, cls: 'bad', tip: 'Voti reus: the god kept his side. A broken vow brings a sign to your house.' });
  }
  if (s.flags.prodigyAt !== undefined) items.push({ text: 'You broke a vow. The household waits for the sign.', cls: 'bad' });
  if (s.sflags.captatioOf) items.push({ text: `Hunting the legacy of ${s.sflags.captatioOf}: your chance ${pct(s.flags.captatioOdds ?? 0)}${s.sflags.captatioRival ? ', against a rival house' : ''}.`, tip: 'Court the Old Man (Actions) each month to raise it.' });
  if (s.sflags.hostage) items.push({ text: `${s.sflags.hostage}, a chief’s son, is growing up ${s.sflags.hostageWay === 'son' ? 'in your house as a son' : 'under guard'}; he goes home about ${yearLabel(s.flags.hostageDue ?? s.year)}.` });
  if (s.flags.oathLoanBack !== undefined) items.push({ text: `A boyhood friend owes you ${(s.flags.oathLoanSum ?? 0).toLocaleString()} denarii, due next January.`, cls: 'good' });
  const r = aemulus(s);
  if (r) items.push({ text: `Rome measures you against ${shortName(r)}${s.flags.aemulusSworn === 1 ? ', your sworn friend' : ''}.` });
  const bonds = (s.player.bonds ?? []).filter((b) => s.people[b.pid]);
  const live = bonds.filter((b) => b.broken === undefined && s.people[b.pid].alive);
  const broken = bonds.filter((b) => b.broken !== undefined);
  if (!items.length && !live.length && !broken.length) return null;
  return (
    <div class="card">
      <h3>Threads <span class="latin small">officia</span></h3>
      {items.map((x, i) => <div key={i} class={`small ${x.cls ?? ''}`} data-tip={x.tip}>{x.text}</div>)}
      {live.length ? (
        <div class="small" style={{ marginTop: 6 }} data-tip="Sworn friends canvass for you and stand by you at trial; a debt of gratia is repaid by a service. Voting against, prosecuting or savaging a man you are bound to breaks faith, and every man bound to you hears of it.">
          <b>Bound to you:</b> {live.map((b) => `${shortName(s.people[b.pid])} (${BOND_NAME[b.kind].split(' (')[0].toLowerCase()})`).join(', ')}
        </div>
      ) : null}
      {broken.length ? <div class="small bad">Faith broken with: {broken.map((b) => shortName(s.people[b.pid])).join(', ')}</div> : null}
    </div>
  );
}
