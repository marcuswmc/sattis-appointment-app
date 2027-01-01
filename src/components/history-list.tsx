"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Loader2,
  MoreHorizontal,
  Calendar,
  Clock,
  Phone,
  User,
  Flag,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { canceledByLabel, formatDate, formatStudioDateTime } from "@/lib/utils";
import { matchesCustomer } from "@/lib/customer-search";
import { useAppointments, type Appointment } from "@/hooks/appointments-context";
import { canMarkMissed, useMissedActions } from "@/hooks/use-missed-actions";
import { MissedFlag } from "@/components/missed-flag";
import { AppointmentCard, scrollToTopOnMobile } from "@/components/appointment-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface HistoryListProps {
  token: string | undefined;
}

export default function HistoryList({ token }: HistoryListProps) {
  const searchParams = useSearchParams();
  const {
    appointments,
    isLoading,
    fetchAppointments,
    getMissedCount,
  } = useAppointments();
  const { setMissed } = useMissedActions(token);

  const [rowSelection, setRowSelection] = useState({});
  const [columnVisibility, setColumnVisibility] =
    useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = useState<SortingState>([
    {
      id: "date",
      desc: true,
    },
  ]);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 20,
  });

  useEffect(() => {
    const historyStatuses = ["FINISHED", "CANCELED"];
    const missedFilter = searchParams.get("missed");

    if (missedFilter === "true") {
      fetchAppointments(token, ["CONFIRMED", "FINISHED", "CANCELED"]);
    } else {
      fetchAppointments(token, historyStatuses);
    }
  }, [token, fetchAppointments, searchParams]);

  const filterSearch = searchParams.get("search");
  const filterDate = searchParams.get("date");
  const filterService = searchParams.get("service");
  const filterProfessional = searchParams.get("professional");
  const filterMissed = searchParams.get("missed");

  const filteredAppointments = useMemo(() => {
    let filtered = appointments.filter(
      (appointment) =>
        appointment.status === "FINISHED" || appointment.status === "CANCELED"
    );

    if (filterSearch) {
      filtered = filtered.filter((appointment) =>
        matchesCustomer(appointment, filterSearch)
      );
    }

    if (filterDate) {
      filtered = filtered.filter(
        (appointment) => appointment.date === filterDate
      );
    }

    if (filterService) {
      filtered = filtered.filter(
        (appointment) => appointment.serviceId._id === filterService
      );
    }

    if (filterProfessional) {
      filtered = filtered.filter(
        (appointment) => appointment.professionalId._id === filterProfessional
      );
    }

    if (filterMissed === "true") {
      filtered = filtered.filter(
        (appointment) => getMissedCount(appointment.customerEmail) > 0
      );
    } else if (filterMissed === "false") {
      filtered = filtered.filter(
        (appointment) => getMissedCount(appointment.customerEmail) === 0
      );
    }

    return filtered.sort((a, b) => {
      const dateTimeA = new Date(`${a.date}T${a.time}`);
      const dateTimeB = new Date(`${b.date}T${b.time}`);
      return dateTimeB.getTime() - dateTimeA.getTime();
    });
  }, [
    appointments,
    filterSearch,
    filterDate,
    filterService,
    filterProfessional,
    filterMissed,
    getMissedCount,
  ]);

  const renderActions = useCallback(
    (appointment: Appointment) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
            size="icon"
          >
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Abrir menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            disabled={!appointment.isMissed && !canMarkMissed(appointment)}
            onClick={() => setMissed(appointment, !appointment.isMissed)}
          >
            <Flag className="mr-2 h-4 w-4" />
            {appointment.isMissed ? "Remover falta" : "Marcar com falta"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    [setMissed]
  );

  const columns: ColumnDef<Appointment>[] = useMemo(
    () => [
      {
        accessorKey: "serviceId",
        header: "Serviço",
        cell: ({ row }) => {
          return <div>{row.original.serviceId.name}</div>;
        },
        enableHiding: false,
      },
      {
        accessorKey: "professionalId",
        header: "Profissional",
        cell: ({ row }) => {
          return <div>{row.original.professionalId.name}</div>;
        },
      },
      {
        accessorKey: "date",
        header: "Data",
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formatDate(row.original.date)}
            </div>
          );
        },
      },
      {
        accessorKey: "time",
        header: "Hora",
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Clock className="h-3 w-3" />
              {row.original.time}
            </div>
          );
        },
      },
      {
        accessorKey: "customerName",
        header: "Cliente",
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-1.5 w-[140px] text-muted-foreground">
              <User className="h-3 w-3" />
              <p className="truncate">{row.original.customerName}</p>
            </div>
          );
        },
      },
      {
        accessorKey: "customerPhone",
        header: "Tel",
        cell: ({ row }) => {
          return (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Phone className="h-3 w-3" />
              {row.original.customerPhone}
            </div>
          );
        },
      },
      {
        id: "missed",
        header: "Falta",
        cell: ({ row }) => (
          <MissedFlag
            isMissed={row.original.isMissed}
            customerEmail={row.original.customerEmail}
            count={getMissedCount(row.original.customerEmail)}
          />
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => {
          return row.original.status === "FINISHED" ? (
            <div className="bg-primary/80 px-1.5 py-1.5 rounded text-xs text-primary-foreground text-center">
              Concluída
            </div>
          ) : (
            <div className="space-y-1">
              <div className="bg-primary/20 px-1.5 py-1.5 rounded text-xs text-foreground text-center">
                Cancelada
              </div>
              {row.original.canceledAt && (
                <p className="text-muted-foreground w-20 text-center text-xs whitespace-normal">
                  {canceledByLabel(row.original.canceledBy)}{" "}
                  {formatStudioDateTime(row.original.canceledAt)}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "Ações",
        cell: ({ row }) => renderActions(row.original),
        enableHiding: false,
      },
    ],
    [getMissedCount, renderActions]
  );

  const table = useReactTable({
    data: filteredAppointments,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row._id,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col gap-4">
      <div className="relative flex flex-col gap-4 overflow-auto">
        <ul className="space-y-3 md:hidden">
          {table.getRowModel().rows.map((row) => (
            <AppointmentCard
              key={row.id}
              appointment={row.original}
              missedCount={getMissedCount(row.original.customerEmail)}
              actions={renderActions(row.original)}
            />
          ))}
          {table.getRowModel().rows.length === 0 && (
            <li className="rounded-lg border px-4 py-10 text-center text-sm">
              Nenhum agendamento encontrado.
            </li>
          )}
        </ul>

        <div className="hidden overflow-hidden rounded-lg border md:block">
          <Table>
            <TableHeader className="bg-muted sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead key={header.id} colSpan={header.colSpan}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center"
                  >
                    Nenhum agendamento encontrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between px-4 pb-4">
          <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
            {table.getFilteredSelectedRowModel().rows.length} de{" "}
            {table.getFilteredRowModel().rows.length} linha(s) selecionada(s).
          </div>
          <div className="flex w-full items-center gap-8 lg:w-fit">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor="rows-per-page" className="text-sm font-medium">
                Linhas por página
              </Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value));
                }}
              >
                <SelectTrigger size="sm" className="w-20" id="rows-per-page">
                  <SelectValue
                    placeholder={table.getState().pagination.pageSize}
                  />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-fit items-center justify-center text-sm font-medium">
              Página {table.getState().pagination.pageIndex + 1} de{" "}
              {table.getPageCount()}
            </div>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Button
                variant="outline"
                className="hidden h-8 w-8 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Ir para primeira página</span>
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => {
                  table.previousPage();
                  scrollToTopOnMobile();
                }}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Ir para página anterior</span>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => {
                  table.nextPage();
                  scrollToTopOnMobile();
                }}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Ir para próxima página</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Ir para última página</span>
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
