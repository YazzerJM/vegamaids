// Carga el catálogo inicial. Se puede correr varias veces: no duplica ni pisa
// precios que ya hayas editado (solo crea lo que falta).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { CATEGORIES, FREQUENCIES, SERVICE_TYPES } from "./seed-data";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  for (const [i, s] of SERVICE_TYPES.entries()) {
    await prisma.serviceType.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        nameEs: s.name.es,
        nameEn: s.name.en,
        descEs: s.description.es,
        descEn: s.description.en,
        multiplier: s.multiplier,
        sortOrder: i,
      },
    });
  }

  for (const [i, f] of FREQUENCIES.entries()) {
    await prisma.frequency.upsert({
      where: { id: f.id },
      update: {},
      create: { id: f.id, nameEs: f.name.es, nameEn: f.name.en, discount: f.discount, sortOrder: i },
    });
  }

  for (const [i, c] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: {},
      create: { id: c.id, nameEs: c.name.es, nameEn: c.name.en, icon: c.icon, scaled: c.scaled, sortOrder: i },
    });
    for (const [j, it] of c.items.entries()) {
      await prisma.catalogItem.upsert({
        where: { id: it.id },
        update: {},
        create: {
          id: it.id,
          categoryId: c.id,
          nameEs: it.name.es,
          nameEn: it.name.en,
          unitEs: it.unit?.es ?? null,
          unitEn: it.unit?.en ?? null,
          price: it.price,
          sortOrder: j,
        },
      });
    }
  }
  console.log("✔ Catálogo inicial cargado");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
