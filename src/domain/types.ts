/**
 * Public website domain model. This is the shape the UI renders, whatever the source
 * (local development content or Lita House Keeping's public API). Nothing here is private:
 * no guest data, inventory, staff, incidents, access codes or finances ever reach this model.
 */

/**
 * `confirmed`: real, verified information. `placeholder`: sample content shown only in previews
 * (with a visible badge) until the host confirms it in Lita.
 */
export type ContentStatus = 'confirmed' | 'placeholder';

export interface Sourced {
  status: ContentStatus;
}

export interface ImageAsset extends Sourced {
  id: string;
  /** Responsive sources, smallest first. */
  sources: { url: string; width: number }[];
  width: number;
  height: number;
  alt: string;
  caption?: string;
  credit?: string;
  /** Focal point in percent: where crops stay centered (set by the host in Lita). */
  focal?: { x: number; y: number };
}

export type GalleryCategory = 'living' | 'bedroom' | 'kitchen' | 'bathroom' | 'exterior' | 'details';

export interface GalleryImage {
  image: ImageAsset;
  /** Uncategorized photos appear only under "Todas". */
  category?: GalleryCategory;
  sortOrder: number;
}

export interface Amenity extends Sourced {
  id: string;
  /** Icon key from the website's icon set (unknown keys fall back to a generic icon). */
  icon: string;
  label: string;
  detail?: string;
}

export type PricingType = 'FREE' | 'FIXED' | 'PER_UNIT' | 'PER_NIGHT' | 'ON_REQUEST';

/** Mirrors Lita's Service model; only services published for the website are returned. */
export interface PublicService extends Sourced {
  id: string;
  name: string;
  description: string;
  image?: ImageAsset;
  pricingType: PricingType;
  price?: number;
  currency: string;
  unitLabel?: string;
  availability?: string;
  conditions?: string;
  leadTimeHours?: number;
  requiresConfirmation: boolean;
  publicOnWebsite: boolean;
}

export type RuleKind = 'check_in' | 'check_out' | 'smoking' | 'pets' | 'visitors' | 'noise' | 'parking' | 'general' | 'cancellation';

export interface PropertyRule extends Sourced {
  id: string;
  kind: RuleKind;
  title: string;
  body: string;
}

export interface Recommendation extends Sourced {
  id: string;
  name: string;
  category: string;
  description?: string;
  /** Free text written by the host (e.g. "a 5 minutos caminando"); never computed by the website. */
  distanceNote?: string;
}

export interface FaqItem extends Sourced {
  id: string;
  question: string;
  answer: string;
}

export type BookingChannelKind = 'direct' | 'airbnb' | 'booking';

export interface BookingChannel extends Sourced {
  kind: BookingChannelKind;
  label: string;
  description: string;
  /** External listing URL (Airbnb, Booking.com). Direct booking has no URL: it uses the request form. */
  url?: string;
}

export interface Cta {
  label: string;
  /** In-page anchor (#reservar) or absolute https URL. */
  href: string;
}

/** Sections the host can switch off in Lita (hero and intro are always shown). */
export type SectionKey = 'gallery' | 'amenities' | 'experience' | 'services' | 'location' | 'rules' | 'faq' | 'booking' | 'whatsapp';

export interface PublicSite {
  property: {
    name: string;
    slug: string;
    tagline: string;
    description: string;
    propertyType: string;
    capacity: Sourced & { guests: number; bedrooms: number; bathrooms: number };
    checkInTime?: Sourced & { value: string };
    checkOutTime?: Sourced & { value: string };
  };
  hero: { eyebrow: string; headline: string; lead: string; image?: ImageAsset; mobileImage?: ImageAsset; primaryCta?: Cta; secondaryCta?: Cta };
  intro: { title: string; paragraphs: string[]; highlights: string[]; image?: ImageAsset };
  experience: { title: string; lead: string; moments: { title: string; body: string; image?: ImageAsset }[] };
  gallery: GalleryImage[];
  amenities: Amenity[];
  services: PublicService[];
  rules: PropertyRule[];
  location: Sourced & {
    area: string;
    city?: string;
    region?: string;
    country?: string;
    /** Exact coordinates only when confirmed by the host; otherwise the map stays a placeholder. */
    coordinates?: { lat: number; lng: number };
    description: string;
  };
  recommendations: Recommendation[];
  faq: FaqItem[];
  bookingChannels: BookingChannel[];
  /** `directRequests: false` = the host turned off the request form (channels and WhatsApp remain). */
  booking: { maxGuests: number; minNights: number; maxNights: number; maxMonthsAhead: number; directRequests?: boolean };
  /** `whatsappNumber` (digits) from Lita overrides VITE_WHATSAPP_NUMBER. */
  contact: { whatsappMessage: string; whatsappNumber?: string };
  /** Missing key = shown. */
  sections?: Partial<Record<SectionKey, boolean>>;
  /** Host-managed SEO; empty fields fall back to values derived from the content. */
  seo?: { title?: string; description?: string; image?: ImageAsset };
  /**
   * Guest reviews (live from Lita). `count`/`average` include every review from a verified stay except
   * ones the host excluded as abusive; `items` are only the comments the host chose to show, with the
   * guest's consent. Absent when there are no reviews or the host hides them.
   */
  reviews?: ReviewsSummary;
  /** `preview: true` = unpublished draft opened from Lita with a signed link. */
  meta?: { preview: boolean; publishedAt: string | null };
}

export interface GuestReview {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  /** `YYYY-MM` of the stay. */
  stayMonth: string;
  createdAt: string;
  hostReply?: string;
}

export interface ReviewsSummary {
  count: number;
  /** One decimal. */
  average: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
  items: GuestReview[];
}

// ── Booking ───────────────────────────────────────────────────────────────

export interface StayQuery {
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  guests: number;
}

/**
 * Availability is indicative: Lita builds it from channel calendars that sync periodically, so
 * "available" never means "reserved". The host confirms every request.
 */
export type AvailabilityResult =
  | { status: 'available'; nights: number; checkedAt: string }
  | { status: 'unavailable'; nights: number; checkedAt: string; reason: 'booked' | 'min_nights' | 'max_guests' | 'closed' }
  | { status: 'unknown'; reason: string };

export interface BookingRequestInput extends StayQuery {
  name: string;
  email: string;
  phone?: string;
  message?: string;
  /** Guest accepted being contacted about this request. */
  consent: true;
  /** Honeypot (hidden field humans never fill). */
  website?: string;
}

/** A request is always pending: only the host confirms a reservation. */
export interface BookingRequestResult {
  reference: string;
  status: 'pending';
  receivedAt: string;
}
