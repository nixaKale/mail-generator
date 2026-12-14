import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AlertCircle, Loader2, MailPlus, Shuffle, AtSign } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  getDomains,
  MAX_USERNAME_LENGTH,
  validateEmailLength,
  validateUsername,
  DOMAIN_GONE,
} from '@/lib/mailtm'
import type { Domain } from '@/lib/mailtm'

export type CreateRequest = { username: string; domain: string } | undefined

export function AddressCreator({
  busy,
  onCreate,
  error,
}: {
  busy: boolean
  onCreate: (req: CreateRequest) => void
  error?: string | null
}) {
  const [mode, setMode] = useState<'random' | 'custom'>('random')
  const [modeDirection, setModeDirection] = useState<'forward' | 'backward'>(
    'forward',
  )
  const [username, setUsername] = useState('')
  const [touched, setTouched] = useState(false)
  const [domains, setDomains] = useState<Domain[] | null>(null)
  const [domain, setDomain] = useState('')
  const [domainErr, setDomainErr] = useState<string | null>(null)

  const loadDomains = () => {
    setDomainErr(null)
    getDomains()
      .then((d) => {
        setDomains(d)
        setDomain((cur) =>
          d.some((x) => x.domain === cur) ? cur : (d[0]?.domain ?? ''),
        )
      })
      .catch((e) => setDomainErr((e as Error).message))
  }
  useEffect(() => {
    if (mode === 'custom' && !domains) loadDomains()
  }, [mode])
  // If the server says the domain is gone, refresh the list so the user can pick another.
  useEffect(() => {
    if (error === DOMAIN_GONE) loadDomains()
  }, [error])

  const vErr = validateUsername(username)
  const showUsernameError =
    touched || (!!username.trim() && !/^[a-z]/i.test(username.trim()))
  const lengthErr = validateEmailLength(username, domain)
  const preview = `${username.trim().toLowerCase() || 'username'}@${domain || 'domain'}`

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (vErr || lengthErr || !domain) return
    onCreate({ username: username.trim(), domain })
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div
        role="tablist"
        aria-label="Address type"
        className="inline-flex max-w-full rounded-lg border border-border bg-surface p-1"
      >
        {(['random', 'custom'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              if (m === mode) return
              setModeDirection(m === 'custom' ? 'forward' : 'backward')
              setMode(m)
            }}
            className={`flex min-h-10 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {m === 'random' ? (
              <Shuffle className="h-3.5 w-3.5" />
            ) : (
              <AtSign className="h-3.5 w-3.5" />
            )}
            {m === 'random' ? 'Random' : 'Custom'}
          </button>
        ))}
      </div>

      <AutoHeight>
        <div key={mode} className={`mode-slide-${modeDirection}`}>
          {mode === 'random' ? (
            <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between sm:gap-12">
              <p className="max-w-lg text-muted-foreground">
                Create a real, working email address in one click. Use it for
                sign-ups and verification codes — messages show up below.
              </p>
              <Button
                size="lg"
                className="min-h-11 w-full sm:w-auto"
                onClick={() => onCreate(undefined)}
                disabled={busy}
              >
                {busy ? (
                  <>
                    <Loader2 className="animate-spin" /> Creating…
                  </>
                ) : (
                  <>
                    <MailPlus /> Generate address
                  </>
                )}
              </Button>
            </div>
          ) : (
            <form
              onSubmit={submitCustom}
              noValidate
              className="space-y-5 sm:space-y-6"
            >
              <div className="flex flex-col gap-3 md:flex-row md:gap-4">
                <div className="flex-1">
                  <label htmlFor="username" className="sr-only">
                    Username
                  </label>
                  <input
                    id="username"
                    value={username}
                    maxLength={MAX_USERNAME_LENGTH}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      setTouched(true)
                    }}
                    onBlur={() => setTouched(true)}
                    placeholder="your-name"
                    aria-invalid={showUsernameError && !!vErr}
                    aria-describedby={
                      showUsernameError && vErr ? 'username-error' : undefined
                    }
                    className="h-11 w-full rounded-lg border border-input bg-surface px-3 text-base font-mono text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive sm:text-sm"
                  />
                  {lengthErr && (
                    <p className="mt-2 text-sm text-destructive" role="alert">
                      {lengthErr}
                    </p>
                  )}
                </div>
                <div className="flex h-11 min-w-0 items-center rounded-lg border border-input bg-surface px-3 focus-within:ring-2 focus-within:ring-ring">
                  <span className="font-mono text-muted-foreground">@</span>
                  <label htmlFor="domain" className="sr-only">
                    Domain
                  </label>
                  <select
                    id="domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    disabled={!domains?.length}
                    className="min-w-0 flex-1 bg-transparent px-2 font-mono text-foreground focus-visible:outline-none md:w-56"
                  >
                    {!domains && <option>Loading…</option>}
                    {domains?.map((d) => (
                      <option key={d.id} value={d.domain}>
                        {d.domain}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="h-11 w-full md:w-auto"
                  disabled={busy || !domains?.length || !!vErr || !!lengthErr}
                >
                  {busy ? (
                    <>
                      <Loader2 className="animate-spin" /> Creating…
                    </>
                  ) : (
                    <>
                      <MailPlus /> Create address
                    </>
                  )}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                Preview:{' '}
                <span className="wrap-break-word font-mono text-foreground">{preview}</span>
              </p>
              {showUsernameError && vErr && (
                <p
                  id="username-error"
                  className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2.5 text-left text-sm text-destructive"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{vErr}</span>
                </p>
              )}
              {domainErr && (
                <p className="text-sm text-destructive">
                  Couldn't load domains: {domainErr}{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={loadDomains}
                  >
                    Retry
                  </button>
                </p>
              )}
              {error && error !== 'busy' && (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </AutoHeight>
    </div>
  )
}

/** Smoothly animates its height to fit changing content. */

function AutoHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [h, setH] = useState<number | undefined>(undefined)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div
      className="overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      style={{ height: h }}
    >
      <div ref={inner}>{children}</div>
    </div>
  )
}
