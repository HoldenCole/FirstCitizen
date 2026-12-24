import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode single` produces one self-contained HTML file (play/index.html) that can be
// opened from anywhere, including straight from the GitHub branch via a raw-HTML preview link.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [preact(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  // CI runners are slower than a laptop: a long story-arc test can pass 5 s there, so allow a minute per test
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 240_000 },
}));
