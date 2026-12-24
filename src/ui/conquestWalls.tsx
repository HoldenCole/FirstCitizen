// The siege and the sea battle in Conquest: the windows of R732 over the battle that Conquest holds (ui/conquestFight.tsx FIGHTS).
import '../engine/conquest/modules';
import { takeTurn as siegeTurn, type Obsidio } from '../engine/obsidio';
import { takeTurn as seaTurn, type Navalia } from '../engine/navalia';
import { canJoin } from '../engine/conquest/rank';
import { chiefOf } from '../engine/conquest/wits';
import { dice, placeOf, war, type Conquest, type Fight } from '../engine/conquest/state';
import { weighSea, weighSiege } from '../engine/conquest/advice';
import { showsNext } from '../engine/conquest/first';
import { asSeen, noteTurn } from '../engine/conquest/read';
import { useMemo } from 'preact/hooks';
import { FIGHTS, lookOf } from './conquestFight';
import { surname } from './conquestKit';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';
import { wallKind } from './warWalls';

/** the battle as it can be seen: without their next move, where that is not shown */
const useSeen = <T extends { plan: readonly unknown[] }>(c: Conquest, x: T): T => useMemo(() => (showsNext(c) ? x : asSeen(x)), [x]);
/** the name of the man on the other side, where there is one: a garrison has none */
const who = (c: Conquest, f: Fight): string | undefined => { const a = chiefOf(c, f); return a && surname(a.chief.name); };
FIGHTS.siege = ({ c, f, commit, done, down }) => <Siege o={useSeen(c, f.x as Obsidio)} open={showsNext(c)} him={who(c, f)} look={lookOf(c, f)} name={placeOf(c, f.at).name} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} turn={(m) => { weighSiege(f, f.x as Obsidio, m); noteTurn(f); siegeTurn(dice(c), f.x as Obsidio, m); commit(); }} done={done} />;
FIGHTS.sea = ({ c, f, commit, done, down }) => <Sea n={useSeen(c, f.x as Navalia)} open={showsNext(c)} him={who(c, f)} coast={{ name: placeOf(c, f.at).name, walls: wallKind({ name: placeOf(c, f.at).name, look: lookOf(c, f).foe }), year: war(c).year, ...(lookOf(c, f).us ? { us: lookOf(c, f).us } : {}) }} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} turn={(q) => { weighSea(f, f.x as Navalia, q); noteTurn(f); seaTurn(dice(c), f.x as Navalia, q); commit(); }} done={done} />;
