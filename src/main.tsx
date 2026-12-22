import { render } from 'preact';
import './ui/px';
import { App } from './ui/App';
import '@fontsource/spectral/latin-400.css';
import '@fontsource/spectral/latin-400-italic.css';
import '@fontsource/spectral/latin-600.css';
import '@fontsource/marcellus/latin-400.css';
import './ui/styles.css';
import { applyTheme, store } from './ui/store';

applyTheme(store.prefs.theme);
render(<App />, document.getElementById('app')!);
