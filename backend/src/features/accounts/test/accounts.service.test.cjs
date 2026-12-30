const assert = require('node:assert/strict')
const { test } = require('node:test')
const bcrypt = require('bcrypt')
const { AccountsService } = require('../../../../dist/features/accounts/accounts.service.js')

const role = { id: 2, tenVaiTro: 'HR', moTa: 'Nhân sự' }

function createRepository(overrides = {}) {
  const calls = []
  const repository = {
    async findRoleById(id) {
      calls.push(['findRoleById', id])
      return role
    },
    async findAccountByEmail(email) {
      calls.push(['findAccountByEmail', email])
      return null
    },
    async findAccountByCitizenId(soCanCuoc) {
      calls.push(['findAccountByCitizenId', soCanCuoc])
      return null
    },
    async createAccount(data) {
      calls.push(['createAccount', data])
      return { id: 17, ngayTao: new Date('2026-01-01T00:00:00Z'), ...data }
    },
    ...overrides,
  }

  return { repository, calls }
}

function validDto(overrides = {}) {
  return {
    email: 'demo.hr@example.com',
    mat_khau: 'Demo1234!',
    ho_ten: 'Demo HR',
    id_vai_tro: role.id,
    ...overrides,
  }
}

test('rejects a future birth date before querying the repository', async () => {
  const { repository, calls } = createRepository()
  const tomorrow = new Date()
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const dto = validDto({ ngay_sinh: tomorrow.toISOString().slice(0, 10) })

  await assert.rejects(
    new AccountsService(repository).createAccount(dto),
    (error) => error.getStatus() === 400,
  )
  assert.deepEqual(calls, [])
})

test('returns not found when the requested role does not exist', async () => {
  const { repository, calls } = createRepository({
    async findRoleById(id) {
      calls.push(['findRoleById', id])
      return null
    },
  })

  await assert.rejects(
    new AccountsService(repository).createAccount(validDto()),
    (error) => error.getStatus() === 404,
  )
  assert.deepEqual(calls.map(([method]) => method), ['findRoleById'])
})

test('returns conflict for an existing email and does not continue to save', async () => {
  const { repository, calls } = createRepository({
    async findAccountByEmail(email) {
      calls.push(['findAccountByEmail', email])
      return { id: 4 }
    },
  })

  await assert.rejects(
    new AccountsService(repository).createAccount(validDto()),
    (error) => error.getStatus() === 409,
  )
  assert.deepEqual(calls.map(([method]) => method), ['findRoleById', 'findAccountByEmail'])
})

test('returns conflict for an existing citizen ID and does not save', async () => {
  const { repository, calls } = createRepository({
    async findAccountByCitizenId(soCanCuoc) {
      calls.push(['findAccountByCitizenId', soCanCuoc])
      return { id: 5 }
    },
  })

  await assert.rejects(
    new AccountsService(repository).createAccount(
      validDto({ so_can_cuoc: '012345678901' }),
    ),
    (error) => error.getStatus() === 409,
  )
  assert.deepEqual(calls.map(([method]) => method), [
    'findRoleById',
    'findAccountByEmail',
    'findAccountByCitizenId',
  ])
})

test('creates a valid account with optional values defaulted to null', async () => {
  const { repository, calls } = createRepository()
  const result = await new AccountsService(repository).createAccount(validDto())
  const saved = calls.find(([method]) => method === 'createAccount')[1]

  assert.equal(saved.email, 'demo.hr@example.com')
  assert.equal(saved.hoTen, 'Demo HR')
  assert.equal(saved.soDienThoai, null)
  assert.equal(saved.ngaySinh, null)
  assert.equal(saved.gioiTinh, null)
  assert.equal(saved.soCanCuoc, null)
  assert.equal(saved.idVaiTro, role.id)
  assert.equal(saved.trangThai, 'HOAT_DONG')
  assert.equal(await bcrypt.compare('Demo1234!', saved.matKhau), true)
  assert.equal(Object.hasOwn(result, 'matKhau'), false)
  assert.equal(result.vaiTro, role)
  assert.equal(result.id, 17)
})

test('creates an account with optional profile fields supplied', async () => {
  const { repository, calls } = createRepository()
  const dto = validDto({
    so_dien_thoai: '0901234567',
    ngay_sinh: '2000-01-02',
    gioi_tinh: 'NU',
    so_can_cuoc: '012345678901',
  })

  await new AccountsService(repository).createAccount(dto)
  const saved = calls.find(([method]) => method === 'createAccount')[1]

  assert.equal(saved.soDienThoai, dto.so_dien_thoai)
  assert.equal(saved.ngaySinh, dto.ngay_sinh)
  assert.equal(saved.gioiTinh, dto.gioi_tinh)
  assert.equal(saved.soCanCuoc, dto.so_can_cuoc)
})
