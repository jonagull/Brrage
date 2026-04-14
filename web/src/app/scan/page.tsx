'use client'

import { useState, useMemo } from 'react'
import { usePipelineStore, useScanStore } from '@shared'
import type { Enhet, PipelineStatus, ScanCandidate, SavedScan } from '@shared'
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
  Star,
  Sparkles,
  Globe,
  Phone,
  Mail,
  MapPin,
  Smartphone,
  ExternalLink,
  Building2,
  Hash,
  Calendar,
  Briefcase,
  User,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2,
  ChevronRight,
  History,
} from 'lucide-react'
import { useEnhetRoller } from '@shared'

const DEFAULT_PROMPT = `You are a sales assistant helping a web developer find new business leads in Norway.

You are given a list of newly registered Norwegian companies from Brreg (the official business register). Your job is to identify the most promising candidates who are likely to need a website built.

Scoring criteria — a good lead:
- Has NO website registered (essential — if they already have one, it's a harder sell)
- Has contact info (phone/mobile/email) so they can actually be reached
- Is in an industry that clearly benefits from a web presence: services, trades, food, health, beauty, retail, consulting, construction, real estate, fitness, education, events, cleaning, etc.
- Is ENK (sole trader) or AS (limited company) — these are the most likely customers
- Name suggests a real operating business, not a holding company or investment vehicle

You must return a JSON object with this exact structure:
{
  "summary": "Brief 1-2 sentence overview of what you found today",
  "candidates": [
    {
      "organisasjonsnummer": "string",
      "score": number (0-100),
      "priority": "high" | "medium",
      "reason": "1-2 sentence explanation of why this is a good lead"
    }
  ]
}

Return at most 20 candidates, sorted by score descending. Only include companies with score >= 50.
Only output the JSON object — no other text.`

function getToday() {
  return new Date().toISOString().split('T')[0]
}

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
  ].filter(Boolean).join(', ')
}

function formatPersonName(navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }) {
  return [navn.fornavn, navn.mellomnavn, navn.etternavn].filter(Boolean).join(' ')
}

// ─── Detail Sheet ────────────────────────────────────────────────────────────

