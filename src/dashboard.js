import {
  LOCAL_PREVIEW_KEY,
  getInstantContent,
  loadClubContent,
  saveContentCache,
} from './contentLoader.js';
import { DEFAULT_SITE_SETTINGS } from './data.js';
import {
  buildNepalIso,
  computeMatchAlertMilestones,
  formatKickoffNepal,
  formatTime12h,
  getNepalParts,
} from './matchSchedule.js';
import { renderMdxToHtml } from './mdxRenderer.js';
import { applySiteChrome } from './siteChrome.js';

// 0ms immediate unified crest paint on Login & Dashboard
applySiteChrome(getInstantContent().siteSettings, 'en');

const state = {
  user: null,
  role: null,
  localPreview: false,
  storageMode: 'unconfigured',
  dirty: false,
  content: null,
  activeTab: 'news',
};

const ACTIVE_TAB_KEY = 'brothersfc_dash_tab';
const REMEMBER_USER_KEY = 'brothersfc_remember_user';
const DRAFT_BACKUP_KEY = 'brothersfc_unsaved_draft_v1';

const authCheckingState = document.getElementById('authCheckingState');
const loginScreen = document.getElementById('loginScreen');
const dashApp = document.getElementById('dashApp');
const loginForm = document.getElementById('loginForm');
const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const togglePasswordBtn = document.getElementById('togglePasswordBtn');
const rememberUsername = document.getElementById('rememberUsername');
const authStatusPill = document.getElementById('authStatusPill');
const authStatusText = document.getElementById('authStatusText');
const loginError = document.getElementById('loginError');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const loginSubmitText = document.getElementById('loginSubmitText');
const localDevBox = document.getElementById('localDevBox');
const localDevCopy = document.getElementById('localDevCopy');
const enterLocalDemoBtn = document.getElementById('enterLocalDemoBtn');
const dashToastStack = document.getElementById('dashToastStack');

const operatorMeta = document.getElementById('operatorMeta');
const storagePill = document.getElementById('storagePill');
const publishAllBtn = document.getElementById('publishAllBtn');
const logoutBtn = document.getElementById('logoutBtn');
const dashBanner = document.getElementById('dashBanner');

const tabButtons = Array.from(document.querySelectorAll('.dash-tab'));
const panels = {
  news: document.getElementById('panel-news'),
  hero: document.getElementById('panel-hero'),
  honours: document.getElementById('panel-honours'),
  about: document.getElementById('panel-about'),
  team: document.getElementById('panel-team'),
  matches: document.getElementById('panel-matches'),
  site: document.getElementById('panel-site'),
};

const countNews = document.getElementById('countNews');
const countHero = document.getElementById('countHero');
const countHonours = document.getElementById('countHonours');
const countTeam = document.getElementById('countTeam');
const countMatches = document.getElementById('countMatches');

const newsForm = document.getElementById('newsForm');
const newsEditId = document.getElementById('newsEditId');
const newsFormHeading = document.getElementById('newsFormHeading');
const resetNewsFormBtn = document.getElementById('resetNewsFormBtn');
const newsSubmitLabel = document.getElementById('newsSubmitLabel');
const newsImageFile = document.getElementById('newsImageFile');
const newsImgPreview = document.getElementById('newsImgPreview');
const newsUploadText = document.getElementById('newsUploadText');
const newsImageUrl = document.getElementById('newsImageUrl');
const newsCategory = document.getElementById('newsCategory');
const newsDateEn = document.getElementById('newsDateEn');
const newsTitleEn = document.getElementById('newsTitleEn');
const newsTitleNe = document.getElementById('newsTitleNe');
const newsExcerptEn = document.getElementById('newsExcerptEn');
const newsExcerptNe = document.getElementById('newsExcerptNe');
const newsBodyEn = document.getElementById('newsBodyEn');
const newsBodyNe = document.getElementById('newsBodyNe');
const newsNeDetails = document.getElementById('newsNeDetails');
const translateNewsBtn = document.getElementById('translateNewsBtn');
const newsPushNotice = document.getElementById('newsPushNotice');
const newsItemsList = document.getElementById('newsItemsList');

const heroForm = document.getElementById('heroForm');
const heroImageFile = document.getElementById('heroImageFile');
const heroImgPreview = document.getElementById('heroImgPreview');
const heroUploadText = document.getElementById('heroUploadText');
const heroImageUrl = document.getElementById('heroImageUrl');
const heroTagEn = document.getElementById('heroTagEn');
const heroTagNe = document.getElementById('heroTagNe');
const heroTitleEn = document.getElementById('heroTitleEn');
const heroTitleNe = document.getElementById('heroTitleNe');
const heroNeDetails = document.getElementById('heroNeDetails');
const translateHeroBtn = document.getElementById('translateHeroBtn');
const heroSlidesList = document.getElementById('heroSlidesList');
const saveHeroOrderBtn = document.getElementById('saveHeroOrderBtn');

const honourForm = document.getElementById('honourForm');
const honourEditId = document.getElementById('honourEditId');
const honourFormHeading = document.getElementById('honourFormHeading');
const resetHonourFormBtn = document.getElementById('resetHonourFormBtn');
const honourSubmitLabel = document.getElementById('honourSubmitLabel');
const honourImageFile = document.getElementById('honourImageFile');
const honourImgPreview = document.getElementById('honourImgPreview');
const honourUploadText = document.getElementById('honourUploadText');
const honourImageUrl = document.getElementById('honourImageUrl');
const honourYearEn = document.getElementById('honourYearEn');
const honourScoreEn = document.getElementById('honourScoreEn');
const honourTitleEn = document.getElementById('honourTitleEn');
const honourTitleNe = document.getElementById('honourTitleNe');
const honourCompEn = document.getElementById('honourCompEn');
const honourOppEn = document.getElementById('honourOppEn');
const honourVenueEn = document.getElementById('honourVenueEn');
const honourDescEn = document.getElementById('honourDescEn');
const honourDescNe = document.getElementById('honourDescNe');
const honourNeDetails = document.getElementById('honourNeDetails');
const translateHonourBtn = document.getElementById('translateHonourBtn');
const honoursItemsList = document.getElementById('honoursItemsList');

const statsForm = document.getElementById('statsForm');
const statFinals = document.getElementById('statFinals');
const statPodiums = document.getElementById('statPodiums');
const statSquad = document.getElementById('statSquad');
const statFollowers = document.getElementById('statFollowers');

const memberForm = document.getElementById('memberForm');
const memberEditId = document.getElementById('memberEditId');
const memberFormHeading = document.getElementById('memberFormHeading');
const resetMemberFormBtn = document.getElementById('resetMemberFormBtn');
const memberSubmitLabel = document.getElementById('memberSubmitLabel');
const memberImageFile = document.getElementById('memberImageFile');
const memberImgPreview = document.getElementById('memberImgPreview');
const memberUploadText = document.getElementById('memberUploadText');
const memberImageUrl = document.getElementById('memberImageUrl');
const memberName = document.getElementById('memberName');
const memberPositionEn = document.getElementById('memberPositionEn');
const memberPositionNe = document.getElementById('memberPositionNe');
const memberDescEn = document.getElementById('memberDescEn');
const memberDescNe = document.getElementById('memberDescNe');
const memberLink = document.getElementById('memberLink');
const memberNeDetails = document.getElementById('memberNeDetails');
const translateMemberBtn = document.getElementById('translateMemberBtn');
const teamMembersList = document.getElementById('teamMembersList');
const saveTeamOrderBtn = document.getElementById('saveTeamOrderBtn');

const siteSettingsForm = document.getElementById('siteSettingsForm');
const siteLogoFile = document.getElementById('siteLogoFile');
const siteLogoUploadText = document.getElementById('siteLogoUploadText');
const siteLogoUrl = document.getElementById('siteLogoUrl');
const siteLogoPreviewLight = document.getElementById('siteLogoPreviewLight');
const siteLogoPreviewDark = document.getElementById('siteLogoPreviewDark');
const resetLogoBtn = document.getElementById('resetLogoBtn');
const footerNoteEn = document.getElementById('footerNoteEn');
const footerNoteNe = document.getElementById('footerNoteNe');
const footerNeDetails = document.getElementById('footerNeDetails');
const translateFooterBtn = document.getElementById('translateFooterBtn');
const socialFacebook = document.getElementById('socialFacebook');
const socialInstagram = document.getElementById('socialInstagram');
const socialTiktok = document.getElementById('socialTiktok');
const socialWhatsapp = document.getElementById('socialWhatsapp');
const siteSettingsSubmitLabel = document.getElementById('siteSettingsSubmitLabel');

const matchForm = document.getElementById('matchForm');
const matchEditId = document.getElementById('matchEditId');
const matchFormHeading = document.getElementById('matchFormHeading');
const resetMatchFormBtn = document.getElementById('resetMatchFormBtn');
const matchSubmitLabel = document.getElementById('matchSubmitLabel');
const matchOpponentEn = document.getElementById('matchOpponentEn');
const matchCompEn = document.getElementById('matchCompEn');
const matchVenueEn = document.getElementById('matchVenueEn');
const matchDateInput = document.getElementById('matchDateInput');
const matchTimeInput = document.getElementById('matchTimeInput');
const matchStatusInput = document.getElementById('matchStatusInput');
const matchAlertsEnabled = document.getElementById('matchAlertsEnabled');
const matchCronTimeline = document.getElementById('matchCronTimeline');
const matchesItemsList = document.getElementById('matchesItemsList');
const runCronNowBtn = document.getElementById('runCronNowBtn');

const aboutForm = document.getElementById('aboutForm');
const aboutImageFile = document.getElementById('aboutImageFile');
const aboutImgPreview = document.getElementById('aboutImgPreview');
const aboutUploadText = document.getElementById('aboutUploadText');
const aboutImageUrl = document.getElementById('aboutImageUrl');
const aboutKickerEn = document.getElementById('aboutKickerEn');
const aboutKickerNe = document.getElementById('aboutKickerNe');
const aboutTitleEn = document.getElementById('aboutTitleEn');
const aboutTitleNe = document.getElementById('aboutTitleNe');
const aboutSubtitleEn = document.getElementById('aboutSubtitleEn');
const aboutSubtitleNe = document.getElementById('aboutSubtitleNe');
const aboutCaptionEn = document.getElementById('aboutCaptionEn');
const aboutCaptionNe = document.getElementById('aboutCaptionNe');
const aboutMdxEn = document.getElementById('aboutMdxEn');
const aboutMdxNe = document.getElementById('aboutMdxNe');
const aboutMdxFileImport = document.getElementById('aboutMdxFileImport');
const aboutInlineImageFile = document.getElementById('aboutInlineImageFile');
const aboutInlineUploadLabel = document.getElementById('aboutInlineUploadLabel');
const aboutMdxLangBtns = Array.from(document.querySelectorAll('[data-about-mdx-lang]'));
const aboutPreviewLangBtns = Array.from(document.querySelectorAll('[data-about-preview-lang]'));
const mdxInsertBtns = Array.from(document.querySelectorAll('[data-mdx-insert]'));
const aboutPreviewKicker = document.getElementById('aboutPreviewKicker');
const aboutPreviewTitle = document.getElementById('aboutPreviewTitle');
const aboutPreviewSub = document.getElementById('aboutPreviewSub');
const aboutPreviewCover = document.getElementById('aboutPreviewCover');
const aboutPreviewBody = document.getElementById('aboutPreviewBody');

