import { inject } from '@vercel/analytics';
import { getInstantContent, loadClubContent } from './contentLoader.js';
import { TRANSLATIONS, toNepaliDigits } from './i18n.js';
import { attachMediaSkeleton, navigateWithModifiers, preloadImages } from './mediaLoader.js';
import { openImageViewer } from './mediaViewer.js';
import { mountInlineShareBar, openShareModal } from './shareArticle.js';
import { applySiteChrome } from './siteChrome.js';
import {
  arePwaAlertsEnabled,
  enablePwaAlerts,
  initPwa,
  notifyIfNewClubPost,
  onInstallAvailable,
  promptInstallApp,
  startMatchReminderScheduler,
} from './pwa.js';
import { formatKickoffNepal, getNextActiveMatch } from './matchSchedule.js';

inject();
initPwa();

const savedLang = (() => {
  try {
    return localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
  } catch {
    return 'en';
  }
})();

const initial = getInstantContent();

const state = {
  lang: savedLang,
  stats: { ...initial.stats },
  siteSettings: initial.siteSettings,
  heroSlides: initial.heroSlides,
  honours: initial.honours,
  newsItems: initial.newsItems,
  notifications: initial.notifications.map((n) => ({ ...n })),
  matches: initial.matches || [],
  activeHonourId: initial.honours[0]?.id || '',
  activeFilter: 'all',
  reminderSet: arePwaAlertsEnabled(),
  openArticleId: null,
  carouselIndex: 0,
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

/* ==========================================================================
   DOM References
   ========================================================================== */
const scrollProgressBar = document.getElementById('scrollProgressBar');
const siteHeader = document.getElementById('siteHeader');
const navLinks = Array.from(document.querySelectorAll('.nav-link'));
const langButtons = Array.from(document.querySelectorAll('[data-lang]'));

const notifTrigger = document.getElementById('notifTrigger');
const notifPanel = document.getElementById('notifPanel');
const notifBadge = document.getElementById('notifBadge');
const notifStatusText = document.getElementById('notifStatusText');
const notifList = document.getElementById('notifList');
const markAllReadBtn = document.getElementById('markAllReadBtn');
const closeNotifBtn = document.getElementById('closeNotifBtn');
const viewAllNewsLink = document.getElementById('viewAllNewsLink');
const pwaEnableAlertsBtn = document.getElementById('pwaEnableAlertsBtn');
const pwaInstallBtn = document.getElementById('pwaInstallBtn');

const menuTrigger = document.getElementById('menuTrigger');
const mobileNav = document.getElementById('mobileNav');

const honoursList = document.getElementById('honoursList');
const honourVisualCard = document.getElementById('honourVisualCard');
const honourPhotoFrame = document.getElementById('honourPhotoFrame');
const honourSpotlight = document.getElementById('honourSpotlight');
const honourPhoto = document.getElementById('honourPhoto');
const spotlightYear = document.getElementById('spotlightYear');
const spotlightScore = document.getElementById('spotlightScore');
const spotlightTitle = document.getElementById('spotlightTitle');
const spotlightDesc = document.getElementById('spotlightDesc');
const spotlightVenue = document.getElementById('spotlightVenue');
const spotlightOpponent = document.getElementById('spotlightOpponent');
const spotlightLink = document.getElementById('spotlightLink');

const newsGrid = document.getElementById('newsGrid');
const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));

const breakingToast = document.getElementById('breakingToast');
const toastMessage = document.getElementById('toastMessage');
const toastReadBtn = document.getElementById('toastReadBtn');
const toastDismissBtn = document.getElementById('toastDismissBtn');

const articleModal = document.getElementById('articleModal');
const modalCard = document.getElementById('modalCard');
const modalCategory = document.getElementById('modalCategory');
const modalTitle = document.getElementById('modalTitle');
const modalMeta = document.getElementById('modalMeta');
const modalImageWrap = document.getElementById('modalImageWrap');
const modalImage = document.getElementById('modalImage');
const modalBody = document.getElementById('modalBody');
const modalHeaderShareBtn = document.getElementById('modalHeaderShareBtn');
const modalRelatedSection = document.getElementById('modalRelatedSection');
const modalRelatedHeading = document.getElementById('modalRelatedHeading');
const modalRelatedList = document.getElementById('modalRelatedList');
const modalCloseBtn = document.getElementById('modalCloseBtn');

const matchScheduleTableWrap = document.getElementById('matchScheduleTableWrap');
const matchTableKicker = document.getElementById('matchTableKicker');
const matchTableTitle = document.getElementById('matchTableTitle');
const matchTableCount = document.getElementById('matchTableCount');
const matchScheduleBody = document.getElementById('matchScheduleBody');

const matchReminderBtn = document.getElementById('matchReminderBtn');
const matchBadgeIcon = document.getElementById('matchBadgeIcon');
const matchBadgeText = document.getElementById('matchBadgeText');
const matchVenueText = document.getElementById('matchVenueText');
const matchVsText = document.getElementById('matchVsText');
const matchOpponentText = document.getElementById('matchOpponentText');
const matchDateText = document.getElementById('matchDateText');
const matchKickoffText = document.getElementById('matchKickoffText');
const jerseyStage = document.getElementById('jerseyStage');
const jerseyCanvas = document.getElementById('jerseyCanvas');
const heroAmbientCanvas = document.getElementById('heroAmbientCanvas');
const jerseyViewBtns = Array.from(document.querySelectorAll('[data-jersey-view]'));
const jerseyNumBtns = Array.from(document.querySelectorAll('[data-jersey-num]'));
const jerseySpinToggle = document.getElementById('jerseySpinToggle');

