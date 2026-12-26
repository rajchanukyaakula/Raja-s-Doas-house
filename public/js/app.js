/* Raja's Dosa House — Main SPA Orchestrator, Router & Real-Time Controller */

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
import { bindCashierView, renderCashierView } from './views/cashier.js';
import { bindAdminView, renderAdminView } from './views/admin.js';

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
  staffUser: null,
  adminWindowDays: 30,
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

function isStaffMode(pathname) {
  return pathname === '/cashier' || pathname === '/admin';
}

function renderChrome(pathname) {
  if (isStaffMode(pathname)) {
    headerEl.classList.add('is-hidden');
    footerEl.classList.add('is-hidden');
    document.body.classList.toggle('mode-cashier', pathname === '/cashier');
    document.body.classList.toggle('mode-admin', pathname === '/admin');
    return;
  }

  document.body.classList.remove('mode-cashier', 'mode-admin');
  headerEl.classList.remove('is-hidden');
  footerEl.classList.remove('is-hidden');

  const darkTop = isDarkTopRoute(pathname);
  const scrolled = window.scrollY > 36;
  headerEl.classList.remove('site-header--sym');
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
        <a href="/cashier" data-nav="/cashier" class="nav-staff-link">Cashier</a>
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
      <div style="display:flex;gap:1rem;">
        <a href="/cashier" data-nav="/cashier">Cashier</a>
        <a href="/admin" data-nav="/admin">Admin</a>
      </div>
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
            Two daily batches of pure vegetarian South Indian tiffins — dawn ghee pongal, crisp iron-tawa dosas, and brass-cup filter coffee in Allagadda.
          </p>
          ${renderVegMark({ onDark: true })}
        </div>
        <div class="footer-col">
          <h4>Dine & Explore</h4>
          <ul>
            <li><a href="/" data-nav="/">Home</a></li>
            <li><a href="/menu" data-nav="/menu">Full Menu (78 Items)</a></li>
            <li><a href="/about" data-nav="/about">Our Story</a></li>
            <li><a href="/smart-card" data-nav="/smart-card">Digital Smart Card</a></li>
            <li><a href="/contact" data-nav="/contact">Visit & Directions</a></li>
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
          <h4>Counter & QR</h4>
          <ul>
            <li><a href="/qr" data-nav="/qr">QR Smart Card Entry</a></li>
            <li><a href="/cashier" data-nav="/cashier">Cashier Companion POS</a></li>
            <li><a href="/admin" data-nav="/admin">Admin Analytics</a></li>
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
  if (isStaffMode(pathname)) return;
  const darkTop = isDarkTopRoute(pathname);
  const scrolled = window.scrollY > 36;
  const wasScrolled = headerEl.classList.contains('is-scrolled');
  headerEl.classList.toggle('is-light', !darkTop && !scrolled);
  headerEl.classList.toggle('is-scrolled', scrolled);
  // Swap logo contrast only when transitioning across threshold on light-top pages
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
    document.title = "Digital Smart Card — Raja's Dosa House";
    html = renderSmartCardView(ctx);
  } else if (pathname === '/contact') {
    document.title = "Visit Us — Raja's Dosa House";
    html = renderContactView(ctx);
  } else if (pathname === '/cashier') {
    document.title = "Cashier POS — Raja's Dosa House";
    html = renderCashierView(ctx);
  } else if (pathname === '/admin') {
    document.title = "Admin Analytics — Raja's Dosa House";
    html = renderAdminView(ctx);
  } else {
    html = renderHomeView(ctx);
    enableHeroMotion = true;
  }

  mainEl.innerHTML = html;
  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });

  // Bind route-specific controllers
  if (pathname === '/') {
    bindHomeView(mainEl, ctx);
  } else if (pathname === '/menu') {
    bindMenuView(mainEl, ctx);
  } else if (pathname === '/contact') {
    bindContactView(mainEl, ctx);
  } else if (pathname === '/smart-card' || pathname === '/qr') {
    activeViewCleanup = await bindSmartCardView(mainEl, ctx, {
      autoOpenRegister: pathname === '/qr',
      source: pathname === '/qr' ? 'qr' : 'web',
    });
  } else if (pathname === '/cashier') {
    activeViewCleanup = bindCashierView(mainEl, ctx);
  } else if (pathname === '/admin') {
    activeViewCleanup = bindAdminView(mainEl, ctx);
  }

  // Activate motion engine ONLY on public editorial routes (never on Cashier POS)
  if (!isStaffMode(pathname)) {
    activeMotionCleanup = initViewMotion(mainEl, { enableHeroMotion });
  }
}

// Intercept SPA links cleanly
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-nav]');
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  ctx.navigate(link.getAttribute('data-nav'));
});

window.addEventListener('popstate', () => renderRoute({ scrollTop: true }));
window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });

// Boot sequence
async function boot() {
  // Play organic logo intro on first visit to homepage
  const startPath = window.location.pathname.replace(/\/+$/, '') || '/';
  if (startPath === '/') maybePlayIntro();

  // Start real-time SSE connection immediately
  realtime.start();

  // Keep config & member count live globally
  realtime.on('member.created', (payload) => {
    if (payload.kpis?.total_smart_cards != null) {
      ctx.config.totalMembersCount = payload.kpis.total_smart_cards;
    }
  });
  realtime.on('settings.updated', (payload) => {
    if (payload.settings) ctx.config.settings = payload.settings;
  });

  // Load real config + auth session in parallel before first view render
  const [cfgRes, authRes] = await Promise.allSettled([
    apiRequest('/api/public/config'),
    apiRequest('/api/auth/me'),
  ]);

  if (cfgRes.status === 'fulfilled') {
    ctx.config.menu_categories = cfgRes.value.menu_categories || [];
    ctx.config.menu_items = cfgRes.value.menu_items || [];
    ctx.config.parcel_charge = cfgRes.value.parcel_charge ?? 5;
    ctx.config.discount_pct = cfgRes.value.discount_pct ?? 10;
    ctx.config.settings = cfgRes.value.settings || ctx.config.settings;
    ctx.config.totalMembersCount = cfgRes.value.total_members_count ?? 0;
  }
  if (authRes.status === 'fulfilled' && authRes.value.user) {
    ctx.staffUser = authRes.value.user;
  }

  await renderRoute({ scrollTop: false });

  // Register PWA service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }
}

boot();
