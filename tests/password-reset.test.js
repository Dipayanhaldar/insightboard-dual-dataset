import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../server/index.js';
import {
  setPasswordResetMailerForTests,
  isOutboundMailerConfigured
} from '../server/mailer.js';
import {
  generateDynamicTestEmail,
  buildTestmailApiUrl,
  extractResetLinkFromEmail,
  waitForPasswordResetEmail,
  verifyTestmailInboxAccess,
  hasTestmailCredentials
} from './utils/testmail.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`
      });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(() => resolve()));
}

test('testmail helper generates dynamic reset addresses and builds livequery API URLs', () => {
  const ts = 1764300000000;
  const generated = generateDynamicTestEmail({
    namespace: 'DemoNS',
    prefix: 'reset',
    timestamp: ts
  });
  assert.equal(generated.email, 'demons.reset-1764300000000@inbox.testmail.app');
  assert.equal(generated.tag, 'reset-1764300000000');

  const url = new URL(buildTestmailApiUrl({
    apiKey: 'placeholder-key',
    namespace: 'demons',
    tag: generated.tag,
    timestampFrom: ts - 1000,
    livequery: true
  }));
  assert.equal(url.origin + url.pathname, 'https://api.testmail.app/api/json');
  assert.equal(url.searchParams.get('livequery'), 'true');
  assert.equal(url.searchParams.get('timestamp_from'), String(ts - 1000));
  assert.equal(url.searchParams.get('tag'), generated.tag);
});

test('testmail helper parses HTML and plain-text email bodies to extract password reset link and token', () => {
  const sampleToken = 'a'.repeat(64);
  const html = `<p>Reset here: <a href="https://insightboard.example/reset-password?token=${sampleToken}&amp;utm=mail">Reset</a></p>`;
  const parsedHtml = extractResetLinkFromEmail({ html, text: '' });
  assert.equal(parsedHtml.token, sampleToken);
  assert.ok(parsedHtml.resetLink.includes(`/reset-password?token=${sampleToken}`));

  const text = `Open https://insightboard.example/reset-password?token=${sampleToken} to continue.`;
  const parsedText = extractResetLinkFromEmail({ html: '', text });
  assert.equal(parsedText.token, sampleToken);
});

test('waitForPasswordResetEmail polls testmail JSON response and returns extracted reset link and token', async () => {
  const expectedToken = 'b'.repeat(64);
  let calls = 0;
  const stubFetch = async (url) => {
    calls++;
    assert.ok(String(url).includes('livequery=true'));
    assert.ok(String(url).includes('timestamp_from='));
    if (calls === 1) {
      return { ok: true, json: async () => ({ result: 'success', emails: [] }) };
    }
    return {
      ok: true,
      json: async () => ({
        result: 'success',
        emails: [
          {
            subject: 'Reset your InsightBoard VDB password',
            from: 'no-reply@insightboard.local',
            html: `<a href="http://127.0.0.1:3000/reset-password?token=${expectedToken}">Set New Password</a>`,
            text: `http://127.0.0.1:3000/reset-password?token=${expectedToken}`
          }
        ]
      })
    };
  };

  const result = await waitForPasswordResetEmail({
    tag: 'reset-12345',
    timestampFrom: Date.now() - 2000,
    apiKey: 'unit-test-key',
    namespace: 'unit-ns',
    pollIntervalMs: 10,
    timeoutMs: 2000,
    fetchImpl: stubFetch
  });

  assert.equal(calls, 2);
  assert.equal(result.token, expectedToken);
  assert.equal(result.resetLink, `http://127.0.0.1:3000/reset-password?token=${expectedToken}`);
});

