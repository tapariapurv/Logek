/**
 * Logek — Google Apps Script Web App
 *
 * Bound to a Google Sheet. Three jobs:
 *   1. doPost/doGet — waitlist signup endpoint (unchanged behavior).
 *   2. sendLaunchAnnouncement — ONE-TIME manual run: emails everyone on the
 *      waitlist that Logek is live, A/B testing two subject lines.
 *   3. sendPracticeReminders — run on a daily time-driven trigger: emails
 *      registered app users (Firestore `users` collection, not the waitlist)
 *      who haven't practiced in 1–7 days. After 7 days of inactivity it
 *      stops nagging them.
 *
 * Sheet columns (Waitlist tab): Email | Timestamp | Source | Sent | Variant
 *
 * Setup: Extensions > Apps Script on the target Sheet, paste this file as
 * Code.gs, paste appsscript.json (Project Settings > "Show manifest file")
 * as the manifest, set Script Properties (Project Settings > Script
 * Properties): FIREBASE_PROJECT_ID, LIVE_URL. Then:
 *   - Deploy > Manage deployments > edit > New version > Deploy (keeps the
 *     same /exec URL the app already uses for waitlist signups).
 *   - Run > sendLaunchAnnouncement once, manually, when ready to announce.
 *   - Triggers (clock icon) > Add trigger > sendPracticeReminders > Time-driven
 *     > Day timer, once daily.
 */

const SHEET_NAME = 'Waitlist';
const BRAND_ACCENT = '#7cb518'; // AA-contrast lime, matches the app's light-mode accent
const BRAND_DARK = '#14161c';

