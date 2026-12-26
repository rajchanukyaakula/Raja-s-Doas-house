/* Public Editorial Views: Original Raja's Dosa House Homepage, About, Menu Magazine, Contact */

import {
  escapeHtml,
  inr,
  renderArrowLink,
  renderGableCrest,
  renderLogo,
  renderOrganicFlower,
  renderVegMark,
} from '../brand.js';
import { apiRequest } from '../api.js';
import { generateQrSvg } from '../qr.js';

const SIGNATURE_TRIO = [
  {
    idx: '01',
    name: 'Pure Ghee Pongal',
    price: '₹70',
    timing: 'Morning Only · Limited Batch',
    tag: 'The #1 House Craze',
    desc: 'Slow-simmered short-grain rice and moong dal crowned with pooling desi ghee, toasted whole cashews, cracked pepper, and fragrant curry leaves. Add a crisp medu vada for ₹90.',
    image: '/images/ghee-pongal.jpg',
    cat: 'pongal',
  },
  {
    idx: '02',
    name: 'Ghee Kaju Podi Dosa',
    price: '₹190',
    timing: 'All Day · Cast-Iron Roast',
    tag: 'Signature Icon',
    desc: 'A lacy golden crepe seared with stone-ground fiery terracotta podi, generous pure ghee, and golden roasted cashew halves — served with three fresh house chutneys and sambar.',
    image: '/images/ghee-kaju-podi.jpg',
    cat: 'dosas',
  },
  {
    idx: '03',
    name: 'Sambar Idly Vada',
    price: '₹80',
    timing: 'Morning Only · Classic Combo',
    tag: 'Breakfast Ritual',
    desc: 'Two feather-soft steamed rice idlis paired with one crackling medu vada, generously soaked in steaming amber drumstick sambar and finished with warm ghee.',
    image: '/images/sambar-idly-vada.jpg',
    cat: 'idly-vada',
  },
];

const MENU_CHAPTERS = [
  {
    num: '01',
    title: 'Pure Ghee Pongal',
    range: '₹70 – ₹90',
    timing: 'Morning Only',
    desc: 'Focused sunrise batches of silky rice-dal Pongal enriched with ghee, cashews, and black pepper.',
    image: '/images/ghee-pongal.jpg',
    cat: 'pongal',
  },
  {
    num: '02',
    title: 'Signature & Cut Dosas',
    range: '₹60 – ₹190',
    timing: 'All Day',
    desc: 'From classic Plain and Masala Roast to fiery Ghee Kaju Podi, Cheese, Paneer, and street-style Cut Dosas.',
    image: '/images/ghee-kaju-podi.jpg',
    cat: 'dosas',
  },
  {
    num: '03',
    title: 'Ravva & Pesarattu',
    range: '₹80 – ₹160',
    timing: 'All Day',
    desc: 'Crisp green-gram Andhra pesarattu and lacy golden onion ravva dosa fresh off cast iron.',
    image: '/images/ravva-pesarattu.jpg',
    cat: 'dosas',
  },
  {
    num: '04',
    title: 'Idly, Vada & Sambar',
    range: '₹20 – ₹90',
    timing: 'Morning & All Day',
    desc: 'Steamed rice idlis, crackling medu vadas, and comforting amber sambar pairings made daily.',
    image: '/images/sambar-idly-vada.jpg',
    cat: 'idly-vada',
  },
  {
    num: '05',
    title: 'Mini Tiffin Platter',
    range: '₹180 · Special',
    timing: 'Morning Only',
    desc: 'One dosa, one idly, one vada, pure ghee pongal, and one poori served with chutneys and sambar.',
    image: '/images/mini-tiffin.jpg',
    cat: 'tiffin-specials',
  },
  {
    num: '06',
    title: 'Filter Coffee',
    range: '₹10 – ₹20',
    timing: 'All Day',
    desc: 'Velvety brass-davara filter coffee, strong single tea, and warm badam milk.',
    image: '/images/filter-coffee.jpg',
    cat: 'tea-coffee',
  },
  {
    num: '07',
    title: 'Cool Drinks',
    range: '₹20 – ₹40',
    timing: 'All Day',
    desc: 'Chilled spiced buttermilk (majjiga), cool saffron badam milk, and highway refreshments.',
    image: '/images/cool-drinks.jpg',
    cat: 'cool-drinks',
  },
];

function getRatingMeta(settings) {
  if (settings?.google_rating && settings?.google_review_count) {
    return {
      source: 'Google Reviews',
      value: Number(settings.google_rating).toFixed(1),
      count: `${Number(settings.google_review_count).toLocaleString('en-IN')}+ verified reviews`,
      verified: true,
    };
  }
  return {
    source: `${settings?.external_rating_source || 'Justdial'} Listing`,
    value: Number(settings?.external_rating_value || 4.0).toFixed(1),
    count: `${Number(settings?.external_rating_count || 410).toLocaleString('en-IN')}+ public ratings`,
    verified: false,
  };
}

