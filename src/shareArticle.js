/**
 * Brothers FC News Share Studio
 * - Real server-rendered OG share links (/share/:id?lang=en|ne|both) for Facebook, WhatsApp, Messenger, X
 * - Bilingual share format selector: English | नेपाली | EN + ने (Both)
 * - Branded 1080x1350 Instagram Story/Feed PNG card generator + native mobile file share / download + clipboard caption
 */

const PUBLIC_ORIGIN = 'https://brothers-fc.ronishpaudel.com.np';

const ICONS = {
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.75l.42-3.2H13.5V8.55c0-.93.26-1.56 1.6-1.56h1.7V4.12c-.3-.04-1.32-.12-2.5-.12-2.48 0-4.18 1.51-4.18 4.28v2.32H7.3v3.2h2.82V22h3.38Z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22a3.7 3.7 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 1.8c-3.14 0-3.52.01-4.76.07-.98.04-1.52.21-1.87.35-.47.18-.81.4-1.16.75-.35.35-.57.69-.75 1.16-.14.35-.3.89-.35 1.87-.06 1.24-.07 1.62-.07 4.76s.01 3.52.07 4.76c.04.98.21 1.52.35 1.87.18.47.4.81.75 1.16.35.35.69.57 1.16.75.35.14.89.3 1.87.35 1.24.06 1.62.07 4.76.07s3.52-.01 4.76-.07c.98-.04 1.52-.21 1.87-.35.47-.18.81-.4 1.16-.75.35-.35.57-.69.75-1.16.14-.35.3-.89.35-1.87.06-1.24.07-1.62.07-4.76s-.01-3.52-.07-4.76c-.04-.98-.21-1.52-.35-1.87a3.1 3.1 0 0 0-.75-1.16 3.1 3.1 0 0 0-1.16-.75c-.35-.14-.89-.3-1.87-.35-1.24-.06-1.62-.07-4.76-.07Zm0 2.97a5.03 5.03 0 1 1 0 10.06 5.03 5.03 0 0 1 0-10.06Zm0 8.26a3.23 3.23 0 1 0 0-6.46 3.23 3.23 0 0 0 0 6.46Zm6.4-8.46a1.18 1.18 0 1 1-2.36 0 1.18 1.18 0 0 1 2.36 0Z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.95 9.95 0 0 0-8.6 14.95L2 22l5.2-1.37A9.96 9.96 0 1 0 12.04 2Zm5.82 14.12c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.53.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.32-.13.62.18.3.8 1.31 1.71 2.13 1.18 1.05 2.17 1.38 2.47 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.84 2.07.99.3.15.5.22.58.35.08.13.08.73-.17 1.43Z"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getField(field, lang) {
  if (field && typeof field === 'object' && !Array.isArray(field)) {
    return String(field[lang] || field.en || field.ne || '').trim();
  }
  return String(field || '').trim();
}

function getShareOrigin() {
  const { hostname, origin } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return PUBLIC_ORIGIN;
  }
  return origin || PUBLIC_ORIGIN;
}

