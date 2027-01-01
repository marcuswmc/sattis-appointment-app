"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AppointmentState, YearStats } from "@/lib/dashboard-stats"
import { formatNumber } from "@/components/dashboard/format"

const MONTHS = [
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

// Ordem e cores validadas para daltonismo nos dois temas; manter a ordem ao empilhar
const STATES: AppointmentState[] = ["finished", "missed", "confirmed", "canceled"]

const chartConfig = {
  finished: { label: "Concluídas", theme: { light: "#257de0", dark: "#338ced" } },
  missed: { label: "Faltas", theme: { light: "#f47230", dark: "#e76624" } },
  confirmed: { label: "Confirmadas", theme: { light: "#00b894", dark: "#00a888" } },
  canceled: { label: "Canceladas", theme: { light: "#f2a600", dark: "#d28e05" } },
} satisfies ChartConfig

export function MonthlyChart({ stats }: { stats: YearStats }) {
  const data = stats.months.map((item) => ({ ...item, name: MONTHS[item.month] }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Marcações por mês em {stats.year}</CardTitle>
        <CardDescription>Pela data da marcação, não pela data em que foi feita</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-2 sm:px-6">
        {stats.total === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Ainda não há marcações em {stats.year}.
          </p>
        ) : (
          <>
            <ChartContainer config={chartConfig} className="aspect-auto h-[280px] w-full">
              <BarChart data={data} maxBarSize={24} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(name: string) => name.slice(0, 3)}
                />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
                {STATES.map((state) => (
                  <Bar
                    key={state}
                    dataKey={state}
                    stackId="month"
                    fill={`var(--color-${state})`}
                    stroke="hsl(var(--card))"
                    strokeWidth={1}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ChartContainer>
            <details className="px-2 text-sm sm:px-0">
              <summary className="cursor-pointer text-muted-foreground">Ver em tabela</summary>
              <Table className="mt-2 tabular-nums">
                <TableHeader>
                  <TableRow>
                    <TableHead>Mês</TableHead>
                    {STATES.map((state) => (
                      <TableHead key={state} className="text-right">
                        {chartConfig[state].label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <TableRow key={item.month}>
                      <TableCell>{item.name}</TableCell>
                      {STATES.map((state) => (
                        <TableCell key={state} className="text-right">
                          {formatNumber(item[state])}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  )
}
