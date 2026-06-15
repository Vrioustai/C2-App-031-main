export interface RoomCapacity {
  adults: number
  children: number
  max: number
}

export interface Room {
  id: string
  name: string
  type: string
  capacity: RoomCapacity
  price_per_night: number
  amenities: string[]
  included: string[]
  description: string
  tags: string[]
  location?: { city: string; lat?: number; lon?: number }
  images?: string[]
}

export interface RoomWithScore {
  id: string
  name: string
  match_score: number
  top_reasons: string[]
  price_per_night: number
  amenities?: string[]
  included?: string[]
}

export interface ItinerarySource {
  title: string
  url: string
  snippet: string
}

export interface Package {
  id: string
  name: string
  includes: string[]
  price: number
  original_price: number
  validity: string
  tags: string[]
  description: string
  price_note?: string
  savings?: number
  savings_pct?: number
}

export interface ComboAddon {
  name: string
  unit_price: number
  qty: number
  retail_subtotal: number
  combo_subtotal: number
}

export interface ComboResult {
  room_id: string
  room_name: string
  city: string
  price_per_night: number
  nights: number
  adults: number
  children: number
  room_subtotal: number
  addons: ComboAddon[]
  retail_addons_total: number
  combo_addons_total: number
  original_total: number
  combo_total: number
  savings: number
  savings_pct: number
}

export interface Promotion {
  id: string
  name: string
  discount: string
  applies_to: string
  conditions: string
  expires: string
  promo_code: string
  tags: string[]
}

export interface NewsArticle {
  id: string
  title: string
  slug: string
  category: string
  tags: string[]
  excerpt: string
  body: string
  cover_image: string
  author: string
  published_at: string
  read_time: number
  featured?: boolean
}

export type ContentView =
  | { type: 'match_scores'; rooms: RoomWithScore[] }
  | { type: 'comparison'; rooms: RoomWithScore[] }
  | { type: 'booking_form'; room: Room }
  | { type: 'itinerary'; city: string; days: number; adults: number; children: number; sources: ItinerarySource[] }
  | { type: 'packages'; packages: Package[]; adults: number; children: number }
  | { type: 'combo'; combo: ComboResult; room: Room }
  | null

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}
