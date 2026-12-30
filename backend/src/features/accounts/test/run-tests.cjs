const { spawnSync } = require('node:child_process')
const { mkdirSync, writeFileSync } = require('node:fs')
const path = require('node:path')

const testDirectory = __dirname
const resultDirectory = path.join(testDirectory, 'results')
const resultPath = path.join(resultDirectory, 'latest-test-results.tap')
const healthTestPath = path.resolve(testDirectory, '../../../../test/health.test.cjs')
const accountTestPaths = [
  path.join(testDirectory, 'accounts.service.test.cjs'),
  path.join(testDirectory, 'accounts.validation.test.cjs'),
]

const result = spawnSync(
  process.execPath,
  ['--test', '--test-reporter=tap', healthTestPath, ...accountTestPaths],
  { encoding: 'utf8' },
)
const output = `${result.stdout || ''}${result.stderr || ''}`

mkdirSync(resultDirectory, { recursive: true })
writeFileSync(resultPath, output)

if (result.error) {
  console.error(result.error)
}

const testCount = output.match(/^# tests (\d+)$/m)?.[1] ?? '0'
const passCount = output.match(/^# pass (\d+)$/m)?.[1] ?? '0'
const failCount = output.match(/^# fail (\d+)$/m)?.[1] ?? '0'
const exitCode = result.status === null ? 1 : result.status

console.log(`Test ${exitCode === 0 ? 'đạt' : 'thất bại'}: ${passCount}/${testCount}`)
if (exitCode !== 0) {
  process.stdout.write(output)
}

process.exitCode = exitCode
