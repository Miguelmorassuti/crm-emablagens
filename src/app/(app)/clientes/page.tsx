import { prisma } from "@/lib/prisma";
import { CustomerListClient } from "@/components/clientes/CustomerListClient";
import { Users } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Clientes — Multiembalagens Pompéia CRM",
  description: "Gestão da carteira de clientes — padarias, pizzarias, restaurantes e lanchonetes",
};

export const revalidate = 0; // Sempre busca dados atualizados

async function getCustomers() {
  return prisma.customer.findMany({
    include: {
      orders: {
        orderBy: { orderDate: "desc" },
        take: 1,
        select: { totalValue: true, orderDate: true },
      },
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export default async function ClientesPage() {
  const customers = await getCustomers();

  // Serializa Decimal e Date para evitar problemas de serialização Next.js
  const serialized = customers.map((c) => ({
    ...c,
    lastOrderDate: c.lastOrderDate ? c.lastOrderDate.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    orders: c.orders.map((o) => ({
      ...o,
      orderDate: o.orderDate.toISOString(),
      totalValue: o.totalValue.toString(),
    })),
  }));

  return (
    <div className="flex flex-col gap-6 p-6 animate-fade-in">
      {/* ── Cabeçalho da Página ───────────────────────────────────────────── */}
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Clientes
            </h1>
            <p className="text-sm text-muted-foreground">
              Gerencie sua carteira de clientes B2B
            </p>
          </div>
        </div>
      </div>

      {/* ── Lista interativa (Client Component) ──────────────────────────── */}
      <CustomerListClient customers={serialized as never} />
    </div>
  );
}