const heroCarousel = document.getElementById('heroCarousel');
const carouselViewport = document.getElementById('carouselViewport');
const carouselTag = document.getElementById('carouselTag');
const carouselTitle = document.getElementById('carouselTitle');
const carouselCounter = document.getElementById('carouselCounter');
const carouselDots = document.getElementById('carouselDots');
const carouselPrev = document.getElementById('carouselPrev');
const carouselNext = document.getElementById('carouselNext');
const carouselExpand = document.getElementById('carouselExpand');

let jerseyViewer = null;
let carouselApi = null;

function syncStatTargets() {
  const statEls = document.querySelectorAll('[data-count]');
  const vals = [state.stats.finals, state.stats.podiums, state.stats.squad, state.stats.followers];
  statEls.forEach((el, idx) => {
    if (vals[idx] !== undefined) {
      el.dataset.count = String(vals[idx]);
      const pad = Number(el.dataset.pad || 0);
      const suffix = el.dataset.suffix || '';
      el.textContent = `${formatNum(vals[idx], pad)}${suffix}`;
    }
  });
}

function updatePwaButtonsUI() {
  const enabled = state.reminderSet || arePwaAlertsEnabled();
  if (matchReminderBtn && enabled) {
    matchReminderBtn.innerHTML = `
      <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>
      <span>${t('reminderActive')}</span>
    `;
  }
  if (pwaEnableAlertsBtn) {
    pwaEnableAlertsBtn.classList.toggle('is-active', enabled);
    pwaEnableAlertsBtn.innerHTML = `
      <span class="material-symbols-outlined" aria-hidden="true">${enabled ? 'notifications_active' : 'notifications'}</span>
      <span>${enabled ? t('pwaAlertsOn') : t('pwaEnableAlerts')}</span>
    `;
  }
}

function renderMatchScheduleTable() {
  if (!matchScheduleTableWrap || !matchScheduleBody) return;
  const list = Array.isArray(state.matches) ? state.matches : [];
  if (list.length === 0) {
    matchScheduleTableWrap.hidden = true;
    return;
  }

  const nowMs = Date.now();
  const twoHoursMs = 2 * 60 * 60 * 1000;
  const isNe = state.lang === 'ne';

  if (matchTableKicker) {
    matchTableKicker.textContent = isNe
      ? 'खेल तालिका · नेपाल समय'
      : 'MATCHDAY CRON SCHEDULE · NEPAL TIME';
  }
  if (matchTableTitle) {
    matchTableTitle.textContent = isNe ? 'खेल तालिका र अवस्था' : 'MATCHES & FIXTURE STATUS';
  }
  if (matchTableCount) {
    matchTableCount.textContent = isNe
      ? `${toNepaliDigits(list.length)} खेल`
      : `${list.length} ${list.length === 1 ? 'Match' : 'Matches'}`;
  }

  const thLabels = isNe
    ? ['प्रतियोगिता', 'विपक्षी', 'मैदान', 'समय (NST)', 'अवस्था']
    : ['Match', 'Opponent', 'Ground', 'Kickoff (NST)', 'Status'];
  ['thMatch', 'thOpponent', 'thVenue', 'thTime', 'thStatus'].forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.textContent = thLabels[i];
  });

  const sorted = [...list].sort((a, b) => {
    const ta = Date.parse(a.kickoffAt) || 0;
    const tb = Date.parse(b.kickoffAt) || 0;
    const aEnded = a.status === 'completed' || (ta && nowMs > ta + twoHoursMs);
    const bEnded = b.status === 'completed' || (tb && nowMs > tb + twoHoursMs);
    if (aEnded !== bEnded) return aEnded ? 1 : -1;
    return aEnded ? tb - ta : ta - tb;
  });

  matchScheduleBody.innerHTML = sorted
    .map((m) => {
      const kickoffMs = Date.parse(m.kickoffAt);
      const hasTime = Number.isFinite(kickoffMs);
      let stateKey = 'upcoming';
      if (m.status === 'completed' || (hasTime && nowMs > kickoffMs + twoHoursMs)) {
        stateKey = 'ended';
      } else if (m.status === 'live' || (hasTime && nowMs >= kickoffMs)) {
        stateKey = 'live';
      }

      const statusText =
        stateKey === 'ended'
          ? isNe
            ? 'सम्पन्न'
            : 'Ended'
          : stateKey === 'live'
            ? isNe
              ? 'सुरु भयो · लाइभ'
              : 'Started · Live'
            : isNe
              ? 'आगामी'
              : 'Upcoming';

      const comp = pick(m.competition) || (isNe ? 'म्याचडे' : 'Matchday');
      const opp = pick(m.opponent) || 'TBA';
      const venue = pick(m.venue) || 'Khajura-4, Banke';
      const timeLabel = formatKickoffNepal(m.kickoffAt, state.lang) || '—';

      return `
        <tr>
          <td data-label="${thLabels[0]}"><strong>${comp}</strong></td>
          <td data-label="${thLabels[1]}">Brothers FC vs ${opp}</td>
          <td data-label="${thLabels[2]}">${venue}</td>
          <td data-label="${thLabels[3]}">${timeLabel}</td>
          <td data-label="${thLabels[4]}">
            <span class="match-status-pill match-status-pill--${stateKey}">${statusText}</span>
          </td>
        </tr>
      `;
    })
    .join('');

  matchScheduleTableWrap.hidden = false;
}

