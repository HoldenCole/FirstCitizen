import { allMen } from '../engine/institorState';
import { wordOf } from '../engine/institor';
import { coins } from './coins';
import { held, holdName } from '../engine/indicia';
import { monthsFor } from '../data/world';
import { doorsNow } from '../engine/ianuae';
import { plotLine } from '../engine/machinae';
import { opusLine } from './opusGame';
import { GREAT } from '../data/societas';
import { companyOf } from '../engine/societasState';
import { sideName, sideOf, stand } from '../engine/parergon';
import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { RIPE } from '../engine/officia';
import { cleanWhy, pledgeOf } from '../engine/bonds';
import { loyalty as hostageLoyalty } from '../engine/hostage';
import { isAmicus, delatorChance, informerAge, silentThroughHonours, walkedOutOnCaesar } from '../engine/amicusCaesaris';
import { hasSecretary, sec, loyal as secLoyal } from '../engine/secretary';
import { god as templeGod } from '../engine/templeVow';
import { aemulus } from '../engine/aemulus';
import { gentes, shortName, yearLabel } from '../engine/util';
import { absMonth } from '../engine/courts';
import { upcoming, whenComing } from '../engine/calendar';
import { RETURN as SEA_RETURN, SINGLE_RETURN as SEA_SINGLE } from '../engine/seaLoan';
import { interest } from '../engine/alimenta';
import { PROVINCES, provinceNameIn } from '../data/world';
import { store, type Tab } from './store';
import { promised } from '../engine/promises';
import { unfinished } from '../engine/sui';
import { Face } from './common';
import { answerWords } from './eventWindow';
import { Who } from './character';
import { tribesLive, tribus, tribusPart } from '../engine/tribus';
import { ledger, myDynast, rivalDynast, turns } from '../engine/dynastState';
import { followers } from '../engine/followingState';
import { foster } from '../engine/collactaneus';
import { dogAge } from '../engine/canis';
import { partes } from '../engine/partes';
import { betrothal } from '../engine/nuptiae';
import { exteriOf, regardOf, regardWordOf } from '../engine/exteri';
import { POWER_DEFS } from '../data/powers';
import { wins as starWins } from '../engine/familia';
import { lisLine } from '../engine/lis';
import { amorOf } from '../engine/amorState';
import { amorNow } from './amor';

