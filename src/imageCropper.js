/**
 * Simple Facebook-Style Grid Photo Cropper (Zero Dependencies)
 * Drag inside the 3x3 grid to reposition, drag the 4 corners to resize, click Crop & Save.
 */

const MIN_CROP_PX = 56;
const STAGE_PAD = 16;

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onerror = () => reject(new Error('Please choose a valid photo.'));
      img.onload = () => resolve({ img, dataUrl });
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Opens a clean Facebook-style grid cropper for a selected image File.
 * Resolves to a cropped dataUrl string when saved, or null if cancelled.
 */
export async function openImageCropper(file, options = {}) {
  const {
    title = 'Crop Photo',
    aspect = null, // null = freeform corner drag (e.g. Facebook photo crop); number = locked ratio (e.g. 1 for logo)
    maxSize = 1600,
    quality = 0.84,
    preserveAlpha = false,
    circleGuide = false,
  } = options;

  if (preserveAlpha && file.type === 'image/svg+xml') {
    const { dataUrl } = await loadImageFromFile(file);
    return dataUrl;
  }

  const modal = document.getElementById('cropModal');
  const titleEl = document.getElementById('cropModalTitle');
  const stage = document.getElementById('cropStage');
  const canvas = document.getElementById('cropCanvas');
  const cropBox = document.getElementById('cropBox');
  const circleHint = document.getElementById('cropCircleGuide');
  const cancelBtn = document.getElementById('cropCancelBtn');
  const closeBtn = document.getElementById('cropCloseBtn');
  const saveBtn = document.getElementById('cropSaveBtn');

  if (!modal || !stage || !canvas || !cropBox) {
    throw new Error('Crop tool is not ready.');
  }

  const { img } = await loadImageFromFile(file);

  return new Promise((resolve) => {
    let stageW = 0;
    let stageH = 0;
    let imgRect = { left: 0, top: 0, right: 0, bottom: 0, w: 0, h: 0, scale: 1 };
    let crop = { x: 0, y: 0, w: 200, h: 150 };
    let drag = null;

    if (titleEl) titleEl.textContent = title;
    if (circleHint) circleHint.hidden = !circleGuide;

    function clampCrop() {
      const maxW = Math.max(MIN_CROP_PX, imgRect.w);
      const maxH = Math.max(MIN_CROP_PX, imgRect.h);

      if (aspect) {
        let w = Math.min(crop.w, maxW);
        let h = w / aspect;
        if (h > maxH) {
          h = maxH;
          w = h * aspect;
        }
        crop.w = Math.max(MIN_CROP_PX, w);
        crop.h = Math.max(MIN_CROP_PX, h);
      } else {
        crop.w = Math.max(MIN_CROP_PX, Math.min(crop.w, maxW));
        crop.h = Math.max(MIN_CROP_PX, Math.min(crop.h, maxH));
      }

      crop.x = Math.max(imgRect.left, Math.min(imgRect.right - crop.w, crop.x));
      crop.y = Math.max(imgRect.top, Math.min(imgRect.bottom - crop.h, crop.y));
    }

    function fitInitialCrop() {
      let w = imgRect.w;
      let h = imgRect.h;

      if (aspect) {
        if (imgRect.w / imgRect.h > aspect) {
          h = imgRect.h * 0.9;
          w = h * aspect;
        } else {
          w = imgRect.w * 0.9;
          h = w / aspect;
        }
      } else {
        w = imgRect.w * 0.92;
        h = imgRect.h * 0.92;
      }

      crop = {
        x: imgRect.left + (imgRect.w - w) / 2,
        y: imgRect.top + (imgRect.h - h) / 2,
        w,
        h,
      };
      clampCrop();
    }

    function measureStage(resetCrop = false) {
      const rect = stage.getBoundingClientRect();
      stageW = Math.max(240, Math.round(rect.width));
      stageH = Math.max(240, Math.round(rect.height));

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(stageW * dpr);
      canvas.height = Math.round(stageH * dpr);
      canvas.style.width = `${stageW}px`;
      canvas.style.height = `${stageH}px`;

      const usableW = Math.max(100, stageW - STAGE_PAD * 2);
      const usableH = Math.max(100, stageH - STAGE_PAD * 2);
      const scale = Math.min(usableW / img.naturalWidth, usableH / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      const left = (stageW - w) / 2;
      const top = (stageH - h) / 2;

      imgRect = { left, top, right: left + w, bottom: top + h, w, h, scale };

      if (resetCrop) {
        fitInitialCrop();
      } else {
        clampCrop();
      }
      render();
    }

    function render() {
      const dpr = canvas.width / Math.max(1, stageW);
      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, stageW, stageH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, imgRect.left, imgRect.top, imgRect.w, imgRect.h);
      ctx.restore();

      cropBox.style.left = `${crop.x}px`;
      cropBox.style.top = `${crop.y}px`;
      cropBox.style.width = `${crop.w}px`;
      cropBox.style.height = `${crop.h}px`;
    }

    function resizeLocked(handle, dx, startCrop) {
      const right0 = startCrop.x + startCrop.w;
      const bottom0 = startCrop.y + startCrop.h;
      let { x, y, w, h } = startCrop;

      if (handle === 'se') {
        const maxW = Math.min(imgRect.right - x, (imgRect.bottom - y) * aspect);
        w = Math.max(MIN_CROP_PX, Math.min(maxW, startCrop.w + dx));
        h = w / aspect;
      } else if (handle === 'sw') {
        const maxW = Math.min(right0 - imgRect.left, (imgRect.bottom - y) * aspect);
        w = Math.max(MIN_CROP_PX, Math.min(maxW, startCrop.w - dx));
        h = w / aspect;
        x = right0 - w;
      } else if (handle === 'ne') {
        const maxW = Math.min(imgRect.right - x, (bottom0 - imgRect.top) * aspect);
        w = Math.max(MIN_CROP_PX, Math.min(maxW, startCrop.w + dx));
        h = w / aspect;
        y = bottom0 - h;
      } else if (handle === 'nw') {
        const maxW = Math.min(right0 - imgRect.left, (bottom0 - imgRect.top) * aspect);
        w = Math.max(MIN_CROP_PX, Math.min(maxW, startCrop.w - dx));
        h = w / aspect;
        x = right0 - w;
        y = bottom0 - h;
      }

      crop = { x, y, w, h };
      clampCrop();
    }

    function resizeFree(handle, dx, dy, startCrop) {
      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.w;
      let bottom = startCrop.y + startCrop.h;

      if (handle.includes('w')) {
        left = Math.max(imgRect.left, Math.min(right - MIN_CROP_PX, left + dx));
      }
      if (handle.includes('e')) {
        right = Math.min(imgRect.right, Math.max(left + MIN_CROP_PX, right + dx));
      }
      if (handle.includes('n')) {
        top = Math.max(imgRect.top, Math.min(bottom - MIN_CROP_PX, top + dy));
      }
      if (handle.includes('s')) {
        bottom = Math.min(imgRect.bottom, Math.max(top + MIN_CROP_PX, bottom + dy));
      }

      crop = { x: left, y: top, w: right - left, h: bottom - top };
    }

    function onPointerDown(e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const handleEl = e.target.closest('[data-crop-handle]');
      const inBox = Boolean(e.target.closest('#cropBox'));
      if (!handleEl && !inBox) return;

      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      cropBox.classList.add('is-dragging');
      drag = {
        pointerId: e.pointerId,
        mode: handleEl ? handleEl.dataset.cropHandle : 'move',
        startX: e.clientX,
        startY: e.clientY,
        startCrop: { ...crop },
      };
    }

    function onPointerMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (drag.mode === 'move') {
        crop.x = Math.max(imgRect.left, Math.min(imgRect.right - drag.startCrop.w, drag.startCrop.x + dx));
        crop.y = Math.max(imgRect.top, Math.min(imgRect.bottom - drag.startCrop.h, drag.startCrop.y + dy));
      } else if (aspect) {
        resizeLocked(drag.mode, dx, drag.startCrop);
      } else {
        resizeFree(drag.mode, dx, dy, drag.startCrop);
      }

      render();
    }

    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      cropBox.classList.remove('is-dragging');
      drag = null;
    }

    function onResize() {
      measureStage(false);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(null);
      }
    }

    function onBackdropClick(e) {
      if (e.target === modal) cleanup(null);
    }

    function exportCrop() {
      const srcX = Math.max(0, (crop.x - imgRect.left) / imgRect.scale);
      const srcY = Math.max(0, (crop.y - imgRect.top) / imgRect.scale);
      const srcW = Math.max(1, Math.min(img.naturalWidth - srcX, crop.w / imgRect.scale));
      const srcH = Math.max(1, Math.min(img.naturalHeight - srcY, crop.h / imgRect.scale));

      const outScale = Math.min(1, maxSize / Math.max(srcW, srcH, 1));
      const outW = Math.max(1, Math.round(srcW * outScale));
      const outH = Math.max(1, Math.round(srcH * outScale));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext('2d');
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';

      const usePng = preserveAlpha && file.type !== 'image/jpeg';
      if (!usePng) {
        outCtx.fillStyle = '#ffffff';
        outCtx.fillRect(0, 0, outW, outH);
      }
      outCtx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);

      const mime = usePng ? 'image/png' : 'image/jpeg';
      let result = outCanvas.toDataURL(mime, quality);
      if (!usePng && result.length > 2.4 * 1024 * 1024 * 1.33) {
        result = outCanvas.toDataURL('image/jpeg', 0.72);
      }

      cleanup(result);
    }

    function onCancel() {
      cleanup(null);
    }

    function cleanup(result) {
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      cancelBtn?.removeEventListener('click', onCancel);
      closeBtn?.removeEventListener('click', onCancel);
      saveBtn?.removeEventListener('click', exportCrop);
      modal.removeEventListener('click', onBackdropClick);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKeyDown);

      modal.hidden = true;
      document.body.classList.remove('is-modal-open');
      resolve(result);
    }

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    cancelBtn?.addEventListener('click', onCancel);
    closeBtn?.addEventListener('click', onCancel);
    saveBtn?.addEventListener('click', exportCrop);
    modal.addEventListener('click', onBackdropClick);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('keydown', onKeyDown);

    modal.hidden = false;
    document.body.classList.add('is-modal-open');
    requestAnimationFrame(() => {
      measureStage(true);
      saveBtn?.focus();
    });
  });
}
