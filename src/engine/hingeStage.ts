// The hinge days that are battles, sieges or a public rite are played on the stage (engine/stage.ts), with the right
// ground, enemy and turn of the day. The quiet ones keep the ordinary page.
import { EVENTS } from './events';
import type { StageAsk } from './stage';

const B = (x: Omit<StageAsk, 'kind'>): StageAsk => ({ kind: 'battle', step: 1, of: 1, ...x });
const STAGED: Record<string, StageAsk> = {
  han_field_won: B({ title: 'Cannae', place: 'Apulia', ground: 'river', sky: 'dust', foe: 'punic', against: 'Hannibal\'s horse', tide: 0.5 }),
  hg_cann_horse: B({ title: 'Cannae', place: 'Apulia', ground: 'river', sky: 'dust', foe: 'punic', against: 'Hannibal\'s horse', tide: 0.28 }),
  hg_mar_tolenus: B({ title: 'The Tolenus', place: 'The country of the Marsi', ground: 'river', foe: 'romans', against: 'The Marsi', tide: 0.45 }),
  hg_mar_asculum: B({ title: 'Asculum', place: 'Picenum', ground: 'walls', foe: 'romans', against: 'The men of Asculum', tide: 0.85, moment: 'won' }),
  hg_pist_line: B({ title: 'Pistoria', place: 'Etruria', ground: 'hills', sky: 'snow', foe: 'romans', against: 'Catiline\'s men', tide: 0.55 }),
  hg_pist_field: B({ title: 'Pistoria', place: 'Etruria', ground: 'hills', sky: 'snow', foe: 'romans', against: 'Catiline\'s men', tide: 0.5 }),
  hg_pist_field2: B({ title: 'Pistoria', place: 'Etruria', ground: 'hills', sky: 'snow', foe: 'romans', against: 'Catiline\'s men', tide: 0.6 }),
  hg_hier_tower: B({ title: 'The Temple Hill', place: 'Jerusalem', ground: 'walls', foe: 'hillmen', against: 'The men of Aristobulus', tide: 0.7 }),
  hg_tem_wall: B({ title: 'The Siege of Jerusalem', place: 'Judaea', ground: 'walls', foe: 'hillmen', against: 'The men of the city', tide: 0.45 }),
  hg_tem_fire: B({ title: 'The Siege of Jerusalem', place: 'Judaea', ground: 'walls', foe: 'hillmen', against: 'The men of the city', tide: 0.8, moment: 'won' }),
  hg_dec_beroe: B({ title: 'Beroe', place: 'Thrace', ground: 'hills', foe: 'tribes', folk: 'goths', against: 'The Goths of Kniva', tide: 0.15, moment: 'lost' }),
  hg_pons_charge: B({ title: 'The Milvian Bridge', place: 'The Tiber', ground: 'river', foe: 'romans', against: 'The army of Maxentius', tide: 0.75 }),
  hg_tzi_field: B({ title: 'Tzirallum', place: 'Thrace', ground: 'plain', foe: 'romans', against: 'The army of Maximinus Daia', tide: 0.4, moment: 'before' }),
  hg_bed_field: B({ title: 'Bedriacum', place: 'The Postumian Way', ground: 'plain', foe: 'romans', against: 'The legions of the Rhine', tide: 0.3 }),
  hg_bed_rhine: B({ title: 'Bedriacum', place: 'The Postumian Way', ground: 'river', foe: 'romans', against: 'Otho\'s First legion', tide: 0.45 }),
  hg_bed_night: B({ title: 'Cremona', place: 'The Postumian Way', ground: 'plain', sky: 'night', foe: 'romans', against: 'The army of Vitellius', tide: 0.5 }),
  hg_syr_engines: B({ title: 'Syracuse', place: 'Sicily', ground: 'walls', foe: 'punic', against: 'The engines of Archimedes', tide: 0.2 }),
  hg_ant_theatre: B({ title: 'Antioch', place: 'Syria', ground: 'hills', foe: 'riders', against: 'The archers of King Shapur', tide: 0.1, moment: 'lost' }),
  hg_cap_hill: B({ title: 'The Capitol', place: 'Rome', ground: 'walls', foe: 'romans', against: 'The cohorts of Vitellius', tide: 0.15, moment: 'lost' }),
  hg_fin_field: B({ title: 'Pharsalus', place: 'Thessaly', ground: 'plain', foe: 'romans', against: 'Caesar\'s legions', tide: 0.2, moment: 'lost' }),
  hg_fin_phil1: B({ title: 'Philippi', place: 'Macedonia', ground: 'plain', sky: 'dust', foe: 'romans', against: 'The legions of the Three', tide: 0.6 }),
  hg_fin_phil2: { kind: 'honour', set: 'field', title: 'Philippi', place: 'Macedonia' }, // after dark, among the dead (R600)
  hg_fin_fourth: B({ title: 'Pharsalus', place: 'Thessaly', ground: 'plain', foe: 'romans', against: 'Pompey\'s horse', tide: 0.45, moment: 'before' }),
  hg_zam_lanes: B({ title: 'Zama', place: 'Africa', ground: 'plain', sky: 'dust', foe: 'punic', against: 'Hannibal\'s elephants', tide: 0.45 }),
  hg_zam_line: B({ title: 'Zama', place: 'Africa', ground: 'plain', sky: 'dust', foe: 'punic', against: 'The old soldiers of Italy', tide: 0.6 }),
  hg_ale_outer: B({ title: 'Alesia', place: 'Gaul', ground: 'walls', foe: 'tribes', against: 'The army of all Gaul', tide: 0.35 }),
  hg_fin_pyre: { kind: 'honour', set: 'rogus' },
  hg_tab_wax: { kind: 'election', step: 1, of: 2, title: 'The First Ballot', set: 'campus' },
  hg_tab_count: { kind: 'election', step: 2, of: 2, title: 'The First Ballot', set: 'campus' },
  hg_soc_varius: { kind: 'trial', step: 1, of: 1, title: 'The Court of Varius', set: 'forum', tide: 0.35 },
};
for (const [id, stage] of Object.entries(STAGED)) if (EVENTS[id]) EVENTS[id].stage = stage;
export const HINGE_STAGED = Object.keys(STAGED);
