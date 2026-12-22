"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DateRange } from "react-day-picker";
import { es } from "react-day-picker/locale";
import { CalendarIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { fromKey, RANGE_LABEL, RANGE_PRESETS, resolveRange, toKey, type RangePreset } from "@/lib/dates";

const fmt = (d: Date) => d.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });

export default function DashboardFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const range = resolveRange(params.get("range") ?? undefined, params.get("from") ?? undefined, params.get("to") ?? undefined);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>();

  function go(next: Record<string, string>) {
    startTransition(() => router.replace(`${pathname}?${new URLSearchParams(next)}`, { scroll: false }));
  }

  function selectPreset(p: RangePreset) {
    if (p === "custom") {
      setDraft({ from: fromKey(range.from), to: fromKey(range.to) });
      setOpen(true);
      return;
    }
    go({ range: p });
  }

  const from = fromKey(range.from)!;
  const to = fromKey(range.to)!;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        value={range.preset}
        onValueChange={(v) => v && selectPreset(v as RangePreset)}
        className="flex-wrap"
      >
        {RANGE_PRESETS.filter((p) => p !== "custom").map((p) => (
          <ToggleGroupItem key={p} value={p} className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
            {RANGE_LABEL[p]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant={range.preset === "custom" ? "default" : "outline"}
            onClick={() => setDraft({ from, to })}
            className="font-normal"
          >
            <CalendarIcon />
            {range.preset === "custom" ? `${fmt(from)} – ${fmt(to)}` : RANGE_LABEL.custom}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            numberOfMonths={2}
            selected={draft}
            defaultMonth={draft?.from ?? from}
            onSelect={setDraft}
            locale={es}
          />
          <div className="flex items-center justify-end gap-2 border-t p-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              disabled={!draft?.from}
              onClick={() => {
                if (!draft?.from) return;
                go({ range: "custom", from: toKey(draft.from), to: toKey(draft.to ?? draft.from) });
                setOpen(false);
              }}
            >
              Aplicar
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <span className="text-sm text-muted-foreground">
        {range.preset !== "custom" && (range.from === range.to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`)}
      </span>
      {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
    </div>
  );
}
