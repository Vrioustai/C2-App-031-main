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

export interface BookingFormData {
  session_id: string
  guest_name: string
  guest_phone: string
  guest_email: string
  room_id: string
  checkin: string        // YYYY-MM-DD
  checkout: string       // YYYY-MM-DD
  adults: number
  children: number
  total_price: number
  special_req?: string
}

export interface BookingResult {
  id: string
  confirmation_code: string
  guest_name: string
  room_id: string
  checkin: string
  checkout: string
  total_price: number
  status: string
}

export interface VietQRResult {
  qr_data_url: string
  booking_id: string
  amount: number
}

export interface ItinerarySource {
  title: string
  url: string
  snippet: string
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

export interface Article {
  id: string
  title: string
  slug: string
  category: string
  tags: string[]
  excerpt: string
  body?: string
  cover_image: string
  author: string
  published_at: string
  read_time: number
  featured?: boolean
  promo_code?: string
}

export interface MeetingVenue {
  id: string
  name: string
  name_vn: string
  tagline: string
  capacity_theater: number
  capacity_banquet: number
  capacity_classroom: number
  capacity_boardroom: number
  area_sqm: number
  floor: string
  natural_light: boolean
  address: string
  phone: string
  features: string[]
  setup_styles: string[]
  best_for: string[]
  image: string
  tags: string[]
}

export interface EventPackage {
  id: string
  name: string
  type: string
  icon: string
  tagline: string
  min_pax: number
  max_pax: number
  price_per_pax: number
  price_note: string
  includes: string[]
  optional_addons: string[]
  validity: string
  tags: string[]
  image: string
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

export type ContentView =
  | { type: 'match_scores'; rooms: RoomWithScore[] }
  | { type: 'comparison';   rooms: RoomWithScore[] }
  | { type: 'booking_form'; room: Room }
  | { type: 'vietqr'; qrDataUrl: string; amount: number; bookingId: string; confirmationCode: string; city: string; nights: number; adults: number; children: number }
  | { type: 'itinerary'; city: string; days: number; adults: number; children: number; sources: ItinerarySource[]; itineraryText?: string }
  | { type: 'packages'; packages: Package[]; adults: number; children: number }
  | { type: 'combo'; combo: ComboResult; room: Room }
  | null
