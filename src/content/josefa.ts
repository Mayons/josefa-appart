import type { PublicSite } from '../domain/types';
import { sampleImages as img } from './images';

/**
 * Josefa Appart — development content. Same shape as Lita's future public API (`PublicSite`),
 * so replacing it is a provider switch, not a rewrite.
 *
 * Rules for this file:
 * - Brand copy (hero, intro, experience) is the website's own voice and makes no factual claims.
 * - Every fact about the property (amenities, rules, location, services, FAQ answers, links)
 *   stays `placeholder` until the host confirms it. Placeholders never reach production builds
 *   unless VITE_SHOW_PLACEHOLDERS=true, and are always badged.
 * - Known values come from Lita's seed (check-in 15:00 / check-out 11:00) and are still unconfirmed.
 */
export const josefaContent: PublicSite = {
  property: {
    name: 'Josefa Appart',
    slug: 'josefa',
    tagline: 'Un departamento pensado para descansar',
    description: 'Josefa Appart es un alojamiento boutique para estadías cortas, con la calidez de una casa y el cuidado de un hotel pequeño.',
    propertyType: 'Apartment',
    capacity: { status: 'placeholder', guests: 4, bedrooms: 1, bathrooms: 1 },
    checkInTime: { status: 'placeholder', value: '15:00' },
    checkOutTime: { status: 'placeholder', value: '11:00' },
  },

  hero: {
    eyebrow: 'Josefa Appart',
    headline: 'Tu lugar para sentirte como en casa.',
    lead: 'Luz natural, materiales nobles y el silencio necesario para bajar el ritmo. Un espacio cuidado en cada detalle, para que solo tengas que llegar.',
    image: img.livingWindow,
    mobileImage: img.livingSofa,
  },

  intro: {
    title: 'Pequeño, cálido y pensado al detalle',
    paragraphs: [
      'Creamos Josefa para quienes buscan algo más que un lugar donde dormir: un espacio propio, ordenado y sereno, donde todo está donde tiene que estar.',
      'Nos ocupamos de lo importante —la limpieza, la ropa de cama, la bienvenida— para que tu estadía empiece tranquila desde el primer minuto.',
    ],
    highlights: ['Atención directa de los anfitriones', 'Limpieza profesional en cada recambio', 'Reservá directo o por tu plataforma preferida'],
    image: img.detailsCoffee,
  },

  experience: {
    title: 'Cómo se vive una estadía en Josefa',
    lead: 'Las mejores estadías se recuerdan por cómo te hicieron sentir.',
    moments: [
      { title: 'Llegar sin apuros', body: 'Te enviamos todo lo que necesitás antes de viajar, para que la llegada sea simple y sin esperas.', image: img.livingSofa },
      { title: 'Descansar de verdad', body: 'Ropa de cama prolija, luz que acompaña y un ambiente pensado para dormir bien.', image: img.bedroomLinen },
      { title: 'Sentirte en casa', body: 'Una cocina para tus rutinas, un rincón para leer y anfitriones cerca cuando los necesites.', image: img.kitchenOpen },
    ],
  },

  gallery: [
    { category: 'living', sortOrder: 1, image: img.livingWindow },
    { category: 'bedroom', sortOrder: 2, image: img.bedroomWhite },
    { category: 'kitchen', sortOrder: 3, image: img.kitchenIsland },
    { category: 'living', sortOrder: 4, image: img.livingWood },
    { category: 'details', sortOrder: 5, image: img.detailsFlower },
    { category: 'bathroom', sortOrder: 6, image: img.bathroomMarble },
    { category: 'bedroom', sortOrder: 7, image: img.bedroomCity },
    { category: 'kitchen', sortOrder: 8, image: img.kitchenDining },
    { category: 'exterior', sortOrder: 9, image: img.exteriorPalms },
    { category: 'living', sortOrder: 10, image: img.livingSofa },
    { category: 'details', sortOrder: 11, image: img.detailsBooks },
    { category: 'bedroom', sortOrder: 12, image: img.bedroomLinen },
    { category: 'exterior', sortOrder: 13, image: img.exteriorBalconies },
    { category: 'kitchen', sortOrder: 14, image: img.kitchenOpen },
    { category: 'details', sortOrder: 15, image: img.detailsCoffee },
  ],

  amenities: [
    { id: 'wifi', icon: 'wifi', label: 'Wi-Fi', detail: 'Velocidad por confirmar', status: 'placeholder' },
    { id: 'ac', icon: 'snowflake', label: 'Aire acondicionado', status: 'placeholder' },
    { id: 'kitchen', icon: 'cooking-pot', label: 'Cocina equipada', detail: 'Vajilla y utensilios', status: 'placeholder' },
    { id: 'bed', icon: 'bed-double', label: 'Cama confortable', detail: 'Ropa de cama incluida', status: 'placeholder' },
    { id: 'tv', icon: 'tv', label: 'Smart TV', status: 'placeholder' },
    { id: 'towels', icon: 'bath', label: 'Toallas y amenities de baño', status: 'placeholder' },
    { id: 'coffee', icon: 'coffee', label: 'Cafetera', status: 'placeholder' },
    { id: 'workspace', icon: 'laptop', label: 'Espacio para trabajar', status: 'placeholder' },
    { id: 'parking', icon: 'car', label: 'Estacionamiento', detail: 'A confirmar', status: 'placeholder' },
  ],

  services: [
    {
      id: 'late-checkout', name: 'Late check-out', status: 'placeholder', publicOnWebsite: true,
      description: 'Quedate un rato más el día de tu salida, sujeto a la disponibilidad del día.',
      pricingType: 'ON_REQUEST', currency: 'ARS', requiresConfirmation: true, leadTimeHours: 24,
      conditions: 'Sujeto a que no haya un ingreso ese mismo día.',
    },
    {
      id: 'early-checkin', name: 'Early check-in', status: 'placeholder', publicOnWebsite: true,
      description: 'Llegá antes para dejar las valijas o empezar a disfrutar más temprano.',
      pricingType: 'ON_REQUEST', currency: 'ARS', requiresConfirmation: true, leadTimeHours: 24,
    },
    {
      id: 'extra-cleaning', name: 'Limpieza adicional', status: 'placeholder', publicOnWebsite: true,
      description: 'Una limpieza completa durante tu estadía, con cambio de ropa de cama y toallas.',
      pricingType: 'FIXED', currency: 'ARS', requiresConfirmation: true, leadTimeHours: 24,
      availability: 'De lunes a sábado',
    },
    {
      id: 'welcome-breakfast', name: 'Desayuno de bienvenida', status: 'placeholder', publicOnWebsite: true,
      description: 'Una selección para tu primera mañana, lista al llegar.',
      pricingType: 'FIXED', currency: 'ARS', requiresConfirmation: true, leadTimeHours: 48,
      image: img.detailsCoffee,
    },
    {
      // Internal service: exists in Lita but is not published on the website (filtered out).
      id: 'towel-change', name: 'Cambio de toallas', status: 'placeholder', publicOnWebsite: false,
      description: 'Servicio interno para huéspedes alojados.', pricingType: 'FREE', currency: 'ARS', requiresConfirmation: true,
    },
  ],

  rules: [
    { id: 'check-in', kind: 'check_in', title: 'Check-in', body: 'Desde las 15:00. Te enviamos las instrucciones de acceso antes de tu llegada.', status: 'placeholder' },
    { id: 'check-out', kind: 'check_out', title: 'Check-out', body: 'Hasta las 11:00.', status: 'placeholder' },
    { id: 'smoking', kind: 'smoking', title: 'No fumadores', body: 'No se permite fumar dentro del departamento.', status: 'placeholder' },
    { id: 'pets', kind: 'pets', title: 'Mascotas', body: 'Política de mascotas por confirmar.', status: 'placeholder' },
    { id: 'visitors', kind: 'visitors', title: 'Visitas', body: 'Solo pueden alojarse las personas incluidas en la reserva.', status: 'placeholder' },
    { id: 'noise', kind: 'noise', title: 'Descanso', body: 'Pedimos respetar el descanso de los vecinos, especialmente de noche.', status: 'placeholder' },
    { id: 'parking', kind: 'parking', title: 'Estacionamiento', body: 'Información de estacionamiento por confirmar.', status: 'placeholder' },
    { id: 'cancellation', kind: 'cancellation', title: 'Cancelación', body: 'En reservas directas, la política se informa al confirmar. En Airbnb y Booking.com rige la política de cada plataforma.', status: 'placeholder' },
  ],

  location: {
    status: 'placeholder',
    area: 'Ubicación por confirmar',
    description: 'Muy pronto vas a encontrar acá la ubicación de Josefa y cómo llegar. La dirección exacta se comparte al confirmar la reserva.',
  },

  recommendations: [
    { id: 'cafe', name: 'Café de especialidad', category: 'Para empezar el día', description: 'Recomendación de los anfitriones por confirmar.', status: 'placeholder' },
    { id: 'market', name: 'Supermercado', category: 'Compras', description: 'Recomendación de los anfitriones por confirmar.', status: 'placeholder' },
    { id: 'restaurant', name: 'Restaurante del barrio', category: 'Para cenar', description: 'Recomendación de los anfitriones por confirmar.', status: 'placeholder' },
    { id: 'walk', name: 'Paseo cercano', category: 'Para caminar', description: 'Recomendación de los anfitriones por confirmar.', status: 'placeholder' },
  ],

  faq: [
    { id: 'direct-booking', status: 'confirmed', question: '¿Cómo funciona la reserva directa?', answer: 'Elegís las fechas y la cantidad de huéspedes y nos enviás una solicitud. Revisamos la disponibilidad y te respondemos para confirmar. La reserva queda firme recién cuando la confirmamos.' },
    { id: 'channels', status: 'confirmed', question: '¿Puedo reservar por Airbnb o Booking.com?', answer: 'Sí. Podés reservar por la plataforma que prefieras; en ese caso rigen sus condiciones y políticas.' },
    { id: 'checkin-time', status: 'placeholder', question: '¿A qué hora es el check-in y el check-out?', answer: 'El check-in es desde las 15:00 y el check-out hasta las 11:00. Si necesitás otro horario, consultanos.' },
    { id: 'linens', status: 'placeholder', question: '¿Están incluidas la ropa de cama y las toallas?', answer: 'Sí, el departamento se entrega con ropa de cama y toallas.' },
    { id: 'contact', status: 'confirmed', question: '¿Cómo me comunico con los anfitriones?', answer: 'Por WhatsApp, antes y durante tu estadía. Te respondemos personalmente.' },
  ],

  bookingChannels: [
    { kind: 'direct', status: 'confirmed', label: 'Reservá directo', description: 'Enviá tu solicitud y hablá directamente con los anfitriones.' },
    { kind: 'airbnb', status: 'placeholder', label: 'Airbnb', description: 'Reservá con las condiciones y la protección de Airbnb.' },
    { kind: 'booking', status: 'placeholder', label: 'Booking.com', description: 'Reservá con las condiciones de Booking.com.' },
  ],

  booking: { maxGuests: 4, minNights: 1, maxNights: 30, maxMonthsAhead: 12 },
  contact: { whatsappMessage: 'Hola, quiero hacer una consulta sobre Josefa Appart.' },
};
