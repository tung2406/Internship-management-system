import { compare, hash, truncates } from 'bcryptjs'

const SALT_ROUNDS = 10

export async function hashPassword(password: string) {
  if (truncates(password)) {
    throw new Error('Password must not exceed 72 bytes')
  }

  return hash(password, SALT_ROUNDS)
}

export async function verifyPassword(password: string, passwordHash: string) {
  return !truncates(password) && compare(password, passwordHash)
}
