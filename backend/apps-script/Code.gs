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
