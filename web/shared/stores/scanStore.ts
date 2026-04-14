import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Enhet } from '../types/brreg'

export interface ScanCandidate {
  organisasjonsnummer: string
  score: number
  priority: 'high' | 'medium'
  reason: string
  company: Enhet
}

export interface SavedScan {
  id: string
  date: string
  scannedAt: string
  scannedCount: number
  summary: string
  candidates: ScanCandidate[]
  promptUsed: string
}

interface ScanStore {
  // ── Persisted ──────────────────────────────────────────────────────────────
  scans: SavedScan[]
  customPrompt: string | null

  // ── In-memory only (not saved to localStorage) ─────────────────────────────
  scanRunning: boolean
  scanStatusMsg: string | null
  scanError: string | null
  pendingScan: { date: string; systemPrompt: string } | null

  // ── Actions ────────────────────────────────────────────────────────────────
  saveScan: (scan: Omit<SavedScan, 'id' | 'scannedAt'>) => SavedScan
  deleteScan: (id: string) => void
  setCustomPrompt: (prompt: string | null) => void

  // Trigger a background scan
  startScan: (date: string, systemPrompt: string) => void

  // Internal — used by ScanRunner
  _setScanRunning: (v: boolean) => void
  _setScanStatus: (msg: string | null) => void
  _setScanError: (msg: string | null) => void
  _clearPending: () => void
}

export const useScanStore = create<ScanStore>()(
  devtools(
    persist(
      (set) => ({
        // Persisted
        scans: [],
        customPrompt: null,

        // In-memory
        scanRunning: false,
        scanStatusMsg: null,
        scanError: null,
        pendingScan: null,

        saveScan: (scan) => {
          const saved: SavedScan = {
            ...scan,
            id: `scan_${Date.now()}`,
            scannedAt: new Date().toISOString(),
          }
          set((state) => ({
            scans: [saved, ...state.scans].slice(0, 30),
          }))
          return saved
        },

        deleteScan: (id) =>
          set((state) => ({ scans: state.scans.filter((s) => s.id !== id) })),

        setCustomPrompt: (prompt) => set({ customPrompt: prompt }),

        startScan: (date, systemPrompt) =>
          set({ pendingScan: { date, systemPrompt }, scanError: null }),

        _setScanRunning: (v) => set({ scanRunning: v }),
        _setScanStatus: (msg) => set({ scanStatusMsg: msg }),
        _setScanError: (msg) => set({ scanError: msg }),
        _clearPending: () => set({ pendingScan: null }),
      }),
      {
        name: 'scan-storage',
        // Only persist scans and customPrompt — never the running state
        partialize: (state) => ({
          scans: state.scans,
          customPrompt: state.customPrompt,
        }),
      }
    ),
    { name: 'ScanStore' }
  )
)
