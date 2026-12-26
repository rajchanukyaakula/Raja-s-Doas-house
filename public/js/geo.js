/* Privacy-first 25 km radius proximity welcome popup for Smart Card members.
   Distance is calculated 100% locally in the browser using Haversine formula;
   customer GPS coordinates are NEVER transmitted to or stored on the server. */

import { escapeHtml, renderLogo } from './brand.js';

const SAVED_CARD_KEY = 'rdh_saved_smartcard_v1';
const POPUP_SEEN_KEY = 'rdh_geo_popup_seen_v1';

export function saveSmartCardLocally(member) {
  if (!member) return;
  try {
    localStorage.setItem(SAVED_CARD_KEY, JSON.stringify({
      rdh_code: member.rdh_code,
      full_name: member.full_name,
    }));
  } catch { /* ignore */ }
}

export function getSavedSmartCardLocal() {
  try {
    const raw = localStorage.getItem(SAVED_CARD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSavedSmartCardLocal() {
  try {
    localStorage.removeItem(SAVED_CARD_KEY);
    sessionStorage.removeItem(POPUP_SEEN_KEY);
  } catch { /* ignore */ }
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function showNearbyPopup({ member, distanceKm, settings }) {
  const existing = document.getElementById('rdh-geo-popup');
  if (existing) existing.remove();

  const mapsUrl = settings.maps_url || 'https://maps.app.goo.gl/6GXgKjv6sKGawoWX6';
  const radiusKm = Number(settings.geofence_radius_km || 25);
  const distLabel = distanceKm < 0.2 ? 'Right near you' : `${distanceKm.toFixed(1)} km away`;

  const el = document.createElement('aside');
  el.id = 'rdh-geo-popup';
  el.className = 'geo-popup';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', "Raja's Dosa House nearby welcome message");
  el.innerHTML = `
    <div class="geo-popup-head">
      ${renderLogo({ variant: 'card' })}
      <button type="button" class="geo-popup-close" id="geo-popup-close" aria-label="Dismiss popup">×</button>
    </div>
    <div class="geo-popup-badge">${escapeHtml(distLabel)} · Within ${escapeHtml(radiusKm)} km</div>
    <h3 class="geo-popup-title">
      Welcome nearby, ${escapeHtml(member.full_name.split(' ')[0])}!
    </h3>
    <p class="geo-popup-copy">
      Hot pure vegetarian dosas, ghee pongal &amp; filter coffee are waiting at Raja’s Dosa House. Show your Smart Card <strong>${escapeHtml(member.rdh_code)}</strong> for <strong>10% OFF</strong>.
    </p>
    <p class="geo-popup-addr">${escapeHtml(settings.address || 'Kadapa Bypass, NH-40, Allagadda, AP 518543')}</p>
    <div class="geo-popup-actions">
      <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn--turmeric btn--sm">Get Directions ↗</a>
      <a href="/smart-card" data-nav="/smart-card" class="btn btn--outline-light btn--sm" id="geo-popup-card-btn">My Smart Card</a>
    </div>
  `;

  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));

  const dismiss = () => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 300);
  };
  el.querySelector('#geo-popup-close')?.addEventListener('click', dismiss);
  el.querySelector('#geo-popup-card-btn')?.addEventListener('click', dismiss);

  try { sessionStorage.setItem(POPUP_SEEN_KEY, '1'); } catch { /* ignore */ }
}

/**
 * Checks visitor proximity once per session (or immediately when force=true).
 * Runs ONLY for visitors who have registered/checked a Smart Card.
 */
export function checkProximityWelcome(ctx, { force = false } = {}) {
  const member = ctx.smartCardMember || getSavedSmartCardLocal();
  if (!member) return;
  if (!('geolocation' in navigator)) {
    if (force) ctx.toast('Location services are not supported in this browser.', 'error');
    return;
  }
  if (!force) {
    try {
      if (sessionStorage.getItem(POPUP_SEEN_KEY) === '1') return;
    } catch { /* ignore */ }
  }

  const targetLat = Number(ctx.config.settings.latitude ?? 15.1171254);
  const targetLng = Number(ctx.config.settings.longitude ?? 78.5085331);
  const radiusKm = Number(ctx.config.settings.geofence_radius_km ?? 25);

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const dist = haversineKm(pos.coords.latitude, pos.coords.longitude, targetLat, targetLng);
      if (dist <= radiusKm) {
        showNearbyPopup({ member, distanceKm: dist, settings: ctx.config.settings });
      } else if (force) {
        ctx.toast(`You are ${dist.toFixed(1)} km away from Raja's Dosa House (welcome popup activates within ${radiusKm} km).`, 'info');
      }
    },
    (err) => {
      if (force) {
        const msg = err.code === 1
          ? 'Please allow location access to enable the 25 km nearby welcome alert.'
          : 'Unable to determine your location right now.';
        ctx.toast(msg, 'error');
      }
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
  );
}
