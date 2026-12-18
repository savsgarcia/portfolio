// Case study pages: contents index, Tested/Final control, annotations switch,
// annotation markers and the raw data dialog.
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Contents index ---------- */

  const indexLinks = Array.from(document.querySelectorAll('.cs-index a[href^="#"]'));
  const headings = indexLinks
    .map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
    .filter(Boolean);

  // Index links move focus to the target heading (tabindex="-1"); scroll-margin-top keeps it clear of the top edge.
  indexLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      target.focus({ preventScroll: true });
      history.replaceState(null, '', link.hash);
      setCurrent(target.id);
    });
  });

  // The active section is marked with aria-current="true".
  // The section itself gets .is-current, which lights its eyebrow dot (case-study.css).
  function setCurrent(id) {
    indexLinks.forEach((a) => {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    headings.forEach((h) => {
      const section = h.closest('section');
      if (section) section.classList.toggle('is-current', h.id === id);
    });
  }

  if ('IntersectionObserver' in window && headings.length) {
    const sections = headings.map((h) => h.closest('section') || h);
    const visible = new Map();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => visible.set(e.target, e.isIntersecting));
      // The first section (in page order) that is on screen is the current one.
      const current = sections.find((s) => visible.get(s));
      if (current) setCurrent(headings[sections.indexOf(current)].id);
    }, { rootMargin: '-20% 0px -60% 0px' });
    sections.forEach((s) => observer.observe(s));
  }
  if (headings[0]) setCurrent(location.hash ? location.hash.slice(1) : headings[0].id);

  /* ---------- Back header (tablet/phone) ---------- */

  // Below 1100px "Back" is fixed top-left. It only gets its blurred box once the page has
  // scrolled, so at the top it sits directly on the hero band. While the reader scrolls down
  // it slides out of view (.is-hidden, only styled below 1100px); scrolling up brings it back.
  const side = document.querySelector('.cs-side');
  if (side) {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      side.classList.toggle('is-scrolled', y > 0);
      const delta = y - lastY;
      if (y < 80) side.classList.remove('is-hidden');
      else if (delta > 6) side.classList.add('is-hidden');
      else if (delta < -6) side.classList.remove('is-hidden');
      if (Math.abs(delta) > 6 || y < 80) lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Hero band ---------- */

  // The hero's gradient band ends halfway down the Overview card at every screen size.
  const main = document.querySelector('.cs-main');
  const overview = document.querySelector('.cs-overview');
  if (main && overview) {
    const setBand = () => {
      const top = overview.getBoundingClientRect().top - main.getBoundingClientRect().top;
      main.style.setProperty('--cs-band', Math.round(top + overview.offsetHeight / 2) + 'px');
    };
    if ('ResizeObserver' in window) new ResizeObserver(setBand).observe(main);
    else window.addEventListener('resize', setBand);
    setBand();
  }

  /* ---------- Validation controls docked to the bottom (tablet/phone) ---------- */

  // Below 1100px the controls live in a bar fixed to the bottom edge. It slides in once the
  // first screenshot enters the screen and slides out when the Validation section ends.
  const controls = document.querySelector('.cs-controls');
  const validation = controls && controls.closest('section');
  if (controls && validation) {
    const small = window.matchMedia('(max-width: 1099px)');
    let ticking = false;

    const update = () => {
      ticking = false;
      const firstShot = validation.querySelector('.cs-version:not([hidden]) .cs-shot');
      const start = firstShot ? firstShot.getBoundingClientRect().top : validation.getBoundingClientRect().top;
      const end = validation.getBoundingClientRect().bottom;
      const show = small.matches && start < window.innerHeight && end > window.innerHeight - controls.offsetHeight;
      controls.classList.toggle('is-docked', show);
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ---------- Annotation markers (decorative, numbered to match the notes) ---------- */

  // Markers sit on a wrapper around the image, so their positions are relative to the
  // image even when the notes are listed below it on smaller screens.
  document.querySelectorAll('.cs-shot__frame').forEach((frame) => {
    const img = frame.querySelector('img');
    const wrap = document.createElement('div');
    wrap.className = 'cs-shot__img';
    img.replaceWith(wrap);
    wrap.appendChild(img);
    frame.querySelectorAll('.cs-notes li').forEach((note, i) => {
      const marker = document.createElement('span');
      marker.className = 'cs-marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = String(i + 1);
      marker.style.setProperty('--x', note.style.getPropertyValue('--x'));
      marker.style.setProperty('--y', note.style.getPropertyValue('--y'));
      wrap.appendChild(marker);
    });
  });

  /* ---------- Tested / Final ---------- */

  const versionButtons = Array.from(document.querySelectorAll('.cs-segmented button[data-version]'));
  const versions = Array.from(document.querySelectorAll('.cs-version[data-version]'));
  const hint = document.getElementById('annotations-hint');
  const HINTS = {
    tested: 'Notes show paraphrased user feedback',
    final: 'Notes explain what changed and why',
  };

  versionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const version = button.dataset.version;
      if (button.getAttribute('aria-pressed') === 'true') return;

      // Keep the reader at the same spot: the Tested and Final screenshots have different
      // heights, so remember how far through the current screenshot the top of the screen
      // is, and restore that point on the matching screenshot after switching.
      const current = versions.find((v) => !v.hidden);
      const shots = current ? Array.from(current.querySelectorAll('.cs-shot')) : [];
      const index = shots.findIndex((f) => f.getBoundingClientRect().bottom > 0);
      let progress = null;
      if (index > -1) {
        const r = shots[index].getBoundingClientRect();
        progress = r.top < 0 ? -r.top / r.height : null; // null: screenshot starts below the top edge
      }

      versionButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      versions.forEach((v) => { v.hidden = v.dataset.version !== version; });
      if (hint) hint.textContent = HINTS[version];

      if (progress !== null) {
        const next = versions.find((v) => !v.hidden).querySelectorAll('.cs-shot')[index];
        if (next) {
          const r = next.getBoundingClientRect();
          window.scrollTo({ top: window.scrollY + r.top + progress * r.height, behavior: 'instant' });
        }
      }
    });
  });

  /* ---------- Annotations switch ---------- */

  const annotationSwitch = document.getElementById('annotations-switch');
  if (annotationSwitch) {
    annotationSwitch.addEventListener('click', () => {
      const on = annotationSwitch.getAttribute('aria-checked') !== 'true';
      annotationSwitch.setAttribute('aria-checked', String(on));
      document.querySelectorAll('.cs-validation .cs-notes').forEach((list) => { list.hidden = !on; });
    });
  }

  /* ---------- Raw data dialog ---------- */

  const dialog = document.getElementById('raw-dialog');
  const opener = document.getElementById('raw-open');
  if (dialog && opener) {
    opener.addEventListener('click', () => dialog.showModal());

    dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));

    // Click on the backdrop closes the dialog.
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });

    // Keep Tab and Shift+Tab inside the dialog. Esc closes it natively.
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(dialog.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])'))
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });

    // Return focus to the button that opened it.
    dialog.addEventListener('close', () => opener.focus());
  }
  /* ---------- Enlarge images ----------
     Images marked data-enlarge get a real button (top right) that opens the image at full size
     in a native <dialog>: fitted to the window's width, never past its own size; tall images
     scroll inside it. Esc, the close button or a click outside the image closes it, and focus
     returns to the button that opened it. */
  const zoomable = Array.from(document.querySelectorAll('img[data-enlarge]'));
  if (zoomable.length && typeof HTMLDialogElement === 'function') {
    const zoomDialog = document.createElement('dialog');
    zoomDialog.className = 'cs-zoom-dialog';
    zoomDialog.setAttribute('aria-label', 'Enlarged image');
    zoomDialog.innerHTML =
      '<button class="cs-zoom-dialog__close" type="button" aria-label="Close">' +
      '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></button>' +
      '<img class="cs-zoom-dialog__img" alt="">';
    document.body.appendChild(zoomDialog);
    const big = zoomDialog.querySelector('img');
    const closeBtn = zoomDialog.querySelector('button');
    let zoomOpener = null;

    zoomable.forEach((img) => {
      const wrap = document.createElement('span');
      wrap.className = 'cs-zoom';
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cs-zoom__btn';
      btn.setAttribute('aria-label', 'Enlarge image');
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.dataset.umamiEvent = 'Enlarge image';
      btn.dataset.umamiEventImage = (img.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, '');
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M12.5 12.5L17 17M8.5 6v5M6 8.5h5" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
      wrap.appendChild(btn);
      btn.addEventListener('click', () => {
        zoomOpener = btn;
        big.src = img.currentSrc || img.src;
        big.alt = img.alt;
        big.style.setProperty('--w', img.naturalWidth ? img.naturalWidth + 'px' : 'none');
        zoomDialog.showModal();
        zoomDialog.scrollTop = 0;
        document.documentElement.classList.add('has-zoom');
      });
    });

    closeBtn.addEventListener('click', () => zoomDialog.close());
    // A click anywhere but the image or the close button closes it
    zoomDialog.addEventListener('click', (event) => {
      if (event.target !== big && !closeBtn.contains(event.target)) zoomDialog.close();
    });
    // The close button is the only control: Tab and Shift+Tab stay on it
    zoomDialog.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') { event.preventDefault(); closeBtn.focus(); }
    });
    zoomDialog.addEventListener('close', () => {
      document.documentElement.classList.remove('has-zoom');
      if (zoomOpener) zoomOpener.focus();
    });
  }

  /* ---------- Motion: blocks settle in as they enter, numbers count up ---------- */

  // Skipped entirely with prefers-reduced-motion: everything shows at once, numbers at their value.
  if (!reduceMotion.matches && 'IntersectionObserver' in window) {
    // Reveal: each block fades in and rises a few pixels the first time it reaches the screen.
    // Fixed, sticky and modal elements stay out (a transform would change how they're placed).
    const skip = '.cs-controls, dialog, .cs-hero, script';
    const blocks = Array.from(document.querySelectorAll('.cs-section > *'))
      .filter((el) => !el.matches(skip) && !el.querySelector('.cs-controls'));
    // Checked on scroll (not only on intersection), so blocks above the screen after a jump,
    // like a Contents link, are shown too.
    let pending = [];
    const check = () => {
      const limit = window.innerHeight * 0.92;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top < limit) { el.classList.add('is-in'); return false; }
        return true;
      });
      if (!pending.length) window.removeEventListener('scroll', onRevealScroll);
    };
    let queued = false;
    const onRevealScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; check(); }); } };
    blocks.forEach((el) => {
      // Already on screen when the page opens: show it as is
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('cs-reveal');
      pending.push(el);
    });
    if (pending.length) window.addEventListener('scroll', onRevealScroll, { passive: true });

    // Count up: impact numbers run from 0 to their value once, when they come into view.
    // Screen readers get the final number only; the moving digits are hidden from them.
    const stats = Array.from(document.querySelectorAll('.cs-stat'));
    const count = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        count.unobserve(e.target);
        const num = e.target.querySelector('.cs-stat__num');
        const { target, prefix, comma } = num.dataset;
        const end = Number(target), start = performance.now(), dur = 900;
        const fmt = (n) => prefix + (comma ? n.toLocaleString('en-US') : String(n));
        const tick = (t) => {
          const p = Math.min(1, (t - start) / dur);
          num.textContent = fmt(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    stats.forEach((stat) => {
      const text = stat.firstChild;
      if (!text || text.nodeType !== 3) return;
      const m = text.textContent.trim().match(/^(\+?)([\d,]+)$/);
      if (!m) return;
      const final = text.textContent.trim();
      const shown = document.createElement('span');
      shown.className = 'cs-stat__num';
      shown.setAttribute('aria-hidden', 'true');
      shown.dataset.target = m[2].replace(/,/g, '');
      shown.dataset.prefix = m[1];
      if (m[2].includes(',')) shown.dataset.comma = '1';
      shown.textContent = m[1] + '0';
      const read = document.createElement('span');
      read.className = 'visually-hidden';
      read.textContent = final;
      text.replaceWith(shown, read);
      count.observe(stat);
    });
  }
})();

