export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { getRestaurantDate, getRestaurantDayRange } from '@/lib/date';
import { prisma } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') ?? getRestaurantDate();
    const range = getRestaurantDayRange(date);

    const [sales, tablesTotal, tablesOccupied, openOrders] = await Promise.all([
      prisma.sale.findMany({
        where: { createdAt: { gte: range.start, lte: range.end } },
        include: { order: { include: { waiter: { select: { id: true, name: true } } } } },
      }),
      prisma.restaurantTable.count(),
      prisma.restaurantTable.count({ where: { status: 'OCUPADA' } }),
      prisma.order.count({ where: { status: 'ABIERTA' } }),
    ]);

    const totalUsd = sales.reduce((sum: number, sale: { totalUsd: number }) => sum + sale.totalUsd, 0);
    const totalBs = sales.reduce((sum: number, sale: { totalBs: number }) => sum + sale.totalBs, 0);

    const byWaiter: Record<string, { name: string; total: number; count: number }> = {};
    const byPayment: Record<string, number> = {};

    for (const sale of sales) {
      const waiter = sale.order.waiter;
      byWaiter[waiter.id] ??= { name: waiter.name, total: 0, count: 0 };
      byWaiter[waiter.id].total += sale.totalUsd;
      byWaiter[waiter.id].count += 1;
      byPayment[sale.paymentMethod] = (byPayment[sale.paymentMethod] ?? 0) + sale.totalUsd;
    }

    return NextResponse.json({
      date,
      totalUsd: Math.round(totalUsd * 100) / 100,
      totalBs: Math.round(totalBs * 100) / 100,
      salesCount: sales.length,
      byWaiter: Object.values(byWaiter),
      byPayment,
      tablesTotal,
      tablesOccupied,
      openOrders,
    });
  } catch {
    return NextResponse.json({ error: 'Fecha inválida o error del servidor' }, { status: 400 });
  }
}
