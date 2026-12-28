/**
 * Matchday Cron & Exact-Time Notification Scheduler (Nepal Time, UTC+05:45)
 *
 * For any scheduled upcoming match (e.g. kickoff at 1:00 PM NST):
 *   1. `morning` : Single start-of-day notification between 07:00–08:00 AM NST (target 07:30 AM)
 *   2. `1h`      : 1 hour before kickoff (12:00 PM)
 *   3. `30m`     : 30 minutes before kickoff (12:30 PM)
 *   4. `kickoff` : Exact kickoff time — Match Started! (1:00 PM)
 *
 * Shared cleanly between browser (PWA exact-second timers) and Node/Vercel Cron API.
 */

export const NEPAL_OFFSET_MINUTES = 345; // UTC+05:45
const NEPAL_OFFSET_MS = NEPAL_OFFSET_MINUTES * 60 * 1000;

export function toNepaliDigits(value) {
  const digits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(value ?? '').replace(/\d/g, (d) => digits[Number(d)]);
}

/**
 * Builds an ISO-8601 timestamp string in Nepal Time (+05:45) from date (YYYY-MM-DD) & time (HH:MM).
 */
export function buildNepalIso(dateStr, timeStr) {
  const d = String(dateStr || '').trim();
  const t = String(timeStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}$/.test(t)) return '';
  return `${d}T${t}:00+05:45`;
}

/**
 * Extracts Nepal local date/time parts from any timestamp in milliseconds.
 */
