// R499: the faith goes out, and the old gods' end. On the World map's Gods view, Christ's roads run out of the empire,
// each ending in an arrowhead, to the kingdoms whose kings took the faith (Armenia 301, Iberia 330, Aksum 333) and the
// peoples it reached (the Goths 341, the Himyarites 354): solid where the king has taken it, dashed where only a few
// keep it, dotted while it is hunted. The churches of Aksum and of Persia (at Seleucia, persecuted from 341 until
// Shapur's death) are marked. Rome stops paying for the old gods' worship in 382 and forbids every sacrifice in 392;
// their sanctuaries are shut (the Serapeum pulled down in 391), all but Philae, kept open by treaty.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { GOD_ROADS, OLD_GODS_BANNED, OLD_GODS_UNPAID, SACRA, inRuin, roadShown, roadState } from '../src/data/sacra';
import { SEAS } from '../src/data/mapRegions';
import { project } from '../src/data/mapPath';
import { DECISIONS } from '../src/engine/decisions';
import { arrowTip, godRoadLine, godStateLine, godsSummary, outLegend, sacraNow, sacrumLine } from '../src/ui/mapGods';
import { mapLayout } from '../src/ui/map';
import type { Exterus, GameState } from '../src/engine/types';

const game = (year: number, month = 4, scenario = 'constantine'): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 499, scenario } as never);
  s.pending = []; s.year = year; s.month = month;
  return s;
};
const road = (id: string) => GOD_ROADS.find((x) => x.id === id)!;
const sac = (id: string) => SACRA.find((x) => x.id === id)!;
const OUT = ['christ_armenia', 'christ_iberia', 'christ_aksum', 'christ_goths', 'christ_himyar'];
const OLD = ['asclepius', 'venus', 'magna', 'isis', 'mithras', 'sol'];
const SHUT = ['delphi', 'pessinus', 'epidaurus', 'olympia', 'eleusis', 'ilium', 'emesa', 'pergamon', 'eryx', 'palmyra', 'petra', 'hierapolis'];
type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const textBox = (x: number, y: number, text: string, size: number, anchor: string, k: number): Box => {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
};

