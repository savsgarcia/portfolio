(function () {
  'use strict';

  /* ---------- Project content ---------- */

  const chevron = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5l5 5-5 5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
  const lock = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM9 6a3 3 0 0 1 6 0v2H9V6z"/></svg>';

  const projects = {
    'order-sets': {
      num: '01', name: 'Order sets', client: 'Oracle', tag: 'Healthcare',
      title: 'How Dr. Reyes planned a chemo cycle without decoding it',
      description: 'Designing oncology regimens and the day of treatment for a new EHR, inside a build that was already under way.',
      // Stretched link: the only interactive element in the project copy (see .cta--stretched in styles.css)
      cta: '<a class="cta cta--stretched" href="case-studies/order-sets/" data-umami-event="See case study" data-umami-event-project="order-sets">See case study ' + chevron + '</a>',
      bg: '#DCC3D2',
      image: 'assets/img/order-sets.webp', width: 2400, height: 1350,
      alt: 'Cycle 1 of 4 of a lung cancer regimen: the patient summary on the left, pre-medication and treatment orders with an estimated time for each on Day 1.'
    },
    'viu': {
      num: '02', name: 'Insurance profile', client: 'VIU by HUB', tag: 'Insurance',
      title: 'How Frankie found clarity, and a better way to renew',
      description: 'Designing VIU’s account space, where every policy lives in one place and HUB can help before each renewal.',
      cta: '<a class="cta cta--stretched" href="case-studies/viu/" data-umami-event="See case study" data-umami-event-project="viu">See case study ' + chevron + '</a>',
      bg: '#F8F5EC',
      image: 'assets/img/viu.webp', width: 1986, height: 1614,
      alt: 'VIU by HUB account screen: a personal dashboard greeting Frankie with all their policies and recommended coverage.'
    },
    'volana': {
      num: '03', name: 'Cash loans app', client: 'Volana', tag: 'Fintech',
      title: 'How Julieta stopped carrying her circle’s cash across town',
      description: 'Designing an app so people who lived on cash could sign up, track and pay their loans without a trip to the branch.',
      cta: '<a class="cta cta--stretched" href="case-studies/volana/" data-umami-event="See case study" data-umami-event-project="volana">See case study ' + chevron + '</a>',
      bg: '#DDE0FC',
      image: 'assets/img/volana.webp', width: 1920, height: 1232,
      alt: 'Three Volana screens: the borrower’s wallet with the next payment, offering a loan to a trusted member, and rating a member when a loan closes.'
    },
    'order-entry': {
      num: '04', name: 'AI-assisted order entry', client: 'Oracle', tag: 'Healthcare',
      title: 'How Dr. Haven got help ordering, only when he asked for it',
      description: 'Designing AI-assisted order entry for an EHR: when the assistant helps, and when it steps aside.',
      cta: '<span class="cta cta--locked">Available on request · NDA ' + lock + '</span>',
      bg: '#DCE8E1',
      image: 'assets/img/order-entry.webp', width: 1372, height: 784,
      alt: 'AI assistant panel inside an EHR suggesting a lisinopril order ready for review, with relevant chart context.'
    }
  };

  // Preload project images so switching feels instant
  Object.values(projects).forEach(function (p) { const i = new Image(); i.src = p.image; });

  /* ---------- Stacked use cases (tablet/phone) ---------- */

  const stack = document.getElementById('work-stack');
  Object.keys(projects).forEach(function (key) {
    const p = projects[key];
    const article = document.createElement('article');
    article.className = 'case';
    article.innerHTML =
      // Image first: a close-up crop of the product screen
      '<div class="case-visual" style="--panel-bg:' + p.bg + '">' +
        '<img class="project-image project-image--' + key + '" src="' + p.image + '" width="' + p.width + '" height="' + p.height + '" alt="" loading="lazy">' +
      '</div>' +
      '<p class="case-eyebrow">' +
        '<span class="project-tab-num">' + p.num + '</span>' +
        '<span class="case-name">' + p.name + '</span>' +
        '<span class="case-client">' + p.client + ' · ' + p.tag + '</span>' +
      '</p>' +
      '<div class="project-copy">' +
        '<p class="project-tag">' + p.tag + '</p>' +
        '<h2 class="display">' + p.title + '</h2>' +
        '<p class="lede">' + p.description + '</p>' +
        '<p class="project-cta">' + p.cta + '</p>' +
      '</div>';
    article.querySelector('img').alt = p.alt;
    stack.appendChild(article);
  });

  /* ---------- Views (Work / Experience / About) ---------- */

  const views = ['work', 'experience', 'about'];
  const titles = { work: 'Work', experience: 'Experience', about: 'About' };
  const navLinks = document.querySelectorAll('.nav-link');
  const main = document.getElementById('main');

  function currentView() {
    const v = location.hash.replace('#', '');
    return views.indexOf(v) > -1 ? v : 'work';
  }

  function showView(focus) {
    const v = currentView();
    views.forEach(function (name) {
      document.getElementById('view-' + name).hidden = name !== v;
    });
    navLinks.forEach(function (a) {
      if (a.dataset.view === v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.title = titles[v] + ' · Saul García, Product designer';
    closeMenu();
    if (focus) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }

  window.addEventListener('hashchange', function () { showView(true); });

  /* ---------- Project switcher ---------- */

  const workView = document.getElementById('view-work');
  const tabs = Array.from(document.querySelectorAll('.project-tab'));
  const panel = document.getElementById('panel-project');
  const tagEl = panel.querySelector('[data-field="tag"]');
  const titleEl = panel.querySelector('[data-field="title"]');
  const descEl = panel.querySelector('[data-field="description"]');
  const ctaEl = panel.querySelector('[data-field="cta"]');
  const visual = document.querySelector('[data-field="visual"]');
  let switchTimer;

  function selectProject(tab, moveFocus, instant) {
    const key = tab.dataset.project;
    const p = projects[key];
    if (!p || tab.getAttribute('aria-selected') === 'true') return;

    tabs.forEach(function (t) {
      const on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tab.id);
    if (moveFocus) tab.focus();

    clearTimeout(switchTimer);
    visual.style.setProperty('--panel-bg', p.bg);
    if (instant) { renderProject(key, p); return; }
    workView.classList.add('is-switching');

    switchTimer = setTimeout(function () {
      renderProject(key, p);
      requestAnimationFrame(function () { workView.classList.remove('is-switching'); });
    }, 180);
  }

  function renderProject(key, p) {
    tagEl.textContent = p.tag;
    titleEl.innerHTML = p.title;
    descEl.textContent = p.description;
    ctaEl.innerHTML = p.cta;
    const img = document.createElement('img');
    img.className = 'project-image project-image--' + key;
    img.src = p.image;
    img.width = p.width;
    img.height = p.height;
    img.alt = p.alt;
    visual.replaceChildren(img);
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectProject(tab, false); });
    tab.addEventListener('keydown', function (e) {
      let next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectProject(next, true); }
    });
  });

  /* ---------- Opening a case study (cross-document view transition, see styles.css) ----------
     The project's image panel grows into the case study's hero, and back. Each page names the
     element that morphs ("project") only for that navigation. Without support, or with reduced
     motion, pages simply load. */

  // The visible image panel of a project: the desktop panel when it shows that project,
  // otherwise its stacked card if it is on screen.
  function projectVisual(key) {
    if (visual.offsetParent && document.querySelector('.project-tab[aria-selected="true"]').dataset.project === key) return visual;
    const img = stack.querySelector('.project-image--' + key);
    const box = img && img.closest('.case-visual');
    if (!box || !box.offsetParent) return null;
    const r = box.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight ? box : null;
  }

  function nameFor(el, vt) {
    el.style.viewTransitionName = 'project';
    vt.finished.finally(function () { el.style.viewTransitionName = ''; });
  }

  // Leaving Work for a case study
  window.addEventListener('pageswap', function (e) {
    const url = e.viewTransition && e.activation && e.activation.entry && e.activation.entry.url;
    const m = url && new URL(url).pathname.match(/\/case-studies\/([^/]+)\/$/);
    const el = m && projectVisual(m[1]);
    if (el) nameFor(el, e.viewTransition);
  });

  // Coming back from a case study: show the project you were reading, and grow its hero back into it
  let cameFrom = null;
  try { cameFrom = sessionStorage.getItem('vt-from'); sessionStorage.removeItem('vt-from'); } catch (e) {}
  if (cameFrom && projects[cameFrom]) {
    const tab = tabs.find(function (t) { return t.dataset.project === cameFrom; });
    if (tab) selectProject(tab, false, true);
    if (!visual.offsetParent) {
      const card = stack.querySelector('.project-image--' + cameFrom);
      if (card) card.closest('.case').scrollIntoView({ block: 'center' });
    }
  }
  window.addEventListener('pagereveal', function (e) {
    const el = e.viewTransition && cameFrom && projectVisual(cameFrom);
    if (el) nameFor(el, e.viewTransition);
  });

  /* ---------- Mobile menu ---------- */

  const toggle = document.querySelector('.menu-toggle');
  const toggleLabel = toggle.querySelector('.menu-toggle-label');

  function openMenu() {
    document.body.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggleLabel.textContent = 'close';
  }
  function closeMenu() {
    document.body.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggleLabel.textContent = 'menu';
  }

  toggle.addEventListener('click', function () {
    if (document.body.classList.contains('menu-open')) closeMenu();
    else openMenu();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      closeMenu();
      toggle.focus();
    }
  });
  navLinks.forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* ---------- Steady project copy (small desktop) ---------- */
  // The tabs and copy are centered vertically. Titles take two or three lines, so the copy would
  // change height with each project and move the tabs. The copy keeps the height of the tallest
  // project at the current width (--copy-min), measured on a hidden, inert copy of the block.
  function sizeCopy() {
    const copy = panel.querySelector('.project-copy');
    const width = copy.getBoundingClientRect().width;
    if (!width) return;
    const probe = copy.cloneNode(true);
    probe.setAttribute('aria-hidden', 'true');
    probe.inert = true;
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;min-height:0;width:' + width + 'px';
    copy.parentNode.appendChild(probe);
    let tallest = 0;
    Object.values(projects).forEach(function (p) {
      probe.querySelector('[data-field="tag"]').textContent = p.tag;
      probe.querySelector('[data-field="title"]').innerHTML = p.title;
      probe.querySelector('[data-field="description"]').textContent = p.description;
      probe.querySelector('[data-field="cta"]').innerHTML = p.cta;
      tallest = Math.max(tallest, probe.getBoundingClientRect().height);
    });
    probe.remove();
    panel.style.setProperty('--copy-min', Math.ceil(tallest) + 'px');
  }
  let sizeFrame;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(sizeFrame);
    sizeFrame = requestAnimationFrame(sizeCopy);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeCopy);
  sizeCopy();

  showView(false);
})();