function renderMatchdayCard() {
  renderMatchScheduleTable();
  const nextMatch = getNextActiveMatch(state.matches);
  if (!nextMatch) return;

  const kickoffMs = Date.parse(nextMatch.kickoffAt);
  const isLive = nextMatch.status === 'live' || (Number.isFinite(kickoffMs) && Date.now() >= kickoffMs);

  if (matchBadgeIcon) matchBadgeIcon.textContent = isLive ? 'sports_soccer' : 'event_upcoming';
  if (matchBadgeText) {
    const comp = pick(nextMatch.competition) || (state.lang === 'ne' ? 'आगामी खेल' : 'UPCOMING MATCH');
    matchBadgeText.textContent = isLive
      ? state.lang === 'ne'
        ? `लाइभ · ${comp}`
        : `LIVE NOW · ${comp}`
      : `${state.lang === 'ne' ? 'आगामी खेल' : 'NEXT MATCH'} · ${comp}`;
  }
  if (matchVenueText) matchVenueText.textContent = pick(nextMatch.venue) || 'Khajura-4, Banke';
  if (matchVsText) matchVsText.textContent = state.lang === 'ne' ? 'विरुद्ध' : 'VS';
  if (matchOpponentText) matchOpponentText.textContent = (pick(nextMatch.opponent) || '').toUpperCase();
  if (matchDateText) {
    matchDateText.textContent = isLive
      ? state.lang === 'ne'
        ? 'खेल सुरु भयो!'
        : 'MATCH STARTED'
      : formatKickoffNepal(nextMatch.kickoffAt, state.lang);
  }
  if (matchKickoffText) {
    matchKickoffText.textContent =
      state.lang === 'ne'
        ? 'स्वचालित सूचना: बिहान ७–८ · १ घण्टा · ३० मिनेट · किकअफ'
        : 'ALERTS: 7–8 AM · 1 HR · 30 MIN · EXACT KICKOFF';
  }
}

function syncMatchAlerts() {
  renderMatchdayCard();
  startMatchReminderScheduler(
    state.matches,
    () => state.lang,
    (milestone, match) => {
      const notifId = `match-${match.id}-${milestone.stage}`;
      if (!state.notifications.some((n) => n.id === notifId)) {
        state.notifications.unshift({
          id: notifId,
          articleId: null,
          type: milestone.type,
          icon: milestone.icon,
          time: { en: milestone.label, ne: milestone.type.ne },
          unread: true,
          title: milestone.title,
          summary: milestone.summary,
        });
        renderNotifications();
      }
      showToast(pick(milestone.title), null);
      renderMatchdayCard();
    }
  );
}

/* ==========================================================================
   Language Application (English / Nepali)
   ========================================================================== */
function applyLanguage(nextLang) {
  state.lang = nextLang === 'ne' ? 'ne' : 'en';
  document.documentElement.lang = state.lang;
  document.title = t('pageTitle');

  try {
    localStorage.setItem('brothersfc_lang', state.lang);
  } catch {
    // Ignore storage errors
  }

  langButtons.forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    const translated = t(key);
    if (translated) el.textContent = translated;
  });

  syncStatTargets();
  updatePwaButtonsUI();
  applySiteChrome(state.siteSettings, state.lang);
  carouselApi?.refreshText();
  renderHonours();
  renderNews();
  renderNotifications();
  renderMatchdayCard();

  if (state.openArticleId && !articleModal.hidden) {
    openArticleModal(state.openArticleId, false);
  }

  if (!breakingToast.hidden) {
    toastMessage.textContent = state.reminderSet ? t('toastReminder') : t('toastInitial');
  }
}

langButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.lang !== state.lang) {
      applyLanguage(btn.dataset.lang);
    }
  });
});

/* ==========================================================================
   Honours Cabinet Rendering & Selection
   ========================================================================== */
const MAX_HOME_HONOURS = 4;

