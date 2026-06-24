export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const tableUpdateSchema = z.object({
  number: z.coerce.number().int().positive().max(9999).optional(),
  capacity: z.coerce.number().int().positive().max(100).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Sin cambios');

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }

    const parsed = tableUpdateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de mesa inválidos' }, { status: 400 });
    }

    const table = await prisma.restaurantTable.update({
      where: { id: id },
      data: parsed.data,
    });
    return NextResponse.json(table);
  } catch {
    return NextResponse.json({ error: 'Error al actualizar mesa' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permisos insuficientes' }, { status: 403 });
    }

    const table = await prisma.restaurantTable.findUnique({
      where: { id: id },
      include: { _count: { select: { orders: true } } },
    });
    if (!table) {
      return NextResponse.json({ error: 'Mesa no encontrada' }, { status: 404 });
    }
    if (table.status === 'OCUPADA') {
      return NextResponse.json({ error: 'No se puede eliminar una mesa ocupada' }, { status: 409 });
    }
    if (table._count.orders > 0) {
      return NextResponse.json({ error: 'No se puede eliminar una mesa con historial de comandas' }, { status: 409 });
    }

    await prisma.restaurantTable.delete({ where: { id: id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Error al eliminar mesa' }, { status: 500 });
  }
}
