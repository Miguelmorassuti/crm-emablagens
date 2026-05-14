import { Sidebar } from "@/components/layout/Sidebar";
import { prisma } from "@/lib/prisma";
import { getRestockInfo } from "@/lib/restock";

// Busca o count de alertas para exibir no sidebar
async function getAlertCount(): Promise<number> {
  try {
    const customers = await prisma.customer.findMany({
      where: { isActive: true },
      select: { lastOrderDate: true, restockCycleDays: true },
    });

    return customers.filter((c) => {
      const { status } = getRestockInfo(c.lastOrderDate, c.restockCycleDays);
      return status === "CRITICO" || status === "URGENTE";
    }).length;
  } catch {
    return 0;
  }
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const alertCount = await getAlertCount();

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar (desktop fixo + mobile sheet) */}
      <Sidebar alertCount={alertCount} />

      {/* Área de conteúdo principal — offset pela largura do sidebar no desktop */}
      <main className="lg:ml-64 flex flex-col min-h-screen">
        {children}
      </main>
    </div>
  );
}
