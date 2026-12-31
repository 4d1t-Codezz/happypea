// Builds the static site: content/*.md + content/site.json -> dist/
// BASE=/some-folder npm run build   builds it to live under a sub-folder (e.g. a GitHub Pages preview).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, cpSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { titleCase, titleLabels, tidyTime, tidyWhen } from './text.mjs';
import { pea, pod, cassette, doodle } from './art.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const TODAY = new Date().toISOString().slice(0, 10);
const BASE = (process.env.BASE || '').replace(/\/$/, '');
// Where the site can be reached right now. Messages and social apps fetch the link picture from here, so on a preview it can't be the final domain.
const LIVE = (process.env.LIVE_URL || '').replace(/\/$/, '');
const site = JSON.parse(readFileSync(join(ROOT, 'content/site.json')));
const photos = JSON.parse(readFileSync(join(ROOT, 'content/photos.json')));
const quiz = JSON.parse(readFileSync(join(ROOT, 'content/metabolism-quiz.json')));
const socialIcons = JSON.parse(readFileSync(join(ROOT, 'content/social-icons.json')));

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isFile = (p) => /\.\w{2,5}$/.test(p);
const u = (p) => {
  if (/^(https?:|mailto:|#)/.test(p)) return p;
  const [path, hash] = p.split('#');
  return BASE + (path === '/' || isFile(path) || path.endsWith('/') ? path : `${path}/`) + (hash ? `#${hash}` : '');
};
const a = (href, label, cls = '') => {
  const ext = /^https?:/.test(href);
  return `<a${cls ? ` class="${cls}"` : ''} href="${esc(u(href))}"${ext ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
};
const img = (id, alt = '', { small = false, eager = false, sizes = '(max-width: 700px) 100vw, 50vw', cls = '' } = {}) => {
  if (id.startsWith('pea-')) return `<img src="${u(`/img/${id}.webp`)}" alt="${esc(alt)}" width="330" height="320"${cls ? ` class="${cls}"` : ''}>`;
  const [w, h] = photos[id];
  const smallW = Math.round(w * Math.min(1, 640 / w, 900 / h));
  const load = eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"';
  const set = small ? '' : ` srcset="${u(`/img/${id}-s.webp`)} ${smallW}w, ${u(`/img/${id}.webp`)} ${w}w" sizes="${sizes}"`;
  return `<img src="${u(`/img/${id}${small ? '-s' : ''}.webp`)}"${set} alt="${esc(alt)}" width="${w}" height="${h}"${load}${cls ? ` class="${cls}"` : ''}>`;
};
// photos.json marks flyers and other graphics with a third value of 1; covers prefer a real photograph.
const isPhoto = (id) => photos[id] && !photos[id][2];
const cover = (e) => e.photos?.find(isPhoto) || e.photos?.[0] || e.flyer;
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const fmt = (d) => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };
const tc = (s) => esc(titleCase(s)); // headings, titles and buttons
const HEART = '<svg class="btn__heart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15.5 1.5 11.6 1.5 7.2 1.5 3.9 4 1.5 7 1.5c2 0 3.9 1.1 5 3 1.1-1.9 3-3 5-3 3 0 5.5 2.4 5.5 5.7C22.5 11.6 19 15.5 12 21z"/></svg>';
const give = (href, label, cls = '') => a(href, HEART + label, `btn btn--give${cls}`); // Donate has a color no other button uses
const list = (arr) => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} and ${arr.at(-1)}`);

// ---------- load content ----------
const pages = new Map();
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.md')) {
      const [, fm, body] = readFileSync(p, 'utf8').match(/^---\n([\s\S]*?)---\n([\s\S]*)$/);
      const data = Object.fromEntries(fm.trim().split('\n').filter(Boolean).map((l) => {
        const i = l.indexOf(':'); const raw = l.slice(i + 1).trim();
        try { return [l.slice(0, i), JSON.parse(raw)]; } catch { return [l.slice(0, i), raw]; }
      }));
      const path = p.slice(join(ROOT, 'content').length, -3);
      pages.set(path, { path, body: body.trim(), ...data });
    }
  }
}(join(ROOT, 'content')));
const all = [...pages.values()];
const BLOG = '/health-in-teens-blog';
const articles = all.filter((p) => p.type === 'article');
const chapters = all.filter((p) => p.type === 'chapter');
const active = chapters.filter((c) => !c.archived);
const TOPICS = { 'mental-health': 'Mental Health', fitness: 'Fitness', nutrition: 'Nutrition', other: 'Everyday Life' };
const TONES = { 'mental-health': 'sky', fitness: 'butter', nutrition: 'green', other: 'blush' };
const topicOf = (p) => p.path.split('/')[2];
for (const p of all) p.title = titleCase(p.title);
for (const p of articles) p.topic = topicOf(p);

