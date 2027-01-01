import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Marcações no dia de hoje. No servidor (em UTC) é preciso indicar o fuso do estúdio
export function todayAppointmentsUrl(timeZone?: string): string {
  // "sv-SE" formata como YYYY-MM-DD
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date())
  return `/dashboard/appointments?date=${today}`
}



export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value)
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date))
}

export function formatTime(date: string | Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date))
}

/** "01/01/2027 às 15:02", sempre na hora do estúdio. */
export function formatStudioDateTime(date: string | Date): string {
  const value = new Date(date)
  const timeZone = "Europe/Lisbon"
  const day = value.toLocaleDateString("pt-PT", {
    timeZone,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
  const time = value.toLocaleTimeString("pt-PT", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  })
  return `${day} às\u00a0${time}`
}
