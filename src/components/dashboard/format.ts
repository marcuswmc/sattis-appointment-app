const number = new Intl.NumberFormat("pt-PT")
const percent = new Intl.NumberFormat("pt-PT", { style: "percent", maximumFractionDigits: 0 })
const euro = new Intl.NumberFormat("pt-PT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})

export const formatNumber = (value: number) => number.format(value)
export const formatEuro = (value: number) => euro.format(value)
export const formatShare = (part: number, total: number) => percent.format(total ? part / total : 0)
