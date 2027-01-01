import { formatDay, type Conflict } from "@/lib/schedule";

/** Marcações confirmadas que ficam fora da agenda. Nada é cancelado automaticamente. */
export function ConflictList({ conflicts }: { conflicts: Conflict[] }) {
  return (
    <ul className="max-h-64 space-y-2 overflow-y-auto text-sm">
      {conflicts.map((c) => (
        <li key={c._id} className="rounded-md border p-3">
          <p className="font-medium text-foreground">
            {formatDay(c.date)} às {c.time}, {c.customerName}
          </p>
          <p className="text-muted-foreground">
            {[c.serviceName, c.professionalName, c.customerPhone].filter(Boolean).join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