type Group = 'owe' | 'owed' | 'due' | 'about';
const FOLD = 6;
const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The open threads of your life: whom you are bound to, what you owe, what is coming. Read-only: built from engine state. */
export function Threads({ s }: { s: GameState }) {
  const [open, setOpen] = useState(false);
  const now = s.stats.monthsPlayed;
  const items: { g?: Group; text: string; cls?: string; tip?: string; go?: Tab; pid?: string; run?: () => void }[] = [];
  { const l = lisLine(s); if (l) items.push({ g: 'due', cls: 'bad', ...l }); } // the one long matter of his first years (R703)
  { const x = plotLine(s); if (x) items.push({ g: 'due', cls: x.warn ? 'bad' : undefined, text: x.text, tip: 'Your own plot. One deed a month; strike when you dare.', run: () => { store.plot = true; store.emit(); } }); } // (engine/machinae.ts, R729)
  { const x = opusLine(s); if (x) items.push({ g: 'due', cls: x.warn ? 'bad' : undefined, text: x.text, tip: 'Your great work. Its gangs are paid each month.', run: () => { store.opus = true; store.emit(); } }); } // (engine/opus.ts, R844)
  { const w = companyOf(s)?.great, g = w && GREAT[w.id]; if (w && g) items.push({ g: 'due', go: 'business', text: `${g.name}: ${Math.max(1, w.end - s.stats.monthsPlayed)} months to go.`, tip: 'What your company has taken on.' }); } // (engine/societas.ts)
  { const w = sideOf(s); if (w) items.push({ g: 'due', go: 'career', text: `On the side: ${sideName(s, w)}. ${stand(w).replace(/^./, (c) => c.toUpperCase())}.`, tip: 'Sit down to it under Actions, twice a month at most.' }); } // (engine/parergon.ts, R898)
  for (const o of doorsNow(s)) items.push({ g: 'due', pid: o.man.id, text: `${o.door.news}: ${o.left === 1 ? 'the last month' : `${o.left} months`}.`, tip: o.why ?? 'Press his name and go to him.' }); // (engine/ianuae.ts)
  for (const h of held(s)) items.push({ g: 'owed', pid: h.who, text: `You hold ${holdName(s, s.people[h.who])}: ${shortName(s.people[h.who])}.`, tip: 'Use it on him, in court or in the Senate. It is spent once.' });
  const t = s.player.trial;
  if (t) items.push({g: 'due', go: 'career',  text: `A trial in ${monthsFor(t.year)[t.month]} ${yearLabel(t.year)}: you are the ${t.playerRole}.`, cls: 'bad' });
  if (s.flags.vowDebt) {
    const left = (s.flags.vowDueAt ?? 0) >= 1e9 ? 0 : Math.max(0, (s.flags.vowDueAt ?? now) - now);
    items.push({g: 'owe', go: 'gods',  text: `You owe ${s.flags.vowDebt.toLocaleString()} denarii to ${s.sflags.vowGod ?? 'the god'}${left ? `, due in ${left} month${left === 1 ? '' : 's'}` : ', due now'}.`, cls: 'bad', tip: 'Voti reus: the god kept his side. A broken vow brings a sign to your house.' });
  }
  const pl = pledgeOf(s);
  if (pl && s.people[pl.pid]) items.push({g: 'owe', go: 'senate',  text: `You promised ${shortName(s.people[pl.pid])} your vote ${pl.stance === 'for' ? 'for' : 'against'} "${s.senate.motion!.title}". It is cast that way unless you vote otherwise; voting otherwise or abstaining breaks faith.`, cls: 'bad' });
  if (s.flags.prodigyAt !== undefined) items.push({g: 'due', go: 'gods',  text: 'You have offended the gods. The household waits for a sign.', cls: 'bad' });
  if (s.sflags.captatioOf) items.push({g: 'owed', go: 'actions',  text: `Hunting the legacy of ${s.sflags.captatioOf}: your chance ${pct(s.flags.captatioOdds ?? 0)}${s.sflags.captatioRival ? ', against a rival house' : ''}.`, tip: 'Court the Old Man (Actions) each month to raise it.' });
  if (s.sflags.hostage) items.push({g: 'due', go: 'family',  text: `${s.sflags.hostage}, a chief’s son, is growing up ${s.sflags.hostageWay === 'son' ? 'in your house as a son' : 'under guard'}; he goes home about ${yearLabel(s.flags.hostageDue ?? s.year)}, ${pct(hostageLoyalty(s))} likely a friend of Rome.` });
  if (isAmicus(s)) items.push({pid: s.sflags.amicusOf,  text: `You are a friend of Caesar. Informers watch a friend who has cooled: up to ${pct(delatorChance(s))} a month at his present favour${informerAge(s) > 1 ? ' (an age of informers)' : informerAge(s) < 1 ? ' (an age that punishes informers)' : ''}${walkedOutOnCaesar(s) ? ' (half as much again since you walked out of the Curia)' : ''}${silentThroughHonours(s) ? ' (a quarter more since you kept silent through his honours)' : ''}.`, tip: 'Keep his favour at the salutation and at dinner. If it falls below −10 he renounces your friendship.' });
  if (hasSecretary(s)) items.push({ text: `${sec(s)}, your ${s.flags.secFreed === 1 ? 'freedman' : 'slave'} secretary, writes your letters: loyalty ${Math.round(secLoyal(s))}%.`, tip: 'His loyalty decides whether an enemy can buy your letters, and whether he publishes them after your death (only if freed).' });
  if (s.sflags.templeGod) items.push({g: 'due', go: 'actions',  text: `Your temple of ${templeGod(s)} is being built (${(s.flags.templeAt ?? 0) > s.stats.monthsPlayed ? 'the work has stopped' : ['', 'the site bought', 'the contract let', 'the walls rising'][s.flags.templeStage ?? 1] ?? 'nearly done'}).` });
  const cal = upcoming(s);
  if (cal.length) items.push({g: 'due', text: `Ahead: ${cal.map((c) => `${c.text} (${whenComing(c)})`).join(' · ')}.`, tip: 'The fixed dates of the next six months: market days, festivals, elections, trials and money falling due.' });
  if (s.sflags.hospes) items.push({ text: `Guest-friend of ${s.sflags.hospes} of ${s.sflags.hospesAt} (${s.flags.hospesBond ?? 1}/5): his house is yours, and yours his.`, tip: 'Hospitium passes to your heirs. His son may come to stay; in bad years he may ask for shelter, and if you are exiled his door is open.' });
  if (s.sflags.tutelaOf && s.people[s.sflags.tutelaOf]?.alive) items.push({ text: `Guardian of ${shortName(s.people[s.sflags.tutelaOf])}'s estate (${(s.flags.tutelaEstate ?? 0).toLocaleString()} denarii) until he comes of age at 14.`, cls: (s.flags.tutelaSkim ?? 0) > 0 ? 'bad' : undefined, pid: s.sflags.tutelaOf });
  if (s.flags.libraryVols) items.push({ text: `Your library: ${s.flags.libraryVols.toLocaleString()} rolls.`, tip: "Booksellers call every few years. At 500, 1,500 and 3,000 rolls your learning rises. The library passes to your heir, unless in old age you give it to the people." });
  { const dy = myDynast(s); if (dy) items.push({ text: `One of ${shortName(dy)}'s men: ${ledger(s) > 0 ? `he owes you ${turns(ledger(s))}` : ledger(s) < 0 ? `you owe him ${turns(-ledger(s))}` : 'your account stands even'}.`, cls: ledger(s) <= -3 ? 'bad' : undefined, pid: dy.id, tip: 'His friends canvass for you while the account is healthy. Answer his calls to raise it, ask favours to spend it; fall 3 into his debt and his men work against you.' }); }
  { const rd = rivalDynast(s); if (rd) items.push({ text: `The ${rd.fam} stand with ${shortName(rd.man)}: his men canvass against you (−2 votes).`, cls: 'bad', pid: rd.man.id, tip: 'A rival house has gone to a great man of its own. It lasts while he lives and stays in politics, or until you join him yourself.' }); }
  if (partes(s)) items.push({g: 'owed', text: `Shares in a tax company: ${partes(s).toLocaleString('en-US')} denarii, held through a knight.`, tip: 'Each January the company pays −5% to +18% of your stake. Sell with Sell Your Company Shares.' });
  if (amorOf(s)) items.push({ g: 'due', go: 'family', text: amorNow(s), pid: amorOf(s)!.own ? undefined : amorOf(s)!.id, tip: 'Her page opens from the page of your house.' });
  { const b = betrothal(s); if (b?.[0] && b[1]) { const m = Math.max(0, (s.flags.nuptDay ?? 0) - s.stats.monthsPlayed); items.push({g: 'due', text: `${shortName(b[0])} is promised to ${shortName(b[1])}: the wedding in ${m} month${m === 1 ? '' : 's'}.`, pid: b[1].id, tip: 'Weddings are never held in May or February. Give her to another man and his house will not forgive it.' }); } }
  if (s.flags.dosInstLeft) { const fam = s.families[s.sflags.dosInstFam ?? '']; const m = Math.max(0, (s.flags.dosInstNext ?? 0) - s.stats.monthsPlayed); items.push({g: 'owe', text: `A dowry to repay${fam ? ` to the ${gentes(fam.nomen)}` : ''}: ${(s.flags.dosInstOwed ?? 0).toLocaleString('en-US')} denarii in ${s.flags.dosInstLeft} yearly instalment${s.flags.dosInstLeft === 1 ? '' : 's'}, the next in ${m} month${m === 1 ? '' : 's'}.`, cls: 'bad', tip: 'The law allowed a husband to return a dowry in three yearly payments.' }); }
  if (s.flags.britLoan) items.push({g: 'owed', text: `A loan to the British kings: ${s.flags.britLoan.toLocaleString('en-US')} denarii at 12%.`, tip: 'Interest comes each January. Britain is restless.' });
  if (s.sflags.dogName) items.push({ text: `${s.sflags.dogName}, your dog, is ${dogAge(s)} ${dogAge(s) === 1 ? 'year' : 'years'} old.`, tip: 'Each month a 50% chance she eases your stress by 1. Dogs grow old in 10 to 14 years.' });
  if (s.flags.gout === 2) items.push({ text: 'Gout: you live as you always have.', cls: 'bad', tip: 'Each month a 10% chance of a flare (health −3, stress +2).' });
  else if (s.flags.goutUntil !== undefined) items.push({g: 'due', text: `Gout: water and barley for ${s.flags.goutUntil - s.stats.monthsPlayed} more months.`, tip: 'Then the swelling goes down for good.' });
  { const fb = foster(s); if (fb) items.push({ text: `${fb.name}, your foster-brother, ${fb.freed ? 'now your freedman' : 'still your slave'}, keeps your letters.`, tip: fb.freed ? 'Your freedman. If you fall into debt he may bring you his savings.' : 'You can still free him with the Free a Slave action.' }); }
  { const fs = followers(s); if (fs.length) items.push({ text: `Your following: ${fs.map((p) => shortName(p)).join(', ')}.`, tip: 'Each follower brings a vote in elections (at most 4); with 3 or more your influence grows by 1 a month. They will ask for your help, and leave if you refuse.' }); }
  if (s.flags.tribeFavor !== undefined && tribesLive(s)) { const tp = tribusPart(s); items.push({ text: `Your tribe, the ${tribus(s)}: goodwill ${s.flags.tribeFavor}/10${tp ? ` (${tp[1] > 0 ? "+" : ""}${tp[1]} ${Math.abs(tp[1]) === 1 ? 'vote' : 'votes'})` : ""}.`, cls: s.flags.tribeFavor <= 1 ? "bad" : undefined, tip: "Help your tribesmen with dowries, loans and suits. While the tribes still elect (to AD 14), goodwill of 4 or more brings votes in every election; 1 or less costs them." }); }
  if (s.flags.alimentaCap) items.push({g: 'owe', text: `Your land is pledged to the alimenta: ${interest(s.flags.alimentaCap).toLocaleString()} denarii every January to feed your town's children, for you and your heirs.` });
  if (s.sflags.namedTutor && s.people[s.sflags.namedTutor]?.alive) items.push({ text: `Your will names ${shortName(s.people[s.sflags.namedTutor])} guardian of your heir, should you die before the boy comes of age.` });
  if (s.sflags.patronOf && PROVINCES[s.sflags.patronOf]) items.push({ text: `Patron of ${provinceNameIn(s.sflags.patronOf, s.year)}: its tablet hangs in your atrium, and its petitions come to you.`, cls: 'good' });
  if (s.flags.seaLoanDue !== undefined) { const m = Math.max(0, s.flags.seaLoanDue - s.stats.monthsPlayed); items.push({g: 'owed', text: `A sea loan of yours is at sea: ${(s.flags.seaLoanSingle === 1 ? SEA_SINGLE : SEA_RETURN).toLocaleString()} denarii due in ${m} month${m === 1 ? '' : 's'}${s.flags.seaStorm === 1 ? ', if the ships survived the storm' : ''}.`, cls: 'good' }); }
  if (s.flags.caesarLoan) { const m = Math.max(0, (s.flags.caesarLoanDue ?? 0) - absMonth(s)); items.push({g: 'owe', text: `You owe ${s.flags.caesarLoan.toLocaleString()} denarii to Caesar's bank, due in ${m} month${m === 1 ? '' : 's'}.`, cls: 'bad', tip: 'Collected to the coin on the day: from your strongbox, or else your pledged estates at half their price.' }); }
  for (const m of allMen(s)) { const w = wordOf(s, m); items.push({ g: 'owed', go: 'estates', text: `${m.name}, your man at ${m.city.name}: ${m.held ? 'held there in the war' : w.quiet < 1 ? 'he wrote this month' : `he last wrote ${w.quiet === 1 ? 'a month' : `${w.quiet} months`} ago`}${w.lastAt !== undefined ? `; last October ${w.keep ? 'made' : 'brought'} ${coins(w.last ?? 0)}` : ''}.`, tip: 'Your Estates page has his accounts, and you can write to him from there.' }); }
  if (s.flags.oathLoanBack !== undefined) items.push({g: 'owed', text: `A boyhood friend owes you ${(s.flags.oathLoanSum ?? 0).toLocaleString()} denarii, due next January.`, cls: 'good' });
  const r = aemulus(s);
  if (r) items.push({pid: r.id,  text: `Rome measures you against ${shortName(r)}${s.flags.aemulusSworn === 1 ? ', your sworn friend' : ''}.` });
  // the people a player follows: the man on the corner, Caesar's freedman, the dinner-hunter, the gladiator, the friends abroad
  if (s.flags.humMan && s.sflags.humPatronus) items.push({ text: `${s.sflags.humPatronus}, who owns your street, is your patron.` });
  if (s.flags.humDebt && s.sflags.humLibertus) items.push({g: 'owe', text: `You owe your start to ${s.sflags.humLibertus}, and he has not said what he wants for it.` });
  { const [pid, state, , name] = (s.sflags.balneaeMeno ?? '').split('|'); if (pid === s.playerId && state === 'guest' && name) items.push({ text: `${name} from the baths dines at your table, whenever you do.` }); }
  if (s.sflags.familiaStar) items.push({ text: `${s.sflags.familiaStar}, your ${s.sflags.familiaArm ?? 'gladiator'}: ${starWins(s) === 1 ? '1 victory' : `${starWins(s)} victories`}.` });
  { const abroad = exteriOf(s); const top = [...abroad].sort((a, b) => Number(b.at === 'house') - Number(a.at === 'house') || regardOf(s, b) - regardOf(s, a)).slice(0, 4);
    for (const x of top) items.push({ go: 'world', text: `${x.name}${POWER_DEFS[x.power] ? ` (${POWER_DEFS[x.power].name})` : ''}: ${x.at === 'house' ? 'under your roof, ' : ''}${regardWordOf(regardOf(s, x))}.`, tip: abroad.length > 4 ? `Your house knows ${abroad.length} people abroad; the World tab has them all.` : 'The people your house knows abroad pass to your heir.' }); }
  const bonds = (s.player.bonds ?? []).filter((b) => s.people[b.pid]);
  const live = bonds.filter((b) => b.broken === undefined && s.people[b.pid].alive);
  const broken = bonds.filter((b) => b.broken !== undefined);
  for (const w of promised(s)) items.push({ g: 'owe', go: 'career', text: `Sworn on the canvass. ${w}.`, tip: 'If you win the office, they come to collect. If you lose, the promise dies with the candidacy.' });
  const open_ = unfinished(s), of = (k: string) => live.filter((b) => b.kind === k);
  const line = (x: (typeof items)[number], i: number) => <li key={i} class={x.cls} data-tip={x.tip}>{x.go || x.pid || x.run ? <button class="as-text" onClick={x.run ? x.run : x.pid ? () => store.showPerson(x.pid!) : () => store.setTab(x.go!)}>{x.text}</button> : x.text}</li>;
  // the pressing ones first
  const group = (g: Group) => { const l = items.filter((x) => (x.g ?? 'about') === g); return [...l.filter((x) => x.cls === 'bad'), ...l.filter((x) => x.cls !== 'bad')]; };
  const about = group('about'), shown = open ? about : about.slice(0, FOLD);
  /** a man you are bound to, and the service that bound you */
  const bound = (kind: 'gratia' | 'beneficium', tip: string) => of(kind).map((b, i) => <li key={b.pid + i} data-tip={tip}><Who s={s} p={s.people[b.pid]} />{b.why ? `: ${cleanWhy(b.why).replace(/^[A-Z](?=[a-z]+ )/, (c) => c.toLowerCase())}` : ''}{kind === 'gratia' && now - b.since >= RIPE ? <span class="bad">. It may be called in now</span> : null}</li>);
  const men = (kind: 'amicitia' | 'fides') => of(kind).map((b, i) => <span key={b.pid + i}>{i ? ', ' : ''}<Who s={s} p={s.people[b.pid]} /></span>);
  const owe = [...group('owe').map(line), ...bound('gratia', `A service you must repay. A debt more than ${RIPE} months old may be called in: a vote, a son to bring forward, a loan. Refusing is ingratitude, a breach. When he dies, the debt passes to his eldest son.`)];
  const owed = [...group('owed').map(line), ...bound('beneficium', 'A service you did. Call it in from Politics: Call in a beneficium: votes at your election, his following, or a purse. He sits on your benches at trial.')];
  const due = group('due').map(line);
  if (!items.length && !live.length && !broken.length && !open_.length) return null;
  return (
    <div class="card threads">
      <h3>What is still open</h3>
      {open_.length > 0 && <><h4>Not finished</h4><ul>{open_.map(({ w, last }, i) => <li key={i} class="th-tale" data-tip="This has not been heard the last of. What you chose will be remembered when it comes back.">
        {w && <button class="th-face" onClick={() => store.showPerson(w.id)} aria-label={shortName(w)}><Face p={w} s={s} w={34} /></button>}
        <span><i>{last.t}</i>, {yearLabel(last.y)}. You chose {answerWords(last.l)}</span></li>)}</ul></>}
      {owe.length > 0 && <><h4>You owe</h4><ul>{owe}</ul></>}
      {owed.length > 0 && <><h4>Owed to you</h4><ul>{owed}</ul></>}
      {due.length > 0 && <><h4>Coming</h4><ul>{due}</ul></>}
      {(about.length > 0 || of('amicitia').length + of('fides').length + broken.length > 0) && <><h4>Those about you</h4><ul>
        {of('amicitia').length > 0 && <li data-tip="Sworn friends canvass for you (opinion 10+), sit on your benches at trial, and remember you in their wills. Votes against him cost his regard; prosecuting or savaging him breaks faith, and every man bound to you hears of it.">Sworn friends: {men('amicitia')}</li>}
        {of('fides').length > 0 && <li data-tip="Your word given. Abandoning a man under your protection breaks faith.">Under your protection: {men('fides')}</li>}
        {broken.length > 0 && <li class="bad">Faith broken with {broken.map((b, i) => <span key={b.pid + i}>{i ? ', ' : ''}<Who s={s} p={s.people[b.pid]} /></span>)}</li>}
        {shown.map(line)}</ul></>}
      {about.length > FOLD && <button class="as-text muted th-more" onClick={() => setOpen(!open)}>{open ? 'Show fewer' : `Show ${about.length - FOLD} more`}</button>}
    </div>
  );
}
