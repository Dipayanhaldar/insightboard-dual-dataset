import nodemailer from 'nodemailer';

let customTestTransport = null;

/**
 * Allows automated server-side test runners to capture outbound emails in memory
 * without ever exposing reset tokens over HTTP responses.
 */
export function setPasswordResetMailerForTests(transportFn) {
  customTestTransport = typeof transportFn === 'function' ? transportFn : null;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildPasswordResetEmailContent({ to, resetUrl, expiresMinutes = 15 }) {
  const safeUrl = escapeHtml(resetUrl);
  const safeEmail = escapeHtml(to);
  const subject = 'Reset your InsightBoard VDB password';

  const text = [
    'InsightBoard VDB — Password Reset Request',
    '',
    `We received a request to reset the password for ${to}.`,
    '',
    `Reset your password using this link (expires in ${expiresMinutes} minutes):`,
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email.'
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#F0F2E5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#233D2E;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#FAF8EE;border:1px solid #CBD7C6;border-radius:14px;padding:28px;">
      <tr>
        <td>
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#566858;">INSIGHTBOARD VDB · ACCOUNT SECURITY</p>
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#233D2E;">Reset your password</h1>
          <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#566858;">
            We received a request to reset the password for <strong>${safeEmail}</strong>.
            Click the button below to choose a new password. This link expires in ${expiresMinutes} minutes and can only be used once.
          </p>
          <p style="margin:0 0 20px;">
            <a href="${safeUrl}" style="display:inline-block;padding:11px 20px;border-radius:10px;background:#28754E;color:#FAF8EE;text-decoration:none;font-weight:600;font-size:14px;">Set New Password</a>
          </p>
          <p style="margin:0 0 12px;font-size:12px;line-height:1.5;color:#566858;word-break:break-all;">
            Or copy and paste this link into your browser:<br />
            <a href="${safeUrl}" style="color:#28754E;">${safeUrl}</a>
          </p>
          <p style="margin:18px 0 0;font-size:12px;color:#566858;">
            If you did not request this reset, no changes have been made to your account.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export function isOutboundMailerConfigured() {
  return Boolean(
    customTestTransport ||
    process.env.RESEND_API_KEY ||
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
  );
}

export async function sendPasswordResetEmail({ to, resetUrl, expiresMinutes = 15 }) {
  const from = (process.env.MAIL_FROM || process.env.SMTP_USER || 'InsightBoard VDB <no-reply@insightboard.local>').trim();
  const { subject, text, html } = buildPasswordResetEmailContent({ to, resetUrl, expiresMinutes });

  if (customTestTransport) {
    await customTestTransport({ from, to, subject, text, html, resetUrl });
    return { delivered: true, provider: 'test-capture' };
  }

  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
        text
      })
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Resend email delivery failed (HTTP ${response.status}): ${errText.slice(0, 160)}`);
    }
    return { delivered: true, provider: 'resend' };
  }

  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });
    await transporter.sendMail({ from, to, subject, text, html });
    return { delivered: true, provider: 'smtp' };
  }

  // No external mailer configured: stay silent on token contents to prevent secret leakage in logs.
  console.warn('[Auth Mailer] Outbound email provider is not configured (set RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS).');
  return { delivered: false, provider: 'unconfigured' };
}
