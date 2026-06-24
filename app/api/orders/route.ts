export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const cancelOrderSchema = z.object({
  status: z.literal('CANCELADA'),
});

function canEditOrder(role: string, userId: string, waiterId: string) {
  return role === 'ADMIN' || userId === waiterId;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const order = await prisma.order.findUnique({
      where: { id: id },
      include: {
        table: true,
        waiter: { select: { id: true, name: true } },
        items: { include: { product: true } },
      },
    });
    if (!order) {
      return NextResponse.json({ error: 'Comanda no encontrada' }, { status: 404 });
    }
    return NextResponse.json(order);
  } catch {
    return NextResponse.json({ error: 'Error del servidor' }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const parsed = cancelOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Solo se permite cancelar una comanda desde esta ruta' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const current = await tx.order.findUnique({ where: { id: id } });
      if (!current) return { error: 'Comanda no encontrada', status: 404 } as const;
      if (current.status !== 'ABIERTA') return { error: 'La comanda ya está cerrada', status: 409 } as const;
      if (!canEditOrder(session.user.role, session.user.id, current.waiterId)) {
        return { error: 'No puedes cancelar la comanda de otro mesero', status: 403 } as const;
      }

      const order = await tx.order.update({
        where: { id: id },
        data: { status: parsed.data.status },
        include: { table: true, items: { include: { product: true } } },
      });
      await tx.restaurantTable.update({
        where: { id: current.tableId },
        data: { status: 'LIBRE' },
      });
      return { order } as const;
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.order);
  } catch {
    return NextResponse.json({ error: 'Error al cancelar comanda' }, { status: 500 });
  }
}
