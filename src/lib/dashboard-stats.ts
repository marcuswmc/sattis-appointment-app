import type { Appointment } from "@/hooks/appointments-context"

/** Estado de uma marcação no dashboard. São exclusivos: a soma dos quatro dá o total. */
export type AppointmentState = "finished" | "missed" | "confirmed" | "canceled"

export type StateCounts = Record<AppointmentState, number>

export const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
]

/** Uma coluna do gráfico: um mês do ano, ou um dia quando há um mês escolhido */
export interface BucketStats extends StateCounts {
  name: string
}

/** "2027", ou "março de 2027" quando há um mês escolhido (0 = janeiro) */
export function formatPeriod(year: number, month: number | null): string {
  return month === null ? String(year) : `${MONTHS[month].toLowerCase()} de ${year}`
}

export interface RankingItem {
  id: string
  name: string
  count: number
}

/** Números de um ano, ou só do mês escolhido desse ano */
export interface YearStats extends StateCounts {
  year: number
  total: number
  /** Confirmadas de hoje em diante */
  upcoming: number
  /** Confirmadas com data passada que ninguém finalizou, cancelou ou marcou com falta */
  overdue: number
  /** Soma do preço atual dos serviços concluídos (a marcação não guarda o preço cobrado) */
  value: number
  buckets: BucketStats[]
  byProfessional: RankingItem[]
  byService: RankingItem[]
}

export interface DashboardStats {
  currentYear: number
  /** Do mais recente para o mais antigo. Inclui sempre o ano atual. */
  years: YearStats[]
  today: number
  nextSevenDays: number
  /** Marcações com data ilegível, que não entram em nenhum ano */
  invalidDates: number
}

/** yyyy-MM-dd na hora local, o formato em que a API guarda as datas */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

// A falta vem primeiro: é uma flag que convive com qualquer status
function getState(appointment: Appointment): AppointmentState | null {
  if (appointment.isMissed) return "missed"
  if (appointment.status === "FINISHED") return "finished"
  if (appointment.status === "CANCELED") return "canceled"
  if (appointment.status === "CONFIRMED") return "confirmed"
  return null
}

const emptyCounts = (): StateCounts => ({ finished: 0, missed: 0, confirmed: 0, canceled: 0 })

function rank(items: Map<string, RankingItem>): RankingItem[] {
  return Array.from(items.values()).sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt")
  )
}

function addTo(
  items: Map<string, RankingItem>,
  // A API devolve null quando o serviço ou profissional já foi apagado
  entity: { _id: string; name: string } | null | undefined,
  removedLabel: string
) {
  const id = entity?._id ?? "removed"
  const item = items.get(id) ?? { id, name: entity?.name ?? removedLabel, count: 0 }
  item.count++
  items.set(id, item)
}

function buildYear(
  year: number,
  month: number | null,
  appointments: Appointment[],
  todayKey: string
): YearStats {
  const counts = emptyCounts()
  const names =
    month === null
      ? MONTHS
      : Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, i) => String(i + 1))
  const buckets: BucketStats[] = names.map((name) => ({ name, ...emptyCounts() }))
  const professionals = new Map<string, RankingItem>()
  const services = new Map<string, RankingItem>()
  let total = 0
  let upcoming = 0
  let overdue = 0
  let value = 0

  for (const appointment of appointments) {
    const state = getState(appointment)
    if (!state) continue

    const appointmentMonth = Number(appointment.date.slice(5, 7)) - 1
    if (month !== null && appointmentMonth !== month) continue

    const bucket =
      buckets[month === null ? appointmentMonth : Number(appointment.date.slice(8, 10)) - 1]

    total++
    counts[state]++
    if (bucket) bucket[state]++

    if (state === "confirmed") {
      if (appointment.date.slice(0, 10) >= todayKey) upcoming++
      else overdue++
    }
    if (state === "finished") value += appointment.serviceId?.price ?? 0
    if (state !== "canceled") {
      addTo(professionals, appointment.professionalId, "Profissional removido")
      addTo(services, appointment.serviceId, "Serviço removido")
    }
  }

  return {
    year,
    ...counts,
    total,
    upcoming,
    overdue,
    value,
    buckets,
    byProfessional: rank(professionals),
    byService: rank(services),
  }
}

/** `month` (0 = janeiro) limita os números de todos os anos a esse mês; null mostra o ano inteiro */
export function buildDashboardStats(
  appointments: Appointment[],
  now: Date,
  month: number | null
): DashboardStats {
  const currentYear = now.getFullYear()
  const todayKey = toDateKey(now)
  const lastKey = toDateKey(new Date(currentYear, now.getMonth(), now.getDate() + 6))
  const byYear = new Map<number, Appointment[]>([[currentYear, []]])
  let today = 0
  let nextSevenDays = 0
  let invalidDates = 0

  for (const appointment of appointments) {
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}/.test(appointment.date)) {
      invalidDates++
      continue
    }

    const year = Number(appointment.date.slice(0, 4))
    const list = byYear.get(year)
    if (list) list.push(appointment)
    else byYear.set(year, [appointment])

    const day = appointment.date.slice(0, 10)
    if (getState(appointment) === "confirmed" && day >= todayKey && day <= lastKey) {
      nextSevenDays++
      if (day === todayKey) today++
    }
  }

  return {
    currentYear,
    years: Array.from(byYear, ([year, list]) => buildYear(year, month, list, todayKey)).sort(
      (a, b) => b.year - a.year
    ),
    today,
    nextSevenDays,
    invalidDates,
  }
}
