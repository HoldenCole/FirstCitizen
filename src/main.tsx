import { render } from 'preact';
import './ui/px';
import './ui/quotes';
import { readYearFrom } from './ui/datedWords';
import { App } from './ui/App';
import '@fontsource/spectral/latin-400.css';
import '@fontsource/spectral/latin-400-italic.css';
import '@fontsource/spectral/latin-600.css';
import '@fontsource/marcellus/latin-400.css';
import './ui/styles.css';
import './ui/everyday.css';
import './ui/moments.css';
import { applyLook, store } from './ui/store';
import { watchInput } from './ui/keys';

applyLook(store.prefs);
watchInput();
readYearFrom(() => store.game?.year);
render(<App />, document.getElementById('app')!);
