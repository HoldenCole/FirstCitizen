// Gifts from across the frontier at the milestones of a Roman life (R455). Guest-friends kept their friendship warm with
// gifts (xenia), and a Roman's great days were the occasions: the cities and kings who called Rome friend sent golden
// crowns for a general's triumph, the aurum coronarium (Cicero, Against Piso 90; Augustus, Res Gestae 21.3), King
// Aristobulus sent Pompey a golden vine (Josephus, Antiquities 14.34–36), and a child's naming day brought gifts
// from the friends of the house (Macrobius, Saturnalia 1.16.36). Until now the friends abroad the house keeps
// (engine/exteri.ts) wrote only of their own affairs.
//  - When the head of the house is first made consul (and again for each consulship), triumphs, marries, or has one of
//    his first two children, the house's guest-friends at courts that stand and are at peace with Rome (up to three)
//    send gifts, each named: a golden crown, a gold torque, an amulet for the child, earrings for the bride.
//  - The house sends gifts in return to each (a fortieth of the purse each, 100–1,000 denarii; their regard +2 at each
//    court), writes to thank them (+1), or, for a consulship or a triumph, dedicates the gifts on the Capitol with the
//    givers' names (Dignitas +1; their regard +1).
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { clamp, randInt } from './rng';
import { player, shortName } from './util';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow } from './foreignState';
import { POWER_DEFS, atSeat } from '../data/powers';
import { exterus, isWoman, knowExterus } from './exteri';
import { hostTown } from './hospites';

type Ctx = Record<string, string | number>;
type Kind = 'consul' | 'triumph' | 'birth' | 'wedding';
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;

/** What the gifts and the answers do; the most friends who send at once; the children each head of house is sent gifts for. */
export const XENIA = { returnRegard: 2, thankRegard: 1, dedicateDig: 1, dedicateRegard: 1, maxFriends: 3, kidsPerHead: 2 } as const;
/** A gift in return: a fortieth of the purse, rounded to 50, between 100 and 1,000 denarii, for each friend. */
export const returnGift = (s: GameState): number => clamp(Math.round(s.player.money / 40 / 50) * 50, 100, 1000);

const consulships = (p: Person) => p.offices.filter((o) => o.office === 'consul').length;
const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
/** The house's guest-friends who can send: alive, at courts that stand and are at peace with Rome, oldest tie first. */
export function giftFriends(s: GameState): { pid: string; name: string }[] {
  return Object.entries(s.foreign ?? {})
    .filter(([pid, f]) => { if (s.sflags.refugeCourt === pid) return false; /* you live beside him: nothing comes by ship */ const x = f.friend ? exterus(s, pid, f.friend) : undefined; return !!f.friend && !f.gone && x?.at !== 'dead' && x?.at !== 'gone' && stands(s, pid) && !atWarWithRome(s, pid); })
    .map(([pid, f]) => ({ pid, name: f.friend!, since: exterus(s, pid, f.friend!)?.since ?? s.year }))
    .sort((a, b) => a.since - b.since)
    .slice(0, XENIA.maxFriends)
    .map(({ pid, name }) => ({ pid, name }));
}

/** The gifts a noble of a court (or a chief of a people) sends, by the occasion; "{his}" is his or hers. */
const GIFTS: Record<Kind, { court: string[]; tribes: string[] }> = {
  consul: { court: ['a golden crown', 'a gold cup with {his} own seal on it', 'a silver dish, and a letter in {his} own hand'], tribes: ['a gold torque', 'a war-horse', 'a shield with bronze bosses'] },
  triumph: { court: ['a golden crown to be carried in your procession', 'a crown of gold leaves for your procession'], tribes: ['a gold torque to be carried in your procession', 'a golden collar for your procession'] },
  birth: { court: ['a gold amulet for the child', 'a silver rattle hung with bells', 'a little gold ring for the child'], tribes: ['a pony for the child, to be ridden when the child is old enough', 'a fur coverlet for the cradle', 'a small bronze bell to hang over the cradle'] },
  wedding: { court: ['a bolt of purple cloth', 'a pair of gold earrings for the bride', 'a silver mirror for the bride'], tribes: ['a pair of gold bracelets for the bride', 'a team of matched horses', 'a cloak of the finest wool'] },
};

/** Wire into turn.ts: watch the head of the house's milestones (flags.xenTri, xenCos, xenKids, xenKidGifts and
 *  sflags.xenSpouse, taken afresh for each head of house: sflags.xenBy) and queue the gifts. */
export function xeniaMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  const snap = () => { s.flags.xenTri = s.player.triumphs; s.flags.xenCos = consulships(pc); s.flags.xenKids = pc.childrenIds.length; s.sflags.xenSpouse = pc.spouseId ?? ''; };
  if (s.sflags.xenBy !== s.playerId) { s.sflags.xenBy = s.playerId; s.flags.xenKidGifts = 0; snap(); return; }
  let kind: Kind | undefined;
  let child: Person | undefined;
  if (s.player.triumphs > (s.flags.xenTri ?? 0)) kind = 'triumph';
  else if (consulships(pc) > (s.flags.xenCos ?? 0)) kind = 'consul';
  else if (pc.spouseId && pc.spouseId !== (s.sflags.xenSpouse ?? '')) kind = 'wedding';
  else if (pc.childrenIds.length > (s.flags.xenKids ?? 0) && (s.flags.xenKidGifts ?? 0) < XENIA.kidsPerHead) {
    // the newest child: the last of the children, born this year or last
    child = [...pc.childrenIds].reverse().map((id) => s.people[id]).find((k): k is Person => !!k?.alive && k.birthYear >= s.year - 1);
    if (child) kind = 'birth';
  }
  snap();
  if (!kind) return;
  const friends = giftFriends(s);
  if (!friends.length) return;
  if (kind === 'birth') s.flags.xenKidGifts = (s.flags.xenKidGifts ?? 0) + 1;
  const sent = new Set<string>(); // no two friends send the same thing
  const gifts = friends.map((f) => {
    const all = GIFTS[kind!][POWER_DEFS[f.pid]?.kind === 'tribes' ? 'tribes' : 'court'];
    const x = exterus(s, f.pid, f.name);
    const left = all.filter((g) => !sent.has(g)), list = left.length ? left : all;
    const gift = list[randInt(s, 0, list.length - 1)];
    sent.add(gift);
    return gift.replace('{his}', x && isWoman(x) ? 'her' : 'his');
  });
  const c: Ctx = { kind, pids: friends.map((f) => f.pid).join(','), names: friends.map((f) => f.name).join('|'), gifts: gifts.join('|'), ret: returnGift(s) * friends.length };
  // a son by his first name, as the family called him from his naming day; a daughter by the name the game gives her
  if (child) c.child = child.gender === 'm' ? child.praenomen : shortName(child);
  c.o = rollOpening(s, 'xenia', OPEN, c);
  s.pending.push({ eventId: 'xenia', ctx: c });
}

const pidsOf = (c: Ctx) => String(c.pids || '').split(',').filter(Boolean);
const namesOf = (c: Ctx) => String(c.names || '').split('|');
const giftsOf = (c: Ctx) => String(c.gifts || '').split('|');
const kindOf = (c: Ctx) => String(c.kind) as Kind;
const childOf = (c: Ctx) => String(c.child || 'the child');
const honours = (c: Ctx) => kindOf(c) === 'consul' || kindOf(c) === 'triumph';

const OPEN: Opening[] = [
  { ok: (_s, c) => kindOf(c) === 'consul', text: () => 'News of your consulship has crossed the frontiers faster than the Senate\'s own letters, and gifts have come from the friends of your house abroad.' },
  // the atrium and the feast want him at home, in Rome: a consul governing a province, or a groom on a post abroad,
  // has the other words (consultant review 37)
  { ok: (s, c) => kindOf(c) === 'consul' && s.player.inRome, text: () => 'In the first days of your consulship your atrium is full of messengers in foreign dress: the friends of your house beyond the frontier have heard.' },
  { ok: (_s, c) => kindOf(c) === 'triumph', text: () => 'Golden crowns come for your triumph, as they come for every general the Senate honours from the cities and kings who call Rome friend, and among them are crowns from the friends of your own house.' },
  { ok: (_s, c) => kindOf(c) === 'triumph', text: () => 'The gilding is hardly off your chariot when gifts of gold arrive from beyond the frontier. Their bearers had hoped to see them carried in your procession, and have come too late for it.' },
  { ok: (_s, c) => kindOf(c) === 'birth', text: (_s, c) => `Word of ${childOf(c)}'s birth has gone abroad with the traders, and gifts come for the child from the friends of your house beyond the frontier.` },
  { ok: (_s, c) => kindOf(c) === 'birth', text: (_s, c) => `Among the gifts for ${childOf(c)}'s naming day are some no Roman shop could have sold.` },
  { ok: (_s, c) => kindOf(c) === 'wedding', text: () => 'Among the wedding gifts are some no Roman shop could have sold: the friends of your house abroad have heard.' },
  { ok: (s, c) => kindOf(c) === 'wedding' && s.player.inRome, text: () => 'Messengers from beyond the frontier come to your wedding with gifts, and sit through the feast in their foreign dress, to the delight of the guests.' },
  { ok: (s, c) => kindOf(c) === 'wedding' && !s.player.inRome, text: () => 'Word of your marriage has reached the friends of your house beyond the frontier, and their messengers find you where you are, with gifts for the bride.' },
];
const TITLE: Record<Kind, string> = { consul: 'Gifts for the Consul', triumph: 'Crowns for Your Triumph', birth: 'Gifts for the Child', wedding: 'Wedding Gifts from Abroad' };

