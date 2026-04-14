import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'

const BRREG_BASE = 'https://data.brreg.no/enhetsregisteret/api'

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set')
  return new Anthropic({ apiKey })
}

async function fetchCompanies(date: string) {
  const results: unknown[] = []
  for (let page = 0; page < 3; page++) {
    const url = new URL(`${BRREG_BASE}/enheter`)
    url.searchParams.set('fraRegistreringsdatoEnhetsregisteret', date)
    url.searchParams.set('tilRegistreringsdatoEnhetsregisteret', date)
    url.searchParams.set('size', '50')
    url.searchParams.set('page', String(page))
    url.searchParams.set('sort', 'registreringsdatoEnhetsregisteret,desc')

    const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
    if (!res.ok) break
    const data = await res.json()
    const batch: unknown[] = data._embedded?.enheter ?? []
    results.push(...batch)
    if (batch.length < 50) break
  }
  return results as import('@shared').Enhet[]
}

function formatCompanyForPrompt(c: import('@shared').Enhet) {
  const parts = [
    `${c.organisasjonsnummer} | ${c.navn}`,
    `Type: ${c.organisasjonsform.kode}`,
  ]
  if (c.naeringskode1) parts.push(`Industry: ${c.naeringskode1.beskrivelse}`)
  if (c.forretningsadresse?.poststed) parts.push(`Location: ${c.forretningsadresse.poststed}`)
  parts.push(`Website: ${c.hjemmeside ? c.hjemmeside : 'NONE'}`)
  const contact = [c.telefon, c.mobil, c.epostadresse].filter(Boolean)
  parts.push(`Contact: ${contact.length ? contact.join(', ') : 'NONE'}`)
  return parts.join(' | ')
}

// Tool definition — the SDK validates and parses the input, guaranteeing valid JSON
const LEADS_TOOL: Anthropic.Tool = {
  name: 'record_leads',
  description: 'Submit the identified sales lead candidates.',
  input_schema: {
    type: 'object',
    properties: {
      summary: {
        type: 'string',
        description: 'Brief 1-2 sentence overview of what you found today.',
      },
      candidates: {
        type: 'array',
        description: 'Best leads sorted by score descending. Max 20, score >= 50 only.',
        items: {
          type: 'object',
          properties: {
            organisasjonsnummer: { type: 'string' },
            score: { type: 'number', description: '0-100' },
            priority: { type: 'string', enum: ['high', 'medium'] },
            reason: { type: 'string', description: '1-2 sentence explanation of why this is a good lead.' },
          },
          required: ['organisasjonsnummer', 'score', 'priority', 'reason'],
        },
      },
    },
    required: ['summary', 'candidates'],
  },
}

export const DEFAULT_SYSTEM_PROMPT = `You are a sales assistant helping a web developer find new business leads in Norway.

You are given a list of newly registered Norwegian companies from Brreg (the official business register). Your job is to identify the most promising candidates who are likely to need a website built.

Scoring criteria — a good lead:
- Has NO website registered (essential — if they already have one, it's a harder sell)
- Has contact info (phone/mobile/email) so they can actually be reached
- Is in an industry that clearly benefits from a web presence: services, trades, food, health, beauty, retail, consulting, construction, real estate, fitness, education, events, cleaning, etc.
- Is ENK (sole trader) or AS (limited company) — these are the most likely customers
- Name suggests a real operating business, not a holding company or investment vehicle

Return at most 20 candidates with score >= 50, sorted by score descending. Use the record_leads tool to submit your analysis.`

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}))
  const date: string = body.date ?? new Date().toISOString().split('T')[0]
  const systemPrompt: string = body.systemPrompt?.trim() || DEFAULT_SYSTEM_PROMPT

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))

      try {
        send({ type: 'status', message: `Fetching companies registered on ${date}…` })

        const companies = await fetchCompanies(date)

        if (companies.length === 0) {
          send({ type: 'error', message: 'No companies found for this date.' })
          controller.close()
          return
        }

        send({ type: 'status', message: `Found ${companies.length} companies. Asking Claude to find the best leads…` })

        const companyList = companies.map(formatCompanyForPrompt).join('\n')
        const client = getClient()

        // Use tool use — the SDK parses and validates the input, so we never get malformed JSON
        // Note: thinking cannot be combined with forced tool_choice
        const response = await client.messages.create({
          model: 'claude-opus-4-6',
          max_tokens: 8000,
          system: systemPrompt,
          tools: [LEADS_TOOL],
          tool_choice: { type: 'any' },
          messages: [
            {
              role: 'user',
              content: `Here are ${companies.length} companies registered on ${date}. Identify the best web development leads:\n\n${companyList}`,
            },
          ],
        })

        // Find the tool_use block — the SDK guarantees it's valid JSON
        const toolUse = response.content.find((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use')
        if (!toolUse) {
          send({ type: 'error', message: 'Claude did not return the expected leads data.' })
          controller.close()
          return
        }

        const parsed = toolUse.input as {
          summary: string
          candidates: Array<{
            organisasjonsnummer: string
            score: number
            priority: 'high' | 'medium'
            reason: string
          }>
        }

        // Attach full company data to each candidate
        const companyMap = Object.fromEntries(companies.map((c) => [c.organisasjonsnummer, c]))
        const enriched = parsed.candidates
          .filter((c) => companyMap[c.organisasjonsnummer])
          .map((c) => ({ ...c, company: companyMap[c.organisasjonsnummer] }))

        send({
          type: 'result',
          summary: parsed.summary,
          candidates: enriched,
          scannedCount: companies.length,
          date,
        })
      } catch (err) {
        send({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unknown error',
        })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