let activeAboutMdxLang = 'en';
let activeAboutPreviewLang = 'en';

function showToast(msg, type = 'info', title = '') {
  if (!dashToastStack || !msg) return;

  const iconMap = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
  };
  const labelMap = {
    success: 'SUCCESS',
    error: 'ACTION NEEDED',
    warning: 'NOTICE',
    info: 'DASHBOARD UPDATE',
  };

  const toast = document.createElement('div');
  toast.className = `dash-toast dash-toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const safeTitle = title || labelMap[type] || labelMap.info;
  toast.innerHTML = `
    <div class="dash-toast__accent" aria-hidden="true"></div>
    <span class="material-symbols-outlined dash-toast__icon" aria-hidden="true">${iconMap[type] || 'info'}</span>
    <div class="dash-toast__body">
      <p class="dash-toast__kicker"></p>
      <p class="dash-toast__msg"></p>
    </div>
    <button type="button" class="dash-toast__close" aria-label="Dismiss message">
      <span class="material-symbols-outlined" aria-hidden="true">close</span>
    </button>
  `;
  toast.querySelector('.dash-toast__kicker').textContent = safeTitle;
  toast.querySelector('.dash-toast__msg').textContent = msg;

  let timer = null;
  const dismiss = () => {
    if (timer) window.clearTimeout(timer);
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('.dash-toast__close').addEventListener('click', dismiss);
  toast.addEventListener('mouseenter', () => {
    if (timer) window.clearTimeout(timer);
  });
  toast.addEventListener('mouseleave', () => {
    timer = window.setTimeout(dismiss, 2800);
  });

  // Cap stack to 3 visible toasts
  while (dashToastStack.children.length >= 3) {
    dashToastStack.firstElementChild?.remove();
  }
  dashToastStack.appendChild(toast);
  timer = window.setTimeout(dismiss, type === 'error' ? 6000 : 4200);
}

function showBanner(msg, type = 'info') {
  if (dashBanner) {
    dashBanner.textContent = msg;
    dashBanner.className = `dash-banner${type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : ''}`;
    dashBanner.hidden = false;
  }
  showToast(msg, type);
  requestAnimationFrame(syncActiveSplitHeight);
}

/* ==========================================================================
   Inline Field Validation + Auto-Scroll & Focus Where User Left Off
   ========================================================================== */
function getErrorHost(input) {
  if (!input) return null;
  return (
    input.closest('.field') ||
    input.closest('.upload-box') ||
    input.closest('.mdx-editor-block') ||
    input.parentElement
  );
}

function clearFieldError(input) {
  if (!input) return;
  input.classList.remove('is-invalid');
  input.removeAttribute('aria-invalid');
  const host = getErrorHost(input);
  host?.classList.remove('has-error');
  host?.querySelector(':scope > .field-error')?.remove();
}

function clearFormErrors(form) {
  if (!form) return;
  form.querySelectorAll('.is-invalid').forEach((el) => {
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
  });
  form.querySelectorAll('.has-error').forEach((el) => el.classList.remove('has-error'));
  form.querySelectorAll('.field-error').forEach((el) => el.remove());
}

function setFieldError(input, message) {
  if (!input) return;
  clearFieldError(input);
  input.classList.add('is-invalid');
  input.setAttribute('aria-invalid', 'true');

  const host = getErrorHost(input);
  if (!host) return;
  host.classList.add('has-error');

  const errEl = document.createElement('p');
  errEl.className = 'field-error';
  errEl.setAttribute('role', 'alert');
  errEl.innerHTML = `<span class="material-symbols-outlined" aria-hidden="true">error</span><span></span>`;
  errEl.querySelector('span:last-child').textContent = message;
  host.appendChild(errEl);
}

function isValidMediaPathOrUrl(val) {
  const s = String(val || '').trim();
  if (!s) return false;
  return (
    s.startsWith('/') ||
    s.startsWith('data:image/') ||
    /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(s)
  );
}

function isValidOptionalUrl(val) {
  const s = String(val || '').trim();
  if (!s) return true;
  return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(s);
}

function isValidWhatsappOrUrl(val) {
  const s = String(val || '').trim();
  if (!s) return true;
  return /^https?:\/\/[^\s]+$/i.test(s) || /^\+?[\d\s()-]{7,20}$/.test(s);
}

function focusInvalidField(input) {
  if (!input) return;
  const closedDetails = input.closest('details:not([open])');
  if (closedDetails) closedDetails.open = true;

  if (input === aboutMdxEn && aboutMdxEn.hidden) {
    aboutMdxLangBtns.find((b) => b.dataset.aboutMdxLang === 'en')?.click();
  }

  input.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  window.setTimeout(() => {
    input.focus({ preventScroll: true });
    const host = getErrorHost(input);
    host?.classList.remove('is-shake');
    void host?.offsetWidth;
    host?.classList.add('is-shake');
  }, 140);
}

function validateForm(form, rules) {
  clearFormErrors(form);
  let firstInvalid = null;
  let errorCount = 0;

  for (const rule of rules) {
    const el = rule.el;
    if (!el) continue;
    const val = String(el.value ?? '').trim();
    let msg = '';

    if (rule.required && !val) {
      msg = rule.requiredMsg || `Please enter ${rule.label}.`;
    } else if (rule.minLen && val.length < rule.minLen) {
      msg = `${rule.label} must be at least ${rule.minLen} characters.`;
    } else if (rule.mediaUrl && val && !isValidMediaPathOrUrl(val)) {
      msg = `Enter a valid image URL (https://...) or upload a photo.`;
    } else if (rule.url && val && !isValidOptionalUrl(val)) {
      msg = `Enter a valid URL starting with https:// or http://.`;
    } else if (rule.whatsapp && val && !isValidWhatsappOrUrl(val)) {
      msg = `Enter a valid https://wa.me/... link or phone number.`;
    } else if (rule.nonNegativeInt && (val === '' || Number.isNaN(Number(val)) || Number(val) < 0)) {
      msg = `${rule.label} must be 0 or greater.`;
    }

    if (msg) {
      setFieldError(el, msg);
      if (!firstInvalid) firstInvalid = el;
      errorCount += 1;
    }
  }

  if (firstInvalid) {
    focusInvalidField(firstInvalid);
    showToast(
      errorCount === 1
        ? 'Please fix the highlighted field below.'
        : `Please fix ${errorCount} highlighted fields below.`,
      'error',
      'VALIDATION ERROR'
    );
    return false;
  }

  return true;
}

// Clear field errors automatically as soon as the operator edits the field
document.addEventListener('input', (e) => {
  const target = e.target;
  if (target?.classList?.contains('is-invalid')) {
    clearFieldError(target);
  }
});

/* ==========================================================================
   Matched Split-Column Height Sync (Desktop > 900px)
   Left form stays at full natural height (no inner scroll);
   Right showcasing card matches left form height and scrolls inside if taller.
   ========================================================================== */
let splitObserver = null;

function syncActiveSplitHeight() {
  const isDesktop = window.innerWidth > 900;
  const activePanel = panels[state.activeTab];
  if (!activePanel) return;

  const formCard = activePanel.querySelector('.dash-card--form');
  const listCard = activePanel.querySelector('.dash-card--list');
  if (!formCard || !listCard) return;

  formCard.style.height = '';
  formCard.style.maxHeight = '';

  if (!isDesktop) {
    listCard.style.height = '';
    listCard.style.maxHeight = '';
    return;
  }

  const formHeight = Math.round(formCard.getBoundingClientRect().height);
  if (formHeight > 120) {
    listCard.style.height = `${formHeight}px`;
    listCard.style.maxHeight = `${formHeight}px`;
  }
}

function observeActivePanelHeight() {
  if (splitObserver) {
    splitObserver.disconnect();
    splitObserver = null;
  }
  const activePanel = panels[state.activeTab];
  const formCard = activePanel?.querySelector('.dash-card--form');
  if (!formCard || typeof ResizeObserver === 'undefined') {
    syncActiveSplitHeight();
    return;
  }

  splitObserver = new ResizeObserver(() => {
    syncActiveSplitHeight();
  });
  splitObserver.observe(formCard);
  syncActiveSplitHeight();
}

window.addEventListener('resize', syncActiveSplitHeight, { passive: true });

