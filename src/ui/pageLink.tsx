// A line that names the page where a thing is done ("Actions: The Gods, Seek a Priesthood") is a way there too, and not only words (R830).
import { store } from './store';

const NAMED = /\b(Actions|Decisions): [A-Z][^).;]*/;
export function PageLink({ t }: { t: string }) {
  const m = NAMED.exec(t); if (!m) return <>{t}</>;
  return <>{t.slice(0, m.index)}<button class="linkish" onClick={() => store.setTab(m[1] === 'Actions' ? 'actions' : 'decisions')}>{m[0]}</button><PageLink t={t.slice(m.index + m[0].length)} /></>;
}
