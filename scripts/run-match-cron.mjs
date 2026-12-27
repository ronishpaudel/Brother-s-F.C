#!/usr/bin/env node
/**
 * GitHub-Native Matchday Cron Fallback Runner (Zero Vercel Dependencies)
 *
 * Executed automatically by `.github/workflows/match-alerts-cron.yml` whenever
 * Vercel's free-tier quota is exceeded, rate-limited, or unreachable.
 *
 * Reads `public/content.json`, evaluates all 4 Nepal-time match alert stages
 * (Morning 7-8 AM, 1h before, 30m before, exact Kickoff), updates notifications,
 * optionally fires ALERT_WEBHOOK_URL, and writes back `public/content.json`.
 *
 * Flags:
 *   --dry-run            Evaluate without modifying public/content.json
 *   --now=<ISO-string>   Override current timestamp for verification/testing
 *   --file=<path>        Override content JSON path (default: public/content.json)
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  computeMatchAlertMilestones,
  formatKickoffNepal,
  getDueMatchAlerts,
  getNepalParts,
} from '../src/matchSchedule.js';

function parseArgs(argv) {
  const opts = { dryRun: false, nowMs: Date.now(), file: path.resolve(process.cwd(), 'public', 'content.json') };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg.startsWith('--now=')) {
      const parsed = Date.parse(arg.slice('--now='.length));
      if (Number.isFinite(parsed)) opts.nowMs = parsed;
    } else if (arg.startsWith('--file=')) {
      opts.file = path.resolve(process.cwd(), arg.slice('--file='.length));
    }
  }
  if (process.env.MOCK_NOW_ISO) {
    const parsed = Date.parse(process.env.MOCK_NOW_ISO);
    if (Number.isFinite(parsed)) opts.nowMs = parsed;
  }
  return opts;
}

function appendGithubOutput(key, value) {
  const outPath = process.env.GITHUB_OUTPUT;
  if (!outPath) return;
  fs.appendFileSync(outPath, `${key}=${String(value).replace(/\r?\n/g, ' ')}\n`, 'utf8');
}

async function dispatchOptionalWebhook(item, dryRun) {
  const webhookUrl = (process.env.ALERT_WEBHOOK_URL || '').trim();
  if (!webhookUrl || dryRun) return false;
  try {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `⚽ **${item.milestone.title.en}**\n${item.milestone.summary.en}`,
        club: 'Brothers FC Khajura',
        runner: 'github-actions-fallback',
        stage: item.milestone.stage,
        kickoffAt: item.match.kickoffAt,
        title: item.milestone.title,
        summary: item.milestone.summary,
      }),
    });
    return resp.ok;
  } catch (err) {
    console.error('Webhook warning:', err?.message || err);
    return false;
  }
}

async function main() {
  const { dryRun, nowMs, file } = parseArgs(process.argv.slice(2));
  const raw = fs.readFileSync(file, 'utf8');
  const content = JSON.parse(raw);
  const matches = Array.isArray(content.matches) ? content.matches : [];
  const due = getDueMatchAlerts(matches, nowMs);
  const twoHoursMs = 2 * 60 * 60 * 1000;

  let completedCount = 0;
  for (const m of matches) {
    const kMs = Date.parse(m?.kickoffAt);
    if (m && m.status !== 'completed' && Number.isFinite(kMs) && nowMs >= kMs + twoHoursMs) {
      m.status = 'completed';
      completedCount += 1;
    }
  }

  const np = getNepalParts(nowMs);
  const checkedAtNst = `${np.year}-${String(np.month).padStart(2, '0')}-${String(np.day).padStart(2, '0')} ${String(np.hours).padStart(2, '0')}:${String(np.minutes).padStart(2, '0')} NST`;

  if (due.length === 0 && completedCount === 0) {
    const upcoming = matches
      .flatMap((m) =>
        computeMatchAlertMilestones(m).map((ms) => ({
          matchId: m.id,
          stage: ms.stage,
          at: formatKickoffNepal(new Date(ms.targetMs).toISOString(), 'en'),
          sent: Boolean(m.sentAlerts?.[ms.stage]),
        }))
      )
      .slice(0, 12);

    appendGithubOutput('changed', 'false');
    console.log(JSON.stringify({ ok: true, runner: 'github-native', dryRun, checkedAtNst, dueCount: 0, upcoming }));
    return;
  }

  if (!Array.isArray(content.notifications)) content.notifications = [];
  const triggered = [];

  for (const item of due) {
    const { match, milestone } = item;
    if (!match.sentAlerts || typeof match.sentAlerts !== 'object') {
      match.sentAlerts = {};
    }
    match.sentAlerts[milestone.stage] = new Date(nowMs).toISOString();

    if (milestone.stage === 'kickoff') {
      match.status = 'live';
    }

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

    await dispatchOptionalWebhook(item, dryRun);
    triggered.push({
      matchId: match.id,
      stage: milestone.stage,
      title: milestone.title.en,
    });
  }

  content.notifications = content.notifications.slice(0, 10);
  content.updatedAt = new Date(nowMs).toISOString();
  content.updatedBy = 'github-actions-cron';

  const summary = triggered.map((t) => `${t.stage}:${t.matchId}`).join(', ');

  if (!dryRun) {
    fs.writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
  }

  appendGithubOutput('changed', dryRun ? 'false' : 'true');
  appendGithubOutput('summary', summary);

  console.log(
    JSON.stringify({
      ok: true,
      runner: 'github-native',
      dryRun,
      checkedAtNst,
      dueCount: due.length,
      triggered,
      summary,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
