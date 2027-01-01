// Kiểm thử HTTP GET /api/profile/me: phạm vi tài khoản, dữ liệu theo vai trò và che CCCD.
const assert = require('node:assert/strict')
const { afterEach, beforeEach, test } = require('node:test')
const { Module, UnauthorizedException } = require('@nestjs/common')
const { NestFactory } = require('@nestjs/core')
const { getRepositoryToken } = require('@nestjs/typeorm')
const { Account } = require('../dist/features/accounts/entities/account.entity.js')
const { JwtAuthGuard } = require('../dist/features/auth/guards/jwt-auth.guard.js')
const { JwtStrategy } = require('../dist/features/auth/jwt.strategy.js')
const { ProfileController } = require('../dist/features/profile/profile.controller.js')
const { ProfileService } = require('../dist/features/profile/profile.service.js')
const { AvatarService } = require('../dist/features/accounts/avatar/avatar.service.js')

const userByToken = {
  intern: {
    accountNo: '12',
    email: 'intern@example.test',
    role: ['THUC_TAP_SINH'],
    exp: 2_000_000_000,
  },
  mentor: {
    accountNo: '12',
    email: 'mentor@example.test',
    role: ['MENTOR'],
    exp: 2_000_000_000,
  },
  hr: {
    accountNo: '12',
    email: 'hr@example.test',
    role: ['HR'],
    exp: 2_000_000_000,
  },
  admin: {
    accountNo: '12',
    email: 'admin@example.test',
    role: ['QUAN_TRI'],
    exp: 2_000_000_000,
  },
}

let profileRows
let internRows
let internshipRows
let mentorRows
let queries
const accountRepository = {
  async query(sql, parameters) {
    queries.push({ sql, parameters })
    if (sql.includes('FROM tai_khoan')) return profileRows
    if (sql.includes('FROM thuc_tap_sinh AS intern')) return internRows
    if (sql.includes('FROM ho_so AS application')) return internshipRows
    if (sql.includes('FROM mentor')) return mentorRows
    throw new Error(`Unexpected profile query: ${sql}`)
  },
}
const strategy = {
  async validate(token) {
    const user = userByToken[token]
    if (!user) throw new UnauthorizedException()
    return user
  },
}

class ProfileApiTestModule {}
Module({
  controllers: [ProfileController],
  providers: [
    { provide: AvatarService, useValue: {} },
    ProfileService,
    JwtAuthGuard,
    { provide: getRepositoryToken(Account), useValue: accountRepository },
    { provide: JwtStrategy, useValue: strategy },
  ],
})(ProfileApiTestModule)

let app
let baseUrl

beforeEach(async () => {
  profileRows = [{
    accountNo: 12,
    fullName: 'Nguyễn Văn An',
    email: 'intern@example.test',
    phoneNumber: '0901234567',
    dateOfBirth: '2004-02-29',
    gender: 'NAM',
    identityNumber: '012345678901',
    avatarFileName: null,
  }]
  internRows = [{
    studentCode: 'SV001',
    universityId: 3,
    universityCode: 'UNI',
    universityName: 'Đại học Ví dụ',
    majorId: 4,
    majorCode: 'IT',
    majorName: 'Công nghệ thông tin',
  }]
  internshipRows = [
    {
      id: 21,
      status: 'DA_DUYET',
      programId: 8,
      programCode: 'INT-01',
      programName: 'Frontend',
      programStatus: 'DANG_MO',
      startDate: '2026-01-01',
      endDate: '2026-03-31',
      mentorId: 5,
      mentorEmployeeCode: 'NV005',
      mentorName: 'Trần Thị Mentor',
    },
    {
      id: 22,
      status: 'CHO_DUYET',
      programId: 9,
      programCode: 'INT-02',
      programName: 'Backend',
      programStatus: 'DANG_MO',
      startDate: null,
      endDate: null,
      mentorId: null,
      mentorEmployeeCode: null,
      mentorName: null,
    },
  ]
  mentorRows = [{
    employeeCode: 'NV005',
    title: 'Senior',
    specialty: 'Frontend',
    internCapacity: 3,
    departmentId: 2,
    departmentCode: 'ENG',
    departmentName: 'Kỹ thuật',
  }]
  queries = []
  app = await NestFactory.create(ProfileApiTestModule, { logger: false })
  app.setGlobalPrefix('api')
  await app.listen(0, '127.0.0.1')
  baseUrl = await app.getUrl()
})