export function buildShareData(article, format = 'en') {
  const fmt = format === 'ne' || format === 'both' ? format : 'en';
  const titleEn = getField(article.title, 'en');
  const titleNe = getField(article.title, 'ne');
  const descEn = getField(article.excerpt, 'en');
  const descNe = getField(article.excerpt, 'ne');
  const catEn = getField(article.categoryLabel, 'en');
  const catNe = getField(article.categoryLabel, 'ne');
  const dateEn = getField(article.date, 'en');
  const dateNe = getField(article.date, 'ne');

  const shareOrigin = getShareOrigin();
  const url = `${shareOrigin}/share/${encodeURIComponent(article.id)}?lang=${fmt}`;

  let title = titleEn;
  let description = descEn;
  let badge = `${catEn.toUpperCase()} · ${dateEn}`;
  let caption = '';

  if (fmt === 'ne') {
    title = titleNe || titleEn;
    description = descNe || descEn;
    badge = `${catNe || catEn} · ${dateNe || dateEn}`;
    caption = `⚽ ${title}\n\n${description}\n\n🔗 पूरा पढ्नुहोस्: ${url}\n#BrothersFC #KhajuraBanke #NepaliFootball`;
  } else if (fmt === 'both') {
    title = titleNe && titleNe !== titleEn ? `${titleEn}\n${titleNe}` : titleEn;
    description = descNe && descNe !== descEn ? `${descEn}\n${descNe}` : descEn;
    badge = `${catEn.toUpperCase()} · ${catNe || ''}`.trim();
    caption = `⚽ ${titleEn}\n${titleNe && titleNe !== titleEn ? `${titleNe}\n` : ''}\n${descEn}${descNe && descNe !== descEn ? `\n\n${descNe}` : ''}\n\n🔗 Read more: ${url}\n#BrothersFC #KhajuraBanke #NepaliFootball`;
  } else {
    caption = `⚽ ${titleEn}\n\n${descEn}\n\n🔗 Read full story: ${url}\n#BrothersFC #KhajuraBanke #NepaliFootball`;
  }

  return {
    format: fmt,
    url,
    title,
    titleEn,
    titleNe,
    description,
    descEn,
    descNe,
    badge,
    caption,
    image: article.image || '/images/fb/club-banner.jpg',
  };
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return true;
  } catch {
    return false;
  }
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
        if (lines.length >= maxLines) return lines;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    if (lines.length >= maxLines) return lines.slice(0, maxLines);
  }
  return lines.slice(0, maxLines);
}

/**
 * Generates a crisp 1080x1350 (Instagram 4:5 portrait) branded Brothers FC post card
 * containing the article photo, crimson badge, EN/NE/Both title & description, and club footer.
 */
async function generateInstagramCardBlob(article, format, logoUrl) {
  const data = buildShareData(article, format);
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Obsidian background
  ctx.fillStyle = '#0e0f12';
  ctx.fillRect(0, 0, W, H);

  // Top crimson bar
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(0, 0, W, 14);

  // Article photo (top 680px)
  const photo = await loadImage(data.image);
  const photoTop = 14;
  const photoH = 660;
  if (photo) {
    const scale = Math.max(W / photo.width, photoH / photo.height);
    const dw = photo.width * scale;
    const dh = photo.height * scale;
    const dx = (W - dw) / 2;
    const dy = photoTop + (photoH - dh) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, photoTop, W, photoH);
    ctx.clip();
    ctx.drawImage(photo, dx, dy, dw, dh);
    ctx.restore();
  }

  // Smooth gradient transition into dark editorial bottom
  const grad = ctx.createLinearGradient(0, photoTop + photoH - 220, 0, photoTop + photoH + 20);
  grad.addColorStop(0, 'rgba(14, 15, 18, 0)');
  grad.addColorStop(1, 'rgba(14, 15, 18, 1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, photoTop + photoH - 220, W, 240);

  // Crest + Club header pill top-left
  const crest = await loadImage(logoUrl || '/images/brothers-badge.png');
  ctx.fillStyle = 'rgba(14, 15, 18, 0.78)';
  ctx.beginPath();
  ctx.roundRect(48, 52, 410, 74, 37);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (crest) {
    ctx.drawImage(crest, 62, 62, 54, 54);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.fillText('BROTHERS FC', 132, 90);
  ctx.fillStyle = '#d1d5db';
  ctx.font = '600 17px "DM Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText('KHAJURA–4, BANKE · EST. 2074/08/21', 132, 114);

  // Category & date badge
  const padX = 64;
  let y = 710;
  ctx.fillStyle = '#c8102e';
  ctx.font = '700 22px "DM Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(data.badge, padX, y);
  y += 56;

  // Headline (EN, NE, or Both)
  ctx.fillStyle = '#ffffff';
  const titleFont =
    format === 'ne'
      ? '700 44px "Noto Sans Devanagari", "DM Sans", sans-serif'
      : format === 'both'
        ? '700 40px "DM Sans", "Noto Sans Devanagari", sans-serif'
        : '800 50px "Barlow Condensed", "DM Sans", sans-serif';
  ctx.font = titleFont;
  const titleLineH = format === 'both' ? 52 : 58;
  const titleLines = wrapLines(ctx, data.title, W - padX * 2, format === 'both' ? 4 : 3);
  for (const line of titleLines) {
    ctx.fillText(line, padX, y);
    y += titleLineH;
  }

  y += 18;
  // Description / Excerpt
  ctx.fillStyle = '#c6cad2';
  ctx.font = '400 27px "DM Sans", "Noto Sans Devanagari", sans-serif';
  const descLines = wrapLines(ctx, data.description, W - padX * 2, format === 'both' ? 5 : 4);
  for (const line of descLines) {
    ctx.fillText(line, padX, y);
    y += 38;
  }

  // Bottom bar
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, H - 102);
  ctx.lineTo(W - padX, H - 102);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText('brothers-fc.ronishpaudel.com.np', padX, H - 56);

  ctx.fillStyle = '#e31937';
  ctx.font = '700 20px "DM Sans", sans-serif';
  const motto = 'UNITED BY FOOTBALL · BOUND BY BROTHERHOOD';
  const mw = ctx.measureText(motto).width;
  ctx.fillText(motto, W - padX - mw, H - 56);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png', 0.94));
}

