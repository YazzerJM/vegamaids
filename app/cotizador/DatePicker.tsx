"use client";

import { useState } from "react";
import { CalendarIcon } from "lucide-react";
import { enUS, es } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Lang } from "./catalog";

export function formatDate(date: Date, lang: Lang) {
  return date.toLocaleDateString(lang === "es" ? "es-MX" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function DatePicker({
  value,
  onChange,
  lang,
  placeholder,
  id,
}: {
  value: Date | undefined;
  onChange: (d: Date | undefined) => void;
  lang: Lang;
  placeholder: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          className="h-9 w-full justify-start bg-card font-normal data-[empty=true]:text-muted-foreground"
          data-empty={!value}
        >
          <CalendarIcon />
          {value ? formatDate(value, lang) : placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value}
          onSelect={(d) => {
            onChange(d);
            setOpen(false);
          }}
          locale={lang === "es" ? es : enUS}
          captionLayout="dropdown"
          // Con captionLayout="dropdown" el calendario no deja pasar del fin del año actual;
          // definimos el rango: 3 años atrás (para registrar trabajos pasados) hasta 2 adelante.
          startMonth={new Date(today.getFullYear() - 3, 0, 1)}
          endMonth={new Date(today.getFullYear() + 2, 11, 31)}
        />
      </PopoverContent>
    </Popover>
  );
}
