"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/auth";
import { int, num, oneOf, str } from "@/lib/validation";
import type { Prisma } from "@/lib/generated/prisma/client";

type Result = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<unknown>): Promise<Result> {
  await verifySession();
  try {
    await fn();
    refresh();
    return { ok: true };
  } catch (e) {
    console.error("catalog action", e);
    return { ok: false, error: "No se pudo guardar el cambio." };
  }
}

const name = (v: unknown) => str(v, 120).trim();
const requireName = (es: string, en: string) => {
  if (!es && !en) throw new Error("Falta el nombre");
  return { nameEs: es || en, nameEn: en || es };
};

// ───────────── Orden (↑ ↓) ─────────────

type Sortable = { id: string; sortOrder: number };
/** Reordena la lista y guarda sortOrder 0..n con el elemento movido una posición. */
async function move(
  list: Sortable[],
  id: string,
  dir: "up" | "down",
  save: (id: string, i: number) => Prisma.PrismaPromise<unknown>,
) {
  const ids = list.map((x) => x.id);
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await db.$transaction(ids.map((x, k) => save(x, k)));
}

// ───────────── Categorías ─────────────

export type CategoryInput = { id?: string; nameEs: string; nameEn: string; icon: string; scaled: boolean };

export async function saveCategory(input: CategoryInput) {
  return run(async () => {
    const data = {
      ...requireName(name(input.nameEs), name(input.nameEn)),
      icon: str(input.icon, 16).trim() || "🧹",
      scaled: Boolean(input.scaled),
    };
    if (input.id) await db.category.update({ where: { id: str(input.id, 50) }, data });
    else {
      const count = await db.category.count();
      await db.category.create({ data: { ...data, sortOrder: count } });
    }
  });
}

export async function deleteCategory(id: string) {
  // Los items se borran en cascada; las cotizaciones guardadas conservan su copia.
  return run(() => db.category.delete({ where: { id: str(id, 50) } }));
}

export async function moveCategory(id: string, dir: "up" | "down") {
  return run(async () => {
    const list = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
    await move(list, id, dir, (x, i) => db.category.update({ where: { id: x }, data: { sortOrder: i } }));
  });
}

// ───────────── Items ─────────────

export type ItemInput = {
  id?: string;
  categoryId: string;
  nameEs: string;
  nameEn: string;
  unitEs: string;
  unitEn: string;
  price: number;
  active: boolean;
};

export async function saveItem(input: ItemInput) {
  return run(async () => {
    const unitEs = str(input.unitEs, 60).trim();
    const unitEn = str(input.unitEn, 60).trim();
    const data = {
      ...requireName(name(input.nameEs), name(input.nameEn)),
      unitEs: unitEs || unitEn || null,
      unitEn: unitEn || unitEs || null,
      price: num(input.price),
      active: input.active !== false,
    };
    if (input.id) await db.catalogItem.update({ where: { id: str(input.id, 50) }, data });
    else {
      const categoryId = str(input.categoryId, 50);
      const count = await db.catalogItem.count({ where: { categoryId } });
      await db.catalogItem.create({ data: { ...data, categoryId, sortOrder: count } });
    }
  });
}

export async function updateItemPrice(id: string, price: number) {
  return run(() => db.catalogItem.update({ where: { id: str(id, 50) }, data: { price: num(price) } }));
}

export async function setItemActive(id: string, active: boolean) {
  return run(() => db.catalogItem.update({ where: { id: str(id, 50) }, data: { active: Boolean(active) } }));
}

export async function deleteItem(id: string) {
  return run(() => db.catalogItem.delete({ where: { id: str(id, 50) } }));
}

export async function moveItem(id: string, dir: "up" | "down") {
  return run(async () => {
    const item = await db.catalogItem.findUniqueOrThrow({ where: { id: str(id, 50) } });
    const list = await db.catalogItem.findMany({
      where: { categoryId: item.categoryId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    await move(list, id, dir, (x, i) => db.catalogItem.update({ where: { id: x }, data: { sortOrder: i } }));
  });
}

// ───────────── Tipos de limpieza ─────────────

export type ServiceTypeInput = {
  id?: string;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  multiplier: number;
  active: boolean;
};

export async function saveServiceType(input: ServiceTypeInput) {
  return run(async () => {
    const data = {
      ...requireName(name(input.nameEs), name(input.nameEn)),
      descEs: str(input.descEs, 200),
      descEn: str(input.descEn, 200),
      multiplier: num(input.multiplier, { min: 0, max: 100 }),
      active: input.active !== false,
    };
    if (input.id) await db.serviceType.update({ where: { id: str(input.id, 50) }, data });
    else await db.serviceType.create({ data: { ...data, sortOrder: await db.serviceType.count() } });
  });
}

export async function deleteServiceType(id: string) {
  return run(() => db.serviceType.delete({ where: { id: str(id, 50) } }));
}

export async function moveServiceType(id: string, dir: "up" | "down") {
  return run(async () => {
    const list = await db.serviceType.findMany({ orderBy: { sortOrder: "asc" } });
    await move(list, id, dir, (x, i) => db.serviceType.update({ where: { id: x }, data: { sortOrder: i } }));
  });
}

// ───────────── Frecuencias ─────────────

export type FrequencyInput = { id?: string; nameEs: string; nameEn: string; discount: number; active: boolean };

export async function saveFrequency(input: FrequencyInput) {
  return run(async () => {
    const data = {
      ...requireName(name(input.nameEs), name(input.nameEn)),
      discount: num(input.discount, { max: 100 }),
      active: input.active !== false,
    };
    if (input.id) await db.frequency.update({ where: { id: str(input.id, 50) }, data });
    else await db.frequency.create({ data: { ...data, sortOrder: await db.frequency.count() } });
  });
}

export async function deleteFrequency(id: string) {
  return run(() => db.frequency.delete({ where: { id: str(id, 50) } }));
}

export async function moveFrequency(id: string, dir: "up" | "down") {
  return run(async () => {
    const list = await db.frequency.findMany({ orderBy: { sortOrder: "asc" } });
    await move(list, id, dir, (x, i) => db.frequency.update({ where: { id: x }, data: { sortOrder: i } }));
  });
}

// ───────────── Ajustes ─────────────

export type SettingsInput = { minimum: number; taxRate: number; validDays: number; defaultLang: string };

export async function saveSettings(input: SettingsInput) {
  return run(() => {
    const data = {
      minimum: num(input.minimum),
      taxRate: num(input.taxRate, { max: 100 }),
      validDays: int(input.validDays, { min: 1, max: 3650 }),
      defaultLang: oneOf(input.defaultLang, ["es", "en"] as const, "es"),
    };
    return db.settings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  });
}
