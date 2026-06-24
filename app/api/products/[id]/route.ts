export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { z } from 'zod';
import { authOptions } from '@/lib/auth-options';
import { prisma } from '@/lib/prisma';

const productUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  priceUsd: z.coerce.number().finite().positive().max(100000).optional(),
  imageUrl: z.union([z.string().url(), z.literal(''), z.null()]).optional(),
  categoryId: z.string().min(1).optional(),
  available: z.boolean().optional(),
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

    const parsed = productUpdateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de producto inválidos' }, { status: 400 });
    }

    const data = {
      ...parsed.data,
      imageUrl: parsed.data.imageUrl === '' ? null : parsed.data.imageUrl,
    };
    const product = await prisma.product.update({
      where: { id: id },
      data,
      include: { category: true },
    });
    return NextResponse.json(product);
  } catch {
    return NextResponse.json({ error: 'Error al actualizar producto' }, { status: 500 });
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

    const orderItems = await prisma.orderItem.count({ where: { productId: id } });
    if (orderItems > 0) {
      await prisma.product.update({
        where: { id: id },
        data: { available: false },
      });
      return NextResponse.json({ success: true, archived: true });
    }

    await prisma.product.delete({ where: { id: id } });
    return NextResponse.json({ success: true, archived: false });
  } catch {
    return NextResponse.json({ error: 'Error al eliminar producto' }, { status: 500 });
  }
}
