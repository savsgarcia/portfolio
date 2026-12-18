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
    if (v === 'experience') { alignExperience(); experienceIntro(); }
    if (focus) {
      window.scrollTo(0, 0);
      // Screen readers start the new view at its heading (h1 has tabindex="-1"), not inside it
      const h1 = document.querySelector('#view-' + v + ' h1');
      (h1 || main).focus({ preventScroll: true });
    }
  }

  /* ---------- Experience: starts where the Work headline is, and its first-visit entrance ---------- */

  const desktop = window.matchMedia('(min-width: 1025px)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const expView = document.getElementById('view-experience');
  const workView = document.getElementById('view-work');
  const timeline = expView.querySelector('.timeline');

  // From 1025px the first job starts at the height of the Work headline, so switching views
  // keeps the eye in place. Work is hidden then, so it is shown for one measure (not painted):
  // both offsets are taken from the top of their own view, which also cancels view-in's motion.
  function alignExperience() {
    if (expView.hidden) return;
    if (!desktop.matches) { timeline.style.removeProperty('--exp-shift'); return; }
    const h1 = workView.querySelector('h1');
    workView.style.visibility = 'hidden';
    workView.hidden = false;
    const h1Offset = h1.getBoundingClientRect().top - workView.getBoundingClientRect().top;
    workView.hidden = true;
    workView.style.visibility = '';
    // Where the first job starts without the shift (the current margin is taken out, not reset:
    // a reset can lag behind by a transition)
    const cs = getComputedStyle(timeline);
    const jobOffset = timeline.getBoundingClientRect().top - expView.getBoundingClientRect().top
      - (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.paddingTop) || 0);
    timeline.style.setProperty('--exp-shift', Math.round(h1Offset - jobOffset) + 'px');
  }
  let alignFrame = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(alignFrame);
    alignFrame = requestAnimationFrame(alignExperience);
  });
  // Measure again once fonts and images are in: the headline's lines can change with the font
  window.addEventListener('load', alignExperience);
  if (document.fonts) {
    document.fonts.ready.then(alignExperience);
    document.fonts.addEventListener('loadingdone', alignExperience);
  }

  // First visit of the session to Experience, from 1025px: the dotted lines rise into place,
  // then the jobs come up one after the other (CSS .exp-intro). Not when coming back from a
  // case study to a job, and never with reduced motion.
  function experienceIntro() {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem('exp-intro-seen') || !!sessionStorage.getItem('from-job');
      sessionStorage.setItem('exp-intro-seen', '1');
    } catch (e) { seen = true; }
    if (seen || reduceMotion.matches || !desktop.matches) return;
    expView.classList.add('exp-intro');
    const end = expView.querySelector('.experience-more');
    const done = function () { expView.classList.remove('exp-intro'); };
    end.addEventListener('animationend', done, { once: true });
    setTimeout(done, 2500); // in case the animation never runs
  }

  // Only a view's hash switches views: "Skip to content" (#main) keeps the view and lets the browser focus main
  window.addEventListener('hashchange', function () {
    const h = location.hash.replace('#', '');
    if (h && views.indexOf(h) < 0) return;
    showView(true);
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

  /* Where a case study was opened from, so its Back returns there (case-study.js reads case-origin) */
  document.querySelectorAll('.job-case a').forEach(function (a) {
    a.addEventListener('click', function () {
      try { sessionStorage.setItem('case-origin', JSON.stringify({ case: a.dataset.umamiEventProject, job: a.closest('.job').id })); } catch (e) {}
    });
  });
  /* Any other way into a case study (a Work card, a direct link) starts without an origin.
     No click listener on the Work cards: their copy keeps a single, plain link. */
  try { sessionStorage.removeItem('case-origin'); } catch (e) {}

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

  /* Back from a case study opened in Experience: scroll to that job (case-study.js sets from-job) */
  let fromJob = null;
  try { fromJob = sessionStorage.getItem('from-job'); sessionStorage.removeItem('from-job'); } catch (e) {}
  const job = fromJob && document.getElementById(fromJob);
  if (job && !document.getElementById('view-experience').hidden) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    job.scrollIntoView({ block: 'start' });
  }

  /* Phones, Work: a hint to scroll ("See projects"), once per session. It shows 8s after the
     intro ends (or after load, without the intro) if the visitor is still at the top, never
     when coming back from a case study, and fades out on any scroll, touch, wheel or key. */
  const hint = document.querySelector('.scroll-hint');
  let hintSeen = true;
  try { hintSeen = !!sessionStorage.getItem('scroll-hint-seen'); } catch (e) {}
  if (hint && !hintSeen && !cameFrom && window.matchMedia('(max-width: 699px)').matches) {
    const onWork = () => !document.getElementById('view-work').hidden;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const leaveEvents = ['scroll', 'wheel', 'touchstart', 'keydown'];
    const leave = (e) => {
      // A touch on the hint itself is a tap on the link: let it through
      if (e && e.type === 'touchstart' && hint.contains(e.target)) return;
      leaveEvents.forEach((ev) => window.removeEventListener(ev, leave, true));
      hint.classList.add('is-leaving');
      hint.classList.remove('is-visible');
      setTimeout(() => { hint.hidden = true; }, 600);
    };
    const show = () => {
      if (!onWork() || window.scrollY > 8 || !window.matchMedia('(max-width: 699px)').matches) return;
      try { sessionStorage.setItem('scroll-hint-seen', '1'); } catch (e) {}
      hint.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => hint.classList.add('is-visible')));
      leaveEvents.forEach((ev) => window.addEventListener(ev, leave, { capture: true, passive: true }));
      window.addEventListener('hashchange', leave, { once: true });
    };
    const wait = () => setTimeout(show, 8000);
    if (root.classList.contains('has-intro')) document.addEventListener('hero-intro-done', wait, { once: true });
    else wait();
    // To the first project, under the top bar (scroll-margin-top), with focus on its link
    hint.addEventListener('click', (e) => {
      const card = document.querySelector(hint.getAttribute('href'));
      if (!card) return;
      e.preventDefault();
      card.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
      const link = card.querySelector('a[href]');
      if (link) link.focus({ preventScroll: true });
      leave();
    });
  }

  if (!root.classList.contains('has-intro')) return;
  const hero = document.querySelector('.hero');
  try { sessionStorage.setItem('intro-seen', '1'); } catch (e) {}

  // Screen readers read the text whole, from a visually hidden copy: the word boxes are only
  // for the eye (aria-hidden), so VoiceOver does not stop on every word.
  const wrapWords = (el) => {
    const words = [];
    const spoken = document.createElement('span');
    spoken.className = 'visually-hidden';
    spoken.textContent = el.textContent;
    const shown = document.createElement('span');
    shown.setAttribute('aria-hidden', 'true');
    while (el.firstChild) shown.appendChild(el.firstChild);
    el.append(spoken, shown);
    el = shown;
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

  // The story, in ms from the start: the title word by word, then the portrait, then everything
  // else together (the two lines, the logos, the top bar and the projects: finish() below).
  const title = wrapWords(hero.querySelector('.hero-title'));
  title.forEach((w, i) => at(w, 150 + i * 85));
  const portraitAt = 150 + (title.length - 1) * 85 + 500;
  hero.style.setProperty('--rest-delay', portraitAt + 'ms');
  const storyEnd = portraitAt + 700;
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
    // The top bar and the projects come in once the story is told or skipped
    root.classList.remove('intro-chrome');
    document.dispatchEvent(new Event('hero-intro-done'));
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

/* Footer: "Last update" shows the current month (the HTML holds the month of the last edit as a fallback) */
(function () {
  var el = document.querySelector(".last-update__date");
  if (!el) return;
  var now = new Date();
  el.textContent = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  el.setAttribute("datetime", now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"));
})();
