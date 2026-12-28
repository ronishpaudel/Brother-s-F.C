import {
  clearSessionCookie,
  createSessionToken,
  getConfiguredUsers,
  getStorageCapabilities,
  setSessionCookie,
  verifyCredentials,
  verifySession,
} from './_utils.js';

const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 8;
const failedAttempts = new Map();

function getClientKey(req, username) {
  const fwd = req.headers?.['x-forwarded-for'];
  const ip = typeof fwd === 'string' ? fwd.split(',')[0].trim() : req.socket?.remoteAddress || 'local';
  return `${ip}:${String(username || '').toLowerCase().trim()}`;
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) return { blocked: false };
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { blocked: true, retrySec };
  }
  return { blocked: false };
}

function recordFailure(key) {
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearFailures(key) {
  failedAttempts.delete(key);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const session = verifySession(req);
    const storage = getStorageCapabilities();
    const configured = getConfiguredUsers().length > 0;
    return res.status(200).json({
      authenticated: Boolean(session),
      user: session?.user || null,
      role: session?.role || null,
      configured,
      storage,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const action = body.action || 'login';

  if (action === 'logout') {
    clearSessionCookie(res);
    return res.status(200).json({ ok: true });
  }

  if (action === 'login') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const rateKey = getClientKey(req, username);
    const rate = checkRateLimit(rateKey);
    if (rate.blocked) {
      return res.status(429).json({
        error: `Too many failed sign-in attempts. Please wait ${rate.retrySec}s and try again.`,
      });
    }

    const result = verifyCredentials(username, password);

    if (!result.ok) {
      if (result.reason === 'not_configured') {
        console.error('Auth API: DASHBOARD_USERS / ADMIN_PASSWORD not configured.');
        return res.status(503).json({
          error: 'Dashboard sign-in is not set up yet. Please contact the site manager.',
        });
      }
      recordFailure(rateKey);
      // Small delay to discourage brute-force guessing
      await new Promise((resolve) => setTimeout(resolve, 450));
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    clearFailures(rateKey);
    const token = createSessionToken(result.user, result.role);
    setSessionCookie(res, token);

    return res.status(200).json({
      ok: true,
      user: result.user,
      role: result.role,
      storage: getStorageCapabilities(),
    });
  }

  return res.status(400).json({ error: 'Unsupported action' });
}
