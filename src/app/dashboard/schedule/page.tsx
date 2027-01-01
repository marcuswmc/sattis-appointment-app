import { auth } from "@/lib/auth";
import { ScheduleManager } from "@/components/schedule/schedule-manager";

export default async function SchedulePage() {
  const session = await auth();

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Agenda</h2>
        <p className="text-muted-foreground">
          Dias fechados, horas bloqueadas e horário de atendimento. As alterações aparecem logo no site.
        </p>
      </div>
      <ScheduleManager token={session?.user.accessToken} isAdmin={session?.user.role === "ADMIN"} />
    </div>
  );
}
