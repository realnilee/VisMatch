import nodemailer from "nodemailer";

function getTransporter() {
  if (!process.env.SMTP_PASS) {
    return null; // handled per-function below
  }
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST ?? "mail.hosting.reg.ru",
    port:   Number(process.env.SMTP_PORT ?? 465),
    secure: Number(process.env.SMTP_PORT ?? 465) === 465,
    auth: {
      user: process.env.SMTP_USER ?? "info@vismatch.ru",
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 8000,
    greetingTimeout:   5000,
  });
}

const transporter = getTransporter();

const FROM    = process.env.SMTP_FROM   ?? "VisMatch <info@vismatch.ru>";
const BASE_URL = process.env.NEXTAUTH_URL ?? "https://vismatch.ru";

// ── Shared email shell ────────────────────────────────────────────────────────

function emailShell(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#0A0A14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A14;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#13131F;border-radius:24px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
              <span style="font-size:22px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
                Vis<span style="background:linear-gradient(135deg,#D946EF,#8B5CF6);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">Match</span>
              </span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              ${body}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px 28px;border-top:1px solid rgba(255,255,255,0.06);">
              <p style="margin:0;font-size:12px;color:#4B4B6A;line-height:1.6;">
                Это письмо отправлено автоматически сервисом VisMatch (18+).<br>
                Если вы не ожидали этого письма — просто проигнорируйте его.<br>
                <a href="${BASE_URL}" style="color:#8B5CF6;text-decoration:none;">vismatch.ru</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function ctaButton(text: string, url: string, gradient = "linear-gradient(135deg,#D946EF,#8B5CF6)"): string {
  return `<a href="${url}" style="display:inline-block;padding:14px 32px;border-radius:14px;background:${gradient};color:#fff;font-weight:700;font-size:15px;text-decoration:none;letter-spacing:-0.2px;margin:20px 0 8px;">${text}</a>`;
}

// ── sendVerificationEmail ─────────────────────────────────────────────────────

export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const url = `${BASE_URL}/api/auth/verify-email?token=${token}`;
  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[email] SMTP_PASS not set — verification email suppressed (dev mode)");
      return;
    }
    throw new Error("SMTP_PASS не настроен");
  }
  const body = `
    <h2 style="margin:0 0 8px;font-size:24px;font-weight:800;color:#fff;letter-spacing:-0.5px;">Подтвердите email</h2>
    <p style="margin:0 0 24px;font-size:15px;color:#9CA3AF;line-height:1.6;">
      Нажмите кнопку ниже, чтобы подтвердить вашу почту и получить доступ ко всем функциям VisMatch.
    </p>
    <div>${ctaButton("Подтвердить email", url)}</div>
    <p style="margin:20px 0 0;font-size:13px;color:#4B4B6A;">
      Ссылка действительна <strong style="color:#6B7280;">24 часа</strong>.
      Если кнопка не работает, скопируйте и вставьте ссылку в браузер:<br>
      <span style="color:#8B5CF6;word-break:break-all;">${url}</span>
    </p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: "Подтвердите email — VisMatch",
    html:    emailShell("Подтвердите email — VisMatch", body),
  });
}

// ── sendPasswordResetEmail ────────────────────────────────────────────────────

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const url = `${BASE_URL}/reset-password?token=${token}`;
  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[email] SMTP_PASS not set — password reset email suppressed (dev mode)");
      return;
    }
    throw new Error("SMTP_PASS не настроен");
  }
  const body = `
    <h2 style="margin:0 0 8px;font-size:24px;font-weight:800;color:#fff;letter-spacing:-0.5px;">Сброс пароля</h2>
    <p style="margin:0 0 24px;font-size:15px;color:#9CA3AF;line-height:1.6;">
      Вы запросили сброс пароля для аккаунта VisMatch. Нажмите кнопку ниже и создайте новый пароль.
    </p>
    <div>${ctaButton("Создать новый пароль", url)}</div>
    <p style="margin:20px 0 0;font-size:13px;color:#4B4B6A;">
      Ссылка действительна <strong style="color:#6B7280;">1 час</strong>.
      Если вы не запрашивали сброс пароля — проигнорируйте это письмо. Ваш пароль не изменится.<br>
      <span style="color:#8B5CF6;word-break:break-all;">${url}</span>
    </p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: "Сброс пароля — VisMatch",
    html:    emailShell("Сброс пароля — VisMatch", body),
  });
}