describe('R499: the faith goes out beyond the frontier', () => {
  it('each road out of the empire is drawn from its year, to its land', () => {
    const from: Record<string, [number, number]> = { christ_armenia: [301, 0], christ_iberia: [330, 4], christ_aksum: [333, 0], christ_goths: [341, 0], christ_himyar: [354, 0] };
    for (const id of OUT) {
      const r = road(id), [y, m] = from[id];
      expect(r.to && r.toPlace, id).toBeTruthy();
      expect(roadShown(r, y, m), id).toBe(true);
      expect(roadShown(r, m ? y : y - 1, m ? m - 1 : 11), id).toBe(false);
    }
    const L = mapLayout(game(357), 'known', 'gods');
    for (const id of OUT) {
      const p = L.gods.roads.find((x) => x.id === id)!, r = road(id);
      expect(p.out, id).toBe(r.toPlace);
      expect(p.tip, id).toMatch(/^M[-\d.]+ [-\d.]+L[-\d.]+ [-\d.]+L[-\d.]+ [-\d.]+Z$/);
      expect(p.label, id).toBe(`Christ, from ${r.place} to ${r.toPlace}`);
      const [bx, by] = project(...r.to!);
      const end = p.d.split(' ').slice(-2).map(Number);
      expect(Math.hypot(end[0] - bx, end[1] - by), id).toBeLessThan(12);
      expect(p.mine, id).toBeFalsy();
    }
    expect(L.gods.roads.find((x) => x.id === 'christ')?.out).toBeUndefined();
  });
  it('the arrowhead stands on the road\'s end and points the way the road runs there', () => {
    expect(arrowTip('M0 0Q50 0 100 0', 10)).toBe('M106.0 0.0L94.0 5.5L94.0 -5.5Z');
    expect(arrowTip('M10 -5Q0 -5 -10 -5', 10)).toBe('M-16.0 -5.0L-4.0 -10.5L-4.0 0.5Z');
    // pointing down the page: the apex below the end
    const tip = arrowTip('M0 0Q0 50 0 100', 10).match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    expect(tip[1]).toBeCloseTo(106, 5);
  });
  it('a king\'s faith is solid, a few men\'s dashed, a hunted faith dotted', () => {
    expect([301, 312, 400].map((y) => roadState(road('christ_armenia'), y))).toEqual(['vote', 'vote', 'vote']);
    expect([341, 348, 349, 350, 368, 369, 372, 373].map((y) => roadState(road('christ_goths'), y)))
      .toEqual(['devotion', 'banned', 'banned', 'devotion', 'devotion', 'banned', 'banned', 'devotion']);
    expect(roadState(road('christ_himyar'), 360)).toBe('devotion');
    expect(godStateLine(road('christ_armenia'), 320)).toBe('Armenia is a Christian kingdom.');
    expect(godStateLine(road('christ_iberia'), 340)).toBe('The king of the Iberians has made Christ the god of his kingdom.');
    expect(godStateLine(road('christ_aksum'), 340)).toBe('The king of Aksum strikes the cross on his coins.');
    expect(godStateLine(road('christ_goths'), 345)).toBe('Among the Goths the faith is a few men\'s, at their chiefs\' mercy.');
    expect(godStateLine(road('christ_goths'), 370)).toBe('The chiefs of the Goths are hunting down the Christians among them.');
    expect(godStateLine(road('christ_himyar'), 360)).toBe('It is the faith of a few among them, and of the empire\'s merchants.');
  });
  it('each road tells its story year by year, never ahead of its time', () => {
    expect(godRoadLine(game(312), 'christ_armenia')).toBe('Christ went out to Armenia with Gregory, whom the bishop of Caesarea made bishop of the Armenians; King Tiridates and his court were baptised, the first king to make Christ the god of his kingdom (AD 301); Maximinus made war on the Armenians, Rome\'s friends and allies of old, for they are Christians and would not sacrifice to his gods (AD 312). Armenia is a Christian kingdom.');
    const g371 = godRoadLine(game(371), 'christ_goths');
    expect(g371).toContain('whom Eusebius of Nicomedia made their bishop (AD 341)');
    expect(g371).toContain('eat meat offered to the gods (AD 369)');
    expect(g371).not.toContain('Saba');
    expect(godRoadLine(game(372, 2), 'christ_goths')).not.toContain('Saba');
    expect(godRoadLine(game(372, 3), 'christ_goths')).toContain('Athanaric\'s men drowned a Christian, Saba, in a river for refusing it (AD 372)');
    expect(godRoadLine(game(376), 'christ_goths')).toContain('Fritigern\'s Goths, driven by the Huns, crossed the Danube');
    expect(godRoadLine(game(355), 'christ_aksum')).not.toContain('Ezana and Saizana');
    expect(godRoadLine(game(356), 'christ_aksum')).toContain('Ezana and Saizana');
    expect(godRoadLine(game(354), 'christ_himyar')).toMatch(/^Christ went out to the Himyarites with Theophilus the Indian/);
  });
  it('the line beneath the map says where the faith has gone, and where it is hunted, and keeps it out of Rome\'s own lists', () => {
    const d303 = godsSummary(game(303, 4, 'diocletian'));
    expect(d303).toContain('the rites of Christ are banned. Christ\'s faith has gone out beyond the frontier to Armenia.');
    expect(d303).not.toMatch(/public worship of [^;.]*Christ/);
    expect(godsSummary(game(357))).toContain('Christ\'s faith has gone out beyond the frontier to Armenia, Iberia, Aksum, the Goths and the Himyarites.');
    expect(godsSummary(game(370))).toContain('to Armenia, Iberia, Aksum, the Goths and the Himyarites, and is hunted among the Goths.');
    expect(godsSummary(game(357))).toContain('Rome keeps the public worship of Asclepius, Venus of Eryx, the Great Mother, Isis, the Unconquered Sun and Christ;');
  });
  it('the legend names the roads out and the kinds of line among them that year', () => {
    const leg = (y: number) => outLegend(mapLayout(game(y), 'known', 'gods').gods.roads);
    expect(leg(310)).toBe('Christ\'s faith going out beyond the frontier (solid where its king has taken it)');
    expect(leg(357)).toBe('Christ\'s faith going out beyond the frontier (solid where its king has taken it, dashed where only a few keep it)');
    expect(leg(370)).toBe('Christ\'s faith going out beyond the frontier (solid where its king has taken it, dashed where only a few keep it, dotted where it is hunted)');
  });
  it('the churches of Aksum and of Persia, and Persia\'s forty years of persecution', () => {
    expect(sacraNow(game(332)).map((x) => x.id)).not.toContain('aksum');
    expect(sacraNow(game(333)).map((x) => x.id)).toContain('aksum');
    expect(sacraNow(game(299, 4, 'diocletian')).map((x) => x.id)).not.toContain('seleucia');
    expect(sacraNow(game(300, 4, 'diocletian')).map((x) => x.id)).toContain('seleucia');
    expect([340, 341, 378, 379].map((y) => inRuin(sac('seleucia'), y, 4))).toEqual([false, true, true, false]);
    expect(sacrumLine(game(330), 'seleucia')).toContain('Constantine wrote to King Shapur');
    expect(sacrumLine(game(345), 'seleucia')).toContain('had Bishop Simeon beheaded with a hundred of his clergy');
    expect(sacrumLine(game(378), 'seleucia')).not.toContain('Shapur\'s death');
    expect(sacrumLine(game(410), 'seleucia')).toContain('King Yazdegerd let the bishops of Persia meet in council here');
    const marks = mapLayout(game(357), 'known', 'gods').gods.marks;
    expect(marks.find((m) => m.id === 'aksum')?.ruin).toBe(false);
    expect(marks.find((m) => m.id === 'seleucia')?.ruin).toBe(true);
  });
});

