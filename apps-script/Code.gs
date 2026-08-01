/**
 * Logek Waitlist — Google Apps Script Web App
 *
 * Bound to a Google Sheet. Receives POSTs from the Logek waitlist page
 * and appends each signup as a row, skipping duplicates.
 *
 * Sheet columns: Email | Timestamp | Source
 *
 * Setup: Extensions > Apps Script on the target Sheet, paste this file
 * as Code.gs, then Deploy > New deployment > Web app
 *   - Execute as: Me
 *   - Who has access: Anyone
 * Copy the resulting /exec URL into VITE_APPS_SCRIPT_URL.
 */

const SHEET_NAME = 'Waitlist';

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Email', 'Timestamp', 'Source']);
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
