"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn, todayAppointmentsUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar, ClipboardList, LayoutDashboard, Users, Scissors, LogOut, UserX } from "lucide-react";
import { signOut } from "next-auth/react";
import type { User } from "next-auth";
import { useAppointments } from "@/hooks/appointments-context";
import { useSidebar } from "@/components/ui/sidebar";
import { CalendarClock } from "lucide-react";

interface NavItem {
  title: string;
  href: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

interface DashboardNavProps {
  user: User;
}

export function DashboardNav({ user }: DashboardNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = user.role === "ADMIN";
  const { confirmedCount } = useAppointments();
  const { setOpenMobile } = useSidebar();

  const navItems: NavItem[] = [
    {
      title: "Dashboard",
      href: "/dashboard",
      icon: <LayoutDashboard className="mr-2 h-5 w-5" />,
    },
    {
      title: "Marcações",
      href: "/dashboard/appointments",
      icon: <Calendar className="mr-2 h-5 w-5" />,
    },
    {
      title: "Histórico",
      href: "/dashboard/history",
      icon: <ClipboardList className="mr-2 h-5 w-5" />,
    },
    {
      title: "Faltas",
      href: "/dashboard/missed",
      icon: <UserX className="mr-2 h-5 w-5" />,
    },
    {
      title: "Serviços",
      href: "/dashboard/services",
      icon: <Scissors className="mr-2 h-5 w-5" />,
      adminOnly: true,
    },
    {
      title: "Profissionais",
      href: "/dashboard/professionals",
      icon: <Users className="mr-2 h-5 w-5" />,
      adminOnly: true,
    },
    {
      title: "Agenda",
      href: "/dashboard/schedule",
      icon: <CalendarClock className="mr-2 h-5 w-5" />,
    },
  ];

  // A data é calculada no clique, para não ficar presa no dia em que a página foi aberta
  const openTodayAppointments = (event: React.MouseEvent) => {
    // Deixa o navegador abrir num novo separador (ctrl/cmd/shift + clique)
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    router.push(todayAppointmentsUrl());
  };

  return (
    <div className="flex h-full flex-col justify-between py-4">
      <nav className="space-y-1 px-2">
        {navItems.map((item) => {
          if (item.adminOnly && !isAdmin) return null;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={(event) => {
                // No telemóvel o menu tapa a página: fecha ao escolher
                setOpenMobile(false);
                if (item.href === "/dashboard/appointments") openTodayAppointments(event);
              }}
              className={cn(
                "flex items-center justify-between rounded-md px-3 py-3 md:py-2 text-sm font-medium",
                pathname === item.href
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground dark:hover:bg-neutral-800 transition-colors"
              )}
            >
              <div className="flex items-center">
                {item.icon}
                {item.title}
              </div>
              {item.title === "Marcações" && confirmedCount > 0 && (
                <div className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium text-primary">
                  {confirmedCount > 99 ? "99+" : confirmedCount}
                </div>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="px-2">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground cursor-pointer"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="mr-2 h-5 w-5" />
          Sair
        </Button>
        
      </div>
    </div>
  );
}
