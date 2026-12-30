// The page's art, as inline SVG strings: drawn, except for the crocheted peas, which are photos. Motion and sizing live in src/art.css.
// No ids, gradients or filters: the same drawing can appear many times on one page.

const INK = '#1b3a27';
const CARD = '#fffcf4';

const round = (n) => Math.round(n * 10) / 10;

const ink = (d, width = 5, extra = '') =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const shape = (d, fill, width = 4) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// What floats around each pea: worry, a drop of sweat, snores, a tear, steam.
const EXTRAS = {
  stressed: `<g transform="translate(0 -13)"><g class="pea__scribble">${ink('M66 31C60 18 78 9 92 14C109 20 106 35 92 34C77 33 79 15 98 10C117 5 136 12 134 24C132 37 108 37 108 26C108 14 128 9 137 17C146 25 137 36 124 35C108 34 88 39 74 34', 3.6)}</g></g>` +
      `<g transform="translate(5 -8)"><g class="pea__sweat">${shape('M170 66C178 77 181 83 180 89C179 96 173 99 167 97C160 95 158 88 161 81C163 76 167 72 170 66Z', '#d5e2e3', 4)}${ink('M166 89C167 91 169 92 171 92', 2.2)}</g></g>`,
  tired: `<g transform="translate(4 -14)"><g class="pea__z">${ink('M133 40C139 41 145 40 151 38C146 45 140 51 135 57C142 57 148 56 155 54', 4.5)}</g></g>` +
      `<g transform="translate(4 -14)"><g class="pea__z pea__z--2">${ink('M164 13C171 14 178 13 185 10C179 19 172 26 166 34C174 34 181 33 189 31', 5)}</g></g>`,
  sad: `<g transform="translate(-14 -6)"><g class="pea__tear">${shape('M57 130C64 141 67 147 66 153C65 160 59 163 53 161C46 159 45 152 48 146C50 140 54 136 57 130Z', '#d5e2e3', 4)}${ink('M52 153C53 155 55 156 57 156', 2.2)}</g></g>`,
  angry: `<g transform="translate(-7 -10)"><g class="pea__puff">${shape('M27 60C17 62 11 53 17 46C13 37 23 29 31 34C38 27 50 33 47 43C54 50 47 60 38 57C35 61 30 62 27 60Z', CARD, 4)}${ink('M29 48C28 43 34 40 37 44', 2.6)}</g></g>` +
      `<g transform="translate(8 -10)"><g class="pea__puff pea__puff--2">${shape('M173 55C183 58 190 49 184 42C189 33 179 24 171 29C164 21 151 27 154 37C146 44 153 55 162 52C165 56 170 57 173 55Z', CARD, 4)}${ink('M172 43C173 38 167 35 164 39', 2.6)}</g></g>`,
};

/**
 * One of PEA's crocheted peas. mood: happy, stressed, tired, sad or angry; src: its cut-out photo.
 * Happy and sad are the real peas. The others are photos of real peas with the face restitched.
 */
export function pea(mood, src) {
  return `<svg class="pea pea--${mood}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">` +
    `<image class="pea__all" href="${src}" x="16" y="14" width="168" height="170" preserveAspectRatio="xMidYMax meet"/>${EXTRAS[mood] || ''}</svg>`;
}