export function renderHomeView(ctx) {
  const { settings, totalMembersCount } = ctx.config;
  const rating = getRatingMeta(settings);
  const firstDish = SIGNATURE_TRIO[0];

  return `
    <div class="page-view">
      <!-- ==================== 1. ORIGINAL PINNED GABLE-ARCH HERO ==================== -->
      <section class="arch-hero-track" aria-label="Raja's Dosa House Hero">
        <div class="arch-hero-sticky">
          <div class="arch-hero-meta-tl">
            ${renderVegMark({ label: '100% Pure Vegetarian' })}
          </div>
          <div class="arch-hero-meta-tr">
            <span class="eyebrow">Est. ${escapeHtml(settings.established_year || 2023)} · Allagadda</span>
          </div>

          <div class="arch-hero-frame">
            <img src="/images/hero-dosa.jpg" alt="Crisp golden South Indian ghee roast dosa plated with house chutneys and steaming sambar" data-hero-img />
            <div class="arch-hero-scrim" aria-hidden="true"></div>
          </div>

          <div class="arch-hero-copy" data-hero-copy>
            <div class="arch-hero-kicker">NH-40 · Morning &amp; Evening Tiffins</div>
            <h1 class="arch-hero-title">
              Morning Ghee.<br/>
              <em>Cast-Iron</em> Craft.
            </h1>
            <p class="arch-hero-sub">
              Pure vegetarian South Indian tiffins served fresh every morning and evening — from ghee pongal to crisp hot dosas.
            </p>
            <div class="arch-hero-actions">
              <a href="/menu" data-nav="/menu" class="btn btn--turmeric btn--sm">Explore Menu</a>
              <a href="/smart-card" data-nav="/smart-card" class="btn btn--outline-light btn--sm" style="background:rgba(42,13,13,0.45);backdrop-filter:blur(4px);">10% Smart Card</a>
            </div>
          </div>

          <div class="arch-scroll-hint" aria-hidden="true">
            <span>Scroll</span>
            <span class="arch-scroll-bar"></span>
          </div>
        </div>
      </section>

      <!-- ==================== 2. HOUSE MANIFESTO & EDITORIAL COMPOSITION ==================== -->
      <section class="rdh-manifesto">
        ${renderGableCrest({ className: 'rdh-manifesto-crest', stroke: '#D4AF37' })}
        <div class="container">
          <div class="rdh-manifesto-grid">
            <div data-reveal>
              <div class="eyebrow">01 · The House Standard</div>
              <h2 class="rdh-manifesto-title">
                Fresh Tiffins,<br/>
                <em>Served With Warmth.</em>
              </h2>
              <p class="lead-copy" style="max-width:44ch;margin-top:1.4rem;">
                Every morning and evening at Raja’s Dosa House in Allagadda, we prepare pure vegetarian South Indian tiffins from naturally fermented batter, pure desi ghee, house-roasted podi, and fresh chutneys.
              </p>

              <div class="pull-stat-row">
                <div class="pull-stat">
                  <strong>78</strong>
                  <span>Crafted Plates &amp; Brews</span>
                </div>
                <div class="pull-stat">
                  <strong>10%</strong>
                  <span>Smart Card Privilege</span>
                </div>
                <div class="pull-stat">
                  <strong>${escapeHtml(rating.value)}★</strong>
                  <span>${escapeHtml(rating.source)}</span>
                </div>
              </div>

              <div style="margin-top:2rem;">
                ${renderArrowLink({ href: '/about', label: 'Read the full story' })}
              </div>
            </div>

            <div class="rdh-overlap-stack" data-reveal="clip" data-delay="1">
              <div class="rdh-overlap-primary">
                <img src="/images/ghee-kaju-podi.jpg" alt="Ghee Kaju Podi Dosa roasted crisp with spiced terracotta podi and whole cashews" loading="lazy" />
              </div>
              <div class="rdh-overlap-secondary">
                <img src="/images/ghee-pongal.jpg" alt="Pure Ghee Pongal with cashews in brass bowl" loading="lazy" />
              </div>
              <div class="rdh-edition-stamp">
                <strong>EST. 2023</strong>
                <span>Allagadda · Pure Veg</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 3. SCROLL-DRIVEN "ON THE HOT TAWA" TRIO ==================== -->
      <section class="rdh-trio-track" aria-label="Three plates that define the morning">
        <div class="rdh-trio-sticky">
          <div class="container">
            <div class="rdh-trio-header">
              <div>
                <div class="eyebrow">02 · On The Hot Tawa</div>
                <h2 class="display-lg" style="margin-top:0.65rem;">
                  Three plates that define <em>the morning.</em>
                </h2>
              </div>
              <div class="rdh-trio-tabs" role="tablist" aria-label="Signature dishes">
                ${SIGNATURE_TRIO.map((d, i) => `
                  <button type="button" role="tab" aria-selected="${i === 0}" data-trio-idx="${i}"
                          class="rdh-trio-tab ${i === 0 ? 'is-active' : ''}">
                    <span class="tabular">${d.idx}</span> ${escapeHtml(d.name)}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="rdh-trio-stage" id="trio-stage" data-trio-data='${escapeHtml(JSON.stringify(SIGNATURE_TRIO))}'>
              <div class="rdh-trio-arch-photo">
                ${SIGNATURE_TRIO.map((d, i) => `
                  <img class="rdh-trio-img-layer ${i === 0 ? 'is-active' : ''}" data-trio-img="${i}"
                       src="${escapeHtml(d.image)}" alt="${escapeHtml(d.name)}" />
                `).join('')}
              </div>
              <div class="rdh-trio-copy" id="trio-copy">
                <div class="eyebrow" style="color:var(--terracotta);" id="trio-tag">${escapeHtml(firstDish.tag)}</div>
                <h3 class="rdh-trio-name" id="trio-name">${escapeHtml(firstDish.name)}</h3>
                <div class="rdh-trio-meta">
                  <strong class="tabular" id="trio-price">${escapeHtml(firstDish.price)}</strong>
                  <span id="trio-timing">${escapeHtml(firstDish.timing)}</span>
                </div>
                <p class="lead-copy" id="trio-desc" style="max-width:44ch;">${escapeHtml(firstDish.desc)}</p>
                <div style="margin-top:2rem;">
                  ${renderArrowLink({ href: '/menu', label: 'Explore full 78-item menu' })}
                </div>
                <div class="rdh-trio-progress" aria-hidden="true">
                  <span class="tabular" id="trio-step-num">01 / 03</span>
                  <div class="rdh-trio-progress-bar"><div class="rdh-trio-progress-fill" id="trio-progress-fill"></div></div>
                  <span class="rdh-trio-scroll-label">Scroll to switch</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 4. FULL-BLEED NH-40 TIRUMALA HIGHWAY BAND ==================== -->
      <section class="rdh-highway-band">
        <img src="/images/tirumala-highway.jpg" alt="Early morning sunrise along the NH-40 highway towards Tirumala" class="rdh-highway-bg" data-parallax="34" loading="lazy" />
        <div class="rdh-highway-shade" aria-hidden="true"></div>
        <div class="container rdh-highway-inner">
          <div class="rdh-highway-panel" data-reveal>
            <div class="eyebrow eyebrow--turmeric">03 · Stop #01 on NH-40</div>
            <h2 class="display-md" style="color:var(--ivory);margin:0.75rem 0 1rem;">
              Hyderabad to Tirupati.<br/><em>Pause before sunrise.</em>
            </h2>
            <p style="color:rgba(253,248,238,0.8);font-size:0.96rem;line-height:1.68;margin:0 0 1.5rem;">
              Located cleanly along the Kurnool–Kadapa highway in Allagadda — offering hygienic pure-vegetarian morning tiffins, limited fresh batches, and both indoor and breezy outdoor family seating.
            </p>
            <div class="rdh-highway-facts">
              <span>Indoor &amp; Outdoor Seating</span>
              <span>Morning 6:30–11:30</span>
              <span>Evening 4:30–9:30</span>
              <span>Parcel +₹${escapeHtml(settings.parcel_charge)}</span>
            </div>
            <div style="margin-top:1.75rem;display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center;">
              <a href="${escapeHtml(settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer" class="rdh-link-arrow rdh-link-arrow--dark">
                <span class="rdh-link-text">Open in Google Maps</span>
                <span class="rdh-link-glyph" aria-hidden="true">↗</span>
              </a>
              ${renderArrowLink({ href: '/contact', label: 'Hours & address', onDark: true })}
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 5. PINNED HORIZONTAL MENU CHAPTERS ==================== -->
      <section aria-label="Menu chapters">
        <div class="chapters-intro">
          <div class="container" style="display:flex;justify-content:space-between;align-items:flex-end;gap:1.5rem;flex-wrap:wrap;">
            <div>
              <div class="eyebrow eyebrow--turmeric">04 · Seventy-Eight Plates</div>
              <h2 class="display-lg" style="color:var(--ivory);margin-top:0.65rem;">
                Browse by <em>chapter.</em>
              </h2>
            </div>
            <p style="color:rgba(253,248,238,0.72);max-width:38ch;margin:0;font-size:0.94rem;">
              Scroll down to glide sideways across every corner of our board — from dawn Pongal to late-evening parota and filter coffee.
            </p>
          </div>
        </div>

        <div class="chapters-pin-track">
          <div class="chapters-sticky">
            <div class="chapters-rail">
              ${MENU_CHAPTERS.map((ch) => `
                <article class="chapter-card">
                  <div class="chapter-photo">
                    <img src="${escapeHtml(ch.image)}" alt="${escapeHtml(ch.title)}" loading="lazy" />
                  </div>
                  <div class="chapter-body">
                    <div class="chapter-meta">
                      <span class="tabular" style="color:var(--turmeric);font-weight:700;">${ch.num}</span>
                      <span>${escapeHtml(ch.timing)}</span>
                    </div>
                    <h3>${escapeHtml(ch.title)}</h3>
                    <div class="chapter-range tabular">${escapeHtml(ch.range)}</div>
                    <p>${escapeHtml(ch.desc)}</p>
                    <a href="/menu" data-nav="/menu" class="rdh-link-arrow rdh-link-arrow--dark" data-jump-cat="${escapeHtml(ch.cat)}">
                      <span class="rdh-link-text">Open in menu</span>
                      <span class="rdh-link-glyph" aria-hidden="true">→</span>
                    </a>
                  </div>
                </article>
              `).join('')}
            </div>

            <div class="chapters-progress">
              <span>01 · Pongal</span>
              <div class="chapters-progress-bar"><div class="chapters-progress-fill"></div></div>
              <span>07 · Cool Drinks</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 6. REAL-TIME SMART CARD MEMBERSHIP CLUB ==================== -->
      <section class="rdh-club-band">
        ${renderOrganicFlower({ className: 'rdh-club-watermark', stroke: '#D4AF37' })}
        <div class="container rdh-club-grid">
          <div data-reveal>
            <div class="eyebrow eyebrow--turmeric">05 · Real-Time Smart Card</div>
            <h2 class="display-lg" style="color:var(--ivory);margin:0.75rem 0 1.2rem;">
              One card.<br/><em>10% off every bill.</em>
            </h2>
            <p class="lead-copy" style="color:rgba(253,248,238,0.78);max-width:44ch;">
              Register in 15 seconds for your personal RDH-XXXX digital Smart Card, or enter your 10-digit mobile number anytime to view your card and total visits.
            </p>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:1.5rem;margin-top:2rem;">
              <a href="/smart-card" data-nav="/smart-card" class="btn btn--turmeric btn--lg">Claim Free Smart Card</a>
              <span style="font-size:0.72rem;letter-spacing:0.18em;text-transform:uppercase;color:var(--brass);" class="tabular">${escapeHtml(totalMembersCount)} Active Members</span>
            </div>
          </div>

          <div class="physical-card-wrap" data-reveal data-delay="1">
            <article class="physical-card" data-tilt="7" aria-label="Raja's Dosa House Smart Card preview">
              <div class="physical-card-shine" aria-hidden="true"></div>
              ${renderOrganicFlower({ className: 'physical-card-pattern', stroke: '#D4AF37' })}
              <div class="pc-top">
                <div>
                  ${renderLogo({ variant: 'card' })}
                  <div style="margin-top:0.3rem;font-size:0.58rem;letter-spacing:0.2em;text-transform:uppercase;color:rgba(253,248,238,0.62);">Digital Smart Card</div>
                </div>
                <div class="pc-badge-10">10% OFF</div>
              </div>
              <div class="pc-middle">
                <div class="pc-label">Membership ID</div>
                <div class="pc-code tabular">RDH-XXXX</div>
              </div>
              <div class="pc-bottom">
                <div>
                  <div class="pc-label">Member Name</div>
                  <div class="pc-name">Your Name Here</div>
                </div>
                <div style="text-align:right;">
                  ${renderVegMark({ onDark: true, label: 'Pure Veg' })}
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- ==================== 7. RATINGS & FINAL INVITATION ==================== -->
      <section class="rdh-closing-band">
        <div class="container rdh-closing-grid" data-reveal>
          <div class="rdh-rating-card">
            <div class="eyebrow">${escapeHtml(rating.source)}</div>
            <div class="rdh-rating-num tabular">${escapeHtml(rating.value)}<span>/5</span></div>
            <div style="font-size:0.86rem;color:var(--muted);">${escapeHtml(rating.count)}</div>
            <div style="font-size:0.74rem;color:var(--muted);margin-top:0.5rem;">
              ${rating.verified ? 'Verified Google Business rating.' : 'Public Justdial listing figure shown.'}
            </div>
          </div>

          <div>
            <div class="eyebrow" style="margin-bottom:0.75rem;">Visit Us Today</div>
            <h2 class="display-lg" style="margin-bottom:1.15rem;">
              Your next breakfast table <em>is waiting.</em>
            </h2>
            <p class="lead-copy" style="max-width:46ch;margin-bottom:2rem;">
              ${escapeHtml(settings.hours_morning)} &nbsp;·&nbsp; ${escapeHtml(settings.hours_evening)}<br/>
              <a href="${escapeHtml(settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:var(--obsidian);">${escapeHtml(settings.address)}</a>
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:1rem;">
              <a href="/menu" data-nav="/menu" class="btn btn--maroon btn--lg">Explore Full Menu</a>
              <a href="${escapeHtml(settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer" class="btn btn--turmeric btn--lg">Get Directions ↗</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindHomeView(root, ctx) {
  // Scroll-driven Signature Trio (clicking a tab also scrolls smoothly to that plate!)
  const track = root.querySelector('.rdh-trio-track');
  const tabs = Array.from(root.querySelectorAll('[data-trio-idx]'));
  const imgLayers = Array.from(root.querySelectorAll('[data-trio-img]'));
  const tag = root.querySelector('#trio-tag');
  const name = root.querySelector('#trio-name');
  const price = root.querySelector('#trio-price');
  const timing = root.querySelector('#trio-timing');
  const desc = root.querySelector('#trio-desc');
  const copy = root.querySelector('#trio-copy');
  const stepNum = root.querySelector('#trio-step-num');
  const fill = root.querySelector('#trio-progress-fill');

  let currentIdx = 0;
  const applyDish = (i) => {
    const dish = SIGNATURE_TRIO[i];
    if (!dish) return;
    currentIdx = i;
    tabs.forEach((t, ti) => {
      const active = ti === i;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    imgLayers.forEach((img, ii) => img.classList.toggle('is-active', ii === i));
    if (stepNum) stepNum.textContent = `${dish.idx} / 0${SIGNATURE_TRIO.length}`;
    if (copy) {
      copy.classList.add('is-swapping');
      setTimeout(() => {
        if (tag) tag.textContent = dish.tag;
        if (name) name.textContent = dish.name;
        if (price) price.textContent = dish.price;
        if (timing) timing.textContent = dish.timing;
        if (desc) desc.textContent = dish.desc;
        copy.classList.remove('is-swapping');
      }, 150);
    }
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.trioIdx);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (track && window.innerWidth > 767 && !reduced) {
        const vh = Math.max(window.innerHeight, 600);
        const trackTop = track.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(1, track.offsetHeight - vh);
        const targetProgress = (i + 0.35) / SIGNATURE_TRIO.length;
        window.scrollTo({ top: trackTop + scrollable * targetProgress, behavior: 'smooth' });
      } else {
        applyDish(i);
      }
    });
  });

  let trioCleanup = () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (track && !reduced) {
    let ticking = false;
    const onScroll = () => {
      if (ticking || window.innerWidth <= 767) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const vh = Math.max(window.innerHeight, 600);
        const rect = track.getBoundingClientRect();
        const scrollable = Math.max(1, track.offsetHeight - vh);
        const p = Math.min(1, Math.max(0, -rect.top / scrollable));
        if (fill) fill.style.width = `${(p * 100).toFixed(1)}%`;
        const idx = Math.min(SIGNATURE_TRIO.length - 1, Math.floor(p * SIGNATURE_TRIO.length));
        if (idx !== currentIdx) applyDish(idx);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    trioCleanup = () => window.removeEventListener('scroll', onScroll);
  }

  // Pre-filter menu category when clicking a chapter card
  root.querySelectorAll('[data-jump-cat]').forEach((link) => {
    link.addEventListener('click', () => {
      ctx.menuState.category = link.dataset.jumpCat || 'all';
    });
  });

  return trioCleanup;
}

