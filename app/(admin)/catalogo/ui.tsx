"use client";

import { useState, useTransition, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export type Result = { ok: true } | { ok: false; error: string };

/** Ejecuta una acción del servidor y muestra un toast con el resultado */
export function useAction() {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Result>, success?: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        if (success) toast.success(success);
      } else toast.error(r.error);
    });
  return [pending, run] as const;
}

// ───────────── Diálogo de formulario genérico ─────────────

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "switch";
  step?: number;
  placeholder?: string;
  hint?: string;
  /** Ocupa toda la fila (por defecto los campos van en 2 columnas) */
  full?: boolean;
  required?: boolean;
};
export type Values = Record<string, string | number | boolean>;

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  fields: Field[];
  initial: Values;
  onSubmit: (values: Values) => Promise<Result>;
}) {
  // El diálogo se monta al abrirse, así que el estado inicial siempre es el actual
  const [values, setValues] = useState<Values>(initial);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await onSubmit(values);
      if (r.ok) {
        toast.success("Guardado");
        onOpenChange(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) =>
              f.type === "switch" ? (
                <label key={f.name} className="flex items-center gap-2 text-sm sm:col-span-2">
                  <Switch
                    checked={Boolean(values[f.name])}
                    onCheckedChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
                  />
                  <span>
                    {f.label}
                    {f.hint && <span className="block text-xs text-muted-foreground">{f.hint}</span>}
                  </span>
                </label>
              ) : (
                <div key={f.name} className={cn("grid gap-1.5", f.full && "sm:col-span-2")}>
                  <Label htmlFor={`f-${f.name}`}>{f.label}</Label>
                  <Input
                    id={`f-${f.name}`}
                    type={f.type ?? "text"}
                    step={f.step}
                    min={f.type === "number" ? 0 : undefined}
                    required={f.required}
                    placeholder={f.placeholder}
                    value={String(values[f.name] ?? "")}
                    onChange={(e) =>
                      setValues((s) => ({
                        ...s,
                        [f.name]: f.type === "number" ? Number(e.target.value) || 0 : e.target.value,
                      }))
                    }
                  />
                  {f.hint && <span className="text-xs text-muted-foreground">{f.hint}</span>}
                </div>
              ),
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ───────────── Número editable en línea (guarda al salir o con Enter) ─────────────

export function InlineNumber({
  value,
  onCommit,
  prefix,
  suffix,
  step = 1,
  max,
  className,
  label,
}: {
  value: number;
  onCommit: (v: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  max?: number;
  className?: string;
  label: string;
}) {
  const [text, setText] = useState(String(value));
  // Si el valor cambia desde el servidor, sincroniza el texto (patrón "ajustar estado al cambiar props")
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(String(value));
  }

  function commit() {
    const n = Math.max(0, Number(text));
    if (!Number.isFinite(n) || text.trim() === "") return setText(String(value));
    const v = max !== undefined ? Math.min(max, n) : n;
    if (v !== value) onCommit(v);
    setText(String(v));
  }

  return (
    <label className={cn("flex items-center gap-1 text-sm text-muted-foreground", className)}>
      {prefix}
      <Input
        type="number"
        min={0}
        max={max}
        step={step}
        aria-label={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        className="h-8 w-20 text-right text-foreground"
      />
      {suffix}
    </label>
  );
}

// ───────────── Botones de orden y eliminar ─────────────

export function MoveButtons({
  first,
  last,
  onMove,
  disabled,
}: {
  first: boolean;
  last: boolean;
  onMove: (dir: "up" | "down") => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex">
      <Button variant="ghost" size="icon-sm" disabled={first || disabled} onClick={() => onMove("up")} aria-label="Subir">
        <ArrowUp />
      </Button>
      <Button variant="ghost" size="icon-sm" disabled={last || disabled} onClick={() => onMove("down")} aria-label="Bajar">
        <ArrowDown />
      </Button>
    </div>
  );
}

export function ConfirmDelete({
  title,
  description,
  onConfirm,
  trigger,
}: {
  title: string;
  description: ReactNode;
  onConfirm: () => void;
  trigger?: ReactNode;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label="Eliminar"
          >
            <Trash2 />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
