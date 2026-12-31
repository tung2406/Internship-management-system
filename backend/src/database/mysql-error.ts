import { QueryFailedError } from 'typeorm'

export function getMySqlErrorCode(error: unknown): string | undefined {
  if (!(error instanceof QueryFailedError)) return undefined

  const driverError: unknown = error.driverError
  if (typeof driverError === 'object' && driverError !== null &&
      'code' in driverError && typeof driverError.code === 'string') {
    return driverError.code
  }
  return undefined
}