function scrollCardFormToTop(formEl, focusEl) {
  const formCard = formEl?.closest('.dash-card--form');
  if (formCard) {
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  if (focusEl) {
    window.setTimeout(() => focusEl.focus({ preventScroll: true }), 180);
  }
}

function handleSessionExpired() {
  if (state.content && state.dirty) {
    try {
      sessionStorage.setItem(DRAFT_BACKUP_KEY, JSON.stringify(state.content));
    } catch {
      // Ignore storage quota errors
    }
  }
  dashApp.hidden = true;
  loginScreen.hidden = false;
  loginPassword.value = '';
  showToast('Your session expired. Sign in again — your draft is saved.', 'warning', 'SESSION EXPIRED');
  loginPassword.focus();
}

function markDirty() {
  state.dirty = true;
  publishAllBtn.innerHTML = `
    <span class="material-symbols-outlined" aria-hidden="true">cloud_upload</span>
    <span>Publish Live *</span>
  `;
}

function clearDirty() {
  state.dirty = false;
  if (saveHeroOrderBtn) saveHeroOrderBtn.hidden = true;
  if (saveTeamOrderBtn) saveTeamOrderBtn.hidden = true;
  publishAllBtn.innerHTML = `
    <span class="material-symbols-outlined" aria-hidden="true">cloud_upload</span>
    <span>Publish Live</span>
  `;
}

function toNepaliDigits(val) {
  const digits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(val || '').replace(/\d/g, (d) => digits[Number(d)]);
}

/**
 * Translates an array of English strings to Nepali Devanagari automatically.
 * Uses authenticated /api/translate on Vercel, with graceful MyMemory fallback on local Vite dev.
 */
async function translateBatchToNepali(texts) {
  const clean = texts.map((x) => String(x || '').trim());
  if (clean.every((x) => !x)) return clean;

  if (!state.localPreview) {
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.translations) && data.translations.length === clean.length) {
          return data.translations;
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Local Vite preview or network fallback via free MyMemory CORS API
  const results = await Promise.all(
    clean.map(async (text) => {
      if (!text) return '';
      try {
        const r = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 490))}&langpair=en|ne`
        );
        if (r.ok) {
          const j = await r.json();
          const out = j?.responseData?.translatedText;
          if (out && typeof out === 'string') return out.trim();
        }
      } catch {
        // Ignore offline failure
      }
      return text;
    })
  );
  return results;
}

function slugify(str) {
  return (
    String(str || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || `item-${Date.now()}`
  );
}

/**
 * Compresses & resizes uploaded photos in-browser (<canvas> -> max 1600px JPEG)
 * so phone camera uploads stay crisp and fast (<250 KB).
 */
function compressImageFile(file, maxWidth = 1600, quality = 0.82, preserveAlpha = false) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      if (preserveAlpha && file.type === 'image/svg+xml') {
        resolve(reader.result);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const outMime = preserveAlpha && file.type !== 'image/jpeg' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleImageUpload(fileInput, urlInput, previewImg, labelEl) {
  const file = fileInput.files?.[0];
  if (!file) return;

  const originalText = labelEl.textContent;
  labelEl.textContent = 'Compressing & uploading...';

  try {
    const dataUrl = await compressImageFile(file);
    previewImg.src = dataUrl;
    previewImg.hidden = false;

    if (state.localPreview) {
      urlInput.value = dataUrl;
      labelEl.textContent = 'Image ready (local preview)';
      return;
    }

    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'uploadImage',
        filename: file.name,
        dataUrl,
      }),
    });

    const data = await res.json();
    if (res.status === 401) {
      handleSessionExpired();
      return;
    }
    if (!res.ok) throw new Error(data.error || 'Upload failed.');

    urlInput.value = data.url;
    clearFieldError(urlInput);
    labelEl.textContent = data.fallbackUsed
      ? 'Uploaded via GitHub Fallback'
      : `Uploaded (${data.savedTo?.join(' + ') || 'ready'})`;
    showBanner(
      data.fallbackUsed
        ? 'Vercel Blob limit reached — image uploaded cleanly via GitHub fallback!'
        : `Image uploaded cleanly to ${data.savedTo?.join(' + ')}.`,
      'success'
    );
  } catch (err) {
    labelEl.textContent = originalText;
    showBanner(err.message || 'Image upload failed.', 'error');
  }
}

newsImageFile.addEventListener('change', () =>
  handleImageUpload(newsImageFile, newsImageUrl, newsImgPreview, newsUploadText)
);
heroImageFile.addEventListener('change', () =>
  handleImageUpload(heroImageFile, heroImageUrl, heroImgPreview, heroUploadText)
);
honourImageFile.addEventListener('change', () =>
  handleImageUpload(honourImageFile, honourImageUrl, honourImgPreview, honourUploadText)
);
aboutImageFile?.addEventListener('change', async () => {
  await handleImageUpload(aboutImageFile, aboutImageUrl, aboutImgPreview, aboutUploadText);
  updateAboutPreview();
});
memberImageFile?.addEventListener('change', () =>
  handleImageUpload(memberImageFile, memberImageUrl, memberImgPreview, memberUploadText)
);

function syncLogoPreviews(url) {
  const src = url || DEFAULT_SITE_SETTINGS.logo;
  if (siteLogoPreviewLight) siteLogoPreviewLight.src = src;
  if (siteLogoPreviewDark) siteLogoPreviewDark.src = src;
}

siteLogoUrl?.addEventListener('input', () => syncLogoPreviews(siteLogoUrl.value.trim()));

resetLogoBtn?.addEventListener('click', () => {
  siteLogoUrl.value = DEFAULT_SITE_SETTINGS.logo;
  syncLogoPreviews(DEFAULT_SITE_SETTINGS.logo);
  siteLogoUploadText.textContent = 'Upload Main Club Logo (PNG / SVG / WebP)';
});

siteLogoFile?.addEventListener('change', async () => {
  const file = siteLogoFile.files?.[0];
  if (!file) return;
  const origText = siteLogoUploadText.textContent;
  siteLogoUploadText.textContent = 'Optimizing & uploading crest...';

  try {
    const dataUrl = await compressImageFile(file, 512, 0.92, true);
    syncLogoPreviews(dataUrl);

    if (state.localPreview) {
      siteLogoUrl.value = dataUrl;
      siteLogoUploadText.textContent = 'Logo ready (local preview)';
      return;
    }

    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'uploadImage',
        filename: file.name,
        dataUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Logo upload failed.');

    siteLogoUrl.value = data.url;
    syncLogoPreviews(data.url);
    siteLogoUploadText.textContent = `Uploaded (${data.savedTo?.join(' + ') || 'ready'})`;
    showBanner('Club logo uploaded! Click "Apply Brand & Footer" then "Publish Live".', 'success');
  } catch (err) {
    siteLogoUploadText.textContent = origText;
    showBanner(err.message || 'Logo upload failed.', 'error');
  } finally {
    siteLogoFile.value = '';
  }
});

/* ==========================================================================
   Tabs & Rendering Lists (Persists Last Active Tab)
   ========================================================================== */
function switchTab(target, persist = true) {
  if (!panels[target]) target = 'news';
  state.activeTab = target;

  tabButtons.forEach((b) => {
    const active = b.dataset.tab === target;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  Object.entries(panels).forEach(([key, el]) => {
    el.hidden = key !== target;
  });

  if (persist) {
    try {
      localStorage.setItem(ACTIVE_TAB_KEY, target);
    } catch {
      // ignore
    }
    if (window.location.hash !== `#${target}`) {
      window.history.replaceState(null, '', `#${target}`);
    }
  }

  requestAnimationFrame(() => observeActivePanelHeight());
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab, true));
});

function renderAllLists() {
  if (!state.content) return;
  if (!Array.isArray(state.content.teamMembers)) state.content.teamMembers = [];
  if (!Array.isArray(state.content.matches)) state.content.matches = [];
  if (!state.content.siteSettings) {
    state.content.siteSettings = {
      logo: DEFAULT_SITE_SETTINGS.logo,
      footerNote: { ...DEFAULT_SITE_SETTINGS.footerNote },
      socials: { ...DEFAULT_SITE_SETTINGS.socials },
    };
  }

  countNews.textContent = String(state.content.newsItems.length);
  countHero.textContent = String(state.content.heroSlides.length);
  countHonours.textContent = String(state.content.honours.length);
  if (countTeam) countTeam.textContent = String(state.content.teamMembers.length);
  if (countMatches) countMatches.textContent = String(state.content.matches.length);

  renderNewsList();
  renderHeroList();
  renderHonoursList();
  renderTeamMembersList();
  renderMatchesList();
  renderMatchCronPreview();
  populateAboutForm();
  populateSiteSettingsForm();
  applySiteChrome(state.content.siteSettings, 'en');

  statFinals.value = state.content.stats.finals;
  statPodiums.value = state.content.stats.podiums;
  statSquad.value = state.content.stats.squad;
  statFollowers.value = state.content.stats.followers;
}