async function performShare(platform, article, format, logoUrl, onStatus) {
  const data = buildShareData(article, format);

  if (platform === 'facebook') {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(data.url)}&quote=${encodeURIComponent(data.caption)}`;
    window.open(fbUrl, '_blank', 'noopener,noreferrer,width=640,height=640');
    onStatus?.('Opened Facebook Share with OG image, title & description!');
    return;
  }

  if (platform === 'whatsapp') {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(data.caption)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    onStatus?.('Opened WhatsApp share with link preview!');
    return;
  }

  if (platform === 'x') {
    const xText = `${data.title.replace(/\n/g, ' — ')}\n\n#BrothersFC #KhajuraBanke`;
    const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(data.url)}`;
    window.open(xUrl, '_blank', 'noopener,noreferrer,width=620,height=520');
    onStatus?.('Opened X / Twitter share!');
    return;
  }

  if (platform === 'instagram') {
    onStatus?.('Generating 1080×1350 Instagram card...');
    await copyToClipboard(data.caption);
    const blob = await generateInstagramCardBlob(article, format, logoUrl);
    if (blob) {
      const filename = `brothers-fc-${article.id}-${format}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      // Mobile native share directly into Instagram Feed / Stories when supported
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: data.title,
            text: data.caption,
          });
          onStatus?.('Shared Instagram card + caption copied!');
          return;
        } catch (err) {
          if (err?.name === 'AbortError') {
            onStatus?.('Caption copied to clipboard.');
            return;
          }
        }
      }

      // Desktop / fallback: download branded 4:5 Instagram PNG + caption already copied
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
      onStatus?.('Instagram post card (PNG) downloaded & caption copied — ready to upload on Instagram!');
      return;
    }
    onStatus?.('Caption & link copied — paste directly into your Instagram post!');
    return;
  }

  if (platform === 'native') {
    if (navigator.share) {
      try {
        await navigator.share({
          title: data.title,
          text: data.caption,
          url: data.url,
        });
        onStatus?.('Shared cleanly!');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    const ok = await copyToClipboard(data.caption);
    onStatus?.(ok ? 'Formatted post & link copied!' : 'Could not copy automatically.');
    return;
  }

  if (platform === 'copy') {
    const ok = await copyToClipboard(data.caption);
    onStatus?.(ok ? 'Copied share link + formatted caption!' : 'Copy failed — please copy manually.');
  }
}

/* ==========================================================================
   Inline Share Bar (Mounted inside Article Reader Modal)
   ========================================================================== */
export function mountInlineShareBar(container, article, initialLang = 'en', logoUrl = '') {
  if (!container || !article) return;
  let activeFormat = initialLang === 'ne' ? 'ne' : 'en';

  function render() {
    const data = buildShareData(article, activeFormat);
    container.innerHTML = `
      <div class="share-bar">
        <div class="share-bar__top">
          <span class="share-bar__label">
            <span class="material-symbols-outlined" aria-hidden="true">share</span>
            <span>Share Story</span>
          </span>
          <div class="share-format-pills" role="group" aria-label="Share language format">
            <button type="button" class="share-format-pill${activeFormat === 'en' ? ' is-active' : ''}" data-fmt="en">English</button>
            <button type="button" class="share-format-pill${activeFormat === 'ne' ? ' is-active' : ''}" data-fmt="ne">नेपाली</button>
            <button type="button" class="share-format-pill${activeFormat === 'both' ? ' is-active' : ''}" data-fmt="both">EN + ने</button>
          </div>
        </div>
        <div class="share-bar__btns">
          <button type="button" class="share-btn share-btn--fb" data-share-platform="facebook">${ICONS.facebook}<span>Facebook</span></button>
          <button type="button" class="share-btn share-btn--ig" data-share-platform="instagram">${ICONS.instagram}<span>Instagram Card</span></button>
          <button type="button" class="share-btn share-btn--wa" data-share-platform="whatsapp">${ICONS.whatsapp}<span>WhatsApp</span></button>
          <button type="button" class="share-btn share-btn--x" data-share-platform="x">${ICONS.x}<span>X</span></button>
          <button type="button" class="share-btn share-btn--copy" data-share-platform="copy">
            <span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
            <span>Copy</span>
          </button>
        </div>
        <p class="share-bar__status" data-share-status hidden></p>
        <p class="share-bar__hint">Link preview includes article photo, title &amp; summary: <code>${escapeHtml(data.url.replace(/^https?:\/\//, ''))}</code></p>
      </div>
    `;

    const statusEl = container.querySelector('[data-share-status]');
    const showStatus = (msg) => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.hidden = false;
    };

    container.querySelectorAll('[data-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFormat = btn.dataset.fmt;
        render();
      });
    });

    container.querySelectorAll('[data-share-platform]').forEach((btn) => {
      btn.addEventListener('click', () => {
        performShare(btn.dataset.sharePlatform, article, activeFormat, logoUrl, showStatus);
      });
    });
  }

  render();
}

