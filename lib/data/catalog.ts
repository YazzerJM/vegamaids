import "server-only";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import type { Catalog, Lang } from "@/app/cotizador/catalog";

const ord = { sortOrder: "asc" as const };

/**
 * Catálogo completo desde la BD (con los Decimal convertidos a number).
 * `includeInactive` incluye items/tipos desactivados (los necesita el panel de
 * catálogo, y el cotizador al editar cotizaciones viejas).
 */
export async function getCatalog({ includeInactive = false } = {}): Promise<Catalog> {
  await verifySession();
  const active = includeInactive ? {} : { active: true };
  const [categories, serviceTypes, frequencies, settings] = await Promise.all([
    db.category.findMany({
      orderBy: [ord, { createdAt: "asc" }],
      include: { items: { where: active, orderBy: [ord, { createdAt: "asc" }] } },
    }),
    db.serviceType.findMany({ where: active, orderBy: ord }),
    db.frequency.findMany({ where: active, orderBy: ord }),
    db.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
  ]);

  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: { es: c.nameEs, en: c.nameEn },
      icon: c.icon,
      scaled: c.scaled,
      items: c.items.map((i) => ({
        id: i.id,
        name: { es: i.nameEs, en: i.nameEn },
        price: Number(i.price),
        unit: i.unitEs || i.unitEn ? { es: i.unitEs ?? "", en: i.unitEn ?? "" } : undefined,
        active: i.active,
      })),
    })),
    serviceTypes: serviceTypes.map((s) => ({
      id: s.id,
      name: { es: s.nameEs, en: s.nameEn },
      description: { es: s.descEs, en: s.descEn },
      multiplier: Number(s.multiplier),
      active: s.active,
    })),
    frequencies: frequencies.map((f) => ({
      id: f.id,
      name: { es: f.nameEs, en: f.nameEn },
      discount: Number(f.discount),
      active: f.active,
    })),
    settings: {
      minimum: Number(settings.minimum),
      taxRate: Number(settings.taxRate),
      validDays: settings.validDays,
      defaultLang: (settings.defaultLang === "en" ? "en" : "es") as Lang,
    },
  };
}
