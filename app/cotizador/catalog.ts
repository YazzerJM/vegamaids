// Tipos, textos (ES/EN) y datos fijos de la empresa.
// Los servicios y precios viven en la base de datos y se editan desde /catalogo.

export type Lang = "es" | "en";
export type Text = Record<Lang, string>;

export type CatalogItem = {
  id: string;
  name: Text;
  price: number;
  unit?: Text; // p. ej. "por ventana"
  active: boolean;
};

export type Category = {
  id: string;
  name: Text;
  icon: string;
  // Si es true, el precio se multiplica por el tipo de limpieza (profunda, mudanza...)
  scaled: boolean;
  items: CatalogItem[];
};

export type ServiceType = { id: string; name: Text; description: Text; multiplier: number; active: boolean };
export type Frequency = { id: string; name: Text; discount: number; active: boolean };
export type Settings = { minimum: number; taxRate: number; validDays: number; defaultLang: Lang };
export type Catalog = {
  categories: Category[];
  serviceTypes: ServiceType[];
  frequencies: Frequency[];
  settings: Settings;
};

export const COMPANY = {
  name: "Vega Maids",
  tagline: "Clean Home · Healthy Environment",
  subtitle: "Residential & Commercial Cleaning",
  phone: "(360) 773-9160",
  city: "Vancouver, WA",
  area: "Vancouver, Felida, Ridgefield, La Center, Battle Ground, Camas, Washougal & Portland, OR",
};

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
  sendEmail: { es: "Enviar por correo", en: "Send by email" },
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
  pickDate: { es: "Elegir fecha", en: "Pick a date" },
  pdfReady: { es: "Cotización lista", en: "Estimate ready" },
  pdfReadyDesc: {
    es: "Elige \"Guardar como PDF\" en el cuadro de impresión.",
    en: "Choose \"Save as PDF\" in the print dialog.",
  },
  multiplierHint: {
    es: "Multiplica el precio de cuartos, cocina y baños (no los extras).",
    en: "Multiplies room, kitchen and bathroom prices (not add-ons).",
  },
  minimumHint: {
    es: "Si el total con descuentos es menor, se cobra este mínimo.",
    en: "If the discounted total is lower, this minimum is charged.",
  },
  priceHint: {
    es: "Los precios que cambies aquí aplican solo a esta cotización. Los precios base se editan en Catálogo.",
    en: "Prices changed here apply to this quote only. Base prices are edited in Catalog.",
  },
  save: { es: "Guardar", en: "Save" },
  saving: { es: "Guardando…", en: "Saving…" },
  saved: { es: "Cotización guardada", en: "Quote saved" },
  saveError: { es: "No se pudo guardar", en: "Could not save" },
  status: { es: "Estado", en: "Status" },
  unsaved: { es: "Sin guardar", en: "Unsaved" },
  newQuoteLabel: { es: "Nueva cotización", en: "New quote" },
} satisfies Record<string, Text>;

export const QUOTE_STATUSES = ["DRAFT", "SENT", "ACCEPTED", "PAID", "CANCELLED"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const STATUS_LABEL: Record<QuoteStatus, Text> = {
  DRAFT: { es: "Borrador", en: "Draft" },
  SENT: { es: "Enviada", en: "Sent" },
  ACCEPTED: { es: "Aceptada", en: "Accepted" },
  PAID: { es: "Pagada", en: "Paid" },
  CANCELLED: { es: "Cancelada", en: "Cancelled" },
};

/** Estados que cuentan como ingreso en el dashboard */
export const REVENUE_STATUSES: QuoteStatus[] = ["ACCEPTED", "PAID"];

export const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });
