"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  Package2,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

// ─── Navegação ─────────────────────────────────────────────────────────────
const navItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    description: "Visão geral e alertas",
  },
  {
    label: "Clientes",
    href: "/clientes",
    icon: Users,
    description: "Carteira de clientes",
  },
  {
    label: "Pedidos",
    href: "/pedidos",
    icon: ShoppingCart,
    description: "Histórico de vendas",
    badge: "Em breve",
  },
];

// ─── Conteúdo do Sidebar (compartilhado entre desktop e mobile) ────────────
interface SidebarContentProps {
  alertCount?: number;
  onClose?: () => void;
}

function SidebarContent({ alertCount = 0, onClose }: SidebarContentProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-sm">
          <Package2 className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold text-foreground">Multiembalagens</span>
          <span className="text-xs font-medium text-primary">Pompéia CRM</span>
        </div>
        {/* Botão fechar (apenas mobile) */}
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto h-7 w-7"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <Separator />

      {/* Navegação principal */}
      <nav className="flex flex-col gap-1 px-3 py-4">
        <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Menu
        </p>
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110",
                  isActive && "text-primary-foreground"
                )}
              />
              <span className="flex-1">{item.label}</span>

              {/* Badge de alerta no Dashboard */}
              {item.href === "/dashboard" && alertCount > 0 && !isActive && (
                <Badge
                  variant="destructive"
                  className="h-5 min-w-5 px-1.5 text-[10px] font-bold"
                >
                  {alertCount}
                </Badge>
              )}

              {/* Badge "Em breve" */}
              {item.badge && (
                <Badge
                  variant="secondary"
                  className="h-5 px-1.5 text-[10px] font-medium"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Seção inferior */}
      <div className="mt-auto">
        <Separator />

        {/* Notificações */}
        {alertCount > 0 && (
          <div className="mx-3 my-3 flex items-center gap-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2.5">
            <Bell className="h-4 w-4 shrink-0 text-orange-500" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-orange-700">
                {alertCount} alerto{alertCount !== 1 ? "s" : ""} de reposição
              </p>
              <p className="truncate text-[10px] text-orange-500">
                Clientes precisam de contato
              </p>
            </div>
          </div>
        )}

        {/* Links de rodapé */}
        <nav className="flex flex-col gap-1 px-3 pb-2">
          <Link
            href="/configuracoes"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            onClick={onClose}
          >
            <Settings className="h-4 w-4" />
            <span>Configurações</span>
          </Link>
          <button className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600">
            <LogOut className="h-4 w-4" />
            <span>Sair</span>
          </button>
        </nav>

        <Separator />

        {/* Usuário */}
        <div className="flex items-center gap-3 px-4 py-4">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary text-[11px] font-bold text-primary-foreground">
              CP
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              Carlos Pompéia
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              carlos@multiembalagens.com.br
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Componente Sidebar Desktop ─────────────────────────────────────────────
interface SidebarProps {
  alertCount?: number;
}

export function Sidebar({ alertCount = 0 }: SidebarProps) {
  return (
    <>
      {/* Sidebar desktop — fixo na lateral */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 lg:z-50 border-r border-border bg-card shadow-sm">
        <SidebarContent alertCount={alertCount} />
      </aside>

      {/* Header mobile com sheet */}
      <MobileHeader alertCount={alertCount} />
    </>
  );
}

// ─── Header Mobile ──────────────────────────────────────────────────────────
function MobileHeader({ alertCount }: { alertCount: number }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center border-b border-border bg-card px-4 shadow-sm lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="mr-3 h-8 w-8">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Abrir menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent alertCount={alertCount} onClose={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Logo inline no mobile */}
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
          <Package2 className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-sm font-bold text-foreground">
          Pompéia <span className="text-primary">CRM</span>
        </span>
      </div>

      {/* Alertas badge no mobile */}
      {alertCount > 0 && (
        <Badge variant="destructive" className="ml-auto h-5 px-1.5 text-[10px]">
          {alertCount} alerta{alertCount !== 1 ? "s" : ""}
        </Badge>
      )}
    </header>
  );
}
