/**
 * Nexova · Connected Event — saves each registration as a row in this Google Sheet.
 *
 * Setup (once, about 3 minutes):
 *   1. Create a new Google Sheet (sheets.new).
 *   2. In the sheet: Extensions > Apps Script. Delete the sample code,
 *      paste this whole file, and click Save.
 *   3. Deploy > New deployment > gear icon > Web app.
 *        Execute as:      Me
 *        Who has access:  Anyone
 *      Click Deploy and approve the Google permission prompt.
 *   4. Copy the Web app URL (it ends in /exec) into assets/config.js as sheetUrl.
 *
 * To check it: open the Web app URL in a browser. It should show {"ok":true,...}.
 * If you change this code later: Deploy > Manage deployments > Edit > Version: New version.
 */

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Registered at', 'Full name', 'Business name', 'Phone', 'Email',
  'Plan', 'Offer', 'Event', 'Source'
];

function doPost(e) {
  try {
    var row = buildRow_(JSON.parse(e.postData.contents));
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      getSheet_().appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

function doGet() {
  return json_({ ok: true, service: 'Nexova registrations' });
}

function buildRow_(data) {
  var name = clean_(data.full_name, 120);
  var business = clean_(data.business_name, 160);
  var phone = clean_(data.phone, 20);
  var email = clean_(data.email, 254).toLowerCase();
  var source = clean_(data.source, 40) || 'direct';

  if (name.length < 2) throw new Error('Full name is required');
  if (business.length < 2) throw new Error('Business name is required');
  if (!/^\+[0-9]{8,15}$/.test(phone)) throw new Error('Phone number is not valid');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Email is not valid');

  return [
    new Date(), text_(name), text_(business), text_(phone), text_(email),
    'Scale (RM750/month)', 'Free RM500 ads budget', 'Connected Event', text_(source)
  ];
}

function getSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.getRange('D:D').setNumberFormat('@'); // phone numbers stay as text
  }
  return sheet;
}

function clean_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

// A leading apostrophe makes Sheets keep the value as plain text, so "+6012..."
// is not turned into a number and "=..." typed into the form never runs as a formula.
function text_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json_(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}
