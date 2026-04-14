'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Phone, X } from 'lucide-react'

export function CallConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<string | null>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const anchor = (e.target as Element).closest('a[href^="tel:"]')
      if (!anchor) return
      e.preventDefault()
      const raw = anchor.getAttribute('href')!.replace('tel:', '')
      setPending(raw)
    }
    document.addEventListener('click', handleClick)
    return () => document.removeEventListener('click', handleClick)
  }, [])

  function confirm() {
    if (pending) window.location.href = `tel:${pending}`
    setPending(null)
  }

  return (
    <>
      {children}

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setPending(null)}
          />

          {/* Dialog */}
          <div className="relative bg-card rounded-2xl border shadow-2xl w-full max-w-xs flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <div className="size-10 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
                <Phone className="size-5 text-green-600" />
              </div>
              <button
                onClick={() => setPending(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="px-5 pb-5 flex flex-col gap-1">
              <p className="font-semibold text-base">Call this number?</p>
              <p className="text-lg font-mono tracking-wide text-foreground">{pending}</p>
              <p className="text-xs text-muted-foreground mt-1">
                This will dial via your iPhone if Handoff is enabled.
              </p>
            </div>

            <div className="flex border-t">
              <button
                onClick={() => setPending(null)}
                className="flex-1 py-3 text-sm font-medium text-muted-foreground hover:bg-muted/50 transition-colors border-r"
              >
                Cancel
              </button>
              <button
                onClick={confirm}
                className="flex-1 py-3 text-sm font-semibold text-green-600 hover:bg-green-50 dark:hover:bg-green-950/40 transition-colors"
              >
                Call
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
