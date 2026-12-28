import { getInstantContent, loadClubContent } from './contentLoader.js';
import { TRANSLATIONS, toNepaliDigits } from './i18n.js';
import { formatKickoffNepal, getNextActiveMatch } from './matchSchedule.js';
import { arePwaAlertsEnabled, enablePwaAlerts, initPwa, notifyIfNewClubPost, startMatchReminderScheduler } from './pwa.js';
import { applySiteChrome } from './siteChrome.js';

initPwa();

let currentLang = localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
let matches = getInstantContent().matches || [];

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS.en[key] || '';
}

function pick(field) {
  if (field && typeof field === 'object' && !Array.isArray(field)) {
    return field[currentLang] ?? field.en ?? '';
  }
  return field ?? '';
}

function showPageToast(msg) {
  const toast = document.getElementById('matchToast');
  const text = document.getElementById('matchToastText');
  if (!toast || !text) return;
  text.textContent = msg;
  toast.hidden = false;
  window.setTimeout(() => {
    toast.hidden = true;
  }, 5000);
}

document.getElementById('matchToastClose')?.addEventListener('click', () => {
  const toast = document.getElementById('matchToast');
  if (toast) toast.hidden = true;
});

function renderFeaturedMatch() {
  const nextMatch = getNextActiveMatch(matches);
  const badgeIcon = document.getElementById('matchBadgeIcon');
  const badgeText = document.getElementById('matchBadgeText');
  const venueText = document.getElementById('matchVenueText');
  const vsText = document.getElementById('matchVsText');
  const oppText = document.getElementById('matchOpponentText');
  const dateText = document.getElementById('matchDateText');
  const kickoffText = document.getElementById('matchKickoffText');

  if (!nextMatch) {
    if (badgeIcon) badgeIcon.textContent = 'task_alt';
    if (badgeText) badgeText.textContent = t('matchBadge');
    if (venueText) venueText.textContent = t('matchVenue');
    if (vsText) vsText.textContent = '·';
    if (oppText) oppText.textContent = t('matchTitleEvent');
    if (dateText) dateText.textContent = t('matchDate');
    if (kickoffText) kickoffText.textContent = t('matchContact');
    return;
  }

  const kickoffMs = Date.parse(nextMatch.kickoffAt);
  const isLive = nextMatch.status === 'live' || (Number.isFinite(kickoffMs) && Date.now() >= kickoffMs);

  if (badgeIcon) badgeIcon.textContent = isLive ? 'sports_soccer' : 'event_upcoming';
  if (badgeText) {
    const comp = pick(nextMatch.competition) || (currentLang === 'ne' ? 'आगामी खेल' : 'UPCOMING MATCH');
    badgeText.textContent = isLive
      ? currentLang === 'ne'
        ? `लाइभ · ${comp}`
        : `LIVE NOW · ${comp}`
      : `${currentLang === 'ne' ? 'आगामी खेल' : 'NEXT MATCH'} · ${comp}`;
  }
  if (venueText) venueText.textContent = pick(nextMatch.venue) || 'Khajura-4, Banke';
  if (vsText) vsText.textContent = currentLang === 'ne' ? 'विरुद्ध' : 'VS';
  if (oppText) oppText.textContent = (pick(nextMatch.opponent) || '').toUpperCase();
  if (dateText) {
    dateText.textContent = isLive
      ? currentLang === 'ne'
        ? 'खेल सुरु भयो!'
        : 'MATCH STARTED'
      : formatKickoffNepal(nextMatch.kickoffAt, currentLang);
  }
  if (kickoffText) {
    kickoffText.textContent =
      currentLang === 'ne'
        ? 'स्वचालित सूचना: बिहान ७–८ · १ घण्टा · ३० मिनेट · किकअफ'
        : 'ALERTS: 7–8 AM · 1 HR · 30 MIN · EXACT KICKOFF';
  }
}

