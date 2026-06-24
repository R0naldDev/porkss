export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const openOrderSchema = z.object({
  tableId: z.string().min(1),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: { status: 'ABIERTA' },
      include: {
        table: true,
        waiter: { select: { id: true, name: true } },
        items: { include: { product: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(orders);
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const parsed = openOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Mesa inválida' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const table = await tx.restaurantTable.findUnique({ where: { id: parsed.data.tableId } });
      if (!table) return { error: 'Mesa no encontrada', status: 404 } as const;

      const existing = await tx.order.findFirst({
        where: { tableId: parsed.data.tableId, status: 'ABIERTA' },
        select: { id: true },
      });
      if (existing) return { error: 'Esta mesa ya tiene una comanda abierta', status: 409 } as const;

      const claimed = await tx.restaurantTable.updateMany({
        where: { id: parsed.data.tableId, status: 'LIBRE' },
        data: { status: 'OCUPADA' },
      });
      if (claimed.count !== 1) return { error: 'La mesa ya está ocupada', status: 409 } as const;

      const order = await tx.order.create({
        data: {
          tableId: parsed.data.tableId,
          waiterId: session.user.id,
        },
        include: { table: true, waiter: { select: { name: true } }, items: true },
      });
      return { order } as const;
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.order, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Error al crear comanda' }, { status: 500 });
  }
}
