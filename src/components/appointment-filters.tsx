"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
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
import { format, addDays } from "date-fns";
import { pt, ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useAppointments } from "@/hooks/appointments-context";
import { QuickFilter } from "./quick-filter";

interface AppointmentFiltersProps {
  token: string | undefined;
}

const formatDateToLocalString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function AppointmentFilters({ token }: AppointmentFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    services,
    professionals,
    fetchServicesAndProfessionals,
    fetchCategories,
  } = useAppointments();

  const [date, setDate] = useState<Date | undefined>(
    searchParams.get("date")
      ? new Date(searchParams.get("date") as string)
      : undefined
  );
  const [service, setService] = useState<string>(
    searchParams.get("service") || ""
  );
  const [professional, setProfessional] = useState<string>(
    searchParams.get("professional") || ""
  );
  const [missed, setMissed] = useState<string>(
    searchParams.get("missed") || ""
  );

  const [isSheetOpen, setIsSheetOpen] = useState(false); // só no telemóvel

  useEffect(() => {
    const fetchFiltersData = async () => {
      fetchServicesAndProfessionals(token), fetchCategories(token);
    };
    fetchFiltersData();
  }, [token, fetchServicesAndProfessionals, fetchCategories]);

  // O menu lateral muda o URL sem remontar os filtros: mostrar sempre o que está aplicado
  const dateParam = searchParams.get("date");
  const serviceParam = searchParams.get("service") || "";
  const professionalParam = searchParams.get("professional") || "";

  useEffect(() => {
    setDate(dateParam ? new Date(dateParam) : undefined);
  }, [dateParam]);

  useEffect(() => {
    setService(serviceParam);
  }, [serviceParam]);

  useEffect(() => {
    setProfessional(professionalParam);
  }, [professionalParam]);

  const applyFilters = () => {
    const params = new URLSearchParams();

    if (date) {
      params.set("date", formatDateToLocalString(date));
    }

    if (service) {
      params.set("service", service);
    }

    if (professional) {
      params.set("professional", professional);
    }

    if (missed && missed !== "all") {
      params.set("missed", missed);
    }

    router.push(`/dashboard/appointments?${params.toString()}`);
  };

  const setToday = () => {
    router.replace(
      `/dashboard/appointments?date=${formatDateToLocalString(new Date())}`
    );
    setDate(new Date());
  };

  const setTomorrow = () => {
    router.replace(
      `/dashboard/appointments?date=${formatDateToLocalString(
        addDays(new Date(), 1)
      )}`
    );
    setDate(addDays(new Date(), 1));
  };

  const clearFilters = () => {
    setDate(undefined);
    setService("");
    setProfessional("");
    setMissed("");
    router.push("/dashboard/appointments");
  };

  // O que está aplicado, para se ver no telemóvel sem abrir os filtros
  const appliedDate = searchParams.get("date");
  const appliedFilters = [
    appliedDate && format(new Date(appliedDate), "EEEEEE, d 'de' MMMM", { locale: pt }),
    services.find((item) => item._id === searchParams.get("service"))?.name,
    professionals.find((item) => item._id === searchParams.get("professional"))?.name,
  ].filter(Boolean);

  const DesktopFiltersContent = (
    <div className="flex flex-col md:flex-row md:items-center gap-4 w-full">
      <QuickFilter setToday={setToday} setTomorrow={setTomorrow} date={date} />
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "flex justify-start text-left font-normal cursor-pointer w-full md:w-auto",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "PPP", { locale: pt }) : "Selecione uma data"}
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

      <Button
        variant="outline"
        onClick={applyFilters}
        className="flex items-center gap-2  cursor-pointer w-full md:w-auto"
      >
        <Search className="h-4 w-4" />
        Filtrar
      </Button>
    </div>
  );

  const MobileFiltersContent = (
    <div className="flex flex-col gap-4 w-full">
      <QuickFilter 
        setToday={() => {
          setToday();
          setIsSheetOpen(false);
        }}
        setTomorrow={() => {
          setTomorrow();
          setIsSheetOpen(false);
        }}
        date={date} />

      <div className="space-y-2 flex flex-col w-full">
        <label className="text-sm font-medium">Data</label>
        <div className="w-full">
          <Calendar
            mode="single"
            locale={pt}
            selected={date}
            onSelect={setDate}
            className="w-full flex justify-center p-0"
          />
        </div>
      </div>

      <Select value={service} onValueChange={setService}>
        <SelectTrigger className="w-full cursor-pointer focus:outline-hidden">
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
        <SelectTrigger className="w-full cursor-pointer">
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
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      {/* Mobile: exibe o botão que abre o sheet */}
      <div className="md:hidden">
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              className="w-full flex items-center justify-between"
            >
              <span className={cn("truncate", appliedFilters.length === 0 && "text-muted-foreground")}>
                {appliedFilters.join(" · ") || "Data, serviço ou profissional"}
              </span>
              <Filter className="h-6 w-6 text-muted-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="flex w-full flex-col p-0">
            <div className="p-4 pb-2">
              <SheetHeader>
                <SheetTitle>Filtros</SheetTitle>
                <SheetDescription>
                  Filtre as marcações por data, serviço ou profissional
                </SheetDescription>
              </SheetHeader>
            </div>
            <div className="flex-1 overflow-y-auto px-4">
              {MobileFiltersContent}
            </div>
            <div className="border-t p-4 pt-3 flex justify-end gap-2">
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
              <Button
                variant="default"
                onClick={() => {
                  applyFilters();
                  setIsSheetOpen(false);
                }}
                className="flex items-center gap-2"
              >
                <Search className="h-4 w-4" />
                Filtrar
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop: exibe os filtros inline */}
      <div className="hidden md:flex w-full items-center justify-between">
        {DesktopFiltersContent}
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
