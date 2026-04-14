import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { Enhet } from '../types/brreg'

export type PipelineStatus = 'backlog' | 'contacting' | 'denied' | 'approved' | 'building'

export interface PipelineLead {
  company: Enhet
  status: PipelineStatus
  addedAt: string
  notes: string
}

interface PipelineStore {
  leads: Record<string, PipelineLead>
  addLead: (company: Enhet) => void
  moveLead: (orgNr: string, status: PipelineStatus) => void
  removeLead: (orgNr: string) => void
  updateNotes: (orgNr: string, notes: string) => void
}

export const usePipelineStore = create<PipelineStore>()(
  devtools(
    persist(
      (set) => ({
        leads: {},

        addLead: (company) =>
          set((state) => ({
            leads: {
              ...state.leads,
              [company.organisasjonsnummer]: {
                company,
                status: 'backlog',
                addedAt: new Date().toISOString(),
                notes: '',
              },
            },
          })),

        moveLead: (orgNr, status) =>
          set((state) => {
            if (!state.leads[orgNr]) return state
            return {
              leads: {
                ...state.leads,
                [orgNr]: { ...state.leads[orgNr], status },
              },
            }
          }),

        removeLead: (orgNr) =>
          set((state) => {
            const { [orgNr]: _, ...rest } = state.leads
            return { leads: rest }
          }),

        updateNotes: (orgNr, notes) =>
          set((state) => {
            if (!state.leads[orgNr]) return state
            return {
              leads: {
                ...state.leads,
                [orgNr]: { ...state.leads[orgNr], notes },
              },
            }
          }),
      }),
      { name: 'pipeline-storage' }
    ),
    { name: 'PipelineStore' }
  )
)