export function renderAboutView(ctx) {
  const { settings } = ctx.config;
  return `
    <div class="page-view">
      <section class="page-hero-editorial">
        <div class="container">
          <div class="eyebrow">Our Heritage · Est. ${escapeHtml(settings.established_year || 2023)}</div>
          <h1 class="display-xl" style="margin-top:0.75rem;">
            THE <span class="editorial-italic">STORY.</span>
          </h1>
          <p class="lead-copy" style="max-width:52ch;margin-top:1.5rem;">
            A focused, pure vegetarian South Indian dining house shaped by morning devotion, honest ingredients, and Andhra hospitality.
          </p>
        </div>
      </section>

      <section class="section section--ivory">
        <div class="container editorial-intro-grid">
          <div data-reveal="clip">
            <div class="editorial-photo-wrap editorial-photo-wrap--tall">
              <img src="/images/sambar-idly-vada.jpg" alt="Sambar Idly Vada prepared fresh daily" loading="lazy" />
            </div>
          </div>
          <div data-reveal data-delay="1">
            <div class="eyebrow">Philosophy</div>
            <h2 class="display-md" style="margin:0.75rem 0 1.25rem;">Pure vegetarian craft, never hurried.</h2>
            <p class="lead-copy">
              Founded in 2023 in Allagadda, Raja’s Dosa House began with a quiet belief: everyday tiffins deserve the same pride as fine dining. Our batter ferments naturally overnight, our gun-powder podi is blended with roasted spices, and every morning batch of Pure Ghee Pongal is prepared in limited quantities so the final bowl tastes as vibrant as the first.
            </p>
            <div class="pull-stat-row">
              <div class="pull-stat"><strong>100%</strong><span>Pure Veg</span></div>
              <div class="pull-stat"><strong>78</strong><span>Dishes & Brews</span></div>
              <div class="pull-stat"><strong>10%</strong><span>Member Savings</span></div>
            </div>
            <div style="margin-top:2.25rem;display:flex;gap:1rem;flex-wrap:wrap;">
              <a href="/menu" data-nav="/menu" class="btn btn--maroon">Explore Menu</a>
              <a href="/smart-card" data-nav="/smart-card" class="btn btn--turmeric">Join Smart Card</a>
            </div>
          </div>
        </div>
      </section>

      <section class="section section--maroon">
        <div class="container">
          <div class="section-header-split" data-reveal>
            <div>
              <div class="eyebrow eyebrow--turmeric">The Space & Journey</div>
              <h2 class="display-lg" style="margin-top:0.75rem;color:var(--ivory);">Built for families & <span class="editorial-italic" style="color:var(--turmeric);">highway pilgrims.</span></h2>
            </div>
            <p class="lead-copy" style="color:rgba(253,248,238,0.78);">
              Whether you live around the corner or are driving from Hyderabad towards Tirumala before dawn, you will always find indoor and outdoor seating, spotless kitchens, and warm plates ready on arrival.
            </p>
          </div>
          <div class="tirumala-hero-frame" data-reveal="clip">
            <img src="/images/tirumala-highway.jpg" alt="NH-40 highway route towards Tirumala" loading="lazy" />
          </div>
        </div>
      </section>
    </div>
  `;
}

