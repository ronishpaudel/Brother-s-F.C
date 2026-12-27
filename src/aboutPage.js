import { inject } from '@vercel/analytics';
import { getInstantContent, loadClubContent } from './contentLoader.js';
import { TRANSLATIONS, toNepaliDigits } from './i18n.js';
import { renderMdxToHtml } from './mdxRenderer.js';
import { attachMediaSkeleton } from './mediaLoader.js';
import { openImageViewer, openMemberProfile } from './mediaViewer.js';
import { arePwaAlertsEnabled, enablePwaAlerts, initPwa } from './pwa.js';
import { applySiteChrome } from './siteChrome.js';

inject();
initPwa();

const savedLang = (() => {
  try {
    return localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
  } catch {
    return 'en';
  }
})();

const instant = getInstantContent();
const state = {
  lang: savedLang,
  stats: { ...instant.stats },
  about: instant.about,
  teamMembers: instant.teamMembers,
  siteSettings: instant.siteSettings,
};

function t(key) {
  return TRANSLATIONS[state.lang]?.[key] ?? TRANSLATIONS.en[key] ?? '';
}

function pick(field) {
  if (field && typeof field === 'object' && !Array.isArray(field)) {
    return field[state.lang] || field.en || '';
  }
  return field || '';
}

function formatNum(value, pad = 0) {
  const padded = pad ? String(value).padStart(pad, '0') : String(value);
  return state.lang === 'ne' ? toNepaliDigits(padded) : padded;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function linkifyText(raw) {
  let html = escapeHtml(raw);
  html = html.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<)"']+)/g, (_m, lead, rawUrl) => {
    const clean = rawUrl.replace(/[.,;:!?]+$/, '');
    const trailing = rawUrl.slice(clean.length);
    const href = clean.startsWith('www.') ? `https://${clean}` : clean;
    const label = clean.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    return `${lead}<a class="mdx-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}<span class="mdx-link__ext" aria-hidden="true">↗</span></a>${trailing}`;
  });
  return html;
}

function getInitials(name) {
  return String(name || 'BFC')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

const scrollProgressBar = document.getElementById('scrollProgressBar');
const siteHeader = document.getElementById('siteHeader');
const langButtons = Array.from(document.querySelectorAll('[data-lang]'));
const menuTrigger = document.getElementById('menuTrigger');
const mobileNav = document.getElementById('mobileNav');
const pwaAlertsTopBtn = document.getElementById('pwaAlertsTopBtn');

const aboutKicker = document.getElementById('aboutKicker');
const aboutTitle = document.getElementById('aboutTitle');
const aboutSubtitle = document.getElementById('aboutSubtitle');
const aboutCoverFigure = document.getElementById('aboutCoverFigure');
const aboutCoverFrame = document.getElementById('aboutCoverFrame');
const aboutCoverImg = document.getElementById('aboutCoverImg');
const aboutCoverBackdrop = document.getElementById('aboutCoverBackdrop');
const aboutCoverCaption = document.getElementById('aboutCoverCaption');
const aboutMdxContent = document.getElementById('aboutMdxContent');
const aboutTeamGrid = document.getElementById('aboutTeamGrid');

const aboutStatFinals = document.getElementById('aboutStatFinals');
const aboutStatSquad = document.getElementById('aboutStatSquad');
const aboutStatFollowers = document.getElementById('aboutStatFollowers');

function updatePwaBtn() {
  const on = arePwaAlertsEnabled();
  if (!pwaAlertsTopBtn) return;
  pwaAlertsTopBtn.innerHTML = `
    <span class="material-symbols-outlined notif-trigger__icon" aria-hidden="true">${on ? 'check_circle' : 'notifications_active'}</span>
    <span class="notif-trigger__label">${on ? t('pwaAlertsOn') : t('pwaEnableAlerts')}</span>
  `;
}

function renderTeamMembers() {
  if (!aboutTeamGrid) return;
  aboutTeamGrid.innerHTML = '';

  state.teamMembers.forEach((member) => {
    const card = document.createElement('article');
    card.className = 'member-card is-clickable';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${member.name} — view profile`);

    const position = pick(member.position);
    const desc = pick(member.desc);
    const safeLink =
      member.link && /^https?:\/\//i.test(member.link)
        ? member.link
        : member.link
          ? `https://${member.link}`
          : '';

    const mediaHtml = member.image
      ? `<div class="member-card__media media-skeleton"><img src="${escapeHtml(member.image)}" alt="${escapeHtml(member.name)}" loading="lazy" decoding="async" /><span class="member-card__stripe" aria-hidden="true"></span></div>`
      : `<div class="member-card__media member-card__media--placeholder" aria-hidden="true"><span class="member-card__initials">${escapeHtml(getInitials(member.name))}</span><span class="member-card__stripe"></span></div>`;

    card.innerHTML = `
      ${mediaHtml}
      <div class="member-card__body">
        <div class="member-card__identity">
          <p class="member-card__role">${escapeHtml(position)}</p>
          <h3 class="member-card__name">${escapeHtml(member.name)}</h3>
        </div>
        ${desc ? `<p class="member-card__desc">${linkifyText(desc)}</p>` : ''}
        ${
          safeLink
            ? `<a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="member-card__link">
                <span>${escapeHtml(safeLink.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 34))}</span>
                <span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>
              </a>`
            : ''
        }
      </div>
    `;

    const imgWrap = card.querySelector('.member-card__media');
    const imgEl = imgWrap?.querySelector('img');
    if (imgWrap && imgEl) attachMediaSkeleton(imgEl, imgWrap);

    const openProfile = () => {
      openMemberProfile({
        name: member.name,
        position,
        descHtml: desc ? linkifyText(desc) : '',
        image: member.image || '',
        initials: getInitials(member.name),
        link: safeLink,
      });
    };

    card.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      if (window.getSelection()?.toString()) return;
      openProfile();
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('a')) return;
        e.preventDefault();
        openProfile();
      }
    });

    aboutTeamGrid.appendChild(card);
  });
}

