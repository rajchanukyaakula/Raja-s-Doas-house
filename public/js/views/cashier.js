/* Cashier Companion POS Application — Fast, High-Contrast, Touch-Friendly, Real-Time */

import { escapeHtml, formatDateTime, inr, renderLogo } from '../brand.js';
import { apiRequest, realtime, setStoredToken } from '../api.js';

export function renderStaffLoginView({ title = 'Cashier POS Sign In', subtitle = 'Counter access for billing & 10% Smart Card discounts', hint = 'Default cashier: cashier / cashier2023' } = {}) {
  return `
    <div class="staff-login-wrap">
      <div class="staff-login-card">
        <div class="staff-login-head">
          <div style="display:flex;justify-content:center;margin-bottom:0.85rem;">${renderLogo({ variant: 'card' })}</div>
          <h1 style="font-family:var(--font-display);font-size:1.55rem;font-weight:400;margin:0;">${escapeHtml(title)}</h1>
          <p style="font-size:0.8rem;color:rgba(253,248,238,0.72);margin:0.35rem 0 0;">${escapeHtml(subtitle)}</p>
        </div>
        <div class="staff-login-body">
          <div id="staff-login-error"></div>
          <form id="staff-login-form">
            <div class="field">
              <label for="staff-user">Username</label>
              <input id="staff-user" name="username" type="text" required autocomplete="username" placeholder="Enter username" />
            </div>
            <div class="field">
              <label for="staff-pass">Password</label>
              <input id="staff-pass" name="password" type="password" required autocomplete="current-password" placeholder="Enter password" />
            </div>
            <button type="submit" class="btn btn--turmeric btn--lg" style="width:100%;">Sign In</button>
          </form>
          <div style="margin-top:1.25rem;font-size:0.74rem;color:var(--muted);text-align:center;">
            ${escapeHtml(hint)}<br/>
            <a href="/" data-nav="/" style="color:var(--obsidian);text-decoration:underline;display:inline-block;margin-top:0.5rem;">← Back to Website</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderRecentTxRows(rows) {
  if (!rows || !rows.length) {
    return `<tr><td colspan="6" style="padding:2rem 1rem;text-align:center;color:var(--muted);">No transactions recorded yet today.</td></tr>`;
  }
  return rows.map((r) => `
    <tr>
      <td class="tabular" style="font-size:0.82rem;">${escapeHtml(formatDateTime(r.created_at))}</td>
      <td><strong class="tabular">${escapeHtml(r.rdh_code)}</strong></td>
      <td>${escapeHtml(r.full_name)}</td>
      <td class="tabular">${inr(r.original_bill, 2)}</td>
      <td class="tabular" style="color:var(--veg-green);font-weight:700;">−${inr(r.discount_amount, 2)}</td>
      <td class="tabular"><strong>${inr(r.final_bill, 2)}</strong></td>
    </tr>
  `).join('');
}

export function renderCashierView(ctx) {
  if (!ctx.staffUser) {
    return renderStaffLoginView({
      title: 'Cashier Companion POS',
      subtitle: 'Fast Smart Card lookup & instant 10% discount billing',
      hint: 'Default demo login: cashier / cashier2023 (or admin / rajaadmin2023)',
    });
  }

  const todayDisplay = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  return `
    <div class="pos-shell">
      <header class="pos-topbar">
        <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
          <a href="/" data-nav="/">${renderLogo({ variant: 'cashier' })}</a>
          <span style="font-size:0.72rem;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:var(--turmeric);border-left:1px solid rgba(253,248,238,0.25);padding-left:1rem;">Cashier POS</span>
        </div>
        <div class="pos-topbar-meta">
          <span class="live-dot" id="pos-live-dot">Live</span>
          <span>${escapeHtml(todayDisplay)}</span>
          <strong>${escapeHtml(ctx.staffUser.display_name)}</strong>
          ${ctx.staffUser.role === 'admin' ? `<a href="/admin" data-nav="/admin" class="btn btn--outline-light btn--sm">Admin</a>` : ''}
          <button type="button" class="btn btn--outline-light btn--sm" id="pos-logout-btn">Sign Out</button>
        </div>
      </header>

      <div class="container" style="padding-bottom:3rem;">
        <div class="pos-kpi-bar">
          <div class="pos-kpi">
            <div class="k-label">Total Smart Cards</div>
            <div class="k-value tabular" id="pos-kpi-cards">—</div>
          </div>
          <div class="pos-kpi">
            <div class="k-label">Total Visits</div>
            <div class="k-value tabular" id="pos-kpi-visits">—</div>
          </div>
          <div class="pos-kpi" style="border-top-color:var(--veg-green);">
            <div class="k-label">Net Sales</div>
            <div class="k-value tabular" id="pos-kpi-sales">—</div>
          </div>
        </div>

        <div id="pos-confirm-slot"></div>

        <div class="pos-grid">
          <!-- CUSTOMER LOOKUP -->
          <section class="pos-panel">
            <h2>1. Customer Lookup</h2>
            <label class="sr-only" for="pos-search-input">Search by RDH-XXXX or 10-digit mobile</label>
            <input id="pos-search-input" class="pos-search-input" type="text" placeholder="Enter RDH-1001 or 10-digit mobile" autocomplete="off" />

            <div id="pos-selected-slot"></div>

            <div style="margin-top:1rem;font-size:0.7rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:var(--muted);">
              Matching / Recent Cards
            </div>
            <div class="pos-result-list" id="pos-result-list"></div>
          </section>

          <!-- BILLING PANEL -->
          <section class="pos-panel">
            <h2>2. Billing & 10% Discount</h2>
            <div id="pos-bill-error"></div>

            <label for="pos-bill-input" style="display:block;font-size:0.7rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:var(--muted);margin-bottom:0.4rem;">Original Bill Amount (₹)</label>
            <input id="pos-bill-input" class="pos-bill-input tabular" type="number" inputmode="decimal" min="1" step="0.01" placeholder="0" />

            <div class="pos-quick-chips">
              ${[100, 150, 200, 250, 300, 400, 500, 750].map((amt) =>
                `<button type="button" class="pos-chip tabular" data-quick-amt="${amt}">₹${amt}</button>`
              ).join('')}
            </div>

            <div class="field" style="margin-bottom:0.85rem;">
              <label for="pos-note-input">Optional Note</label>
              <input id="pos-note-input" type="text" maxlength="120" placeholder="e.g. Table 4, Parcel (+₹5)" />
            </div>

            <div class="pos-math">
              <div class="pos-math-row">
                <span>Original Bill</span>
                <strong class="tabular" id="pos-calc-orig">₹0.00</strong>
              </div>
              <div class="pos-math-row pos-math-row--discount">
                <span>Smart Card Discount (10%)</span>
                <strong class="tabular" id="pos-calc-disc">−₹0.00</strong>
              </div>
              <div class="pos-math-final">
                <span class="label">Final Amount to Collect</span>
                <span class="amount tabular" id="pos-calc-final">₹0.00</span>
              </div>
            </div>

            <button type="button" class="btn btn--turmeric pos-cta" id="pos-submit-btn" disabled>
              APPLY 10% DISCOUNT &amp; RECORD VISIT
            </button>
          </section>
        </div>

        <section class="pos-panel" style="margin-top:1.5rem;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:0.85rem;">
            <h2 style="margin:0;">Recent Transactions</h2>
            <span class="eyebrow">Auto-Updates Live</span>
          </div>
          <div class="editorial-table-wrap">
            <table class="editorial-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>RDH Code</th>
                  <th>Customer</th>
                  <th>Original</th>
                  <th>Discount</th>
                  <th>Collected</th>
                </tr>
              </thead>
              <tbody id="pos-tx-tbody"></tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `;
}

export function bindCashierView(root, ctx) {
  if (!ctx.staffUser) {
    const form = root.querySelector('#staff-login-form');
    const errEl = root.querySelector('#staff-login-error');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.innerHTML = '';
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const fd = new FormData(form);
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: { username: fd.get('username'), password: fd.get('password') },
        });
        setStoredToken(res.token);
        ctx.staffUser = res.user;
        ctx.rerenderCurrentView();
      } catch (err) {
        errEl.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
    return () => {};
  }

  const cleanups = [];
  let selectedMember = null;
  let searchTimer = null;

  const kpiCards = root.querySelector('#pos-kpi-cards');
  const kpiVisits = root.querySelector('#pos-kpi-visits');
  const kpiSales = root.querySelector('#pos-kpi-sales');
  const txTbody = root.querySelector('#pos-tx-tbody');
  const searchInput = root.querySelector('#pos-search-input');
  const resultList = root.querySelector('#pos-result-list');
  const selectedSlot = root.querySelector('#pos-selected-slot');
  const billInput = root.querySelector('#pos-bill-input');
  const noteInput = root.querySelector('#pos-note-input');
  const calcOrig = root.querySelector('#pos-calc-orig');
  const calcDisc = root.querySelector('#pos-calc-disc');
  const calcFinal = root.querySelector('#pos-calc-final');
  const submitBtn = root.querySelector('#pos-submit-btn');
  const billErr = root.querySelector('#pos-bill-error');
  const confirmSlot = root.querySelector('#pos-confirm-slot');

  const updateKpis = (kpis) => {
    if (!kpis) return;
    kpiCards.textContent = kpis.total_smart_cards.toLocaleString('en-IN');
    kpiVisits.textContent = kpis.total_visits.toLocaleString('en-IN');
    kpiSales.textContent = inr(kpis.net_sales, 2);
  };

  const updateMath = () => {
    const raw = parseFloat(billInput.value || '0');
    const orig = Number.isFinite(raw) && raw > 0 ? Math.round(raw * 100) / 100 : 0;
    const disc = Math.round(orig * 0.10 * 100) / 100;
    const finalAmt = Math.round((orig - disc) * 100) / 100;
    calcOrig.textContent = inr(orig, 2);
    calcDisc.textContent = `−${inr(disc, 2)}`;
    calcFinal.textContent = inr(finalAmt, 2);
    submitBtn.disabled = !(selectedMember && selectedMember.status === 'active' && orig > 0);
  };

  const renderSelected = () => {
    if (!selectedMember) {
      selectedSlot.innerHTML = '';
      updateMath();
      return;
    }
    const eligible = selectedMember.status === 'active';
    selectedSlot.innerHTML = `
      <div class="pos-customer-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
          <div>
            <div style="font-size:0.68rem;letter-spacing:0.18em;text-transform:uppercase;color:var(--turmeric);">${escapeHtml(selectedMember.rdh_code)}</div>
            <div style="font-family:var(--font-display);font-size:1.45rem;margin:0.15rem 0;">${escapeHtml(selectedMember.full_name)}</div>
            <div style="font-size:0.82rem;color:rgba(253,248,238,0.75);">${escapeHtml(selectedMember.mobile)} · Visits: <strong>${selectedMember.stats.total_visits}</strong> · Saved: <strong>${inr(selectedMember.stats.total_saved, 2)}</strong></div>
          </div>
          <span class="meta-pill ${eligible ? 'meta-pill--turmeric' : ''}">${eligible ? '10% Eligible' : 'Paused'}</span>
        </div>
      </div>
    `;
    updateMath();
  };

  const loadSummary = async () => {
    try {
      const res = await apiRequest('/api/cashier/summary');
      updateKpis(res.kpis);
      txTbody.innerHTML = renderRecentTxRows(res.recent_transactions);
    } catch (err) {
      if (err.status === 401) {
        ctx.staffUser = null;
        setStoredToken('');
        ctx.rerenderCurrentView();
      }
    }
  };

  const runSearch = async (q = '') => {
    try {
      const res = await apiRequest(`/api/cashier/search?q=${encodeURIComponent(q)}`);
      if (!res.results.length) {
        resultList.innerHTML = `<div style="padding:1rem;color:var(--muted);font-size:0.88rem;">No matching Smart Cards found.</div>`;
        return;
      }
      resultList.innerHTML = res.results.map((m) => `
        <button type="button" class="pos-result-item ${selectedMember?.rdh_code === m.rdh_code ? 'is-selected' : ''}" data-pick="${escapeHtml(m.rdh_code)}">
          <div>
            <strong>${escapeHtml(m.full_name)}</strong>
            <div style="font-size:0.78rem;color:var(--muted);">${escapeHtml(m.rdh_code)} · ${escapeHtml(m.mobile)}</div>
          </div>
          <div style="text-align:right;font-size:0.76rem;">
            <strong>${m.stats.total_visits} visits</strong><br/>
            <span style="color:${m.status === 'active' ? 'var(--veg-green)' : 'var(--terracotta)'};">${m.status === 'active' ? 'Active' : 'Paused'}</span>
          </div>
        </button>
      `).join('');

      resultList.querySelectorAll('[data-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = res.results.find((x) => x.rdh_code === btn.dataset.pick);
          if (picked) {
            selectedMember = picked;
            renderSelected();
            billInput.focus();
            resultList.querySelectorAll('.pos-result-item').forEach((el) => el.classList.remove('is-selected'));
            btn.classList.add('is-selected');
          }
        });
      });

      // Auto-select exact single match on 4+ digits/code
      if (q.length >= 4 && res.results.length === 1) {
        selectedMember = res.results[0];
        renderSelected();
      }
    } catch { /* ignore */ }
  };

  searchInput?.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(e.target.value.trim()), 150);
  });

  billInput?.addEventListener('input', updateMath);

  root.querySelectorAll('[data-quick-amt]').forEach((chip) => {
    chip.addEventListener('click', () => {
      billInput.value = chip.dataset.quickAmt;
      updateMath();
    });
  });

  submitBtn?.addEventListener('click', async () => {
    billErr.innerHTML = '';
    if (!selectedMember) return;
    const orig = parseFloat(billInput.value || '0');
    if (!Number.isFinite(orig) || orig <= 0) {
      billErr.innerHTML = `<div class="form-error">Please enter a valid original bill amount.</div>`;
      return;
    }
    submitBtn.disabled = true;
    try {
      const res = await apiRequest('/api/cashier/transactions', {
        method: 'POST',
        body: {
          rdh_code: selectedMember.rdh_code,
          original_bill: orig,
          note: noteInput.value.trim(),
        },
      });
      const tx = res.transaction;
      confirmSlot.innerHTML = `
        <div class="pos-confirm-banner">
          <div>
            <strong>✓ Visit Recorded — ${escapeHtml(tx.rdh_code)} (${escapeHtml(tx.full_name)})</strong>
            <div style="font-size:0.86rem;opacity:0.92;">Collected ${inr(tx.final_bill, 2)} · Saved ${inr(tx.discount_amount, 2)} (10% off) · Visits now ${res.member.stats.total_visits}</div>
          </div>
          <button type="button" class="btn btn--outline-light btn--sm" id="pos-dismiss-confirm">OK</button>
        </div>
      `;
      confirmSlot.querySelector('#pos-dismiss-confirm')?.addEventListener('click', () => { confirmSlot.innerHTML = ''; });

      // Immediately clear billing form for fast next customer
      billInput.value = '';
      noteInput.value = '';
      selectedMember = res.member;
      renderSelected();
      updateKpis(res.kpis);
      loadSummary();
      runSearch(searchInput.value.trim());
      billInput.focus();
    } catch (err) {
      billErr.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
    } finally {
      updateMath();
    }
  });

  root.querySelector('#pos-logout-btn')?.addEventListener('click', async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredToken('');
    ctx.staffUser = null;
    ctx.rerenderCurrentView();
  });

  // Live SSE sync
  const dot = root.querySelector('#pos-live-dot');
  cleanups.push(realtime.onStatus((ok) => {
    if (!dot) return;
    dot.classList.toggle('is-offline', !ok);
    dot.textContent = ok ? 'Live' : 'Offline';
  }));
  cleanups.push(realtime.on('transaction.created', () => loadSummary()));
  cleanups.push(realtime.on('member.created', (payload) => {
    if (payload.kpis) updateKpis(payload.kpis);
    runSearch(searchInput.value.trim());
  }));

  loadSummary();
  runSearch('');

  return () => {
    clearTimeout(searchTimer);
    cleanups.forEach((fn) => fn());
  };
}
