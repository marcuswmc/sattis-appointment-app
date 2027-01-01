"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit, Loader2, Plus, Trash } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  formatDayRange,
  scheduleApi,
  todayInStudio,
  TYPE_LABELS,
  type ScheduleException,
  type ScheduleProfessional,
  type WeeklySchedule,
} from "@/lib/schedule";
import { ExceptionDialog } from "./exception-dialog";

interface ExceptionsTabProps {
  token: string | undefined;
  professionals: ScheduleProfessional[];
  studioWeekly: WeeklySchedule;
}

function describe(e: ScheduleException): string {
  if (e.type === "BLOCK") return e.ranges.map((r) => `${r.from} às ${r.to}`).join(", ");
  if (e.type === "OPEN") {
    return e.periods.length
      ? e.periods.map((p) => `marcações das ${p.start} às ${p.lastStart}`).join(", ")
      : "horário normal";
  }
  return "o dia todo";
}

export function ExceptionsTab({ token, professionals, studioWeekly }: ExceptionsTabProps) {
  const [exceptions, setExceptions] = useState<ScheduleException[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [scope, setScope] = useState("all");
  const [showPast, setShowPast] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleException | null>(null);
  const [toDelete, setToDelete] = useState<ScheduleException | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setExceptions(await scheduleApi.exceptions(token, showPast ? undefined : todayInStudio()));
    } catch (error) {
      console.error("Erro ao carregar os bloqueios:", error);
      setFailed(true);
    }
  }, [token, showPast]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () =>
      (exceptions ?? []).filter((e) => {
        if (scope === "all") return true;
        if (scope === "studio") return !e.professionalId;
        return e.professionalId?._id === scope;
      }),
    [exceptions, scope]
  );

  const openDialog = (exception: ScheduleException | null) => {
    setEditing(exception);
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await scheduleApi.deleteException(token, toDelete._id);
      toast.success("Removido da agenda");
      load();
    } catch (error) {
      console.error("Erro ao remover o bloqueio:", error);
      toast.error("Não foi possível remover. Tente de novo.");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Select value={scope} onValueChange={setScope}>
            <SelectTrigger className="w-full md:w-48" aria-label="Filtrar por profissional">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="studio">Estúdio todo</SelectItem>
              {professionals.map((p) => (
                <SelectItem key={p._id} value={p._id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2">
            <Switch id="show-past" checked={showPast} onCheckedChange={setShowPast} />
            <Label htmlFor="show-past">Mostrar anteriores</Label>
          </div>
        </div>
        <Button onClick={() => openDialog(null)}>
          <Plus className="h-4 w-4" />
          Adicionar
        </Button>
      </div>

      {failed ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border p-6">
          <p>Não foi possível carregar os bloqueios.</p>
          <Button variant="outline" onClick={load}>
            Tentar de novo
          </Button>
        </div>
      ) : exceptions === null ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="A carregar" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-lg border p-6 text-center">
          <p className="font-medium">Sem bloqueios nem exceções</p>
          <p className="text-sm text-muted-foreground">
            Vale o horário semanal. Use “Adicionar” para feriados, férias ou dias extra.
          </p>
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {visible.map((e) => (
            <li key={e._id} className="flex items-start justify-between gap-4 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{formatDayRange(e.startDate, e.endDate)}</span>
                  <Badge variant={e.type === "OPEN" ? "default" : "secondary"}>{TYPE_LABELS[e.type]}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {e.professionalId?.name ?? "Estúdio todo"}, {describe(e)}
                </p>
                {(e.reason || e.updatedBy?.name) && (
                  <p className="text-sm text-muted-foreground">
                    {[e.reason, e.updatedBy?.name && `por ${e.updatedBy.name}`].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="icon" aria-label="Editar" onClick={() => openDialog(e)}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" aria-label="Remover" onClick={() => setToDelete(e)}>
                  <Trash className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialogOpen && (
        <ExceptionDialog
          token={token}
          professionals={professionals}
          studioWeekly={studioWeekly}
          exception={editing}
          onClose={() => setDialogOpen(false)}
          onSaved={() => {
            setDialogOpen(false);
            load();
          }}
        />
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover da agenda?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `${TYPE_LABELS[toDelete.type]}, ${formatDayRange(toDelete.startDate, toDelete.endDate)}. Volta a valer o horário semanal.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
