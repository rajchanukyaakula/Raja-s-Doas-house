/* Raja's Dosa House — Main SPA Orchestrator & Router (Public Site + Smart Card Only) */

import { escapeHtml, renderGableCrest, renderLogo, renderVegMark } from './brand.js';
import { apiRequest, realtime } from './api.js';
import { initViewMotion, maybePlayIntro } from './motion.js';
import {
  bindContactView,
  bindHomeView,
  bindMenuView,
  renderAboutView,
  renderContactView,
  renderHomeView,
  renderMenuView,
} from './views/public.js';
import { bindSmartCardView, renderSmartCardView } from './views/smartcard.js';
import { checkProximityWelcome, getSavedSmartCardLocal } from './geo.js';

const headerEl = document.getElementById('site-header');
const drawerEl = document.getElementById('mobile-drawer');
const mainEl = document.getElementById('main-content');
const footerEl = document.getElementById('site-footer');
const toastRoot = document.getElementById('toast-root');

const ctx = {
  config: {
    menu_categories: [],
    menu_items: [],
    parcel_charge: 5,
    discount_pct: 10,
    totalMembersCount: 0,
    settings: {
      brand_name: "Raja's Dosa House",
      established_year: 2023,
      address: 'Main Road, NH-40 Kurnool–Kadapa Highway, Allagadda, Andhra Pradesh 518543',
      hours_morning: '6:30 AM – 11:30 AM',
      hours_evening: '4:30 PM – 9:30 PM',
      seating: 'Indoor & Outdoor Seating',
      parcel_charge: 5,
    },
  },
  menuState: { category: 'all', query: '' },
  smartCardMember: null,
  toast(message, kind = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${kind === 'success' ? 'toast--success' : kind === 'error' ? 'toast--error' : ''}`;
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 4200);
  },
  navigate(path) {
    if (window.location.pathname + window.location.search === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', path);
    renderRoute({ scrollTop: true });
  },
  rerenderCurrentView() {
    renderRoute({ scrollTop: false });
  },
};

let activeMotionCleanup = null;
let activeViewCleanup = null;

function isDarkTopRoute(pathname) {
  return pathname === '/smart-card' || pathname === '/qr';
}

function renderChrome(pathname) {
  headerEl.classList.remove('is-hidden', 'site-header--sym');
  footerEl.classList.remove('is-hidden');

  const darkTop = isDarkTopRoute(pathname);
  const scrolled = window.scrollY > 36;
  headerEl.classList.toggle('is-light', !darkTop && !scrolled);
  headerEl.classList.toggle('is-scrolled', scrolled);

  const onLight = !darkTop && !scrolled;
  const navItems = [
    ['/', 'Home'],
    ['/menu', 'Menu'],
    ['/about', 'Story'],
    ['/contact', 'Visit'],
  ];

  headerEl.innerHTML = `
    <div class="nav-inner">
      <a href="/" data-nav="/" class="nav-brand-link" aria-label="Raja's Dosa House Home">
        ${renderLogo({ variant: 'nav', onLight })}
      </a>
      <nav class="nav-links" aria-label="Primary navigation">
        ${navItems.map(([href, label]) =>
          `<a href="${href}" data-nav="${href}" class="nav-link ${pathname === href ? 'is-active' : ''}">${label}</a>`
        ).join('')}
      </nav>
      <div class="nav-actions">
        <a href="/smart-card" data-nav="/smart-card" class="btn btn--turmeric btn--sm">Smart Card · 10%</a>
        <button type="button" class="mobile-menu-btn" id="mobile-menu-open" aria-label="Open menu">Menu</button>
      </div>
    </div>
  `;

  drawerEl.innerHTML = `
    <div class="mobile-drawer-head">
      ${renderLogo({ variant: 'nav' })}
      <button type="button" class="modal-close" id="mobile-menu-close" aria-label="Close menu">×</button>
    </div>
    <nav class="mobile-drawer-links" aria-label="Mobile navigation">
      ${[...navItems, ['/smart-card', 'Smart Card']].map(([href, label]) =>
        `<a href="${href}" data-nav="${href}" class="${pathname === href ? 'is-active' : ''}">${label}</a>`
      ).join('')}
    </nav>
    <div class="mobile-drawer-foot">
      <div>${renderVegMark({ onDark: true, label: 'Pure Veg · Est. 2023' })}</div>
      <a href="/qr" data-nav="/qr">Get Smart Card</a>
    </div>
  `;

  const s = ctx.config.settings;
  footerEl.className = 'site-footer';
  footerEl.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <div style="display:flex;align-items:center;gap:0.85rem;margin-bottom:0.85rem;">
            ${renderGableCrest({ stroke: '#D4AF37', size: 44 })}
            ${renderLogo({ variant: 'footer' })}
          </div>
          <p style="margin:0.85rem 0 1.25rem;color:rgba(253,248,238,0.68);font-size:0.9rem;max-width:34ch;line-height:1.6;">
            Pure vegetarian South Indian tiffins served fresh every morning and evening — ghee pongal, crisp dosas, and filter coffee in Allagadda.
          </p>
          ${renderVegMark({ onDark: true })}
        </div>
        <div class="footer-col">
          <h4>Dine &amp; Explore</h4>
          <ul>
            <li><a href="/" data-nav="/">Home</a></li>
            <li><a href="/menu" data-nav="/menu">Full Menu (78 Items)</a></li>
            <li><a href="/about" data-nav="/about">Our Story</a></li>
            <li><a href="/smart-card" data-nav="/smart-card">Smart Card</a></li>
            <li><a href="/contact" data-nav="/contact">Visit &amp; Directions</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Service Hours</h4>
          <ul style="color:rgba(253,248,238,0.72);font-size:0.88rem;">
            <li>${escapeHtml(s.hours_morning)}</li>
            <li>${escapeHtml(s.hours_evening)}</li>
            <li>${escapeHtml(s.seating)}</li>
            <li>Parcel: ₹${escapeHtml(s.parcel_charge)} extra each</li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Smart Card &amp; Maps</h4>
          <ul>
            <li><a href="/smart-card" data-nav="/smart-card">Check My Card</a></li>
            <li><a href="/qr" data-nav="/qr">Register New Card</a></li>
            <li><a href="${escapeHtml(s.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer">Google Maps Directions ↗</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} Raja’s Dosa House · Est. ${escapeHtml(s.established_year || 2023)}</span>
        <span>Allagadda · NH-40 Route to Tirumala</span>
      </div>
    </div>
  `;

  headerEl.querySelector('#mobile-menu-open')?.addEventListener('click', () => {
    drawerEl.classList.add('is-open');
    drawerEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  });
  drawerEl.querySelector('#mobile-menu-close')?.addEventListener('click', closeDrawer);
}

function closeDrawer() {
  drawerEl.classList.remove('is-open');
  drawerEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
}

function updateHeaderOnScroll() {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const darkTop = isDarkTopRoute(pathname);
  const scrolled = window.scrollY > 36;
  const wasScrolled = headerEl.classList.contains('is-scrolled');
  headerEl.classList.toggle('is-light', !darkTop && !scrolled);
  headerEl.classList.toggle('is-scrolled', scrolled);
  if (!darkTop && wasScrolled !== scrolled) {
    const brandLink = headerEl.querySelector('a.nav-brand-link');
    if (brandLink) brandLink.innerHTML = renderLogo({ variant: 'nav', onLight: !scrolled });
  }
}

async function renderRoute({ scrollTop = false } = {}) {
  closeDrawer();
  if (activeMotionCleanup) { activeMotionCleanup(); activeMotionCleanup = null; }
  if (activeViewCleanup) { activeViewCleanup(); activeViewCleanup = null; }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  renderChrome(pathname);

  let html = '';
  let enableHeroMotion = false;

  if (pathname === '/') {
    document.title = "Raja's Dosa House — Pure Vegetarian South Indian Editorial Experience";
    html = renderHomeView(ctx);
    enableHeroMotion = true;
  } else if (pathname === '/about') {
    document.title = "Our Story — Raja's Dosa House";
    html = renderAboutView(ctx);
  } else if (pathname === '/menu') {
    document.title = "The Menu — Raja's Dosa House";
    html = renderMenuView(ctx);
  } else if (pathname === '/smart-card' || pathname === '/qr') {
    document.title = "Smart Card — Raja's Dosa House";
    html = renderSmartCardView(ctx);
  } else if (pathname === '/contact') {
    document.title = "Visit Us — Raja's Dosa House";
    html = renderContactView(ctx);
  } else {
    html = renderHomeView(ctx);
    enableHeroMotion = true;
  }

  mainEl.innerHTML = html;
  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });

  if (pathname === '/') {
    activeViewCleanup = bindHomeView(mainEl, ctx);
  } else if (pathname === '/menu') {
    bindMenuView(mainEl, ctx);
  } else if (pathname === '/contact') {
    bindContactView(mainEl, ctx);
  } else if (pathname === '/smart-card' || pathname === '/qr') {
    activeViewCleanup = await bindSmartCardView(mainEl, ctx, {
      autoOpenRegister: pathname === '/qr',
      source: pathname === '/qr' ? 'qr' : 'web',
    });
  }

  activeMotionCleanup = initViewMotion(mainEl, { enableHeroMotion });
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-nav]');
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  ctx.navigate(link.getAttribute('data-nav'));
});

window.addEventListener('popstate', () => renderRoute({ scrollTop: true }));
window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });

async function boot() {
  const startPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (startPath === '/') maybePlayIntro();

  realtime.start();
  realtime.on('data.updated', (payload) => {
    if (payload.total_smart_cards != null) {
      ctx.config.totalMembersCount = payload.total_smart_cards;
    }
  });

  try {
    const cfg = await apiRequest('/api/public/config');
    ctx.config.menu_categories = cfg.menu_categories || [];
    ctx.config.menu_items = cfg.menu_items || [];
    ctx.config.parcel_charge = cfg.parcel_charge ?? 5;
    ctx.config.discount_pct = cfg.discount_pct ?? 10;
    ctx.config.settings = cfg.settings || ctx.config.settings;
    ctx.config.totalMembersCount = cfg.total_members_count ?? 0;
  } catch { /* fallback defaults */ }

  await renderRoute({ scrollTop: false });

  // Automatically welcome saved Smart Card members within 25 km of the restaurant
  if (getSavedSmartCardLocal()) {
    setTimeout(() => checkProximityWelcome(ctx, { force: false }), 1600);
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }
}

boot();
