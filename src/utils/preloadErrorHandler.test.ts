import { describe, expect, test, vi } from 'vitest'
import { createPreloadErrorHandler } from './preloadErrorHandler'

const makeStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
  }
}

const preloadError = (payload: unknown) =>
  Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload })

describe('createPreloadErrorHandler', () => {
  test('reloads once on the first stale chunk and cancels the event', () => {
    const reload = vi.fn()
    const report = vi.fn()
    const handle = createPreloadErrorHandler({ storage: makeStorage(), reload, report })
    const event = preloadError(new Error('chunk'))
    handle(event)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(event.defaultPrevented).toBe(true)
    expect(report).not.toHaveBeenCalled()
  })

  // SAYSO-APP-E8: one stale import fires a CSS preload error and then a module error in the same
  // page. The second one must not be reported as "reload already tried".
  test('does not report later events while its own reload is pending', () => {
    const reload = vi.fn()
    const report = vi.fn()
    const handle = createPreloadErrorHandler({ storage: makeStorage(), reload, report })
    handle(preloadError(new Error('Unable to preload CSS')))
    const second = preloadError(new TypeError('Failed to fetch dynamically imported module'))
    handle(second)
    expect(reload).toHaveBeenCalledTimes(1)
    expect(report).not.toHaveBeenCalled()
    expect(second.defaultPrevented).toBe(true)
  })

  test('reports and lets Vite rethrow when the reload already happened', () => {
    const reload = vi.fn()
    const report = vi.fn()
    const handle = createPreloadErrorHandler({ storage: makeStorage({ vite_reload: '1' }), reload, report })
    const error = new TypeError('Failed to fetch dynamically imported module')
    const event = preloadError(error)
    handle(event)
    expect(reload).not.toHaveBeenCalled()
    expect(report).toHaveBeenCalledWith(error)
    expect(event.defaultPrevented).toBe(false)
  })
})
