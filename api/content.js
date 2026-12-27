import { list } from '@vercel/blob';
import {
  getStorageCapabilities,
  githubGetFile,
  githubRawGetJson,
  pickFresherContent,
} from './_utils.js';

const BLOB_CONTENT_PATH = 'cms/content.json';

async function readFromBlob() {
  try {
    const result = await list({ prefix: BLOB_CONTENT_PATH, limit: 5 });
    const match = result.blobs.find((b) => b.pathname === BLOB_CONTENT_PATH) || result.blobs[0];
    if (match?.url) {
      const blobResp = await fetch(`${match.url}?t=${Date.now()}`);
      if (blobResp.ok) {
        return { source: 'vercel-blob', data: await blobResp.json() };
      }
    }
  } catch (err) {
    console.error('Blob read fallback (switching to GitHub):', err?.message);
  }
  return null;
}

async function readFromGithub(hasGithub) {
  if (hasGithub) {
    try {
      const ghFile = await githubGetFile('public/content.json');
      if (ghFile?.content) {
        return { source: 'github', data: JSON.parse(ghFile.content) };
      }
    } catch (err) {
      console.error('GitHub API read fallback:', err?.message);
    }
  }

  try {
    const rawJson = await githubRawGetJson('public/content.json');
    if (rawJson && typeof rawJson === 'object') {
      return { source: 'github-raw', data: rawJson };
    }
  } catch (err) {
    console.error('GitHub raw read fallback:', err?.message);
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');
  const { hasBlob, hasGithub } = getStorageCapabilities();

  // Read Vercel Blob primary; if Blob fails (quota/outage) OR GitHub has a newer
  // updatedAt (e.g. written by GitHub Actions failover), serve the freshest copy.
  let blobCopy = null;
  if (hasBlob) {
    blobCopy = await readFromBlob();
  }

  let ghCopy = null;
  if (!blobCopy || hasGithub) {
    ghCopy = await readFromGithub(hasGithub);
  }

  const chosen = pickFresherContent(blobCopy, ghCopy);
  if (chosen?.data) {
    return res.status(200).json({ source: chosen.source, data: chosen.data });
  }

  // Static Fallback signal (client will load /content.json)
  return res.status(200).json({ source: 'static', data: null });
}
