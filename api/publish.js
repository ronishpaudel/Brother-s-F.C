import { put } from '@vercel/blob';
import {
  getStorageCapabilities,
  githubPutFile,
  isQuotaOrRateError,
  verifySession,
} from './_utils.js';

const BLOB_CONTENT_PATH = 'cms/content.json';
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']);
const MAX_IMAGE_BYTES = 2.6 * 1024 * 1024; // ~2.6 MB max

function extFromMime(mime) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/svg+xml') return 'svg';
  return 'jpg';
}

function sanitizeSlug(name) {
  return String(name || 'upload')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'photo';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = verifySession(req);
  if (!session) {
    return res.status(401).json({ error: 'Your session ended. Please sign in again.' });
  }

  const { hasBlob, hasGithub, mode } = getStorageCapabilities();
  if (!hasBlob && !hasGithub) {
    console.error('Publish API: neither BLOB_READ_WRITE_TOKEN nor GITHUB_TOKEN is configured.');
    return res.status(503).json({
      error: 'Saving is not available right now. Please try again later.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  // ACTION 1: Upload compressed image to Vercel Blob (primary) and/or GitHub (fallback)
  if (body.action === 'uploadImage') {
    const { dataUrl, filename } = body;
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Please choose a valid photo and try again.' });
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Could not read that photo. Please pick another one.' });
    }

    const mime = match[1].toLowerCase();
    const base64Data = match[2];
    if (!ALLOWED_MIME.has(mime)) {
      return res.status(400).json({ error: 'Please choose a JPG, PNG, or WebP photo.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.byteLength > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'This photo is too large. Please pick a smaller photo.' });
    }

    const ext = extFromMime(mime);
    const stamp = Date.now();
    const safeName = `${stamp}-${sanitizeSlug(filename)}.${ext}`;
    let publicUrl = '';
    const savedTo = [];
    let blobWarning = null;
    let fallbackUsed = false;

    // Primary: Instant CDN upload via Vercel Blob (auto-falls back to GitHub if free tier exceeded)
    if (hasBlob) {
      try {
        const blob = await put(`uploads/${safeName}`, buffer, {
          access: 'public',
          contentType: mime,
          addRandomSuffix: false,
        });
        publicUrl = blob.url;
        savedTo.push('vercel-blob');
      } catch (err) {
        blobWarning = err?.message || 'Vercel Blob upload failed';
        console.error('Vercel Blob upload error (falling back to GitHub):', blobWarning);
        if (!hasGithub) {
          console.error('Upload failed (no GitHub fallback):', isQuotaOrRateError(err) ? 'quota/rate' : blobWarning);
          return res.status(503).json({ error: 'Could not save the photo right now. Please try again later.' });
        }
        fallbackUsed = true;
      }
    }

    // Mirror / Automatic Free-Tier Fallback: Commit image into public/images/uploads/
    if (hasGithub) {
      try {
        const repoPath = `public/images/uploads/${safeName}`;
        await githubPutFile(
          repoPath,
          base64Data,
          `cms(image): upload ${safeName} by ${session.user}`
        );
        if (!publicUrl) {
          const repo = process.env.GITHUB_REPO || 'ronishpaudel/Brother-s-F.C';
          const branch = process.env.GITHUB_BRANCH || 'main';
          // Serve immediately from GitHub raw CDN so the image works right away before Vercel rebuild finishes
          publicUrl = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/${repoPath}`;
        }
        savedTo.push('github');
      } catch (err) {
        if (!publicUrl) {
          console.error('Image upload failed on both Vercel Blob and GitHub:', err.message);
          return res.status(500).json({ error: 'Could not save the photo right now. Please try again.' });
        }
        // If Blob already succeeded, keep going even if GitHub mirror had a hiccup
        console.error('GitHub image backup warning:', err.message);
      }
    }

    return res.status(200).json({
      ok: true,
      url: publicUrl,
      savedTo,
      mode,
      fallbackUsed,
      blobWarning,
    });
  }

  // ACTION 2: Save full dynamic content JSON (Hero Slides, News, Honours, Stats, Notifications)
  if (body.action === 'saveContent') {
    const { content, summary } = body;
    if (!content || typeof content !== 'object') {
      return res.status(400).json({ error: 'Missing content payload.' });
    }

    if (!Array.isArray(content.heroSlides) || !Array.isArray(content.newsItems) || !Array.isArray(content.honours)) {
      return res.status(400).json({ error: 'Invalid content structure.' });
    }

    const payload = {
      ...content,
      updatedAt: new Date().toISOString(),
      updatedBy: session.user,
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const savedTo = [];
    let instant = false;
    let blobWarning = null;
    let fallbackUsed = false;

    // Primary: Save to Vercel Blob (live globally in <1 second; auto-fails over to GitHub if quota exceeded)
    if (hasBlob) {
      try {
        await put(BLOB_CONTENT_PATH, jsonString, {
          access: 'public',
          contentType: 'application/json',
          addRandomSuffix: false,
          allowOverwrite: true,
        });
        savedTo.push('vercel-blob');
        instant = true;
      } catch (err) {
        blobWarning = err?.message || 'Vercel Blob write failed';
        console.error('Vercel Blob publish error (falling back to GitHub):', blobWarning);
        if (!hasGithub) {
          console.error('Publish failed (no GitHub fallback):', isQuotaOrRateError(err) ? 'quota/rate' : blobWarning);
          return res.status(503).json({ error: 'Could not save your changes right now. Please try again later.' });
        }
        fallbackUsed = true;
      }
    }

    // Mirror & Automatic Free-Tier Fallback: Commit updated public/content.json to GitHub
    if (hasGithub) {
      try {
        const commitMsg = `cms: ${String(summary || 'update club content').slice(0, 72)} (by ${session.user})`;
        await githubPutFile(
          'public/content.json',
          Buffer.from(jsonString, 'utf8').toString('base64'),
          commitMsg
        );
        savedTo.push('github');
      } catch (err) {
        if (!instant) {
          console.error('Failed to publish to both Vercel Blob and GitHub:', err.message);
          return res.status(500).json({
            error: 'Could not save your changes right now. Please try again.',
          });
        }
        console.error('GitHub JSON mirror warning:', err.message);
      }
    }

    return res.status(200).json({
      ok: true,
      instant,
      savedTo,
      fallbackUsed,
      blobWarning,
      updatedAt: payload.updatedAt,
      updatedBy: session.user,
    });
  }

  return res.status(400).json({ error: 'Unsupported action' });
}
