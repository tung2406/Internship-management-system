const assert = require('node:assert/strict')
const { after, before, test } = require('node:test')
const { Module, ValidationPipe } = require('@nestjs/common')
const { NestFactory } = require('@nestjs/core')
const { AccountsController } = require('../../../../dist/features/accounts/accounts.controller.js')
const { AccountsService } = require('../../../../dist/features/accounts/accounts.service.js')

const receivedDtos = []
const accountsServiceMock = {
  async createAccount(dto) {
    receivedDtos.push(dto)
    return { id: 1, email: dto.email, hoTen: dto.ho_ten }
  },
}

class AccountsValidationTestModule {}
Module({
  controllers: [AccountsController],
  providers: [{ provide: AccountsService, useValue: accountsServiceMock }],
})(AccountsValidationTestModule)

let app
let baseUrl

before(async () => {
  app = await NestFactory.create(AccountsValidationTestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  )
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

after(async () => {
  await app?.close()
})

const validBody = {
  email: 'demo.hr@example.com',
  mat_khau: 'Demo1234!',
  ho_ten: 'Demo HR',
  id_vai_tro: 2,
}

async function post(body) {
  return fetch(`${baseUrl}/api/admin/accounts`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('accepts the required fields and returns HTTP 201', async () => {
  receivedDtos.length = 0
  const response = await post(validBody)

  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), {
    id: 1,
    email: validBody.email,
    hoTen: validBody.ho_ten,
  })
  assert.equal(receivedDtos.length, 1)
})

test('accepts all optional fields when valid', async () => {
  receivedDtos.length = 0
  const response = await post({
    ...validBody,
    so_dien_thoai: '0901234567',
    ngay_sinh: '2000-01-02',
    gioi_tinh: 'NU',
    so_can_cuoc: '012345678901',
  })

  assert.equal(response.status, 201)
  assert.equal(receivedDtos.length, 1)
})

test('rejects each missing required field', async (context) => {
  const cases = [
    ['email', ({ email, ...body }) => body],
    ['mat_khau', ({ mat_khau, ...body }) => body],
    ['ho_ten', ({ ho_ten, ...body }) => body],
    ['id_vai_tro', ({ id_vai_tro, ...body }) => body],
  ]

  for (const [field, removeField] of cases) {
    await context.test(field, async () => {
      const response = await post(removeField(validBody))
      assert.equal(response.status, 400)
    })
  }
})

test('rejects invalid email, password, name, and role ID', async () => {
  const tooLongEmail = `${'a'.repeat(145)}@x.com`
  const cases = [
    { ...validBody, email: 'not-an-email' },
    { ...validBody, email: tooLongEmail },
    { ...validBody, mat_khau: '12345' },
    { ...validBody, mat_khau: 'x'.repeat(101) },
    { ...validBody, mat_khau: 123456 },
    { ...validBody, ho_ten: '' },
    { ...validBody, ho_ten: 'x'.repeat(151) },
    { ...validBody, ho_ten: 123 },
    { ...validBody, id_vai_tro: '2' },
    { ...validBody, id_vai_tro: 2.5 },
  ]

  for (const body of cases) {
    const response = await post(body)
    assert.equal(response.status, 400)
  }
})

test('rejects invalid optional field values and fields not in the DTO', async () => {
  const cases = [
    { ...validBody, so_dien_thoai: '1'.repeat(16) },
    { ...validBody, so_dien_thoai: 901234567 },
    { ...validBody, ngay_sinh: 'not-a-date' },
    { ...validBody, ngay_sinh: 20000102 },
    { ...validBody, gioi_tinh: 'OTHER' },
    { ...validBody, so_can_cuoc: '1'.repeat(21) },
    { ...validBody, so_can_cuoc: 123456789012 },
    { ...validBody, unexpected: 'not allowed' },
  ]

  for (const body of cases) {
    const response = await post(body)
    assert.equal(response.status, 400)
  }
})

test('does not call the service for invalid request bodies', async () => {
  receivedDtos.length = 0
  await post({ ...validBody, email: 'invalid' })
  assert.equal(receivedDtos.length, 0)
})
