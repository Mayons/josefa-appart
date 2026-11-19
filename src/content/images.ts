import type { ImageAsset } from '../domain/types';

/**
 * Sample photography (Unsplash License: free for commercial use, no attribution required) used
 * until Josefa's own photos are uploaded to Lita. Each file exists at 800 px and 1600 px on its
 * long side under /public/images/placeholder. They are NOT photos of Josefa: always `placeholder`.
 */
function sample(id: string, width: number, height: number, alt: string, credit: string): ImageAsset {
  const small = 800 / Math.max(width, height);
  return {
    id,
    status: 'placeholder',
    sources: [
      { url: `/images/placeholder/${id}-800.webp`, width: Math.round(width * small) },
      { url: `/images/placeholder/${id}-1600.webp`, width },
    ],
    width,
    height,
    alt,
    credit: `Foto de ejemplo · ${credit} / Unsplash`,
  };
}

export const sampleImages = {
  livingWindow: sample('living-window', 1600, 1067, 'Living luminoso con un gran ventanal, sillón claro y sillón de cuero', 'Clay Banks'),
  livingSofa: sample('living-sofa', 1067, 1600, 'Sillón de lino iluminado por la luz de la tarde junto a una mesa de madera', 'Kevin Lieder'),
  livingWood: sample('living-wood', 1280, 1600, 'Rincón del living con muebles de madera natural', 'Unsplash'),
  bedroomWhite: sample('bedroom-white', 1067, 1600, 'Cama tendida con sábanas blancas y almohadas', 'Dina Makhmutova'),
  bedroomLinen: sample('bedroom-linen', 1230, 1600, 'Ropa de cama de lino en tonos tierra', 'Rehina Sultanova'),
  bedroomCity: sample('bedroom-city', 1600, 1121, 'Dormitorio minimalista con vista a la ciudad', 'Joseph Greve'),
  kitchenIsland: sample('kitchen-island', 1600, 1067, 'Cocina con mesada de madera clara e isla', 'Clay Banks'),
  kitchenDining: sample('kitchen-dining', 1600, 1067, 'Cocina con muebles de madera clara y mesa para comer', 'Unsplash'),
  kitchenOpen: sample('kitchen-open', 1600, 1067, 'Cocina integrada al living con detalles de madera', 'Clay Banks'),
  bathroomMarble: sample('bathroom-marble', 1200, 1600, 'Baño con paredes de mármol y mueble de madera', 'Ela De Pure'),
  exteriorBalconies: sample('exterior-balconies', 1600, 1600, 'Fachada con balcones y plantas al sol', 'Evgeniy Beloshytskiy'),
  exteriorPalms: sample('exterior-palms', 1600, 1200, 'Edificio con balcones rodeado de vegetación', 'Joshua Fernandez'),
  detailsCoffee: sample('details-coffee', 900, 1600, 'Taza de café humeante sobre una mesa de madera', 'Charmil Gandhi'),
  detailsFlower: sample('details-flower', 1068, 1600, 'Taza y planta sobre la mesa ratona', 'Clay Banks'),
  detailsBooks: sample('details-books', 900, 1600, 'Taza de café junto a una pila de libros', 'Unsplash'),
};
