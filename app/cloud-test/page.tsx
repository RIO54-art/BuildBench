'use client'

/**
 * /cloud-test — isolated Phase A cloud integration test.
 *
 * Authenticates via Supabase Auth (anon key + user session) and, ONLY when the
 * user clicks the button, calls public.bb_init_project. No service-role key,
 * no autosave, no editor/circuit integration.
 */

import { useEffect, useState } from 'react'
import { createClient } from '../../lib/supabase/client'

type InitResult = {
  ok?: boolean
  project_id?: string
  document_id?: string
  head_seq?: number
  event_id?: string
  idempotent_replay?: boolean
}

export default function CloudTestPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<InitResult | null>(null)

  useEffect(() => {
    let active = true
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (active) setUserEmail(data.user?.email ?? null)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleSignIn() {
    setBusy(true)
    setError(null)
    setMessage(null)
    const { data, error: err } = await createClient().auth.signInWithPassword({ email, password })
    setBusy(false)
    if (err) return setError(err.message)
    setUserEmail(data.user?.email ?? null)
    setMessage('Signed in.')
  }

  async function handleSignUp() {
    setBusy(true)
    setError(null)
    setMessage(null)
    const { data, error: err } = await createClient().auth.signUp({ email, password })
    setBusy(false)
    if (err) return setError(err.message)
    if (data.session) {
      setUserEmail(data.user?.email ?? null)
      setMessage('Account created and signed in.')
    } else {
      setMessage('Sign-up submitted. If email confirmation is enabled, confirm your email, then sign in.')
    }
  }

  async function handleSignOut() {
    setBusy(true)
    setError(null)
    setMessage(null)
    const { error: err } = await createClient().auth.signOut()
    setBusy(false)
    if (err) return setError(err.message)
    setUserEmail(null)
    setResult(null)
    setMessage('Signed out.')
  }

  // Explicit user action only — never invoked on page load.
  async function handleInitProject() {
    setBusy(true)
    setError(null)
    setMessage(null)
    setResult(null)
    const { data, error: err } = await createClient().rpc('bb_init_project', {
      p_title: `BuildBench cloud test ${new Date().toISOString()}`,
      p_description: 'Isolated Phase A cloud integration test project',
      p_visibility: 'private',
      p_canonical_id: null,
      p_legacy_source: null,
      p_legacy_id: null,
      p_mutation_id: crypto.randomUUID(),
    })
    setBusy(false)
    if (err) return setError(`${err.code ?? 'error'}: ${err.message}`)
    setResult(data as InitResult)
  }

  const inputClass =
    'w-full rounded-md border border-[#d0d7de] bg-white px-3 py-1.5 text-sm text-[#1f2328] placeholder:text-[#59636e] focus:border-[#0969da] focus:outline-none'
  const primaryButtonClass =
    'rounded-md bg-[#1f883d] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#1a7f37] disabled:opacity-60'
  const secondaryButtonClass =
    'rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-sm font-semibold text-[#1f2328] hover:bg-[#eef1f4] disabled:opacity-60'

  return (
    <main className="mx-auto max-w-xl space-y-6 p-8 text-white">
      <h1 className="text-2xl font-bold">Cloud test (Phase A)</h1>

      <section className="flex justify-center">
        {/* One outlined card holds the whole form, so the fields are not loose on the page. */}
        <div className="w-full max-w-sm rounded-md border border-[#d0d7de] bg-[#f6f8fa] p-6 text-[#1f2328]">
          <h2 className="text-base font-semibold">Auth</h2>
          {userEmail ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm">
                Signed in as <span className="font-mono">{userEmail}</span>
              </p>
              <button
                className={`${secondaryButtonClass} w-full`}
                disabled={busy}
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              <input
                className={inputClass}
                type="email"
                placeholder="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <input
                className={inputClass}
                type="password"
                placeholder="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <div className="flex gap-2">
                <button
                  className={`${primaryButtonClass} flex-1`}
                  disabled={busy}
                  onClick={handleSignIn}
                >
                  Sign in
                </button>
                <button
                  className={`${secondaryButtonClass} flex-1`}
                  disabled={busy}
                  onClick={handleSignUp}
                >
                  Sign up
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Initialize test project</h2>
        <button
          className="rounded bg-green-700 px-3 py-1 disabled:opacity-50"
          disabled={busy || !userEmail}
          onClick={handleInitProject}
        >
          Initialize test cloud project
        </button>
        {!userEmail && <p className="text-sm text-gray-400">Sign in first.</p>}
      </section>

      {busy && <p className="text-sm">Working…</p>}
      {message && <p className="text-green-300">{message}</p>}
      {error && <p className="text-red-400">Error: {error}</p>}
      {result && (
        <pre className="overflow-auto rounded bg-gray-900 p-3 text-sm">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </main>
  )
}
