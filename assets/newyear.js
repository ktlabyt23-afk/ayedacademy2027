/* ==========================================================================
   AYED ACADEMY — New Year (January) interactive effects layer
   Confetti · fireworks · scroll progress · counting stats · floating pill
   · package finder · level filter.
   Pure vanilla JS, no dependencies, respects prefers-reduced-motion.
   ========================================================================== */
(function () {
  'use strict';

  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NY_COLORS = ['#FFD35C', '#FFB01F', '#FF5E7E', '#7A5CFF', '#35D6C4', '#FFFFFF'];
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ----------------------------------------------------------------------
     1. Scroll progress bar — "طريقك للسنة الجديدة"
     ---------------------------------------------------------------------- */
  function scrollProgress() {
    if (document.querySelector('.scroll-prog')) return;
    const bar = document.createElement('div');
    bar.className = 'scroll-prog';
    document.body.appendChild(bar);
    let raf = null;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, window.scrollY / h) : 0;
      bar.style.transform = `scaleX(${p})`;
      raf = null;
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ----------------------------------------------------------------------
     2. Confetti burst — falls from the top of the viewport
     ---------------------------------------------------------------------- */
  function confettiBurst(count) {
    if (REDUCED) return;
    const n = count || 70;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'confetti-piece';
      const size = rand(6, 12);
      p.style.left = rand(0, 100) + 'vw';
      p.style.background = NY_COLORS[Math.floor(Math.random() * NY_COLORS.length)];
      p.style.width = size + 'px';
      p.style.height = rand(8, 18) + 'px';
      p.style.borderRadius = Math.random() > 0.6 ? '50%' : '2px';
      p.style.setProperty('--r', rand(360, 1080) + 'deg');
      p.style.setProperty('--s', rand(0.7, 1.3).toFixed(2));
      p.style.animationDuration = rand(2.6, 4.8).toFixed(2) + 's';
      p.style.animationDelay = rand(0, 0.7).toFixed(2) + 's';
      p.style.opacity = '0.95';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 6200);
    }
  }

  /* ----------------------------------------------------------------------
     3. Ambient fireworks canvas (light, GPU-friendly, pauses off-screen)
     ---------------------------------------------------------------------- */
  function fireworks() {
    if (REDUCED) return;
    if (document.querySelector('.fx-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = [];
    let active = true;
    let raf = null;
    let lastLaunch = 0;

    function launch() {
      const cx = rand(W * 0.12, W * 0.88);
      const cy = rand(H * 0.08, H * 0.42);
      const hue = NY_COLORS[Math.floor(Math.random() * NY_COLORS.length)];
      const count = Math.round(rand(18, 34));
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + rand(-0.15, 0.15);
        const spd = rand(1.2, 4.2);
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: rand(0.008, 0.02),
          color: hue,
          size: rand(1.2, 2.6)
        });
      }
    }

    function frame(ts) {
      if (!active) return;
      ctx.clearRect(0, 0, W, H);

      if (ts - lastLaunch > 1500 && particles.length < 240) {
        lastLaunch = ts;
        launch();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.022;      // gravity
        p.vx *= 0.988;
        p.vy *= 0.988;
        p.life -= p.decay;

        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life) * 0.8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // Pause when the tab is hidden — saves battery
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        active = false;
        cancelAnimationFrame(raf);
      } else if (!active) {
        active = true;
        raf = requestAnimationFrame(frame);
      }
    });
  }

  /* ----------------------------------------------------------------------
     4. Countdown with flip animation + urgency state + floating pill
     ---------------------------------------------------------------------- */
  function countdownExtras() {
    const end = (window.STORE && STORE.campaign && STORE.campaign.endsAt) || 0;
    if (!end) return;

    const pills = [];
    const setText = (el, v) => {
      if (!el || el.textContent === v) return;
      el.textContent = v;
      el.classList.remove('flip');
      void el.offsetWidth;
      el.classList.add('flip');
    };

    /* Floating bottom pill */
    if (!document.querySelector('.ny-pill')) {
      const pill = document.createElement('div');
      pill.className = 'ny-pill';
      pill.innerHTML = `
        <span class="np-ico"><i class="fa-solid fa-gift"></i></span>
        <span class="np-t">خصم رأس السنة ينتهي بعد <b data-np="t">--</b></span>
        <button class="np-x" aria-label="إغلاق"><i class="fa-solid fa-xmark"></i></button>`;
      document.body.appendChild(pill);
      pill.querySelector('.np-x').addEventListener('click', () => {
        pill.classList.remove('on');
        setTimeout(() => pill.remove(), 420);
        try { sessionStorage.setItem('ayed_pill_closed', '1'); } catch (e) {}
      });
      let closed = false;
      try { closed = sessionStorage.getItem('ayed_pill_closed') === '1'; } catch (e) {}
      if (!closed) setTimeout(() => pill.classList.add('on'), 2600);
      pills.push(pill);
    }

    const tick = () => {
      let diff = end - Date.now();
      if (diff < 0) diff = 0;
      const d = Math.floor(diff / 864e5);
      const h = Math.floor(diff / 36e5) % 24;
      const m = Math.floor(diff / 6e4) % 60;
      const s = Math.floor(diff / 1e3) % 60;
      const pad = n => String(n).padStart(2, '0');

      document.querySelectorAll('.countdown [data-cd]').forEach(el => setText(el, pad({ d, h, m, s }[el.dataset.cd])));

      document.querySelectorAll('.countdown').forEach(cd => {
        cd.classList.toggle('urgent', d === 0 && h < 12);
      });

      pills.forEach(p => {
        const t = p.querySelector('[data-np="t"]');
        if (t) t.textContent = `${d} يوم · ${pad(h)}:${pad(m)}:${pad(s)}`;
      });
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------------------
     5. Animated stat counters
     ---------------------------------------------------------------------- */
  function counters() {
    const els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    const run = el => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.countSuffix || '';
      const prefix = el.dataset.countPrefix || '';
      const dur = 1400;
      const start = performance.now();
      const step = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    els.forEach(el => io.observe(el));
  }

  /* ----------------------------------------------------------------------
     6. Level filter for the course grid
     ---------------------------------------------------------------------- */
  function levelFilter() {
    const bar = document.querySelector('[data-cfilter]');
    const grid = document.getElementById('coursesGrid');
    if (!bar || !grid) return;

    bar.addEventListener('click', e => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      bar.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b === btn));
      const val = btn.dataset.filter;

      grid.querySelectorAll('.ccard').forEach(card => {
        const show = val === 'all' || card.dataset.level === val;
        card.hidden = !show;
        if (show) {
          card.classList.remove('filter-in');
          void card.offsetWidth;
          card.classList.add('filter-in');
        }
      });
    });
  }

  /* ----------------------------------------------------------------------
     7. "أي باقة تناسبك؟" package finder
     ---------------------------------------------------------------------- */
  function finder() {
    const root = document.querySelector('[data-finder]');
    if (!root || !window.STORE) return;

    const state = { target: 'high', time: 'full' };

    const MAP = {
      'high|full': 'premium',
      'high|short': 'premium',
      'mid|full': 'premium',
      'mid|short': 'intensive',
      'start|full': 'basic',
      'start|short': 'basic'
    };

    const out = root.querySelector('[data-finder-out]');
    const paint = () => {
      const id = MAP[state.target + '|' + state.time] || 'premium';
      const c = STORE.byId(id) || STORE.courses[0];
      const off = STORE.discountOf(c);
      out.innerHTML = `
        <div>
          <div class="fo-t"><i class="fa-solid fa-wand-magic-sparkles"></i> الباقة المقترحة لك</div>
          <div class="fo-n">${c.name}</div>
          <div class="fo-d">${c.tagline}</div>
          <div class="fo-p">
            <b>${STORE.money(c.price)}</b><span style="font-size:12px;font-weight:800;color:var(--muted)">ريال</span>
            <s>${STORE.money(c.old)}</s>
            <em>خصم ${off}%</em>
          </div>
        </div>
        <div style="display:grid;gap:9px">
          <button class="btn btn-gold btn-sm" data-add="${c.id}"><i class="fa-solid fa-bag-shopping"></i> أضف للسلة</button>
          <a class="btn btn-line btn-sm" href="course.html?course=${c.id}"><i class="fa-solid fa-list-ul"></i> التفاصيل</a>
        </div>`;
    };

    root.querySelectorAll('[data-fgroup]').forEach(group => {
      group.addEventListener('click', e => {
        const opt = e.target.closest('[data-fval]');
        if (!opt) return;
        const key = group.dataset.fgroup;
        state[key] = opt.dataset.fval;
        group.querySelectorAll('[data-fval]').forEach(o => o.classList.toggle('on', o === opt));
        paint();
      });
    });

    // default selection
    root.querySelectorAll('[data-fgroup]').forEach(group => {
      const key = group.dataset.fgroup;
      const def = group.querySelector(`[data-fval="${state[key]}"]`);
      if (def) def.classList.add('on');
    });

    paint();
  }

  /* ----------------------------------------------------------------------
     8. Celebrate: confetti when a course is added to the cart
     ---------------------------------------------------------------------- */
  function celebrateAdd() {
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-add]');
      if (!btn) return;
      confettiBurst(48);
      const card = btn.closest('.ccard');
      if (card) {
        card.animate(
          [{ transform: 'translateY(0) scale(1)' },
           { transform: 'translateY(-6px) scale(1.012)' },
           { transform: 'translateY(0) scale(1)' }],
          { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
      }
    }, true);
  }

  /* ----------------------------------------------------------------------
     9. Fireworks burst on the deal card when it scrolls into view
     ---------------------------------------------------------------------- */
  function burstOnView() {
    const card = document.querySelector('[data-burst]');
    if (!card || REDUCED || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const colors = NY_COLORS;
        for (let i = 0; i < 26; i++) {
          const dot = document.createElement('span');
          dot.className = 'ny-burst';
          const ang = (Math.PI * 2 * i) / 26;
          const dist = rand(90, 190);
          dot.style.left = '50%';
          dot.style.top = '38%';
          dot.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
          dot.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
          dot.style.background = colors[i % colors.length];
          dot.style.boxShadow = `0 0 12px 3px ${colors[i % colors.length]}`;
          dot.style.animationDelay = (i * 8) + 'ms';
          card.appendChild(dot);
          setTimeout(() => dot.remove(), 1900);
        }
        confettiBurst(60);
      });
    }, { threshold: 0.35 });
    io.observe(card);
  }

  /* ----------------------------------------------------------------------
     10. Parallax drift for the hero halo (subtle, mouse-driven)
     ---------------------------------------------------------------------- */
  function heroParallax() {
    if (REDUCED) return;
    const art = document.querySelector('.hero-art');
    if (!art || window.matchMedia('(max-width: 920px)').matches) return;
    const card = art.querySelector('.art-card');
    const tags = art.querySelectorAll('.art-tag');
    let raf = null, tx = 0, ty = 0;
    art.addEventListener('mousemove', e => {
      const r = art.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        if (card) card.style.transform = `perspective(900px) rotateY(${tx * 7}deg) rotateX(${-ty * 6}deg) translateY(${ty * 6}px)`;
        tags.forEach((t, i) => {
          t.style.transform = `translate3d(${tx * (i ? -14 : 10)}px, ${ty * (i ? 10 : -8)}px, 0)`;
        });
        raf = null;
      });
    });
    art.addEventListener('mouseleave', () => {
      if (card) card.style.transform = '';
      tags.forEach(t => { t.style.transform = ''; });
    });
  }

  /* ----------------------------------------------------------------------
     Boot
     ---------------------------------------------------------------------- */
  function boot() {
    scrollProgress();
    fireworks();
    countdownExtras();
    counters();
    levelFilter();
    finder();
    celebrateAdd();
    burstOnView();
    heroParallax();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* Expose for inline scripts */
  window.NY = { confettiBurst, fireworks };
})();
