import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import {
  ArrowLeft,
  Check,
  Copy,
  Inbox,
  Loader2,
  Mail,
  MailPlus,
  MailOpen,
  Paperclip,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react'

import { useTempInbox, POLL_MS } from '@/hooks/useTempInbox'
import { TypewriterHeadline } from '@/components/TypewriterHeadline'
import { MessageBody } from '@/components/MessageBody'
import { AddressCreator } from '@/components/AddressCreator'
import type { CreateRequest } from '@/components/AddressCreator'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'TempInbox' },
      {
        name: 'description',
        content:
          'Generate a real temporary email address and read incoming messages right in your browser.',
      },
      {
        property: 'og:title',
        content: 'TempInbox',
      },
      {
        property: 'og:description',
        content:
          'Generate a real temporary email address and read incoming messages right in your browser.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Index,
})

const fmt = (d: string) =>
  new Date(d).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

function Index() {
  const t = useTempInbox()
  const [confirm, setConfirm] = useState(false)
  const [deactivateConfirm, setDeactivateConfirm] = useState(false)
  const [copied, setCopied] = useState(false)

  const onCopy = async () => {
    await t.copy()
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  const [showCreator, setShowCreator] = useState(false)
  const [pending, setPending] = useState<CreateRequest>(undefined)
  const [createErr, setCreateErr] = useState<string | null>(null)
  const create = async (req: CreateRequest) => {
    setCreateErr(null)
    const err = await t.generate(req)
    if (err) setCreateErr(err)
    else setShowCreator(false)
  }
  const onCreate = (req: CreateRequest) => {
    if (t.session) {
      setPending(req)
      setConfirm(true)
    } else create(req)
  }
  const unread = t.messages.filter((m) => !m.seen).length

  return (
    <div className="flex min-h-screen flex-col bg-background bg-grid">
      <header className="sticky top-0 z-20 border-b border-border/40 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg?v=3"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 shrink-0"
            />
            <div>
              <div className="font-display text-lg font-semibold leading-none">
                TempInbox
              </div>
              <div className="mt-1 text-xs text-muted-foreground max-[359px]:hidden">
                Disposable email, no sign-up
              </div>
            </div>
          </div>
          <div
            role="status"
            aria-label={t.session ? 'Inbox live' : 'No address yet'}
            className="flex items-center gap-2 text-xs text-muted-foreground"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${t.session ? 'bg-success animate-pulse' : 'bg-muted-foreground/50'}`}
            />
            <span className="max-[359px]:hidden">
              {t.session ? 'Inbox live' : 'No address yet'}
            </span>
            <span aria-hidden="true" className="hidden max-[359px]:inline">
              {t.session ? 'Live' : 'Idle'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pb-12 sm:px-6">
        <section className="mx-auto max-w-3xl pb-4 pt-12 text-center sm:pt-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Free · No
            sign-up · Private
          </span>
          <TypewriterHeadline />
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Generate a free temporary email address instantly. Keep spam out of
            your real inbox — no sign-up required.
          </p>
        </section>

        {/* Address card */}
        <section className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-5 shadow-card sm:p-10">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Your temporary email address
          </p>
          {t.restoring ? (
            <div className="mt-4 h-12 w-2/3 animate-pulse rounded-lg bg-muted" />
          ) : t.session ? (
            <>
              <div className="mt-3 space-y-3">
                <button
                  onClick={onCopy}
                  aria-label="Copy email address"
                  className="group flex h-auto min-h-12 w-full min-w-0 items-center gap-3 rounded-xl border border-border bg-surface px-4 py-2 text-left transition hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1 wrap-break-word font-mono text-lg leading-relaxed text-foreground sm:text-2xl select-all">
                    {t.session.address}
                  </span>
                  {copied ? (
                    <Check className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <Copy className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-primary" />
                  )}
                </button>
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto"
                    variant="outline"
                    onClick={t.refresh}
                    disabled={t.refreshing}
                  >
                    <RefreshCw className={t.refreshing ? 'animate-spin' : ''} />{' '}
                    Refresh
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setShowCreator((v) => !v)
                      setCreateErr(null)
                    }}
                    disabled={t.creating}
                    aria-expanded={showCreator}
                  >
                    {t.creating ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <MailPlus />
                    )}{' '}
                    New address
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive sm:w-auto"
                    onClick={() => setDeactivateConfirm(true)}
                    aria-label="Deactivate temporary address"
                  >
                    <Trash2 /> Deactivate
                  </Button>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
                <label className="flex items-center gap-2">
                  <Switch
                    checked={t.autoRefresh}
                    onCheckedChange={t.setAutoRefresh}
                    aria-label="Auto-refresh inbox"
                  />
                  Auto-check every {POLL_MS / 1000}s
                </label>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" /> Kept only in this browser
                  tab
                </span>
              </div>
              {showCreator && (
                <div className="mt-6 border-t border-border pt-6">
                  <AddressCreator
                    busy={t.creating}
                    onCreate={onCreate}
                    error={createErr}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="mt-3">
              <AddressCreator
                busy={t.creating}
                onCreate={onCreate}
                error={createErr}
              />
            </div>
          )}
        </section>

        {/* Inbox + reader */}
        {t.session && (
          <section className="grid min-w-0 gap-6 lg:grid-cols-[380px_1fr]">
            <div
              className={`min-w-0 rounded-2xl border border-border bg-card shadow-card ${t.selectedId ? 'hidden lg:block' : ''}`}
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-2">
                  <Inbox className="h-4 w-4 text-primary" />
                  <h2 className="font-display font-semibold">Inbox</h2>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    {t.messages.length}
                  </span>
                  {unread > 0 && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">
                      {unread} new
                    </span>
                  )}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={t.refresh}
                  disabled={t.refreshing}
                  aria-label="Refresh inbox"
                >
                  <RefreshCw className={t.refreshing ? 'animate-spin' : ''} />
                </Button>
              </div>
              {t.inboxError && t.loaded && (
                <div className="flex items-center gap-2 border-b border-border bg-destructive/10 px-5 py-2 text-xs text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" /> {t.inboxError}
                </div>
              )}
              <ul className="max-h-140 overflow-y-auto">
                {!t.loaded &&
                  !t.inboxError &&
                  [0, 1, 2].map((i) => (
                    <li
                      key={i}
                      className="space-y-2 border-b border-border px-5 py-4"
                    >
                      <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
                    </li>
                  ))}
                {!t.loaded && t.inboxError && (
                  <li className="px-5 py-10 text-center text-sm">
                    <p className="text-destructive">{t.inboxError}</p>
                    <Button
                      className="mt-3"
                      size="sm"
                      variant="outline"
                      onClick={t.refresh}
                    >
                      Try again
                    </Button>
                  </li>
                )}
                {t.loaded && t.messages.length === 0 && (
                  <li className="flex flex-col items-center px-5 py-14 text-center">
                    <div className="relative mb-4 grid h-14 w-14 place-items-center rounded-full bg-muted">
                      <Mail className="h-6 w-6 text-muted-foreground" />
                      <span className="absolute inset-0 animate-ping rounded-full bg-primary/10" />
                    </div>
                    <p className="font-medium">Waiting for emails…</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      New messages appear here automatically.
                    </p>
                  </li>
                )}
                {t.messages.map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => t.open(m.id)}
                      className={`w-full border-b border-border px-5 py-4 text-left transition hover:bg-surface focus-visible:bg-surface focus-visible:outline-none ${t.selectedId === m.id ? 'bg-surface shadow-[inset_3px_0_0_var(--primary)]' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex min-w-0 items-center gap-2 truncate text-sm ${m.seen ? 'text-muted-foreground' : 'font-semibold text-foreground'}`}
                        >
                          {!m.seen && (
                            <span
                              className="h-2 w-2 shrink-0 rounded-full bg-primary"
                              aria-label="Unread"
                            />
                          )}
                          <span className="truncate">
                            {m.from.name || m.from.address}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {fmt(m.createdAt)}
                        </span>
                      </div>
                      <div
                        className={`mt-1 flex items-center gap-1.5 truncate text-sm ${m.seen ? 'text-foreground/80' : 'text-foreground'}`}
                      >
                        {m.hasAttachments && (
                          <Paperclip className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {m.subject || '(no subject)'}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {m.intro}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`min-h-120 min-w-0 rounded-2xl border border-border bg-card shadow-card ${t.selectedId ? '' : 'hidden lg:block'}`}
            >
              {!t.selectedId ? (
                <div className="flex h-full min-h-120 flex-col items-center justify-center text-center text-muted-foreground">
                  <MailOpen className="mb-3 h-10 w-10 opacity-50" />
                  <p>Select an email to read it</p>
                </div>
              ) : (
                <div className="flex h-full min-w-0 flex-col">
                  <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
                    <div className="min-w-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2 mb-2 lg:hidden"
                        onClick={t.close}
                      >
                        <ArrowLeft /> Inbox
                      </Button>
                      <h3 className="font-display text-xl font-semibold wrap-break-word">
                        {t.selectedSummary?.subject || '(no subject)'}
                      </h3>
                      {t.selectedSummary && (
                        <div className="mt-2 space-y-0.5 text-sm text-muted-foreground">
                          <p>
                            <span className="wrap-break-word text-foreground">
                              {t.selectedSummary.from.name ||
                                t.selectedSummary.from.address}
                            </span>{' '}
                            <span className="wrap-break-word">
                              &lt;{t.selectedSummary.from.address}&gt;
                            </span>
                          </p>
                          <p className="wrap-break-word">
                            To{' '}
                            {t.selectedSummary.to
                              .map((x) => x.address)
                              .join(', ')}{' '}
                            · {fmt(t.selectedSummary.createdAt)}
                          </p>
                        </div>
                      )}
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="hidden lg:inline-flex"
                      onClick={t.close}
                      aria-label="Close message"
                    >
                      <X />
                    </Button>
                  </div>
                  <div className="min-w-0 flex-1 p-5">
                    {t.msgLoading && !t.selected ? (
                      <div className="space-y-3">
                        {[90, 75, 85, 60].map((w) => (
                          <div
                            key={w}
                            className="h-3 animate-pulse rounded bg-muted"
                            style={{ width: `${w}%` }}
                          />
                        ))}
                      </div>
                    ) : t.msgError && !t.selected ? (
                      <div className="text-center text-sm">
                        <p className="text-destructive">{t.msgError}</p>
                        <Button
                          className="mt-3"
                          size="sm"
                          variant="outline"
                          onClick={() => t.selectedId && t.open(t.selectedId)}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : t.selected ? (
                      <MessageBody
                        html={t.selected.html?.join('')}
                        text={t.selected.text}
                      />
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="mt-auto border-t border-border/40 px-4 py-5">
        <p className="mx-auto max-w-3xl text-center text-xs font-medium leading-relaxed text-muted-foreground">
          Addresses are provided by Mail.tm. Your login for this address stays
          in this browser tab and is forgotten when you close it. Don't use it
          for anything important.
        </p>
      </footer>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to a new address?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll lose access to {t.session?.address} and its emails in this
              browser. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep current</AlertDialogCancel>
            <AlertDialogAction onClick={() => create(pending)}>
              Create new address
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={deactivateConfirm} onOpenChange={setDeactivateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate this address?</AlertDialogTitle>
            <AlertDialogDescription>
              {t.session?.address} will be deleted and can no longer receive
              messages. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep address</AlertDialogCancel>
            <AlertDialogAction
              onClick={async (event) => {
                event.preventDefault()
                const error = await t.deactivate()
                if (!error) setDeactivateConfirm(false)
              }}
            >
              Deactivate address
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
