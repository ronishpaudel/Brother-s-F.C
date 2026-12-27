import { LOCAL_PREVIEW_KEY, loadClubContent } from './contentLoader.js';

const state = {
  user: null,
  localPreview: false,
  storageMode: 'unconfigured',
  dirty: false,
  content: null,
};

const loginScreen = document.getElementById('loginScreen');
const dashApp = document.getElementById('dashApp');
const loginForm = document.getElementById('loginForm');
const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const loginError = document.getElementById('loginError');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const localDevBox = document.getElementById('localDevBox');
const enterLocalDemoBtn = document.getElementById('enterLocalDemoBtn');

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
  stats: document.getElementById('panel-stats'),
};

const countNews = document.getElementById('countNews');
const countHero = document.getElementById('countHero');
const countHonours = document.getElementById('countHonours');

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

function showBanner(msg, type = 'info') {
  dashBanner.textContent = msg;
  dashBanner.className = `dash-banner${type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : ''}`;
  dashBanner.hidden = false;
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
function compressImageFile(file, maxWidth = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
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
        resolve(canvas.toDataURL('image/jpeg', quality));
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
    if (!res.ok) throw new Error(data.error || 'Upload failed.');

    urlInput.value = data.url;
    labelEl.textContent = `Uploaded (${data.savedTo?.join(' + ') || 'ready'})`;
    showBanner(`Image uploaded cleanly to ${data.savedTo?.join(' + ')}.`, 'success');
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

/* ==========================================================================
   Tabs & Rendering Lists
   ========================================================================== */
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => {
      const active = b.dataset.tab === target;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    Object.entries(panels).forEach(([key, el]) => {
      el.hidden = key !== target;
    });
  });
});

function renderAllLists() {
  if (!state.content) return;
  countNews.textContent = String(state.content.newsItems.length);
  countHero.textContent = String(state.content.heroSlides.length);
  countHonours.textContent = String(state.content.honours.length);

  renderNewsList();
  renderHeroList();
  renderHonoursList();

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
}

function resetNewsForm() {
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
  showBanner('News saved in both English & नेपाली! Click "Publish Live" in the top bar.', 'success');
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
      renderAllLists();
    });

    row.querySelector('[data-down]')?.addEventListener('click', () => {
      if (idx >= state.content.heroSlides.length - 1) return;
      [state.content.heroSlides[idx + 1], state.content.heroSlides[idx]] = [
        state.content.heroSlides[idx],
        state.content.heroSlides[idx + 1],
      ];
      markDirty();
      renderAllLists();
    });

    row.querySelector('[data-del]')?.addEventListener('click', () => {
      if (state.content.heroSlides.length <= 1) {
        showBanner('Keep at least 1 hero slide active.', 'error');
        return;
      }
      state.content.heroSlides.splice(idx, 1);
      markDirty();
      renderAllLists();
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
  showBanner('Hero slide added in English & नेपाली! Click "Publish Live" to update the homepage.', 'success');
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
  showBanner('Honour saved in English & नेपाली! Click "Publish Live" to update the website.', 'success');
});

/* Club Stats */
statsForm.addEventListener('submit', (e) => {
  e.preventDefault();
  state.content.stats = {
    finals: Number(statFinals.value) || 0,
    podiums: Number(statPodiums.value) || 0,
    squad: Number(statSquad.value) || 0,
    followers: Number(statFollowers.value) || 0,
  };
  markDirty();
  showBanner('Stats updated in draft. Click "Publish Live" to apply.', 'info');
});

/* ==========================================================================
   Publish Live (Hybrid Vercel Blob Instant + GitHub Fallback/Backup)
   ========================================================================== */
publishAllBtn.addEventListener('click', async () => {
  publishAllBtn.disabled = true;

  try {
    if (state.localPreview) {
      localStorage.setItem(LOCAL_PREVIEW_KEY, JSON.stringify(state.content));
      clearDirty();
      showBanner('Saved to Local Preview! Open Home, /news, or /honours in a new tab to see changes live.', 'success');
      return;
    }

    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'saveContent',
        content: state.content,
        summary: `update hero/news/honours (${state.content.newsItems.length} news, ${state.content.heroSlides.length} slides)`,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Publish failed.');

    clearDirty();
    const timingMsg = data.instant
      ? 'Live instantly via Vercel Blob (and mirrored to GitHub backup)!'
      : 'Committed to GitHub — Vercel will finish redeploying in ~15–20 seconds!';
    showBanner(`Published cleanly by ${data.updatedBy} (${data.savedTo.join(' + ')}). ${timingMsg}`, 'success');
  } catch (err) {
    showBanner(err.message || 'Failed to publish.', 'error');
  } finally {
    publishAllBtn.disabled = false;
  }
});

/* ==========================================================================
   Authentication Flow
   ========================================================================== */
async function enterDashboard(user, storageMode, localPreview = false) {
  state.user = user;
  state.storageMode = storageMode;
  state.localPreview = localPreview;

  operatorMeta.textContent = localPreview
    ? 'Local Preview Mode'
    : `Signed in as ${user}`;

  const modeLabels = {
    'blob+github': 'Blob (Instant) + GitHub',
    blob: 'Vercel Blob (Instant)',
    github: 'GitHub Auto-Deploy',
    local: 'Local Preview',
    unconfigured: 'Setup Env Vars',
  };
  storagePill.textContent = modeLabels[storageMode] || storageMode;

  const loaded = await loadClubContent();
  state.content = loaded.content;

  loginScreen.hidden = true;
  dashApp.hidden = false;
  renderAllLists();
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  loginSubmitBtn.disabled = true;

  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'login',
        username: loginUsername.value.trim(),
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
          ? 'Serverless /api/auth runs on Vercel (not local Vite dev). Click "Open Local Preview Mode" below to test locally.'
          : 'Authentication service returned an unexpected response.'
      );
    }

    if (!res.ok) {
      const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocal && res.status === 404) {
        throw new Error(
          'Serverless /api/auth runs on Vercel (not local Vite dev). Click "Open Local Preview Mode" below to test locally.'
        );
      }
      throw new Error(data.error || 'Sign-in failed.');
    }

    await enterDashboard(data.user, data.storage?.mode || 'unconfigured', false);
  } catch (err) {
    loginError.textContent = err.message || 'Sign-in failed.';
    loginError.hidden = false;
  } finally {
    loginSubmitBtn.disabled = false;
  }
});

enterLocalDemoBtn?.addEventListener('click', () => {
  enterDashboard('local-admin', 'local', true);
});

logoutBtn.addEventListener('click', async () => {
  if (!state.localPreview) {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    }).catch(() => {});
  }
  dashApp.hidden = true;
  loginScreen.hidden = false;
  loginPassword.value = '';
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
        await enterDashboard(data.user, data.storage?.mode || 'unconfigured', false);
        return;
      }
      if (isLocal && localDevBox) {
        localDevBox.hidden = false;
      }
      return;
    }
  } catch {
    // Fallback below on localhost
  }

  if (isLocal && localDevBox) {
    localDevBox.hidden = false;
  }
}

checkInitialAuth();
