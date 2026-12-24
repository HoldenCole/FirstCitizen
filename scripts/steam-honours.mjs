// The pictures of Conquest's honours for Steam: 256 by 256, won and not yet won, from the coins of the game (src/ui/conquestNummi.ts).
// node scripts/steam-honours.mjs [folder]   needs Playwright with a browser; writes <API name>.jpg and <API name>_locked.jpg
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2] ?? join(root, 'docs/steam/honours')), tmp = mkdtempSync(join(tmpdir(), 'honours-'));
writeFileSync(join(tmp, 'a.mts'), `export { HONOURS, honourApi } from '${root}/src/engine/conquest/praemia'; export { nummus } from '${root}/src/ui/conquestNummi';`);
execFileSync(join(root, 'node_modules/.bin/rolldown'), [join(tmp, 'a.mts'), '--platform', 'node', '-o', join(tmp, 'a.mjs')], { stdio: 'ignore' });
const { HONOURS, honourApi, nummus } = await import(join(tmp, 'a.mjs')), { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
mkdirSync(out, { recursive: true }); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 256, height: 256 } });
for (const h of HONOURS) for (const on of [true, false]) { await p.setContent(`<body style="margin:0;background:${on ? '#f1ede4' : '#8d8a83'}"><div style="width:240px;height:240px;padding:8px">${nummus(h.id, on, true)}</div></body>`); await p.screenshot({ path: join(out, `${honourApi(h.id)}${on ? '' : '_locked'}.jpg`), type: 'jpeg', quality: 88 }); }
await b.close(); console.log(`${HONOURS.length * 2} pictures in ${out}`);
