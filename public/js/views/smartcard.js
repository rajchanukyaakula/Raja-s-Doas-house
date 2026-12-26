/* Digital Smart Card — Mobile Number Lookup, Card Display & Total Visits Only */

import { escapeHtml, formatDateShort, renderLogo, renderOrganicFlower, renderVegMark } from '../brand.js';
import { apiRequest, realtime } from '../api.js';
import { animateNumber } from '../motion.js';
import { checkProximityWelcome, clearSavedSmartCardLocal, saveSmartCardLocally } from '../geo.js';

function renderPhysicalCard(member, { entering = true } = {}) {
  const code = member ? member.rdh_code : 'RDH-XXXX';
  const name = member ? member.full_name : 'Your Name Here';
  const since = member ? `Since ${formatDateShort(member.created_at)}` : 'Flat 10% Off Every Visit';

  return `
    <div class="physical-card-wrap">
      <article class="physical-card ${entering ? 'is-entering' : ''}" id="smartcard-physical" data-tilt="7" aria-label="Raja's Dosa House Digital Smart Card">
        <div class="physical-card-shine" aria-hidden="true"></div>
        ${renderOrganicFlower({ className: 'physical-card-pattern', stroke: '#D4AF37' })}

        <div class="pc-top">
          <div>
            ${renderLogo({ variant: 'card' })}
            <div style="margin-top:0.3rem;font-size:0.6rem;letter-spacing:0.2em;text-transform:uppercase;color:rgba(253,248,238,0.62);">Digital Smart Card</div>
          </div>
          <div class="pc-badge-10">10% OFF</div>
        </div>

        <div class="pc-middle">
          <div class="pc-label">Membership ID</div>
          <div class="pc-code tabular" id="sc-code">${escapeHtml(code)}</div>
        </div>

        <div class="pc-bottom">
          <div>
            <div class="pc-label">Member Name</div>
            <div class="pc-name" id="sc-name">${escapeHtml(name)}</div>
          </div>
          <div style="text-align:right;">
            ${renderVegMark({ onDark: true, label: 'Pure Veg' })}
            <div style="font-size:0.62rem;letter-spacing:0.14em;text-transform:uppercase;color:rgba(253,248,238,0.65);margin-top:0.25rem;">${escapeHtml(since)}</div>
          </div>
        </div>
      </article>
    </div>
  `;
}

