"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { usd, type Catalog, type CatalogItem, type Category, type Frequency, type ServiceType } from "@/app/cotizador/catalog";
import {
  deleteCategory,
  deleteFrequency,
  deleteItem,
  deleteServiceType,
  moveCategory,
  moveFrequency,
  moveItem,
  moveServiceType,
  saveCategory,
  saveFrequency,
  saveItem,
  saveServiceType,
  saveSettings,
  setItemActive,
  updateItemPrice,
} from "./actions";
import { ConfirmDelete, FormDialog, InlineNumber, MoveButtons, useAction, type Field, type Values } from "./ui";

// Estado del diálogo abierto (crear/editar)
type DialogState =
  | { kind: "category"; initial: Values; id?: string }
  | { kind: "item"; initial: Values; id?: string; categoryId: string }
  | { kind: "service"; initial: Values; id?: string }
  | { kind: "frequency"; initial: Values; id?: string }
  | null;

const CATEGORY_FIELDS: Field[] = [
  { name: "nameEs", label: "Nombre (español)", required: true },
  { name: "nameEn", label: "Nombre (inglés)" },
  { name: "icon", label: "Ícono (emoji)", placeholder: "🧹" },
  {
    name: "scaled",
    label: "Aplica multiplicador del tipo de limpieza",
    type: "switch",
    hint: "Actívalo para cuartos, cocina y baños; apágalo para extras con precio fijo.",
  },
];
const ITEM_FIELDS: Field[] = [
  { name: "nameEs", label: "Nombre (español)", required: true },
  { name: "nameEn", label: "Nombre (inglés)" },
  { name: "price", label: "Precio de inicio (USD)", type: "number", step: 0.01 },
  { name: "unitEs", label: "Unidad (español)", placeholder: "por ventana" },
  { name: "unitEn", label: "Unidad (inglés)", placeholder: "per window" },
  { name: "active", label: "Activo (aparece en cotizaciones nuevas)", type: "switch" },
];
const SERVICE_FIELDS: Field[] = [
  { name: "nameEs", label: "Nombre (español)", required: true },
  { name: "nameEn", label: "Nombre (inglés)" },
  { name: "descEs", label: "Descripción (español)" },
  { name: "descEn", label: "Descripción (inglés)" },
  {
    name: "multiplier",
    label: "Multiplicador",
    type: "number",
    step: 0.05,
    hint: "1 = precio normal, 1.5 = 50% más",
  },
  { name: "active", label: "Activo", type: "switch" },
];
const FREQUENCY_FIELDS: Field[] = [
  { name: "nameEs", label: "Nombre (español)", required: true },
  { name: "nameEn", label: "Nombre (inglés)" },
  { name: "discount", label: "Descuento %", type: "number", step: 0.5 },
  { name: "active", label: "Activa", type: "switch" },
];

