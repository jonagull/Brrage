'use client'

import { useState, useMemo } from 'react'
import { usePipelineStore, useEnhetRoller } from '@shared'
import type { PipelineStatus, PipelineLead, Enhet } from '@shared'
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
  Smartphone,
  ExternalLink,
  MapPin,
  User,
  Building2,
  Hash,
  Calendar,
  Briefcase,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Search,
  Download,
  LayoutList,
} from 'lucide-react'

const STATUS_CONFIG: Record<PipelineStatus, { label: string; color: string }> = {
  backlog:    { label: 'Backlog',    color: 'bg-slate-100 text-slate-700 border-slate-300' },
  contacting: { label: 'Contacting', color: 'bg-blue-50 text-blue-700 border-blue-300' },
  denied:     { label: 'Denied',     color: 'bg-rose-50 text-rose-700 border-rose-300' },
  approved:   { label: 'Approved',   color: 'bg-emerald-50 text-emerald-700 border-emerald-300' },
  building:   { label: 'Building',   color: 'bg-violet-50 text-violet-700 border-violet-300' },
}

const ALL_STATUSES = Object.keys(STATUS_CONFIG) as PipelineStatus[]

type SortKey = 'name' | 'status' | 'industry' | 'city' | 'added' | 'type'
type SortDir = 'asc' | 'desc'

function formatAddress(company: Enhet) {
  const a = company.forretningsadresse
  if (!a) return null
  return [
    a.adresse?.join(', '),
    [a.postnummer, a.poststed].filter(Boolean).join(' '),
    a.kommune,
  ].filter(Boolean).join(', ')
}

function formatPersonName(navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }) {
  return [navn.fornavn, navn.mellomnavn, navn.etternavn].filter(Boolean).join(' ')
}

// ─── Detail Sheet ────────────────────────────────────────────────────────────