/** "Masgaba at Cirta sends a golden crown; Dorylaus at Amaseia sends a war-horse." */
function giftLines(s: GameState, c: Ctx): string {
  const p = pidsOf(c), n = namesOf(c), g = giftsOf(c);
  return `${p.map((pid, i) => `${n[i]} ${atSeat(hostTown(pid, n[i], s.year))} sends ${g[i]}`).join('; ')}.`;
}
/** "Numidia 20 → 22, Pontus 5 → 7". */
const regardList = (s: GameState, c: Ctx, d: number) => pidsOf(c).map((pid) => { const y = foreignView(s, pid)?.you ?? 0; return `${POWER_DEFS[pid]?.name ?? pid} ${num(y)} → ${num(clamp(y + d, -100, 100))}`; }).join(', ');
function moveAll(s: GameState, c: Ctx, d: number, note: string): string {
  const out = pidsOf(c).map((pid, i) => {
    const f = foreignOf(s, pid);
    const y0 = f.you ?? 0;
    f.you = clamp(y0 + d, -100, 100);
    const name = namesOf(c)[i];
    if (name && exterus(s, pid, name)) knowExterus(s, pid, name, exterus(s, pid, name)!.role, { note });
    return `${POWER_DEFS[pid]?.name ?? pid} now ${num(f.you)}`;
  });
  return `their regard for you ${sg(d)} (${out.join(', ')})`;
}
const occasion = (c: Ctx) => (kindOf(c) === 'consul' ? 'your consulship' : kindOf(c) === 'triumph' ? 'your triumph' : kindOf(c) === 'birth' ? `${childOf(c)}'s birth` : 'your wedding');

const EV: Record<string, EventDef> = {
  xenia: {
    id: 'xenia', image: '🎁', title: (_s, c) => TITLE[kindOf(c)] ?? TITLE.consul,
    valid: (s) => !!player(s)?.alive,
    text: (s, c) => `${openingText(OPEN, s, c)} ${giftLines(s, c)}`,
    options: [
      { label: 'Send gifts in return, to each of them.',
        hint: (s, c) => `−${den(Number(c.ret) || 100)}. Their regard for you ${sg(XENIA.returnRegard)} at each court (${regardList(s, c, XENIA.returnRegard)})`,
        blocked: (s, c) => (s.player.money < (Number(c.ret) || 100) ? `You need ${den(Number(c.ret) || 100)} for gifts worthy of theirs.` : null),
        effect: (s, c) => fx.join(`Gifts go out from your house by the next ships, each chosen for its man`, fx.money(s, -(Number(c.ret) || 100)), moveAll(s, c, XENIA.returnRegard, `sent a gift for ${occasion(c)}, and your house sent one back`)) },
      { label: 'Write to thank them, each in your own hand.',
        hint: (s, c) => `Free. Their regard for you ${sg(XENIA.thankRegard)} at each court (${regardList(s, c, XENIA.thankRegard)})`,
        effect: (s, c) => fx.join('You write each of them a letter of thanks in your own hand, which is worth something from a Roman', moveAll(s, c, XENIA.thankRegard, `sent a gift for ${occasion(c)}; your house wrote its thanks`)) },
      { label: 'Dedicate the gifts on the Capitol, with the givers\' names.',
        hidden: (_s, c) => !honours(c),
        blocked: (_s, c) => (!honours(c) ? 'Only a consul\'s or a general\'s gifts go up to the Capitol.' : null),
        hint: (s, c) => `Dignitas +${XENIA.dedicateDig}. Their regard for you ${sg(XENIA.dedicateRegard)} at each court (${regardList(s, c, XENIA.dedicateRegard)}): their names are cut beside yours`,
        effect: (s, c) => fx.join('The gifts go up to the temple of Jupiter Best and Greatest, and the names of the givers are cut on the base beside yours', fx.dignitas(s, XENIA.dedicateDig), moveAll(s, c, XENIA.dedicateRegard, `sent a gift for ${occasion(c)}, which your house dedicated on the Capitol with the giver's name`)) },
    ],
  },
};
Object.assign(EVENTS, EV);
