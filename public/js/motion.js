/* Luxury Editorial Motion Engine — GPU-friendly, zero leak, reduced-motion aware */

import { renderLogo, renderOrganicFlower } from './brand.js';

const INTRO_SESSION_KEY = 'rdh_intro_seen_v1';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isTouchDevice() {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
}

/**
 * First-session cinematic brand intro sequence:
 * 1. Logo entrance (0.8s)
 * 2. DOSA smiley-bowl pop + letter stagger (0.5s)
 * 3. HOUSE lettering stagger + tagline
 * 4. Organic flower SVG expansion (1.4s)
 * 5. Mask reveal into Hero (1.0s)
 * Always provides a Skip button & skips automatically under prefers-reduced-motion.
 */
export function maybePlayIntro() {
  const overlay = document.getElementById('intro-overlay');
  if (!overlay) return;
  if (prefersReducedMotion()) return;
  try {
    if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return;
    sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch { /* ignore */ }

  overlay.hidden = false;
  overlay.setAttribute('aria-hidden', 'false');
  overlay.innerHTML = `
    <div class="intro-stage">
      ${renderOrganicFlower({ className: 'intro-flower', stroke: '#F9C91C' })}
      <div class="intro-logo-wrap">
        ${renderLogo({ variant: 'intro' })}
      </div>
      <div class="intro-tagline">100% Pure Vegetarian &nbsp;·&nbsp; Est. 2023</div>
    </div>
    <button type="button" class="intro-skip" id="intro-skip-btn">Skip Intro →</button>
  `;

  document.body.classList.add('no-scroll');

  const timers = [];
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    overlay.classList.add('is-leaving');
    document.body.classList.remove('no-scroll');
    setTimeout(() => {
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
      overlay.innerHTML = '';
      overlay.classList.remove('phase-logo', 'phase-bowl', 'phase-house', 'phase-flower', 'is-leaving');
    }, 1050);
  };

  overlay.querySelector('#intro-skip-btn')?.addEventListener('click', finish);

  // Staggered choreography matching suggested durations (kept brisk & respectful)
  timers.push(setTimeout(() => overlay.classList.add('phase-logo'), 80));
  timers.push(setTimeout(() => overlay.classList.add('phase-flower'), 260));
  timers.push(setTimeout(() => overlay.classList.add('phase-bowl'), 580));
  timers.push(setTimeout(() => overlay.classList.add('phase-house'), 960));
  timers.push(setTimeout(finish, 2350));
}

/**
 * Attaches reveal observers, scroll-linked hero scale/parallax, and desktop tilt.
 * Returns a cleanup callback invoked on route change.
 */
export function initViewMotion(rootEl, { enableHeroMotion = false } = {}) {
  const cleanups = [];
  const reduced = prefersReducedMotion();

  // 1. IntersectionObserver for editorial text & clip-path image reveals
  const revealEls = Array.from(rootEl.querySelectorAll('[data-reveal]'));
  if (reduced || typeof IntersectionObserver === 'undefined') {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  }

  // 2. Scroll-linked pinned gable-arch hero + horizontal menu-chapter glide + parallax
  if (enableHeroMotion && !reduced) {
    const archTrack = rootEl.querySelector('.arch-hero-track');
    const archFrame = rootEl.querySelector('.arch-hero-frame');
    const archImg = rootEl.querySelector('[data-hero-img]');
    const archCopy = rootEl.querySelector('[data-hero-copy]');
    const chTrack = rootEl.querySelector('.chapters-pin-track');
    const chRail = rootEl.querySelector('.chapters-rail');
    const chFill = rootEl.querySelector('.chapters-progress-fill');
    const parallaxEls = Array.from(rootEl.querySelectorAll('[data-parallax]'));
    let ticking = false;

    const update = () => {
      ticking = false;
      const vh = Math.max(window.innerHeight, 600);
      const vw = window.innerWidth;

      // A) Pinned Gable-Arch Window expanding smoothly into full-bleed breakfast canvas
      if (archTrack && archFrame) {
        const rect = archTrack.getBoundingClientRect();
        const scrollable = Math.max(1, archTrack.offsetHeight - vh);
        const p = Math.min(1, Math.max(0, -rect.top / scrollable));
        const eased = Math.pow(p, 1.25);

        const startW = Math.min(vw * 0.64, 780);
        const endW = vw + 40;
        const startH = Math.min(vh * 0.72, 620);
        const endH = vh + 40;
        const startR = Math.min(startW * 0.42, 320);
        const curW = startW + (endW - startW) * eased;
        const curH = startH + (endH - startH) * eased;
        const curR = startR * (1 - eased);

        archFrame.style.width = `${curW.toFixed(1)}px`;
        archFrame.style.height = `${curH.toFixed(1)}px`;
        archFrame.style.borderRadius = `${curR.toFixed(1)}px ${curR.toFixed(1)}px 0 0`;

        if (archImg) {
          archImg.style.transform = `scale(${(1.16 - p * 0.16).toFixed(3)})`;
        }
        if (archCopy) {
          archCopy.style.transform = `translate3d(0, ${(-p * 32).toFixed(1)}px, 0)`;
        }
        archTrack.style.setProperty('--arch-p', p.toFixed(3));
      }

      // B) Pinned horizontal glide across Raja's actual menu chapters
      if (chTrack && chRail && vw > 767) {
        const rect = chTrack.getBoundingClientRect();
        const scrollable = Math.max(1, chTrack.offsetHeight - vh);
        const p = Math.min(1, Math.max(0, -rect.top / scrollable));
        const maxShift = Math.max(0, chRail.scrollWidth - vw + vw * 0.08);
        chRail.style.transform = `translate3d(${(-p * maxShift).toFixed(1)}px, 0, 0)`;
        if (chFill) chFill.style.width = `${(p * 100).toFixed(1)}%`;
      }

      // C) Subtle vertical parallax on full-bleed highway photograph
      parallaxEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const centerDist = (rect.top + rect.height / 2 - vh / 2) / vh;
        const amt = Number(el.getAttribute('data-parallax') || 28);
        el.style.transform = `translate3d(0, ${(centerDist * amt).toFixed(1)}px, 0) scale(1.08)`;
      });
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    });
  }

  // 3. Restrained 3D desktop-only mouse tilt (disabled on touch devices & cashier)
  if (!reduced && !isTouchDevice()) {
    const tiltEls = Array.from(rootEl.querySelectorAll('[data-tilt]'));
    tiltEls.forEach((el) => {
      const strength = Number(el.getAttribute('data-tilt') || 6);
      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rx = (0.5 - py) * strength;
        const ry = (px - 0.5) * strength;
        el.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      };
      const onLeave = () => {
        el.style.transform = 'rotateX(0deg) rotateY(0deg)';
      };
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
      });
    });
  }

  return () => cleanups.forEach((fn) => fn());
}

/**
 * Smooth numerical count-up animation for Smart Card statistics & KPIs.
 */
export function animateNumber(el, target, { prefix = '', decimals = 0, duration = 600 } = {}) {
  if (!el) return;
  const end = Number(target || 0);
  if (prefersReducedMotion()) {
    el.textContent = prefix + end.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return;
  }
  const start = Number(el.dataset.numCurrent ?? 0);
  el.dataset.numCurrent = String(end);
  const startTime = performance.now();

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = start + (end - start) * eased;
    el.textContent = prefix + val.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    if (t < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}
