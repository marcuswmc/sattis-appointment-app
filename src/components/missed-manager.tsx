"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Loader2, Search, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RegisterMissedDialog } from "@/components/register-missed-dialog";
import { useAppointments, type Appointment } from "@/hooks/appointments-context";
import { useMissedActions } from "@/hooks/use-missed-actions";
import { matchesCustomer } from "@/lib/customer-search";
import { cn, formatDate } from "@/lib/utils";

const PAGE_SIZE = 50;
const ALL = "all";

const countLabel = (count: number) => `${count} ${count === 1 ? "falta" : "faltas"}`;

export function MissedManager({ token }: { token: string | undefined }) {
  const searchParams = useSearchParams();
  const {
    missedAppointments,
    missedError,
    hasLoadedMissed,
    getMissedCount,
    fetchMissedAppointments,
  } = useAppointments();
  const { setMissed, clearCustomerMissed } = useMissedActions(token);

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [professional, setProfessional] = useState(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showFilters, setShowFilters] = useState(false); // só no telemóvel
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [customerToClear, setCustomerToClear] = useState<Appointment | null>(null);

  useEffect(() => {
    fetchMissedAppointments(token);
  }, [token, fetchMissedAppointments]);

  const professionals = useMemo(() => {
    const names = new Map<string, string>();
    for (const { professionalId } of missedAppointments) {
      if (professionalId) names.set(professionalId._id, professionalId.name);
    }
    return Array.from(names).sort((a, b) => a[1].localeCompare(b[1], "pt"));
  }, [missedAppointments]);

  const filtered = useMemo(
    () =>
      missedAppointments.filter(
        (appointment) =>
          matchesCustomer(appointment, search) &&
          (professional === ALL || appointment.professionalId?._id === professional) &&
          (!from || appointment.date >= from) &&
          (!to || appointment.date <= to)
      ),
    [missedAppointments, search, professional, from, to]
  );

  // A lista vem da mais recente para a mais antiga: a primeira de cada cliente é a última falta
  const customers = useMemo(() => {
    const latest = new Map<string, Appointment>();
    for (const appointment of filtered) {
      const key = appointment.customerEmail.toLowerCase();
      if (!latest.has(key)) latest.set(key, appointment);
    }
    return Array.from(latest.values()).sort(
      (a, b) => getMissedCount(b.customerEmail) - getMissedCount(a.customerEmail)
    );
  }, [filtered, getMissedCount]);

  const hasFilters = Boolean(search || professional !== ALL || from || to);

  const activeFilters = [professional !== ALL, from, to].filter(Boolean).length;
  const mobileFilter = showFilters ? "" : "hidden md:block";

  const clearFilters = () => {
    setSearch("");
    setProfessional(ALL);
    setFrom("");
    setTo("");
  };

  const handleRemove = async (appointment: Appointment) => {
    setPendingId(appointment._id);
    await setMissed(appointment, false);
    setPendingId(null);
  };

  const emptyMessage = (
    <p className="text-muted-foreground px-4 py-12 text-center text-sm">
      {hasFilters
        ? "Nenhuma falta encontrada com estes filtros."
        : "Ainda não há faltas marcadas."}
    </p>
  );

  const showMore = (total: number) =>
    total > limit && (
      <div className="flex justify-center border-t p-3">
        <Button variant="outline" size="sm" className="h-11 md:h-8" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Mostrar mais ({total - limit})
        </Button>
      </div>
    );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Faltas</h2>
          <p className="text-muted-foreground">
            Veja quem faltou, marque novas faltas e corrija as que estão erradas
          </p>
        </div>
        <RegisterMissedDialog token={token} />
      </div>

      <div className="grid grid-cols-2 items-end gap-3 md:flex md:flex-wrap">
        <div className="col-span-2 space-y-1.5 md:min-w-64 md:flex-1">
          <Label htmlFor="missed-search">Cliente</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="text-muted-foreground absolute top-3.5 left-3 h-4 w-4 md:top-2.5" />
              <Input
                id="missed-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nome, email ou telefone"
                className="h-11 pl-9 md:h-9"
              />
            </div>
            <Button
              variant="outline"
              className="h-11 min-w-11 md:hidden"
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
              aria-label={
                activeFilters > 0
                  ? `Mais filtros, ${activeFilters} em uso`
                  : "Mais filtros"
              }
            >
              <Filter className="h-5 w-5" />
              {activeFilters > 0 && activeFilters}
            </Button>
          </div>
        </div>
        <div className={cn("col-span-2 space-y-1.5", mobileFilter)}>
          <Label htmlFor="missed-professional">Profissional</Label>
          <Select value={professional} onValueChange={setProfessional}>
            <SelectTrigger id="missed-professional" className="w-full cursor-pointer data-[size=default]:h-11 md:w-44 md:data-[size=default]:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos</SelectItem>
              {professionals.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className={cn("space-y-1.5", mobileFilter)}>
          <Label htmlFor="missed-from">De</Label>
          <Input
            id="missed-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            className="h-11 md:h-9 dark:[color-scheme:dark]"
          />
        </div>
        <div className={cn("space-y-1.5", mobileFilter)}>
          <Label htmlFor="missed-to">Até</Label>
          <Input
            id="missed-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            className="h-11 md:h-9 dark:[color-scheme:dark]"
          />
        </div>
        {hasFilters && (
          <Button
            variant="outline"
            onClick={clearFilters}
            className="col-span-2 h-11 cursor-pointer md:h-9"
          >
            <X className="h-4 w-4" />
            Limpar filtros
          </Button>
        )}
      </div>

      {missedError && !hasLoadedMissed ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border py-12 text-sm">
          <p className="text-muted-foreground">Não foi possível carregar as faltas.</p>
          <Button variant="outline" size="sm" className="h-11 md:h-8" onClick={() => fetchMissedAppointments(token)}>
            Tentar novamente
          </Button>
        </div>
      ) : !hasLoadedMissed ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <Tabs defaultValue="appointments" onValueChange={() => setLimit(PAGE_SIZE)}>
          <TabsList className="h-11 w-full md:h-9 md:w-fit">
            <TabsTrigger value="appointments">Faltas ({filtered.length})</TabsTrigger>
            <TabsTrigger value="customers">Clientes ({customers.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="appointments" className="rounded-lg border">
            {filtered.length === 0 && emptyMessage}
            <ul className="divide-y">
              {filtered.slice(0, limit).map((appointment) => (
                <li
                  key={appointment._id}
                  className="flex flex-col gap-3 px-4 py-3 text-sm md:flex-row md:items-center md:justify-between md:gap-4"
                >
                  <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-3 md:gap-4">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{appointment.customerName}</p>
                      <p className="text-muted-foreground">{appointment.customerPhone}</p>
                      <p className="text-muted-foreground break-all">
                        {appointment.customerEmail}
                      </p>
                    </div>
                    <div>
                      <p>
                        {formatDate(appointment.date)} às {appointment.time}
                      </p>
                      <p className="text-muted-foreground">
                        {countLabel(getMissedCount(appointment.customerEmail))} no total
                      </p>
                    </div>
                    <div className="text-muted-foreground min-w-0">
                      <p className="truncate">
                        {appointment.serviceId?.name ?? "Serviço removido"}
                      </p>
                      <p>{appointment.professionalId?.name ?? "Profissional removido"}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 cursor-pointer md:h-8"
                    disabled={pendingId !== null}
                    onClick={() => handleRemove(appointment)}
                    aria-label={`Remover falta de ${appointment.customerName} em ${formatDate(appointment.date)}`}
                  >
                    Remover
                  </Button>
                </li>
              ))}
            </ul>
            {showMore(filtered.length)}
          </TabsContent>

          <TabsContent value="customers" className="rounded-lg border">
            {customers.length === 0 && emptyMessage}
            <ul className="divide-y">
              {customers.slice(0, limit).map((customer) => (
                <li
                  key={customer.customerEmail.toLowerCase()}
                  className="flex flex-col gap-3 px-4 py-3 text-sm md:flex-row md:items-center md:justify-between md:gap-4"
                >
                  <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-3 md:gap-4">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{customer.customerName}</p>
                      <p className="text-muted-foreground">{customer.customerPhone}</p>
                      <p className="text-muted-foreground break-all">{customer.customerEmail}</p>
                    </div>
                    <div>
                      <Badge variant="destructive">
                        {countLabel(getMissedCount(customer.customerEmail))}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">
                      Última falta: {formatDate(customer.date)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 cursor-pointer md:h-8"
                    onClick={() => setCustomerToClear(customer)}
                    aria-label={`Remover todas as faltas de ${customer.customerName}`}
                  >
                    Remover todas
                  </Button>
                </li>
              ))}
            </ul>
            {showMore(customers.length)}
          </TabsContent>
        </Tabs>
      )}

      <AlertDialog
        open={customerToClear !== null}
        onOpenChange={(open) => !open && setCustomerToClear(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover todas as faltas?</AlertDialogTitle>
            <AlertDialogDescription>
              {customerToClear &&
                `${customerToClear.customerName} (${customerToClear.customerEmail}) fica sem faltas. Vai remover ${countLabel(getMissedCount(customerToClear.customerEmail))}, incluindo as que os filtros escondem. Esta ação não pode ser anulada.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 md:h-9">Voltar</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 md:h-9"
              onClick={() =>
                customerToClear && clearCustomerMissed(customerToClear.customerEmail)
              }
            >
              Remover todas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
