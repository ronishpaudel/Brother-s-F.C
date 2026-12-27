import {
  clearSessionCookie,
  createSessionToken,
  getConfiguredUsers,
  getStorageCapabilities,
  setSessionCookie,
  verifyCredentials,
  verifySession,
} from './_utils.js';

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
    const { username, password } = body;
    const result = verifyCredentials(username, password);

    if (!result.ok) {
      if (result.reason === 'not_configured') {
        return res.status(503).json({
          error:
            'Dashboard login is not configured yet. Add DASHBOARD_USERS (or ADMIN_PASSWORD) in Vercel Environment Variables.',
        });
      }
      // Small delay to discourage brute-force guessing
      await new Promise((resolve) => setTimeout(resolve, 450));
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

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