/* ---------- Intro (first visit of the session to Work; see .intro in styles.css) ---------- */
(function () {
  'use strict';
  const root = document.documentElement;
  const intro = document.querySelector('.intro');
  if (!intro || !root.classList.contains('has-intro')) return;

  try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}

  // The story, in order: the greeting, a pause, the description word by word, "clarity" in green,
  // then each sector, then where. Times in ms from the start.
  const ms = (n) => n;
  const wrapWords = (el) => {
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          w.className = 'intro-w';
          w.textContent = part;
          words.push(w);
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      });
    };
    walk(el);
    return words;
  };
  const at = (el, t) => el.style.setProperty('--d', ms(t) + 'ms');

  // The pause after the greeting is the beat of the story: the sectors come the same time
  // after the description.
  const beat = 1100;
  wrapWords(intro.querySelector('.intro-hi')).forEach((w, i) => at(w, i * 140));
  const desc = wrapWords(intro.querySelector('.intro-text'));
  desc.forEach((w, i) => at(w, beat + i * 90));
  const descLast = beat + (desc.length - 1) * 90;
  intro.style.setProperty('--key-delay', ms(descLast + 400) + 'ms'); // "clarity" turns green
  const t = descLast + beat;
  const tags = intro.querySelectorAll('.intro-tag');
  tags.forEach((tag, i) => at(tag, t + i * 280));
  // Then where: the closing line, word by word, a little after the last sector
  const path = wrapWords(intro.querySelector('.intro-path'));
  const c = t + (tags.length - 1) * 280 + 700;
  path.forEach((w, i) => at(w, c + i * 70));
  const storyEnd = c + (path.length - 1) * 70 + 700 + 1600; // last word in, then a short hold
  intro.classList.add('is-ready');

  let done = false;
  let timer;
  const finish = (fast) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, skip, true));
    if (fast) intro.classList.add('is-fast');
    intro.classList.add('is-leaving');
    root.classList.add('intro-reveal');
    const end = () => {
      root.classList.remove('has-intro');
      intro.remove();
      setTimeout(() => root.classList.remove('intro-reveal'), 1400);
    };
    intro.addEventListener('transitionend', (e) => { if (e.target === intro) end(); }, { once: true });
    setTimeout(end, 1000); // in case transitionend never fires
  };
  const skip = () => finish(true);
  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  events.forEach((e) => window.addEventListener(e, skip, { capture: true, passive: true }));

  const start = () => {
    if (done) return;
    requestAnimationFrame(() => {
      intro.classList.add('is-playing');
      timer = setTimeout(() => finish(false), ms(storyEnd));
    });
  };
  // Wait for Fraunces (at most 600ms) so the words don't change font mid-animation
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 600))]).then(start);
})();
