'use client'

import { useState, useMemo } from 'react'
import { useBrreg, useEnhetRoller, usePipelineStore } from '@shared'
import type { Enhet, BrregSortOption, PipelineStatus } from '@shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet'
import {
  Globe,
  Phone,
  Mail,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Smartphone,
  Star,
  Building2,
  Hash,
  Calendar,
  Briefcase,
  User,
} from 'lucide-react'

function getDefaultFromDate() {
  const d = new Date()
  d.setDate(d.getDate() - 7)
  return d.toISOString().split('T')[0]
}

type OrgTypeFilter = 'all' | 'ENK' | 'AS' | 'FLI' | 'other'
type WebsiteFilter = 'any' | 'has' | 'none'

const STATUS_LABELS: Record<PipelineStatus, string> = {
  backlog: 'Backlog',
  contacting: 'Contacting',
  denied: 'Denied',
  approved: 'Approved',
  building: 'Building',
}

function formatAddress(company: Enhet) {
  const a = company.forretningsadresse
  if (!a) return null
  return [
    a.adresse?.join(', '),
    [a.postnummer, a.poststed].filter(Boolean).join(' '),
    a.kommune,
    a.land !== 'Norge' ? a.land : null,
  ]
    .filter(Boolean)
    .join(', ')
}

function formatPersonName(navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }) {
  return [navn.fornavn, navn.mellomnavn, navn.etternavn].filter(Boolean).join(' ')
}

