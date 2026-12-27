import crypto from 'crypto';

const COOKIE_NAME = 'bfc_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function getSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || 'brothers-fc-dev-secret-change-me';
}

export function getStorageCapabilities() {
  const hasBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const hasGithub = Boolean(process.env.GITHUB_TOKEN && (process.env.GITHUB_REPO || 'ronishpaudel/Brother-s-F.C'));
  let mode = 'unconfigured';
  if (hasBlob && hasGithub) mode = 'blob+github';
  else if (hasBlob) mode = 'blob';
  else if (hasGithub) mode = 'github';
  return { hasBlob, hasGithub, mode };
}

/**
 * Parses operator accounts from Vercel Environment Variables:
 * - DASHBOARD_USERS='ronish:secret1,media:secret2'
 *   OR JSON: '[{"username":"ronish","password":"...","role":"owner"}]'
 * - Fallback: ADMIN_USERNAME (default 'admin') + ADMIN_PASSWORD
 */
export function getConfiguredUsers() {
  const raw = (process.env.DASHBOARD_USERS || '').trim();
  const users = [];

  if (raw) {
    if (raw.startsWith('[')) {
      try {
        const parsed = JSON.parse(raw);
        for (const entry of parsed) {
          if (entry?.username && entry?.password) {
            users.push({
              username: String(entry.username).trim(),
              password: String(entry.password),
              role: entry.role ? String(entry.role) : 'editor',
            });
          }
        }
      } catch {
        // Ignore malformed JSON
      }
    } else {
      for (const pair of raw.split(',')) {
        const idx = pair.indexOf(':');
        if (idx > 0) {
          const username = pair.slice(0, idx).trim();
          const password = pair.slice(idx + 1).trim();
          if (username && password) {
            users.push({ username, password, role: users.length === 0 ? 'owner' : 'editor' });
          }
        }
      }
    }
  }

  if (users.length === 0 && process.env.ADMIN_PASSWORD) {
    users.push({
      username: (process.env.ADMIN_USERNAME || 'admin').trim(),
      password: String(process.env.ADMIN_PASSWORD),
      role: 'owner',
    });
  }

  return users;
}

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyCredentials(username, password) {
  const users = getConfiguredUsers();
  if (users.length === 0) return { ok: false, reason: 'not_configured' };

  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '');

  for (const u of users) {
    if (timingSafeMatch(u.username.toLowerCase(), cleanUser.toLowerCase()) && timingSafeMatch(u.password, cleanPass)) {
      return { ok: true, user: u.username, role: u.role };
    }
  }
  return { ok: false, reason: 'invalid_credentials' };
}

export function createSessionToken(user, role) {
  const payload = {
    user,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      map[k] = decodeURIComponent(v);
    }
  }
  return map;
}

export function verifySession(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return null;

  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  if (!timingSafeMatch(sig, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(res, token) {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const parts = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function githubGetFile(filePath) {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || 'ronishpaudel/Brother-s-F.C';
  const branch = process.env.GITHUB_BRANCH || 'main';
  if (!token) return null;

  const url = `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'brothers-fc-cms',
    },
  });

  if (!response.ok) return null;
  const data = await response.json();
  return {
    sha: data.sha,
    content: Buffer.from(data.content || '', 'base64').toString('utf8'),
  };
}

export async function githubRawGetJson(filePath) {
  const repo = process.env.GITHUB_REPO || 'ronishpaudel/Brother-s-F.C';
  const branch = process.env.GITHUB_BRANCH || 'main';
  const url = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/${filePath}?t=${Date.now()}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'brothers-fc-cms' },
  });
  if (!response.ok) return null;
  return response.json();
}

export function pickFresherContent(primary, secondary) {
  if (primary?.data && secondary?.data) {
    const t1 = Date.parse(primary.data.updatedAt || '') || 0;
    const t2 = Date.parse(secondary.data.updatedAt || '') || 0;
    return t2 > t1 ? secondary : primary;
  }
  return primary?.data ? primary : secondary?.data ? secondary : null;
}

export function isQuotaOrRateError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  return /quota|limit|exceed|402|403|429|payment|storage|rate|suspended|too many/.test(msg);
}

export async function githubPutFile(filePath, base64Content, commitMessage) {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || 'ronishpaudel/Brother-s-F.C';
  const branch = process.env.GITHUB_BRANCH || 'main';
  if (!token) throw new Error('GITHUB_TOKEN is not configured');

  const existing = await githubGetFile(filePath);
  const url = `https://api.github.com/repos/${repo}/contents/${filePath}`;

  const body = {
    message: commitMessage,
    content: base64Content,
    branch,
  };
  if (existing?.sha) body.sha = existing.sha;

  const response = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'brothers-fc-cms',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`GitHub API ${response.status}: ${errText.slice(0, 200)}`);
  }

  return response.json();
}
