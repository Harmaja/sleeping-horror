(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Downloads: on GitHub Pages the big files live in the repo's latest Release ----
     Locally the links point at downloads/… as written in index.html. On <user>.github.io/<repo>/
     every downloads/<folder>/<file> link becomes github.com/<user>/<repo>/releases/latest/download/<file>.
     To host the files elsewhere, set RELEASES to a base URL ending in "/". */
  const RELEASES = '';
  const releaseBase = RELEASES || (() => {
    if (!location.hostname.endsWith('.github.io')) return '';
    const user = location.hostname.split('.')[0];
    const repo = location.pathname.split('/')[1] || location.hostname;
    return `https://github.com/${user}/${repo}/releases/latest/download/`;
  })();
  if (releaseBase) {
    const toRelease = p => releaseBase + p.split('/').pop();
    document.querySelectorAll('a[href^="downloads/"]').forEach(a => { if (!a.getAttribute('href').endsWith('/')) a.href = toRelease(a.getAttribute('href')); });
    document.querySelectorAll('[data-file^="downloads/"]').forEach(el => { el.dataset.file = toRelease(el.dataset.file); });
  }

  /* ---- Hero title: split letters for staggered reveal ---- */
  document.querySelectorAll('.hero__line').forEach((line, li) => {
    const text = line.textContent;
    line.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      s.setAttribute('aria-hidden', 'true');
      s.style.animationDelay = (0.25 + li * 0.35 + i * 0.07) + 's';
      line.appendChild(s);
    });
  });

  /* ---- Hero map: the invasion arrows draw themselves while the map zooms in ----
     hero-arrows.png holds only the arrows. Each route below follows one arrow (start, bend, tip)
     and a wide stroke along it uncovers the picture. Coordinates are map pixels (2500 x 1613). */
  const heroMap = document.querySelector('.hero__map');
  const heroCanvas = heroMap?.querySelector('canvas');
  if (heroCanvas) {
    const ROUTES = [
      [1550, 495, 1355, 458, 1155, 502],
      [1318, 816, 1240, 680, 1102, 658],
      [1206, 872, 1172, 806, 1106, 806],
      [1114, 946, 1066, 930, 1040, 890],
      [1016, 1120, 1000, 1020, 932, 946],
      [653, 1162, 612, 1080, 644, 960],
      [413, 1350, 440, 1200, 373, 1064],
      [246, 1398, 160, 1270, 155, 1124],
    ];
    const DELAY = 1200, STEP = 350, DRAW = 2400, WIDTH = 60;
    const art = new Image();
    art.src = heroCanvas.dataset.arrows;
    const base = heroMap.querySelector('img');
    Promise.all([art.decode(), base.decode()]).then(() => {
      const c = heroCanvas.getContext('2d');
      if (reduce) { c.drawImage(art, 0, 0); return; }
      const paint = c.createPattern(art, 'no-repeat');
      const routes = ROUTES.map(([x0, y0, x1, y1, x2, y2]) => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const d = `M${x0} ${y0}Q${x1} ${y1} ${x2} ${y2}`;
        path.setAttribute('d', d);
        return { path: new Path2D(d), len: path.getTotalLength() };
      });
      const run = t0 => {
        const frame = now => {
          const t = now - t0 - DELAY;
          if (t >= STEP * (routes.length - 1) + DRAW) {
            c.clearRect(0, 0, 2500, 1613);
            c.drawImage(art, 0, 0);
            return;
          }
          c.clearRect(0, 0, 2500, 1613);
          c.strokeStyle = paint;
          c.lineWidth = WIDTH;
          routes.forEach((r, i) => {
            const p = Math.min(1, Math.max(0, (t - i * STEP) / DRAW));
            if (!p) return;
            const e = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
            c.setLineDash([r.len * e, r.len * 2]);
            c.stroke(r.path);
          });
          requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      };
      const seen = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        requestAnimationFrame(now => { heroMap.classList.add('is-on'); run(now); });
      });
      seen.observe(heroMap);
    }).catch(() => {});
  }

  /* ---- Top bar: show after hero, mobile menu, active section ---- */
  const bar = document.getElementById('topbar');
  const hero = document.querySelector('.hero');
  new IntersectionObserver(([e]) => bar.classList.toggle('is-visible', !e.isIntersecting),
    { threshold: 0.08 }).observe(hero);

  const toggle = bar.querySelector('.topbar__toggle');
  const closeMenu = () => { bar.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', bar.classList.toggle('is-open')));
  bar.querySelectorAll('.topbar__nav a').forEach(a => a.addEventListener('click', closeMenu));

  const links = new Map([...bar.querySelectorAll('.topbar__nav a')].map(a => [a.hash.slice(1), a]));
  const activeObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('is-active'));
      links.get(e.target.id)?.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(s => links.has(s.id) && activeObs.observe(s));

  /* ---- Reveal on scroll ---- */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); revealObs.unobserve(e.target); }
    });
  }, { threshold: 0, rootMargin: '0px 0px -70px 0px' });   // in pixels, not a share of the element: a share is never reached by a block much taller than the screen (the sheet on a phone)
  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  /* ---- Typewriter text (starts when visible) ---- */
  const typeObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      typeObs.unobserve(e.target);
      typewrite(e.target);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-typewriter]').forEach(el => {
    if (reduce) return;
    el.dataset.html = el.innerHTML;
    el.style.minHeight = el.offsetHeight + 'px';
    el.innerHTML = '';
    typeObs.observe(el);
  });
  function typewrite(el) {
    // tokens: either "<br>" or single characters
    const tokens = el.dataset.html.match(/<br\s*\/?>|&[a-z]+;|[\s\S]/gi);
    const caret = document.createElement('span');
    caret.className = 'caret';
    let i = 0, out = '';
    const step = () => {
      if (i >= tokens.length) { el.innerHTML = out; el.appendChild(caret); setTimeout(() => caret.remove(), 2600); return; }
      out += tokens[i++];
      el.innerHTML = out;
      el.appendChild(caret);
      const ch = tokens[i - 1];
      setTimeout(step, ch === '.' || ch === ',' ? 220 : ch.startsWith('<') ? 300 : 38 + Math.random() * 40);
    };
    step();
  }

  /* ---- Count-up numbers ---- */
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const end = +e.target.dataset.count, t0 = performance.now(), dur = 1400;
      const tick = t => {
        const p = Math.min(1, (t - t0) / dur);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.8 });
  if (!reduce) document.querySelectorAll('[data-count]').forEach(el => { el.textContent = '0'; countObs.observe(el); });

  /* ---- Subtle parallax ---- */
  const px = [...document.querySelectorAll('[data-parallax]')];
  if (!reduce && px.length) {
    let ticking = false;
    const update = () => {
      const vh = innerHeight;
      px.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        const center = r.top + r.height / 2 - vh / 2;
        el.style.transform = `translate3d(${(-center * (+el.dataset.parallaxX || 0)).toFixed(1)}px, ${(-center * +el.dataset.parallax).toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---- Looping videos: play by themselves while on screen; with reduced motion the still image stays ---- */
  if (!reduce) {
    const loopObs = new IntersectionObserver(entries => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) { v.muted = true; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '200px 0px' });
    document.querySelectorAll('video[data-loop]').forEach(v => loopObs.observe(v));
  }

  /* ---- Map lightbox ---- */
  const dlg = document.getElementById('lightbox');
  const stage = dlg.querySelector('.lightbox__stage');
  const img = stage.querySelector('img');
  const titleEl = dlg.querySelector('.lightbox__title');
  const specEl = dlg.querySelector('.lightbox__spec');
  const dl = dlg.querySelector('.lightbox__dl');

  document.querySelectorAll('.map:not(.map--soon) .map__thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.map');
      titleEl.textContent = card.querySelector('h3').textContent;
      specEl.textContent = card.querySelector('.map__spec').textContent;
      dl.href = card.dataset.file;
      dl.querySelector('small').textContent = card.dataset.size || '';
      stage.classList.remove('is-zoomed');
      stage.classList.add('is-loading');
      img.removeAttribute('src');
      img.onload = () => stage.classList.remove('is-loading');
      img.src = card.dataset.preview;
      img.alt = titleEl.textContent;
      dlg.showModal();
    });
  });
  stage.addEventListener('click', e => {
    const zoomed = stage.classList.toggle('is-zoomed');
    if (zoomed) setOrigin(e);
  });
  stage.addEventListener('mousemove', e => { if (stage.classList.contains('is-zoomed')) setOrigin(e); });
  function setOrigin(e) {
    const r = stage.getBoundingClientRect();
    img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  }
  dlg.querySelector('.lightbox__close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();
