import { describe, expect, test } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import shouldRetryQuery from './shouldRetryQuery'
import { markSuspendedTabTimeout } from './suspendedTabTimeout'

const httpError = (status: number) =>
  new AxiosError('request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status, statusText: '', data: null, headers: {}, config: { headers: new AxiosHeaders() },
  })

describe('shouldRetryQuery', () => {
  test('never retries a 4xx: the request itself is wrong', () => {
    for (const status of [400, 401, 403, 404, 422, 429]) {
      expect(shouldRetryQuery(0, httpError(status))).toBe(false)
    }
  })

  test('retries a 5xx or a network error up to 3 times', () => {
    for (const error of [httpError(500), httpError(503), new AxiosError('Network Error', 'ERR_NETWORK'), new Error('boom')]) {
      expect(shouldRetryQuery(0, error)).toBe(true)
      expect(shouldRetryQuery(2, error)).toBe(true)
      expect(shouldRetryQuery(3, error)).toBe(false)
    }
  })

  test('skipTimeoutRetry: a real timeout is final, a suspended tab or a network drop is not', () => {
    const failed = (code: string, skipTimeoutRetry = true) =>
      new AxiosError('failed', code, { headers: new AxiosHeaders(), skipTimeoutRetry })
    expect(shouldRetryQuery(0, failed('ECONNABORTED'))).toBe(false)
    expect(shouldRetryQuery(0, failed('ECONNABORTED', false))).toBe(true)
    expect(shouldRetryQuery(0, failed('ERR_NETWORK'))).toBe(true)

    const suspended = failed('ECONNABORTED')
    markSuspendedTabTimeout(suspended)
    expect(shouldRetryQuery(0, suspended)).toBe(true)
  })
})