export function getNepalParts(ms) {
  const shifted = new Date(ms + NEPAL_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();
  return { year, month, day, hours, minutes, seconds };
}

/**
 * Creates UTC epoch ms for a specific Nepal local wall-clock date/time.
 */
export function nepalWallClockToMs(year, month, day, hours, minutes = 0, seconds = 0) {
  return Date.UTC(year, month - 1, day, hours, minutes, seconds) - NEPAL_OFFSET_MS;
}

export function formatTime12h(hours, minutes, lang = 'en') {
  const h12 = hours % 12 || 12;
  const minStr = String(minutes).padStart(2, '0');
  if (lang === 'ne') {
    const period =
      hours < 12 ? 'बिहान' : hours < 17 ? 'दिउँसो' : hours < 20 ? 'साँझ' : 'राति';
    return `${period} ${toNepaliDigits(h12)}:${toNepaliDigits(minStr)}`;
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  return `${h12}:${minStr} ${period}`;
}

const SHORT_MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_MONTHS_NE = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];

export function formatKickoffNepal(isoStr, lang = 'en') {
  const ms = Date.parse(isoStr);
  if (!Number.isFinite(ms)) return '';
  const p = getNepalParts(ms);
  const timeTxt = formatTime12h(p.hours, p.minutes, lang);
  if (lang === 'ne') {
    return `${toNepaliDigits(p.day)} ${SHORT_MONTHS_NE[p.month - 1]} · ${timeTxt}`;
  }
  return `${p.day} ${SHORT_MONTHS_EN[p.month - 1]} · ${timeTxt} NST`;
}

function pickField(field, lang = 'en') {
  if (field && typeof field === 'object') return field[lang] || field.en || '';
  return String(field || '');
}

/**
 * Computes the 4 notification milestones for a single match:
 *   - morning : 07:30 AM NST on matchday (window 07:00–08:00 AM NST)
 *   - 1h      : 60 minutes before kickoff (window T-60m to T-31m)
 *   - 30m     : 30 minutes before kickoff (window T-30m to T-1m)
 *   - kickoff : exact kickoff time (window T to T+15m)
 */
export function computeMatchAlertMilestones(match) {
  if (!match || match.alertsEnabled === false || match.status === 'completed') return [];
  const kickoffMs = Date.parse(match.kickoffAt);
  if (!Number.isFinite(kickoffMs)) return [];

  const kp = getNepalParts(kickoffMs);
  const opponentEn = pickField(match.opponent, 'en') || 'Opponent';
  const opponentNe = pickField(match.opponent, 'ne') || opponentEn;
  const venueEn = pickField(match.venue, 'en') || 'Khajura-4, Banke';
  const venueNe = pickField(match.venue, 'ne') || venueEn;
  const compEn = pickField(match.competition, 'en') || 'Matchday';
  const compNe = pickField(match.competition, 'ne') || compEn;
  const timeEn = formatTime12h(kp.hours, kp.minutes, 'en');
  const timeNe = formatTime12h(kp.hours, kp.minutes, 'ne');

  const morningStartMs = nepalWallClockToMs(kp.year, kp.month, kp.day, 7, 0, 0);
  const morningTargetMs = nepalWallClockToMs(kp.year, kp.month, kp.day, 7, 30, 0);
  const morningEndMs = nepalWallClockToMs(kp.year, kp.month, kp.day, 8, 15, 0);

  const oneHourMs = kickoffMs - 60 * 60 * 1000;
  const thirtyMinMs = kickoffMs - 30 * 60 * 1000;

  const milestones = [];

  // 1. Morning start-of-day single notification (7:00–8:00 AM NST) if match is after 8:15 AM
  if (kickoffMs > morningEndMs + 15 * 60 * 1000) {
    milestones.push({
      stage: 'morning',
      key: `${match.id}:morning`,
      label: 'Morning (7–8 AM)',
      targetMs: morningTargetMs,
      windowStartMs: morningStartMs,
      windowEndMs: Math.min(morningEndMs, oneHourMs - 1),
      icon: 'wb_sunny',
      type: { en: 'Matchday Morning', ne: 'आजको खेल' },
      title: {
        en: `Matchday Today: Brothers FC vs ${opponentEn} at ${timeEn}`,
        ne: `आज खेलको दिन: ब्रदर्स एफसी विरुद्ध ${opponentNe} (${timeNe})`,
      },
      summary: {
        en: `${compEn} kicks off today at ${timeEn} (${venueEn}). Cheer for Brothers FC!`,
        ne: `${compNe} आज ${timeNe} मा ${venueNe} मा सुरु हुनेछ। ब्रदर्स एफसीलाई हौसला दिनुहोस्!`,
      },
    });
  }

  // 2. 1 Hour Before Match
  milestones.push({
    stage: '1h',
    key: `${match.id}:1h`,
    label: '1 Hour Before',
    targetMs: oneHourMs,
    windowStartMs: oneHourMs,
    windowEndMs: thirtyMinMs - 1,
    icon: 'schedule',
    type: { en: '1 Hour to Kickoff', ne: '१ घण्टा बाँकी' },
    title: {
      en: `1 Hour to Kickoff: Brothers FC vs ${opponentEn}`,
      ne: `खेल सुरु हुन १ घण्टा बाँकी: ब्रदर्स एफसी विरुद्ध ${opponentNe}`,
    },
    summary: {
      en: `Kickoff at ${timeEn} · ${venueEn}. Head to the ground and back the brothers!`,
      ne: `खेल समय ${timeNe} · ${venueNe}। मैदानमा पुग्नुहोस् र टोलीलाई साथ दिनुहोस्!`,
    },
  });

  // 3. 30 Minutes Before Match
  milestones.push({
    stage: '30m',
    key: `${match.id}:30m`,
    label: '30 Min Before',
    targetMs: thirtyMinMs,
    windowStartMs: thirtyMinMs,
    windowEndMs: kickoffMs - 1,
    icon: 'alarm',
    type: { en: '30 Min to Kickoff', ne: '३० मिनेट बाँकी' },
    title: {
      en: `30 Minutes to Kickoff: Brothers FC vs ${opponentEn}`,
      ne: `३० मिनेटमा खेल सुरु: ब्रदर्स एफसी विरुद्ध ${opponentNe}`,
    },
    summary: {
      en: `Warm-ups underway at ${venueEn}. Kickoff sharp at ${timeEn}!`,
      ne: `${venueNe} मा वार्म-अप सुरु भयो। खेल ठीक ${timeNe} मा सुरु हुनेछ!`,
    },
  });

  // 4. Exact Kickoff Time — Match Started!
  milestones.push({
    stage: 'kickoff',
    key: `${match.id}:kickoff`,
    label: 'Exact Kickoff',
    targetMs: kickoffMs,
    windowStartMs: kickoffMs,
    windowEndMs: kickoffMs + 15 * 60 * 1000,
    icon: 'sports_soccer',
    type: { en: 'Match Started · LIVE', ne: 'खेल सुरु भयो · लाइभ' },
    title: {
      en: `Match Started! Brothers FC vs ${opponentEn} — LIVE Now`,
      ne: `खेल सुरु भयो! ब्रदर्स एफसी विरुद्ध ${opponentNe} — लाइभ`,
    },
    summary: {
      en: `Kickoff whistle blown at ${timeEn} (${venueEn}). Jay Brother's FC!`,
      ne: `${venueNe} मा ठीक ${timeNe} मा खेल सुरु भएको छ। जय ब्रदर्स एफसी!`,
    },
  });

  return milestones;
}

/**
 * Evaluates all matches and returns milestones whose window is active right now
 * and that have not already been sent.
 */
export function getDueMatchAlerts(
  matches,
  nowMs = Date.now(),
  externalSentSet = null,
  { ignoreServerSent = false } = {}
) {
  if (!Array.isArray(matches)) return [];
  const due = [];

  for (const match of matches) {
    const sentMap = match.sentAlerts && typeof match.sentAlerts === 'object' ? match.sentAlerts : {};
    const milestones = computeMatchAlertMilestones(match);

    for (const m of milestones) {
      if (!ignoreServerSent && sentMap[m.stage]) continue;
      if (externalSentSet && externalSentSet.has(m.key)) continue;
      if (nowMs >= m.windowStartMs && nowMs <= m.windowEndMs) {
        due.push({ match, milestone: m });
      }
    }
  }

  return due;
}

/**
 * Returns the nearest upcoming (or currently live within 2h of kickoff) match.
 */
export function getNextActiveMatch(matches, nowMs = Date.now()) {
  if (!Array.isArray(matches) || matches.length === 0) return null;
  const twoHoursMs = 2 * 60 * 60 * 1000;
  const active = matches
    .filter((m) => m && m.status !== 'completed' && Number.isFinite(Date.parse(m.kickoffAt)))
    .filter((m) => Date.parse(m.kickoffAt) + twoHoursMs >= nowMs)
    .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt));
  return active[0] || null;
}
