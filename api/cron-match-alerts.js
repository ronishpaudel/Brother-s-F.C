import { list, put } from '@vercel/blob';
import fs from 'fs';
import path from 'path';
import {
  getStorageCapabilities,
  githubGetFile,
  githubPutFile,
  githubRawGetJson,
  isQuotaOrRateError,
  pickFresherContent,
  verifySession,
} from './_utils.js';
import {
  computeMatchAlertMilestones,
  formatKickoffNepal,
  getDueMatchAlerts,
  getNepalParts,
} from '../src/matchSchedule.js';

const BLOB_CONTENT_PATH = 'cms/content.json';

function isAuthorizedCron(req) {
  // 1. Authenticated dashboard operator can trigger manual checks anytime
  if (verifySession(req)) return true;

  // 2. Vercel Cron / GitHub Actions / External Cron Bearer token or ?secret=
  const secret = (process.env.CRON_SECRET || '').trim();
  if (!secret) {
    // Allow Vercel's internal cron header if CRON_SECRET isn't set yet, or localhost dev
    return Boolean(req.headers?.['x-vercel-cron'] || process.env.VERCEL !== '1');
  }

  const authHeader = String(req.headers?.authorization || '');
  if (authHeader === `Bearer ${secret}`) return true;

  try {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.searchParams.get('secret') === secret) return true;
  } catch {
    // ignore
  }

  return false;
}

async function loadLiveContent() {
  const { hasBlob, hasGithub } = getStorageCapabilities();
  let blobCopy = null;
  let ghCopy = null;

  if (hasBlob) {
    try {
      const result = await list({ prefix: BLOB_CONTENT_PATH, limit: 5 });
      const match = result.blobs.find((b) => b.pathname === BLOB_CONTENT_PATH) || result.blobs[0];
      if (match?.url) {
        const resp = await fetch(`${match.url}?t=${Date.now()}`);
        if (resp.ok) blobCopy = { source: 'vercel-blob', data: await resp.json() };
      }
    } catch (err) {
      console.error('Cron Blob read fallback (switching to GitHub):', err?.message);
    }
  }

  if (hasGithub) {
    try {
      const gh = await githubGetFile('public/content.json');
      if (gh?.content) ghCopy = { source: 'github', data: JSON.parse(gh.content) };
    } catch (err) {
      console.error('Cron GitHub API read fallback:', err?.message);
    }
  }

  if (!ghCopy && !blobCopy) {
    try {
      const rawJson = await githubRawGetJson('public/content.json');
      if (rawJson && typeof rawJson === 'object') {
        ghCopy = { source: 'github-raw', data: rawJson };
      }
    } catch {
      // Fall through to bundled local static file
    }
  }

  const chosen = pickFresherContent(blobCopy, ghCopy);
  if (chosen) return chosen;

  const localPath = path.resolve(process.cwd(), 'public', 'content.json');
  const raw = fs.readFileSync(localPath, 'utf8');
  return { source: 'static-file', data: JSON.parse(raw) };
}

