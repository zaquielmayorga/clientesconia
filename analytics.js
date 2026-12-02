const measurementId = 'G-BYWX9WNWML';
const preferenceKey = 'clientesconia-cookies-v1';
const maxAge = 365 * 24 * 60 * 60;
const disableKey = 'ga-disable-' + measurementId;
const advertising = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
let enabled = false;

function readPreference() {
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (saved && Date.now() - saved.date < maxAge * 1000) return saved.allowed;
  } catch {
    // The browser may have disabled local storage.
  }
  return null;
}

function savePreference(allowed) {
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({ allowed, date: Date.now() }));
  } catch {
    // The choice can still be applied to this page.
  }
}

function startAnalytics() {
  window[disableKey] = false;
  if (enabled) {
    window.gtag('consent', 'update', { ...advertising, analytics_storage: 'granted' });
    return;
  }
  enabled = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', { ...advertising, analytics_storage: 'denied' });
  window.gtag('consent', 'update', { ...advertising, analytics_storage: 'granted' });
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: maxAge,
    cookie_update: false,
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.append(tag);
}

function stopAnalytics() {
  window[disableKey] = true;
  if (enabled) window.gtag('consent', 'update', { ...advertising, analytics_storage: 'denied' });
  for (const cookie of ['_ga', '_ga_' + measurementId.slice(2)]) {
    const expired = `${cookie}=; Max-Age=0; Path=/`;
    document.cookie = expired;
    document.cookie = expired + `; Domain=${location.hostname}`;
  }
}

const banner = document.createElement('section');
banner.className = 'cookie-banner';
banner.setAttribute('aria-labelledby', 'cookie-title');
banner.innerHTML = `
  <div>
    <h2 id="cookie-title">Cookies de analítica</h2>
    <p>Si aceptas, usamos Google Analytics para medir las visitas y los clics de contacto. Puedes cambiar tu elección en cualquier momento. <a class="text-link" href="/politica-cookies.html">Política de cookies</a></p>
  </div>
  <div class="cookie-actions">
    <button class="button button-outline" type="button" value="reject">Rechazar</button>
    <button class="button button-outline" type="button" value="accept">Aceptar</button>
  </div>`;
const settings = document.querySelectorAll('[data-cookie-settings]');
let returnFocus;
const preference = readPreference();
banner.hidden = preference !== null;
document.body.append(banner);
settings.forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => {
    returnFocus = button;
    banner.hidden = false;
    banner.querySelector('button').focus();
  });
});
if (preference === true) startAnalytics();
else stopAnalytics();

banner.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', () => {
    const allowed = button.value === 'accept';
    savePreference(allowed);
    if (allowed) startAnalytics();
    else stopAnalytics();
    banner.hidden = true;
    returnFocus?.focus();
    returnFocus = undefined;
  });
});

document.addEventListener('click', event => {
  const link = event.target.closest('[data-analytics-event]');
  if (link && enabled && !window[disableKey]) window.gtag('event', link.dataset.analyticsEvent);
});