/** An open pod in two layers: put the peas between `back` and `front`. */
export function pod() {
  const svg = (layer, body) =>
    `<svg class="pod__${layer}" viewBox="0 0 1200 320" preserveAspectRatio="none" aria-hidden="true" focusable="false">${body}</svg>`;
  const line = (d, cls = '', color = INK) =>
    `<path class="pod__line ${cls}" d="${d}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  const filled = (d, fill) => `<path d="${d}" fill="${fill}"/>`;

  const shell = 'M66 194C150 146 330 114 604 112C872 110 1050 140 1146 188C1100 274 900 300 600 300C300 300 110 280 66 194Z';
  const inside = 'M96 195C196 155 356 132 604 130C856 128 1018 150 1114 189C1060 262 880 284 600 284C320 284 150 264 96 195Z';
  const lip = 'M66 194C130 226 250 238 602 240C950 238 1080 222 1146 188C1118 282 960 312 598 312C240 312 96 282 66 194Z';

  const back = svg('back',
    // Tendril, stem and the little cap where the pod hung from the plant.
    line('M42 176C20 146 20 98 50 88C78 80 92 106 74 119C58 129 42 111 57 98C80 78 122 78 131 48C135 34 127 22 117 26', 'pod__line--thin') +
    filled(shell, '#7fa865') + filled(inside, '#c9e59a') +
    filled('M110 200C240 217 420 224 602 224C800 224 970 214 1100 194C1050 262 880 284 600 284C320 284 160 262 110 200Z', '#8fb571') +
    line('M306 150L292 170M344 145L322 174M384 141L362 170M804 137L790 158M848 140L826 170M890 145L870 174', 'pod__line--crayon', '#a5c97c') +
    line('M178 184C290 154 440 143 604 142C770 141 914 152 1028 178', 'pod__line--thin', '#a5c97c') +
    line(shell));

  const front = svg('front',
    filled(lip, '#1f6b3f') +
    filled('M100 244C190 292 390 301 600 301C820 301 1010 292 1112 240C1068 292 900 311 598 311C300 311 144 292 100 244Z', '#17532f') +
    line('M112 221C220 243 400 249 602 250C810 249 990 243 1096 216', 'pod__line--rim', '#8fb571') +
    line(lip) +
    filled('M12 168C30 164 50 172 72 188C80 196 78 206 66 206C44 202 24 194 8 186Z', '#6f9c57') +
    line('M12 168C30 164 50 172 72 188C80 196 78 206 66 206C44 202 24 194 8 186') +
    filled('M68 184C94 172 122 180 142 202C118 212 92 212 66 204Z', '#6f9c57') + line('M68 184C94 172 122 180 142 202C118 212 92 212 66 204') +
    filled('M64 202C86 212 98 230 98 252C78 246 62 228 58 206Z', '#6f9c57') + line('M64 202C86 212 98 230 98 252C78 246 62 228 58 206') +
    line('M1146 188C1168 180 1184 162 1182 140'));

  return { back, front };
}

/** The workout playlist as a mixtape. */
export function cassette() {
  const screw = (x, y, turn) =>
    `<circle cx="${x}" cy="${y}" r="7" fill="${CARD}" stroke="${INK}" stroke-width="3"/><path d="M${x - 4} ${y - turn}L${x + 4} ${y + turn}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
  // The outer circle is what the browser measures, so each reel turns about its own middle.
  const reel = (x, y) => {
    const teeth = [0, 60, 120, 180, 240, 300]
      .map((turn) => `<path d="M${x} ${y - 21}V${y - 13}" transform="rotate(${turn + 8} ${x} ${y})" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`)
      .join('');
    return `<g class="cassette__reel"><circle cx="${x}" cy="${y}" r="23" fill="${CARD}" stroke="${INK}" stroke-width="4"/>${teeth}</g>`;
  };
  const stripe = (y, color) => `<path d="M46 ${y}C150 ${y - 2} 300 ${y + 2} 414 ${y - 1}" fill="none" stroke="${color}" stroke-width="13"/>`;
  const tape = (d) => `<path d="${d}" fill="#f2e3b6" opacity=".88"/><path d="${d}" fill="none" stroke="#c9b27a" stroke-width="1.5" opacity=".7"/>`;

  return `<svg class="cassette" viewBox="0 0 460 290" role="img" aria-label="A hand-drawn mixtape labeled PEA Workout Playlist">` +
    shape('M30 13C160 10 310 14 431 12C443 12 449 19 448 31C450 110 447 185 449 257C449 270 442 276 430 276C300 278 160 274 29 277C17 277 11 270 12 258C10 180 13 105 11 32C11 20 18 13 30 13Z', '#dcc8a8', 5.5) +
    '<path d="M24 262C26 180 22 100 25 30C26 25 29 24 34 24C160 22 300 25 426 23" fill="none" stroke="#efe2cb" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M397 268l34-34M412 269l22-22M381 268l52-52M26 252l18 17M25 236l34 33" stroke="#bfa67f" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
    shape('M41 35C160 32 300 37 420 33C418 85 422 150 419 207C300 210 160 205 42 209C44 150 39 90 41 35Z', CARD, 4) +
    '<path d="M58 88C150 86 300 90 403 86" fill="none" stroke="#a9b8a4" stroke-width="2" stroke-linecap="round"/>' +
    stripe(110, '#a9c98a') + stripe(126, '#f2e3b6') + stripe(142, '#e8c4b2') + stripe(158, '#d5e2e3') + stripe(174, '#a9c98a') +
    shape('M121 103C190 100 270 104 340 102C352 103 358 111 358 142C358 172 351 181 339 182C270 184 190 180 122 183C109 182 102 173 102 143C102 112 109 104 121 103Z', '#ead9bd', 4.5) +
    shape('M196 118C218 116 243 119 265 117C267 133 266 151 266 167C243 169 218 166 195 168C197 151 194 134 196 118Z', '#6d5b45', 3.5) +
    '<path d="M197 119C211 131 212 154 197 167ZM265 118C257 131 257 154 265 166Z" fill="#3f3528"/>' +
    '<path d="M221 126L213 142M232 126L224 142" stroke="#efe2cb" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
    reel(150, 143) + reel(311, 143) +
    `<text x="231" y="76" text-anchor="middle" font-family="'Gochi Hand', cursive" font-size="37" fill="${INK}" transform="rotate(-1.2 231 66)">PEA Workout Playlist</text>` +
    `<text x="80" y="200" text-anchor="middle" font-family="'Gochi Hand', cursive" font-size="21" fill="${INK}">side A</text>` +
    shape('M108 275C115 257 119 241 124 224C190 221 270 225 337 222C342 240 347 257 353 275Z', '#cdb68f', 4.5) +
    `<circle cx="151" cy="252" r="7.5" fill="${INK}"/><circle cx="309" cy="251" r="7.5" fill="${INK}"/>` +
    `<path d="M194 245C199 244 205 244 209 245C210 249 210 254 209 258C204 259 199 259 195 258C194 254 194 249 194 245ZM251 244C256 243 262 243 266 244C267 249 267 253 266 257C261 258 256 258 252 257C251 253 251 249 251 244Z" fill="${INK}"/>` +
    screw(27, 28, 3) + screw(433, 27, -2) + screw(28, 261, -3) + screw(433, 260, 1) + screw(230, 235, 2) +
    tape('M24 47L70 17L83 36L36 66Z') + tape('M383 20L433 44L423 65L374 41Z') +
    '</svg>';
}

