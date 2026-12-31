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

  /* ---- Red dust ----
     Download: over the downloads and the maps everywhere, around the flip-book and the character sheet at the edges.
     Enemy Intel: a cloud around the creature, a few specks elsewhere.
     The sections are long, so the canvas is only as tall as the screen and sticks to it; the specks have places in the section. */
  document.querySelectorAll('.dust').forEach(box => {
    const cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), sec = box.parentElement;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // on the light paper of Enemy Intel the specks are softer, larger to make room for the soft edge, fainter and slower
    const soft = sec.id === 'intel', grow = soft ? 1.9 : 1, fade = soft ? .92 : 1, pace = soft ? .45 : 1;
    // one soft speck, drawn at different sizes
    const speck = document.createElement('canvas');
    speck.width = speck.height = 64;
    const sc = speck.getContext('2d'), g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(184,70,62,1)');
    if (soft) {
      g.addColorStop(.25, 'rgba(166,60,54,.62)');
      g.addColorStop(.55, 'rgba(150,50,46,.22)');
      g.addColorStop(.8, 'rgba(130,42,38,.05)');
    } else g.addColorStop(.5, 'rgba(154,52,48,.8)');
    g.addColorStop(1, 'rgba(108,34,32,0)');
    sc.fillStyle = g; sc.fillRect(0, 0, 64, 64);

    // from: first element of the zone (to: the element where it ends); over: how far (px) the dust reaches over the content, or all the way; per: px² for one speck
    const zones = (sec.id === 'intel' ? [
      { from: '.grid-2', to: '.factions', over: Infinity, per: 65000 }
    ] : [
      { from: '.grid-2--download', over: Infinity, per: 9000 },
      { from: '#read', over: 10, per: 4200 },
      { from: '#sheet', over: 50, per: 4200 },
      { from: '.maps__intro', over: Infinity, per: 9000 }
    ]).map(z => ({ ...z, el: sec.querySelector(z.from), motes: [] })).filter(z => z.el);
    const beast = sec.querySelector('.intel__monster'), cloud = [];   // the cloud follows the creature, which sticks to the screen

    const make = () => {
      const s = Math.random();                          // mostly fine dust, some flakes, a few large soft ones near the eye
      const [r, a] = s < .6 ? [rnd(1.5, 3.2), rnd(.65, .95)] : s < .9 ? [rnd(3.2, 7), rnd(.5, .8)] : [rnd(16, 36), rnd(.2, .36)];
      const v = Math.random();                          // most hang almost still, some drift, a few are caught by a draught
      const [vy, sp] = v < .62 ? [rnd(-7, 3), rnd(.12, .35)] : v < .88 ? [rnd(-20, 9), rnd(.25, .55)] : [rnd(-52, -24), rnd(.45, .9)];
      return {
        side: Math.random() < .5 ? 0 : 1,
        d: Math.pow(Math.random(), 1.5),                // distance from the edge, 0–1 of the zone's band
        y: Math.random(),
        c: Math.random() + Math.random() - 1,           // sideways place in the cloud, -1–1, densest in the middle
        r: r * grow, a: a * fade,
        vy, sp, sway: rnd(8, 30), ph: rnd(0, 6.28),
        tw: rnd(.25, .8), tp: rnd(0, 6.28)
      };
    };
    let W = 0, H = 0, raf = 0, last = 0, t = 0, seen = null;
    const size = () => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (w !== W || h !== H) {
        const k = Math.min(devicePixelRatio || 1, 1.5);
        W = w; H = h; cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        ctx.setTransform(k, 0, 0, k, 0, 0);
      }
      zones.forEach((z, i) => {
        z.top = i ? z.el.offsetTop : 0;                  // the first zone starts at the top of the section
        const end = z.to ? sec.querySelector(z.to) : zones[i + 1]?.el;
        z.h = Math.max(1, (end ? end.offsetTop : box.clientHeight) - z.top);
        z.band = Math.min(W / 2, (W - z.el.offsetWidth) / 2 + z.over);
        const n = Math.round(Math.min(400, z.h * z.band * 2 / z.per));
        while (z.motes.length < n) z.motes.push(make());
        z.motes.length = n;
      });
      if (beast) {
        const n = Math.round(Math.min(170, Math.max(55, beast.offsetWidth * beast.offsetHeight / 3300)));
        while (cloud.length < n) cloud.push(make());
        cloud.length = n;
      }
      draw();
    };
    const offset = () => cv.getBoundingClientRect().top - box.getBoundingClientRect().top;
    const drawCloud = () => {
      const b = beast.getBoundingClientRect(), c = cv.getBoundingClientRect();
      const rx = b.width * .8, ry = b.height * .62, cx = b.left - c.left + b.width / 2, cy = b.top - c.top + b.height / 2;
      for (const m of cloud) {
        const v = ((((m.y * 2 * ry + t * m.vy) % (2 * ry)) + 2 * ry) % (2 * ry)) / ry - 1;       // -1 top, 1 bottom
        const x = m.c * rx + Math.sin(t * m.sp + m.ph) * m.sway, y = cy + v * ry;
        const near = 1 - (x / rx) ** 2 - v * v;                                                  // fades out away from the creature
        if (near <= 0 || y < -m.r || y > H + m.r) continue;
        ctx.globalAlpha = m.a * Math.min(1, near * 2) * (.7 + .3 * Math.sin(t * m.tw + m.tp));
        ctx.drawImage(speck, cx + x - m.r, y - m.r, m.r * 2, m.r * 2);
      }
    };
    const draw = () => {
      const off = seen = offset();
      ctx.clearRect(0, 0, W, H);
      for (const z of zones) {
        if (z.top - off > H || z.top + z.h - off < 0) continue;
        for (const m of z.motes) {
          const yz = (((m.y * z.h + t * m.vy) % z.h) + z.h) % z.h, y = z.top + yz - off;
          if (y < -m.r || y > H + m.r) continue;
          const x0 = m.d * z.band + Math.sin(t * m.sp + m.ph) * Math.min(m.sway, z.band * .25);
          const edge = 1 - .55 * Math.min(1, Math.max(0, x0 / z.band));        // fainter towards the middle
          const ends = Math.min(1, yz / 80, (z.h - yz) / 80);                  // and where a zone ends
          const twinkle = .7 + .3 * Math.sin(t * m.tw + m.tp);
          ctx.globalAlpha = Math.max(0, m.a * edge * ends * twinkle);
          ctx.drawImage(speck, (m.side ? W - x0 : x0) - m.r, y - m.r, m.r * 2, m.r * 2);
        }
      }
      if (beast) drawCloud();
    };
    const tick = now => {
      raf = requestAnimationFrame(tick);
      const scrolled = offset() !== seen;               // while scrolling every frame, otherwise about 30 a second is enough
      if (!scrolled && (reduce || now - last < 30)) return;
      if (!reduce) t += pace * Math.min(.1, (now - last) / 1000);
      last = now;
      draw();
    };
    const ro = new ResizeObserver(size);                // the sheet grows and shrinks when it is filled in
    ro.observe(cv); ro.observe(sec); zones.forEach(z => ro.observe(z.el));
    new IntersectionObserver(([e]) => {                 // moves only while on screen
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }).observe(box);
  });

  /* ---- Old cine film on the last picture: living grain, a faint flicker, a shaky gate, a scratch or a hair now and then ---- */
  document.querySelectorAll('.footer__end').forEach(box => {
    const img = box.querySelector('img'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    const rnd = (a, b) => a + Math.random() * (b - a);
    // one tile of grain, laid at a new place for every frame
    const S = 256, tile = document.createElement('canvas');
    tile.width = tile.height = S;
    const tc = tile.getContext('2d'), px = tc.createImageData(S, S);
    for (let i = 0; i < px.data.length; i += 4) {
      const v = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;   // -1–1, mostly near 0
      px.data[i] = px.data[i + 1] = px.data[i + 2] = v > 0 ? 255 : 20;
      px.data[i + 3] = Math.abs(v) * (v > 0 ? 74 : 88);
    }
    tc.putImageData(px, 0, 0);

    let W = 0, H = 0, raf = 0, last = 0, scratches = [];
    const size = () => {
      const w = Math.round(box.clientWidth * .8), h = Math.round(box.clientHeight * .8);   // slightly coarse, like small-gauge film
      if (!w || !h || (w === W && h === H)) return;
      W = cv.width = w; H = cv.height = h;
      frame(true);
    };
    const frame = still => {
      ctx.clearRect(0, 0, W, H);
      const ox = -Math.floor(rnd(0, S)), oy = -Math.floor(rnd(0, S));
      for (let y = oy; y < H; y += S) for (let x = ox; x < W; x += S) ctx.drawImage(tile, x, y);
      if (still) return;

      // scratches run down the film for a while and wander a little
      if (scratches.length < 2 && Math.random() < .035) scratches.push({ x: rnd(.25, .97) * W, n: Math.round(rnd(5, 26)), light: Math.random() < .7, a: rnd(.16, .38) });
      scratches = scratches.filter(s => s.n-- > 0);
      ctx.lineWidth = 1;
      for (const s of scratches) {
        s.x += rnd(-.9, .9);
        ctx.strokeStyle = s.light ? `rgba(255,255,255,${s.a})` : `rgba(30,24,20,${s.a * .6})`;
        ctx.beginPath(); ctx.moveTo(s.x, 0); ctx.lineTo(s.x + rnd(-1, 1), H); ctx.stroke();
      }
      // dust and hairs are there for one frame only
      if (Math.random() < .3) for (let i = Math.ceil(rnd(0, 3)); i--;) {
        ctx.fillStyle = Math.random() < .5 ? `rgba(255,255,255,${rnd(.4, .8)})` : `rgba(30,24,20,${rnd(.25, .5)})`;
        ctx.beginPath(); ctx.ellipse(rnd(.2, 1) * W, rnd(0, 1) * H, rnd(.6, 2.4), rnd(.6, 1.6), rnd(0, 3), 0, 6.29); ctx.fill();
      }
      if (Math.random() < .04) {
        const x = rnd(.3, .95) * W, y = rnd(.1, .9) * H;
        ctx.strokeStyle = `rgba(30,24,20,${rnd(.3, .5)})`;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + rnd(-22, 22), y + rnd(-22, 22), x + rnd(-30, 30), y + rnd(-14, 30)); ctx.stroke();
      }
      const jump = Math.random() < .02 ? rnd(-2.5, 2.5) : 0;
      img.style.transform = `translate(${rnd(-.5, .5).toFixed(2)}px,${(rnd(-.8, .8) + jump).toFixed(2)}px) scale(1.012)`;
      box.style.opacity = rnd(.93, 1).toFixed(3);
    };
    const tick = now => {
      raf = requestAnimationFrame(tick);
      if (now - last < 1000 / 14) return;               // cine film runs in visible steps
      last = now;
      frame();
    };
    new ResizeObserver(size).observe(box);
    if (reduce) return;                                 // the grain stays, nothing moves
    new IntersectionObserver(([e]) => {                 // runs only while on screen
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    }).observe(box);
  });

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
