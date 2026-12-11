(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Year
  $$('[data-year]').forEach(e => (e.textContent = new Date().getFullYear()));

  // Header: solid after hero, hide on scroll down
  const header = $('#header');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('is-solid', y > innerHeight * 0.6);
    header.classList.toggle('is-hidden', y > innerHeight && y > lastY + 4);
    if (y < lastY - 4) header.classList.remove('is-hidden');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Menu
  const menu = $('#menu');
  const openBtn = $('[data-menu-open]');
  const menuImg = $('[data-menu-img]');
  let menuTimer = 0;
  const setMenu = (open, keepFocus) => {
    clearTimeout(menuTimer);
    openBtn.setAttribute('aria-expanded', open);
    if (open) {
      menu.classList.remove('is-closing');
      menu.hidden = false;
      menu.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      $('[data-menu-close]').focus();
      return;
    }
    if (menu.hidden) return;
    const finish = () => {
      menu.hidden = true;
      menu.classList.remove('is-open', 'is-closing');
      document.body.style.overflow = '';
    };
    if (!keepFocus) openBtn.focus();
    else document.body.style.overflow = ''; // let the link jump to its section right away
    if (reduce) { finish(); return; }
    menu.classList.add('is-closing');
    menuTimer = setTimeout(finish, 400);
  };
  openBtn.addEventListener('click', () => setMenu(true));
  $('[data-menu-close]').addEventListener('click', () => setMenu(false));
  $('.menu__media', menu).addEventListener('click', () => setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  $$('.menu__nav a').forEach(a => {
    a.addEventListener('mouseenter', () => { if (a.dataset.img) menuImg.src = a.dataset.img; });
    a.addEventListener('click', () => setMenu(false, true));
  });

  // Reveal on scroll
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  // Parallax
  const par = $$('[data-parallax]');
  if (!reduce && par.length) {
    let ticking = false;
    const run = () => {
      par.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const k = parseFloat(el.dataset.parallax) || 0.15;
        el.style.transform = `translate3d(0, ${(r.top + r.height / 2 - innerHeight / 2) * -k}px, 0)`;
      });
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  // Tabs helper
  const tabs = (buttons, onSelect) => buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.setAttribute('aria-selected', x === b));
    onSelect(b);
  }));

  // Calm architecture: expanding panels
  const pans = $$('[data-pan]');
  pans.forEach(btn => btn.addEventListener('click', () => {
    pans.forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-open', on);
      b.setAttribute('aria-expanded', on);
    });
  }));

  // Sights
  const sights = $('[data-sights]');
  if (sights) {
    const img = $('[data-sight-img]', sights);
    tabs($$('[role="tab"]', sights), b => {
      img.style.opacity = 0;
      setTimeout(() => { img.src = b.dataset.img; img.style.objectPosition = b.dataset.pos || ''; img.alt = b.textContent.trim() + ', Phuket'; img.onload = () => (img.style.opacity = 1); }, 250);
      $('[data-sight-min]', sights).textContent = b.dataset.min;
      $('[data-sight-name]', sights).innerHTML = b.dataset.name;
      $('[data-sight-text]', sights).textContent = b.dataset.text;
    });
  }

  // Amenities slider
  const slider = $('[data-slider]');
  if (slider) {
    const imgs = $$('.amen__media img', slider);
    const arts = $$('.amen__panel article', slider);
    const num = $('[data-slide-num]', slider);
    let i = 0;
    const go = n => {
      i = (n + imgs.length) % imgs.length;
      imgs.forEach((e, j) => e.classList.toggle('is-active', j === i));
      arts.forEach((e, j) => e.classList.toggle('is-active', j === i));
      num.textContent = String(i + 1).padStart(2, '0');
    };
    $('[data-prev]', slider).addEventListener('click', () => go(i - 1));
    $('[data-next]', slider).addEventListener('click', () => go(i + 1));
  }

  // Contact drawer: choose an option, then a short form sent via WhatsApp
  const drawer = $('[data-drawer]');
  if (drawer && drawer.showModal) {
    const views = $$('[data-view]', drawer), form = $('[data-drawer-form]', drawer);
    const back = $('[data-drawer-back]', drawer), brand = $('[data-drawer-brand]', drawer);
    const MODES = {
      call: { title: 'Request a call back', text: 'Leave your number and the best time to call.', label: 'Best time to call', cta: 'Request a call back',
        picks: ['Any time', 'Morning', 'Afternoon', 'Evening'] },
      visit: { title: 'Book a visit', text: 'Tell us when suits you and we will confirm a time for your show-unit tour.', label: 'When would you like to visit?', cta: 'Request a visit',
        picks: ['This week', 'Next week', 'A weekend', 'Not sure yet'] }
    };
    let mode = 'call', opener = null;
    const show = (name, focusEl) => {
      views.forEach(v => (v.hidden = v.dataset.view !== name));
      back.hidden = name === 'menu';
      brand.hidden = name !== 'menu';
      const f = focusEl || (name === 'menu' ? $('.opt', drawer) : null);
      if (f) setTimeout(() => f.focus(), 30);
    };
    const setMode = m => {
      mode = m;
      const M = MODES[m];
      $('[data-form-title]', form).textContent = M.title;
      $('[data-form-text]', form).textContent = M.text;
      $('[data-pick-label]', form).textContent = M.label;
      $('[data-form-cta]', form).textContent = M.cta;
      const fs = $('[data-picks]', form);
      $$('label', fs).forEach(l => l.parentNode.removeChild(l));
      M.picks.forEach((p, k) => {
        const l = document.createElement('label');
        l.innerHTML = `<input type="radio" name="when" value="${p}"${k === 0 ? ' checked' : ''}><span>${p}</span>`;
        fs.append(l);
      });
    };
    const openDrawer = e => {
      e.preventDefault();
      opener = e.currentTarget;
      drawer.classList.remove('is-closing');
      show('menu');
      drawer.showModal();
      document.body.style.overflow = 'hidden';
      setTimeout(() => $('.opt', drawer).focus(), reduce ? 0 : 350);
    };
    const closeDrawer = () => {
      if (!drawer.open || drawer.classList.contains('is-closing')) return;
      if (reduce) { drawer.close(); return; }
      drawer.classList.add('is-closing');
      setTimeout(() => { drawer.classList.remove('is-closing'); drawer.close(); }, 340);
    };
    $$('[data-contact-open]').forEach(b => b.addEventListener('click', openDrawer));
    $$('[data-drawer-close]', drawer).forEach(b => b.addEventListener('click', closeDrawer));
    $$('[data-drawer-go]', drawer).forEach(b => b.addEventListener('click', () => {
      setMode(b.dataset.drawerGo);
      show('form', $('input[name="name"]', form));
    }));
    back.addEventListener('click', () => show('menu'));
    drawer.addEventListener('cancel', e => { e.preventDefault(); closeDrawer(); });
    drawer.addEventListener('click', e => { if (e.target === drawer) closeDrawer(); });
    drawer.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (opener) opener.focus();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form);
      const visit = mode === 'visit';
      const lines = [
        visit ? "Hello, I'd like to book a show-unit visit at Wallaya Residence Nai Harn." : "Hello, please call me back about Wallaya Residence Nai Harn.",
        `Name: ${d.get('name')}`,
        `Phone: ${d.get('phone')}`,
        `${visit ? 'Preferred visit' : 'Best time to call'}: ${d.get('when')}`
      ];
      window.open(`https://wa.me/66955508761?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
      $('[data-done-text]', drawer).textContent = visit
        ? `Your visit request (${String(d.get('when')).toLowerCase()}) is ready in WhatsApp. Press send there and we will confirm a time.`
        : `Your call-back request (${String(d.get('when')).toLowerCase()}) is ready in WhatsApp. Press send there and our sales team will call you.`;
      show('done', $('[data-done-title]', drawer));
      form.reset();
    });
    setMode('call');
  }

  // Hero slideshow: crossfade with progress lines
  const hero = $('[data-hero]');
  if (hero) {
    const slides = $$('.hero__slide', hero), tabsEl = $$('[data-hero-tab]', hero);
    const num = $('[data-hero-num]', hero), pauseBtn = $('[data-hero-pause]', hero);
    let cur = 0, userPaused = reduce, hovering = false;
    hero.classList.toggle('is-static', reduce);
    const sync = () => {
      const paused = userPaused || hovering || document.hidden;
      hero.classList.toggle('is-paused', paused && !reduce);
      hero.classList.toggle('is-user-paused', userPaused && !reduce);
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    };
    const go = (to, focus) => {
      cur = (to + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === cur;
        s.classList.toggle('is-active', on);
        on ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true');
        if (on) s.loading = 'eager';
      });
      tabsEl.forEach((t, k) => {
        const on = k === cur;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-done', k < cur);
        // restart the progress-bar animation
        const bar = $('i', t);
        bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      num.textContent = String(cur + 1).padStart(2, '0');
      // some photos are very light: darken the shade behind the title for them
      hero.classList.toggle('is-shade-strong', slides[cur].dataset.shade === 'strong');
      const nx = slides[(cur + 1) % slides.length];
      if (nx) nx.loading = 'eager';
      if (focus) tabsEl[cur].focus();
    };
    tabsEl.forEach((t, k) => {
      t.addEventListener('click', () => go(k));
      $('i', t).addEventListener('animationend', () => { if (k === cur) go(cur + 1); });
      t.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, true); }
      });
    });
    $('[data-hero-prev]', hero).addEventListener('click', () => go(cur - 1));
    $('[data-hero-next]', hero).addEventListener('click', () => go(cur + 1));
    pauseBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      sync();
    });
    const ctrls = $('.hero__controls', hero);
    ctrls.addEventListener('mouseenter', () => { hovering = true; sync(); });
    ctrls.addEventListener('mouseleave', () => { hovering = false; sync(); });
    // keyboard users: hold the slide while focus is in the controls
    ctrls.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { hovering = true; sync(); } });
    ctrls.addEventListener('focusout', () => { hovering = ctrls.matches(':hover'); sync(); });
    document.addEventListener('visibilitychange', sync);
    go(0); sync();
  }

  // Masterplan: numbered plan per floor, available list, detail card
  const plan = $('[data-plan]');
  if (plan && window.WALLAYA_UNITS) {
    const UNITS = window.WALLAYA_UNITS, TYPES = window.WALLAYA_TYPES, AV = window.WALLAYA_AVAILABILITY || {};
    const res = new Set(AV.reserved || []), sold = new Set(AV.sold || []);
    UNITS.forEach(u => (u.st = sold.has(u.id) ? 'sold' : res.has(u.id) ? 'res' : 'avail'));
    const ST = { avail: 'Available', res: 'Reserved', sold: 'Sold' };
    const PLANS = { studio: 'studio', one: '1bed', two: '2bed', three: '3bed' };
    const WA = 'https://wa.me/66955508761?text=';
    const map = $('[data-map]', plan), mapImg = $('[data-map-img]', plan);
    const floorsEl = $('[data-floors]', plan);
    const X0 = 180, Y0 = 660, W = 1780, H = 580;
    const pct = v => (Math.round(v * 1000) / 1000) + '%';
    let floor = 5, sel = null;

    // Floor tabs
    for (let f = 1; f <= 7; f++) {
      const all = UNITS.filter(u => u.floor === f);
      const n = all.filter(u => u.st === 'avail').length, r = all.filter(u => u.st === 'res').length;
      const w = v => (Math.round(v / all.length * 1000) / 10) + '%';
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.floor = f;
      b.setAttribute('aria-label', `Floor ${f}, ${n} available`);
      b.innerHTML = `<b><i>Floor </i>${f}</b><span>${n} <i>available</i><em>free</em></span><span class="plan__bar" aria-hidden="true"><i style="width:${w(n)}"></i><i style="width:${w(r)}"></i></span>`;
      b.addEventListener('click', () => { floor = f; sel = null; render(); });
      floorsEl.append(b);
    }

    function renderMap() {
      $$('.unit-hs', map).forEach(e => e.parentNode.removeChild(e));
      const file = `floor-${floor}.jpg`;
      if (!mapImg.src.endsWith(file)) {
        map.classList.add('is-loading');
        mapImg.onload = () => map.classList.toggle('is-loading', false);
        mapImg.src = `../assets/masterplan/${file}`;
      }
      mapImg.alt = `Floor ${floor} plan with residence numbers`;
      UNITS.filter(u => u.floor === floor).forEach(u => {
        const [x1, y1, x2, y2] = u.box;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'unit-hs' + (u.st === 'avail' ? '' : ' is-' + u.st);
        b.style.cssText = `left:${pct((x1 - X0) / W * 100)};top:${pct((y1 - Y0) / H * 100)};width:${pct((x2 - x1) / W * 100)};height:${pct((y2 - y1) / H * 100)}`;
        b.setAttribute('aria-label', `${u.id}, ${TYPES[u.type].name}, ${ST[u.st]}`);
        b.setAttribute('aria-pressed', !!sel && sel.id === u.id);
        b.innerHTML = `<span>${u.id}</span>`;
        b.addEventListener('click', () => { sel = u; renderMap(); renderCard(); });
        map.append(b);
      });
      const sc = $('[data-plan-scroll]', plan), on = $('.unit-hs[aria-pressed="true"]', map);
      if (on && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = on.offsetLeft + on.offsetWidth / 2 - sc.clientWidth / 2;
    }

    function renderCard() {
      const u = sel, t = TYPES[u.type];
      const img = $('[data-card-plan]', plan);
      img.src = `../assets/plans/${PLANS[u.type]}.jpg`;
      img.alt = `${t.name} floor plan, 3D`;
      $('[data-card-where]', plan).textContent = `Building ${u.building} · Floor ${u.floor}`;
      const st = $('[data-card-status]', plan);
      st.textContent = ST[u.st];
      st.className = 'pill-st' + (u.st === 'avail' ? '' : ' is-' + u.st);
      $('[data-card-id]', plan).textContent = u.id;
      $('[data-card-name]', plan).textContent = t.name;
      $('[data-card-facts]', plan).textContent = `${t.size} m² · from ${t.price}`;
      const cta = $('[data-card-cta]', plan);
      const msg = u.st === 'avail'
        ? `Hello, I'm interested in residence ${u.id} (${t.name}, Building ${u.building}, floor ${u.floor}) at Wallaya Residence Nai Harn.`
        : `Hello, residence ${u.id} at Wallaya Residence Nai Harn is ${ST[u.st].toLowerCase()}. Please tell me about similar ${t.name.toLowerCase()} homes.`;
      cta.href = WA + encodeURIComponent(msg);
      cta.textContent = u.st === 'avail' ? `Ask about ${u.id}` : u.st === 'res' ? 'Join the waitlist' : 'Ask for similar homes';
      cta.className = 'pill ' + (u.st === 'avail' ? 'pill--gold' : 'pill--line');
    }

    function render() {
      const here = UNITS.filter(u => u.floor === floor);
      if (!sel || sel.floor !== floor) sel = here.find(u => u.st === 'avail') || here[0];
      $$('button', floorsEl).forEach(b => b.setAttribute('aria-selected', +b.dataset.floor === floor));
      renderMap(); renderCard();
    }

    $('[data-card-layout]', plan).addEventListener('click', () => {
      const tab = $(`[data-unit="${TYPES[sel.type].tab}"]`);
      if (tab) tab.click();
      $('#residences').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
    // Masterplan viewer (pop-up): floor rail, zoom, unit dots + detail card
    const dlg = $('[data-plan-dialog]', plan);
    if (dlg && dlg.showModal) {
      const FLOORS = ['g', 1, 2, 3, 4, 5, 6, 7];
      const W0 = 2296, H0 = 1623, RATIO = 2400 / 1696;
      const stage = $('[data-mp-stage]', dlg), canvas = $('[data-mp-canvas]', dlg), mImg = $('[data-mp-img]', dlg);
      const card = $('[data-mp-card]', dlg), legend = $('[data-mp-legend]', dlg);
      const zoomLabel = $('[data-mp-zoomlabel]', dlg);
      let mf = 5, zoom = 1, mSel = null;
      const flName = f => (f === 'g' ? 'Ground floor' : `Floor ${f}`);
      const floorBtns = FLOORS.map(f => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        const all = UNITS.filter(u => u.floor === f), n = all.filter(u => u.st === 'avail').length;
        b.setAttribute('aria-label', f === 'g' ? 'Ground floor, parking and lobby' : `Floor ${f}, ${n} of ${all.length} available`);
        b.innerHTML = `<b aria-hidden="true">${f === 'g' ? 'G' : f}</b><span class="mp__fl"><span class="mp__flrow"><strong>${flName(f)}</strong><span>${f === 'g' ? 'Parking' : n + ' / ' + all.length}</span></span><span class="mp__bar" aria-hidden="true"><i style="width:${all.length ? Math.round(n / all.length * 100) : 0}%"></i></span></span>`;
        b.addEventListener('click', () => setFloor(f));
        li.append(b);
        $('[data-mp-floors]', dlg).append(li);
        return b;
      });
      const fit = () => {
        const cs = getComputedStyle(stage);
        const w = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const h = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        // phones: fill the stage height and pan sideways, so the numbers stay readable
        const base = matchMedia('(max-width: 800px)').matches ? h * RATIO : Math.min(w, h * RATIO);
        const fw = Math.max(200, base) * zoom;
        canvas.style.width = fw + 'px';
        canvas.style.height = fw / RATIO + 'px';
        zoomLabel.textContent = Math.round(zoom * 100) + '%';
        $('[data-mp-zoom="-1"]', dlg).disabled = zoom <= 1;
        $('[data-mp-zoom="1"]', dlg).disabled = zoom >= 3;
      };
      const setZoom = z => {
        const cx = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth, cy = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
        zoom = z; fit();
        stage.scrollLeft = cx * stage.scrollWidth - stage.clientWidth / 2;
        stage.scrollTop = cy * stage.scrollHeight - stage.clientHeight / 2;
      };
      const showCard = u => {
        mSel = u;
        $$('.mp-dot', canvas).forEach(d => d.setAttribute('aria-pressed', !!u && d.dataset.id === u.id));
        card.hidden = !u; legend.hidden = !!u;
        if (!u) return;
        const dot = $(`.mp-dot[data-id="${u.id}"]`, canvas);
        if (dot && stage.scrollWidth > stage.clientWidth) stage.scrollLeft = dot.offsetLeft + canvas.offsetLeft - stage.clientWidth / 2;
        const t = TYPES[u.type];
        $('[data-mp-id]', dlg).textContent = u.id;
        $('[data-mp-where]', dlg).textContent = `Building ${u.building} · Floor ${u.floor}`;
        const st = $('[data-mp-status]', dlg);
        st.textContent = ST[u.st]; st.className = 'pill-st' + (u.st === 'avail' ? '' : ' is-' + u.st);
        $('[data-mp-type]', dlg).textContent = t.name;
        $('[data-mp-size]', dlg).textContent = `${t.size} m²`;
        $('[data-mp-price]', dlg).textContent = t.price;
        const cta = $('[data-mp-cta]', dlg);
        cta.href = WA + encodeURIComponent(u.st === 'avail'
          ? `Hello, I'm interested in residence ${u.id} (${t.name}, Building ${u.building}, floor ${u.floor}) at Wallaya Residence Nai Harn.`
          : `Hello, residence ${u.id} at Wallaya Residence Nai Harn is ${ST[u.st].toLowerCase()}. Please tell me about similar ${t.name.toLowerCase()} homes.`);
        cta.textContent = u.st === 'avail' ? `Ask about ${u.id}` : u.st === 'res' ? 'Join the waitlist' : 'Ask for similar homes';
        $('[data-mp-layout]', dlg).textContent = `See the ${t.name.toLowerCase()} layout`;
      };
      const setFloor = f => {
        mf = f; zoom = 1; showCard(null);
        floorBtns.forEach((b, i) => b.setAttribute('aria-current', FLOORS[i] === f));
        mImg.src = `../assets/masterplan/floor-${f}.jpg`;
        mImg.alt = `Masterplan, ${flName(f).toLowerCase()}`;
        $('[data-mp-title]', dlg).textContent = flName(f);
        $$('.mp-dot', canvas).forEach(d => d.parentNode.removeChild(d));
        const here = UNITS.filter(u => u.floor === f);
        here.forEach(u => {
          const [x1, y1, x2, y2] = u.box;
          const d = document.createElement('button');
          d.type = 'button';
          d.className = 'mp-dot' + (u.st === 'avail' ? '' : ' is-' + u.st);
          d.dataset.id = u.id;
          d.style.left = pct((x1 + x2) / 2 / W0 * 100);
          d.style.top = pct((y1 + y2) / 2 / H0 * 100);
          d.setAttribute('aria-label', `${u.id}, ${TYPES[u.type].name}, ${ST[u.st]}`);
          d.setAttribute('aria-pressed', 'false');
          d.innerHTML = `<i aria-hidden="true"></i><b aria-hidden="true">${u.id}</b>`;
          d.addEventListener('click', () => showCard(mSel === u ? null : u));
          canvas.append(d);
        });
        const n = here.filter(u => u.st === 'avail').length;
        legend.hidden = !here.length;
        $('[data-mp-sub]', dlg).innerHTML = f === 'g' ? 'Parking, lobby and services' : `${n} of ${here.length} residences available<span class="mp__keys"> · Use ← → to change floor</span>`;
        const fc = $('[data-mp-floorcta]', dlg);
        fc.textContent = f === 'g' ? 'Ask about parking' : `Ask about floor ${f}`;
        fc.href = WA + encodeURIComponent(f === 'g' ? 'Hello, I have a question about parking at Wallaya Residence Nai Harn.' : `Hello, I'd like to know about the available residences on floor ${f} at Wallaya Residence Nai Harn.`);
        fit(); stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, 0);
        // keep the section's plan on the same floor
        if (f !== 'g' && f !== floor) { floor = f; sel = null; render(); }
      };
      $$('[data-mp-zoom]', dlg).forEach(b => b.addEventListener('click', () => {
        const d = +b.dataset.mpZoom;
        setZoom(d === 0 ? 1 : Math.min(3, Math.max(1, zoom + d * 0.5)));
      }));
      $('[data-mp-cardclose]', dlg).addEventListener('click', () => showCard(null));
      $('[data-mp-layout]', dlg).addEventListener('click', () => {
        if (!mSel) return;
        const tab = $(`[data-unit="${TYPES[mSel.type].tab}"]`);
        dlg.close();
        if (tab) tab.click();
        $('#residences').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
      dlg.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (e.target.closest('.mp__zoom')) return;
        const i = FLOORS.indexOf(mf) + (e.key === 'ArrowRight' ? 1 : -1);
        if (i < 0 || i >= FLOORS.length) return;
        e.preventDefault(); setFloor(FLOORS[i]);
        floorBtns[i].focus();
      });
      window.addEventListener('resize', () => { if (dlg.open) fit(); });
      $('[data-plan-zoom]', plan).addEventListener('click', () => {
        dlg.showModal();
        document.body.style.overflow = 'hidden';
        setFloor(floor);
        if (sel && sel.floor === floor) showCard(sel);
      });
      $('[data-dialog-close]', dlg).addEventListener('click', () => dlg.close());
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener('close', () => (document.body.style.overflow = ''));
    } else if (dlg) {
      $('[data-plan-zoom]', plan).addEventListener('click', () => window.open(`../assets/masterplan/floor-${floor}.jpg`, '_blank', 'noopener'));
    }
    if (AV.EXAMPLE_DATA) $('[data-plan-note]', plan).textContent = 'Example availability shown for the design. Prices from the price list dated 27 Nov 2026, leasehold.';
    render();
  }

  // Residences
  const units = $('[data-units]');
  if (units) {
    tabs($$('[data-unit]', units), b => {
      $$('[data-panel]', units).forEach(p => {
        const on = p.dataset.panel === b.dataset.unit;
        p.hidden = !on;
        p.classList.toggle('is-active', on);
      });
    });
  }

  // Construction update: month scrubber
  const build = $('[data-build]'), BD = window.WALLAYA_BUILD;
  if (build && BD && BD.months && BD.months.length) {
    const months = BD.months, now = Math.min(Math.max(BD.now || months.length, 1), months.length);
    const list = $('[data-build-months]', build), fill = $('[data-build-fill]', build);
    const slidesEl = $('[data-build-slides]', build), ph = $('[data-build-ph]', build);
    const dotsEl = $('[data-build-dots]', build), countEl = $('[data-build-count]', build);
    let slides = [], dots = [], cur = 0;
    const load = i => { const im = slides[i]; if (im && !im.src) im.src = im.dataset.src; };
    const go = i => {
      if (!slides.length) return;
      cur = (i + slides.length) % slides.length;
      slides.forEach((im, n) => { im.classList.toggle('is-on', n === cur); im.setAttribute('aria-hidden', n !== cur); });
      dots.forEach((d, n) => d.setAttribute('aria-current', n === cur));
      countEl.textContent = `${cur + 1} / ${slides.length}`;
      load(cur); load((cur + 1) % slides.length);
    };
    const buildSlides = m => {
      const list = m.photos || (m.photo ? [m.photo] : []);
      slidesEl.textContent = ''; dotsEl.textContent = '';
      slides = list.map((src, n) => {
        const im = document.createElement('img');
        im.dataset.src = src; im.decoding = 'async';
        im.alt = `${m.alt || 'Construction site, ' + m.date} (photo ${n + 1} of ${list.length})`;
        slidesEl.append(im);
        return im;
      });
      dots = list.map((_, n) => {
        const d = document.createElement('button');
        d.type = 'button'; d.setAttribute('aria-label', `Photo ${n + 1} of ${list.length}`);
        d.innerHTML = '<i aria-hidden="true"></i>';
        d.addEventListener('click', () => go(n));
        dotsEl.append(d);
        return d;
      });
      ph.hidden = list.length > 0;
      go(0);
    };
    $('[data-build-prev]', build).addEventListener('click', () => go(cur - 1));
    $('[data-build-next]', build).addEventListener('click', () => go(cur + 1));
    // Swipe on touch screens
    let x0 = null;
    slidesEl.addEventListener('pointerdown', e => { x0 = e.clientX; });
    slidesEl.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    });
    list.style.setProperty('--n', months.length);
    // solid line up to the latest update, dashed on to the next month
    list.style.setProperty('--done', months.length > 1 ? (now - 1) / (months.length - 1) : 0);
    fill.style.width = months.length > 1 ? ((now - 1) / (months.length - 1) * 100) + '%' : '0';
    const btns = months.map((m, k) => {
      const b = document.createElement('button');
      const sub = m.next ? 'Coming soon' : k === now - 1 ? 'Latest update' : 'Update';
      b.type = 'button'; b.setAttribute('role', 'tab');
      if (m.next) b.classList.add('is-next'); else if (k === now - 1) b.classList.add('is-latest');
      b.setAttribute('aria-label', `${m.date}, ${sub.toLowerCase()}`);
      b.innerHTML = `<i aria-hidden="true"></i><span>${m.label}</span><small>${sub}</small>`;
      b.addEventListener('click', () => show(k));
      list.append(b);
      return b;
    });
    const show = k => {
      const m = months[k];
      btns.forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.tabIndex = i === k ? 0 : -1; });
      $('[data-build-step]', build).textContent = m.date;
      $('[data-build-title]', build).textContent = m.title;
      $('[data-build-body]', build).textContent = m.text;
      $('[data-build-badge]', build).textContent = k === now - 1 ? 'Latest update' : m.date;
      $('[data-build-cta]', build).textContent = m.next ? 'Get the next update' : 'Follow the build';
      if (m.visit) $('[data-build-visit]', build).textContent = m.visit;
      build.classList.toggle('is-next', !!m.next);
      buildSlides(m);
      if (list.scrollWidth > list.clientWidth) list.scrollLeft = btns[k].offsetLeft - list.clientWidth / 2 + btns[k].offsetWidth / 2;
    };
    // Arrow keys move between the months
    list.addEventListener('keydown', e => {
      const cur = btns.findIndex(b => b.getAttribute('aria-selected') === 'true'), last = btns.length - 1;
      const to = e.key === 'ArrowRight' ? Math.min(cur + 1, last) : e.key === 'ArrowLeft' ? Math.max(cur - 1, 0) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
      if (to < 0) return;
      e.preventDefault(); show(to); btns[to].focus();
    });
    show(now - 1);
  }

  // Contact form -> WhatsApp
  const form = $('[data-form]');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form);
      const msg = `Hello, I'd like a callback about Wallaya Residence Nai Harn.\nName: ${d.get('name')}\nPhone: ${d.get('phone')}`;
      window.open(`https://wa.me/66955508761?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  }
})();