function CompanyDetailSheet({
  company,
  open,
  onClose,
}: {
  company: Enhet | null
  open: boolean
  onClose: () => void
}) {
  const { leads, addLead, moveLead, removeLead, updateNotes } = usePipelineStore()
  const lead = company ? leads[company.organisasjonsnummer] : null
  const address = company ? formatAddress(company) : null
  const { data: rollerData, isLoading: rollerLoading } = useEnhetRoller(
    open ? (company?.organisasjonsnummer ?? null) : null
  )

  if (!company) return null

  const websiteHref = company.hjemmeside
    ? company.hjemmeside.startsWith('http')
      ? company.hjemmeside
      : `https://${company.hjemmeside}`
    : null

  // Flatten all active persons with their role label, deduplicated by name+role
  const people =
    rollerData?.rollegrupper?.flatMap((gruppe) =>
      gruppe.roller
        .filter((r) => !r.fratraadt && !r.avregistrert && r.person && !r.person.erDoed)
        .map((r) => ({
          name: formatPersonName(r.person!.navn),
          role: r.type.beskrivelse,
          roleKode: r.type.kode,
        }))
    ) ?? []

  // Prioritise: INNH (owner) and DAGL (CEO) first
  const PRIORITY = ['INNH', 'DAGL', 'LEDE']
  const sortedPeople = [...people].sort((a, b) => {
    const ai = PRIORITY.indexOf(a.roleKode)
    const bi = PRIORITY.indexOf(b.roleKode)
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
  })

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pr-8">
          <div className="flex items-start gap-2">
            <SheetTitle className="text-lg leading-tight flex-1">{company.navn}</SheetTitle>
            <button
              onClick={() => (lead ? removeLead(company.organisasjonsnummer) : addLead(company))}
              className={`shrink-0 mt-0.5 transition-colors ${
                lead
                  ? 'text-yellow-500 hover:text-yellow-600'
                  : 'text-muted-foreground hover:text-yellow-500'
              }`}
              title={lead ? 'Remove from pipeline' : 'Add to pipeline'}
            >
              <Star className={`size-5 ${lead ? 'fill-current' : ''}`} />
            </button>
          </div>
          <SheetDescription asChild>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <Badge variant="outline">{company.organisasjonsform.kode}</Badge>
              {company.naeringskode1 && (
                <Badge variant="outline" className="max-w-[260px] truncate">
                  {company.naeringskode1.beskrivelse}
                </Badge>
              )}
              <Badge variant={company.hjemmeside ? 'default' : 'secondary'}>
                {company.hjemmeside ? 'Has website' : 'No website'}
              </Badge>
            </div>
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 pb-2">
          {/* Pipeline status */}
          {lead && (
            <div className="rounded-lg border bg-muted/40 p-3 flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Pipeline status
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(STATUS_LABELS) as PipelineStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => moveLead(company.organisasjonsnummer, s)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      lead.status === s
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-primary/50'
                    }`}
                  >
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Core info */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2 text-sm">
              <Hash className="size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Org nr:</span>
              <span className="font-mono">{company.organisasjonsnummer}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Registered:</span>
              <span>{company.registreringsdatoEnhetsregisteret}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="size-4 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Form:</span>
              <span>
                {company.organisasjonsform.kode} — {company.organisasjonsform.beskrivelse}
              </span>
            </div>
            {company.naeringskode1 && (
              <div className="flex items-start gap-2 text-sm">
                <Briefcase className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <span className="text-muted-foreground shrink-0">Industry:</span>
                <span>
                  {company.naeringskode1.kode} — {company.naeringskode1.beskrivelse}
                </span>
              </div>
            )}
            {address && (
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <span>{address}</span>
              </div>
            )}
          </div>

          {/* People */}
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              People
            </p>
            {rollerLoading && (
              <div className="flex flex-col gap-1.5">
                {[1, 2].map((i) => (
                  <div key={i} className="h-5 rounded bg-muted animate-pulse w-3/4" />
                ))}
              </div>
            )}
            {!rollerLoading && sortedPeople.length === 0 && (
              <p className="text-sm text-muted-foreground italic">No registered persons found</p>
            )}
            {!rollerLoading && sortedPeople.map((p, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <User className="size-4 text-muted-foreground shrink-0" />
                <span className="font-medium">{p.name}</span>
                <span className="text-muted-foreground text-xs ml-auto shrink-0">{p.role}</span>
              </div>
            ))}
          </div>

          {/* Contact */}
          <div className="flex flex-col gap-2.5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Contact
            </p>
            {websiteHref ? (
              <a
                href={websiteHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
              >
                <Globe className="size-4 shrink-0" />
                <span className="truncate">{company.hjemmeside}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Globe className="size-4 shrink-0" />
                <span>No website registered</span>
              </div>
            )}
            {company.telefon && (
              <a
                href={`tel:${company.telefon}`}
                className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground"
              >
                <Phone className="size-4 shrink-0" />
                <span>{company.telefon}</span>
              </a>
            )}
            {company.mobil && (
              <a
                href={`tel:${company.mobil}`}
                className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground"
              >
                <Smartphone className="size-4 shrink-0" />
                <span>{company.mobil}</span>
              </a>
            )}
            {company.epostadresse && (
              <a
                href={`mailto:${company.epostadresse}`}
                className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground"
              >
                <Mail className="size-4 shrink-0" />
                <span>{company.epostadresse}</span>
              </a>
            )}
            {!company.telefon && !company.mobil && !company.epostadresse && !company.hjemmeside && (
              <p className="text-sm text-muted-foreground italic">No contact info registered</p>
            )}
          </div>

          {/* Notes — only when in pipeline */}
          {lead && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Notes
              </Label>
              <textarea
                className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none min-h-[80px] focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Add notes about this lead..."
                value={lead.notes}
                onChange={(e) => updateNotes(company.organisasjonsnummer, e.target.value)}
              />
            </div>
          )}
        </div>

        <SheetFooter className="px-4">
          {lead ? (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive w-full"
              onClick={() => {
                removeLead(company.organisasjonsnummer)
                onClose()
              }}
            >
              Remove from pipeline
            </Button>
          ) : (
            <Button
              size="sm"
              className="w-full"
              onClick={() => addLead(company)}
            >
              <Star className="size-4" />
              Add to pipeline
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function CompanyCard({
  company,
  onClick,
}: {
  company: Enhet
  onClick: () => void
}) {
  const { leads, addLead, removeLead } = usePipelineStore()
  const lead = leads[company.organisasjonsnummer]
  const address = formatAddress(company)

  return (
    <div
      className="rounded-xl border bg-card text-card-foreground shadow-sm p-4 flex flex-col gap-3 cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm leading-tight truncate" title={company.navn}>
            {company.navn}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">{company.organisasjonsnummer}</p>
        </div>
        <div className="flex items-center gap-1.5">
          {lead && (
            <Badge variant="outline" className="text-xs shrink-0 text-yellow-600 border-yellow-400">
              {STATUS_LABELS[lead.status]}
            </Badge>
          )}
          <button
            className={`shrink-0 transition-colors ${
              lead ? 'text-yellow-500 hover:text-yellow-600' : 'text-muted-foreground hover:text-yellow-500'
            }`}
            onClick={(e) => {
              e.stopPropagation()
              lead ? removeLead(company.organisasjonsnummer) : addLead(company)
            }}
            title={lead ? 'Remove from pipeline' : 'Add to pipeline'}
          >
            <Star className={`size-4 ${lead ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Badge variant="outline" className="text-xs">
          {company.organisasjonsform.kode}
        </Badge>
        {company.naeringskode1 && (
          <Badge
            variant="outline"
            className="text-xs truncate max-w-[180px]"
            title={company.naeringskode1.beskrivelse}
          >
            {company.naeringskode1.beskrivelse}
          </Badge>
        )}
      </div>

      {address && (
        <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3 mt-0.5 shrink-0" />
          <span className="line-clamp-2">{address}</span>
        </div>
      )}

      <div className="flex flex-col gap-1">
        {company.hjemmeside && (
          <div className="flex items-center gap-1.5 text-xs text-blue-600">
            <Globe className="size-3 shrink-0" />
            <span className="truncate">{company.hjemmeside}</span>
          </div>
        )}
        {company.telefon && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Phone className="size-3 shrink-0" />
            <span>{company.telefon}</span>
          </div>
        )}
        {company.mobil && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Smartphone className="size-3 shrink-0" />
            <span>{company.mobil}</span>
          </div>
        )}
        {company.epostadresse && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="size-3 shrink-0" />
            <span className="truncate">{company.epostadresse}</span>
          </div>
        )}
      </div>

      <div className="mt-auto pt-2 border-t flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {company.registreringsdatoEnhetsregisteret}
        </span>
        <Badge variant={company.hjemmeside ? 'default' : 'secondary'} className="text-xs">
          {company.hjemmeside ? 'Has website' : 'No website'}
        </Badge>
      </div>
    </div>
  )
}