describe('R499: the old gods\' end', () => {
  it('the old gods lose the state\'s money in 382 and every rite in 392; Christ stays Rome\'s', () => {
    for (const id of ['asclepius', 'venus', 'magna', 'isis', 'sol']) {
      expect([381, OLD_GODS_UNPAID, 391, OLD_GODS_BANNED, 400].map((y) => roadState(road(id), y)), id).toEqual(['vote', 'devotion', 'devotion', 'banned', 'banned']);
    }
    expect([381, 391, 392].map((y) => roadState(road('mithras'), y))).toEqual(['devotion', 'devotion', 'banned']);
    expect([381, 392, 400].map((y) => roadState(road('christ'), y))).toEqual(['vote', 'vote', 'vote']);
    for (const id of OLD) expect(road(id).oldGod, id).toBe(true);
    for (const id of ['christ', ...OUT]) expect(road(id).oldGod, id).toBeUndefined();
  });
  it('the hover says what the end means for each', () => {
    expect(godStateLine(road('asclepius'), 383)).toBe('Since Gratian ended the state\'s payments to the old gods in 382, this god\'s temples live on what worshippers give.');
    expect(godStateLine(road('isis'), 383)).toBe('Since Gratian ended the state\'s payments to the old gods in 382, this god\'s temples live on what worshippers give.');
    expect(godStateLine(road('mithras'), 383)).toBe('Rome has given this god no temple of its own: those who worship do so privately.');
    for (const id of OLD) expect(godStateLine(road(id), 393), id).toBe('Theodosius has forbidden every sacrifice to the old gods, even a lamp or incense in a man\'s own house.');
    expect(godRoadLine(game(380, 0), 'christ')).not.toContain('Theodosius commanded');
    expect(godRoadLine(game(380, 1), 'christ')).toContain('Theodosius commanded every people he rules to keep the faith of the bishops of Rome and Alexandria (AD 380)');
  });
  it('the line beneath the map follows them down', () => {
    expect(godsSummary(game(385))).toContain('Rome keeps the public worship of Christ; Asclepius, Venus of Eryx, the Great Mother, Isis, Mithras and the Unconquered Sun are worshipped by private devotion.');
    expect(godsSummary(game(395))).toContain('Rome keeps the public worship of Christ; the rites of Asclepius, Venus of Eryx, the Great Mother, Isis, Mithras and the Unconquered Sun are banned.');
  });
  it('their sanctuaries are shut in 392, the Serapeum pulled down in 391; Philae stays open, and the churches stand', () => {
    for (const id of SHUT) {
      expect(sac(id).closed, id).toBe(392);
      expect(inRuin(sac(id), 391, 11), id).toBe(false);
      expect(inRuin(sac(id), 392, 0), id).toBe(true);
      expect(sacrumLine(game(392), id), id).toContain('Theodosius shut the temples of the old gods and forbade every sacrifice, even a lamp or incense at home (AD 392)');
      expect(sacrumLine(game(391), id), id).not.toContain('Theodosius shut the temples');
    }
    expect([390, 391].map((y) => inRuin(sac('serapeum'), y, 4))).toEqual([false, true]);
    expect(sacrumLine(game(391), 'serapeum')).toContain('led by their bishop Theophilus, pulled down the Serapeum; a soldier struck the god\'s statue with an axe, and the sky did not fall (AD 391)');
    expect(inRuin(sac('philae'), 400, 4)).toBe(false);
    expect(sacrumLine(game(392), 'philae')).toContain('its temple of Isis stays open when the others are shut, for by Diocletian\'s treaty the Blemmyes and Nobatae worship here');
    for (const id of ['antioch', 'carthage', 'smyrna', 'nicomedia', 'aksum']) expect(inRuin(sac(id), 395, 4), id).toBe(false);
    const L = mapLayout(game(395), 'known', 'gods');
    expect(L.gods.marks.filter((m) => SHUT.includes(m.id)).every((m) => m.ruin)).toBe(true);
  });
  it('the late lines come in their years: Julian at Ilium and Pessinus, the earthquake at Petra, Alaric at Eleusis', () => {
    expect(sacrumLine(game(353), 'ilium')).not.toContain('Julian');
    expect(sacrumLine(game(354), 'ilium')).toContain('the young Julian, passing through, found that its bishop kept Hector\'s shrine and Athena\'s temple unharmed');
    expect(sacrumLine(game(362), 'pessinus')).toContain('the emperor Julian turned aside here on his way east');
    expect(sacrumLine(game(363, 3), 'petra')).not.toContain('earthquake');
    expect(sacrumLine(game(363, 4), 'petra')).toContain('an earthquake threw down much of the city (AD 363)');
    expect(sacrumLine(game(395), 'eleusis')).not.toContain('Alaric');
    expect(sacrumLine(game(396), 'eleusis')).toContain('Alaric\'s Goths sacked the sanctuary, and the Mysteries were never held again (AD 396)');
  });
  it('a god a friend abroad sent your house falls under the law too', () => {
    const s = game(393);
    const put = (where: 'home' | 'temple' | 'kept') => {
      const key = 'armenia|Arsaces';
      s.exteri = { [key]: { name: 'Arsaces', power: 'armenia', role: 'friend', since: 360, by: s.playerId, notes: [], deus: { short: 'the bronze Anahit', where, at: where === 'temple' ? 'the temple of Isis on the Field of Mars' : undefined } } as Exterus };
      return `x:${key}`;
    };
    expect(godRoadLine(s, put('home'))).toMatch(/stands in your household shrine, beside the Lares\. Since Theodosius' law of 392, even a lamp or incense before it is forbidden\.$/);
    expect(godRoadLine(s, put('temple'))).toMatch(/with his name on the base\. The temple is shut now, by Theodosius' law\.$/);
    expect(godRoadLine(s, put('kept'))).toMatch(/lies in its chest in your house\.$/);
    s.year = 391;
    expect(godRoadLine(s, put('home'))).toMatch(/beside the Lares\.$/);
  });
  it('the oracle and the Mysteries take no more Romans once the temples are shut', () => {
    for (const id of ['delphi', 'eleusis']) expect(DECISIONS.find((d) => d.id === id)?.gate?.to, id).toBe(391);
  });
});

describe('R499: the late map', () => {
  it('the sanctuaries\' names stand clear of one another and of the seas\' names, in every frame, in the late years', () => {
    for (const y of [303, 357, 370, 395]) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const L = mapLayout(game(y, 4, y < 313 ? 'diocletian' : 'constantine'), frame, 'gods');
      const known = frame !== 'mediterranean', z = frame === 'east' ? 0.5 : 1;
      const seaNames: Box[] = SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, yy] = project(...n.at); return textBox(x, yy, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
      const named = L.gods.marks.filter((mk) => mk.word);
      const words: Box[] = named.map((mk) => textBox(mk.word!.x, mk.word!.y, mk.name, mk.fs, mk.word!.a, 0.55));
      expect(words.length, `${y} ${frame}`).toBeGreaterThan(2);
      for (let i = 0; i < words.length; i++) {
        for (const q of seaNames) expect(overlaps(words[i], q), `${y} ${frame} ${named[i].id}`).toBe(false);
        for (let j = i + 1; j < words.length; j++) expect(overlaps(words[i], words[j]), `${y} ${frame} ${named[i].id}/${named[j].id}`).toBe(false);
      }
      for (const r of L.gods.roads) expect(r.d, `${y} ${frame} ${r.id}`).toMatch(/^M[-\d.]+ [-\d.]+Q[-\d.]+ [-\d.]+ [-\d.]+ [-\d.]+$/);
    }
  });
  it('no source is named in the player\'s text', () => {
    const texts = [...OUT.flatMap((id) => road(id).lines.map((l) => l.text)), ...['aksum', 'seleucia', ...SHUT, 'serapeum', 'philae'].flatMap((id) => sac(id).lines.map((l) => l.text))];
    for (const t of texts) expect(t).not.toMatch(/Rufinus|Philostorgius|Sozomen|Socrates|Agathangelos|Ammianus|Eunapius|Procopius|Priscus|Theodosian Code|Relatio|Passion of/);
  });
});