function renderHonours() {
  if (!honoursList) return;
  honoursList.innerHTML = '';

  const visibleHonours = state.honours.slice(0, MAX_HOME_HONOURS);

  if (!visibleHonours.some((h) => h.id === state.activeHonourId) && visibleHonours[0]) {
    state.activeHonourId = visibleHonours[0].id;
  }

  visibleHonours.forEach((item) => {
    const isActive = item.id === state.activeHonourId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `honour-row${isActive ? ' is-active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(isActive));
    btn.dataset.honourId = item.id;

    btn.innerHTML = `
      <span class="honour-row__year">${pick(item.year)}</span>
      <span>
        <span class="honour-row__title">${pick(item.title)}</span>
        <span class="honour-row__sub">${pick(item.competition)} · ${pick(item.opponent)}</span>
      </span>
      <span class="honour-row__score">
        <span>${pick(item.score)}</span>
        <span class="material-symbols-outlined" aria-hidden="true">chevron_right</span>
      </span>
    `;

    btn.addEventListener('click', () => selectHonour(item.id));
    honoursList.appendChild(btn);
  });

  const countBadge = document.getElementById('honoursTotalBadge');
  if (countBadge) {
    if (state.honours.length > MAX_HOME_HONOURS) {
      countBadge.textContent =
        state.lang === 'ne' ? `(${toNepaliDigits(state.honours.length)})` : `(${state.honours.length})`;
      countBadge.hidden = false;
    } else {
      countBadge.hidden = true;
    }
  }

  updateHonourSpotlight(false);
}

function selectHonour(id) {
  if (state.activeHonourId === id) return;
  state.activeHonourId = id;

  honoursList.querySelectorAll('.honour-row').forEach((row) => {
    const active = row.dataset.honourId === id;
    row.classList.toggle('is-active', active);
    row.setAttribute('aria-selected', String(active));
  });

  updateHonourSpotlight(true);
}

function updateHonourSpotlight(animate) {
  const honour = state.honours.find((h) => h.id === state.activeHonourId) || state.honours[0];
  if (!honour) return;

  const applyText = () => {
    spotlightYear.textContent = pick(honour.year);
    spotlightScore.textContent = pick(honour.score);
    spotlightTitle.textContent = pick(honour.title);
    spotlightDesc.textContent = pick(honour.desc);
    spotlightVenue.textContent = pick(honour.venue);
    spotlightOpponent.textContent = pick(honour.opponent);

    if (spotlightLink) {
      spotlightLink.href = `/honours?id=${encodeURIComponent(honour.id)}`;
    }

    if (honourPhoto && honour.image) {
      if (honourPhoto.getAttribute('src') !== honour.image) {
        honourPhoto.src = honour.image;
      }
      honourPhoto.alt = honour.imageAlt || pick(honour.title);
      attachMediaSkeleton(honourPhoto, honourPhotoFrame);
    }
  };

  if (animate) {
    honourSpotlight.style.opacity = '0.35';
    if (honourPhoto) honourPhoto.style.opacity = '0.45';
    window.setTimeout(() => {
      applyText();
      honourSpotlight.style.opacity = '1';
      if (honourPhoto) honourPhoto.style.opacity = '1';
    }, 120);
  } else {
    applyText();
  }
}

if (honourPhotoFrame) {
  honourPhotoFrame.classList.add('is-zoomable');
  honourPhotoFrame.addEventListener('click', (event) => {
    event.stopPropagation();
    const src = honourPhoto?.getAttribute('src');
    if (!src) return;
    openImageViewer({
      src,
      alt: honourPhoto.alt,
      title: spotlightTitle?.textContent || '',
      caption: `${spotlightYear?.textContent || ''} · ${spotlightScore?.textContent || ''} · ${spotlightVenue?.textContent || ''}`,
      shape: 'rect',
    });
  });
}

if (honourVisualCard) {
  honourVisualCard.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) return;
    if (window.getSelection()?.toString()) return;
    const targetUrl = `/honours?id=${encodeURIComponent(state.activeHonourId || '')}`;
    navigateWithModifiers(targetUrl, event);
  });

  honourVisualCard.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      if (event.target.closest('a, button')) return;
      event.preventDefault();
      window.location.href = `/honours?id=${encodeURIComponent(state.activeHonourId || '')}`;
    }
  });
}

/* ==========================================================================
   News Grid Rendering & Category Filtering
   ========================================================================== */
function renderNews() {
  if (!newsGrid) return;
  const filtered =
    state.activeFilter === 'all'
      ? state.newsItems
      : state.newsItems.filter((item) => item.category === state.activeFilter);

  newsGrid.innerHTML = '';

  filtered.slice(0, 4).forEach((article, idx) => {
    const isFeatured = state.activeFilter === 'all' && idx === 0;
    const articleUrl = `/news?id=${encodeURIComponent(article.id)}`;
    const card = document.createElement('article');
    card.className = `news-card${isFeatured ? ' news-card--featured' : ''} is-visible is-clickable`;
    card.style.setProperty('--delay', `${idx * 65}ms`);
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', pick(article.title));

    card.innerHTML = `
      <div class="news-card__media media-skeleton">
        <img
          src="${article.image}"
          alt="${article.imageAlt || pick(article.title)}"
          loading="${idx === 0 ? 'eager' : 'lazy'}"
          decoding="async"
        />
      </div>
      <div class="news-card__body">
        <div class="news-card__meta">
          <span class="news-chip">
            <span class="material-symbols-outlined" aria-hidden="true">${article.icon || 'article'}</span>
            ${pick(article.categoryLabel)}
          </span>
          <span>${pick(article.date)}</span>
        </div>
        <h3 class="news-card__title">${pick(article.title)}</h3>
        <p class="news-card__excerpt">${pick(article.excerpt)}</p>
        <div class="news-card__actions">
          <a href="${articleUrl}" class="news-card__action" data-article-id="${article.id}">
            <span>${t('readNotice')}</span>
            <span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>
          </a>
          <button type="button" class="news-card__share-btn" data-share-id="${article.id}" aria-label="${t('shareLabel')} ${pick(article.title)}">
            <span class="material-symbols-outlined" aria-hidden="true">share</span>
            <span>${t('shareLabel')}</span>
          </button>
        </div>
      </div>
    `;

    const mediaEl = card.querySelector('.news-card__media');
    const imgEl = mediaEl?.querySelector('img');
    attachMediaSkeleton(imgEl, mediaEl);

    card.querySelector('[data-share-id]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openShareModal(article, state.lang, state.siteSettings?.logo);
    });

    card.addEventListener('click', (event) => {
      if (event.target.closest('a, button')) return;
      if (window.getSelection()?.toString()) return;
      navigateWithModifiers(articleUrl, event);
    });

    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        if (event.target.closest('a, button')) return;
        event.preventDefault();
        window.location.href = articleUrl;
      }
    });

    newsGrid.appendChild(card);
  });
}

filterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextFilter = tab.dataset.filter;
    if (state.activeFilter === nextFilter) return;
    state.activeFilter = nextFilter;

    filterTabs.forEach((tb) => {
      const active = tb.dataset.filter === nextFilter;
      tb.classList.toggle('is-active', active);
      tb.setAttribute('aria-selected', String(active));
    });

    renderNews();
  });
});

/* ==========================================================================
   Club News Notification Center, PWA Push Alerts & Breaking Toast
   ========================================================================== */
function renderNotifications() {
  const unreadCount = state.notifications.filter((n) => n.unread).length;

  notifBadge.textContent = formatNum(unreadCount);
  notifBadge.hidden = unreadCount === 0;
  notifStatusText.textContent =
    unreadCount === 0
      ? t('allReadStatus')
      : unreadCount === 1
        ? t('unreadSingle')
        : t('unreadPlural')(unreadCount);

  markAllReadBtn.hidden = unreadCount === 0;

  notifList.innerHTML = '';

  state.notifications.forEach((notice) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `notif-item${notice.unread ? ' is-unread' : ''}`;

    btn.innerHTML = `
      <span class="notif-item__icon material-symbols-outlined" aria-hidden="true">
        ${notice.icon || 'campaign'}
      </span>
      <div>
        <div class="notif-item__top">
          <span class="notif-item__type">${pick(notice.type)}</span>
          <span class="notif-item__time">
            ${pick(notice.time)}
            ${notice.unread ? '<span class="unread-dot" aria-label="Unread"></span>' : ''}
          </span>
        </div>
        <p class="notif-item__title">${pick(notice.title)}</p>
        <p class="notif-item__summary">${pick(notice.summary)}</p>
      </div>
    `;

    btn.addEventListener('click', () => {
      notice.unread = false;
      renderNotifications();
      closeNotifPanel();
      if (notice.articleId && state.newsItems.some((a) => a.id === notice.articleId)) {
        openArticleModal(notice.articleId);
      } else {
        window.location.href = '/news';
      }
    });

    li.appendChild(btn);
    notifList.appendChild(li);
  });
}

function toggleNotifPanel(forceState) {
  const willOpen = typeof forceState === 'boolean' ? forceState : notifPanel.hidden;
  notifPanel.hidden = !willOpen;
  notifTrigger.setAttribute('aria-expanded', String(willOpen));
}

function closeNotifPanel() {
  toggleNotifPanel(false);
}

notifTrigger.addEventListener('click', (event) => {
  event.stopPropagation();
  toggleNotifPanel();
});

closeNotifBtn.addEventListener('click', closeNotifPanel);

markAllReadBtn.addEventListener('click', () => {
  state.notifications.forEach((n) => {
    n.unread = false;
  });
  renderNotifications();
});

viewAllNewsLink.addEventListener('click', closeNotifPanel);

document.addEventListener('click', (event) => {
  if (!notifPanel.hidden && !notifPanel.contains(event.target) && !notifTrigger.contains(event.target)) {
    closeNotifPanel();
  }
});

/* Breaking Toast Notification */
let toastArticleId = state.newsItems[0]?.id || 'night-5a-side-result';
let toastTimer = null;

function showToast(message, articleId = null) {
  toastMessage.textContent = message;
  toastArticleId = articleId;
  toastReadBtn.hidden = !articleId;
  breakingToast.hidden = false;

  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    hideToast();
  }, 8500);
}

function hideToast() {
  breakingToast.hidden = true;
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
}

toastDismissBtn.addEventListener('click', hideToast);

toastReadBtn.addEventListener('click', () => {
  hideToast();
  if (toastArticleId) {
    const linked = state.notifications.find((n) => n.articleId === toastArticleId);
    if (linked) {
      linked.unread = false;
      renderNotifications();
    }
    openArticleModal(toastArticleId);
  }
});

breakingToast.addEventListener('click', (event) => {
  if (!toastArticleId) return;
  if (event.target.closest('button, a')) return;
  toastReadBtn.click();
});

/* PWA Alerts Activation (Shared by Notify button & Notices Drawer) */
async function triggerEnablePwaAlerts() {
  const result = await enablePwaAlerts({
    confirmTitle: t('pwaWelcomeTitle'),
    confirmBody: t('pwaWelcomeBody'),
    url: '/news',
  });

  if (result.status === 'denied') {
    showToast(t('pwaBlockedToast'), null);
    return;
  }

  state.reminderSet = true;
  updatePwaButtonsUI();

  if (!state.notifications.some((n) => n.id === 'pwa-enabled')) {
    state.notifications.unshift({
      id: 'pwa-enabled',
      articleId: state.newsItems[0]?.id || null,
      type: { en: TRANSLATIONS.en.reminderNotifType, ne: TRANSLATIONS.ne.reminderNotifType },
      icon: 'notifications_active',
      time: { en: TRANSLATIONS.en.reminderNotifTime, ne: TRANSLATIONS.ne.reminderNotifTime },
      unread: true,
      title: { en: TRANSLATIONS.en.reminderNotifTitle, ne: TRANSLATIONS.ne.reminderNotifTitle },
      summary: { en: TRANSLATIONS.en.reminderNotifSummary, ne: TRANSLATIONS.ne.reminderNotifSummary },
    });
    renderNotifications();
  }

  showToast(t('toastReminder'), state.newsItems[0]?.id || null);
}

matchReminderBtn?.addEventListener('click', triggerEnablePwaAlerts);
pwaEnableAlertsBtn?.addEventListener('click', () => {
  closeNotifPanel();
  triggerEnablePwaAlerts();
});

onInstallAvailable(() => {
  if (pwaInstallBtn) pwaInstallBtn.hidden = false;
});

pwaInstallBtn?.addEventListener('click', () => {
  closeNotifPanel();
});

/* ==========================================================================
   Accessible Article Reader Modal
   ========================================================================== */
function openArticleModal(articleId, focusModal = true) {
  const article = state.newsItems.find((item) => item.id === articleId);
  if (!article) return;

  state.openArticleId = articleId;
  modalCategory.textContent = `${pick(article.categoryLabel)} · ${t('modalBrandSuffix')}`;
  modalTitle.textContent = pick(article.title);
  modalMeta.textContent = `${pick(article.date)} · ${pick(article.readTime)}`;

  if (article.image) {
    modalImage.src = article.image;
    modalImage.alt = article.imageAlt || pick(article.title);
    modalImageWrap.hidden = false;
    attachMediaSkeleton(modalImage, modalImageWrap);
  } else {
    modalImageWrap.hidden = true;
  }

  const paragraphs = pick(article.body) || [];
  modalBody.innerHTML = (Array.isArray(paragraphs) ? paragraphs : [paragraphs])
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join('');

  if (modalHeaderShareBtn) {
    modalHeaderShareBtn.onclick = () => {
      openShareModal(article, state.lang, state.siteSettings?.logo);
    };
  }

  if (modalRelatedSection && modalRelatedList) {
    const others = state.newsItems
      .filter((item) => item.id !== article.id)
      .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category))
      .slice(0, 3);

    if (others.length > 0) {
      if (modalRelatedHeading) {
        modalRelatedHeading.textContent = state.lang === 'ne' ? 'थप सम्बन्धित समाचार' : 'Related Club News';
      }
      modalRelatedList.innerHTML = others
        .map(
          (rel) => `
            <button type="button" class="modal-related__item" data-related-id="${rel.id}">
              ${rel.image ? `<img class="modal-related__thumb" src="${rel.image}" alt="" loading="lazy" />` : ''}
              <div class="modal-related__copy">
                <span class="modal-related__meta">${pick(rel.categoryLabel)} · ${pick(rel.date)}</span>
                <strong class="modal-related__title">${pick(rel.title)}</strong>
              </div>
              <span class="material-symbols-outlined modal-related__arrow" aria-hidden="true">arrow_forward</span>
            </button>
          `
        )
        .join('');

      modalRelatedList.querySelectorAll('[data-related-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openArticleModal(btn.dataset.relatedId, false);
          if (modalCard) modalCard.scrollTop = 0;
        });
      });

      modalRelatedSection.hidden = false;
    } else {
      modalRelatedSection.hidden = true;
    }
  }

  articleModal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (focusModal) {
    modalCard?.focus({ preventScroll: true });
  }
}

function closeArticleModal() {
  articleModal.hidden = true;
  state.openArticleId = null;
  document.body.style.overflow = '';
}

modalCloseBtn.addEventListener('click', closeArticleModal);

if (modalImageWrap) {
  modalImageWrap.classList.add('is-zoomable');
  modalImageWrap.addEventListener('click', () => {
    const src = modalImage?.getAttribute('src');
    if (!src) return;
    openImageViewer({
      src,
      alt: modalImage.alt,
      title: modalTitle?.textContent || '',
      caption: modalMeta?.textContent || '',
      shape: 'rect',
    });
  });
}

articleModal.addEventListener('click', (event) => {
  if (event.target === articleModal) {
    closeArticleModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!articleModal.hidden) closeArticleModal();
    if (!notifPanel.hidden) closeNotifPanel();
  }
});

/* Mobile Navigation Drawer */
menuTrigger.addEventListener('click', () => {
  const willOpen = mobileNav.hidden;
  mobileNav.hidden = !willOpen;
  menuTrigger.setAttribute('aria-expanded', String(willOpen));
});

mobileNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    mobileNav.hidden = true;
    menuTrigger.setAttribute('aria-expanded', 'false');
  });
});

/* ==========================================================================
   Scroll Choreography: Intersection Reveals, Count-Up, Progress & Parallax
   ========================================================================== */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initScrollReveals() {
  const revealNodes = document.querySelectorAll('[data-reveal]');

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
  );

  revealNodes.forEach((node) => revealObserver.observe(node));
}

function initStatCounters() {
  const statNodes = document.querySelectorAll('[data-count]');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

  const animateValue = (el) => {
    const target = Number(el.dataset.count);
    const pad = Number(el.dataset.pad || 0);
    const suffix = el.dataset.suffix || '';
    const duration = 900;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      el.textContent = `${formatNum(current, pad)}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  const statObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateValue(entry.target);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.45 }
  );

  statNodes.forEach((node) => statObserver.observe(node));
}