// ---------- events: PEA-wide ones plus every chapter's ----------
const short = (c) => c.title.replace(/ Chapter$/, '').replace('West University', 'West U');
const events = all.filter((p) => p.type === 'event' && !p.path.includes('30-day')).map((e) => ({ ...e, href: e.path }));
for (const x of JSON.parse(readFileSync(join(ROOT, 'content/extra-events.json')))) events.push(x);
for (const c of chapters) {
  // Listings run newest to oldest and often leave the year out, so carry it down the list.
  let prev = c.archived ? '2025-12-31' : TODAY;
  for (const e of c.events || []) {
    const m = `${e.title} ${e.when}`.match(new RegExp(`(${MONTHS.join('|')})\\s+(\\d+)(?:st|nd|rd|th)?,?\\s*(20\\d\\d)?`));
    if (!m) continue;
    const md = `${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    let y = m[3] ? Number(m[3]) : Number(prev.slice(0, 4));
    if (!m[3] && `${y}-${md}` > prev) y -= 1;
    const date = `${y}-${md}`; prev = date;
    e.date = date;
    const place = (e.when.split('@')[1] || '').trim();
    const title = e.title.replace(/:? ?\w+ \d+\w* [\d:]+ P\.M\..*$/, '').replace(/^\d\w+ in Summer Sports Series: |^Last in Summer Sports Series: /, '');
    const words = new Set(title.toLowerCase().match(/[a-z]{5,}/g) || []);
    const dupe = events.some((o) => Math.abs(new Date(o.date) - new Date(date)) < 5 * 864e5
      && (o.title.toLowerCase().match(/[a-z]{5,}/g) || []).some((w) => words.has(w) && !['chapter', 'event', 'bellaire', 'memorial', 'evening'].includes(w)));
    if (!dupe) events.push({ title: titleCase(title), date, place, photos: e.photos, chapter: short(c), href: c.path });
  }
}
events.sort((x, y) => (y.date > x.date ? 1 : -1));
const eventCount = Math.floor(events.length / 10) * 10;

// ---------- markdown ----------
marked.use({ gfm: true, breaks: false });
function render(md, title = '') {
  const chunks = md.split(/\n{2,}/); const out = [];
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i].trim(); let m;
    if ((m = c.match(/^!\[([^\]]*)\]\(\/img\/(\w+)\.webp\)$/))) {
      const set = [[m[2], m[1]]];
      while ((m = chunks[i + 1]?.trim().match(/^!\[([^\]]*)\]\(\/img\/(\w+)\.webp\)$/))) { set.push([m[2], m[1]]); i++; }
      const ok = set.filter(([id]) => photos[id]);
      if (ok.length === 1) out.push(`<figure class="figure">${img(ok[0][0], ok[0][1], { sizes: '(max-width: 760px) 100vw, 700px' })}</figure>`);
      else if (ok.length) out.push(gallery(ok.map(([id]) => id), title));
    } else if ((m = c.match(/^\{\{(post|imglink) (\w+) (\S+)\}\}$/))) {
      const group = [];
      do { group.push(m); m = chunks[i + 1]?.trim().match(/^\{\{(post|imglink) (\w+) (\S+)\}\}$/); if (m) i++; } while (m);
      out.push(`<div class="posts">${group.map(([, kind, id, href]) => {
        const label = /instagram\.com\/reel/.test(href) ? 'Watch on Instagram' : /instagram/.test(href) ? 'See It on Instagram' : /youtu/.test(href) ? 'Watch on YouTube' : kind === 'post' ? 'Watch the Video' : 'Open Link';
        return a(href, `${img(id, '', { small: true })}<span>${label}</span>`, 'post');
      }).join('')}</div>`);
    } else if ((m = c.match(/^\{\{youtube ([\w-]+)\}\}$/))) {
      out.push(`<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="${esc(title)} video" loading="lazy" allowfullscreen allow="encrypted-media; picture-in-picture"></iframe></div>`);
    } else if ((m = c.match(/^\{\{embed (\S+)\}\}$/))) {
      const form = /forms/.test(m[1]);
      out.push(`<div class="embed${form ? ' embed--form' : ''}"><iframe src="${esc(m[1])}" title="${esc(title)}" loading="lazy"></iframe></div><p>${a(m[1].replace(/\/(preview|embed)(\?.*)?$/, '/view').replace('?embedded=true', ''), form ? 'Open the Form in a New Tab' : 'Open in a New Tab')}</p>`);
    } else if ((m = c.match(/^\{\{opinionstage (\S+) (\S+)\}\}$/))) {
      out.push(`<div class="os_widget" data-path="/pea1/${m[1]}" data-of="pea1" data-opinionstage-widget="${m[2]}"></div><script async src="https://www.opinionstage.com/assets/loader.js"></script><noscript><p>This quiz needs JavaScript.</p></noscript>`);
    } else if ((m = c.match(/^\{\{button (\S+) (.+)\}\}$/))) {
      const group = [];
      do { group.push(a(m[1], tc(m[2]), 'btn btn--line')); m = chunks[i + 1]?.trim().match(/^\{\{button (\S+) (.+)\}\}$/); if (m) i++; } while (m);
      out.push(`<p class="btns">${group.join('')}</p>`);
    } else out.push(marked.parse(titleLabels(c).replace(/^(#{1,6}) (.+)$/gm, (_, h, t) => `${h} ${titleCase(t)}`)));
  }
  return out.join('\n')
    .replace(/(href|src)="(\/[^"]*)"/g, (_, k, p) => (BASE && p.startsWith(`${BASE}/`) ? `${k}="${p}"` : `${k}="${u(p)}"`))
    .replace(/<a href="(https?:[^"]+)">/g, '<a href="$1" target="_blank" rel="noopener">');
}
const gallery = (ids, label) => `<div class="gallery">${ids.filter((i) => photos[i]).map((id, n) => `<a href="${u(`/img/${id}.webp`)}" data-zoom style="--ar:${(photos[id][0] / photos[id][1]).toFixed(3)}">${img(id, `${label}, photo ${n + 1}`, { small: true })}</a>`).join('')}</div>`;

// ---------- layout ----------
const NAV = [
  ['/events', 'Events', [['/events#next', 'What’s Next'], ['/events#playlist', 'Playlist'], ['/events#past', 'Past Events'], ['/events/event-archive', 'Event Photos']]],
  ['/chapters', 'Chapters', [...active.map((c) => [c.path, short(c)]), ['/about-us/create-a-chapter', 'Start Your Own']]],
  [BLOG, 'Articles', [...Object.entries(TOPICS).map(([k, l]) => [`${BLOG}/${k}`, l]), [`${BLOG}/nutrition/recipes`, 'Recipes'], ['/educational-videos', 'Videos'], ['/interactive', 'Quizzes'], ['/Weekly-Newsletter', 'Newsletter']]],
  ['/understanding-your-teen-101', 'For Parents', [['/understanding-your-teen-101#brochures', 'Brochures'], ['/understanding-your-teen-101#panels', 'Panels'], [site.forum, 'Online Forum'], [site.lingo, 'Teen Lingo Dictionary']]],
  ['/about-us', 'About Us', [['/about-us#founders', 'Why We Started'], ['/about-us#team', 'Our Team'], ['/our-journey', 'Our Journey'], ['/about-us/past-collaborations', 'Collaborations'], ['/corporate-sponsors', 'Sponsors'], ['/pea-products', 'Shop']]],
];
// Each part of the site has its own paper color at the top of the page.
const toneOf = (path) => {
  const [, part, topic] = path.split('/');
  if (part === 'health-in-teens-blog') return TONES[topic] || 'sky';
  return { events: 'butter', chapters: 'green', 'about-us': 'blush', 'our-journey': 'blush', 'pea-products': 'green', interactive: 'butter', 'educational-videos': 'sky', 'Weekly-Newsletter': 'green' }[part] || 'butter';
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${socialIcons[name.toLowerCase()]}"/></svg>`;
const version = createHash('sha1').update(readFileSync(join(ROOT, 'src/styles.css'))).update(readFileSync(join(ROOT, 'src/art.css'))).update(readFileSync(join(ROOT, 'src/main.js'))).digest('hex').slice(0, 8);
const written = new Map();
function page(path, { title: rawTitle, desc = '', body, image = '39dd3db7f90a', cls = '', noindex = false, type = 'website', ld }) {
  const title = titleCase(rawTitle);
  const full = path === '/' ? `PEA | ${title}` : `${title} | PEA`;
  const canonical = site.url + (path === '/' ? '/' : path);
  const here = (href) => (path === href || path.startsWith(`${href}/`) ? ' aria-current="page"' : '');
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
${desc ? `<meta name="description" content="${esc(desc)}">\n` : ''}<link rel="canonical" href="${canonical}">
${noindex || BASE ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(path === '/' ? 'PEA | A Student-Run Nonprofit for Teens in Houston' : full)}">
${desc ? `<meta property="og:description" content="${esc(desc)}">\n` : ''}<meta property="og:url" content="${LIVE ? canonical.replace(site.url, LIVE) : canonical}">
<meta property="og:image" content="${LIVE || site.url}/${path === '/' ? 'share.jpg' : `img/${image}.webp`}">${path === '/' ? '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="PEA members lying on a picnic blanket, spelling out P, E and A, next to a crocheted pea on a pea plant">' : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#123524">
<link rel="icon" href="${u('/favicon.png')}" type="image/png">
<link rel="preload" href="${u('/fonts/young-serif-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/styles.css')}?v=${version}">
<script src="${u('/main.js')}?v=${version}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` : ''}</head>
<body class="tone-${toneOf(path)}${cls ? ` ${cls}` : ''}">
<a class="skip" href="#main">Skip to Content</a>
<header class="nav">
  <div class="wrap nav__in">
    <a class="brand" href="${u('/')}"><img src="${u('/logo.webp')}" alt="" width="48" height="48"><span>PEA<small>Personal Effectiveness Association</small></span></a>
    <button class="nav__toggle" aria-expanded="false" aria-controls="menu"><span>Menu</span></button>
    <nav id="menu" class="nav__links" aria-label="Main">
      <ul>${NAV.map(([h, l, sub], i) => `
        <li class="nav__item"><a href="${u(h)}"${here(h)}>${l}</a><button class="nav__more" aria-expanded="false" aria-controls="sub-${i}" aria-label="More in ${l}"></button>
          <ul class="drop" id="sub-${i}">${sub.map(([to, name]) => `<li>${a(to, name)}</li>`).join('')}</ul></li>`).join('')}
      </ul>
      <a class="btn btn--ghost btn--sm" href="${u('/about-us/contact-us')}">Join PEA</a>
    </nav>
    ${give('/donate-now', 'Donate', ' btn--sm nav__give')}
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="foot sheet">
  <div class="wrap">
    ${path === '/' ? '' : `<div class="foot__social"><p class="hand">Follow Along</p><ul>${Object.entries(site.social).map(([l, h]) => `<li>${a(h, `${icon(l)}<span>${l}</span>`)}</li>`).join('')}</ul></div>`}
    <p class="foot__help"><strong>Need to talk to someone right now?</strong> In the US you can call or text <a href="tel:988">988</a> at any hour. It's free and confidential. PEA is run by students, not medical professionals.</p>
    <div class="foot__grid">
      <div>
        <p class="foot__name">PEA</p>
        <p>The Personal Effectiveness Association is a student-run 501(c)(3) nonprofit, co-founded by Siena Bush and Mahika Joshi.</p>
        <p><a href="mailto:info@happypea.org">info@happypea.org</a></p>
      </div>
      <ul>${[['/events', 'Events'], ['/events/event-archive', 'Event Photos'], ['/chapters', 'Chapters'], ['/about-us/create-a-chapter', 'Start a Chapter'], ['/about-us/contact-us', 'Join the Team']].map(([h, l]) => `<li>${a(h, l)}</li>`).join('')}</ul>
      <ul>${[[BLOG, 'Articles'], [`${BLOG}/nutrition/recipes`, 'Recipes'], ['/educational-videos', 'Videos'], ['/interactive', 'Quizzes'], ['/Weekly-Newsletter', 'Newsletter'], ['/understanding-your-teen-101', 'For Parents']].map(([h, l]) => `<li>${a(h, l)}</li>`).join('')}</ul>
      <ul>${[['/about-us', 'About Us'], ['/our-journey', 'Our Journey'], ['/about-us/past-collaborations', 'Collaborations'], ['/corporate-sponsors', 'Sponsors'], ['/pea-products', 'Shop'], ['/donate-now', 'Donate']].map(([h, l]) => `<li>${a(h, l)}</li>`).join('')}</ul>
    </div>
    <p class="foot__legal">© 2023–${TODAY.slice(0, 4)} PEA. ${a('/about-us/terms-and-conditions', 'Terms')} ${a('/about-us/privacy-policy', 'Privacy')} ${a('/about-us/consumer-health-data-privacy-policy', 'Health Data Privacy')} ${a(site.waiver, 'Waiver')}</p>
  </div>
</footer>
</body>
</html>
`;
  write(path === '/404' ? '/404.html' : `${path === '/' ? '' : path}/index.html`, html);
  written.set(path, { title, noindex });
}
function write(file, data) { const f = join(OUT, file); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); }
const redirect = (from, to) => { write(`${from}/index.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex"><link rel="canonical" href="${site.url}${to}"><meta http-equiv="refresh" content="0;url=${u(to)}"><a href="${u(to)}">This page has moved</a></html>`); };
const head = (title, intro = '', crumb = '', extra = '') => `<header class="top"><div class="wrap">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${title}</h1>${intro ? `<p class="top__intro">${intro}</p>` : ''}${extra}</div></header>`;

// ---------- shared pieces ----------
const card = (p, tag = 'h3') => `<article class="card" data-topic="${p.topic}" data-find="${esc(`${p.title} ${p.author || ''} ${p.summary || ''}`.toLowerCase())}">
  <a href="${u(p.path)}">${p.image ? `<span class="card__img">${img(p.image, '', { small: true })}</span>` : '<span class="card__img card__img--none"></span>'}
  <${tag}>${esc(p.title)}</${tag}></a>
  <p><span class="tag tag--${TONES[p.topic]}">${TOPICS[p.topic]}</span>${p.author ? `By ${esc(p.author)}` : ''}</p>
</article>`;
const join_ = (title, text) => `<section class="join band">
  <div class="join__bg">${img('2d2e00639d9c', '', { sizes: '100vw' })}</div>
  <div class="wrap"><h2>${title}</h2><p>${text}</p><p class="btns">${a(site.joinForm, 'Fill Out the Join Form', 'btn btn--pod')}${a('/chapters', 'Find a Chapter', 'btn btn--ghost')}</p></div>
</section>`;
// Pen marks around a heading: a wavy underline, or a doodle beside it.
const scrawl = (text) => `<span class="scrawl">${text}${doodle('squiggle')}</span>`;
// A small paper tab that sticks up from the next section, so you can see what's coming before you reach it.
const tab = (label, at) => `<span class="tab" style="--at:${at}" aria-hidden="true">${tc(label)}</span>`;
const polaroid = (id, alt, caption = '', opts = {}) => `<figure class="pola">${img(id, alt, opts)}${caption ? `<figcaption>${tc(caption)}</figcaption>` : ''}</figure>`;
const INKS = ['pea', 'rust', 'slate', 'ochre', 'plum'];
const inkOf = (chapter) => (chapter ? INKS[chapters.findIndex((c) => short(c) === chapter) % INKS.length] : 'deep');
const eventTile = (e, photo = cover(e)) => `<li class="snap" data-topic="${esc(e.chapter || 'pea')}" data-find="${esc(`${e.title} ${e.chapter || ''} ${e.place || ''} ${fmt(e.date)}`.toLowerCase())}"><a href="${u(e.href || '/events/event-archive')}">
  <span class="snap__img${photo ? '' : ' snap__img--none'}">${photo ? img(photo, '', { sizes: '(max-width: 700px) 100vw, 380px' }) : doodle('ball')}</span>
  <h3>${esc(e.title)}</h3><span class="label label--${inkOf(e.chapter)}">${e.chapter ? `${esc(e.chapter)} Chapter` : 'All of PEA'}</span><time datetime="${e.date}">${fmt(e.date)}</time></a></li>`;
const chapterTile = (c) => {
  const photo = c.cover || c.events?.flatMap((e) => e.photos).find(isPhoto);
  return `<li class="snap snap--chapter"><a href="${u(c.path)}">
  <span class="snap__img${photo ? '' : ' snap__img--badge'}">${photo ? img(photo, '', { sizes: '(max-width: 700px) 100vw, 380px' }) : ''}${img(c.badge, '', { small: true, cls: 'snap__badge' })}</span>
  <h3>${esc(short(c))}</h3><span class="snap__place">${esc(c.place.replace('University of Texas at Austin; ', ''))}</span><span class="snap__who">Led by ${esc(c.leaders)}</span></a></li>`;
};
const socials = () => `<ul class="socials">${Object.entries({
  Instagram: ['@happypea.official', 'New events get posted here.'],
  YouTube: ['@pea.exercisetherapy', 'Short videos, filmed by students.'],
  Spotify: ['PEA on Spotify', 'Playlists for runs and workouts.'],
  Facebook: ['pea.exercisetherapy', 'Find us on Facebook.'],
  LinkedIn: ['Personal Effectiveness Association', 'The grown-up version of us.'],
}).map(([l, [handle, line]]) => `<li>${a(site.social[l], `${icon(l)}<b>${l}</b><span>${handle}</span><small>${line}</small>`)}</li>`).join('')}</ul>`;

// ---------- home ----------
function home() {
  // Each photo listed in site.json links to the event it was taken at.
  const recent = site.homePhotos.map((id) => {
    const e = events.find((x) => x.photos?.includes(id));
    if (!e) throw new Error(`homePhotos: no event contains the photo ${id}`);
    return { ...e, photo: id };
  });
  const next = site.nextEvent && new Date(`${site.nextEvent.date}T23:59:59-06:00`) > new Date() ? site.nextEvent : null;
  const shell = pod();
  return `<section class="hero">
  <div class="hero__bg"><img src="${u('/hero.webp')}" srcset="${u('/hero-s.webp')} 900w, ${u('/hero.webp')} 2400w" sizes="100vw" alt="Four PEA members stretching on yoga mats under a live oak in a Houston park" width="2400" height="1799" fetchpriority="high"><template>${site.heroPhotos.map((p) => img(p.id, p.alt, { sizes: '100vw' })).join('')}</template></div>
  <div class="glass" data-lines role="group" aria-label="Choose a photo" hidden></div>
  <div class="wrap hero__in">
    <h1>Runs, Yoga and Real Talk for <span class="nb">Stressed-Out</span> Teens</h1>
    <p>PEA is a student-run nonprofit that started in Houston. We get outside, move around, then sit down together and talk about how we're actually doing.</p>
    <p class="btns">${give('/donate-now', 'Donate', ' btn--big')}${a('/about-us/contact-us', 'Join PEA', 'btn btn--ghost btn--big')}${a('/events', 'See Our Events', 'more')}</p>
  </div>
</section>
${next ? `<section class="next" data-until="${next.date}"><div class="wrap"><p><strong>Next Event: ${tc(next.title)}</strong> ${fmt(next.date)}${next.time ? `, ${esc(tidyTime(next.time))}` : ''}, ${esc(next.place)}</p>${next.link ? a(next.link, 'Details', 'btn btn--pod btn--sm') : ''}</div></section>` : ''}
<section class="moods sheet" aria-labelledby="moods-t">
  <div class="wrap">
    <div class="moods__head"><h2 id="moods-t">Which Pea Are You ${scrawl('Today?')}</h2>
    <p class="lead">Pick a pea and we'll find you something to read. Every article is written by a student.</p></div>
    <div class="podrow">${shell.back}<p class="hand poke" aria-hidden="true">${doodle('arrow')}Go On, Poke One</p>
      <div class="moods__row" role="group" aria-label="Moods">
        ${site.moods.map((m, i) => `<button class="mood" data-mood="${m.id}" aria-pressed="${i === 0}" aria-controls="mood-${m.id}">${pea(m.id, u(`/img/mood-${m.id}.webp`))}<span>${m.name}</span></button>`).join('\n        ')}
      </div>${shell.front}
    </div>
    ${site.moods.map((m, i) => `<div class="mood__panel" id="mood-${m.id}"${i ? ' hidden' : ''}>
      <p class="mood__line">${m.line}${m.crisis ? ' You can also call or text <a href="tel:988">988</a> any time, for free.' : ''}</p>
      <ul aria-live="polite">${m.reads.map((r, n) => { const p = pages.get(r); return `<li${n > 2 ? ' hidden' : ''}><a href="${u(r)}"><span class="mood__img">${p.image ? img(p.image, '', { small: true }) : ''}</span><span><b>${esc(p.title)}</b><small>By ${esc(p.author || 'PEA')}</small></span></a></li>`; }).join('')}</ul>
      <button class="mood__swap" data-swap hidden>Show Me Different Ones</button>
    </div>`).join('\n    ')}
    <div class="shelf"><h3>Written by Students, for Students</h3><ul>${Object.entries(TOPICS).map(([k, l]) => `<li>${a(`${BLOG}/${k}`, `${l} <span>${articles.filter((p) => p.topic === k).length}</span>`, `tag tag--${TONES[k]}`)}</li>`).join('')}</ul>${a(BLOG, `All ${articles.length} Articles`, 'more')}</div>
  </div>
</section>
<section class="what sheet" aria-labelledby="what-t">
  ${tab('what we do', '64%')}
  <div class="wrap what__grid">
    <div class="pile">${polaroid('d4e4fd014b7d', 'PEA members sitting in a circle on the grass with the Houston skyline behind them', 'The Talking Part', { sizes: '(max-width: 900px) 100vw, 50vw' })}${polaroid('1ed3d54c1b98', 'PEA members stretching their arms on yoga mats in a park', 'The Moving Part', { sizes: '(max-width: 900px) 50vw, 25vw' })}</div>
    <div class="notepad">
      <h2 id="what-t">What a PEA Event Is Like</h2>
      <p>We meet at a park and do something active. It might be a run, yoga, pickup basketball or capture the flag. You don't need experience and you don't need to be good at it.</p>
      <p>Afterward we sit in a circle and talk about school, stress and whatever else is on your mind. You can talk or just listen.</p>
      ${a('/about-us', 'Why We Started PEA', 'more')}
    </div>
  </div>
  <dl class="wrap stats">
    <div><dt>Students in Our Chapters</dt><dd>${site.students}</dd></div>
    <div><dt>Events Since September 2023</dt><dd>${eventCount}+</dd></div>
    <div><dt>Articles and Recipes by Students</dt><dd>${articles.length}</dd></div>
    <div><dt>Active Chapters in Texas</dt><dd>${active.length}</dd></div>
  </dl>
</section>
<section class="recent sheet" aria-labelledby="recent-t">
  ${tab('our events', '14%')}
  <div class="wrap">
    <div class="split"><h2 id="recent-t" class="starred">${doodle('star')}From Our Events</h2>${a('/events', 'All Events', 'more')}</div>
    <ul class="snaps">${recent.map((e) => eventTile(e, e.photo)).join('')}</ul>
  </div>
</section>
<section class="chap sheet" aria-labelledby="chap-t">
  ${tab('chapters', '70%')}
  <div class="wrap">
    <div class="chap__head"><h2 id="chap-t">Find ${scrawl('Your Chapter')}</h2>
    <p class="lead">Each chapter plans its own events and is led by students who live or study there.</p></div>
    <ul class="snaps">${active.map(chapterTile).join('')}
      <li class="snap snap--start"><a href="${u('/about-us/create-a-chapter')}">${doodle('sprout')}<h3>Start Your Own</h3><span>Nothing near you? Open a PEA chapter at your school or in your neighborhood.</span><b>See How</b></a></li></ul>
  </div>
</section>
<section class="parents band" aria-labelledby="par-t">
  <div class="parents__bg">${img('29e8c03afad6', '', { sizes: '100vw' })}</div>
  <div class="wrap">
    <h2 id="par-t">Parents and Teachers, This One's for You</h2>
    <p>Understanding Your Teen 101 puts a panel of teenagers in front of the adults in their lives. There are free brochures, a moderated forum and a teen lingo dictionary too.</p>
    <p class="btns">${a('/understanding-your-teen-101', 'See the Program', 'btn btn--pod')}</p>
  </div>
</section>
<section class="why sheet" aria-labelledby="why-t">
  ${tab('our story', '20%')}
  <div class="wrap">
    <h2 id="why-t" class="starred">${doodle('heart')}Why Siena and Mahika Started PEA</h2>
    <div class="why__grid">${site.founders.map((f) => `<figure>${img(f.photo, `Portrait of ${f.name}`, { small: true })}<blockquote>${esc(f.quote)}</blockquote><figcaption><b>${f.name}</b>, Co-Founder</figcaption></figure>`).join('')}</div>
    ${a('/about-us', 'Read Both of Their Stories', 'more')}
  </div>
</section>
<section class="social sheet" aria-labelledby="soc-t">
  ${tab('say hi', '76%')}
  <div class="wrap">
    <h2 id="soc-t">${scrawl('Follow Along')}</h2>
    ${socials()}
  </div>
</section>
<section class="press sheet" aria-labelledby="press-t">
  ${tab('in the news', '32%')}
  <div class="wrap">
    <h2 id="press-t">In the News</h2>
    <ul class="clips">${site.press.map((p) => `<li>${a(p.url, `<small>${p.name}</small><b>${tc(p.title)}</b><span>${p.date}</span>`)}</li>`).join('')}</ul>
    <h2 class="press__by">Supported By</h2><ul class="logos">${site.sponsors.map((s) => `<li>${s.logo ? img(s.logo, s.name, { small: true }) : s.name}</li>`).join('')}</ul>
  </div>
</section>
<section class="givehome sheet" aria-labelledby="give-t">
  ${tab('Help Out', '64%')}
  <div class="wrap givehome__grid">
    <div><h2 id="give-t">Help More Teens ${scrawl('Find Their People')}</h2>
    <p>Donations pay for events, make them more varied, and help us reach teens who haven't heard of PEA yet.</p>
    <p class="btns">${give(site.donate, 'Donate on Givebutter', ' btn--big')}${a('/donate-now', 'Where It Goes', 'more')}</p></div>
    <figure aria-hidden="true"><img src="${u('/img/mood-happy.webp')}" alt="" width="433" height="440" loading="lazy"><figcaption class="hand">Thank You!</figcaption></figure>
  </div>
</section>
${join_('Come Hang Out with Us', 'Come to an event, write for the blog, edit videos or help run a chapter. One short form covers all of it.')}`;
}

// ---------- write everything ----------
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
for (const d of ['img', 'fonts']) cpSync(join(ROOT, 'assets', d), join(OUT, d), { recursive: true });
for (const f of readdirSync(join(ROOT, 'assets/root'))) cpSync(join(ROOT, 'assets/root', f), join(OUT, f));
cpSync(join(ROOT, 'src/main.js'), join(OUT, 'main.js'));
write('/styles.css', ['styles.css', 'art.css'].map((f) => readFileSync(join(ROOT, 'src', f), 'utf8')).join('\n'));

page('/', {
  title: 'Runs, Yoga and Real Talk for Teens in Houston', desc: `PEA is a student-run nonprofit that helps teens handle stress through exercise and honest conversation. ${active.length} chapters, ${eventCount}+ events and ${articles.length} articles by students.`,
  cls: 'home over', body: home(),
  ld: { '@context': 'https://schema.org', '@type': 'NGO', name: 'Personal Effectiveness Association', alternateName: 'PEA', url: site.url, logo: `${site.url}/logo.webp`, email: 'info@happypea.org', nonprofitStatus: 'Nonprofit501c3', foundingDate: '2023-08-23', founder: site.founders.map((f) => ({ '@type': 'Person', name: f.name })), sameAs: Object.values(site.social) },
});

// Search box and filter chips; main.js applies them to the [data-cards] list that follows.
const finder = ({ label, hint, chips, count, noun }) => `<div class="finder" data-finder><label for="q">${label}</label><input id="q" type="search" placeholder="${esc(hint)}" autocomplete="off">
<div class="chips" role="group" aria-label="Filter"><button aria-pressed="true" data-chip="">All</button>${chips.map(([k, l]) => `<button aria-pressed="false" data-chip="${esc(k)}">${esc(l)}</button>`).join('')}</div><p class="finder__n" aria-live="polite"><span>${count}</span> ${noun}</p></div>`;
const finderEnd = '<p class="none" hidden>Nothing matches that. Try a shorter word.</p><p class="btns btns--c"><button class="btn btn--line" data-more hidden>Show More</button></p>';

// Events
{
  const collage = site.eventCollage.map((id) => {
    const e = events.find((x) => x.photos?.includes(id));
    if (!e) throw new Error(`eventCollage: no event contains the photo ${id}`);
    return polaroid(id, `PEA members at ${e.title}`, e.title.split(/[:!]/)[0].replace(/ (Event|Fundraiser)$/, ''), { eager: true, sizes: '(max-width: 900px) 60vw, 240px' });
  });
  const next = site.nextEvent && new Date(`${site.nextEvent.date}T23:59:59-06:00`) > new Date() ? site.nextEvent : null;
  const held = [...new Set(events.map((e) => e.chapter).filter(Boolean))].sort();
  page('/events', {
    title: 'Events', desc: 'What PEA has coming up, our workout playlist, and every event since September 2023.', image: 'd082f225174d',
    body: `${head('Events', 'Runs, yoga, pickup games, and a good talk afterward.', '', `<div class="collage" tabindex="0" role="group" aria-label="Photos from our events">${collage.join('')}</div>`)}
<section class="wrap upnext" id="next"><h2>What's Next</h2>
${next ? `<div class="ticket" data-until="${next.date}"><div><h3>${tc(next.title)}</h3><p>${fmt(next.date)}${next.time ? `, ${esc(tidyTime(next.time))}` : ''}<br>${esc(next.place)}</p></div>${next.link ? a(next.link, 'Details', 'btn btn--pod') : ''}</div>` : ''}
<ul class="stickies"><li><h3>Watch Our Instagram</h3><p>New events get posted on ${a(site.social.Instagram, '@happypea.official')}.</p></li><li><h3>Ask Your Chapter</h3><p>Every chapter plans its own. ${a('/chapters', 'Find the one closest to you')}.</p></li><li><h3>Get the Emails</h3><p>Fill out ${a(site.joinForm, 'the join form')} to get on our email list.</p></li></ul></section>
<section class="mix sheet" id="playlist"><div class="wrap mix__grid"><a class="mix__tape" href="https://open.spotify.com/playlist/3ScNfInWmcetNI8u41sHdH" target="_blank" rel="noopener">${cassette()}</a><div><h2>The PEA ${scrawl('Playlist')}</h2><p>Our workout playlist lives on Spotify. Put it on for your next run, or add a song you want to hear at the next event.</p><p class="btns">${a('https://open.spotify.com/playlist/3ScNfInWmcetNI8u41sHdH', 'Listen on Spotify', 'btn btn--pea')}</p></div></div></section>
<section class="past-events sheet" id="past"><div class="wrap"><div class="split"><h2>What We've Done So Far</h2>${a('/events/event-archive', 'Browse All the Photos', 'more')}</div>
${finder({ label: 'Search Events', hint: 'Try "yoga" or "soccer"', chips: [['pea', 'All of PEA'], ...held.map((c) => [c, c])], count: events.length, noun: 'events' })}
<ul class="snaps" data-cards data-step="12">${events.map((e) => eventTile(e)).join('')}</ul>${finderEnd}</div></section>
${join_('Come to the Next One', 'Tell us where you are and we will let you know what is coming up.')}`,
  });
  const withPhotos = events.filter((e) => !e.chapter && e.photos?.length);
  page('/events/event-archive', {
    title: 'Event Photos', desc: 'Photos from PEA events across Houston.', image: 'd4e4fd014b7d',
    body: `${head('Event Photos', `${withPhotos.reduce((n, e) => n + e.photos.length, 0)} photos from ${withPhotos.length} events. Chapter photos are on each ${a('/chapters', 'chapter page')}.`, a('/events', 'Events'))}
<div class="wrap archive">${withPhotos.map((e) => `<section><h2>${e.href ? a(e.href, esc(e.title)) : esc(e.title)}</h2><p>${fmt(e.date)}</p>${gallery(e.photos, `${e.title}, ${fmt(e.date)}`)}</section>`).join('\n')}</div>`,
  });
  for (const e of all.filter((p) => p.type === 'event')) {
    const facts = [['Date', e.date && fmt(e.date)], ['Time', e.time && esc(tidyTime(e.time))], ['Place', e.place && a(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.place)}`, esc(e.place))]].filter(([, v]) => v);
    page(e.path, {
      title: e.title, desc: `${e.title}, a PEA event${e.date ? ` on ${fmt(e.date)}` : ''}${e.place ? ` at ${e.place}` : ''}.`, image: cover(e) || undefined,
      body: `${head(esc(e.title), '', a('/events', 'Events'))}
<div class="wrap event">
  <div class="event__main"><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="prose">${e.date && e.date < TODAY ? '<p class="past">This event has already happened.</p>' : ''}${render(e.body, e.title)}</div></div>
  ${e.flyer ? `<figure class="event__flyer">${img(e.flyer, `Flyer for ${e.title}`, { sizes: '(max-width: 900px) 100vw, 420px' })}</figure>` : ''}
</div>
${e.photos?.length ? `<section class="wrap event__photos"><h2>Photos</h2>${gallery(e.photos, e.title)}</section>` : ''}`,
    });
  }
}

// Chapters
const whenLine = (e) => {
  const { time, place, note } = tidyWhen(e.when);
  if (!e.date) return e.when;
  return `${note ? `${note} to ` : ''}${fmt(e.date)}${time ? `, ${time}` : ''}${place ? ` at ${place}` : ''}`;
};
page('/chapters', {
  title: 'Chapters', desc: `PEA has ${active.length} active chapters: ${list(active.map(short))}.`, image: '04571c9c0bd6',
  body: `${head('Chapters', 'Every chapter is run by students. Pick the closest one to see its events and get in touch.')}
<div class="wrap chpage"><ul class="snaps snaps--chapters">${active.map(chapterTile).join('')}</ul></div>
<section class="start sheet"><div class="wrap start__grid"><div><p class="hand">No Chapter Near You?</p><h2>Start Your Own</h2><p>You can open a PEA chapter at your school or in your city, and plan events for the people around you.</p>
<ol><li>Fill out the chapter application</li><li>Complete the waiver</li><li>Ask an adult to be your reference</li><li>Email it all to us</li></ol>
<p class="btns">${a('/about-us/create-a-chapter', 'Start a Chapter', 'btn btn--pod btn--big')}</p></div>${polaroid('14dec9417c55', 'Two teams playing tug of war at PEA’s Spooky Field Day in Levy Park', 'Spooky Field Day', { sizes: '(max-width: 900px) 100vw, 50vw' })}</div></section>
<section class="pastch sheet"><div class="wrap"><h2>Past Chapters</h2><p>These chapters aren't running right now, but their photos and event history are still here.</p><ul class="plain">${chapters.filter((c) => c.archived).map((c) => `<li>${a(c.path, `<b>${esc(short(c))}</b> ${esc(c.place)}`)}</li>`).join('')}</ul></div></section>`,
});
redirect('/chapters/archived-chapters', '/chapters');
for (const c of chapters) {
  page(c.path, {
    title: c.title, desc: `${c.title} of PEA in ${c.place}, led by ${c.leaders}.`, image: c.events?.flatMap((e) => e.photos).find(isPhoto) || '04571c9c0bd6',
    body: `${head(`${img(c.badge, '', { small: true, cls: 'top__badge' })}${esc(c.title)}`, `${esc(c.place)}. Led by ${esc(c.leaders)}.`, a('/chapters', 'Chapters'))}
<div class="wrap chapter">
  ${c.archived ? '<p class="past">This chapter isn’t active right now.</p>' : `<p class="btns">${a(`mailto:${c.email}`, 'Email the Chapter', 'btn btn--pea')}${c.instagram ? a(`https://www.instagram.com/${c.instagram}/`, 'Instagram', 'btn btn--line') : ''}${c.groupme ? a(c.groupme, 'Join the GroupMe', 'btn btn--line') : ''}</p>`}
  <div class="chapter__about"><div class="prose">${render(c.body)}</div>${c.portraits?.length ? `<div class="portraits">${c.portraits.slice(0, 3).map((i) => img(i, `${short(c)} chapter leader`, { small: true })).join('')}</div>` : ''}</div>
  ${c.events?.length ? `<h2>What We've Done</h2>${c.events.map((e) => `<section class="chev"><h3>${tc(e.title)}</h3><p>${esc(whenLine(e))}</p>${e.text ? `<p>${esc(e.text)}</p>` : ''}${e.photos.length ? gallery(e.photos, `${e.title}, ${short(c)} chapter`) : ''}</section>`).join('')}` : `<h2>Events</h2><p>No events posted yet. ${c.instagram ? `Follow ${a(`https://www.instagram.com/${c.instagram}/`, 'the chapter on Instagram')} for the first one.` : ''}</p>`}
</div>`,
  });
}

// Articles
// Default order: mix the topics, and put articles with a real photograph ahead of diagrams and clip art.
const mixed = (arr) => {
  const rank = (p) => (!p.image ? 2 : isPhoto(p.image) ? 0 : 1);
  const rows = Object.keys(TOPICS).flatMap((t) => arr.filter((p) => p.topic === t).sort((x, y) => rank(x) - rank(y)).map((p, i) => [rank(p), i, p]));
  return rows.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]);
};
page(BLOG, {
  title: 'Articles by Students', desc: `${articles.length} articles and recipes about mental health, fitness and nutrition, written by teens for teens.`, image: 'd082f225174d',
  body: `${head('Articles', `${articles.length} pieces on mental health, fitness, food and getting through school, all written by students.`)}
<div class="wrap">${finder({ label: 'Search Articles', hint: 'Try "sleep" or "exams"', chips: Object.entries(TOPICS), count: articles.length, noun: 'articles' })}<div class="cards" data-cards>${mixed(articles).map((p) => card(p, 'h2')).join('')}</div>${finderEnd}
<p class="note">We're students, not medical professionals. These articles are for learning and aren't medical, psychological or nutritional advice.</p></div>`,
});
const crumbs = (path) => {
  const parts = path.split('/').slice(2, -1); let cur = BLOG; const out = [a(BLOG, 'Articles')];
  for (const s of parts) { cur += `/${s}`; const t = pages.get(cur); if (t) out.push(a(cur, esc(TOPICS[s] || t.title))); }
  return out.join('<span aria-hidden="true">/</span>');
};
for (const t of all.filter((p) => p.type === 'topic' && p.path !== BLOG)) {
  const under = articles.filter((p) => p.path.startsWith(`${t.path}/`));
  const subs = all.filter((p) => p.type === 'topic' && p.path.startsWith(`${t.path}/`) && p.path.split('/').length === t.path.split('/').length + 1);
  const name = TOPICS[t.path.split('/').pop()] || t.title;
  page(t.path, {
    title: name, desc: `${under.length} articles on ${name.toLowerCase()}, written by PEA's student writers.`, image: under.find((p) => p.image)?.image,
    body: `${head(esc(name), `${under.length} ${/recipes/.test(t.path) ? 'recipes' : 'articles'} by students.`, crumbs(t.path))}
<div class="wrap">${subs.length ? `<ul class="topics topics--in">${subs.map((s) => `<li><a href="${u(s.path)}">${esc(s.title)}<span>${articles.filter((p) => p.path.startsWith(`${s.path}/`)).length}</span></a></li>`).join('')}</ul>` : ''}<div class="cards">${under.map((p) => card(p, 'h2')).join('')}</div></div>`,
  });
}
for (const p of articles) {
  const parent = p.path.slice(0, p.path.lastIndexOf('/'));
  const near = articles.filter((x) => x !== p && x.path.startsWith(`${parent}/`));
  const pool = [...near, ...articles.filter((x) => x !== p && x.topic === p.topic && !near.includes(x))];
  const at = articles.indexOf(p) % Math.max(1, near.length); // rotate so neighbours don't all recommend the same three
  const more = [...near.slice(at), ...near.slice(0, at), ...pool.slice(near.length)].filter((x) => x.image).slice(0, 3);
  const recipe = p.path.includes('/recipes/');
  const mins = Math.max(1, Math.round(p.body.split(/\s+/).length / 220));
  page(p.path, {
    title: p.title, desc: p.summary || `${p.title}, by PEA's student writers.`, image: p.image, type: 'article',
    ld: { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, ...(p.author ? { author: { '@type': 'Person', name: p.author } } : {}), ...(p.image ? { image: `${site.url}/img/${p.image}.webp` } : {}), publisher: { '@type': 'Organization', name: 'Personal Effectiveness Association' } },
    body: `<article class="art"><header class="art__top"><div class="wrap art__head"><p class="crumb">${crumbs(p.path)}</p><h1>${esc(p.title)}</h1><p class="art__by">${p.author ? `By ${esc(p.author)}` : 'By PEA’s Student Writers'}${recipe ? '' : `<span>${mins} Min Read</span>`}</p></div></header>
${p.image && !p.body.includes(p.image) ? `<figure class="wrap art__photo">${img(p.image, '', { eager: true, sizes: '(max-width: 760px) 100vw, 720px' })}</figure>` : ''}
<div class="prose prose--art">${render(p.body, p.title)}</div>
<p class="note note--art">PEA's writers are students, not medical professionals. This is for learning, not medical advice.${p.topic === 'mental-health' ? ' If you need support right now, call or text <a href="tel:988">988</a>.' : ''}</p></article>
<section class="wrap related"><h2>Keep Reading</h2><div class="cards cards--3">${more.map((x) => card(x)).join('')}</div></section>`,
  });
}

// For parents
{
  const sheet = (id, alt) => `<div class="leaflet__sheet" tabindex="0" role="group" aria-label="${esc(alt)}"><a href="${u(`/img/${id}.webp`)}" data-zoom>${img(id, alt, { sizes: '(max-width: 700px) 270vw, 1130px' })}</a></div>`;
  const brochure = (b, i) => `<article class="leaflet" id="brochure-${i + 1}"><header><h3>${tc(b.title)}</h3><p class="btns"><button class="btn btn--pea" data-flip hidden>Flip It Over</button>${a(b.pdf, 'Open the PDF', 'btn btn--line')}${a(b.page, 'About This Edition', 'more')}</p></header>
<p class="leaflet__hint">Swipe sideways to read each fold.</p>
<div data-side>${sheet(b.inside, `Inside of the ${b.title} brochure: ${b.sections}`)}</div>
<div data-side>${sheet(b.outside, `Outside of the ${b.title} brochure: what Understanding Your Teen 101 is, about PEA, and the cover`)}${b.oldQr ? `<p class="leaflet__note">The QR code on this edition has stopped working. ${a(site.forum, 'Visit the forum')} instead.</p>` : ''}</div></article>`;
  const ev = ['uyt-101-second-event', 'uyt-101-first-event'].map((s) => pages.get(`/events/event-archive/${s}`));
  page('/understanding-your-teen-101', {
    title: 'Understanding Your Teen 101', desc: 'Teen-led panels, free brochures, a forum and a teen lingo dictionary for parents and teachers.', image: '29e8c03afad6', cls: 'over',
    body: `<section class="phero"><div class="phero__bg">${img('29e8c03afad6', 'Teen panelists at the first Understanding Your Teen 101 event', { eager: true, sizes: '100vw' })}</div><div class="wrap"><h1>Understanding Your Teen 101</h1><p>For parents and teachers who want to read between the grunts and door slams. Teenagers run the panels, write the brochures and answer the questions.</p></div></section>
<div class="uyt">
<section class="wrap" id="brochures"><h2>Free Brochures</h2><p class="lead">Pick one to read it here, or open the PDF to print it.</p>
<ul class="bro">${site.brochures.map((b, i) => `<li><a href="#brochure-${i + 1}" data-bro><b>${tc(b.title)}</b><small>${tc(b.n)}</small></a></li>`).join('')}</ul>
${site.brochures.map(brochure).join('\n')}</section>
<section class="sheet uyt__tools"><div class="wrap uyt__two"><div><h2>Online Forum</h2><p>A space for teens and adults to share stories, ask for advice and talk with others who understand. PEA's team answers questions and moderates every post.</p><p class="btns">${a(site.forum, 'Visit the Forum', 'btn btn--pea')}</p></div><div><h2>Teen Lingo Dictionary</h2><p>A guide to understanding the language of Generations Z and Alpha.</p><p class="btns">${a(site.lingo, 'Open the Dictionary', 'btn btn--pea')}</p></div></div></section>
<div class="sheet uyt__panels" id="panels"><div class="wrap">${ev.map((e) => `<section><h2>The Panel on ${/social media/i.test(e.title) ? 'Social Media' : 'What Teens Need'}</h2><p>${fmt(e.date)} at DeBakey High School. ${a(e.path, 'See the Event Page')}</p>${gallery(e.photos.slice(0, 10), e.title)}</section>`).join('')}</div></div>
<section class="sheet grant"><div class="wrap"><h2>Backed by a National Grant</h2><p>The National Association of Secondary School Principals awarded PEA a $1,000 Student Service Grant for this program. We also raised over $1,000 and sold 45 tickets at our ${a('/events/event-archive/pea-fundraiser-928', 'September 2024 fundraiser')}.</p><p>Want us to run a session at your school? Email ${a('mailto:info@happypea.org', 'info@happypea.org')}.</p></div></section>
</div>`,
  });
}

// About
page('/about-us', {
  title: 'About Us', desc: 'How a panic attack at a school dance and a move across the world led two Houston students to start PEA.', image: '85fab209df49',
  body: `${head('About Us', 'PEA stands for Personal Effectiveness Association. We’re a certified 501(c)(3) nonprofit, for students and by students.')}
<div class="about">
<section class="wrap about__mission">${polaroid('85fab209df49', 'PEA members lying on a picnic blanket, spelling out P, E and A with their bodies', 'P, E and A!', { eager: true })}<div class="prose"><h2>What We're Here to Do</h2><ul><li>Introduce teens to the world of fitness</li><li>Help students improve their mental health through exercise and nutrition</li><li>Share medical research on physical activity, self-esteem and mood</li><li>Build healthy habits that last, and have fun doing it</li></ul><p>We aren't professionals. We do know how much it helps to have a goal to work toward and a friendly face to talk to, because we're students too.</p></div></section>
<section class="founders sheet" id="founders"><div class="wrap"><h2>Why We Started</h2>${site.founders.map((f) => `<article><figure>${img(f.photo, `Portrait of ${f.name}`)}</figure><div class="prose"><h3>${f.name}</h3>${f.story.map((s) => `<p>${esc(s)}</p>`).join('')}<details><summary>More About ${f.name.split(' ')[0]}</summary><p>${esc(f.bio)}</p></details><p>${a(`mailto:${f.email}`, f.email)}</p></div></article>`).join('')}</div></section>
<section class="sheet" id="team"><div class="wrap"><h2>Our Team</h2><ul class="team">${site.team.map((t) => `<li>${img(t.photo, `Portrait of ${t.name}`, { small: true })}<b>${t.name}</b><span>${t.role}</span>${t.email ? a(`mailto:${t.email}`, 'Email') : ''}</li>`).join('')}</ul>
<details class="former"><summary>Everyone Who Has Helped Build PEA</summary><dl>${Object.entries(site.formerTeam).map(([k, v]) => `<div><dt>${tc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl></details></div></section>
<section class="sheet about__press"><div class="wrap about__two"><div><h2>In the News</h2><ul class="rows">${site.press.map((p) => `<li>${a(p.url, `<b>${p.name}</b><span>${tc(p.title)}</span><small>${p.date}</small>`)}</li>`).join('')}</ul></div><div><h2>Partners</h2><ul class="rows rows--text">${site.partners.map((p) => `<li><b>${p.name}</b><span>${p.text}</span></li>`).join('')}</ul><p>${a('/about-us/past-collaborations', 'All Collaborations', 'more')}</p></div></div></section>
<section class="sheet"><div class="wrap"><div class="prose"><h2>The Research Behind It</h2><p>Our approach is based on studies that document how exercise and open dialogue relieve stress, and on the success of mental health communities run by their own members.</p><ol><li>Sapolsky, Robert M. <em>Why Zebras Don't Get Ulcers</em>. W.H. Freeman, 1994, pp. 265-267.</li><li>Whitaker, Robert. <em>Anatomy of an Epidemic</em>. Crown, 2011, pp. 343-347.</li><li>Mosher, Loren R., and Lorenzo Burti. <em>Community Mental Health: A Practical Guide</em>. W. W. Norton, 1994, pp. 25-26, 101.</li></ol>
<h2>Health and Fitness Disclaimer</h2><p>Everyone takes part in PEA events voluntarily and at their own risk. PEA, its directors, officers, volunteers and club leaders are not liable for any injury, loss or damages arising from participation. Content on this site is for education and isn't medical, psychological or nutritional advice. See our ${a('/about-us/terms-and-conditions', 'terms and conditions')}.</p><p>PEA has a Silver Transparency rating on ${a(site.candid, 'Candid')}, and our annual tax return is available on request.</p></div></div></section>
</div>`,
});

// Join, chapter, donate, shop
page('/about-us/contact-us', {
  title: 'Join PEA', desc: 'Come to events, write, edit videos, or start a PEA chapter. Volunteer hours included.', image: '9e407d3ebf36',
  body: `${head('Join PEA', 'One form covers everything: joining the team, getting on the email list or just asking us something.')}
<div class="wrap joinp"><p class="btns">${a(site.joinForm, 'Open the Join Form', 'btn btn--line')}${a('mailto:info@happypea.org', 'Email Us Instead', 'more')}</p>
<div class="joinp__grid"><div class="prose">
<h2>Ways to Help</h2><ul><li>Write articles for the blog</li><li>Edit educational or trend videos</li><li>Design and film recipes</li><li>Lead a chapter, or join a chapter team</li><li>Manage a special project</li></ul>
<h2>Volunteer Hours</h2><p>PEA is a certifying organization for the President's Volunteer Service Award. Work submitted on time earns hours:</p>
<table><tbody><tr><th scope="row">Article</th><td>3 hours</td></tr><tr><th scope="row">Article Video</th><td>2 hours</td></tr><tr><th scope="row">Recipe with Video</th><td>2 hours</td></tr><tr><th scope="row">Trend Video</th><td>1 hour</td></tr></tbody></table><p>These rates have applied since September 2025. ${a('/about-us/contact-us/how-to-presidents-volunteer-service-award', 'How the Award Works')}</p>
<h2>Start a Chapter</h2><p>Bring PEA to your own school or neighborhood. ${a('/about-us/create-a-chapter', 'See what you need to apply')}.</p>
<h2>Contact</h2><p>General questions: ${a('mailto:info@happypea.org', 'info@happypea.org')}<br>Marketing: ${a('mailto:marketing@happypea.org', 'marketing@happypea.org')}</p></div>
${polaroid('9e407d3ebf36', 'Six PEA team members at a park overlook in Houston', 'Some of the Team')}</div></div>`,
});
page('/about-us/create-a-chapter', {
  title: 'Start a Chapter', desc: 'How to start a PEA chapter at your school or in your city.', image: '14dec9417c55',
  body: `${head('Start a Chapter', 'Bring PEA to your school, neighborhood or city.', a('/chapters', 'Chapters'))}
<div class="wrap joinp"><div class="joinp__grid"><div class="prose"><h2>How to Apply</h2><ol><li>Fill out the ${a(site.chapterApplication, 'chapter application')} and save it as a PDF.</li><li>Complete the ${a(site.waiver, 'PEA waiver')} and save that as a PDF too.</li><li>Ask an adult outside your family to be your reference, and get their phone number.</li><li>Email all three to ${a('mailto:info@happypea.org', 'info@happypea.org')}, along with any questions you have.</li></ol><p class="btns">${a(site.chapterApplication, 'Open the Application', 'btn btn--pea')}${a(site.waiver, 'Open the Waiver', 'btn btn--line')}</p><h2>What Chapters Do</h2><p>Chapters plan their own events. Ours have run pickup soccer, track meets, beach volleyball, nerf battles, nature walks and a chapter kickoff with therapy pets. ${a('/chapters', 'See what each chapter has done')}.</p></div>${polaroid('14dec9417c55', 'Two teams playing tug of war at PEA’s Spooky Field Day in Levy Park', 'Spooky Field Day')}</div></div>`,
});
page('/donate-now', {
  title: 'Donate', desc: 'Your donation pays for PEA events, supplies and outreach to more teens.', image: '04571c9c0bd6', cls: 'over',
  body: `<section class="phero phero--donate"><div class="phero__bg">${img('04571c9c0bd6', 'PEA members sitting and talking on the grass at Evelyn’s Park', { eager: true, sizes: '100vw' })}</div><div class="wrap"><h1>Help More Teens Find Their People</h1><p>Donations pay for events, make them more varied, and help us reach teens who haven't heard of PEA yet.</p><p class="btns btns--give">${give(site.donate, 'Donate on Givebutter', ' btn--big')}<span class="hand give__note" aria-hidden="true">${doodle('arrow')}Right Here!</span></p><p class="give__alt">Or ${a(site.candid, 'donate through Candid')}.</p></div></section>
<div class="wrap donate"><section class="prose"><h2>Where It Goes</h2><p>PEA is run by students. Past donations and ticket sales launched ${a('/understanding-your-teen-101', 'Understanding Your Teen 101')}, our program for parents and teachers.</p><p>We're a certified 501(c)(3) with a Silver Transparency rating from Candid. If you'd like to see our annual return, email ${a('mailto:info@happypea.org', 'info@happypea.org')}.</p></section><section class="prose"><h2>Other Ways to Give</h2><p>Buy a handmade ${a('/pea-products', 'stress ball, keychain or sweatshirt')}. If your business wants to support us, see our ${a('/corporate-sponsors', 'current sponsors')} and get in touch.</p></section></div>`,
});
page('/pea-products', {
  title: 'Shop', desc: 'Handmade pea stress balls, keychains and PEA sweatshirts. Shipping is free.', image: '0527fdb41d20',
  body: `${head('Shop', 'Handmade peas and sweatshirts. Shipping is free.')}
<div class="wrap shop">${site.products.map((p) => `<article><div class="shop__img${p.cutout ? ' shop__img--peas' : ''}">${p.photos.map((i, n) => img(i, `${p.name}, view ${n + 1}`, { small: true })).join('')}</div><h2>${tc(p.name)}</h2><p>${p.text}</p><p class="shop__buy"><b>${p.price}</b>${a(p.url, `Buy the ${titleCase(p.name).replace('PEA ', '')}`, 'btn btn--pea')}</p></article>`).join('')}</div>`,
});
page('/corporate-sponsors', {
  title: 'Sponsors', desc: 'The organizations that support PEA.', image: '04571c9c0bd6',
  body: `${head('Sponsors', 'Thank you to the organizations that have backed PEA.')}<div class="wrap"><ul class="sponsors">${site.sponsors.map((s) => `<li><span>${img(s.logo || s.graphic, '', { small: true })}</span><h2>${s.name}</h2><p>${s.note}</p></li>`).join('')}</ul><p class="after">Want to sponsor an event or a chapter? Email ${a('mailto:info@happypea.org', 'info@happypea.org')}.</p></div>`,
});

// Videos, newsletter, quizzes
{
  const vids = []; let cur = null;
  for (const c of pages.get('/educational-videos').body.split(/\n{2,}/)) {
    const m = c.match(/^\{\{post (\w+) (\S+)\}\}$/);
    if (m) { cur = { id: m[1], href: m[2] }; vids.push(cur); } else if (cur && !cur.title && !/^(!|\{|OUT)/.test(c)) cur.title = c.replace(/^#+ /, '').replace(/[*\\]/g, '');
  }
  page('/educational-videos', {
    title: 'Videos', desc: 'Short videos by PEA students on mental health, fitness and food.', image: 'd082f225174d',
    body: `${head('Videos', 'Short versions of our articles, filmed and edited by students.')}<div class="wrap"><p class="btns">${a(site.social.YouTube, 'PEA on YouTube', 'btn btn--line')}${a('/educational-videos/how-world-events-affect-teen-mental-health', 'Series: How World Events Affect Teens', 'btn btn--line')}</p><ul class="vids">${vids.map((v) => { const t = (v.title || 'PEA Video').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim(); const art = v.title?.match(/\]\((\/[^)]*)\)/)?.[1]; return `<li>${a(v.href, `<span class="vids__img">${img(v.id, '', { small: true })}</span><b>${esc(t)}</b>`)}${art && pages.has(art) ? a(art, 'Read the Article', 'more') : ''}</li>`; }).join('')}</ul></div>`,
  });
  const news = []; let label = '';
  for (const c of pages.get('/Weekly-Newsletter').body.split(/\n{2,}/)) {
    const m = c.match(/^\{\{embed (\S+)\}\}$/);
    if (m) news.push([label, m[1]]); else if (/20\d\d/.test(c)) label = c.split('|').map((s) => s.replace(/[*#\\]/g, '').trim()).filter((s) => s && !/Most Recent/.test(s)).reverse().join(', issue ');
  }
  page('/Weekly-Newsletter', {
    title: 'Newsletter', desc: 'Past issues of the PEA newsletter.',
    body: `${head('Newsletter', `Event news and new articles. ${a(site.joinForm, 'Join the email list')} to get the next one.`)}<div class="wrap newsp"><div class="embed"><iframe src="${news[0][1]}" title="PEA newsletter, ${news[0][0]}" loading="lazy"></iframe></div><div><h2>Past Issues</h2><ul class="rows">${news.map(([l, h]) => `<li>${a(h.replace('/preview', '/view'), `<b>${l.replace(/, issue (\d)$/, '')}</b><small>Issue ${l.match(/(\d)$/)[1]}</small>`)}</li>`).join('')}</ul></div></div>`,
  });
  const Q = [
    ['/interactive/quiz-what-is-your-fitness-type', 'What Is Your Fitness Type?', 'Answer a few questions to find exercise you will actually want to keep doing.', 'f664484a753f'],
    ['/interactive/the-metabolism-myth-buster-test', 'Metabolism Myth Buster', 'Ten statements. Can you tell which ones are myths?', '8330ff71aa82'],
    ['/interactive/how-are-you-doing-anonymous-poll', 'How Are You Doing?', 'An anonymous poll. At the end you can see how everyone else is feeling.', '6bf89a24a272'],
    ['/interactive/are-you-fit-for-the-festivities', 'Are You Fit for the Festivities?', 'Find out what kind of holiday-er you are.', '7974dec9c398'],
    ['/interactive/fit-or-flop-a-health-goal-quiz', 'Fit or Flop?', 'Discover your health goal alter ego.', 'b7acc559e447'],
    ['/interactive/odds-are-youre-low-in-these-nutrients-but-can-you-find-which-ones', 'Which Nutrients Are You Missing?', 'See if you can spot the ones most people are low in.', '877b722fcf0e'],
  ];
  page('/interactive', { title: 'Quizzes', desc: 'Quizzes and polls made by PEA students.', body: `${head('Quizzes', 'Quick ones, made by students. Just for fun, not a diagnosis.')}<div class="wrap"><div class="cards cards--3">${Q.map(([h, t, d, i]) => `<article class="card"><a href="${u(h)}"><span class="card__img">${photos[i] ? img(i, '', { small: true }) : ''}</span><h2>${t}</h2></a><p>${d}</p></article>`).join('')}</div></div>` });
  const art = '/health-in-teens-blog/other/the-metabolism-myth-separating-fact-from-fiction';
  page('/interactive/the-metabolism-myth-buster-test', {
    title: 'Metabolism myth buster', desc: 'Ten true-or-myth questions about metabolism.',
    body: `${head('Metabolism Myth Buster', 'Ten statements. Decide if each one is true or a myth.', a('/interactive', 'Quizzes'))}<div class="wrap"><ol class="quiz" data-quiz>${quiz.map((q, i) => `<li><h2>${tc(q.q)}</h2><div class="btns" role="group" aria-label="Question ${i + 1}"><button class="btn btn--line" data-a="true">True</button><button class="btn btn--line" data-a="false">Myth</button></div><p class="quiz__why" data-right="${q.a}" hidden><b></b> ${esc(q.why)}</p></li>`).join('')}</ol><div class="quiz__end" aria-live="polite" hidden><h2></h2><p>Read more in ${a(art, 'The Metabolism Myth: Separating Fact from Fiction')}.</p></div><p class="note">Created by Siena and Mahika.</p></div>`,
  });
}

// Everything else keeps its own address and uses the plain page template
const parentCrumb = (path) => { const par = path.slice(0, path.lastIndexOf('/')); return par && written.get(par) ? a(par, esc(written.get(par).title)) : ''; };
for (const p of all.filter((x) => x.type === 'page').sort((x, y) => x.path.length - y.path.length)) {
  if (written.has(p.path)) continue;
  if (p.path.startsWith('/interactive/the-metabolism-myth-buster-test/')) { redirect(p.path, '/interactive/the-metabolism-myth-buster-test'); continue; }
  page(p.path, { title: p.title, desc: `${p.title}, from PEA, the student-run mental health nonprofit in Houston.`, body: `${head(esc(p.title), '', parentCrumb(p.path))}<div class="prose prose--page">${render(p.body, p.title)}${p.author ? `<p class="note">Created by ${esc(p.author)}.</p>` : ''}</div>` });
}
redirect('/home', '/');
// Addresses that articles had before they were moved into sub-folders; the old site still linked to them.
for (const [s, to] of Object.entries(JSON.parse(readFileSync(join(ROOT, 'content/redirects.json'))))) redirect(s, to);
page('/404', { title: 'Page Not Found', noindex: true, body: `<section class="lost"><div class="wrap">${img('pea-grumpy', '')}<h1>We Can't Find That Page</h1><p>It may have moved. Try the ${a(BLOG, 'articles')}, the ${a('/events', 'events')} or the ${a('/', 'home page')}.</p></div></section>` });

const urls = [...written].filter(([, v]) => !v.noindex).map(([p]) => `<url><loc>${site.url}${p === '/' ? '/' : p}</loc></url>`);
write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
write('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
write('/.nojekyll', '');
console.log(`${written.size} pages, ${articles.length} articles, ${events.length} events`);