function renderNewsList() {
  newsItemsList.innerHTML = '';
  state.content.newsItems.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'list-row';
    const title = typeof item.title === 'object' ? item.title.en : item.title;
    const date = typeof item.date === 'object' ? item.date.en : item.date;

    row.innerHTML = `
      <img class="list-row__thumb" src="${item.image}" alt="" />
      <div>
        <p class="list-row__title">${title}</p>
        <p class="list-row__meta">${item.category.toUpperCase()} · ${date}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="row-btn" data-edit="${item.id}" title="Edit">
          <span class="material-symbols-outlined">edit</span>
        </button>
        <button type="button" class="row-btn row-btn--danger" data-del="${idx}" title="Delete">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;

    row.querySelector('[data-edit]').addEventListener('click', () => loadNewsIntoForm(item));
    row.querySelector('[data-del]').addEventListener('click', () => {
      state.content.newsItems.splice(idx, 1);
      state.content.notifications = state.content.notifications.filter((n) => n.articleId !== item.id);
      markDirty();
      renderAllLists();
    });
    newsItemsList.appendChild(row);
  });
}

function loadNewsIntoForm(item) {
  clearFormErrors(newsForm);
  newsEditId.value = item.id;
  newsFormHeading.textContent = 'Edit News Article';
  newsSubmitLabel.textContent = 'Update News Item';
  resetNewsFormBtn.hidden = false;

  newsImageUrl.value = item.image || '';
  if (item.image) {
    newsImgPreview.src = item.image;
    newsImgPreview.hidden = false;
  }
  newsCategory.value = item.category || 'matchday';
  newsDateEn.value = typeof item.date === 'object' ? item.date.en : item.date || '';
  newsTitleEn.value = typeof item.title === 'object' ? item.title.en : item.title || '';
  newsTitleNe.value = typeof item.title === 'object' ? item.title.ne || '' : '';
  newsExcerptEn.value = typeof item.excerpt === 'object' ? item.excerpt.en : item.excerpt || '';
  newsExcerptNe.value = typeof item.excerpt === 'object' ? item.excerpt.ne || '' : '';

  const bodyEnArr = typeof item.body === 'object' ? item.body.en : item.body;
  const bodyNeArr = typeof item.body === 'object' ? item.body.ne : [];
  newsBodyEn.value = Array.isArray(bodyEnArr) ? bodyEnArr.join('\n\n') : bodyEnArr || '';
  newsBodyNe.value = Array.isArray(bodyNeArr) ? bodyNeArr.join('\n\n') : '';
  newsPushNotice.checked = false;
  scrollCardFormToTop(newsForm, newsTitleEn);
}

function resetNewsForm() {
  clearFormErrors(newsForm);
  newsForm.reset();
  newsEditId.value = '';
  newsFormHeading.textContent = 'Add News Article';
  newsSubmitLabel.textContent = 'Save to Draft & Ready to Publish';
  resetNewsFormBtn.hidden = true;
  newsImgPreview.hidden = true;
  if (newsNeDetails) newsNeDetails.open = false;
  newsUploadText.textContent = 'Upload Cover Image (auto-compressed)';
}
resetNewsFormBtn.addEventListener('click', resetNewsForm);

translateNewsBtn?.addEventListener('click', async () => {
  const title = newsTitleEn.value.trim();
  const excerpt = newsExcerptEn.value.trim();
  const bodyParas = newsBodyEn.value
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!title && !excerpt && bodyParas.length === 0) {
    showBanner('Enter English headline or text first to preview Nepali.', 'error');
    return;
  }

  translateNewsBtn.disabled = true;
  translateNewsBtn.textContent = 'Translating...';
  try {
    const [tNe, eNe, ...bNe] = await translateBatchToNepali([title, excerpt, ...bodyParas]);
    newsTitleNe.value = tNe;
    newsExcerptNe.value = eNe;
    newsBodyNe.value = bNe.join('\n\n');
    if (newsNeDetails) newsNeDetails.open = true;
  } finally {
    translateNewsBtn.disabled = false;
    translateNewsBtn.textContent = 'Preview नेपाली now';
  }
});

newsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(newsForm, [
    { el: newsImageUrl, label: 'Cover Image', required: true, mediaUrl: true, requiredMsg: 'Upload a cover image or paste a valid image URL.' },
    { el: newsDateEn, label: 'Date Label', required: true },
    { el: newsTitleEn, label: 'Headline', required: true, minLen: 4 },
    { el: newsExcerptEn, label: 'Short Description', required: true, minLen: 8 },
    { el: newsBodyEn, label: 'Full Article Body', required: true, minLen: 10 },
  ]);
  if (!ok) return;

  const catMap = {
    honours: { en: 'Honours', ne: 'उपलब्धि', icon: 'emoji_events' },
    matchday: { en: 'Matchday', ne: 'खेलकुद', icon: 'sports_soccer' },
    notice: { en: 'Notice', ne: 'सूचना', icon: 'campaign' },
  };
  const cat = catMap[newsCategory.value] || catMap.matchday;
  const titleEn = newsTitleEn.value.trim();
  const excerptEn = newsExcerptEn.value.trim();
  const dateEn = newsDateEn.value.trim() || 'Today';
  const bodyEn = newsBodyEn.value
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  let titleNe = newsTitleNe.value.trim();
  let excerptNe = newsExcerptNe.value.trim();
  let bodyNe = newsBodyNe.value.trim()
    ? newsBodyNe.value
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  // Auto-translate any missing Nepali fields so operator only types English once!
  const needsAuto = !titleNe || !excerptNe || bodyNe.length === 0;
  const origLabel = newsSubmitLabel.textContent;
  if (needsAuto) {
    newsSubmitLabel.textContent = 'Translating to नेपाली...';
    const [autoTitle, autoExcerpt, autoDate, ...autoBody] = await translateBatchToNepali([
      titleNe ? '' : titleEn,
      excerptNe ? '' : excerptEn,
      dateEn,
      ...(bodyNe.length === 0 ? bodyEn : []),
    ]);
    if (!titleNe) titleNe = autoTitle || titleEn;
    if (!excerptNe) excerptNe = autoExcerpt || excerptEn;
    if (bodyNe.length === 0) bodyNe = autoBody.length ? autoBody : bodyEn;
    var dateNe = toNepaliDigits(autoDate || dateEn);
    newsSubmitLabel.textContent = origLabel;
  } else {
    var dateNe = toNepaliDigits(dateEn);
  }

  const id = newsEditId.value || `${slugify(titleEn)}-${Date.now().toString(36)}`;
  const entry = {
    id,
    category: newsCategory.value,
    categoryLabel: { en: cat.en, ne: cat.ne },
    icon: cat.icon,
    date: { en: dateEn, ne: dateNe },
    readTime: { en: '2 min read', ne: '२ मिनेट पढाइ' },
    featured: false,
    image: newsImageUrl.value.trim(),
    imageAlt: titleEn,
    title: { en: titleEn, ne: titleNe },
    excerpt: { en: excerptEn, ne: excerptNe },
    body: { en: bodyEn, ne: bodyNe },
  };

  const existingIdx = state.content.newsItems.findIndex((n) => n.id === id);
  if (existingIdx >= 0) {
    state.content.newsItems[existingIdx] = entry;
  } else {
    state.content.newsItems.unshift(entry);
  }

  if (newsPushNotice.checked) {
    state.content.notifications.unshift({
      id: `notif-${Date.now()}`,
      articleId: id,
      type: { en: cat.en, ne: cat.ne },
      icon: cat.icon,
      time: { en: 'New', ne: 'नयाँ' },
      unread: true,
      title: { en: titleEn, ne: titleNe },
      summary: { en: excerptEn.slice(0, 110), ne: excerptNe.slice(0, 110) },
    });
    state.content.notifications = state.content.notifications.slice(0, 8);
  }

  markDirty();
  resetNewsForm();
  renderAllLists();
  await publishLiveContent(
    `save news "${titleEn.slice(0, 48)}"`,
    `News "${titleEn}" saved & published live in English & नेपाली!`,
    newsForm.querySelector('button[type="submit"]')
  );
});

/* Hero Slides */
function renderHeroList() {
  heroSlidesList.innerHTML = '';
  state.content.heroSlides.forEach((slide, idx) => {
    const row = document.createElement('div');
    row.className = 'list-row';
    const title = typeof slide.title === 'object' ? slide.title.en : slide.title;
    const tag = typeof slide.tag === 'object' ? slide.tag.en : slide.tag;

    row.innerHTML = `
      <img class="list-row__thumb" src="${slide.src}" alt="" />
      <div>
        <p class="list-row__title">${title}</p>
        <p class="list-row__meta">SLIDE 0${idx + 1} · ${tag}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="row-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">
          <span class="material-symbols-outlined">arrow_upward</span>
        </button>
        <button type="button" class="row-btn" data-down="${idx}" ${idx === state.content.heroSlides.length - 1 ? 'disabled' : ''} title="Move down">
          <span class="material-symbols-outlined">arrow_downward</span>
        </button>
        <button type="button" class="row-btn row-btn--danger" data-del="${idx}" title="Remove">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;

    row.querySelector('[data-up]')?.addEventListener('click', () => {
      if (idx === 0) return;
      [state.content.heroSlides[idx - 1], state.content.heroSlides[idx]] = [
        state.content.heroSlides[idx],
        state.content.heroSlides[idx - 1],
      ];
      markDirty();
      if (saveHeroOrderBtn) saveHeroOrderBtn.hidden = false;
      renderAllLists();
      showToast(
        `Moved "${title}" to Slide 0${idx}. Click "Save Order" to publish live.`,
        'info',
        'ORDER CHANGED'
      );
    });

    row.querySelector('[data-down]')?.addEventListener('click', () => {
      if (idx >= state.content.heroSlides.length - 1) return;
      [state.content.heroSlides[idx + 1], state.content.heroSlides[idx]] = [
        state.content.heroSlides[idx],
        state.content.heroSlides[idx + 1],
      ];
      markDirty();
      if (saveHeroOrderBtn) saveHeroOrderBtn.hidden = false;
      renderAllLists();
      showToast(
        `Moved "${title}" to Slide 0${idx + 2}. Click "Save Order" to publish live.`,
        'info',
        'ORDER CHANGED'
      );
    });

    row.querySelector('[data-del]')?.addEventListener('click', () => {
      if (state.content.heroSlides.length <= 1) {
        showBanner('Keep at least 1 hero slide active.', 'error');
        return;
      }
      state.content.heroSlides.splice(idx, 1);
      markDirty();
      if (saveHeroOrderBtn) saveHeroOrderBtn.hidden = false;
      renderAllLists();
      showToast(
        `Removed "${title}" from draft. Click "Save Order" to update the live site.`,
        'info',
        'SLIDE REMOVED'
      );
    });

    heroSlidesList.appendChild(row);
  });
}

translateHeroBtn?.addEventListener('click', async () => {
  const tag = heroTagEn.value.trim();
  const title = heroTitleEn.value.trim();
  if (!tag && !title) {
    showBanner('Enter English tag or slide caption first.', 'error');
    return;
  }
  translateHeroBtn.disabled = true;
  translateHeroBtn.textContent = 'Translating...';
  try {
    const [tagNe, titleNe] = await translateBatchToNepali([tag, title]);
    heroTagNe.value = tagNe;
    heroTitleNe.value = titleNe;
    if (heroNeDetails) heroNeDetails.open = true;
  } finally {
    translateHeroBtn.disabled = false;
    translateHeroBtn.textContent = 'Preview नेपाली now';
  }
});

heroForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(heroForm, [
    { el: heroImageUrl, label: 'Hero Photo', required: true, mediaUrl: true, requiredMsg: 'Choose a hero photo or paste a valid image URL.' },
    { el: heroTagEn, label: 'Tag', required: true, minLen: 2 },
    { el: heroTitleEn, label: 'Slide Caption', required: true, minLen: 4 },
  ]);
  if (!ok) return;

  const tagEn = heroTagEn.value.trim().toUpperCase();
  const titleEn = heroTitleEn.value.trim();
  let tagNe = heroTagNe.value.trim();
  let titleNe = heroTitleNe.value.trim();

  if (!tagNe || !titleNe) {
    const [autoTag, autoTitle] = await translateBatchToNepali([
      tagNe ? '' : tagEn,
      titleNe ? '' : titleEn,
    ]);
    if (!tagNe) tagNe = autoTag || tagEn;
    if (!titleNe) titleNe = autoTitle || titleEn;
  }

  state.content.heroSlides.unshift({
    id: `slide-${Date.now()}`,
    src: heroImageUrl.value.trim(),
    alt: titleEn,
    tag: { en: tagEn, ne: tagNe },
    title: { en: titleEn, ne: titleNe },
  });

  heroForm.reset();
  heroImgPreview.hidden = true;
  if (heroNeDetails) heroNeDetails.open = false;
  heroUploadText.textContent = 'Choose Hero Photo (16:9 recommended)';
  markDirty();
  renderAllLists();
  await publishLiveContent(
    `add hero slide "${titleEn.slice(0, 48)}"`,
    `Hero slide "${titleEn}" added & published live!`,
    heroForm.querySelector('button[type="submit"]')
  );
});

