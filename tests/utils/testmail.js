/**
 * Server/test-runner-only Testmail.app JSON API helper.
 * Reads credentials strictly from process.env.TESTMAIL_API_KEY and process.env.TESTMAIL_NAMESPACE.
 * Never import this module into frontend/client bundles.
 */

const TESTMAIL_API_ENDPOINT = 'https://api.testmail.app/api/json';

function assertServerRuntime() {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    throw new Error('tests/utils/testmail.js is strictly server-only and cannot be used in browser code.');
  }
}

export function normalizeNamespace(rawNamespace) {
  const cleaned = String(rawNamespace || '').trim().toLowerCase();
  if (!cleaned) return '';
  const withoutDomain = cleaned.replace(/@inbox\.testmail\.app$/i, '').split('@')[0];
  return withoutDomain.split('.')[0].replace(/[^a-z0-9_-]/g, '');
}

export function getTestmailConfig() {
  assertServerRuntime();
  const apiKey = (process.env.TESTMAIL_API_KEY || '').trim();
  const namespace = normalizeNamespace(process.env.TESTMAIL_NAMESPACE);
  return { apiKey, namespace };
}

export function hasTestmailCredentials() {
  const { apiKey, namespace } = getTestmailConfig();
  return Boolean(apiKey && namespace);
}

/**
 * Generates a dynamic, collision-free testmail.app inbox address:
 * ${namespace}.reset-${timestamp}@inbox.testmail.app
 */
export function generateDynamicTestEmail({
  namespace = process.env.TESTMAIL_NAMESPACE,
  prefix = 'reset',
  timestamp = Date.now()
} = {}) {
  assertServerRuntime();
  const cleanNamespace = normalizeNamespace(namespace);
  if (!cleanNamespace) {
    throw new Error('TESTMAIL_NAMESPACE is required to generate a testmail.app address.');
  }
  const safePrefix = String(prefix || 'reset').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'reset';
  const ts = Number.isFinite(Number(timestamp)) ? Math.floor(Number(timestamp)) : Date.now();
  const tag = `${safePrefix}-${ts}`;
  return {
    email: `${cleanNamespace}.${tag}@inbox.testmail.app`,
    tag,
    namespace: cleanNamespace,
    timestamp: ts
  };
}

/**
 * Builds the Testmail.app JSON API polling URL with livequery=true and timestamp_from.
 */