function CandidateDetailSheet({
  candidate,
  open,
  onClose,
}: {
  candidate: ScanCandidate | null
  open: boolean
  onClose: () => void
}) {
  const { leads, addLead, moveLead, removeLead, updateNotes } = usePipelineStore()
  const company = candidate?.company ?? null
  const lead = company ? leads[company.organisasjonsnummer] : null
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

  if (!company || !candidate) return null

  const websiteHref = company.hjemmeside
    ? company.hjemmeside.startsWith('http')
      ? company.hjemmeside
      : `https://${company.hjemmeside}`
    : null

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pr-8">
          <div className="flex items-start gap-2">
            <SheetTitle className="text-lg leading-tight flex-1">{company.navn}</SheetTitle>
            <button
              onClick={() => (lead ? removeLead(company.organisasjonsnummer) : addLead(company))}
              className={`shrink-0 mt-0.5 transition-colors ${
                lead ? 'text-yellow-500 hover:text-yellow-600' : 'text-muted-foreground hover:text-yellow-500'
              }`}
            >
              <Star className={`size-5 ${lead ? 'fill-current' : ''}`} />
            </button>
          </div>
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
          {/* AI analysis */}
          <div className="rounded-lg border bg-muted/40 p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <Sparkles className="size-3" />
              Claude's assessment
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-bold ${
                candidate.score >= 80 ? 'text-green-600' : candidate.score >= 65 ? 'text-yellow-600' : 'text-muted-foreground'
              }`}>
                {candidate.score}
              </span>
              <Badge variant={candidate.priority === 'high' ? 'default' : 'secondary'}>
                {candidate.priority} priority
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{candidate.reason}</p>
          </div>

          {/* Pipeline status */}
          {lead && (
            <div className="rounded-lg border bg-muted/40 p-3 flex flex-col gap-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Pipeline status</p>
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

          {lead && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Notes</Label>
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
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive w-full"
              onClick={() => { removeLead(company.organisasjonsnummer); onClose() }}>
              Remove from pipeline
            </Button>
          ) : (
            <Button size="sm" className="w-full" onClick={() => addLead(company)}>
              <Star className="size-4" />
              Add to pipeline
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// ─── Candidate Card ───────────────────────────────────────────────────────────

function CandidateCard({
  candidate,
  seenInScans,
  onClick,
}: {
  candidate: ScanCandidate
  seenInScans: number
  onClick: () => void
}) {
  const { leads, addLead, removeLead } = usePipelineStore()
  const lead = leads[candidate.company.organisasjonsnummer]
  const { company } = candidate

  return (
    <div
      onClick={onClick}
      className={`rounded-xl border bg-card shadow-sm p-4 flex flex-col gap-3 cursor-pointer hover:border-primary/50 hover:shadow-md transition-all ${
        candidate.priority === 'high' ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-yellow-400'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm leading-tight truncate">{company.navn}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{company.organisasjonsnummer}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-lg font-bold leading-none ${
            candidate.score >= 80 ? 'text-green-600' : 'text-yellow-600'
          }`}>
            {candidate.score}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); lead ? removeLead(company.organisasjonsnummer) : addLead(company) }}
            className={`transition-colors ${lead ? 'text-yellow-500 hover:text-yellow-600' : 'text-muted-foreground hover:text-yellow-500'}`}
          >
            <Star className={`size-4 ${lead ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="outline" className="text-xs">{company.organisasjonsform.kode}</Badge>
        {company.naeringskode1 && (
          <Badge variant="outline" className="text-xs truncate max-w-[180px]" title={company.naeringskode1.beskrivelse}>
            {company.naeringskode1.beskrivelse}
          </Badge>
        )}
        {seenInScans >= 2 && (
          <Badge variant="outline" className="text-xs text-orange-600 border-orange-400" title={`Appeared in ${seenInScans} scans`}>
            Recurring ×{seenInScans}
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground line-clamp-2">{candidate.reason}</p>
      <div className="flex items-center gap-2 flex-wrap">
        {company.telefon && <Phone className="size-3 text-muted-foreground" />}
        {company.mobil && <Smartphone className="size-3 text-muted-foreground" />}
        {company.epostadresse && <Mail className="size-3 text-muted-foreground" />}
        {company.hjemmeside && <Globe className="size-3 text-blue-500" />}
        {company.forretningsadresse?.poststed && (
          <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto">
            <MapPin className="size-3" />{company.forretningsadresse.poststed}
          </span>
        )}
      </div>
      {lead && (
        <div className="pt-1 border-t">
          <Badge variant="outline" className="text-xs text-yellow-600 border-yellow-400">
            {STATUS_LABELS[lead.status]}
          </Badge>
        </div>
      )}
    </div>
  )
}

// ─── Results Panel ────────────────────────────────────────────────────────────

function ResultsPanel({
  scan,
  seenMap,
  onSelectCandidate,
}: {
  scan: SavedScan
  seenMap: Record<string, number>
  onSelectCandidate: (c: ScanCandidate) => void
}) {
  const { leads, addLead } = usePipelineStore()
  const high = scan.candidates.filter((c) => c.priority === 'high')
  const medium = scan.candidates.filter((c) => c.priority === 'medium')
  const highNotInPipeline = high.filter((c) => !leads[c.organisasjonsnummer])

  return (
    <div className="flex flex-col gap-6">
      {/* Summary banner */}
      <div className="rounded-xl border bg-muted/40 p-4 flex items-start gap-3">
        <Sparkles className="size-4 text-yellow-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium">
            {scan.scannedCount} companies scanned on {scan.date} — {scan.candidates.length} leads found
          </p>
          <p className="text-sm text-muted-foreground mt-0.5">{scan.summary}</p>
        </div>
      </div>

      {high.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <span className="size-2 rounded-full bg-green-500 inline-block" />
              High Priority ({high.length})
            </h2>
            {highNotInPipeline.length > 0 && (
              <Button
                variant="outline" size="sm"
                className="h-7 gap-1.5 text-xs ml-auto"
                onClick={() => highNotInPipeline.forEach((c) => addLead(c.company))}
              >
                <Star className="size-3" />
                Add all {highNotInPipeline.length} to pipeline
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {high.map((c) => (
              <CandidateCard
                key={c.organisasjonsnummer}
                candidate={c}
                seenInScans={seenMap[c.organisasjonsnummer] ?? 0}
                onClick={() => onSelectCandidate(c)}
              />
            ))}
          </div>
        </div>
      )}

      {medium.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <span className="size-2 rounded-full bg-yellow-400 inline-block" />
            Medium Priority ({medium.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {medium.map((c) => (
              <CandidateCard
                key={c.organisasjonsnummer}
                candidate={c}
                seenInScans={seenMap[c.organisasjonsnummer] ?? 0}
                onClick={() => onSelectCandidate(c)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── History Accordion ────────────────────────────────────────────────────────

function HistorySection({
  scans,
  viewingId,
  onLoad,
  onDelete,
}: {
  scans: SavedScan[]
  viewingId: string | null
  onLoad: (scan: SavedScan) => void
  onDelete: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (scans.length === 0) return null

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      {/* Header toggle */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
      >
        <History className="size-4 text-muted-foreground shrink-0" />
        <span className="font-semibold text-sm flex-1">Scan History</span>
        <span className="text-xs text-muted-foreground mr-2">{scans.length} saved</span>
        {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t divide-y">
          {scans.map((scan) => {
            const high = scan.candidates.filter((c) => c.priority === 'high').length
            const isExpanded = expandedId === scan.id
            const isViewing = viewingId === scan.id
            const scannedAt = new Date(scan.scannedAt).toLocaleString('no-NO', {
              day: '2-digit', month: '2-digit', year: 'numeric',
              hour: '2-digit', minute: '2-digit',
            })

            return (
              <div key={scan.id} className={isViewing ? 'bg-primary/5' : ''}>
                {/* Row */}
                <div className="flex items-center gap-3 px-4 py-3 text-sm">
                  <button
                    className="flex-1 min-w-0 text-left flex items-center gap-3"
                    onClick={() => setExpandedId(isExpanded ? null : scan.id)}
                  >
                    {isExpanded
                      ? <ChevronDown className="size-3.5 text-muted-foreground shrink-0" />
                      : <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />
                    }
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium">{scan.date}</span>
                        <span className="text-xs text-muted-foreground">{scannedAt}</span>
                        {isViewing && (
                          <Badge variant="outline" className="text-xs text-primary border-primary/40 py-0">
                            Viewing
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{scan.summary}</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className="text-xs">{scan.candidates.length} leads</Badge>
                    {high > 0 && (
                      <Badge className="text-xs bg-green-600 hover:bg-green-600">{high} high</Badge>
                    )}
                    <Button
                      variant={isViewing ? 'secondary' : 'outline'}
                      size="sm"
                      className="h-7 px-2.5 text-xs"
                      onClick={() => onLoad(scan)}
                    >
                      {isViewing ? 'Viewing' : 'View'}
                    </Button>
                    <button
                      onClick={() => onDelete(scan.id)}
                      className="text-muted-foreground/40 hover:text-destructive transition-colors"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-10 pb-3 text-xs text-muted-foreground flex flex-wrap gap-4 border-t bg-muted/20 pt-2.5">
                    <span>{scan.scannedCount} companies scanned</span>
                    <span>{scan.candidates.length} leads total</span>
                    <span>{high} high priority</span>
                    <span>{scan.candidates.length - high} medium priority</span>
                    <span className="ml-auto italic line-clamp-2 max-w-xs">{scan.summary}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ScanPage() {
  const { scans, customPrompt, deleteScan, setCustomPrompt, startScan, scanRunning, scanStatusMsg, scanError } = useScanStore()

  const [date, setDate] = useState(getToday)
  const [selected, setSelected] = useState<ScanCandidate | null>(null)
  const [viewingScan, setViewingScan] = useState<SavedScan | null>(null)

  const [promptOpen, setPromptOpen] = useState(false)
  const [promptDraft, setPromptDraft] = useState<string>(customPrompt ?? DEFAULT_PROMPT)

  const activePrompt = customPrompt ?? DEFAULT_PROMPT
  const isCustomized = customPrompt !== null && customPrompt !== DEFAULT_PROMPT

  // The scan currently shown in the results area
  const displayedScan = viewingScan ?? scans[0] ?? null

  // Count how many saved scans each org nr appears in
  const seenMap = useMemo(() => {
    const map: Record<string, number> = {}
    for (const scan of scans) {
      for (const c of scan.candidates) {
        map[c.organisasjonsnummer] = (map[c.organisasjonsnummer] ?? 0) + 1
      }
    }
    return map
  }, [scans])

  function openPromptEditor() {
    setPromptDraft(customPrompt ?? DEFAULT_PROMPT)
    setPromptOpen(true)
  }

  function savePrompt() {
    const trimmed = promptDraft.trim()
    setCustomPrompt(trimmed === DEFAULT_PROMPT.trim() ? null : trimmed)
    setPromptOpen(false)
  }

  function handleStartScan() {
    startScan(date, activePrompt)
    // Clear any manually loaded scan so we'll show the new result when it lands
    setViewingScan(null)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="size-6 text-yellow-500" />
          AI Lead Scanner
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Claude scans newly registered companies and surfaces the best web development leads.
          You can navigate away while a scan runs.
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-xl border bg-card p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="scanDate" className="text-xs">Date to scan</Label>
            <Input
              id="scanDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-8 text-sm w-40"
              disabled={scanRunning}
            />
          </div>
          <Button onClick={handleStartScan} disabled={scanRunning} className="gap-2">
            <Sparkles className="size-4" />
            {scanRunning ? 'Scanning…' : 'Scan with Claude'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={`gap-1.5 ml-auto ${isCustomized ? 'border-yellow-400 text-yellow-700' : ''}`}
            onClick={openPromptEditor}
            disabled={scanRunning}
          >
            {isCustomized ? '✦ Custom prompt' : 'Edit prompt'}
            {promptOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </Button>
        </div>

        {/* Prompt editor */}
        {promptOpen && (
          <div className="flex flex-col gap-3 pt-2 border-t">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Prompt sent to Claude</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Edit how Claude evaluates companies. Keep the JSON output format intact.
                </p>
              </div>
              <Button variant="ghost" size="sm" className="gap-1.5 shrink-0"
                onClick={() => setPromptDraft(DEFAULT_PROMPT)}>
                <RotateCcw className="size-3" />
                Reset to default
              </Button>
            </div>
            <textarea
              className="w-full rounded-md border bg-background px-3 py-2.5 text-sm font-mono resize-y min-h-[280px] focus:outline-none focus:ring-2 focus:ring-ring"
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              spellCheck={false}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => setPromptOpen(false)}>Cancel</Button>
              <Button size="sm" onClick={savePrompt}>Save prompt</Button>
            </div>
          </div>
        )}
      </div>

      {/* Running status */}
      {scanRunning && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="size-4 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
          <span>{scanStatusMsg ?? 'Scanning…'}</span>
          <span className="text-xs">— you can navigate to other pages, a notification will appear when done.</span>
        </div>
      )}

      {scanError && !scanRunning && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {scanError}
        </div>
      )}

      {/* Results */}
      {displayedScan ? (
        <ResultsPanel
          scan={displayedScan}
          seenMap={seenMap}
          onSelectCandidate={setSelected}
        />
      ) : !scanRunning && (
        <div className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">
          Hit "Scan with Claude" to find the best leads for today.
        </div>
      )}

      {/* Scan history */}
      <HistorySection
        scans={scans}
        viewingId={viewingScan?.id ?? null}
        onLoad={(scan) => setViewingScan(scan)}
        onDelete={(id) => {
          deleteScan(id)
          if (viewingScan?.id === id) setViewingScan(null)
        }}
      />

      <CandidateDetailSheet
        candidate={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