// Reading analytics (Umami custom events, no personal data). Umami counts a visit's time only
// between page views, so a case study read and then closed shows 0 seconds. These events add:
// how far people scroll (25/50/75/100%), which sections reach the screen, and time spent with
// the tab visible (30 s, 1 min, 3 min). Each fires once per page view. Nothing runs if Umami is
// blocked or not loaded (local runs, tests, previews).
(function () {
  'use strict';
  const match = location.pathname.match(/case-studies\/([^/]+)/);
  if (!match) return;
  const caseName = match[1];
  const track = (name, data) => {
    if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, Object.assign({ case: caseName }, data));
  };

  // Scroll depth
  const depths = [25, 50, 75, 100];
  const sentDepth = new Set();
  function onDepth() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max <= 0 ? 100 : Math.round((window.scrollY / max) * 100);
    depths.forEach((d) => {
      if (pct >= d && !sentDepth.has(d)) { sentDepth.add(d); track('Read depth', { depth: String(d) }); }
    });
    if (sentDepth.size === depths.length) window.removeEventListener('scroll', onDepth);
  }
  window.addEventListener('scroll', onDepth, { passive: true });

  // Sections that reach the screen
  const sections = Array.from(document.querySelectorAll('.cs-section[aria-labelledby]'));
  if ('IntersectionObserver' in window && sections.length) {
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        track('Section reached', { section: entry.target.getAttribute('aria-labelledby') });
        seen.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -40% 0px' });
    sections.forEach((s) => seen.observe(s));
  }

  // Time with the tab visible
  const marks = [30, 60, 180];
  let visibleSeconds = 0;
  const timer = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    visibleSeconds += 1;
    if (marks.includes(visibleSeconds)) track('Time on case', { seconds: String(visibleSeconds) });
    if (visibleSeconds >= marks[marks.length - 1]) clearInterval(timer);
  }, 1000);
})();

