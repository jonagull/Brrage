'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useScanStore } from '@shared'
import { CheckCircle2, XCircle, X, Sparkles } from 'lucide-react'

interface Toast {
  type: 'success' | 'error'
  message: string
}

export function ScanRunner() {
  const {
    pendingScan,
    saveScan,
    _setScanRunning,
    _setScanStatus,
    _setScanError,
    _clearPending,
  } = useScanStore()

  const [toast, setToast] = useState<Toast | null>(null)
  const runningRef = useRef(false)

  useEffect(() => {
    if (!pendingScan || runningRef.current) return

    runningRef.current = true
    _setScanRunning(true)
    _setScanStatus('Starting scan…')
    _setScanError(null)

    const { date, systemPrompt } = pendingScan

    async function run() {
      try {
        const res = await fetch('/api/ai-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date, systemPrompt }),
        })

        const reader = res.body!.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            try {
              const event = JSON.parse(line.slice(6))
              if (event.type === 'status') {
                _setScanStatus(event.message)
              } else if (event.type === 'error') {
                _setScanError(event.message)
                _setScanStatus(null)
                setToast({ type: 'error', message: event.message })
              } else if (event.type === 'result') {
                saveScan({
                  date: event.date,
                  scannedCount: event.scannedCount,
                  summary: event.summary,
                  candidates: event.candidates,
                  promptUsed: systemPrompt,
                })
                _setScanStatus(null)
                const high = (event.candidates as { priority: string }[]).filter(
                  (c) => c.priority === 'high'
                ).length
                setToast({
                  type: 'success',
                  message: `${event.candidates.length} leads found — ${high} high priority`,
                })
              }
            } catch {
              /* ignore partial line */
            }
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Scan failed'
        _setScanError(msg)
        _setScanStatus(null)
        setToast({ type: 'error', message: msg })
      } finally {
        _setScanRunning(false)
        _clearPending()
        runningRef.current = false
      }
    }

    run()
  }, [pendingScan]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-dismiss toast after 10 seconds
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 10_000)
    return () => clearTimeout(t)
  }, [toast])

  if (!toast) return null

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-3 fade-in">
      <div
        className={`rounded-2xl border shadow-2xl bg-card flex items-start gap-3 overflow-hidden max-w-sm w-full ${
          toast.type === 'success' ? 'border-emerald-200' : 'border-destructive/30'
        }`}
      >
        {/* Accent strip */}
        <div
          className={`w-1 shrink-0 self-stretch ${
            toast.type === 'success' ? 'bg-emerald-500' : 'bg-destructive'
          }`}
        />

        <div className="flex items-start gap-3 p-4 flex-1 min-w-0">
          {toast.type === 'success' ? (
            <CheckCircle2 className="size-5 text-emerald-500 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="size-5 text-destructive shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">
              {toast.type === 'success' ? 'Scan complete' : 'Scan failed'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {toast.message}
            </p>
            {toast.type === 'success' && (
              <Link
                href="/scan"
                onClick={() => setToast(null)}
                className="inline-flex items-center gap-1 mt-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Sparkles className="size-3" />
                View results
              </Link>
            )}
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// Small header badge shown while a scan is in progress
export function ScanStatusBadge() {
  const { scanRunning, scanStatusMsg } = useScanStore()
  if (!scanRunning) return null
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground ml-auto pr-1">
      <div className="size-3 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
      <span className="hidden sm:block truncate max-w-[200px]">
        {scanStatusMsg ?? 'Scanning…'}
      </span>
    </div>
  )
}