export function renderMenuView(ctx) {
  const { menu_categories: cats, menu_items: items, parcel_charge: parcel } = ctx.config;
  const activeCat = ctx.menuState.category || 'all';
  const query = ctx.menuState.query || '';

  return `
    <div class="page-view">
      <section class="page-hero-editorial">
        <div class="container">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:1.5rem;">
            <div>
              <div style="display:flex;gap:1rem;align-items:center;margin-bottom:0.85rem;flex-wrap:wrap;">
                <span class="eyebrow">Seasonal Editorial Edition</span>
                ${renderVegMark()}
              </div>
              <h1 class="display-xl">THE <span class="editorial-italic">MENU.</span></h1>
            </div>
            <p class="lead-copy" style="max-width:42ch;">
              All 77 numbered classics from our house board plus the grand Mini Tiffin platter — roasted fresh on seasoned iron tawas every morning and evening.
            </p>
          </div>
        </div>
      </section>

      <div class="menu-toolbar">
        <div class="container menu-toolbar-inner">
          <div class="menu-tabs" role="tablist" aria-label="Menu categories">
            ${cats.map((c) => `
              <button type="button" role="tab" aria-selected="${activeCat === c.id}" data-menu-cat="${escapeHtml(c.id)}"
                class="menu-tab ${activeCat === c.id ? 'is-active' : ''}">${escapeHtml(c.label)}</button>
            `).join('')}
          </div>
          <label class="menu-search">
            <span class="sr-only">Search menu items</span>
            <input type="search" id="menu-search-input" placeholder="Search Pongal, Dosa, Coffee..." value="${escapeHtml(query)}" />
          </label>
        </div>
      </div>

      <section class="section section--ivory" style="padding-top:clamp(2.5rem,5vw,4rem);">
        <div class="container" id="menu-stage">
          ${renderMenuStageMarkup(cats, items, activeCat, query)}
          <div class="parcel-banner">
            <div>
              <strong style="font-family:var(--font-display);font-size:1.2rem;font-weight:400;">Parcel Packaging Notice</strong>
              <div style="font-size:0.86rem;color:rgba(253,248,238,0.78);margin-top:0.2rem;">₹${escapeHtml(parcel)}/- extra for each parcel · Show your Digital Smart Card at billing for 10% OFF.</div>
            </div>
            <a href="/smart-card" data-nav="/smart-card" class="btn btn--turmeric btn--sm">Get Smart Card</a>
          </div>
        </div>
      </section>
    </div>
  `;
}

