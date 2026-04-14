'use client'

import { useState, useMemo } from 'react'
import { usePipelineStore, useEnhetRoller } from '@shared'
import type { PipelineLead, PipelineStatus } from '@shared'
import { Button } from '@/components/ui/button'
import {
  Phone,
  Mail,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  User,
  Briefcase,
  CheckCheck,
  ThumbsDown,
  PhoneOff,
  PhoneMissed,
  PartyPopper,
  SkipForward,
} from 'lucide-react'

function formatPersonName(navn: { fornavn?: string; mellomnavn?: string; etternavn?: string }) {
  return [navn.fornavn, navn.mellomnavn, navn.etternavn].filter(Boolean).join(' ')
}

// ─── Lead card content, fetches its own roles ─────────────────────────────────

function DialCard({
  lead,
  index,
  total,
  onOutcome,
}: {
  lead: PipelineLead
  index: number
  total: number
  onOutcome: (outcome: 'skip' | 'no_answer' | 'not_interested' | 'interested' | 'booked') => void
}) {
  const { updateNotes } = usePipelineStore()
  const { company } = lead
  const [note, setNote] = useState(lead.notes)

  const { data: rollerData } = useEnhetRoller(company.organisasjonsnummer)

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
    ? company.hjemmeside.startsWith('http') ? company.hjemmeside : `https://${company.hjemmeside}`
    : null

  function saveNote(val: string) {
    setNote(val)
    updateNotes(company.organisasjonsnummer, val)
  }

  function handleOutcome(outcome: Parameters<typeof onOutcome>[0]) {
    updateNotes(company.organisasjonsnummer, note)
    onOutcome(outcome)
  }

  const hasPhone = !!(company.telefon || company.mobil)

  return (
    <div className="flex flex-col h-full">
      {/* Progress bar */}
      <div className="w-full bg-muted rounded-full h-1 mb-6">
        <div
          className="bg-primary h-1 rounded-full transition-all duration-300"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>

      {/* Counter */}
      <p className="text-xs text-muted-foreground text-center mb-4 font-medium tracking-wide uppercase">
        {index + 1} of {total}
      </p>

      {/* Main card */}
      <div className="flex-1 flex flex-col gap-5">
        {/* Company info */}
        <div className="text-center flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold leading-tight">{company.navn}</h1>
          {primaryPerson ? (
            <div>
              <p className="text-base font-medium text-foreground">{primaryPerson.name}</p>
              <p className="text-sm text-muted-foreground">{primaryPerson.role}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">Looking up contact…</p>
          )}
        </div>

        {/* Meta row */}
        <div className="flex items-center justify-center gap-3 flex-wrap text-sm text-muted-foreground">
          {company.naeringskode1 && (
            <span className="flex items-center gap-1">
              <Briefcase className="size-3.5" />
              {company.naeringskode1.beskrivelse}
            </span>
          )}
          {company.forretningsadresse?.poststed && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" />
              {company.forretningsadresse.poststed}
            </span>
          )}
        </div>

        {/* Contact buttons */}
        <div className="flex flex-col gap-3">
          {company.telefon && (
            <a
              href={`tel:${company.telefon}`}
              className="flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl py-4 text-lg font-semibold transition-colors shadow-lg shadow-green-500/20"
            >
              <Phone className="size-6" />
              {company.telefon}
            </a>
          )}
          {company.mobil && company.mobil !== company.telefon && (
            <a
              href={`tel:${company.mobil}`}
              className="flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 active:bg-green-700 text-white rounded-2xl py-4 text-lg font-semibold transition-colors shadow-lg shadow-green-500/20"
            >
              <Smartphone className="size-6" />
              {company.mobil}
            </a>
          )}
          {company.epostadresse && (
            <a
              href={`mailto:${company.epostadresse}`}
              className="flex items-center justify-center gap-3 border-2 rounded-2xl py-3.5 text-base font-medium transition-colors hover:bg-muted"
            >
              <Mail className="size-5" />
              {company.epostadresse}
            </a>
          )}
          {websiteHref && (
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              <Globe className="size-4" />
              {company.hjemmeside}
            </a>
          )}
          {!hasPhone && !company.epostadresse && (
            <div className="text-center text-sm text-muted-foreground py-4 rounded-xl border border-dashed">
              No contact info registered
            </div>
          )}
        </div>

        {/* Quick note */}
        <textarea
          className="w-full rounded-xl border bg-muted/30 px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder="Quick note about this call…"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={(e) => saveNote(e.target.value)}
        />
      </div>

      {/* Outcome buttons */}
      <div className="flex flex-col gap-2.5 pt-5">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={() => handleOutcome('no_answer')}
            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3.5 text-xs font-medium text-muted-foreground hover:border-slate-400 hover:text-foreground transition-colors active:bg-muted"
          >
            <PhoneMissed className="size-5" />
            No answer
          </button>
          <button
            onClick={() => handleOutcome('not_interested')}
            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3.5 text-xs font-medium text-rose-500 border-rose-200 hover:bg-rose-50 transition-colors active:bg-rose-100"
          >
            <ThumbsDown className="size-5" />
            Not interested
          </button>
          <button
            onClick={() => handleOutcome('interested')}
            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3.5 text-xs font-medium text-blue-600 border-blue-200 hover:bg-blue-50 transition-colors active:bg-blue-100"
          >
            <Phone className="size-5" />
            Interested
          </button>
          <button
            onClick={() => handleOutcome('booked')}
            className="flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3.5 text-xs font-medium text-emerald-600 border-emerald-200 hover:bg-emerald-50 transition-colors active:bg-emerald-100"
          >
            <CheckCheck className="size-5" />
            Booked
          </button>
        </div>
        <button
          onClick={() => handleOutcome('skip')}
          className="flex items-center justify-center gap-2 rounded-2xl py-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <SkipForward className="size-4" />
          Skip for now
        </button>
      </div>
    </div>
  )
}