/* Honours & Trophies */
function renderHonoursList() {
  honoursItemsList.innerHTML = '';
  state.content.honours.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'list-row';
    const title = typeof item.title === 'object' ? item.title.en : item.title;
    const year = typeof item.year === 'object' ? item.year.en : item.year;
    const score = typeof item.score === 'object' ? item.score.en : item.score;

    row.innerHTML = `
      <img class="list-row__thumb" src="${item.image}" alt="" />
      <div>
        <p class="list-row__title">${title}</p>
        <p class="list-row__meta">${year} · ${score}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="row-btn" data-edit="${item.id}" title="Edit">
          <span class="material-symbols-outlined">edit</span>
        </button>
        <button type="button" class="row-btn row-btn--danger" data-del="${idx}" title="Delete">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;

    row.querySelector('[data-edit]').addEventListener('click', () => {
      clearFormErrors(honourForm);
      honourEditId.value = item.id;
      honourFormHeading.textContent = 'Edit Honour';
      honourSubmitLabel.textContent = 'Update Honour';
      resetHonourFormBtn.hidden = false;
      honourImageUrl.value = item.image || '';
      if (item.image) {
        honourImgPreview.src = item.image;
        honourImgPreview.hidden = false;
      }
      honourYearEn.value = typeof item.year === 'object' ? item.year.en : item.year || '';
      honourScoreEn.value = typeof item.score === 'object' ? item.score.en : item.score || '';
      honourTitleEn.value = typeof item.title === 'object' ? item.title.en : item.title || '';
      honourTitleNe.value = typeof item.title === 'object' ? item.title.ne || '' : '';
      honourCompEn.value = typeof item.competition === 'object' ? item.competition.en : item.competition || '';
      honourOppEn.value = typeof item.opponent === 'object' ? item.opponent.en : item.opponent || '';
      honourVenueEn.value = typeof item.venue === 'object' ? item.venue.en : item.venue || '';
      honourDescEn.value = typeof item.desc === 'object' ? item.desc.en : item.desc || '';
      honourDescNe.value = typeof item.desc === 'object' ? item.desc.ne || '' : '';
      scrollCardFormToTop(honourForm, honourTitleEn);
    });

    row.querySelector('[data-del]').addEventListener('click', () => {
      state.content.honours.splice(idx, 1);
      markDirty();
      renderAllLists();
    });

    honoursItemsList.appendChild(row);
  });
}

function resetHonourForm() {
  clearFormErrors(honourForm);
  honourForm.reset();
  honourEditId.value = '';
  honourFormHeading.textContent = 'Add Trophy / Honour';
  honourSubmitLabel.textContent = 'Save Honour';
  resetHonourFormBtn.hidden = true;
  honourImgPreview.hidden = true;
  if (honourNeDetails) honourNeDetails.open = false;
  honourUploadText.textContent = 'Upload Trophy / Celebration Photo';
}
resetHonourFormBtn.addEventListener('click', resetHonourForm);

translateHonourBtn?.addEventListener('click', async () => {
  const title = honourTitleEn.value.trim();
  const desc = honourDescEn.value.trim();
  if (!title && !desc) {
    showBanner('Enter English honour title or summary first.', 'error');
    return;
  }
  translateHonourBtn.disabled = true;
  translateHonourBtn.textContent = 'Translating...';
  try {
    const [tNe, dNe] = await translateBatchToNepali([title, desc]);
    honourTitleNe.value = tNe;
    honourDescNe.value = dNe;
    if (honourNeDetails) honourNeDetails.open = true;
  } finally {
    translateHonourBtn.disabled = false;
    translateHonourBtn.textContent = 'Preview नेपाली now';
  }
});

honourForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(honourForm, [
    { el: honourImageUrl, label: 'Trophy Photo', required: true, mediaUrl: true, requiredMsg: 'Upload a trophy photo or paste a valid image URL.' },
    { el: honourYearEn, label: 'Year', required: true },
    { el: honourScoreEn, label: 'Finish / Score', required: true },
    { el: honourTitleEn, label: 'Tournament Title', required: true, minLen: 3 },
    { el: honourCompEn, label: 'Competition Type', required: true },
    { el: honourOppEn, label: 'Opponent / Campaign', required: true },
    { el: honourVenueEn, label: 'Venue / Ground', required: true },
    { el: honourDescEn, label: 'Story / Summary', required: true, minLen: 10 },
  ]);
  if (!ok) return;

  const yearEn = honourYearEn.value.trim();
  const scoreEn = honourScoreEn.value.trim().toUpperCase();
  const titleEn = honourTitleEn.value.trim();
  const compEn = honourCompEn.value.trim();
  const oppEn = honourOppEn.value.trim();
  const venueEn = honourVenueEn.value.trim();
  const descEn = honourDescEn.value.trim();

  const origLabel = honourSubmitLabel.textContent;
  honourSubmitLabel.textContent = 'Translating to नेपाली...';

  const [autoTitle, autoScore, autoComp, autoOpp, autoVenue, autoDesc] =
    await translateBatchToNepali([
      honourTitleNe.value.trim() ? '' : titleEn,
      scoreEn,
      compEn,
      oppEn,
      venueEn,
      honourDescNe.value.trim() ? '' : descEn,
    ]);

  honourSubmitLabel.textContent = origLabel;

  const id = honourEditId.value || `${slugify(titleEn)}-${Date.now().toString(36)}`;
  const entry = {
    id,
    year: { en: yearEn, ne: toNepaliDigits(yearEn).replace(/BS/i, 'वि.सं.') },
    score: { en: scoreEn, ne: autoScore || scoreEn },
    title: { en: titleEn, ne: honourTitleNe.value.trim() || autoTitle || titleEn },
    competition: { en: compEn, ne: autoComp || compEn },
    opponent: { en: oppEn, ne: autoOpp || oppEn },
    venue: { en: venueEn, ne: autoVenue || venueEn },
    image: honourImageUrl.value.trim(),
    imageAlt: titleEn,
    desc: { en: descEn, ne: honourDescNe.value.trim() || autoDesc || descEn },
  };

  const existingIdx = state.content.honours.findIndex((h) => h.id === id);
  if (existingIdx >= 0) state.content.honours[existingIdx] = entry;
  else state.content.honours.unshift(entry);

  markDirty();
  resetHonourForm();
  renderAllLists();
  await publishLiveContent(
    `save honour "${titleEn.slice(0, 48)}"`,
    `Honour "${titleEn}" saved & published live in English & नेपाली!`,
    honourForm.querySelector('button[type="submit"]')
  );
});

/* About Us (MDX + Image Uploads + Live Preview) */
function getActiveAboutTextarea() {
  return activeAboutMdxLang === 'ne' ? aboutMdxNe : aboutMdxEn;
}

function insertAtCursor(textarea, snippet) {
  if (!textarea) return;
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  textarea.value = `${before}${snippet}${after}`;
  const cursor = start + snippet.length;
  textarea.focus();
  textarea.setSelectionRange(cursor, cursor);
  updateAboutPreview();
}

function populateAboutForm() {
  const about = state.content?.about;
  if (!about || !aboutForm) return;

  aboutImageUrl.value = about.coverImage || '';
  if (about.coverImage) {
    aboutImgPreview.src = about.coverImage;
    aboutImgPreview.hidden = false;
  } else {
    aboutImgPreview.hidden = true;
  }

  aboutKickerEn.value = about.kicker?.en || '';
  aboutKickerNe.value = about.kicker?.ne || '';
  aboutTitleEn.value = about.title?.en || '';
  aboutTitleNe.value = about.title?.ne || '';
  aboutSubtitleEn.value = about.subtitle?.en || '';
  aboutSubtitleNe.value = about.subtitle?.ne || '';
  aboutCaptionEn.value = about.coverCaption?.en || '';
  aboutCaptionNe.value = about.coverCaption?.ne || '';
  aboutMdxEn.value = about.mdx?.en || '';
  aboutMdxNe.value = about.mdx?.ne || '';
  updateAboutPreview();
}

function updateAboutPreview() {
  if (!aboutPreviewBody) return;
  const isNe = activeAboutPreviewLang === 'ne';
  const kicker = (isNe ? aboutKickerNe.value.trim() : '') || aboutKickerEn.value.trim();
  const title = (isNe ? aboutTitleNe.value.trim() : '') || aboutTitleEn.value.trim();
  const sub = (isNe ? aboutSubtitleNe.value.trim() : '') || aboutSubtitleEn.value.trim();
  const mdx = (isNe ? aboutMdxNe.value.trim() : '') || aboutMdxEn.value.trim();
  const cover = aboutImageUrl.value.trim();

  aboutPreviewKicker.textContent = kicker;
  aboutPreviewTitle.textContent = title;
  aboutPreviewSub.textContent = sub;

  if (cover) {
    aboutPreviewCover.src = cover;
    aboutPreviewCover.hidden = false;
  } else {
    aboutPreviewCover.hidden = true;
  }

  aboutPreviewBody.innerHTML = renderMdxToHtml(mdx);
}

aboutMdxLangBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAboutMdxLang = btn.dataset.aboutMdxLang === 'ne' ? 'ne' : 'en';
    aboutMdxLangBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    aboutMdxEn.hidden = activeAboutMdxLang !== 'en';
    aboutMdxNe.hidden = activeAboutMdxLang !== 'ne';
    activeAboutPreviewLang = activeAboutMdxLang;
    aboutPreviewLangBtns.forEach((b) =>
      b.classList.toggle('is-active', b.dataset.aboutPreviewLang === activeAboutPreviewLang)
    );
    updateAboutPreview();
  });
});

aboutPreviewLangBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAboutPreviewLang = btn.dataset.aboutPreviewLang === 'ne' ? 'ne' : 'en';
    aboutPreviewLangBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    updateAboutPreview();
  });
});

mdxInsertBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.mdxInsert;
    const snippets = {
      h2: '\n## Section Heading\n\n',
      bold: '**bold text**',
      list: '\n- First point\n- Second point\n',
      link: '[Official Facebook Page](https://www.facebook.com/profile.php?id=100083195811998)',
      callout: '\n<Callout title="Club Highlight" tone="crimson">\nWrite your highlight text here.\n</Callout>\n\n',
      quote: '\n<Quote author="Brothers FC" role="Khajura-4, Banke">\nYour club quote here.\n</Quote>\n\n',
    };
    insertAtCursor(getActiveAboutTextarea(), snippets[type] || '');
  });
});

aboutInlineImageFile?.addEventListener('change', async () => {
  const file = aboutInlineImageFile.files?.[0];
  if (!file) return;
  const orig = aboutInlineUploadLabel.textContent;
  aboutInlineUploadLabel.textContent = 'Uploading...';

  try {
    const dataUrl = await compressImageFile(file);
    let url = dataUrl;

    if (!state.localPreview) {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'uploadImage', filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed.');
      url = data.url;
      showBanner(`Inline MDX image uploaded to ${data.savedTo?.join(' + ')}.`, 'success');
    }

    const cleanCaption = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    insertAtCursor(
      getActiveAboutTextarea(),
      `\n<ImageCard src="${url}" caption="${cleanCaption}" />\n\n`
    );
  } catch (err) {
    showBanner(err.message || 'Inline image upload failed.', 'error');
  } finally {
    aboutInlineUploadLabel.textContent = orig;
    aboutInlineImageFile.value = '';
  }
});

aboutMdxFileImport?.addEventListener('change', async () => {
  const file = aboutMdxFileImport.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const target = getActiveAboutTextarea();
    target.value = text;
    updateAboutPreview();
    showBanner(`Imported ${file.name} into ${activeAboutMdxLang.toUpperCase()} MDX editor.`, 'success');
  } catch {
    showBanner('Could not read the selected MDX file.', 'error');
  } finally {
    aboutMdxFileImport.value = '';
  }
});

[
  aboutImageUrl,
  aboutKickerEn,
  aboutKickerNe,
  aboutTitleEn,
  aboutTitleNe,
  aboutSubtitleEn,
  aboutSubtitleNe,
  aboutMdxEn,
  aboutMdxNe,
].forEach((el) => {
  el?.addEventListener('input', updateAboutPreview);
});

aboutForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(aboutForm, [
    { el: aboutImageUrl, label: 'Cover Image', mediaUrl: true },
    { el: aboutKickerEn, label: 'Hero Kicker', required: true, minLen: 3 },
    { el: aboutTitleEn, label: 'Page Title', required: true, minLen: 3 },
    { el: aboutSubtitleEn, label: 'Hero Subtitle', required: true, minLen: 8 },
    { el: aboutMdxEn, label: 'About Us MDX Content', required: true, minLen: 15 },
  ]);
  if (!ok) return;

  const kickerEn = aboutKickerEn.value.trim();
  const titleEn = aboutTitleEn.value.trim();
  const subtitleEn = aboutSubtitleEn.value.trim();
  const captionEn = aboutCaptionEn.value.trim();
  const mdxEn = aboutMdxEn.value.trim();

  state.content.about = {
    kicker: { en: kickerEn, ne: aboutKickerNe.value.trim() || kickerEn },
    title: { en: titleEn, ne: aboutTitleNe.value.trim() || titleEn },
    subtitle: { en: subtitleEn, ne: aboutSubtitleNe.value.trim() || subtitleEn },
    coverImage: aboutImageUrl.value.trim(),
    coverCaption: { en: captionEn, ne: aboutCaptionNe.value.trim() || captionEn },
    mdx: { en: mdxEn, ne: aboutMdxNe.value.trim() || mdxEn },
  };

  markDirty();
  await publishLiveContent(
    'update About Us page (MDX)',
    'About Us (MDX) saved & published live to /about!',
    aboutForm.querySelector('button[type="submit"]')
  );
});

/* Team Members (Shown on /about) */
function getInitials(name) {
  return String(name || 'FC')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function renderTeamMembersList() {
  if (!teamMembersList) return;
  teamMembersList.innerHTML = '';
  const members = state.content.teamMembers || [];
  if (members.length === 0) {
    teamMembersList.innerHTML = '<p class="dash-muted">No team members yet. Add your first player or handler on the left.</p>';
    return;
  }

  members.forEach((member, idx) => {
    const row = document.createElement('div');
    row.className = 'list-row';
    const pos = typeof member.position === 'object' ? member.position.en : member.position || '';
    const thumbHtml = member.image
      ? `<img class="list-row__thumb list-row__thumb--avatar" src="${member.image}" alt="" />`
      : `<div class="list-row__avatar" aria-hidden="true">${getInitials(member.name)}</div>`;

    row.innerHTML = `
      ${thumbHtml}
      <div>
        <p class="list-row__title">${member.name}</p>
        <p class="list-row__meta">${pos}${member.link ? ' · Link attached' : ''}</p>
      </div>
      <div class="row-actions">
        <button type="button" class="row-btn" data-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up">
          <span class="material-symbols-outlined">arrow_upward</span>
        </button>
        <button type="button" class="row-btn" data-down="${idx}" ${idx === members.length - 1 ? 'disabled' : ''} title="Move down">
          <span class="material-symbols-outlined">arrow_downward</span>
        </button>
        <button type="button" class="row-btn" data-edit="${member.id}" title="Edit">
          <span class="material-symbols-outlined">edit</span>
        </button>
        <button type="button" class="row-btn row-btn--danger" data-del="${idx}" title="Delete">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;

    row.querySelector('[data-up]')?.addEventListener('click', () => {
      if (idx === 0) return;
      [members[idx - 1], members[idx]] = [members[idx], members[idx - 1]];
      markDirty();
      if (saveTeamOrderBtn) saveTeamOrderBtn.hidden = false;
      renderAllLists();
      showToast(
        `Moved "${member.name}" to #${idx}. Click "Save Order" to publish live.`,
        'info',
        'ORDER CHANGED'
      );
    });

    row.querySelector('[data-down]')?.addEventListener('click', () => {
      if (idx >= members.length - 1) return;
      [members[idx + 1], members[idx]] = [members[idx], members[idx + 1]];
      markDirty();
      if (saveTeamOrderBtn) saveTeamOrderBtn.hidden = false;
      renderAllLists();
      showToast(
        `Moved "${member.name}" to #${idx + 2}. Click "Save Order" to publish live.`,
        'info',
        'ORDER CHANGED'
      );
    });

    row.querySelector('[data-edit]')?.addEventListener('click', () => {
      clearFormErrors(memberForm);
      memberEditId.value = member.id;
      memberFormHeading.textContent = 'Edit Team Member';
      memberSubmitLabel.textContent = 'Update Team Member';
      resetMemberFormBtn.hidden = false;
      memberImageUrl.value = member.image || '';
      if (member.image) {
        memberImgPreview.src = member.image;
        memberImgPreview.hidden = false;
      } else {
        memberImgPreview.hidden = true;
      }
      memberName.value = member.name || '';
      memberPositionEn.value = typeof member.position === 'object' ? member.position.en : member.position || '';
      memberPositionNe.value = typeof member.position === 'object' ? member.position.ne || '' : '';
      memberDescEn.value = typeof member.desc === 'object' ? member.desc.en : member.desc || '';
      memberDescNe.value = typeof member.desc === 'object' ? member.desc.ne || '' : '';
      memberLink.value = member.link || '';
      scrollCardFormToTop(memberForm, memberName);
    });

    row.querySelector('[data-del]')?.addEventListener('click', () => {
      members.splice(idx, 1);
      markDirty();
      renderAllLists();
    });

    teamMembersList.appendChild(row);
  });
}

