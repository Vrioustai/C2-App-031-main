import type { ContentView, Room, RoomWithScore, ItinerarySource, Package, ComboResult } from './types'

const JSON_BLOCK_RE = /```json\s*([\s\S]*?)```/g
const JSON_BLOCK_STRIP_RE = /```json\s*[\s\S]*?```/g
// Strip partial ```json blocks that haven't closed yet (during streaming)
const PARTIAL_JSON_BLOCK_RE = /\n?```json[\s\S]*$/
const AGENT_STEP_RE = /\[AGENT: ([^\]]+)\]/g

// Strip bare JSON that starts at the first { containing a known data key.
// Works during streaming (partial JSON) and after completion (full JSON).
const BARE_JSON_START_RE = /\n?\s*\{[\s\S]*?"(?:rooms|booking_ready|itinerary_context|packages_context|combo_context|ai_instruction)"/

function stripBareJson(text: string): string {
  const m = BARE_JSON_START_RE.exec(text)
  if (!m) return text
  return text.slice(0, m.index).trimEnd()
}

export interface ProcessedContent {
  steps: string[]
  display: string
}

export function processAiContent(content: string): ProcessedContent {
  const steps: string[] = []
  const withoutSteps = content.replace(AGENT_STEP_RE, (_, label: string) => {
    steps.push(label)
    return ''
  })
  const display = stripBareJson(
    withoutSteps.replace(JSON_BLOCK_STRIP_RE, '').replace(PARTIAL_JSON_BLOCK_RE, '')
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { steps, display }
}

export function tryParseContentView(content: string): ContentView {
  const matches = Array.from(content.matchAll(JSON_BLOCK_RE))
  if (!matches.length) return null

  const parsed = matches.flatMap((m) => {
    try { return [JSON.parse(m[1])] } catch { return [] }
  })

  // booking_ready wins over everything
  for (const raw of parsed) {
    if (raw.booking_ready === true && raw.room) {
      return { type: 'booking_form', room: raw.room as Room }
    }
  }
  for (const raw of parsed) {
    if (raw.comparison && Array.isArray(raw.comparison)) {
      return { type: 'comparison', rooms: raw.comparison as RoomWithScore[] }
    }
  }
  for (const raw of parsed) {
    if (raw.rooms && Array.isArray(raw.rooms)) {
      return { type: 'match_scores', rooms: raw.rooms as RoomWithScore[] }
    }
  }
  for (const raw of parsed) {
    if (raw.itinerary_context) {
      const ctx = raw.itinerary_context
      return {
        type: 'itinerary',
        city: ctx.city ?? '',
        days: ctx.days ?? 1,
        adults: ctx.adults ?? 2,
        children: ctx.children ?? 0,
        sources: (ctx.sources ?? ctx.web_sources ?? []) as ItinerarySource[],
      }
    }
  }
  for (const raw of parsed) {
    if (raw.packages_context) {
      const ctx = raw.packages_context
      return {
        type: 'packages',
        packages: (ctx.packages ?? []) as Package[],
        adults: ctx.adults ?? 2,
        children: ctx.children ?? 0,
      }
    }
  }
  for (const raw of parsed) {
    if (raw.combo_context) {
      const ctx = raw.combo_context
      return {
        type: 'combo',
        combo: ctx as ComboResult,
        room: ctx.room as Room,
      }
    }
  }
  return null
}
