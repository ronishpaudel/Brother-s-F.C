/**
 * Shared image skeleton & preloading helpers.
 * - Already-loaded/cached images reveal synchronously with zero fade flash.
 * - Uncached images display a content-matched skeleton shimmer until decoded.
 */

export function attachMediaSkeleton(img, container) {
  if (!img || !container) return;

  const markLoaded = () => {
    container.classList.remove('is-loading');
    container.classList.add('is-loaded');
  };

  if (img.complete && img.naturalWidth > 0) {
    markLoaded();
    return;
  }

  container.classList.remove('is-loaded');
  container.classList.add('is-loading');

  const onLoad = () => {
    img.removeEventListener('load', onLoad);
    img.removeEventListener('error', onError);
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {}).finally(markLoaded);
    } else {
      markLoaded();
    }
  };

  const onError = () => {
    img.removeEventListener('load', onLoad);
    img.removeEventListener('error', onError);
    markLoaded();
  };

  img.addEventListener('load', onLoad);
  img.addEventListener('error', onError);
}

const preloadedUrls = new Set();

export function preloadImages(urls) {
  if (!Array.isArray(urls)) return;
  for (const url of urls) {
    if (!url || preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

export function navigateWithModifiers(url, event) {
  if (event && (event.metaKey || event.ctrlKey || event.shiftKey || event.button === 1)) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  window.location.href = url;
}
