"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  scheduleApi,
  validatePeriods,
  WEEKDAY_ROWS,
  type Conflict,
  type ScheduleProfessional,
  type WeeklySchedule,
} from "@/lib/schedule";
import { ConflictList } from "./conflict-list";
import { PeriodFields } from "./period-fields";

interface WeeklyTabProps {
  token: string | undefined;
  isAdmin: boolean;
  professionals: ScheduleProfessional[];
  studioWeekly: WeeklySchedule;
  onSaved: () => Promise<void>;
}

const STUDIO = "studio";

export function WeeklyTab({ token, isAdmin, professionals, studioWeekly, onSaved }: WeeklyTabProps) {
  const [scope, setScope] = useState(STUDIO);
  const professional = professionals.find((p) => p._id === scope);
  const ownWeekly = professional?.weeklySchedule ?? null;

  const [inherits, setInherits] = useState(false);
  const [weekly, setWeekly] = useState<WeeklySchedule>(studioWeekly);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  useEffect(() => {
    setInherits(scope !== STUDIO && !ownWeekly);
    setWeekly(ownWeekly ?? studioWeekly);
    setError(null);
  }, [scope, ownWeekly, studioWeekly]);

  const setDay = (day: string, periods: WeeklySchedule[string]) => {
    setWeekly((prev) => ({ ...prev, [day]: periods }));
    setError(null);
  };

  const handleSave = async () => {
    if (!inherits) {
      for (const { key, label } of WEEKDAY_ROWS) {
        const problem = validatePeriods(weekly[key] ?? []);
        if (problem) {
          setError(`${label}: ${problem}`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const result =
        scope === STUDIO
          ? await scheduleApi.saveStudio(token, weekly)
          : await scheduleApi.saveProfessional(token, scope, inherits ? null : weekly);
      toast.success("Horário atualizado");
      setConflicts(result.conflicts);
      await onSaved();
    } catch (err) {
      console.error("Erro ao guardar o horário:", err);
      toast.error("Não foi possível guardar o horário. Tente de novo.");
    } finally {
      setSaving(false);
    }
  };

  const readOnly = !isAdmin || inherits;
  const shown = inherits ? studioWeekly : weekly;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Select value={scope} onValueChange={setScope}>
          <SelectTrigger className="w-full md:w-48" aria-label="Horário de">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={STUDIO}>Estúdio</SelectItem>
            {professionals.map((p) => (
              <SelectItem key={p._id} value={p._id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {professional && (
          <div className="flex items-center gap-2">
            <Switch
              id="inherits"
              checked={inherits}
              disabled={!isAdmin}
              onCheckedChange={(checked) => {
                setInherits(checked);
                setError(null);
              }}
            />
            <Label htmlFor="inherits">Segue o horário do estúdio</Label>
          </div>
        )}
      </div>

      <p className="max-w-2xl text-sm text-muted-foreground">
        {isAdmin
          ? "As horas são as de início da marcação. “Última, +45 min” é a última hora para serviços com mais de 45 minutos; em branco, vale a última marcação."
          : "Só um administrador pode alterar o horário semanal. Para fechar um dia ou bloquear horas, use “Bloqueios e exceções”."}
      </p>

      <ul className="divide-y rounded-lg border">
        {WEEKDAY_ROWS.map(({ key, label }) => {
          const periods = shown[key] ?? [];
          const open = periods.length > 0;
          return (
            <li key={key} className="flex flex-col gap-3 p-4 md:flex-row md:items-start md:gap-8">
              <div className={`flex w-40 shrink-0 items-center gap-3 ${open ? "md:pt-7" : ""}`}>
                <Switch
                  id={`day-${key}`}
                  checked={open}
                  disabled={readOnly}
                  onCheckedChange={(checked) => {
                    const normal = normalWorkday(weekly);
                    setDay(key, checked ? (normal.length ? normal : [{ start: "", lastStart: "" }]) : []);
                  }}
                />
                <Label htmlFor={`day-${key}`}>{label}</Label>
              </div>
              {open ? (
                <PeriodFields periods={periods} disabled={readOnly} onChange={(p) => setDay(key, p)} />
              ) : (
                <p className="text-sm text-muted-foreground">Fechado</p>
              )}
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {isAdmin && (
        <Button onClick={handleSave} disabled={saving} className="w-full md:w-auto">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Guardar horário
        </Button>
      )}

      <Dialog open={conflicts.length > 0} onOpenChange={(open) => !open && setConflicts([])}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Horário guardado, com marcações fora dele</DialogTitle>
            <DialogDescription>
              Estas marcações continuam confirmadas. Fale com os clientes ou cancele-as em Marcações.
            </DialogDescription>
          </DialogHeader>
          <ConflictList conflicts={conflicts} />
          <DialogFooter>
            <Button onClick={() => setConflicts([])}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
