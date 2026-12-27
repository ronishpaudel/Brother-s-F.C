import { put } from '@vercel/blob';
import { getStorageCapabilities, githubPutFile, verifySession } from './_utils.js';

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
    return res.status(401).json({ error: 'Unauthorized. Please sign in to /dashboard.' });
  }

  const { hasBlob, hasGithub, mode } = getStorageCapabilities();
  if (!hasBlob && !hasGithub) {
    return res.status(503).json({
      error:
        'No storage backend configured. Add BLOB_READ_WRITE_TOKEN (instant) and/or GITHUB_TOKEN in Vercel Environment Variables.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  // ACTION 1: Upload compressed image to Vercel Blob (primary) and/or GitHub (fallback)
  if (body.action === 'uploadImage') {
    const { dataUrl, filename } = body;
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Invalid image payload.' });
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Malformed base64 image.' });
    }

    const mime = match[1].toLowerCase();
    const base64Data = match[2];
    if (!ALLOWED_MIME.has(mime)) {
      return res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.byteLength > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image is too large (max 2.5 MB after compression).' });
    }

    const ext = extFromMime(mime);
    const stamp = Date.now();
    const safeName = `${stamp}-${sanitizeSlug(filename)}.${ext}`;
    let publicUrl = '';
    const savedTo = [];

    // Primary: Instant CDN upload via Vercel Blob
    if (hasBlob) {
      const blob = await put(`uploads/${safeName}`, buffer, {
        access: 'public',
        contentType: mime,
        addRandomSuffix: false,
      });
      publicUrl = blob.url;
      savedTo.push('vercel-blob');
    }

    // Fallback / Git Backup: Commit image into public/images/uploads/
    if (hasGithub) {
      try {
        const repoPath = `public/images/uploads/${safeName}`;
        await githubPutFile(
          repoPath,
          base64Data,
          `cms(image): upload ${safeName} by ${session.user}`
        );
        if (!publicUrl) publicUrl = `/images/uploads/${safeName}`;
        savedTo.push('github');
      } catch (err) {
        if (!publicUrl) {
          return res.status(500).json({ error: `Image upload failed: ${err.message}` });
        }
        // If Blob already succeeded, keep going even if GitHub mirror had a hiccup
        console.error('GitHub image backup warning:', err.message);
      }
    }

    return res.status(200).json({ ok: true, url: publicUrl, savedTo, mode });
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

    // Primary: Save to Vercel Blob (live globally in <1 second!)
    if (hasBlob) {
      await put(BLOB_CONTENT_PATH, jsonString, {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      savedTo.push('vercel-blob');
      instant = true;
    }

    // Fallback & Git Backup: Commit updated public/content.json to GitHub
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
          return res.status(500).json({ error: `Failed to publish to GitHub: ${err.message}` });
        }
        console.error('GitHub JSON mirror warning:', err.message);
      }
    }

    return res.status(200).json({
      ok: true,
      instant,
      savedTo,
      updatedAt: payload.updatedAt,
      updatedBy: session.user,
    });
  }

  return res.status(400).json({ error: 'Unsupported action' });
}
