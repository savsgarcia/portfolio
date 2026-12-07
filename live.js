/* ==========================================================
   Live project images on Work
   Each project image plays a short loop of the real product, built over the image itself:
   - Order sets: regimen, dose calculator, regimen with the change (three case study screens)
   - VIU: a phone opens the home policy from the policies home and scrolls to its coverage
   - Volana: a finger drags the loan slider, rates a member and opens the wallet details
   Order sets glides through three screens, resting on one detail of each with a note; VIU plays
   in a phone built from the Figma screens; Volana is drawn over its image. The image stays with its alt text, and is what people see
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

  /* Order sets and VIU are journeys: three screens from the case study side by side. The view
     rests on one detail of each, with a note on the decision, then glides to the next. */
  const smooth = (p) => (1 - Math.cos(Math.PI * p)) / 2; // gentler than ease at both ends
  function journey(items, opts) {
    const HOLD = 3.4, MOVE = 2.6, GAP = 160;
    const duration = items.length * (HOLD + MOVE);
    return function (world) {
      const wrap = world.parentElement;
      let x = 0;
      const imgs = items.map((it) => {
        const [cx0, cy0, cx1, cy1] = it.clip || [0, 0, it.w, it.h];
        const frame = el('lj-screen' + (it.phone ? ' lj-screen--phone' : ''), world);
        frame.style.cssText = 'left:' + x + 'px;top:' + (-(cy1 - cy0) / 2) + 'px;width:' + (cx1 - cx0) + 'px;height:' + (cy1 - cy0) + 'px;--r:' + (it.r || 12) + 'px';
        const img = el('', frame, 'img');
        img.alt = '';
        img.decoding = 'async';
        img.style.cssText = 'width:' + it.w + 'px;height:' + it.h + 'px;left:' + (-cx0) + 'px;top:' + (-cy0) + 'px';
        img.src = it.src;
        it.x = x - cx0; it.y = -(cy1 - cy0) / 2 - cy0; // where the image's (0,0) sits in the world
        x += cx1 - cx0 + GAP;
        return img;
      });
      const dot = el('lj-dot', wrap);
      const notes = items.map((it) => { const n = el('cx-note', wrap, 'p'); n.innerHTML = '<i></i>' + it.note; return n; });
      // The camera for each step: the focus box, fitted to the panel with room around it
      const cam = (it, W, H) => {
        const [x0, y0, x1, y1] = it.focus;
        const s = Math.min(W / (x1 - x0), H / (y1 - y0)) * (it.fit || 0.8);
        return { s: Math.min(s, it.max || 1.6), x: it.x + (x0 + x1) / 2, y: it.y + (y0 + y1) / 2 };
      };
      return {
        duration,
        ready: Promise.all(imgs.map((i) => i.decode().catch(() => {}))),
        render(t, W, H) {
          const step = Math.floor(t / (HOLD + MOVE));
          const local = t - step * (HOLD + MOVE);
          const a = cam(items[step], W, H);
          let c = a;
          if (local > HOLD) { // gliding to the next screen: ease in and out, pulling back a little on the way
            const p = smooth(seg(local, HOLD, HOLD + MOVE));
            const b = cam(items[(step + 1) % items.length], W, H);
            const back = 1 - 0.35 * Math.sin(Math.PI * p);
            c = { s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), p)) * back, x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p) };
          }
          const tx = W / 2 - c.x * c.s, ty = H / 2 - c.y * c.s;
          world.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + c.s.toFixed(5) + ')';
          // One note per step, on the detail, while the view rests there
          const it = items[step];
          const o = ease(seg(local, 0.5, 1.1)) * (1 - ease(seg(local, HOLD - 0.5, HOLD)));
          const px = tx + (it.x + it.at[0]) * c.s, py = ty + (it.y + it.at[1]) * c.s;
          dot.style.opacity = o;
          dot.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) scale(' + (0.6 + 0.4 * o) + ')';
          notes.forEach((n, i) => {
            const on = i === step ? o : 0;
            n.style.opacity = on;
            if (!on) return;
            const nw = n.offsetWidth, nh = n.offsetHeight;
            const below = py + 22 + nh < H - 12;
            const nx = clamp(px - 18, 12, W - nw - 12), ny = below ? py + 22 : py - 22 - nh;
            n.style.transform = 'translate(' + nx.toFixed(1) + 'px,' + (ny + (1 - on) * 6).toFixed(1) + 'px)';
          });
        }
      };
    };
  }

  const OS = 'case-studies/order-sets/img/';
  scenes['order-sets'] = journey([
    { src: OS + 'calc-1.webp', w: 1440, h: 810, focus: [250, 70, 800, 290], at: [398, 153], note: 'Every dose, one click away' },
    { src: OS + 'calc-5.webp', w: 1440, h: 810, focus: [735, 15, 1180, 300], at: [776, 184], note: 'Adjust by percent, see the final dose' },
    { src: OS + 'calc-8.webp', w: 1440, h: 810, focus: [265, 455, 950, 625], at: [418, 600], note: 'The change stays visible in the cycle' }
  ]);
  // VIU: a phone with the policies home; a finger opens the home policy, scrolls to its
  // coverage and goes back. Screens exported from Figma at 2x (375-point scale).
  scenes.viu = function (world) {
    const wrap = world.parentElement;
    const VW = 375, VH = 740, BZ = 12, TOP = 44; // viewport, bezel, status bar
    world.classList.add('lp');
    world.innerHTML =
      '<div class="lp-phone"><div class="lp-screen">' +
        '<div class="lp-page lp-page--home"><img alt="" src="assets/img/live/viu-home.webp" width="375" height="1444"></div>' +
        '<div class="lp-page lp-page--policy"><img alt="" src="assets/img/live/viu-policy.webp" width="375" height="2318"></div>' +
        '<div class="lp-status"></div>' +
        '<div class="lp-press"></div><div class="lp-finger"></div>' +
      '</div></div>';
    const q = (c) => world.querySelector(c);
    const phone = q('.lp-phone'), home = q('.lp-page--home'), policy = q('.lp-page--policy');
    const press = q('.lp-press'), finger = q('.lp-finger');
    const dot = el('lj-dot', wrap);
    const notes = ['Every policy, one place', 'Answers before the phone call', 'Limits in plain numbers']
      .map((text) => { const n = el('cx-note', wrap, 'p'); n.innerHTML = '<i></i>' + text; return n; });
    // [from, to, page, x, y] in screen points: when each note shows and what it points at
    const NOTES = [[0.5, 2.3, 'home', 109, 418], [3.7, 5.6, 'policy', 60, 392], [7.7, 9.8, 'policy', 94, 729]];
    const TAPS = { card: [190, 418], back: [48, 87 + TOP] };
    const imgs = world.querySelectorAll('img');
    let k = 1, ox = 0, oy = 0;
    return {
      duration: 14,
      ready: Promise.all([...imgs].map((i) => i.decode().catch(() => {}))),
      render(t, W, H) {
        k = Math.min(H * 0.86 / (VH + 2 * BZ), W * 0.66 / (VW + 2 * BZ), 1.2);
        ox = W * 0.4 - (VW / 2 + BZ) * k; oy = (H - (VH + 2 * BZ) * k) / 2;
        world.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
        // Push in after the tap on the card, pop back after the tap on Back
        const push = ease(seg(t, 2.7, 3.35)) * (1 - ease(seg(t, 12.1, 12.75)));
        home.style.transform = 'translateX(' + (-push * VW * 0.3).toFixed(1) + 'px)';
        home.style.filter = 'brightness(' + (1 - push * 0.12) + ')';
        policy.style.transform = 'translate(' + ((1 - push) * VW).toFixed(1) + 'px,' + (TOP - scroll(t)).toFixed(1) + 'px)';
        // Taps
        const tap = t < 6 ? { at: TAPS.card, show: seg(t, 1.5, 1.8) * (1 - seg(t, 2.7, 3.0)), from: [250, 640], move: [1.6, 2.25], hit: 2.4 }
          : { at: TAPS.back, show: seg(t, 10.9, 11.2) * (1 - seg(t, 12.0, 12.3)), from: [150, 300], move: [11.0, 11.65], hit: 11.8 };
        const m = ease(seg(t, tap.move[0], tap.move[1]));
        const down = t > tap.hit && t < tap.hit + 0.22;
        finger.style.opacity = tap.show;
        finger.style.transform = 'translate(' + lerp(tap.from[0], tap.at[0], m) + 'px,' + lerp(tap.from[1], tap.at[1], m) + 'px) scale(' + (down ? 0.85 : 1) + ')';
        press.style.opacity = down ? 1 : 0;
        press.style.transform = 'translate(' + tap.at[0] + 'px,' + tap.at[1] + 'px)';
        // Notes in panel coordinates
        let shown = false;
        NOTES.forEach(([a, b, page, x, y], i) => {
          const o = ease(seg(t, a, a + 0.5)) * (1 - ease(seg(t, b - 0.5, b)));
          const n = notes[i];
          n.style.opacity = o;
          if (!o) return;
          const sy = page === 'home' ? y : y + TOP - scroll(t);
          const px = ox + (BZ + x) * k, py = oy + (BZ + sy) * k;
          const nw = n.offsetWidth;
          const edge = ox + (VW + 2 * BZ) * k - 56; // beside the phone, just over its edge
          n.style.transform = 'translate(' + clamp(Math.max(px + 24, edge), 12, W - nw - 12).toFixed(1) + 'px,' + (py - n.offsetHeight / 2 + (1 - o) * 6).toFixed(1) + 'px)';
          dot.style.opacity = o; shown = true;
          dot.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) scale(' + (0.6 + 0.4 * o) + ')';
        });
        if (!shown) dot.style.opacity = 0;
        function scroll(tt) { return 330 * ((1 - Math.cos(Math.PI * seg(tt, 5.8, 7.4))) / 2) * (1 - (1 - Math.cos(Math.PI * seg(tt, 10.0, 11.0))) / 2); }
      }
    };
  };
  scenes.viu.minH = 420;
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

    const player = { host, wrap, cam, stage, scene: Object.assign(scene, { minH: scenes[key].minH }), btn, t: 0, last: 0, raf: 0, visible: false, hover: false, focus: false, ready: false };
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
    if (!p.cam) { // journey: the scene places its own camera in the panel
      const W = p.wrap.clientWidth, H = p.wrap.clientHeight;
      const small = H < (p.scene.minH || 300); // too small to read: the static image stays
      p.wrap.classList.toggle('is-small', small);
      if (!small) p.scene.render(p.t, W, H);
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
