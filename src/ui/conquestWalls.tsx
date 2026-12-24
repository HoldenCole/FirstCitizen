// The siege and the sea battle in Conquest: the windows of R732 over the battle that Conquest holds (ui/conquestFight.tsx FIGHTS).
import '../engine/conquest/modules';
import { takeTurn as siegeTurn, type Obsidio } from '../engine/obsidio';
import { takeTurn as seaTurn, type Navalia } from '../engine/navalia';
import { canJoin } from '../engine/conquest/rank';
import { dice } from '../engine/conquest/state';
import { FIGHTS, lookOf } from './conquestFight';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';

FIGHTS.siege = ({ c, f, commit, done, down }) => <Siege o={f.x as Obsidio} look={lookOf(c, f)} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} turn={(m) => { siegeTurn(dice(c), f.x as Obsidio, m); commit(); }} done={done} />;
FIGHTS.sea = ({ c, f, commit, done, down }) => <Sea n={f.x as Navalia} down={down && ((i) => (canJoin(c, f, i) ? () => down(i) : undefined))} turn={(q) => { seaTurn(dice(c), f.x as Navalia, q); commit(); }} done={done} />;
