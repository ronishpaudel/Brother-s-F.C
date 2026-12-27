/**
 * Unified Site Context Applicator (0ms synchronous + silent live sync)
 * Updating the club logo, footer subtext, or social links (FB / Instagram / TikTok / WhatsApp)
 * once in /dashboard reflects cleanly across Home, /news, /honours, /about, and /dashboard.
 */

import { openImageViewer } from './mediaViewer.js';

const SOCIAL_ICONS = {
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8.2h2.75l.42-3.2H13.5V8.55c0-.93.26-1.56 1.6-1.56h1.7V4.12c-.3-.04-1.32-.12-2.5-.12-2.48 0-4.18 1.51-4.18 4.28v2.32H7.3v3.2h2.82V22h3.38Z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22a3.7 3.7 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 1.8c-3.14 0-3.52.01-4.76.07-.98.04-1.52.21-1.87.35-.47.18-.81.4-1.16.75-.35.35-.57.69-.75 1.16-.14.35-.3.89-.35 1.87-.06 1.24-.07 1.62-.07 4.76s.01 3.52.07 4.76c.04.98.21 1.52.35 1.87.18.47.4.81.75 1.16.35.35.69.57 1.16.75.35.14.89.3 1.87.35 1.24.06 1.62.07 4.76.07s3.52-.01 4.76-.07c.98-.04 1.52-.21 1.87-.35.47-.18.81-.4 1.16-.75.35-.35.57-.69.75-1.16.14-.35.3-.89.35-1.87.06-1.24.07-1.62.07-4.76s-.01-3.52-.07-4.76c-.04-.98-.21-1.52-.35-1.87a3.1 3.1 0 0 0-.75-1.16 3.1 3.1 0 0 0-1.16-.75c-.35-.14-.89-.3-1.87-.35-1.24-.06-1.62-.07-4.76-.07Zm0 2.97a5.03 5.03 0 1 1 0 10.06 5.03 5.03 0 0 1 0-10.06Zm0 8.26a3.23 3.23 0 1 0 0-6.46 3.23 3.23 0 0 0 0 6.46Zm6.4-8.46a1.18 1.18 0 1 1-2.36 0 1.18 1.18 0 0 1 2.36 0Z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.34 6.34 0 0 0-.86-.06A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43V8.74a8.16 8.16 0 0 0 4.77 1.52v-3.4c-.36 0-.71-.06-1.04-.17Z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.95 9.95 0 0 0-8.6 14.95L2 22l5.2-1.37A9.96 9.96 0 1 0 12.04 2Zm5.82 14.12c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.53.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.68.52.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.32-.13.62.18.3.8 1.31 1.71 2.13 1.18 1.05 2.17 1.38 2.47 1.53.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.77.84 2.07.99.3.15.5.22.58.35.08.13.08.73-.17 1.43Z"/></svg>`,
};

const SOCIAL_LABELS = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
};

function sanitizeHref(raw) {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(url)) return url;
  if (/^\+?\d[\d\s-]{6,}$/.test(url)) {
    return `https://wa.me/${url.replace(/[^\d]/g, '')}`;
  }
  return `https://${url}`;
}

export function applySiteChrome(siteSettings, lang = 'en') {
  if (!siteSettings || typeof siteSettings !== 'object') return;

  // 1. Unified Main Club Logo across ALL header crests, footer crests, and browser favicon
  const rawLogo = siteSettings.logo || '/images/brothers-badge.png';
  const logoUrl = rawLogo === '/images/brothers-logo.svg' ? '/images/brothers-badge.png' : rawLogo;
  document.querySelectorAll('.brand-crest img, .footer-crest, [data-site-logo]').forEach((img) => {
    if (img.getAttribute('src') !== logoUrl) {
      img.setAttribute('src', logoUrl);
    }
  });

  // Clicking the footer crest opens FB-style circular badge viewer
  document.querySelectorAll('.footer-crest').forEach((crest) => {
    if (crest.dataset.viewerBound) return;
    crest.dataset.viewerBound = 'true';
    crest.classList.add('is-zoomable');
    crest.setAttribute('role', 'button');
    crest.setAttribute('tabindex', '0');
    crest.setAttribute('aria-label', "View Brother's F.C. official crest");
    const openCrest = () =>
      openImageViewer({
        src: crest.getAttribute('src'),
        alt: crest.alt || "Brother's F.C. Official Crest",
        title: "Brother's F.C.",
        caption: 'Official Club Crest · Khajura-4, Banke',
        shape: 'circle',
      });
    crest.addEventListener('click', openCrest);
    crest.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCrest();
      }
    });
  });

  // Update browser favicon dynamically if logo changed
  const dynamicIcon = document.querySelector(
    'link[rel="icon"][type="image/png"], link[rel="icon"][type="image/svg+xml"]'
  );
  if (dynamicIcon && logoUrl && dynamicIcon.getAttribute('href') !== logoUrl) {
    dynamicIcon.setAttribute('href', logoUrl);
  }

  // 2. Unified Footer Subtext (supports bilingual EN / NE)
  const noteObj = siteSettings.footerNote;
  const noteText =
    noteObj && typeof noteObj === 'object'
      ? noteObj[lang] || noteObj.en || ''
      : String(noteObj || '');

  if (noteText) {
    document.querySelectorAll('.footer-note').forEach((el) => {
      el.textContent = noteText;
    });
  }

  // 3. Unified Footer Social Links (Facebook, Instagram, TikTok, WhatsApp)
  const socials = siteSettings.socials || {};
  const entries = ['facebook', 'instagram', 'tiktok', 'whatsapp']
    .map((key) => ({ key, href: sanitizeHref(socials[key]), label: SOCIAL_LABELS[key] }))
    .filter((item) => Boolean(item.href));

  document.querySelectorAll('.site-footer .footer-inner').forEach((footerInner) => {
    let socialBar = footerInner.querySelector('.footer-socials');
    if (!socialBar) {
      socialBar = document.createElement('div');
      socialBar.className = 'footer-socials';
      socialBar.setAttribute('aria-label', 'Official social channels');
      const copyEl = footerInner.querySelector('.footer-copy');
      if (copyEl) footerInner.insertBefore(socialBar, copyEl);
      else footerInner.appendChild(socialBar);
    }

    if (entries.length === 0) {
      socialBar.hidden = true;
      socialBar.innerHTML = '';
      return;
    }

    socialBar.hidden = false;
    socialBar.innerHTML = entries
      .map(
        (item) => `
        <a
          href="${item.href}"
          target="_blank"
          rel="noopener noreferrer"
          class="footer-social-pill"
          aria-label="Brothers FC on ${item.label}"
          title="${item.label}"
        >
          ${SOCIAL_ICONS[item.key]}
          <span>${item.label}</span>
        </a>
      `
      )
      .join('');
  });
}
