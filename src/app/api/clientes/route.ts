import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { customerSchema } from "@/lib/validations/customer";

// GET /api/clientes — Lista todos os clientes
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";
    const segment = searchParams.get("segment") ?? "";
    const status = searchParams.get("status"); // "active" | "inactive" | null

    const customers = await prisma.customer.findMany({
      where: {
        AND: [
          search
            ? {
                OR: [
                  { name: { contains: search, mode: "insensitive" } },
                  { contactName: { contains: search, mode: "insensitive" } },
                  { whatsapp: { contains: search } },
                ],
              }
            : {},
          segment ? { segment: segment as never } : {},
          status === "active"
            ? { isActive: true }
            : status === "inactive"
            ? { isActive: false }
            : {},
        ],
      },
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

    return NextResponse.json({ customers });
  } catch (error) {
    console.error("[GET /api/clientes]", error);
    return NextResponse.json(
      { error: "Erro ao buscar clientes" },
      { status: 500 }
    );
  }
}

// POST /api/clientes — Cria um novo cliente
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = customerSchema.parse(body);

    const customer = await prisma.customer.create({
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

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error: unknown) {
    if (
      error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "ZodError"
    ) {
      return NextResponse.json(
        { error: "Dados inválidos", details: error },
        { status: 422 }
      );
    }
    console.error("[POST /api/clientes]", error);
    return NextResponse.json(
      { error: "Erro ao criar cliente" },
      { status: 500 }
    );
  }
}
