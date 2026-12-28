// Makes the Steam icons from the game's own icon (the drawing in index.html).
// Run: PLAYWRIGHT=<path to playwright> CHROME=<path to chrome> node steam/make/icons.mjs   then: python3 steam/make/icons.py
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '..', 'icons'); mkdirSync(out, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const svg = decodeURIComponent(readFileSync(join(here, '..', '..', 'index.html'), 'utf8').match(/data:image\/svg\+xml,(<svg.*?<\/svg>)/)[1]);
const b = await chromium.launch({ executablePath: process.env.CHROME });
for (const n of [1024, 512, 184]) { const p = await b.newPage({ viewport: { width: n, height: n } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`); await p.screenshot({ path: join(out, `icon_${n}.png`) }); await p.close(); }
await b.close();
