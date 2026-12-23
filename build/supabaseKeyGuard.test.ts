// @vitest-environment node
import { describe, expect, test, vi } from 'vitest'
import type { OutputBundle } from 'rollup'
import { checkSupabaseEnv, findLegacySupabaseKeys, supabaseKeyGuard } from './supabaseKeyGuard'

// SAYSO-817: the web app ships the new `sb_publishable_…` key; `vite build` refuses to ship the legacy one.

// Fake legacy key: a JWT whose payload starts {"iss":"supabase", (not a real key).
const LEGACY_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJvbGUiOiJhbm9uIn0.fakeSignature'
const PUBLISHABLE_KEY = 'sb_publishable_fakeKey123'

describe('checkSupabaseEnv', () => {
  test('a publishable key passes with no errors or warnings', () => {
    expect(checkSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY })).toEqual({ errors: [], warnings: [] })
  })

  test('a missing key is an error that names the variable', () => {
    expect(checkSupabaseEnv({ VITE_SUPABASE_ANON_KEY: LEGACY_KEY }).errors).toEqual([
      'VITE_SUPABASE_PUBLISHABLE_KEY is not set',
    ])
    expect(checkSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: '  ' }).errors).toEqual([
      'VITE_SUPABASE_PUBLISHABLE_KEY is not set',
    ])
  })

  test('a legacy JWT key is an error that never prints the value', () => {
    const { errors } = checkSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: LEGACY_KEY })
    expect(errors).toEqual(['VITE_SUPABASE_PUBLISHABLE_KEY holds a legacy JWT key (eyJ…); use the sb_publishable_ key'])
    expect(errors.join()).not.toContain(LEGACY_KEY)
  })

  test('a key without the sb_publishable_ prefix is an error (e.g. a secret key)', () => {
    const { errors } = checkSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abc' })
    expect(errors).toEqual(['VITE_SUPABASE_PUBLISHABLE_KEY does not start with sb_publishable_'])
    expect(errors.join()).not.toContain('sb_secret_abc')
  })

  test('a leftover VITE_SUPABASE_ANON_KEY only warns', () => {
    expect(checkSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY, VITE_SUPABASE_ANON_KEY: LEGACY_KEY })).toEqual({
      errors: [],
      warnings: ['VITE_SUPABASE_ANON_KEY is still set; it is no longer used, remove it'],
    })
  })
})

describe('findLegacySupabaseKeys', () => {
  test('names every file that carries a legacy Supabase key, never the key', () => {
    const leaks = findLegacySupabaseKeys([
      { fileName: 'assets/index.js', source: `const k="${LEGACY_KEY}";` },
      { fileName: 'assets/clean.js', source: `const k="${PUBLISHABLE_KEY}";` },
      { fileName: 'assets/index.js.map', source: new TextEncoder().encode(LEGACY_KEY) },
    ])
    expect(leaks).toEqual(['assets/index.js', 'assets/index.js.map'])
  })

  test('ignores JWTs that are not Supabase keys', () => {
    const otherJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.sig'
    expect(findLegacySupabaseKeys([{ fileName: 'a.js', source: otherJwt }])).toEqual([])
  })
})

describe('supabaseKeyGuard plugin', () => {
  type Hook = (...args: unknown[]) => unknown
  const plugin = supabaseKeyGuard()
  const configResolved = plugin.configResolved as Hook
  const generateBundle = plugin.generateBundle as Hook
  const resolvedConfig = (env: Record<string, string>) => ({ env, logger: { warn: vi.fn() } })

  test('only runs on build', () => {
    expect(plugin.apply).toBe('build')
  })

  test('fails the build on a bad env, listing every problem', () => {
    expect(() => configResolved(resolvedConfig({ VITE_SUPABASE_ANON_KEY: LEGACY_KEY }))).toThrow(
      '[Supabase] VITE_SUPABASE_PUBLISHABLE_KEY is not set',
    )
  })

  test('passes a good env and logs the leftover-variable warning', () => {
    const config = resolvedConfig({ VITE_SUPABASE_PUBLISHABLE_KEY: PUBLISHABLE_KEY, VITE_SUPABASE_ANON_KEY: LEGACY_KEY })
    expect(() => configResolved(config)).not.toThrow()
    expect(config.logger.warn).toHaveBeenCalledWith('[Supabase] VITE_SUPABASE_ANON_KEY is still set; it is no longer used, remove it')
  })

  test('fails the build when the bundle carries a legacy key', () => {
    const error = vi.fn((message: string) => { throw new Error(message) })
    const bundle = {
      'assets/index.js': { type: 'chunk', fileName: 'assets/index.js', code: `x="${LEGACY_KEY}"` },
      'index.html': { type: 'asset', fileName: 'index.html', source: '<html></html>' },
    } as unknown as OutputBundle
    expect(() => generateBundle.call({ error }, {}, bundle)).toThrow(
      '[Supabase] legacy Supabase JWT key found in the bundle: assets/index.js',
    )
    expect(error.mock.calls[0][0]).not.toContain(LEGACY_KEY)
  })

  test('passes a clean bundle', () => {
    const error = vi.fn()
    const bundle = {
      'assets/index.js': { type: 'chunk', fileName: 'assets/index.js', code: `x="${PUBLISHABLE_KEY}"` },
    } as unknown as OutputBundle
    generateBundle.call({ error }, {}, bundle)
    expect(error).not.toHaveBeenCalled()
  })
})
