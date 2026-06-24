export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const tableSchema = z.object({
  number: z.coerce.number().int().positive().max(9999),
  capacity: z.coerce.number().int().positive().max(100).optional().default(4),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const tables = await prisma.restaurantTable.findMany({
      orderBy: { number: 'asc' },
      include: {
        orders: {
          where: { status: 'ABIERTA' },
          include: {
            waiter: { select: { name: true } },
            items: { include: { product: true } },
          },
        },
      },
    });
    return NextResponse.json(tables);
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
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }

    const parsed = tableSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de mesa inválidos' }, { status: 400 });
    }

    const table = await prisma.restaurantTable.create({ data: parsed.data });
    return NextResponse.json(table, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'No se pudo crear la mesa; verifica que el número no exista' }, { status: 500 });
  }
}