export default function CatalogPanel({ catalog }: { catalog: Catalog }) {
  const [dialog, setDialog] = useState<DialogState>(null);

  const dialogProps = (() => {
    if (!dialog) return null;
    const editing = Boolean(dialog.id);
    switch (dialog.kind) {
      case "category":
        return {
          title: editing ? "Editar sección" : "Nueva sección",
          fields: CATEGORY_FIELDS,
          onSubmit: (v: Values) =>
            saveCategory({
              id: dialog.id,
              nameEs: String(v.nameEs),
              nameEn: String(v.nameEn),
              icon: String(v.icon),
              scaled: Boolean(v.scaled),
            }),
        };
      case "item":
        return {
          title: editing ? "Editar concepto" : "Nuevo concepto",
          fields: ITEM_FIELDS,
          onSubmit: (v: Values) =>
            saveItem({
              id: dialog.id,
              categoryId: dialog.categoryId,
              nameEs: String(v.nameEs),
              nameEn: String(v.nameEn),
              unitEs: String(v.unitEs),
              unitEn: String(v.unitEn),
              price: Number(v.price),
              active: Boolean(v.active),
            }),
        };
      case "service":
        return {
          title: editing ? "Editar tipo de limpieza" : "Nuevo tipo de limpieza",
          fields: SERVICE_FIELDS,
          onSubmit: (v: Values) =>
            saveServiceType({
              id: dialog.id,
              nameEs: String(v.nameEs),
              nameEn: String(v.nameEn),
              descEs: String(v.descEs),
              descEn: String(v.descEn),
              multiplier: Number(v.multiplier),
              active: Boolean(v.active),
            }),
        };
      case "frequency":
        return {
          title: editing ? "Editar frecuencia" : "Nueva frecuencia",
          fields: FREQUENCY_FIELDS,
          onSubmit: (v: Values) =>
            saveFrequency({
              id: dialog.id,
              nameEs: String(v.nameEs),
              nameEn: String(v.nameEn),
              discount: Number(v.discount),
              active: Boolean(v.active),
            }),
        };
    }
  })();

  return (
    <>
      <Tabs defaultValue="sections" className="gap-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="sections">Secciones y precios</TabsTrigger>
          <TabsTrigger value="services">Tipos de limpieza</TabsTrigger>
          <TabsTrigger value="frequencies">Frecuencias</TabsTrigger>
          <TabsTrigger value="settings">Ajustes</TabsTrigger>
        </TabsList>

        <TabsContent value="sections" className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Estos son los precios con los que inicia cada concepto en una cotización nueva. Las cotizaciones ya guardadas
            conservan sus precios.
          </p>
          {catalog.categories.map((cat, i) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              first={i === 0}
              last={i === catalog.categories.length - 1}
              onEdit={() =>
                setDialog({
                  kind: "category",
                  id: cat.id,
                  initial: { nameEs: cat.name.es, nameEn: cat.name.en, icon: cat.icon, scaled: cat.scaled },
                })
              }
              onAddItem={() =>
                setDialog({
                  kind: "item",
                  categoryId: cat.id,
                  initial: { nameEs: "", nameEn: "", price: 0, unitEs: "", unitEn: "", active: true },
                })
              }
              onEditItem={(item) =>
                setDialog({
                  kind: "item",
                  id: item.id,
                  categoryId: cat.id,
                  initial: {
                    nameEs: item.name.es,
                    nameEn: item.name.en,
                    price: item.price,
                    unitEs: item.unit?.es ?? "",
                    unitEn: item.unit?.en ?? "",
                    active: item.active,
                  },
                })
              }
            />
          ))}
          <Button
            variant="outline"
            onClick={() => setDialog({ kind: "category", initial: { nameEs: "", nameEn: "", icon: "🧹", scaled: false } })}
            className="justify-self-start rounded-full border-2 border-dashed border-brand-300 font-semibold text-brand-700 hover:bg-accent"
          >
            <Plus /> Agregar sección
          </Button>
        </TabsContent>

        <TabsContent value="services">
          <ServiceTypesTab
            items={catalog.serviceTypes}
            onAdd={() =>
              setDialog({
                kind: "service",
                initial: { nameEs: "", nameEn: "", descEs: "", descEn: "", multiplier: 1, active: true },
              })
            }
            onEdit={(s) =>
              setDialog({
                kind: "service",
                id: s.id,
                initial: {
                  nameEs: s.name.es,
                  nameEn: s.name.en,
                  descEs: s.description.es,
                  descEn: s.description.en,
                  multiplier: s.multiplier,
                  active: s.active,
                },
              })
            }
          />
        </TabsContent>

        <TabsContent value="frequencies">
          <FrequenciesTab
            items={catalog.frequencies}
            onAdd={() => setDialog({ kind: "frequency", initial: { nameEs: "", nameEn: "", discount: 0, active: true } })}
            onEdit={(f) =>
              setDialog({
                kind: "frequency",
                id: f.id,
                initial: { nameEs: f.name.es, nameEn: f.name.en, discount: f.discount, active: f.active },
              })
            }
          />
        </TabsContent>

        <TabsContent value="settings">
          <SettingsTab settings={catalog.settings} />
        </TabsContent>
      </Tabs>

      {dialogProps && dialog && (
        <FormDialog
          open
          onOpenChange={(o) => !o && setDialog(null)}
          title={dialogProps.title}
          fields={dialogProps.fields}
          initial={dialog.initial}
          onSubmit={dialogProps.onSubmit}
        />
      )}
    </>
  );
}

// ───────────── Secciones ─────────────

