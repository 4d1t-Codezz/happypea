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