/* ==========================================================================
   Dedicated Share Modal (Opened from News Cards on / and /news)
   ========================================================================== */
let shareBackdrop = null;
let shareState = { article: null, format: 'en', logoUrl: '' };

function ensureShareModal() {
  if (shareBackdrop) return shareBackdrop;

  shareBackdrop = document.createElement('div');
  shareBackdrop.className = 'modal-backdrop share-modal-backdrop';
  shareBackdrop.setAttribute('role', 'dialog');
  shareBackdrop.setAttribute('aria-modal', 'true');
  shareBackdrop.setAttribute('aria-label', 'Share club news');
  shareBackdrop.hidden = true;

  shareBackdrop.innerHTML = `
    <div class="modal-card share-modal-card" tabindex="-1">
      <div class="modal-card__head">
        <span class="modal-category">SHARE CLUB NEWS</span>
        <button type="button" class="icon-btn" data-share-close aria-label="Close share dialog">
          <span class="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </div>
      <div data-share-modal-body></div>
    </div>
  `;

  document.body.appendChild(shareBackdrop);

  const close = () => {
    shareBackdrop.hidden = true;
    document.body.style.overflow = '';
  };

  shareBackdrop.querySelector('[data-share-close]').addEventListener('click', close);
  shareBackdrop.addEventListener('click', (e) => {
    if (e.target === shareBackdrop) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && shareBackdrop && !shareBackdrop.hidden) close();
  });

  return shareBackdrop;
}

