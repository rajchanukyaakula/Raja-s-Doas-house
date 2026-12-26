/* Digital Smart Card — Luxury Physical Membership + Real-Time SSE Updates */

import { escapeHtml, formatDateShort, formatDateTime, inr, renderLogo, renderOrganicFlower, renderVegMark } from '../brand.js';
import { apiRequest, getSavedMemberCode, realtime, setSavedMemberCode } from '../api.js';
import { animateNumber } from '../motion.js';
import { generateQrSvg } from '../qr.js';

function renderPhysicalCard(member, { entering = true } = {}) {
  const code = member ? member.rdh_code : 'RDH-XXXX';
  const name = member ? member.full_name : 'Your Name Here';
  const statusLabel = member ? (member.status === 'active' ? 'Active Member' : 'Card Paused') : 'Preview Membership';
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
            <div style="font-size:0.62rem;letter-spacing:0.14em;text-transform:uppercase;color:rgba(253,248,238,0.65);margin-top:0.25rem;">${escapeHtml(statusLabel)} · ${escapeHtml(since)}</div>
          </div>
        </div>
      </article>
    </div>
  `;
}

function renderTransactionsRows(transactions, highlightFirst = false) {
  if (!transactions || !transactions.length) {
    return `<tr><td colspan="4" style="text-align:center;padding:2.5rem 1rem;color:var(--muted);font-family:var(--font-editorial);font-style:italic;font-size:1.15rem;">No visits recorded yet. Present your RDH code at the billing counter to earn 10% off.</td></tr>`;
  }
  return transactions.map((tx, idx) => `
    <tr class="${highlightFirst && idx === 0 ? 'is-new' : ''}">
      <td>${escapeHtml(formatDateTime(tx.created_at))}</td>
      <td class="tabular">${inr(tx.original_bill, 2)}</td>
      <td class="tabular" style="color:var(--veg-green);font-weight:700;">−${inr(tx.discount_amount, 2)}</td>
      <td class="tabular" style="font-weight:700;color:var(--obsidian);">${inr(tx.final_bill, 2)}</td>
    </tr>
  `).join('');
}

export function renderSmartCardView(ctx) {
  const member = ctx.smartCardMember;
  const qrPayload = member ? `${window.location.origin}/smart-card?code=${encodeURIComponent(member.rdh_code)}` : `${window.location.origin}/qr`;

  return `
    <div class="page-view">
      <section class="smartcard-hero">
        <div class="container smartcard-grid">
          <div>
            <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
              <span class="eyebrow eyebrow--turmeric">Digital Membership</span>
              <span class="live-dot" id="sc-live-dot">Live Sync</span>
            </div>
            <h1 class="display-lg" style="color:var(--ivory);">
              ${member ? `Welcome back,<br/><span class="editorial-italic" style="color:var(--turmeric);">${escapeHtml(member.full_name.split(' ')[0])}.</span>` : `Your Exclusive<br/><span class="editorial-italic" style="color:var(--turmeric);">Smart Card.</span>`}
            </h1>
            <p class="lead-copy" style="color:rgba(253,248,238,0.78);margin-top:1.15rem;max-width:44ch;">
              Enjoy a flat 10% member privilege on every dine-in or parcel bill at Raja’s Dosa House. Your visits and lifetime savings sync live the instant the cashier records your bill.
            </p>

            <div style="display:flex;flex-wrap:wrap;gap:0.85rem;margin-top:2rem;">
              <button type="button" class="btn btn--turmeric" id="open-register-btn">
                ${member ? 'Register Another Card' : 'Get Your Free Smart Card'}
              </button>
              ${member ? `<button type="button" class="btn btn--outline-light" id="sc-switch-btn">Switch Account</button>` : ''}
            </div>

            <form class="lookup-inline-bar" id="sc-lookup-form" ${member ? 'style="display:none;"' : ''}>
              <label class="sr-only" for="sc-lookup-input">RDH Code or Mobile Number</label>
              <input id="sc-lookup-input" type="text" placeholder="RDH-1001 or 10-digit mobile" autocomplete="off" />
              <button type="submit" class="btn btn--outline-light">Open My Card</button>
            </form>
            <div id="sc-lookup-error" style="margin-top:0.65rem;color:#fca5a5;font-size:0.86rem;"></div>
          </div>

          <div>
            ${renderPhysicalCard(member, { entering: true })}
          </div>
        </div>
      </section>

      <section class="section section--ivory">
        <div class="container">
          ${member ? `
            <div class="member-stats-grid" id="sc-stats-grid">
              <div class="member-stat-card">
                <div class="stat-label">Total Visits</div>
                <div class="stat-value tabular" id="sc-stat-visits" data-num-current="0">${escapeHtml(member.stats.total_visits)}</div>
              </div>
              <div class="member-stat-card">
                <div class="stat-label">Total Saved</div>
                <div class="stat-value stat-value--green tabular" id="sc-stat-saved" data-num-current="0">${inr(member.stats.total_saved, 2)}</div>
              </div>
              <div class="member-stat-card">
                <div class="stat-label">Membership Status</div>
                <div class="stat-value" style="font-size:clamp(1.65rem,2.8vw,2.4rem);padding-top:0.35rem;color:${member.status === 'active' ? 'var(--veg-green)' : 'var(--terracotta)'};">
                  ${member.status === 'active' ? 'Active · 10% Off' : 'Paused'}
                </div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2.5rem;align-items:start;" class="sc-lower-grid">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1.25rem;flex-wrap:wrap;gap:0.75rem;">
                  <h2 class="display-md">Visit History</h2>
                  <span class="eyebrow">Real-Time Ledger</span>
                </div>
                <div class="editorial-table-wrap">
                  <table class="editorial-table">
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Original Bill</th>
                        <th>10% Discount</th>
                        <th>Final Bill</th>
                      </tr>
                    </thead>
                    <tbody id="sc-tx-tbody">
                      ${renderTransactionsRows(member.transactions)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="qr-frame" style="justify-self:center;">
                ${generateQrSvg(qrPayload, { size: 158 })}
                <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.16em;">${escapeHtml(member.rdh_code)}</div>
                <div style="font-size:0.68rem;color:var(--muted);">Show at billing counter</div>
              </div>
            </div>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2.5rem;" class="pull-stat-row">
              <div>
                <div class="eyebrow eyebrow--gold">Step 01</div>
                <h3 style="font-family:var(--font-display);font-size:1.55rem;font-weight:400;margin:0.5rem 0;">Register in 15 seconds</h3>
                <p class="lead-copy" style="font-size:1.12rem;">Enter your name and 10-digit mobile number to unlock your unique RDH-XXXX membership card instantly.</p>
              </div>
              <div>
                <div class="eyebrow eyebrow--gold">Step 02</div>
                <h3 style="font-family:var(--font-display);font-size:1.55rem;font-weight:400;margin:0.5rem 0;">Share at Billing</h3>
                <p class="lead-copy" style="font-size:1.12rem;">Tell the cashier your RDH code or mobile number before paying for dine-in or parcel orders.</p>
              </div>
              <div>
                <div class="eyebrow eyebrow--gold">Step 03</div>
                <h3 style="font-family:var(--font-display);font-size:1.55rem;font-weight:400;margin:0.5rem 0;">Save 10% Live</h3>
                <p class="lead-copy" style="font-size:1.12rem;">Watch your visit count, lifetime savings, and full receipt ledger update on your screen immediately.</p>
              </div>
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
            <div class="field-hint">Used strictly to look up your Smart Card & track 10% savings.</div>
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
  modalRoot.addEventListener('click', (e) => { if (e.target === modalRoot) close(); }, { once: false });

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
      setSavedMemberCode(res.member.rdh_code);
      close();
      ctx.toast(`Welcome! Your Smart Card ${res.member.rdh_code} is ready.`, 'success');
      ctx.rerenderCurrentView();
    } catch (err) {
      if (err.code === 'already_registered' && err.payload?.member) {
        feedback.innerHTML = `
          <div class="form-error">
            ${escapeHtml(err.message)}
            <div style="margin-top:0.65rem;">
              <button type="button" class="btn btn--maroon btn--sm" id="reg-open-existing">Open ${escapeHtml(err.payload.member.rdh_code)}</button>
            </div>
          </div>`;
        feedback.querySelector('#reg-open-existing')?.addEventListener('click', () => {
          ctx.smartCardMember = err.payload.member;
          setSavedMemberCode(err.payload.member.rdh_code);
          close();
          ctx.rerenderCurrentView();
        });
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

  // Load query param ?code= or saved localStorage member code
  const params = new URLSearchParams(window.location.search);
  const urlCode = params.get('code');
  const shouldOpenReg = autoOpenRegister || params.get('register') === '1';

  if (urlCode && (!ctx.smartCardMember || ctx.smartCardMember.rdh_code !== urlCode.toUpperCase())) {
    try {
      const res = await apiRequest(`/api/members/lookup?q=${encodeURIComponent(urlCode)}`);
      ctx.smartCardMember = res.member;
      setSavedMemberCode(res.member.rdh_code);
      ctx.rerenderCurrentView();
      return () => {};
    } catch { /* fall through */ }
  } else if (!ctx.smartCardMember && !shouldOpenReg) {
    const saved = getSavedMemberCode();
    if (saved) {
      try {
        const res = await apiRequest(`/api/members/lookup?q=${encodeURIComponent(saved)}`);
        ctx.smartCardMember = res.member;
        ctx.rerenderCurrentView();
        return () => {};
      } catch {
        setSavedMemberCode('');
      }
    }
  }

  // Animate statistics on first display
  if (ctx.smartCardMember) {
    const visitsEl = root.querySelector('#sc-stat-visits');
    const savedEl = root.querySelector('#sc-stat-saved');
    animateNumber(visitsEl, ctx.smartCardMember.stats.total_visits, { decimals: 0, duration: 550 });
    animateNumber(savedEl, ctx.smartCardMember.stats.total_saved, { prefix: '₹', decimals: 2, duration: 700 });
  }

  root.querySelector('#open-register-btn')?.addEventListener('click', () => openRegistrationModal(ctx, { source }));
  root.querySelector('#sc-switch-btn')?.addEventListener('click', () => {
    const form = root.querySelector('#sc-lookup-form');
    if (form) {
      form.style.display = form.style.display === 'none' ? 'flex' : 'none';
      form.querySelector('input')?.focus();
    }
  });

  const lookupForm = root.querySelector('#sc-lookup-form');
  const lookupErr = root.querySelector('#sc-lookup-error');
  lookupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    lookupErr.textContent = '';
    const q = lookupForm.querySelector('#sc-lookup-input').value.trim();
    if (!q) return;
    try {
      const res = await apiRequest(`/api/members/lookup?q=${encodeURIComponent(q)}`);
      ctx.smartCardMember = res.member;
      setSavedMemberCode(res.member.rdh_code);
      ctx.rerenderCurrentView();
    } catch (err) {
      lookupErr.textContent = err.message;
    }
  });

  // Live SSE dot
  const dot = root.querySelector('#sc-live-dot');
  cleanups.push(realtime.onStatus((ok) => {
    if (!dot) return;
    dot.classList.toggle('is-offline', !ok);
    dot.textContent = ok ? 'Live Sync' : 'Reconnecting';
  }));

  // REAL-TIME TRANSACTION LISTENER
  cleanups.push(realtime.on('transaction.created', async (payload) => {
    if (!ctx.smartCardMember || payload.rdh_code !== ctx.smartCardMember.rdh_code) return;
    try {
      const res = await apiRequest(`/api/members/${encodeURIComponent(ctx.smartCardMember.rdh_code)}`);
      ctx.smartCardMember = res.member;
      const visitsEl = root.querySelector('#sc-stat-visits');
      const savedEl = root.querySelector('#sc-stat-saved');
      const tbody = root.querySelector('#sc-tx-tbody');
      const card = root.querySelector('#smartcard-physical');
      animateNumber(visitsEl, res.member.stats.total_visits, { decimals: 0, duration: 500 });
      animateNumber(savedEl, res.member.stats.total_saved, { prefix: '₹', decimals: 2, duration: 550 });
      if (tbody) tbody.innerHTML = renderTransactionsRows(res.member.transactions, true);
      if (card) {
        card.classList.remove('live-pulse-ring');
        void card.offsetWidth;
        card.classList.add('live-pulse-ring');
      }
      ctx.toast(`10% discount recorded! You saved ${inr(payload.transaction.discount_amount, 2)}.`, 'success');
    } catch { /* ignore */ }
  }));

  cleanups.push(realtime.on('member.updated', async (payload) => {
    if (!ctx.smartCardMember || payload.rdh_code !== ctx.smartCardMember.rdh_code) return;
    try {
      const res = await apiRequest(`/api/members/${encodeURIComponent(ctx.smartCardMember.rdh_code)}`);
      ctx.smartCardMember = res.member;
      ctx.rerenderCurrentView();
    } catch { /* ignore */ }
  }));

  // QR auto-open modal
  if (shouldOpenReg) {
    setTimeout(() => openRegistrationModal(ctx, { source: 'qr' }), 180);
  }

  return () => cleanups.forEach((fn) => fn());
}
