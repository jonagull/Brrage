'use client'

import { useState } from 'react'
import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  FileText,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  Copy,
  CheckCheck,
  Tag,
  ChevronDown,
  ChevronUp,
  Phone,
  RefreshCw,
} from 'lucide-react'

// ─── Store ────────────────────────────────────────────────────────────────────

interface Script {
  id: string
  title: string
  body: string
  tag: string
  createdAt: string
  updatedAt: string
}

interface ScriptStore {
  scripts: Script[]
  addScript: (title: string, body: string, tag: string) => Script
  updateScript: (id: string, patch: Partial<Pick<Script, 'title' | 'body' | 'tag'>>) => void
  deleteScript: (id: string) => void
}

const useScriptStore = create<ScriptStore>()(
  devtools(
    persist(
      (set) => ({
        scripts: [
          {
            id: 'default_cold_call',
            title: 'Cold call — opener',
            tag: 'Phone',
            body: `Hei, [Navn]! Jeg heter [Ditt navn] og ringte fordi jeg så at [Bedriftsnavn] nylig ble registrert. Gratulerer!\n\nJeg jobber med nettsider for små bedrifter her i Norge, og jeg hjalp nettopp noen i [bransje] med å komme seg på nett raskt og rimelig.\n\nHar du allerede en nettside, eller er det noe du har tenkt på?`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: 'default_email',
            title: 'Cold email',
            tag: 'Email',
            body: `Hei [Navn],\n\nJeg heter [Ditt navn] og driver med nettsider for nye norske bedrifter.\n\nJeg la merke til at [Bedriftsnavn] nylig ble registrert — gratulerer med oppstarten!\n\nMange nye bedrifter undervurderer hvor mye en enkel, profesjonell nettside betyr for første inntrykk. Jeg kan hjelpe deg å komme deg på nett raskt, uten mye styr.\n\nHar du fem minutter for en rask prat denne uken?\n\nMed vennlig hilsen\n[Ditt navn]\n[Telefon]`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: 'default_objection_price',
            title: 'Objection — too expensive',
            tag: 'Objection',
            body: `Jeg forstår at det kan virke som en stor investering i starten.\n\nDet jeg hjelper folk med er ikke bare en nettside — det er en digital butikkfront som jobber for deg 24/7. En enkel side kan bety at du vinner de jobbene du ellers ville mistet til en konkurrent som allerede er på nett.\n\nJeg starter på 4 900 kr for en enkel landingsside, og de fleste nye bedrifter ser igjen investeringen på første kontrakt.\n\nVil du høre hva som er inkludert?`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        addScript: (title, body, tag) => {
          const s: Script = {
            id: `script_${Date.now()}`,
            title,
            body,
            tag,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
          set((state) => ({ scripts: [...state.scripts, s] }))
          return s
        },
        updateScript: (id, patch) =>
          set((state) => ({
            scripts: state.scripts.map((s) =>
              s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
            ),
          })),
        deleteScript: (id) =>
          set((state) => ({ scripts: state.scripts.filter((s) => s.id !== id) })),
      }),
      { name: 'script-storage' }
    ),
    { name: 'ScriptStore' }
  )
)

// ─── Pricing ──────────────────────────────────────────────────────────────────

const PACKAGES = [
  {
    name: 'Landingsside',
    price: '4 900',
    desc: 'Én rask side for å komme på nett',
    color: 'border-slate-200 bg-slate-50 dark:bg-slate-900/30',
    dot: 'bg-slate-400',
    includes: ['1 side', 'Mobilvennlig', 'Kontaktskjema', 'Levert på 5 dager'],
  },
  {
    name: 'Bedriftsside',
    price: '12 900',
    desc: 'Komplett nettside for din virksomhet',
    color: 'border-blue-200 bg-blue-50 dark:bg-blue-950/30',
    dot: 'bg-blue-500',
    includes: ['Opptil 5 sider', 'Galleri / bilder', 'SEO-grunnpakke', 'Google Maps'],
  },
  {
    name: 'Pro-pakke',
    price: '24 900',
    desc: 'Mer innhold, integrasjoner og støtte',
    color: 'border-violet-200 bg-violet-50 dark:bg-violet-950/30',
    dot: 'bg-violet-500',
    includes: ['Opptil 10 sider', 'Blogg / nyheter', 'Bookingsystem', '1 år support'],
  },
  {
    name: 'Nettbutikk',
    price: '49 900',
    desc: 'Full e-handel med betalingsløsning',
    color: 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30',
    dot: 'bg-emerald-500',
    includes: ['Ubegrenset produkter', 'Vipps / kortbetaling', 'Lagerhold', 'Ordrehåndtering'],
  },
]

function PricingGuide() {
  const [open, setOpen] = useState(true)

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-muted/20 hover:bg-muted/40 transition-colors text-left"
      >
        <Tag className="size-4 text-muted-foreground shrink-0" />
        <span className="font-semibold text-sm flex-1">Prisguide</span>
        <span className="text-xs text-muted-foreground mr-2">
          4 900 — 49 900 kr
        </span>
        {open ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
      </button>

      {open && (
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {PACKAGES.map((pkg) => (
            <div key={pkg.name} className={`rounded-lg border p-3.5 flex flex-col gap-2 ${pkg.color}`}>
              <div className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full shrink-0 ${pkg.dot}`} />
                <span className="font-semibold text-sm">{pkg.name}</span>
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight">{pkg.price}</span>
                <span className="text-sm text-muted-foreground ml-1">kr</span>
              </div>
              <p className="text-xs text-muted-foreground">{pkg.desc}</p>
              <ul className="flex flex-col gap-1 mt-0.5">
                {pkg.includes.map((item) => (
                  <li key={item} className="text-xs flex items-center gap-1.5">
                    <Check className="size-3 text-emerald-500 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Hype ─────────────────────────────────────────────────────────────────────

const HYPE = [
  'Every no gets you closer to a yes. Keep dialling.',
  'Your next best client just registered today.',
  'The money is in the follow-up. Don\'t stop.',
  'Make the call. The worst they can say is no.',
  'One good call can change your entire week.',
  'Stop scrolling. Start dialling.',
  'You\'re one pitch away from a new project.',
  'Consistency beats talent every single time.',
  'New companies registered today need you more than you need them.',
  'The early bird gets the client. Call before someone else does.',
  'Rejection is just redirection. On to the next.',
  'You\'ve done this before. You\'ll do it again. Go.',
  'They can\'t say yes if you don\'t ask.',
  'Today\'s cold call is next month\'s invoice.',
  'Five calls a day beats zero calls a day. Simple maths.',
  'You built something great. Go tell someone about it.',
  'The phone works both ways, but only if you pick it up.',
  'Doubt kills more dreams than failure ever will.',
]

function HypeBanner() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * HYPE.length))

  function next() {
    setIdx((i) => (i + 1) % HYPE.length)
  }

  return (
    <div className="rounded-xl border bg-gradient-to-r from-primary/5 to-primary/10 px-5 py-4 flex items-center gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{HYPE[idx]}</p>
      </div>
      <button
        onClick={next}
        className="shrink-0 text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-muted"
        title="Next"
      >
        <RefreshCw className="size-4" />
      </button>
    </div>
  )
}

// ─── Test number ──────────────────────────────────────────────────────────────

function TestCallCard() {
  return (
    <div className="rounded-xl border bg-card px-5 py-4 flex items-center gap-4">
      <div className="size-9 rounded-full bg-muted flex items-center justify-center shrink-0">
        <Phone className="size-4 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">Test your call setup</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Click the number below to verify iPhone Handoff works — this number is not real and won't connect.
        </p>
      </div>
      <a
        href="tel:+4700000000"
        className="shrink-0 px-3 py-1.5 rounded-lg border text-sm font-mono hover:bg-muted transition-colors"
      >
        +47 000 00 000
      </a>
    </div>
  )
}

// ─── Tags ─────────────────────────────────────────────────────────────────────

const TAG_COLORS: Record<string, string> = {
  Phone:     'bg-blue-50 text-blue-700 border-blue-200',
  Email:     'bg-violet-50 text-violet-700 border-violet-200',
  Objection: 'bg-orange-50 text-orange-700 border-orange-200',
  Follow:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  Other:     'bg-slate-50 text-slate-600 border-slate-200',
}

const TAGS = Object.keys(TAG_COLORS)

function TagBadge({ tag }: { tag: string }) {
  const color = TAG_COLORS[tag] ?? TAG_COLORS.Other
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${color}`}>
      {tag}
    </span>
  )
}

// ─── Copy button ──────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded hover:bg-muted"
      title="Copy to clipboard"
    >
      {copied ? <CheckCheck className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

// ─── Script Card ──────────────────────────────────────────────────────────────

function ScriptCard({ script }: { script: Script }) {
  const { updateScript, deleteScript } = useScriptStore()
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [titleDraft, setTitleDraft] = useState(script.title)
  const [bodyDraft, setBodyDraft] = useState(script.body)
  const [tagDraft, setTagDraft] = useState(script.tag)

  function save() {
    updateScript(script.id, {
      title: titleDraft.trim() || script.title,
      body: bodyDraft,
      tag: tagDraft,
    })
    setEditing(false)
  }

  function cancel() {
    setTitleDraft(script.title)
    setBodyDraft(script.body)
    setTagDraft(script.tag)
    setEditing(false)
  }

  return (
    <div className="rounded-xl border bg-card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-muted/20">
        {editing ? (
          <Input
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            className="h-7 text-sm font-medium flex-1"
            autoFocus
          />
        ) : (
          <span className="font-semibold text-sm flex-1 leading-tight">{script.title}</span>
        )}
        <TagBadge tag={editing ? tagDraft : script.tag} />
        <div className="flex items-center gap-1 shrink-0">
          {editing ? (
            <>
              <button onClick={save} className="text-emerald-600 hover:text-emerald-700 p-1 rounded hover:bg-muted" title="Save">
                <Check className="size-4" />
              </button>
              <button onClick={cancel} className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted" title="Cancel">
                <X className="size-4" />
              </button>
            </>
          ) : (
            <>
              <CopyButton text={script.body} />
              <button onClick={() => setEditing(true)} className="text-muted-foreground hover:text-foreground p-1 rounded hover:bg-muted" title="Edit">
                <Edit3 className="size-3.5" />
              </button>
              {confirmDelete ? (
                <>
                  <button onClick={() => deleteScript(script.id)} className="text-xs text-destructive font-semibold px-1.5 py-1 rounded hover:bg-muted">Remove</button>
                  <button onClick={() => setConfirmDelete(false)} className="text-xs text-muted-foreground px-1.5 py-1 rounded hover:bg-muted">Cancel</button>
                </>
              ) : (
                <button onClick={() => setConfirmDelete(true)} className="text-muted-foreground/40 hover:text-destructive p-1 rounded hover:bg-muted transition-colors" title="Delete">
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Body */}
      {editing ? (
        <div className="flex flex-col gap-3 p-4">
          {/* Tag picker */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground">Tag:</span>
            {TAGS.map((t) => (
              <button
                key={t}
                onClick={() => setTagDraft(t)}
                className={`px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors ${
                  tagDraft === t
                    ? (TAG_COLORS[t] ?? TAG_COLORS.Other) + ' ring-1 ring-current'
                    : 'border-border text-muted-foreground hover:border-foreground/40'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            className="w-full rounded-md border bg-background px-3 py-2.5 text-sm font-mono resize-y min-h-[200px] focus:outline-none focus:ring-2 focus:ring-ring leading-relaxed"
            value={bodyDraft}
            onChange={(e) => setBodyDraft(e.target.value)}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" onClick={cancel}>Cancel</Button>
            <Button size="sm" onClick={save}>Save</Button>
          </div>
        </div>
      ) : (
        <pre className="px-4 py-3 text-sm text-muted-foreground whitespace-pre-wrap font-sans leading-relaxed">
          {script.body}
        </pre>
      )}
    </div>
  )
}

// ─── New Script Form ──────────────────────────────────────────────────────────

function NewScriptForm({ onDone }: { onDone: () => void }) {
  const { addScript } = useScriptStore()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [tag, setTag] = useState('Other')

  function submit() {
    if (!title.trim() || !body.trim()) return
    addScript(title.trim(), body, tag)
    onDone()
  }

  return (
    <div className="rounded-xl border bg-card flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-muted/20">
        <Input
          placeholder="Script title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-7 text-sm font-medium flex-1"
          autoFocus
        />
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs text-muted-foreground">Tag:</span>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="text-xs border rounded px-2 py-1 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {TAGS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="p-4 flex flex-col gap-3">
        <textarea
          className="w-full rounded-md border bg-background px-3 py-2.5 text-sm font-mono resize-y min-h-[160px] focus:outline-none focus:ring-2 focus:ring-ring leading-relaxed"
          placeholder="Write your script here. Use [Navn], [Bedriftsnavn], [bransje] as placeholders…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onDone}>Cancel</Button>
          <Button size="sm" onClick={submit} disabled={!title.trim() || !body.trim()}>
            Save script
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ScriptsPage() {
  const { scripts } = useScriptStore()
  const [adding, setAdding] = useState(false)
  const [filterTag, setFilterTag] = useState<string>('all')

  const tagCounts = TAGS.reduce<Record<string, number>>((acc, t) => {
    acc[t] = scripts.filter((s) => s.tag === t).length
    return acc
  }, {})

  const filtered = filterTag === 'all' ? scripts : scripts.filter((s) => s.tag === filterTag)

  return (
    <div className="flex flex-col gap-6 p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="size-6" />
            Sales Scripts
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your call scripts, email templates, and objection handles. Click Copy to grab one before reaching out.
          </p>
        </div>
        <Button onClick={() => setAdding(true)} disabled={adding} className="gap-2 shrink-0">
          <Plus className="size-4" />
          New script
        </Button>
      </div>

      {/* Hype */}
      <HypeBanner />

      {/* Pricing guide */}
      <PricingGuide />

      {/* Test call */}
      <TestCallCard />

      {/* Filter tabs */}
      {scripts.length > 0 && (
        <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1 w-fit flex-wrap">
          <button
            onClick={() => setFilterTag('all')}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              filterTag === 'all' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All ({scripts.length})
          </button>
          {TAGS.filter((t) => tagCounts[t] > 0).map((t) => (
            <button
              key={t}
              onClick={() => setFilterTag(t)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                filterTag === t ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t} ({tagCounts[t]})
            </button>
          ))}
        </div>
      )}

      {/* New script form */}
      {adding && <NewScriptForm onDone={() => setAdding(false)} />}

      {/* Scripts */}
      {filtered.length === 0 && !adding && (
        <div className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">
          No scripts yet — hit "New script" to write your first pitch.
        </div>
      )}
      <div className="flex flex-col gap-4">
        {filtered.map((s) => <ScriptCard key={s.id} script={s} />)}
      </div>
    </div>
  )
}
