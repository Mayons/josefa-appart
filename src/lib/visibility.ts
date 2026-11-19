import type { ImageAsset, PublicSite, Sourced } from '../domain/types';

const keep = (showPlaceholders: boolean) => <T extends Sourced>(x: T) => showPlaceholders || x.status === 'confirmed';
const keepImage = (showPlaceholders: boolean, image?: ImageAsset) => (image && keep(showPlaceholders)(image) ? image : undefined);

/**
 * What a visitor may see. Unconfirmed facts and sample photos are removed unless previews are on,
 * and services not published for the website are always removed.
 */
export function visibleSite(site: PublicSite, showPlaceholders: boolean): PublicSite {
  const k = keep(showPlaceholders);
  const im = (i?: ImageAsset) => keepImage(showPlaceholders, i);
  const opt = <T extends Sourced>(x?: T) => (x && k(x) ? x : undefined);
  return {
    ...site,
    property: { ...site.property, checkInTime: opt(site.property.checkInTime), checkOutTime: opt(site.property.checkOutTime) },
    hero: { ...site.hero, image: im(site.hero.image), mobileImage: im(site.hero.mobileImage) },
    intro: { ...site.intro, image: im(site.intro.image) },
    experience: { ...site.experience, moments: site.experience.moments.map((m) => ({ ...m, image: im(m.image) })) },
    gallery: site.gallery.filter((g) => k(g.image)).sort((a, b) => a.sortOrder - b.sortOrder),
    amenities: site.amenities.filter(k),
    services: site.services.filter((s) => s.publicOnWebsite && k(s)).map((s) => ({ ...s, image: im(s.image) })),
    rules: site.rules.filter(k),
    recommendations: site.recommendations.filter(k),
    faq: site.faq.filter(k),
    bookingChannels: site.bookingChannels.filter(k),
  };
}

/** Capacity is shown only when confirmed (or in previews). */
export function showCapacity(site: PublicSite, showPlaceholders: boolean) {
  return showPlaceholders || site.property.capacity.status === 'confirmed';
}

export function showLocation(site: PublicSite, showPlaceholders: boolean) {
  return showPlaceholders || site.location.status === 'confirmed';
}
