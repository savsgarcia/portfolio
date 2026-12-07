/* ==========================================================
   Live project images on Work
   Each project image plays a short loop of the real product, built over the image itself:
   - Order sets: the walkthrough from the case study, a cursor clicking from screen to screen
   - VIU: a cursor visits three design changes, each marked like a Final note
   - Volana: a finger drags the loan slider, rates a member and opens the wallet details
   The image stays underneath with its alt text; everything added is decorative (aria-hidden).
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
  function makeCursor(stage) {
    const c = el('live__cursor', stage);
    c.innerHTML = CURSOR;
    const ring = el('live__click', stage);
    return {
      at(x, y, opacity) { pos(c, x, y); c.style.opacity = opacity == null ? 1 : opacity; },
      click(x, y, p) { // p: 0..1 progress of the click ripple, or -1 for none
        pos(ring, x, y);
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

  // Order sets: the case study's walkthrough. x / y are the click targets, in %.
  scenes['order-sets'] = function (stage) {
    const dir = 'case-studies/order-sets/img/';
    const steps = [
      { src: null, x: 71.2, y: 10.6 },                 // the Work image itself: Sign
      { src: 'flow-6.webp', x: 67.2, y: 33.3 },
      { src: 'flow-7.webp', x: 53, y: 35 },
      { src: 'flow-8.webp', x: 96.2, y: 96.9 },
      { src: 'calc-1.webp', x: 27.7, y: 18.8 },
      { src: 'calc-2.webp', x: 95.7, y: 14.6 },
      { src: 'calc-3.webp', x: 59.3, y: 22.8 },
      { src: 'calc-4.webp', x: 59.3, y: 22.8 },
      { src: 'calc-5.webp', x: 59.5, y: 33 },
      { src: 'calc-6.webp', x: 95.4, y: 58 },
      { src: 'calc-7.webp', x: 96.4, y: 97 },
      { src: 'calc-8.webp', x: 47, y: 70, hold: true }
    ];
    const STEP = 1.5, HOLD = 2.6;
    const shots = steps.map((s) => {
      if (!s.src) return null;
      const img = el('live__shot', stage, 'img');
      img.alt = '';
      img.decoding = 'async';
      img.src = dir + s.src;
      return img;
    });
    const cursor = makeCursor(stage);
    const ready = Promise.all(shots.filter(Boolean).map((i) => (i.decode ? i.decode().catch(() => {}) : null)));
    const duration = (steps.length - 1) * STEP + HOLD;
    // Cursor keys: arrive at each target 0.65s into its step, click at 0.75s
    const keys = [[0, 50, 60]];
    steps.forEach((s, i) => { if (!s.hold) keys.push([i * STEP + 0.65, s.x, s.y]); });
    keys.push([duration - 0.4, 60, 70], [duration, 50, 60]);

    return {
      duration,
      ready,
      render(t) {
        const i = Math.min(steps.length - 1, Math.floor(t / STEP));
        shots.forEach((img, k) => { if (img) img.style.opacity = k === i ? 1 : 0; });
        const [x, y] = path(keys, t);
        const s = steps[i];
        const local = t - i * STEP;
        const last = s.hold;
        cursor.at(x, y, last ? 1 - seg(t, duration - HOLD + 0.2, duration - HOLD + 0.6) + seg(t, duration - 0.6, duration) : 1);
        cursor.click(s.x, s.y, !last && local > 0.72 ? seg(local, 0.72, 1.2) : -1);
        return x;
      }
    };
  };

  // VIU: three design changes, each pinned like a Final note
  scenes.viu = function (stage) {
    const W = 1986, H = 1614;
    // Each change: the element it marks (x0, y0, x1, y1 in image pixels) and its note below it
    const notes = [
      { r: [1550, 324, 1752, 378], t: 1.4, text: 'Import, not “add”' },
      { r: [1462, 607, 1617, 633], t: 3.6, text: 'Renewal date, always in view' },
      { r: [1567, 1219, 1641, 1257], t: 5.8, text: 'Offers that ask first' }
    ];
    notes.forEach((n) => { n.x = (n.r[0] + n.r[2]) / 2; n.y = (n.r[1] + n.r[3]) / 2; });
    const els = notes.map((n, i) => {
      const m = el('live__marker', stage);
      m.textContent = i + 1;
      pos(m, n.r[0] / W * 100, n.r[1] / H * 100); // on the element's top-left corner
      const label = el('live__note', stage);
      label.textContent = n.text;
      label.style.right = (100 - n.r[2] / W * 100) + '%';
      label.style.top = ((n.r[3] + 14) / H * 100) + '%';
      return { m, label };
    });
    // Do you have pets? "Yes" gets picked
    const yes = el('live__pick', stage);
    box(yes, 1567, 1219, 1641, 1257, W, H);
    const cursor = makeCursor(stage);
    const duration = 10;
    const keys = [[0, 62, 92], [0.4, 62, 92]];
    notes.forEach((n) => { keys.push([n.t - 0.3, n.x / W * 100, n.y / H * 100]); keys.push([n.t + 0.9, n.x / W * 100 + 3, n.y / H * 100 + 1]); });
    keys.push([duration - 0.6, 62, 92], [duration, 62, 92]);

    return {
      duration,
      ready: Promise.resolve(),
      render(t) {
        const [x, y] = path(keys, t);
        cursor.at(x, y);
        let clickAt = null;
        els.forEach((e, i) => {
          const n = notes[i];
          const show = seg(t, n.t, n.t + 0.35) * (1 - seg(t, 8.2, 8.6));
          e.m.style.opacity = show;
          e.m.style.transform = 'translate(-50%, -50%) scale(' + (0.6 + 0.4 * ease(seg(t, n.t, n.t + 0.35))) + ')';
          e.label.style.opacity = seg(t, n.t + 0.15, n.t + 0.5) * (1 - seg(t, 8.2, 8.6));
          e.label.style.transform = 'translateY(' + (1 - ease(seg(t, n.t + 0.15, n.t + 0.5))) * -6 + 'px)';
          if (t >= n.t - 0.15 && t < n.t + 0.4) clickAt = [n.x / W * 100, n.y / H * 100, seg(t, n.t - 0.15, n.t + 0.4)];
        });
        yes.style.opacity = seg(t, notes[2].t - 0.05, notes[2].t + 0.2) * (1 - seg(t, 8.2, 8.6));
        cursor.click(clickAt ? clickAt[0] : 0, clickAt ? clickAt[1] : 0, clickAt ? clickAt[2] : -1);
        return x;
      }
    };
  };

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
    if (!scenes[key] || img.closest('.live')) return;
    const host = img.parentElement; // .col--visual or .case-visual

    // The wrapper takes the image's place (and its sizing classes); the image goes inside it
    const wrap = document.createElement('div');
    wrap.className = img.className + ' live';
    wrap.style.aspectRatio = img.getAttribute('width') + ' / ' + img.getAttribute('height');
    const cam = el('live__cam', wrap);
    img.replaceWith(wrap);
    img.className = 'live__base';
    cam.appendChild(img);
    const stage = el('live__stage', cam);
    stage.setAttribute('aria-hidden', 'true');
    const scene = scenes[key](stage);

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
