/* Minimal luxury editorial SVG charts for Admin Analytics (zero external bloat) */

import { escapeHtml, inr } from './brand.js';

function shortLabel(dateStr) {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(parts[2])} ${months[Number(parts[1]) - 1] || ''}`;
}

export function renderLineChart({ series, valueKey, color = '#2A0D0D', areaColor = 'rgba(212,175,55,0.14)', formatVal = (v) => String(v), emptyLabel = 'No recorded activity in this window yet.' }) {
  const hasData = series.some((d) => Number(d[valueKey] || 0) > 0);
  if (!series.length || !hasData) {
    return `<div style="padding:3rem 1rem;text-align:center;color:#827771;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:1.15rem;">${escapeHtml(emptyLabel)}</div>`;
  }

  const w = 640;
  const h = 230;
  const pad = { top: 20, right: 20, bottom: 34, left: 54 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const vals = series.map((d) => Number(d[valueKey] || 0));
  const maxVal = Math.max(...vals, 1) * 1.12;
  const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW;

  const pts = series.map((d, i) => {
    const x = pad.left + i * stepX;
    const y = pad.top + innerH - (Number(d[valueKey] || 0) / maxVal) * innerH;
    return [x, y, d];
  });

  const linePath = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1][0].toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${pts[0][0].toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;

  const gridTicks = [0, 0.5, 1].map((t) => {
    const y = pad.top + innerH * (1 - t);
    const val = maxVal * t;
    return `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(42,13,13,0.09)" stroke-dasharray="${t === 0 ? 'none' : '3 5'}"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#827771" font-size="10" font-family="'Plus Jakarta Sans',sans-serif">${escapeHtml(formatVal(Math.round(val)))}</text>
    `;
  }).join('');

  const xLabelIdx = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  const xLabels = [...new Set(xLabelIdx)].map((i) => {
    const x = pts[i][0];
    return `<text x="${x.toFixed(1)}" y="${h - 10}" text-anchor="${i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'}" fill="#827771" font-size="10" font-family="'Plus Jakarta Sans',sans-serif">${shortLabel(series[i].date)}</text>`;
  }).join('');

  const dots = pts.length <= 35
    ? pts.filter(([, , d]) => Number(d[valueKey] || 0) > 0).map(([x, y, d]) =>
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${color}" stroke="#FDF8EE" stroke-width="1.5"><title>${shortLabel(d.date)}: ${escapeHtml(formatVal(d[valueKey]))}</title></circle>`
    ).join('')
    : '';

  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Trend chart">
      ${gridTicks}
      <path d="${areaPath}" fill="${areaColor}"/>
      <path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}
      ${xLabels}
    </svg>
  `;
}

export function renderBarChart({ series, valueKey, color = '#D4AF37', emptyLabel = 'No visits recorded yet.' }) {
  const hasData = series.some((d) => Number(d[valueKey] || 0) > 0);
  if (!series.length || !hasData) {
    return `<div style="padding:3rem 1rem;text-align:center;color:#827771;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:1.15rem;">${escapeHtml(emptyLabel)}</div>`;
  }

  const w = 640;
  const h = 230;
  const pad = { top: 20, right: 20, bottom: 34, left: 42 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const vals = series.map((d) => Number(d[valueKey] || 0));
  const maxVal = Math.max(...vals, 1) * 1.15;
  const slotW = innerW / series.length;
  const barW = Math.max(4, Math.min(24, slotW * 0.62));

  const bars = series.map((d, i) => {
    const val = Number(d[valueKey] || 0);
    const barH = (val / maxVal) * innerH;
    const x = pad.left + i * slotW + (slotW - barW) / 2;
    const y = pad.top + innerH - barH;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(val > 0 ? 2 : 0, barH).toFixed(1)}" rx="1.5" fill="${color}"><title>${shortLabel(d.date)}: ${val}</title></rect>`;
  }).join('');

  const gridTicks = [0, 0.5, 1].map((t) => {
    const y = pad.top + innerH * (1 - t);
    const val = Math.round(maxVal * t);
    return `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(42,13,13,0.09)" stroke-dasharray="${t === 0 ? 'none' : '3 5'}"/>
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#827771" font-size="10" font-family="'Plus Jakarta Sans',sans-serif">${val}</text>
    `;
  }).join('');

  const xLabelIdx = [0, Math.floor((series.length - 1) / 2), series.length - 1];
  const xLabels = [...new Set(xLabelIdx)].map((i) => {
    const x = pad.left + i * slotW + slotW / 2;
    return `<text x="${x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#827771" font-size="10" font-family="'Plus Jakarta Sans',sans-serif">${shortLabel(series[i].date)}</text>`;
  }).join('');

  return `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart">
      ${gridTicks}
      ${bars}
      ${xLabels}
    </svg>
  `;
}

export { inr };