function resetMemberForm() {
  clearFormErrors(memberForm);
  memberForm?.reset();
  if (memberEditId) memberEditId.value = '';
  if (memberFormHeading) memberFormHeading.textContent = 'Add Team Member';
  if (memberSubmitLabel) memberSubmitLabel.textContent = 'Save Team Member';
  if (resetMemberFormBtn) resetMemberFormBtn.hidden = true;
  if (memberImgPreview) memberImgPreview.hidden = true;
  if (memberNeDetails) memberNeDetails.open = false;
  if (memberUploadText) memberUploadText.textContent = 'Upload Member Photo (optional)';
}
resetMemberFormBtn?.addEventListener('click', resetMemberForm);

translateMemberBtn?.addEventListener('click', async () => {
  const pos = memberPositionEn.value.trim();
  const desc = memberDescEn.value.trim();
  if (!pos && !desc) {
    showBanner('Enter English position or description first.', 'error');
    return;
  }
  translateMemberBtn.disabled = true;
  translateMemberBtn.textContent = 'Translating...';
  try {
    const [posNe, descNe] = await translateBatchToNepali([pos, desc]);
    memberPositionNe.value = posNe;
    memberDescNe.value = descNe;
    if (memberNeDetails) memberNeDetails.open = true;
  } finally {
    translateMemberBtn.disabled = false;
    translateMemberBtn.textContent = 'Preview नेपाली now';
  }
});

memberForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(memberForm, [
    { el: memberImageUrl, label: 'Member Photo', mediaUrl: true },
    { el: memberName, label: 'Full Name', required: true, minLen: 2 },
    { el: memberPositionEn, label: 'Position / Role', required: true, minLen: 2 },
    { el: memberLink, label: 'Profile Link', url: true },
  ]);
  if (!ok) return;

  const name = memberName.value.trim();
  const posEn = memberPositionEn.value.trim();
  const descEn = memberDescEn.value.trim();
  let posNe = memberPositionNe.value.trim();
  let descNe = memberDescNe.value.trim();

  const origLabel = memberSubmitLabel.textContent;
  if ((!posNe && posEn) || (!descNe && descEn)) {
    memberSubmitLabel.textContent = 'Translating to नेपाली...';
    const [autoPos, autoDesc] = await translateBatchToNepali([
      posNe ? '' : posEn,
      descNe ? '' : descEn,
    ]);
    if (!posNe) posNe = autoPos || posEn;
    if (!descNe) descNe = autoDesc || descEn;
    memberSubmitLabel.textContent = origLabel;
  }

  const id = memberEditId.value || `member-${slugify(name)}-${Date.now().toString(36)}`;
  const entry = {
    id,
    name,
    position: { en: posEn, ne: posNe || posEn },
    desc: { en: descEn, ne: descNe || descEn },
    image: memberImageUrl.value.trim(),
    link: memberLink.value.trim(),
  };

  if (!Array.isArray(state.content.teamMembers)) state.content.teamMembers = [];
  const existingIdx = state.content.teamMembers.findIndex((m) => m.id === id);
  if (existingIdx >= 0) state.content.teamMembers[existingIdx] = entry;
  else state.content.teamMembers.unshift(entry);

  markDirty();
  resetMemberForm();
  renderAllLists();
  await publishLiveContent(
    `save team member "${name}"`,
    `Team member "${name}" saved & published live to /about in English & नेपाली!`,
    memberForm.querySelector('button[type="submit"]')
  );
});

