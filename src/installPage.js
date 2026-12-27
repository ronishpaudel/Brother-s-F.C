import { TRANSLATIONS } from './i18n.js';
import { getInstantContent, loadClubContent } from './contentLoader.js';
import { applySiteChrome } from './siteChrome.js';
import {
  arePwaAlertsEnabled,
  enablePwaAlerts,
  initPwa,
  onInstallAvailable,
  promptInstallApp,
} from './pwa.js';

initPwa();

let currentLang = localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
let installReady = false;

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS.en[key] || '';
}

function showPageToast(msg) {
  const toast = document.getElementById('installToast');
  const text = document.getElementById('installToastText');
  if (!toast || !text) return;
  text.textContent = msg;
  toast.hidden = false;
  window.setTimeout(() => {
    toast.hidden = true;
  }, 5000);
}

document.getElementById('installToastClose')?.addEventListener('click', () => {
  const toast = document.getElementById('installToast');
  if (toast) toast.hidden = true;
});

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

function highlightPlatformCard() {
  const platform = detectPlatform();
  document.querySelectorAll('.install-guide-card').forEach((card) => {
    const isMatch = card.dataset.platform === platform;
    card.classList.toggle('is-current-device', isMatch);
    const badge = card.querySelector('.install-device-badge');
    if (badge) badge.hidden = !isMatch;
  });
}

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function updateInstallUI() {
  const statusEl = document.getElementById('installStatusNote');
  const triggerBtn = document.getElementById('installTriggerBtn');
  const triggerLabel = document.getElementById('installTriggerLabel');
  const notifyBtn = document.getElementById('installNotifyBtn');
  const notifyLabel = document.getElementById('installNotifyLabel');
  const topAlertsBtn = document.getElementById('pwaAlertsTopBtn');

  const alertsOn = arePwaAlertsEnabled();
  if (notifyLabel) notifyLabel.textContent = alertsOn ? t('pwaAlertsOn') : t('installEnableAlerts');
  if (notifyBtn) notifyBtn.classList.toggle('is-active', alertsOn);
  if (topAlertsBtn) topAlertsBtn.classList.toggle('is-active', alertsOn);

  if (!statusEl || !triggerBtn || !triggerLabel) return;

  if (isStandaloneMode()) {
    triggerLabel.textContent = currentLang === 'ne' ? 'एप पहिले नै इन्स्टल छ' : 'App Installed';
    statusEl.textContent =
      currentLang === 'ne'
        ? 'तपाईं अहिले नै ब्रदर्स एफ. सि. एप प्रयोग गरिरहनुभएको छ।'
        : 'You are currently running the installed Brothers FC app.';
  } else if (installReady) {
    triggerLabel.textContent = t('installBtnNow');
    statusEl.textContent =
      currentLang === 'ne'
        ? 'सिधै इन्स्टल गर्न तयार छ — माथिको बटनमा थिच्नुहोस्।'
        : 'One-tap install is ready on your browser — click "Install App Now" above.';
  } else if (detectPlatform() === 'ios') {
    triggerLabel.textContent = currentLang === 'ne' ? 'iPhone मा थप्ने तरिका' : 'See iPhone Steps';
    statusEl.textContent =
      currentLang === 'ne'
        ? 'iPhone/iPad मा Safari को Share → Add to Home Screen प्रयोग गर्नुहोस्।'
        : 'On iPhone/iPad Safari, tap Share (⎋) → Add to Home Screen below.';
  } else {
    triggerLabel.textContent = t('installBtnNow');
    statusEl.textContent =
      currentLang === 'ne'
        ? 'यदि पपअप खुलेन भने तलको ब्राउजर चरणहरू पालना गर्नुहोस्।'
        : 'If your browser prompt is unavailable, follow the 3 quick steps for your device below.';
  }
}

function applyLanguage(lang) {
  currentLang = lang === 'ne' ? 'ne' : 'en';
  document.documentElement.lang = currentLang;
  try {
    localStorage.setItem('brothersfc_lang', currentLang);
  } catch {
    // ignore
  }

  document.querySelectorAll('.lang-toggle__btn').forEach((btn) => {
    const active = btn.dataset.lang === currentLang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (t(key)) el.textContent = t(key);
  });

  updateInstallUI();
  applySiteChrome(getInstantContent().siteSettings, currentLang);
}

document.querySelectorAll('.lang-toggle__btn').forEach((btn) => {
  btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
});

onInstallAvailable((available) => {
  installReady = available;
  updateInstallUI();
});

document.getElementById('installTriggerBtn')?.addEventListener('click', async () => {
  if (installReady) {
    const accepted = await promptInstallApp();
    if (accepted) {
      showPageToast('Brothers FC app installed! Check your home screen.');
    }
    return;
  }

  const guide = document.getElementById('howToInstall');
  guide?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  showPageToast(
    detectPlatform() === 'ios'
      ? 'On Safari, tap Share (⎋) and choose "Add to Home Screen".'
      : 'Follow the 3 quick steps below or use your browser menu → Install App.'
  );
});

async function handleEnableAlerts() {
  const res = await enablePwaAlerts({
    confirmTitle: t('pwaWelcomeTitle'),
    confirmBody: t('pwaWelcomeBody'),
    url: '/matchday',
  });
  updateInstallUI();
  if (res.status === 'granted') {
    showPageToast(t('toastReminder'));
  } else {
    showPageToast(t('pwaBlockedToast'));
  }
}

document.getElementById('installNotifyBtn')?.addEventListener('click', handleEnableAlerts);
document.getElementById('pwaAlertsTopBtn')?.addEventListener('click', handleEnableAlerts);

// Mobile Drawer & Scroll Progress
const menuToggle = document.getElementById('menuToggle');
const mobileDrawer = document.getElementById('mobileDrawer');
menuToggle?.addEventListener('click', () => {
  const open = mobileDrawer.hidden;
  mobileDrawer.hidden = !open;
  menuToggle.setAttribute('aria-expanded', String(open));
});
mobileDrawer?.addEventListener('click', (e) => {
  if (e.target === mobileDrawer || e.target.closest('a')) {
    mobileDrawer.hidden = true;
    menuToggle?.setAttribute('aria-expanded', 'false');
  }
});

const siteHeader = document.getElementById('siteHeader');
const scrollProgressBar = document.getElementById('scrollProgressBar');
window.addEventListener(
  'scroll',
  () => {
    siteHeader?.classList.toggle('is-scrolled', window.scrollY > 24);
    if (!scrollProgressBar) return;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollProgressBar.style.transform = `scaleX(${Math.min(1, window.scrollY / max)})`;
  },
  { passive: true }
);

// Boot
highlightPlatformCard();
applyLanguage(currentLang);
loadClubContent().then(({ content }) => {
  applySiteChrome(content.siteSettings, currentLang);
});
