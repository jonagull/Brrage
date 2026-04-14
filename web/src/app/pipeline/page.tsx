'use client'

import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDroppable } from '@dnd-kit/core'
import { usePipelineStore, useEnhetRoller } from '@shared'
import type { PipelineStatus, PipelineLead, Enhet } from '@shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  Trash2,
  ExternalLink,
  MapPin,
  User,
  GripVertical,
  Building2,
  Hash,
  Calendar,
  Briefcase,
  Download,
  LayoutList,
  LayoutGrid,
} from 'lucide-react'

const COLUMNS: { status: PipelineStatus; label: string; dot: string }[] = [
  { status: 'backlog',    label: 'Backlog',    dot: 'bg-slate-400' },
  { status: 'contacting', label: 'Contacting', dot: 'bg-blue-500' },
  { status: 'denied',     label: 'Denied',     dot: 'bg-rose-400' },
  { status: 'approved',   label: 'Approved',   dot: 'bg-emerald-500' },
  { status: 'building',   label: 'Building',   dot: 'bg-violet-500' },
]

const STATUS_LABELS: Record<PipelineStatus, string> = Object.fromEntries(
  COLUMNS.map((c) => [c.status, c.label])
) as Record<PipelineStatus, string>

function formatPersonName(navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }) {
  return [navn.fornavn, navn.mellomnavn, navn.etternavn].filter(Boolean).join(' ')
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
              {(Object.keys(STATUS_LABELS) as PipelineStatus[]).map((s) => (
                <button
                  key={s}
                  onClick={() => moveLead(company.organisasjonsnummer, s)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    currentLead.status === s
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-primary/50'
                  }`}
                >
                  {STATUS_LABELS[s]}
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

// ─── Kanban Card ─────────────────────────────────────────────────────────────

function KanbanCard({
  lead,
  onRemove,
  onOpen,
  isDragging = false,
  compact = false,
}: {
  lead: PipelineLead
  onRemove: () => void
  onOpen: () => void
  isDragging?: boolean
  compact?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: lead.company.organisasjonsnummer,
  })
  const [confirming, setConfirming] = useState(false)
  const { company } = lead

  // Fetch roles for detailed view only (cached by TanStack Query, free on re-renders)
  const { data: rollerData } = useEnhetRoller(compact ? null : company.organisasjonsnummer)
  const PRIORITY_ROLES = ['INNH', 'DAGL', 'LEDE']
  const primaryPerson = rollerData?.rollegrupper
    ?.flatMap((g) =>
      g.roller
        .filter((r) => !r.fratraadt && !r.avregistrert && r.person && !r.person.erDoed)
        .map((r) => ({
          name: formatPersonName(r.person!.navn),
          role: r.type.beskrivelse,
          kode: r.type.kode,
        }))
    )
    .sort((a, b) => {
      const ai = PRIORITY_ROLES.indexOf(a.kode)
      const bi = PRIORITY_ROLES.indexOf(b.kode)
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
    })[0] ?? null

  const websiteHref = company.hjemmeside
    ? company.hjemmeside.startsWith('http')
      ? company.hjemmeside
      : `https://${company.hjemmeside}`
    : null

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  }

  // Shared footer: confirm removal or action buttons
  function Footer({ stopEvents }: { stopEvents?: boolean }) {
    const stop = stopEvents
      ? {
          onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
          onClick: (e: React.MouseEvent) => e.stopPropagation(),
        }
      : {}
    return (
      <div className="border-t px-2 py-1.5 flex items-center gap-1" {...stop}>
        {confirming ? (
          <>
            <span className="text-xs text-muted-foreground flex-1 pl-1">Remove this lead?</span>
            <Button
              variant="ghost" size="sm"
              className="h-6 px-2.5 text-xs"
              onClick={(e) => { e.stopPropagation(); setConfirming(false) }}
            >
              Cancel
            </Button>
            <Button
              variant="ghost" size="sm"
              className="h-6 px-2.5 text-xs text-destructive hover:text-destructive font-semibold"
              onClick={(e) => { e.stopPropagation(); onRemove() }}
            >
              Remove
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost" size="sm"
              className="h-6 px-2 text-xs flex-1"
              onClick={(e) => { e.stopPropagation(); onOpen() }}
            >
              Open
            </Button>
            <Button
              variant="ghost" size="sm"
              className="h-6 px-1.5 text-muted-foreground/40 hover:text-destructive transition-colors"
              onClick={(e) => { e.stopPropagation(); setConfirming(true) }}
              title="Remove from pipeline"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        )}
      </div>
    )
  }

  if (compact) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className="rounded-lg border bg-card shadow-sm text-sm flex flex-col touch-none cursor-grab active:cursor-grabbing select-none"
        onClick={onOpen}
      >
        {/* Row 1: name only */}
        <div className="px-3 pt-2.5 pb-1 flex items-center gap-2">
          <GripVertical className="size-3.5 text-muted-foreground/25 shrink-0" />
          <span className="font-medium min-w-0 truncate">{company.navn}</span>
        </div>

        {/* Row 2: contact + type + actions */}
        <div
          className="px-3 pb-2 flex items-center gap-2 pl-8"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {company.telefon && (
            <a href={`tel:${company.telefon}`} className="text-muted-foreground hover:text-foreground">
              <Phone className="size-3.5" />
            </a>
          )}
          {company.mobil && (
            <a href={`tel:${company.mobil}`} className="text-muted-foreground hover:text-foreground">
              <Smartphone className="size-3.5" />
            </a>
          )}
          {company.epostadresse && (
            <a href={`mailto:${company.epostadresse}`} className="text-muted-foreground hover:text-foreground">
              <Mail className="size-3.5" />
            </a>
          )}
          {websiteHref && (
            <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-600">
              <Globe className="size-3.5" />
            </a>
          )}
          <Badge variant="outline" className="text-xs">{company.organisasjonsform.kode}</Badge>
          <div className="ml-auto flex items-center gap-1">
            {confirming ? (
              <>
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); setConfirming(false) }}
                  className="text-xs text-muted-foreground hover:text-foreground px-1"
                >
                  Cancel
                </button>
                <button
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); onRemove() }}
                  className="text-xs text-destructive font-semibold hover:underline px-1"
                >
                  Remove
                </button>
              </>
            ) : (
              <button
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => { e.stopPropagation(); setConfirming(true) }}
                className="text-muted-foreground/30 hover:text-destructive transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="rounded-lg border bg-card shadow-sm text-sm flex flex-col touch-none cursor-grab active:cursor-grabbing select-none"
      onClick={onOpen}
    >
      <div className="p-3 flex flex-col gap-2.5">
        {/* Header: name + type */}
        <div className="flex items-start gap-2">
          <GripVertical className="size-4 text-muted-foreground/25 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <span className="font-semibold leading-tight text-sm line-clamp-2">{company.navn}</span>
            {company.naeringskode1 && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {company.naeringskode1.beskrivelse}
              </p>
            )}
          </div>
          <Badge variant="outline" className="text-xs shrink-0">{company.organisasjonsform.kode}</Badge>
        </div>

        {/* Info lines — click targets stop drag + card-open */}
        <div
          className="flex flex-col gap-1.5 pl-6 text-xs"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {primaryPerson && (
            <div className="flex items-start gap-1.5">
              <User className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-medium text-foreground truncate">{primaryPerson.name}</span>
                <span className="text-muted-foreground font-normal">{primaryPerson.role}</span>
              </div>
            </div>
          )}
          {company.telefon && (
            <a href={`tel:${company.telefon}`} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
              <Phone className="size-3.5 shrink-0" />
              <span>{company.telefon}</span>
            </a>
          )}
          {company.mobil && (
            <a href={`tel:${company.mobil}`} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
              <Smartphone className="size-3.5 shrink-0" />
              <span>{company.mobil}</span>
            </a>
          )}
          {company.epostadresse && (
            <a href={`mailto:${company.epostadresse}`} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
              <Mail className="size-3.5 shrink-0" />
              <span className="truncate">{company.epostadresse}</span>
            </a>
          )}
          {websiteHref ? (
            <a href={websiteHref} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 transition-colors">
              <Globe className="size-3.5 shrink-0" />
              <span className="truncate">{company.hjemmeside}</span>
            </a>
          ) : (
            <div className="flex items-center gap-1.5 text-muted-foreground/50">
              <Globe className="size-3.5 shrink-0" />
              <span>No website</span>
            </div>
          )}
          {company.forretningsadresse?.poststed && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              <span>{company.forretningsadresse.poststed}</span>
            </div>
          )}
        </div>

        {lead.notes && (
          <p className="text-xs text-muted-foreground pl-6 line-clamp-2 italic border-t pt-2">
            {lead.notes}
          </p>
        )}
      </div>

      <Footer stopEvents />
    </div>
  )
}

