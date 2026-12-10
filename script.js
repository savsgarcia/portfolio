(function () {
  'use strict';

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

  showView(false);
})();

/* ---------- Work: the hero's intro, cases that appear on screen, and back from a case study ----------
   First visit of the session to Work (class set in <head>): the portrait appears, then the hero's
   text writes itself in place, word by word, then the first case appears. Any click, key,
   scroll or touch shows it all at once. Never with reduced motion (the class is never set). */
(function () {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cases = Array.from(document.querySelectorAll('.cases .case'));

  /* Back to work from a case study: scroll to that project (case-study.js sets from-case) */
  let cameFrom = null;
  try { cameFrom = sessionStorage.getItem('from-case'); sessionStorage.removeItem('from-case'); } catch (e) {}
  const back = cameFrom && document.getElementById('case-' + cameFrom);
  if (back && !document.getElementById('view-work').hidden) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    back.scrollIntoView({ block: 'start' });
  }

  /* Cases settle in as they reach the screen. Until the intro ends, they wait for it. */
  let introRunning = root.classList.contains('has-intro');
  const waiting = new Set();
  const show = (el) => el.classList.add('is-in');
  if (!reduced && 'IntersectionObserver' in window) {
    root.classList.add('js-reveal');
    // Cases already on screen when coming back show at once, without moving
    if (back) cases.forEach((c) => { if (c.getBoundingClientRect().top < innerHeight) c.classList.add('is-in', 'is-instant'); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (introRunning) waiting.add(e.target); else show(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    cases.forEach((c) => { if (!c.classList.contains('is-in')) io.observe(c); });
  }

  /* Card backgrounds drift slowly, each on its own random path, only while on screen */
  if (!reduced && 'IntersectionObserver' in window) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    cases.forEach((c) => {
      const v = c.querySelector('.case-visual');
      v.style.setProperty('--drift-dur', rnd(18, 30).toFixed(1) + 's');
      v.style.setProperty('--drift-delay', '-' + rnd(0, 20).toFixed(1) + 's');
      [1, 2, 3].forEach((i) => {
        v.style.setProperty('--drift-x' + i, rnd(-8, 8).toFixed(1) + '%');
        v.style.setProperty('--drift-y' + i, rnd(-6, 6).toFixed(1) + '%');
        v.style.setProperty('--drift-r' + i, rnd(-12, 12).toFixed(1) + 'deg');
      });
    });
    const onscreen = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-onscreen', e.isIntersecting));
    });
    cases.forEach((c) => onscreen.observe(c));
  }

  if (!introRunning) return;
  const hero = document.querySelector('.hero');
  try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}

  const wrapWords = (el) => {
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 1) { walk(child); return; }
        if (child.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        // Split at spaces, and after hyphens so "data-dense" can still break at its hyphen
        child.textContent.split(/(\s+)|(?<=-)(?=\S)/).forEach((part) => {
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
  const at = (el, t) => el.style.setProperty('--d', t + 'ms');

  // The story, in ms from the start: the portrait, then the title word by word, then the line
  // below it a little faster, then the menu and the first case.
  hero.style.setProperty('--rest-delay', '100ms'); // the portrait
  const title = wrapWords(hero.querySelector('.hero-title'));
  title.forEach((w, i) => at(w, 350 + i * 85));
  let t = 350 + (title.length - 1) * 85 + 600;
  wrapWords(hero.querySelector('.hero-lead')).forEach((w) => { at(w, t); t += 35; });
  t += 300;
  const storyEnd = t + 700;
  hero.classList.add('is-ready');

  let done = false;
  let timer;
  const finish = (fast) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    events.forEach((e) => window.removeEventListener(e, skip, true));
    if (fast) {
      hero.classList.add('is-fast', 'is-playing');
      // Words already waiting keep their delay once their transition has started: skip the wait,
      // so everything still to come fades in now
      void hero.offsetWidth;
      if (hero.getAnimations) {
        hero.getAnimations({ subtree: true }).forEach((a) => {
          const delay = a.effect.getTiming().delay || 0;
          if ((a.currentTime || 0) < delay) a.currentTime = delay;
        });
      }
    }
    introRunning = false;
    // The menu (sidebar or top bar) comes in once the story is told or skipped
    root.classList.remove('intro-chrome');
    waiting.forEach(show);
    waiting.clear();
    // The words are already in place: dropping the class changes nothing on screen
    // (intro-done keeps Work from fading in again as a view, until the view changes)
    setTimeout(() => {
      root.classList.add('intro-done');
      root.classList.remove('has-intro');
      window.addEventListener('hashchange', () => root.classList.remove('intro-done'), { once: true });
    }, fast ? 600 : 1200);
  };
  const skip = () => finish(true);
  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  events.forEach((e) => window.addEventListener(e, skip, { capture: true, passive: true }));
  window.addEventListener('hashchange', skip, { once: true });

  const start = () => {
    if (done) return;
    requestAnimationFrame(() => {
      hero.classList.add('is-playing');
      timer = setTimeout(() => finish(false), storyEnd);
    });
  };
  // Wait for Fraunces (at most 600ms) so the words don't change font mid-animation
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 600))]).then(start);
})();