function renderMenuStageMarkup(cats, items, activeCat, query) {
  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchCat = activeCat === 'all' || item.category === activeCat;
    const matchQ = !q || item.name.toLowerCase().includes(q) || (item.subtitle || '').toLowerCase().includes(q) || String(item.num) === q;
    return matchCat && matchQ;
  });

  // Featured magazine spreads for items with editorial copy & photo (only when not mid-search or matching)
  const featuredList = q
    ? []
    : (activeCat === 'all'
        ? items.filter((i) => i.featured && [48, 12, 40].includes(i.num))
        : filtered.filter((i) => i.featured));

  const featuredHtml = featuredList.length ? `
    <div style="margin-bottom:2rem;">
      ${featuredList.map((item, idx) => `
        <article class="spread ${idx % 2 === 1 ? 'spread--reverse' : ''}">
          <div class="spread-media">
            <div class="editorial-photo-wrap">
              <img src="${escapeHtml(item.image || '/images/hero-dosa.jpg')}" alt="${escapeHtml(item.name)}" loading="lazy" />
            </div>
          </div>
          <div class="spread-copy">
            <div class="spread-index">No. ${escapeHtml(item.code_label || item.num)} · Featured Plate</div>
            <span class="meta-pill ${item.timing === 'morning' ? 'meta-pill--morning' : 'meta-pill--turmeric'}">${escapeHtml(item.badge || 'Signature')}</span>
            <h2 class="spread-title">${escapeHtml(item.name)}</h2>
            <p class="lead-copy">${escapeHtml(item.editorial_note || '')}</p>
            <div class="spread-price-row">
              <span class="spread-price tabular">${inr(item.price)}</span>
              <span class="spread-note">${item.timing === 'morning' ? 'Morning Only' : item.timing === 'evening' ? 'Evening Only' : 'Morning & Evening'}</span>
            </div>
          </div>
        </article>
      `).join('')}
    </div>
  ` : '';

  const groupCats = activeCat === 'all'
    ? cats.filter((c) => c.id !== 'all')
    : cats.filter((c) => c.id === activeCat);

  const ledgerHtml = groupCats.map((cat) => {
    const groupItems = filtered.filter((i) => i.category === cat.id);
    if (!groupItems.length) return '';
    return `
      <div class="menu-ledger-group">
        <div class="menu-ledger-heading">
          <h2>${escapeHtml(cat.label)}</h2>
          <span class="eyebrow">${groupItems.length} ${groupItems.length === 1 ? 'item' : 'items'}</span>
        </div>
        <div class="menu-ledger-grid">
          ${groupItems.map((item) => `
            <div class="menu-row">
              <span class="menu-row-num tabular">${escapeHtml(item.code_label || String(item.num).padStart(2, '0'))}</span>
              <div>
                <div class="menu-row-name">${escapeHtml(item.name)}</div>
                ${(item.timing !== 'all' || item.subtitle || item.price_note) ? `
                  <div class="menu-row-sub">
                    ${item.timing === 'morning' ? '<span class="meta-pill meta-pill--morning" style="padding:0.18rem 0.55rem;font-size:0.62rem;">Morning Only</span>' : ''}
                    ${item.timing === 'evening' ? '<span class="meta-pill meta-pill--evening" style="padding:0.18rem 0.55rem;font-size:0.62rem;">Evening Only</span>' : ''}
                    ${item.subtitle ? `<span>${escapeHtml(item.subtitle)}</span>` : ''}
                    ${item.price_note ? `<span title="${escapeHtml(item.price_note)}" style="color:var(--terracotta);">*Price pending confirmation</span>` : ''}
                  </div>
                ` : ''}
              </div>
              <div class="menu-row-price tabular">${inr(item.price)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  if (!filtered.length) {
    return `<div class="menu-stage-enter" style="padding:4rem 1rem;text-align:center;">
      <p class="lead-copy">No dishes matched “${escapeHtml(query)}”.</p>
    </div>`;
  }

  return `<div class="menu-stage-enter">${featuredHtml}${ledgerHtml}</div>`;
}

export function bindMenuView(root, ctx) {
  const stage = root.querySelector('#menu-stage');
  const searchInput = root.querySelector('#menu-search-input');
  const tabs = Array.from(root.querySelectorAll('[data-menu-cat]'));

  const rerenderStage = () => {
    const parcelBanner = stage.querySelector('.parcel-banner');
    const markup = renderMenuStageMarkup(ctx.config.menu_categories, ctx.config.menu_items, ctx.menuState.category, ctx.menuState.query);
    stage.innerHTML = markup + (parcelBanner ? parcelBanner.outerHTML : '');
  };

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.menuState.category = btn.dataset.menuCat;
      tabs.forEach((t) => {
        const active = t === btn;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      rerenderStage();
    });
  });

  searchInput?.addEventListener('input', (e) => {
    ctx.menuState.query = e.target.value;
    rerenderStage();
  });
}

