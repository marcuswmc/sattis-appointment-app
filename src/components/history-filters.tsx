"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon, Filter, Search, X } from "lucide-react";
import { format } from "date-fns";
import { pt, ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAppointments } from "@/hooks/appointments-context"; 

interface HistoryFiltersProps {
  token: string | undefined;
}

const formatDateToLocalString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function HistoryFilters({token}: HistoryFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();


  const { services, professionals, fetchServicesAndProfessionals, fetchCategories } = useAppointments()

  const [search, setSearch] = useState<string>(searchParams.get("search") || "");
  const [date, setDate] = useState<Date | undefined>(
    searchParams.get("date") ? new Date(searchParams.get("date") as string) : undefined,
  );
  const [service, setService] = useState<string>(searchParams.get("service") || "");
  const [professional, setProfessional] = useState<string>(searchParams.get("professional") || "");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [missed, setMissed] = useState<string>(searchParams.get("missed") || ""); 

  useEffect(() => {
    const fetchFiltersData = async () => {
        fetchServicesAndProfessionals(token),
        fetchCategories(token)
    };
    fetchFiltersData();
  }, [token, fetchServicesAndProfessionals, fetchCategories]);

  const applyFilters = () => {
    const params = new URLSearchParams();

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (date) {
      params.set("date", formatDateToLocalString(date));
    }

    if (service) {
      params.set("service", service);
    }

    if (professional) {
      params.set("professional", professional);
    }

    if (missed && missed !== "all") { // Apply missed filter
      params.set("missed", missed);
    }

    router.push(`/dashboard/history?${params.toString()}`);
  };

  const clearFilters = () => {
    setSearch("");
    setDate(undefined);
    setService("");
    setProfessional("");
    setMissed(""); // Clear missed state
    router.push("/dashboard/history");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyFilters();
    setIsSheetOpen(false);
  };

  const searchInput = (
    <Input
      type="search"
      value={search}
      onChange={(event) => setSearch(event.target.value)}
      placeholder="Nome, email ou telefone"
      aria-label="Pesquisar por nome, email ou telefone"
      className="w-full md:w-60"
    />
  );

  // Filtros comuns ao sheet (mobile) e à barra (desktop)
  const otherFilters = (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              "flex justify-start text-left font-normal cursor-pointer w-full md:w-auto",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date
              ? format(date, "PPP", { locale: ptBR })
              : "Selecione uma data"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            locale={pt}
            selected={date}
            onSelect={setDate}
            className="rounded-md"
          />
        </PopoverContent>
      </Popover>

      <Select value={service} onValueChange={setService}>
        <SelectTrigger className="w-full md:w-auto cursor-pointer focus:outline-hidden">
          <SelectValue placeholder="Serviço" />
        </SelectTrigger>
        <SelectContent>
          {services.map((item) => (
            <SelectItem key={item._id} value={item._id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={professional} onValueChange={setProfessional}>
        <SelectTrigger className="w-full md:w-auto cursor-pointer">
          <SelectValue placeholder="Profissional" />
        </SelectTrigger>
        <SelectContent>
          {professionals.map((item) => (
            <SelectItem key={item._id} value={item._id}>
              {item.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Add missed filter */}
      <Select value={missed} onValueChange={setMissed}>
        <SelectTrigger className="w-full md:w-auto cursor-pointer">
          <SelectValue placeholder="Status de Falta" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos</SelectItem>
          <SelectItem value="true">Com Falta</SelectItem>
        </SelectContent>
      </Select>

      <Button
        type="submit"
        variant="outline"
        className="flex items-center gap-2  cursor-pointer w-full md:w-auto"
      >
        <Search className="h-4 w-4" />
        Filtrar
      </Button>
    </>
  );

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      {/* Mobile: pesquisa sempre visível; o ícone abre os restantes filtros */}
      <div className="md:hidden w-full flex items-center gap-2">
        <form onSubmit={handleSubmit} className="flex-1">
          {searchInput}
        </form>
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Abrir mais filtros"
            >
              <Filter className="h-5 w-5 text-gray-500" />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto sm:rounded-t-lg p-4">
            <SheetHeader>
              <SheetTitle>Filtros</SheetTitle>
            </SheetHeader>
            <form
              onSubmit={handleSubmit}
              className="mt-4 flex flex-col gap-4"
            >
              {otherFilters}
            </form>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  clearFilters();
                  setIsSheetOpen(false);
                }}
              >
                <X className="h-6 w-6" />
                Limpar
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: exibe os filtros inline */}
      <div className="hidden md:flex w-full items-center justify-between">
        <form
          onSubmit={handleSubmit}
          className="flex flex-row flex-wrap items-center gap-4 w-full"
        >
          {searchInput}
          {otherFilters}
        </form>
        <Button
          variant="outline"
          onClick={clearFilters}
          className="flex items-center gap-2"
        >
          <X className="h-4 w-4" />
          Limpar filtros
        </Button>
      </div>
    </div>
  );
}