(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Header: over a photo it starts clear, and the color fades in over the first bit of scrolling
  const nav = $('.nav');
  if (document.body.classList.contains('over')) {
    const fade = () => nav.style.setProperty('--k', Math.min(1, scrollY / 260).toFixed(3));
    addEventListener('scroll', fade, { passive: true }); fade();
  }

  // Menu. Sub-menus open on hover in CSS; the small arrow buttons do the same for keyboards and touch.
  const toggle = $('.nav__toggle'); const menu = $('#menu'); const items = $$('.nav__item');
  const setItem = (item, open) => { item.classList.toggle('open', open); $('.nav__more', item).setAttribute('aria-expanded', open); };
  const closeItems = (except) => items.forEach((i) => i !== except && setItem(i, false));
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', open);
    toggle.firstElementChild.textContent = open ? 'Close' : 'Menu';
    menu.classList.toggle('open', open); nav.classList.toggle('solid', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (!open) closeItems();
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  items.forEach((item) => {
    $('.nav__more', item).addEventListener('click', () => { closeItems(item); setItem(item, !item.classList.contains('open')); });
    item.addEventListener('mouseleave', () => item.classList.remove('shut'));
    item.addEventListener('focusout', (e) => { if (e.relatedTarget && !item.contains(e.relatedTarget) && !menu.classList.contains('open')) setItem(item, false); });
    // A link to a spot further down the same page doesn't load anything, so close the menu by hand
    $$('a', item).forEach((l) => l.addEventListener('click', () => { if (l.hash) { item.classList.add('shut'); setMenu(false); } }));
  });
  addEventListener('click', (e) => { if (!e.target.closest('.nav')) closeItems(); });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = items.find((i) => i.classList.contains('open') || i.matches(':hover'));
    if (open) { const had = open.contains(document.activeElement); setItem(open, false); open.classList.add('shut'); if (had) $('.nav__more', open).focus(); } else if (menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', () => setMenu(false));

  // Home: the photo carousel behind the headline. It moves by itself until you pick a line or swipe. The extra photos
  // only load once the page is ready.
  const hero = $('.hero__bg');
  if (hero) addEventListener('load', () => {
    hero.append($('template', hero).content);
    const slides = $$('img', hero); const n = slides.length; const lines = $('[data-lines]'); const stage = hero.parentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let at = 0; let timer;
    lines.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Photo ${i + 1} of ${n}"></button>`).join('');
    const buttons = $$('button', lines);
    // Photos sit side by side in a ring, so the last one is followed by the first. drag is how far a finger has pulled, in photo widths.
    const place = (drag = 0) => slides.forEach((p, i) => {
      const spot = ((i - at + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
      p.classList.toggle('still', calm || drag !== 0 || Math.abs(spot - (p.spot ?? spot)) > n / 2); // going around the back is never shown
      p.style.transform = `translateX(${(spot + drag) * 100}%)`; p.spot = spot;
    });
    const go = (to) => {
      at = (to + n) % n; place();
      slides.forEach((p, i) => p.setAttribute('aria-hidden', i !== at));
      buttons.forEach((l, i) => { if (i === at) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    };
    slides.forEach((p) => { p.loading = 'eager'; }); go(0); lines.hidden = false;
    if (!calm) timer = setInterval(() => { if (!document.hidden && slides[(at + 1) % n].naturalWidth && !lines.matches(':hover, :focus-within')) go(at + 1); }, 6000);
    const pick = (to) => { clearInterval(timer); go(to); };
    buttons.forEach((l, i) => l.addEventListener('click', () => pick(i)));
    let from = null;
    const pulled = (e) => (e.clientX - from) / stage.clientWidth;
    stage.addEventListener('pointerdown', (e) => { from = e.pointerType !== 'mouse' && !lines.contains(e.target) ? e.clientX : null; });
    stage.addEventListener('pointermove', (e) => { if (from !== null && Math.abs(e.clientX - from) > 8) place(pulled(e)); });
    stage.addEventListener('pointerup', (e) => { if (from === null) return; const d = pulled(e); from = null; if (Math.abs(d) > .12) pick(at - Math.sign(d)); else place(); });
    stage.addEventListener('pointercancel', () => { if (from !== null) { from = null; place(); } });
  });

  // Home: a crocheted pea rolls down the page as you scroll, growing a pea plant behind it, folds it back up when
  // you scroll up, and stops in the Donate section. The route follows the page margins and crosses in the gaps between sections.
  const finish = $('.givehome figure img');
  if (finish) {
    const main = $('main'); const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vine = document.createElement('div'); vine.className = 'vine'; vine.setAttribute('aria-hidden', 'true');
    vine.innerHTML = '<svg><g class="vine__sprouts"></g><g class="vine__under"></g><g class="vine__stem"></g><g class="vine__light"></g><g class="vine__shine"></g></svg>';
    const [sprouts, ...layers] = $$('g', vine); const pea = new Image(); pea.className = 'vine__pea'; pea.alt = ''; pea.src = finish.src;
    if (!still) { vine.append(pea); main.classList.add('has-vine'); }
    main.prepend(vine);
    // The pieces that grow on the stem are pictures (assets/img/vine-*.webp) pointing right: shape (height / width),
    // where the cut end of the stalk sits (share of the height), and length on a desktop screen.
    const PIECES = { leaf: [.683, .512, 124], sprig: [.75, .498, 92], pod: [.38, .421, 98], peas: [.327, .454, 98], flower: [.777, .635, 68] };
    const piece = (name, size, flip) => {
      const [shape, base, length] = PIECES[name]; const w = length * size;
      return `<g class="sprout"><image href="${finish.src.replace('mood-happy', `vine-${name}`)}" width="${w.toFixed(1)}" height="${(w * shape).toFixed(1)}" y="${(-w * shape * base).toFixed(1)}"${flip ? ' transform="scale(1 -1)"' : ''}/></g>`;
    };
    // What grows at each joint of the stem: always a leaf, now and then with a flower or a pod on the other side.
    // Kept sparse and small on purpose, so the plant stays behind the page instead of taking it over.
    const JOINTS = [['sprig'], ['leaf'], ['sprig', 'flower'], ['leaf'], ['sprig'], ['leaf', 'pod'], ['sprig'], ['leaf'], ['sprig', 'peas'], ['leaf']];
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    let route; let along = null; let angle = 0; let last = null; let frame = 0; let then = 0;

    // The points the pea passes through, in page pixels
    const lay = () => {
      const top = main.getBoundingClientRect().top; const width = main.clientWidth; const small = width < 700;
      const spot = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - top + r.height / 2, bottom: r.bottom - top, width: r.width }; };
      const wrap = $('.sheet > .wrap', main); const margin = wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft);
      const scale = clamp(.5 + margin / 300, .56, 1.35); const radius = clamp(9 + margin * .11, 15, 27); const lane = Math.max(margin / 2, margin - 130); const sway = Math.min(34, margin * .26);
      const sections = [...main.children].filter((s) => s.tagName === 'SECTION');
      const [hero, ...rest] = sections.slice(0, sections.indexOf(finish.closest('section')));
      const edge = spot(hero).bottom; let side = 1; const x = () => (side > 0 ? width - lane : lane);
      const perch = width * (width < 560 ? .87 : .8); let cx = perch - Math.min(150, width * .12); let cy = edge - 22 - radius;
      const pts = [[cx, cy]];
      const to = (nx, ny, wave = 0) => {
        const n = Math.max(1, Math.ceil(Math.hypot(nx - cx, ny - cy) / 6));
        for (let i = 1; i <= n; i++) { const y = lerp(cy, ny, i / n); pts.push([lerp(cx, nx, i / n) + wave * Math.sin((y - cy) / 52), y]); }
        cx = nx; cy = ny;
      };
      for (let i = 1; i < 24; i++) pts.push([lerp(cx, perch, i / 24), cy + 13 * Math.sin(i / 3.2) * (1 - i / 24)]);
      cx = perch; pts.push([cx, cy]); const start = pts.length - 1; const marks = [start];
      to(x(), edge + (small ? 40 : 80));
      const pads = new Map(rest.map((s) => [s, parseFloat(getComputedStyle(s).paddingBottom) || parseFloat(getComputedStyle($('.wrap', s)).paddingBottom)]).filter(([, pad]) => pad >= 60));
      [...pads].forEach(([section, pad], n) => {
        const { bottom } = spot(section); const deep = Math.min(pad, 120);
        to(x(), bottom - deep * (small ? .75 : .95), sway);
        // It stays in the margin, and only crosses after the first section and again to reach the Donate pea
        if (n && n < pads.size - 1) { to(x(), bottom - deep * .3); marks.push(pts.length - 1); return; }
        side = -side;
        // Across the gap it droops and lifts like a real stem; the waves die out toward both ends
        const from = pts.length; const waves = Math.max(1, Math.round(width / 480)); to(x(), bottom - deep * .3);
        for (let i = from; i < pts.length; i++) { const t = (i - from) / (pts.length - from); pts[i][1] += deep * .19 * Math.sin(t * Math.PI * 2 * waves) * Math.sin(t * Math.PI) ** .5; }
        marks.push(pts.length - 1);
      });
      const goal = spot(finish); to(x(), goal.y - goal.width * .55, sway); to(goal.x, goal.y); marks.push(pts.length - 1);
      return { pts, start, marks, scale, radius, small, goal };
    };

    const build = () => {
      const plan = lay(); const { marks, scale, radius, small } = plan; let { pts } = plan;
      const reach = small ? 4 : 8; // averaging neighbors turns the corners into curves
      for (let pass = 0; pass < 2; pass++) pts = pts.map((_, i) => {
        const r = Math.min(reach, i, pts.length - 1 - i); let sx = 0; let sy = 0;
        for (let k = i - r; k <= i + r; k++) { sx += pts[k][0]; sy += pts[k][1]; }
        return [sx / (2 * r + 1), sy / (2 * r + 1)];
      });
      const dist = [0]; for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      // How far down the screen's reading line has to be for the pea to reach each point. Sideways stretches count
      // too, so it rolls across a gap instead of jumping, and every section starts level again.
      const pace = pts.map((p) => p[1]);
      marks.slice(1).forEach((b, m) => {
        const a = marks[m]; const cost = [0];
        for (let i = a + 1; i <= b; i++) cost.push(cost[i - a - 1] + .78 * Math.max(0, pts[i][1] - pts[i - 1][1]) + .22 * (dist[i] - dist[i - 1]));
        for (let i = a; i <= b; i++) pace[i] = lerp(pts[a][1], pts[b][1], cost[i - a] / cost[b - a]);
      });
      // Short pieces, each hidden until the pea has covered it
      const f = (n) => n.toFixed(1); const wide = 1.6 + 2 * scale; const stem = []; const ends = [];
      for (let a = 0; a < pts.length - 1;) {
        let b = a + 1; while (b < pts.length - 1 && dist[b] - dist[a] < radius * 1.6) b++;
        const line = pts.slice(a, Math.min(b + 2, pts.length)).map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
        stem.push(`<path d="M${line}"/>`); ends.push((dist[a] + dist[b]) / 2); a = b;
      }
      // Leaves alternate sides and lean the way the plant is growing; flowers and pods hang from the same joint.
      const total = dist[dist.length - 1]; const buds = []; let grown = ''; let next = 34; let joint = 0;
      for (let i = 1; i < pts.length - 1; i++) {
        if (dist[i] < next || dist[i] > total - 260) continue;
        const heading = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]) * 180 / Math.PI;
        const tight = scale < .7 && Math.abs(heading - 90) < 50; // a phone's margin only has room for small leaves lying along the stem
        const hand = joint % 2 ? 1 : -1; const [green, extra] = tight ? ['sprig'] : JOINTS[joint % JOINTS.length];
        const grow = (name, turn, size) => {
          grown += `<g transform="translate(${f(pts[i][0])} ${f(pts[i][1])}) rotate(${f(turn)})">${piece(name, scale * size * .72, hand < 0)}</g>`; buds.push(dist[i]);
        };
        if (extra) grow(extra, extra === 'flower' ? heading - hand * 58 : 90 + hand * 16, 1); // pods are heavy, so they hang straight down
        grow(green, heading + hand * (tight ? 20 : 46), tight ? .62 : 1);
        joint += 1; next = dist[i] + (tight ? 120 : 200 * scale + 30);
      }
      sprouts.innerHTML = grown; const plants = $$('.sprout', sprouts);
      layers.forEach((g) => { g.innerHTML = stem.join(''); });
      vine.style.setProperty('--wide', `${wide}px`); pea.style.width = `${plan.goal.width}px`;
      route = { ...plan, pts, dist, pace, ends, shown: 0, buds, plants, out: 0, total };
    };

    const find = (list, v, from = 0) => { let a = from; let b = list.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (list[m] <= v) a = m; else b = m; } return [a, clamp((v - list[a]) / (list[b] - list[a] || 1), 0, 1)]; };
    const wanted = () => {
      const scrolled = Math.max(0, -main.getBoundingClientRect().top); const k = Math.min(1, scrolled / 700);
      const [i, t] = find(route.pace, scrolled + lerp(route.pts[route.start][1], innerHeight * .6, k), route.start);
      return lerp(route.dist[i], route.dist[i + 1], t);
    };
    const sprout = (to) => { // a little behind the pea, so each one is seen opening
      while (route.out < route.buds.length && route.buds[route.out] < to) route.plants[route.out++].classList.add('on');
      while (route.out && route.buds[route.out - 1] >= to) route.plants[--route.out].classList.remove('on');
    };
    const show = (count) => {
      const on = count > route.shown;
      layers.forEach((g) => { for (let i = Math.min(count, route.shown); i < Math.max(count, route.shown); i++) g.children[i].classList.toggle('on', on); });
      route.shown = count;
    };
    const draw = () => {
      const [i, t] = find(route.dist, along); const p = [0, 1].map((n) => lerp(route.pts[i][n], route.pts[i + 1][n], t));
      const near = clamp(1 - (route.total - along) / 420, 0, 1); const size = lerp(route.radius * 2, route.goal.width, near * near * (3 - 2 * near));
      if (last) angle += (p[0] - last[0] + p[1] - last[1]) / (size / 2);
      last = p;
      pea.style.translate = `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`;
      pea.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(3)}rad) scale(${(size / route.goal.width).toFixed(4)})`;
      let count = route.shown; while (count < route.ends.length && route.ends[count] <= along) count++; while (count && route.ends[count - 1] > along) count--;
      show(count); sprout(along - route.radius * .8);
    };
    const tick = (now) => {
      const dt = Math.min(.05, (now - then) / 1000); then = now;
      const gap = wanted() - along; along += Math.abs(gap) < .5 ? gap : gap * (1 - Math.exp(-dt * 7));
      const upright = Math.round(angle / (Math.PI * 2)) * Math.PI * 2; const lean = upright - angle;
      const resting = Math.abs(gap) < 4; if (resting) angle += lean * (1 - Math.exp(-dt * 7)); // comes to rest smiling at you
      draw();
      pea.classList.toggle('waiting', resting && along - route.dist[route.start] < 2);
      frame = resting && Math.abs(gap) < .5 && Math.abs(lean) < .01 ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => { if (!frame && route) { then = performance.now(); frame = requestAnimationFrame(tick); } };
    let timer;
    new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        build(); if (still) { show(route.ends.length); sprout(route.total); return; }
        along = wanted(); last = null; draw(); wake();
      }, route ? 150 : 0);
    }).observe(main);
    if (!still) addEventListener('scroll', wake, { passive: true });
  }

  // The next-event notices disappear once the day has passed, even if nobody rebuilds the site
  $$('[data-until]').forEach((next) => { if (new Date(`${next.dataset.until}T23:59:59`) < new Date()) next.remove(); });

  // Which pea are you today? Each pea has more articles than it shows. They are shuffled like a deck of cards and
  // dealt three at a time, so the mix is random but never shows the same article twice in a row.
  const moods = $$('[data-mood]');
  const deals = new Map(moods.map((b) => {
    const list = $$('li', $(`#mood-${b.dataset.mood}`)); let deck = []; let hand = [];
    return [b, () => {
      if (deck.length < 3) {
        deck = list.filter((li) => !hand.includes(li));
        for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      }
      hand = deck.splice(0, 3); list.forEach((li) => { li.hidden = !hand.includes(li); });
    }];
  }));
  const pick = (b) => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    deals.get(b)();
    moods.forEach((m) => { m.setAttribute('aria-pressed', m === b); $(`#mood-${m.dataset.mood}`).hidden = m !== b; });
  };
  // The open pea's articles also change by themselves, but never while someone is on them, and not soon after a click.
  let turn;
  const rest = (ms) => { clearTimeout(turn); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) turn = setTimeout(rotate, ms); };
  const rotate = () => {
    const open = moods.find((m) => m.getAttribute('aria-pressed') === 'true'); const panel = $(`#mood-${open.dataset.mood}`); const list = $('ul', panel);
    const { top, bottom } = panel.getBoundingClientRect();
    if (document.hidden || bottom < 0 || top > innerHeight || panel.matches(':hover') || panel.contains(document.activeElement)) { rest(3000); return; }
    list.setAttribute('aria-live', 'off'); list.style.minHeight = `${list.offsetHeight}px`; // so the page below doesn't jump
    list.classList.add('away');
    turn = setTimeout(() => { deals.get(open)(); list.classList.remove('away'); rest(8000); }, 300);
  };
  if (moods.length) rest(8000);
  addEventListener('resize', () => moods.forEach((b) => { $('ul', $(`#mood-${b.dataset.mood}`)).style.minHeight = ''; }));

  moods.forEach((b) => {
    let wait; const panel = $(`#mood-${b.dataset.mood}`); const list = $('ul', panel);
    const settle = () => { list.classList.remove('away'); list.setAttribute('aria-live', 'polite'); rest(20000); };
    b.addEventListener('click', () => {
      settle(); pick(b);
      // Down just far enough to see all of the articles, without pushing the first one under the menu
      const { top, bottom } = panel.getBoundingClientRect(); const down = Math.min(bottom + 24 - innerHeight, top - 110);
      if (down > 0) scrollBy({ top: down });
    });
    panel.addEventListener('pointerdown', settle);
    // The short wait means brushing past a pea on the way to the articles doesn't switch them
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') wait = setTimeout(pick, 140, b); });
    b.addEventListener('pointerleave', () => clearTimeout(wait));
    const swap = $('[data-swap]', panel); swap.hidden = false; swap.addEventListener('click', () => { settle(); deals.get(b)(); });
    deals.get(b)();
  });

  // Search and filter, for articles and events
  const finder = $('[data-finder]');
  if (finder) {
    const box = $('[data-cards]'); const STEP = Number(box.dataset.step) || 24; const cards = [...box.children]; const more = $('[data-more]'); const none = $('.none');
    const input = $('input', finder); const chips = $$('[data-chip]', finder); const count = $('.finder__n span', finder);
    const params = new URLSearchParams(location.search);
    let topic = ''; let shown = STEP;
    const draw = () => {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = cards.filter((c) => (!topic || c.dataset.topic === topic) && words.every((w) => c.dataset.find.includes(w)));
      const visible = new Set(hits.slice(0, shown));
      cards.forEach((c) => { c.hidden = !visible.has(c); });
      count.textContent = hits.length; none.hidden = hits.length > 0; more.hidden = hits.length <= shown;
    };
    input.value = params.get('q') || '';
    input.addEventListener('input', () => { shown = STEP; draw(); });
    chips.forEach((c) => c.addEventListener('click', () => {
      topic = c.dataset.chip; shown = STEP; chips.forEach((x) => x.setAttribute('aria-pressed', x === c)); draw();
    }));
    more.addEventListener('click', () => { const first = shown; shown += STEP; draw(); cards.filter((c) => !c.hidden)[first]?.querySelector('a').focus(); });
    draw();
  }

  // True-or-myth quiz
  const quiz = $('[data-quiz]');
  if (quiz) {
    const items = $$('li', quiz); let right = 0; let done = 0;
    items.forEach((li) => {
      const why = $('.quiz__why', li); const buttons = $$('button', li);
      buttons.forEach((b) => b.addEventListener('click', () => {
        const ok = b.dataset.a === why.dataset.right;
        buttons.forEach((x) => { x.disabled = true; x.setAttribute('aria-pressed', x === b); });
        $('b', why).textContent = ok ? 'You got it.' : `Not quite, it's ${why.dataset.right === 'true' ? 'true' : 'a myth'}.`;
        why.hidden = false; right += ok; done += 1;
        if (done === items.length) {
          const rank = right >= 9 ? 'a metabolism master' : right >= 6 ? 'proficient in metabolism' : right >= 3 ? 'a metabolism rookie' : 'a metabolism novice';
          const end = $('.quiz__end'); $('h2', end).textContent = `${right} out of 10. You're ${rank}.`; end.hidden = false;
        }
      }));
    });
  }

  // Brochures. Without JavaScript all four are simply open, front and back.
  const picks = $$('[data-bro]');
  if (picks.length) {
    const open = (pick) => picks.forEach((p) => {
      if (p === pick) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
      $(p.hash).hidden = p !== pick;
      if (p === pick) $$('img', $(p.hash)).forEach((page) => { page.loading = 'eager'; }); // both sides, so flipping is instant
    });
    const openLinked = () => { const p = picks.find((x) => x.hash === location.hash); if (p) { open(p); $(p.hash).scrollIntoView(); } };
    picks.forEach((p) => {
      p.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', p.hash); open(p); });
      const sides = $$('[data-side]', $(p.hash)); sides[1].hidden = true;
      const flip = $('[data-flip]', $(p.hash)); flip.hidden = false;
      flip.addEventListener('click', () => sides.forEach((side) => { side.hidden = !side.hidden; }));
    });
    open(picks[0]); openLinked(); addEventListener('hashchange', openLinked);
  }

  // Photo viewer. Without JavaScript the links simply open the full photo.
  const zoom = $$('[data-zoom]');
  if (zoom.length && window.HTMLDialogElement) {
    const d = document.createElement('dialog'); d.className = 'viewer'; d.setAttribute('aria-label', 'Photo viewer');
    d.innerHTML = '<button data-x>Close</button><img alt=""><button data-p>Previous</button><button data-n>Next</button>';
    document.body.append(d);
    let set = []; let at = 0;
    const show = (i) => { at = (i + set.length) % set.length; const pic = $('img', d); pic.src = set[at].href; pic.alt = $('img', set[at]).alt; };
    zoom.forEach((l) => l.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); set = $$('[data-zoom]', l.parentElement); show(set.indexOf(l)); d.showModal();
    }));
    $('[data-x]', d).addEventListener('click', () => d.close());
    $('[data-p]', d).addEventListener('click', () => show(at - 1));
    $('[data-n]', d).addEventListener('click', () => show(at + 1));
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
    d.addEventListener('close', () => { $('img', d).removeAttribute('src'); });
  }
})();
