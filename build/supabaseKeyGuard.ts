import type { Plugin } from 'vite'

// SAYSO-817: Supabase retires the legacy `anon` JWT key. The web app ships the new
// `sb_publishable_…` key as VITE_SUPABASE_PUBLISHABLE_KEY, with no fallback to the old name,
// and `vite build` refuses to ship a bad key. Messages name the variable or file, never a value.

const KEY_VAR = 'VITE_SUPABASE_PUBLISHABLE_KEY'
const LEGACY_VAR = 'VITE_SUPABASE_ANON_KEY'
const PUBLISHABLE_PREFIX = 'sb_publishable_'

// A legacy Supabase API key (anon or service_role): a JWT whose payload starts with {"iss":"supabase",
const LEGACY_SUPABASE_KEY_PATTERN = /\beyJ[A-Za-z0-9_-]+\.eyJpc3MiOiJzdXBhYmFzZSIs/

export function checkSupabaseEnv(env: Record<string, string | undefined>): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const key = env[KEY_VAR]?.trim()

  if (!key) errors.push(`${KEY_VAR} is not set`)
  else if (key.startsWith('eyJ')) errors.push(`${KEY_VAR} holds a legacy JWT key (eyJ…); use the ${PUBLISHABLE_PREFIX} key`)
  else if (!key.startsWith(PUBLISHABLE_PREFIX)) errors.push(`${KEY_VAR} does not start with ${PUBLISHABLE_PREFIX}`)

  if (env[LEGACY_VAR] !== undefined) warnings.push(`${LEGACY_VAR} is still set; it is no longer used, remove it`)

  return { errors, warnings }
}

export function findLegacySupabaseKeys(files: { fileName: string; source: string | Uint8Array }[]): string[] {
  return files
    .filter(({ source }) => {
      const text = typeof source === 'string' ? source : new TextDecoder().decode(source)
      return LEGACY_SUPABASE_KEY_PATTERN.test(text)
    })
    .map(({ fileName }) => fileName)
}

export function supabaseKeyGuard(): Plugin {
  return {
    name: 'sayso-supabase-key-guard',
    apply: 'build',
    configResolved(config) {
      const { errors, warnings } = checkSupabaseEnv(config.env)
      for (const warning of warnings) config.logger.warn(`[Supabase] ${warning}`)
      if (errors.length) throw new Error(`[Supabase] ${errors.join('; ')}`)
    },
    generateBundle(_options, bundle) {
      const files = Object.values(bundle).map((output) =>
        output.type === 'chunk'
          ? { fileName: output.fileName, source: output.code }
          : { fileName: output.fileName, source: output.source },
      )
      const leaks = findLegacySupabaseKeys(files)
      if (leaks.length) this.error(`[Supabase] legacy Supabase JWT key found in the bundle: ${leaks.join(', ')}`)
    },
  }
}
