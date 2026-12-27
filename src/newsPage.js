import { inject } from '@vercel/analytics';
import { getInstantContent, loadClubContent } from './contentLoader.js';
import { TRANSLATIONS } from './i18n.js';
import { attachMediaSkeleton, preloadImages } from './mediaLoader.js';
import { openImageViewer } from './mediaViewer.js';
import { arePwaAlertsEnabled, enablePwaAlerts, initPwa } from './pwa.js';
import { openShareModal } from './shareArticle.js';
import { applySiteChrome } from './siteChrome.js';

inject();
initPwa();

const urlLangParam = new URLSearchParams(window.location.search).get('lang');
const savedLang = (() => {
  if (urlLangParam === 'ne' || urlLangParam === 'en') return urlLangParam;
  try {
    return localStorage.getItem('brothersfc_lang') === 'ne' ? 'ne' : 'en';
  } catch {
    return 'en';
  }
})();

const instant = getInstantContent();
const state = {
  lang: savedLang,
  newsItems: instant.newsItems,
  siteSettings: instant.siteSettings,
  activeFilter: 'all',
  query: '',
  openArticleId: null,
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

const scrollProgressBar = document.getElementById('scrollProgressBar');
const siteHeader = document.getElementById('siteHeader');
const langButtons = Array.from(document.querySelectorAll('[data-lang]'));
const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));
const newsSearchInput = document.getElementById('newsSearchInput');
const newsArchiveGrid = document.getElementById('newsArchiveGrid');
const newsEmptyState = document.getElementById('newsEmptyState');
const menuTrigger = document.getElementById('menuTrigger');
const mobileNav = document.getElementById('mobileNav');
const pwaAlertsTopBtn = document.getElementById('pwaAlertsTopBtn');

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

function updatePwaBtn() {
  const on = arePwaAlertsEnabled();
  if (!pwaAlertsTopBtn) return;
  pwaAlertsTopBtn.innerHTML = `
    <span class="material-symbols-outlined notif-trigger__icon" aria-hidden="true">${on ? 'check_circle' : 'notifications_active'}</span>
    <span class="notif-trigger__label">${on ? t('pwaAlertsOn') : t('pwaEnableAlerts')}</span>
  `;
}

function applyLanguage(nextLang) {
  state.lang = nextLang === 'ne' ? 'ne' : 'en';
  document.documentElement.lang = state.lang;
  document.title = t('newsPageTitle');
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

  if (newsSearchInput) newsSearchInput.placeholder = t('newsSearchPlaceholder');
  updatePwaBtn();
  applySiteChrome(state.siteSettings, state.lang);
  renderArchive();

  if (state.openArticleId && !articleModal.hidden) {
    openArticleModal(state.openArticleId, false);
  }
}

function renderArchive() {
  const q = state.query.trim().toLowerCase();
  const list = state.newsItems.filter((item) => {
    if (state.activeFilter !== 'all' && item.category !== state.activeFilter) return false;
    if (!q) return true;
    const hay = `${pick(item.title)} ${pick(item.excerpt)} ${pick(item.categoryLabel)}`.toLowerCase();
    return hay.includes(q);
  });

  newsArchiveGrid.innerHTML = '';
  newsEmptyState.hidden = list.length > 0;

  list.forEach((article, idx) => {
    const isLead = state.activeFilter === 'all' && !q && idx === 0;
    const card = document.createElement('article');
    card.className = `news-card${isLead ? ' news-card--featured' : ''} is-visible is-clickable`;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', pick(article.title));

    card.innerHTML = `
      <div class="news-card__media media-skeleton">
        <img
          src="${article.image}"
          alt="${article.imageAlt || pick(article.title)}"
          loading="${idx < 2 ? 'eager' : 'lazy'}"
          ${idx === 0 ? 'fetchpriority="high"' : ''}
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
        <h2 class="news-card__title">${pick(article.title)}</h2>
        <p class="news-card__excerpt">${pick(article.excerpt)}</p>
        <div class="news-card__actions">
          <button type="button" class="news-card__action" data-article-id="${article.id}">
            <span>${t('readNotice')}</span>
            <span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>
          </button>
          <button type="button" class="news-card__share-btn" data-share-id="${article.id}" aria-label="${t('shareLabel')} ${pick(article.title)}">
            <span class="material-symbols-outlined" aria-hidden="true">share</span>
            <span>${t('shareLabel')}</span>
          </button>
        </div>
      </div>
    `;

    const mediaEl = card.querySelector('.news-card__media');
    attachMediaSkeleton(mediaEl?.querySelector('img'), mediaEl);

    card.querySelector('[data-article-id]').addEventListener('click', (e) => {
      e.stopPropagation();
      openArticleModal(article.id);
    });

    card.querySelector('[data-share-id]').addEventListener('click', (e) => {
      e.stopPropagation();
      openShareModal(article, state.lang, state.siteSettings?.logo);
    });

    card.addEventListener('click', () => {
      if (window.getSelection()?.toString()) return;
      openArticleModal(article.id);
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('button, a')) return;
        e.preventDefault();
        openArticleModal(article.id);
      }
    });

    newsArchiveGrid.appendChild(card);
  });
}

function openArticleModal(articleId, focusModal = true) {
  const article = state.newsItems.find((a) => a.id === articleId);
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
    .map((p) => `<p>${p}</p>`)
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

  const url = new URL(window.location.href);
  url.searchParams.set('id', articleId);
  window.history.replaceState({}, '', url.toString());

  if (focusModal) modalCard?.focus({ preventScroll: true });
}

function closeArticleModal() {
  articleModal.hidden = true;
  state.openArticleId = null;
  document.body.style.overflow = '';
  const url = new URL(window.location.href);
  url.searchParams.delete('id');
  window.history.replaceState({}, '', url.toString());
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
articleModal.addEventListener('click', (e) => {
  if (e.target === articleModal) closeArticleModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !articleModal.hidden) closeArticleModal();
});

langButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.lang !== state.lang) applyLanguage(btn.dataset.lang);
  });
});

filterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    state.activeFilter = tab.dataset.filter;
    filterTabs.forEach((tb) => {
      const active = tb.dataset.filter === state.activeFilter;
      tb.classList.toggle('is-active', active);
      tb.setAttribute('aria-selected', String(active));
    });
    renderArchive();
  });
});

newsSearchInput?.addEventListener('input', (e) => {
  state.query = e.target.value;
  renderArchive();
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
    url: '/news',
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

  const deepId = new URLSearchParams(window.location.search).get('id');
  if (deepId && state.newsItems.some((a) => a.id === deepId)) {
    openArticleModal(deepId);
  }

  const { content } = await loadClubContent();
  const changed = JSON.stringify(content.newsItems) !== JSON.stringify(state.newsItems);
  const chromeChanged = JSON.stringify(content.siteSettings) !== JSON.stringify(state.siteSettings);
  state.siteSettings = content.siteSettings;
  if (chromeChanged) applySiteChrome(state.siteSettings, state.lang);
  if (changed) {
    state.newsItems = content.newsItems;
    renderArchive();
  }
  preloadImages(state.newsItems.map((n) => n.image));

  if (deepId && !state.openArticleId && state.newsItems.some((a) => a.id === deepId)) {
    openArticleModal(deepId);
  }
}

bootstrap();
