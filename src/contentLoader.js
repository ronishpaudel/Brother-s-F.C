import { HERO_SLIDES, HONOURS, NEWS_ITEMS, INITIAL_NOTIFICATIONS } from './data.js';

export const DEFAULT_STATS = {
  finals: 4,
  podiums: 2,
  squad: 28,
  followers: 517,
};

export const LOCAL_PREVIEW_KEY = 'brothersfc_local_cms_v1';

export function getBundledContent() {
  return {
    updatedAt: null,
    stats: { ...DEFAULT_STATS },
    heroSlides: HERO_SLIDES.map((s, idx) => ({ id: s.id || `slide-${idx}`, ...s })),
    honours: HONOURS.map((h) => ({ ...h })),
    newsItems: NEWS_ITEMS.map((n) => ({ ...n })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
  };
}

function normalizeContent(raw) {
  const fallback = getBundledContent();
  if (!raw || typeof raw !== 'object') return fallback;

  return {
    updatedAt: raw.updatedAt || null,
    updatedBy: raw.updatedBy || null,
    stats: {
      finals: Number(raw.stats?.finals ?? fallback.stats.finals),
      podiums: Number(raw.stats?.podiums ?? fallback.stats.podiums),
      squad: Number(raw.stats?.squad ?? fallback.stats.squad),
      followers: Number(raw.stats?.followers ?? fallback.stats.followers),
    },
    heroSlides: Array.isArray(raw.heroSlides) && raw.heroSlides.length > 0 ? raw.heroSlides : fallback.heroSlides,
    honours: Array.isArray(raw.honours) && raw.honours.length > 0 ? raw.honours : fallback.honours,
    newsItems: Array.isArray(raw.newsItems) && raw.newsItems.length > 0 ? raw.newsItems : fallback.newsItems,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : fallback.notifications,
  };
}

/**
 * Loads dynamic club content with zero-DB hybrid fallback chain:
 * 1. Live Vercel API (/api/content -> Vercel Blob primary, GitHub fallback)
 * 2. Static /content.json (shipped with the repo / Vite build)
 * 3. Bundled defaults in src/data.js
 */
export async function loadClubContent() {
  // Support instant local testing via /dashboard when running vite dev locally
  const isLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocal) {
    try {
      const localDraft = localStorage.getItem(LOCAL_PREVIEW_KEY);
      if (localDraft) {
        return { source: 'local-preview', content: normalizeContent(JSON.parse(localDraft)) };
      }
    } catch {
      // Ignore storage error
    }
  }

  // 1. Try live serverless endpoint (Vercel Blob -> GitHub)
  try {
    const apiRes = await fetch('/api/content', { cache: 'no-store' });
    if (apiRes.ok) {
      const ct = apiRes.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const payload = await apiRes.json();
        if (payload?.data) {
          return { source: payload.source || 'api', content: normalizeContent(payload.data) };
        }
      }
    }
  } catch {
    // Fall through cleanly to static /content.json
  }

  // 2. Fallback to static /content.json
  try {
    const staticRes = await fetch(`/content.json?t=${Date.now()}`, { cache: 'no-store' });
    if (staticRes.ok) {
      const json = await staticRes.json();
      return { source: 'static-json', content: normalizeContent(json) };
    }
  } catch {
    // Fall through to bundled data
  }

  // 3. Bundled safe fallback
  return { source: 'bundled', content: getBundledContent() };
}
