"use client";

import { useId } from "react";
import { Plus, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Period } from "@/lib/schedule";

interface PeriodFieldsProps {
  periods: Period[];
  onChange: (periods: Period[]) => void;
  disabled?: boolean;
}

/** Lista editável de períodos de atendimento de um dia. */
export function PeriodFields({ periods, onChange, disabled }: PeriodFieldsProps) {
  const id = useId();
  const update = (index: number, patch: Partial<Period>) =>
    onChange(periods.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  const field = (index: number, key: keyof Period, label: string) => (
    <div className="space-y-1">
      <Label htmlFor={`${id}-${index}-${key}`} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={`${id}-${index}-${key}`}
        type="time"
        className="md:w-32"
        value={periods[index][key] ?? ""}
        disabled={disabled}
        onChange={(e) => update(index, { [key]: e.target.value || (key === "lastStartLong" ? undefined : "") })}
      />
    </div>
  );

  return (
    <div className="space-y-3">
      {periods.map((_, index) => (
        <div key={index} className="grid grid-cols-2 items-end gap-3 md:flex md:flex-wrap">
          {field(index, "start", "Primeira marcação")}
          {field(index, "lastStart", "Última marcação")}
          {field(index, "lastStartLong", "Última, +45 min")}
          {!disabled && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remover período"
              onClick={() => onChange(periods.filter((_, i) => i !== index))}
            >
              <Trash className="h-4 w-4" />
            </Button>
          )}
        </div>
      ))}
      {!disabled && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange([...periods, { start: "", lastStart: "" }])}
        >
          <Plus className="h-4 w-4" />
          Adicionar período
        </Button>
      )}
    </div>
  );
}