afterEach(async () => {
  await app?.close()
})

function getProfile(token) {
  return fetch(`${baseUrl}/api/profile/me`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
}

test('GET /api/profile/me returns intern education and all internship relations with masked identity number', async () => {
  const response = await getProfile('intern')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const profile = await response.json()

  assert.equal(profile.accountNo, '12')
  assert.equal(profile.email, 'intern@example.test')
  assert.deepEqual(profile.role, ['THUC_TAP_SINH'])
  assert.equal(profile.identityNumber, '0123****8901')
  assert.equal(profile.passwordHash, undefined)
  assert.equal(profile.hasAvatar, false)
  assert.equal(profile.avatarFileName, undefined)
  assert.deepEqual(profile.intern, {
    studentCode: 'SV001',
    university: { id: 3, code: 'UNI', name: 'Đại học Ví dụ' },
    major: { id: 4, code: 'IT', name: 'Công nghệ thông tin' },
  })
  assert.deepEqual(profile.internships, [
    {
      id: 21,
      status: 'DA_DUYET',
      program: {
        id: 8,
        code: 'INT-01',
        name: 'Frontend',
        status: 'DANG_MO',
        startDate: '2026-01-01',
        endDate: '2026-03-31',
      },
      mentor: { id: 5, employeeCode: 'NV005', fullName: 'Trần Thị Mentor' },
    },
    {
      id: 22,
      status: 'CHO_DUYET',
      program: {
        id: 9,
        code: 'INT-02',
        name: 'Backend',
        status: 'DANG_MO',
        startDate: null,
        endDate: null,
      },
      mentor: null,
    },
  ])
  assert.ok(queries.every(query => query.parameters[0] === 12))
})

test('GET /api/profile/me returns mentor department information', async () => {
  const response = await getProfile('mentor')
  assert.equal(response.status, 200)
  const profile = await response.json()
  assert.deepEqual(profile.mentor, {
    employeeCode: 'NV005',
    title: 'Senior',
    specialty: 'Frontend',
    internCapacity: 3,
    department: { id: 2, code: 'ENG', name: 'Kỹ thuật' },
  })
  assert.equal(profile.intern, undefined)
})

test('GET /api/profile/me returns empty role-specific data when an account has no profile record yet', async () => {
  internRows = []
  internshipRows = []
  const response = await getProfile('intern')
  assert.equal(response.status, 200)
  const profile = await response.json()
  assert.equal(profile.intern, null)
  assert.deepEqual(profile.internships, [])
})

test('GET /api/profile/me returns common data only for HR and admin accounts', async () => {
  profileRows[0].avatarFileName = 'private.webp'
  for (const token of ['hr', 'admin']) {
    queries = []
    const response = await getProfile(token)
    assert.equal(response.status, 200)
    const profile = await response.json()
    assert.deepEqual(profile.role, userByToken[token].role)
    assert.equal(profile.hasAvatar, true)
    assert.equal(profile.avatarFileName, undefined)
    assert.equal(profile.avt_url, undefined)
    assert.doesNotMatch(JSON.stringify(profile), /private\.webp/)
    assert.equal(profile.intern, undefined)
    assert.equal(profile.mentor, undefined)
    assert.equal(queries.length, 1)
  }
})

test('GET /api/profile/me requires authentication and handles a missing account', async () => {
  assert.equal((await getProfile(null)).status, 401)
  profileRows = []
  const response = await getProfile('hr')
  assert.equal(response.status, 404)
})
