// The family tree as a drawing: who stands where, and which lines join them. Pure geometry from the game's people, so
// it can be tested; ui/familyTree.tsx draws it. Descent runs down the house's own line: a daughter who marries out
// stands with her husband, and her children, who belong to his house, are only counted.
import type { GameState, Person } from '../engine/types';
import { player, playerHouseAll } from '../engine/util';

export interface TreeNode { key: string; p: Person; x: number; y: number; row: number; /** joined to the house by marriage only, to `mate` */ wed: boolean; mate?: string; /** children of a daughter married out, not drawn */ out: number }
export interface TreeLine { kind: 'wed' | 'child'; d: string; of: string[] }
export interface Tree { nodes: TreeNode[]; lines: TreeLine[]; w: number; h: number; rows: number }
export interface TreeSize { /** a node's width, */ w: number; /** the height of its picture and of the words under it */ face: number; text: number; /** between husband and wife, between brothers, between generations */ pair: number; gap: number; drop: number }
export const TREE_SIZE: TreeSize = { w: 104, face: 62, text: 82, pair: 24, gap: 18, drop: 40 };

const by = (a: Person, b: Person) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth || a.id.localeCompare(b.id);

/** The people of the tree: the house, living and dead, the forefathers of its men, their children and all their wives
 *  and husbands. `near`: only the player's line, from his grandfather down. */