function CategoryCard({
  category: cat,
  first,
  last,
  onEdit,
  onAddItem,
  onEditItem,
}: {
  category: Category;
  first: boolean;
  last: boolean;
  onEdit: () => void;
  onAddItem: () => void;
  onEditItem: (item: CatalogItem) => void;
}) {
  const [pending, run] = useAction();
  return (
    <Card className="gap-3 py-4 shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-4">
        <CardTitle className="flex items-center gap-2 text-lg font-bold uppercase">
          <span>{cat.icon}</span>
          {cat.name.es}
          <span className="text-sm font-normal text-muted-foreground normal-case">/ {cat.name.en}</span>
          {cat.scaled && <Badge variant="secondary">× tipo de limpieza</Badge>}
          {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </CardTitle>
        <div className="flex items-center gap-1">
          <MoveButtons first={first} last={last} disabled={pending} onMove={(d) => run(() => moveCategory(cat.id, d))} />
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Editar sección">
            <Pencil />
          </Button>
          <ConfirmDelete
            title={`¿Eliminar la sección "${cat.name.es}"?`}
            description={`Se eliminarán también sus ${cat.items.length} conceptos. Las cotizaciones guardadas no cambian.`}
            onConfirm={() => run(() => deleteCategory(cat.id), "Sección eliminada")}
          />
        </div>
      </CardHeader>
      <CardContent className="px-4">
        {cat.items.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Concepto</TableHead>
                <TableHead className="w-32">Precio inicio</TableHead>
                <TableHead className="w-20 text-center">Activo</TableHead>
                <TableHead className="w-36" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {cat.items.map((item, i) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  first={i === 0}
                  last={i === cat.items.length - 1}
                  onEdit={() => onEditItem(item)}
                />
              ))}
            </TableBody>
          </Table>
        )}
        <Button variant="ghost" size="sm" onClick={onAddItem} className="mt-2 font-semibold text-brand-700">
          <Plus /> Agregar concepto
        </Button>
      </CardContent>
    </Card>
  );
}

