/* =========================================================
   SLEEPING HORROR – rulebook flip-book
   Pages are images: data-src with {n} → 001, 002 …
   Desktop shows spreads (cover alone on the right, back cover
   alone on the left); narrow screens show one page at a time.
   ========================================================= */
(() => {
  const book = document.querySelector('.book');
  if (!book) return;

  const N = +book.dataset.pages;
  const src = n => book.dataset.src.replace('{n}', String(n).padStart(3, '0'));
  const reader = book.closest('.reader');
  const stage = reader.querySelector('.reader__stage');
  const pageL = book.querySelector('.book__page--l');
  const pageR = book.querySelector('.book__page--r');
  const stackL = book.querySelector('.book__stack--l');
  const stackR = book.querySelector('.book__stack--r');
  const shadowL = book.querySelector('.book__shadow--l');
  const shadowR = book.querySelector('.book__shadow--r');
  const inner = book.querySelector('.book__inner');
  const canvas = book.querySelector('.leaf');
  const prevBtn = reader.querySelector('.reader__arrow--prev');
  const nextBtn = reader.querySelector('.reader__arrow--next');
  const count = reader.querySelector('.reader__count');
  const range = reader.querySelector('.reader__range');
  const fsBtn = reader.querySelector('.reader__fs');
  const narrow = matchMedia('(max-width: 760px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const TURN = 950;

  let views = [];      // [leftPage, rightPage]; 0 = no page
  let cur = 0;         // index into views
  let busy = false;
  let queued = null;
  let dest = 0;        // where the book is heading

  /* ---------- views ---------- */
  function buildViews() {
    views = [];
    if (narrow.matches) {
      for (let p = 1; p <= N; p++) views.push([0, p]);
    } else {
      views.push([0, 1]);
      for (let p = 2; p <= N; p += 2) views.push([p, p + 1 <= N ? p + 1 : 0]);
    }
    book.classList.toggle('is-single', narrow.matches);
    range.max = views.length - 1;
  }
  const viewOf = page => {
    const i = views.findIndex(v => v.includes(page));
    return i < 0 ? 0 : i;
  };
  const firstPage = v => v[0] || v[1];
  const isCover = n => !narrow.matches && !!n && views[viewOf(n)].includes(0);   // lies alone, no spine beside it

  /* ---------- images ---------- */
  const cache = new Map();
  function load(n) {
    if (!n) return Promise.resolve();
    if (!cache.has(n)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src(n);
      const ready = img.decode ? img.decode().catch(() => {}) : new Promise(r => { img.onload = img.onerror = r; });
      cache.set(n, { img, ready });
    }
    return cache.get(n).ready;
  }
  function preload(i) {
    for (let d = -2; d <= 3; d++) {
      const v = views[i + d];
      if (v) { load(v[0]); load(v[1]); }
    }
  }
  function fill(el, n) {
    const img = el.querySelector('img');
    el.classList.toggle('is-blank', !n);
    el.classList.toggle('is-cover', isCover(n));
    if (n) {
      const s = src(n);
      if (img.getAttribute('src') !== s) img.src = s;
      img.alt = n === 1 ? 'Front cover' : n === N ? 'Back cover' : `Page ${n}`;
    } else {
      img.removeAttribute('src');
      img.alt = '';
    }
  }

  /* ---------- state ---------- */
  // the book around the pages: how far a lone cover is slid to the centre (% of the book), the thickness of the
  // page edges (sl, sr) and the shadow under each half (hl, hr)
  function shell([l, r]) {
    if (narrow.matches) return { shift: 0, sl: 0, sr: Math.min(1, (N - r) / N * 1.6), hl: 0, hr: 1 };
    const p = l || r;
    return { shift: !l ? -25 : !r ? 25 : 0, sl: l ? Math.min(1, (p - 1) / N * 1.6) : 0, sr: r ? Math.min(1, (N - p) / N * 1.6) : 0,
      hl: l ? 1 : 0, hr: r ? 1 : 0 };
  }
  function setShell(s) {
    inner.style.transform = s.shift ? `translateX(${s.shift}%)` : '';
    stackL.style.transform = `scaleX(${s.sl})`;
    stackR.style.transform = `scaleX(${s.sr})`;
    shadowL.style.opacity = s.hl;
    shadowR.style.opacity = s.hr;
  }
  function label(i) {
    const [l, r] = views[i];
    if (r === 1) return 'Cover';
    if (l === N || (!l && r === N)) return 'Back cover';
    return (l && r ? `${l}–${r}` : `${l || r}`) + ` / ${N}`;
  }
  function ui(i) {
    count.textContent = label(i);
    range.value = i;
    prevBtn.disabled = i <= 0;
    nextBtn.disabled = i >= views.length - 1;
  }
  function render(i) {
    cur = dest = i;
    fill(pageL, views[i][0]);
    fill(pageR, views[i][1]);
    setShell(shell(views[i]));
    ui(i);
    preload(i);
  }

  /* ---------- turning ----------
     The leaf is drawn on a canvas as a sheet of paper that bends: its outer edge leads and the spine follows.
     The page's shading is baked into the leaf and every shadow comes from the same position, so nothing jumps
     when the leaf takes off or lands. */
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ctx = canvas.getContext('2d');
  let G = null;        // sizes of the current turn, in canvas pixels

  function measure() {
    const single = narrow.matches;
    const bw = book.clientWidth, bh = book.clientHeight, pw = single ? bw : bw / 2;
    const k = Math.min(window.devicePixelRatio || 1, 2, 1400 / pw);
    const W = Math.round(pw * k), H = Math.round(bh * k);
    const mx = Math.ceil(W * .06), my = Math.ceil(H * .14);   // room for the leaf as it rises toward the reader
    canvas.width = 2 * (W + mx); canvas.height = H + 2 * my;
    canvas.style.width = canvas.width / k + 'px';
    canvas.style.height = canvas.height / k + 'px';
    canvas.style.left = (single ? 0 : pw) - (W + mx) / k + 'px';
    canvas.style.top = -my / k + 'px';
    G = { W, H, k, ox: W + mx, oy: my, single };
  }
  // one side of the leaf with the same shading as .book__page::after in style.css
  function bake(n, right) {
    const { W, H, k, single } = G;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (g.roundRect) {
      const r = 3 * k;
      g.beginPath(); g.roundRect(0, 0, W, H, single ? r : right ? [0, r, r, 0] : [r, 0, 0, r]); g.clip();
    }
    g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, W, H);
    const img = n && cache.get(n) && cache.get(n).img;
    if (img && img.naturalWidth) { g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, W, H); }
    const wash = (fromLeft, stops) => {
      const l = g.createLinearGradient(fromLeft ? 0 : W, 0, fromLeft ? W : 0, 0);
      stops.forEach(([at, a, c = 0]) => l.addColorStop(at, `rgba(${c},${c},${c},${a})`));
      g.fillStyle = l; g.fillRect(0, 0, W, H);
    };
    if (single) wash(true, [[0, .22], [.06, 0], [.94, 0], [1, .2]]);
    else if (isCover(n)) wash(true, [[0, .06, 255], [.04, 0, 255], [.96, 0], [1, .2]]);
    else {
      wash(!right, [[0, .18], [.08, 0], [.86, 0], [.95, .1], [1, .28]]);
      wash(right, [[0, .38], [.024, .1], [.08, 0], [1, 0]]);
    }
    return c;
  }
  // p = 0…1 through the turn; under = [is there a page on the left, on the right]
  const LAG = .45;
  function draw(p, fwd, front, back, under) {
    const { W, H, ox, oy, single } = G, far = 5.5 * W, n = Math.min(260, Math.ceil(W / 3)), ds = 1 / n;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // the shape of the sheet from the spine out, seen from above
    const X = [0], Y = [0], A = [];
    let x = 0, z = 0, min = 0, max = 0;
    for (let i = 0; i < n; i++) {
      const e = Math.PI * smooth(p * (1 + LAG) - LAG * (1 - (i + .5) * ds)), a = fwd ? e : Math.PI - e;
      x += Math.cos(a) * W * ds; z += Math.sin(a) * W * ds;
      const f = far / (far - z);
      A.push(a); X.push(x * f); Y.push(H / 2 * (f - 1));
      min = Math.min(min, x * f); max = Math.max(max, x * f);
    }
    // the shadow it casts on the pages below, growing with its height
    const lift = smooth(z / W * 1.3), reach = W * (.12 + .5 * lift);
    const cast = (at, dir) => {
      const l = ctx.createLinearGradient(ox + at, 0, ox + at + dir * reach, 0);
      [[0, .42], [.3, .2], [.65, .06], [1, 0]].forEach(([q, a]) => l.addColorStop(q, `rgba(0,0,0,${a * lift})`));
      ctx.fillStyle = l;
      const end = dir * W, a = Math.min(at, end), b = Math.max(at, end);
      if ((end - at) * dir > 0) ctx.fillRect(ox + a, oy, b - a, H);
    };
    if (under[1]) cast(Math.max(0, max), 1);
    if (under[0]) cast(Math.min(0, min), -1);
    // the sheet itself in thin strips, spine first: the outer strips are always higher
    for (let i = 0; i < n; i++) {
      const x0 = X[i], x1 = X[i + 1], r0 = Math.round(x0), r1 = Math.round(x1);
      if (r0 === r1) continue;
      const at = r => clamp((i + (r - x0) / (x1 - x0)) * ds);
      const s0 = at(r0), s1 = at(r1), up = (Y[i] + Y[i + 1]) / 2, isFront = r1 > r0;
      const dx = ox + Math.min(r0, r1), dw = Math.abs(r1 - r0), dy = oy - up, dh = H + 2 * up;
      const sx = (isFront ? s0 : 1 - s1) * W, sw = Math.max(.01, Math.abs(s1 - s0) * W);
      ctx.drawImage(isFront ? front : back, sx, 0, sw, H, dx, dy, dw, dh);
      ctx.fillStyle = `rgba(0,0,0,${(isFront ? .3 : .2) * Math.sin(A[i])})`;
      ctx.fillRect(dx, dy, dw, dh);
    }
    // on phones there is no left-hand page to land on: the leaf fades as it goes over
    canvas.style.opacity = single ? 1 - smooth(((fwd ? p : 1 - p) - .5) / .45) : 1;
  }
  const shown = (...els) => Promise.race([
    Promise.all(els.map(el => { const i = el.querySelector('img'); return i.getAttribute('src') && i.decode ? i.decode().catch(() => {}) : 0; })),
    new Promise(r => setTimeout(r, 400))
  ]);
  const frame = () => new Promise(requestAnimationFrame);

  let hurry = false;   // the window changed size: finish the turn at once
  addEventListener('resize', () => { hurry = busy; });

  async function go(target) {
    target = Math.max(0, Math.min(views.length - 1, target));
    if (busy) { queued = target; return; }
    if (target === cur) return;
    busy = true; hurry = false;
    dest = target;
    const from = views[cur], to = views[target];
    const fwd = target > cur;
    ui(target);
    await Promise.race([Promise.all([...from, ...to].map(load)), new Promise(r => setTimeout(r, 900))]);

    if (reduce.matches || hurry) { render(viewOf(firstPage(to))); return done(); }

    measure();
    const single = G.single, a = shell(from), b = shell(to);
    // the leaf: front = a right-hand page, back = a left-hand page
    const front = bake(fwd ? from[1] : to[1], true), back = bake(single ? 0 : fwd ? to[0] : from[0], false);
    // what lies underneath while the leaf turns; the leaf covers the swap
    const below = fwd ? [from[0], to[1]] : [to[0], from[1]];
    const under = [!single && !!below[0], !!below[1]];
    draw(0, fwd, front, back, under);
    canvas.hidden = false;
    book.classList.add('is-turning');
    if (single && !fwd) { fill(pageR, from[1]); } else { fill(pageL, below[0]); fill(pageR, below[1]); }
    await shown(pageL, pageR);

    let p = 0, last = await frame();
    while (p < 1 && !hurry) {
      const now = await frame();
      // a slow frame slows the leaf down instead of making it jump; clicks waiting in line speed it up
      p = Math.min(1, p + Math.min(now - last, 34) / TURN * (queued === null ? 1 : 2.2));
      last = now;
      draw(p, fwd, front, back, under);
      // the side the leaf leaves changes first, the side it lands on last
      const lead = smooth(p / .3), land = smooth((p - .7) / .3), mix = (k, t) => a[k] + (b[k] - a[k]) * t;
      setShell({ shift: mix('shift', smooth(p)),
        sl: mix('sl', fwd ? land : lead), hl: mix('hl', fwd ? land : lead),
        sr: mix('sr', fwd ? lead : land), hr: mix('hr', fwd ? lead : land) });
    }
    render(viewOf(firstPage(to)));
    // the last frame stays on top until the real pages are ready to show
    await shown(pageL, pageR);
    await frame();
    canvas.hidden = true;
    book.classList.remove('is-turning');
    done();
  }
  function done() {
    busy = false;
    if (queued !== null) { const q = queued; queued = null; go(q); }
  }
  const next = () => go((queued ?? dest) + 1);
  const prev = () => go((queued ?? dest) - 1);

  /* ---------- input ---------- */
  nextBtn.addEventListener('click', next);
  prevBtn.addEventListener('click', prev);

  // click a page / swipe
  let down = null;
  book.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  book.addEventListener('pointerup', e => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    const startX = down.x;
    down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? next() : prev();
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;
    const r = book.getBoundingClientRect();
    if (narrow.matches) return (startX - r.left) < r.width * .3 ? prev() : next();
    (startX - r.left) < r.width / 2 ? prev() : next();
  });
  book.addEventListener('pointercancel', () => { down = null; });

  // arrow keys while the book is on screen
  let onScreen = false;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: .45 }).observe(book);
  document.addEventListener('keydown', e => {
    if (!onScreen && !document.fullscreenElement) return;
    if (e.target.matches('input,textarea,select') || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(views.length - 1); }
  });

  // slider: label follows while dragging, turn on release
  range.addEventListener('input', () => { count.textContent = label(+range.value); preload(+range.value); });
  range.addEventListener('change', () => go(+range.value));

  // full screen
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (stage.requestFullscreen || stage.webkitRequestFullscreen) {
    fsBtn.addEventListener('click', () => {
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
    });
  } else fsBtn.hidden = true;

  // switching between spreads and single pages keeps the current page
  narrow.addEventListener('change', () => {
    const page = firstPage(views[dest]);
    buildViews();
    render(viewOf(page));
  });

  /* ---------- start ---------- */
  buildViews();
  // fill the book only when the reader gets near the viewport
  const start = () => render(cur);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
    io.observe(reader);
    setShell(shell(views[0])); ui(0);
  } else start();
})();
