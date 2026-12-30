// Checks the built site in dist/: every link and image resolves, every address from the old site still works,
// and every heading, menu item and button follows the same capitalization.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { titleCase } from './text.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url)); const OUT = join(ROOT, 'dist');
const BASE = (process.env.BASE || '').replace(/\/$/, '');
const problems = []; const pages = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p); } }(OUT));
const resolves = (p) => { const f = join(OUT, decodeURIComponent(p)); return existsSync(f) && (statSync(f).isFile() || existsSync(join(f, 'index.html'))); };

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

for (const file of pages) {
  const html = readFileSync(file, 'utf8'); const where = file.slice(OUT.length);
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  for (const m of html.matchAll(/srcset="([^"]*)"/g)) refs.push(...m[1].split(', ').map((s) => s.split(' ')[0]));
  for (const ref of refs) {
    if (!ref || /undefined|NaN/.test(ref)) { problems.push(`${where}: bad address "${ref}"`); continue; }
    if (!ref.startsWith('/')) continue;
    if (BASE && !ref.startsWith(`${BASE}/`)) { problems.push(`${where}: ${ref} ignores BASE`); continue; }
    const [path, hash] = ref.slice(BASE.length).replace(/\?[^#]*/, '').split('#');
    if (!resolves(path)) problems.push(`${where}: missing ${path}`);
    else if (hash && !readFileSync(join(OUT, path, 'index.html'), 'utf8').includes(`id="${hash}"`)) problems.push(`${where}: nothing on ${path} is called #${hash}`);
  }
  if (html.includes('http-equiv="refresh"')) continue;
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  if (/\{\{|\bundefined\b|\bNaN\b|\[object/.test(text)) problems.push(`${where}: leftover code in the text: ${text.match(/.{0,30}(\{\{|undefined|NaN|\[object).{0,40}/)?.[0]}`);
  if ((html.match(/<h1/g) || []).length !== 1) problems.push(`${where}: should have exactly one h1`);
  const labels = [...html.matchAll(/<(h[1-6]|title)\b[^>]*>([\s\S]*?)<\/\1>/g), ...html.matchAll(/<(a|button)\b[^>]*class="[^"]*\bbtn\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g), ...html.matchAll(/<(nav)\b[\s\S]*?>([\s\S]*?)<\/\1>/g).flatMap((m) => [...m[2].matchAll(/<(a)\b[^>]*>([^<]+)<\/\1>/g)])];
  for (const [, , inner] of labels) {
    const label = plain(inner);
    if (label !== titleCase(label)) problems.push(`${where}: "${label}" should be "${titleCase(label)}"`);
  }
  if (/<img(?![^>]*\balt=)/.test(html)) problems.push(`${where}: image without alt`);
}
for (const old of JSON.parse(readFileSync(join(ROOT, 'content/old-urls.json')))) if (!resolves(old)) problems.push(`old address no longer works: ${old}`);

console.log(`${pages.length} pages checked, ${problems.length} problems`);
for (const p of problems.slice(0, 60)) console.log(` - ${p}`);
process.exitCode = problems.length ? 1 : 0;