// Overlay card shown while dragging
function DragOverlayCard({ lead }: { lead: PipelineLead }) {
  const { company } = lead
  return (
    <div className="rounded-lg border bg-card shadow-xl text-sm p-3 w-56 rotate-2 opacity-95 cursor-grabbing">
      <span className="font-medium text-sm line-clamp-2">{company.navn}</span>
      {company.naeringskode1 && (
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
          {company.naeringskode1.beskrivelse}
        </p>
      )}
    </div>
  )
}

// ─── Droppable Column ─────────────────────────────────────────────────────────

function KanbanColumn({
  status,
  label,
  dot,
  leads,
  onRemove,
  onOpen,
  activeId,
  compact,
}: {
  status: PipelineStatus
  label: string
  dot: string
  leads: PipelineLead[]
  onRemove: (orgNr: string) => void
  onOpen: (lead: PipelineLead) => void
  activeId: string | null
  compact: boolean
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <div
      ref={setNodeRef}
      className={`rounded-xl border bg-card flex flex-col min-h-[200px] transition-all ${
        isOver ? 'ring-2 ring-primary/30 shadow-md' : ''
      }`}
    >
      {/* Column header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full shrink-0 ${dot}`} />
          <span className="font-semibold text-sm">{label}</span>
        </div>
        <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5 font-medium">
          {leads.length}
        </span>
      </div>

      {/* Divider */}
      <div className="mx-3 mb-3 border-t" />

      {/* Cards */}
      <div className="px-3 pb-3 flex flex-col gap-2 flex-1">
        <SortableContext
          items={leads.map((l) => l.company.organisasjonsnummer)}
          strategy={verticalListSortingStrategy}
        >
          {leads.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-6">
              {isOver ? 'Drop here' : 'Empty'}
            </p>
          )}
          {leads.map((lead) => (
            <KanbanCard
              key={lead.company.organisasjonsnummer}
              lead={lead}
              onRemove={() => onRemove(lead.company.organisasjonsnummer)}
              onOpen={() => onOpen(lead)}
              isDragging={activeId === lead.company.organisasjonsnummer}
              compact={compact}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PipelinePage() {
  const { leads, moveLead, removeLead } = usePipelineStore()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [selectedLead, setSelectedLead] = useState<PipelineLead | null>(null)
  const [compact, setCompact] = useState(false)

  const allLeads = Object.values(leads)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const byStatus = (status: PipelineStatus) =>
    allLeads
      .filter((l) => l.status === status)
      .sort((a, b) => a.addedAt.localeCompare(b.addedAt))

  const activeLead = activeId ? leads[activeId] ?? null : null

  function onDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string)
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null)
    const { active, over } = event
    if (!over) return
    const orgNr = active.id as string
    const overId = over.id as string
    const isColumn = COLUMNS.some((c) => c.status === overId)
    if (isColumn) {
      moveLead(orgNr, overId as PipelineStatus)
    } else {
      const targetLead = leads[overId]
      if (targetLead && targetLead.status !== leads[orgNr]?.status) {
        moveLead(orgNr, targetLead.status)
      }
    }
  }

  function exportCSV() {
    const header = ['Name', 'Org Nr', 'Type', 'Industry', 'Phone', 'Mobile', 'Email', 'Website', 'City', 'Status', 'Notes', 'Added']
    const rows = allLeads.map((l) => [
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
    a.download = `pipeline-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-6 p-6 h-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pipeline</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {allLeads.length === 0
              ? 'Star companies from New Companies or AI Scanner to add them here.'
              : `${allLeads.length} lead${allLeads.length !== 1 ? 's' : ''} in your pipeline. Drag cards between columns.`}
          </p>
        </div>
        {allLeads.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {/* View toggle */}
            <div className="flex items-center rounded-lg border bg-muted/40 p-0.5 gap-0.5">
              <button
                onClick={() => setCompact(false)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  !compact ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Detailed view"
              >
                <LayoutGrid className="size-3.5" />
                Detailed
              </button>
              <button
                onClick={() => setCompact(true)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  compact ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Compact view"
              >
                <LayoutList className="size-3.5" />
                Compact
              </button>
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
              <Download className="size-4" />
              Export CSV
            </Button>
          </div>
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
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
            {COLUMNS.map(({ status, label, dot }) => (
              <KanbanColumn
                key={status}
                status={status}
                label={label}
                dot={dot}
                leads={byStatus(status)}
                onRemove={(orgNr) => removeLead(orgNr)}
                onOpen={(lead) => setSelectedLead(lead)}
                activeId={activeId}
                compact={compact}
              />
            ))}
          </div>

          <DragOverlay>
            {activeLead ? <DragOverlayCard lead={activeLead} /> : null}
          </DragOverlay>
        </DndContext>
      )}

      <LeadDetailSheet
        lead={selectedLead}
        open={!!selectedLead}
        onClose={() => setSelectedLead(null)}
      />
    </div>
  )
}
