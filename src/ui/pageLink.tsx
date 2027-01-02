// A line that names the page where a thing is done ("Actions: The Gods, Seek a Priesthood") is a way there too, and not only words (R830).
import { store } from './store';

const NAMED = /\b(Actions|Decisions): [A-Z][^).;]*/;
export function PageLink({ t }: { t: string }) {
  const m = NAMED.exec(t); if (!m) return <>{t}</>;
  // a bracket before the words goes into the button with them: a button is one box, and the bracket would be left alone at the end of the line (R905)
  const open = t[m.index - 1] === '(' ? 1 : 0;
  return <>{t.slice(0, m.index - open)}<button class="linkish" onClick={() => store.setTab(m[1] === 'Actions' ? 'actions' : 'decisions')}>{open ? '(' : ''}{m[0]}</button><PageLink t={t.slice(m.index + m[0].length)} /></>;
}
