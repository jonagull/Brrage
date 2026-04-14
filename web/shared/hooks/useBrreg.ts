import { useQuery } from '@tanstack/react-query'
import type { BrregResponse, BrregSortOption, EnhetRollerResponse } from '../types/brreg'

const BRREG_BASE = 'https://data.brreg.no/enhetsregisteret/api'

interface UseBrregParams {
  fromDate: string
  page: number
  size?: number
  sort: BrregSortOption
}

async function fetchEnheter(params: UseBrregParams): Promise<BrregResponse> {
  const url = new URL(`${BRREG_BASE}/enheter`)
  url.searchParams.set('fraRegistreringsdatoEnhetsregisteret', params.fromDate)
  url.searchParams.set('page', String(params.page))
  url.searchParams.set('size', String(params.size ?? 50))
  url.searchParams.set('sort', params.sort)

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Brreg API error: ${res.status}`)
  return res.json()
}

export function useBrreg(params: UseBrregParams) {
  return useQuery({
    queryKey: ['brreg', params.fromDate, params.page, params.sort],
    queryFn: () => fetchEnheter(params),
    staleTime: 5 * 60 * 1000,
  })
}

async function fetchRoller(orgNr: string): Promise<EnhetRollerResponse> {
  const res = await fetch(`${BRREG_BASE}/enheter/${orgNr}/roller`, {
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) throw new Error(`Brreg roles API error: ${res.status}`)
  return res.json()
}

export function useEnhetRoller(orgNr: string | null) {
  return useQuery({
    queryKey: ['brreg-roller', orgNr],
    queryFn: () => fetchRoller(orgNr!),
    enabled: !!orgNr,
    staleTime: 10 * 60 * 1000,
  })
}
