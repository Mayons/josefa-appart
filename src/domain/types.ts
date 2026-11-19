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
  hero: { eyebrow: string; headline: string; lead: string; image?: ImageAsset; mobileImage?: ImageAsset };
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
  booking: { maxGuests: number; minNights: number; maxNights: number; maxMonthsAhead: number };
  contact: { whatsappMessage: string };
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
}

/** A request is always pending: only the host confirms a reservation. */
export interface BookingRequestResult {
  reference: string;
  status: 'pending';
  receivedAt: string;
}
