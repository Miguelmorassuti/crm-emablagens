import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { orderSchema } from "@/lib/validations/order";

// GET /api/pedidos — Lista todos os pedidos com dados do cliente
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customerId") ?? "";
    const month = searchParams.get("month"); // "2026-05" formato YYYY-MM

    // Monta filtro de data pelo mês selecionado
    let dateFilter = {};
    if (month) {
      const [year, m] = month.split("-").map(Number);
      dateFilter = {
        orderDate: {
          gte: new Date(year, m - 1, 1),
          lt: new Date(year, m, 1),
        },
      };
    }

    const orders = await prisma.order.findMany({
      where: {
        ...(customerId ? { customerId } : {}),
        ...dateFilter,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            contactName: true,
            segment: true,
            whatsapp: true,
          },
        },
      },
      orderBy: { orderDate: "desc" },
    });

    // Métricas do período
    const totalValue = orders.reduce((sum, o) => sum + Number(o.totalValue), 0);
    const avgValue = orders.length > 0 ? totalValue / orders.length : 0;

    return NextResponse.json({
      orders,
      metrics: {
        count: orders.length,
        totalValue,
        avgValue,
      },
    });
  } catch (error) {
    console.error("[GET /api/pedidos]", error);
    return NextResponse.json({ error: "Erro ao buscar pedidos" }, { status: 500 });
  }
}

// POST /api/pedidos — Cria pedido e atualiza lastOrderDate do cliente (transação)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = orderSchema.parse(body);

    const orderDate = new Date(data.orderDate);

    // Usa transação para garantir consistência:
    // 1) Cria o pedido
    // 2) Atualiza lastOrderDate do cliente (somente se este pedido é mais recente)
    const [order] = await prisma.$transaction(async (tx) => {
      // Verifica a data do último pedido do cliente
      const customer = await tx.customer.findUnique({
        where: { id: data.customerId },
        select: { lastOrderDate: true },
      });

      const shouldUpdateLastOrder =
        !customer?.lastOrderDate || orderDate >= customer.lastOrderDate;

      const newOrder = await tx.order.create({
        data: {
          customerId: data.customerId,
          orderDate,
          totalValue: data.totalValue,
          mainProducts: data.mainProducts,
        },
        include: {
          customer: {
            select: { id: true, name: true, segment: true },
          },
        },
      });

      // Atualiza lastOrderDate somente se este é o pedido mais recente
      if (shouldUpdateLastOrder) {
        await tx.customer.update({
          where: { id: data.customerId },
          data: { lastOrderDate: orderDate },
        });
      }

      return [newOrder];
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "ZodError"
    ) {
      return NextResponse.json({ error: "Dados inválidos", details: error }, { status: 422 });
    }
    console.error("[POST /api/pedidos]", error);
    return NextResponse.json({ error: "Erro ao registrar pedido" }, { status: 500 });
  }
}
