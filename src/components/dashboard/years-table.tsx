import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MONTHS, type YearStats } from "@/lib/dashboard-stats"
import { formatEuro, formatNumber } from "@/components/dashboard/format"

interface YearsTableProps {
  years: YearStats[]
  currentYear: number
  month: number | null
  isAdmin: boolean
}

const COLUMNS = [
  { key: "total", label: "Marcações" },
  { key: "finished", label: "Concluídas" },
  { key: "confirmed", label: "Confirmadas" },
  { key: "missed", label: "Faltas" },
  { key: "canceled", label: "Canceladas" },
] as const

export function YearsTable({ years, currentYear, month, isAdmin }: YearsTableProps) {
  const previous = years.filter((item) => item.year < currentYear)
  const sum = (key: (typeof COLUMNS)[number]["key"] | "value") =>
    previous.reduce((total, item) => total + item[key], 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {month === null ? "Ano a ano" : `${MONTHS[month]}, ano a ano`}
        </CardTitle>
        <CardDescription>
          {currentYear} à parte, com o total dos anos anteriores no fim
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table className="tabular-nums">
          <TableHeader>
            <TableRow>
              <TableHead>Ano</TableHead>
              {COLUMNS.map((column) => (
                <TableHead key={column.key} className="text-right">
                  {column.label}
                </TableHead>
              ))}
              {isAdmin && <TableHead className="text-right">Valor estimado</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {years.map((item) => (
              <TableRow key={item.year} className={item.year === currentYear ? "font-semibold" : ""}>
                <TableCell>{item.year}</TableCell>
                {COLUMNS.map((column) => (
                  <TableCell key={column.key} className="text-right">
                    {formatNumber(item[column.key])}
                  </TableCell>
                ))}
                {isAdmin && <TableCell className="text-right">{formatEuro(item.value)}</TableCell>}
              </TableRow>
            ))}
          </TableBody>
          {previous.length > 1 && (
            <TableFooter>
              <TableRow>
                <TableCell>Antes de {currentYear}</TableCell>
                {COLUMNS.map((column) => (
                  <TableCell key={column.key} className="text-right">
                    {formatNumber(sum(column.key))}
                  </TableCell>
                ))}
                {isAdmin && <TableCell className="text-right">{formatEuro(sum("value"))}</TableCell>}
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </CardContent>
    </Card>
  )
}
