/* Exact Raja's Dosa House brand identity SVGs, original gable-arch crest & formatters */

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function inr(amount, decimals = 0) {
  const num = Number(amount || 0);
  return '₹' + num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Exact Raja's Dosa House vector logo matching the supplied menu PDF:
 * - "Raja's" in flowing script sitting above-left
 * - "DOSA" in chunky rounded uppercase with custom smiley-bowl "O"
 * - "HOUSE" in chunky turmeric yellow (#F9C91C) with peaked roof + doorway "O"
 */
export function renderLogo({ variant = 'nav', onLight = false } = {}) {
  const dosaColor = onLight ? '#2A0D0D' : '#FDF8EE';
  const houseColor = onLight ? '#B88400' : '#F9C91C';
  const doorColor = onLight ? '#FDF8EE' : '#2A0D0D';
  const scriptColor = onLight ? '#3D1515' : '#FDF8EE';

  return `
    <span class="rdh-logo rdh-logo--${variant}" aria-label="Raja's Dosa House">
      <svg viewBox="0 0 430 108" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
        <text class="logo-raja" x="10" y="34" fill="${scriptColor}"
              font-family="'Dancing Script', Georgia, serif" font-weight="700" font-style="italic"
              font-size="38" letter-spacing="0.5" transform="rotate(-6 10 34)">Raja’s</text>

        <text class="logo-dosa-letter" x="78" y="88" fill="${dosaColor}"
              font-family="'Plus Jakarta Sans', 'Arial Rounded MT Bold', sans-serif"
              font-weight="800" font-size="52" letter-spacing="-1">D</text>

        <g class="logo-dosa-bowl" transform="translate(142 69)">
          <circle r="21" fill="${dosaColor}"/>
          <circle r="14.5" fill="#E85D2A"/>
          <circle cx="-4.8" cy="-2.2" r="2.1" fill="#FDF8EE"/>
          <circle cx="4.8" cy="-2.2" r="2.1" fill="#FDF8EE"/>
          <path d="M -6.2 4.2 Q 0 10.6 6.2 4.2" fill="none" stroke="#FDF8EE" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M -11 -10 A 14.5 14.5 0 0 1 2 -14" fill="none" stroke="#F9C91C" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
        </g>

        <text class="logo-dosa-letter" x="167" y="88" fill="${dosaColor}"
              font-family="'Plus Jakarta Sans', 'Arial Rounded MT Bold', sans-serif"
              font-weight="800" font-size="52" letter-spacing="-1">SA</text>

        <text class="logo-house-letter" x="249" y="88" fill="${houseColor}"
              font-family="'Plus Jakarta Sans', 'Arial Rounded MT Bold', sans-serif"
              font-weight="800" font-size="50" letter-spacing="-1">H</text>

        <g class="logo-house-letter" transform="translate(310 69)">
          <path d="M -20 -11 L 0 -30 L 20 -11" fill="none" stroke="${houseColor}" stroke-width="6.5" stroke-linejoin="round" stroke-linecap="round"/>
          <circle r="18.5" fill="${houseColor}"/>
          <circle r="9" fill="${doorColor}"/>
          <path d="M -6 17 L -6 4 L 6 4 L 6 17" fill="none" stroke="${doorColor}" stroke-width="2.4" stroke-linejoin="round"/>
          <rect x="-3.2" y="9" width="6.4" height="9.5" fill="${doorColor}" rx="0.8"/>
        </g>

        <text class="logo-house-letter" x="331" y="88" fill="${houseColor}"
              font-family="'Plus Jakarta Sans', 'Arial Rounded MT Bold', sans-serif"
              font-weight="800" font-size="50" letter-spacing="-1">USE</text>
      </svg>
    </span>
  `;
}

/**
 * Original Raja's Dosa House Crest — inspired directly by the logo's
 * peaked HOUSE roof gable & round dawn cast-iron dosa tawa.
 */
export function renderGableCrest({ className = '', stroke = '#D4AF37', size = '' } = {}) {
  const sizeAttr = size ? `width="${size}" height="${size}"` : '';
  return `
    <svg class="${className}" ${sizeAttr} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <!-- Outer subtle tawa ring -->
        <circle cx="100" cy="108" r="78" stroke-opacity="0.4"/>
        <!-- Peaked roof gable echoing the HOUSE 'O' -->
        <path d="M 38 106 L 100 32 L 162 106"/>
        <path d="M 56 106 L 100 54 L 144 106" stroke-opacity="0.65"/>
        <!-- Dawn sun / dosa tawa dome inside -->
        <circle cx="100" cy="112" r="28" stroke="#E85D2A" stroke-width="2"/>
        <path d="M 52 140 L 148 140" stroke-opacity="0.85"/>
        <path d="M 74 152 L 126 152" stroke-opacity="0.45"/>
        <!-- Small dawn rays -->
        <line x1="100" y1="14" x2="100" y2="26"/>
        <line x1="100" y1="112" x2="100" y2="112.1" stroke-width="5"/>
      </g>
    </svg>
  `;
}

/**
 * Backwards-compatible organic sunrise ring used subtly on intro & Smart Card.
 */
export function renderOrganicFlower({ className = '', stroke = '#D4AF37' } = {}) {
  return `
    <svg class="${className}" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <g transform="translate(200 200)" stroke="${stroke}" stroke-width="1.2">
        <circle r="184" stroke-opacity="0.35"/>
        <circle r="146" stroke-dasharray="3 10" stroke-opacity="0.5"/>
        <circle r="106" stroke-opacity="0.32"/>
        <path d="M -130 20 L 0 -138 L 130 20 Z" stroke-opacity="0.55"/>
        <path d="M -130 -20 L 0 138 L 130 -20 Z" stroke-opacity="0.22"/>
      </g>
    </svg>
  `;
}

/**
 * Original Raja's Dosa House architectural gable-arch doorway mask
 * (single-quote safe for inline CSS url('data:image/svg+xml,...')).
 */
export const GABLE_ARCH_MASK_URI = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440"><path fill="#000" d="M24,440 L24,200 C24,100 100,26 200,8 C300,26 376,100 376,200 L376,440 Z"/></svg>`
);

export function renderArrowLink({ href, label, onDark = false, nav = true } = {}) {
  const navAttr = nav ? `data-nav="${escapeHtml(href)}"` : '';
  return `
    <a href="${escapeHtml(href)}" ${navAttr} class="rdh-link-arrow ${onDark ? 'rdh-link-arrow--dark' : ''}">
      <span class="rdh-link-text">${escapeHtml(label)}</span>
      <span class="rdh-link-glyph" aria-hidden="true">→</span>
    </a>
  `;
}

export function renderVegMark({ onDark = false, label = '100% Pure Vegetarian' } = {}) {
  return `<span class="veg-mark ${onDark ? 'veg-mark--on-dark' : ''}"><span class="veg-box" aria-hidden="true"></span>${escapeHtml(label)}</span>`;
}
