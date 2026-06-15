import type { ContentView, RoomWithScore, Room, ItinerarySource, Package, ComboResult } from './types'

const JSON_BLOCK_RE = /```json\s*([\s\S]*?)```/g

export function tryParseRoomData(content: string): ContentView | null {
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
