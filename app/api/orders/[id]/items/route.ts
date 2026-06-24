export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(99).optional().default(1),
  notes: z.string().trim().max(250).nullable().optional(),
});

const removeItemSchema = z.object({
  itemId: z.string().min(1),
});

function canEditOrder(role: string, userId: string, waiterId: string) {
  return role === 'ADMIN' || userId === waiterId;
}

function calculateTotal(items: Array<{ priceUsd: number; quantity: number }>) {
  const total = items.reduce((sum, item) => sum + item.priceUsd * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const parsed = addItemSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos del producto inválidos' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.order.findUnique({ where: { id: id } });
      if (!order) return { error: 'Comanda no encontrada', status: 404 } as const;
      if (order.status !== 'ABIERTA') return { error: 'La comanda ya está cerrada', status: 409 } as const;
      if (!canEditOrder(session.user.role, session.user.id, order.waiterId)) {
        return { error: 'No puedes modificar la comanda de otro mesero', status: 403 } as const;
      }

      const product = await tx.product.findUnique({ where: { id: parsed.data.productId } });
      if (!product || !product.available) {
        return { error: 'Producto no disponible', status: 404 } as const;
      }

      const item = await tx.orderItem.create({
        data: {
          orderId: id,
          productId: parsed.data.productId,
          quantity: parsed.data.quantity,
          priceUsd: product.priceUsd,
          notes: parsed.data.notes || null,
        },
        include: { product: true },
      });

      const allItems = await tx.orderItem.findMany({
        where: { orderId: id },
        select: { priceUsd: true, quantity: true },
      });
      await tx.order.update({
        where: { id: id },
        data: { totalUsd: calculateTotal(allItems) },
      });

      return { item } as const;
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.item, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Error al agregar producto' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const parsed = removeItemSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Producto inválido' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.order.findUnique({ where: { id: id } });
      if (!order) return { error: 'Comanda no encontrada', status: 404 } as const;
      if (order.status !== 'ABIERTA') return { error: 'La comanda ya está cerrada', status: 409 } as const;
      if (!canEditOrder(session.user.role, session.user.id, order.waiterId)) {
        return { error: 'No puedes modificar la comanda de otro mesero', status: 403 } as const;
      }

      const item = await tx.orderItem.findUnique({ where: { id: parsed.data.itemId } });
      if (!item || item.orderId !== id) {
        return { error: 'Producto no encontrado en esta comanda', status: 404 } as const;
      }

      await tx.orderItem.delete({ where: { id: parsed.data.itemId } });
      const allItems = await tx.orderItem.findMany({
        where: { orderId: id },
        select: { priceUsd: true, quantity: true },
      });
      await tx.order.update({
        where: { id: id },
        data: { totalUsd: calculateTotal(allItems) },
      });

      return { success: true } as const;
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Error al eliminar producto' }, { status: 500 });
  }
}
