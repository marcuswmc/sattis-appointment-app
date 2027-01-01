"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useAppointments, type Appointment } from "@/hooks/appointments-context";

/** A API só aceita faltas a partir do próprio dia da marcação. */
export const canMarkMissed = (appointment: Appointment): boolean => {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Lisbon",
  }).format(new Date());
  return appointment.date <= today;
};

async function patch(path: string, token: string, body?: object) {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || "Não foi possível guardar a alteração.");
  }
  return data;
}

const errorMessage = (error: unknown) =>
  error instanceof TypeError
    ? "Não foi possível conectar ao servidor."
    : (error as Error).message;

export function useMissedActions(token: string | undefined) {
  const { setAppointments, setMissedAppointments } = useAppointments();

  /** Marca ou remove a falta de uma marcação. Devolve true se ficou guardado. */
  const setMissed = useCallback(
    async (appointment: Appointment, isMissed: boolean): Promise<boolean> => {
      if (!token) return false;

      const save = async (value: boolean) => {
        await patch(`/appointment/toggle-missed/${appointment._id}`, token, {
          isMissed: value,
        });
        setAppointments((prev) =>
          prev.map((app) =>
            app._id === appointment._id ? { ...app, isMissed: value } : app
          )
        );
        setMissedAppointments((prev) => {
          const others = prev.filter((app) => app._id !== appointment._id);
          if (!value) return others;
          return [...others, { ...appointment, isMissed: true }].sort((a, b) =>
            `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)
          );
        });
      };

      try {
        await save(isMissed);
        toast(isMissed ? "Falta marcada" : "Falta removida", {
          description: `${appointment.customerName}, ${appointment.time}`,
          action: {
            label: "Anular",
            onClick: () => {
              save(!isMissed).catch((error) =>
                toast.error("Erro ao anular", { description: errorMessage(error) })
              );
            },
          },
        });
        return true;
      } catch (error) {
        toast.error(
          isMissed ? "Erro ao marcar falta" : "Erro ao remover falta",
          { description: errorMessage(error) }
        );
        return false;
      }
    },
    [token, setAppointments, setMissedAppointments]
  );

  /** Remove todas as faltas de um cliente. */
  const clearCustomerMissed = useCallback(
    async (customerEmail: string): Promise<boolean> => {
      if (!token) return false;
      const key = customerEmail.toLowerCase();

      try {
        await patch(
          `/appointments/reset-missed-count/${encodeURIComponent(customerEmail)}`,
          token
        );
        setAppointments((prev) =>
          prev.map((app) =>
            app.customerEmail.toLowerCase() === key
              ? { ...app, isMissed: false }
              : app
          )
        );
        setMissedAppointments((prev) =>
          prev.filter((app) => app.customerEmail.toLowerCase() !== key)
        );
        toast("Faltas removidas", {
          description: `${customerEmail} ficou sem faltas.`,
        });
        return true;
      } catch (error) {
        toast.error("Erro ao remover faltas", { description: errorMessage(error) });
        return false;
      }
    },
    [token, setAppointments, setMissedAppointments]
  );

  return { setMissed, clearCustomerMissed };
}
