/**
 * lib/supabase/server.ts
 *
 * Server-side Supabase clients.
 * Import ONLY from Server Components, Route Handlers, and Server Actions.
 * Never import in "use client" components.
 *
 * createServerSupabaseClient — authenticated user context (anon key + cookies)
 * createAdminSupabaseClient  — elevated service-role context (server-only)
 */
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * User-scoped server client.
 * Reads/writes the session cookie so RLS policies apply correctly.
 * Use for all normal server-side data access.
 */
export function createServerSupabaseClient() {
  const cookieStore = cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options })
          } catch {
            // set() throws in Server Components (read-only cookie store).
            // Safe to ignore — the middleware handles cookie refresh.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options })
          } catch {
            // See note above.
          }
        },
      },
    }
  )
}

/**
 * Admin / service-role client.
 * Bypasses RLS — use only for trusted server-side operations
 * (e.g. seeding, migration helpers, internal cron jobs).
 *
 * NEVER call this from a client component or expose its key
 * via NEXT_PUBLIC_* environment variables.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error(
      'Admin Supabase client requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. ' +
        'Ensure these are set in .env.local and that this code runs server-side only.'
    )
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