export function buildTestmailApiUrl({
  apiKey,
  namespace,
  tag,
  timestampFrom,
  livequery = true,
  limit = 10
}) {
  assertServerRuntime();
  const url = new URL(TESTMAIL_API_ENDPOINT);
  url.searchParams.set('apikey', String(apiKey || '').trim());
  url.searchParams.set('namespace', String(namespace || '').trim());
  if (tag) url.searchParams.set('tag', String(tag).trim());
  if (timestampFrom !== undefined && timestampFrom !== null) {
    url.searchParams.set('timestamp_from', String(Math.floor(Number(timestampFrom))));
  }
  if (livequery) url.searchParams.set('livequery', 'true');
  if (limit) url.searchParams.set('limit', String(limit));
  return url.toString();
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replaceAll('&amp;', '&')
    .replaceAll('&#38;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

/**
 * Extracts a password reset link and/or token from an email's HTML or plain-text body.
 */
export function extractResetLinkFromEmail({ html = '', text = '' } = {}) {
  const candidates = [];

  if (typeof html === 'string' && html) {
    const hrefRegex = /href\s*=\s*["']([^"']+)["']/gi;
    let match;
    while ((match = hrefRegex.exec(html)) !== null) {
      candidates.push(decodeHtmlEntities(match[1]));
    }
  }

  const combinedText = `${decodeHtmlEntities(html)}\n${String(text || '')}`;
  const urlRegex = /https?:\/\/[^\s"'<>)]+/gi;
  let urlMatch;
  while ((urlMatch = urlRegex.exec(combinedText)) !== null) {
    candidates.push(decodeHtmlEntities(urlMatch[0]).replace(/[.,;!?]+$/, ''));
  }

  const prioritized = candidates.find(candidate =>
    /reset[-_]?password|reset_token=|token=[a-f0-9]{32,}/i.test(candidate)
  ) || candidates.find(candidate => /[?&](token|reset_token|code)=/i.test(candidate)) || '';

  let token = '';
  if (prioritized) {
    try {
      const parsed = new URL(prioritized);
      token = parsed.searchParams.get('token')
        || parsed.searchParams.get('reset_token')
        || parsed.searchParams.get('code')
        || '';
    } catch {
      const tokenMatch = prioritized.match(/[?&](?:token|reset_token|code)=([A-Za-z0-9._-]+)/i);
      if (tokenMatch) token = tokenMatch[1];
    }
  }

  if (!token) {
    const rawTokenMatch = combinedText.match(/\b(?:token|reset_token)[:=\s]+([a-f0-9]{64})\b/i);
    if (rawTokenMatch) token = rawTokenMatch[1];
  }

  return {
    resetLink: prioritized || null,
    token: token || null
  };
}

/**
 * Polls the Testmail.app JSON API with livequery=true and timestamp_from until the
 * password reset email arrives, then extracts and returns the reset link and token.
 */
export async function waitForPasswordResetEmail({
  tag,
  timestampFrom = Date.now() - 5000,
  apiKey = process.env.TESTMAIL_API_KEY,
  namespace = process.env.TESTMAIL_NAMESPACE,
  timeoutMs = 45000,
  pollIntervalMs = 2500,
  fetchImpl = fetch
} = {}) {
  assertServerRuntime();
  const cleanApiKey = String(apiKey || '').trim();
  const cleanNamespace = normalizeNamespace(namespace);

  if (!cleanApiKey || !cleanNamespace) {
    throw new Error('Missing TESTMAIL_API_KEY or TESTMAIL_NAMESPACE environment variables.');
  }

  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    const queryUrl = buildTestmailApiUrl({
      apiKey: cleanApiKey,
      namespace: cleanNamespace,
      tag,
      timestampFrom,
      livequery: true
    });

    try {
      const response = await fetchImpl(queryUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });

      if (!response.ok) {
        lastError = new Error(`Testmail API returned HTTP ${response.status}`);
      } else {
        const data = await response.json();
        if (data?.result && data.result !== 'success') {
          lastError = new Error(data.message || 'Testmail API returned non-success result.');
        } else if (Array.isArray(data?.emails) && data.emails.length > 0) {
          for (const mail of data.emails) {
            const { resetLink, token } = extractResetLinkFromEmail({
              html: mail?.html || '',
              text: mail?.text || ''
            });
            if (resetLink || token) {
              return {
                email: mail,
                subject: mail?.subject || '',
                from: mail?.from || '',
                resetLink,
                token
              };
            }
          }
        }
      }
    } catch (error) {
      lastError = error;
    }

    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise(resolve => setTimeout(resolve, Math.min(pollIntervalMs, remaining)));
  }

  throw new Error(
    `Timed out waiting for password reset email via testmail.app (tag="${tag || ''}")` +
    (lastError ? `: ${lastError.message}` : '')
  );
}

/**
 * Verifies live authentication against the Testmail.app JSON API using only
 * TESTMAIL_API_KEY and TESTMAIL_NAMESPACE (no external SMTP secrets required).
 */
export async function verifyTestmailInboxAccess({
  tag = `health-${Date.now()}`,
  timestampFrom = Date.now(),
  apiKey = process.env.TESTMAIL_API_KEY,
  namespace = process.env.TESTMAIL_NAMESPACE,
  fetchImpl = fetch
} = {}) {
  assertServerRuntime();
  const cleanApiKey = String(apiKey || '').trim();
  const cleanNamespace = normalizeNamespace(namespace);
  if (!cleanApiKey || !cleanNamespace) {
    throw new Error('Missing TESTMAIL_API_KEY or TESTMAIL_NAMESPACE environment variables.');
  }

  const queryUrl = buildTestmailApiUrl({
    apiKey: cleanApiKey,
    namespace: cleanNamespace,
    tag,
    timestampFrom,
    livequery: false,
    limit: 1
  });

  const response = await fetchImpl(queryUrl, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) {
    throw new Error(`Testmail API authentication failed (HTTP ${response.status}).`);
  }
  const data = await response.json();
  if (data?.result !== 'success') {
    throw new Error(data?.message || 'Testmail API rejected TESTMAIL_API_KEY or TESTMAIL_NAMESPACE.');
  }
  return {
    ok: true,
    namespace: cleanNamespace,
    count: Array.isArray(data.emails) ? data.emails.length : 0
  };
}
