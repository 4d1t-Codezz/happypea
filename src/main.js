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

  // Home: the photo behind the headline changes every few seconds. The extra ones only load once the page is ready.
  const hero = $('.hero__bg'); const pause = $('[data-pause]');
  if (hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('load', () => {
    hero.append($('template', hero).content);
    const slides = $$('img', hero); let at = 0; let paused = false;
    slides.forEach((p, i) => { p.loading = 'eager'; p.setAttribute('aria-hidden', i > 0); });
    setInterval(() => {
      const to = (at + 1) % slides.length;
      if (paused || document.hidden || !slides[to].naturalWidth) return;
      slides.forEach((p, i) => { p.classList.toggle('on', i === to); p.setAttribute('aria-hidden', i !== to); });
      at = to;
    }, 5500);
    pause.hidden = false;
    pause.addEventListener('click', () => {
      paused = !paused; pause.classList.toggle('paused', paused);
      pause.setAttribute('aria-label', paused ? 'Play the photos' : 'Pause the photos');
    });
  });

  // Home: a crocheted pea rolls down the page as you scroll, growing a pea plant behind it, folds it back up when
  // you scroll up, and stops in the Donate section. The route follows the page margins and crosses in the gaps between sections.
  const finish = $('.givehome figure img');
  if (finish) {
    const main = $('main'); const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vine = document.createElement('div'); vine.className = 'vine'; vine.setAttribute('aria-hidden', 'true');
    vine.innerHTML = '<svg><g class="vine__sprouts"></g><g class="vine__under"></g><g class="vine__stem"></g><g class="vine__twist"></g></svg>';
    const [sprouts, ...layers] = $$('g', vine); const pea = new Image(); pea.className = 'vine__pea'; pea.alt = ''; pea.src = finish.src;
    if (!still) { vine.append(pea); main.classList.add('has-vine'); }
    main.prepend(vine);
    // Everything that grows on the stem, drawn pointing right with its base at 0,0
    const leaf = 'M0 0C10 -21 40 -25 60 -3C42 16 14 18 0 0Z';
    const leaflet = (x, turn, size) => `<g transform="translate(${x} 0) rotate(${turn}) scale(${size})"><path class="leaf" d="${leaf}"/><path class="line" d="M6 -1C22 -4 38 -5 50 -3"/></g>`;
    const GROWS = {
      leaf: leaflet(0, 0, 1),
      branch: `<path class="stalk" d="M0 0C20 -4 42 -3 64 0C82 3 92 -9 84 -18C77 -26 66 -17 73 -10C79 -4 90 -12 100 -11"/>${leaflet(20, -58, .72)}${leaflet(22, 58, .72)}${leaflet(46, -48, .6)}${leaflet(47, 48, .6)}`,
      pod: '<path class="stalk" d="M0 0C5 -2 9 -1 14 0"/><path class="pod" d="M12 0C28 -21 82 -22 112 -2C84 19 30 20 12 0Z"/><path class="inside" d="M25 0C40 -11 78 -12 97 -1C78 10 40 11 25 0Z"/><circle cx="41" cy="0" r="7"/><circle cx="55" cy="-.5" r="8"/><circle cx="70" cy="-.5" r="7.5"/><circle cx="83" cy="-.5" r="5.5"/><path class="leaf" d="M8 0C12 -13 22 -15 30 -13C24 -8 22 -4 18 0C22 4 24 8 30 12C21 14 12 12 8 0Z"/>',
      flower: '<path class="stalk" d="M0 0C8 -3 14 -3 20 0"/><path class="petal" d="M20 0C18 -22 36 -34 46 -22C60 -26 64 -8 54 0C64 8 60 26 46 22C36 34 18 22 20 0Z"/><path class="keel" d="M22 0C28 -13 44 -12 48 0C44 12 28 13 22 0Z"/>',
    };
    const ORDER = ['leaf', 'branch', 'flower', 'branch', 'leaf', 'pod', 'branch', 'leaf', 'branch', 'flower', 'leaf', 'pod'];
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    let route; let along = null; let angle = 0; let last = null; let frame = 0; let then = 0;

    // The points the pea passes through, in page pixels
    const lay = () => {
      const top = main.getBoundingClientRect().top; const width = main.clientWidth; const small = width < 700;
      const spot = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top - top + r.height / 2, bottom: r.bottom - top, width: r.width }; };
      const wrap = $('.sheet > .wrap', main); const margin = wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft);
      const scale = clamp(.5 + margin / 300, .56, 1.35); const radius = clamp(10 + margin * .16, 17, 38); const lane = Math.max(margin / 2, margin - 130); const sway = Math.min(34, margin * .26);
      const sections = [...main.children].filter((s) => s.tagName === 'SECTION');
      const [hero, ...rest] = sections.slice(0, sections.indexOf(finish.closest('section')));
      const edge = spot(hero).bottom; let side = 1; const x = () => (side > 0 ? width - lane : lane);
      let cx = width * .66 - (small ? 70 : 150); let cy = edge - 22 - radius;
      const pts = [[cx, cy]]; const bare = [];
      const to = (nx, ny, wave = 0) => {
        const n = Math.max(1, Math.ceil(Math.hypot(nx - cx, ny - cy) / 6));
        for (let i = 1; i <= n; i++) { const y = lerp(cy, ny, i / n); pts.push([lerp(cx, nx, i / n) + wave * Math.sin((y - cy) / 52), y]); }
        cx = nx; cy = ny;
      };
      for (let i = 1; i < 24; i++) pts.push([lerp(cx, width * .66, i / 24), cy + 13 * Math.sin(i / 3.2) * (1 - i / 24)]);
      cx = width * .66; pts.push([cx, cy]); const start = pts.length - 1; const marks = [start];
      to(x(), edge + (small ? 40 : 80));
      rest.forEach((section) => {
        const pad = parseFloat(getComputedStyle(section).paddingBottom) || parseFloat(getComputedStyle($('.wrap', section)).paddingBottom);
        if (pad < 60) return;
        const { bottom } = spot(section); const deep = Math.min(pad, 120);
        to(x(), bottom - deep * (small ? .75 : .95), sway); side = -side;
        if (!small) { // a loop on the way across
          const size = 50; to(width / 2, bottom - deep * .62); bare.push([pts.length - 4, pts.length + 56]);
          for (let a = .12; a < Math.PI * 2; a += .12) pts.push([cx + side * size * Math.sin(a), cy + size - size * Math.cos(a)]);
        }
        to(x(), bottom - deep * .3); marks.push(pts.length - 1);
      });
      const goal = spot(finish); to(x(), goal.y - goal.width * .55, sway); to(goal.x, goal.y); marks.push(pts.length - 1);
      return { pts, start, marks, bare, scale, radius, small, goal };
    };

    const build = () => {
      const plan = lay(); const { marks, bare, scale, radius, small } = plan; let { pts } = plan;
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
      const f = (n) => n.toFixed(1); const wide = 4 + 4.5 * scale; const d = [[], [], []]; const ends = [];
      for (let a = 0; a < pts.length - 1;) {
        let b = a + 1; while (b < pts.length - 1 && dist[b] - dist[a] < radius * 1.6) b++;
        const line = pts.slice(a, Math.min(b + 2, pts.length)).map((p) => `${f(p[0])} ${f(p[1])}`).join('L');
        let twist = '';
        for (let i = a; i < b; i++) {
          const tx = pts[i + 1][0] - pts[i][0]; const ty = pts[i + 1][1] - pts[i][1]; const l = Math.hypot(tx, ty) || 1;
          const ox = (-ty * .34 + tx * .3) / l * wide; const oy = (tx * .34 + ty * .3) / l * wide;
          twist += `M${f(pts[i][0] - ox)} ${f(pts[i][1] - oy)}L${f(pts[i][0] + ox)} ${f(pts[i][1] + oy)}`;
        }
        d[0].push(`M${line}`); d[1].push(`M${line}`); d[2].push(twist); ends.push((dist[a] + dist[b]) / 2); a = b;
      }
      // Leaves alternate sides and lean the way the plant is growing; pods hang.
      const total = dist[dist.length - 1]; const buds = []; let grown = ''; let next = 34;
      for (let i = 1; i < pts.length - 1; i++) {
        if (dist[i] < next || dist[i] > total - 260 || bare.some(([p, q]) => i > p && i < q)) continue;
        const heading = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]) * 180 / Math.PI;
        const tight = scale < .7 && Math.abs(heading - 90) < 50; // a phone's margin only has room for small leaves lying along the stem
        const kind = tight ? 'leaf' : ORDER[buds.length % ORDER.length]; const hand = buds.length % 2 ? 1 : -1;
        const turn = kind === 'pod' ? 90 - hand * 24 : heading + hand * (tight ? 24 : kind === 'branch' ? 48 : 62);
        grown += `<g transform="translate(${f(pts[i][0])} ${f(pts[i][1])}) rotate(${f(turn)}) scale(${(scale * (tight ? .66 : kind === 'branch' ? .92 : .8)).toFixed(2)})"><g class="sprout">${GROWS[kind]}</g></g>`;
        buds.push(dist[i]); next = dist[i] + 74 * scale + (tight ? 0 : 22);
      }
      sprouts.innerHTML = grown; const plants = $$('.sprout', sprouts);
      layers.forEach((g, i) => { g.innerHTML = d[i].map((path) => `<path d="${path}"/>`).join(''); });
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

  // Which pea are you today? Each pea has more articles than it shows, and deals out the next three every time.
  const moods = $$('[data-mood]');
  const deals = new Map(moods.map((b) => {
    const list = $$('li', $(`#mood-${b.dataset.mood}`)); let at = Math.floor(Math.random() * (list.length / 3)) * 3;
    return [b, () => { list.forEach((li, i) => { li.hidden = (i - at + list.length) % list.length > 2; }); at = (at + 3) % list.length; }];
  }));
  const pick = (b) => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    deals.get(b)();
    moods.forEach((m) => { m.setAttribute('aria-pressed', m === b); $(`#mood-${m.dataset.mood}`).hidden = m !== b; });
  };
  moods.forEach((b) => {
    let wait;
    b.addEventListener('click', () => pick(b));
    // The short wait means brushing past a pea on the way to the articles doesn't switch them
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') wait = setTimeout(pick, 140, b); });
    b.addEventListener('pointerleave', () => clearTimeout(wait));
    const swap = $('[data-swap]', $(`#mood-${b.dataset.mood}`)); swap.hidden = false; swap.addEventListener('click', deals.get(b));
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
