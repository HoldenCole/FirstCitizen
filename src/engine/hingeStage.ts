// The hinge days that are battles, sieges or a public rite are played on the stage (engine/stage.ts), with the right
// ground, enemy and turn of the day. The quiet ones keep the ordinary page.
import { EVENTS } from './events';
import type { StageAsk } from './stage';

const B = (x: Omit<StageAsk, 'kind'>): StageAsk => ({ kind: 'battle', step: 1, of: 1, ...x });
const STAGED: Record<string, StageAsk> = {
  hg_cann_horse: B({ title: 'Cannae', place: 'Apulia', ground: 'river', sky: 'dust', foe: 'punic', against: 'Hannibal\'s horse', tide: 0.28 }),
  hg_mar_tolenus: B({ title: 'The Tolenus', place: 'The country of the Marsi', ground: 'river', foe: 'romans', against: 'The Marsi', tide: 0.45 }),
  hg_mar_asculum: B({ title: 'Asculum', place: 'Picenum', ground: 'walls', foe: 'romans', against: 'The men of Asculum', tide: 0.85, moment: 'won' }),
  hg_pist_line: B({ title: 'Pistoria', place: 'Etruria', ground: 'hills', sky: 'snow', foe: 'romans', against: 'Catiline\'s men', tide: 0.55 }),
  hg_hier_tower: B({ title: 'The Temple Hill', place: 'Jerusalem', ground: 'walls', foe: 'hillmen', against: 'The men of Aristobulus', tide: 0.7 }),
  hg_tem_wall: B({ title: 'The Siege of Jerusalem', place: 'Judaea', ground: 'walls', foe: 'hillmen', against: 'The men of the city', tide: 0.45 }),
  hg_tem_fire: B({ title: 'The Siege of Jerusalem', place: 'Judaea', ground: 'walls', foe: 'hillmen', against: 'The men of the city', tide: 0.8, moment: 'won' }),
  hg_dec_beroe: B({ title: 'Beroe', place: 'Thrace', ground: 'hills', foe: 'tribes', folk: 'goths', against: 'The Goths of Kniva', tide: 0.15, moment: 'lost' }),
  hg_pons_charge: B({ title: 'The Milvian Bridge', place: 'The Tiber', ground: 'river', foe: 'romans', against: 'The army of Maxentius', tide: 0.75 }),
  hg_tzi_field: B({ title: 'Tzirallum', place: 'Thrace', ground: 'plain', foe: 'romans', against: 'The army of Maximinus Daia', tide: 0.4, moment: 'before' }),
  hg_cap_hill: B({ title: 'The Capitol', place: 'Rome', ground: 'walls', foe: 'romans', against: 'The cohorts of Vitellius', tide: 0.15, moment: 'lost' }),
  hg_soc_varius: { kind: 'trial', step: 1, of: 1, title: 'The Court of Varius', set: 'forum', tide: 0.35 },
};
for (const [id, stage] of Object.entries(STAGED)) if (EVENTS[id]) EVENTS[id].stage = stage;
export const HINGE_STAGED = Object.keys(STAGED);
