# BrregThing — Norwegian Business Lead Tool

A personal sales tool for a web developer targeting newly registered Norwegian companies. Pulls live data from the public Brreg API, uses Claude AI to score and surface the best leads, and gives you a full workflow from discovery to closing — all running locally in your browser.

---

## What it does

### New Companies
Browse every company registered in Norway on any given date. Filter by org type (ENK, AS, etc.), industry, whether they have a website, whether they have contact info, and more. Click any company to see full details — registered address, owners/directors pulled from the Brreg roles API, phone, email, website — and star it to add it to your pipeline.

### AI Scanner
Pick a date and let Claude scan all newly registered companies. Claude scores each one (0–100) based on how likely they are to need a website built: no website registered, reachable contact info, the right kind of business. Results come back sorted into **High Priority** and **Medium Priority** leads.

The scan runs in the background — you can navigate to other pages and a toast notification pops up when it finishes. All scans are saved and browsable in a history accordion on the scan page. A "Recurring" badge appears on leads that keep showing up across multiple scans (still uncontacted, still a good fit).

One-click **Add all high-priority to pipeline** button to bulk-star the best results.

### Pipeline (Kanban)
Drag-and-drop kanban board: **Backlog → Contacting → Denied → Approved → Building**.

Toggle between two views:
- **Detailed** — full card showing owner name, phone, email, website, city each on their own line
- **Compact** — two-row card: company name on top, contact icons + type below

Click any card to open a detail sheet with the full company info, status switcher, notes, and registered persons. Remove requires a confirmation to prevent accidental deletes. Export the full pipeline to CSV.

### Leads (Table view)
All pipeline leads in a sortable, filterable table — easier to scan across many leads at once. Sort by any column, filter by status, search across name/industry/city/notes. Click a row to open the detail sheet. CSV export respects the active filter.

### Scripts
Your sales pitch library. Write and store call scripts, email templates, and objection handles. Tag each one (Phone / Email / Objection / Follow-up / Other), copy with one click before reaching out, edit inline, delete with confirmation.

Comes pre-loaded with Norwegian-language starters:
- Cold call opener
- Cold email
- Price objection handle

**Prisguide** (pricing reference card, always visible while on a call):

| Package | Price |
|---|---|
| Landingsside — 1-page site, delivered in 5 days | 4 900 kr |
| Bedriftsside — 5 pages, gallery, SEO, Google Maps | 12 900 kr |
| Pro-pakke — 10 pages, blog, booking, 1 year support | 24 900 kr |
| Nettbutikk — full e-commerce, Vipps/card payment | 49 900 kr |

Rotating hype messages to psych you up before dialling. Test number widget (+47 000 00 000) to verify iPhone call handoff without accidentally ringing a real contact.

---

## Tech stack

| Layer | What |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS v4 + shadcn/ui (Radix primitives) |
| State | Zustand with localStorage persistence |
| Data fetching | TanStack Query |
| AI | Anthropic Claude Opus (`@anthropic-ai/sdk`) — tool use for guaranteed valid JSON output |
| Drag and drop | @dnd-kit |
| Auth backend | .NET 9 Web API + PostgreSQL + JWT |
| Data source | [Brreg Enhetsregisteret API](https://data.brreg.no/enhetsregisteret/api/dokumentasjon/index.html) — public, no key needed |

---

## Getting started

### Prerequisites
- Node 18+ and pnpm 8+
- .NET 9 SDK
- Docker (for the PostgreSQL database)
- An [Anthropic API key](https://console.anthropic.com/) for the AI scanner

### First-time setup
```bash
./setup.sh
```
Installs dependencies, starts the database, runs migrations, and starts both services.

### Subsequent starts
```bash
./start.sh
```

### Environment
Create `web/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:5158
ANTHROPIC_API_KEY=sk-ant-...
```

### URLs
- App: http://localhost:3000
- Backend API + docs: http://localhost:5158/scalar/v1

---

## Project structure

```
brregThing/
├── web/                            # Next.js frontend
│   ├── src/app/
│   │   ├── companies/              # Company browser with filters
│   │   ├── pipeline/               # Drag-and-drop kanban board
│   │   ├── leads/                  # Sortable table view
│   │   ├── scan/                   # AI scanner + history
│   │   ├── scripts/                # Sales scripts + pricing guide
│   │   └── api/ai-scan/            # Next.js API route (SSE stream + Claude)
│   ├── src/components/
│   │   ├── AppSidebar.tsx          # Navigation (icon-only when collapsed)
│   │   ├── CallConfirmProvider.tsx # Global tel: link confirmation modal
│   │   └── ScanRunner.tsx          # Background scan executor + toast
│   └── shared/
│       ├── stores/                 # Zustand: auth, pipeline, scan
│       ├── hooks/                  # useBrreg, useEnhetRoller
│       └── types/                  # Brreg API TypeScript types
└── BackendApi/                     # .NET 9 — JWT auth only
    ├── Controllers/                # AuthController, UserController
    ├── Services/                   # AuthService, JwtService, UserService
    ├── Repositories/               # EF Core data access
    └── Entities/                   # Domain models
```

---

## How the AI scanner works

1. Fetches up to 150 companies registered on the selected date from Brreg (3 pages × 50)
2. Formats each company as a compact text line: org nr, name, type, industry, location, website, contact info
3. Sends the full list to Claude Opus with an evaluation prompt using **tool use** — Claude calls a `record_leads` tool with a typed schema, which guarantees structurally valid JSON output (no brittle regex parsing)
4. The API route streams status events back via SSE; the `ScanRunner` component (mounted globally in the app shell) processes them in the background regardless of which page you're on
5. On completion the scan is auto-saved to localStorage and a toast notification appears with a direct link to the results

---

## iPhone calling

All phone numbers in the app are `tel:` links. Clicking one shows a confirmation modal before dialling. To route calls through your iPhone from the Mac:

1. **iPhone** → Settings → Phone → Calls on Other Devices → enable your Mac
2. **Mac** → FaceTime → Settings → Calls from iPhone → enable
3. Both devices on the same Wi-Fi and signed into the same Apple ID

Use the test number on the Scripts page to verify the setup without calling a real contact.

---

## Development commands

```bash
# Frontend (from web/)
pnpm dev          # Dev server with Turbopack
pnpm build        # Production build
pnpm lint         # ESLint
pnpm format       # Prettier

# Backend (from BackendApi/)
dotnet run
dotnet ef migrations add <Name>
dotnet ef database update

# Database
docker compose up -d    # Start PostgreSQL
docker compose down     # Stop
```
# Brrage