function initActiveSectionSpy() {
  const sections = ['club', 'matchday']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const updateActive = () => {
    const marker = window.scrollY + window.innerHeight * 0.34;
    let activeId = '';

    for (const sec of sections) {
      if (sec.offsetTop <= marker) {
        activeId = sec.id;
      }
    }

    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href?.startsWith('#')) {
        link.classList.toggle('is-active', activeId !== '' && href === `#${activeId}`);
      }
    });
  };

  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();
}

function initScrollLinkedEffects() {
  const parallaxImgs = Array.from(document.querySelectorAll('.parallax-img'));
  let ticking = false;

  const update = () => {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;

    scrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    siteHeader.classList.toggle('is-scrolled', scrollY > 36);

    if (!prefersReducedMotion) {
      const vh = window.innerHeight;
      parallaxImgs.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (rect.bottom < -40 || rect.top > vh + 40) return;
        const speed = Number(img.dataset.parallax || 0.06);
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-28, Math.min(28, centerOffset * speed * -1));
        img.style.transform = `scale(1.08) translate3d(0, ${shift.toFixed(1)}px, 0)`;
      });
    }

    ticking = false;
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

/* ==========================================================================
   Hero Full-Viewport Background Image Carousel (Dynamic Slides Support)
   ========================================================================== */
