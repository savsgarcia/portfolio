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

/* ---------- Work: back from a case study, and the hero's intro ----------
   First visit of the session to Work (class set in <head>): the portrait appears, then the hero's
   text writes itself in place, word by word, then the menu and the projects appear. Any click, key,
   scroll or touch shows it all at once. Never with reduced motion (the class is never set). */
(function () {
  'use strict';
  const root = document.documentElement;

  /* Back to work from a case study: scroll to that project (case-study.js sets from-case) */
  let cameFrom = null;
  try { cameFrom = sessionStorage.getItem('from-case'); sessionStorage.removeItem('from-case'); } catch (e) {}
  const back = cameFrom && document.getElementById('case-' + cameFrom);
  if (back && !document.getElementById('view-work').hidden) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    back.scrollIntoView({ block: 'start' });
  }

  if (!root.classList.contains('has-intro')) return;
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
    // The menu (sidebar or top bar) and the projects come in once the story is told or skipped
    root.classList.remove('intro-chrome');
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

/* ---------- "View case study" cursor (see .case-cursor in styles.css) ----------
   Over a card that opens a case study, a round label in the card's color follows the mouse.
   Only with a mouse (hover and a fine pointer); it never reacts to clicks, the card's link does. */
(function () {
  'use strict';
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cursor = document.createElement('div');
  cursor.className = 'case-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.textContent = 'View case study';
  document.body.appendChild(cursor);
  document.documentElement.classList.add('has-case-cursor');

  let x = -200, y = -200, cx = x, cy = y, raf = 0, card = null;
  const place = () => { cursor.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)'; };
  const follow = () => {
    // A light trail behind the pointer; straight to it with reduced motion
    const k = reduced ? 1 : 0.25;
    cx += (x - cx) * k; cy += (y - cy) * k;
    place();
    raf = (Math.abs(x - cx) > 0.3 || Math.abs(y - cy) > 0.3) ? requestAnimationFrame(follow) : 0;
  };
  const update = () => {
    const el = document.elementFromPoint(x, y);
    const over = el && !el.closest('.live-toggle') ? el.closest('.case') : null;
    const next = over && over.querySelector('.cta--stretched') ? over : null;
    if (next !== card) {
      if (next && !card) { cx = x; cy = y; place(); } // appear where the pointer is
      card = next;
      if (card) cursor.style.setProperty('--cursor-bg', getComputedStyle(card).getPropertyValue('--c-cursor'));
      cursor.classList.toggle('is-on', !!card);
    }
    if (card && !raf) raf = requestAnimationFrame(follow);
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    update();
  }, { passive: true });
  // The page scrolls under a still mouse: check what is under it now
  window.addEventListener('scroll', () => { if (x > -200) update(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { card = null; cursor.classList.remove('is-on'); });
  window.addEventListener('hashchange', () => { card = null; cursor.classList.remove('is-on'); });
})();
