/* Admin Analytics Dashboard — Real SQLite Aggregates, Minimal SVG Charts & Settings */

import { escapeHtml, formatDateTime, inr, renderLogo } from '../brand.js';
import { apiRequest, realtime, setStoredToken } from '../api.js';
import { renderBarChart, renderLineChart } from '../charts.js';
import { renderStaffLoginView } from './cashier.js';

export function renderAdminView(ctx) {
  if (!ctx.staffUser || ctx.staffUser.role !== 'admin') {
    return renderStaffLoginView({
      title: 'Admin Analytics Sign In',
      subtitle: 'Real-time revenue, Smart Card growth & restaurant settings',
      hint: 'Default admin login: admin / rajaadmin2023',
    });
  }

  return `
    <div class="pos-shell">
      <header class="pos-topbar">
        <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
          <a href="/" data-nav="/">${renderLogo({ variant: 'cashier' })}</a>
          <span style="font-size:0.72rem;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:var(--turmeric);border-left:1px solid rgba(253,248,238,0.25);padding-left:1rem;">Admin Analytics</span>
        </div>
        <div class="pos-topbar-meta">
          <span class="live-dot" id="adm-live-dot">Live</span>
          <a href="/cashier" data-nav="/cashier" class="btn btn--outline-light btn--sm">Cashier POS</a>
          <a href="/api/admin/export.csv" class="btn btn--turmeric btn--sm" download>Export CSV</a>
          <button type="button" class="btn btn--outline-light btn--sm" id="adm-logout-btn">Sign Out</button>
        </div>
      </header>

      <div class="container" style="padding-block:2.25rem 4rem;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:1.5rem;margin-bottom:2rem;">
          <div>
            <div class="eyebrow">Real Database Analytics · Zero Fabricated Data</div>
            <h1 class="display-md" style="margin-top:0.35rem;">House Performance Ledger</h1>
          </div>
          <div style="display:flex;gap:0.4rem;">
            ${[7, 30, 90].map((d) =>
              `<button type="button" class="menu-tab ${ctx.adminWindowDays === d ? 'is-active' : ''}" data-adm-days="${d}">${d} Days</button>`
            ).join('')}
          </div>
        </div>

        <div id="adm-content">
          <p class="lead-copy">Loading live metrics from SQLite...</p>
        </div>
      </div>
    </div>
  `;
}

