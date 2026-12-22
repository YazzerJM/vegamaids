"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { BarChart3, TableIcon } from "lucide-react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usd } from "@/app/cotizador/catalog";
import { fromKey, type Bucket } from "@/lib/dates";

// Paleta validada (CVD y contraste) sobre fondo blanco: rosa de la marca + verde azulado.
const config = {
  revenue: { label: "Ingresos", color: "#d063ab" },
  quoted: { label: "Cotizado", color: "#1f8f7a" },
} satisfies ChartConfig;

type Point = { key: string; revenue: number; quoted: number };

function label(key: string, bucket: Bucket, long = false) {
  const d = fromKey(key)!;
  if (bucket === "month") return d.toLocaleDateString("es-MX", { month: long ? "long" : "short", year: "numeric" });
  const s = d.toLocaleDateString("es-MX", { day: "numeric", month: "short", ...(long ? { year: "numeric" } : {}) });
  return bucket === "week" ? `Sem. ${s}` : s;
}

const compactUsd = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })}k` : `$${Math.round(n)}`;

export default function RevenueChart({ data, bucket }: { data: Point[]; bucket: Bucket }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const empty = data.every((d) => d.revenue === 0 && d.quoted === 0);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Agrupado por {bucket === "day" ? "día" : bucket === "week" ? "semana" : "mes"} · fecha del servicio
        </p>
        <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && setView(v as typeof view)}>
          <ToggleGroupItem value="chart" aria-label="Ver gráfica">
            <BarChart3 />
          </ToggleGroupItem>
          <ToggleGroupItem value="table" aria-label="Ver tabla">
            <TableIcon />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {view === "chart" ? (
        empty ? (
          <div className="flex h-72 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Sin cotizaciones en este periodo
          </div>
        ) : (
          <ChartContainer config={config} className="h-72 w-full">
            <BarChart data={data} barGap={2} margin={{ left: 4, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="key"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={(k) => label(k, bucket)}
              />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={compactUsd} />
              <ChartTooltip
                cursor={{ fillOpacity: 0.4 }}
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => label(String(payload?.[0]?.payload?.key ?? ""), bucket, true)}
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5">
                          <span
                            className="size-2.5 rounded-[2px]"
                            style={{ background: `var(--color-${name})` }}
                          />
                          {config[name as keyof typeof config]?.label ?? name}
                        </span>
                        <span className="font-mono font-medium tabular-nums">{usd(Number(value))}</span>
                      </div>
                    )}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="quoted" fill="var(--color-quoted)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ChartContainer>
        )
      ) : (
        <div className="max-h-80 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Periodo</TableHead>
                <TableHead className="text-right">Cotizado</TableHead>
                <TableHead className="text-right">Ingresos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((d) => (
                <TableRow key={d.key}>
                  <TableCell>{label(d.key, bucket, true)}</TableCell>
                  <TableCell className="text-right tabular-nums">{usd(d.quoted)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{usd(d.revenue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
