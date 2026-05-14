import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { customerSchema } from "@/lib/validations/customer";

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/clientes/[id] — Busca um cliente específico
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { orderDate: "desc" },
          select: {
            id: true,
            orderDate: true,
            totalValue: true,
            mainProducts: true,
          },
        },
        _count: { select: { orders: true } },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    return NextResponse.json({ customer });
  } catch (error) {
    console.error("[GET /api/clientes/[id]]", error);
    return NextResponse.json({ error: "Erro ao buscar cliente" }, { status: 500 });
  }
}

// PUT /api/clientes/[id] — Atualiza um cliente
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();
    const data = customerSchema.parse(body);

    const customer = await prisma.customer.update({
      where: { id },
      data: {
        name: data.name,
        contactName: data.contactName,
        whatsapp: data.whatsapp,
        segment: data.segment as never,
        restockCycleDays: data.restockCycleDays,
        lastOrderDate: data.lastOrderDate ? new Date(data.lastOrderDate) : null,
        isActive: data.isActive,
        notes: data.notes ?? null,
      },
    });

    return NextResponse.json({ customer });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "ZodError"
    ) {
      return NextResponse.json({ error: "Dados inválidos", details: error }, { status: 422 });
    }
    console.error("[PUT /api/clientes/[id]]", error);
    return NextResponse.json({ error: "Erro ao atualizar cliente" }, { status: 500 });
  }
}

// DELETE /api/clientes/[id] — Remove um cliente (soft delete → isActive = false)
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Verifica se existe antes de deletar
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    }

    // Hard delete: remove o cliente e seus pedidos (CASCADE configurado no schema)
    await prisma.customer.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/clientes/[id]]", error);
    return NextResponse.json({ error: "Erro ao remover cliente" }, { status: 500 });
  }
}
