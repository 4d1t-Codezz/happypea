// One set of writing rules for the whole site: Title Case for titles, headings and buttons, and one way to write a time.
const SMALL = new Set('a an and as at but by for from in into nor of on onto or per the to via with'.split(' '));
// Words whose capitals are fixed. Anything else in ALL CAPS is treated as shouting.
const FIXED = new Map(('HIIT HOSA UT TX UYT IBS OCD PTSD ADHD ASMR GMO GMOs DNA ATP BMI NASSP PVSA FDA CDC REM LISS BCAA BCAAs '
  + 'HDL LDL YMCA AAU BCM SPF UV PDF RC II III IV MD SSD CBT HPV COVID CEO DIY TLDR CCPA CPRA HWS WLA RSVP '
  + 'TikTok YouTube Instagram LinkedIn ScreenZen CanvasRebel DeBakey VO₂ V̇O₂ I ft').split(' ').map((w) => [w.toLowerCase(), w]));
// Acronyms that are also ordinary words (or, for ED, a name), so they only keep capitals the writer gave them:
// PEA the association or a pea, RICE therapy or rice, the US or us, ED for eating disorder, the HAND app or a hand, SAD the disorder or sad.
const IF_WRITTEN = new Set(['PEA', 'RICE', 'US', 'ED', 'HAND', 'SAD']);
const ADDRESS = /^[\w-]+(\.[\w-]+)*\.(com|org|net|edu|gov)$/i;
const INITIALS = /^(?:\p{L}\.)+\p{L}?$/u; // T.H.

function word(w, force, shouting) {
  const low = w.toLowerCase();
  if (FIXED.has(low)) return FIXED.get(low);
  if (w === 'PEA' || (IF_WRITTEN.has(w) && !shouting)) return w;
  if (INITIALS.test(w) || ADDRESS.test(w)) return w;
  if (low === 'x' && !force) return 'x';
  if (SMALL.has(low) && !force) return low;
  const mixed = /\p{Ll}/u.test(w) && /\p{L}.*\p{Lu}/u.test(w);
  if (mixed) return w;
  if (/^\d/.test(w)) return /^\d+(st|nd|rd|th|s)$/i.test(w) ? low : w;
  return low.replace(/\p{L}/u, (c) => c.toUpperCase());
}