function config_(key) {
  return PropertiesService.getScriptProperties().getProperty(key);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Email', 'Timestamp', 'Source', 'Sent', 'Variant']);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function isValidEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---- Shared email shell — Duolingo-style: bold color header, rounded
// card, big single CTA button. Inline styles only (email client support). ----
function emailShell_(opts) {
  return (
    '<div style="background:#f2f4f0;padding:32px 16px;font-family:-apple-system,Segoe UI,Roboto,sans-serif">' +
      '<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,0.08)">' +
        '<div style="background:' + BRAND_ACCENT + ';padding:28px 32px;text-align:center">' +
          '<div style="font-size:40px;line-height:1">' + opts.emoji + '</div>' +
          '<div style="color:#0b0c10;font-weight:800;font-size:22px;margin-top:6px;letter-spacing:-0.01em">' + opts.headline + '</div>' +
        '</div>' +
        '<div style="padding:28px 32px;color:' + BRAND_DARK + '">' +
          opts.body +
          (opts.ctaText ?
            '<div style="text-align:center;margin-top:28px">' +
              '<a href="' + opts.ctaUrl + '" style="display:inline-block;background:' + BRAND_ACCENT + ';color:#0b0c10;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:100px;font-size:15px">' + opts.ctaText + '</a>' +
            '</div>'
            : '') +
        '</div>' +
        '<div style="padding:16px 32px;text-align:center;color:#9aa;font-size:12px">— The Logek team</div>' +
      '</div>' +
    '</div>'
  );
}

// Best-effort — a failed send must never block the waitlist signup itself.
function sendConfirmationEmail_(email) {
  try {
    MailApp.sendEmail({
      to: email,
      subject: "You're on the Logek waitlist 🎉",
      htmlBody: emailShell_({
        emoji: '📬',
        headline: "You're on the list!",
        body:
          '<p style="margin:0 0 12px;line-height:1.6">Thanks for signing up for Logek — a vocabulary app built around words worth keeping.</p>' +
          '<p style="margin:0;line-height:1.6">We\'ll email you the moment early access opens. No spam before then.</p>',
      }),
    });
  } catch (err) {
    console.error('Confirmation email failed: ' + err.message);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const body = JSON.parse(e.postData.contents);
    const email = String(body.email || '').trim().toLowerCase();
    const source = String(body.source || 'landing').slice(0, 100);

    if (!isValidEmail_(email)) {
      return jsonResponse_({ success: false, message: 'Invalid email address.' });
    }

    const sheet = getSheet_();
    const numDataRows = sheet.getLastRow() - 1;
    const existing = numDataRows > 0 ? sheet.getRange(2, 1, numDataRows, 1).getValues() : [];
    const isDuplicate = existing.some(row => String(row[0]).toLowerCase() === email);

    if (isDuplicate) {
      return jsonResponse_({
        success: true,
        isDuplicate: true,
        message: "You're already on the waitlist! We'll reach out soon.",
      });
    }

    sheet.appendRow([email, new Date(), source]);
    sendConfirmationEmail_(email);

    return jsonResponse_({
      success: true,
      isDuplicate: false,
      message: "You're on the list! We'll notify you when Logek launches.",
    });
  } catch (err) {
    return jsonResponse_({ success: false, message: 'Server error: ' + err.message });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return jsonResponse_({ success: false, message: 'POST only.' });
}

// ============================================================
// LAUNCH ANNOUNCEMENT — run once manually when ready to announce.
// A/B tests two subject lines (alternating by row), tagged with UTM
// params on the CTA link so Google Analytics can attribute which
// variant drove more visits.
// ============================================================
const LAUNCH_VARIANTS = [
  { subject: 'Logek is live! 🎉', emoji: '🚀', headline: 'Logek is live!' },
  { subject: 'Your vocabulary app has arrived 📚', emoji: '📚', headline: "It's here." },
];

function launchBodyHtml_() {
  return (
    '<p style="margin:0 0 12px;line-height:1.6">The wait is over — Logek is officially live. Adaptive vocabulary training, spaced repetition, and a word bank of thousands, ready whenever you are.</p>' +
    '<p style="margin:0;line-height:1.6">Jump in and see where your vocabulary score lands.</p>'
  );
}

function sendLaunchAnnouncement() {
  const liveUrl = config_('LIVE_URL');
  if (!liveUrl) throw new Error('Set the LIVE_URL script property first.');

  const sheet = getSheet_();
  const numDataRows = sheet.getLastRow() - 1;
  if (numDataRows <= 0) return;

  // Backfill Sent/Variant header columns if this sheet predates them.
  if (sheet.getRange(1, 4).getValue() !== 'Sent') sheet.getRange(1, 4).setValue('Sent');
  if (sheet.getRange(1, 5).getValue() !== 'Variant') sheet.getRange(1, 5).setValue('Variant');

  const rows = sheet.getRange(2, 1, numDataRows, 5).getValues();
  let sentCount = 0;

  rows.forEach((row, i) => {
    const [email, , , sent] = row;
    if (!email || sent) return;

    const variantIndex = i % LAUNCH_VARIANTS.length;
    const variant = LAUNCH_VARIANTS[variantIndex];
    const variantLabel = variantIndex === 0 ? 'A' : 'B';
    const ctaUrl = liveUrl +
      (liveUrl.indexOf('?') >= 0 ? '&' : '?') +
      'utm_source=waitlist_email&utm_campaign=launch&utm_content=variant_' + variantLabel;

    try {
      MailApp.sendEmail({
        to: String(email),
        subject: variant.subject,
        htmlBody: emailShell_({
          emoji: variant.emoji,
          headline: variant.headline,
          body: launchBodyHtml_(),
          ctaText: 'Start learning →',
          ctaUrl: ctaUrl,
        }),
      });
      sheet.getRange(2 + i, 4).setValue(true);
      sheet.getRange(2 + i, 5).setValue(variantLabel);
      sentCount++;
    } catch (err) {
      console.error('Launch email failed for ' + email + ': ' + err.message);
    }
  });

  console.log('Launch announcement sent to ' + sentCount + ' addresses.');
}

// ============================================================
// PRACTICE REMINDERS — daily time-driven trigger. Reads registered app
// users straight from Firestore (not the waitlist sheet) using the
// script owner's own OAuth identity — no service-account key needed,
// since the script owner already has access to the Firebase project.
// ============================================================
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function firestoreBaseUrl_() {
  const projectId = config_('FIREBASE_PROJECT_ID');
  if (!projectId) throw new Error('Set the FIREBASE_PROJECT_ID script property first.');
  return 'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)/documents';
}

function firestoreFetch_(path, options) {
  const url = firestoreBaseUrl_() + path;
  const token = ScriptApp.getOAuthToken();
  const opts = Object.assign({
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true,
  }, options || {});
  const res = UrlFetchApp.fetch(url, opts);
  if (res.getResponseCode() >= 300) {
    throw new Error('Firestore request failed (' + res.getResponseCode() + '): ' + res.getContentText());
  }
  return JSON.parse(res.getContentText());
}

function fieldValue_(fields, name) {
  const f = fields && fields[name];
  if (!f) return undefined;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return Number(f.doubleValue);
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  return undefined;
}

// Users inactive 1–7 days, who haven't already been reminded today.
function getUsersToRemind_() {
  const now = Date.now();
  const cutoff1Day = now - ONE_DAY_MS;
  const cutoff7Days = now - 7 * ONE_DAY_MS;
  const todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');

  const query = {
    structuredQuery: {
      from: [{ collectionId: 'users' }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'lastActiveAt' },
          op: 'LESS_THAN',
          value: { integerValue: String(cutoff1Day) },
        },
      },
      limit: 1000,
    },
  };

  const results = firestoreFetch_(':runQuery', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(query),
  });

  const users = [];
  (results || []).forEach(r => {
    if (!r.document) return;
    const fields = r.document.fields || {};
    const lastActiveAt = fieldValue_(fields, 'lastActiveAt');
    const email = fieldValue_(fields, 'email');
    const lastReminderAt = fieldValue_(fields, 'lastReminderAt');
    if (!email || !lastActiveAt) return;
    if (lastActiveAt < cutoff7Days) return; // inactive over a week — stop nagging
    if (lastReminderAt) {
      const remindedStr = Utilities.formatDate(new Date(lastReminderAt), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      if (remindedStr === todayStr) return; // already reminded today
    }
    const uid = r.document.name.split('/').pop();
    users.push({
      uid: uid,
      email: email,
      displayName: fieldValue_(fields, 'displayName') || 'there',
      dailyStreak: fieldValue_(fields, 'dailyStreak') || 0,
    });
  });
  return users;
}

