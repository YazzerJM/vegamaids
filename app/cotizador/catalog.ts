// Catálogo de servicios y precios base (USD) para Vancouver, WA.
// Todos los precios se pueden ajustar desde la pantalla del cotizador;
// estos son solo los valores iniciales.

export type Lang = "es" | "en";
export type Text = Record<Lang, string>;

export type CatalogItem = {
  id: string;
  name: Text;
  price: number;
  unit?: Text; // p. ej. "por ventana"
};

export type Category = {
  id: string;
  name: Text;
  icon: string;
  // Si es true, el precio se multiplica por el tipo de limpieza (profunda, mudanza...)
  scaled: boolean;
  items: CatalogItem[];
};

export type ServiceType = { id: string; name: Text; description: Text; multiplier: number };
export type Frequency = { id: string; name: Text; discount: number };

export const COMPANY = {
  name: "Vega Maids",
  tagline: "Clean Home · Healthy Environment",
  subtitle: "Residential & Commercial Cleaning",
  phone: "(360) 773-9160",
  city: "Vancouver, WA",
  area: "Vancouver, Felida, Ridgefield, La Center, Battle Ground, Camas, Washougal & Portland, OR",
};

export const SERVICE_TYPES: ServiceType[] = [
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

export const FREQUENCIES: Frequency[] = [
  { id: "once", name: { es: "Una sola vez", en: "One-time" }, discount: 0 },
  { id: "monthly", name: { es: "Mensual", en: "Monthly" }, discount: 10 },
  { id: "biweekly", name: { es: "Cada 2 semanas", en: "Bi-weekly" }, discount: 15 },
  { id: "weekly", name: { es: "Semanal", en: "Weekly" }, discount: 20 },
];

export const CATEGORIES: Category[] = [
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

export const T = {
  appTitle: { es: "Cotizador", en: "Quote Builder" },
  client: { es: "Datos del cliente", en: "Client Information" },
  clientName: { es: "Nombre", en: "Name" },
  address: { es: "Dirección", en: "Address" },
  phone: { es: "Teléfono", en: "Phone" },
  email: { es: "Correo", en: "Email" },
  sqft: { es: "Pies² (opcional)", en: "Sq. ft. (optional)" },
  serviceDate: { es: "Fecha del servicio", en: "Service date" },
  serviceType: { es: "Tipo de limpieza", en: "Cleaning type" },
  frequency: { es: "Frecuencia", en: "Frequency" },
  custom: { es: "Conceptos personalizados", en: "Custom Items" },
  customPlaceholder: { es: "Descripción", en: "Description" },
  addCustom: { es: "+ Agregar concepto", en: "+ Add item" },
  notes: { es: "Notas para el cliente", en: "Notes for the client" },
  summary: { es: "Resumen", en: "Summary" },
  noItems: { es: "Aún no has elegido servicios.", en: "No services selected yet." },
  subtotal: { es: "Subtotal", en: "Subtotal" },
  freqDiscount: { es: "Descuento por frecuencia", en: "Frequency discount" },
  extraDiscount: { es: "Descuento adicional", en: "Additional discount" },
  tax: { es: "Impuesto", en: "Sales tax" },
  minimum: { es: "Ajuste a servicio mínimo", en: "Minimum service adjustment" },
  minimumLabel: { es: "Servicio mínimo", en: "Minimum service" },
  total: { es: "Total", en: "Total" },
  pdf: { es: "Generar PDF", en: "Generate PDF" },
  reset: { es: "Nueva cotización", en: "New quote" },
  quote: { es: "COTIZACIÓN", en: "ESTIMATE" },
  quoteNo: { es: "No.", en: "No." },
  date: { es: "Fecha", en: "Date" },
  validUntil: { es: "Válida hasta", en: "Valid until" },
  preparedFor: { es: "Preparada para", en: "Prepared for" },
  description: { es: "Descripción", en: "Description" },
  qty: { es: "Cant.", en: "Qty" },
  unitPrice: { es: "Precio", en: "Rate" },
  amount: { es: "Importe", en: "Amount" },
  thanks: {
    es: "¡Gracias por considerar a Vega Maids! Casa limpia, ambiente sano.",
    en: "Thank you for considering Vega Maids! Clean home, healthy environment.",
  },
  terms: {
    es: "Precios en dólares estadounidenses (USD). El precio final puede variar según la condición real de la propiedad al momento del servicio.",
    en: "All prices in US dollars (USD). Final price may vary based on the actual condition of the property at the time of service.",
  },
  serviceArea: { es: "Área de servicio", en: "Service area" },
  pdfLang: { es: "Idioma", en: "Language" },
  validDays: { es: "Vigencia (días)", en: "Valid (days)" },
  each: { es: "c/u", en: "ea." },
  priceHint: {
    es: "Puedes cambiar cualquier precio; se guarda en este navegador.",
    en: "You can edit any price; it's saved in this browser.",
  },
} satisfies Record<string, Text>;

export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