export function renderSmartCardView(ctx) {
  const member = ctx.smartCardMember;

  return `
    <div class="page-view">
      <section class="smartcard-hero">
        <div class="container smartcard-grid">
          <div>
            <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
              <span class="eyebrow eyebrow--turmeric">Digital Smart Card</span>
              <span class="live-dot" id="sc-live-dot">Live Sync</span>
            </div>
            <h1 class="display-lg" style="color:var(--ivory);">
              ${member ? `Welcome,<br/><span class="editorial-italic" style="color:var(--turmeric);">${escapeHtml(member.full_name.split(' ')[0])}.</span>` : `Check Your<br/><span class="editorial-italic" style="color:var(--turmeric);">Smart Card.</span>`}
            </h1>
            <p class="lead-copy" style="color:rgba(253,248,238,0.78);margin-top:1.15rem;max-width:44ch;">
              Enter your registered 10-digit mobile number to view your Raja’s Dosa House Smart Card and see how many times you have visited us.
            </p>

            <form class="lookup-inline-bar" id="sc-check-form" style="max-width:440px;">
              <label class="sr-only" for="sc-mobile-input">10-digit mobile number</label>
              <input id="sc-mobile-input" type="tel" inputmode="numeric" maxlength="14" placeholder="Enter 10-digit mobile number" required autocomplete="tel" />
              <button type="submit" class="btn btn--turmeric">Check Card</button>
            </form>
            <div id="sc-check-error" style="margin-top:0.65rem;color:#fca5a5;font-size:0.86rem;"></div>

            <div style="display:flex;flex-wrap:wrap;gap:0.85rem;margin-top:1.5rem;">
              <button type="button" class="btn btn--outline-light" id="open-register-btn">
                ${member ? 'Register New Card' : 'New Here? Get Free Smart Card'}
              </button>
              ${member ? `<button type="button" class="btn btn--outline-light" id="sc-clear-btn">Check Another Number</button>` : ''}
            </div>
          </div>

          <div>
            ${renderPhysicalCard(member, { entering: true })}
          </div>
        </div>
      </section>

      <section class="section section--ivory">
        <div class="container">
          ${member ? `
            <div style="max-width:440px;margin:0 auto;text-align:center;padding:2.5rem 2rem;background:var(--white);border:1px solid var(--ivory-line);border-top:3px solid var(--brass);">
              <div class="eyebrow" style="margin-bottom:0.6rem;">Total Restaurant Visits</div>
              <div class="tabular" id="sc-stat-visits" data-num-current="0"
                   style="font-family:var(--font-display);font-size:clamp(4rem,8vw,6rem);line-height:1;color:var(--obsidian);">
                ${escapeHtml(member.total_visits)}
              </div>
              <div style="margin-top:0.85rem;font-family:var(--font-editorial);font-style:italic;font-size:1.3rem;color:var(--muted);">
                ${member.total_visits === 1 ? '1 visit recorded at Raja’s Dosa House' : `${escapeHtml(member.total_visits)} visits recorded at Raja’s Dosa House`}
              </div>
              <div style="margin-top:1.75rem;display:flex;flex-wrap:wrap;gap:0.65rem;justify-content:center;">
                <button type="button" class="btn btn--turmeric btn--sm" id="sc-nearby-btn">Enable 25 km Nearby Welcome</button>
                <a href="${escapeHtml(ctx.config.settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6')}" target="_blank" rel="noopener noreferrer" class="btn btn--outline-dark btn--sm">Directions ↗</a>
              </div>
            </div>
          ` : `
            <div style="max-width:560px;margin:0 auto;text-align:center;">
              <div class="eyebrow eyebrow--gold">Instant Lookup</div>
              <h2 class="display-md" style="margin:0.65rem 0 0.9rem;">Enter your mobile number above.</h2>
              <p class="lead-copy">
                Your Smart Card and total restaurant visit count will appear right here. No password required.
              </p>
            </div>
          `}
        </div>
      </section>
    </div>
  `;
}