function initHeroCarousel() {
  if (!heroCarousel || !carouselViewport) return null;

  let autoTimer = null;
  let touchStartX = 0;
  let slideEls = [];
  let dotEls = [];

  function stopAuto() {
    if (autoTimer) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function restartAuto() {
    stopAuto();
    if (prefersReducedMotion || state.heroSlides.length <= 1) return;
    autoTimer = window.setInterval(() => goTo(state.carouselIndex + 1), 5400);
  }

  function updateUI() {
    const slides = state.heroSlides;
    if (!slides.length) return;
    if (state.carouselIndex >= slides.length) state.carouselIndex = 0;

    const slide = slides[state.carouselIndex];
    slideEls.forEach((el, idx) => el.classList.toggle('is-active', idx === state.carouselIndex));
    dotEls.forEach((dot, idx) => {
      const active = idx === state.carouselIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    carouselTag.textContent = pick(slide.tag);
    carouselTitle.textContent = pick(slide.title);
    carouselCounter.textContent = `${formatNum(state.carouselIndex + 1, 2)} / ${formatNum(
      slides.length,
      2
    )}`;
  }

  function goTo(index) {
    const len = state.heroSlides.length;
    if (!len) return;
    state.carouselIndex = (index + len) % len;
    updateUI();
  }

  function rebuildSlides() {
    const slides = state.heroSlides;
    if (state.carouselIndex >= slides.length) state.carouselIndex = 0;

    // Preserve pre-rendered SSR-like initial slide 0 to prevent any flicker/reload
    const existingFirst = carouselViewport.querySelector('[data-initial-slide="true"]');
    const existingFirstSrc = existingFirst?.querySelector('img')?.getAttribute('src');
    const canReuseFirst = Boolean(existingFirst && slides[0] && existingFirstSrc === slides[0].src);

    if (canReuseFirst) {
      Array.from(carouselViewport.children).forEach((child) => {
        if (child !== existingFirst) child.remove();
      });
    } else {
      carouselViewport.innerHTML = '';
    }
    carouselDots.innerHTML = '';

    slideEls = slides.map((slide, idx) => {
      if (idx === 0 && canReuseFirst) {
        existingFirst.classList.toggle('is-active', state.carouselIndex === 0);
        const firstImg = existingFirst.querySelector('img');
        if (firstImg) {
          firstImg.alt = slide.alt || pick(slide.title);
          attachMediaSkeleton(firstImg, existingFirst);
        }
        return existingFirst;
      }

      const el = document.createElement('div');
      el.className = `carousel-slide media-skeleton${idx === state.carouselIndex ? ' is-active' : ''}`;
      el.innerHTML = `<img src="${slide.src}" alt="${slide.alt || pick(slide.title)}" loading="eager" ${idx === 0 ? 'fetchpriority="high" decoding="sync"' : 'decoding="async"'} />`;
      attachMediaSkeleton(el.querySelector('img'), el);
      carouselViewport.appendChild(el);
      return el;
    });

    dotEls = slides.map((slide, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `carousel-dot${idx === state.carouselIndex ? ' is-active' : ''}`;
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-selected', String(idx === state.carouselIndex));
      dot.setAttribute('aria-label', `Show slide ${idx + 1}`);
      dot.addEventListener('click', () => {
        goTo(idx);
        restartAuto();
      });
      carouselDots.appendChild(dot);
      return dot;
    });

    updateUI();
    restartAuto();
  }

  carouselPrev?.addEventListener('click', () => {
    goTo(state.carouselIndex - 1);
    restartAuto();
  });

  carouselNext?.addEventListener('click', () => {
    goTo(state.carouselIndex + 1);
    restartAuto();
  });

  carouselExpand?.addEventListener('click', () => {
    const slide = state.heroSlides[state.carouselIndex];
    if (!slide?.src) return;
    openImageViewer({
      src: slide.src,
      alt: slide.alt || pick(slide.title),
      title: pick(slide.title),
      caption: pick(slide.tag),
      shape: 'rect',
    });
  });

  heroCarousel.addEventListener('mouseenter', stopAuto);
  heroCarousel.addEventListener('mouseleave', restartAuto);

  heroCarousel.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true }
  );

  heroCarousel.addEventListener(
    'touchend',
    (e) => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      if (Math.abs(dx) > 40) {
        goTo(dx < 0 ? state.carouselIndex + 1 : state.carouselIndex - 1);
        restartAuto();
      }
    },
    { passive: true }
  );

  rebuildSlides();

  return { refreshText: updateUI, rebuildSlides };
}