function ItemRow({ item, first, last, onEdit }: { item: CatalogItem; first: boolean; last: boolean; onEdit: () => void }) {
  const [pending, run] = useAction();
  return (
    <TableRow className={cn(!item.active && "opacity-50")}>
      <TableCell>
        <div className="font-medium">{item.name.es}</div>
        <div className="text-xs text-muted-foreground">
          {item.name.en}
          {item.unit?.es && ` · ${item.unit.es}`}
        </div>
      </TableCell>
      <TableCell>
        <InlineNumber
          label={`Precio de ${item.name.es}`}
          prefix="$"
          step={0.01}
          value={item.price}
          onCommit={(v) => run(() => updateItemPrice(item.id, v), `${item.name.es}: ${usd(v)}`)}
        />
      </TableCell>
      <TableCell className="text-center">
        <Switch
          checked={item.active}
          disabled={pending}
          onCheckedChange={(v) => run(() => setItemActive(item.id, v))}
          aria-label="Activo"
        />
      </TableCell>
      <TableCell>
        <div className="flex items-center justify-end gap-1">
          {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          <MoveButtons first={first} last={last} disabled={pending} onMove={(d) => run(() => moveItem(item.id, d))} />
          <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label="Editar">
            <Pencil />
          </Button>
          <ConfirmDelete
            title={`¿Eliminar "${item.name.es}"?`}
            description="Si solo quieres ocultarlo en cotizaciones nuevas, desactívalo. Las cotizaciones guardadas no cambian."
            onConfirm={() => run(() => deleteItem(item.id), "Concepto eliminado")}
          />
        </div>
      </TableCell>
    </TableRow>
  );
}

// ───────────── Tipos de limpieza ─────────────

function ServiceTypesTab({
  items,
  onAdd,
  onEdit,
}: {
  items: ServiceType[];
  onAdd: () => void;
  onEdit: (s: ServiceType) => void;
}) {
  const [pending, run] = useAction();
  return (
    <Card className="py-4 shadow-sm">
      <CardContent className="px-4">
        <p className="mb-3 text-sm text-muted-foreground">
          El multiplicador se aplica al precio de las secciones marcadas con “× tipo de limpieza”.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead className="w-32">Multiplicador</TableHead>
              <TableHead className="w-20 text-center">Activo</TableHead>
              <TableHead className="w-36" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((s, i) => (
              <TableRow key={s.id} className={cn(!s.active && "opacity-50")}>
                <TableCell>
                  <div className="font-medium">{s.name.es}</div>
                  <div className="text-xs text-muted-foreground">{s.description.es}</div>
                </TableCell>
                <TableCell>
                  <InlineNumber
                    label={`Multiplicador de ${s.name.es}`}
                    prefix="×"
                    step={0.05}
                    value={s.multiplier}
                    onCommit={(v) => run(() => saveServiceType(toServiceInput(s, { multiplier: v })), "Guardado")}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={s.active}
                    onCheckedChange={(v) => run(() => saveServiceType(toServiceInput(s, { active: v })))}
                    aria-label="Activo"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <MoveButtons
                      first={i === 0}
                      last={i === items.length - 1}
                      disabled={pending}
                      onMove={(d) => run(() => moveServiceType(s.id, d))}
                    />
                    <Button variant="ghost" size="icon-sm" onClick={() => onEdit(s)} aria-label="Editar">
                      <Pencil />
                    </Button>
                    <ConfirmDelete
                      title={`¿Eliminar "${s.name.es}"?`}
                      description="Las cotizaciones guardadas conservan el nombre y multiplicador con que se hicieron."
                      onConfirm={() => run(() => deleteServiceType(s.id), "Eliminado")}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button variant="ghost" size="sm" onClick={onAdd} className="mt-2 font-semibold text-brand-700">
          <Plus /> Agregar tipo
        </Button>
      </CardContent>
    </Card>
  );
}

const toServiceInput = (s: ServiceType, patch: Partial<{ multiplier: number; active: boolean }>) => ({
  id: s.id,
  nameEs: s.name.es,
  nameEn: s.name.en,
  descEs: s.description.es,
  descEn: s.description.en,
  multiplier: s.multiplier,
  active: s.active,
  ...patch,
});

// ───────────── Frecuencias ─────────────

function FrequenciesTab({
  items,
  onAdd,
  onEdit,
}: {
  items: Frequency[];
  onAdd: () => void;
  onEdit: (f: Frequency) => void;
}) {
  const [pending, run] = useAction();
  const toInput = (f: Frequency, patch: Partial<{ discount: number; active: boolean }>) => ({
    id: f.id,
    nameEs: f.name.es,
    nameEn: f.name.en,
    discount: f.discount,
    active: f.active,
    ...patch,
  });
  return (
    <Card className="py-4 shadow-sm">
      <CardContent className="px-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Frecuencia</TableHead>
              <TableHead className="w-32">Descuento</TableHead>
              <TableHead className="w-20 text-center">Activa</TableHead>
              <TableHead className="w-36" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((f, i) => (
              <TableRow key={f.id} className={cn(!f.active && "opacity-50")}>
                <TableCell>
                  <div className="font-medium">{f.name.es}</div>
                  <div className="text-xs text-muted-foreground">{f.name.en}</div>
                </TableCell>
                <TableCell>
                  <InlineNumber
                    label={`Descuento de ${f.name.es}`}
                    suffix="%"
                    step={0.5}
                    max={100}
                    value={f.discount}
                    onCommit={(v) => run(() => saveFrequency(toInput(f, { discount: v })), "Guardado")}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={f.active}
                    onCheckedChange={(v) => run(() => saveFrequency(toInput(f, { active: v })))}
                    aria-label="Activa"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    <MoveButtons
                      first={i === 0}
                      last={i === items.length - 1}
                      disabled={pending}
                      onMove={(d) => run(() => moveFrequency(f.id, d))}
                    />
                    <Button variant="ghost" size="icon-sm" onClick={() => onEdit(f)} aria-label="Editar">
                      <Pencil />
                    </Button>
                    <ConfirmDelete
                      title={`¿Eliminar "${f.name.es}"?`}
                      description="Las cotizaciones guardadas conservan el descuento con que se hicieron."
                      onConfirm={() => run(() => deleteFrequency(f.id), "Eliminada")}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Button variant="ghost" size="sm" onClick={onAdd} className="mt-2 font-semibold text-brand-700">
          <Plus /> Agregar frecuencia
        </Button>
      </CardContent>
    </Card>
  );
}

// ───────────── Ajustes generales ─────────────

function SettingsTab({ settings }: { settings: Catalog["settings"] }) {
  const [values, setValues] = useState(settings);
  const [pending, run] = useAction();
  const num = (k: "minimum" | "taxRate" | "validDays") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((s) => ({ ...s, [k]: Math.max(0, Number(e.target.value) || 0) }));

  return (
    <Card className="max-w-xl py-4 shadow-sm">
      <CardContent className="grid gap-4 px-4">
        <p className="text-sm text-muted-foreground">Valores por defecto para cotizaciones nuevas.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="minimum">Servicio mínimo (USD)</Label>
            <Input id="minimum" type="number" min={0} value={values.minimum} onChange={num("minimum")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="taxRate">Impuesto %</Label>
            <Input id="taxRate" type="number" min={0} step={0.1} value={values.taxRate} onChange={num("taxRate")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="validDays">Vigencia (días)</Label>
            <Input id="validDays" type="number" min={1} value={values.validDays} onChange={num("validDays")} />
          </div>
          <div className="grid gap-1.5">
            <Label>Idioma por defecto</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              value={values.defaultLang}
              onValueChange={(v) => v && setValues((s) => ({ ...s, defaultLang: v as "es" | "en" }))}
              className="justify-start"
            >
              <ToggleGroupItem value="es">Español</ToggleGroupItem>
              <ToggleGroupItem value="en">English</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
        <Button
          className="justify-self-start rounded-full"
          disabled={pending}
          onClick={() => run(() => saveSettings(values), "Ajustes guardados")}
        >
          {pending && <Loader2 className="animate-spin" />} Guardar ajustes
        </Button>
      </CardContent>
    </Card>
  );
}