function markReminded_(uid) {
  firestoreFetch_('/users/' + uid + '?updateMask.fieldPaths=lastReminderAt', {
    method: 'patch',
    contentType: 'application/json',
    payload: JSON.stringify({ fields: { lastReminderAt: { integerValue: String(Date.now()) } } }),
  });
}

function reminderBodyHtml_(user) {
  const liveUrl = config_('LIVE_URL');
  const firstName = String(user.displayName).split(' ')[0];
  if (user.dailyStreak > 0) {
    return (
      '<p style="margin:0 0 12px;line-height:1.6">Hey ' + firstName + ' — your <strong>' + user.dailyStreak + '-day streak</strong> is waiting on you!</p>' +
      '<p style="margin:0;line-height:1.6">A couple of minutes today keeps it alive. Don\'t let it slip. 🔥</p>'
    );
  }
  return (
    '<p style="margin:0 0 12px;line-height:1.6">Hey ' + firstName + ' — it\'s been a day since your last Logek session.</p>' +
    '<p style="margin:0;line-height:1.6">A few words a day is all it takes to build a serious vocabulary. Come pick up where you left off.</p>'
  );
}

function sendPracticeReminders() {
  const liveUrl = config_('LIVE_URL');
  if (!liveUrl) throw new Error('Set the LIVE_URL script property first.');

  const users = getUsersToRemind_();
  let sentCount = 0;

  users.forEach(user => {
    try {
      MailApp.sendEmail({
        to: user.email,
        subject: user.dailyStreak > 0 ? `🔥 Don't lose your ${user.dailyStreak}-day streak!` : '📖 Time for a quick Logek session?',
        htmlBody: emailShell_({
          emoji: user.dailyStreak > 0 ? '🔥' : '👋',
          headline: user.dailyStreak > 0 ? 'Your streak needs you' : 'We miss you already',
          body: reminderBodyHtml_(user),
          ctaText: 'Practice now →',
          ctaUrl: liveUrl + (liveUrl.indexOf('?') >= 0 ? '&' : '?') + 'utm_source=reminder_email&utm_campaign=daily_reminder',
        }),
      });
      markReminded_(user.uid);
      sentCount++;
    } catch (err) {
      console.error('Reminder email failed for ' + user.email + ': ' + err.message);
    }
  });

  console.log('Practice reminders sent to ' + sentCount + ' users.');
}