export default function CompaniesPage() {
  const [fromDate, setFromDate] = useState(getDefaultFromDate)
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState<BrregSortOption>('registreringsdatoEnhetsregisteret,desc')
  const [orgTypeFilter, setOrgTypeFilter] = useState<OrgTypeFilter>('all')
  const [websiteFilter, setWebsiteFilter] = useState<WebsiteFilter>('any')
  const [contactOnly, setContactOnly] = useState(false)
  const [nameSearch, setNameSearch] = useState('')
  const [selectedCompany, setSelectedCompany] = useState<Enhet | null>(null)

  const { data, isLoading, isError } = useBrreg({ fromDate, page, sort })

  const companies = data?._embedded?.enheter ?? []
  const totalPages = data?.page.totalPages ?? 0
  const totalElements = data?.page.totalElements ?? 0

  const filtered = useMemo(() => {
    return companies.filter((c) => {
      if (orgTypeFilter !== 'all') {
        if (orgTypeFilter === 'other') {
          if (['ENK', 'AS', 'FLI'].includes(c.organisasjonsform.kode)) return false
        } else {
          if (c.organisasjonsform.kode !== orgTypeFilter) return false
        }
      }
      if (websiteFilter === 'has' && !c.hjemmeside) return false
      if (websiteFilter === 'none' && c.hjemmeside) return false
      if (contactOnly && !c.telefon && !c.mobil && !c.epostadresse) return false
      if (nameSearch && !c.navn.toLowerCase().includes(nameSearch.toLowerCase())) return false
      return true
    })
  }, [companies, orgTypeFilter, websiteFilter, contactOnly, nameSearch])

  function handleSortChange(newSort: BrregSortOption) {
    setSort(newSort)
    setPage(0)
  }

  function handleDateChange(date: string) {
    setFromDate(date)
    setPage(0)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">New Companies</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Newly registered Norwegian companies — find leads without a website.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border bg-card p-4 flex flex-wrap gap-4 items-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fromDate" className="text-xs">From date</Label>
          <Input
            id="fromDate"
            type="date"
            value={fromDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="h-8 text-sm w-40"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Sort</Label>
          <select
            value={sort}
            onChange={(e) => handleSortChange(e.target.value as BrregSortOption)}
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="registreringsdatoEnhetsregisteret,desc">Newest first</option>
            <option value="registreringsdatoEnhetsregisteret,asc">Oldest first</option>
            <option value="navn,asc">Name A–Z</option>
            <option value="navn,desc">Name Z–A</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Org type</Label>
          <select
            value={orgTypeFilter}
            onChange={(e) => setOrgTypeFilter(e.target.value as OrgTypeFilter)}
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="all">All</option>
            <option value="ENK">ENK</option>
            <option value="AS">AS</option>
            <option value="FLI">FLI</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Website</Label>
          <select
            value={websiteFilter}
            onChange={(e) => setWebsiteFilter(e.target.value as WebsiteFilter)}
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="any">Any</option>
            <option value="has">Has website</option>
            <option value="none">No website</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nameSearch" className="text-xs">Name search</Label>
          <Input
            id="nameSearch"
            type="text"
            placeholder="Search name..."
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
            className="h-8 text-sm w-44"
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer select-none pb-0.5">
          <input
            type="checkbox"
            checked={contactOnly}
            onChange={(e) => setContactOnly(e.target.checked)}
            className="size-4"
          />
          Has contact info
        </label>
      </div>

      {/* Stats */}
      {!isLoading && !isError && (
        <p className="text-xs text-muted-foreground">
          Showing {filtered.length} of {companies.length} on this page &mdash;{' '}
          {totalElements.toLocaleString()} total results
        </p>
      )}

      {/* Grid */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="rounded-xl border bg-card p-4 h-52 animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          Failed to load companies. Check your connection and try again.
        </div>
      )}

      {!isLoading && !isError && filtered.length === 0 && (
        <div className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">
          No companies match the current filters.
        </div>
      )}

      {!isLoading && !isError && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((company) => (
            <CompanyCard
              key={company.organisasjonsnummer}
              company={company}
              onClick={() => setSelectedCompany(company)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            <ChevronLeft className="size-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page + 1} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
          >
            Next
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}

      <CompanyDetailSheet
        company={selectedCompany}
        open={!!selectedCompany}
        onClose={() => setSelectedCompany(null)}
      />
    </div>
  )
}