async function persistLiveContent(content, summary) {
  const { hasBlob, hasGithub } = getStorageCapabilities();
  const payload = {
    ...content,
    updatedAt: new Date().toISOString(),
    updatedBy: 'match-cron',
  };
  const jsonString = JSON.stringify(payload, null, 2);
  const savedTo = [];
  let blobWarning = null;

  if (hasBlob) {
    try {
      await put(BLOB_CONTENT_PATH, jsonString, {
        access: 'public',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      savedTo.push('vercel-blob');
    } catch (err) {
      blobWarning = err?.message || 'Vercel Blob write failed';
      console.error('Cron Blob write failed (falling back to GitHub):', blobWarning);
      if (!hasGithub) {
        if (isQuotaOrRateError(err)) {
          console.error('Cron Blob free-tier quota exceeded and GITHUB_TOKEN is not configured.');
          throw new Error('Could not save match reminders right now.');
        }
        throw err;
      }
    }
  }

  if (hasGithub) {
    try {
      await githubPutFile(
        'public/content.json',
        Buffer.from(jsonString, 'utf8').toString('base64'),
        `cron(match-alert): ${summary.slice(0, 72)}`
      );
      savedTo.push('github');
    } catch (err) {
      if (savedTo.length === 0) throw err;
      console.error('Cron GitHub mirror warning:', err?.message);
    }
  }

  return { savedTo, blobWarning, fallbackUsed: Boolean(blobWarning && savedTo.includes('github')) };
}

async function dispatchOptionalWebhook(alertItem) {
  const webhookUrl = (process.env.ALERT_WEBHOOK_URL || '').trim();
  if (!webhookUrl) return false;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `⚽ **${alertItem.milestone.title.en}**\n${alertItem.milestone.summary.en}`,
        club: 'Brothers FC Khajura',
        stage: alertItem.milestone.stage,
        kickoffAt: alertItem.match.kickoffAt,
        title: alertItem.milestone.title,
        summary: alertItem.milestone.summary,
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAuthorizedCron(req)) {
    return res.status(401).json({ error: 'Unauthorized cron request.' });
  }

  try {
    const nowMs = Date.now();
    const twoHoursMs = 2 * 60 * 60 * 1000;
    const { source, data: content } = await loadLiveContent();
    const matches = Array.isArray(content.matches) ? content.matches : [];
    const due = getDueMatchAlerts(matches, nowMs);

    // Automatically mark matches whose kickoff + 2h has elapsed as completed
    let completedCount = 0;
    for (const m of matches) {
      const kMs = Date.parse(m?.kickoffAt);
      if (m && m.status !== 'completed' && Number.isFinite(kMs) && nowMs >= kMs + twoHoursMs) {
        m.status = 'completed';
        completedCount += 1;
      }
    }

    const triggered = [];
    if (due.length > 0 || completedCount > 0) {
      if (!Array.isArray(content.notifications)) content.notifications = [];

      for (const item of due) {
        const { match, milestone } = item;
        if (!match.sentAlerts || typeof match.sentAlerts !== 'object') {
          match.sentAlerts = {};
        }
        match.sentAlerts[milestone.stage] = new Date(nowMs).toISOString();

        if (milestone.stage === 'kickoff') {
          match.status = 'live';
        }

        // Prepend to Club Notices so every visitor & PWA receives the match alert
        const notifId = `match-${match.id}-${milestone.stage}`;
        content.notifications = content.notifications.filter((n) => n.id !== notifId);
        content.notifications.unshift({
          id: notifId,
          articleId: null,
          matchId: match.id,
          stage: milestone.stage,
          type: milestone.type,
          icon: milestone.icon,
          time: { en: milestone.label, ne: milestone.type.ne },
          unread: true,
          title: milestone.title,
          summary: milestone.summary,
        });

        await dispatchOptionalWebhook(item);
        triggered.push({
          matchId: match.id,
          stage: milestone.stage,
          title: milestone.title.en,
        });
      }

      content.notifications = content.notifications.slice(0, 10);
      const summary = triggered.map((t) => `${t.stage}:${t.matchId}`).join(', ');
      const persist = await persistLiveContent(content, summary);

      const np = getNepalParts(nowMs);
      return res.status(200).json({
        ok: true,
        source,
        savedTo: persist.savedTo,
        fallbackUsed: persist.fallbackUsed,
        blobWarning: persist.blobWarning,
        checkedAtNst: `${np.year}-${String(np.month).padStart(2, '0')}-${String(np.day).padStart(2, '0')} ${String(np.hours).padStart(2, '0')}:${String(np.minutes).padStart(2, '0')} NST`,
        dueCount: due.length,
        triggered,
      });
    }

    // Return upcoming schedule preview for operator visibility
    const upcomingMilestones = matches
      .flatMap((m) =>
        computeMatchAlertMilestones(m).map((ms) => ({
          matchId: m.id,
          stage: ms.stage,
          at: formatKickoffNepal(new Date(ms.targetMs).toISOString(), 'en'),
          sent: Boolean(m.sentAlerts?.[ms.stage]),
        }))
      )
      .slice(0, 12);

    const np = getNepalParts(nowMs);
    return res.status(200).json({
      ok: true,
      source,
      checkedAtNst: `${np.year}-${String(np.month).padStart(2, '0')}-${String(np.day).padStart(2, '0')} ${String(np.hours).padStart(2, '0')}:${String(np.minutes).padStart(2, '0')} NST`,
      dueCount: 0,
      triggered: [],
      upcomingMilestones,
    });
  } catch (err) {
    console.error('Cron check error:', err?.message || err);
    return res.status(500).json({ error: 'Could not check match reminders right now.' });
  }
}
