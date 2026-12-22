// Datos iniciales del catálogo (se cargan con `npm run db:seed`).
// Después de cargarlos, todo se edita desde /catalogo.
import type { Text } from "../app/cotizador/catalog";

type SeedItem = { id: string; name: Text; price: number; unit?: Text };
type SeedCategory = { id: string; name: Text; icon: string; scaled: boolean; items: SeedItem[] };
type SeedServiceType = { id: string; name: Text; description: Text; multiplier: number };
type SeedFrequency = { id: string; name: Text; discount: number };

export const SERVICE_TYPES: SeedServiceType[] = [
  {
    id: "standard",
    name: { es: "Limpieza estándar", en: "Standard Cleaning" },
    description: { es: "Mantenimiento regular", en: "Regular upkeep" },
    multiplier: 1,
  },
  {
    id: "deep",
    name: { es: "Limpieza profunda", en: "Deep Cleaning" },
    description: { es: "Detallada, de arriba a abajo", en: "Detailed, top to bottom" },
    multiplier: 1.5,
  },
  {
    id: "move",
    name: { es: "Mudanza (entrada/salida)", en: "Move In / Move Out" },
    description: { es: "Casa vacía, todo por dentro", en: "Empty home, inside everything" },
    multiplier: 1.8,
  },
  {
    id: "construction",
    name: { es: "Post-construcción", en: "Post-Construction" },
    description: { es: "Polvo fino y residuos de obra", en: "Fine dust and debris" },
    multiplier: 2,
  },
];

export const FREQUENCIES: SeedFrequency[] = [
  { id: "once", name: { es: "Una sola vez", en: "One-time" }, discount: 0 },
  { id: "monthly", name: { es: "Mensual", en: "Monthly" }, discount: 10 },
  { id: "biweekly", name: { es: "Cada 2 semanas", en: "Bi-weekly" }, discount: 15 },
  { id: "weekly", name: { es: "Semanal", en: "Weekly" }, discount: 20 },
];

export const CATEGORIES: SeedCategory[] = [
  {
    id: "rooms",
    name: { es: "Cuartos y áreas", en: "Rooms & Areas" },
    icon: "🛏️",
    scaled: true,
    items: [
      { id: "bedroom", name: { es: "Recámara / cuarto", en: "Bedroom" }, price: 30 },
      { id: "living", name: { es: "Sala", en: "Living room" }, price: 30 },
      { id: "family", name: { es: "Family room / estancia", en: "Family room" }, price: 30 },
      { id: "dining", name: { es: "Comedor", en: "Dining room" }, price: 20 },
      { id: "office", name: { es: "Oficina / estudio", en: "Office / den" }, price: 25 },
      { id: "hallway", name: { es: "Pasillo / escaleras", en: "Hallway / stairs" }, price: 20 },
      { id: "laundry", name: { es: "Cuarto de lavado", en: "Laundry room" }, price: 15 },
      { id: "basement", name: { es: "Sótano", en: "Basement" }, price: 45 },
      { id: "garage", name: { es: "Garaje", en: "Garage" }, price: 40 },
    ],
  },
  {
    id: "kitchen",
    name: { es: "Cocina", en: "Kitchen" },
    icon: "🍳",
    scaled: true,
    items: [
      { id: "kitchen", name: { es: "Cocina completa", en: "Full kitchen" }, price: 55 },
      { id: "kitchenette", name: { es: "Cocineta", en: "Kitchenette" }, price: 30 },
    ],
  },
  {
    id: "baths",
    name: { es: "Baños", en: "Bathrooms" },
    icon: "🛁",
    scaled: true,
    items: [
      { id: "fullbath", name: { es: "Baño completo", en: "Full bathroom" }, price: 40 },
      { id: "halfbath", name: { es: "Medio baño", en: "Half bathroom" }, price: 20 },
      { id: "masterbath", name: { es: "Baño principal (master)", en: "Master bathroom" }, price: 50 },
    ],
  },
  {
    id: "extras",
    name: { es: "Servicios extra", en: "Add-on Services" },
    icon: "✨",
    scaled: false,
    items: [
      { id: "oven", name: { es: "Dentro del horno", en: "Inside oven" }, price: 35 },
      { id: "fridge", name: { es: "Dentro del refrigerador", en: "Inside refrigerator" }, price: 35 },
      { id: "cabinets", name: { es: "Dentro de gabinetes", en: "Inside cabinets" }, price: 40 },
      { id: "microwave", name: { es: "Dentro del microondas", en: "Inside microwave" }, price: 10 },
      { id: "dishes", name: { es: "Lavar trastes", en: "Wash dishes" }, price: 20 },
      {
        id: "windows",
        name: { es: "Ventanas interiores", en: "Interior windows" },
        price: 6,
        unit: { es: "por ventana", en: "per window" },
      },
      {
        id: "blinds",
        name: { es: "Persianas", en: "Blinds" },
        price: 5,
        unit: { es: "por persiana", en: "per blind" },
      },
      { id: "baseboards", name: { es: "Zoclos (baseboards)", en: "Baseboards" }, price: 30 },
      { id: "walls", name: { es: "Limpieza de paredes", en: "Wall spot cleaning" }, price: 25 },
      {
        id: "laundryfold",
        name: { es: "Lavar y doblar ropa", en: "Laundry wash & fold" },
        price: 25,
        unit: { es: "por carga", en: "per load" },
      },
      {
        id: "linens",
        name: { es: "Cambio de sábanas", en: "Change bed linens" },
        price: 10,
        unit: { es: "por cama", en: "per bed" },
      },
      { id: "pets", name: { es: "Pelo de mascota", en: "Pet hair removal" }, price: 25 },
      { id: "patio", name: { es: "Patio / balcón", en: "Patio / balcony" }, price: 30 },
      { id: "organize", name: { es: "Organización (por hora)", en: "Organizing (per hour)" }, price: 45, unit: { es: "por hora", en: "per hour" } },
    ],
  },
];