function renderShareModalContent() {
  const backdrop = ensureShareModal();
  const body = backdrop.querySelector('[data-share-modal-body]');
  const { article, format, logoUrl } = shareState;
  if (!article || !body) return;

  const data = buildShareData(article, format);
  const hasNative = typeof navigator.share === 'function';

  body.innerHTML = `
    <div class="share-modal__format-row">
      <span class="share-modal__format-label">Share Format</span>
      <div class="share-format-pills" role="group" aria-label="Choose share language">
        <button type="button" class="share-format-pill${format === 'en' ? ' is-active' : ''}" data-fmt="en">English</button>
        <button type="button" class="share-format-pill${format === 'ne' ? ' is-active' : ''}" data-fmt="ne">नेपाली</button>
        <button type="button" class="share-format-pill${format === 'both' ? ' is-active' : ''}" data-fmt="both">EN + ने (Both)</button>
      </div>
    </div>

    <div class="og-preview-card">
      <div class="og-preview-card__img">
        <img src="${escapeHtml(data.image)}" alt="${escapeHtml(data.titleEn)}" />
      </div>
      <div class="og-preview-card__body">
        <span class="og-preview-card__domain">BROTHERS-FC.RONISHPAUDEL.COM.NP</span>
        <h3 class="og-preview-card__title">${escapeHtml(data.title).replace(/\n/g, '<br />')}</h3>
        <p class="og-preview-card__desc">${escapeHtml(data.description).replace(/\n/g, '<br />')}</p>
      </div>
    </div>

    <div class="share-bar__btns share-bar__btns--modal">
      <button type="button" class="share-btn share-btn--fb" data-share-platform="facebook">${ICONS.facebook}<span>Facebook</span></button>
      <button type="button" class="share-btn share-btn--ig" data-share-platform="instagram">${ICONS.instagram}<span>Instagram Card</span></button>
      <button type="button" class="share-btn share-btn--wa" data-share-platform="whatsapp">${ICONS.whatsapp}<span>WhatsApp</span></button>
      <button type="button" class="share-btn share-btn--x" data-share-platform="x">${ICONS.x}<span>X</span></button>
      <button type="button" class="share-btn share-btn--copy" data-share-platform="copy">
        <span class="material-symbols-outlined" aria-hidden="true">content_copy</span>
        <span>Copy Text &amp; Link</span>
      </button>
      ${
        hasNative
          ? `<button type="button" class="share-btn share-btn--native" data-share-platform="native">
              <span class="material-symbols-outlined" aria-hidden="true">ios_share</span>
              <span>More Apps</span>
            </button>`
          : ''
      }
    </div>

    <p class="share-bar__status" data-share-status hidden></p>
  `;

  const statusEl = body.querySelector('[data-share-status]');
  const showStatus = (msg) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.hidden = false;
  };

  body.querySelectorAll('[data-fmt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      shareState.format = btn.dataset.fmt;
      renderShareModalContent();
    });
  });

  body.querySelectorAll('[data-share-platform]').forEach((btn) => {
    btn.addEventListener('click', () => {
      performShare(btn.dataset.sharePlatform, article, shareState.format, logoUrl, showStatus);
    });
  });
}

export function openShareModal(article, initialLang = 'en', logoUrl = '') {
  if (!article) return;
  const backdrop = ensureShareModal();
  shareState = {
    article,
    format: initialLang === 'ne' ? 'ne' : 'en',
    logoUrl,
  };
  renderShareModalContent();
  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';
  backdrop.querySelector('.share-modal-card')?.focus({ preventScroll: true });
}
