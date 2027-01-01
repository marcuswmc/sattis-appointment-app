"use client";

import { useEffect, useState } from "react";
import { Flag, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Appointment } from "@/hooks/appointments-context";
import { useMissedActions } from "@/hooks/use-missed-actions";
import { formatDate } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Confirmada",
  FINISHED: "Finalizada",
  CANCELED: "Cancelada",
};

export function RegisterMissedDialog({ token }: { token: string | undefined }) {
  const { setMissed } = useMissedActions(token);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Appointment[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const term = search.trim();

  useEffect(() => {
    setHasError(false);
    if (!open || !token || term.length < 2) {
      setResults(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/appointments/missed-candidates?search=${encodeURIComponent(term)}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          }
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setResults(await response.json());
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Erro ao pesquisar marcações:", error);
        setResults(null);
        setHasError(true);
      }
      if (!controller.signal.aborted) setIsSearching(false);
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, term, token]);

  const handleMark = async (appointment: Appointment) => {
    setSavingId(appointment._id);
    const saved = await setMissed(appointment, true);
    setSavingId(null);
    if (saved) setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) setSearch("");
      }}
    >
      <DialogTrigger asChild>
        <Button className="h-11 w-full cursor-pointer md:h-9 md:w-auto">
          <Flag className="h-4 w-4" />
          Marcar falta
        </Button>
      </DialogTrigger>
      <DialogContent className="top-4 max-h-[calc(100dvh-2rem)] translate-y-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_minmax(0,1fr)] p-4 sm:top-[50%] sm:translate-y-[-50%] sm:p-6">
        <DialogHeader>
          <DialogTitle>Marcar falta</DialogTitle>
          <DialogDescription>
            Procure o cliente e escolha a marcação a que faltou.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="text-muted-foreground absolute top-3.5 left-3 md:top-2.5 h-4 w-4" />
          <Input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nome, email ou telefone"
            aria-label="Procurar cliente"
            className="h-11 pl-9 md:h-9"
          />
        </div>

        <div className="min-h-24 min-w-0 overflow-y-auto sm:max-h-[50vh]" aria-live="polite">
          {isSearching ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : hasError ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Não foi possível pesquisar. Tente novamente.
            </p>
          ) : !results ? null : results.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Nenhuma marcação sem falta encontrada até hoje.
            </p>
          ) : (
            <ul className="divide-y">
              {results.map((appointment) => (
                <li
                  key={appointment._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 text-sm">
                    <p className="font-medium break-words">{appointment.customerName}</p>
                    <p className="text-muted-foreground">
                      {formatDate(appointment.date)} às {appointment.time} ·{" "}
                      {STATUS_LABELS[appointment.status] ?? appointment.status}
                    </p>
                    <p className="text-muted-foreground truncate">
                      {appointment.serviceId?.name ?? "Serviço removido"} ·{" "}
                      {appointment.professionalId?.name ?? "Profissional removido"}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 cursor-pointer md:h-8"
                    disabled={savingId !== null}
                    onClick={() => handleMark(appointment)}
                  >
                    {savingId === appointment._id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Faltou
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
