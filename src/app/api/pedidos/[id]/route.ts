import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteParams = { params: Promise<{ id: string }> };

// DELETE /api/pedidos/[id] — Remove um pedido e recalcula lastOrderDate do cliente
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      select: { customerId: true, orderDate: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 });
    }

    // Remove o pedido e recalcula lastOrderDate do cliente
    await prisma.$transaction(async (tx) => {
      await tx.order.delete({ where: { id } });

      // Busca o pedido mais recente restante desse cliente
      const latestOrder = await tx.order.findFirst({
        where: { customerId: order.customerId },
        orderBy: { orderDate: "desc" },
        select: { orderDate: true },
      });

      // Atualiza lastOrderDate com o pedido mais recente (ou null se não há mais)
      await tx.customer.update({
        where: { id: order.customerId },
        data: { lastOrderDate: latestOrder?.orderDate ?? null },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/pedidos/[id]]", error);
    return NextResponse.json({ error: "Erro ao remover pedido" }, { status: 500 });
  }
}
