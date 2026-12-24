"use client";

import { useState, useTransition } from "react";
import { Loader2, Mail, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendQuoteEmail } from "./actions";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  number: string | null;
  defaultTo: string;
  /** Devuelve el id de la cotización (p. ej. guardando antes los cambios), o null para cancelar. */
  resolveId: () => Promise<string | null>;
  onSent?: () => void;
};

/** Diálogo para enviar la cotización por correo (Outlook) con el PDF adjunto. */
export default function SendQuoteDialog({ open, onOpenChange, number, defaultTo, resolveId, onSent }: Props) {
  const [to, setTo] = useState(defaultTo);
  const [message, setMessage] = useState("");
  const [sending, start] = useTransition();

  function handleOpenChange(next: boolean) {
    if (sending) return;
    if (next) {
      setTo(defaultTo);
      setMessage("");
    }
    onOpenChange(next);
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const id = await resolveId();
      if (!id) return;
      const res = await sendQuoteEmail(id, { to, message });
      if (!res.ok) {
        toast.error("No se pudo enviar", {
          description: res.error,
          duration: res.connect ? Infinity : undefined,
          action: res.connect
            ? {
                label: "Conectar Outlook",
                // Navegación completa: es un route handler que redirige a Microsoft, no una página
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                onClick: () => window.location.assign("/api/outlook/connect"),
              }
            : undefined,
        });
        return;
      }
      toast.success("Cotización enviada", { description: `Se envió a ${res.to}` });
      onOpenChange(false);
      onSent?.();
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={send} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Enviar cotización{number ? ` ${number}` : ""}</DialogTitle>
            <DialogDescription>
              Se envía desde Outlook con un correo profesional y el PDF adjunto, ambos en inglés.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="send-to">Para</Label>
            <Input
              id="send-to"
              type="email"
              required
              autoFocus
              placeholder="cliente@correo.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="send-message">Mensaje personal (opcional, en inglés)</Label>
            <Textarea
              id="send-message"
              rows={4}
              maxLength={2000}
              placeholder="It was great speaking with you today! Let us know if you have any questions."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm text-accent-foreground">
            <Paperclip className="size-4 shrink-0" />
            Estimate{number ? `-${number}` : ""}.pdf
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => handleOpenChange(false)} disabled={sending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={sending || !to.trim()} className="rounded-full">
              {sending ? <Loader2 className="animate-spin" /> : <Mail />} {sending ? "Enviando…" : "Enviar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
