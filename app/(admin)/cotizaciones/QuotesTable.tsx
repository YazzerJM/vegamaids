"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Copy, Mail, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUOTE_STATUSES, STATUS_LABEL, usd, type QuoteStatus } from "@/app/cotizador/catalog";
import { fromKey } from "@/lib/dates";
import type { QuoteListItem } from "@/lib/data/quotes";
import { deleteQuote, duplicateQuote, updateQuoteStatus } from "./actions";
import SendQuoteDialog from "./SendQuoteDialog";
import StatusBadge from "./StatusBadge";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
});
const helper = createColumnHelper<typeof features, QuoteListItem>();

const fmtDate = (key: string | null) =>
  key ? fromKey(key)!.toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }) : "—";

const columns = helper.columns([
  helper.accessor("number", {
    header: "No.",
    cell: (info) => (
      <Link href={`/cotizaciones/${info.row.original.id}`} className="font-semibold text-brand-700 hover:underline">
        {info.getValue()}
      </Link>
    ),
  }),
  helper.accessor("clientName", {
    header: "Cliente",
    sortFn: "text",
    cell: (info) => (
      <div>
        <div className="font-medium">{info.getValue() || "—"}</div>
        {info.row.original.clientPhone && (
          <div className="text-xs text-muted-foreground">{info.row.original.clientPhone}</div>
        )}
      </div>
    ),
  }),
  helper.accessor("serviceDate", {
    header: "Servicio",
    sortUndefined: "last",
    cell: (info) => fmtDate(info.getValue()),
  }),
  helper.accessor("serviceName", { header: "Tipo", sortFn: "text" }),
  helper.accessor("total", {
    header: "Total",
    cell: (info) => <span className="font-semibold tabular-nums">{usd(info.getValue())}</span>,
  }),
  helper.accessor("status", {
    header: "Estado",
    cell: (info) => <StatusCell quote={info.row.original} />,
  }),
  helper.display({ id: "actions", header: "", cell: (info) => <RowActions quote={info.row.original} /> }),
]);

export default function QuotesTable({ data }: { data: QuoteListItem[] }) {
  const table = useTable({ features, columns, data, initialState: { sorting: [] } });

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
        No hay cotizaciones.{" "}
        <Link href="/cotizaciones/nueva" className="font-semibold text-brand-700 hover:underline">
          Crear una
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => {
                const sortable = header.column.getCanSort() && header.column.id !== "actions";
                const sorted = header.column.getIsSorted();
                return (
                  <TableHead key={header.id} className={header.column.id === "total" ? "text-right" : undefined}>
                    {header.isPlaceholder ? null : sortable ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        <table.FlexRender header={header} />
                        {sorted === "asc" ? (
                          <ArrowUp className="size-3.5" />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-40" />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className={cell.column.id === "total" ? "text-right" : undefined}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function StatusCell({ quote }: { quote: QuoteListItem }) {
  const [pending, start] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={pending}>
        <button type="button" className="cursor-pointer disabled:opacity-50" aria-label="Cambiar estado">
          <StatusBadge status={quote.status} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Cambiar estado</DropdownMenuLabel>
        {QUOTE_STATUSES.map((s) => (
          <DropdownMenuItem
            key={s}
            disabled={s === quote.status}
            onSelect={() =>
              start(async () => {
                await updateQuoteStatus(quote.id, s as QuoteStatus);
                toast.success(`${quote.number}: ${STATUS_LABEL[s].es}`);
              })
            }
          >
            <StatusBadge status={s} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RowActions({ quote }: { quote: QuoteListItem }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Acciones" disabled={pending}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => router.push(`/cotizaciones/${quote.id}`)}>
            <Pencil /> Editar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => start(() => duplicateQuote(quote.id))}>
            <Copy /> Duplicar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setSendOpen(true)}>
            <Mail /> Enviar por correo
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
            <Trash2 /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SendQuoteDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        number={quote.number}
        defaultTo={quote.clientEmail}
        resolveId={async () => quote.id}
      />
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar {quote.number}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borrará la cotización de {quote.clientName || "este cliente"} y ya no contará en el dashboard. Esta
              acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                start(async () => {
                  await deleteQuote(quote.id);
                  toast.success(`${quote.number} eliminada`);
                })
              }
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
