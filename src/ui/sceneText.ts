// The words for the player's scene settings (engine/sceneRules.ts), shown in Settings under "Scenes that come on
// their own". Each row's three buttons say what each level does, in the game's terms, with its numbers.
import type { SceneKey, SceneLevel } from '../engine/sceneRules';

export interface SceneRow { name: string; desc: string; levels: Record<SceneLevel, { label: string; tip: string }> }

const CHOOSE = 'Only when I choose';

export const SCENE_TEXT: Record<SceneKey, SceneRow> = {
  salutatio: {
    name: 'Morning callers', desc: 'A client\'s ask at dawn. Also an action: Hear the Morning Callers.',
    levels: {
      more: { label: 'Often', tip: 'About one month in seven while you are in Rome.' },
      normal: { label: 'Sometimes', tip: 'The first two on their own, then about once in five years.' },
      less: { label: CHOOSE, tip: 'Never on its own: use the action.' },
    },
  },
  market: {
    name: 'Market day', desc: 'A petition, a rumour, a dealer, news from the farms. Also an action: Go Down on Market Day.',
    levels: {
      more: { label: 'Often', tip: 'Every four months, up to two dozen in a life.' },
      normal: { label: 'Sometimes', tip: 'The first three every four months, then every other year, ten in a life at most.' },
      less: { label: CHOOSE, tip: 'Never on its own: use the action.' },
    },
  },
  festivals: {
    name: 'Festivals', desc: 'The Parentalia, Saturnalia, Megalesia, October Horse and the rest. Each can be kept by an action in its month.',
    levels: {
      more: { label: 'Often', tip: 'Each festival as a scene every fourth year.' },
      normal: { label: 'Sometimes', tip: 'Each festival as a scene about every tenth year, or when something is at stake.' },
      less: { label: CHOOSE, tip: 'A line in the Chronicle; the scene only when you keep the festival.' },
    },
  },
  eve: {
    name: 'The night before the vote', desc: 'A last choice before polling day: sleep, silver, a walk on the Campus.',
    levels: {
      more: { label: 'Every election', tip: 'Before every vote you stand in.' },
      normal: { label: 'Close races', tip: 'The first time, then when your chance is between 15% and 85%, or for the consulship.' },
      less: { label: 'Never', tip: 'You sleep through it: your chance stays as it is.' },
    },
  },
  agents: {
    name: 'Letters from your agents', desc: 'News and chances from the men who trade for you abroad.',
    levels: {
      more: { label: 'Often', tip: 'Every seven months or so from each agent.' },
      normal: { label: 'Sometimes', tip: 'About once a year from each agent.' },
      less: { label: 'Rarely', tip: 'Less than one every year and a half from each agent.' },
    },
  },
  ventures: {
    name: 'News from your ventures', desc: 'A storm, pirates, a price that falls, halfway through a voyage.',
    levels: {
      more: { label: 'Often', tip: 'Half of all voyages.' },
      normal: { label: 'Sometimes', tip: 'One voyage in four, never two within six months.' },
      less: { label: 'Rarely', tip: 'One voyage in ten, never two within a year.' },
    },
  },
  rivals: {
    name: 'Your rival\'s campaign', desc: 'His endorsements, his slanders and his divisores, while you canvass against him.',
    levels: {
      more: { label: 'Often', tip: 'In about half the months of a campaign.' },
      normal: { label: 'Sometimes', tip: 'Twice in a campaign at most.' },
      less: { label: 'Rarely', tip: 'Once in a campaign at most.' },
    },
  },
  habits: {
    name: 'Things you always answer alike', desc: 'Omens, tolls and markets on a frontier, the smaller feasts. Your household learns your answer, gives it for you, and writes it in the day-book.',
    levels: {
      more: { label: 'Always ask me', tip: 'Every one of them is brought to you.' },
      normal: { label: 'Learn my answer', tip: 'After the same answer twice running, they answer for you three times, then ask again.' },
      less: { label: 'Learn it at once', tip: 'After one answer, they answer for you eight times, then ask again.' },
    },
  },
};
