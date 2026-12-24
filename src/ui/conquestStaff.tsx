// "Ask the staff" (R743): nobody tells the player what to do unless he asks. A press gives one short opinion
// (engine/conquest/staff.ts), and the next press on anything puts it away. The same words hang on the end of a battle, where the
// staff say what they would learn from it.
import { useEffect, useRef, useState } from 'preact/hooks';
import './conquestLearn.css';

export function Staff({ say, flow }: { say: () => string | undefined; /** the answer stands in the page, and not over it */ flow?: boolean }) {
  const [t, set] = useState<string>(), box = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (!t || flow) return; const off = (e: Event) => { if (!box.current?.contains(e.target as Node)) set(undefined); }; document.addEventListener('click', off, true); return () => document.removeEventListener('click', off, true); }, [t, flow]);
  if (flow && t) return <p class="cq-advice" role="status">{t}.</p>;
  return <span class={`cq-staff ${flow ? 'flow' : ''}`} ref={box}><button class="linkish" aria-expanded={!!t} onClick={() => set(t ? undefined : say())}>Ask the staff</button>{t && <span class="cq-opinion" role="status">{t}.</span>}</span>;
}
