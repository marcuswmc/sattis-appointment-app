"use client";

import { useState } from "react";
import { Loader2, Plus, Trash } from "lucide-react";
import { toast } from "sonner";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  normalWorkday,
  rangeForPeriod,
  scheduleApi,
  todayInStudio,
  validateException,
  type Conflict,
  type ExceptionInput,
  type ExceptionType,
  type ScheduleException,
  type ScheduleProfessional,
  type TimeRange,
  type WeeklySchedule,
} from "@/lib/schedule";
import { ConflictList } from "./conflict-list";
import { PeriodFields } from "./period-fields";

interface ExceptionDialogProps {
  token: string | undefined;
  professionals: ScheduleProfessional[];
  studioWeekly: WeeklySchedule;
  /** null = criar */
  exception: ScheduleException | null;
  onClose: () => void;
  onSaved: () => void;
}

const STUDIO = "studio";

export function ExceptionDialog({
  token,
  professionals,
  studioWeekly,
  exception,
  onClose,
  onSaved,
}: ExceptionDialogProps) {
  const [input, setInput] = useState<ExceptionInput>(() => ({
    professionalId: exception?.professionalId?._id ?? null,
    startDate: exception?.startDate ?? "",
    endDate: exception?.endDate ?? "",
    type: exception?.type ?? "CLOSED",
    ranges: exception?.ranges ?? [],
    periods: exception?.periods ?? [],
    reason: exception?.reason ?? "",
  }));
  const [error, setError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [saving, setSaving] = useState(false);

  // Qualquer alteração invalida o aviso de marcações afetadas
  const patch = (changes: Partial<ExceptionInput>) => {
    setInput((prev) => ({ ...prev, ...changes }));
    setError(null);
    setConflicts([]);
  };

  const workday = normalWorkday(
    professionals.find((p) => p._id === input.professionalId)?.weeklySchedule ?? studioWeekly
  );

  const changeType = (type: ExceptionType) =>
    patch({
      type,
      ranges: type === "BLOCK" && input.ranges.length === 0 ? [{ from: "", to: "" }] : input.ranges,
    });

  const updateRange = (index: number, changes: Partial<TimeRange>) =>
    patch({ ranges: input.ranges.map((r, i) => (i === index ? { ...r, ...changes } : r)) });

  const addPreset = (range: TimeRange) => patch({ ranges: [...input.ranges.filter((r) => r.from || r.to), range] });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data: ExceptionInput = {
      ...input,
      endDate: input.endDate || input.startDate,
      ranges: input.type === "BLOCK" ? input.ranges : [],
      periods: input.type === "OPEN" ? input.periods : [],
    };
    const problem = validateException(data);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      // Primeiro avisa das marcações afetadas; o segundo clique guarda
      if (conflicts.length === 0) {
        const preview = await scheduleApi.previewException(token, data);
        if (preview.conflicts.length > 0) {
          setConflicts(preview.conflicts);
          return;
        }
      }
      await scheduleApi.saveException(token, data, exception?._id);
      toast.success("Agenda atualizada");
      onSaved();
    } catch (err) {
      console.error("Erro ao guardar na agenda:", err);
      toast.error("Não foi possível guardar. Tente de novo.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{exception ? "Editar na agenda" : "Adicionar à agenda"}</DialogTitle>
          <DialogDescription>Feriados, férias, horas bloqueadas ou dias extra de atendimento.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="exception-type">O que acontece</Label>
              <Select value={input.type} onValueChange={(v) => changeType(v as ExceptionType)}>
                <SelectTrigger id="exception-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CLOSED">Fechar o dia todo</SelectItem>
                  <SelectItem value="BLOCK">Bloquear algumas horas</SelectItem>
                  <SelectItem value="OPEN">Abrir um dia extra</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exception-scope">Para quem</Label>
              <Select
                value={input.professionalId ?? STUDIO}
                onValueChange={(v) => patch({ professionalId: v === STUDIO ? null : v })}
              >
                <SelectTrigger id="exception-scope" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={STUDIO}>Estúdio todo</SelectItem>
                  {professionals.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exception-start">De</Label>
              <Input
                id="exception-start"
                type="date"
                min={exception ? undefined : todayInStudio()}
                value={input.startDate}
                onChange={(e) => {
                  const startDate = e.target.value;
                  // Mantém o fim quando ainda é válido; senão passa a um só dia
                  patch({ startDate, endDate: input.endDate > startDate ? input.endDate : startDate });
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exception-end">Até (inclusive)</Label>
              <Input
                id="exception-end"
                type="date"
                min={input.startDate || undefined}
                value={input.endDate}
                onChange={(e) => patch({ endDate: e.target.value })}
              />
            </div>
          </div>

          {input.type === "BLOCK" && (
            <fieldset className="min-w-0 space-y-3">
              <legend className="text-sm font-medium">Horas sem marcações</legend>
              <div className="flex flex-wrap gap-2">
                {workday.map((p) => (
                  <Button
                    key={p.start}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addPreset(rangeForPeriod(p))}
                  >
                    {p.start < "13:00" ? "Manhã toda" : "Tarde toda"}
                  </Button>
                ))}
              </div>
              {input.ranges.map((range, index) => (
                <div key={index} className="flex items-end gap-2 md:gap-3">
                  <div className="min-w-0 flex-1 space-y-1 md:flex-none">
                    <Label htmlFor={`range-from-${index}`} className="text-xs text-muted-foreground">
                      Das
                    </Label>
                    <Input
                      id={`range-from-${index}`}
                      type="time"
                      className="max-md:px-2 md:w-32"
                      value={range.from}
                      onChange={(e) => updateRange(index, { from: e.target.value })}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1 md:flex-none">
                    <Label htmlFor={`range-to-${index}`} className="text-xs text-muted-foreground">
                      Volta às
                    </Label>
                    <Input
                      id={`range-to-${index}`}
                      type="time"
                      className="max-md:px-2 md:w-32"
                      value={range.to}
                      onChange={(e) => updateRange(index, { to: e.target.value })}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remover horas"
                    onClick={() => patch({ ranges: input.ranges.filter((_, i) => i !== index) })}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => patch({ ranges: [...input.ranges, { from: "", to: "" }] })}
              >
                <Plus className="h-4 w-4" />
                Adicionar horas
              </Button>
            </fieldset>
          )}

          {input.type === "OPEN" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="normal-hours"
                  checked={input.periods.length === 0}
                  onCheckedChange={(checked) =>
                    patch({
                      periods: checked ? [] : workday.length ? workday : [{ start: "", lastStart: "" }],
                    })
                  }
                />
                <Label htmlFor="normal-hours">Com o horário de um dia normal</Label>
              </div>
              {input.periods.length > 0 && (
                <PeriodFields periods={input.periods} onChange={(periods) => patch({ periods })} />
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="exception-reason">Motivo (opcional, só para a equipa)</Label>
            <Input
              id="exception-reason"
              maxLength={200}
              placeholder="Feriado, férias…"
              value={input.reason}
              onChange={(e) => patch({ reason: e.target.value })}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          {conflicts.length > 0 && (
            <div role="alert" className="space-y-3">
              <p className="text-sm font-medium">
                {conflicts.length === 1
                  ? "Há 1 marcação confirmada nestas horas."
                  : `Há ${conflicts.length} marcações confirmadas nestas horas.`}{" "}
                Nada é cancelado: fale com os clientes ou cancele em Marcações.
              </p>
              <ConflictList conflicts={conflicts} />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {conflicts.length > 0 ? "Guardar mesmo assim" : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
