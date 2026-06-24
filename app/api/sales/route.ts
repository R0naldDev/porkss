export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { authOptions } from '@/lib/auth-options';
import { getRestaurantDate, getRestaurantDayRange } from '@/lib/date';
import { prisma } from '@/lib/prisma';

const saleSchema = z.object({
  orderId: z.string().min(1),
  paymentMethod: z.enum(['DOLARES_EFECTIVO', 'BOLIVARES_EFECTIVO', 'PAGO_MOVIL']),
});

function canManageSales(role: string) {
  return role === 'ADMIN' || role === 'CAJERO';
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (!canManageSales(session.user.role)) {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date');
    const range = dateParam ? getRestaurantDayRange(dateParam) : null;

    const sales = await prisma.sale.findMany({
      where: range ? { createdAt: { gte: range.start, lte: range.end } } : undefined,
      include: {
        order: {
          include: {
            table: true,
            waiter: { select: { id: true, name: true } },
            items: { include: { product: true } },
          },
        },
        cashier: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(sales);
  } catch {
    return NextResponse.json({ error: 'Fecha inválida o error del servidor' }, { status: 400 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (!canManageSales(session.user.role)) {
      return NextResponse.json({ error: 'Solo Admin o Cajero pueden cerrar ventas' }, { status: 403 });
    }

    const parsed = saleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de venta inválidos' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.order.findUnique({
        where: { id: parsed.data.orderId },
        include: { items: true },
      });
      if (!order) return { error: 'Comanda no encontrada', status: 404 } as const;
      if (order.status !== 'ABIERTA') return { error: 'La comanda ya está cerrada', status: 409 } as const;
      if (order.items.length === 0) return { error: 'No se puede cerrar una comanda vacía', status: 409 } as const;

      const dailyRate = await tx.dailyRate.findUnique({
        where: { date: getRestaurantDate() },
      });
      if (!dailyRate) return { error: 'Primero debes registrar la tasa del dólar del día', status: 409 } as const;

      const claimed = await tx.order.updateMany({
        where: { id: order.id, status: 'ABIERTA' },
        data: { status: 'CERRADA' },
      });
      if (claimed.count !== 1) return { error: 'La comanda ya fue cerrada', status: 409 } as const;

      const totalUsd = roundMoney(
        order.items.reduce((sum: number, item: { priceUsd: number; quantity: number }) => sum + item.priceUsd * item.quantity, 0),
      );
      const totalBs = roundMoney(totalUsd * dailyRate.rate);

      const sale = await tx.sale.create({
        data: {
          orderId: order.id,
          cashierId: session.user.id,
          totalUsd,
          totalBs,
          dollarRate: dailyRate.rate,
          paymentMethod: parsed.data.paymentMethod,
        },
      });
      await tx.order.update({ where: { id: order.id }, data: { totalUsd } });
      await tx.restaurantTable.update({
        where: { id: order.tableId },
        data: { status: 'LIBRE' },
      });

      return { sale } as const;
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.sale, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Error al registrar venta' }, { status: 500 });
  }
}
