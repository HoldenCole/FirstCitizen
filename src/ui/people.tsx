// People for a gauge, wherever something is counted: never squares or dots (the stage, the Senate).
const range = (k: number): number[] => Array.from({ length: k }, (_, i) => i);
/** one man, head and shoulders, for a crowd seen from far off; about 8 wide */
export const BUST = 'M -3.7 4.7 C -3.7 1 -2.2 0 0 0 C 2.2 0 3.7 1 3.7 4.7 Z M 0 -4.8 a 2.1 2.3 0 1 0 .1 0 Z';
/** People in a line, cut like the crowd of a frieze: those for you first, with an arm up, then a gap, then the others. */
export function People({ mine, all, label, vote }: { mine: number; all: number; label: string; vote?: boolean }) {
  const N = Math.min(36, all), ours = mine <= 0 ? 0 : mine >= all ? N : Math.max(1, Math.min(N - 1, Math.round((N * mine) / all))), step = 492 / N;
  return (
    <svg class={`st-tide st-people${vote ? ' st-vote' : ''}`} viewBox="0 0 520 50" role="img" aria-label={label}>
      {range(N).map((i) => {
        const on = i < ours, x = 10 + i * step + (on ? 0 : 14), y = 28 + ((i * 7) % 5), k = Math.min(1, step / 15);
        return <g key={i} class={on ? 'mine' : 'theirs'}>{on && <path class="st-arm" d={`M ${x + 4 * k} ${y + 10} L ${x + 8 * k} ${y - 13}`} />}<path d={`M ${x - 7.4 * k} 50 C ${x - 7.4 * k} ${y + 7} ${x - 4 * k} ${y + 5} ${x} ${y + 5} C ${x + 4 * k} ${y + 5} ${x + 7.4 * k} ${y + 7} ${x + 7.4 * k} 50 Z M ${x} ${y - 7} a ${4.8 * k} 5.4 0 1 0 .1 0 Z`} /></g>;
      })}
    </svg>
  );
}
