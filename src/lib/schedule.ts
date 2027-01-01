/** Tipos, pedidos à API e formatação da agenda. Datas "yyyy-MM-dd" e horas "HH:mm", no fuso do estúdio. */

export interface Period {
  start: string;
  /** Última hora a que se pode começar uma marcação. */
  lastStart: string;
  /** O mesmo, para serviços com mais de 45 minutos (opcional). */
  lastStartLong?: string;
}

export interface TimeRange {
  from: string;
  /** Hora a que volta a haver marcações (exclusiva). */
  to: string;
}

/** 0 = domingo … 6 = sábado; lista vazia = fechado. */
export type WeeklySchedule = Record<string, Period[]>;

export type ExceptionType = "CLOSED" | "BLOCK" | "OPEN";

export interface ScheduleException {
  _id: string;
  professionalId: { _id: string; name: string } | null;
  startDate: string;
  endDate: string;
  type: ExceptionType;
  ranges: TimeRange[];
  periods: Period[];
  reason?: string;
  createdBy?: { name: string } | null;
  updatedBy?: { name: string } | null;
}

export interface ExceptionInput {
  professionalId: string | null;
  startDate: string;
  endDate: string;
  type: ExceptionType;
  ranges: TimeRange[];
  periods: Period[];
  reason: string;
}

export interface Conflict {
  _id: string;
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  serviceName?: string;
  professionalName?: string;
}

export interface ScheduleProfessional {
  _id: string;
  name: string;
  weeklySchedule?: WeeklySchedule | null;
}

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

async function request<T>(token: string | undefined, path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? `HTTP ${response.status}`);
  }
  return response.json();
}

type Token = string | undefined;
type WithConflicts = { conflicts: Conflict[] };

export const scheduleApi = {
  professionals: (token: Token) => request<ScheduleProfessional[]>(token, "/professionals"),
  studio: (token: Token) => request<{ weekly: WeeklySchedule }>(token, "/schedule/studio"),
  saveStudio: (token: Token, weekly: WeeklySchedule) =>
    request<WithConflicts>(token, "/schedule/studio", "PUT", { weekly }),
  saveProfessional: (token: Token, id: string, weeklySchedule: WeeklySchedule | null) =>
    request<WithConflicts>(token, `/professional/${id}/schedule`, "PUT", { weeklySchedule }),
  exceptions: (token: Token, from?: string) =>
    request<ScheduleException[]>(token, `/schedule/exceptions${from ? `?from=${from}` : ""}`),
  previewException: (token: Token, input: ExceptionInput) =>
    request<WithConflicts>(token, "/schedule/exceptions/preview", "POST", input),
  saveException: (token: Token, input: ExceptionInput, id?: string) =>
    id
      ? request<WithConflicts>(token, `/schedule/exceptions/${id}`, "PUT", input)
      : request<WithConflicts>(token, "/schedule/exceptions", "POST", input),
  deleteException: (token: Token, id: string) =>
    request<unknown>(token, `/schedule/exceptions/${id}`, "DELETE"),
};

// ---------------------------------------------------------------------------
// Datas, horas e textos
// ---------------------------------------------------------------------------

export const todayInStudio = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());

/** "2027-04-02" → "sex., 02/04/2027" */
export const formatDay = (date: string) =>
  new Intl.DateTimeFormat("pt-PT", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));

export const formatDayRange = (start: string, end: string) =>
  start === end ? formatDay(start) : `${formatDay(start)} a ${formatDay(end)}`;

const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Faixa que bloqueia um período inteiro, incluindo a última hora de início. */
export const rangeForPeriod = (period: Period): TimeRange => ({
  from: period.start,
  to: toTime(Math.min(toMinutes(period.lastStart) + 15, 23 * 60 + 59)),
});

/** Horário do primeiro dia aberto da semana, a começar na terça (como a API faz nos dias extra). */
export const normalWorkday = (weekly: WeeklySchedule): Period[] =>
  ["2", "3", "4", "5", "6", "0", "1"].map((d) => weekly[d] ?? []).find((p) => p.length > 0) ?? [];

export const WEEKDAY_ROWS = [
  { key: "1", label: "Segunda" },
  { key: "2", label: "Terça" },
  { key: "3", label: "Quarta" },
  { key: "4", label: "Quinta" },
  { key: "5", label: "Sexta" },
  { key: "6", label: "Sábado" },
  { key: "0", label: "Domingo" },
];

export const TYPE_LABELS: Record<ExceptionType, string> = {
  CLOSED: "Fechado",
  BLOCK: "Horas bloqueadas",
  OPEN: "Dia extra aberto",
};

// ---------------------------------------------------------------------------
// Validação (as mesmas regras da API, com mensagens para a equipa)
// ---------------------------------------------------------------------------

export function validatePeriods(periods: Period[]): string | null {
  for (const p of periods) {
    if (!p.start || !p.lastStart) return "Preencha a primeira e a última marcação.";
    if (p.start > p.lastStart) return "A primeira marcação tem de ser antes da última.";
    if (p.lastStartLong && (p.lastStartLong < p.start || p.lastStartLong > p.lastStart)) {
      return "A última hora dos serviços longos tem de ficar entre a primeira e a última marcação.";
    }
  }
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start <= sorted[i - 1].lastStart) return "Há períodos sobrepostos.";
  }
  return null;
}

export function validateException(input: ExceptionInput): string | null {
  if (!input.startDate || !input.endDate) return "Escolha as datas.";
  if (input.endDate < input.startDate) return "A data de fim tem de ser igual ou depois da de início.";
  if (input.type === "BLOCK") {
    if (input.ranges.length === 0) return "Indique as horas a bloquear.";
    for (const r of input.ranges) {
      if (!r.from || !r.to) return "Preencha as horas a bloquear.";
      if (r.from >= r.to) return "A hora de início do bloqueio tem de ser antes da de fim.";
    }
  }
  if (input.type === "OPEN") return validatePeriods(input.periods);
  return null;
}
