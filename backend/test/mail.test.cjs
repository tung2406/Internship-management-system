const assert = require('node:assert/strict')
const { randomBytes } = require('node:crypto')
const { test } = require('node:test')
const { ConfigService } = require('@nestjs/config')
const { MailService } = require('../dist/features/mail/mail.service.js')
const { mailTemplates } = require('../dist/features/mail/mail.templates.js')
const { MailerSendProvider } = require('../dist/features/mail/mailersend.provider.js')

const email = 'intern@example.test'
const settings = {
  MAILERSEND_API_KEY: randomBytes(32).toString('hex'),
  MAILERSEND_FROM_EMAIL: 'noreply@example.test',
  MAILERSEND_FROM_NAME: 'Edunera',
  FRONTEND_ORIGIN: 'https://app.example.test',
}

function createMailer(overrides = {}) {
  const config = new ConfigService({ ...settings, ...overrides })
  return new MailService(new MailerSendProvider(config), config)
}

const accepted = () => new Response(null, { status: 202, headers: { 'x-message-id': 'test' } })

test('All six local templates send HTML and text, preserving leading zeros and escaping names', async t => {
  const http = t.mock.method(global, 'fetch', async () => accepted())
  const mail = createMailer()
  assert.equal(Object.keys(mailTemplates).length, 6)
  for (const [template, { title }] of Object.entries(mailTemplates)) {
    const otp = ['register', 'login', 'forgot-password'].includes(template)
    const data = otp ? { code: '012345', minutes: 5 } : { fullName: 'Anh & <Bình>' }
    await mail.send(email, template, data)
    const [url, options] = http.mock.calls.at(-1).arguments
    assert.equal(url, 'https://api.mailersend.com/v1/email')
    assert.equal(options.method, 'POST')
    assert.ok(options.headers.Authorization === 'Bearer ' + settings.MAILERSEND_API_KEY)
    const body = JSON.parse(options.body)
    assert.deepEqual(body.from, { email: settings.MAILERSEND_FROM_EMAIL, name: 'Edunera' })
    assert.deepEqual(body.to, [{ email }])
    assert.equal(body.template_id, undefined)
    assert.ok(body.subject.includes(title))
    assert.match(body.html, /viewport/)
    assert.match(body.html, /Sub_Edunera_Logo_512.png/)
    for (const part of [body.html, body.text]) {
      assert.ok(part.includes(title))
      if (otp) assert.ok(part.includes(data.code) && part.includes('5 phút'))
    }
    if (!otp) {
      assert.ok(body.text.includes(data.fullName))
      assert.ok(body.html.includes('Anh &amp; &lt;Bình&gt;'))
    }
  }
})

test('Each hosted template sends its configured ID and per-recipient personalization', async t => {
  const http = t.mock.method(global, 'fetch', async () => accepted())
  for (const [template, { id }] of Object.entries(mailTemplates)) {
    const mail = createMailer({ [id]: 'template-' + template })
    const data = id.endsWith('_OTP') ? { code: '000123', minutes: 5 } : { fullName: 'Ngọc Anh' }
    await mail.send(email, template, data)
    const body = JSON.parse(http.mock.calls.at(-1).arguments[1].body)
    assert.equal(body.template_id, 'template-' + template)
    assert.deepEqual(body.personalization, [{ email, data }])
    assert.equal(body.html, undefined)
    assert.equal(body.text, undefined)
  }
})

test('Missing configuration, rejected, suppressed, paused and network failures are sanitized', async t => {
  const http = t.mock.method(global, 'fetch', async () => accepted())
  const data = { code: '012345', minutes: 5 }
  function unavailable(error) {
    assert.equal(error.getStatus(), 503)
    assert.equal(error.getResponse().code, 'MAIL_UNAVAILABLE')
    assert.ok(!JSON.stringify(error).includes(settings.MAILERSEND_API_KEY))
    assert.ok(!JSON.stringify(error).includes(data.code))
    return true
  }
  for (const key of ['MAILERSEND_API_KEY', 'MAILERSEND_FROM_EMAIL', 'MAILERSEND_FROM_NAME']) {
    await assert.rejects(createMailer({ [key]: '' }).send(email, 'login', data), unavailable)
  }
  assert.equal(http.mock.callCount(), 0)
  const mail = createMailer()
  for (const failure of [
    async () => new Response('provider error', { status: 422 }),
    async () => new Response(null, { status: 202 }),
    async () => new Response(null, { status: 202, headers: { 'x-message-id': 'id', 'x-send-paused': 'true' } }),
    async () => { throw new Error(settings.MAILERSEND_API_KEY + data.code) },
  ]) {
    http.mock.mockImplementationOnce(failure)
    await assert.rejects(mail.send(email, 'login', data), unavailable)
  }
})
