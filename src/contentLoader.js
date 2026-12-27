import {
  HERO_SLIDES,
  HONOURS,
  NEWS_ITEMS,
  INITIAL_NOTIFICATIONS,
  DEFAULT_ABOUT,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TEAM_MEMBERS,
  DEFAULT_MATCHES,
} from './data.js';

export const DEFAULT_STATS = {
  finals: 5,
  podiums: 2,
  squad: 28,
  followers: 517,
};

export const LOCAL_PREVIEW_KEY = 'brothersfc_local_cms_v2';
export const CONTENT_CACHE_KEY = 'brothersfc_content_cache_v3';

export function getBundledContent() {
  return {
    updatedAt: null,
    stats: { ...DEFAULT_STATS },
    siteSettings: {
      logo: DEFAULT_SITE_SETTINGS.logo,
      footerNote: { ...DEFAULT_SITE_SETTINGS.footerNote },
      socials: { ...DEFAULT_SITE_SETTINGS.socials },
    },
    heroSlides: HERO_SLIDES.map((s, idx) => ({ id: s.id || `slide-${idx}`, ...s })),
    honours: HONOURS.map((h) => ({ ...h })),
    newsItems: NEWS_ITEMS.map((n) => ({ ...n })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
    teamMembers: DEFAULT_TEAM_MEMBERS.map((m) => ({ ...m })),
    matches: DEFAULT_MATCHES.map((m) => ({ ...m })),
    about: {
      kicker: { ...DEFAULT_ABOUT.kicker },
      title: { ...DEFAULT_ABOUT.title },
      subtitle: { ...DEFAULT_ABOUT.subtitle },
      coverImage: DEFAULT_ABOUT.coverImage,
      coverCaption: { ...DEFAULT_ABOUT.coverCaption },
      mdx: { ...DEFAULT_ABOUT.mdx },
    },
  };
}

function pickBilingual(val, fb) {
  if (val && typeof val === 'object') {
    return {
      en: typeof val.en === 'string' && val.en.trim() ? val.en : fb.en,
      ne: typeof val.ne === 'string' && val.ne.trim() ? val.ne : fb.ne,
    };
  }
  if (typeof val === 'string' && val.trim()) return { en: val, ne: val };
  return { ...fb };
}

function normalizeAbout(rawAbout, fallbackAbout) {
  if (!rawAbout || typeof rawAbout !== 'object') return fallbackAbout;
  return {
    kicker: pickBilingual(rawAbout.kicker, fallbackAbout.kicker),
    title: pickBilingual(rawAbout.title, fallbackAbout.title),
    subtitle: pickBilingual(rawAbout.subtitle, fallbackAbout.subtitle),
    coverImage:
      typeof rawAbout.coverImage === 'string' && rawAbout.coverImage.trim()
        ? rawAbout.coverImage.trim()
        : fallbackAbout.coverImage,
    coverCaption: pickBilingual(rawAbout.coverCaption, fallbackAbout.coverCaption),
    mdx: pickBilingual(rawAbout.mdx, fallbackAbout.mdx),
  };
}

function normalizeSiteSettings(rawSettings, fallback) {
  if (!rawSettings || typeof rawSettings !== 'object') return fallback;
  const s = rawSettings.socials || {};
  return {
    logo:
      typeof rawSettings.logo === 'string' && rawSettings.logo.trim()
        ? rawSettings.logo.trim()
        : fallback.logo,
    footerNote: pickBilingual(rawSettings.footerNote, fallback.footerNote),
    socials: {
      facebook: typeof s.facebook === 'string' ? s.facebook.trim() : fallback.socials.facebook,
      instagram: typeof s.instagram === 'string' ? s.instagram.trim() : fallback.socials.instagram,
      tiktok: typeof s.tiktok === 'string' ? s.tiktok.trim() : fallback.socials.tiktok,
      whatsapp: typeof s.whatsapp === 'string' ? s.whatsapp.trim() : fallback.socials.whatsapp,
    },
  };
}

function normalizeTeamMembers(rawMembers, fallbackMembers) {
  if (!Array.isArray(rawMembers)) return fallbackMembers;
  return rawMembers
    .filter((m) => m && typeof m === 'object' && m.name)
    .map((m, idx) => ({
      id: m.id || `member-${idx}`,
      name: String(m.name).trim(),
      position: pickBilingual(m.position, { en: 'Squad Member', ne: 'टोली सदस्य' }),
      desc: pickBilingual(m.desc, { en: '', ne: '' }),
      image: typeof m.image === 'string' ? m.image.trim() : '',
      link: typeof m.link === 'string' ? m.link.trim() : '',
    }));
}

export function normalizeContent(raw) {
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
    siteSettings: normalizeSiteSettings(raw.siteSettings, fallback.siteSettings),
    heroSlides:
      Array.isArray(raw.heroSlides) && raw.heroSlides.length > 0
        ? raw.heroSlides
        : fallback.heroSlides,
    honours:
      Array.isArray(raw.honours) && raw.honours.length > 0 ? raw.honours : fallback.honours,
    newsItems:
      Array.isArray(raw.newsItems) && raw.newsItems.length > 0
        ? raw.newsItems
        : fallback.newsItems,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : fallback.notifications,
    teamMembers: normalizeTeamMembers(raw.teamMembers, fallback.teamMembers),
    matches: Array.isArray(raw.matches) ? raw.matches : fallback.matches,
    about: normalizeAbout(raw.about, fallback.about),
  };
}

