import { computeMatchAlertMilestones, getDueMatchAlerts } from './matchSchedule.js';

const ALERTS_ENABLED_KEY = 'brothersfc_pwa_alerts';
const LAST_NOTIFIED_ID_KEY = 'brothersfc_last_notified_id';
const MATCH_ALERTS_SENT_KEY = 'brothersfc_match_alerts_sent_v1';

let swRegistration = null;
let deferredInstallPrompt = null;
const installListeners = new Set();

export function initPwa() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          swRegistration = reg;
        })
        .catch(() => {
          // Ignore SW registration failure in unsupported contexts
        });
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installListeners.forEach((cb) => cb(true));
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installListeners.forEach((cb) => cb(false));
  });
}

export function onInstallAvailable(callback) {
  installListeners.add(callback);
  if (deferredInstallPrompt) callback(true);
}

export async function promptInstallApp() {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installListeners.forEach((cb) => cb(false));
  return choice?.outcome === 'accepted';
}

export function arePwaAlertsEnabled() {
  try {
    return (
      localStorage.getItem(ALERTS_ENABLED_KEY) === '1' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    );
  } catch {
    return false;
  }
}

export async function showPwaNotification({ title, body, url = '/news', tag = 'brothers-fc' }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;

  const options = {
    body,
    icon: '/images/pwa-192.png',
    badge: '/images/pwa-192.png',
    tag,
    data: { url },
  };

  try {
    if (!swRegistration && 'serviceWorker' in navigator) {
      swRegistration = await navigator.serviceWorker.ready;
    }
    if (swRegistration?.showNotification) {
      await swRegistration.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Enables native browser/PWA notifications when user taps "Notify Me" / "Enable Alerts".
 */
export async function enablePwaAlerts({ confirmTitle, confirmBody, url = '/news' }) {
  if (!('Notification' in window)) {
    return { status: 'unsupported' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return { status: permission };
  }

  try {
    localStorage.setItem(ALERTS_ENABLED_KEY, '1');
  } catch {
    // ignore
  }

  await showPwaNotification({
    title: confirmTitle,
    body: confirmBody,
    url,
    tag: 'brothers-fc-welcome',
  });

  return { status: 'granted' };
}

/**
 * Checks if the club published a brand-new notice/news item since the user's last visit,
 * and delivers a real PWA notification automatically when alerts are enabled.
 */
export async function notifyIfNewClubPost(latestNotification, lang = 'en') {
  if (!latestNotification?.id || !arePwaAlertsEnabled()) return;

  try {
    const lastId = localStorage.getItem(LAST_NOTIFIED_ID_KEY);
    if (lastId && lastId !== latestNotification.id) {
      const title =
        typeof latestNotification.title === 'object'
          ? latestNotification.title[lang] || latestNotification.title.en
          : latestNotification.title;
      const body =
        typeof latestNotification.summary === 'object'
          ? latestNotification.summary[lang] || latestNotification.summary.en
          : latestNotification.summary;
      const target = latestNotification.articleId
        ? `/news?id=${encodeURIComponent(latestNotification.articleId)}`
        : '/news';

      await showPwaNotification({
        title: `Brothers FC · ${title}`,
        body,
        url: target,
        tag: `brothers-fc-${latestNotification.id}`,
      });
    }
    localStorage.setItem(LAST_NOTIFIED_ID_KEY, latestNotification.id);
  } catch {
    // Ignore storage errors
  }
}

/* ==========================================================================
   Exact-Time Client Matchday Notification Scheduler (Morning, 1h, 30m, Kickoff)
   ========================================================================== */
let matchAlertTimers = [];
let matchAlertInterval = null;
let matchVisibilityHandler = null;

function readLocalSentMatchAlerts() {
  try {
    const raw = localStorage.getItem(MATCH_ALERTS_SENT_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveLocalSentMatchAlerts(sentSet) {
  try {
    localStorage.setItem(MATCH_ALERTS_SENT_KEY, JSON.stringify(Array.from(sentSet).slice(-80)));
  } catch {
    // ignore
  }
}

export function startMatchReminderScheduler(matches, getLang = () => 'en', onAlert = null) {
  matchAlertTimers.forEach((id) => window.clearTimeout(id));
  matchAlertTimers = [];
  if (matchAlertInterval) {
    window.clearInterval(matchAlertInterval);
    matchAlertInterval = null;
  }
  if (matchVisibilityHandler) {
    document.removeEventListener('visibilitychange', matchVisibilityHandler);
    window.removeEventListener('focus', matchVisibilityHandler);
    matchVisibilityHandler = null;
  }

  if (!Array.isArray(matches) || matches.length === 0) return;

  const sentSet = readLocalSentMatchAlerts();

  const fireMilestone = async (match, milestone) => {
    if (sentSet.has(milestone.key)) return;
    sentSet.add(milestone.key);
    saveLocalSentMatchAlerts(sentSet);

    const lang = getLang() === 'ne' ? 'ne' : 'en';
    const title = milestone.title[lang] || milestone.title.en;
    const body = milestone.summary[lang] || milestone.summary.en;

    if (arePwaAlertsEnabled()) {
      await showPwaNotification({
        title,
        body,
        url: '/matchday',
        tag: `brothers-fc-${milestone.key}`,
      });
    }

    if (typeof onAlert === 'function') {
      onAlert(milestone, match);
    }
  };

  const checkDueNow = () => {
    const dueNow = getDueMatchAlerts(matches, Date.now(), sentSet, { ignoreServerSent: true });
    dueNow.forEach(({ match, milestone }) => {
      fireMilestone(match, milestone);
    });
  };

  // 1. Fire any currently due alerts right now (even if server cron already logged them)
  checkDueNow();

  // 2. Schedule exact-millisecond timers for upcoming milestones within the next 24h
  const nowMs = Date.now();
  const maxAheadMs = 24 * 60 * 60 * 1000;
  for (const match of matches) {
    const milestones = computeMatchAlertMilestones(match);
    for (const milestone of milestones) {
      if (sentSet.has(milestone.key)) continue;
      const delay = milestone.targetMs - nowMs;
      if (delay > 0 && delay <= maxAheadMs) {
        const timerId = window.setTimeout(() => {
          fireMilestone(match, milestone);
        }, delay);
        matchAlertTimers.push(timerId);
      }
    }
  }

  // 3. Catch-up check when phone wakes / tab regains focus, plus 60s heartbeat
  matchVisibilityHandler = () => {
    if (document.visibilityState === 'visible') checkDueNow();
  };
  document.addEventListener('visibilitychange', matchVisibilityHandler);
  window.addEventListener('focus', matchVisibilityHandler);
  matchAlertInterval = window.setInterval(checkDueNow, 60 * 1000);
}
