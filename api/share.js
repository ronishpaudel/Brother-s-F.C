import { readFileSync } from 'fs';
import { resolve } from 'path';
import { list } from '@vercel/blob';
import { getStorageCapabilities, githubGetFile } from './_utils.js';

const BLOB_CONTENT_PATH = 'cms/content.json';
const CANONICAL_ORIGIN = 'https://brothers-fc.ronishpaudel.com.np';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getField(field, lang) {
  if (field && typeof field === 'object' && !Array.isArray(field)) {
    return String(field[lang] || field.en || field.ne || '').trim();
  }
  return String(field || '').trim();
}

function toAbsoluteUrl(rawUrl, origin) {
  const val = String(rawUrl || '').trim();
  if (!val) return `${origin}/images/fb/club-banner.jpg`;
  if (/^https?:\/\//i.test(val)) return val;
  if (val.startsWith('data:')) return `${origin}/images/fb/club-banner.jpg`;
  return `${origin}${val.startsWith('/') ? '' : '/'}${val}`;
}

async function loadLiveContent() {
  const { hasBlob, hasGithub } = getStorageCapabilities();

  if (hasBlob) {
    try {
      const result = await list({ prefix: BLOB_CONTENT_PATH, limit: 5 });
      const match = result.blobs.find((b) => b.pathname === BLOB_CONTENT_PATH) || result.blobs[0];
      if (match?.url) {
        const resp = await fetch(`${match.url}?t=${Date.now()}`);
        if (resp.ok) return await resp.json();
      }
    } catch {
      // Fall through
    }
  }

  if (hasGithub) {
    try {
      const gh = await githubGetFile('public/content.json');
      if (gh?.content) return JSON.parse(gh.content);
    } catch {
      // Fall through
    }
  }

  try {
    const filePath = resolve(process.cwd(), 'public', 'content.json');
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const host = req.headers?.host || '';
  const proto = req.headers?.['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https');
  const origin = host ? `${proto}://${host}` : CANONICAL_ORIGIN;
  const parsedUrl = new URL(req.url || '/', origin);

  const articleId = (req.query?.id || parsedUrl.searchParams.get('id') || '').trim();
  const rawLang = (req.query?.lang || parsedUrl.searchParams.get('lang') || 'en').toLowerCase();
  const format = rawLang === 'ne' || rawLang === 'both' ? rawLang : 'en';
  const targetLang = format === 'ne' ? 'ne' : 'en';

  const content = await loadLiveContent();
  const newsItems = Array.isArray(content?.newsItems) ? content.newsItems : [];
  const article = newsItems.find((n) => n.id === articleId) || newsItems[0] || null;

  let ogTitle = 'Brothers FC Khajura — Club News & Updates';
  let ogDesc = 'Official club news, matchday reports, and tournament updates from Brothers FC Khajura–4, Banke.';
  let ogImage = `${origin}/images/fb/club-banner.jpg`;
  let ogImageAlt = 'Brothers FC Khajura–4, Banke';

  if (article) {
    const titleEn = getField(article.title, 'en');
    const titleNe = getField(article.title, 'ne');
    const descEn = getField(article.excerpt, 'en');
    const descNe = getField(article.excerpt, 'ne');

    if (format === 'ne') {
      ogTitle = `${titleNe || titleEn} — ब्रदर्स एफसी खजुरा`;
      ogDesc = descNe || descEn;
    } else if (format === 'both') {
      ogTitle =
        titleNe && titleNe !== titleEn
          ? `${titleEn} | ${titleNe} — Brothers FC`
          : `${titleEn} — Brothers FC Khajura`;
      ogDesc =
        descNe && descNe !== descEn
          ? `${descEn} • ${descNe}`
          : descEn || descNe;
    } else {
      ogTitle = `${titleEn} — Brothers FC Khajura`;
      ogDesc = descEn || descNe;
    }

    ogImage = toAbsoluteUrl(article.image, origin);
    ogImageAlt = article.imageAlt || titleEn || ogImageAlt;
  }

  const sharePath = article
    ? `/share/${encodeURIComponent(article.id)}?lang=${format}`
    : '/news';
  const shareUrl = `${origin}${sharePath}`;
  const destinationUrl = article
    ? `/news?id=${encodeURIComponent(article.id)}&lang=${targetLang}`
    : `/news?lang=${targetLang}`;

  const locale = format === 'ne' ? 'ne_NP' : 'en_US';
  const altLocale = format === 'ne' ? 'en_US' : 'ne_NP';

  // Detect social media link-preview crawlers so they inspect OG tags cleanly without redirect confusion
  const ua = String(req.headers?.['user-agent'] || '');
  const isCrawler =
    /(facebookexternalhit|facebot|whatsapp|twitterbot|instagram|linkedinbot|telegrambot|discordbot|slackbot|viber|pinterest|embedly|googlebot)/i.test(
      ua
    );

  const html = `<!DOCTYPE html>
<html lang="${targetLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(ogTitle)}</title>
    <meta name="description" content="${escapeHtml(ogDesc)}" />
    <link rel="canonical" href="${escapeHtml(shareUrl)}" />

    <!-- Open Graph (Facebook, WhatsApp, Messenger, LinkedIn, Viber) -->
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Brothers FC Khajura" />
    <meta property="og:locale" content="${locale}" />
    <meta property="og:locale:alternate" content="${altLocale}" />
    <meta property="og:title" content="${escapeHtml(ogTitle)}" />
    <meta property="og:description" content="${escapeHtml(ogDesc)}" />
    <meta property="og:url" content="${escapeHtml(shareUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />

    <!-- Twitter / X Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(ogTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(ogDesc)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />

    ${isCrawler ? '' : `<meta http-equiv="refresh" content="0;url=${escapeHtml(destinationUrl)}" />`}
    <style>
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0e0f12; color: #fff; min-height: 100vh; display: grid; place-items: center; padding: 24px; }
      .card { max-width: 520px; width: 100%; background: #17191e; border: 1px solid rgba(255,255,255,0.12); border-top: 4px solid #c8102e; border-radius: 8px; overflow: hidden; }
      .card img { width: 100%; height: 240px; object-fit: cover; display: block; }
      .body { padding: 20px; }
      h1 { margin: 0 0 10px; font-size: 20px; line-height: 1.3; }
      p { margin: 0 0 18px; font-size: 14px; color: #b7bbc3; line-height: 1.6; }
      a { display: inline-block; padding: 10px 18px; background: #c8102e; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 700; font-size: 14px; }
    </style>
  </head>
  <body>
    <div class="card">
      <img src="${escapeHtml(ogImage)}" alt="${escapeHtml(ogImageAlt)}" />
      <div class="body">
        <h1>${escapeHtml(ogTitle)}</h1>
        <p>${escapeHtml(ogDesc)}</p>
        <a href="${escapeHtml(destinationUrl)}">Read Full Story on Brothers FC →</a>
      </div>
    </div>
    ${
      isCrawler
        ? ''
        : `<script>window.location.replace(${JSON.stringify(destinationUrl)});</script>`
    }
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.statusCode = 200;
  res.end(html);
}
