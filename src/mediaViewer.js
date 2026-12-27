/**
 * Unified Facebook-style Image Lightbox & Team Member Profile Viewer
 * - Rectangular mode: centered crisp full-view photo with caption below (covers, articles, honours, MDX images)
 * - Circle mode: centered circular avatar/crest frame with title & caption below (club badge, profile photo)
 * - Member profile mode: centered circular avatar/photo + name, role pill, full bio (with links), and social link below
 */

let overlayEl = null;
let contentEl = null;
let prevBodyOverflow = '';
let isOpen = false;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureOverlay() {
  if (overlayEl) return overlayEl;

  overlayEl = document.createElement('div');
  overlayEl.className = 'fb-viewer';
  overlayEl.id = 'fbMediaViewer';
  overlayEl.setAttribute('role', 'dialog');
  overlayEl.setAttribute('aria-modal', 'true');
  overlayEl.hidden = true;

  overlayEl.innerHTML = `
    <button type="button" class="fb-viewer__close" aria-label="Close viewer">
      <span class="material-symbols-outlined" aria-hidden="true">close</span>
    </button>
    <div class="fb-viewer__stage" tabindex="-1"></div>
  `;

  contentEl = overlayEl.querySelector('.fb-viewer__stage');
  const closeBtn = overlayEl.querySelector('.fb-viewer__close');

  closeBtn.addEventListener('click', closeMediaViewer);
  overlayEl.addEventListener('click', (e) => {
    if (e.target === overlayEl || e.target === contentEl) {
      closeMediaViewer();
    }
  });

  // Capture phase so Escape closes the lightbox first without closing an underlying modal
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && isOpen) {
        e.stopImmediatePropagation();
        closeMediaViewer();
      }
    },
    true
  );

  document.body.appendChild(overlayEl);
  return overlayEl;
}

export function closeMediaViewer() {
  if (!overlayEl || !isOpen) return;
  overlayEl.hidden = true;
  contentEl.innerHTML = '';
  isOpen = false;
  document.body.style.overflow = prevBodyOverflow;
}

function showOverlay() {
  ensureOverlay();
  if (!isOpen) {
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  overlayEl.hidden = false;
  isOpen = true;
  contentEl.focus({ preventScroll: true });
}

/**
 * Open a centered FB-style image lightbox.
 * @param {object} opts
 * @param {string} opts.src - Image URL
 * @param {string} [opts.alt] - Alt text
 * @param {string} [opts.title] - Optional title below image
 * @param {string} [opts.caption] - Optional description/caption below image
 * @param {'rect'|'circle'} [opts.shape='rect'] - Rectangular (cover/gallery) or Circular (profile/badge)
 */
export function openImageViewer({ src, alt = '', title = '', caption = '', shape = 'rect' } = {}) {
  if (!src) return;
  ensureOverlay();

  const isCircle = shape === 'circle';
  const safeSrc = escapeHtml(src);
  const safeAlt = escapeHtml(alt || title || caption || 'Photo preview');
  const titleHtml = title ? `<h3 class="fb-viewer__title">${escapeHtml(title)}</h3>` : '';
  const captionHtml =
    caption && caption !== title ? `<p class="fb-viewer__caption">${escapeHtml(caption)}</p>` : '';
  const metaHtml = titleHtml || captionHtml ? `<div class="fb-viewer__meta">${titleHtml}${captionHtml}</div>` : '';

  contentEl.innerHTML = `
    <div class="fb-viewer__box ${isCircle ? 'fb-viewer__box--circle' : 'fb-viewer__box--rect'}">
      <div class="fb-viewer__frame ${isCircle ? 'fb-viewer__frame--circle' : 'fb-viewer__frame--rect'}">
        <img src="${safeSrc}" alt="${safeAlt}" decoding="async" />
      </div>
      ${metaHtml}
    </div>
  `;

  showOverlay();
}

/**
 * Open a centered FB-style circular Team Member Profile modal
 * with large circular photo (or initials), Name, Role, Bio, and Link below.
 */
export function openMemberProfile({
  name = '',
  position = '',
  descHtml = '',
  image = '',
  initials = 'FC',
  link = '',
  linkLabel = '',
} = {}) {
  ensureOverlay();

  const safeName = escapeHtml(name);
  const safePos = escapeHtml(position);
  const avatarHtml = image
    ? `<div class="fb-profile__avatar fb-profile__avatar--photo" title="View photo">
         <img src="${escapeHtml(image)}" alt="${safeName}" decoding="async" />
       </div>`
    : `<div class="fb-profile__avatar fb-profile__avatar--initials" aria-hidden="true">
         <span>${escapeHtml(initials)}</span>
       </div>`;

  const linkHtml = link
    ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="fb-profile__link">
         <span>${escapeHtml(linkLabel || link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</span>
         <span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>
       </a>`
    : '';

  contentEl.innerHTML = `
    <article class="fb-profile" role="document">
      ${avatarHtml}
      <div class="fb-profile__body">
        <h3 class="fb-profile__name">${safeName}</h3>
        ${safePos ? `<p class="fb-profile__role">${safePos}</p>` : ''}
        ${descHtml ? `<div class="fb-profile__desc">${descHtml}</div>` : ''}
        ${linkHtml}
      </div>
    </article>
  `;

  // Clicking the member's photo inside the profile card opens it full-screen uncropped!
  if (image) {
    const avatarEl = contentEl.querySelector('.fb-profile__avatar--photo');
    avatarEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      openImageViewer({
        src: image,
        alt: name,
        title: name,
        caption: position,
        shape: 'rect',
      });
    });
  }

  showOverlay();
}