export function renderContactView(ctx) {
  const { settings } = ctx.config;
  const qrUrl = `${window.location.origin}/qr`;
  return `
    <div class="page-view">
      <section class="page-hero-editorial">
        <div class="container">
          <div class="eyebrow">Visit Us · NH-40 Corridor</div>
          <h1 class="display-xl" style="margin-top:0.75rem;">VISIT <span class="editorial-italic">RAJA’S.</span></h1>
          <p class="lead-copy" style="max-width:50ch;margin-top:1.25rem;">
            Indoor and outdoor seating along the Hyderabad–Tirupati pilgrimage highway in Allagadda. Come hungry early, or pause for evening tiffins.
          </p>
        </div>
      </section>

      <section class="section section--ivory">
        <div class="container contact-grid">
          <div data-reveal>
            <dl class="info-list">
              <div>
                <dt>Address &amp; Directions</dt>
                <dd>
                  ${escapeHtml(settings.address)}
                  <div style="margin-top:0.75rem;display:flex;flex-wrap:wrap;align-items:center;gap:1rem;">
                    <a href="${escapeHtml(settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer" class="btn btn--turmeric btn--sm">Open in Google Maps ↗</a>
                    <span style="font-family:var(--font-body);font-size:0.74rem;letter-spacing:0.08em;color:var(--muted);">15.1171° N, 78.5085° E</span>
                  </div>
                </dd>
              </div>
              <div>
                <dt>Morning Tiffins</dt>
                <dd>${escapeHtml(settings.hours_morning)}</dd>
              </div>
              <div>
                <dt>Evening Tiffins</dt>
                <dd>${escapeHtml(settings.hours_evening)}</dd>
              </div>
              <div>
                <dt>Dining & Parcel</dt>
                <dd>${escapeHtml(settings.seating)} · ₹${escapeHtml(settings.parcel_charge)} extra per parcel</dd>
              </div>
              ${settings.phone ? `<div><dt>Phone</dt><dd>${escapeHtml(settings.phone)}</dd></div>` : ''}
            </dl>

            <div style="margin-top:2.5rem;">
              <div class="qr-frame">
                ${generateQrSvg(qrUrl, { size: 170 })}
                <div style="font-size:0.7rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;">Scan For Instant Smart Card</div>
                <div style="font-size:0.72rem;color:var(--muted);">10% OFF · ${escapeHtml(qrUrl)}</div>
              </div>
            </div>
          </div>

          <div data-reveal data-delay="1" style="background:var(--white);border:1px solid var(--ivory-line);padding:clamp(1.75rem,3.5vw,2.75rem);">
            <div class="eyebrow">Direct Inquiry</div>
            <h2 class="display-md" style="margin:0.5rem 0 1.5rem;">Send a message.</h2>
            <div id="contact-feedback"></div>
            <form id="contact-form">
              <div class="field">
                <label for="c-name">Full Name</label>
                <input id="c-name" name="name" type="text" required placeholder="Your name" />
              </div>
              <div class="field">
                <label for="c-phone">Mobile Number (optional)</label>
                <input id="c-phone" name="phone" type="tel" placeholder="10-digit mobile number" />
              </div>
              <div class="field">
                <label for="c-msg">Message</label>
                <textarea id="c-msg" name="message" rows="4" required placeholder="Group breakfast booking, feedback, or questions..."></textarea>
              </div>
              <button type="submit" class="btn btn--turmeric btn--lg" style="width:100%;">Send Message</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindContactView(root, ctx) {
  const form = root.querySelector('#contact-form');
  const feedback = root.querySelector('#contact-feedback');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    feedback.innerHTML = '';
    try {
      const fd = new FormData(form);
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: {
          name: fd.get('name'),
          phone: fd.get('phone'),
          message: fd.get('message'),
        },
      });
      feedback.innerHTML = `<div class="form-success">${escapeHtml(res.message)}</div>`;
      form.reset();
      ctx.toast('Message received by our team.', 'success');
    } catch (err) {
      feedback.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    } finally {
      btn.disabled = false;
    }
  });
}
