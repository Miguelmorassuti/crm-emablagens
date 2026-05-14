import { prisma } from "@/lib/prisma";
import {
  getRestockInfo,
  formatCurrency,
  formatDate,
  RESTOCK_STATUS_LABELS,
  SEGMENT_LABELS,
  type RestockStatus,
} from "@/lib/restock";
import {
  Users,
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  PhoneCall,
  MessageCircle,
  RefreshCw,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard — Multiembalagens Pompéia CRM",
  description: "Visão geral da carteira de clientes e alertas de reposição",
};

// Revalida a cada 5 minutos (bom para dados de negócio)
export const revalidate = 300;

// ─── Tipos ──────────────────────────────────────────────────────────────────
interface CustomerWithRestock {
  id: string;
  name: string;
  contactName: string;
  whatsapp: string;
  segment: string;
  lastOrderDate: Date | null;
  restockCycleDays: number;
  status: RestockStatus;
  daysLeft: number | null;
  daysOverdue: number | null;
  nextRestockDate: Date | null;
  lastOrderValue: number | null;
}

// ─── Data Fetching ───────────────────────────────────────────────────────────
async function getDashboardData() {
  const [customers, currentMonthOrders] = await Promise.all([
    prisma.customer.findMany({
      where: { isActive: true },
      include: {
        orders: {
          orderBy: { orderDate: "desc" },
          take: 1,
          select: { totalValue: true },
        },
      },
      orderBy: { lastOrderDate: "asc" },
    }),
    prisma.order.findMany({
      where: {
        orderDate: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      },
      select: { totalValue: true },
    }),
  ]);

  // Calcula status de reposição para cada cliente
  const customersWithRestock: CustomerWithRestock[] = customers.map((c) => {
    const info = getRestockInfo(c.lastOrderDate, c.restockCycleDays);
    return {
      id: c.id,
      name: c.name,
      contactName: c.contactName,
      whatsapp: c.whatsapp,
      segment: c.segment,
      lastOrderDate: c.lastOrderDate,
      restockCycleDays: c.restockCycleDays,
      lastOrderValue: c.orders[0]?.totalValue
        ? Number(c.orders[0].totalValue)
        : null,
      ...info,
    };
  });

  // Ordena: CRITICO → URGENTE → PROXIMO → EM_DIA → SEM_PEDIDO
  const statusOrder: Record<RestockStatus, number> = {
    CRITICO: 0,
    URGENTE: 1,
    PROXIMO: 2,
    EM_DIA: 3,
    SEM_PEDIDO: 4,
  };
  customersWithRestock.sort(
    (a, b) => statusOrder[a.status] - statusOrder[b.status]
  );

  // Métricas
  const totalActiveClients = customers.length;
  const totalMonthSales = currentMonthOrders.reduce(
    (sum, o) => sum + Number(o.totalValue),
    0
  );
  const criticalAlerts = customersWithRestock.filter(
    (c) => c.status === "CRITICO" || c.status === "URGENTE"
  ).length;
  const weekAlerts = customersWithRestock.filter(
    (c) =>
      c.status === "CRITICO" ||
      c.status === "URGENTE" ||
      c.status === "PROXIMO"
  ).length;

  return {
    customers: customersWithRestock,
    metrics: {
      totalActiveClients,
      totalMonthSales,
      criticalAlerts,
      weekAlerts,
    },
  };
}

// ─── Badge de Status ─────────────────────────────────────────────────────────
function RestockBadge({ status }: { status: RestockStatus }) {
  const config = {
    CRITICO: {
      className: "bg-red-100 text-red-700 border-red-200 hover:bg-red-100",
      icon: XCircle,
    },
    URGENTE: {
      className: "bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-100",
      icon: AlertTriangle,
    },
    PROXIMO: {
      className: "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100",
      icon: Clock,
    },
    EM_DIA: {
      className: "bg-green-100 text-green-700 border-green-200 hover:bg-green-100",
      icon: CheckCircle2,
    },
    SEM_PEDIDO: {
      className: "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-100",
      icon: RefreshCw,
    },
  }[status];

  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      className={`gap-1 text-xs font-semibold ${config.className}`}
    >
      <Icon className="h-3 w-3" />
      {RESTOCK_STATUS_LABELS[status]}
    </Badge>
  );
}

