// npm run photo -- ~/Downloads/picture.jpg [more.jpg ...] [--flyer]
// Resizes each picture, saves it in assets/img and prints the id to use in an event, article or chapter.
// --flyer marks posters and graphics, so listings prefer a real photograph when there is one.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const args = process.argv.slice(2); const flyer = args.includes('--flyer');
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) { console.error('Usage: npm run photo -- picture.jpg [more.jpg ...] [--flyer]'); process.exit(1); }
const index = new URL('./content/photos.json', import.meta.url);
const photos = JSON.parse(readFileSync(index));
for (const file of files) {
  const data = readFileSync(file);
  const id = createHash('sha1').update(data).digest('hex').slice(0, 12);
  const save = (w, h, q, suffix) => sharp(data).rotate().resize(w, h, { fit: 'inside', withoutEnlargement: true }).webp({ quality: q })
    .toFile(new URL(`./assets/img/${id}${suffix}.webp`, import.meta.url).pathname);
  const { width, height } = await save(1400, 1600, 78, '');
  await save(640, 900, 74, '-s');
  photos[id] = flyer ? [width, height, 1] : [width, height];
  console.log(`${id}  ${file}`);
}
writeFileSync(index, JSON.stringify(photos));