function renderMatchesTable() {
  const body = document.getElementById('matchScheduleBody');
  const scrollWrap = document.getElementById('matchTableScroll');
  const emptyState = document.getElementById('matchEmptyState');
  const countEl = document.getElementById('matchTableCount');
  const kickerEl = document.getElementById('matchTableKicker');
  const titleEl = document.getElementById('matchTableTitle');

  if (!body || !scrollWrap || !emptyState) return;
  const isNe = currentLang === 'ne';

  if (kickerEl) {
    kickerEl.textContent = isNe ? 'खेल तालिका · नेपाल समय' : 'MATCHDAY CRON SCHEDULE · NEPAL TIME';
  }
  if (titleEl) {
    titleEl.textContent = isNe ? 'सबै सूचीकृत खेलहरू' : 'ALL LISTED MATCHES';
  }
  if (countEl) {
    countEl.textContent = isNe
      ? `${toNepaliDigits(matches.length)} खेल`
      : `${matches.length} ${matches.length === 1 ? 'Match' : 'Matches'}`;
  }

  const thLabels = isNe
    ? ['खेल', 'प्रकार / प्रतियोगिता', 'स्थान', 'मिति र समय (NST)', 'अवस्था']
    : ['Match', 'Type / Competition', 'Place', 'Date & Time (NST)', 'Status'];
  ['thMatch', 'thType', 'thPlace', 'thTime', 'thStatus'].forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.textContent = thLabels[i];
  });

  if (matches.length === 0) {
    scrollWrap.hidden = true;
    emptyState.hidden = false;
    emptyState.textContent = isNe
      ? 'अहिले कुनै खेल तालिका थपिएको छैन। '
      : 'No matches scheduled right now.';
    return;
  }

  scrollWrap.hidden = false;
  emptyState.hidden = true;

  const nowMs = Date.now();
  const twoHoursMs = 2 * 60 * 60 * 1000;

  const sorted = [...matches].sort((a, b) => {
    const ta = Date.parse(a.kickoffAt) || 0;
    const tb = Date.parse(b.kickoffAt) || 0;
    const aEnded = a.status === 'completed' || (ta && nowMs > ta + twoHoursMs);
    const bEnded = b.status === 'completed' || (tb && nowMs > tb + twoHoursMs);
    if (aEnded !== bEnded) return aEnded ? 1 : -1;
    return aEnded ? tb - ta : ta - tb;
  });

  body.innerHTML = sorted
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

      const opp = pick(m.opponent) || 'TBA';
      const comp = pick(m.competition) || (isNe ? 'म्याचडे' : 'Matchday');
      const venue = pick(m.venue) || 'Khajura-4, Banke';
      const timeLabel = formatKickoffNepal(m.kickoffAt, currentLang) || '—';

      return `
        <tr>
          <td data-label="${thLabels[0]}"><strong>Brothers FC vs ${opp}</strong></td>
          <td data-label="${thLabels[1]}">${comp}</td>
          <td data-label="${thLabels[2]}">${venue}</td>
          <td data-label="${thLabels[3]}">${timeLabel}</td>
          <td data-label="${thLabels[4]}">
            <span class="match-status-pill match-status-pill--${stateKey}">${statusText}</span>
          </td>
        </tr>
      `;
    })
    .join('');
}

function updateAlertsUI() {
  const enabled = arePwaAlertsEnabled();
  const topBtn = document.getElementById('pwaAlertsTopBtn');
  const labelEl = document.getElementById('matchReminderLabel');
  if (topBtn) topBtn.classList.toggle('is-active', enabled);
  if (labelEl) labelEl.textContent = enabled ? t('pwaAlertsOn') : t('notifyBtn');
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

  renderFeaturedMatch();
  renderMatchesTable();
  updateAlertsUI();
  applySiteChrome(getInstantContent().siteSettings, currentLang);
}

document.querySelectorAll('.lang-toggle__btn').forEach((btn) => {
  btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
});

async function handleEnableAlerts() {
  const res = await enablePwaAlerts({
    confirmTitle: t('pwaWelcomeTitle'),
    confirmBody: t('pwaWelcomeBody'),
    url: '/matchday',
  });
  updateAlertsUI();
  showPageToast(res.status === 'granted' ? t('toastReminder') : t('pwaBlockedToast'));
}

document.getElementById('matchReminderBtn')?.addEventListener('click', handleEnableAlerts);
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

applyLanguage(currentLang);
loadClubContent().then(({ content }) => {
  matches = content.matches || [];
  applySiteChrome(content.siteSettings, currentLang);
  renderFeaturedMatch();
  renderMatchesTable();
  if (content.notifications?.[0]) {
    notifyIfNewClubPost(content.notifications[0], currentLang);
  }
  startMatchReminderScheduler(
    matches,
    () => currentLang,
    (milestone) => {
      showPageToast(pick(milestone.title));
      renderFeaturedMatch();
      renderMatchesTable();
    }
  );
});