/* Scheduled Matches & 4-Stage Automatic Cron Alerts */
function renderMatchCronPreview() {
  if (!matchCronTimeline) return;
  const iso = buildNepalIso(matchDateInput?.value, matchTimeInput?.value);
  if (!iso || matchStatusInput?.value === 'completed' || !matchAlertsEnabled?.checked) {
    matchCronTimeline.innerHTML =
      '<p class="dash-muted" style="margin:0;">Pick a match date &amp; start time (e.g. 1:00 PM) to see when auto reminders will go out (Morning, 1 hr before, 30 min before, and Start time).</p>';
    return;
  }

  const milestones = computeMatchAlertMilestones({
    id: 'preview',
    opponent: { en: matchOpponentEn?.value.trim() || 'Opponent' },
    competition: { en: matchCompEn?.value.trim() || 'Matchday' },
    venue: { en: matchVenueEn?.value.trim() || 'Khajura-4' },
    kickoffAt: iso,
    status: matchStatusInput?.value || 'upcoming',
    alertsEnabled: true,
  });

  matchCronTimeline.innerHTML = milestones
    .map((m) => {
      const p = getNepalParts(m.targetMs);
      const timeStr = m.stage === 'morning' ? '7:00–8:00 AM' : formatTime12h(p.hours, p.minutes, 'en');
      return `
        <div class="cron-step">
          <span class="material-symbols-outlined" aria-hidden="true">${m.icon}</span>
          <div>
            <strong>${timeStr} NST</strong>
            <span>${m.label}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

[matchDateInput, matchTimeInput, matchStatusInput, matchAlertsEnabled, matchOpponentEn].forEach((el) => {
  el?.addEventListener('input', renderMatchCronPreview);
  el?.addEventListener('change', renderMatchCronPreview);
});

function renderMatchesList() {
  if (!matchesItemsList) return;
  matchesItemsList.innerHTML = '';
  const list = state.content.matches || [];

  if (list.length === 0) {
    matchesItemsList.innerHTML =
      '<p class="dash-muted">No matches added yet. Add a match on the left to send automatic reminders in the morning (7–8 AM), 1 hr before, 30 min before, and at start time.</p>';
    return;
  }

  list.forEach((m, idx) => {
    const row = document.createElement('div');
    row.className = 'list-row list-row--match';
    const opp = typeof m.opponent === 'object' ? m.opponent.en : m.opponent;
    const comp = typeof m.competition === 'object' ? m.competition.en : m.competition;
    const sent = m.sentAlerts || {};
    const stages = [
      { key: 'morning', label: '7–8 AM' },
      { key: '1h', label: '1 hr' },
      { key: '30m', label: '30 min' },
      { key: 'kickoff', label: 'Kickoff' },
    ];
    const pillsHtml = stages
      .map(
        (s) =>
          `<span class="cron-pill${sent[s.key] ? ' is-sent' : ''}">${sent[s.key] ? '✓ ' : ''}${s.label}</span>`
      )
      .join('');

    row.innerHTML = `
      <div class="match-row__badge">
        <span class="material-symbols-outlined" aria-hidden="true">sports_soccer</span>
      </div>
      <div>
        <p class="list-row__title">Brothers FC vs ${opp}</p>
        <p class="list-row__meta">${comp} · ${formatKickoffNepal(m.kickoffAt, 'en')} · ${String(m.status || 'upcoming').toUpperCase()}</p>
        <div class="cron-pill-row">${pillsHtml}</div>
      </div>
      <div class="row-actions">
        <button type="button" class="row-btn" data-edit="${m.id}" title="Edit">
          <span class="material-symbols-outlined">edit</span>
        </button>
        <button type="button" class="row-btn row-btn--danger" data-del="${idx}" title="Delete">
          <span class="material-symbols-outlined">delete</span>
        </button>
      </div>
    `;

    row.querySelector('[data-edit]')?.addEventListener('click', () => {
      clearFormErrors(matchForm);
      matchEditId.value = m.id;
      matchFormHeading.textContent = 'Edit Match';
      matchSubmitLabel.textContent = 'Update Match';
      resetMatchFormBtn.hidden = false;
      matchOpponentEn.value = opp || '';
      matchCompEn.value = comp || '';
      matchVenueEn.value = typeof m.venue === 'object' ? m.venue.en : m.venue || '';
      const ms = Date.parse(m.kickoffAt);
      if (Number.isFinite(ms)) {
        const p = getNepalParts(ms);
        matchDateInput.value = `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
        matchTimeInput.value = `${String(p.hours).padStart(2, '0')}:${String(p.minutes).padStart(2, '0')}`;
      }
      matchStatusInput.value = m.status || 'upcoming';
      matchAlertsEnabled.checked = m.alertsEnabled !== false;
      renderMatchCronPreview();
      scrollCardFormToTop(matchForm, matchOpponentEn);
    });

    row.querySelector('[data-del]')?.addEventListener('click', () => {
      list.splice(idx, 1);
      markDirty();
      renderAllLists();
      showToast('Match removed from schedule.', 'info');
    });

    matchesItemsList.appendChild(row);
  });
}

function resetMatchForm() {
  clearFormErrors(matchForm);
  matchForm?.reset();
  if (matchEditId) matchEditId.value = '';
  if (matchFormHeading) matchFormHeading.textContent = 'Add Next Match';
  if (matchSubmitLabel) matchSubmitLabel.textContent = 'Save Match';
  if (resetMatchFormBtn) resetMatchFormBtn.hidden = true;
  if (matchTimeInput) matchTimeInput.value = '13:00';
  if (matchAlertsEnabled) matchAlertsEnabled.checked = true;
  renderMatchCronPreview();
}
resetMatchFormBtn?.addEventListener('click', resetMatchForm);

matchForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(matchForm, [
    { el: matchOpponentEn, label: 'Opponent Team', required: true, minLen: 2 },
    { el: matchCompEn, label: 'Match / Cup Name', required: true, minLen: 2 },
    { el: matchVenueEn, label: 'Ground / Place', required: true, minLen: 2 },
    { el: matchDateInput, label: 'Match Date', required: true },
    { el: matchTimeInput, label: 'Start Time', required: true },
  ]);
  if (!ok) return;

  const opponentEn = matchOpponentEn.value.trim();
  const compEn = matchCompEn.value.trim();
  const venueEn = matchVenueEn.value.trim();
  const kickoffAt = buildNepalIso(matchDateInput.value, matchTimeInput.value);

  const origLabel = matchSubmitLabel.textContent;
  matchSubmitLabel.textContent = 'Translating to नेपाली...';
  const [opponentNe, compNe, venueNe] = await translateBatchToNepali([opponentEn, compEn, venueEn]);
  matchSubmitLabel.textContent = origLabel;

  const id = matchEditId.value || `match-${slugify(opponentEn)}-${Date.now().toString(36)}`;
  const existing = (state.content.matches || []).find((m) => m.id === id);
  const entry = {
    id,
    opponent: { en: opponentEn, ne: opponentNe || opponentEn },
    competition: { en: compEn, ne: compNe || compEn },
    venue: { en: venueEn, ne: venueNe || venueEn },
    kickoffAt,
    status: matchStatusInput.value || 'upcoming',
    alertsEnabled: Boolean(matchAlertsEnabled.checked),
    sentAlerts: existing && existing.kickoffAt === kickoffAt ? existing.sentAlerts || {} : {},
  };

  if (!Array.isArray(state.content.matches)) state.content.matches = [];
  const existingIdx = state.content.matches.findIndex((m) => m.id === id);
  if (existingIdx >= 0) state.content.matches[existingIdx] = entry;
  else state.content.matches.unshift(entry);

  markDirty();
  resetMatchForm();
  renderAllLists();
  await publishLiveContent(
    `save match vs "${oppEn.slice(0, 42)}"`,
    `Match vs ${oppEn} saved & published live with 4-stage auto reminders!`,
    matchForm.querySelector('button[type="submit"]')
  );
});

runCronNowBtn?.addEventListener('click', async () => {
  runCronNowBtn.disabled = true;
  const orig = runCronNowBtn.textContent;
  runCronNowBtn.textContent = 'Checking alerts...';
  try {
    const res = await fetch('/api/cron-match-alerts', { method: 'POST' });
    const data = await res.json();
    if (res.status === 401) {
      handleSessionExpired();
      return;
    }
    if (!res.ok) throw new Error(data.error || 'Could not check match alerts.');
    if (data.dueCount > 0) {
      showToast(
        `Sent ${data.dueCount} match reminder(s) at ${data.checkedAtNst}!`,
        'success',
        'ALERTS SENT'
      );
      const reloaded = await loadClubContent();
      state.content = reloaded.content;
      renderAllLists();
    } else {
      showToast(`Checked at ${data.checkedAtNst} — no match reminders due right now.`, 'info', 'ALL GOOD');
    }
  } catch (err) {
    showToast(err.message || 'Could not check match alerts.', 'error', 'ALERT ERROR');
  } finally {
    runCronNowBtn.disabled = false;
    runCronNowBtn.textContent = orig;
  }
});

/* Unified Site Brand Logo & Footer Settings */
function populateSiteSettingsForm() {
  const s = state.content?.siteSettings;
  if (!s || !siteSettingsForm) return;
  siteLogoUrl.value = s.logo || DEFAULT_SITE_SETTINGS.logo;
  syncLogoPreviews(siteLogoUrl.value);
  footerNoteEn.value = typeof s.footerNote === 'object' ? s.footerNote.en || '' : s.footerNote || '';
  footerNoteNe.value = typeof s.footerNote === 'object' ? s.footerNote.ne || '' : '';
  socialFacebook.value = s.socials?.facebook || '';
  socialInstagram.value = s.socials?.instagram || '';
  socialTiktok.value = s.socials?.tiktok || '';
  socialWhatsapp.value = s.socials?.whatsapp || '';
}

translateFooterBtn?.addEventListener('click', async () => {
  const note = footerNoteEn.value.trim();
  if (!note) {
    showBanner('Enter English footer subtext first.', 'error');
    return;
  }
  translateFooterBtn.disabled = true;
  translateFooterBtn.textContent = 'Translating...';
  try {
    const [noteNe] = await translateBatchToNepali([note]);
    footerNoteNe.value = noteNe;
    if (footerNeDetails) footerNeDetails.open = true;
  } finally {
    translateFooterBtn.disabled = false;
    translateFooterBtn.textContent = 'Preview नेपाली now';
  }
});

siteSettingsForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(siteSettingsForm, [
    { el: siteLogoUrl, label: 'Main Club Logo', required: true, mediaUrl: true },
    { el: footerNoteEn, label: 'Footer Subtext', required: true, minLen: 4 },
    { el: socialFacebook, label: 'Facebook Link', url: true },
    { el: socialInstagram, label: 'Instagram Link', url: true },
    { el: socialTiktok, label: 'TikTok Link', url: true },
    { el: socialWhatsapp, label: 'WhatsApp', whatsapp: true },
  ]);
  if (!ok) return;

  const noteEn = footerNoteEn.value.trim();
  let noteNe = footerNoteNe.value.trim();

  const origLabel = siteSettingsSubmitLabel.textContent;
  if (!noteNe && noteEn) {
    siteSettingsSubmitLabel.textContent = 'Translating to नेपाली...';
    const [autoNote] = await translateBatchToNepali([noteEn]);
    noteNe = autoNote || noteEn;
    siteSettingsSubmitLabel.textContent = origLabel;
  }

  state.content.siteSettings = {
    logo: siteLogoUrl.value.trim() || DEFAULT_SITE_SETTINGS.logo,
    footerNote: { en: noteEn, ne: noteNe || noteEn },
    socials: {
      facebook: socialFacebook.value.trim(),
      instagram: socialInstagram.value.trim(),
      tiktok: socialTiktok.value.trim(),
      whatsapp: socialWhatsapp.value.trim(),
    },
  };

  applySiteChrome(state.content.siteSettings, 'en');
  markDirty();
  await publishLiveContent(
    'update brand logo & footer settings',
    'Brand logo & footer saved & published live across every page!',
    siteSettingsForm.querySelector('button[type="submit"]')
  );
});