export function stemma(s: GameState, near = false, size: TreeSize = TREE_SIZE): Tree {
  const get = (id?: string): Person | undefined => (id ? s.people[id] : undefined);
  const houseFather = (p: Person) => get(p.adoptedBy) ?? get(p.fatherId);
  const house = playerHouseAll(s);
  const inHouse = new Set(house.map((p) => p.id));
  const wivesOf = (p: Person): Person[] => {
    const out = new Set<Person>();
    for (const c of p.childrenIds) { const k = get(c); const other = k && k.adoptedBy !== p.id ? get(p.gender === 'm' ? k.motherId : k.fatherId) : undefined; if (other && other.id !== p.id) out.add(other); }
    for (const q of [get(p.spouseId), ...house]) if (q && q.id !== p.id && (q.id === p.spouseId || q.spouseId === p.id)) out.add(q);
    const left = p.id === s.sflags.heresOf ? get(s.sflags.heresWidow) : undefined; // his widow stands beside him, though she had no child of his (R710)
    if (left && left.id !== p.id) out.add(left);
    // a man's present wife is his last
    return [...out].sort((a, b) => Number(a.id === p.spouseId) - Number(b.id === p.spouseId) || by(a, b));
  };
  // the men and women of the blood (or adopted into it)
  const blood = new Map<string, Person>();
  const add = (p: Person | undefined) => {
    if (!p || blood.has(p.id)) return;
    blood.set(p.id, p);
    const f = houseFather(p);
    if (f && (inHouse.has(f.id) || p.id === s.playerId || blood.has(p.id) && f.nomen === p.nomen)) add(f);
    // his children are the house's, wherever they married; hers are their father's
    if (p.gender === 'm' && (inHouse.has(p.id) || p.childrenIds.some((c) => inHouse.has(c)))) for (const c of p.childrenIds) { const k = get(c); if (k && houseFather(k)?.id === p.id) add(k); }
  };
  add(player(s));
  const isWife = (p: Person) => p.gender === 'f' && !(houseFather(p) && inHouse.has(houseFather(p)!.id)) && [...house, ...blood.values()].some((h) => h.id !== p.id && h.gender === 'm' && (h.spouseId === p.id || p.spouseId === h.id || h.childrenIds.some((c) => get(c)?.motherId === p.id)));
  for (const p of house) if (!isWife(p)) add(p);

  if (near) {
    let top = player(s);
    for (let i = 0; i < 2; i++) { const f = houseFather(top); if (f && blood.has(f.id)) top = f; }
    const keep = new Set<string>();
    const down = (p: Person) => { if (keep.has(p.id)) return; keep.add(p.id); for (const k of blood.values()) if (houseFather(k)?.id === p.id) down(k); };
    down(top);
    for (const id of [...blood.keys()]) if (!keep.has(id)) blood.delete(id);
  }

  const parent = (p: Person): Person | undefined => { const f = houseFather(p); return f && blood.has(f.id) && f.id !== p.id ? f : undefined; };
  const kids = new Map<string, Person[]>();
  for (const p of blood.values()) { const f = parent(p); if (f) kids.set(f.id, [...(kids.get(f.id) ?? []), p]); }

  interface Block { p: Person; wives: Person[]; groups: { wife: number; kids: Block[] }[]; w: number; unit: number; row: number }
  const seen = new Set<string>();
  const build = (p: Person, row: number): Block => {
    seen.add(p.id);
    const wives = wivesOf(p);
    const own = (kids.get(p.id) ?? []).filter((k) => !seen.has(k.id)).sort(by);
    const groups: Block['groups'] = [];
    for (let i = -1; i < wives.length; i++) {
      const mine = own.filter((k) => (k.adoptedBy === p.id ? -1 : wives.findIndex((w) => w.id === k.motherId)) === i);
      if (mine.length) groups.push({ wife: i, kids: mine.map((k) => build(k, row + 1)) });
    }
    // left to right as the marriages stand: the first wife of two on his left, the rest on his right
    const place = (i: number) => (i < 0 ? 0.5 : wives.length > 1 && i === 0 ? 0 : i + 1);
    groups.sort((a, b) => place(a.wife) - place(b.wife));
    const unit = (wives.length + 1) * size.w + wives.length * size.pair;
    const all = groups.flatMap((g) => g.kids);
    return { p, wives, groups, unit, row, w: Math.max(unit, all.reduce((a, k) => a + k.w, 0) + Math.max(0, all.length - 1) * size.gap) };
  };
  const you = player(s);
  const rootOf = (p: Person): Person => { let r = p; const been = new Set<string>(); while (parent(r) && !been.has(r.id)) { been.add(r.id); r = parent(r)!; } return r; };
  const main = rootOf(you);
  const roots = [main, ...[...blood.values()].filter((p) => !parent(p) && p.id !== main.id).sort(by)];
  const blocks: Block[] = [];
  for (const r of roots) if (!seen.has(r.id)) blocks.push(build(r, 0));
  for (const p of blood.values()) if (!seen.has(p.id)) blocks.push(build(p, 0)); // a ring in the records, never lost from the page

  // kinsmen whose fathers are not known stand level with the men of their own age
  const shift = (b: Block, n: number) => { b.row += n; for (const g of b.groups) for (const k of g.kids) shift(k, n); };
  const born = new Map<number, number[]>();
  const note = (b: Block) => { born.set(b.row, [...(born.get(b.row) ?? []), b.p.birthYear]); for (const g of b.groups) for (const k of g.kids) note(k); };
  note(blocks[0]);
  const mean = [...born].map(([row, ys]) => ({ row, y: ys.reduce((a, y) => a + y, 0) / ys.length }));
  // a mother whose husband the records do not name stands over her children, a row above them
  const over = new Map<Block, Block[]>();
  for (const b of blocks.slice(1)) {
    if (b.p.gender !== 'f' || b.groups.length) continue;
    const hers = blocks.filter((k) => k !== b && k.p.motherId === b.p.id && !over.has(k));
    if (hers.length) over.set(b, hers);
  }
  for (const b of blocks.slice(1)) {
    if (over.has(b)) continue;
    const at = mean.reduce((a, m) => (Math.abs(m.y - b.p.birthYear) < Math.abs(a.y - b.p.birthYear) ? m : a), mean[0]);
    shift(b, at.row);
  }

  for (const [m, hers] of over) m.row = Math.min(...hers.map((k) => k.row)) - 1;
  const low = Math.min(...blocks.map((b) => b.row));
  if (low < 0) for (const b of blocks) shift(b, -low);

  const H = size.face + size.text + size.drop;
  const nodes: TreeNode[] = [], lines: TreeLine[] = [];
  let rows = 0;
  const mid = size.face / 2;
  const draw = (b: Block, x0: number) => {
    rows = Math.max(rows, b.row + 1);
    const y = b.row * H;
    const ux = x0 + (b.w - b.unit) / 2, step = size.w + size.pair;
    const slot = (i: number) => (i < 0 ? (b.wives.length > 1 ? 1 : 0) : b.wives.length > 1 && i === 0 ? 0 : i + 1);
    const xOf = (i: number) => ux + slot(i) * step;
    const his = b.p.gender === 'f' && !inHouse.has(b.p.id) ? b.p.childrenIds.length : 0;
    nodes.push({ key: b.p.id, p: b.p, x: xOf(-1), y, row: b.row, wed: false, out: his });
    b.wives.forEach((w, i) => {
      nodes.push({ key: `${b.p.id}+${w.id}`, p: w, x: xOf(i), y, row: b.row, wed: true, mate: b.p.id, out: 0 });
      // two rules side by side for a marriage; a later wife's run behind the one before her
      const from = Math.min(xOf(i), xOf(-1)) + size.w / 2, to = Math.max(xOf(i), xOf(-1)) + size.w / 2;
      lines.push({ kind: 'wed', d: `M${from} ${y + mid - 2}H${to}M${from} ${y + mid + 2}H${to}`, of: [b.p.id, w.id] });
    });
    const all = b.groups.flatMap((g) => g.kids);
    let cx = x0 + (b.w - (all.reduce((a, k) => a + k.w, 0) + Math.max(0, all.length - 1) * size.gap)) / 2;
    b.groups.forEach((g, gi) => {
      const dx = g.wife < 0 ? xOf(-1) + size.w / 2 : slot(g.wife) === 0 ? xOf(g.wife) + size.w + size.pair / 2 : xOf(g.wife) - size.pair / 2;
      const top = g.wife < 0 ? y + size.face + size.text - 6 : y + mid + 2;
      const bus = y + size.face + size.text + 12 + (b.groups.length > 1 ? gi * 8 : 0);
      for (const k of g.kids) {
        draw(k, cx);
        const kx = nodes.find((n) => n.key === k.p.id)!.x + size.w / 2;
        lines.push({ kind: 'child', d: `M${dx} ${top}V${bus}H${kx}V${(b.row + 1) * H}`, of: [b.p.id, k.p.id] });
        cx += k.w + size.gap;
      }
    });
  };
  let x = 0;
  for (const b of blocks) if (!over.has(b)) { draw(b, x); x += b.w + size.gap * 2; }
  for (const [m, hers] of over) {
    const at = (k: Block) => nodes.find((n) => n.key === k.p.id)!;
    const y = m.row * H, free = (px: number) => !nodes.some((n) => n.row === m.row && Math.abs(n.x - px) < size.w + size.gap);
    // straight above the first of them, or at the end of the row when somebody stands there
    const mx = free(at(hers[0]).x) && !m.wives.length ? at(hers[0]).x : x;
    if (mx === x) { draw(m, x); x += m.w + size.gap * 2; } else { nodes.push({ key: m.p.id, p: m.p, x: mx, y, row: m.row, wed: false, out: 0 }); rows = Math.max(rows, m.row + 1); }
    const from = at(m).x + size.w / 2, bus = y + size.face + size.text + 12;
    for (const k of hers) lines.push({ kind: 'child', d: `M${from} ${y + size.face + size.text - 6}V${bus}H${at(k).x + size.w / 2}V${k.row * H}`, of: [m.p.id, k.p.id] });
  }
  return { nodes, lines, w: Math.max(0, x - size.gap * 2), h: rows * H - size.drop, rows };
}
