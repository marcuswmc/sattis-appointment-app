import type { ReactNode } from "react";
import { Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MissedFlag } from "@/components/missed-flag";
import type { Appointment } from "@/hooks/appointments-context";
import { canceledByLabel, formatDate, formatStudioDateTime } from "@/lib/utils";

interface AppointmentCardProps {
  appointment: Appointment;
  missedCount: number;
  /** Menu de ações, o mesmo da tabela */
  actions: ReactNode;
}

/** Uma marcação no telemóvel, onde a tabela não cabe. */
export function AppointmentCard({ appointment, missedCount, actions }: AppointmentCardProps) {
  const { status, canceledAt } = appointment;

  return (
    <li className="space-y-1 rounded-lg border py-2 pr-2 pl-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-lg font-semibold tabular-nums">{appointment.time}</span>
          <span className="text-sm text-muted-foreground">{formatDate(appointment.date)}</span>
          {status === "FINISHED" && <Badge>Concluída</Badge>}
          {status === "CANCELED" && <Badge variant="secondary">Cancelada</Badge>}
        </div>
        {actions}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pr-2">
        <p className="min-w-0 font-medium break-words">{appointment.customerName}</p>
        <MissedFlag
          isMissed={appointment.isMissed}
          customerEmail={appointment.customerEmail}
          count={missedCount}
        />
      </div>
      <p className="pr-2 text-sm text-muted-foreground">
        {appointment.serviceId.name}, com {appointment.professionalId.name}
      </p>
      <a
        href={`tel:${appointment.customerPhone.replace(/\s/g, "")}`}
        className="inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
      >
        <Phone className="h-4 w-4" />
        {appointment.customerPhone}
      </a>
      {canceledAt && (
        <p className="pb-2 text-sm text-muted-foreground">
          Cancelada {canceledByLabel(appointment.canceledBy)} {formatStudioDateTime(canceledAt)}
        </p>
      )}
    </li>
  );
}

/** Ao mudar de página no telemóvel, volta ao início da lista. */
export function scrollToTopOnMobile() {
  if (window.matchMedia("(max-width: 767px)").matches) window.scrollTo({ top: 0 });
}