const DOODLES = {
  arrow: ['0 0 120 100', 'M8 14C44 4 78 18 76 40C74 58 48 56 52 40C57 22 92 38 101 84M78 71C87 76 95 81 102 88C105 78 108 69 114 60'],
  star: ['0 0 100 100', 'M24 90C33 64 43 36 52 9C60 35 68 62 80 89C58 72 34 54 9 39C36 37 64 37 92 36C69 53 46 71 22 92'],
  heart: ['0 0 100 92', 'M51 28C45 7 14 6 10 31C7 53 32 69 52 86C70 68 95 50 91 28C87 6 58 7 49 33'],
  squiggle: ['0 0 300 24', 'M4 15C20 1 34 1 47 12C59 23 71 22 84 11C97 1 110 2 122 13C134 23 147 21 160 10C173 1 186 3 198 13C211 23 224 20 237 10C252 0 272 4 296 9'],
  sparkle: ['0 0 80 80', 'M12 47C15 54 18 62 19 70M34 12C37 27 38 40 38 55M71 28C66 38 61 48 55 60'],
  sun: ['0 0 110 110', 'M56 34C42 32 32 43 34 57C36 71 50 78 63 73C76 68 79 52 71 42C66 36 60 34 52 35M54 8C55 13 55 17 54 22M86 20C83 24 80 28 76 31M102 54C97 55 92 55 87 54M90 88C86 85 82 81 79 78M56 102C55 97 55 92 56 87M21 90C24 86 28 82 31 78M7 56C12 56 17 55 22 55M20 22C24 25 28 29 31 33'],
  sprout: ['0 0 100 110', 'M50 103C53 85 53 67 49 48M49 50C48 28 31 15 9 17C11 40 27 53 49 50C52 28 68 11 92 10C92 35 76 51 50 50M20 25C30 31 38 38 45 46M81 20C71 28 62 37 55 46M28 104C42 100 58 101 74 104'],
  ball: ['0 0 100 100', 'M52 9C26 7 8 27 9 52C10 76 30 92 53 91C77 89 92 71 91 48C90 26 73 10 48 10M12 40C36 46 64 45 89 37M54 10C44 34 45 66 56 90M23 19C41 34 40 66 27 83M79 20C65 38 66 64 78 80'],
};

/** A single-stroke doodle in the current text color. */
export function doodle(name, cls = '') {
  const [viewBox, d] = DOODLES[name];
  // The underline is stretched to fit the words above it; everything else keeps its shape.
  const stretch = name === 'squiggle' ? ' preserveAspectRatio="none"' : '';
  const keepWidth = name === 'squiggle' ? ' vector-effect="non-scaling-stroke"' : '';
  return `<svg class="${`doodle doodle--${name} ${cls}`.trim()}" viewBox="${viewBox}"${stretch} aria-hidden="true" focusable="false">` +
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"${keepWidth}/></svg>`;
}
