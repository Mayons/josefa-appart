import type { ImageAsset, PublicSite, SectionKey, Sourced } from '../domain/types';

const keep = (showPlaceholders: boolean) => <T extends Sourced>(x: T) => showPlaceholders || x.status === 'confirmed';
const keepImage = (showPlaceholders: boolean, image?: ImageAsset) => (image && keep(showPlaceholders)(image) ? image : undefined);

/** A section is shown unless the host switched it off in Lita. */
export const sectionOn = (site: PublicSite, key: SectionKey) => site.sections?.[key] !== false;

/**
 * What a visitor may see. Unconfirmed facts and sample photos are removed unless previews are on,
 * services not published for the website are always removed, and so is every section the host
 * switched off.
 */
export function visibleSite(site: PublicSite, showPlaceholders: boolean): PublicSite {
  const on = (key: SectionKey) => sectionOn(site, key);
  const k = keep(showPlaceholders);
  const im = (i?: ImageAsset) => keepImage(showPlaceholders, i);
  const opt = <T extends Sourced>(x?: T) => (x && k(x) ? x : undefined);
  return {
    ...site,
    property: { ...site.property, checkInTime: opt(site.property.checkInTime), checkOutTime: opt(site.property.checkOutTime) },
    hero: { ...site.hero, image: im(site.hero.image), mobileImage: im(site.hero.mobileImage) },
    intro: { ...site.intro, image: im(site.intro.image) },
    experience: { ...site.experience, moments: on('experience') ? site.experience.moments.map((m) => ({ ...m, image: im(m.image) })) : [] },
    gallery: on('gallery') ? site.gallery.filter((g) => k(g.image)).sort((a, b) => a.sortOrder - b.sortOrder) : [],
    amenities: on('amenities') ? site.amenities.filter(k) : [],
    services: on('services') ? site.services.filter((s) => s.publicOnWebsite && k(s)).map((s) => ({ ...s, image: im(s.image) })) : [],
    rules: on('rules') ? site.rules.filter(k) : [],
    recommendations: on('location') ? site.recommendations.filter(k) : [],
    faq: on('faq') ? site.faq.filter(k) : [],
    // Without the request form, the "direct" option has nowhere to point.
    bookingChannels: site.bookingChannels.filter(k).filter((c) => c.kind !== 'direct' || site.booking.directRequests !== false),
    seo: site.seo ? { ...site.seo, image: im(site.seo.image) } : undefined,
  };
}

/** Capacity is shown only when confirmed (or in previews). */
export function showCapacity(site: PublicSite, showPlaceholders: boolean) {
  return showPlaceholders || site.property.capacity.status === 'confirmed';
}

export function showLocation(site: PublicSite, showPlaceholders: boolean) {
  return sectionOn(site, 'location') && (showPlaceholders || site.location.status === 'confirmed');
}

/** The booking section needs something to offer: the request form or at least one channel. */
export function showBooking(site: PublicSite) {
  return sectionOn(site, 'booking') && (site.booking.directRequests !== false || site.bookingChannels.length > 0);
}
