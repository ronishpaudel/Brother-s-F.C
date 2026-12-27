import { verifySession } from './_utils.js';

async function translateSingle(text) {
  const clean = String(text || '').trim();
  if (!clean) return '';

  // Primary: Google Translate public gtx endpoint (fast, accurate Nepali Devanagari, zero API key)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ne&dt=t&q=${encodeURIComponent(clean)}`;
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (resp.ok) {
      const data = await resp.json();
      if (Array.isArray(data?.[0])) {
        const joined = data[0].map((part) => part?.[0] || '').join('').trim();
        if (joined) return joined;
      }
    }
  } catch {
    // Fall through to MyMemory fallback
  }

  // Fallback: MyMemory free translation API
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0, 490))}&langpair=en|ne`;
    const resp = await fetch(url);
    if (resp.ok) {
      const data = await resp.json();
      const translated = data?.responseData?.translatedText;
      if (translated && typeof translated === 'string') {
        return translated.trim();
      }
    }
  } catch {
    // Fall back to original text cleanly
  }

  return clean;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const session = verifySession(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized. Sign in to /dashboard first.' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const texts = Array.isArray(body.texts) ? body.texts.slice(0, 20) : [];

  if (texts.length === 0) {
    return res.status(400).json({ error: 'No texts provided for translation.' });
  }

  const translations = await Promise.all(texts.map((t) => translateSingle(t)));
  return res.status(200).json({ ok: true, translations });
}