function renderAbout() {
  const about = state.about;
  if (!about) return;

  if (aboutKicker) aboutKicker.textContent = pick(about.kicker);
  if (aboutTitle) aboutTitle.textContent = pick(about.title);
  if (aboutSubtitle) aboutSubtitle.textContent = pick(about.subtitle);

  if (about.coverImage && aboutCoverImg && aboutCoverFigure) {
    if (aboutCoverImg.getAttribute('src') !== about.coverImage) {
      aboutCoverImg.src = about.coverImage;
    }
    if (aboutCoverBackdrop && aboutCoverBackdrop.getAttribute('src') !== about.coverImage) {
      aboutCoverBackdrop.src = about.coverImage;
    }
    aboutCoverImg.alt = pick(about.coverCaption) || pick(about.title);
    aboutCoverFigure.hidden = false;
    attachMediaSkeleton(aboutCoverImg, aboutCoverFrame);
  } else if (aboutCoverFigure) {
    aboutCoverFigure.hidden = true;
  }

  if (aboutCoverCaption) {
    const cap = pick(about.coverCaption);
    aboutCoverCaption.textContent = cap;
    aboutCoverCaption.hidden = !cap;
  }

  if (aboutMdxContent) {
    aboutMdxContent.innerHTML = renderMdxToHtml(pick(about.mdx));
    aboutMdxContent.querySelectorAll('.media-skeleton').forEach((wrap) => {
      const img = wrap.querySelector('img');
      if (img) {
        attachMediaSkeleton(img, wrap);
        wrap.classList.add('is-zoomable');
        wrap.setAttribute('role', 'button');
        wrap.setAttribute('tabindex', '0');
        wrap.setAttribute('aria-label', img.alt || 'View photo');
        const figureCaption = wrap.closest('figure')?.querySelector('figcaption')?.textContent || img.alt || '';
        const open = () =>
          openImageViewer({
            src: img.getAttribute('src'),
            alt: img.alt,
            caption: figureCaption,
            shape: 'rect',
          });
        wrap.addEventListener('click', open);
        wrap.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        });
      }
    });
  }

  if (aboutStatFinals) aboutStatFinals.textContent = formatNum(state.stats.finals, 2);
  if (aboutStatSquad) aboutStatSquad.textContent = formatNum(state.stats.squad);
  if (aboutStatFollowers) aboutStatFollowers.textContent = formatNum(state.stats.followers);

  renderTeamMembers();
}

function applyLanguage(nextLang) {
  state.lang = nextLang === 'ne' ? 'ne' : 'en';
  document.documentElement.lang = state.lang;
  document.title = t('aboutPageTitle') || 'About Us — Brothers FC Khajura';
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
  applySiteChrome(state.siteSettings, state.lang);
  renderAbout();
}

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

if (aboutCoverFigure) {
  aboutCoverFigure.classList.add('is-zoomable');
  aboutCoverFigure.setAttribute('role', 'button');
  aboutCoverFigure.setAttribute('tabindex', '0');
  aboutCoverFigure.setAttribute('aria-label', 'View cover photo');
  const openCover = () => {
    const src = aboutCoverImg?.getAttribute('src');
    if (!src) return;
    openImageViewer({
      src,
      alt: aboutCoverImg.alt,
      title: pick(state.about?.title),
      caption: pick(state.about?.coverCaption),
      shape: 'rect',
    });
  };
  aboutCoverFigure.addEventListener('click', openCover);
  aboutCoverFigure.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCover();
    }
  });
}

pwaAlertsTopBtn?.addEventListener('click', async () => {
  await enablePwaAlerts({
    confirmTitle: t('pwaWelcomeTitle'),
    confirmBody: t('pwaWelcomeBody'),
    url: '/about',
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
  // 0ms immediate paint from cached siteSettings + content
  applyLanguage(state.lang);

  // Silent background refresh from live /api/content
  const { content } = await loadClubContent();
  const changed =
    JSON.stringify(content.about) !== JSON.stringify(state.about) ||
    JSON.stringify(content.teamMembers) !== JSON.stringify(state.teamMembers) ||
    JSON.stringify(content.siteSettings) !== JSON.stringify(state.siteSettings) ||
    JSON.stringify(content.stats) !== JSON.stringify(state.stats);

  state.about = content.about;
  state.teamMembers = content.teamMembers;
  state.siteSettings = content.siteSettings;
  state.stats = { ...content.stats };

  if (changed) {
    applySiteChrome(state.siteSettings, state.lang);
    renderAbout();
  }
}

bootstrap();