// Interactive pieces (tour, flowchart, switches, dialogs, scrollable screens): two Umami events
// per piece, each sent once per page view. "Interaction seen" when at least half of it, or half
// the screen's height, is in view; "Interaction used" on the first pointer, key or scroll inside it.
// Pieces are marked in the HTML with data-interaction="name"; pieces that share a name count once.
(function () {
  'use strict';
  const match = location.pathname.match(/case-studies\/([^/]+)/);
  const pieces = Array.from(document.querySelectorAll('[data-interaction]'));
  if (!match || !pieces.length) return;
  const track = (name, data) => {
    if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, Object.assign({ case: match[1] }, data));
  };
  const seenNames = new Set();
  const usedNames = new Set();

  if ('IntersectionObserver' in window) {
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const name = entry.target.dataset.interaction;
        if (!entry.isIntersecting || seenNames.has(name)) return;
        const needed = Math.min(entry.boundingClientRect.height, window.innerHeight) * 0.5;
        if (entry.intersectionRect.height < needed) return;
        seenNames.add(name);
        track('Interaction seen', { interaction: name });
        pieces.filter((p) => p.dataset.interaction === name).forEach((p) => watcher.unobserve(p));
      });
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    pieces.forEach((p) => watcher.observe(p));
  }

  pieces.forEach((piece) => {
    const name = piece.dataset.interaction;
    const used = (e) => {
      if (e.type === 'keydown' && !['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      if (usedNames.has(name)) return;
      usedNames.add(name);
      track('Interaction used', { interaction: name });
    };
    piece.addEventListener('pointerdown', used, { passive: true });
    piece.addEventListener('keydown', used);
    piece.addEventListener('scroll', used, { passive: true, capture: true });
  });
})();

