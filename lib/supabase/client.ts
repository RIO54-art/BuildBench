/**
 * lib/supabase/client.ts
 *
 * Browser-side Supabase client for use in Client Components.
 * Uses only the public anon key — never the service role key.
 * Safe to import in any "use client" component.
 */
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
