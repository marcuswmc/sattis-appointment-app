import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { RankingItem } from "@/lib/dashboard-stats"
import { formatNumber } from "@/components/dashboard/format"

const MAX_ITEMS = 8

interface RankingCardProps {
  title: string
  period: string
  items: RankingItem[]
}

export function RankingCard({ title, period, items }: RankingCardProps) {
  const visible = items.slice(0, MAX_ITEMS)
  const hidden = items.length - visible.length
  const max = visible[0]?.count ?? 0

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Em {period}, sem contar as canceladas</CardDescription>
      </CardHeader>
      <CardContent>
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sem marcações em {period}.</p>
        ) : (
          <ol className="space-y-3 text-sm">
            {visible.map((item) => (
              <li key={item.id} className="space-y-1">
                <div className="flex justify-between gap-4">
                  <span className="truncate" title={item.name}>
                    {item.name}
                  </span>
                  <span className="tabular-nums">{formatNumber(item.count)}</span>
                </div>
                <div
                  className="h-2 rounded-r bg-[#257de0] dark:bg-[#338ced]"
                  style={{ width: `${(item.count / max) * 100}%` }}
                />
              </li>
            ))}
          </ol>
        )}
        {hidden > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            E mais {hidden} com menos marcações.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