export function openRegistrationModal(ctx, { source = 'web' } = {}) {
  const modalRoot = document.getElementById('modal-root');
  modalRoot.setAttribute('aria-hidden', 'false');
  modalRoot.innerHTML = `
    <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="reg-modal-title">
      <div class="modal-header-maroon">
        <div>
          <div class="eyebrow eyebrow--turmeric" style="margin-bottom:0.35rem;">Complimentary Membership</div>
          <h2 id="reg-modal-title" style="font-family:var(--font-display);font-size:1.75rem;font-weight:400;margin:0;">Claim Your Smart Card</h2>
          <p style="margin:0.3rem 0 0;font-size:0.84rem;color:rgba(253,248,238,0.75);">Flat 10% off every visit · Instant RDH-XXXX code</p>
        </div>
        <button type="button" class="modal-close" id="reg-modal-close" aria-label="Close registration modal">×</button>
      </div>
      <div class="modal-body">
        <div id="reg-modal-feedback"></div>
        <form id="reg-modal-form" novalidate>
          <div class="field">
            <label for="reg-fullname">Full Name</label>
            <input id="reg-fullname" name="full_name" type="text" required minlength="2" maxlength="80" placeholder="e.g. Ananya Reddy" autocomplete="name" />
          </div>
          <div class="field">
            <label for="reg-mobile">Mobile Number</label>
            <input id="reg-mobile" name="mobile" type="tel" required inputmode="numeric" maxlength="14" placeholder="10-digit Indian mobile number" autocomplete="tel" />
          </div>
          <button type="submit" class="btn btn--turmeric btn--lg" style="width:100%;margin-top:0.5rem;">Create My Smart Card</button>
        </form>
      </div>
    </div>
  `;
  modalRoot.classList.add('is-open');
  document.body.classList.add('no-scroll');

  const close = () => {
    modalRoot.classList.remove('is-open');
    modalRoot.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    setTimeout(() => { modalRoot.innerHTML = ''; }, 300);
  };

  modalRoot.querySelector('#reg-modal-close')?.addEventListener('click', close);
  modalRoot.addEventListener('click', (e) => { if (e.target === modalRoot) close(); });
  setTimeout(() => modalRoot.querySelector('#reg-fullname')?.focus(), 80);

  const form = modalRoot.querySelector('#reg-modal-form');
  const feedback = modalRoot.querySelector('#reg-modal-feedback');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    feedback.innerHTML = '';
    btn.disabled = true;
    const fd = new FormData(form);
    const fullName = String(fd.get('full_name') || '').trim();
    const mobile = String(fd.get('mobile') || '').trim();

    if (fullName.length < 2) {
      feedback.innerHTML = `<div class="form-error">Please enter your full name.</div>`;
      btn.disabled = false;
      return;
    }

    try {
      const res = await apiRequest('/api/members/register', {
        method: 'POST',
        body: { full_name: fullName, mobile, source },
      });
      ctx.smartCardMember = res.member;
      saveSmartCardLocally(res.member);
      close();
      ctx.toast(`Welcome! Your Smart Card ${res.member.rdh_code} is ready.`, 'success');
      ctx.rerenderCurrentView();
      setTimeout(() => checkProximityWelcome(ctx, { force: false }), 600);
    } catch (err) {
      if (err.code === 'already_registered' && err.payload?.member) {
        ctx.smartCardMember = err.payload.member;
        saveSmartCardLocally(err.payload.member);
        close();
        ctx.toast(`Found your existing card ${err.payload.member.rdh_code}.`, 'info');
        ctx.rerenderCurrentView();
        setTimeout(() => checkProximityWelcome(ctx, { force: false }), 600);
      } else {
        feedback.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
      }
    } finally {
      btn.disabled = false;
    }
  });
}

export async function bindSmartCardView(root, ctx, { autoOpenRegister = false, source = 'web' } = {}) {
  const cleanups = [];
  const params = new URLSearchParams(window.location.search);
  const shouldOpenReg = autoOpenRegister || params.get('register') === '1';

  if (ctx.smartCardMember) {
    animateNumber(root.querySelector('#sc-stat-visits'), ctx.smartCardMember.total_visits, { decimals: 0, duration: 550 });
  }

  root.querySelector('#open-register-btn')?.addEventListener('click', () => openRegistrationModal(ctx, { source }));
  root.querySelector('#sc-clear-btn')?.addEventListener('click', () => {
    clearSavedSmartCardLocal();
    ctx.smartCardMember = null;
    ctx.rerenderCurrentView();
  });
  root.querySelector('#sc-nearby-btn')?.addEventListener('click', () => {
    checkProximityWelcome(ctx, { force: true });
  });

  const form = root.querySelector('#sc-check-form');
  const errEl = root.querySelector('#sc-check-error');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.textContent = '';
    const mobile = root.querySelector('#sc-mobile-input').value.trim();
    try {
      const res = await apiRequest('/api/members/check', {
        method: 'POST',
        body: { mobile },
      });
      ctx.smartCardMember = res.member;
      saveSmartCardLocally(res.member);
      ctx.rerenderCurrentView();
      setTimeout(() => checkProximityWelcome(ctx, { force: false }), 500);
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  const dot = root.querySelector('#sc-live-dot');
  cleanups.push(realtime.onStatus((ok) => {
    if (!dot) return;
    dot.classList.toggle('is-offline', !ok);
    dot.textContent = ok ? 'Live Sync' : 'Reconnecting';
  }));

  if (shouldOpenReg) {
    setTimeout(() => openRegistrationModal(ctx, { source: 'qr' }), 180);
  }

  return () => cleanups.forEach((fn) => fn());
}
