import { inject } from '@vercel/analytics';
import { getBundledContent, loadClubContent } from './contentLoader.js';
import { TRANSLATIONS, toNepaliDigits } from './i18n.js';
import { arePwaAlertsEnabled, enablePwaAlerts, initPwa } from './pwa.js';

inject();
initPwa();

const savedLang = (() => {
  try {
    return localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
  } catch {
    return 'en';
  }
})();

const bundled = getBundledContent();
const state = {
  lang: savedLang,
  stats: { ...bundled.stats },
  honours: bundled.honours,
  openHonourId: null,
};

function t(key) {
  return TRANSLATIONS[state.lang]?.[key] ?? TRANSLATIONS.en[key] ?? '';
}

function pick(field) {
  if (field && typeof field === 'object' && !Array.isArray(field)) {
    return field[state.lang] ?? field.en;
  }
  return field;
}

function formatNum(value, pad = 0) {
  const padded = pad ? String(value).padStart(pad, '0') : String(value);
  return state.lang === 'ne' ? toNepaliDigits(padded) : padded;
}

const scrollProgressBar = document.getElementById('scrollProgressBar');
const siteHeader = document.getElementById('siteHeader');
const langButtons = Array.from(document.querySelectorAll('[data-lang]'));
const honoursArchiveGrid = document.getElementById('honoursArchiveGrid');
const menuTrigger = document.getElementById('menuTrigger');
const mobileNav = document.getElementById('mobileNav');
const pwaAlertsTopBtn = document.getElementById('pwaAlertsTopBtn');

const statFinalsVal = document.getElementById('statFinalsVal');
const statPodiumsVal = document.getElementById('statPodiumsVal');
const statSquadVal = document.getElementById('statSquadVal');
const statFollowersVal = document.getElementById('statFollowersVal');

const honourModal = document.getElementById('honourModal');
const honourModalCard = document.getElementById('honourModalCard');
const honourModalMeta = document.getElementById('honourModalMeta');
const honourModalTitle = document.getElementById('honourModalTitle');
const honourModalSub = document.getElementById('honourModalSub');
const honourModalImgWrap = document.getElementById('honourModalImgWrap');
const honourModalImg = document.getElementById('honourModalImg');
const honourModalBody = document.getElementById('honourModalBody');
const honourModalCloseBtn = document.getElementById('honourModalCloseBtn');

function updatePwaBtn() {
  const on = arePwaAlertsEnabled();
  if (!pwaAlertsTopBtn) return;
  pwaAlertsTopBtn.innerHTML = `
    <span class="material-symbols-outlined notif-trigger__icon" aria-hidden="true">${on ? 'check_circle' : 'notifications_active'}</span>
    <span class="notif-trigger__label">${on ? t('pwaAlertsOn') : t('pwaEnableAlerts')}</span>
  `;
}

function renderStats() {
  statFinalsVal.textContent = formatNum(state.stats.finals, 2);
  statPodiumsVal.textContent = formatNum(state.stats.podiums, 2);
  statSquadVal.textContent = formatNum(state.stats.squad);
  statFollowersVal.textContent = formatNum(state.stats.followers);
}

function renderHonoursCards() {
  honoursArchiveGrid.innerHTML = '';

  state.honours.forEach((item) => {
    const card = document.createElement('article');
    card.className = 'honour-archive-card';

    card.innerHTML = `
      <div class="honour-archive-card__media">
        <img src="${item.image}" alt="${item.imageAlt || pick(item.title)}" loading="lazy" />
        <span class="honour-archive-card__year">${pick(item.year)}</span>
      </div>
      <div class="honour-archive-card__body">
        <div class="honour-spotlight__meta">
          <span class="news-chip">
            <span class="material-symbols-outlined" aria-hidden="true">emoji_events</span>
            ${pick(item.competition)}
          </span>
          <span class="honour-score">${pick(item.score)}</span>
        </div>
        <h2 class="honour-archive-card__title">${pick(item.title)}</h2>
        <p class="honour-archive-card__desc">${pick(item.desc)}</p>
        <div class="honour-spotlight__foot">
          <span class="honour-tag">
            <span class="material-symbols-outlined" aria-hidden="true">location_on</span>
            <span>${pick(item.venue)}</span>
          </span>
          <button type="button" class="news-card__action" data-honour-id="${item.id}">
            <span>${t('inspectHonour')}</span>
            <span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>
          </button>
        </div>
      </div>
    `;

    card.querySelector('[data-honour-id]').addEventListener('click', () => openHonourModal(item.id));
    honoursArchiveGrid.appendChild(card);
  });
}

function openHonourModal(id, focusModal = true) {
  const item = state.honours.find((h) => h.id === id);
  if (!item) return;

  state.openHonourId = id;
  honourModalMeta.textContent = `${pick(item.year)} · ${pick(item.score)}`;
  honourModalTitle.textContent = pick(item.title);
  honourModalSub.textContent = `${pick(item.competition)} · ${pick(item.opponent)} · ${pick(item.venue)}`;

  if (item.image) {
    honourModalImg.src = item.image;
    honourModalImg.alt = item.imageAlt || pick(item.title);
    honourModalImgWrap.hidden = false;
  } else {
    honourModalImgWrap.hidden = true;
  }

  honourModalBody.innerHTML = `<p>${pick(item.desc)}</p>`;
  honourModal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (focusModal) honourModalCard?.focus({ preventScroll: true });
}

function closeHonourModal() {
  honourModal.hidden = true;
  state.openHonourId = null;
  document.body.style.overflow = '';
}

function applyLanguage(nextLang) {
  state.lang = nextLang === 'ne' ? 'ne' : 'en';
  document.documentElement.lang = state.lang;
  document.title = t('honoursPageTitle');
  try {
    localStorage.setItem('brothersfc_lang', state.lang);
  } catch {
    // ignore
  }

  langButtons.forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const val = t(el.dataset.i18n);
    if (val) el.textContent = val;
  });

  updatePwaBtn();
  renderStats();
  renderHonoursCards();
  if (state.openHonourId && !honourModal.hidden) openHonourModal(state.openHonourId, false);
}

honourModalCloseBtn.addEventListener('click', closeHonourModal);
honourModal.addEventListener('click', (e) => {
  if (e.target === honourModal) closeHonourModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !honourModal.hidden) closeHonourModal();
});

langButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.lang !== state.lang) applyLanguage(btn.dataset.lang);
  });
});

menuTrigger?.addEventListener('click', () => {
  const willOpen = mobileNav.hidden;
  mobileNav.hidden = !willOpen;
  menuTrigger.setAttribute('aria-expanded', String(willOpen));
});

pwaAlertsTopBtn?.addEventListener('click', async () => {
  await enablePwaAlerts({
    confirmTitle: t('pwaWelcomeTitle'),
    confirmBody: t('pwaWelcomeBody'),
    url: '/honours',
  });
  updatePwaBtn();
});

window.addEventListener(
  'scroll',
  () => {
    const scrollY = window.scrollY;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docH > 0 ? Math.min(Math.max(scrollY / docH, 0), 1) : 0;
    scrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    siteHeader.classList.toggle('is-scrolled', scrollY > 36);
  },
  { passive: true }
);

async function bootstrap() {
  applyLanguage(state.lang);
  const { content } = await loadClubContent();
  state.stats = { ...content.stats };
  state.honours = content.honours;
  renderStats();
  renderHonoursCards();
}

bootstrap();
