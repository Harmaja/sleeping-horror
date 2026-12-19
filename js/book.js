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
  const leaf = book.querySelector('.leaf');
  const faceF = leaf.querySelector('.leaf__face--front');
  const faceB = leaf.querySelector('.leaf__face--back');
  const prevBtn = reader.querySelector('.reader__arrow--prev');
  const nextBtn = reader.querySelector('.reader__arrow--next');
  const count = reader.querySelector('.reader__count');
  const range = reader.querySelector('.reader__range');
  const fsBtn = reader.querySelector('.reader__fs');
  const narrow = matchMedia('(max-width: 760px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const TURN = 800;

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

  /* ---------- images ---------- */
  const cache = new Map();
  function load(n) {
    if (!n) return Promise.resolve();
    if (!cache.has(n)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src(n);
      cache.set(n, img.decode ? img.decode().catch(() => {}) : new Promise(r => { img.onload = img.onerror = r; }));
    }
    return cache.get(n);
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
  function setShell(i) {
    const [l, r] = views[i];
    const single = narrow.matches;
    book.classList.toggle('is-front', !single && !l);
    book.classList.toggle('is-back', !single && !r);
    // page-edge thickness on each side
    const p = firstPage(views[i]);
    book.style.setProperty('--sl', single ? 0 : Math.min(1, (p - 1) / N * 1.6).toFixed(3));
    book.style.setProperty('--sr', Math.min(1, (N - p) / N * 1.6).toFixed(3));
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
    setShell(i);
    ui(i);
    preload(i);
  }

  /* ---------- turning ---------- */
  async function go(target) {
    target = Math.max(0, Math.min(views.length - 1, target));
    if (target === cur) return;
    if (busy) { queued = target; return; }
    busy = true;
    dest = target;
    const from = views[cur], to = views[target];
    const fwd = target > cur;
    ui(target);
    await Promise.race([Promise.all([load(to[0]), load(to[1])]), new Promise(r => setTimeout(r, 900))]);

    if (reduce.matches) { render(target); return done(); }

    const single = narrow.matches;
    // what lies underneath while the leaf turns
    if (fwd) { fill(pageL, from[0]); fill(pageR, to[1]); }
    else { fill(pageL, to[0]); fill(pageR, from[1]); }
    // the leaf: front = a right-hand page, back = a left-hand page
    if (fwd) { fill(faceF, from[1]); fill(faceB, single ? 0 : to[0]); }
    else { fill(faceF, to[1]); fill(faceB, single ? 0 : from[0]); }

    leaf.classList.remove('is-anim', 'is-out');
    leaf.style.transform = fwd ? 'rotateY(0deg)' : 'rotateY(-180deg)';
    if (single && !fwd) leaf.classList.add('is-out');
    leaf.hidden = false;
    leaf.offsetWidth; // commit start position
    book.style.setProperty('--turn', TURN + 'ms');
    book.classList.add('is-turning');
    leaf.classList.add('is-anim');
    leaf.style.transform = fwd ? 'rotateY(-180deg)' : 'rotateY(0deg)';
    if (single) leaf.classList.toggle('is-out', fwd);
    setShell(target); // slide the book when opening/closing the cover

    await new Promise(r => {
      const t = setTimeout(r, TURN + 120);
      leaf.addEventListener('transitionend', function te(e) {
        if (e.target !== leaf || e.propertyName !== 'transform') return;
        leaf.removeEventListener('transitionend', te); clearTimeout(t); r();
      });
    });
    render(target);
    leaf.hidden = true;
    leaf.classList.remove('is-anim', 'is-out');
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
    const page = firstPage(views[cur]);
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
    setShell(0); ui(0);
  } else start();
})();
