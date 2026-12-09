(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const root = document.documentElement;

  /* Motion toggle (respects prefers-reduced-motion) */
  const motionBtn = $('[data-motion]');
  const setMotion = on => {
    root.classList.toggle('no-motion', !on);
    motionBtn.textContent = `Animations: ${on ? 'on' : 'off'}`;
    motionBtn.setAttribute('aria-pressed', String(!on));
    localStorage.setItem('wallaya-motion', on ? '1' : '0');
  };
  const stored = localStorage.getItem('wallaya-motion');
  setMotion(stored ? stored === '1' : !matchMedia('(prefers-reduced-motion: reduce)').matches);
  motionBtn.addEventListener('click', () => setMotion(root.classList.contains('no-motion')));

  /* Intro splash */
  const intro = $('#intro');
  const endIntro = () => { intro.classList.add('is-done'); intro.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
  const playIntro = () => {
    intro.classList.remove('is-done');
    intro.setAttribute('aria-hidden', 'false');
    $$('.intro__inner > *').forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; });
    document.body.style.overflow = 'hidden';
    clearTimeout(playIntro.t);
    playIntro.t = setTimeout(endIntro, root.classList.contains('no-motion') ? 1200 : 3800);
  };
  $('[data-skip-intro]').addEventListener('click', () => { clearTimeout(playIntro.t); endIntro(); });
  $('[data-replay-intro]').addEventListener('click', () => { scrollTo(0, 0); playIntro(); });
  if (sessionStorage.getItem('wallaya-intro')) endIntro(); else { sessionStorage.setItem('wallaya-intro', '1'); playIntro(); }

  /* Header */
  const header = $('#header');
  const onScroll = () => header.classList.toggle('is-solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const nav = $('.nav'), toggle = $('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  });
  $$('.nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle.textContent = 'Menu'; toggle.setAttribute('aria-expanded', 'false'); }));

  /* Active nav link */
  const links = new Map($$('.nav a').map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting && links.has(e.target.id)) {
      links.forEach(l => l.classList.remove('is-current'));
      links.get(e.target.id).classList.add('is-current');
    }
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach(s => spy.observe(s));

  /* Reveal on scroll */
  const revealer = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); revealer.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => revealer.observe(el));

  /* Lightbox */
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
  let lbList = [], lbIdx = 0;
  const showLb = () => {
    const f = lbList[lbIdx];
    lbImg.src = $('img', f).src;
    lbImg.alt = $('img', f).alt;
    lbCap.textContent = $('figcaption', f)?.textContent || $('img', f).alt;
    $('[data-lb-note]', lb).textContent = f.hasAttribute('data-photo') || f.closest('#showunit') ? 'Photography of the show unit.' : 'Computer-generated image. For illustration only.';
  };
  const openLb = (list, idx) => { lbList = list; lbIdx = idx; showLb(); lb.hidden = false; document.body.style.overflow = 'hidden'; $('[data-close]', lb).focus(); };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; };
  const stepLb = d => { lbIdx = (lbIdx + d + lbList.length) % lbList.length; showLb(); };
  $('[data-close]', lb).addEventListener('click', closeLb);
  $('[data-lb-prev]', lb).addEventListener('click', () => stepLb(-1));
  $('[data-lb-next]', lb).addEventListener('click', () => stepLb(1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') stepLb(-1);
    if (e.key === 'ArrowRight') stepLb(1);
  });

  /* Carousels */
  $$('[data-carousel]').forEach(section => {
    const track = $('[data-track]', section);
    const slides = $$('.slide', track);
    const counter = $('[data-counter]', section);
    const indexNow = () => {
      const left = track.getBoundingClientRect().left + (parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0);
      let best = 0, d = Infinity;
      slides.forEach((s, i) => { const dd = Math.abs(s.getBoundingClientRect().left - left); if (dd < d) { d = dd; best = i; } });
      return best;
    };
    const update = () => { counter.textContent = `${pad(indexNow() + 1)} / ${pad(slides.length)}`; };
    const go = i => { i = Math.max(0, Math.min(slides.length - 1, i)); track.scrollBy({ left: slides[i].getBoundingClientRect().left - slides[indexNow()].getBoundingClientRect().left, behavior: 'smooth' }); };
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    $('[data-prev]', section).addEventListener('click', () => go(indexNow() - 1));
    $('[data-next]', section).addEventListener('click', () => go(indexNow() + 1));
    $('[data-open-current]', section).addEventListener('click', () => openLb(slides, indexNow()));
    slides.forEach((s, i) => s.addEventListener('click', () => openLb(slides, i)));
    update();
  });

  /* Filterable gallery */
  const G = (cat, file, cap) => ({ cat, src: `../assets/img/${file}.jpg`, cap });
  const gallery = [
    ...[2, 6, 3, 1, 4, 5, 7, 8, 9].map(n => G('exterior', `exterior-${n}`, 'Exterior')),
    ...['LW200850', 'LW200835', 'LW200877', 'LW200961', 'LW200934', 'LW200703', 'LW201036'].map(f => G('showunit', `showunit-${f}`, 'Show unit — photography')),
    ...[1, 2, 3, 4, 5].map(n => G('studio', `studio-${n}`, 'Studio')),
    ...[1, 3, 5, 10].map(n => G('1bed', `1bed-${n}`, '1 Bedroom')),
    ...[4, 6, 7, 11].map(n => G('2bed', `2bed-${n}`, '2 Bedrooms')),
    ...[3, 4, 5, 8].map(n => G('3bed', `3bed-${n}`, '3 Bedrooms')),
  ];
  const grid = $('[data-grid]');
  const render = cat => {
    grid.innerHTML = '';
    const items = gallery.filter(g => cat === 'all' || g.cat === cat).map(g => {
      const f = document.createElement('figure');
      if (g.cat === 'showunit') f.dataset.photo = '';
      f.innerHTML = `<img loading="lazy" src="${g.src}" alt="${g.cap}"><figcaption>${g.cap}</figcaption>`;
      return f;
    });
    items.forEach((f, i) => { f.addEventListener('click', () => openLb(items, i)); grid.appendChild(f); });
  };
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    $$('[data-filter]').forEach(x => x.classList.toggle('is-active', x === b));
    render(b.dataset.filter);
  }));
  render('all');

  /* Unit type tabs */
  const tabs = $$('[data-unit]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', String(x === t)));
    $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.unit; });
  }));
  $$('.unit__plan').forEach(f => f.addEventListener('click', () => openLb([f], 0)));

  /* Masterplan floors */
  const fPlan = $('[data-floor-plan]');
  const fTabs = $$('[data-floor]');
  const fFig = t => { const l = t.textContent.trim().toLowerCase(); const f = document.createElement('figure'); f.innerHTML = `<img src="../assets/masterplan/floor-${t.dataset.floor}.jpg" alt="Masterplan, ${l}"><figcaption>Masterplan — ${l}</figcaption>`; return f; };
  fTabs.forEach(t => t.addEventListener('click', () => {
    fTabs.forEach(x => x.setAttribute('aria-selected', String(x === t)));
    t.parentElement.scrollTo({ left: t.offsetLeft - t.parentElement.offsetLeft - 16, behavior: 'smooth' });
    fPlan.innerHTML = fFig(t).innerHTML;
    fPlan.style.animation = 'none'; fPlan.offsetHeight; fPlan.style.animation = '';
  }));
  fPlan.addEventListener('click', () => openLb(fTabs.map(fFig), fTabs.findIndex(t => t.getAttribute('aria-selected') === 'true')));

  $('[data-year]').textContent = new Date().getFullYear();
})();