/* ==========================================================================
   Three.js Experiences (Code-Split for Instant First Paint + Hero Image)
   ========================================================================== */
function initThreeExperiences() {
  // Defer ambient flare WebGL slightly so hero image & main thread stay instant
  const mountAmbient = () => {
    import('./three/heroAmbientScene.js')
      .then(({ initHeroAmbientScene }) => {
        initHeroAmbientScene(heroAmbientCanvas);
      })
      .catch(() => {});
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(mountAmbient, { timeout: 650 });
  } else {
    window.setTimeout(mountAmbient, 120);
  }

  // Lazy-mount 3D Jersey chunk right before user scrolls near #club
  let jerseyBootPromise = null;
  let pendingView = null;
  let pendingNum = null;

  const ensureJerseyViewer = () => {
    if (jerseyViewer) return Promise.resolve(jerseyViewer);
    if (!jerseyBootPromise) {
      jerseyBootPromise = import('./three/jerseyScene.js')
        .then(({ initJerseyScene }) => {
          jerseyViewer = initJerseyScene(jerseyCanvas, {
            onAutoRotateChange(isRotating) {
              if (!jerseySpinToggle) return;
              jerseySpinToggle.classList.toggle('is-active', isRotating);
              jerseySpinToggle.setAttribute('aria-pressed', String(isRotating));
            },
          });
          jerseyStage?.classList.add('is-ready');
          if (pendingNum) jerseyViewer?.setNumber(pendingNum);
          if (pendingView) jerseyViewer?.setView(pendingView);
          return jerseyViewer;
        })
        .catch(() => {
          jerseyStage?.classList.add('is-ready');
          return null;
        });
    }
    return jerseyBootPromise;
  };

  if (jerseyStage && 'IntersectionObserver' in window) {
    const jerseyObserver = new IntersectionObserver(
      (entries, observer) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          ensureJerseyViewer();
        }
      },
      { rootMargin: '450px 0px' }
    );
    jerseyObserver.observe(jerseyStage);
  } else {
    ensureJerseyViewer();
  }

  jerseyViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.jerseyView;
      pendingView = view;
      ensureJerseyViewer().then((viewer) => viewer?.setView(view));
      jerseyViewBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  jerseySpinToggle?.addEventListener('click', () => {
    ensureJerseyViewer().then((viewer) => {
      const rotating = viewer?.toggleAutoRotate();
      if (rotating) {
        jerseyViewBtns.forEach((b) => b.classList.remove('is-active'));
      }
    });
  });

  jerseyNumBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const num = btn.dataset.jerseyNum;
      pendingNum = num;
      ensureJerseyViewer().then((viewer) => viewer?.setNumber(num));
      jerseyNumBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });
}