function renderAdminBody(data) {
  const { kpis, daily_series: series, top_members: members, recent_transactions: txs, messages, settings, flagged_menu_notes: flagged } = data;
  return `
    <div class="admin-kpi-grid">
      <div class="admin-kpi">
        <div class="ak-label">Total Smart Cards</div>
        <div class="ak-value tabular">${kpis.total_smart_cards.toLocaleString('en-IN')}</div>
        <div class="ak-sub">${kpis.active_smart_cards} active · +${kpis.today_smart_cards} today</div>
      </div>
      <div class="admin-kpi">
        <div class="ak-label">Total Recorded Visits</div>
        <div class="ak-value tabular">${kpis.total_visits.toLocaleString('en-IN')}</div>
        <div class="ak-sub">${kpis.today_visits} visits today</div>
      </div>
      <div class="admin-kpi" style="border-top-color:var(--veg-green);">
        <div class="ak-label">Net Revenue</div>
        <div class="ak-value tabular" style="color:var(--veg-green);">${inr(kpis.net_sales, 2)}</div>
        <div class="ak-sub">Today: ${inr(kpis.today_net_sales, 2)}</div>
      </div>
      <div class="admin-kpi">
        <div class="ak-label">Gross Sales</div>
        <div class="ak-value tabular">${inr(kpis.gross_sales, 2)}</div>
        <div class="ak-sub">Before 10% Smart Card discount</div>
      </div>
      <div class="admin-kpi">
        <div class="ak-label">Total Discounts Given</div>
        <div class="ak-value tabular">${inr(kpis.total_discounts, 2)}</div>
        <div class="ak-sub">Today: ${inr(kpis.today_discounts, 2)}</div>
      </div>
      <div class="admin-kpi">
        <div class="ak-label">Average Original Bill</div>
        <div class="ak-value tabular">${inr(kpis.avg_bill, 2)}</div>
        <div class="ak-sub">Across recorded transactions</div>
      </div>
    </div>

    <div class="admin-charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Daily Net Sales</h3>
          <span class="eyebrow">INR · ${data.window_days}d</span>
        </div>
        ${renderLineChart({
          series,
          valueKey: 'net_sales',
          color: '#2A0D0D',
          areaColor: 'rgba(42,13,13,0.08)',
          formatVal: (v) => inr(v),
          emptyLabel: 'No sales recorded in this period yet.',
        })}
      </div>

      <div class="chart-card">
        <div class="chart-head">
          <h3>Daily Visits</h3>
          <span class="eyebrow">Count · ${data.window_days}d</span>
        </div>
        ${renderBarChart({
          series,
          valueKey: 'visits',
          color: '#D4AF37',
          emptyLabel: 'No visits recorded in this period yet.',
        })}
      </div>

      <div class="chart-card chart-card--full">
        <div class="chart-head">
          <h3>Smart Card Member Growth</h3>
          <span class="eyebrow">Cumulative Active & Paused Cards</span>
        </div>
        ${renderLineChart({
          series,
          valueKey: 'cumulative_members',
          color: '#15803D',
          areaColor: 'rgba(21,128,61,0.1)',
          formatVal: (v) => String(v),
          emptyLabel: 'No Smart Card registrations yet.',
        })}
      </div>
    </div>

    ${flagged && flagged.length ? `
      <div class="pos-panel" style="margin-bottom:2rem;border-left:4px solid var(--terracotta);">
        <div class="eyebrow" style="color:var(--terracotta);">Menu PDF Audit Note</div>
        ${flagged.map((f) => `
          <p style="margin:0.4rem 0 0;font-size:0.92rem;">
            <strong>#${escapeHtml(f.num)} ${escapeHtml(f.name)}</strong> (set to ${inr(f.current_price)}): ${escapeHtml(f.note)}
          </p>
        `).join('')}
      </div>
    ` : ''}

    <div class="pos-panel" style="margin-bottom:2rem;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1rem;">
        <h2 style="margin:0;">Smart Card Members</h2>
        <span class="eyebrow">${members.length} shown</span>
      </div>
      <div class="editorial-table-wrap">
        <table class="editorial-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Mobile</th>
              <th>Visits</th>
              <th>Total Saved</th>
              <th>Total Spent</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${members.length ? members.map((m) => `
              <tr>
                <td class="tabular"><strong>${escapeHtml(m.rdh_code)}</strong></td>
                <td>${escapeHtml(m.full_name)}</td>
                <td class="tabular">${escapeHtml(m.mobile)}</td>
                <td class="tabular">${m.total_visits}</td>
                <td class="tabular" style="color:var(--veg-green);">${inr(m.total_saved, 2)}</td>
                <td class="tabular">${inr(m.total_spent, 2)}</td>
                <td><span class="meta-pill ${m.status === 'active' ? 'meta-pill--green' : 'meta-pill--morning'}">${escapeHtml(m.status)}</span></td>
                <td>
                  <button type="button" class="btn btn--outline-dark btn--sm" data-toggle-member="${escapeHtml(m.rdh_code)}" data-next-status="${m.status === 'active' ? 'paused' : 'active'}">
                    ${m.status === 'active' ? 'Pause' : 'Activate'}
                  </button>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="8" style="text-align:center;padding:2rem;color:var(--muted);">No Smart Card members registered yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    <div class="pos-panel" style="margin-bottom:2rem;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:1rem;">
        <h2 style="margin:0;">Visit History Ledger</h2>
        <span class="eyebrow">${txs.length} records</span>
      </div>
      <div class="editorial-table-wrap">
        <table class="editorial-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>RDH Code</th>
              <th>Customer</th>
              <th>Original</th>
              <th>Discount</th>
              <th>Final</th>
              <th>Cashier</th>
            </tr>
          </thead>
          <tbody>
            ${txs.length ? txs.slice(0, 40).map((t) => `
              <tr>
                <td class="tabular" style="font-size:0.82rem;">${escapeHtml(formatDateTime(t.created_at))}</td>
                <td class="tabular"><strong>${escapeHtml(t.rdh_code)}</strong></td>
                <td>${escapeHtml(t.full_name)}</td>
                <td class="tabular">${inr(t.original_bill, 2)}</td>
                <td class="tabular" style="color:var(--veg-green);">−${inr(t.discount_amount, 2)}</td>
                <td class="tabular"><strong>${inr(t.final_bill, 2)}</strong></td>
                <td>${escapeHtml(t.cashier_name)}</td>
              </tr>
            `).join('') : `<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--muted);">No transactions recorded yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    <div class="pos-grid">
      <div class="pos-panel">
        <h2>Restaurant & Google Rating Settings</h2>
        <div id="adm-settings-fb"></div>
        <form id="adm-settings-form">
          <div class="field">
            <label for="s-grating">Verified Google Rating (optional)</label>
            <input id="s-grating" name="google_rating" type="number" step="0.1" min="1" max="5" value="${escapeHtml(settings.google_rating ?? '')}" placeholder="e.g. 4.6" />
          </div>
          <div class="field">
            <label for="s-gcount">Verified Google Review Count</label>
            <input id="s-gcount" name="google_review_count" type="number" step="1" min="0" value="${escapeHtml(settings.google_review_count ?? '')}" placeholder="e.g. 520" />
          </div>
          <div class="field">
            <label for="s-phone">Restaurant Phone</label>
            <input id="s-phone" name="phone" type="text" value="${escapeHtml(settings.phone || '')}" placeholder="+91 ..." />
          </div>
          <div class="field">
            <label for="s-addr">Address</label>
            <input id="s-addr" name="address" type="text" value="${escapeHtml(settings.address || '')}" />
          </div>
          <button type="submit" class="btn btn--turmeric">Save Settings</button>
        </form>
      </div>

      <div class="pos-panel">
        <h2>Contact Inquiries (${messages.length})</h2>
        ${messages.length ? messages.map((msg) => `
          <div style="padding:0.9rem 0;border-bottom:1px solid var(--ivory-line);">
            <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
              <strong>${escapeHtml(msg.name)}</strong>
              <span style="color:var(--muted);">${escapeHtml(formatDateTime(msg.created_at))}</span>
            </div>
            ${msg.phone ? `<div style="font-size:0.78rem;color:var(--brass);">${escapeHtml(msg.phone)}</div>` : ''}
            <p style="margin:0.35rem 0 0;font-size:0.9rem;color:var(--ink);">${escapeHtml(msg.message)}</p>
          </div>
        `).join('') : `<p style="color:var(--muted);font-style:italic;font-family:var(--font-editorial);">No inquiries received yet.</p>`}
      </div>
    </div>
  `;
}

export function bindAdminView(root, ctx) {
  if (!ctx.staffUser || ctx.staffUser.role !== 'admin') {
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
        if (res.user.role !== 'admin') {
          errEl.innerHTML = `<div class="form-error">This account is a Cashier account. Please sign in with an Admin account.</div>`;
          return;
        }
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
  const content = root.querySelector('#adm-content');

  const loadAnalytics = async () => {
    try {
      const data = await apiRequest(`/api/admin/analytics?days=${ctx.adminWindowDays}`);
      content.innerHTML = renderAdminBody(data);

      content.querySelectorAll('[data-toggle-member]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            await apiRequest(`/api/admin/members/${encodeURIComponent(btn.dataset.toggleMember)}`, {
              method: 'PATCH',
              body: { status: btn.dataset.nextStatus },
            });
            ctx.toast(`Updated ${btn.dataset.toggleMember} to ${btn.dataset.nextStatus}.`, 'success');
            loadAnalytics();
          } catch (err) {
            ctx.toast(err.message, 'error');
            btn.disabled = false;
          }
        });
      });

      const sForm = content.querySelector('#adm-settings-form');
      const sFb = content.querySelector('#adm-settings-fb');
      sForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(sForm);
        const gRating = String(fd.get('google_rating') || '').trim();
        const gCount = String(fd.get('google_review_count') || '').trim();
        try {
          const res = await apiRequest('/api/admin/settings', {
            method: 'PATCH',
            body: {
              google_rating: gRating ? Number(gRating) : null,
              google_review_count: gCount ? Number(gCount) : null,
              phone: String(fd.get('phone') || '').trim(),
              address: String(fd.get('address') || '').trim(),
            },
          });
          ctx.config.settings = res.settings;
          sFb.innerHTML = `<div class="form-success">Settings saved and broadcast live.</div>`;
        } catch (err) {
          sFb.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
        }
      });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        ctx.staffUser = null;
        setStoredToken('');
        ctx.rerenderCurrentView();
      } else {
        content.innerHTML = `<div class="form-error">${escapeHtml(err.message)}</div>`;
      }
    }
  };

  root.querySelectorAll('[data-adm-days]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.adminWindowDays = Number(btn.dataset.admDays || 30);
      root.querySelectorAll('[data-adm-days]').forEach((b) => b.classList.toggle('is-active', b === btn));
      loadAnalytics();
    });
  });

  root.querySelector('#adm-logout-btn')?.addEventListener('click', async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredToken('');
    ctx.staffUser = null;
    ctx.rerenderCurrentView();
  });

  const dot = root.querySelector('#adm-live-dot');
  cleanups.push(realtime.onStatus((ok) => {
    if (!dot) return;
    dot.classList.toggle('is-offline', !ok);
    dot.textContent = ok ? 'Live' : 'Offline';
  }));
  cleanups.push(realtime.on('transaction.created', () => loadAnalytics()));
  cleanups.push(realtime.on('member.created', () => loadAnalytics()));

  loadAnalytics();

  return () => cleanups.forEach((fn) => fn());
}
