const BRAND = 'Pekeling';

function layout(options: { title: string; body: string; ctaLabel: string; ctaUrl: string }) {
  return `<!doctype html>
<html lang="id">
  <body style="margin:0;padding:0;background:#f6f5f2;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:#1c1917;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e7e5e4;">
            <tr>
              <td style="padding-bottom:24px;">
                <span style="font-size:20px;font-weight:700;letter-spacing:-0.02em;">${BRAND}</span>
              </td>
            </tr>
            <tr>
              <td>
                <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;">${options.title}</h1>
                <div style="font-size:15px;line-height:1.65;color:#44403c;">${options.body}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 0;">
                <a href="${options.ctaUrl}" style="display:inline-block;background:#1c1917;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 22px;border-radius:10px;">${options.ctaLabel}</a>
              </td>
            </tr>
            <tr>
              <td style="font-size:13px;line-height:1.6;color:#78716c;border-top:1px solid #e7e5e4;padding-top:20px;">
                Kalau tombol di atas tidak berfungsi, salin tautan ini ke browser Anda:<br />
                <span style="word-break:break-all;color:#44403c;">${options.ctaUrl}</span>
              </td>
            </tr>
          </table>
          <p style="max-width:520px;margin:20px auto 0;font-size:12px;line-height:1.6;color:#a8a29e;text-align:center;">
            Email ini dikirim otomatis oleh ${BRAND}. Abaikan saja kalau Anda tidak merasa memintanya.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function verificationEmail(input: { name: string; url: string }) {
  const title = 'Verifikasi email Anda';
  const body = `<p style="margin:0 0 12px;">Halo ${escapeHtml(input.name)},</p>
    <p style="margin:0;">Klik tombol di bawah untuk memverifikasi email Anda. Tautan ini berlaku selama 24 jam dan hanya bisa dipakai sekali.</p>`;

  return {
    subject: `Verifikasi email ${BRAND}`,
    html: layout({ title, body, ctaLabel: 'Verifikasi email', ctaUrl: input.url }),
    text: `Halo ${input.name},\n\nVerifikasi email Anda dengan membuka tautan berikut (berlaku 24 jam):\n${input.url}\n\nAbaikan email ini kalau Anda tidak merasa mendaftar di ${BRAND}.`,
  };
}

export function passwordResetEmail(input: { name: string; url: string }) {
  const title = 'Atur ulang password';
  const body = `<p style="margin:0 0 12px;">Halo ${escapeHtml(input.name)},</p>
    <p style="margin:0;">Kami menerima permintaan untuk mengatur ulang password akun Anda. Tautan ini berlaku selama 1 jam dan hanya bisa dipakai sekali.</p>
    <p style="margin:12px 0 0;color:#78716c;font-size:14px;">Kalau Anda tidak memintanya, abaikan email ini — password Anda tidak akan berubah.</p>`;

  return {
    subject: `Atur ulang password ${BRAND}`,
    html: layout({ title, body, ctaLabel: 'Atur ulang password', ctaUrl: input.url }),
    text: `Halo ${input.name},\n\nAtur ulang password Anda dengan membuka tautan berikut (berlaku 1 jam):\n${input.url}\n\nKalau Anda tidak memintanya, abaikan email ini.`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