export function titleCase(text) {
  const t = text.trim().replace(/\s+/g, ' ').replace(/[\s:]+(?=\**$)/, '').replace(/\bvs\b\.?/gi, 'vs.').replace(/(^|\s)w\/\s*/gi, '$1with ');
  const count = t.split(' ').length;
  if (count > 14 || (count > 6 && /[^.]\.["”]?$/.test(t))) return t;
  const links = []; // addresses must not change
  const safe = t.replace(/\]\([^)]*\)|https?:\/\/\S+/g, (m) => { links.push(m); return `\u0001${links.length - 1}\u0002`; });
  const shouting = !/\p{Ll}/u.test(safe);
  const re = /\u0001\d+\u0002|&\w+;|vs\.|[\p{L}\p{M}\p{N}₂][\p{L}\p{M}\p{N}₂'’]*(?:\.[\p{L}\p{M}\p{N}₂][\p{L}\p{M}\p{N}₂'’]*)*\.?/gu;
  const last = [...safe.matchAll(re)].filter((m) => m[0][0] !== '\u0001').at(-1)?.index;
  let first = true;
  return safe.replace(re, (m, at) => {
    if (m[0] === '\u0001' || m[0] === '&' || m === 'vs.') return m;
    const [, core, end] = INITIALS.test(m) ? [0, m, ''] : m.match(/^(.*?)([.'’]*)$/u);
    const raw = safe.slice(0, at);
    const before = raw.trimEnd();
    const after = safe.slice(at + core.length);
    if (/\d$/.test(before) && /^[ap]\.?m\.?$/i.test(m)) return m.replace(/\./g, '').toUpperCase();
    const opens = first || /[:;?!–—(“]$/.test(before) || /["*]$/.test(raw) || /\p{L}{3}\.$/u.test(before) || /(^|\s)-$/.test(before) || /(^|\s)x$/.test(before) || /^(\\?#?\d+[.)])$/.test(before);
    const trailsOff = after.startsWith('...');
    const closes = !trailsOff && (at === last || /^(?:[,;:!?)]|\.(?:\s|$))/.test(after));
    const startsCompound = /^-\p{L}/u.test(after) && !raw.endsWith('-'); // At-Home, but Tug-of-War
    first = false;
    return word(core, opens || closes || startsCompound, shouting) + end;
  }).replace(/\u0001(\d+)\u0002/g, (_, i) => links[i]);
}

const BULLET = String.raw`(\s*(?:[-*+]\s+|\d+[.)]\s+)?)`;
const LINK_LINE = new RegExp(`^${BULLET}\\[([^\\]]+)\\](\\(\\S+\\))\\s*$`);
const BOLD_LEAD = new RegExp(`^${BULLET}(\\*{2,3})([^*]+?)([\\s:-]*)\\2`);
const LIST_ITEM = /^(\s*(?:[-*+]|\d+[.)])\s+[*_["“(]*)(\p{Ll}[^\s\]*]*)/u;
const isShouting = (text) => !/\p{Ll}/u.test(text);

/**
 * Headings aren't the only titles in a page: bold lead-ins ("**Quad stretch**: ..."), links on a line of their own
 * and shouted labels ("CAUSES:") get Title Case too, and every list item starts with a capital.
 */
export function titleLabels(markdown) {
  return markdown.split('\n').map((line) => {
    const link = line.match(LINK_LINE);
    if (link && !/^https?:|\.$/.test(link[2]) && (!link[1].trim() || isShouting(link[2]))) return `${link[1]}[${titleCase(link[2])}]${link[3]}`;
    if (/^[\p{Lu}][\p{Lu} &]+:$/u.test(line)) return `${titleCase(line)}:`;
    const bold = line.match(BOLD_LEAD);
    if (bold) {
      const [all, bullet, stars, text, end] = bold;
      const rest = line.slice(all.length);
      const isLabel = /[:-]/.test(end) || /^\s*:|^-\s/.test(rest) || (!bullet.trim() && !rest.trim());
      if (isLabel && !/\.$/.test(text) && text.split(' ').length < 9) return `${bullet}${stars}${titleCase(text)}${end}${stars}${rest}`;
    }
    return line.replace(LIST_ITEM, (all, start, first) => (/\p{Lu}|[./]\w/u.test(first) ? all : start + first[0].toUpperCase() + first.slice(1)));
  }).join('\n');
}

const RANGE = /(\d{1,2}(?::\d\d)?)\s*([ap]\.?m\b\.?)?\s*(?:-|–|to)\s*(\d{1,2}(?::\d\d)?)\s*([ap]\.?m\b\.?)/i;
const SINGLE = /(\d{1,2}(?::\d\d)?)\s*([ap]\.?m\b\.?)/i;

export function tidyTime(text = '') {
  const half = (s) => s.toUpperCase().replace(/\./g, '').trim();
  const clock = (s) => s.replace(/:00$/, '');
  const m = text.match(RANGE);
  if (m) {
    const [from, to] = [parseInt(m[1], 10), parseInt(m[3], 10)];
    let [a, b] = [m[2] && half(m[2]), half(m[4])];
    // "10-12 am" and "11-1 pm" run past noon, so one AM or PM can't be right for both ends.
    if (!a && from < 12 && (to === 12 || to < from)) [a, b] = ['AM', 'PM'];
    return `${clock(m[1])}${a && a !== b ? ` ${a}` : ''}–${clock(m[3])} ${b}`;
  }
  const one = text.match(SINGLE);
  return one ? `${clock(one[1])} ${half(one[2])}` : text.trim();
}

const tidyPlace = (text) => text
  .replace(/Event-recap.*$/i, '')
  .replace(/\s+/g, ' ')
  .replace(/\bTexas(?= \d{5}\b)/, 'TX')
  .replace(/\bTX,(?= \d{5}\b)/, 'TX')
  .replace(/(\p{L}{3}) (?=\d{3,5} \p{Lu})/gu, '$1, ') // "Pine Park 4344 Cross Creek"
  .replace(/\b(Rd|St|Dr|Ln|Blvd|Ave|Pkwy)(\.?) (?=\p{Lu}[\p{L} ]*,? TX\b)/gu, '$1$2, ') // "Seagler Rd. Houston, TX"
  .replace(/(\p{L}),? (?=TX\b)/gu, '$1, ')
  .replace(/^[\s,]+|[\s,]+$/g, '');

// Splits a chapter event's `when`, such as "June 6th, 2024 5:30-7:30 pm @ Feld Park". The date itself is read by build.mjs.
export function tidyWhen(when = '') {
  const time = when.match(RANGE) || when.match(SINGLE);
  const at = when.indexOf('@');
  const place = at >= 0 ? when.slice(at + 1) : time ? when.slice(time.index + time[0].length) : '';
  return { time: time ? tidyTime(time[0]) : '', place: tidyPlace(place), ...(/^\s*postponed\b/i.test(when) ? { note: 'Postponed' } : {}) };
}
