# APPS_SCRIPT.md

## Purpose
The Google Sheet is the database. A small Apps Script web app, deployed from the sheet itself,
is the only door into it. The Express backend calls its URL with fetch (POST + JSON).
No Google Cloud project, no service account, no googleapis package.

## One-time Setup
1. Create a Google Sheet named Hospital_AI_Database
2. Extensions -> Apps Script, paste the code below as Code.gs
3. Change SECRET to your own long random string
4. Deploy -> New deployment -> type: Web app
   - Execute as: Me
   - Who has access: Anyone
5. Authorize when asked, copy the Web app URL
6. Put in backend/.env:
   GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
   GOOGLE_SCRIPT_SECRET=<same value as SECRET>
7. After ANY script edit: Deploy -> Manage deployments -> Edit -> New version (URL stays the same)

## Request Contract (POST, JSON body, always includes "secret" and "tab")
{ "secret", "action": "ensureHeaders", "tab", "headers": [...] }
{ "secret", "action": "list", "tab" }                         -> { ok, rows: [ {col: value} ] }
{ "secret", "action": "append", "tab", "row": {...} }
{ "secret", "action": "appendUnique", "tab", "row": {...}, "match": {...} }  -> { ok:false, error:"CONFLICT" } if a row matches
{ "secret", "action": "update", "tab", "idColumn", "id", "patch": {...} }
All responses: { ok: true, ... } or { ok: false, error: "UNAUTHORIZED | NOT_FOUND | CONFLICT | UNKNOWN_ACTION" }
All values come back as strings. Parse numbers in the backend.

## Code.gs
```javascript
const SECRET = 'CHANGE_THIS_LONG_RANDOM_STRING';

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.secret !== SECRET) return out({ ok: false, error: 'UNAUTHORIZED' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // one request at a time
  try {
    const ss = SpreadsheetApp.getActive();
    let sheet = ss.getSheetByName(body.tab);
    if (!sheet) sheet = ss.insertSheet(body.tab);

    if (body.action === 'ensureHeaders') {
      if (sheet.getLastRow() === 0) sheet.appendRow(body.headers);
      // plain text format so dates, times and phone numbers are never auto-converted
      sheet.getRange(1, 1, sheet.getMaxRows(), body.headers.length).setNumberFormat('@');
      return out({ ok: true });
    }

    const values = sheet.getDataRange().getValues();
    const headers = values[0] || [];

    if (body.action === 'list') {
      const rows = values.slice(1).map(r =>
        Object.fromEntries(headers.map((h, i) => [h, String(r[i])])));
      return out({ ok: true, rows: rows });
    }

    if (body.action === 'append') {
      sheet.appendRow(headers.map(h => (body.row[h] === undefined ? '' : String(body.row[h]))));
      return out({ ok: true });
    }

    if (body.action === 'appendUnique') {
      const dup = values.slice(1).some(r =>
        Object.keys(body.match).every(k => String(r[headers.indexOf(k)]) === String(body.match[k])));
      if (dup) return out({ ok: false, error: 'CONFLICT' });
      sheet.appendRow(headers.map(h => (body.row[h] === undefined ? '' : String(body.row[h]))));
      return out({ ok: true });
    }

    if (body.action === 'update') {
      const idx = headers.indexOf(body.idColumn);
      for (let i = 1; i < values.length; i++) {
        if (String(values[i][idx]) === String(body.id)) {
          headers.forEach((h, c) => {
            if (h in body.patch) sheet.getRange(i + 1, c + 1).setValue(String(body.patch[h]));
          });
          return out({ ok: true });
        }
      }
      return out({ ok: false, error: 'NOT_FOUND' });
    }

    return out({ ok: false, error: 'UNKNOWN_ACTION' });
  } finally {
    lock.releaseLock();
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
```

## Rules
- The web app URL is public; the secret is the only protection. Never expose either to the frontend.
- Only backend/src/database/sheetsClient.js may call the script
- Booking an appointment MUST use appendUnique with match { doctor_id, date, time, status: "BOOKED" }
- Never delete rows; cancel = update status
- Do not change the script without approval