// ─── Card de Métrica ─────────────────────────────────────────────────────────
interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  highlight?: boolean;
}

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  iconBg,
  highlight = false,
}: MetricCardProps) {
  return (
    <Card
      className={`transition-all duration-200 hover:shadow-md ${
        highlight ? "border-orange-200 bg-orange-50/50" : ""
      }`}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p
              className={`text-3xl font-bold tracking-tight ${
                highlight ? "text-orange-700" : "text-foreground"
              }`}
            >
              {value}
            </p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <div className={`rounded-xl p-3 ${iconBg}`}>
            <Icon className={`h-6 w-6 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Linha da tabela de reposição ────────────────────────────────────────────
function RestockRow({ customer, index }: { customer: CustomerWithRestock; index: number }) {
  const initials = customer.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const whatsappUrl = `https://wa.me/55${customer.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    `Olá ${customer.contactName}! Passando para verificar se precisam de reposição de embalagens. Como posso ajudar?`
  )}`;

  const daysText = () => {
    if (customer.status === "CRITICO") {
      return (
        <span className="font-semibold text-red-600">
          {customer.daysOverdue}d em atraso
        </span>
      );
    }
    if (customer.status === "URGENTE") {
      return (
        <span className="font-semibold text-orange-600">
          {customer.daysLeft === 0 ? "Hoje!" : `${customer.daysLeft}d restante${customer.daysLeft !== 1 ? "s" : ""}`}
        </span>
      );
    }
    if (customer.status === "PROXIMO") {
      return (
        <span className="font-semibold text-blue-600">
          {customer.daysLeft}d restantes
        </span>
      );
    }
    if (customer.status === "EM_DIA") {
      return (
        <span className="text-muted-foreground">
          {customer.daysLeft}d restantes
        </span>
      );
    }
    return <span className="text-muted-foreground">—</span>;
  };

  const rowBg =
    customer.status === "CRITICO"
      ? "bg-red-50/60 hover:bg-red-50"
      : customer.status === "URGENTE"
      ? "bg-orange-50/60 hover:bg-orange-50"
      : "hover:bg-muted/40";

  return (
    <tr
      className={`animate-fade-in border-b border-border transition-colors ${rowBg}`}
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* Cliente */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">
              {customer.name}
            </p>
            <p className="text-xs text-muted-foreground">{customer.contactName}</p>
          </div>
        </div>
      </td>

      {/* Segmento */}
      <td className="hidden px-4 py-3 sm:table-cell">
        <span className="text-xs text-muted-foreground">
          {SEGMENT_LABELS[customer.segment] ?? customer.segment}
        </span>
      </td>

      {/* Último pedido */}
      <td className="hidden px-4 py-3 md:table-cell">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-foreground">
            {formatDate(customer.lastOrderDate)}
          </span>
          {customer.lastOrderValue && (
            <span className="text-[10px] text-muted-foreground">
              {formatCurrency(customer.lastOrderValue)}
            </span>
          )}
        </div>
      </td>

      {/* Próx. reposição */}
      <td className="hidden px-4 py-3 lg:table-cell">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-foreground">
            {formatDate(customer.nextRestockDate)}
          </span>
          <span className="text-[10px] text-muted-foreground">
            Ciclo: {customer.restockCycleDays}d
          </span>
        </div>
      </td>

      {/* Prazo */}
      <td className="px-4 py-3">
        <div className="flex flex-col gap-1">
          {daysText()}
        </div>
      </td>

      {/* Status */}
      <td className="px-4 py-3">
        <RestockBadge status={customer.status} />
      </td>

      {/* Ações */}
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`WhatsApp — ${customer.contactName}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-green-200 bg-green-50 text-green-600 transition-all hover:border-green-400 hover:bg-green-100 hover:scale-105"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </a>
          <a
            href={`tel:${customer.whatsapp}`}
            title={`Ligar — ${customer.contactName}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-all hover:border-primary/40 hover:bg-accent hover:text-primary hover:scale-105"
          >
            <PhoneCall className="h-3.5 w-3.5" />
          </a>
        </div>
      </td>
    </tr>
  );
}

// ─── Página do Dashboard ──────────────────────────────────────────────────────
export default async function DashboardPage() {
  const { customers, metrics } = await getDashboardData();

  const today = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());

  // Clientes a serem mostrados na tabela principal (ordenados por urgência)
  const alertCustomers = customers.filter(
    (c) => c.status !== "EM_DIA" && c.status !== "SEM_PEDIDO"
  );
  const upToDateCustomers = customers.filter(
    (c) => c.status === "EM_DIA" || c.status === "SEM_PEDIDO"
  );

  return (
    <div className="flex flex-col gap-6 p-6 animate-fade-in">
      {/* ── Cabeçalho ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard de Reposição
          </h1>
          <p className="mt-0.5 text-sm capitalize text-muted-foreground">
            {today}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground shadow-sm">
          <Calendar className="h-4 w-4 text-primary" />
          <span className="font-medium">Semana atual</span>
        </div>
      </div>

      {/* ── Métricas ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title="Clientes Ativos"
          value={String(metrics.totalActiveClients)}
          subtitle="na carteira"
          icon={Users}
          iconColor="text-primary"
          iconBg="bg-primary/10"
        />
        <MetricCard
          title="Vendas no Mês"
          value={formatCurrency(metrics.totalMonthSales)}
          subtitle={`${new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date())}`}
          icon={TrendingUp}
          iconColor="text-green-600"
          iconBg="bg-green-100"
        />
        <MetricCard
          title="Alertas Críticos"
          value={String(metrics.criticalAlerts)}
          subtitle={`${metrics.weekAlerts} vence nesta semana`}
          icon={AlertTriangle}
          iconColor="text-orange-600"
          iconBg="bg-orange-100"
          highlight={metrics.criticalAlerts > 0}
        />
      </div>

      {/* ── Tabela de Alertas de Reposição ───────────────────────────────── */}
      {alertCustomers.length > 0 ? (
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  🚨 Clientes precisando de reposição
                </CardTitle>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {alertCustomers.filter((c) => c.status === "CRITICO").length} vencidos •{" "}
                  {alertCustomers.filter((c) => c.status === "URGENTE").length} urgentes •{" "}
                  {alertCustomers.filter((c) => c.status === "PROXIMO").length} em breve
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-orange-700"
              >
                {alertCustomers.length} cliente{alertCustomers.length !== 1 ? "s" : ""}
              </Badge>
            </div>
          </CardHeader>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Cliente
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                    Segmento
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                    Último Pedido
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Próx. Reposição
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Prazo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contato
                  </th>
                </tr>
              </thead>
              <tbody>
                {alertCustomers.map((customer, index) => (
                  <RestockRow key={customer.id} customer={customer} index={index} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        /* Estado vazio — todos em dia */
        <Card className="border-green-200 bg-green-50/50">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CheckCircle2 className="mb-3 h-12 w-12 text-green-500" />
            <h3 className="text-base font-semibold text-green-800">
              Todos os clientes estão em dia! 🎉
            </h3>
            <p className="mt-1 text-sm text-green-600">
              Nenhum cliente precisa de reposição neste momento.
            </p>
          </CardContent>
        </Card>
      )}

      {/* ── Clientes Em Dia ───────────────────────────────────────────────── */}
      {upToDateCustomers.length > 0 && (
        <Card>
          <CardHeader className="border-b border-border px-6 py-4">
            <CardTitle className="text-base font-semibold text-foreground">
              ✅ Clientes em dia
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Próxima reposição em mais de 7 dias
            </p>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Cliente
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">
                    Segmento
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">
                    Último Pedido
                  </th>
                  <th className="hidden px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">
                    Próx. Reposição
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Prazo
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Contato
                  </th>
                </tr>
              </thead>
              <tbody>
                {upToDateCustomers.map((customer, index) => (
                  <RestockRow key={customer.id} customer={customer} index={index} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