// Reading progress: a thin bar across the top of the window, in the case study's color
// (--cs-accent-line), filling as the page scrolls. Decorative (aria-hidden); it follows the scroll
// directly, without animation.
(function () {
  'use strict';
  const bar = document.createElement('div');
  bar.className = 'cs-progress';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span class="cs-progress__fill"></span>';
  document.body.prepend(bar);
  const fill = bar.firstElementChild;
  let frame;
  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
    fill.style.transform = 'scaleX(' + progress + ')';
  }
  function onScroll() { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

/* ---------- Back: returns where the case study was opened from ----------
   Opened from a job in Experience (script.js stores case-origin): Back goes to Experience, at that job
   (from-job). Otherwise Back goes to Work, at this project (from-case). script.js reads both. */
(function () {
  'use strict';
  const caseKey = (location.pathname.match(/\/case-studies\/([^/]+)\//) || [])[1];
  if (!caseKey) return;
  let origin = null;
  try { origin = JSON.parse(sessionStorage.getItem('case-origin') || 'null'); } catch (e) {}
  const job = origin && origin.case === caseKey && origin.job;
  if (origin && !job) { try { sessionStorage.removeItem('case-origin'); } catch (e) {} }
  document.querySelectorAll('.cs-back').forEach((a) => {
    if (job) {
      a.setAttribute('href', '../../#experience');
      a.setAttribute('data-umami-event', 'Back to experience');
    }
    a.addEventListener('click', () => {
      try {
        if (job) { sessionStorage.setItem('from-job', job); sessionStorage.removeItem('case-origin'); }
        else sessionStorage.setItem('from-case', caseKey);
      } catch (e) {}
    });
  });
})();

/* Footer: "Last update" shows the current month (the HTML holds the month of the last edit as a fallback) */
(function () {
  var el = document.querySelector(".last-update__date");
  if (!el) return;
  var now = new Date();
  el.textContent = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  el.setAttribute("datetime", now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"));
})();
