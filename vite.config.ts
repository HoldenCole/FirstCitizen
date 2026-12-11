import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode single` produces one self-contained HTML file (play/index.html) that can be
// opened from anywhere, including straight from the GitHub branch via a raw-HTML preview link.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [preact(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}));