/**
 * Synchronous 0ms instant content read (stale-while-revalidate):
 * Returns local preview override (on localhost) or last cached live content
 * so logo, footer, team members, and pages paint immediately with zero lag!
 */
export function getInstantContent() {
  const isLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocal) {
    try {
      const localDraft = localStorage.getItem(LOCAL_PREVIEW_KEY);
      if (localDraft) return normalizeContent(JSON.parse(localDraft));
    } catch {
      // ignore
    }
  }
  try {
    const cached = localStorage.getItem(CONTENT_CACHE_KEY);
    if (cached) return normalizeContent(JSON.parse(cached));
  } catch {
    // ignore
  }
  return getBundledContent();
}

export function saveContentCache(content) {
  try {
    localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(content));
  } catch {
    // ignore quota errors
  }
}

function saveCache(content) {
  saveContentCache(content);
}

/**
 * Loads fresh live dynamic club content with zero-DB hybrid fallback chain:
 * 1. Live Vercel API (/api/content -> Vercel Blob primary, GitHub fallback)
 * 2. Direct GitHub Raw CDN (works even if Vercel free-tier functions/Blob are exceeded)
 * 3. Static /content.json (shipped with the repo / Vite build)
 * 4. Bundled defaults in src/data.js
 */
const GITHUB_RAW_CONTENT_URL =
  'https://raw.githubusercontent.com/ronishpaudel/Brother-s-F.C/main/public/content.json';

export async function loadClubContent() {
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
          const normalized = normalizeContent(payload.data);
          saveCache(normalized);
          return { source: payload.source || 'api', content: normalized };
        }
      }
    }
  } catch {
    // Fall through cleanly to GitHub Raw / static /content.json
  }

  // 2. Fallback to GitHub Raw CDN (bypasses Vercel API/Blob entirely if free tier exceeded)
  if (!isLocal) {
    try {
      const ghRes = await fetch(`${GITHUB_RAW_CONTENT_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (ghRes.ok) {
        const json = await ghRes.json();
        const normalized = normalizeContent(json);
        saveCache(normalized);
        return { source: 'github-raw', content: normalized };
      }
    } catch {
      // Fall through to static /content.json
    }
  }

  // 3. Fallback to static /content.json
  try {
    const staticRes = await fetch(`/content.json?t=${Date.now()}`, { cache: 'no-store' });
    if (staticRes.ok) {
      const json = await staticRes.json();
      const normalized = normalizeContent(json);
      saveCache(normalized);
      return { source: 'static-json', content: normalized };
    }
  } catch {
    // Fall through to bundled data
  }

  // 4. Bundled safe fallback
  return { source: 'bundled', content: getBundledContent() };
}
