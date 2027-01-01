"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { scheduleApi, type ScheduleProfessional, type WeeklySchedule } from "@/lib/schedule";
import { ExceptionsTab } from "./exceptions-tab";
import { WeeklyTab } from "./weekly-tab";

interface ScheduleManagerProps {
  token: string | undefined;
  isAdmin: boolean;
}

export function ScheduleManager({ token, isAdmin }: ScheduleManagerProps) {
  const [professionals, setProfessionals] = useState<ScheduleProfessional[]>([]);
  const [studioWeekly, setStudioWeekly] = useState<WeeklySchedule | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const [pros, studio] = await Promise.all([
        scheduleApi.professionals(token),
        scheduleApi.studio(token),
      ]);
      setProfessionals(pros);
      setStudioWeekly(studio.weekly);
    } catch (error) {
      console.error("Erro ao carregar a agenda:", error);
      setFailed(true);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  if (failed) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-lg border p-6">
        <p>Não foi possível carregar a agenda.</p>
        <Button variant="outline" onClick={load}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  if (!studioWeekly) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="A carregar" />
      </div>
    );
  }

  return (
    <Tabs defaultValue="exceptions" className="gap-6">
      <TabsList className="w-full md:w-fit">
        <TabsTrigger value="exceptions">Bloqueios e exceções</TabsTrigger>
        <TabsTrigger value="weekly">Horário semanal</TabsTrigger>
      </TabsList>
      <TabsContent value="exceptions">
        <ExceptionsTab token={token} professionals={professionals} studioWeekly={studioWeekly} />
      </TabsContent>
      <TabsContent value="weekly">
        <WeeklyTab
          token={token}
          isAdmin={isAdmin}
          professionals={professionals}
          studioWeekly={studioWeekly}
          onSaved={load}
        />
      </TabsContent>
    </Tabs>
  );
}
