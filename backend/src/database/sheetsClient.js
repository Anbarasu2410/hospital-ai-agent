const DEFAULT_TIMEOUT_MS = 25000;

export class SheetsError extends Error {
  constructor(code, message, statusCode = 502) {
    super(message);
    this.name = 'SheetsError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const ERROR_STATUS_MAP = {
  UNAUTHORIZED: 500,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNKNOWN_ACTION: 400,
};

function getScriptConfig() {
  const url = process.env.GOOGLE_SCRIPT_URL?.trim();
  const secret = process.env.GOOGLE_SCRIPT_SECRET?.trim();

  if (!url || url.includes('/XXXX/')) {
    throw new SheetsError(
      'SHEETS_CONFIG_ERROR',
      'GOOGLE_SCRIPT_URL is missing or still set to the placeholder value in backend/.env',
      500
    );
  }

  if (!secret || secret === 'same_value_as_SECRET_in_script') {
    throw new SheetsError(
      'SHEETS_CONFIG_ERROR',
      'GOOGLE_SCRIPT_SECRET is missing or still set to the placeholder value in backend/.env',
      500
    );
  }

  return { url, secret };
}

/**
 * Sends a POST JSON command to the Google Apps Script web app.
 * Uses redirect: 'follow' because Apps Script responds to POST with a 302
 * redirect to a one-time googleusercontent.com URL containing the JSON result.
 */
async function postToAppsScript(payload, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const { url, secret } = getScriptConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ ...payload, secret }),
      redirect: 'follow',
      signal: controller.signal,
    });

    const rawText = await response.text();

    if (!response.ok) {
      throw new SheetsError(
        'SHEETS_HTTP_ERROR',
        `Apps Script request failed with HTTP ${response.status}`,
        502
      );
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new SheetsError(
        'SHEETS_INVALID_RESPONSE',
        'Apps Script returned non-JSON output. Verify the web app is deployed with access "Anyone" and the URL ends in /exec.',
        502
      );
    }

    if (!data || data.ok !== true) {
      const errorCode = data?.error || 'SHEETS_ERROR';
      const statusCode = ERROR_STATUS_MAP[errorCode] || 502;
      throw new SheetsError(
        errorCode,
        `Apps Script error: ${errorCode}`,
        statusCode
      );
    }

    return data;
  } catch (err) {
    if (err instanceof SheetsError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new SheetsError(
        'SHEETS_TIMEOUT',
        `Apps Script request timed out after ${timeoutMs}ms`,
        504
      );
    }
    throw new SheetsError(
      'SHEETS_NETWORK_ERROR',
      `Failed to reach Apps Script: ${err?.message || 'Unknown network error'}`,
      502
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureHeaders(tab, headers) {
  return postToAppsScript({ action: 'ensureHeaders', tab, headers });
}

export async function listRows(tab) {
  const data = await postToAppsScript({ action: 'list', tab });
  return Array.isArray(data.rows) ? data.rows : [];
}

export async function appendRow(tab, row) {
  return postToAppsScript({ action: 'append', tab, row });
}

export async function appendUniqueRow(tab, row, match) {
  return postToAppsScript({ action: 'appendUnique', tab, row, match });
}

export async function updateRow(tab, idColumn, id, patch) {
  return postToAppsScript({ action: 'update', tab, idColumn, id, patch });
}
