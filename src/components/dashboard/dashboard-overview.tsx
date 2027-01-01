"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import { AppointmentsChart } from "@/components/dashboard/appointments-chart"
import { RankingCard } from "@/components/dashboard/ranking-card"
import { YearCards } from "@/components/dashboard/year-cards"
import { YearsTable } from "@/components/dashboard/years-table"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAppointments, type Appointment } from "@/hooks/appointments-context"
import { buildDashboardStats, formatPeriod, MONTHS, toDateKey } from "@/lib/dashboard-stats"

interface DashboardOverviewProps {
  token: string | undefined
  isAdmin: boolean
}

export function DashboardOverview({ token, isAdmin }: DashboardOverviewProps) {
  const { setAppointments } = useAppointments()
  const [data, setData] = useState<Appointment[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [month, setMonth] = useState<number | null>(null) // null = ano inteiro

  // Pedido próprio em vez do fetchAppointments do contexto: esse faz também um pedido
  // de faltas por cada cliente, o que aqui seria um por cada cliente de todos os anos.
  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return
      setIsLoading(true)
      setHasError(false)
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const appointments: Appointment[] = await response.json()
        setData(appointments)
        setAppointments(appointments) // mantém o contador de marcações no menu
      } catch (error) {
        if (signal?.aborted) return
        console.error("Erro ao carregar o dashboard:", error)
        setHasError(true)
      } finally {
        if (!signal?.aborted) setIsLoading(false)
      }
    },
    [token, setAppointments]
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const stats = useMemo(
    () => (data ? buildDashboardStats(data, new Date(), month) : null),
    [data, month]
  )

  if (!stats) {
    return hasError ? (
      <div className="flex flex-col items-start gap-3 rounded-lg border p-6">
        <p>Não foi possível carregar os dados do dashboard.</p>
        <Button variant="outline" onClick={() => load()} disabled={isLoading}>
          {isLoading && <Loader2 className="animate-spin" />}
          Tentar novamente
        </Button>
      </div>
    ) : (
      <DashboardSkeleton />
    )
  }

  const year = selectedYear ?? stats.currentYear
  const yearStats = stats.years.find((item) => item.year === year) ?? stats.years[0]
  const period = formatPeriod(yearStats.year, month)

  return (
    <div className="@container/main space-y-6 pb-6">
      <p className="text-sm text-muted-foreground">
        <Link
          href={`/dashboard/appointments?date=${toDateKey(new Date())}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Hoje: {stats.today} {stats.today === 1 ? "marcação" : "marcações"}
        </Link>
        {" · "}
        Próximos 7 dias: {stats.nextSevenDays}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          value={String(yearStats.year)}
          onValueChange={(value) => setSelectedYear(Number(value))}
          className="max-w-full"
        >
          <TabsList aria-label="Ano" className="max-w-full justify-start overflow-x-auto">
            {stats.years.map((item) => (
              <TabsTrigger key={item.year} value={String(item.year)} className="cursor-pointer px-4">
                {item.year}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Select
          value={month === null ? "all" : String(month)}
          onValueChange={(value) => setMonth(value === "all" ? null : Number(value))}
        >
          <SelectTrigger aria-label="Mês" className="w-40 cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Ano inteiro</SelectItem>
            {MONTHS.map((name, index) => (
              <SelectItem key={name} value={String(index)}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <YearCards stats={yearStats} isAdmin={isAdmin} />
      <AppointmentsChart stats={yearStats} period={period} isMonth={month !== null} />
      <div className="grid grid-cols-1 gap-4 @3xl/main:grid-cols-2">
        <RankingCard
          title="Marcações por profissional"
          period={period}
          items={yearStats.byProfessional}
        />
        <RankingCard
          title="Serviços mais marcados"
          period={period}
          items={yearStats.byService}
        />
      </div>
      <YearsTable
        years={stats.years}
        currentYear={stats.currentYear}
        month={month}
        isAdmin={isAdmin}
      />

      {stats.invalidDates > 0 && (
        <p className="text-sm text-muted-foreground">
          Marcações com data inválida, fora destes números: {stats.invalidDates}.
        </p>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="A carregar o dashboard">
      <Skeleton className="h-9 w-48" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </div>
  )
}
