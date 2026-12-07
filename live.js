/* ==========================================================
   Live project images on Work
   Each project image plays a short loop of the real product, built over the image itself:
   - Order sets: the dose calculator lowers cisplatin to 80%, then the cycle view shows it
   - VIU: importing a policy, a renewal coming up, and an offer that asks first
   - Volana: a finger drags the loan slider, rates a member and opens the wallet details
   Order sets and VIU are compositions of a few components rebuilt in HTML (nothing cropped);
   Volana is drawn over its image. The image stays with its alt text, and is what people see
   with reduced motion or before the loop is ready; everything added is aria-hidden.
   Loops pause on hover, on keyboard focus, off screen and with the pause button, and never
   start with prefers-reduced-motion. Where the panel crops the image, the view pans to
   follow the action.
   ========================================================== */
(function () {
  'use strict';

  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* ---------- Helpers ---------- */

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);           // progress of t between a and b
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const lerp = (a, b, p) => a + (b - a) * p;
  const el = (cls, parent, tag) => {
    const e = document.createElement(tag || 'div');
    e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };
  const pos = (e, x, y) => { e.style.left = x + '%'; e.style.top = y + '%'; };
  const box = (e, x0, y0, x1, y1, w, h) => {
    e.style.left = (x0 / w * 100) + '%';
    e.style.top = (y0 / h * 100) + '%';
    e.style.width = ((x1 - x0) / w * 100) + '%';
    e.style.height = ((y1 - y0) / h * 100) + '%';
  };

  const CURSOR = '<svg viewBox="0 0 20 20"><path d="M4 2.5l12 7.8-5.2 1.1-2.9 4.9z" fill="#fff" stroke="#1E293B" stroke-width="1.3" stroke-linejoin="round"/></svg>';

  // A pointer that travels between points (in % of the image) and clicks
  function makeCursor(stage, pixels) {
    const c = el('live__cursor', stage);
    c.innerHTML = CURSOR;
    const ring = el('live__click', stage);
    const place = pixels ? (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; } : pos;
    return {
      at(x, y, opacity) { place(c, x, y); c.style.opacity = opacity == null ? 1 : opacity; },
      click(x, y, p) { // p: 0..1 progress of the click ripple, or -1 for none
        place(ring, x, y);
        ring.style.opacity = p < 0 ? 0 : 1 - p;
        ring.style.transform = 'translate(-50%, -50%) scale(' + (0.3 + p * 0.9) + ')';
      }
    };
  }

  // Moves from point to point along a list of [time, x, y] keys
  function path(keys, t) {
    if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        const p = ease(seg(t, a[0], b[0]));
        return [lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
      }
    }
    const k = keys[keys.length - 1];
    return [k[1], k[2]];
  }

  /* ---------- Scenes ---------- */

  const scenes = {};

  /* Order sets and VIU are compositions: a few of the product's components, rebuilt in HTML on a
     720 × 540 canvas that scales to fit the panel. Nothing is cropped. */

  // Center of an element in canvas pixels (layout position, before any animation moves it)
  function center(e, canvas) {
    let x = e.offsetWidth / 2, y = e.offsetHeight / 2;
    for (let n = e; n && n !== canvas; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return [x, y];
  }
  const fade = (e, o, dy) => { e.style.opacity = o; e.style.transform = 'translateY(' + ((1 - o) * (dy || 0)) + 'px)'; };

  // A green note, like the case study's Final notes
  const NOTE = (text, cls) => '<p class="cx-note ' + (cls || '') + '"><i></i>' + text + '</p>';

  // Order sets: the dose calculator drawer lowers cisplatin to 80%, then the cycle view shows it
  scenes['order-sets'] = function (canvas) {
    canvas.classList.add('cx-os');
    canvas.innerHTML =
      '<div class="os-day">' +
        '<div class="os-day__head"><b><span class="os-chev"></span>Treatment regimen</b><small>3 medication orders</small></div>' +
        '<div class="os-row"><div><b>KCL 20 mEq + Mag Sulfate</b><small>IV Piggyback 250 mL/hr</small></div><div class="os-time">Est. 8:00 AM<small>Anchor time</small></div></div>' +
        '<div class="os-row"><div><b>PEMEtrexed</b><small>500 mg/m², IV Piggyback, infuse over 10 min</small></div><div class="os-time">Est. 9:00 AM</div></div>' +
        '<div class="os-row os-row--cis"><div><b>CISplatin</b><small>75 mg/m², IV Piggyback, infuse over 2 hr</small>' +
          '<em class="os-adj"><span>i</span>Dose adjustment: 80% (↓20%)</em><small class="os-final">Final dose: 60 mg/m² (96 mg) · Toxicity / Tolerance</small></div>' +
          '<div class="os-time">Est. 10:10 AM</div></div>' +
        '<div class="os-toast"><span>✓</span>Dose changes applied</div>' +
      '</div>' +
      '<div class="os-drawer">' +
        '<div class="os-drawer__head"><b>Dose calculations</b><small>ONC NSCLC Pemetrexed/Cisplatin (1 of 4)</small></div>' +
        '<div class="os-grid">' +
          '<div><small>Medication</small>CISplatin</div><div><small>Target dose</small>75 mg/m²</div><div><small>Calculated dose</small>120 mg</div>' +
          '<div><small>Dose adjustment</small><span class="os-select"><span class="os-pct">100%</span><span class="os-steps"><i class="os-down"></i><i></i></span></span></div>' +
          '<div><small>Adjusted target dose</small><span class="os-target">75 mg/m²</span></div><div><small>Adjusted final dose</small><span class="os-dose">120 mg</span></div>' +
        '</div>' +
        '<div class="os-reason"><small>Adjust reason</small><span class="os-select os-select--wide"><span class="os-why"></span><i class="os-caret"></i></span><small class="os-req">Required</small></div>' +
        '<div class="os-actions"><span class="os-btn">Cancel</span><span class="os-btn os-btn--primary">Update</span></div>' +
      '</div>' +
      NOTE('Every dose in one drawer', 'os-note1') + NOTE('Estimated times, not offsets', 'os-note2');
    const q = (c) => canvas.querySelector(c);
    const day = q('.os-day'), drawer = q('.os-drawer'), pct = q('.os-pct'), target = q('.os-target'), dose = q('.os-dose');
    const why = q('.os-why'), req = q('.os-req'), update = q('.os-btn--primary'), adj = q('.os-adj'), fin = q('.os-final');
    const cis = q('.os-row--cis'), toast = q('.os-toast'), n1 = q('.os-note1'), n2 = q('.os-note2'), times = canvas.querySelectorAll('.os-time');
    const cursor = makeCursor(canvas, true);
    let P = null;
    const duration = 12;
    const steps = [[0, '100%', '75 mg/m²', '120 mg'], [2.0, '90%', '67.5 mg/m²', '108 mg'], [2.7, '80%', '60 mg/m²', '96 mg']];
    return {
      duration,
      ready: Promise.resolve(),
      render(t) {
        if (!P) P = { down: center(q('.os-down'), canvas), why: center(q('.os-select--wide'), canvas), up: center(update, canvas), out: [560, 520] };
        // Drawer in, two clicks down, a reason, Update, drawer out
        const dIn = ease(seg(t, 0.3, 0.9)) * (1 - ease(seg(t, 5.2, 5.7)));
        drawer.style.opacity = dIn;
        drawer.style.transform = 'translateX(' + ((1 - dIn) * 40) + 'px)';
        const st = steps.filter((x) => t >= x[0]).pop();
        pct.textContent = st[1]; target.textContent = st[2]; dose.textContent = st[3];
        const reason = t >= 3.85;
        why.textContent = reason ? 'Toxicity / Tolerance' : '';
        req.style.opacity = t >= 2.0 && !reason ? 1 : 0;
        update.classList.toggle('is-pressed', t > 4.85 && t < 5.15);
        fade(n1, seg(t, 1.0, 1.4) * (1 - seg(t, 4.9, 5.3)), 6);
        // The cycle view picks up the change
        const done = seg(t, 5.6, 6.0) * (1 - seg(t, 10.6, 11.0));
        adj.style.opacity = done; fin.style.opacity = done;
        cis.style.setProperty('--flash', Math.sin(seg(t, 5.6, 6.6) * Math.PI));
        fade(toast, seg(t, 5.9, 6.2) * (1 - seg(t, 8.4, 8.8)), 10);
        fade(n2, seg(t, 6.6, 7.0) * (1 - seg(t, 10.4, 10.8)), 6);
        times.forEach((e) => e.classList.toggle('is-lit', t > 6.6 && t < 10.6));
        // Cursor
        const keys = [[0, P.out[0], P.out[1]], [1.2, P.out[0], P.out[1]], [1.8, P.down[0], P.down[1]], [2.8, P.down[0], P.down[1]],
          [3.6, P.why[0], P.why[1]], [4.0, P.why[0], P.why[1]], [4.7, P.up[0], P.up[1]], [5.4, P.up[0], P.up[1]], [6.4, P.out[0], P.out[1]], [duration, P.out[0], P.out[1]]];
        const [x, y] = path(keys, t);
        cursor.at(x, y, seg(t, 1.0, 1.3) * (1 - seg(t, 5.8, 6.3)));
        const click = [[1.95, P.down], [2.65, P.down], [3.8, P.why], [4.85, P.up]].find((c) => t >= c[0] && t < c[0] + 0.45);
        cursor.click(click ? click[1][0] : 0, click ? click[1][1] : 0, click ? seg(t, click[0], click[0] + 0.45) : -1);
      }
    };
  };

  // VIU: import a policy, a renewal coming up, and an offer that asks first
  scenes.viu = function (canvas) {
    canvas.classList.add('cx-viu');
    let link = document.getElementById('live-poppins');
    if (!link) { // the product's font, only when the loop runs
      link = document.createElement('link');
      link.id = 'live-poppins';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap';
      link.loaded = new Promise((r) => { link.onload = link.onerror = r; });
      document.head.appendChild(link);
    }
    const fontReady = (link.loaded || Promise.resolve()).then(() => document.fonts && document.fonts.load('600 14px Poppins'));
    const ICON = {
      home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5"/></svg>',
      car: '<svg viewBox="0 0 24 24"><path d="M4 16v-4l2-5h12l2 5v4M3 16h18v3H3zM7 16v0M17 16v0M6.5 12h11"/></svg>',
      key: '<svg viewBox="0 0 24 24"><path d="M4 11l8-6 8 6v9H4zM9 20v-5h6v5"/><circle cx="12" cy="11" r="1.4"/></svg>',
      paw: '<svg viewBox="0 0 24 24"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="6.5" r="2"/><circle cx="17" cy="9" r="2"/><path d="M8 17c0-3 1.8-5 4-5s4 2 4 5c0 1.6-1.4 2.3-4 2.3S8 18.6 8 17z"/></svg>'
    };
    const card = (cls, icon, type, name, by, price, chip) =>
      '<div class="vu-card ' + cls + '"><span class="vu-ico">' + ICON[icon] + '</span>' +
        '<div class="vu-who"><small>' + type + '</small><b>' + name + '</b><span>' + by + '</span></div>' +
        '<div class="vu-price"><b>' + price + '</b><span class="vu-meta"><em class="vu-chip">' + chip + '</em><u>Get quotes</u></span></div></div>';
    canvas.innerHTML =
      '<div class="vu-head"><div><b>All your personal policies</b><small>See your insurance in one place.</small></div><span class="vu-import">Import a policy</span></div>' +
      card('', 'home', 'Homeowner’s', '124 Rogahn Oval St', 'By CoAdvantage', '$4,320.00<span> / yr</span>', 'Renews Aug 14, 2027') +
      card('vu-card--auto', 'car', 'Auto', '2020 Nissan Rogue', 'By Nationwide', '$3,920.00<span> / yr</span>', 'Renews Nov 2, 2026') +
      card('vu-card--new', 'key', 'Renters', '88 Elm St, Apt 4', 'Imported from your carrier', '<span class="vu-sync"><i></i>Syncing…</span><span class="vu-synced">$1,140.00<span> / yr</span></span>', 'Renews Mar 3, 2027') +
      '<div class="vu-offer"><span class="vu-ico">' + ICON.paw + '</span><div><b>Pet</b><span>Coverage for accidents and more</span>' +
        '<p class="vu-ask">Do you have pets? <span class="vu-yes">Yes</span><span class="vu-no">No</span></p><p class="vu-quote">From $30/mo · <u>See quote</u></p></div></div>' +
      NOTE('Import, not “add”', 'vu-note1') + NOTE('Renewal date, always in view', 'vu-note2') + NOTE('Offers that ask first', 'vu-note3');
    const q = (c) => canvas.querySelector(c);
    const imp = q('.vu-import'), nc = q('.vu-card--new'), sync = q('.vu-sync'), synced = q('.vu-synced'), chip = q('.vu-card--auto .vu-chip');
    const yes = q('.vu-yes'), quote = q('.vu-quote'), ask = q('.vu-ask');
    const n1 = q('.vu-note1'), n2 = q('.vu-note2'), n3 = q('.vu-note3');
    const cursor = makeCursor(canvas, true);
    let P = null;
    const duration = 12;
    return {
      duration,
      ready: Promise.race([fontReady, new Promise((r) => setTimeout(r, 2500))]),
      render(t) {
        if (!P) P = { imp: center(imp, canvas), yes: center(yes, canvas), out: [620, 300] };
        imp.classList.toggle('is-pressed', t > 1.0 && t < 1.25);
        fade(n1, seg(t, 1.2, 1.6) * (1 - seg(t, 9.8, 10.2)), 6);
        const inn = ease(seg(t, 1.4, 1.9)) * (1 - ease(seg(t, 10.2, 10.7)));
        nc.style.opacity = inn; nc.style.transform = 'translateY(' + (1 - inn) * 16 + 'px)';
        const s = seg(t, 2.6, 2.9);
        sync.style.opacity = 1 - s; synced.style.opacity = s;
        const alert = t > 3.6 && t < 10.4;
        chip.classList.toggle('is-alert', alert);
        chip.textContent = alert ? 'Renews in 60 days' : 'Renews Nov 2, 2026';
        fade(n2, seg(t, 3.8, 4.2) * (1 - seg(t, 9.8, 10.2)), 6);
        const picked = t > 5.65 && t < 10.4;
        yes.classList.toggle('is-on', picked);
        ask.classList.toggle('is-done', picked);
        quote.style.opacity = seg(t, 5.8, 6.2) * (1 - seg(t, 10.0, 10.4));
        fade(n3, seg(t, 6.2, 6.6) * (1 - seg(t, 9.8, 10.2)), 6);
        const keys = [[0, P.out[0], P.out[1]], [0.3, P.out[0], P.out[1]], [0.95, P.imp[0], P.imp[1]], [1.6, P.imp[0], P.imp[1]],
          [2.4, P.out[0], P.out[1] + 40], [4.8, P.out[0] - 40, P.out[1] + 140], [5.55, P.yes[0], P.yes[1]], [6.4, P.yes[0], P.yes[1]], [7.4, P.out[0], P.out[1]], [duration, P.out[0], P.out[1]]];
        const [x, y] = path(keys, t);
        cursor.at(x, y, seg(t, 0.2, 0.5) * (1 - seg(t, 7.0, 7.4)));
        const click = [[1.0, P.imp], [5.6, P.yes]].find((c) => t >= c[0] && t < c[0] + 0.45);
        cursor.click(click ? click[1][0] : 0, click ? click[1][1] : 0, click ? seg(t, click[0], click[0] + 0.45) : -1);
      }
    };
  };
  scenes['order-sets'].comp = true;
  scenes.viu.comp = true;

  // Volana: a finger drags the loan slider, rates Mariana and taps "Ver detalles"
  scenes.volana = function (stage) {
    const W = 1920, H = 1232;
    const px = (v) => v / W * 100, py = (v) => v / H * 100;

    // Slider: the loan amount follows the thumb, and the total follows the amount
    const cover = el('live__cover', stage); box(cover, 692, 845, 1228, 877, W, H);
    const track = el('live__track', stage); box(track, 699, 859.5, 1221, 864.5, W, H);
    const fill = el('live__fill', track);
    const thumb = el('live__thumb', stage);
    const amountBg = el('live__cover', stage); box(amountBg, 820, 742, 1100, 814, W, H);
    const amount = el('live__amount', stage); pos(amount, px(960), py(778));
    const totalBg = el('live__cover', stage); box(totalBg, 1080, 1188, 1228, 1226, W, H);
    const total = el('live__total', stage); total.style.right = (100 - px(1220)) + '%'; total.style.top = py(1207.5) + '%';
    const T0 = 699, T1 = 1221, START = 788;
    const money = (v) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Stars: greyed out, then filled one tap at a time
    const starBg = el('live__cover', stage); box(starBg, 1478, 566, 1762, 612, W, H);
    const stars = [1506.5, 1562.5, 1619.5, 1676.5, 1733.5].map((cx) => {
      const s = el('live__star', stage); pos(s, px(cx), py(589));
      return s;
    });

    // "Ver detalles": pressed
    const press = el('live__press', stage); box(press, 180, 452, 420, 511, W, H);

    const finger = el('live__finger', stage);
    const duration = 10;
    const thumbX = (t) => {
      if (t < 0.9) return START;
      if (t < 2.5) return lerp(START, 1068, ease(seg(t, 0.9, 2.5)));
      if (t < 3.0) return 1068;
      return lerp(1068, START, ease(seg(t, 3.0, 4.1)));
    };
    const tapTimes = [4.7, 5.1, 5.5, 5.9];
    const keys = [
      [0, px(START) + 4, py(875) + 8], [0.7, px(START), py(862)], [0.9, px(START), py(862)],
      [2.5, px(1068), py(862)], [3.0, px(1068), py(862)], [4.1, px(START), py(862)],
      [4.6, px(1506.5), py(589)], [4.75, px(1506.5), py(589)], [5.05, px(1562.5), py(589)], [5.15, px(1562.5), py(589)],
      [5.45, px(1619.5), py(589)], [5.55, px(1619.5), py(589)], [5.85, px(1676.5), py(589)], [6.2, px(1676.5), py(589)],
      [7.1, px(300), py(481)], [7.6, px(300), py(481)], [8.6, px(START) + 4, py(875) + 8], [duration, px(START) + 4, py(875) + 8]
    ];

    return {
      duration,
      ready: (document.fonts && document.fonts.load) ? document.fonts.load('500 20px Roboto', '$0123456789,.').catch(() => {}) : Promise.resolve(),
      render(t) {
        const tx = thumbX(t);
        const value = Math.round((1000 + (tx - T0) / (T1 - T0) * 5000) / 50) * 50;
        fill.style.width = ((tx - T0) / (T1 - T0) * 100) + '%';
        pos(thumb, px(tx), py(862));
        amount.textContent = money(value);
        total.textContent = money(Math.round(value * 1.135 / 50) * 50);

        // Four stars as in the image, cleared at 4.2s, then tapped back one by one
        stars.forEach((s, i) => {
          const on = i < 4 && t >= tapTimes[i];
          const pop = on ? seg(t, tapTimes[i], tapTimes[i] + 0.25) : 1;
          s.classList.toggle('is-on', i < 4 && (t < 4.2 || on));
          s.style.transform = 'translate(-50%, -50%) scale(' + (1 + Math.sin(pop * Math.PI) * 0.35) + ')';
        });

        press.style.opacity = Math.sin(seg(t, 7.45, 7.95) * Math.PI) * 0.9;

        const [x, y] = path(keys, t);
        pos(finger, x, y);
        const pressed = (t > 0.8 && t < 4.15) || tapTimes.some((tt) => t > tt - 0.05 && t < tt + 0.15) || (t > 7.45 && t < 7.8);
        finger.style.opacity = seg(t, 0.2, 0.6) * (1 - seg(t, 8.0, 8.5));
        finger.style.transform = 'translate(-50%, -50%) scale(' + (pressed ? 0.82 : 1) + ')';
        return x;
      }
    };
  };

  /* ---------- Player ---------- */

  const PAUSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 4.5v11M13.5 4.5v11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 4.2v11.6L16 10z" fill="currentColor"/></svg>';
  let userPaused = false; // one choice for every loop on the page
  const players = new Set();

  function mount(img) {
    const key = (img.className.match(/project-image--([\w-]+)/) || [])[1];
    if (!scenes[key] || img.closest('.live') || img.dataset.live) return;
    const host = img.parentElement; // .col--visual or .case-visual
    let wrap, cam = null, stage, scene;

    if (scenes[key].comp) {
      // A composition covers the panel; the image stays underneath for reduced motion and slow networks
      img.dataset.live = '1';
      wrap = document.createElement('div');
      wrap.className = 'live-comp';
      wrap.setAttribute('aria-hidden', 'true');
      stage = el('live-comp__canvas', wrap);
      host.insertBefore(wrap, img.nextSibling);
      scene = scenes[key](stage);
    } else {
      // The wrapper takes the image's place (and its sizing classes); the image goes inside it
      wrap = document.createElement('div');
      wrap.className = img.className + ' live';
      wrap.style.aspectRatio = img.getAttribute('width') + ' / ' + img.getAttribute('height');
      cam = el('live__cam', wrap);
      img.replaceWith(wrap);
      img.className = 'live__base';
      cam.appendChild(img);
      stage = el('live__stage', cam);
      stage.setAttribute('aria-hidden', 'true');
      scene = scenes[key](stage);
    }

    // Pause button, one per panel
    let btn = host.querySelector(':scope > .live-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-toggle';
      btn.setAttribute('data-umami-event', 'Loop pause');
      host.appendChild(btn);
    }

    const player = { host, wrap, cam, stage, scene, btn, t: 0, last: 0, raf: 0, visible: false, hover: false, focus: false, ready: false };
    players.add(player);
    scene.ready.then(() => { player.ready = true; wrap.classList.add('is-live'); update(player); });

    host.addEventListener('mouseenter', () => { player.hover = true; update(player); });
    host.addEventListener('mouseleave', () => { player.hover = false; update(player); });
    host.addEventListener('focusin', () => { player.focus = true; update(player); });
    host.addEventListener('focusout', () => { player.focus = false; update(player); });
    if (!btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => { userPaused = !userPaused; players.forEach(update); });
    }
    // A panel that swaps its image is already observed: start from what is known about it
    if (seen.has(host)) player.visible = seen.get(host);
    else io.observe(host);
    update(player);
  }

  function update(p) {
    if (!p.host.isConnected || !p.wrap.isConnected) { stop(p); players.delete(p); return; }
    p.btn.innerHTML = userPaused ? PLAY : PAUSE;
    p.btn.setAttribute('aria-label', 'Pause the animation');
    p.btn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
    const run = p.ready && p.visible && !p.hover && !p.focus && !userPaused && !document.hidden;
    if (run && !p.raf) { p.last = performance.now(); p.raf = requestAnimationFrame((now) => tick(p, now)); }
    if (!run) stop(p);
    if (p.ready && !p.drawn) { draw(p); p.drawn = true; }
  }
  function stop(p) { if (p.raf) cancelAnimationFrame(p.raf); p.raf = 0; }
  function tick(p, now) {
    p.t = (p.t + clamp((now - p.last) / 1000, 0, 0.1)) % p.scene.duration;
    p.last = now;
    draw(p);
    p.raf = requestAnimationFrame((n) => tick(p, n));
  }
  // Draws the scene at its time, and pans where the panel crops the image so the action stays in view
  function draw(p) {
    if (!p.cam) { // composition: scale the canvas to fit the panel, centered
      const W = p.wrap.clientWidth, H = p.wrap.clientHeight;
      const k = Math.min(W / 720, H / 540, 1.3);
      // Too small to read (phones): the static image stays
      p.wrap.classList.toggle('is-small', k < 0.6);
      p.stage.style.transform = 'translate(' + ((W - 720 * k) / 2).toFixed(1) + 'px, ' + ((H - 540 * k) / 2).toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
      p.scene.render(p.t);
      return;
    }
    const focus = p.scene.render(p.t); // x of the action, in % of the image
    const hostW = p.host.clientWidth;
    const w = p.wrap.offsetWidth;
    const left = p.wrap.offsetLeft;
    const min = Math.min(0, hostW - 2 * Math.max(left, 0) - w); // furthest it may pan without showing the far edge early
    const target = clamp(hostW * 0.42 - left - focus / 100 * w, min, 0);
    p.pan = p.pan == null ? target : lerp(p.pan, target, 0.06);
    p.cam.style.transform = 'translateX(' + p.pan.toFixed(1) + 'px)';
  }

  const seen = new Map(); // panel -> on screen
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      seen.set(e.target, e.isIntersecting);
      players.forEach((p) => { if (p.host === e.target) { p.visible = e.isIntersecting; update(p); } });
    });
  }, { threshold: 0.25 });
  document.addEventListener('visibilitychange', () => players.forEach(update));
  window.addEventListener('resize', () => players.forEach((p) => { if (p.ready && !p.raf) draw(p); }));

  // Mount now and whenever the Work panel swaps its image (script.js) or the stack is filled
  const scan = () => document.querySelectorAll('.col--visual > img.project-image, .case-visual > img.project-image').forEach(mount);
  const start = () => {
    scan();
    new MutationObserver(scan).observe(document.getElementById('view-work'), { childList: true, subtree: true });
  };
  // After the page and the intro have settled, so the loops never compete with first paint
  if (document.readyState === 'complete') setTimeout(start, 300);
  else window.addEventListener('load', () => setTimeout(start, 300));
})();