/* ==========================================================================
   Hydrate Live Dynamic Content (Vercel Blob -> GitHub -> content.json)
   Only re-renders sections whose data changed to avoid any image flash.
   ========================================================================== */
async function hydrateLiveContent() {
  const { content } = await loadClubContent();

  const statsChanged = JSON.stringify(content.stats) !== JSON.stringify(state.stats);
  const chromeChanged = JSON.stringify(content.siteSettings) !== JSON.stringify(state.siteSettings);
  const slidesChanged = JSON.stringify(content.heroSlides) !== JSON.stringify(state.heroSlides);
  const honoursChanged = JSON.stringify(content.honours) !== JSON.stringify(state.honours);
  const newsChanged = JSON.stringify(content.newsItems) !== JSON.stringify(state.newsItems);
  const notifsChanged = JSON.stringify(content.notifications) !== JSON.stringify(state.notifications);
  const matchesChanged = JSON.stringify(content.matches || []) !== JSON.stringify(state.matches);

  state.stats = { ...content.stats };
  state.siteSettings = content.siteSettings;
  state.heroSlides = content.heroSlides;
  state.honours = content.honours;
  state.newsItems = content.newsItems;
  state.matches = content.matches || [];
  if (notifsChanged) {
    state.notifications = content.notifications.map((n) => ({ ...n }));
  }
  if (!state.honours.some((h) => h.id === state.activeHonourId)) {
    state.activeHonourId = content.honours[0]?.id || '';
  }

  if (chromeChanged) applySiteChrome(state.siteSettings, state.lang);
  if (statsChanged) syncStatTargets();
  if (slidesChanged) carouselApi?.rebuildSlides();
  if (honoursChanged) renderHonours();
  if (newsChanged) renderNews();
  if (notifsChanged) renderNotifications();
  if (matchesChanged) syncMatchAlerts();

  // Gently warm browser cache for all remaining club photos
  preloadImages([
    ...state.heroSlides.map((s) => s.src),
    ...state.honours.map((h) => h.image),
    ...state.newsItems.map((n) => n.image),
  ]);

  if (state.notifications[0]) {
    notifyIfNewClubPost(state.notifications[0], state.lang);
  }
}

/* ==========================================================================
   Mobile-Only Split-Fade Club Badge Opening Intro
   ========================================================================== */
function initMobileSplash() {
  const splash = document.getElementById('mobileSplash');
  if (!splash || splash.hidden) return;

  const isPreview = window.location.search.includes('preview-splash=1');
  if (!isPreview && (window.innerWidth > 720 || prefersReducedMotion)) {
    splash.hidden = true;
    return;
  }
  if (isPreview) splash.classList.add('is-preview');

  try {
    sessionStorage.setItem('bfc_mobile_splash', '1');
  } catch {
    // ignore
  }

  let opened = false;
  const openSplash = () => {
    if (opened) return;
    opened = true;
    splash.classList.add('is-opening');
    window.setTimeout(() => {
      splash.hidden = true;
    }, 700);
  };

  splash.addEventListener('click', openSplash);

  // Wait briefly for the hero photo + crest entrance, then split-fade open smoothly
  const firstHeroImg = document.querySelector('#carouselViewport img');
  const minHold = new Promise((r) => window.setTimeout(r, 520));
  const imgReady =
    firstHeroImg && !(firstHeroImg.complete && firstHeroImg.naturalWidth > 0)
      ? new Promise((r) => {
          const done = () => r();
          firstHeroImg.addEventListener('load', done, { once: true });
          firstHeroImg.addEventListener('error', done, { once: true });
          window.setTimeout(done, 950);
        })
      : Promise.resolve();

  Promise.all([minHold, imgReady]).then(openSplash);
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */
initMobileSplash();
carouselApi = initHeroCarousel();
applyLanguage(state.lang);
syncMatchAlerts();
initScrollReveals();
initStatCounters();
initActiveSectionSpy();
initScrollLinkedEffects();
initThreeExperiences();
hydrateLiveContent();

window.setTimeout(() => {
  const latestTitle = state.notifications[0]?.title
    ? pick(state.notifications[0].title)
    : t('toastInitial');
  const latestArticle = state.notifications[0]?.articleId || state.newsItems[0]?.id || null;
  showToast(latestTitle, latestArticle);
}, 1400);
