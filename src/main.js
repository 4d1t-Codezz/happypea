(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Mobile menu
  const toggle = $('.nav__toggle'); const menu = $('#menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', open);
    toggle.firstElementChild.textContent = open ? 'Close' : 'Menu';
    menu.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 981px)').addEventListener('change', () => setMenu(false));

  // The next-event strip disappears once the day has passed, even if nobody rebuilds the site
  const next = $('[data-until]');
  if (next && new Date(`${next.dataset.until}T23:59:59`) < new Date()) next.remove();

  // Which pea are you today?
  const moods = $$('[data-mood]');
  moods.forEach((b) => b.addEventListener('click', () => moods.forEach((m) => {
    m.setAttribute('aria-pressed', m === b);
    $(`#mood-${m.dataset.mood}`).hidden = m !== b;
  })));

  // Article search and topic filter
  const finder = $('[data-finder]');
  if (finder) {
    const STEP = 24; const cards = $$('[data-cards] .card'); const more = $('[data-more]'); const none = $('.none');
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
