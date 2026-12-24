// The siege and the sea battle in Conquest: the windows of R732 over the battle that Conquest holds (ui/conquestFight.tsx FIGHTS).
import '../engine/conquest/modules';
import { takeTurn as siegeTurn, type Obsidio } from '../engine/obsidio';
import { takeTurn as seaTurn, type Navalia } from '../engine/navalia';
import { canJoin } from '../engine/conquest/rank';
import { dice, placeOf, war } from '../engine/conquest/state';
import { FIGHTS, lookOf } from './conquestFight';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';
import { wallKind } from './warWalls';

FIGHTS.siege = ({ c, f, commit, done, down }) => <Siege o={f.x as Obsidio} look={lookOf(c, f)} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} name={placeOf(c, f.at).name} turn={(m) => { siegeTurn(dice(c), f.x as Obsidio, m); commit(); }} done={done} />;
FIGHTS.sea = ({ c, f, commit, done, down }) => <Sea n={f.x as Navalia} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} coast={{ name: placeOf(c, f.at).name, walls: wallKind({ name: placeOf(c, f.at).name, look: lookOf(c, f).foe }), year: war(c).year, ...(lookOf(c, f).us ? { us: lookOf(c, f).us } : {}) }} turn={(q) => { seaTurn(dice(c), f.x as Navalia, q); commit(); }} done={done} />;