test('end-to-end password reset flow: forgot-password -> email extraction -> verify -> reset -> new login succeeds', async () => {
  const { server, baseUrl } = await startTestServer();
  const capturedEmails = [];
  setPasswordResetMailerForTests(async (mail) => {
    capturedEmails.push(mail);
  });

  try {
    const dynamic = generateDynamicTestEmail({
      namespace: process.env.TESTMAIL_NAMESPACE || 'localqa',
      prefix: 'reset'
    });
    const oldPassword = 'InitialPassword!2026';
    const newPassword = 'UpdatedSecurePass!2026';

    // 1. Register user with dynamic testmail.app style address
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email, password: oldPassword })
    });
    assert.equal(regRes.status, 201);

    // 2. Trigger forgot-password flow
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email })
    });
    assert.equal(forgotRes.status, 200);
    const forgotJson = await forgotRes.json();
    assert.equal(forgotJson.ok, true);
    // Security check: reset token must NEVER be leaked in the HTTP response body
    assert.equal(forgotJson.token, undefined);
    assert.equal(forgotJson.resetUrl, undefined);

    // 3. Extract reset link & token from the delivered email body
    assert.equal(capturedEmails.length, 1);
    const { resetLink, token } = extractResetLinkFromEmail({
      html: capturedEmails[0].html,
      text: capturedEmails[0].text
    });
    assert.ok(resetLink, 'Reset link should be present in email');
    assert.match(token, /^[a-f0-9]{64}$/);

    // 4. Verify reset token endpoint
    const verifyRes = await fetch(`${baseUrl}/api/auth/reset-password/verify?token=${encodeURIComponent(token)}`);
    assert.equal(verifyRes.status, 200);
    const verifyJson = await verifyRes.json();
    assert.equal(verifyJson.valid, true);

    // 5. Submit new password
    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword })
    });
    assert.equal(resetRes.status, 200);

    // 6. Single-use enforcement: reusing the same reset token must fail
    const reuseRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: 'AnotherPassword!2026' })
    });
    assert.equal(reuseRes.status, 400);

    // 7. Old password must no longer work
    const oldLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email, password: oldPassword })
    });
    assert.equal(oldLoginRes.status, 401);

    // 8. New password must log in cleanly and authenticate /api/auth/me
    const newLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email, password: newPassword })
    });
    assert.equal(newLoginRes.status, 200);
    const newLoginJson = await newLoginRes.json();
    assert.ok(newLoginJson.token);
    assert.equal(newLoginJson.user.email, dynamic.email);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${newLoginJson.token}` }
    });
    assert.equal(meRes.status, 200);
  } finally {
    setPasswordResetMailerForTests(null);
    await closeServer(server);
  }
});

test('live testmail.app API authentication & inbox query (uses ONLY TESTMAIL_API_KEY and TESTMAIL_NAMESPACE)', async (t) => {
  if (!hasTestmailCredentials()) {
    t.skip('Skipping live testmail.app API check because TESTMAIL_API_KEY or TESTMAIL_NAMESPACE is not set.');
    return;
  }
  const dynamic = generateDynamicTestEmail({ prefix: 'reset' });
  const status = await verifyTestmailInboxAccess({
    tag: dynamic.tag,
    timestampFrom: Date.now() - 2000
  });
  assert.equal(status.ok, true);
  assert.equal(status.namespace, dynamic.namespace);
});

test('live testmail.app E2E external delivery poll (optional: also requires RESEND_API_KEY or SMTP_* env vars)', async (t) => {
  setPasswordResetMailerForTests(null);
  if (!hasTestmailCredentials() || !isOutboundMailerConfigured()) {
    t.skip('Skipping optional external SMTP/Resend delivery because no outbound mailer env vars are configured.');
    return;
  }

  const { server, baseUrl } = await startTestServer();
  try {
    const startedAt = Date.now() - 2000;
    const dynamic = generateDynamicTestEmail({ prefix: 'reset' });
    const initialPassword = `InitialLive!${Date.now()}`;
    const updatedPassword = `UpdatedLive!${Date.now()}`;

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email, password: initialPassword })
    });
    assert.equal(regRes.status, 201);

    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email })
    });
    assert.equal(forgotRes.status, 200);

    const mailResult = await waitForPasswordResetEmail({
      tag: dynamic.tag,
      timestampFrom: startedAt,
      timeoutMs: 60000
    });
    assert.ok(mailResult.token, 'Expected password reset token from live testmail.app email');

    const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: mailResult.token, newPassword: updatedPassword })
    });
    assert.equal(resetRes.status, 200);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dynamic.email, password: updatedPassword })
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    assert.ok(loginJson.token);
  } finally {
    await closeServer(server);
  }
});
