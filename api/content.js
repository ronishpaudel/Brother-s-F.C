import { list } from '@vercel/blob';
import { getStorageCapabilities, githubGetFile } from './_utils.js';

const BLOB_CONTENT_PATH = 'cms/content.json';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  const { hasBlob, hasGithub } = getStorageCapabilities();

  // 1. Primary: Read instant live content from Vercel Blob (if configured & exists)
  if (hasBlob) {
    try {
      const result = await list({ prefix: BLOB_CONTENT_PATH, limit: 5 });
      const match = result.blobs.find((b) => b.pathname === BLOB_CONTENT_PATH) || result.blobs[0];
      if (match?.url) {
        const blobResp = await fetch(`${match.url}?t=${Date.now()}`);
        if (blobResp.ok) {
          const json = await blobResp.json();
          return res.status(200).json({ source: 'vercel-blob', data: json });
        }
      }
    } catch (err) {
      console.error('Blob read fallback:', err?.message);
    }
  }

  // 2. Fallback: Read live content directly from GitHub repo
  if (hasGithub) {
    try {
      const ghFile = await githubGetFile('public/content.json');
      if (ghFile?.content) {
        const json = JSON.parse(ghFile.content);
        return res.status(200).json({ source: 'github', data: json });
      }
    } catch (err) {
      console.error('GitHub read fallback:', err?.message);
    }
  }

  // 3. Static Fallback signal (client will load /content.json)
  return res.status(200).json({ source: 'static', data: null });
}