function LeadDetailSheet({
  lead,
  open,
  onClose,
}: {
  lead: PipelineLead | null
  open: boolean
  onClose: () => void
}) {
  const { leads, moveLead, removeLead, updateNotes } = usePipelineStore()
  const company = lead?.company ?? null
  const currentLead = company ? leads[company.organisasjonsnummer] : null
  const address = company ? formatAddress(company) : null

  const { data: rollerData, isLoading: rollerLoading } = useEnhetRoller(
    open ? (company?.organisasjonsnummer ?? null) : null
  )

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

  const PRIORITY_ROLES = ['INNH', 'DAGL', 'LEDE']
  const sortedPeople = [...people].sort((a, b) => {
    const ai = PRIORITY_ROLES.indexOf(a.roleKode)
    const bi = PRIORITY_ROLES.indexOf(b.roleKode)
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
  })

  if (!company || !currentLead) return null

  const websiteHref = company.hjemmeside
    ? company.hjemmeside.startsWith('http')
      ? company.hjemmeside
      : `https://${company.hjemmeside}`
    : null

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pr-8">
          <SheetTitle className="text-lg leading-tight">{company.navn}</SheetTitle>
          <SheetDescription asChild>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <Badge variant="outline">{company.organisasjonsform.kode}</Badge>
              {company.naeringskode1 && (
                <Badge variant="outline" className="max-w-[240px] truncate">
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
          <div className="rounded-lg border bg-muted/40 p-3 flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Pipeline status</p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => moveLead(company.organisasjonsnummer, s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    currentLead.status === s
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-primary/50'
                  }`}
                >
                  {STATUS_CONFIG[s].label}
                </button>
              ))}
            </div>
          </div>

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
              <span>{company.organisasjonsform.kode} — {company.organisasjonsform.beskrivelse}</span>
            </div>
            {company.naeringskode1 && (
              <div className="flex items-start gap-2 text-sm">
                <Briefcase className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <span className="text-muted-foreground shrink-0">Industry:</span>
                <span>{company.naeringskode1.kode} — {company.naeringskode1.beskrivelse}</span>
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
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">People</p>
            {rollerLoading && (
              <div className="flex flex-col gap-1.5">
                {[1, 2].map((i) => <div key={i} className="h-5 rounded bg-muted animate-pulse w-3/4" />)}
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
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Contact</p>
            {websiteHref ? (
              <a href={websiteHref} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                <Globe className="size-4 shrink-0" />
                <span className="truncate">{company.hjemmeside}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Globe className="size-4 shrink-0" /><span>No website registered</span>
              </div>
            )}
            {company.telefon && (
              <a href={`tel:${company.telefon}`} className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground">
                <Phone className="size-4 shrink-0" /><span>{company.telefon}</span>
              </a>
            )}
            {company.mobil && (
              <a href={`tel:${company.mobil}`} className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground">
                <Smartphone className="size-4 shrink-0" /><span>{company.mobil}</span>
              </a>
            )}
            {company.epostadresse && (
              <a href={`mailto:${company.epostadresse}`} className="flex items-center gap-2 text-sm hover:text-foreground text-muted-foreground">
                <Mail className="size-4 shrink-0" /><span>{company.epostadresse}</span>
              </a>
            )}
          </div>

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Notes</Label>
            <textarea
              className="w-full rounded-md border bg-background px-3 py-2 text-sm resize-none min-h-[80px] focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="Add notes about this lead..."
              value={currentLead.notes}
              onChange={(e) => updateNotes(company.organisasjonsnummer, e.target.value)}
            />
          </div>
        </div>

        <SheetFooter className="px-4">
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive w-full"
            onClick={() => { removeLead(company.organisasjonsnummer); onClose() }}
          >
            Remove from pipeline
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// ─── Sort indicator ───────────────────────────────────────────────────────────

function SortIcon({ col, sortKey, sortDir }: { col: SortKey; sortKey: SortKey; sortDir: SortDir }) {
  if (col !== sortKey) return <ChevronsUpDown className="size-3.5 text-muted-foreground/40" />
  return sortDir === 'asc'
    ? <ChevronUp className="size-3.5 text-foreground" />
    : <ChevronDown className="size-3.5 text-foreground" />
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LeadsPage() {
  const { leads, removeLead } = usePipelineStore()
  const [selectedLead, setSelectedLead] = useState<PipelineLead | null>(null)
  const [statusFilter, setStatusFilter] = useState<PipelineStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('added')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const allLeads = Object.values(leads)

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const filtered = useMemo(() => {
    let list = allLeads

    if (statusFilter !== 'all') {
      list = list.filter((l) => l.status === statusFilter)
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((l) =>
        l.company.navn.toLowerCase().includes(q) ||
        l.company.organisasjonsnummer.includes(q) ||
        l.company.naeringskode1?.beskrivelse.toLowerCase().includes(q) ||
        l.company.forretningsadresse?.poststed?.toLowerCase().includes(q) ||
        l.notes.toLowerCase().includes(q)
      )
    }

    list = [...list].sort((a, b) => {
      let av = ''
      let bv = ''
      switch (sortKey) {
        case 'name':     av = a.company.navn; bv = b.company.navn; break
        case 'status':   av = a.status; bv = b.status; break
        case 'industry': av = a.company.naeringskode1?.beskrivelse ?? ''; bv = b.company.naeringskode1?.beskrivelse ?? ''; break
        case 'city':     av = a.company.forretningsadresse?.poststed ?? ''; bv = b.company.forretningsadresse?.poststed ?? ''; break
        case 'type':     av = a.company.organisasjonsform.kode; bv = b.company.organisasjonsform.kode; break
        case 'added':    av = a.addedAt; bv = b.addedAt; break
      }
      const cmp = av.localeCompare(bv, 'no')
      return sortDir === 'asc' ? cmp : -cmp
    })

    return list
  }, [allLeads, statusFilter, search, sortKey, sortDir])

  function exportCSV() {
    const header = ['Name', 'Org Nr', 'Type', 'Industry', 'Phone', 'Mobile', 'Email', 'Website', 'City', 'Status', 'Notes', 'Added']
    const rows = filtered.map((l) => [
      l.company.navn,
      l.company.organisasjonsnummer,
      l.company.organisasjonsform.kode,
      l.company.naeringskode1?.beskrivelse ?? '',
      l.company.telefon ?? '',
      l.company.mobil ?? '',
      l.company.epostadresse ?? '',
      l.company.hjemmeside ?? '',
      l.company.forretningsadresse?.poststed ?? '',
      l.status,
      l.notes,
      l.addedAt,
    ])
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `leads-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function Th({ col, label, className = '' }: { col: SortKey; label: string; className?: string }) {
    return (
      <th
        className={`px-3 py-2.5 text-left text-xs font-medium text-muted-foreground select-none cursor-pointer hover:text-foreground transition-colors whitespace-nowrap ${className}`}
        onClick={() => handleSort(col)}
      >
        <span className="flex items-center gap-1">
          {label}
          <SortIcon col={col} sortKey={sortKey} sortDir={sortDir} />
        </span>
      </th>
    )
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: allLeads.length }
    for (const s of ALL_STATUSES) c[s] = allLeads.filter((l) => l.status === s).length
    return c
  }, [allLeads])

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <LayoutList className="size-6" />
            Leads
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            All {allLeads.length} pipeline leads in one view. Click a row to open details.
          </p>
        </div>
        {allLeads.length > 0 && (
          <Button variant="outline" size="sm" className="gap-2 shrink-0" onClick={exportCSV}>
            <Download className="size-4" />
            Export CSV
          </Button>
        )}
      </div>

      {allLeads.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">
          No leads yet — go to{' '}
          <a href="/companies" className="underline text-foreground">New Companies</a>
          {' '}or{' '}
          <a href="/scan" className="underline text-foreground">AI Scanner</a>
          {' '}and star the ones you want to pursue.
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Status tabs */}
            <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  statusFilter === 'all'
                    ? 'bg-background shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All ({counts.all})
              </button>
              {ALL_STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? 'bg-background shadow-sm text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {STATUS_CONFIG[s].label} ({counts[s]})
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative ml-auto">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search leads…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-8 text-sm w-52"
              />
            </div>
          </div>

          {/* Table */}
          <div className="rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b">
                  <tr>
                    <Th col="name" label="Company" className="min-w-[200px]" />
                    <Th col="type" label="Type" />
                    <Th col="industry" label="Industry" className="min-w-[160px]" />
                    <th className="px-3 py-2.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Contact
                    </th>
                    <Th col="city" label="City" />
                    <Th col="status" label="Status" />
                    <Th col="added" label="Added" className="min-w-[100px]" />
                    <th className="px-3 py-2.5 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">
                        No leads match the current filters.
                      </td>
                    </tr>
                  )}
                  {filtered.map((lead) => {
                    const c = lead.company
                    const websiteHref = c.hjemmeside
                      ? c.hjemmeside.startsWith('http') ? c.hjemmeside : `https://${c.hjemmeside}`
                      : null
                    const statusCfg = STATUS_CONFIG[lead.status]
                    return (
                      <tr
                        key={c.organisasjonsnummer}
                        className="hover:bg-muted/30 cursor-pointer transition-colors group"
                        onClick={() => setSelectedLead(lead)}
                      >
                        <td className="px-3 py-3">
                          <div className="font-medium leading-tight">{c.navn}</div>
                          {lead.notes && (
                            <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1 italic">
                              {lead.notes}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="outline" className="text-xs">{c.organisasjonsform.kode}</Badge>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground max-w-[200px]">
                          <span className="line-clamp-2">{c.naeringskode1?.beskrivelse ?? '—'}</span>
                        </td>
                        <td className="px-3 py-3">
                          <div
                            className="flex items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {websiteHref && (
                              <a href={websiteHref} target="_blank" rel="noopener noreferrer"
                                className="text-blue-500 hover:text-blue-600" title={c.hjemmeside}>
                                <Globe className="size-3.5" />
                              </a>
                            )}
                            {c.telefon && (
                              <a href={`tel:${c.telefon}`} className="text-muted-foreground hover:text-foreground" title={c.telefon}>
                                <Phone className="size-3.5" />
                              </a>
                            )}
                            {c.mobil && (
                              <a href={`tel:${c.mobil}`} className="text-muted-foreground hover:text-foreground" title={c.mobil}>
                                <Smartphone className="size-3.5" />
                              </a>
                            )}
                            {c.epostadresse && (
                              <a href={`mailto:${c.epostadresse}`} className="text-muted-foreground hover:text-foreground" title={c.epostadresse}>
                                <Mail className="size-3.5" />
                              </a>
                            )}
                            {!websiteHref && !c.telefon && !c.mobil && !c.epostadresse && (
                              <span className="text-xs text-muted-foreground/50">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {c.forretningsadresse?.poststed ?? '—'}
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusCfg.color}`}>
                            {statusCfg.label}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(lead.addedAt).toLocaleDateString('no-NO')}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <ExternalLink className="size-3.5 text-muted-foreground/30 group-hover:text-muted-foreground transition-colors" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {filtered.length > 0 && (
              <div className="px-4 py-2.5 border-t bg-muted/20 text-xs text-muted-foreground">
                Showing {filtered.length} of {allLeads.length} leads
              </div>
            )}
          </div>
        </>
      )}

      <LeadDetailSheet
        lead={selectedLead}
        open={!!selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </div>
  )
}
