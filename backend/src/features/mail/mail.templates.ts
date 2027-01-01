export const mailTemplates = {
  register: {
    id: 'MAILERSEND_TEMPLATE_REGISTER_OTP',
    title: 'Xác thực đăng ký',
    message: 'Nhập mã dưới đây để hoàn tất đăng ký tài khoản thực tập sinh.',
  },
  login: {
    id: 'MAILERSEND_TEMPLATE_LOGIN_OTP',
    title: 'Xác thực đăng nhập',
    message: 'Nhập mã dưới đây để đăng nhập vào tài khoản của bạn.',
  },
  'forgot-password': {
    id: 'MAILERSEND_TEMPLATE_RECOVERY_OTP',
    title: 'Khôi phục mật khẩu',
    message: 'Nhập mã dưới đây để tiếp tục đặt lại mật khẩu.',
  },
  'register-success': {
    id: 'MAILERSEND_TEMPLATE_REGISTER_SUCCESS',
    title: 'Đăng ký thành công',
    message: 'Tài khoản thực tập sinh của bạn đã sẵn sàng. Bạn có thể đăng nhập bằng email đã đăng ký.',
  },
  'reset-success': {
    id: 'MAILERSEND_TEMPLATE_RESET_SUCCESS',
    title: 'Đặt lại mật khẩu thành công',
    message: 'Mật khẩu đã được thay đổi. Tất cả phiên cũ đã kết thúc. Vui lòng đăng nhập lại bằng mật khẩu mới.',
  },
  'change-password-success': {
    id: 'MAILERSEND_TEMPLATE_CHANGE_PASSWORD_SUCCESS',
    title: 'Đổi mật khẩu thành công',
    message: 'Bạn vừa đổi mật khẩu trong hồ sơ cá nhân. Các phiên đăng nhập khác đã kết thúc.',
  },
  'new-login': {
    id: 'MAILERSEND_TEMPLATE_NEW_LOGIN',
    title: 'Có lượt đăng nhập mới',
    message: 'Tài khoản của bạn vừa đăng nhập thành công trên một phiên mới.',
  },
}

export type MailTemplate = keyof typeof mailTemplates
export type MailData = { code: string; minutes: number } | { fullName: string }

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

export function renderMail(template: MailTemplate, data: MailData, origin?: string) {
  const { title, message } = mailTemplates[template]
  const greeting = 'fullName' in data ? `Xin chào ${data.fullName},` : 'Xin chào,'
  const code = 'code' in data ? data.code : ''
  const note = 'code' in data
    ? `Mã có hiệu lực trong ${data.minutes} phút và chỉ dùng một lần. Không chia sẻ mã này với bất kỳ ai. Nếu bạn không yêu cầu mã, hãy bỏ qua email này.`
    : 'Nếu bạn không thực hiện thao tác này, hãy liên hệ quản trị viên để được hỗ trợ.'
  const logo = origin && /^https?:\/\//.test(origin)
    ? `<img src="${escapeHtml(origin)}/images/Sub_Edunera_Logo_512.png" width="36" height="36" alt="" style="vertical-align:middle"> `
    : ''
  const text = ['Edunera', title, greeting, message, code, note].filter(Boolean).join('\n\n')
  const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f1f5f9;color:#0f172a;font:16px/1.55 Arial,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
        style="max-width:540px;background:#fff;border-top:4px solid #0099ff;border-radius:10px">
        <tr><td style="padding:24px;overflow-wrap:anywhere">
          <strong style="font-size:22px;color:#0077c8">${logo}Edunera</strong>
          <h1 style="font-size:22px;margin:24px 0 12px">${title}</h1>
          <p>${escapeHtml(greeting)}</p><p>${message}</p>
          ${code ? `<p style="padding:14px 0;text-align:center;background:#eff8ff;color:#075985;font:bold 28px monospace;letter-spacing:5px;border-radius:8px">${escapeHtml(code)}</p>` : ''}
          <p style="font-size:14px;color:#475569">${note}</p>
          <p style="margin:24px 0 0;border-top:1px solid #e2e8f0;padding-top:14px;color:#475569;font-size:13px">Edunera · Hệ thống quản lý thực tập</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
  return { html, text }
}