// ─── Done screen ──────────────────────────────────────────────────────────────

function DoneScreen({ stats }: { stats: { noAnswer: number; notInterested: number; interested: number; booked: number; skipped: number } }) {
  const total = stats.noAnswer + stats.notInterested + stats.interested + stats.booked + stats.skipped
  const contacted = stats.noAnswer + stats.notInterested + stats.interested + stats.booked
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 text-center px-4">
      <PartyPopper className="size-14 text-yellow-500" />
      <div>
        <h2 className="text-2xl font-bold">That's the list.</h2>
        <p className="text-muted-foreground mt-1">You got through {contacted} leads today.</p>
      </div>
      <div className="w-full grid grid-cols-2 gap-3">
        {[
          { label: 'No answer', value: stats.noAnswer, color: 'text-muted-foreground' },
          { label: 'Not interested', value: stats.notInterested, color: 'text-rose-500' },
          { label: 'Interested', value: stats.interested, color: 'text-blue-600' },
          { label: 'Booked', value: stats.booked, color: 'text-emerald-600' },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4 flex flex-col gap-0.5">
            <span className={`text-2xl font-bold ${s.color}`}>{s.value}</span>
            <span className="text-xs text-muted-foreground">{s.label}</span>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Every no gets you closer to a yes.
      </p>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DialPage() {
  const { leads, moveLead } = usePipelineStore()

  const dialLeads = useMemo(() => {
    return Object.values(leads)
      .filter((l) => l.status === 'backlog' || l.status === 'contacting')
      .sort((a, b) => {
        // Phone-first, then mobile, then email, then no contact
        const aScore = (a.company.telefon || a.company.mobil) ? 2 : a.company.epostadresse ? 1 : 0
        const bScore = (b.company.telefon || b.company.mobil) ? 2 : b.company.epostadresse ? 1 : 0
        return bScore - aScore || a.addedAt.localeCompare(b.addedAt)
      })
  }, [leads])

  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const [stats, setStats] = useState({ noAnswer: 0, notInterested: 0, interested: 0, booked: 0, skipped: 0 })

  function advance() {
    if (index + 1 >= dialLeads.length) {
      setDone(true)
    } else {
      setIndex((i) => i + 1)
    }
  }

  function handleOutcome(outcome: 'skip' | 'no_answer' | 'not_interested' | 'interested' | 'booked') {
    const lead = dialLeads[index]
    const orgNr = lead.company.organisasjonsnummer

    if (outcome === 'no_answer') {
      moveLead(orgNr, 'contacting')
      setStats((s) => ({ ...s, noAnswer: s.noAnswer + 1 }))
    } else if (outcome === 'not_interested') {
      moveLead(orgNr, 'denied')
      setStats((s) => ({ ...s, notInterested: s.notInterested + 1 }))
    } else if (outcome === 'interested') {
      moveLead(orgNr, lead.status === 'backlog' ? 'contacting' : 'approved')
      setStats((s) => ({ ...s, interested: s.interested + 1 }))
    } else if (outcome === 'booked') {
      moveLead(orgNr, 'approved')
      setStats((s) => ({ ...s, booked: s.booked + 1 }))
    } else {
      setStats((s) => ({ ...s, skipped: s.skipped + 1 }))
    }

    advance()
  }

  if (dialLeads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 p-6 text-center">
        <PhoneOff className="size-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No leads to call</h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          Add leads from the AI Scanner or company browser, then come back here to start dialling.
        </p>
        <a href="/scan" className="text-sm text-primary hover:underline">Go to AI Scanner</a>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-2 shrink-0">
        <a href="/pipeline" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ChevronLeft className="size-4" />
          Pipeline
        </a>
        <span className="text-xs font-medium text-muted-foreground">Dial mode</span>
        {!done && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => index + 1 >= dialLeads.length ? setDone(true) : setIndex((i) => i + 1)}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-md mx-auto w-full">
        {done ? (
          <DoneScreen stats={stats} />
        ) : (
          <DialCard
            key={dialLeads[index]?.company.organisasjonsnummer}
            lead={dialLeads[index]}
            index={index}
            total={dialLeads.length}
            onOutcome={handleOutcome}
          />
        )}
      </div>
    </div>
  )
}
