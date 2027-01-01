import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { YearStats } from "@/lib/dashboard-stats"
import { cn } from "@/lib/utils"
import { formatEuro, formatNumber, formatShare } from "@/components/dashboard/format"

interface YearCardsProps {
  stats: YearStats
  isAdmin: boolean
}

export function YearCards({ stats, isAdmin }: YearCardsProps) {
  const cards = [
    {
      label: "Marcações",
      value: formatNumber(stats.total),
      detail: `${formatNumber(stats.upcoming)} por realizar`,
    },
    {
      label: "Concluídas",
      value: formatNumber(stats.finished),
      detail:
        stats.overdue > 0
          ? `${formatNumber(stats.overdue)} com data passada por finalizar`
          : "Nenhuma por finalizar",
    },
    {
      label: "Faltas",
      value: formatNumber(stats.missed),
      detail: `${formatShare(stats.missed, stats.total)} das marcações`,
    },
    {
      label: "Canceladas",
      value: formatNumber(stats.canceled),
      detail: `${formatShare(stats.canceled, stats.total)} das marcações`,
    },
  ]

  if (isAdmin) {
    cards.push({
      label: "Valor estimado",
      value: formatEuro(stats.value),
      detail: "Concluídas, a preços atuais",
    })
  }

  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-4",
        isAdmin ? "@4xl/main:grid-cols-5" : "@4xl/main:grid-cols-4"
      )}
    >
      {cards.map((card) => (
        <Card key={card.label} className="gap-2 py-4 last:odd:col-span-2 @4xl/main:last:odd:col-span-1">
          <CardHeader className="px-4">
            <CardDescription>{card.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold">{card.value}</CardTitle>
          </CardHeader>
          <CardContent className="px-4 text-sm text-muted-foreground">{card.detail}</CardContent>
        </Card>
      ))}
    </div>
  )
}