/* Club Stats */
statsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const ok = validateForm(statsForm, [
    { el: statFinals, label: 'Tournament Finals', nonNegativeInt: true },
    { el: statPodiums, label: 'Runner-Up / Trophy Finishes', nonNegativeInt: true },
    { el: statSquad, label: 'Active Squad Players', nonNegativeInt: true },
    { el: statFollowers, label: 'Facebook Supporters', nonNegativeInt: true },
  ]);
  if (!ok) return;

  state.content.stats = {
    finals: Number(statFinals.value) || 0,
    podiums: Number(statPodiums.value) || 0,
    squad: Number(statSquad.value) || 0,
    followers: Number(statFollowers.value) || 0,
  };
  markDirty();
  await publishLiveContent(
    'update club stats',
    'Club stats saved & published live!',
    statsForm.querySelector('button[type="submit"]')
  );
});

/* ==========================================================================
   Publish Live (Hybrid Vercel Blob Instant + GitHub Fallback/Backup)
   ========================================================================== */
async function publishLiveContent(customSummary, successMessage, triggerBtn = publishAllBtn) {
  if (publishAllBtn) publishAllBtn.disabled = true;
  if (triggerBtn && triggerBtn !== publishAllBtn) triggerBtn.disabled = true;

  const labelSpan = triggerBtn && triggerBtn !== publishAllBtn ? triggerBtn.querySelector('span:last-child') : null;
  const origLabel = labelSpan?.textContent || '';
  if (labelSpan) labelSpan.textContent = 'Saving...';

  try {
    if (state.localPreview) {
      localStorage.setItem(LOCAL_PREVIEW_KEY, JSON.stringify(state.content));
      saveContentCache(state.content);
      clearDirty();
      showBanner(
        successMessage ||
          'Saved to Local Preview! Open Home, /news, /honours, or /about to see your updates instantly.',
        'success'
      );
      return true;
    }

    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'saveContent',
        content: state.content,
        summary:
          customSummary ||
          `update club content (${state.content.newsItems.length} news, ${state.content.teamMembers?.length || 0} team, site chrome)`,
      }),
    });

    const data = await res.json();
    if (res.status === 401) {
      handleSessionExpired();
      return false;
    }
    if (!res.ok) throw new Error(data.error || 'Publish failed.');

    saveContentCache(state.content);
    clearDirty();
    const timingMsg = data.fallbackUsed
      ? 'Vercel Blob free-tier limit hit — automatically saved via GitHub fallback! Live via GitHub CDN immediately and Vercel auto-deploy.'
      : data.instant
        ? data.savedTo?.includes('github')
          ? 'Live instantly via Vercel Blob and mirrored to GitHub backup!'
          : 'Live instantly via Vercel Blob!'
        : 'Committed to GitHub — live via GitHub CDN & Vercel auto-deploy!';
    showBanner(
      successMessage
        ? `${successMessage} (${data.savedTo.join(' + ')}). ${timingMsg}`
        : `Published cleanly by ${data.updatedBy} (${data.savedTo.join(' + ')}). ${timingMsg}`,
      'success'
    );
    return true;
  } catch (err) {
    showBanner(err.message || 'Failed to publish.', 'error');
    return false;
  } finally {
    if (publishAllBtn) publishAllBtn.disabled = false;
    if (triggerBtn && triggerBtn !== publishAllBtn) triggerBtn.disabled = false;
    if (labelSpan) labelSpan.textContent = origLabel;
  }
}

publishAllBtn.addEventListener('click', () => {
  publishLiveContent();
});

saveHeroOrderBtn?.addEventListener('click', () => {
  const firstSlide = state.content.heroSlides?.[0];
  const firstTitle =
    typeof firstSlide?.title === 'object' ? firstSlide.title.en : firstSlide?.title || 'Slide 01';
  publishLiveContent(
    `reorder hero slides (${state.content.heroSlides.length} active)`,
    `Hero slideshow order saved live! Slide 01 is now "${firstTitle}"`,
    saveHeroOrderBtn
  );
});

saveTeamOrderBtn?.addEventListener('click', () => {
  publishLiveContent(
    `reorder team roster (${state.content.teamMembers?.length || 0} members)`,
    'Team roster order saved live!',
    saveTeamOrderBtn
  );
});

/* ==========================================================================
   Proper Authentication Flow (Session Guard, Password Toggle, Remember User)
   ========================================================================== */
togglePasswordBtn?.addEventListener('click', () => {
  const showing = loginPassword.type === 'text';
  loginPassword.type = showing ? 'password' : 'text';
  togglePasswordBtn.setAttribute('aria-pressed', String(!showing));
  togglePasswordBtn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  const icon = togglePasswordBtn.querySelector('.material-symbols-outlined');
  if (icon) icon.textContent = showing ? 'visibility' : 'visibility_off';
});

try {
  const remembered = localStorage.getItem(REMEMBER_USER_KEY);
  if (remembered && loginUsername) loginUsername.value = remembered;
} catch {
  // ignore
}

function getInitialTab() {
  const hashTab = window.location.hash.replace(/^#/, '');
  if (panels[hashTab]) return hashTab;
  try {
    const saved = localStorage.getItem(ACTIVE_TAB_KEY);
    if (saved && panels[saved]) return saved;
  } catch {
    // ignore
  }
  return 'news';
}

async function enterDashboard(user, storageMode, localPreview = false, role = null, showWelcome = false) {
  state.user = user;
  state.role = role;
  state.storageMode = storageMode;
  state.localPreview = localPreview;

  const roleSuffix = role ? ` · ${role.charAt(0).toUpperCase()}${role.slice(1)}` : '';
  operatorMeta.textContent = localPreview
    ? 'Local Preview Mode'
    : `Signed in as ${user}${roleSuffix}`;

  const modeLabels = {
    'blob+github': 'Vercel Blob + GitHub Failover',
    blob: 'Vercel Blob Only',
    github: 'GitHub Mode (Zero Vercel Quota)',
    local: 'Local Preview',
    unconfigured: 'Setup Env Vars',
  };
  storagePill.textContent = modeLabels[storageMode] || storageMode;

  const loaded = await loadClubContent();
  state.content = loaded.content;

  // Restore any unsaved draft backed up on session expiry
  try {
    const backup = sessionStorage.getItem(DRAFT_BACKUP_KEY);
    if (backup) {
      state.content = JSON.parse(backup);
      sessionStorage.removeItem(DRAFT_BACKUP_KEY);
      markDirty();
      showToast('Restored your unsaved draft from before session expiry.', 'info', 'DRAFT RESTORED');
    }
  } catch {
    // ignore
  }

  if (authCheckingState) authCheckingState.hidden = true;
  loginScreen.hidden = true;
  dashApp.hidden = false;
  renderAllLists();
  switchTab(getInitialTab(), false);

  if (showWelcome) {
    showToast(
      localPreview
        ? 'Entered Local Preview Mode. Changes save in browser preview.'
        : `Welcome back, ${user}!`,
      'success',
      'SIGNED IN'
    );
  }
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;

  const ok = validateForm(loginForm, [
    { el: loginUsername, label: 'Username', required: true, minLen: 2 },
    { el: loginPassword, label: 'Password', required: true, minLen: 4 },
  ]);
  if (!ok) return;

  loginSubmitBtn.disabled = true;
  if (loginSubmitText) loginSubmitText.textContent = 'Signing in...';

  try {
    const username = loginUsername.value.trim();
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'login',
        username,
        password: loginPassword.value,
      }),
    });

    const rawText = await res.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      throw new Error(
        isLocal
          ? 'Could not reach local /api/auth. Restart npm run dev or use Local Preview Mode below.'
          : 'Authentication service returned an unexpected response.'
      );
    }

    if (!res.ok) {
      if (res.status === 401) {
        setFieldError(loginPassword, 'Incorrect username or password.');
        focusInvalidField(loginPassword);
      }
      throw new Error(data.error || 'Sign-in failed.');
    }

    try {
      if (rememberUsername?.checked) {
        localStorage.setItem(REMEMBER_USER_KEY, username);
      } else {
        localStorage.removeItem(REMEMBER_USER_KEY);
      }
    } catch {
      // ignore
    }

    loginPassword.value = '';
    clearFormErrors(loginForm);
    await enterDashboard(data.user, data.storage?.mode || 'unconfigured', false, data.role, true);
  } catch (err) {
    const msg = err.message || 'Sign-in failed.';
    loginError.textContent = msg;
    loginError.hidden = false;
    showToast(msg, 'error', 'SIGN-IN FAILED');
  } finally {
    loginSubmitBtn.disabled = false;
    if (loginSubmitText) loginSubmitText.textContent = 'Sign In to Dashboard';
  }
});

enterLocalDemoBtn?.addEventListener('click', () => {
  enterDashboard('local-admin', 'local', true, 'preview', true);
});

logoutBtn.addEventListener('click', async () => {
  if (state.dirty) {
    const proceed = window.confirm('You have unpublished draft changes. Sign out anyway?');
    if (!proceed) return;
  }
  if (!state.localPreview) {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
  }
  clearDirty();
  dashApp.hidden = true;
  loginScreen.hidden = false;
  loginPassword.value = '';
  showToast('You have been signed out safely.', 'info', 'SIGNED OUT');
  loginUsername.focus();
});

async function checkInitialAuth() {
  const isLocal =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  try {
    const res = await fetch('/api/auth', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (data.authenticated && data.user) {
        await enterDashboard(data.user, data.storage?.mode || 'unconfigured', false, data.role, false);
        return;
      }

      if (authStatusPill && authStatusText) {
        authStatusPill.hidden = false;
        if (data.configured) {
          authStatusPill.classList.remove('is-warn');
          authStatusText.textContent = 'Operator Auth Active · Signed HttpOnly Cookie';
        } else {
          authStatusPill.classList.add('is-warn');
          authStatusText.textContent = 'Set DASHBOARD_USERS in .env or Vercel Env Vars';
        }
      }

      if (isLocal && localDevBox) {
        localDevBox.hidden = false;
        if (data.configured && localDevCopy) {
          localDevCopy.innerHTML =
            '<strong>Local Preview Option:</strong> Sign in above with your <code>.env</code> account, or test offline using browser storage.';
        }
      }

      if (authCheckingState) authCheckingState.hidden = true;
      loginScreen.hidden = false;
      (loginUsername.value ? loginPassword : loginUsername).focus();
      return;
    }
  } catch {
    // Fallback below on localhost
  }

  if (isLocal && localDevBox) {
    localDevBox.hidden = false;
  }
  if (authCheckingState) authCheckingState.hidden = true;
  loginScreen.hidden = false;
}

checkInitialAuth();
